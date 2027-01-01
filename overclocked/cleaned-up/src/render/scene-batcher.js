/**
 * Scene batcher: draws everything that stands still together.
 *
 * The penthouse is built from many hundred small meshes that share a few dozen materials. Each one
 * cost a draw call in every pass. Here all meshes of a zone that share a material are baked into one
 * geometry. The original meshes stay in the scene graph untouched (the game code still moves, hides
 * and smashes them); they are only no longer drawn themselves (layers mask 0).
 *
 * Once per frame every source is checked. The moment one moves, is hidden, removed or gets another
 * material, its triangles are taken out of the batch and it draws itself again. When it has stood
 * still for a while it goes back in. So nothing on screen changes, only the number of draw calls.
 */
import * as THREE from 'three';

const PLAIN = new Set([
  'MeshStandardMaterial',
  'MeshPhysicalMaterial',
  'MeshBasicMaterial',
  'MeshLambertMaterial',
  'MeshPhongMaterial',
]);
const MAP_KEYS = [
  'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'bumpMap', 'lightMap',
  'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap', 'sheenColorMap', 'sheenRoughnessMap',
  'specularColorMap', 'specularIntensityMap', 'iridescenceMap', 'iridescenceThicknessMap', 'anisotropyMap', 'specularMap',
];
const RETURN_AFTER = 75; // frames a source has to stand still before it goes back into its batch
const RETURNS_PER_FRAME = 3;

const _n = new THREE.Matrix3();
const _v = new THREE.Vector3();
const _box = new THREE.Box3();

function materialOk(m) {
  if (!m || Array.isArray(m) || !PLAIN.has(m.type)) return false;
  // a material with its own shader code may depend on where a mesh stands; userData.batchSafe says it doesn't
  if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') && !m.userData.batchSafe) return false;
  if (m.transmission > 0 || m.displacementMap || m.wireframe) return false;
  if (m.clippingPlanes && m.clippingPlanes.length) return false;
  if (m.transparent && !(m.blending === THREE.AdditiveBlending && m.depthWrite === false)) return false;
  return true;
}

export function uvChannels(m) {
  let a = false;
  let b = false;
  for (const k of MAP_KEYS) {
    const t = m[k];
    if (!t) continue;
    if (t.channel === 1) b = true;
    else if (t.channel > 1) return null;
    else a = true;
  }
  return { a, b };
}

export function meshOk(o, instanced = false) {
  if (!o.isMesh || (o.isInstancedMesh && !instanced) || o.isSkinnedMesh || o.isBatchedMesh) return false;
  if (Object.prototype.hasOwnProperty.call(o, 'onBeforeRender')) return false;
  if (o.customDepthMaterial || o.customDistanceMaterial) return false;
  if (o.userData && (o.userData.noBatch || o.userData.dynamic)) return false;
  if (o.layers.mask !== 1) return false;
  const g = o.geometry;
  if (!g || !g.attributes || !g.attributes.position || !g.attributes.normal) return false;
  if (g.morphAttributes && Object.keys(g.morphAttributes).length) return false;
  if (g.isInstancedBufferGeometry) return false;
  if (g.drawRange && (g.drawRange.start !== 0 || g.drawRange.count !== Infinity)) return false;
  return materialOk(o.material);
}

export function geoVersion(g) {
  const a = g.attributes;
  return a.position.version + (a.uv ? a.uv.version : 0) + (a.color ? a.color.version : 0) + (g.index ? g.index.version : 0);
}

