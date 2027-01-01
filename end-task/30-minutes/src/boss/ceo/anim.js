// How Will Portcullis moves. Poses are written as "where the hands are", solved to joint rotations once,
// then blended with overlap (hips lead, hands arrive last), overshoot and springs, on top of a chair that
// is really pushed by its feet. Metres before CEO_SCALE, he faces +Z, his left = +X.
//   const anim = createCEOAnim(rig, head)
//   anim.pose('raise', .6)              blend to a pose        anim.pose({base:'raise', chest:[.2,.3,0]}, .4)
//   anim.play('slam', {windup:.7, active:.12, recover:.8})     windup > strike > recover by itself
//   anim.setLoco({vx,vz,yawRate})  anim.look(worldPos|null)  anim.hit(dx,dz,power)  anim.stagger(dx,dz,s)  anim.reset()
//   anim.update(dt, t)
import * as THREE from 'three';
import { POSES, CLIPS, ALIAS } from './poses.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k;
const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
const sm = k => k * k * (3 - 2 * k);

// joints that a pose owns, in the order in which a movement runs through the body (0 = first)
const LAG = {
  hips: 0, spine: .04, chest: .08, neck: .12, head: .16,
  shoulderL: .08, shoulderR: .08, upperL: .12, upperR: .12, foreL: .2, foreR: .2, handL: .28, handR: .28,
};
const JN = Object.keys(LAG);
// raw joint names other files may use > what they are here
const JALIAS = { shL: 'upperL', shR: 'upperR', elL: 'foreL', elR: 'foreR', wrL: 'handL', wrR: 'handR', torso: 'chest', pelvis: 'hips', hipL: 'legL', hipR: 'legR' };
// single numbers a pose owns
const NUM0 = {
  hx: 0, hy: 0, hz: 0,                    // the body leaves the seat
  lift: 0, spin: 0, pitch: 0, roll: 0, back: 0,   // chair: gas lift, swivel, tilt, backrest
  flx: .17, fly: .09, flz: .36, flp: 0,   // feet: where, how much the toes point down
  frx: -.17, fry: .09, frz: .36, frp: 0,
  free: 0,                                // 0 = feet stand on the floor and step, 1 = feet are where the pose says
  curlL: .25, curlR: .25, ptL: 0, ptR: 0, look: 1, shake: 0,
};
const NK = Object.keys(NUM0);

const EASE = {
  lin: k => k,
  wind: k => 1 - Math.pow(1 - k, 2.6),
  strike: k => Math.pow(k, 1.9),
  out: k => 1 - Math.pow(1 - k, 3),
  inout: sm,
  rec: k => sm(sm(k)) * .45 + sm(k) * .55,
};

class Spring {            // damped spring on one number
  constructor(f = 3, z = .4) { this.x = 0; this.v = 0; this.w = f * Math.PI * 2; this.z = z; }
  step(target, dt) {
    const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (this.w * this.w * (target - this.x) - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; }
    if (!isFinite(this.x)) this.x = this.v = 0;
    return this.x;
  }
  kick(v) { this.v += v; }
}

// two-bone IK in the parent's space. sgn +1: bends to local +Z (arm), -1: to local -Z (leg). Returns the hinge angle.
const _d = V(), _p = V(), _u = V(), _w = V(), _n = V(), _x = V(), _y = V(), _m = new THREE.Matrix4(), _q = Q();
function ik(outQ, from, parentQ, target, pole, a, b, sgn) {
  _d.copy(target).sub(from);
  const d = clamp(_d.length(), Math.abs(a - b) + .02, a + b - .004);
  _d.normalize();
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d));
  if (_p.lengthSq() < 1e-6) _p.set(_d.y, -_d.x, .1); _p.normalize();
  const cA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sA = Math.sqrt(1 - cA * cA);
  _u.copy(_d).multiplyScalar(cA).addScaledVector(_p, sA);
  _w.copy(_d).multiplyScalar(d).addScaledVector(_u, -a).normalize();
  _n.copy(_w).addScaledVector(_u, -_w.dot(_u));
  if (_n.lengthSq() < 1e-8) _n.copy(_p).negate(); _n.normalize().multiplyScalar(sgn);
  _y.copy(_u).negate(); _x.crossVectors(_y, _n);
  _m.makeBasis(_x, _y, _n); outQ.setFromRotationMatrix(_m);
  outQ.premultiply(_q.copy(parentQ).invert());
  return Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
}

