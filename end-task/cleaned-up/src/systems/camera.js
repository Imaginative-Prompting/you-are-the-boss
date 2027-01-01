// CAMERA (s12). Behind the boss, locked on to whoever is up next.
// The rule of the whole file: you are huge, so the camera has to keep BOTH the monster (you) and the small
// fast person (them) readable, and must show every square metre you are about to wreck.
//
//   G.cam.shake(amount 0..1, time)      trauma: rotation first, a bit of translation
//   G.cam.kick(dx, dz, amount)          a directional shove that springs back (hits, recoil)
//   G.cam.punch(fovDelta, )             fov spring: negative = punch in, positive = whoosh out
//   G.cam.roll(deg)                     roll spring
//   G.cam.frame({dist,height,fov,side,look,yaw,pitch}, sec, {in,out})   ADDS to the fight framing for sec
//   G.cam.take() / G.cam.shot({...}) / G.cam.release(blend)             directed shots, see shot()
//   G.cam.snap()                        no smoothing next frame (after a teleport)
//   G.cam.focus                         world point that should be sharp (for depth of field)
import * as THREE from 'three';

const PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const wrap = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const num = (v, d) => (typeof v === 'number' && isFinite(v)) ? v : d;

// smooth 1D noise, -1..1
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
const noise = (seed, t) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u); };

// critically damped (Unity-style SmoothDamp), state = {v}
function damp(cur, target, s, time, dt, max = Infinity) {
  time = Math.max(1e-4, time);
  const o = 2 / time, x = o * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x);
  let c = cur - target; const m = max * time; c = clamp(c, -m, m);
  const tgt = cur - c, tmp = (s.v + o * c) * dt; s.v = (s.v - o * tmp) * e;
  let out = tgt + (c + tmp) * e;
  if ((target - cur > 0) === (out > target)) { out = target; s.v = 0; }
  return out;
}
// under-damped spring towards 0 (kicks, punches)
function spring(s, k, c, dt) { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (-k * s.x - c * s.v) * h; s.x += s.v * h; } }

const EASE = {
  linear: t => t, in: t => t * t * t, out: t => 1 - Math.pow(1 - t, 3),
  inOut: t => t * t * t * (t * (t * 6 - 15) + 10), quart: t => 1 - Math.pow(1 - t, 5), back: t => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};

// how each form is framed. The boss body may override with G.boss.cam = {dist,...}
const FORM = {
  // top = how high my back is (what they can hide behind), feet = where my feet sit on screen (-1 = bottom edge)
  1: { dist: 6.6, height: 3.5, side: 1.7, look: .6, lookY: 1.75, fov: 52, top: 2.2, feet: -.73 }, // feet: just above my own bar and name. At -.84 the display and the subtitle covered the chair and, up close, their legs
  2: { dist: 8.8, height: 4.3, side: 3.0, look: .6, lookY: 2.0, fov: 56, top: 2.6, feet: -.64, orb: 38 }, // further out to the side and further round when close: the wire used to stand in front of whoever I was hitting
  swap: { dist: 5.2, height: 2.35, side: .95, look: .75, lookY: 1.75, fov: 54, top: 1.5, feet: -.74 }, // the one fight from the other side (G.swap)
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);

