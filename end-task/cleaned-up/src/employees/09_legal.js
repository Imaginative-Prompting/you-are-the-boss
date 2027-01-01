// EMPLOYEE 9 - JUSTINE CASE, General Counsel, 16 years (s62)
// GAG: carries an umbrella, just in case. Objects to everything that arrives on time. "Objection." - "Noted." - "Case closed."
//
// How she plays: the PARRY GOD. She doesn't roll, she doesn't run, she WALKS up and waits inside your range with a closed umbrella.
// Every swing that comes when it always comes is parried. Three parries = three counts = CASE CLOSED (the blade out of the umbrella).
// How you beat her (each one is shown, none is told):
//   - be LATE: she parries the rhythm she knows. Hold the button: the umbrella pops open too early, stamp PREMATURE, wide open.
//   - she can't object to the FLOOR (rings, waves, cells) or to being grabbed. Over waves she floats on the umbrella: hit her up there.
//   - every parry costs breath. Three, four beats in a row and the umbrella blows inside out.
//   - after a good parry she sometimes can't help showing off. One second of twirling is one second.
// She also serves you an INJUNCTION against the attack you use most: real red tape round the chair. Spin it off: appeal granted.
import * as THREE from 'three';
import { makeKatana, makeUmbrella, makeTails, makeLegalFx } from '../emp/legal_look.js';

const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
const PARRY = { from: .015, to: .25, whiff: .72, cost: 15, costBig: 24, chip: .12 }, COUNT_T = 12;
const at = th => th.hitAt ?? th.at ?? 0;

// what is this thing, in the eyes of somebody with an umbrella?
function classify(G, th) {
  const b = G.boss.pos, d = hyp((th.x ?? b.x) - b.x, (th.z ?? b.z) - b.z), kind = th.kind || th.shape;
  if (kind === 'proj' || th.shape === 'proj') return 'roof';
  if (th.unblockable || kind === 'grab' || kind === 'unblockable' || kind === 'body') return 'roll';
  if (kind === 'wave' || th.shape === 'wave' || th.shape === 'ring' || th.shape === 'cells') return 'float';
  if (th.shape === 'zone' || kind === 'zone' || th.shape === 'field' || th.shape === 'wall') return 'roll';
  if (th.shape === 'circle' && d > 5.5) return th.r <= 3 ? 'roof' : 'roll';           // things that fall out of the sky: it's an umbrella
  if ((th.r || 0) > 4.6 && th.shape === 'circle' || (th.w || 0) > 4.5) return 'roll';   // too big to object to
  return 'parry';
}

// ---- body language: poses laid over the shared animation (weights fade in and out)
const POSE = {
  cane: { shL: [-.62, 0, -.2], elL: [-.42, 0, 0], shR: [-.6, 0, .2], elR: [-.5, 0, 0], chest: [-.05, 0, 0], neck: [.04, 0, 0] },
  carry: { shL: [.22, 0, .22], elL: [-.62, 0, 0], shR: [-.35, 0, .3], elR: [-1.15, .4, 0] },
  parry: { shL: [-1.42, 0, -.12], elL: [-.12, 0, 0], shR: [.55, 0, -.5], elR: [-.9, 0, 0], chest: [.1, -.5, 0], neck: [0, .4, 0], hipL: [-.55, 0, .05], knL: [.5, 0, 0], hipR: [.42, 0, -.08], knR: [.3, 0, 0], pos: [0, -.1, .06] },
  roof: { shL: [-2.45, 0, .1], elL: [-.65, 0, 0], shR: [.1, 0, -.12], elR: [-.3, 0, 0], neck: [.12, 0, 0] },
  float: { shL: [-3.02, 0, .06], elL: [-.05, 0, 0], shR: [-.35, 0, -.75], elR: [-.4, 0, 0], hipL: [-.62, 0, 0], knL: [1.15, 0, 0], hipR: [.12, 0, 0], knR: [.55, 0, 0], ftL: [.6, 0, 0], ftR: [.7, 0, 0], spine: [-.08, 0, 0] },
  iai: { spine: [.42, .3, 0], chest: [.22, .3, 0], neck: [-.35, -.5, 0], shR: [-.75, 0, .75], elR: [-1.15, 0, 0], shL: [-.1, 0, .2], elL: [-1.0, 0, 0], hipL: [-1.15, 0, .1], knL: [1.25, 0, 0], hipR: [.6, 0, -.1], knR: [.75, 0, 0], pos: [0, -.3, 0] },
  after: { chest: [-.05, -.35, 0], shR: [-.35, 0, -1.05], elR: [-.1, 0, 0], shL: [.1, 0, .25], elL: [-.7, 0, 0], neck: [.15, .25, 0] },
  click: { shR: [-.8, 0, .55], elR: [-1.1, 0, 0], shL: [-.45, 0, .1], elL: [-1.05, 0, 0], neck: [.3, 0, 0], chest: [.05, 0, 0] },
  tea: { shL: [-1.35, 0, -.05], elL: [-.15, 0, 0], shR: [-1.05, 0, .35], elR: [-1.75, 0, 0], neck: [-.1, 0, 0], chest: [-.06, -.25, 0] },
  twirl: { shL: [-.9, 0, .25], elL: [-1.9, 0, 0], shR: [.12, 0, -.35], elR: [-1.3, 0, 0], chest: [-.1, .15, 0], neck: [-.12, .2, .12] },
};
// where the umbrella points, seen from her (x left, y up, z ahead)
const AIM = { cane: [0, -1, .1], carry: [.12, -.42, -.9], parry: [-.12, .16, 1], roof: [-.12, .93, .42], float: [-.02, 1, .04], iai: [.1, -.25, -.95], after: [.2, -.8, -.5], click: [.15, -.35, -.9], tea: [-.1, .3, .95], twirl: [.35, .62, -.75], broken: [.35, .75, .7] };

