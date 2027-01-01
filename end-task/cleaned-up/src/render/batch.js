// Things that share a material are drawn together (s7). One draw call instead of dozens, the same picture.
//   const b = batch(G, [root, …], { patched: (mat) => bool, max: 6000 })
// The originals stay in the scene and stay the truth: whoever moves, hides, breaks or removes one goes on doing exactly that. They only stop drawing
// themselves (layers.test says no; a clone of one draws normally); a copy of their triangles sits in one skinned mesh per material, and its "bones" are the originals' own matrices.
// Hidden or removed: the triangles collapse to nothing. Another material or geometry on an original: it leaves the batch and draws itself again.
import * as THREE from 'three';

const ONE = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3();
const MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'aoMap', 'lightMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap', 'sheenColorMap', 'sheenRoughnessMap', 'specularColorMap', 'specularIntensityMap', 'transmissionMap', 'displacementMap', 'iridescenceMap', 'anisotropyMap'];
const KNOWN = new Set(['position', 'normal', 'uv', 'color']);
// the same material seen through a second name: three keeps one shader per material and would look it up anew at every change between a batch and a single piece
const linked = (m) => { const l = Object.create(m); const t = new THREE.Material(); Object.defineProperties(l, { id: { value: t.id }, uuid: { value: t.uuid }, _listeners: { value: undefined, writable: true } }); return l; };
// a taken piece doesn't draw itself in the game's own scene; put into another one (a portrait) it does
const never = function (l) { let p = this.of; while (p.parent) p = p.parent; return p !== this.home && THREE.Layers.prototype.test.call(this, l); };
const isTaken = (o) => o.layers.test === never, take = (o, home) => { o.layers.of = o; o.layers.home = home; o.layers.test = never; }, give = (o) => { delete o.layers.test; delete o.layers.of; delete o.layers.home; };
const isPatched = (m) => m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile;

// the pieces' own matrices, straight into the bone texture; nothing is sent while nothing moves
class Pieces extends THREE.Skeleton {
  constructor(src, scene) { super(src.map((s) => s.mesh), src.map(() => ONE)); this.src = src; this.scene = scene; this.version = 0; this.boneMatrices.fill(0); this.seen = new Map(); }
  shown(o) { // is this node drawn at all? asked once per parent and picture
    let k = this.seen.get(o); if (k !== undefined) return k;
    k = o === this.scene ? o.visible : !!o && o.visible && !!o.parent && this.shown(o.parent); this.seen.set(o, k); return k;
  }
  update() {
    const B = this.boneMatrices, src = this.src; let dirty = false, any = false; this.seen.clear();
    for (let i = 0, o = 0; i < src.length; i++, o += 16) {
      const s = src[i], m = s.mesh;
      if (s.out || !m.visible || !m.layers.mask || !m.parent || !this.shown(m.parent)) { if (B[o + 15] !== 0) { B.fill(0, o, o + 16); dirty = true; } continue; }
      any = true; const e = m.matrixWorld.elements, a = s.ix, b = s.iy, c = s.iz;
      if (B[o + 15] === 1 && B[o + 12] === Math.fround(e[12]) && B[o + 13] === Math.fround(e[13]) && B[o + 14] === Math.fround(e[14]) && B[o] === Math.fround(e[0] * a) && B[o + 1] === Math.fround(e[1] * a) && B[o + 2] === Math.fround(e[2] * a) && B[o + 4] === Math.fround(e[4] * b) && B[o + 5] === Math.fround(e[5] * b) && B[o + 6] === Math.fround(e[6] * b) && B[o + 8] === Math.fround(e[8] * c) && B[o + 10] === Math.fround(e[10] * c)) continue;
      s.n++;
      B[o] = e[0] * a; B[o + 1] = e[1] * a; B[o + 2] = e[2] * a; B[o + 3] = 0; B[o + 4] = e[4] * b; B[o + 5] = e[5] * b; B[o + 6] = e[6] * b; B[o + 7] = 0; B[o + 8] = e[8] * c; B[o + 9] = e[9] * c; B[o + 10] = e[10] * c; B[o + 11] = 0; B[o + 12] = e[12]; B[o + 13] = e[13]; B[o + 14] = e[14]; B[o + 15] = 1; dirty = true;
    }
    this.any = any; if (dirty) { this.version++; if (this.owner) this.owner.userData.rev = this.version; if (this.boneTexture) this.boneTexture.needsUpdate = true; }
  }
}