function makeCam(G) {
  const S = {
    yaw: 0, yv: { v: 0 }, px: 0, pz: 0, pxv: { v: 0 }, pzv: { v: 0 }, py: 0, pyv: { v: 0 },
    d: 8.3, dv: { v: 0 }, h: 4.75, hv: { v: 0 }, side: 1.35, sv: { v: 0 }, f: 50, fv: { v: 0 },
    lx: 0, ly: 1.4, lz: 0, lxv: { v: 0 }, lyv: { v: 0 }, lzv: { v: 0 },
    ext: 0, ev: { v: 0 }, sgn: 1, sgnT: 9, orb: 0, orv: { v: 0 }, av: 0, pw: null, pit: -.3, pitv: { v: 0 }, wide: 0, wv: { v: 0 }, hold: 0, grab: 0, oy: 0, op: 0, idle: 9, snap: true,
  };
  const trauma = [], frames = [], F = {};
  const kx = { x: 0, v: 0 }, kz = { x: 0, v: 0 }, ky = { x: 0, v: 0 }, fp = { x: 0, v: 0 }, rl = { x: 0, v: 0 };
  const cam = {
    mode: 'follow', focus: new THREE.Vector3(0, 1.4, 0), S, FORM, cur: null, t: 0,
    pos: new THREE.Vector3(), look: new THREE.Vector3(),
    strength: 1, // options menu: screen shake 0..1
    shake(a = .3, t = .35) { trauma.push({ a: clamp(a, 0, 1.4), t, T: Math.max(.05, t) }); if (trauma.length > 14) trauma.shift(); },
    kick(dx, dz, a = 1, up = 0) { const l = Math.hypot(dx, dz) || 1; kx.v += dx / l * a * 6; kz.v += dz / l * a * 6; ky.v += up * 6; },
    punch(d = -4) { fp.v += d * 14; },
    roll(deg = 2) { rl.v += deg * 14; },
    frame(o, sec = 1, e = {}) { const f = { o, t: 0, sec, in: num(e.in, .3), out: num(e.out, .5), id: o.id || e.id }; if (f.id) { const i = frames.findIndex(x => x.id === f.id); if (i >= 0) { f.t = Math.min(frames[i].t, f.in); frames.splice(i, 1); } } frames.push(f); if (frames.length > 10) frames.shift(); return f; },
    unframe(f) { if (f) f.sec = Math.min(f.sec, f.t); },
    snap() { S.snap = true; },
    take() { cam.mode = 'shot'; cam.cur = null; return cam; },
    release(blend = .6) { if (cam.mode === 'follow') return; cam.mode = 'follow'; cam.cur = null; S.snap = true; frames.length = 0; startBlend(farSide() ? 0 : blend); },
    shot(o) { cam.mode = 'shot'; startBlend(num(o.blend, 0)); cam.cur = build(o); step(0); return cam.cur; },
    cut() { bl.T = 0; },
    // which way is "up the screen"? (input is camera-relative)
    get yaw() { return cam.mode === 'follow' ? S.yaw : Math.atan2(cam.look.x - cam.pos.x, cam.look.z - cam.pos.z); },
  };
  // ---------------------------------------------------------------- blending between any two poses
  const bl = { t: 0, T: 0, p: new THREE.Vector3(), q: new THREE.Quaternion(), f: 50 };
  function startBlend(T) { bl.T = T; bl.t = 0; bl.p.copy(G.camera.position); bl.q.copy(G.camera.quaternion); bl.f = G.camera.fov; }

  // coming from in front of me (or from my face), gliding to behind my back is a spin: that is a cut, like in any film
  function farSide() {
    const b = G.boss, e = G.emp, c = G.camera.position; if (!b || !b.pos) return false; const dx = c.x - b.pos.x, dz = c.z - b.pos.z, l = Math.hypot(dx, dz) || 1;
    const y = e && e.pos ? Math.atan2(e.pos.x - b.pos.x, e.pos.z - b.pos.z) : num(b.yaw, 0); if (Math.hypot(dx, dz, c.y - 2.6) < 2.6) return true;
    return (dx * Math.sin(y) + dz * Math.cos(y)) / l > .2;
  }
  // a blend never goes through my own head: the path bends sideways and over it, and keeps looking where it is going
  function around(C, k) {
    const b = G.boss; if (!b || !b.pos || k >= 1) return; const need = 3.1, hx = C.position.x - b.pos.x, hz = C.position.z - b.pos.z, hy = C.position.y - (num(b.pos.y, 0) + 2.3), d = Math.hypot(hx, hy, hz); if (d >= need) return;
    const y = S.yaw, side = S.sgn, rx = -Math.cos(y) * side, rz = Math.sin(y) * side, l = Math.hypot(hx, hz), push = Math.sqrt(Math.max(0, need * need - d * d)) * Math.sin(Math.min(1, (1 - k) * 4) * PI / 2);
    // out along the side I was already on, or over the fighting shoulder if I came dead straight
    const same = hx * rx + hz * rz >= 0 ? 1 : -1, w = l > .8 ? .55 : 1; C.position.x += (rx * same * w + (l > .01 ? hx / l * (1 - w) : 0)) * push; C.position.z += (rz * same * w + (l > .01 ? hz / l * (1 - w) : 0)) * push; C.position.y += push * .35;
    _m.lookAt(C.position, cam.focus, UP); _q.setFromRotationMatrix(_m); C.quaternion.slerp(_q, Math.min(1, push / need) * .7);
  }

  // ---------------------------------------------------------------- directed shots
  // {from,to,path | orbit:{r,rTo,a,aTo,h,hTo}, look,lookTo, fov,fovTo, roll,rollTo, time, ease, rel, live, hand, blend}
  // rel: from/to/look are in that thing's own frame: z in front of it, x to its left, y up; it is followed while it moves.
  function where(v, out, sh) {
    if (typeof v === 'function') v = v(cam.t);
    if (!v) return out.set(0, 1.4, 0);
    if (Array.isArray(v)) {
      if (!sh.rel) return out.set(v[0], v[1], v[2]);
      const p = sh.rel.pos || sh.rel.position, y = sh.live ? num(sh.rel.yaw, 0) : sh.yaw0, s = Math.sin(y), c = Math.cos(y);
      return out.set(p.x + v[0] * c + v[2] * s, (p.y || 0) + v[1], p.z - v[0] * s + v[2] * c);
    }
    if (v.isVector3) return out.copy(v);
    if (v.isObject3D) return v.getWorldPosition(out);
    if (v.pos) return out.set(v.pos.x, (v.pos.y || 0) + num(v.lookY, v === G.boss ? 2.3 : 1.35), v.pos.z);
    return out.set(num(v.x, 0), num(v.y, 1.4), num(v.z, 0));
  }
  function build(o) {
    const sh = Object.assign({ time: 2, ease: 'inOut', hand: .35 }, o); sh.t = 0; sh.yaw0 = sh.rel ? num(sh.rel.yaw, 0) : 0;
    sh.fov = num(o.fov, 42); sh.fovTo = num(o.fovTo, sh.fov); sh.roll = num(o.roll, 0); sh.rollTo = num(o.rollTo, sh.roll);
    if (o.path) sh.curve = new THREE.CatmullRomCurve3(o.path.map(p => new THREE.Vector3(...p)), false, 'centripetal');
    return sh;
  }
  function pose(p, look, fov, roll) {
    G.camera.position.copy(p); _m.lookAt(p, look, UP); G.camera.quaternion.setFromRotationMatrix(_m);
    if (roll) G.camera.quaternion.multiply(_q2.setFromAxisAngle(_a.set(0, 0, 1), roll * RAD));
    G.camera.fov = fov; cam.pos.copy(p); cam.look.copy(look); cam.focus.copy(look);
  }
  function step(dt) {
    const sh = cam.cur; if (!sh) return;
    sh.t += dt; const k = (EASE[sh.ease] || EASE.inOut)(clamp(sh.t / Math.max(.001, sh.time), 0, 1));
    const p = _b, l = _c;
    if (sh.orbit) {
      const o = sh.orbit, a = lerp(num(o.a, 0), num(o.aTo, num(o.a, 0)), k) * RAD + sh.yaw0, r = lerp(num(o.r, 5), num(o.rTo, num(o.r, 5)), k), h = lerp(num(o.h, 2), num(o.hTo, num(o.h, 2)), k);
      const c = sh.rel ? (sh.rel.pos || sh.rel.position) : o.around ? where(o.around, _a, { rel: null }).clone() : _a.set(0, 0, 0);
      p.set(c.x + Math.sin(a) * r, (sh.rel ? (c.y || 0) : 0) + h, c.z + Math.cos(a) * r);
    } else if (sh.curve) {
      sh.curve.getPoint(k, p); if (sh.rel) where([p.x, p.y, p.z], p, sh);
    } else { where(sh.from, p, sh); if (sh.to) { where(sh.to, _a, sh); p.lerp(_a, k); } }
    where(sh.look || (sh.rel ? sh.rel : null), l, sh); if (sh.lookTo) { where(sh.lookTo, _a, sh); l.lerp(_a, k); }
    if (sh.hand) { const h = sh.hand, t = cam.t; p.x += noise(1, t * .7) * .035 * h; p.y += noise(2, t * .9) * .03 * h; l.x += noise(3, t * .8) * .05 * h; l.y += noise(4, t * .6) * .05 * h; }
    if (sh.update) sh.update(k, p, l, dt);
    pose(p, l, lerp(sh.fov, sh.fovTo, k), lerp(sh.roll, sh.rollTo, k));
  }

  // ---------------------------------------------------------------- the fight camera
  // how far out does the thing reach that is about to come down? (same list the employees read)
  function reach(b) {
    let R = 0; const L = G.threats, now = G.t || 0; if (!L || !L.length) return 0;
    for (let i = 0; i < L.length; i++) {
      const t = L[i]; if (!t || t.dead || t.gone || t.kind === 'body' || t.kind === 'grab') continue;
      const wait = num(t.hitAt, now) - now; if (wait > 2.2) continue;
      const x = num(t.x, b.pos.x), z = num(t.z, b.pos.z); let r = num(t.r, 0), k = 1;
      if (t.kind === 'wave') r = Math.min(num(t.maxR, 12), num(t.r, 1) + 4); // see where it is going, not where it is
      else if (t.kind === 'zone') k = .55;                                    // stays a while: only a little
      else if (t.shape === 'line') r = 0;                                     // starts at me, seen anyway
      R = Math.max(R, (Math.hypot(x - b.pos.x, z - b.pos.z) + Math.min(r, 14)) * k);
    }
    return Math.min(R, 22);
  }
  // furniture between the lens and me: the lens looks over it, nothing has to be faded or hidden
  const box = new THREE.Box3();
  // what stands out from the two long walls takes room from the lens [x, half its width, how much]. North: bookcase, glass case, whiteboard. South: the lift's pillars, their lamps and the big sign
  const NORTH = [[15.1, 2.45, 1.3], [10.95, 1.95, .65], [-11.5, 2.35, .5]], SOUTH = [[0, 5.2, .55]]; // (above the bookcase, 5.6 m, the lens may go back as far as its front edge)
  const wall = (L, hz, x, dir, p2) => { // dir = how the lens looks: straight away from the wall +-1, along it 0. Along it every pillar would stand in the picture, so there it keeps clear of all of them
    if (p2) return hz; let k = .6 * (1 - dir * dir); for (const [px, w, d] of L) k = Math.max(k, (d > 1 ? d - .45 * sm(5.6, 6.5, S.py + num(S.hh, 0)) : d) * (1 - sm(w, w + 1.7, Math.abs(x - px)))); return hz - k; };
  function over(b, cx, cz) {
    const P = G.props; if (!P || !P.length) return 0; let need = 0; const dx = b.pos.x - cx, dz = b.pos.z - cz, L2 = dx * dx + dz * dz || 1;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; if (!p || p.broken || p.gone || !p.obj || !p.obj.visible || !p.solid) continue;
      const f = clamp(((p.x - cx) * dx + (p.z - cz) * dz) / L2, 0, 1); if (f > .9) continue;
      const qx = cx + dx * f - p.x, qz = cz + dz * f - p.z, r = num(p.r, 1) + .4; if (qx * qx + qz * qz > r * r) continue;
      if (p._top === undefined) { try { box.setFromObject(p.obj); p._top = isFinite(box.max.y) ? clamp(box.max.y, 0, 4.2) : 1.2; } catch (e) { p._top = 1.2; } }
      need = Math.max(need, (p._top + .2 - 1.2 * f) / (1 - f));
    }
    const A = G.arena && G.arena.solids; if (A) for (let i = 0; i < A.length; i++) { // the pinball table, the golden chair and the old computer aren't props, but they stand in the way just the same
      const p = A[i]; if (!p.fixed || p.gone) continue; const f = clamp(((p.x - cx) * dx + (p.z - cz) * dz) / L2, 0, 1); if (f > .9) continue;
      const qx = cx + dx * f - p.x, qz = cz + dz * f - p.z, r = p.r + .4; if (qx * qx + qz * qz < r * r) need = Math.max(need, (3 - 1.2 * f) / (1 - f));
    }
    return Math.min(need, 7.6);
  }
  function follow(dt) {
    let b = G.boss, e = (G.emp && G.emp.pos && !G.emp.gone) ? G.emp : null; if (!b || !b.pos) return;
    const swap = G.swap && e; if (swap) { const x = b; b = e; e = x; }
    const base = swap ? FORM.swap : FORM[b.phase === 2 ? 2 : 1], o0 = b.cam, snap = S.snap, I = G.input;
    F.dist = num(o0 && o0.dist, base.dist); F.height = num(o0 && o0.height, base.height); F.side = num(o0 && o0.side, base.side); F.look = num(o0 && o0.look, base.look); F.lookY = num(o0 && o0.lookY, base.lookY); F.fov = num(o0 && o0.fov, base.fov); F.top = num(o0 && o0.top, base.top); F.feet = num(o0 && o0.feet, base.feet);
    // --- where is the target, seen from the pivot
    let dx, dz, dist;
    if (e) { dx = e.pos.x - b.pos.x; dz = e.pos.z - b.pos.z; dist = Math.hypot(dx, dz); }
    else { dx = Math.sin(b.yaw); dz = Math.cos(b.yaw); dist = 7; }
    // --- free look: a nudge that comes back by itself; without a target it is a real orbit
    let lx = 0, ly = 0; const L = I && I.look; if (L && G.frame !== S.lf) { S.lf = G.frame; const st = G.save?.settings || {}, q = num(st.sens, 1); lx = num(L.x, 0) * q; ly = num(L.y, 0) * q * (st.invertY ? -1 : 1); }
    if (Math.abs(lx) + Math.abs(ly) > .001) S.idle = 0; else S.idle += dt;
    S.oy = clamp(S.oy - lx * .0024, -1.15, 1.15); S.op = clamp(S.op + ly * .0016, -.35, .5); // look is in mouse pixels
    if (S.idle > .45) { const k = 1 - Math.exp(-dt * 3.2); S.oy -= S.oy * k; S.op -= S.op * k; }
    // --- pivot: the chair has mass, the camera trails it, more the harder you shove off
    const pt = snap ? 0 : .13;
    S.px = damp(S.px, b.pos.x, S.pxv, pt, dt); S.pz = damp(S.pz, b.pos.z, S.pzv, pt, dt); S.py = damp(S.py, num(b.pos.y, 0) * .6, S.pyv, .2, dt);
    if (snap) { S.px = b.pos.x; S.pz = b.pos.z; S.pxv.v = S.pzv.v = 0; }
    // --- yaw: from me to them. At kissing distance the direction is noise, so trust it less; never whip faster than eyes can follow
    const want = Math.atan2(dx, dz), trust = e ? sm(.5, 2.6, dist) : .35, err = wrap(want - S.yaw);
    if (snap) { S.yaw = want; S.yv.v = 0; }
    else { const time = lerp(.62, e ? .165 : .7, trust), y = S.yaw + err; S.yaw = damp(S.yaw, lerp(S.yaw, y, Math.max(.15, trust)), S.yv, time, dt, Math.abs(err) > .8 ? 5 : 3.9); }
    // --- which shoulder: the camera leans to the side they are running to, so they never vanish behind my back
    if (S.pw !== null && dt > 0) { const w = wrap(want - S.pw) / dt; S.av += (clamp(w, -6, 6) * trust - S.av) * (1 - Math.exp(-dt * 3.2)); } S.pw = want; S.sgnT += dt;
    if (e && Math.abs(S.av) > .85 && Math.sign(S.av) === S.sgn && S.sgnT > 2.4) { S.sgn = -S.sgn; S.sgnT = 0; } // bearing growing = they go to my left = left shoulder (-1)
    // --- what the moment asks for
    const v = b.vel ? Math.hypot(b.vel.x, b.vel.z) : 0, fast = sm(4, 13, v);
    const near = e ? 1 - sm(2.2, 6.5, dist) : 0, near2 = e ? 1 - sm(3, num(base.orbTo, 8.5), dist) : 0, far = e ? sm(9, 22, dist) : 0;
    const R = reach(b), extWant = sm(6.5, 17, R); S.ext = snap ? extWant : damp(S.ext, extWant, S.ev, extWant > S.ext ? .28 : .75, dt);
    const holding = b.A && num(b.A.held, 0) > .12 && b.A.holding && !(b.A.released) ? 1 : 0; S.hold += (holding - S.hold) * (1 - Math.exp(-dt * (holding ? 2.2 : 14)));
    const grabbed = !swap && e && (e.state === 'grabbed' || e.state === 'held' || e.grabbed) ? 1 : 0; S.grab += (grabbed - S.grab) * (1 - Math.exp(-dt * 6));
    let D = F.dist + near * .6 - far * .4 + S.ext * 3.3 + fast * .5 + S.hold * .3 - S.grab * 2.2;
    let H = F.height + near * .7 - far * .2 + S.ext * 2 - S.hold * .7 - S.grab * 1.5 + S.op * 5;
    let side = (F.side + near * (base === FORM.swap ? .2 : .7) + S.grab * .8) * S.sgn, W = F.look + far * .1 - near * .06, fov = F.fov - far * 5 + S.ext * 5 + fast * 6 - S.hold * 6, yawOff = S.oy, pitch = 0;
    for (let i = frames.length - 1; i >= 0; i--) {
      const f = frames[i]; f.t += dt; const k = Math.min(sm(0, f.in || .001, f.t), 1 - sm(f.sec, f.sec + f.out, f.t)); if (f.t > f.sec + f.out) { frames.splice(i, 1); continue; }
      const o = f.o; D += num(o.dist, 0) * k; H += num(o.height, 0) * k; side += num(o.side, 0) * k * S.sgn; W += num(o.look, 0) * k; pitch += num(o.lookY, 0) * 5 * k; fov += num(o.fov, 0) * k; yawOff += num(o.yaw, 0) * RAD * k; pitch += num(o.pitch, 0) * k;
    }
    D = Math.max(3, D);
    S.d = snap ? D : damp(S.d, D, S.dv, .3, dt); S.h = snap ? H : damp(S.h, H, S.hv, .28, dt); S.side = snap ? side : damp(S.side, side, S.sv, .5, dt); S.f = snap ? fov : damp(S.f, fov, S.fv, .22, dt);
    // close = walk around me to a three-quarter view: parallax parts the two of us far better than height does
    const orb = e ? S.sgn * (swap ? 7 : 6 + near2 * num(base.orb, 25)) * RAD : 0; S.orb = snap ? orb : damp(S.orb, orb, S.orv, .42, dt);
    // --- place it. Walls: no room behind me = the camera climbs instead of clipping, so a corner becomes a map
    const y = S.yaw + yawOff + S.orb, sx = Math.sin(y), sz = Math.cos(y), hx = num(G.arena && G.arena.hx, 18) + .9, hz = num(G.arena && G.arena.hz, 13) + .7;
    let back = S.d; const ox = S.px - sz * S.side, oz = S.pz + sx * S.side; // screen-right = (-cos, sin) for a camera looking along (sin,cos)
    const room = (o, d, h) => d > 1e-4 ? (o + h) / d : d < -1e-4 ? (o - h) / d : 1e9; // distance to the wall going backwards
    back = Math.min(back, Math.max(1.6, Math.min(room(clamp(ox, -hx, hx), sx, hx), room(clamp(oz, -hz, hz), sz, hz))));
    const p2 = b.phase === 2, n = wall(sz > 0 ? NORTH : SOUTH, hz, ox - sx * back, sz, p2); if (n < hz && Math.abs(sz) > 1e-4) back = Math.min(back, Math.max(1.6, room(clamp(oz, -n, n), sz, n)));
    // see over my own shoulder: the line from the lens to their chest has to clear my back. That needs height when they are close.
    const kk = back / (back + Math.max(1.2, dist)), clear = e ? clamp((F.top - 1.1 * kk) / (1 - kk), 0, base === FORM.swap ? 3.4 : b.phase === 2 ? 5.2 : 4.2) : 0;
    const squeeze = clamp((S.d - back) / S.d, 0, 1), roof = num(G.arena && G.arena.h, 9) - .9;
    const md = F.dist * .86, wantH = clamp(Math.max(S.h, clear + (S.h - F.height) * .5, squeeze > .02 ? 1.5 + Math.sqrt(Math.max(0, md * md - back * back)) : 0, base === FORM.swap ? 0 : over(b, ox - sx * back, oz - sz * back)) + squeeze * .5, .8, b.phase === 2 ? 12 : roof); S.hh = snap || S.hh === undefined ? wantH : damp(S.hh, wantH, S.hhv || (S.hhv = { v: 0 }), .3, dt);
    const p = _b.set(clamp(ox - sx * back, -hx, hx), clamp(S.py + S.hh, .6, b.phase === 2 && !swap ? 14 : roof), clamp(oz - sz * back, -wall(NORTH, hz, ox - sx * back, sz, p2), wall(SOUTH, hz, ox - sx * back, sz, p2)));
    // --- aim sideways: between us
    const reachD = Math.min(dist, 15), tx = b.pos.x + dx / (dist || 1) * reachD * W, tz = b.pos.z + dz / (dist || 1) * reachD * W;
    const lt = snap ? 0 : .1 + (1 - trust) * .15;
    if (snap) { S.lx = tx; S.lz = tz; S.lxv.v = S.lzv.v = 0; } else { S.lx = damp(S.lx, tx, S.lxv, lt, dt); S.lz = damp(S.lz, tz, S.lzv, lt, dt); }
    const l = _c.set(S.lx, 0, S.lz);
    if (yawOff) { const c = Math.cos(yawOff), s = Math.sin(yawOff), ax = l.x - S.px, az = l.z - S.pz; l.x = S.px + ax * c + az * s; l.z = S.pz - ax * s + az * c; }
    // --- aim up and down: composed, not guessed. My feet sit low in the frame, their head stays below the top; if both do not fit (my back to a wall, seen steeply from above), the lens opens until they do, from my wheels up.
    const vx = l.x - p.x, vz = l.z - p.z, vl = Math.hypot(vx, vz) || 1, hb = Math.max(.9, ((S.px - p.x) * vx + (S.pz - p.z) * vz) / vl), he = e ? Math.max(1.2, Math.hypot(e.pos.x - p.x, e.pos.z - p.z)) : hb + 7;
    let hf = clamp(S.f, 24, 88) * .5 * RAD; const aFeet = Math.atan2(S.py - p.y, hb), aWaist = Math.atan2(S.py + 1.25 - p.y, hb), aHead = Math.atan2((e ? num(e.pos.y, 0) : 0) + 1.95 - p.y, he);
    const need = Math.max(0, (aHead - aWaist) * .5 / .82 - hf, (aHead - aFeet) / (.66 - F.feet) - hf); S.wide = snap ? need : damp(S.wide, need, S.wv, .25, dt); hf = Math.min(hf + S.wide, 41 * RAD);
    const th = Math.tan(hf), hi = aWaist + Math.atan(.86 * th), lo = aHead - Math.atan(.66 * th); let pit = aFeet - Math.atan(F.feet * th) - S.ext * .07 + S.grab * .05 + pitch * RAD; pit = lo > hi ? (lo + hi) / 2 : clamp(pit, lo, hi);
    S.pit = snap ? pit : damp(S.pit, pit, S.pitv, .16, dt); const run = Math.max(2, Math.hypot(l.x - p.x, l.z - p.z)); l.y = p.y + Math.tan(clamp(S.pit, -1.35, .6)) * run;
    // --- an operator is holding this. The worse your day gets, the less steady they are
    const hp = b.maxHp ? b.hp / b.maxHp : 1, nerve = .22 + (1 - sm(.12, .45, hp)) * .55, t = cam.t;
    p.x += noise(5, t * .55) * .05 * nerve; p.y += noise(6, t * .7) * .05 * nerve; l.x += noise(7, t * .6) * .07 * nerve; l.y += noise(8, t * .75) * .06 * nerve;
    if (S.hold > .5) { const q = (S.hold - .5) * .05; l.x += noise(9, t * 17) * q; l.y += noise(10, t * 19) * q; }
    pose(p, l, hf / RAD * 2, 0);
    if (e) cam.focus.set(e.pos.x, num(e.pos.y, 0) + 1.1, e.pos.z); else cam.focus.set(b.pos.x, 2.3, b.pos.z);
    S.snap = false;
  }

  // ---------------------------------------------------------------- the title: a slow push past the desk. The menu owns the left third.
  // menus may set G.cam.titleShot = {orbit.. or from..} (same as shot()) to use their own
  let tsh = null, tk = null;
  function title(dt) {
    if (cam.titleShot && tk !== cam.titleShot) { tk = cam.titleShot; cam.cur = build(tk); }
    if (cam.titleShot) return step(dt);
    const b = G.boss; if (!b || !b.pos) return; tsh = (tsh || 0) + dt;
    const a = num(b.yaw, 0) + .42 + Math.sin(tsh * .11) * .16, r = 6.6 + Math.sin(tsh * .07) * .5, p = _b, l = _c;
    p.set(b.pos.x + Math.sin(a) * r, 1.15 + Math.sin(tsh * .09) * .25, b.pos.z + Math.cos(a) * r);
    // aim beside him so he sits in the right third
    const rx = -Math.cos(a + PI), rz = Math.sin(a + PI); l.set(b.pos.x - rx * 1.7, 2.05, b.pos.z - rz * 1.7);
    p.x += noise(1, cam.t * .5) * .03; p.y += noise(2, cam.t * .6) * .03; pose(p, l, 36, 0); cam.focus.set(b.pos.x, 2.4, b.pos.z);
  }

  // ---------------------------------------------------------------- every frame, in real time (hit-stop freezes them, not the operator)
  cam.update = raw => {
    const dt = Math.min(.05, raw || 0); cam.t += dt;
    if (cam.mode === 'follow') follow(dt); else if (cam.mode === 'title') title(dt); else step(dt);
    const so = G.save && G.save.opts && G.save.opts.shake; if (typeof so === 'number') cam.strength = so;
    const C = G.camera;
    if (bl.T > 0 && bl.t < bl.T) { bl.t += dt; const k = EASE.inOut(clamp(bl.t / bl.T, 0, 1)); _q.copy(bl.q).slerp(C.quaternion, k); C.position.lerpVectors(bl.p, C.position.clone(), k); C.quaternion.copy(_q); C.fov = lerp(bl.f, C.fov, k); around(C, k); }
    // shake on top, in screen space
    let T = 0; for (let i = trauma.length - 1; i >= 0; i--) { const s = trauma[i]; s.t -= dt; if (s.t <= 0) { trauma.splice(i, 1); continue; } T += s.a * Math.pow(s.t / s.T, 1.4); }
    T = Math.min(1.25, T); spring(kx, 190, 15, dt); spring(kz, 190, 15, dt); spring(ky, 190, 15, dt); spring(fp, 170, 17, dt); spring(rl, 150, 13, dt);
    const m = cam.strength, A = (T * .45 + T * T * .75) * m, t = cam.t, w = 15 + 9 * (1 - T);
    if (A > .0005 || Math.abs(rl.x) > .001) {
      _e.set(noise(21, t * w) * 1.9 * RAD * A, noise(22, t * w * .93) * 1.7 * RAD * A, noise(23, t * w * .8) * 2.4 * RAD * A + rl.x * RAD * m, 'YXZ');
      C.quaternion.multiply(_q2.setFromEuler(_e));
      _a.set(noise(24, t * w) * .16 * A, noise(25, t * w * 1.1) * .2 * A, 0).applyQuaternion(C.quaternion); C.position.add(_a);
    }
    C.position.x += clamp(kx.x, -1.2, 1.2) * m; C.position.z += clamp(kz.x, -1.2, 1.2) * m; C.position.y = Math.max(.25, C.position.y + clamp(ky.x, -.8, .8) * m);
    if (C.far < 5000) C.far = 5000; C.fov = clamp(C.fov + clamp(fp.x, -14, 18) * (.35 + .65 * m), 12, 110);
    C.updateProjectionMatrix(); C.updateMatrixWorld(true); cam.trauma = T; G.camYaw = cam.mode === 'follow' ? S.yaw : cam.yaw; // steering: up = to them, always, wherever the lens stands
  };
  return cam;
}

