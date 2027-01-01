/**
 * Nothing in an attack may appear or vanish from one picture to the next.
 *
 * Attacks switch their meshes with `visible` (their lights are eased in light-pool.js). Around each attack's update this
 * remembers what the attack wants, and draws it eased: a surface rises over about four pictures and fades
 * over a quarter of a second after it was switched off. The attack's
 * own code never notices: before its next update every value is put back as it left it.
 */
const RISE = 1 / 0.075;
const FALL = 1 / 0.26;
const RECOLLECT = 90;
const MAX_INSTANCES = 96; // bigger swarms are sparks: they shrink by themselves

const owner = new WeakMap();
const smooth = (s) => s * s * (3 - 2 * s);

function softenShader(m) {
  if (m.userData.softReady !== undefined) return m.userData.softReady;
  m.userData.softReady = false;
  if (!m.uniforms || typeof m.fragmentShader !== 'string') return false;
  const src = m.fragmentShader;
  const re = /void\s+main\s*\(\s*(?:void)?\s*\)/;
  if (!re.test(src) || !/gl_FragColor/.test(src)) return false;
  const whole = m.premultipliedAlpha || m.blending === 5; // CustomBlending
  m.fragmentShader = `uniform float uSoftRig;\n${src.replace(re, 'void softRigMain()')}\nvoid main() { softRigMain(); ${whole ? 'gl_FragColor *= uSoftRig;' : 'gl_FragColor.a *= uSoftRig;'} }\n`;
  m.uniforms.uSoftRig = { value: 1 };
  m.needsUpdate = true;
  m.userData.softReady = true;
  return true;
}

function beforeRender(prev) {
  return function softBeforeRender(r, s, c, g, m, grp) {
    if (prev) prev.call(this, r, s, c, g, m, grp);
    const u = m && m.uniforms && m.uniforms.uSoftRig;
    if (!u) return;
    const v = this.userData.softShown ?? 1;
    if (u.value !== v) {
      u.value = v;
      m.uniformsNeedUpdate = true;
    }
  };
}

export class SoftRig {
  constructor(rootGroup, rig = null) {
    this.root = rootGroup;
    this.rig = rig;
    this.items = [];
    this.groups = [];
    this._seen = new Set();
    this._age = 0;
    this.busy = false;
    this.collect();
  }

  _roots() {
    const list = [this.root];
    const rig = this.rig;
    if (rig && typeof rig === 'object') {
      for (const k of ['root', 'group', 'mesh', 'object', 'container']) {
        const o = rig[k];
        if (o && o.isObject3D) list.push(o);
      }
      if (rig.isObject3D) list.push(rig);
    }
    return list;
  }