export class SceneBatcher {
  /** @param {THREE.Scene} scene */
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'SceneBatches';
    this.root.frozenMatrix = true;
    this.sources = [];
    this.batches = [];
    this.nodes = []; // every ancestor whose visibility matters
    this.enabled = true;
    this.stats = { sources: 0, batches: 0, out: 0 };
  }

  /**
   * @param {THREE.Object3D} root   subtree to batch
   * @param {number} depth          ancestors below `root` that split batches (keeps zones apart, so culling still works)
   */
  add(root, { depth = 1, minCount = 2, exclude = null } = {}) {
    this.scene.updateMatrixWorld(true);
    const buckets = new Map();
    const walk = (o, path, level) => {
      if (exclude && exclude(o)) return;
      if (meshOk(o) && !o._batchSource) {
        const m = o.material;
        const uv = uvChannels(m);
        const at = o.geometry.attributes;
        const needColor = m.vertexColors === true;
        const tangent = Boolean(at.tangent && m.normalMap);
        const ok =
          uv && !(uv.a && !at.uv) && !(uv.b && !at.uv1) && !(needColor && !at.color) && at.position.count > 0;
        if (ok) {
          const key = [path, m.uuid, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0, o.renderOrder, uv.a ? 1 : 0, uv.b ? 1 : 0,
            needColor ? at.color.itemSize : 0, tangent ? 1 : 0].join('|');
          let b = buckets.get(key);
          if (!b) buckets.set(key, (b = { list: [], uv: uv.a, uv1: uv.b, color: needColor ? at.color.itemSize : 0, tangent }));
          b.list.push(o);
        }
      }
      const kids = o.children;
      for (let i = 0; i < kids.length; i++) walk(kids[i], level < depth ? `${path}/${i}` : path, level + 1);
    };
    walk(root, root.uuid, 0);
    for (const b of buckets.values()) if (b.list.length >= minCount) this._build(b);
    if (!this.root.parent) this.scene.add(this.root);
    this._collectNodes();
    this.stats.sources = this.sources.length;
    this.stats.batches = this.batches.length;
    return this.stats;
  }

  _build(b) {
    let verts = 0;
    let indices = 0;
    for (const o of b.list) {
      const g = o.geometry;
      verts += g.attributes.position.count;
      indices += g.index ? g.index.count : g.attributes.position.count;
    }
    const first = b.list[0];
    const geo = new THREE.BufferGeometry();
    const make = (name, size) => {
      const attr = new THREE.BufferAttribute(new Float32Array(verts * size), size);
      geo.setAttribute(name, attr);
      return attr;
    };
    const pos = make('position', 3);
    const nor = make('normal', 3);
    const uv = b.uv ? make('uv', 2) : null;
    const uv1 = b.uv1 ? make('uv1', 2) : null;
    const col = b.color ? make('color', b.color) : null;
    const tan = b.tangent ? make('tangent', 4) : null;
    const index = new THREE.BufferAttribute(new Uint32Array(indices), 1);
    geo.setIndex(index);
    const mesh = new THREE.Mesh(geo, first.material);
    mesh.name = 'Batch';
    mesh.frozenMatrix = true;
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    mesh.renderOrder = first.renderOrder;
    mesh.userData.noBatch = true;
    const batch = { mesh, geo, pos, nor, uv, uv1, col, tan, index, live: 0, sources: [] };
    let v = 0;
    let i = 0;
    for (const o of b.list) {
      const g = o.geometry;
      const src = {
        o,
        batch,
        material: o.material,
        geometry: g,
        geoVersion: geoVersion(g),
        parent: o.parent,
        v0: v,
        vn: g.attributes.position.count,
        i0: i,
        in: g.index ? g.index.count : g.attributes.position.count,
        m: new Float64Array(16),
        inside: false,
        still: 0,
        moves: 0,
        hidden: false,
        dead: false,
      };
      o._batchSource = src;
      const copy = (dst, from, size) => {
        if (!dst || !from) return;
        const a = dst.array;
        for (let k = 0; k < src.vn; k++) {
          const at = (v + k) * size;
          a[at] = from.getX(k);
          a[at + 1] = from.getY(k);
          if (size > 2) a[at + 2] = from.getZ(k);
          if (size > 3) a[at + 3] = from.getW(k);
        }
      };
      copy(uv, g.attributes.uv, 2);
      copy(uv1, g.attributes.uv1, 2);
      copy(col, g.attributes.color, b.color);
      v += src.vn;
      i += src.in;
      batch.sources.push(src);
      this.sources.push(src);
      if (this._shown(o)) this._enter(src, true);
    }
    geo.computeBoundingSphere();
    this._bounds(batch);
    mesh.visible = batch.live > 0;
    this.root.add(mesh);
    this.batches.push(batch);
  }

  _bounds(batch) {
    _box.makeEmpty();
    for (const s of batch.sources) {
      if (!s.geometry.boundingBox) s.geometry.computeBoundingBox();
      if (s.inside) _box.union(s._b || (s._b = new THREE.Box3()).copy(s.geometry.boundingBox).applyMatrix4(s.o.matrixWorld));
    }
    if (_box.isEmpty()) return;
    batch.geo.boundingBox = (batch.geo.boundingBox || new THREE.Box3()).copy(_box);
    _box.getBoundingSphere(batch.geo.boundingSphere);
  }

  _shown(o) {
    let n = o;
    let top = null;
    while (n) {
      if (!n.visible) return false;
      top = n;
      n = n.parent;
    }
    return top === this.scene;
  }

  _enter(src, building = false) {
    const { o, batch, v0, vn, i0 } = src;
    const g = src.geometry;
    const e = o.matrixWorld.elements;
    for (let k = 0; k < 16; k++) src.m[k] = e[k];
    _n.getNormalMatrix(o.matrixWorld);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const t = batch.tan ? g.attributes.tangent : null;
    const P = batch.pos.array;
    const N = batch.nor.array;
    for (let k = 0; k < vn; k++) {
      const at = (v0 + k) * 3;
      _v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld);
      P[at] = _v.x;
      P[at + 1] = _v.y;
      P[at + 2] = _v.z;
      _v.fromBufferAttribute(n, k).applyMatrix3(_n).normalize();
      N[at] = _v.x;
      N[at + 1] = _v.y;
      N[at + 2] = _v.z;
      if (t) {
        const w = (v0 + k) * 4;
        _v.fromBufferAttribute(t, k).transformDirection(o.matrixWorld);
        batch.tan.array[w] = _v.x;
        batch.tan.array[w + 1] = _v.y;
        batch.tan.array[w + 2] = _v.z;
        batch.tan.array[w + 3] = t.getW(k);
      }
    }
    const I = batch.index.array;
    const gi = g.index;
    const flip = o.matrixWorld.determinant() < 0;
    for (let k = 0; k < src.in; k += 3) {
      const a = gi ? gi.getX(k) : k;
      const b = gi ? gi.getX(k + 1) : k + 1;
      const c = gi ? gi.getX(k + 2) : k + 2;
      I[i0 + k] = v0 + a;
      I[i0 + k + 1] = v0 + (flip ? c : b);
      I[i0 + k + 2] = v0 + (flip ? b : c);
    }
    src.inside = true;
    src._b = null;
    o.layers.mask = 0;
    batch.live++;
    if (!building) {
      batch.pos.addUpdateRange(v0 * 3, vn * 3);
      batch.nor.addUpdateRange(v0 * 3, vn * 3);
      batch.pos.needsUpdate = true;
      batch.nor.needsUpdate = true;
      if (batch.tan) batch.tan.needsUpdate = true;
      batch.index.addUpdateRange(i0, src.in);
      batch.index.needsUpdate = true;
      batch.mesh.visible = this.enabled;
      this._bounds(batch);
    }
  }

  _leave(src) {
    const { batch } = src;
    batch.index.array.fill(src.v0, src.i0, src.i0 + src.in);
    batch.index.addUpdateRange(src.i0, src.in);
    batch.index.needsUpdate = true;
    src.inside = false;
    src.still = 0;
    src.o.layers.mask = 1;
    batch.live--;
    if (batch.live <= 0) batch.mesh.visible = false;
  }

  _collectNodes() {
    const seen = new Map();
    for (const s of this.sources) {
      const chain = [];
      let n = s.o;
      while (n && n !== this.scene) {
        let rec = seen.get(n);
        if (!rec) seen.set(n, (rec = { o: n, visible: n.visible, parent: n.parent, stamp: 0, list: [] }));
        chain.push(rec);
        n = n.parent;
      }
      s.chain = chain;
      s.dirtyVis = false;
      for (const rec of chain) rec.list.push(s);
    }
    this.nodes = [...seen.values()];
  }

  /** Call once per frame after scene.updateMatrixWorld(). */
  update() {
    if (!this.enabled) return;
    // 1. visibility and removal, anywhere up the tree
    const nodes = this.nodes;
    for (let i = 0; i < nodes.length; i++) {
      const r = nodes[i];
      const o = r.o;
      if (o.visible !== r.visible || o.parent !== r.parent) {
        r.visible = o.visible;
        r.parent = o.parent;
        for (let k = 0; k < r.list.length; k++) r.list[k].dirtyVis = true;
      }
    }
    // 2. every source
    const list = this.sources;
    let returns = RETURNS_PER_FRAME;
    let out = 0;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.dead) continue;
      const o = s.o;
      if (s.dirtyVis) {
        s.dirtyVis = false;
        s.hidden = !this._shown(o);
        if (s.hidden && s.inside) this._leave(s);
      }
      if (s.hidden) continue;
      const e = o.matrixWorld.elements;
      const m = s.m;
      const moved =
        e[12] !== m[12] || e[13] !== m[13] || e[14] !== m[14] || e[0] !== m[0] || e[1] !== m[1] || e[2] !== m[2] ||
        e[4] !== m[4] || e[5] !== m[5] || e[6] !== m[6] || e[8] !== m[8] || e[9] !== m[9] || e[10] !== m[10];
      const changed = o.geometry !== s.geometry || geoVersion(s.geometry) !== s.geoVersion;
      const other = o.material !== s.material;
      if (s.inside) {
        if (changed) {
          this._leave(s);
          s.dead = true;
        } else if (other) {
          this._leave(s);
        } else if (moved) {
          this._leave(s);
          s.moves++;
          for (let k = 0; k < 16; k++) m[k] = e[k];
        }
      } else {
        out++;
        if (changed) {
          s.dead = true;
        } else if (moved || other) {
          s.still = 0;
          for (let k = 0; k < 16; k++) m[k] = e[k];
        } else if (++s.still > RETURN_AFTER * (1 + s.moves * 4) && returns > 0) {
          returns--;
          this._enter(s);
        }
      }
    }
    this.stats.out = out;
  }

  /** For comparisons: false draws every mesh on its own again. */
  setEnabled(on) {
    this.enabled = on;
    for (const s of this.sources) if (s.inside) s.o.layers.mask = on ? 0 : 1;
    for (const b of this.batches) b.mesh.visible = on && b.live > 0;
  }
}
