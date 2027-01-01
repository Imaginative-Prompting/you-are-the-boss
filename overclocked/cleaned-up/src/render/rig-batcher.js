/**
 * Rig batcher: draws an articulated model (boss, chair, seraph, employee) with one draw call per material.
 *
 * The models are built from many small rigid parts hanging on joints. All parts that share a material
 * become one mesh whose "bones" are the original parts themselves, one per part, weight 1. The parts keep
 * living in the scene graph: animation, hiding and detaching work as before, only the drawing is shared.
 */
import * as THREE from 'three';
import { meshOk, uvChannels, geoVersion } from './scene-batcher.js';

const _a = new THREE.Matrix4();
const _b = new THREE.Matrix4();
const _m3 = new THREE.Matrix3();
const _v = new THREE.Vector3();

/**
 * Plain materials (one color, no pictures on them) differ only in numbers. Parts wearing them share one
 * material that looks its color, roughness, metalness and glow up in a small table, per part. The table is
 * filled from the original materials every picture, so hit flashes and pulses on them keep working.
 */
const PLAIN_MAPS = [
  'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'lightMap', 'envMap', 'displacementMap',
];
function plain(m) {
  if (m.type !== 'MeshStandardMaterial' || m.transparent || m.opacity < 1 || m.vertexColors || m.flatShading || m.alphaTest > 0) return false;
  if (m.side !== THREE.FrontSide || m.blending !== THREE.NormalBlending || !m.depthWrite || !m.depthTest || m.polygonOffset || !m.fog) return false;
  if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') || m.stencilWrite || !m.toneMapped || !m.visible) return false;
  for (const k of PLAIN_MAPS) if (m[k]) return false;
  return true;
}

class Palette {
  constructor(bumpMap, bumpScale) {
    this.sources = [];
    this.data = null;
    this.texture = null;
    this.uniform = { value: null };
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1 });
    if (bumpMap) {
      m.bumpMap = bumpMap;
      m.bumpScale = bumpScale;
    }
    m.name = 'palette';
    m.customProgramCacheKey = () => 'rig-palette-1';
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uPalette = this.uniform;
      shader.vertexShader = `attribute float aPal;\nuniform highp sampler2D uPalette;\nvarying vec4 vPalA;\nvarying vec4 vPalB;\n${shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vPalA = texelFetch( uPalette, ivec2( int( aPal + 0.5 ), 0 ), 0 );
        vPalB = texelFetch( uPalette, ivec2( int( aPal + 0.5 ), 1 ), 0 );`
      )}`;
      shader.fragmentShader = `varying vec4 vPalA;\nvarying vec4 vPalB;\n${shader.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vPalA.rgb;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= vPalA.a;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= vPalB.a;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vPalB.rgb;')}`;
    };
    this.material = m;
  }

  indexOf(material) {
    let i = this.sources.indexOf(material);
    if (i < 0) i = this.sources.push(material) - 1;
    return i;
  }

  finish() {
    const n = this.sources.length;
    this.data = new Float32Array(n * 8);
    this.texture = new THREE.DataTexture(this.data, n, 2, THREE.RGBAFormat, THREE.FloatType);
    this.texture.needsUpdate = true;
    this.uniform.value = this.texture;
    this.update();
  }

  update() {
    const d = this.data;
    const n = this.sources.length;
    let dirty = false;
    const put = (i, v) => {
      const x = Math.fround(v);
      if (d[i] !== x) {
        d[i] = x;
        dirty = true;
      }
    };
    for (let i = 0; i < n; i++) {
      const m = this.sources[i];
      const a = i * 4;
      const b = (n + i) * 4;
      const g = m.emissiveIntensity;
      put(a, m.color.r); put(a + 1, m.color.g); put(a + 2, m.color.b); put(a + 3, m.roughness);
      put(b, m.emissive.r * g); put(b + 1, m.emissive.g * g); put(b + 2, m.emissive.b * g); put(b + 3, m.metalness);
    }
    if (dirty) this.texture.needsUpdate = true;
  }

  dispose() {
    this.texture?.dispose();
    this.material.dispose();
  }
}

class PartSkeleton extends THREE.Skeleton {
  // The batcher fills the matrices once per frame; the per-pass update of three has nothing left to do.
  update() {}
}

export class RigBatch {
  constructor(scene, root, { minCount = 2, name = 'RigBatch' } = {}) {
    this.scene = scene;
    this.source = root;
    this.parts = [];
    this.meshes = [];
    this.palettes = [];
    this.group = new THREE.Group();
    this.group.name = name;
    this.group.frozenMatrix = true;
    this.group.userData.noBatch = true;
    this.disposed = false;
    this._build(minCount);
  }