export function createCEOAnim(rig, head = null) {
  const j = rig.j, S2 = ['L', 'R'], SG = { L: 1, R: -1 };
  const rest = {}; for (const k in j) if (j[k]?.position) rest[k] = j[k].position.clone();
  const len = o => o.position.length();
  const ARM = [len(j.foreL), len(j.handL)], LEG = [len(j.shinL), len(j.footL)];
  const eul = new THREE.Euler();
  const qe = (r, q = Q()) => q.setFromEuler(eul.set(r?.[0] || 0, r?.[1] || 0, r?.[2] || 0, 'YXZ'));

  // ---------- compile: "hand at x,y,z" > rotations
  const cache = new Map();
  function resolve(p) {                          // name | {base, …} > flat spec
    if (typeof p === 'string') {
      let n = ALIAS[p] || p;
      if (!POSES[n]) n = guess(p);
      const s = POSES[n];
      return s.base ? { ...resolve(s.base), ...s, base: undefined } : s;
    }
    const b = p.base ? resolve(p.base) : null;
    return b ? { ...b, ...p, base: undefined, _raw: p } : { ...p, _raw: p };
  }
  function guess(n) {                            // a name nobody wrote: the nearest thing, never an error
    const s = String(n).toLowerCase(), r = /l$|left/.test(s) && !/uppercutl?$/.test(s) ? 'L' : 'R';
    const hit = [[/wind|raise|charge.?up|prep/, 'raise'], [/slam|smash|stamp|hammer|pound/, 'slam'], [/throw|toss|fling|hurl|pitch/, 'throw' + r], [/sweep|swing|swipe|slash|swat/, 'swing' + r],
      [/cast|shoot|fire|blast|beam/, 'cast'], [/grab|catch|grip/, 'grabR'], [/spin|whirl/, 'spin'], [/jump|leap|hop/, 'jump'], [/land/, 'land'], [/type|key/, 'type'], [/press|enter|click|button/, 'press'],
      [/point/, 'point'], [/laugh/, 'laugh'], [/hurt|hit|flinch/, 'hurt'], [/dead|die|death/, 'dead'], [/stun|dizzy|stagger/, 'dizzy'], [/open|wide|hug/, 'open'], [/roar|shout/, 'roar'], [/clap/, 'clap'], [/kick/, 'kick'], [/stomp/, 'stompR'], [/tired|slump|rest/, 'slump']]
      .find(([re]) => re.test(s));
    if (!hit) console.warn('ceo-anim: no pose', n); return hit ? hit[1] : 'idle';
  }
  function compile(p) {
    const key = typeof p === 'string' ? p : null;
    if (key && cache.has(key)) return cache.get(key);
    const s = resolve(p), out = { q: {}, n: {}, kind: s.kind || 'rec', drift: s.drift ?? 0, face: s.face, loop: s.loop || null, name: key || s._raw?.base || 'custom', raw: !key };
    const only = !key && !p.base;                // raw joints without a base: everything else stays where it is
    // torso
    const hipP = rest.seat.clone().add(rest.hips).add(V(s.hx || 0, s.hy || 0, s.hz || 0));
    const qh = qe(s.hips), qs = qe(s.spine), qc = qe(s.chest);
    if (!only || s.hips) out.q.hips = qh; if (!only || s.spine) out.q.spine = qs; if (!only || s.chest) out.q.chest = qc;
    if (!only || s.neck) out.q.neck = qe(s.neck); if (!only || s.head) out.q.head = qe(s.head);
    const P = hipP.clone(), A = qh.clone();
    P.add(rest.spine.clone().applyQuaternion(A)); A.multiply(qs);
    P.add(rest.chest.clone().applyQuaternion(A)); A.multiply(qc);      // chest frame
    for (const S of S2) {
      const g = SG[S], h = s[S]; if (!h && only) continue;
      const hh = h || POSES.idle[S];
      const qsh = qe([0, 0, g * (hh.shrug || 0)]);
      const B = A.clone(), W = P.clone().add(rest['shoulder' + S].clone().applyQuaternion(B)); B.multiply(qsh);
      W.add(rest['upper' + S].clone().applyQuaternion(B));
      const t = V(...hh.at), pole = V(...(hh.el || [g * .55, -.75, -.45])).normalize();
      const qu = Q(), bend = ik(qu, W, B, t, pole, ARM[0], ARM[1], 1), tw = hh.tw ?? 1.57;
      // half of the forearm's twist sits in the elbow, half in the wrist
      out.q['shoulder' + S] = qsh; out.q['upper' + S] = qu;
      out.q['fore' + S] = qe([-bend, 0, 0]).multiply(qe([0, -g * tw * .5, 0]));
      out.q['hand' + S] = qe([0, -g * tw * .5, 0]).multiply(qe(hh.hand));
      out.n['curl' + S] = hh.curl ?? .25; out.n['pt' + S] = hh.pt ?? 0;
    }
    const L = s.fL, R = s.fR;
    if (L) { out.n.flx = L[0]; out.n.fly = L[1]; out.n.flz = L[2]; out.n.flp = L[3] || 0; } else if (!only) for (const k of ['flx', 'fly', 'flz', 'flp']) out.n[k] = NUM0[k];
    if (R) { out.n.frx = R[0]; out.n.fry = R[1]; out.n.frz = R[2]; out.n.frp = R[3] || 0; } else if (!only) for (const k of ['frx', 'fry', 'frz', 'frp']) out.n[k] = NUM0[k];
    for (const k of ['hx', 'hy', 'hz', 'lift', 'spin', 'pitch', 'roll', 'back', 'look', 'shake']) if (s[k] !== undefined || !only) out.n[k] = s[k] ?? NUM0[k];
    if (!only || L || R) out.n.free = s.free ?? (L || R ? 1 : 0);
    // raw joints on top: {upperR:[x,y,z]} or the short names from the contract
    if (s._raw) for (const k in s._raw) {
      const n = JALIAS[k] || k, v = s._raw[k];
      if (LAG[n] !== undefined && Array.isArray(v) && !['hips', 'spine', 'chest', 'neck', 'head'].includes(n)) out.q[n] = qe(v);
      else if (LAG[n] !== undefined && Array.isArray(v) && n !== k) out.q[n] = qe(v);
    }
    if (key) cache.set(key, out);
    return out;
  }

  // ---------- state
  const cur = { q: {}, n: { ...NUM0 } }, from = { q: {}, n: { ...NUM0 } };
  for (const n of JN) { cur.q[n] = Q(); from.q[n] = Q(); }
  let to = compile('idle'), T = .001, tt = 1, ease = EASE.rec, kind = 'rec', held = 0, over = 0, name = 'idle';
  const loco = { vx: 0, vz: 0, yawRate: 0 }, sl = { vx: 0, vz: 0, yr: 0 };
  let queue = [], clock = 0, blinkAt = 2, lookAt = null, baseYaw = 0, idleT = 0, fid = null, talk = 0, dead = false;
  const lookS = { y: new Spring(2.6, .75), p: new Spring(2.6, .75) };
  const sp = {                                   // everything that trails behind
    pitch: new Spring(1.5, .32), roll: new Spring(1.6, .32), back: new Spring(2.6, .22), headP: new Spring(3, .3), headR: new Spring(3, .3), headY: new Spring(2.6, .4),
    hitP: new Spring(3.2, .28), hitR: new Spring(3.2, .28), hitY: new Spring(2.8, .32), sink: new Spring(3.4, .25), tie: new Spring(1.8, .16), tieR: new Spring(1.8, .16), arm: new Spring(3.6, .3), mop: new Spring(2.8, .15), mopR: new Spring(2.8, .15),
  };
  let chestPrev = { p: 0, r: 0, y: 0 };
  const feet = { L: { w: V(), a: V(), b: V(), k: 1, dur: .2, on: false, y: 0 }, R: { w: V(), a: V(), b: V(), k: 1, dur: .2, on: false, y: 0 } };
  const wq = Q(), wv = V(), wv2 = V(), hq = Q(), hp = V(), tq = Q(), IDQ = Q(), pole = V();
  for (const n of JN) if (to.q[n]) cur.q[n].copy(to.q[n]); Object.assign(cur.n, to.n);

  function pose(p, time = .3, opt) {
    const c = compile(p);
    for (const n of JN) from.q[n].copy(cur.q[n]); Object.assign(from.n, cur.n);
    // raw joints only: keep the rest of what we were heading for
    if (c.raw && !(typeof p === 'object' && p.base)) { const m = { ...to, ...c, q: { ...to.q, ...c.q }, n: { ...to.n, ...c.n } }; to = m; } else to = c;
    // spin never unwinds: take the short way
    if (Math.abs((to.n.spin ?? 0) - from.n.spin) > Math.PI && !(typeof p === 'object' && p.spin)) from.n.spin -= Math.round((from.n.spin - (to.n.spin ?? 0)) / (Math.PI * 2)) * Math.PI * 2;
    T = Math.max(.016, time); tt = 0; held = 0; over = 0; name = c.name; idleT = 0; fid = null;
    kind = c.kind; const e = typeof opt === 'string' ? opt : opt?.ease; ease = EASE[e] || EASE[kind] || EASE.rec;
    if (kind === 'strike') { sp.back.kick(1.5); sp.arm.kick(-1); }
    if (c.face && head?.expression) { try { head.expression(c.face, T + .7); } catch { /* the face is optional */ } }
    try { rig.screen?.set?.(kind === 'wind' ? 'busy' : kind === 'stun' ? 'hang' : 'idle'); } catch { /* optional */ }
    return api;
  }
  function play(n, o = {}) {
    const c = CLIPS[n] || CLIPS[ALIAS[n]] || null, w = o.windup ?? .6, a = o.active ?? .14, r = o.recover ?? .6;
    queue = [];
    if (c) { for (const [ph, k, ps, d, e] of c) { const base = ph === 'w' ? 0 : ph === 'a' ? w : w + a, L = ph === 'w' ? w : ph === 'a' ? a : r; queue.push([base + k * L, ps, d * L, e]); } }
    else { const isW = compile(n).kind === 'wind'; queue = isW ? [[0, n, w]] : [[0, n, w]]; }
    queue.sort((x, y) => x[0] - y[0]); queue.t = 0; queue.loop = o.loop ? w + a + r : 0; queue.all = queue.slice();
    run(0); return api;
  }
  function run(dt) {
    if (!queue.all) return; queue.t += dt;
    while (queue.length && queue[0][0] <= queue.t + 1e-6) { const q = queue.shift(); pose(q[1], q[2], q[3]); }
    if (!queue.length && queue.loop && queue.t >= queue.loop) { const a = queue.all, l = queue.loop; queue = a.slice(); queue.all = a; queue.loop = l; queue.t = 0; }
  }

  // ---------- feet: planted in the world, they step when the chair has left them behind and push it along
  function foot(S, dt, speed) {
    const f = feet[S], o = feet[S === 'L' ? 'R' : 'L'], n = cur.n, a = S === 'L' ? 'fl' : 'fr', g = SG[S], root = rig.root;
    const free = clamp(n.free);
    // home: slightly turned towards where he's rolling
    wv.set(n[a + 'x'] + clamp(sl.vx * .025, -.1, .1), NUM0.fly, n[a + 'z'] + clamp(sl.vz * .02, -.12, .1)); if (free > .5) wv.set(NUM0[a + 'x'], NUM0.fly, NUM0[a + 'z']);
    root.localToWorld(wv);
    if (!f.on) { f.w.copy(wv); f.k = 1; f.on = true; }
    const sc = rig.scale || 1.7;
    if (f.k < 1) {
      f.k = Math.min(1, f.k + dt / f.dur);
      wv2.set(sl.vx, 0, sl.vz).multiplyScalar(f.dur * .9 + .06); wv2.clampLength(0, .34 * sc); root.getWorldQuaternion(wq); wv2.applyQuaternion(wq);
      f.b.copy(wv).add(wv2); f.w.lerpVectors(f.a, f.b, sm(f.k)); f.y = Math.sin(f.k * Math.PI) * (.05 + Math.min(.1, speed * .02));
    } else {
      f.y = 0; const e = Math.hypot(f.w.x - wv.x, f.w.z - wv.z) / sc;
      if ((e > .15 + Math.min(.12, speed * .03) && (o.k >= .55)) || e > .42) { f.k = 0; f.a.copy(f.w); f.dur = clamp(.3 - speed * .03, .13, .26); if (speed > .8) api.onStep?.(S, speed); }
    }
    f.w.y = wv.y;
    wv.copy(f.w); root.worldToLocal(wv); wv.y = NUM0.fly + f.y;
    if (free > 0) { wv2.set(n[a + 'x'], n[a + 'y'], n[a + 'z']); wv.lerp(wv2, free); }
    return wv;
  }

  function update(dt, t) {
    if (!(dt > 0)) return; dt = Math.min(dt, .05); clock += dt; run(dt);
    const n = cur.n;
    sl.vx = damp(sl.vx, loco.vx, 14, dt); sl.vz = damp(sl.vz, loco.vz, 14, dt); sl.yr = damp(sl.yr, loco.yawRate, 14, dt);
    const speed = Math.hypot(sl.vx, sl.vz);

    // the push of a kick: the standing leg drives, the other one swings through, the whole man rocks with it
    const GG = globalThis.G, bb = GG?.boss, own = bb && bb.root === rig.group;
    if (!lookSet) { const e = own && GG.emp; lookAt = e?.pos ? autoLook.set(e.pos.x, (e.pos.y || 0) + 1.45, e.pos.z) : null; }
    if (own && bb.kick) { const kk = bb.kick; if (kk.t < kickT && (kk.power || 0) > .05) { const S = kk.side > 0 ? 'L' : 'R', o = feet[S === 'L' ? 'R' : 'L'], f = feet[S], p = Math.min(1.4, kk.power); f.k = 1; if (o.k >= 1 && o.on) { o.k = 0; o.a.copy(o.w); o.dur = .22; } sp.pitch.kick(1.1 * p); sp.headP.kick(-1.6 * p); sp.back.kick(1.4 * p); sp.hitY.kick((S === 'L' ? -1 : 1) * 1.3 * p); sp.tie.kick(2 * p); } kickT = kk.t; }

    // 1. blend. Hips lead, hands arrive last; strikes shoot past the target and swing back
    tt += dt; const k0 = Math.min(1, tt / T); if (k0 >= 1) held += dt;
    const strike = kind === 'strike', wind = kind === 'wind';
    over = strike && k0 >= 1 ? Math.exp(-8 * held) * Math.sin(held * 20) * .13 : wind ? .05 * (1 - Math.exp(-held * 1.2)) * (k0 >= 1 ? 1 : 0) : 0;
    for (const jn of JN) {
      const q = to.q[jn]; if (!q) continue;
      const lag = LAG[jn] * (strike ? .9 : 1), k = ease(clamp((k0 - lag * (1 - k0 * .0)) / (1 - lag))) + over;
      cur.q[jn].slerpQuaternions(from.q[jn], q, k);
    }
    const kn = ease(k0) + over * .6; for (const k of NK) if (to.n[k] !== undefined) n[k] = lerp(from.n[k], to.n[k], k === 'free' ? clamp(k0 * 3) : k === 'look' ? k0 : kn);

    // 2. life: breathing, fidgets, wind-up tremble
    const calm = name === 'idle' ? 1 : .35, br = Math.sin(clock * 1.7), br2 = Math.sin(clock * 1.7 - .7);
    if (name === 'idle' && speed < .6) { idleT += dt; } else idleT = 0;
    const trem = (n.shake + (wind ? Math.min(1, held * 1.3) * .5 + k0 * .15 : 0)) * .02;
    const tr = trem ? Math.sin(clock * 71) * trem : 0, tr2 = trem ? Math.sin(clock * 83 + 1) * trem : 0;

    // motion that a pose keeps up while it's held (typing, laughing, tugging)
    const lk = to.loop ? clamp(k0 * 1.6 - .5) : 0, ad = lk > 0 ? to.loop(tt) : null;
    const nl = ad?.n || null, NX = k => nl && nl[k] ? nl[k] * lk : 0;

    // 3. springs: the chair leans into its own weight, everything loose comes after
    const ax = (sl.vx - (update.vx || 0)) / dt, az = (sl.vz - (update.vz || 0)) / dt; update.vx = sl.vx; update.vz = sl.vz;
    const P = sp.pitch.step(clamp(az * -.010 + sl.vz * .022, -.22, .22), dt), R = sp.roll.step(clamp(ax * .010 - sl.vx * .018 + sl.yr * speed * .012, -.22, .22), dt);
    const hitP = sp.hitP.step(0, dt), hitR = sp.hitR.step(0, dt), hitY = sp.hitY.step(0, dt), sink = sp.sink.step(0, dt), arm = sp.arm.step(0, dt);

    // chair
    const seat = j.seat; baseYaw -= sl.yr * dt; baseYaw = damp(baseYaw, 0, speed > .4 ? 2.2 : .15, dt); if (j.base) j.base.rotation.y = baseYaw - 0;
    seat.position.set(rest.seat.x, rest.seat.y + n.lift + (api.gas || 0) + sink * .06 + br * .002 * calm, rest.seat.z);
    seat.rotation.set(n.pitch + NX('pitch') + P * .55 + hitP * .25, n.spin + NX('spin') + Math.sin(clock * .55) * .05 * calm * (speed < .3 ? 1 : 0), n.roll + NX('roll') + R * .55 + hitR * .25, 'YXZ');
    if (j.back) j.back.rotation.x = -n.back - sp.back.step(clamp(az * .012, -.2, .25) - (cur.q.chest.x + cur.q.spine.x) * .35, dt) * .5;
    if (rig.wheels) for (const y of rig.wheels) {
      const lx = sl.vx - sl.yr * -y.position.z * 0, lz = sl.vz; const bx = lx * Math.cos(baseYaw) - lz * Math.sin(baseYaw), bz = lx * Math.sin(baseYaw) + lz * Math.cos(baseYaw), v = Math.hypot(bx, bz);
      if (v > .15) { const w = Math.atan2(bx, bz); let d = w - y.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); y.rotation.y += d * (1 - Math.exp(-v * 3 * dt)); (y.wheel || y.children[0]).rotation.x += v * dt / .05; }
    }

    // torso
    const H = j.hips, set = (nm, x, y, z) => { const e = ad && ad[nm]; if (e) { x += e[0] * lk; y += e[1] * lk; z += e[2] * lk; } tq.setFromEuler(eul.set(x, y, z, 'YXZ')); j[nm].quaternion.copy(cur.q[nm]).multiply(tq); };
    H.position.set(rest.hips.x + n.hx, rest.hips.y + n.hy + NX('hy') + br * .003, rest.hips.z + n.hz);
    set('hips', hitP * .2, hitY * .2, R * .15 + hitR * .2);
    set('spine', P * .5 + br * .010 + hitP * .4 + tr * .4, hitY * .35 + sl.yr * .02, -R * .35 + hitR * .4 + tr2 * .3);
    set('chest', P * .55 + br2 * .014 + hitP * .5 + tr * .5, hitY * .5 + clamp(sl.yr * .06, -.22, .22), -R * .5 + hitR * .5 + tr2 * .4);

    // arms
    for (const S of S2) {
      const g = SG[S];
      set('shoulder' + S, 0, 0, g * (br2 * .012 + .02 * (1 - Math.abs(tr))));
      set('upper' + S, -arm * .10 + tr * 1.2 + P * .25, 0, g * (br * .008) + R * .2 + tr2);
      set('fore' + S, -arm * .14 + tr * .8 + br2 * .01, 0, tr2 * .6);
      set('hand' + S, arm * .2 + tr * 1.6, 0, tr2);
      const drum = name === 'idle' && idleT > 1.5 ? Math.max(0, Math.sin(clock * 11 + g)) * Math.max(0, Math.sin(clock * .6 + g)) * .16 : 0;
      const cu = clamp(n['curl' + S] + drum), pt = clamp(n['pt' + S]);
      if (rig.setHand) rig.setHand(S, cu, pt); else { if (j['fingers' + S]) j['fingers' + S].rotation.x = -cu * 1.6 * (1 - pt); if (j['thumb' + S]) j['thumb' + S].rotation.x = -cu * .5; }
    }

    // head: he never takes his eyes off you, whatever the arms are doing
    let ty = 0, tp = 0;
    if (lookAt && n.look > .01) {
      j.chest.updateWorldMatrix(true, false); wv.copy(lookAt); j.chest.worldToLocal(wv).sub(rest.neck); wv.y -= rest.head.y;
      ty = clamp(Math.atan2(wv.x, wv.z), -1.15, 1.15); tp = clamp(-Math.atan2(wv.y, Math.hypot(wv.x, wv.z)), -.6, .75); if (wv.z < 0 && Math.abs(Math.atan2(wv.x, wv.z)) > 2.4) ty *= .3;
    }
    const ly = lookS.y.step(ty * n.look, dt), lp = lookS.p.step(tp * n.look, dt);
    const nod = talk > 0 ? Math.sin(clock * 9) * .03 * talk + Math.sin(clock * 5.3) * .04 * talk : 0;
    const hl = sp.headP.step(clamp(az * .006, -.2, .2), dt), hr = sp.headR.step(clamp(ax * .006, -.2, .2), dt);
    set('neck', lp * .4 + hl * .5 - P * .4 + hitP * .5, ly * .4 + hitY * .5, hr * .4 + hitR * .4);
    set('head', lp * .6 + hl + nod + hitP * .6 - br * .008 + tr, ly * .6 + hitY * .5 + tr2 * .6, hr + hitR * .6 + Math.sin(clock * .43) * .02 * calm);
    if (j.eyeL && lookAt) { const ex = clamp(ty * n.look - ly, -.4, .4), ey = clamp(tp * n.look - lp, -.3, .3); j.eyeL.rotation.set(ey, ex, 0); j.eyeR.rotation.set(ey, ex, 0); }

    // tie and mop: swing with the chest
    eul.setFromQuaternion(tq.copy(j.spine.quaternion).multiply(j.chest.quaternion), 'YXZ');
    const cp = eul.x, cr = eul.z, cy = eul.y, vp = (cp - chestPrev.p) / dt, vr = (cr - chestPrev.r) / dt, vy = (cy - chestPrev.y) / dt; chestPrev = { p: cp, r: cr, y: cy };
    const te = sp.tie.step(clamp(-vp * .05 - az * .012, -.9, .9), dt), tr3 = sp.tieR.step(clamp(-vr * .05 + vy * .05 - ax * .01 + sl.yr * .06, -.9, .9), dt);
    if (j.tie0) { j.tie0.rotation.set(Math.min(.05, te * .5 - Math.max(0, cp) * .8 - .02), 0, tr3 * .6 - cr * .6); j.tie1.rotation.set(Math.min(.1, te * .6), 0, tr3 * .5); if (j.tie2) j.tie2.rotation.set(Math.min(.12, te * .7), 0, tr3 * .6); }
    const mp = sp.mop.step(clamp(-vp * .04 - az * .01, -.6, .6), dt), mr = sp.mopR.step(clamp(vy * .05 + sl.yr * .05 - ax * .008, -.6, .6), dt);
    api.mop.p = mp; api.mop.r = mr; if (j.mop) j.mop.rotation.set(mp * .35, mr * .3, mr * .35);

    // legs: from where the hips are now to where the feet stand
    hp.copy(H.position).applyEuler(seat.rotation).add(seat.position); hq.copy(seat.quaternion).multiply(H.quaternion);
    rig.root.updateWorldMatrix(true, false);
    for (const S of S2) {
      const g = SG[S], th = j['thigh' + S], sn = j['shin' + S], ft = j['foot' + S], tg = foot(S, dt, speed); hold.copy(tg);
      const a = S === 'L' ? 'fl' : 'fr', from3 = wv2.copy(rest['thigh' + S]).applyQuaternion(hq).add(hp);
      pole.set(g * .32, .75, .75);
      const b = ik(th.quaternion, from3, hq, hold, pole, LEG[0], LEG[1], -1); sn.rotation.set(b, 0, 0);
      // sole flat on the floor (or toes down when the pose says so)
      tq.copy(hq).multiply(th.quaternion).multiply(sn.quaternion).invert();
      const flat = Q0.setFromEuler(eul.set(n[a + 'p'] * clamp(n.free) + (feet[S].k < 1 ? Math.sin(feet[S].k * Math.PI) * .45 * (1 - clamp(n.free)) : 0), g * .16, 0, 'YXZ'));
      ft.quaternion.copy(tq.multiply(flat));
    }
    if (talk > 0) talk = Math.max(0, talk - dt * 0);
  }
  const hold = V(), Q0 = Q(), autoLook = V(); let lookSet = false, kickT = 9;

  const api = {
    pose, play, update, mop: { p: 0, r: 0 }, gas: 0, onStep: null, springs: sp,
    setLoco(o) { if (o) { loco.vx = o.vx || 0; loco.vz = o.vz || 0; loco.yawRate = o.yawRate || 0; } },
    look(v) { lookSet = !!v; lookAt = v || null; },
    talk(a) { talk = clamp(+a || 0); },
    hit(dx = 0, dz = -1, p = .5) { sp.hitP.kick(-dz * 5 * -1 * p); sp.hitR.kick(-dx * 5 * p); sp.hitY.kick((Math.random() - .5) * 7 * p); sp.sink.kick(-6 * p); sp.arm.kick(5 * p); sp.back.kick(-3 * p); },
    stagger(dx = 0, dz = -1, s = 1) { api.hit(dx, dz, .6 + s); pose('hurt', .14); },
    thump(p = 1) { sp.sink.kick(-9 * p); sp.hitP.kick(1.6 * p); sp.back.kick(4 * p); sp.arm.kick(3 * p); },
    reset() { queue = []; pose('idle', .01); for (const k in sp) { sp[k].x = sp[k].v = 0; } feet.L.on = feet.R.on = false; talk = 0; },
    has: n => !!(POSES[n] || POSES[ALIAS[n]] || CLIPS[n]), list: () => ({ poses: Object.keys(POSES), clips: Object.keys(CLIPS) }),
    get name() { return name; }, get kind() { return kind; }, get busy() { return queue.length > 0 || tt < T; },
  };
  return api;
}
export { createCEOAnim as default };
export class CeoAnimator { constructor(rig, head) { return createCEOAnim(rig, head); } }
