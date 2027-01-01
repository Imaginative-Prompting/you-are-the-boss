// What stays of everybody you beat: their cardboard box on the floor, their ID badge on the back of your chair. (s82)
// One more name hangs there after every fight, always in front of the player's eyes. In the end the chair is full and the room is empty.
import * as THREE from 'three';
import { makeBox, makeBadge, takePhoto, warmPhoto, warmNext, Slips, jointsOf, objOf } from '../scenes/win/kit.js';

const T = {
  id: 'trophies', order: 62, list: [], boxes: [], slips: null, root: null,
  init(G) {
    this.G = G; G.trophies = this; this.root = new THREE.Group(); this.root.name = 'trophies'; G.scene.add(this.root);
    this.slips = new Slips(420); this.root.add(this.slips.mesh); this.photos = {};
    G.bus.on('run', () => this.clear()); G.bus.on('state', s => { if (s.to === 'title') this.clear(); });
    G.bus.on('empEnter', ({ emp } = {}) => { this.warmFor = emp && !this.photos[emp.def?.id] ? emp : null; this.warmT = .5; });   // a moment later: their own look comes first
  },
  clear() { for (const t of this.list) { t.o.parent && t.o.parent.remove(t.o); } for (const b of this.boxes) this.root.remove(b.o); this.list.length = this.boxes.length = 0; this.slips && this.slips.clear(); },
  photo(emp) { const id = emp.def.id; if (!this.photos[id]) this.photos[id] = takePhoto(this.G, emp); return this.photos[id]; },
  badge(emp) { return makeBadge(emp.def, this.photo(emp)); },
  /** the box they came to pack lands where they fell; kicked along when the boss rolls into it */
  dropBox(def, x, z, y = 2.6, vx = 0, vz = 0) {
    const G = this.G, o = makeBox(def), a = G.arena; o.position.set(x, y, z); o.rotation.y = Math.random() * 6.3; this.root.add(o);
    const b = { o, def, vx, vz, vy: 1.2, w: (Math.random() - .5) * 3, rest: false, tilt: (Math.random() - .5) * .5, b: 0 }; this.boxes.push(b); void a; return b;
  },
  /** hang a badge on the chair */
  hang(emp) {
    if (this.list.some(t => t.id === emp.def.id)) return; const card = this.badge(emp), o = new THREE.Group(); card.userData.stamp(); card.scale.setScalar(.42); card.position.y = -.12; o.add(card); this.list.push({ id: emp.def.id, def: emp.def, o, a: 0, v: 0, b: 0, w: 0, on: null }); this.seat();
  },
  seat() { // the chair may have been rebuilt (phase change, retry): put everything back on it
    const G = this.G, b = G.boss, j = jointsOf(b && b.rig), back = b && b.phase === 1 && (j.back || j.seat); const n = this.list.length;
    this.list.forEach((t, i) => { if (!back) { if (t.on) { t.o.parent && t.o.parent.remove(t.o); t.on = null; } return; } if (t.on !== back) { back.add(t.o); t.on = back; } const k = Math.min(.052, .38 / Math.max(1, n - 1)); t.x = (i - (n - 1) / 2) * k; t.o.position.set(t.x, .088 - (i % 2) * .016, -.232 - (i % 3) * .007); t.o.rotation.order = 'YXZ'; });
  },
  update(G, dt, raw) {
    const b = G.boss; const step = G.state === 'scene' ? (this.sceneDt ?? raw) : dt; this.sceneDt = undefined;
    if (!this.warmed && G.warmup && G.rt > 1) { this.warmed = true; import('../scenes/kill.js').then(m => m.warm(G)).catch(e => console.warn('[trophies] warm', e.message)); }
    if (this.warmFor && (this.warmT -= raw) <= 0) { const e = this.warmFor; this.warmFor = null; if (e === G.emp) try { this.warmL = warmPhoto(G, e) || null; } catch (x) { G.err('photo', x); } }
    if (this.warmL && G.state === 'scene' && G.sceneNow?.id === 'enter' && (this.warmT -= raw) < -.1) { this.warmT = 0; if (!warmNext(this.warmL)) this.warmL = null; }   // never while somebody plays: each one costs a moment
    this.slips.update(step); if (!b) return;
    const back = b.phase === 1 && (jointsOf(b.rig).back || jointsOf(b.rig).seat); if (this.list.length && (this.list[0].on || null) !== (back || null)) this.seat();
    const v = b.vel || { x: 0, z: 0 }, c = Math.cos(b.yaw), s = Math.sin(b.yaw), lx = v.x * c - v.z * s, lz = v.x * s + v.z * c, ax = (lx - (this.lx || 0)), az = (lz - (this.lz || 0)); this.lx = lx; this.lz = lz;
    for (let i = 0; i < this.list.length; i++) { const t = this.list[i]; if (!t.on) continue; const f = 1 + (i % 3) * .13; t.v += (ax * 1.1 + (b.yawRate || 0) * dt * 2.2 - t.a * 46 * f * dt - t.v * 2.2 * dt); t.w += (-az * .9 - t.b * 46 * f * dt - t.w * 2.4 * dt); t.a = Math.max(-1, Math.min(1, t.a + t.v * dt)); t.b = Math.max(-.9, Math.min(.08, t.b + t.w * dt)); t.o.rotation.set(t.b, Math.PI, t.a); }
    for (const q of this.boxes) {
      const p = q.o.position; if (b.pos && G.state === 'fight') { const dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 1.25) { const sp = 2 + Math.hypot(v.x, v.z) * 1.15; q.vx = dx / d * sp; q.vz = dz / d * sp; q.w = (Math.random() - .5) * 6; q.rest = false; } }
      if (q.rest) continue; q.vy -= 14 * step; p.x += q.vx * step; p.y += q.vy * step; p.z += q.vz * step; q.o.rotation.y += q.w * step; const X = G.arena.hx + .6, Z = G.arena.hz - .1; if (Math.abs(p.x) > X) { p.x = Math.sign(p.x) * X; q.vx *= -.4; } if (Math.abs(p.z) > Z) { p.z = Math.sign(p.z) * Z; q.vz *= -.4; }
      if (p.y <= 0) { p.y = 0; if (q.vy < -2) { q.vy *= -.28; q.b++; if (q.b === 1) { G.sfx('box_drop', { pos: p, vol: .8 }); G.bus.emit('boxDown', { def: q.def }); } } else q.vy = 0; const f = Math.exp(-5 * step); q.vx *= f; q.vz *= f; q.w *= f; }
      q.o.rotation.z = p.y > .01 ? q.tilt * Math.min(1, p.y) : 0; if (p.y === 0 && Math.abs(q.vx) + Math.abs(q.vz) < .03 && q.vy === 0) q.rest = true;
    }
  },
};
void objOf;
export default T;