  _build(minCount) {
    const { source } = this;
    source.updateWorldMatrix(true, true);
    const buckets = new Map();
    const palettes = new Map();
    source.traverse((o) => {
      if (!meshOk(o, true) || o._batchSource) return;
      // a small set of instances (the chair's five casters) counts as that many parts
      if (o.isInstancedMesh && (o.instanceColor || o.count < 1 || o.count > 24)) return;
      const m = o.material;
      const at = o.geometry.attributes;
      const uv = uvChannels(m);
      const needColor = m.vertexColors === true;
      const tangent = Boolean(at.tangent && m.normalMap);
      if (!uv || (uv.a && !at.uv) || (uv.b && !at.uv1) || (needColor && !at.color)) return;
      if (Math.abs(o.matrixWorld.determinant()) < 1e-12) return;
      const flip = o.matrixWorld.determinant() < 0;
      let palette = null;
      if (plain(m) && (!m.bumpMap || at.uv)) {
        const pk = m.bumpMap ? `${m.bumpMap.uuid}|${m.bumpScale}` : 'none';
        palette = palettes.get(pk);
        if (!palette) palettes.set(pk, (palette = new Palette(m.bumpMap, m.bumpScale)));
      }
      const key = [palette ? palette.material.uuid : m.uuid, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0, o.renderOrder, uv.a ? 1 : 0, uv.b ? 1 : 0,
        needColor ? at.color.itemSize : 0, tangent ? 1 : 0].join('|');
      let b = buckets.get(key);
      if (!b) buckets.set(key, (b = { list: [], uv: uv.a, uv1: uv.b, color: needColor ? at.color.itemSize : 0, tangent, palette }));
      if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) b.list.push({ o, flip, inst: i });
      else b.list.push({ o, flip, inst: -1 });
    });
    const used = [];
    for (const b of buckets.values()) if (b.list.length >= minCount) used.push(b);
    if (!used.length) return;
    for (const b of used) {
      for (const it of b.list) {
        it.bone = this.parts.length;
        const part = {
          o: it.o, material: it.o.material, geometry: it.o.geometry, version: geoVersion(it.o.geometry), own: false, dead: false, shown: false, bone: it.bone, inst: it.inst, solid: !it.o.material.transparent,
        };
        it.o._batchSource = part;
        it.o.layers.mask = 0;
        this.parts.push(part);
      }
    }
    const inverses = this.parts.map(() => new THREE.Matrix4());
    this.skeleton = new PartSkeleton(this.parts.map((p) => p.o), inverses);
    this.skeleton.computeBoneTexture();
    this.skeleton.boneMatrices.fill(0);
    for (const b of used) this._mesh(b);
    for (const p of palettes.values()) {
      if (!p.sources.length) continue;
      p.finish();
      this.palettes.push(p);
    }
    this.scene.add(this.group);
    this.update(true);
  }

  _mesh(b) {
    let verts = 0;
    let indices = 0;
    for (const { o } of b.list) {
      verts += o.geometry.attributes.position.count;
      indices += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count;
    }
    const geo = new THREE.BufferGeometry();
    const make = (name, size, Arr = Float32Array) => {
      const attr = new THREE.BufferAttribute(new Arr(verts * size), size);
      geo.setAttribute(name, attr);
      return attr.array;
    };
    const P = make('position', 3);
    const N = make('normal', 3);
    const U = b.uv ? make('uv', 2) : null;
    const U1 = b.uv1 ? make('uv1', 2) : null;
    const C = b.color ? make('color', b.color) : null;
    const T = b.tangent ? make('tangent', 4) : null;
    const S = make('skinIndex', 4, Uint16Array);
    const W = make('skinWeight', 4);
    const L = b.palette ? make('aPal', 1) : null;
    const I = new Uint32Array(indices);
    let v = 0;
    let at = 0;
    for (const { o, flip, bone, inst } of b.list) {
      const g = o.geometry;
      const color = L ? b.palette.indexOf(o.material) : 0;
      const A = g.attributes;
      const n = A.position.count;
      // Normals: the shader turns them with the part's matrix. Baking (M'M)^-1 in makes that exact for scaled parts too.
      _a.copy(o.matrixWorld);
      if (inst >= 0) _a.multiply(_b.fromArray(o.instanceMatrix.array, inst * 16));
      _a.setPosition(0, 0, 0);
      _b.copy(_a).transpose().multiply(_a).invert();
      _m3.setFromMatrix4(_b);
      for (let k = 0; k < n; k++) {
        const i = v + k;
        P[i * 3] = A.position.getX(k);
        P[i * 3 + 1] = A.position.getY(k);
        P[i * 3 + 2] = A.position.getZ(k);
        _v.fromBufferAttribute(A.normal, k).applyMatrix3(_m3).normalize();
        N[i * 3] = _v.x;
        N[i * 3 + 1] = _v.y;
        N[i * 3 + 2] = _v.z;
        if (U) { U[i * 2] = A.uv.getX(k); U[i * 2 + 1] = A.uv.getY(k); }
        if (U1) { U1[i * 2] = A.uv1.getX(k); U1[i * 2 + 1] = A.uv1.getY(k); }
        if (C) {
          C[i * b.color] = A.color.getX(k);
          C[i * b.color + 1] = A.color.getY(k);
          C[i * b.color + 2] = A.color.getZ(k);
          if (b.color > 3) C[i * b.color + 3] = A.color.getW(k);
        }
        if (T) {
          T[i * 4] = A.tangent.getX(k); T[i * 4 + 1] = A.tangent.getY(k); T[i * 4 + 2] = A.tangent.getZ(k); T[i * 4 + 3] = A.tangent.getW(k);
        }
        if (L) L[i] = color;
        S[i * 4] = bone;
        W[i * 4] = 1;
      }
      const gi = g.index;
      const count = gi ? gi.count : n;
      for (let k = 0; k < count; k += 3) {
        const x = gi ? gi.getX(k) : k;
        const y = gi ? gi.getX(k + 1) : k + 1;
        const z = gi ? gi.getX(k + 2) : k + 2;
        I[at++] = v + x;
        I[at++] = v + (flip ? z : y);
        I[at++] = v + (flip ? y : z);
      }
      v += n;
    }
    geo.setIndex(new THREE.BufferAttribute(I, 1));
    const first = b.list[0].o;
    const mesh = new THREE.SkinnedMesh(geo, b.palette ? b.palette.material : first.material);
    mesh.name = `${this.group.name}:${mesh.material.name || mesh.material.type}`;
    mesh.frustumCulled = false;
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    mesh.renderOrder = first.renderOrder;
    mesh.userData.noBatch = true;
    mesh.frozenMatrix = true;
    mesh.bind(this.skeleton, new THREE.Matrix4());
    this.meshes.push(mesh);
    this.group.add(mesh);
  }

  /** Once per frame, after the scene's matrices are up to date. */
  update(first = false) {
    if (this.disposed || !this.skeleton) return;
    let n = this.source;
    let top = null;
    while (n && n.visible) {
      top = n;
      n = n.parent;
    }
    const on = !n && top === this.scene;
    this.group.visible = on;
    if (!on && !first) return;
    const M = this.skeleton.boneMatrices;
    const parts = this.parts;
    let dirty = first;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.dead) continue;
      const o = p.o;
      const at = p.bone * 16;
      if (o.geometry !== p.geometry || geoVersion(o.geometry) !== p.version) {
        p.dead = true;
        o.layers.mask = 1;
        for (let k = 0; k < 16; k++) M[at + k] = 0;
        dirty = true;
        continue;
      }
      let show = true;
      let q = o;
      while (q && q !== this.source) {
        if (!q.visible) show = false;
        q = q.parent;
      }
      if (p.inst >= o.count) show = false;
      // another material (a hit flash, say) or hung somewhere else: the part draws itself for as long as that lasts
      const own = o.material !== p.material || !q || (p.solid && (o.material.transparent || o.material.opacity < 1)) || (p.inst >= 0 && o.instanceColor?.version > 0);
      if (own !== p.own) {
        p.own = own;
        o.layers.mask = own ? 1 : 0;
      }
      if (own || !show) {
        if (p.shown) {
          for (let k = 0; k < 16; k++) M[at + k] = 0;
          p.shown = false;
          dirty = true;
        }
        continue;
      }
      p.shown = true;
      let e = o.matrixWorld.elements;
      if (p.inst >= 0) e = _a.multiplyMatrices(o.matrixWorld, _b.fromArray(o.instanceMatrix.array, p.inst * 16)).elements;
      for (let k = 0; k < 16; k++) {
        const x = Math.fround(e[k]);
        if (M[at + k] !== x) {
          M[at + k] = x;
          dirty = true;
        }
      }
    }
    if (dirty) this.skeleton.boneTexture.needsUpdate = true;
    for (const p of this.palettes) p.update();
  }

  /** For comparisons: false draws every part on its own again. */
  setEnabled(on) {
    for (const p of this.parts) if (!p.dead && !p.own) p.o.layers.mask = on ? 0 : 1;
    for (const m of this.meshes) m.visible = on;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const p of this.parts) {
      p.o.layers.mask = 1;
      p.o._batchSource = null;
    }
    this.group.removeFromParent();
    for (const m of this.meshes) m.geometry.dispose();
    for (const p of this.palettes) p.dispose();
    this.skeleton?.dispose();
  }
}
