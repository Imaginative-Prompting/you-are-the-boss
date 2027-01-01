// MOUSEFLAIL (s32) · light + neutral. A giant 90s ball mouse on its cord, swung with the whole chair.
//   tap            CLICK           one full turn, hits all around
//   tap, tap       DOUBLE-CLICK    the chair stops dead right after the blow and comes straight back, wider: catches the roll (+.4 s)
//   tap, tap+hold  the slow double-click: it hangs behind him as long as you hold, then comes back: catches the panic roll (+.6 to 1.1 s)
//   hold, let go   DRAG AND DROP   whirled overhead, thrown on the spot where they'll be, then everything between there and
//                                  the chair gets selected and dragged back to his feet. And the ball comes out. It always does.
import * as THREE from 'three';
const TAU = Math.PI * 2, wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, sm = k => k * k * (3 - 2 * k);
const dom = typeof document !== 'undefined';
const M = dom ? await import('./mouseflail/model.js') : null;

const R1 = 4.7, R2 = 5.9, REACH = 12;
const ease = k => k < .12 ? k * k * 3 : lerp(.0432, 1, (k - .12) / .88) * (1 - .1 * Math.sin(Math.PI * k)) ; // slow bite, then it flies
const invEase = v => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (ease(m) < v) a = m; else b = m; } return (a + b) / 2; };
let lastSay = -99, F = null;

