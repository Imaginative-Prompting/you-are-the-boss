/**
 * Drawing only what can be seen.
 *
 * 1. three.js draws see-through, two-sided surfaces twice (back, then front) and rebuilds the material's
 *    program key both times. For the flat glows, cards and rings of this game both ways look the same, so
 *    every material is drawn in one pass.
 * 2. The attacks keep their glows, rings and shards ready between two casts, at opacity 0 or scale 0. They
 *    can't be seen but were still sent to the graphics chip each picture. They sleep until they show.
 *
 * `visible` belongs to the code that animates these things, so sleeping happens on a layer no camera looks at.
 */
import * as THREE from 'three';

const ASLEEP = 1 << 20;
const RECOLLECT_EVERY = 40;
const NOT_MINE = /^(prism-penthouse-arena|boss_animator_root|CoreRendererLightingRig|PointLightPool)/;

if (!Object.getOwnPropertyDescriptor(THREE.Material.prototype, 'forceSinglePass')) {
  Object.defineProperty(THREE.Material.prototype, 'forceSinglePass', {
    configurable: true,
    get() {
      return true;
    },
    set() {},
  });
}

/** True when no instance has a size (all parked at scale 0). Read again only after the matrices changed. */
function instancesEmpty(item, o) {
  const attr = o.instanceMatrix;
  if (item.version === attr.version && item.count === o.count) return item.empty;
  item.version = attr.version;
  item.count = o.count;
  const a = attr.array;
  let empty = true;
  for (let i = 0, k = 0; i < o.count; i++, k += 16) {
    const x = Math.abs(a[k]) + Math.abs(a[k + 1]) + Math.abs(a[k + 2]);
    if (x > 1e-4) {
      const z = Math.abs(a[k + 8]) + Math.abs(a[k + 9]) + Math.abs(a[k + 10]);
      const y = Math.abs(a[k + 4]) + Math.abs(a[k + 5]) + Math.abs(a[k + 6]);
      if (y + z > 1e-4) {
        empty = false;
        break;
      }
    }
  }
  item.empty = empty;
  return empty;
}

export class DrawSleeper {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this._age = RECOLLECT_EVERY;
    this._due = true;
    this.asleep = 0;
    const before = scene.onBeforeRender;
    scene.onBeforeRender = (...args) => {
      before?.apply(scene, args);
      if (this._due) {
        this._due = false;
        this.run();
      }
    };
  }

  /** Once per picture: look again before the next one is drawn. */
  tick() {
    this._due = true;
  }

  _collect() {
    const known = new Map();
    for (const it of this.items) known.set(it.o, it);
    const items = [];
    const visit = (o) => {
      const m = o.material;
      if (m && !Array.isArray(m) && o.layers.mask !== 0 && o.geometry) {
        const u = m.isShaderMaterial && m.transparent ? m.uniforms?.uOpacity || m.uniforms?.uAlpha || null : null;
        const fades = !m.isShaderMaterial && m.transparent;
        const g = o.geometry;
        if (u || fades || o.isInstancedMesh || g.isInstancedBufferGeometry || g.drawRange.count !== Infinity) {
          const it = known.get(o) || { o, u: null, fades: false, version: -1, count: -1, empty: false, off: false };
          it.u = u && typeof u.value === 'number' ? u : null;
          it.fades = fades;
          items.push(it);
        }
      }
      for (const c of o.children) visit(c);
    };
    for (const c of this.scene.children) {
      if (NOT_MINE.test(c.name) || c.children[0]?.name?.startsWith?.('employee_rig')) continue;
      visit(c);
    }
    this.items = items;
  }

  run() {
    if (++this._age >= RECOLLECT_EVERY) {
      this._age = 0;
      this._collect();
    }
    let asleep = 0;
    for (const it of this.items) {
      const o = it.o;
      if (!o.visible || o.layers.mask === 0) continue; // mask 0: drawn by a batch
      const m = o.material;
      let off = false;
      if (it.fades && m.opacity <= 0.0015) off = true;
      else if (it.u && it.u.value <= 0.0015) off = true;
      else if (o.scale.x === 0 && o.scale.z === 0) off = true;
      else if (o.isInstancedMesh && (o.count === 0 || instancesEmpty(it, o))) off = true;
      else if (o.geometry.instanceCount === 0 || o.geometry.drawRange.count === 0) off = true;
      if (off) asleep++;
      if (off !== it.off) {
        it.off = off;
        o.layers.mask = off ? (o.layers.mask & ~1) | ASLEEP : (o.layers.mask & ~ASLEEP) | 1;
      }
    }
    this.asleep = asleep;
  }
}

export default DrawSleeper;