function fits(o, opts) {
  const m = o.material, g = o.geometry;
  if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || !o.layers.mask || isTaken(o) || o.userData.noBatch || o.userData.lod || !m || Array.isArray(m) || !g?.attributes?.position || !g.attributes.normal) return false;
  if (m.transparent || m.isShaderMaterial || m.isRawShaderMaterial || m.transmission > 0 || m.visible === false || (isPatched(m) && !opts.patched?.(m))) return false;
  if (o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || o.onAfterRender !== THREE.Object3D.prototype.onAfterRender || o.customDepthMaterial || o.customDistanceMaterial || g.morphAttributes.position) return false;
  if (g.drawRange.start !== 0 || g.drawRange.count !== Infinity || g.attributes.position.usage !== THREE.StaticDrawUsage) return false;
  for (const k in g.attributes) { if (g.attributes[k].isInterleavedBufferAttribute || g.attributes[k].isInstancedBufferAttribute) return false; if (!KNOWN.has(k) && k !== 'uv1') return false; }
  if (m.vertexColors && !g.attributes.color) return false; if (MAPS.some((k) => m[k]?.channel > 0)) return false;
  S.setFromMatrixScale(o.matrixWorld); if (Math.min(S.x, S.y, S.z) < 1e-3 * Math.max(S.x, S.y, S.z, 1e-3)) return false; // folded away flat right now
  return (g.index ? g.index.count : g.attributes.position.count) / 3 <= (opts.max || 6000);
}