// ───────── what the eye sees. One instance, reused for ever.
class Flail {
  constructor() {
    const k = M.kit(); this.k = k; this.g = new THREE.Group(); this.g.name = 'mouseflail';
    this.mouse = M.createMouse(); this.g.add(this.mouse);
    this.NS = 26; this.NR = 7; const n = (this.NS + 1) * (this.NR + 1), cg = new THREE.BufferGeometry(), ix = [];
    this.cp = new Float32Array(n * 3); this.cn = new Float32Array(n * 3);
    cg.setAttribute('position', new THREE.BufferAttribute(this.cp, 3).setUsage(THREE.DynamicDrawUsage)); cg.setAttribute('normal', new THREE.BufferAttribute(this.cn, 3).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < this.NS; i++) for (let j = 0; j < this.NR; j++) { const a = i * (this.NR + 1) + j, b = a + 1, c = a + this.NR + 1, d = c + 1; ix.push(a, c, b, b, c, d); } cg.setIndex(ix);
    this.cord = new THREE.Mesh(cg, k.cordMat); this.cord.frustumCulled = false; this.cord.castShadow = true; this.g.add(this.cord);
    this.NT = 13; const ag = k.arrowGeo.clone(); this.fade = new THREE.InstancedBufferAttribute(new Float32Array(this.NT), 1); ag.setAttribute('fade', this.fade);
    this.arrows = new THREE.InstancedMesh(ag, k.arrowMat, this.NT); this.arrows.frustumCulled = false; this.arrows.renderOrder = 6; this.g.add(this.arrows);
    this.NB = 26; const rg = new THREE.BufferGeometry(), ri = []; this.rp = new Float32Array(this.NB * 6); this.rk = new Float32Array(this.NB * 4);
    rg.setAttribute('position', new THREE.BufferAttribute(this.rp, 3).setUsage(THREE.DynamicDrawUsage)); rg.setAttribute('k', new THREE.BufferAttribute(this.rk, 2));
    for (let i = 0; i < this.NB; i++) { this.rk.set([1 - i / (this.NB - 1), 0, 1 - i / (this.NB - 1), 1], i * 4); if (i) { const a = i * 2; ri.push(a - 2, a - 1, a, a - 1, a + 1, a); } } rg.setIndex(ri);
    this.ribbon = new THREE.Mesh(rg, k.ribbonMat); this.ribbon.frustumCulled = false; this.ribbon.renderOrder = 5; this.g.add(this.ribbon);
    this.aim = new THREE.Mesh(k.arrowGeo, k.floorArrow); this.aim.rotation.order = 'YXZ'; this.aim.rotation.x = -Math.PI / 2; this.aim.scale.setScalar(2.9); this.aim.renderOrder = 4; this.g.add(this.aim);
    this.ants = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), k.antsMat); this.ants.renderOrder = 3; this.g.add(this.ants);
    this.p = new THREE.Vector3(); this.v = new THREE.Vector3(0, 0, 1); this.h = new THREE.Vector3(); this.o = new THREE.Vector3(); this.c1 = new THREE.Vector3(); this.c2 = new THREE.Vector3(); this.v1 = new THREE.Vector3(); this.v2 = new THREE.Vector3();
    this.x = new THREE.Vector3(); this.y = new THREE.Vector3(); this.z = new THREE.Vector3(); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.t = new THREE.Vector3(); this.s = new THREE.Vector3(); this.front = new THREE.Vector3();
    this.hist = Array.from({ length: this.NB }, () => ({ p: new THREE.Vector3(), r: new THREE.Vector3() })); this.pts = Array.from({ length: this.NT }, () => ({ p: new THREE.Vector3(), age: 9 })); this.pi = 0; this.pt = 0;
    this.scale = 1; this.press = 0; this.trail = 0; this.first = true;
  }
  hand(b, out) { const B = b.body || b.rig; if (B?.socketPos) try { return B.socketPos('handR', out); } catch {} return out.set(b.pos.x + Math.cos(b.yaw) * -.5, 1.6, b.pos.z + Math.sin(b.yaw) * .5); }
  begin(G, b) {
    this.first = true; this.scale = .3; this.press = 0; this.trail = 0; this.squash = 0; this.flat = 0; this.aim.visible = this.ants.visible = false; this.mouse.ball.visible = true;
    for (const p of this.pts) p.age = 9; this.k.ribbonMat.uniforms.a.value = 0;
  }
  // p = where the mouse is now. Everything else hangs on it.
  update(G, b, dt) {
    const { p, h, o, z, y, x, t } = this; this.hand(b, h);
    if (this.first) { o.copy(p); this.c1.copy(h).lerp(p, .33); this.c2.copy(h).lerp(p, .66); this.v1.set(0, 0, 0); this.v2.set(0, 0, 0); for (const s of this.hist) { s.p.copy(p); s.r.set(0, 0, 0); } this.first = false; }
    t.copy(p).sub(o).multiplyScalar(1 / Math.max(dt, 1e-3)); this.v.lerp(t, .5); o.copy(p);
    // the cord end points at the hand, the belly goes first
    z.copy(h).sub(p); if (this.flat > .5) z.y = 0; if (z.lengthSq() < .01) z.set(0, 0, 1); z.normalize();
    y.set(0, 1, 0); if (this.flat < .5) y.multiplyScalar(.8).addScaledVector(this.v, -.05 * (1 - this.flat)); y.addScaledVector(z, -y.dot(z)).normalize(); x.crossVectors(y, z);
    this.m.makeBasis(x, y, z); this.q.setFromRotationMatrix(this.m); this.mouse.quaternion.slerp(this.q, this.flat > .5 ? .45 : .7); this.mouse.position.copy(p);
    const sq = this.squash = Math.max(0, this.squash - dt * 4), S = this.scale; this.mouse.scale.set(S * (1 + sq * .22), S * (1 - sq * .4), S * (1 + sq * .22));
    this.press = Math.max(0, this.press - dt * 5); this.mouse.bL.position.y = -.05 * Math.min(1, this.press * 1.6); this.mouse.bR.position.y = 0;
    // cord: two points on springs, so it lags and whips
    this.front.set(0, .12, M.MOUSE.L / 2 + .16).multiplyScalar(S).applyQuaternion(this.mouse.quaternion).add(p);
    const len = h.distanceTo(this.front), sag = this.flat > .5 ? -.12 * len : -.09 * len * (1 - this.trail * .7), step = (c, v, k) => { t.copy(h).lerp(this.front, k); t.y += sag; if (t.y < .06) t.y = .06; t.sub(c).multiplyScalar(210).addScaledVector(v, -17); v.addScaledVector(t, Math.min(dt, .02)); c.addScaledVector(v, Math.min(dt, .02)); if (c.y < .05) c.y = .05; };
    step(this.c1, this.v1, .33); step(this.c2, this.v2, .66);
    let q = 0; for (let i = 0; i <= this.NS; i++) {
      const s = i / this.NS, u = 1 - s, a = u * u * u, bb = 3 * u * u * s, c = 3 * u * s * s, d = s * s * s, P = this.s.set(0, 0, 0).addScaledVector(h, a).addScaledVector(this.c1, bb).addScaledVector(this.c2, c).addScaledVector(this.front, d);
      z.copy(this.c1).sub(h).multiplyScalar(u * u).addScaledVector(x.copy(this.c2).sub(this.c1), 2 * u * s).addScaledVector(x.copy(this.front).sub(this.c2), s * s).normalize(); x.set(-z.z, 0, z.x); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); y.crossVectors(z, x);
      for (let j = 0; j <= this.NR; j++) { const w = j / this.NR * TAU, cs = Math.cos(w), sn = Math.sin(w), nx = x.x * cs + y.x * sn, ny = x.y * cs + y.y * sn, nz = x.z * cs + y.z * sn; this.cn[q] = nx; this.cn[q + 1] = ny; this.cn[q + 2] = nz; this.cp[q] = P.x + nx * .042; this.cp[q + 1] = P.y + ny * .042; this.cp[q + 2] = P.z + nz * .042; q += 3; }
    }
    this.cord.geometry.attributes.position.needsUpdate = this.cord.geometry.attributes.normal.needsUpdate = true;
    // light behind it
    const H = this.hist, last = H.pop(); H.unshift(last); last.p.copy(p); last.p.y += .16; last.r.copy(p).sub(h).setY(0).normalize().multiplyScalar(.5); if (this.flat > .5) last.r.set(-last.r.z, 0, last.r.x);
    for (let i = 0; i < this.NB; i++) { const s = H[i], j = i * 6; this.rp[j] = s.p.x - s.r.x; this.rp[j + 1] = s.p.y; this.rp[j + 2] = s.p.z - s.r.z; this.rp[j + 3] = s.p.x + s.r.x; this.rp[j + 4] = s.p.y; this.rp[j + 5] = s.p.z + s.r.z; }
    this.ribbon.geometry.attributes.position.needsUpdate = true; const ru = this.k.ribbonMat.uniforms.a; ru.value += (this.trail - ru.value) * Math.min(1, dt * 16); this.ribbon.visible = ru.value > .02;
    // pointer trails: on
    this.pt -= dt; if (this.trail > .3 && this.pt <= 0) { this.pt = .034; const a = this.pts[this.pi = (this.pi + 1) % this.NT]; a.p.copy(p); a.p.y += .45; a.age = 0; }
    const cq = G.camera.quaternion; let live = 0; for (let i = 0; i < this.NT; i++) { const a = this.pts[i]; a.age += dt; const f = clamp(1 - a.age / .42, 0, 1); if (f > 0) live++; this.fade.array[i] = f * f * .95; this.s.setScalar(f > 0 ? 1.15 : 0); this.arrows.setMatrixAt(i, this.m.compose(a.p, cq, this.s)); } this.fade.needsUpdate = true; this.arrows.instanceMatrix.needsUpdate = true; this.arrows.visible = live > 0;
    this.k.antsMat.uniforms.t.value += dt;
  }
}

