// CTRL - ALT - DELETE. Heavy, neutral. (S23)
// Left fist: CTRL comes down on one side of you. Right fist: ALT on the side you just rolled to. Both stay standing: Sticky Keys.
// Then DELETE hangs over your head for as long as the button is held, and everybody knows what it does. That's the whole trick: it waits.
// Held to the very end it isn't three keys any more. It's the one he always wanted.
import * as THREE from 'three';
import { capGeometry, makeKey, capMaterials } from '../../kit/keycap.js';

const N = {                                // seconds from the press. A roll is safe for .40 s and open until .71 (notes/DESIGN.md)
  ctrl: .52, fall: .3,                     // CTRL lands at .82
  lead: .16, gap: .42, behind: 3.6,        // ALT is shown .16 before CTRL is let go and lands .42 after it, behind them: rolled away = you get up under it
  hang: .5, drop: .4, dropHeld: .3, holdMax: 1.3,        // DELETE 1.0 after ALT (second roll ends) or as much later as you like
  side: 1.9, r: 2.15, rDel: 2.9, rEnd: 3.9,
  dKey: 13, dDel: 30, dEnd: 40, dWave: 12, max: 60, sticky: .5,
};
const K = 2.9;                             // hover height: the picture ends ~6 m up when they're close, and the key IS the warning
let kit = null;
export function keyKit() {
  if (kit || typeof document === 'undefined') return kit;
  const small = capGeometry(2.5, 2.1, 1.35), big = capGeometry(3.7, 3.7, 2.1), root = new THREE.Group();
  const ctrl = makeKey(small, [['Ctrl', 56, 250, 178]], { h: 440 }), alt = makeKey(small, [['Alt', 56, 250, 178]], { h: 440 });
  const del = makeKey(big, [['Delete', 256, 250, 138, 'center'], ['✕', 256, 410, 120, 'center', 400]]);
  const end = makeKey(big, [['End', 256, 232, 184, 'center'], ['Task', 256, 412, 184, 'center']], { cap: '#c2190f', ink: '#fff4e4', red: true });
  // everybody has looked for it. It exists. (rare)
  const any = makeKey(big, [['Any', 256, 330, 220, 'center']]);
  // the shadow of something you don't want to see from below
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(9px)'; x.fillStyle = '#000'; x.beginPath(); x.roundRect(22, 22, 84, 84, 14); x.fill();
  const shGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shMat = () => new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const shTex = new THREE.CanvasTexture(c);
  const keys = [ctrl, alt, del, end, any].map(m => { const g = new THREE.Group(), sh = new THREE.Mesh(shGeo, shMat()); g.add(m); m.rotation.order = 'YXZ'; sh.renderOrder = 2; root.add(g, sh); return { m: g, cap: m, top: m.userData.top, sh, st: 'off', t: 0, x: 0, z: 0, yaw: 0, y: K, s: 1, glow: 0 }; });
  root.name = 'ctrlaltdel'; keys.forEach(k => { k.m.visible = k.sh.visible = false; });
  return kit = { root, keys };
}
const AMBER = new THREE.Color(1, .52, .1), HOT = new THREE.Color(1, .93, .78), RED = new THREE.Color(1, .25, .12);
const ease = k => k * k * k, back = k => { const c = 1.9; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k; };