export function batch(G, roots, opts = {}) {
  const scene = G.scene, groups = new Map(); scene.updateMatrixWorld();
  const walk = (o) => { if (!o.visible || opts.skip?.(o)) return; if (fits(o, opts)) { const m = o.material, c = m.vertexColors ? o.geometry.attributes.color.itemSize : 0, k = [m.uuid, o.castShadow, o.receiveShadow, o.layers.mask, o.renderOrder, c].join(); (groups.get(k) || groups.set(k, []).get(k)).push(o); } for (const c of o.children) walk(c); };
  for (const r of roots) if (r) { let p = r.parent, ok = true; while (p) { if (!p.visible) ok = false; p = p.parent; } if (ok) walk(r); }
  const out = { meshes: [], src: [], group: new THREE.Group() }; out.group.name = opts.name || 'batches'; out.group.matrixAutoUpdate = false;
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const mat = list[0].material, uv = MAPS.some((k) => mat[k]) || isPatched(mat), cs = mat.vertexColors ? list[0].geometry.attributes.color.itemSize : 0;
    let nv = 0, ni = 0; for (const o of list) { nv += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), tuv = uv ? new Float32Array(nv * 2) : null, col = cs ? new Float32Array(nv * cs) : null, si = new Uint16Array(nv * 4), sw = new Uint8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), src = []; let v = 0, i0 = 0;
    for (const o of list) {
      const g = o.geometry, a = g.attributes, n = a.position.count, s = { mesh: o, mat, geo: g, ver: a.position.version, ix: 1, iy: 1, iz: 1, out: false, n: 0, k: 0 };
      o.matrixWorld.decompose(P, Q, S); let sx = 1, sy = 1, sz = 1; const u = Math.cbrt(Math.abs(S.x * S.y * S.z)) || 1;
      if (S.x < 0 || Math.max(Math.abs(S.x), S.y, S.z) - Math.min(Math.abs(S.x), S.y, S.z) > u * .002) { sx = S.x / u; sy = S.y / u; sz = S.z / u; s.ix = 1 / sx; s.iy = 1 / sy; s.iz = 1 / sz; } // stretched or mirrored: into the points, so that the light on it stays right
      for (let k = 0; k < n; k++) { const q = (v + k) * 3; pos[q] = a.position.getX(k) * sx; pos[q + 1] = a.position.getY(k) * sy; pos[q + 2] = a.position.getZ(k) * sz; V.set(a.normal.getX(k) / sx, a.normal.getY(k) / sy, a.normal.getZ(k) / sz).normalize(); nor[q] = V.x; nor[q + 1] = V.y; nor[q + 2] = V.z;
        if (uv && a.uv) { tuv[(v + k) * 2] = a.uv.getX(k); tuv[(v + k) * 2 + 1] = a.uv.getY(k); } if (cs) for (let c = 0; c < cs; c++) col[(v + k) * cs + c] = a.color.getComponent(k, c); si[(v + k) * 4] = src.length; sw[(v + k) * 4] = 255; }
      const c = g.index ? g.index.count : n, flip = sx * sy * sz < 0; for (let k = 0; k < c; k += 3) { const A = g.index ? g.index.getX(k) : k, B = g.index ? g.index.getX(k + 1) : k + 1, C = g.index ? g.index.getX(k + 2) : k + 2; idx[i0 + k] = v + A; idx[i0 + k + 1] = v + (flip ? C : B); idx[i0 + k + 2] = v + (flip ? B : C); }
      v += n; i0 += c; src.push(s);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(tuv, 2)); if (cs) geo.setAttribute('color', new THREE.BufferAttribute(col, cs));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e3); geo.boundingBox = new THREE.Box3(new THREE.Vector3(-1e3, -1e3, -1e3), new THREE.Vector3(1e3, 1e3, 1e3));
    const m = new THREE.SkinnedMesh(geo, linked(mat)), sk = new Pieces(src, scene); m.name = 'batch:' + (list[0].name || mat.name || mat.type); m.bindMode = THREE.DetachedBindMode; m.bind(sk, ONE); m.boundingSphere = geo.boundingSphere.clone(); m.boundingBox = geo.boundingBox.clone();
    m.frustumCulled = !opts.mover; m.matrixAutoUpdate = false; m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.layers.mask = list[0].layers.mask; m.renderOrder = list[0].renderOrder; m.userData.trim = true; Object.defineProperty(m.userData, 'batch', { value: sk, enumerable: false }); m.userData.rev = 0; /* hidden: clone() writes userData as JSON */ m.userData.mover = !!opts.mover; sk.owner = m;
    m.raycast = (rc, hits) => { for (const s of src) if (!s.out && s.mesh.visible) s.mesh.raycast(rc, hits); };
    for (const s of src) { s.mesh.userData.trim = true; take(s.mesh, scene); }
    out.meshes.push(m); out.src.push(...src); out.group.add(m);
  }
  const BOX = new THREE.Box3(), B1 = new THREE.Sphere(); let tk = 0;
  const around = (m) => { BOX.makeEmpty(); for (const s of m.userData.batch.src) if (!s.out && s.mesh.visible) { if (!s.geo.boundingSphere) s.geo.computeBoundingSphere(); B1.copy(s.geo.boundingSphere).applyMatrix4(s.mesh.matrixWorld); BOX.expandByPoint(V.copy(B1.center).addScalar(B1.radius)); BOX.expandByPoint(V.copy(B1.center).addScalar(-B1.radius)); } if (!BOX.isEmpty()) { BOX.getBoundingSphere(m.boundingSphere); m.boundingSphere.radius += 1.5; } };
  const leave = (s) => { s.out = true; give(s.mesh); };
  /** once per picture, after everything moved: who left, and is anything of it left to draw */
  out.tick = () => { const look = ++tk % 12 === 1; for (const m of out.meshes) { if (look && m.frustumCulled) around(m); const sk = m.userData.batch; if (look && !opts.mover) for (const s of sk.src) { s.k = s.n > 9 ? s.k + 1 : 0; s.n = 0; if (s.k > 25 && !s.out) leave(s); } /* never stands still (the mouse, the robot): it draws itself, or the whole batch would be drawn into the shadow again every picture */ const N = sk.src.length, step = opts.mover ? 1 : 6; for (let i = step > 1 ? tk % step : 0; i < N; i += step) { const s = sk.src[i]; if (!s.out && (s.mesh.material !== s.mat || s.mesh.geometry !== s.geo || s.geo.attributes.position.version !== s.ver)) leave(s); } sk.seen.clear(); let any = false; for (const s of sk.src) if (!s.out && s.mesh.visible && s.mesh.parent && sk.shown(s.mesh.parent)) { any = true; break; } m.visible = out.on !== false && any; } };
  /** false: everything draws itself again (to compare the two pictures) */
  out.enable = (on) => { out.on = on; for (const s of out.src) if (!s.out) { if (on) take(s.mesh, scene); else give(s.mesh); } out.tick(); };
  out.dispose = () => { for (const s of out.src) if (!s.out) leave(s); for (const m of out.meshes) { m.geometry.dispose(); m.skeleton.dispose(); } out.group.removeFromParent(); out.meshes.length = 0; };
  scene.add(out.group); out.tick(); return out;
}
