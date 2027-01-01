// Shared pivots use absolute positions from the character drawing, in meters.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function createRig() {
  const rig = {dyers:[]};
  const anchors = {};
  function add(name, parent, x = 0, y = 0, z = 0, group = false) {
    const part = rig[name] = group ? new T.Group() : new T.Bone();
    part.name = name;
    anchors[name] = new T.Vector3(x, y, z);
    part.position.copy(anchors[name]);
    if (parent) {
      rig[parent].add(part);
      part.position.sub(anchors[parent]);
    }
  }
  add('root', null, 0,0,0,true);
  add('human','root',0,0,0,true);
  add('seraph','root',0,0,0,true);
  add('base','human');
  add('spin','human');
  add('seat','spin',0,.50,0);
  add('hips','seat',0,.60,0);
  add('chest','seat',0,.635,.045);
  add('head','chest',0,1.245,.095);
  for (const side of ['l','r']) {
    const sign = side === 'l' ? 1 : -1;
    add(side+'Shoulder','chest',sign*.245,1.104,.06);
    add(side+'Elbow',side+'Shoulder',sign*.325,.779,.08);
    add(side+'Hand',side+'Elbow',sign*.325,.777,-.194);
    add(side+'Thigh','hips',sign*.119,.60,0);
    add(side+'Knee',side+'Thigh',sign*.17,.565,-.442);
    add(side+'Ankle',side+'Knee',sign*.182,.112,-.50);
  }
  rig.root.updateMatrixWorld(true);
  return rig;
}

export function createMaterials() {
  const finish = (color, metalness, roughness, extras = {}) =>
    new T.MeshStandardMaterial({color,metalness,roughness,...extras});
  const materials = {
    gold:finish(0xe1aa5e,.81,.29),
    lightGold:finish(0xffd996,.75,.23),
    darkGold:finish(0x93612d,.74,.36),
    plum:finish(0x562549,.07,.60),
    ink:finish(0x111626,.17,.32),
    leather:finish(0x19172a,.1,.42),
    ivory:finish(0xfff0cf,.02,.62),
    skin:finish(0xbd7756,.01,.64),
    glow:finish(0xffeaca,.12,.3,{emissive:0xffbd52,emissiveIntensity:2.25})
  };
  for (const [k,m] of Object.entries(materials)) m.name = 'Voss '+k;
  return materials;
}

// Only bake local meshes that stay rigid relative to each other. Keep named
// bones, bind matrices, moving props and custom vertex buffers intact.
export function batchRig(root) {
  const groups = [];
  root.traverse(parent => {
    if (parent.children.length > 1) groups.push(parent);
  });
  for (const parent of groups) {
    const batches = new Map();
    for (const child of parent.children) {
      if (!child.isMesh || !child.visible || child.isSkinnedMesh ||
          child.isInstancedMesh || child.children.length || child.userData.dynamic ||
          Array.isArray(child.material) || child.material.transparent ||
          child.morphTargetInfluences || child.scale.x * child.scale.y * child.scale.z < 0) continue;
      const geo = child.geometry;
      if (geo.drawRange.count !== Infinity || geo.isInstancedBufferGeometry) continue;
      const attrs = Object.entries(geo.attributes);
      if (attrs.some(([, a])=>a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute)) continue;
      const key = [child.material.id, child.renderOrder, child.layers.mask, !!geo.index,
        ...attrs.map(([key,a])=>[key,a.itemSize,a.normalized,a.array.constructor.name].join('/')).sort()].join(':');
      if (!batches.has(key)) batches.set(key,[]);
      batches.get(key).push(child);
    }
    for (const set of batches.values()) {
      if (set.length < 2) continue;
      const geos = set.map(child => {
        if (child.matrixAutoUpdate) child.updateMatrix();
        return child.geometry.clone().applyMatrix4(child.matrix);
      });
      const geometry = mergeGeometries(geos);
      for (const g of geos) g.dispose();
      if (!geometry) continue;
      const exemplar = set[0];
      const batch = new T.Mesh(geometry,exemplar.material);
      batch.name = exemplar.name;
      batch.renderOrder = exemplar.renderOrder;
      batch.layers.mask = exemplar.layers.mask;
      parent.remove(...set);
      parent.add(batch);
    }
  }
  root.traverse(o => {
    if (!o.isMesh || o.userData.noShadow) return;
    if (o.material?.transparent || o.material?.isMeshBasicMaterial) return;
    o.castShadow = true;
    o.receiveShadow = true;
  });
}