function step(k, dt) {
  if (k.st === 'off') return; k.t += dt;
  const { m, cap, sh, top } = k; let y = k.y, tilt = k.tilt, s = k.s, roll = 0;
  if (k.st === 'hang') {                   // it arrives with a clack, then hangs there, breathing
    const a = Math.min(1, k.t / .2); s *= Math.max(.01, back(a)); y = k.y + Math.sin(k.t * 3.1) * .07 + (1 - a) * 1.6; roll = Math.sin(k.t * 2.3) * .03 + (k.nerv || 0) * Math.sin(k.t * 61) * .035;
    top.emissiveIntensity = .5 + k.glow * 3.2 + Math.sin(k.t * 14) * .25 * k.glow; top.emissive.copy(AMBER).lerp(HOT, k.glow);
  } else if (k.st === 'fall') {
    const a = Math.min(1, k.t / k.dur), e = ease(a); y = k.y + (k.rest - k.y) * e; tilt = k.tilt + (k.restTilt - k.tilt) * a; top.emissive.copy(HOT); top.emissiveIntensity = 4;
    m.scale.set(s, s * (1 + .16 * a), s); // motion you can feel
  } else if (k.st === 'down') {            // pressed in, and it comes back up a little, because that's what keys do
    const w = Math.exp(-k.t * 7) * Math.cos(k.t * 26); y = k.rest - .34 * w * k.s; tilt = k.restTilt; top.emissiveIntensity = 3.4 * Math.exp(-k.t * 3.4); top.emissive.copy(k.red ? RED : AMBER);
  } else if (k.st === 'up') {              // released
    const a = Math.min(1, k.t / .42); y = k.rest + Math.sin(Math.min(1, a * 2.2) * Math.PI) * .5 - ease(a) * 3.2; tilt = k.restTilt; if (a >= 1) { k.st = 'off'; m.visible = sh.visible = false; return; }
  }
  const q = k.st === 'fall' ? Math.min(1, k.t / k.dur * 1.5) : 1, px = q < 1 ? k.fx + (k.x - k.fx) * q : k.x, pz = q < 1 ? k.fz + (k.z - k.fz) * q : k.z;
  m.visible = sh.visible = true; m.position.set(px, y, pz); m.rotation.y = k.yaw; cap.rotation.set(tilt, 0, roll);
  if (k.st !== 'fall') m.scale.set(s, s, s);
  const h = Math.max(0, y) / K, S = (k.big ? 5.2 : 3.6) * k.s * (1 + h * .35); sh.position.set(k.x, .035, k.z); sh.rotation.y = k.yaw; sh.scale.set(S, 1, S); sh.material.opacity = k.st === 'down' ? .8 : k.st === 'up' ? .3 : .2 + .6 * (1 - Math.min(1, h)) + (k.nerv || 0) * .25;
}