const V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), E = new THREE.Euler();

export default {
  id: 'legal', order: 9, hint: 'She can only object to what comes from the front. Compact discs come back from behind: roll sideways and press {light}.', name: 'JUSTINE CASE', title: 'General Counsel', years: 16, hp: 100, stamina: 100, heals: 4, forces2: true, speed: .98,
  voice: 'sarah', how: 'crisp, icy, dry',
  skill: { react: .22, dodge: .88, greed: .36, spacing: 2.9, aggression: .66, whiff: .06, learn: .8, healAt: .58, healDist: 8, reserve: 24, through: .7, hold: .3 },
  roll: { anim: 'roll' },

  look(G, rig) {
    rig.dress({ height: 1.8, build: .12, fem: 1, age: .55, skin: '#d9b39a', hair: { style: 'bun', color: '#d5d7df' }, brows: '#7b7e88', eyes: '#6f8fae', glasses: { style: 'thin', color: '#e6bd62' },
      top: { type: 'blazer', color: '#15161d', inner: '#f4f1ea', pattern: 'pinstripe', sleeves: 'long', tie: '#a50f22' }, bottom: { type: 'trousers', color: '#15161d', pattern: 'pinstripe' }, shoes: { type: 'heels', color: '#0c0c10' }, lanyard: '#a50f22', badge: { name: 'JUSTINE CASE', title: 'General Counsel' } });
    if (G.headless || typeof document === 'undefined') return;
    const U = rig.umbrella = makeUmbrella(), K = rig.katana = makeKatana(); rig.gripL.add(U); U.add(K); K.userData.blade.visible = K.userData.edge.visible = false;
    rig.tails = makeTails(rig);
    const S = rig.legal = { pose: 'cane', w: 0, cur: {}, open: 0, inv: 0, openT: 0, invT: 0, aim: new THREE.Vector3(0, -1, 0), aimT: 'cane', spin: 0, spinV: 0, drawn: false, rate: 14, y: 0, grip: .85 };
    for (const n in rig.j) S.cur[n] = [0, 0, 0, 0];                                     // x y z weight
    S.sheath = on => { if (S.drawn === !on) return; S.drawn = !on; (on ? U : rig.gripR).add(K); K.position.set(0, 0, 0); K.rotation.set(0, 0, 0); K.userData.blade.visible = K.userData.edge.visible = !on; };
    const old = rig.update; let px = null, pz = 0;
    rig.update = dt => { old(dt); S.late(dt); S.tick?.(dt); };
    S.late = dt => {
      const j = rig.j, P = POSE[S.pose], k = Math.min(1, dt * S.rate);
      for (const n in j) { const c = S.cur[n], t = P && P[n]; if (t) { const f = c[3] < .02 ? 1 : k; c[0] += (t[0] - c[0]) * f; c[1] += (t[1] - c[1]) * f; c[2] += (t[2] - c[2]) * f; c[3] += (1 - c[3]) * k; } else c[3] += (0 - c[3]) * k;
        if (c[3] > .01) { const r = j[n].rotation, w = c[3]; r.x += (c[0] - r.x) * w; r.y += (c[1] - r.y) * w; r.z += (c[2] - r.z) * w; } }
      S.y += ((P && P.pos ? P.pos[1] : 0) - S.y) * k; j.hips.position.y += S.y;
      rig.curl('L', 1); rig.curl('R', S.drawn || S.pose === 'iai' || S.pose === 'cane' || S.pose === 'tea' ? 1 : .35);
      S.open += (S.openT - S.open) * Math.min(1, dt * (S.openT > S.open ? 34 : 13)); S.inv += (S.invT - S.inv) * Math.min(1, dt * 20); U.userData.set(clamp(S.open + Math.max(0, S.pop || 0), 0, 1.15), S.inv); S.pop = Math.max(0, (S.pop || 0) - dt * 1.3);
      const A = AIM[S.aimT] || AIM.cane; S.aim.x += (A[0] - S.aim.x) * k; S.aim.y += (A[1] - S.aim.y) * k; S.aim.z += (A[2] - S.aim.z) * k; V.copy(S.aim); if (V.lengthSq() < .05) V.set(0, .3, 1); V.normalize();
      S.spinV += ((S.spinT || 0) - S.spinV) * Math.min(1, dt * 8); S.spin += S.spinV * dt; if (Math.abs(S.spinT || 0) < .01) S.spin *= Math.exp(-dt * 5);
      Q.setFromUnitVectors(Y, V).multiply(Q2.setFromAxisAngle(Y, S.spin)); rig.root.updateWorldMatrix(true, false); rig.gripL.updateWorldMatrix(true, false); rig.root.getWorldQuaternion(Q2); Q.premultiply(Q2); rig.gripL.getWorldQuaternion(Q2).invert(); U.quaternion.copy(Q2.multiply(Q));
      const p = rig.root.position; if (px === null) { px = p.x; pz = p.z; } const vx = (p.x - px) / Math.max(dt, .004), vz = (p.z - pz) / Math.max(dt, .004); px = p.x; pz = p.z; const c = Math.cos(rig.root.rotation.y), s = Math.sin(rig.root.rotation.y); rig.tails.userData.update(dt, vx * c - vz * s, vx * s + vz * c, S.pose === 'float' ? .3 : 0);
    };
  },

  start(G, e) {
    const L = e.L = { count: 0, countT: 0, parry: 0, pt: 0, got: 0, plans: [], kinds: {}, used: {}, roof: 0, verdict: false, served: null, spun: 0, lastYaw: 0, fails: 0, rhythm: null, y: 0, twirl: 0 };
    L.S = e.rig.legal || null; if (!G.headless) { L.fx = makeLegalFx(G); }
    if (L.S) L.S.tick = dt => { if (L.fx && (G.rt || 0) - (L.fxAt ?? -9) > .06) L.fx.update(dt, e.dead ? null : e); };      // she's gone, the paper still has to come down
    L.off = [G.bus.on('release', d => { L.released = G.t; }), G.bus.on('state', () => { })];
  },
  end(G, e) { const L = e.L; if (!L) return; for (const f of L.off || []) typeof f === 'function' && f(); L.fx?.dispose(); L.fx = null; if (L.served) this.appeal(G, e, true); },

  bark(G, e, k, chance = 1) { if (G.rng() > chance || G.t - (e.L.said || -9) < 1.6) return; e.L.said = G.t; e.AI.say(k); },
  set(e, pose, aim, o = {}) { const S = e.L.S; if (!S) return; S.pose = pose; S.aimT = aim || pose; S.rate = o.rate || 14; if (o.open != null) S.openT = o.open; if (o.spin != null) S.spinT = o.spin; },

  onBossAttack(G, e, d) {
    const L = e.L, id = d.id || d.atk?.id; if (!id) return; L.used[id] = (L.used[id] || 0) + 1; L.released = 0;
    const m = e.memory?.[id], q = m?.times?.[0], k = e.AI.know(id);
    // the rhythm she knows: she'll object at the usual time, whether you've started or not
    const trust = clamp(k * .9 - (m?.held || 0) * .9, .04, .72); L.rhythm = null;
    if (L.kinds[id] === 'parry' && q && q.n > 0 && G.rng() < trust) L.rhythm = { id, at: G.t + q.mean - .1 + (G.rng() + G.rng() - 1) * .05, reach: (m.reach || 5) + .6 };
  },
  onThreat(G, e, th) {
    const L = e.L, c = classify(G, th), id = th.atk?.id || th.atk; if (id && !(L.kinds[id] === 'parry')) L.kinds[id] = c;
    const sharp = .05 * (1 + L.fails * .25 + e.tilt), g = G.rng() + G.rng() - 1; L.plans.push({ th, c, see: G.t + Math.max(.13, e.skill.react * (.82 + .18 * (1 - e.AI.know(id))) + g * .04), lead: .13 + (G.rng() + G.rng() - 1) * sharp, done: false });
    if (L.plans.length > 40) L.plans.splice(0, 12);
  },
  press(G, e) { const L = e.L; if (L.parry || e.state !== 'free' && e.state !== 'block' || e.st < 6) return false; L.parry = 1; L.pt = 0; L.got = 0; e.noReflex = true; this.set(e, 'parry', 'parry', { rate: 38, open: 1 }); if (L.S) L.S.sheath(true); G.sfx?.('umbrella-open', { pos: e.pos, vol: .7, rate: 1.25 }); return true; },

  update(G, e, dt) {
    const L = e.L, p = e.pad, fx = L.fx; if (!L) return; const b = G.boss, free = e.state === 'free' || e.state === 'block';
    // --- the parry itself: a short window, and a long face if nothing comes
    if (L.parry) {
      L.pt += dt; p.mx = p.mz = 0; p.sprint = p.dodge = p.light = p.heavy = p.special = p.heal = false; p.move = null;
      if (!free) { L.parry = 0; }
      else if (L.got && L.pt > L.got + .16) { L.parry = 0; if (L.S) L.S.openT = 0; }
      else if (!L.got && L.pt > PARRY.to) { L.parry = 0; L.fails++; e.spend(10); e.stagger(PARRY.whiff, { anim: 'stagger' }); this.set(e, 'parry', 'broken', { rate: 9, open: 1 }); fx?.stamp('premature', e.pos.x, 3.2, e.pos.z, 1.7, .9); this.bark(G, e, 'premature', .75); L.whiffT = PARRY.whiff; L.rhythm = null; G.bus.emit('parryWhiff', { emp: e }); }
    }
    if (L.whiffT > 0) { L.whiffT -= dt; if (L.whiffT <= 0 && L.S) { L.S.openT = 0; } }
    if (L.clearT > 0 && (L.clearT -= dt) <= 0) fx?.setCount(L.count);
    // --- counts expire. statute of limitations
    if (L.count && G.t - L.countT > COUNT_T) { L.count--; L.countT = G.t; fx?.setCount(L.count); }
    // --- what is coming, and what does one do about it
    let near = null, nt = 9, roof = 0, flo = null; const T = G.threats;
    for (let i = L.plans.length - 1; i >= 0; i--) { const q = L.plans[i], th = q.th; if (th.gone || th.dead || !T.includes(th)) { L.plans.splice(i, 1); continue; } if (G.t < q.see) continue;
      const t = G.combat.tHit(th, e.pos.x, e.pos.z, q.c === 'roof' ? .9 : .4); if (t === Infinity) { if (q.c === 'roof' && G.t - q.see < 2 && hyp((th.x ?? 99) - e.pos.x, (th.z ?? 99) - e.pos.z) < 3.2) roof = 1; continue; } if (q.c === 'roof') { if (t < 1 && G.t - q.see < 4) roof = 1; } else if (q.c === 'float') { if (t < .42 && !flo) flo = q; } else if (q.c === 'parry' && !q.done && t < nt) { near = q; nt = t; } else if (q.c === 'roll' && t < .9) L.rollT = G.t; }
    const mustRoll = G.t - (L.rollT || -9) < .15, tired = e.st < 9;
    if (near && !mustRoll && !tired) { e.noReflex = true; if (free && nt < .55 && !L.parry) { p.mx = p.mz = 0; p.sprint = p.dodge = p.light = p.heavy = p.special = p.heal = false; p.move = null; } if (nt <= near.lead && this.press(G, e)) near.done = true; else if (L.parry && L.got) near.done = nt > .1 ? false : near.done; }
    else if (L.rhythm && !L.parry && !mustRoll && !tired) { const R = L.rhythm; e.noReflex = true; if (!b.atk && !b.A && b.state !== 'attack') L.rhythm = null; else if (G.t >= R.at) { L.rhythm = null; let sure = false; for (const th of G.threats) if (classify(G, th) === 'parry' && at(th) - G.t < .3 && at(th) > G.t) sure = true; if ((sure || G.rng() > .42) && hyp(b.pos.x - e.pos.x, b.pos.z - e.pos.z) < R.reach + .5) this.press(G, e); } else if (free && R.at - G.t < .35) { p.mx = p.mz = 0; p.light = p.heavy = p.special = false; p.move = null; } }
    else if (roof && !mustRoll && e.st > 12) { e.noReflex = true; L.roof = .3; }
    else if (!L.parry) e.noReflex = false;
    if (L.rhythm && L.kinds[L.rhythm.id] !== 'parry') L.rhythm = null;
    if (L.roof > 0) { L.roof -= dt; p.block = true; const m = hyp(p.mx, p.mz); if (m > .5) { p.mx *= .5 / m; p.mz *= .5 / m; } p.sprint = false; if (p.light || p.heavy || p.move) p.light = p.heavy = false, p.move = null; }
    if (flo && free && !L.parry && e.st > 22 && !roof) { e.noReflex = true; p.dodge = false; p.move = 'float'; }
    // --- moves she decides on outside the brain
    if (L.wantRecess) { L.wantRecess = false; p.move = 'recess'; }
    if (L.verdict && (e.state === 'free' || e.state === 'block') && !L.parry) { if (b.state === 'stagger') { p.move = 'verdict'; } L.verdict = false; }
    // --- red tape: turn round once, fast, and it's off
    if (L.served) { const dy = Math.atan2(Math.sin(b.yaw - L.lastYaw), Math.cos(b.yaw - L.lastYaw)); L.lastYaw = b.yaw; L.spun = L.spun * Math.exp(-dt * .35) + dy + (b.spinRate || 0) * dt * .5 + (b.phase === 2 ? (b.coil || 0) * dt * 18 * (L.spun < 0 ? -1 : 1) : 0); /* second form: X winds the wire up (Coil), that counts as well */ if (Math.abs(L.spun) > 6 || b.phase !== L.served.phase) this.appeal(G, e); else if (G.t > L.served.until) this.appeal(G, e, true); }
    // --- what it looks like
    if (L.S && !G.headless) {
      if (free && !L.parry && !(L.whiffT > 0)) { const v = hyp(e.vel.x, e.vel.z), low = L.roof > 0; if (low) this.set(e, 'roof', 'roof', { open: 1, rate: 18 }); else if (v < 3.2) this.set(e, 'cane', 'cane', { open: 0, rate: 9 }); else this.set(e, 'carry', 'carry', { open: 0, rate: 12 }); L.S.sheath(true); L.S.invT = 0; L.S.spinT = 0; }
      else if (e.state === 'attack') { L.S.pose = null; L.S.aimT = 'carry'; L.S.openT = 0; L.S.sheath(e.cur?.m.umbrella ? true : false); if (e.cur?.m.umbrella) { L.S.aimT = 'parry'; } }
      else if (e.state === 'roll') { L.S.pose = null; L.S.aimT = 'roof'; L.S.openT = .8; L.S.sheath(true); }
      else if (e.state === 'exhausted') { L.S.pose = null; L.S.aimT = 'broken'; L.S.sheath(true); L.S.openT = 1; L.S.invT = 1; }
      else if (e.state === 'hurt' && !(L.whiffT > 0) || e.state === 'down') { L.S.pose = null; if (!(L.S.invT > 0)) L.S.openT = 0; L.S.aimT = 'after'; }
      L.fxAt = G.rt || 0; fx?.update(dt, e);
    }
  },

  // everything that would have hit her comes through here
  onHurt(G, e, dmg, o = {}) {
    const L = e.L, th = o.th || {}, c = o.th ? classify(G, th) : 'roll', fx = L.fx, b = G.boss; e._st0 = e.state + ':' + c + (e.cur ? ':' + e.cur.m.id : '');
    if (e.y > .55 && c === 'float') return 'negate';                                      // she's above it. literally
    // PARRY
    if (L.parry && c === 'parry' && !o.unblockable && L.pt >= PARRY.from) {
      const big = dmg >= 30; L.got = L.pt; L.fails = 0; e.spend(big ? PARRY.costBig : PARRY.cost); L.count = Math.min(3, L.count + 1); L.countT = G.t; e.stats.parries = (e.stats.parries || 0) + 1;
      const x = lerp(e.pos.x, b.pos.x, .3), z = lerp(e.pos.z, b.pos.z, .3), dx = e.pos.x - b.pos.x, dz = e.pos.z - b.pos.z, m = hyp(dx, dz) || 1; e.vel.x = dx / m * (big ? 9 : 4.5); e.vel.z = dz / m * (big ? 9 : 4.5);
      if (L.S) L.S.pop = .35; const three = L.count >= 3;
      fx?.setCount(L.count); fx?.stamp(three ? 'closed' : L.count === 2 ? 'sustained' : 'objection', x, 3.2, z, three ? 3.2 : 2.3, three ? .9 : .55); fx?.papers(x, 1.35, z, three ? 40 : 16, dx / m, dz / m, three ? 7 : 4.5);
      G.fx?.spawn?.('parry', { x, y: 1.35, z }, { dir: { x: -dx / m, z: -dz / m }, color: '#ffe2a8', big: three }); G.fx?.spawn?.('spark', { x, y: 1.35, z }, { n: 24, color: '#ffd27a' });
      G.sfx?.(three ? 'parry_big' : 'parry', { pos: e.pos, vol: 1 }); G.sfx?.('stamp-slam', { pos: e.pos, vol: three ? 1 : .6, rate: three ? .85 : 1.15 }); G.hitstop?.(three ? .2 : .11); G.shake?.(three ? .6 : .32, .25); G.bus.emit('parry', { emp: e, count: L.count, atk: o.atk });
      this.bark(G, e, three ? 'closed' : 'parry', three ? 1 : .6);
      if (e.st <= 0) { e._empty = false; this.breakGuard(G, e); return 'negate'; }
      if (three) { L.count = 0; L.closed = true; L.clearT = 1.3; b.stagger?.(2.1, { parried: true }); L.verdict = true; L.parry = 0; }
      else { G.combat?.hurtBoss?.(3, { emp: e, move: { id: 'objection', poise: 20 }, poise: 20 }); if (L.count === 2 && G.rng() < .4) L.twirl = 1; }
      return 'negate';
    }
    // SHIELD: open umbrella between her and it
    let shield = L.roof > 0 && e.state === 'block' || L.recess; if (!shield && c === 'roof' && (e.state === 'free' || e.state === 'block') && e.st > 10 && !(L.whiffT > 0)) { for (const q of L.plans) if (q.th === th && G.t > q.see) shield = true; if (shield) L.roof = .4; } const front = Math.abs(Math.atan2(Math.sin(Math.atan2(-(o.dir?.x ?? 0), -(o.dir?.z ?? 1)) - e.yaw), Math.cos(Math.atan2(-(o.dir?.x ?? 0), -(o.dir?.z ?? 1)) - e.yaw))) < 1.5;
    if (shield && !o.unblockable && (c === 'roof' || c === 'parry' && front)) {
      e.hp = Math.max(1, e.hp - dmg * PARRY.chip); e.spend(8 + dmg * .45); if (L.S) L.S.pop = .2; G.sfx?.('leather-smack', { pos: e.pos, vol: .6, rate: 1.2 }); G.fx?.spawn?.('spark', { x: e.pos.x, y: 1.7, z: e.pos.z }, { n: 10 }); G.bus.emit('blocked', { emp: e, dmg });
      if (e.st <= 0) { e._empty = false; this.breakGuard(G, e); } return 'negate';
    }
    // she was hit. overruled.
    if (!o.soft && !o.dot && dmg > 5) { if (L.count) { L.count--; fx?.setCount(L.count); } L.parry = 0; L.recess = false; e.y = 0; L.verdict = false; if (dmg >= 24) { fx?.stamp('overruled', e.pos.x, 3.2, e.pos.z, 1.9, .5); fx?.papers(e.pos.x, 1.2, e.pos.z, 14, o.dir?.x || 0, o.dir?.z || 0, 5); } if (L.served && dmg >= 22) this.appeal(G, e); }
  },
  breakGuard(G, e) { const L = e.L; L.parry = 0; L.roof = 0; L.recess = false; L.whiffT = 0; if (L.S) { L.S.invT = 1; L.S.openT = 1; L.S.aimT = 'broken'; L.S.pose = null; } e.stagger(1.55, { anim: 'exhausted' }); e.st = 8; G.bus.emit('exhausted', { emp: e }); G.bus.emit('guardBreak', { emp: e }); G.sfx?.('umbrella-flip', { pos: e.pos, vol: 1 }); G.shake?.(.35, .3); this.bark(G, e, 'broken'); },
  onHeal(G, e) { e.L.wantRecess = true; return true; },
  onPhase2(G, e) { const L = e.L; L.count = 0; L.kinds = {}; L.rhythm = null; L.fx?.setCount(0); },
  onDeath(G, e) { const L = e.L; if (L.fx) { L.fx.papers(e.pos.x, 1.3, e.pos.z, 60, 0, 0, 8); L.fx.setCount(0); L.fx.tape(false); } if (L.S) { L.S.pose = null; L.S.openT = 1; L.S.invT = 1; L.S.aimT = 'broken'; } if (L.served) this.appeal(G, e, true); },

  appeal(G, e, quiet) { const L = e.L, s = L.served; if (!s) return; L.served = null; L.fx?.tape(false); if (L.pr && G.t < L.pr.t) G.hud?.prompt?.(L.pr.h, .01); /* the tape is off: the line about it goes too */ L.pr = null; if (G.boss) G.boss.cds[s.id] = Math.min(G.boss.cds[s.id] || 0, G.t + .2); G.injunction = null; if (!quiet) { L.fx?.stamp('appeal', G.boss.pos.x, 2.9, G.boss.pos.z, 2.2, .7); G.sfx?.('acc-tear', { pos: G.boss.pos, vol: .9 }); G.bus.emit('appeal', { id: s.id }); this.bark(G, e, 'appeal', .7); } },
  serve(G, e) { const L = e.L, b = G.boss; let id = null, n = 0; for (const k in L.used) { const a = G.attackById?.(k); if (a && (a.phase || 1) === b.phase && L.used[k] > n) { n = L.used[k]; id = k; } } if (!id) return; L.served = { id, until: G.t + 13, phase: b.phase }; L.spun = 0; L.lastYaw = b.yaw; b.cds[id] = G.t + 13; G.injunction = L.served; L.fx?.tape(true); L.fx?.stamp('served', b.pos.x, 2.9, b.pos.z, 2, .7); (G.sfx?.('stamp-slam', { pos: b.pos, vol: 1 }), G.sfx?.('cord-whirl', { pos: b.pos, vol: .7 })); G.bus.emit('injunction', { id, atk: G.attackById?.(id), until: L.served.until }); this.bark(G, e, 'served');
    L.pr = { h: `<b>${G.attackById?.(id)?.name || 'YOUR FAVOURITE'}</b> IS UNDER REVIEW &nbsp; [spin] <b>SPIN THE TAPE OFF</b>`, t: G.t + 3.4 }; G.hud?.prompt?.(L.pr.h, 3.4); },   // the only way out before the 13 s are over: a player has to be told
  onHit(G, e, m) { if (m.id === 'subpoena' && !e.L.served) this.serve(G, e); else if (m.id !== 'subpoena') e.L.fx?.papers(G.boss.pos.x, 1.4, G.boss.pos.z, 3, 0, 0, 3); },

  moves: [
    { id: 'writ', type: 'light', range: 1.7, windup: .2, active: .08, recover: .28, dmg: 11, stamina: 12, chain: 'writ2', anim: 'slash1', lunge: 1.5 },
    { id: 'writ2', type: 'chain', range: 1.7, windup: .17, active: .08, recover: .3, dmg: 11, stamina: 12, chain: 'writ3', anim: 'slash2', lunge: .9 },
    { id: 'writ3', type: 'chain', range: 1.9, windup: .27, active: .14, recover: .44, dmg: 9, hits: 2, stamina: 16, anim: 'slash3', lunge: 1.1 },
    { id: 'point', type: 'run', range: 2.1, min: 2.2, windup: .32, active: .12, recover: .4, dmg: 14, stamina: 17, anim: 'thrust', lunge: 4.6, w: .9, umbrella: true },                       // point of order: the umbrella as a rapier
    { id: 'cross', type: 'heavy', range: 2.3, windup: .5, active: .12, recover: .55, dmg: 23, stamina: 24, anim: 'heavy', lunge: 3.2, w: .5 },                                            // cross-examination
    { id: 'subpoena', type: 'special', range: 15, min: 3.6, windup: .5, active: .06, recover: .5, dmg: 5, stamina: 12, cd: 19, anim: 'throw', w: .4, umbrella: true, when: (G, e) => { const L = e.L; if (L.served) return 0; let n = 0; for (const k in L.used) n = Math.max(n, L.used[k]); return n >= 3 ? 1 : 0; },
      proj: { speed: 13, r: .45, dmg: 5, mesh: G => paperMesh(G) } },
    // THE VERDICT. Three counts, boss on his knees: she puts the blade away, walks through him, and it only happens when it clicks
    { id: 'verdict', type: 'none', range: 0, windup: .1, active: .1, recover: .1, dmg: 0, stamina: 0, w: 0, when: () => 0, *run(G, e) {
      const D = e.def, L = e.L, b = G.boss, T = (s) => s; let t = 0; const dt = () => e.AI.dt; e.inv = 3; e._keepVel = true; L.S?.sheath(true); D.set(e, 'iai', 'iai', { rate: 22, open: 0 });
      while (t < .42) { t += dt(); e.vel.x *= .8; e.vel.z *= .8; e.yaw = Math.atan2(b.pos.x - e.pos.x, b.pos.z - e.pos.z); e.inv = 1; yield; }
      const yaw = e.yaw, sx = Math.sin(yaw), sz = Math.cos(yaw), len = hyp(b.pos.x - e.pos.x, b.pos.z - e.pos.z) + 3.4, n = .13; L.S?.sheath(false); D.set(e, 'after', 'after', { rate: 60 }); (G.sfx?.('whoosh-heavy', { pos: e.pos, vol: .9, rate: 1.5 }), G.sfx?.('clang', { pos: e.pos, vol: .35, rate: 1.9 })); e.ghost = true; G.bus.emit('verdict', { emp: e });
      for (t = 0; t < n; t += dt()) { e.vel.x = sx * len / n; e.vel.z = sz * len / n; e.inv = 1; yield; }
      e.vel.x = e.vel.z = 0; G.slow?.(.35, .5); for (t = 0; t < .3; t += dt()) { e.vel.x = sx * 1.2 * (1 - t / .3); e.vel.z = sz * 1.2 * (1 - t / .3); e.inv = 1; e.yaw = yaw; yield; }
      D.set(e, 'click', 'click', { rate: 10 }); for (t = 0; t < .3; t += dt()) { e.inv = 1; e.vel.x = e.vel.z = 0; e.yaw = yaw; yield; }
      L.S?.sheath(true); (G.sfx?.('light_clack', { pos: e.pos, vol: 1, rate: 1.5 }), G.sfx?.('blade-slam', { pos: b.pos, vol: .8, rate: 1.3 })); L.fx?.cut(b.pos.x, 1.35, b.pos.z, yaw); G.combat?.hurtBoss?.(52, { emp: e, move: { id: 'verdict', poise: 0 }, heavy: true, poise: 0 }); e.stats.dealt += 52; G.flash?.('#ffffff', .35); G.shake?.(.7, .4); G.hitstop?.(.14); e.ghost = false;
      D.bark(G, e, 'verdict', .8); D.set(e, 'cane', 'cane', { rate: 6 }); for (t = 0; t < .55; t += dt()) { e.yaw = yaw; yield; } e._keepVel = false; } },
    // FLOAT: over the ground stuff, hanging from the umbrella. slow, and very easy to hit with anything that isn't the floor
    { id: 'float', type: 'none', range: 0, windup: .1, active: .1, recover: .1, dmg: 0, stamina: 20, w: 0, when: () => 0, *run(G, e) {
      const D = e.def, L = e.L; let t = 0, y = 0, vy = 7.4; e._keepVel = true; L.S?.sheath(true); D.set(e, 'float', 'float', { rate: 26, open: 1, spin: 2.2 }); G.sfx?.('umbrella-open', { pos: e.pos, vol: .7, rate: 1.25 }); const dt = () => e.AI.dt; D.bark(G, e, 'float', .3); const a = Math.atan2(G.boss.pos.x - e.pos.x, G.boss.pos.z - e.pos.z), side = G.rng() < .5 ? 1 : -1;
      while (t < 1.9) { t += dt(); vy = vy > 0 ? vy - 17 * dt() : Math.max(-1.15, vy - 4 * dt()); let more = false; for (const th of G.threats) if (classify(G, th) === 'float' && G.combat.tHit(th, e.pos.x, e.pos.z, .5) < .5) more = true; if (vy < 0 && !more && t > .55) vy = Math.max(vy - 26 * dt(), -9); if (more && y < 1 && vy < 0) vy = -.2; y = Math.max(0, y + vy * dt()); e.y = y; const w = 1.7; e.vel.x = (Math.sin(a) * .5 + Math.cos(a) * side) * w; e.vel.z = (Math.cos(a) * .5 - Math.sin(a) * side) * w; e.yaw = Math.atan2(G.boss.pos.x - e.pos.x, G.boss.pos.z - e.pos.z); yield; if (y <= 0 && t > .3) break; }
      e.y = 0; L.S && (L.S.openT = 0, L.S.spinT = 0); e._keepVel = false; G.sfx?.('land', { pos: e.pos, vol: .5 }); for (t = 0; t < .2; t += dt()) yield; } },
    // RECESS: tea behind the open umbrella. from the front it's a wall. it isn't one from the sides, and it isn't one for the floor
    { id: 'recess', type: 'none', range: 0, windup: .1, active: .1, recover: .1, dmg: 0, stamina: 0, w: 0, when: () => 0, *run(G, e) {
      const D = e.def, L = e.L; let t = 0; const dt = () => e.AI.dt; L.recess = true; L.S?.sheath(true); D.set(e, 'tea', 'tea', { rate: 16, open: 1, spin: .5 }); G.bus.emit('heal', { emp: e }); e.stats.heals++; D.bark(G, e, 'heal'); L.fx?.stamp('recess', e.pos.x, 3.2, e.pos.z, 1.5, .8); let done = false;
      while (t < 1.35) { t += dt(); e.yaw = Math.atan2(G.boss.pos.x - e.pos.x, G.boss.pos.z - e.pos.z); if (!done && t > .92) { done = true; e.heals--; e.hp = Math.min(e.maxHp, e.hp + 45); e.tilt *= .5; G.fx?.spawn?.('heal', e.pos, { emp: e }); G.sfx?.('emp_heal', { pos: e.pos }); G.bus.emit('healed', { emp: e }); } yield; }
      L.recess = false; L.S && (L.S.openT = 0, L.S.spinT = 0); } },
    // the one thing sixteen years of winning do to a person
    { id: 'twirl', type: 'none', range: 0, windup: .1, active: .1, recover: .1, dmg: 0, stamina: 0, w: 0, when: () => 0, *run(G, e) { const D = e.def, L = e.L; let t = 0; L.S?.sheath(true); D.set(e, 'twirl', 'twirl', { rate: 13, open: 1, spin: 9 }); e.AI.say('taunt'); e.rig.mood?.('smug'); while (t < 1.05) { t += e.AI.dt; e.st = Math.min(e.maxSt, e.st + 40 * e.AI.dt); yield; } L.S && (L.S.openT = 0, L.S.spinT = 0); e.rig.mood?.('calm'); } },
  ],

  *brain(G, e, AI) {
    const L = e.L, sk = e.skill, hpK = e.hp / e.maxHp, op = AI.opening(), g = AI.gap(), b = G.boss;
    if (L.parry || L.roof > 0) { yield; return; }
    if (L.twirl && op < .3 && hpK > .35) { L.twirl = 0; if (g > 1.2 && e.st > 5) { yield* AI.move('twirl'); return; } } L.twirl = 0;
    if (hpK >= sk.healAt || e.heals <= 0) L.flee = 0; if (hpK < sk.healAt && e.heals > 0) { L.flee = L.flee || G.t; if (G.t - L.flee > 3.6 && g > 2) { L.flee = G.t; yield* AI.heal(); for (let t = 0; t < .1; t += AI.dt) yield; return; } if (g > 3.4 && (op > .9 || !b.atk) || hpK < .3 && g > 2) { yield* AI.heal(); for (let t = 0; t < .1; t += AI.dt) yield; return; } if (yield* AI.retreat(sk.healDist, { max: 1.5, sprint: e.st > 30 })) { if (!b.atk || AI.gap() > 6) yield* AI.heal(); } return; }                                                  // recess: she leaves first, in good order
    if (op > .25) { L.idle = G.t; if (yield* AI.punish()) { yield* AI.strafe(.3, AI.rnd() < .5 ? 1 : -1, { dist: sk.spacing }); return; } }
    if (e.st < 34) { yield* AI.strafe(.45, AI.rnd() < .5 ? 1 : -1, { dist: 4.6 }); return; }
    if ((b.atk || b.state === 'attack') && (b.stateT || 0) < 4.5) { L.idle = G.t; if (g > sk.spacing + 1.4) yield* AI.approach(sk.spacing, { sprint: false, max: .5 }); else yield* AI.wait(.08); return; }     // you've begun: she stands still and looks at you
    const idle = G.t - (L.idle || 0);
    if (!L.served && G.t - (L.t0 || (L.t0 = G.t)) > 9 && (e.cds.subpoena || 0) < G.t && Object.values(L.used).some(n => n >= 3)) { if (g < 3.7) yield* AI.retreat(4.2, { max: .9, sprint: false }); if (AI.gap() >= 3.6 && !b.atk) { yield* AI.move('subpoena'); L.idle = G.t; } yield; return; }
    if (g > 5.2) { yield* AI.approach(sk.spacing, { bend: .3, max: 1.2, sprint: g > 9 }); return; }
    if (idle > lerp(2.1, .9, sk.aggression) * (.7 + AI.rnd() * .7)) { L.idle = G.t; const r = AI.rnd(); if (r < .42 && g > 2) yield* AI.move('point'); else if (r < .56) yield* AI.move('cross'); else { if (yield* AI.approach(1.35, { max: 1.1 })) yield* AI.combo(hpK > .5 ? 3 : 2, 'writ'); } if (AI.rnd() < .6 && !b.atk) yield* AI.retreat(sk.spacing, { max: .6, sprint: false }); return; }
    yield* AI.strafe(.3 + AI.rnd() * .5, (Math.floor(G.t / 3.1) % 2 ? 1 : -1), { dist: sk.spacing - (AI.rnd() < .3 ? .9 : 0) });
  },

  lines: {
    enter: ['Before we begin: this conversation is billable.', 'Sixteen years. I wrote your apologies. All of them.', 'I brought an umbrella. Just in case.'],
    parry: ['Objection.', 'Inadmissible.', 'Sustained.', 'Asked and answered.', 'Noted.'],
    closed: ['Case closed.', 'No further questions.'],
    verdict: ['You will be hearing from me.', 'Sign here.'],
    premature: ['Withdrawn.', 'I spoke too soon.', 'Strike that from the record.'],
    broken: ['That was not in the terms.', 'I need a continuance.'],
    served: ['You have been served.', 'That one is under review now.'],
    appeal: ['Fine. Appeal granted.'],
    float: ['I am above this.'],
    hit: ['That is discoverable.', 'I am writing this down.', 'You will settle for this.'],
    land: ['Exhibit A.', 'Read the fine print.'],
    dodge: ['Hearsay.', 'Speculation.'],
    heal: ['Short recess.', 'The defence requests tea.', 'Five minutes. On the clock.'],
    exhausted: ['Let the record show... I am breathing.'],
    lowhp: ['We are prepared to negotiate.'],
    taunt: ['I could do this in triplicate.', 'You always swing on the hour.', 'You never read what you sign.', 'Your best argument is a chair.'],
    phase2: ['That is a paperclip. I am suing a paperclip.'],
    die: ['I rest... my case.', 'My closing argument... was longer.'],
    win: ['Effective immediately, silence means consent.', 'All meetings are now depositions.'],
  },
};

// the summons, as an object
let pageM = null;
function paperMesh(G) { if (G.headless) return null; const g = new THREE.Group(); pageM = pageM || new THREE.MeshStandardMaterial({ color: '#f6f1e4', emissive: '#ffe9bf', emissiveIntensity: .55, side: THREE.DoubleSide, roughness: .8 }); const seal = new THREE.MeshBasicMaterial({ color: '#ff2b45', side: THREE.DoubleSide }); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.46, .62), pageM); m.position.set((i - 1.5) * .03, (i - 1.5) * .02, (i - 1.5) * .05); m.rotation.set(.15 * i, .2 * i, .1 * i); g.add(m); } const s = new THREE.Mesh(new THREE.CircleGeometry(.1, 20), seal); s.position.set(.08, -.16, .13); g.add(s); g.geometry = { dispose() { } }; return g; }