function tip(G, A, text, pos, dur = .7) {
  if (!dom || G.headless) return; const s = M.tooltip(text); s.position.set(pos.x + .5, (pos.y ?? 0) + 1.3, pos.z); const H = .62;
  A.fork(function* (B) { B.add(s); let t = 0; while (t < dur) { t += (yield) || 1 / 60; const k = Math.min(1, t / .07); s.scale.set(H * s.userData.w * k, H * k, 1); s.material.opacity = clamp((dur - t) / .18, 0, 1); s.position.y += .004; } });
}
const lamp = (G, p, c = 0xffb060, i = 70, t = .22) => { try { G.fx?.light?.({ x: p.x, y: 1.2, z: p.z }, c, i, t); } catch {} };
const say = (G, A, text, voice, p = .5) => { if (G.t - lastSay < 5 || (G.rng ? G.rng() : Math.random()) > p) return; lastSay = G.t; A.say(text, { voice }); };

// Two clicks, too slowly: everybody knows what that does. It doesn't open them. It renames them, for the rest of the fight.
const renamed = {};
function rename(G, A, e) {
  const id = e.def?.id || 'x', full = String(e.def?.name || 'Employee'), first = full.split(' ')[0], n = renamed[id] = (renamed[id] || 0) + 1;
  const L = ['New Employee (2)', first + '_final_v2_OLD', 'Copy of Copy of ' + first, 'Untitled', 'Headcount', first + ' (do not use)', 'New Employee (3)'], name = L[(n - 1 + (G.run?.n || 0)) % L.length];
  G.bus.emit('rename', { emp: e, from: full, to: name }); if (!dom || G.headless) return;
  tip(G, A, name, { x: e.pos.x, y: 1.1, z: e.pos.z }, 1.3);
  try { const old = e._alias || full; e._alias = name; G.chat?.('system', `${old} was renamed to ${name}`, { kind: 'system' }); } catch {}
  const el = document.querySelector('#he .nm span'); if (!el) return;
  const css = 'background:#fff;color:#000;text-shadow:none;outline:2px solid #000;padding:0 8px;', from = el.textContent; let i = 0; clearInterval(el._ren);
  el.style.cssText = css + 'background:#0a2a9c;color:#fff;';             // everything selected, like it should be
  el._ren = setInterval(() => { if (!el.isConnected) return clearInterval(el._ren); i++; if (i < 5) return; const k = i - 4; el.style.cssText = css; el.textContent = name.slice(0, k) + (k % 2 ? '|' : ''); if (k > name.length + 6) { clearInterval(el._ren); el.textContent = name; el.style.cssText = ''; } }, 45); void from;
}
// the ball stays where it stops. Whoever runs over it learns why offices went optical.
let stray = null;
function leaveBall(G, A, pos, vis) {
  if (stray) stray.dead = true; const at = { x: clamp(pos.x, -(G.arena?.hx ?? 17) + .5, (G.arena?.hx ?? 17) - .5), z: clamp(pos.z, -(G.arena?.hz ?? 13) + .5, (G.arena?.hz ?? 13) - .5) };
  A.fork(function* (B) {
    let mesh = null; if (vis) { mesh = new THREE.Mesh(F.k.ball, F.k.ballMat); mesh.scale.setScalar(1.7); mesh.position.y = .34; mesh.castShadow = true; }
    const th = stray = B.zone({ at, r: .62, dur: 9, mesh, mark: false, fade: false, onStay(e, z) {
      const v = Math.hypot(e.vel?.x || 0, e.vel?.z || 0); if (z.dead || v < 2.6 || e.inv > 0) return; z.dead = true;
      B.strike({ shape: 'circle', at: { x: e.pos.x - (e.vel.x / v) * .3, z: e.pos.z - (e.vel.z / v) * .3 }, r: .9, delay: 0, dmg: 6, kb: 7, fx: false, mark: false, onHit: () => { B.sfx('mouse_ball', { pos: e.pos, vol: 1 }); B.sfx('spring', { pos: e.pos, vol: .5 }); tip(G, B, 'The ball came out.', { x: e.pos.x, y: 1, z: e.pos.z }, 1.2); G.bus.emit('mouseball', { emp: e }); } });
    } });
    while (!th.dead && !th.gone && G.t < th.until) yield;
  });
}