export default {
  id: 'ctrlaltdel', name: 'CTRL · ALT · DELETE', phase: 1, btn: 'heavy', dir: 'n', cd: 6.5, move: .12,
  desc: 'Two keys box them in. The third one waits for as long as you hold.',
  tip: 'Rollers dodge Ctrl, land under Alt and roll again too soon. Hold Delete until they do.',
  sound: ['key-slam', 'key-slam-big', 'key-hold', 'slam-huge', 'spring', 'err-big'],
  prewarm() { return keyKit()?.root; },
  *run(G, b, A) {
    const V = G.headless ? null : keyKit(), keys = V ? V.keys : null, rnd = () => (G.rng ? G.rng() : Math.random());
    if (V) { for (const k of keys) { k.st = 'off'; k.m.visible = k.sh.visible = false; k.top.emissiveIntensity = 0; k.nerv = 0; } G.scene.add(V.root); V.root.position.y = 0; }
    let last = G.t, dealt = 0, hitDel = false, ghost = null, mark = null, creak = null;
    // the keys live in the background: they're still standing there when he's already doing the next thing
    let rise = 0;
    const live = function* () {
      let l = G.t, on = true; const me = V.run = (V.run || 0) + 1;
      while (on) { yield; if (V.run !== me) return; const dt = Math.min(.05, Math.max(0, G.t - l)); l = V.seen = G.t; on = false; for (const k of keys) { step(k, dt); if (k.st !== 'off') on = true; } if (rise && G.t > rise) { rise = 0; let any = false; for (const k of keys) if (k.st === 'down') { k.st = 'up'; k.t = 0; any = true; } if (any) A.sfx('spring', { vol: .7 }); } }
      G.scene.remove(V.root);
    };
    if (keys) { V.seen = G.t; keys[0].st = 'hang'; if (A.fork) A.fork(live); }
    const tick = () => { const dt = Math.min(.05, Math.max(0, G.t - last)); last = G.t; return dt; };
    function* wait(sec, each) { const end = G.t + sec; while (G.t < end - 1e-4) { each && each(); tick(); yield; } }
    const X = (G.arena?.hx ?? 18) - .8, Z = (G.arena?.hz ?? 13) - .8;
    // a spot next to where they'll be in `lead` seconds: side -1 = on his left hand, +1 = on his right, 0 = on their head
    const spot = (lead, side) => { const q = A.predict(lead), dx = q.x - b.pos.x, dz = q.z - b.pos.z, l = Math.hypot(dx, dz) || 1; return { x: Math.max(-X, Math.min(X, q.x - dz / l * side)), z: Math.max(-Z, Math.min(Z, q.z + dx / l * side)), yaw: Math.atan2(-dx, -dz) }; };
    const hang = (i, p, o) => { if (keys) Object.assign(keys[i], { st: 'hang', t: 0, x: p.x, z: p.z, yaw: p.yaw ?? keys[i].yaw, y: K, s: 1, tilt: .62, glow: 0, nerv: 0, rest: -.1, restTilt: .2, big: false, red: false, ...o }); };
    const follow = (i, lead, side, sec) => () => { if (!keys) return; const k = keys[i], q = spot(lead, side); k.x += (q.x - k.x) * .16; k.z += (q.z - k.z) * .16; k.glow = Math.min(1, k.t / sec); };
    const burst = (p, n, pow) => G.keylitter?.burst(p.x, p.z, n, pow);
    const drop = (i, p, o) => {             // the blow itself: from here on it's locked and it's honest
      if (keys) Object.assign(keys[i], { st: 'fall', t: 0, dur: o.delay, fx: keys[i].x, fz: keys[i].z, x: p.x, z: p.z });
      return A.strike({ shape: 'circle', at: { x: p.x, z: p.z }, group: 'key' + i, fx: 'slam', breaks: true, ...o, onHit: () => { dealt += o.dmg; o.hit && o.hit(); }, onImpact: () => { if (keys) { keys[i].st = 'down'; keys[i].t = 0; } o.land && o.land(); } });
    };
    try {
      // ---- CTRL. Left fist.
      A.winding = true; A.track(2.6); A.pose('raiseL', .4); A.say('Control.', { voice: 'ctrl' }); A.sfx('click', { vol: .6 });
      hang(0, spot(.3, -N.side), { restTilt: .24 });
      yield* wait(N.ctrl - N.lead, follow(0, .3, -N.side * .8, N.ctrl));
      // The other one is already hanging BEHIND them, for everybody to see: that's where a scared roll ends. Through him is the way out.
      const behind = (lead, dist, side) => { const q = A.predict(lead), dx = q.x - b.pos.x, dz = q.z - b.pos.z, l = Math.hypot(dx, dz) || 1; return { x: Math.max(-X, Math.min(X, q.x + dx / l * dist - dz / l * side)), z: Math.max(-Z, Math.min(Z, q.z + dz / l * dist + dx / l * side)), yaw: Math.atan2(-dx, -dz) }; };
      const alt = behind(.1, N.behind, 1.1), LAND = N.lead + N.fall + N.gap, T1 = G.t;
      const altTh = A.strike({ shape: 'circle', at: { x: alt.x, z: alt.z }, r: N.r, delay: LAND, dmg: N.dKey, group: 'key1', fx: 'slam', sfx: 'key-slam', breaks: true, why: 'ROLLED AWAY', onHit: () => { dealt += N.dKey; },
        onImpact: th => { if (keys) { keys[1].st = 'down'; keys[1].t = 0; } A.shake(.36, .25); burst(th, 7, .7); } });
      hang(1, alt); const move = () => { const q = behind(.1, N.behind, 1.1), k = Math.min(1, .2); altTh.x += (q.x - altTh.x) * k; altTh.z += (q.z - altTh.z) * k; if (keys) { keys[1].x = altTh.x; keys[1].z = altTh.z; keys[1].yaw = q.yaw; keys[1].glow = Math.min(1, keys[1].t / .7); } };
      yield* wait(N.lead, () => { follow(0, .3, -N.side * .8, N.ctrl)(); move(); });
      A.winding = false; A.wound = true;
      const c0 = spot(.25, -N.side * .7); if (keys) keys[0].yaw = c0.yaw;
      drop(0, c0, { r: N.r, delay: N.fall, dmg: N.dKey, sfx: 'key-slam', land: () => { A.shake(.34, .25); burst(c0, 7, .7); } });
      yield* wait(N.fall - .1); A.pose('slamL', .1); yield* wait(.1);

      // ---- ALT. Right fist. Locked since CTRL fell.
      A.pose('raiseR', .18); A.say('Alt.', { voice: 'alt' });
      yield* wait(T1 + LAND - .3 - G.t); if (keys) Object.assign(keys[1], { st: 'fall', t: 0, dur: .3, fx: altTh.x, fz: altTh.z, x: altTh.x, z: altTh.z });
      yield* wait(.2); A.pose('slamR', .1); yield* wait(T1 + LAND - G.t);
      const c1 = { x: altTh.x, z: altTh.z };
      // both keys stay where they are, and next to them nobody gets anywhere fast. (dmg ~0: it's glue, not fire. Nobody has to panic.)
      for (const c of [c0, c1]) { const q = A.zone({ at: { x: c.x, z: c.z }, r: 2, dur: 2.9, slow: N.sticky, color: 0xc9a227, alpha: .5, name: 'STICKY KEYS' }); if (q) q.dmg = .001; }

      // ---- ... DELETE. It hangs. It follows. It waits.
      A.pose('raise', .4); A.track(1.6); A.winding = true;
      const p0 = spot(0, 0), pos = { x: p0.x, z: p0.z, yaw: p0.yaw }, tap = N.hang + N.drop, e = A.target, sk = e?.def?.skill || {}, seen = G.run ? (G.run.heldDeletes || 0) : 0;
      const D = keys && !G.sim && (G.run?.used?.ctrlaltdel || 0) > 2 && Math.random() < .13 ? 4 : 2;
      hang(D, pos, { big: true, y: K + .35, tilt: .5, restTilt: 0, rest: -.16 }); creak = A.sfx('key-hold', { vol: .75 });
      // What they see: a key over their head that will fall when it usually falls. The patient ones wait for it to move. The others trust the rhythm.
      const patient = rnd() < Math.min(.94, (sk.hold ?? .35) + seen * .12 * (sk.learn ?? .3) * 2);
      if (!patient) { ghost = { uid: -1, shape: 'circle', kind: 'hang', x: pos.x, z: pos.z, yaw: 0, r: N.rDel, delay: tap, born: G.t, at: G.t + tap, end: G.t + tap, hitAt: G.t + tap, endAt: G.t + tap, dmg: N.dDel, atk: this, o: {} }; G.threats.push(ghost); }
      const look = { shape: 'circle', kind: 'hang', x: pos.x, z: pos.z, yaw: 0, r: N.rDel, delay: tap, hitAt: G.t + tap };
      if (!G.headless && G.combat?.tele) mark = G.combat.tele.add(look, 0xffb028, { alpha: .75 });
      G.cam?.frame?.({ dist: 1.7, fov: 5 }, N.hang + N.holdMax + N.drop + .3, { in: .35, out: .5 });   // room for what hangs over their head
      let el = 0, full = false;
      const hover = k => {                  // k: how long it has been held, 0..1
        const dt = tick(), q = spot(.1, 0), sp = 1 - Math.exp(-dt * 6.5); el += dt; pos.x += (q.x - pos.x) * sp; pos.z += (q.z - pos.z) * sp; pos.yaw = q.yaw;
        look.x = pos.x; look.z = pos.z; look.hitAt = Math.max(look.hitAt, G.t + N.drop);
        if (ghost) { ghost.x = pos.x; ghost.z = pos.z; if (G.t > ghost.at + .12) { drop1(G.threats, ghost); ghost = null; } }
        if (keys) { const K0 = keys[full ? 3 : D]; K0.x = pos.x; K0.z = pos.z; K0.yaw = pos.yaw; K0.glow = Math.min(1, .15 + el / tap * .35 + k * .5); K0.nerv = k; }
        if (!full && k > .8) {              // the regret
          full = true; look.r = N.rEnd; A.sfx('err-big', { vol: .9 }); A.say('End task.', { voice: 'end-task' }); A.shake(.2, .2); G.flash?.(0xff3018, .14);
          if (keys) { const o = keys[D]; o.st = 'off'; o.m.visible = o.sh.visible = false; hang(3, pos, { big: true, red: true, y: K + .4, s: 1.18, tilt: .5, restTilt: 0, rest: -.2, glow: 1, nerv: 1 }); keys[3].t = .1; }
        }
      };
      yield* wait2(N.hang, hover);
      if (A._holdPeak) yield* A._holdPeak(N.holdMax, hover); else yield* A.charge(N.holdMax, hover);
      const held = A._held || 0; if (held > .2 && G.run) G.run.heldDeletes = seen + 1;
      A.winding = false; A.track(0); if (ghost) { drop1(G.threats, ghost); ghost = null; } if (mark) { G.combat.tele.remove(mark); mark = null; }
      const i = full ? 3 : D, R = full ? N.rEnd : N.rDel, late = held > .15, fall = late ? N.dropHeld : N.drop, ahead = late ? spot(.3, 0) : pos, room = (N.max - dealt) / (1 + .25 * Math.min(1, held / 1.2)), end = { x: ahead.x, z: ahead.z };   // held: it comes down where that roll ENDS
      creak?.stop?.(.06); if (i === 4) { A.say('Press any key.'); G.bus?.emit('secret', { id: 'anykey', name: 'THE ANY KEY' }); } else if (!full) A.say('Delete.', { voice: 'delete' });
      drop(i, end, { r: R, delay: fall, dmg: Math.round(Math.min(room, full ? N.dEnd : N.dDel)), kb: full ? 12 : 8, sfx: 'slam-huge', why: held > .2 ? 'ROLLED EARLY' : 'PANIC ROLL', color: full ? 0xff2a14 : undefined,
        hit: () => { hitDel = true; },
        land: () => {
          A.sfx('key-slam-big', { vol: 1, rate: full ? .82 : 1 }); A.shake(full ? .95 : .7, full ? .6 : .42); G.hitstop?.(full ? .09 : .05); burst(end, full ? 34 : 20, full ? 1.35 : 1);
          if (keys) for (const j of [0, 1]) if (keys[j].st === 'down') keys[j].t = .02;      // the other two jump in their sockets
        } });
      yield* wait(fall - .11); A.pose('slam', .11); yield* wait(.15);
      if (!hitDel) A.wave({ at: end, r0: R * .75, speed: 10.5, width: .9, maxR: full ? 13 : 8.5, dmg: N.dWave, color: full ? 0xff4a24 : undefined });

      // ---- and now you're the one with his hands on the floor
      A.recover?.(); A.pose(full ? 'stuck' : 'slump', .3); A.lunge?.(-.5, .5);
      if (full) A.say('It should have been one key.', { voice: 'one-key' });   // his famous regret, said with both hands in the floor
      rise = G.t + (full ? 1.7 : 1.5);
      yield* wait(full ? 1.35 : .9);
    } finally { creak?.stop?.(.05); if (ghost) drop1(G.threats, ghost); if (mark && G.combat?.tele) G.combat.tele.remove(mark); if (keys) for (const k of keys) if (k.st === 'hang' || k.st === 'fall') { k.st = 'off'; G.keylitter?.burst(k.x, k.z, 9, .45); } // knocked out of his hands: it falls apart in the air
      else if (k.st === 'down' && !rise) { k.st = 'up'; k.t = 0; } if (keys) for (const k of keys) if (k.st === 'off') k.m.visible = k.sh.visible = false; }
    function* wait2(sec, f) { const t1 = G.t + sec; while (G.t < t1 - 1e-4) { f(0); yield; } }
  },
};
const drop1 = (a, o) => { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); };
