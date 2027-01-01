// A puppeteer for the entrance scenes (s84): walks, rolls and poses an employee's rig without the fight running.
// Everything goes through target angles with springy smoothing, so no two poses ever snap. weight 0 = the normal animator shows.
import * as THREE from 'three';
const JN = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'handL', 'shR', 'elR', 'handR', 'hipL', 'knL', 'ftL', 'hipR', 'knR', 'ftR'];
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ang = a => Math.atan2(Math.sin(a), Math.cos(a));
const ease = k => k * k * (3 - 2 * k);

export function makeActor(G, S, e) {
  const rig = e.rig || (e.body && e.body.j ? e.body : null), root = e.root || (rig && rig.root), j = rig && rig.j;
  const cur = {}, vel = {}; for (const n of JN) { cur[n] = [0, 0, 0]; vel[n] = 0; }
  const a = {
    e, rig, root, j, speed: 0, phase: 0, w: 1, wTo: 1, rate: 13, hold: {}, base: {}, lift: 0, liftTo: 0, air: 0, sway: 1, stride: 1, glide: 0, lean: 0, leanTo: 0, crouch: 0, crouchTo: 0, twist: 0, tuck: 0, roll: 0, sit: 0, onStep: null, y: 0, tilt: 0,
    get x() { return e.pos.x; }, get z() { return e.pos.z; }, get yaw() { return e.yaw; },
    put(x, z, yaw) { e.pos.x = x; e.pos.z = z; if (yaw !== undefined) e.yaw = yaw; a.sync(); return a; },
    sync() { if (!root) return; root.visible = !a.hidden; root.position.set(e.pos.x, (e.pos.y || 0) + a.y, e.pos.z); root.rotation.set(0, e.yaw, 0); root.updateMatrixWorld(true); },
    /** arms/upper body stay like this while the legs do their thing: {shR:[x,y,z], ...}; null = let go */
    carry(p, rate) { if (p === null) a.hold = {}; else a.hold = { ...a.hold, ...p }; if (rate) a.rate = rate; return a; },
    set(p) { a.hold = { ...p }; return a; },
    /** one of the shared poses of the fight, held over the legs */
    anim(name, t = .2, o) { try { a.wTo = 0; rig.play ? rig.play(name, t, o) : rig.pose(name, t); } catch (x) {} return a; },
    pose(name, t = .2) { try { a.wTo = 0; rig.pose(name, t); } catch (x) {} return a; },
    own() { a.wTo = 1; return a; },
    face(p) { const q = p && p.pos ? p.pos : p; return Math.atan2(q.x - e.pos.x, q.z - e.pos.z); },
    * turn(yaw, sec = .4) { const y0 = e.yaw, d = ang(yaw - y0); let t = 0; while (t < sec) { t += S.dt; e.yaw = y0 + d * ease(clamp(t / sec, 0, 1)); yield; } },
    /** walk or run to x,z. o.until 0..1: hand back early; o.face: keep facing that yaw (strafe) */
    * go(x, z, v = 1.6, o = {}) {
      const x0 = e.pos.x, z0 = e.pos.z, L = Math.hypot(x - x0, z - z0); if (L < .02) return; let s = 0, sp = o.from === undefined ? a.speed : o.from; const yaw = Math.atan2(x - x0, z - z0);
      while (s < L * (o.until || 1)) { const left = L - s, want = o.brake === false ? v : Math.min(v, .35 + left * (v > 4 ? 5 : 3.2)); sp += clamp(want - sp, -S.dt * 26, S.dt * (o.acc || 14)); s += sp * S.dt; const k = Math.min(1, s / L); e.pos.x = x0 + (x - x0) * k; e.pos.z = z0 + (z - z0) * k;
        const ty = o.face === undefined ? yaw : o.face; e.yaw += ang(ty - e.yaw) * (1 - Math.exp(-S.dt * 11)); a.speed = sp; yield; }
      if (!o.keep) a.speed = 0;
    },
    /** a souls roll: d metres in direction yaw */
    * dodge(yaw, d = 3, sec = .52) { const x0 = e.pos.x, z0 = e.pos.z; let t = 0; e.yaw = yaw; a.speed = 0; while (t < sec) { t += S.dt; const k = clamp(t / sec, 0, 1), q = 1 - Math.pow(1 - k, 1.7); e.pos.x = x0 + Math.sin(yaw) * d * q; e.pos.z = z0 + Math.cos(yaw) * d * q; a.tuck = Math.sin(Math.min(1, k * 1.12) * PI); a.roll = ease(clamp(k * 1.12, 0, 1)) * PI * 2; yield; } a.tuck = 0; a.roll = 0; },
    * hop(h = .7, sec = .5) { let t = 0; while (t < sec) { t += S.dt; const k = clamp(t / sec, 0, 1); a.y = 4 * h * k * (1 - k); yield; } a.y = 0; },
    say(text, o) { try { rig && rig.talk && rig.talk(.5 + text.length * .05); } catch (x) {} S.say(e, text, { name: e.def && e.def.name, ...o }); },
    mood(m) { try { rig && rig.mood && rig.mood(m); } catch (x) {} return a; },
    head(up = 0) { const o = new THREE.Vector3(); if (j && j.head) { j.head.updateWorldMatrix(true, false); o.setFromMatrixPosition(j.head.matrixWorld); } else o.set(e.pos.x, 1.6, e.pos.z); o.y += up; return o; },
    hand(s = 'R') { const o = new THREE.Vector3(); const h = j && j['hand' + s]; if (h) { h.updateWorldMatrix(true, false); o.setFromMatrixPosition(h.matrixWorld); } else o.set(e.pos.x, 1.1, e.pos.z); return o; },
    // ---- every frame
    tick(dt) {
      if (e.vel) { e.vel.x = Math.sin(e.yaw) * a.speed; e.vel.z = Math.cos(e.yaw) * a.speed; }                // coats, keys and ponytails follow the walk
      if (!rig || !j) { a.sync(); return; }
      a.t = (a.t || 0) + dt; try { rig.update && rig.update(dt); } catch (x) {}
      a.w += (a.wTo - a.w) * Math.min(1, dt * 9); a.lean += (a.leanTo - a.lean) * Math.min(1, dt * 8); a.crouch += (a.crouchTo - a.crouch) * Math.min(1, dt * 9);
      const v = a.speed, run = clamp((v - 1.9) / 3, 0, 1), am = clamp(v / 1.5, 0, 1) * a.stride * (1 - a.glide), cad = v > .05 ? (v < 2 ? 3.1 + v * 2.1 : 6.2 + v * 1.05) : 0;
      const p0 = a.phase; a.phase += cad * dt; if (a.onStep && am > .2 && Math.floor(p0 / PI + .5) !== Math.floor(a.phase / PI + .5)) a.onStep(a);
      const s = Math.sin(a.phase), c = Math.cos(a.phase), br = Math.sin(a.t * 1.9), T = {};
      const A = (.42 + .36 * run) * am, leg = (sg) => { const q = s * sg, r = c * sg; return [[-q * A - .06 * run * am, 0, sg * .035], [Math.max(0, .12 + (.5 + .85 * run) * Math.max(0, r) * am + .22 * Math.max(0, -q) * am * run), 0, 0], [(-.12 + .3 * Math.max(0, -q)) * am, 0, 0]]; };
      const L = leg(1), R = leg(-1);
      T.hipL = L[0]; T.knL = L[1]; T.ftL = L[2]; T.hipR = R[0]; T.knR = R[1]; T.ftR = R[2];
      T.hips = [.03 * run, s * .1 * am, c * .028 * am]; T.spine = [.03 + .12 * run + a.lean * .5, -s * .08 * am, -c * .03 * am]; T.chest = [.02 + br * .012 + a.lean * .5, -s * .12 * am + a.twist, 0]; T.neck = [-.02 - .06 * run, s * .05 * am, 0]; T.head = [-.03 - .1 * run - a.lean * .6 + br * .006, s * .06 * am, 0];
      const B = (.34 + .42 * run) * am * a.sway; T.shL = [s * B - .02, 0, .1 + .05 * run]; T.elL = [-.18 - (.25 + 1.1 * run) * am, 0, 0]; T.handL = [0, 0, 0]; T.shR = [-s * B - .02, 0, -.1 - .05 * run]; T.elR = [-.18 - (.25 + 1.1 * run) * am, 0, 0]; T.handR = [0, 0, 0];
      let hy = (Math.abs(c) * .035 - .03 - .02 * run) * am + br * .003, hz = 0;
      if (a.glide) { const g = a.glide, q = Math.sin(a.t * 3.4 * (a.glideRate || 1)); T.hipL = [-.28 * g - q * .5 * g, 0, .1 * g + Math.max(0, q) * .3 * g]; T.knL = [.6 * g + Math.max(0, -q) * .4 * g, 0, 0]; T.hipR = [-.28 * g + q * .5 * g, 0, -.1 * g - Math.max(0, -q) * .3 * g]; T.knR = [.6 * g + Math.max(0, q) * .4 * g, 0, 0]; T.ftL = T.ftR = [-.3 * g, 0, 0]; T.shL = [q * .9 * g, 0, .3 * g]; T.shR = [-q * .9 * g, 0, -.3 * g]; T.elL = T.elR = [-1.1 * g, 0, 0]; T.spine = [.32 * g, q * .12, 0]; T.head = [-.3 * g, 0, 0]; hy = -.09 * g; }
      const cr = a.crouch; if (cr) { T.hipL[0] -= .95 * cr; T.hipR[0] -= .75 * cr; T.knL[0] += 1.55 * cr; T.knR[0] += 1.45 * cr; T.ftL[0] -= .6 * cr; T.ftR[0] -= .6 * cr; T.spine[0] += .35 * cr; T.head[0] -= .3 * cr; hy -= .3 * cr * (rig.scale || 1); }
      for (const n in a.hold) { const h = a.hold[n]; T[n] = (n === 'hips' || n === 'spine' || n === 'chest' || n === 'head' || n === 'neck') ? [T[n][0] * .4 + h[0], T[n][1] * .4 + h[1], T[n][2] * .4 + h[2]] : h; }
      const tk = a.tuck; if (tk) { const f = (n, x) => { T[n] = [T[n][0] * (1 - tk) + x[0] * tk, T[n][1] * (1 - tk) + x[1] * tk, T[n][2] * (1 - tk) + x[2] * tk]; }; f('hipL', [-2.1, 0, .1]); f('hipR', [-1.9, 0, -.1]); f('knL', [2.1, 0, 0]); f('knR', [2.2, 0, 0]); f('spine', [.7, 0, 0]); f('chest', [.5, 0, 0]); f('neck', [.4, 0, 0]); f('head', [.5, 0, 0]); f('shL', [-1.3, 0, .2]); f('shR', [-1.3, 0, -.2]); f('elL', [-1.5, 0, 0]); f('elR', [-1.5, 0, 0]); hy -= .5 * tk; }
      const k = 1 - Math.exp(-dt * (tk ? 30 : a.rate)), W = a.w;
      for (const n of JN) { const q = cur[n], t = T[n], r = j[n] && j[n].rotation; if (!r) continue; q[0] += (t[0] - q[0]) * k; q[1] += (t[1] - q[1]) * k; q[2] += (t[2] - q[2]) * k; if (W > .001) r.set(r.x + (q[0] - r.x) * W, r.y + (q[1] - r.y) * W, r.z + (q[2] - r.z) * W); }
      if (W > .001 && rig.rest) { const h = j.hips.position; h.x += (0 - h.x) * W; h.y += (rig.rest.hipsY + hy - h.y) * W; h.z += (hz - h.z) * W; if (a.roll) j.hips.rotation.x += a.roll; }
      a.sync();
    },
  };
  return a;
}