export default {
  id: 'mouseflail', name: 'DOUBLE-CLICK', phase: 1, btn: 'light', dir: 'n', cd: .4, move: .62,
  desc: 'A giant mouse on its cord, swung with the chair. Tap: CLICK. Tap again: DOUBLE-CLICK, back the other way (hold the second one: too slow, that renames them). Hold and let go: DRAG AND DROP.',
  tip: 'Catches HUGGERS all around you. The second click catches whoever rolled through the first. Hold: catches runners and drags them back to your feet.',
  prewarm(G) { if (dom && !G.headless) { F ||= new Flail(); return F.g; } },
  *run(G, b, A) {
    const vis = dom && !G.headless, side = b._mfSide = -(b._mfSide || -1), S = { mode: 'wind', t: 0, p: { x: 0, y: .6, z: 0 }, rel: 0, rad: .9, y: .5, over: false };
    const held = () => { try { return !!S.press?.holding?.(); } catch { return false; } };      // the SECOND press, still down?
    // a second press of the same button belongs to this attack, not to the queue behind it
    const again = () => { const q = b.queue; if (q && !q.move && (q.act || q.btn) === (b.holdAct || 'light') && q.dir === 'n') { b.queue = null; S.press = q.press; return true; } return false; };
    const place = () => { const a = b.yaw + S.rel; S.p.x = b.pos.x + Math.sin(a) * S.rad; S.p.z = b.pos.z + Math.cos(a) * S.rad; S.p.y = S.y; };
    if (vis) {
      F ||= new Flail(); const mine = F.owner = {}; F.begin(G, b);
      A.fork(function* (B) {
        B.add(F.g); F.g.visible = true; S.rel = side * -2.0; place();
        while (F.owner === mine) {
          const dt = (yield) || 1 / 60; S.t += dt;
          if (S.mode === 'wind') { // yanked out from behind the chair, and up
            const k = Math.min(1, S.t / .44), h = A._held || 0; F.scale = lerp(.3, 1, Math.min(1, S.t / .2)); S.rel = side * lerp(-1.7, -2.5, sm(k)); S.rad = lerp(.8, 2.3, sm(k)); S.y = .35 + 1.15 * Math.sin(Math.PI * k * .5);
            if (h > .02) { S.w = lerp(S.w || 7, 15, .05); S.whirl = (S.whirl || 0) + S.w * dt; const g = Math.min(1, h / .35); S.rel = side * (-2.5 + S.whirl); S.rad = lerp(2.3, 3.1 + .9 * Math.min(1, h), sm(g)); S.y = lerp(1.5, 3.55, sm(g)); F.trail = Math.min(1, .35 + h); if ((S.whoosh = (S.whoosh || 0) - dt) <= 0) { S.whoosh = TAU / S.w; A.sfx('mouse_whirl', { vol: .55, rate: .85 + h * .4 }); }
              // the pointer is already on them
              const q = A.predict(.3), am = F.aim; if (!am.visible) { am.visible = true; am.position.set(b.pos.x, .05, b.pos.z); F.k.floorArrow.uniforms.hot.value = 0; } am.position.x += (q.x - am.position.x) * Math.min(1, dt * 9); am.position.z += (q.z - am.position.z) * Math.min(1, dt * 9); am.rotation.y = A.angleTo() + Math.PI; am.scale.setScalar(2.4 + .12 * Math.sin(S.t * 14)); F.k.floorArrow.uniforms.a.value = Math.min(1, h * 5); } else F.trail = .25 * k;
            place(); }
          else if (S.mode === 'reel') { const k = Math.min(1, S.t / .26); F.trail *= .86; F.flat = 0; F.hand(b, F.t); S.p.x = lerp(S.p.x, F.t.x, k * .35); S.p.y = lerp(S.p.y, F.t.y - .3, k * .3); S.p.z = lerp(S.p.z, F.t.z, k * .35); F.scale = lerp(1, .12, k * k); if (k >= 1) break; }
          else if (S.mode === 'drop') { F.trail = 0; S.vy = (S.vy || 1) - 16 * dt; S.p.y = Math.max(.04, S.p.y + S.vy * dt); F.flat = S.p.y < .1 ? 1 : F.flat; F.scale = clamp((.9 - S.t) / .2, 0, 1) || .001; if (S.t > .9) break; }
          F.p.set(S.p.x, S.p.y, S.p.z); F.update(G, b, dt);
        }
      });
    }
    // one turn of the chair with everything on it. The blow falls when the mouse really passes them.
    const swing = function* (dir, r, dur, dmg, off0, minK = .3, cut = false) {
      const total = TAU + .5, goal = wrap((A.angleTo() - b.yaw)) * dir, rel = ((goal - off0) % TAU + TAU) % TAU, kHit = clamp(invEase(rel / total), minK, .86), y0 = b.yaw, f0 = (wrap(A.angleTo() - y0) * dir % TAU + TAU) % TAU, turn = f0 < 1.6 ? f0 + TAU : f0, th = A.strike({ shape: 'circle', r, delay: kHit * dur, dmg, kb: 5, fx: false, follow: true, color: 0xffb347, group: 'mf', gap: .3, onHit: e => { A.sfx('mouse_click', { vol: 1 }); lamp(G, e.pos, 0xffd9a0, 60, .18); G.hitstop?.(.07); if (S.slow) rename(G, A, e); A.fx('sparks', { x: e.pos.x, y: 1.2, z: e.pos.z }, { n: 18 }); } });
      S.mode = 'spin'; A.sfx('whoosh-heavy', { vol: .8, rate: 1.1 }); A.sfx('mouse_whirl', { vol: .9 }); if (F && vis) F.trail = 1;
      let t = 0, was = 0, more = false; const r0 = S.rad, h0 = S.y;
      while (t < dur) {
        const dt = (yield) || 1 / 60; t = Math.min(dur, t + dt); const k = t / dur, e = ease(k); more = again() || more;
        A.spin(dir * (e - was) * turn / Math.max(dt, 1e-3)); was = e;
        // the mouse leads the chair a little, and always meets them exactly when it counts
        const want = off0 + total * e, live = wrap(A.angleTo() - y0) * dir, fix = wrap(live - goal) * Math.sin(Math.PI * clamp(k / kHit * .5, 0, 1));
        S.ang = y0 + dir * (want + fix); S.rad = lerp(r0, r - .35, Math.min(1, k * 4)); S.y = lerp(h0, .95, Math.min(1, k * 4)) + .12 * Math.sin(k * 9);
        S.p.x = b.pos.x + Math.sin(S.ang) * S.rad; S.p.y = S.y; S.p.z = b.pos.z + Math.cos(S.ang) * S.rad;
        if (cut && (more || dbl) && t > kHit * dur + .06) { more = true; break; }      // the second click was already ordered: heels down, now
      }
      A.spin(0); S.rel = wrap(S.ang - b.yaw); return more;
    };
    let clean = false, dbl = false;
    try {
      A.pose(side > 0 ? 'windR' : 'windL', .4); A.sfx('whoosh-mid', { vol: .5, rate: .8 }); A.track(2.4);
      const h = yield* A.windup(.46, { max: 1.5 }); dbl = again();
      if (h < .1) {
        // ── CLICK
        A.track(0); A.pose('spin', .1); say(G, A, 'Click.', 'mf_click', .35);
        dbl = (yield* swing(side, R1, .5, 15, -2.5, .3, true)) || dbl; A.shake(.12, .12);
        if (!dbl) { S.mode = 'reel'; S.t = 0; clean = true; A.track(1.4); A.pose('idle', .3); let t = 0; while (t < .16 && !(dbl = again())) t += (yield) || 1 / 60; if (!dbl) { A.recover(); yield .2; return; } if (F && vis) F.scale = 1; }
        // ── DOUBLE-CLICK: heels down, the cord goes tight, and back
        clean = false; S.mode = 'turn'; const a0 = S.ang; A.pose(side > 0 ? 'windL' : 'windR', .14); A.sfx('clang', { vol: .4, rate: 1.4 }); A.fx('sparks', { x: b.pos.x, y: .1, z: b.pos.z }, { n: 14 }); A.shake(.2, .15);
        const T1 = A.hits ? .27 : .13; let t = 0, hang = 0; while (t < T1 || (held() && hang < .68)) { const dt = (yield) || 1 / 60; if (t < T1) t += dt; else hang += dt; const k = Math.min(1, t / T1), g = Math.min(1, hang / .25), a = a0 + side * (.75 * Math.sin(k * Math.PI * .5) + .5 * g + (hang ? .05 * Math.sin(hang * 50) : 0)); S.ang = a; S.rad = lerp(R1 - .35, 3.3 + .3 * g, k); S.y = .95 + .5 * k + 1.1 * g; S.p.x = b.pos.x + Math.sin(a) * S.rad; S.p.z = b.pos.z + Math.cos(a) * S.rad; S.p.y = S.y; A.track(2.2); b.holdK = g; }
        b.holdK = 0; A.track(0); S.slow = hang > .12;
        A.pose('spin', .1); if (!S.slow) say(G, A, 'Double-click.', 'mf_double', .6);
        yield* swing(-side, R2, .54, 17, -wrap(S.ang - b.yaw) * side, .38); A.shake(.2, .16);
        S.mode = 'reel'; S.t = 0; clean = true; A.sfx('mouse_reel', { vol: .6 }); A.pose('idle', .35); A.track(1.2); A.recover(); yield .5; return;
      }
      // ── DRAG AND DROP
      A.track(0); const to = A.predict(.3), dx = to.x - b.pos.x, dz = to.z - b.pos.z, d0 = Math.hypot(dx, dz) || 1, d = clamp(d0, 2.6, REACH), yaw = Math.atan2(dx, dz), P = { x: b.pos.x + dx / d0 * d, y: 0, z: b.pos.z + dz / d0 * d }, T = .42;
      A.pose(side > 0 ? 'throwR' : 'throwL', .12); A.sfx('whoosh-heavy', { vol: .9 }); S.mode = 'fly'; const from = { ...S.p }; if (F && vis) { F.trail = 1; F.aim.visible = true; F.aim.position.set(P.x, .05, P.z); F.aim.rotation.y = yaw + Math.PI; F.k.floorArrow.uniforms.a.value = 1; F.k.floorArrow.uniforms.hot.value = 0; }
      A.strike({ shape: 'circle', at: P, r: 2.1, delay: T, dmg: 17, kb: 4, fx: 'slam', color: 0xffb347, breaks: true, group: 'mf', gap: .3 });
      let t = 0; while (t < T) { t += (yield) || 1 / 60; const k = Math.min(1, t / T), e = k * k * .55 + k * .45; S.p.x = lerp(from.x, P.x, e); S.p.z = lerp(from.z, P.z, e); S.p.y = lerp(from.y, .03, k * k) + Math.sin(Math.PI * k) * 2.1; if (F && vis) { F.flat = k > .8 ? 1 : 0; F.aim.scale.setScalar(2.9 * (1 + .5 * (1 - k) ** 2)); F.k.floorArrow.uniforms.hot.value = k ** 3; } }
      S.p.y = .02; if (F && vis) { F.squash = 1; F.press = 1.4; F.trail = 0; F.mouse.ball.visible = false; F.aim.visible = false; }
      A.sfx('mouse_slam'); A.sfx('mouse_click', { vol: 1 }); lamp(G, P); A.fx('dust', P, { r: 2.2 }); A.shake(.5, .25); G.hitstop?.(.05); tip(G, A, 'Click', P); say(G, A, 'Drag...', 'mf_drag', .7);
      // the ball. It always comes out.
      const bm = vis ? new THREE.Mesh(F.k.ball, F.k.ballMat) : null; if (bm) { bm.castShadow = true; bm.scale.setScalar(1.7); }
      A.shoot({ from: { x: P.x, y: .36, z: P.z }, vel: { x: Math.sin(yaw + .5 * side) * 8.5, y: 0, z: Math.cos(yaw + .5 * side) * 8.5 }, r: .42, dmg: 9, kb: 6, life: 2.6, bounce: 2, mesh: bm, align: false, spin: { x: Math.cos(yaw) * 22, z: -Math.sin(yaw) * 22 }, color: 0xffb347, onBounce: p => { A.sfx('mouse_ball', { pos: p.pos, vol: .8 }); }, onHit: () => say(G, A, 'The ball came out again.', 'mf_ball', 1), onEnd: p => leaveBall(G, A, p.pos, vis) }); A.sfx('mouse_ball', { vol: .7 });
      // drag: the selection grows from there to the chair, then it's cut
      const D = .54, W = 2.9, ux = Math.sin(yaw), uz = Math.cos(yaw), near = 1.7, L = Math.max(1, d - near); S.mode = 'drag'; A.pose('gripR', .15);
      A.strike({ shape: 'line', at: { x: P.x + ux * 1.1, z: P.z + uz * 1.1 }, yaw: yaw + Math.PI, len: L + 1.1, w: W, delay: D, dmg: 15, kb: clamp(d * 1.15, 5, 11), fx: false, mark: false, group: 'mf2', color: 0x2a5cff, onHit: e => { say(G, A, '...and drop.', 'mf_drop', 1); tip(G, A, '1 employee selected', { x: e.pos.x, y: .8, z: e.pos.z }, 1); A.sfx('mouse_click', { vol: 1, rate: .8 }); } });
      A.sfx('mouse_drag', { vol: .9 }); if (F && vis) { F.ants.visible = true; F.k.antsMat.uniforms.cut.value = 0; F.k.antsMat.uniforms.a.value = 1; F.ants.rotation.y = yaw; }
      t = 0; let sp = 0; while (t < D) {
        const dt = (yield) || 1 / 60; t += dt; const k = Math.min(1, t / D), e = k * k * (1.7 - .7 * k), q = d - L * e; S.p.x = b.pos.x * 0 + P.x - ux * L * e; S.p.z = P.z - uz * L * e; S.p.y = .02 + Math.abs(Math.sin(t * 60)) * .03;
        if (F && vis) { F.trail = .8; const len = 1.1 + L * e, c = d + 1.1 - len / 2; F.ants.position.set(P.x + ux * (c - d), .045, P.z + uz * (c - d)); F.ants.scale.set(W, 1, len); F.k.antsMat.uniforms.size.value.set(W, len); if ((sp -= dt) <= 0) { sp = .05; A.fx('sparks', { x: S.p.x, y: .1, z: S.p.z }, { n: 5 }); } } void q;
      }
      if (F && vis) { F.k.antsMat.uniforms.cut.value = 1; F.press = 0; const u = F.k.antsMat.uniforms; A.fork(function* () { let t = 0; while (t < .32) { t += (yield) || 1 / 60; u.cut.value = Math.max(0, 1 - t / .2); u.a.value = clamp(1 - t / .32, 0, 1); } F.ants.visible = false; }); }
      A.sfx('mouse_click', { vol: .9, rate: 1.25 }); A.shake(.35, .2); A.fx('dust', { x: S.p.x, y: 0, z: S.p.z }, { r: 1.6 });
      S.mode = 'reel'; S.t = 0; clean = true; A.sfx('mouse_reel', { vol: .8 }); A.pose('idle', .4); A.recover(); A.track(.8); yield .8;
    } finally {
      A.spin(0); if (F && vis) { F.aim.visible = false; if (!clean) { F.ants.visible = false; S.mode = 'drop'; S.t = 0; } }
    }
  },
};