  collect() {
    for (const root of this._roots()) {
      root.traverse((o) => {
        if (this._seen.has(o)) return;
        this._seen.add(o);
        if (o === this.root) return;
        if (o.isLight || o.isPointLight) return; // light-pool.js eases those
        const drawn = (o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material;
        if (!drawn) {
          this.groups.push({ o, raw: o.visible, touched: false });
          return;
        }
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        let kind = null;
        for (const m of mats) {
          const mine = owner.get(m);
          if (mine && mine !== this) { kind = null; break; }
          owner.set(m, this);
          if (m.isShaderMaterial && (m.transparent || m.blending !== 1)) kind = softenShader(m) ? 'shader' : kind;
          else if (m.transparent && m.opacity !== undefined) kind = 'opacity';
        }
        if (kind === 'shader') o.onBeforeRender = beforeRender(o.onBeforeRender);
        // An object with children of its own hides them too: its children are items themselves.
        this.items.push({ o, mats, kind, eachOne: !!(kind && o.isInstancedMesh && o.instanceMatrix.count <= MAX_INSTANCES), inst: null, raw: o.visible, s: 0, was: false, count: 0, counted: false, x: 0, y: 0, z: 0, touched: false });
      });
    }
  }

  /**
   * One instance of many (a floor mark, a comet's tail, a shard) is parked at scale 0 or deep under the floor when it is
   * over. It shrinks away over a fifth of a second instead, and grows over four pictures when it comes.
   */
  _instances(it, step) {
    const o = it.o, a = o.instanceMatrix.array, n = Math.min(o.count, MAX_INSTANCES);
    const I = it.inst || (it.inst = { s: new Float32Array(MAX_INSTANCES), last: new Float32Array(MAX_INSTANCES * 16), raw: new Float32Array(MAX_INSTANCES * 16), put: new Uint8Array(MAX_INSTANCES), dirty: false });
    let changed = false;
    for (let i = 0, k = 0; i < n; i++, k += 16) {
      const there = a[k + 13] > -40 && Math.abs(a[k]) + Math.abs(a[k + 1]) + Math.abs(a[k + 2]) + Math.abs(a[k + 8]) + Math.abs(a[k + 9]) + Math.abs(a[k + 10]) > 0.004;
      const s0 = I.s[i];
      if (there) {
        // Reused for something at another place: it grows there from the start.
        if (s0 > 0 && Math.abs(a[k + 12] - I.last[k + 12]) + Math.abs(a[k + 14] - I.last[k + 14]) > 2.5 && !I.on?.[i]) I.s[i] = 0;
        I.s[i] = Math.min(1, I.s[i] + step * RISE);
        for (let j = 0; j < 16; j++) I.last[k + j] = a[k + j];
      } else I.s[i] = Math.max(0, s0 - step * 5);
      (I.on || (I.on = new Uint8Array(MAX_INSTANCES)))[i] = there ? 1 : 0;
      if (there ? I.s[i] < 1 : I.s[i] > 0) {
        const f = smooth(I.s[i]);
        for (let j = 0; j < 16; j++) I.raw[k + j] = a[k + j];
        for (let j = 0; j < 12; j++) a[k + j] = I.last[k + j] * f;
        for (let j = 12; j < 16; j++) a[k + j] = I.last[k + j];
        I.put[i] = 1; changed = true;
      }
    }
    for (let i = n; i < MAX_INSTANCES; i++) { I.s[i] = 0; if (I.on) I.on[i] = 0; }
    if (changed || I.dirty) o.instanceMatrix.needsUpdate = true;
    I.dirty = changed;
  }

  /** Before the attack's own update: hand back every value as the attack left it. */
  pre() {
    for (const g of this.groups) if (g.touched) { g.o.visible = g.raw; g.touched = false; }
    for (const it of this.items) {
      if (it.touched) { it.o.visible = it.raw; it.touched = false; }
      if (it.counted) { it.o.count = 0; it.counted = false; }
      const I = it.inst;
      if (I && I.dirty) {
        const a = it.o.instanceMatrix.array;
        for (let i = 0; i < MAX_INSTANCES; i++) if (I.put[i]) { for (let j = 0, k = i * 16; j < 16; j++) a[k + j] = I.raw[k + j]; I.put[i] = 0; }
      }
      if (it.kind === 'opacity') for (const m of it.mats) if (m.userData.softOpacity !== undefined && m.opacity === m.userData.softWritten) m.opacity = m.userData.softOpacity;
    }
  }

  /** After it: show everything eased. */
  post(dt) {
    if (++this._age >= RECOLLECT) { this._age = 0; this.collect(); }
    const step = Math.min(0.05, Math.max(0, dt || 0));
    this.busy = false;
    for (const it of this.items) {
      const o = it.o;
      let want = o.visible;
      // Many attacks don't switch an instanced mesh off, they only stop placing instances.
      if (o.isInstancedMesh) {
        if (o.count === 0) want = false;
        else it.count = o.count;
      }
      for (let p = o.parent; want && p && p !== this.root; p = p.parent) if (!p.visible) want = false;
      if (want && !it.was && it.s > 0) {
        const d = Math.abs(o.position.x - it.x) + Math.abs(o.position.y - it.y) + Math.abs(o.position.z - it.z);
        if (d > 1) it.s = 0; // reused somewhere else: rise there from nothing
      }
      if (!want && it.was) { it.x = o.position.x; it.y = o.position.y; it.z = o.position.z; }
      it.was = want;
      if (it.kind === null) { it.s = want ? 1 : 0; continue; }
      it.s = want ? Math.min(1, it.s + step * RISE) : Math.max(0, it.s - step * FALL);
      it.shown = smooth(it.s);
      if (want ? it.s < 1 : it.s > 0) this.busy = true;
    }
    for (const it of this.items) {
      if (it.kind === 'opacity') for (const m of it.mats) m.userData.softMax = 0;
    }
    for (const it of this.items) {
      if (it.kind === 'opacity') for (const m of it.mats) m.userData.softMax = Math.max(m.userData.softMax, it.shown);
    }
    for (const it of this.items) {
      const o = it.o;
      let show = it.s > 0.004;
      if (it.kind === null) show = it.was;
      // A material shared with a surface that stays up can't fade for one of them alone.
      else if (it.kind === 'opacity' && !it.was && show) for (const m of it.mats) if (m.userData.softMax > it.shown + 0.01) show = false;
      if (it.kind === 'shader') o.userData.softShown = it.shown;
      else if (it.kind === 'opacity') for (const m of it.mats) {
        if (m.userData.softOpacity === undefined || m.opacity !== m.userData.softWritten) m.userData.softOpacity = m.opacity;
        m.opacity = m.userData.softWritten = m.userData.softOpacity * m.userData.softMax;
      }
      if (o.visible !== show) { it.raw = o.visible; it.touched = true; o.visible = show; }
      if (it.eachOne && it.was && o.count > 0) this._instances(it, step);
      if (show && !it.was && o.isInstancedMesh && o.count === 0 && it.count > 0) { o.count = it.count; it.counted = true; }
      if (show && !it.was && it.kind !== null) this._open(o.parent);
    }
  }

  /** Make the way up to the root visible, for something that still fades. */
  _open(p) {
    for (; p && p !== this.root; p = p.parent) {
      if (p.visible) continue;
      const g = this.groups.find((q) => q.o === p) || this.items.find((q) => q.o === p);
      if (g && !g.touched) { g.raw = false; g.touched = true; }
      p.visible = true;
    }
  }
}

export default SoftRig;
