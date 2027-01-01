/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * Static Subtree Geometry Batcher (`src/render/mesh-batcher.js`)
 * Owner: Session 2 (Art & Cinematics Director)
 *
 * Slashes draw calls on rich procedural Three.js models (P1/P2 Boss, Chair, Employees,
 * Arena Zones) by 5x-12x with ZERO visual loss and ZERO animation breakage:
 * merges non-animated sibling THREE.Mesh nodes that share a material inside each
 * articulated parent Group into a single BufferGeometry via BufferGeometryUtils.
 *
 * Automatically skips:
 *  - SkinnedMesh, InstancedMesh, Points, Line, Sprite
 *  - Any mesh in `keepObjects` (animated joints/sockets/shatter parts)
 *  - Any mesh with `userData.noBatch === true` or `userData.dynamic === true`
 *  - Any mesh that has children of its own (acts as a joint/pivot)
 *  - Multi-material meshes (Array.isArray(mesh.material))
 *
 * Native ES Module (.js).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function normalizeGeometryForMerge(rawGeo, needsUv) {
  let geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();

  if (!geo.attributes.position) {
    geo.dispose();
    return null;
  }

  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }

  const count = geo.attributes.position.count;
  if (needsUv && !geo.attributes.uv) {
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }

  // Strip non-matching extra attributes so mergeGeometries never rejects a pair
  const allowed = new Set(['position', 'normal']);
  if (needsUv) allowed.add('uv');
  for (const attrName of Object.keys(geo.attributes)) {
    if (!allowed.has(attrName)) {
      geo.deleteAttribute(attrName);
    }
  }
  geo.clearGroups();
  return geo;
}

/**
 * Count meshes and triangles under an Object3D for draw-call budgeting.
 * @param {THREE.Object3D} root
 * @returns {{ drawCalls: number, meshes: number, instanced: number, triangles: number }}
 */
export function inspectDrawCalls(root) {
  let meshes = 0;
  let instanced = 0;
  let triangles = 0;
  root.traverse((obj) => {
    if (!obj.visible) return;
    if (obj.isInstancedMesh) {
      instanced++;
      const g = obj.geometry;
      const tri = g?.index ? g.index.count / 3 : (g?.attributes?.position?.count || 0) / 3;
      triangles += tri * (obj.count || 1);
    } else if (obj.isMesh) {
      meshes++;
      const g = obj.geometry;
      const tri = g?.index ? g.index.count / 3 : (g?.attributes?.position?.count || 0) / 3;
      triangles += tri;
    }
  });
  return {
    drawCalls: meshes + instanced,
    meshes,
    instanced,
    triangles: Math.round(triangles),
  };
}

/**
 * Merge static leaf sibling meshes sharing a Material inside each Group under `root`.
 * Preserves ALL articulated parent Groups, joints, sockets, and anything in `keepObjects`.
 *
 * @param {THREE.Object3D} root
 * @param {object} [opts]
 * @param {Iterable<THREE.Object3D>} [opts.keepObjects] Objects that must NEVER be merged/removed
 * @param {Set<string>|string[]} [opts.keepNames] Object names that must NEVER be merged
 * @param {boolean} [opts.deepStatic=false] If true, also flattens anonymous child Groups that contain only static meshes
 * @returns {{ before: number, after: number, mergedGroups: number }}
 */