let raw = 1 / 60;
export default {
  id: 'camera', order: 5,
  init(G) {
    const cam = G.cam = makeCam(G);
    G.shake = (a, t) => cam.shake(a, t);
    const on = (n, f) => G.bus && G.bus.on && G.bus.on(n, d => { try { f(d || {}); } catch (e) { console.warn('camera', n, e); } });
    const dir = () => { const b = G.boss, e = G.emp; if (!b || !e || !e.pos) return [0, 1]; return [e.pos.x - b.pos.x, e.pos.z - b.pos.z]; };
    // feel.js decides how hard it shakes; here is only the direction. You connect: shoved INTO the blow. They connect: knocked back.
    on('punch', d => cam.punch(clamp(num(d.fov, -3), -9, 9)));
    on('hit', d => { const [x, z] = dir(), p = clamp(num(d.dmg, 20) / 40, .15, 1.5); cam.kick(x, z, p * .75); if (p > .7) cam.roll((G.frame % 2 ? -1 : 1) * p * .8); });
    on('bossHurt', d => { const [x, z] = dir(), p = clamp(num(d.dmg, 8) / 14, .2, 1.4); cam.kick(-x, -z, p * .34); cam.roll((G.frame % 2 ? -1 : 1) * p * .6); });
    on('empDead', () => cam.punch(-7));
    on('break', d => { const q = d.prop && (d.prop.pos || d.prop.position || (d.prop.root && d.prop.root.position)), b = G.boss; const far = q && b ? Math.hypot(q.x - b.pos.x, q.z - b.pos.z) : 6; cam.shake(clamp(.34 - far * .015, .08, .34), .3); });
    // whoever forgot to give the camera back: the fight always has it
    on('state', d => { if (d.to === 'fight' && cam.mode !== 'follow') cam.release(.55); else if (d.to === 'title') { cam.mode = 'title'; cam.cur = null; } else if (d.from === 'title' && cam.mode === 'title') cam.release(0); });
    on('phase', () => cam.snap());
    on('empEnter', () => { if (cam.mode === 'follow') cam.S.yv.v *= .2; });
  },
  update(G, dt, rawDt) { raw = num(rawDt, dt); },
  late(G, dt, r) { G.cam.update(G.paused ? 0 : num(r, raw)); },
};