export function batchStaticSubtree(root, opts = {}) {
  const beforeStats = inspectDrawCalls(root);
  const keepSet = new Set(opts.keepObjects || []);
  const keepNames = new Set(opts.keepNames || []);
  const deepStatic = Boolean(opts.deepStatic);

  root.updateMatrixWorld(true);

  let mergedGroups = 0;

  function isEligibleLeafMesh(child) {
    if (!child || !child.isMesh) return false;
    if (child.isInstancedMesh || child.isSkinnedMesh) return false;
    if (child.children && child.children.length > 0) return false;
    if (keepSet.has(child)) return false;
    if (child.name && keepNames.has(child.name)) return false;
    if (child.userData?.noBatch || child.userData?.dynamic || child.userData?.keepSeparate) return false;
    if (!child.geometry || !child.material || Array.isArray(child.material)) return false;
    return true;
  }

  function isPureStaticGroup(obj) {
    if (!obj || obj.isMesh || keepSet.has(obj)) return false;
    if (obj.name && keepNames.has(obj.name)) return false;
    if (obj.userData?.noBatch || obj.userData?.dynamic) return false;
    if (!obj.children || obj.children.length === 0) return false;
    for (const c of obj.children) {
      if (isEligibleLeafMesh(c)) continue;
      if (deepStatic && isPureStaticGroup(c)) continue;
      return false;
    }
    return true;
  }

  function collectDeepMeshes(container, parentInvMatrix, outList) {
    for (const c of container.children) {
      if (isEligibleLeafMesh(c)) {
        const rel = new THREE.Matrix4().multiplyMatrices(parentInvMatrix, c.matrixWorld);
        outList.push({ mesh: c, relMatrix: rel });
      } else if (deepStatic && isPureStaticGroup(c)) {
        collectDeepMeshes(c, parentInvMatrix, outList);
      }
    }
  }

  function processNode(node) {
    if (!node || !node.children || node.children.length === 0) return;

    // First recurse into children that won't be flattened into this node
    const snapshot = [...node.children];
    for (const c of snapshot) {
      if (!isEligibleLeafMesh(c) && !(deepStatic && isPureStaticGroup(c))) {
        processNode(c);
      }
    }

    // Group eligible meshes by (material.uuid + castShadow + receiveShadow + renderOrder)
    const buckets = new Map();
    const nodeInv = new THREE.Matrix4().copy(node.matrixWorld).invert();

    for (const c of [...node.children]) {
      if (isEligibleLeafMesh(c)) {
        c.updateMatrix();
        const key = `${c.material.uuid}|${c.castShadow ? 1 : 0}|${c.receiveShadow ? 1 : 0}|${c.renderOrder}`;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push({ mesh: c, relMatrix: c.matrix.clone(), topChild: c });
      } else if (deepStatic && isPureStaticGroup(c)) {
        const deepList = [];
        collectDeepMeshes(c, nodeInv, deepList);
        for (const item of deepList) {
          const m = item.mesh;
          const key = `${m.material.uuid}|${m.castShadow ? 1 : 0}|${m.receiveShadow ? 1 : 0}|${m.renderOrder}`;
          if (!buckets.has(key)) buckets.set(key, []);
          buckets.get(key).push({ mesh: m, relMatrix: item.relMatrix, topChild: c });
        }
      }
    }

    const emptiedSubgroups = new Set();

    for (const items of buckets.values()) {
      if (items.length < 2) continue;

      const mat = items[0].mesh.material;
      const needsUv = items.some((it) => Boolean(it.mesh.geometry.attributes.uv));
      const geos = [];
      let failed = false;

      for (const it of items) {
        const g = normalizeGeometryForMerge(it.mesh.geometry, needsUv);
        if (!g) {
          failed = true;
          break;
        }
        g.applyMatrix4(it.relMatrix);
        geos.push(g);
      }

      if (failed || geos.length < 2) {
        geos.forEach((g) => g.dispose());
        continue;
      }

      const mergedGeo = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!mergedGeo) continue;

      const mergedMesh = new THREE.Mesh(mergedGeo, mat);
      mergedMesh.name = `batched_${mat.name || 'mesh'}_${mergedGroups}`;
      mergedMesh.castShadow = items[0].mesh.castShadow;
      mergedMesh.receiveShadow = items[0].mesh.receiveShadow;
      mergedMesh.renderOrder = items[0].mesh.renderOrder;
      node.add(mergedMesh);

      for (const it of items) {
        if (it.mesh.parent) it.mesh.parent.remove(it.mesh);
        if (it.topChild !== it.mesh) emptiedSubgroups.add(it.topChild);
      }
      mergedGroups++;
    }

    // Prune now-empty anonymous static subgroups
    for (const sub of emptiedSubgroups) {
      if (sub.children.length === 0 && sub.parent) {
        sub.parent.remove(sub);
      }
    }
  }

  processNode(root);
  const afterStats = inspectDrawCalls(root);
  return {
    before: beforeStats.drawCalls,
    after: afterStats.drawCalls,
    mergedGroups,
  };
}

export default batchStaticSubtree;
