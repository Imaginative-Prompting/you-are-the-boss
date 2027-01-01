// EMPLOYEE 6 - SKIP ADD, VP Marketing (s59)
// GAG: he counts every big attack down OUT LOUD, three-two-one-LAUNCH, and then launches the product at you: a giant retail software box.
// How he plays: the WEAPON-ART SPAMMER. Every opening, however short, gets the big charged one. He is rooted while he counts.
//   hit him during the count  = the launch is POSTPONED (he reels, his hype is gone)
//   hit the flying box        = REFUND: it goes back to him
//   he drops a BILLBOARD to count behind it: you can't see him, but you can hear him. Big attacks go through it.
//   at 45 % health he stages an enormous PHASE TWO: new name, new colours, confetti... and the same moves (that's marketing).
//   after that he lies about the date: 'early access' fires on two, 'delayed' fires late.
import * as THREE from 'three';
import * as K from '../emp/marketing_kit.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = k => k * k * (3 - 2 * k);
const WORDS = ['SYNERGY!', 'BUZZ!', 'NEW!', 'DISRUPT!', 'HYPE!', 'VIRAL!', 'FREE*'];
const LAUNCH = { count: .6, dmg: 92, r: .95, speed: 21 }; // seconds per number. Three numbers = 1.8 s, rooted
const BLACK = new THREE.Matrix4(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), E1 = new THREE.Euler();

// poses on the shared rig. x negative = arm forward/up
const POSE = {
  aim: { hips: [0, -.45, 0], spine: [.12, .18, 0], chest: [.04, .22, .03], neck: [0, .02, 0], head: [-.05, .06, .1], shR: [-.75, .1, -.62], elR: [-2.15, 0, 0], handR: [.35, 0, 0], shL: [-1.62, -.15, -.28], elL: [-.75, 0, 0], handL: [-.2, 0, 0], hipL: [-.62, .1, .1], knL: [.72, 0, 0], ftL: [-.12, 0, 0], hipR: [.42, -.2, -.12], knR: [.42, 0, 0], ftR: [-.2, 0, 0], pos: [0, -.12, 0] },
  recoil: { hips: [-.12, -.55, 0], spine: [-.22, .1, 0], chest: [-.2, .12, .05], neck: [.1, 0, 0], head: [.1, .05, .1], shR: [-1.0, .1, -.75], elR: [-2.2, 0, 0], handR: [.4, 0, 0], shL: [-2.0, -.1, -.1], elL: [-.5, 0, 0], handL: [-.2, 0, 0], hipL: [-.95, .1, .1], knL: [.5, 0, 0], ftL: [.3, 0, 0], hipR: [.3, -.2, -.12], knR: [.75, 0, 0], ftR: [-.3, 0, 0], pos: [0, -.13, -.16] },
  hype: { hips: [0, 0, 0], spine: [-.16, 0, 0], chest: [-.18, 0, 0], neck: [-.05, 0, 0], head: [-.22, 0, 0], shR: [-2.75, .2, -.35], elR: [-.25, 0, 0], handR: [0, 0, 0], shL: [-2.75, -.2, .35], elL: [-.25, 0, 0], handL: [0, 0, 0], hipL: [-.12, 0, .16], knL: [.12, 0, 0], ftL: [0, 0, 0], hipR: [-.12, 0, -.16], knR: [.12, 0, 0], ftR: [0, 0, 0], pos: [0, 0, 0] },
  reel: { hips: [-.25, .3, 0], spine: [-.3, .1, .1], chest: [-.25, .2, .1], neck: [.1, 0, 0], head: [.3, .2, .1], shR: [-.5, 0, -1.1], elR: [-.5, 0, 0], handR: [0, 0, 0], shL: [-.7, 0, 1.2], elL: [-.6, 0, 0], handL: [0, 0, 0], hipL: [-.7, 0, .1], knL: [.4, 0, 0], ftL: [.2, 0, 0], hipR: [.15, 0, -.1], knR: [.7, 0, 0], ftR: [-.4, 0, 0], pos: [0, -.12, -.1] },
};

// ---------- what only he has: count, boxes in the air, billboard, confetti. One per fight, lives on e.mk
function kit(G, e) {
  if (e.mk) return e.mk;
  const m = e.mk = { hype: 3, aim: 0, aimT: 0, kick: 0, count: 0, countK: 0, boxes: [], bill: null, billCd: 6, launchCd: 2.5, wordCd: 3, rebranded: false, postponed: 0, refunds: 0, fired: 0, offs: [], t: 0, digits: null, shards: [] };
  if (!G.headless) {
    m.conf = new K.Confetti(G.scene); m.disks = new K.Disks(G.scene); m.stage = K.stage(); G.scene.add(m.stage);
    m.digits = ['3', '2', '1', '!'].map((s, i) => { const w = K.wordMesh(s, { h: 1.5, depth: .3, bottom: i === 3 ? '#ff2e88' : '#ffd21f', glow: 2.1 }); w.visible = false; G.scene.add(w); return w; });
    m.big = new Map();
  }
  const refund = (th) => { for (const p of m.boxes) if (!p.back && p.age > .06 && G.combat.contains(th, p.pos.x, p.pos.z, .75)) sendBack(G, e, p); };
  m.offs.push(G.bus.on('impact', d => { if (d.th) { refund(d.th); if (m.bill && !m.bill.dead && d.dmg >= 10 && G.combat.contains(d.th, m.bill.x, m.bill.z, 1.1)) breakBill(G, e, d.th); } }));
  m.offs.push(G.bus.on('sweep', d => { if (d.th) refund(d.th); }));
  return m;
}
function dispose(G, e) {
  const m = e.mk; if (!m) return; for (const f of m.offs) f(); for (const p of m.boxes) p.kill?.();
  if (!G.headless) { m.conf.dispose(); m.disks.dispose(); G.scene.remove(m.stage); for (const d of m.digits) G.scene.remove(d); for (const s of m.shards) G.scene.remove(s); for (const w of m.big.values()) G.scene.remove(w); if (m.bill) G.scene.remove(m.bill.mesh); skipButton(null); }
  e.mk = null;
}
const bark = (G, e, key, prio) => { try { if (G.empVoice?.bark) { G.empVoice.bark(key, prio); return; } } catch (_) { } const l = def.lines[key]; if (l) G.say?.(e.def?.id || 'marketing', G.pick ? G.pick(l) : l[0]); };
const muzzle = (G, e, out) => { const mg = e.rig?.mk?.mega; if (mg && !G.headless) { mg.userData.muzzle.getWorldPosition(out); return out; } return out.set(e.pos.x + Math.sin(e.yaw) * .9, 1.55, e.pos.z + Math.cos(e.yaw) * .9); };
const toBoss = (G, e) => Math.atan2(G.boss.pos.x - e.pos.x, G.boss.pos.z - e.pos.z);
const distBoss = (G, e) => Math.hypot(G.boss.pos.x - e.pos.x, G.boss.pos.z - e.pos.z);

const setPose = (e, n, rate = 14) => { const k = e.rig?.mk; if (k) { k.pose = n ? POSE[n] : null; k.rate = rate; } };

// ---------- THE LAUNCH
function fire(G, e, o = {}) {
  const m = kit(G, e), f = muzzle(G, e, new THREE.Vector3()), b = G.boss, lead = .25;
  const to = { x: b.pos.x + (b.vel?.x || 0) * lead, y: 1.5, z: b.pos.z + (b.vel?.z || 0) * lead };
  const p = G.combat.shootBoss(e, { from: f, to, speed: LAUNCH.speed * .55, accel: 26, r: LAUNCH.r, dmg: o.dmg || LAUNCH.dmg, homing: .55, life: 3.2, move: 'launch', heavy: true, align: false, dispose: false,
    mesh: G.headless ? null : () => { const g = K.productBox(m.rebranded); g.scale.setScalar(.25); return g; },
    onStep: (q, dt) => boxStep(G, e, q, dt), onHit: (_, q) => burstBox(G, e, q, true), onEnd: q => { const i = m.boxes.indexOf(q); if (i >= 0) m.boxes.splice(i, 1); if (!q.hit && !q.back) burstBox(G, e, q, false); } });
  m.boxes.push(p); m.fired++; m.kick = 1; setPose(e, 'recoil', 40);
  G.sfx?.('mk-launch', { pos: e.pos, vol: 1 }); G.shake?.(.35, .35); G.bus.emit('launch', { emp: e, p });
  if (!G.headless) { const dx = Math.sin(e.yaw), dz = Math.cos(e.yaw); m.conf.burst(f.x, f.y, f.z, dx, .35, dz, 130, 12, .42); G.fx?.spawn?.('muzzle', f, { dir: { x: dx, z: dz }, color: 0xff2e88, big: true }); }
  if (m.bill && !m.bill.dead) breakBill(G, e, null, true); // straight through his own ad
}
function boxStep(G, e, p, dt) {
  const s = p.mesh, m = e.mk; if (!m) return;
  if (s) { const k = Math.min(1, p.age * 5); s.scale.setScalar(.25 + .75 * k); s.rotation.set(Math.sin(p.age * 9) * .07, Math.atan2(p.vel.x, p.vel.z), p.age * (p.back ? 9 : 1.9)); K.flames.tick(G.t, 1); p.sm = (p.sm || 0) - dt; if (p.sm <= 0) { p.sm = .045; G.fx?.spawn?.('smoke', p.pos, { color: 0xffd9ec, r: .5 }); } }
  for (const b of G.combat.bodies) if (!p.back && !b.dead && Math.hypot(b.x - p.pos.x, b.z - p.pos.z) < b.r + .9) { sendBack(G, e, p); return; }
  for (const q of G.combat.projs) if (!q.enemy && !p.back && q !== p && Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) < q.r + .95) { q.life = -1; sendBack(G, e, p); return; }
}
function burstBox(G, e, p, hit) {
  if (p.burst) return; p.burst = true; const m = e.mk; if (!m || G.headless) return;
  m.conf.burst(p.pos.x, 1.6, p.pos.z, 0, .5, 0, 170, 9, .9); m.disks.burst(p.pos.x, 1.6, p.pos.z, 26);
  G.fx?.spawn?.('explosion', { x: p.pos.x, y: 1.4, z: p.pos.z }, { r: 2.2, color: 0xff8a3a }); G.sfx?.('mk-boxhit', { pos: p.pos, vol: hit ? 1 : .6 }); G.shake?.(hit ? .7 : .25, .4); if (hit) { G.hitstop?.(.09); G.flash?.('#ff2e88', .22); }
}
// you hit the box: it goes back to where it came from
function sendBack(G, e, p) {
  if (p.back) return; p.back = true; const m = e.mk; if (!m) return; m.refunds++; const from = p.pos.clone(), mesh = p.mesh; p.burst = true; p.kill();
  const q = G.combat.shoot({ from, to: { x: e.pos.x, y: 1.1, z: e.pos.z }, speed: 25, r: .95, dmg: 40, kb: 12, homing: 1.1, homeTime: .5, life: 2.4, color: 0xff2e88, align: false, dispose: false, atk: { id: 'refund', name: 'REFUND', phase: G.boss.phase },
    mesh: G.headless ? null : () => { const g = K.productBox(m.rebranded); return g; }, onStep: (r, dt) => { r.back = true; boxStep(G, e, r, dt); }, onEnd: r => burstBox(G, e, r, r.hit) });
  if (q) q.back = true; G.hitstop?.(.12); G.shake?.(.6, .3); G.sfx?.('clang', { pos: from, vol: 1 }); G.sfx?.('ka-ching', { pos: from, vol: .8 }); G.fx?.spawn?.('parry', from, { big: true, color: 0xffd21f });
  popWord(G, e, 'REFUND!', from.x, 3.3, from.z, 1.3); bark(G, e, 'refund'); G.bus.emit('refund', { emp: e }); if (G.save) { const c = G.save.secrets || (G.save.secrets = {}); c.refund = (c.refund || 0) + 1; }
}
// big words in the air (REFUND!, POSTPONED, PHASE 2)
function popWord(G, e, text, x, y, z, sec = 1.4, h = 1.1) {
  const m = e.mk; if (G.headless || !m) return; let w = m.big.get(text); if (!w) { w = K.wordMesh(text, { h, glow: 2 }); m.big.set(text, w); G.scene.add(w); } w.visible = true; w.userData.life = w.userData.sec = sec; w.position.set(x, y, z);
}

// ---------- the billboard
function dropBill(G, e) {
  const m = kit(G, e), a = toBoss(G, e), x = clamp(e.pos.x + Math.sin(a) * 1.9, -G.arena.hx + 2, G.arena.hx - 2), z = clamp(e.pos.z + Math.cos(a) * 1.9, -G.arena.hz + 1, G.arena.hz - 1);
  if (m.bill) { if (m.bill.mesh) G.scene.remove(m.bill.mesh); m.bill = null; }
  const b = m.bill = { x, z, yaw: a, y: 8, v: 0, t: 0, dead: false, down: false }; b.i = Math.floor(G.rng() * K.ADS.length); m.billCd = 15;
  if (!G.headless) { b.mesh = K.billboard(b.i); b.mesh.position.set(x, 8, z); b.mesh.rotation.y = a; G.scene.add(b.mesh); } G.sfx?.('whoosh-mid', { pos: b, vol: .8 }); return b;
}
let shardGeo = null;
function breakBill(G, e, th, own) {
  const m = e.mk, b = m?.bill; if (!b || b.dead) return; b.dead = true; m.bill = null; G.bus.emit('break', { prop: { id: 'billboard', x: b.x, z: b.z } }); G.sfx?.('mk-billbreak', { pos: b, vol: 1 }); G.shake?.(.3, .3);
  if (G.headless) return; G.scene.remove(b.mesh); const face = b.mesh.children[0].material[4];
  if (!shardGeo) { shardGeo = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const g = new THREE.BoxGeometry(.86, .78, .06), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, (i + u.getX(k)) / 5, (j + u.getY(k)) / 3); g.userData = { x: (i - 2) * .88, y: 1.75 + (j - 1) * .8 }; shardGeo.push(g); } }
  const dx = own ? Math.sin(b.yaw) : th ? Math.sign(b.x - th.x) * .6 : 0, dz = own ? Math.cos(b.yaw) : th ? Math.sign(b.z - th.z) * .6 : 0, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
  for (const g of shardGeo) { const o = new THREE.Mesh(g, face); o.castShadow = true; o.position.set(b.x + g.userData.x * c, g.userData.y, b.z - g.userData.x * s); o.rotation.y = b.yaw; const r = () => Math.random() - .5; o.userData = { v: new THREE.Vector3(dx * 9 + r() * 6, 3 + Math.random() * 4, dz * 9 + r() * 6), w: new THREE.Vector3(r() * 12, r() * 10, r() * 12), t: 0 }; G.scene.add(o); m.shards.push(o); }
  G.fx?.spawn?.('debris', { x: b.x, y: 1.6, z: b.z }, { n: 24, r: 2, color: 0xf7f4ea });
}

// ---------- 'SKIP AD' : his entrance and his exit are an ad. Bottom right, where you've been trained to look.
let btn = null;
function skipButton(text, sec) {
  if (typeof document === 'undefined') return; clearTimeout(skipButton.t);
  if (!text) { if (btn) btn.style.opacity = 0; return; }
  if (!btn) { btn = document.createElement('div'); btn.style.cssText = 'position:fixed;right:0;bottom:17%;z-index:60;display:flex;align-items:center;gap:14px;padding:15px 22px 15px 24px;background:rgba(12,12,16,.82);border:1px solid rgba(255,255,255,.35);border-right:0;color:#fff;font:600 21px/1 "Segoe UI","Open Sans",Inter,system-ui,sans-serif;pointer-events:none;transition:opacity .25s;opacity:0'; document.body.append(btn); }
  btn.innerHTML = text; btn.style.opacity = 1; if (sec) skipButton.t = setTimeout(() => skipButton(null), sec * 1000);
}
const SKIP = '<svg width="20" height="20" viewBox="0 0 20 20" fill="#fff"><path d="M2 2l11 8-11 8zM15 2h3v16h-3z"/></svg>';

// ---------- his moves. One `yield` = one tick; he stands still while they run
const face = (G, e, rate, dt) => { const w = Math.atan2(Math.sin(toBoss(G, e) - e.yaw), Math.cos(toBoss(G, e) - e.yaw)); e.yaw += clamp(w, -rate * dt, rate * dt); };
function* hold(G, e, AI, sec, f, rate = 5) { for (let t = 0; t < sec; t += AI.dt) { face(G, e, rate, AI.dt); f?.(t / sec, AI.dt); yield; } }
function* launch(G, e, AI) {
  const m = kit(G, e), rnd = G.rng; m.broken = false; m.aimT = 1; setPose(e, 'aim', 11); m.hype -= 1; m.launchCd = 2.4 + rnd() * 1.8;
  // before the rebrand he's always on time. Afterwards marketing has opinions about the date.
  const r = rnd(), mode = !m.rebranded ? 'ontime' : r < .34 ? 'early' : r < .62 ? 'late' : 'ontime', T = LAUNCH.count * (m.rebranded ? .86 : 1);
  G.bus.emit('countdown', { emp: e, sec: T * 3 }); G.sfx?.('charge-up', { pos: e.pos, vol: .8 });
  const n = mode === 'early' ? 2 : 3;
  for (let i = 0; i < n; i++) {
    m.count = i + 1; bark(G, e, ['three', 'two', 'one'][i], 2); G.sfx?.('beep', { pos: e.pos, vol: .7, rate: 1 + i * .18 });
    for (let t = 0; t < T; t += AI.dt) {
      m.countK = (i + t / T) / 3; face(G, e, 3.4, AI.dt); yield;
      // he sees it coming. And mostly thinks: I still make that. That's the whole mistake.
      const d = AI.danger(); if (d && t > .2 && !m.bill && !m.stub) { m.stub = true; if (rnd() < .42 + .12 * m.postponed) { m.count = 0; m.aimT = 0; m.stub = false; setPose(e, null); m.hype += .6; m.launchCd = 1.2; e.pad.dodge = true; e.pad.mx = Math.cos(toBoss(G, e)); e.pad.mz = -Math.sin(toBoss(G, e)); return; } }
    }
  }
  m.stub = false;
  if (mode === 'late') { bark(G, e, 'late', 2); m.count = 3; yield* hold(G, e, AI, .55 + rnd() * .4, null, 3); }
  m.count = 4; bark(G, e, mode === 'early' ? 'early' : 'launch', 3); if (mode === 'early') popWord(G, e, 'EARLY ACCESS', e.pos.x, 4.1, e.pos.z, 1.1, .8);
  yield* hold(G, e, AI, .1, null, 2); fire(G, e); m.countK = 1; yield* hold(G, e, AI, .16, null, 0); m.count = 0; m.countK = 0; m.aimT = 0;
  yield* hold(G, e, AI, .62, null, 0); setPose(e, null); // admiring it. Every time.
}
function* words(G, e, AI) {
  const m = kit(G, e), n = m.rebranded ? 4 : 3; m.wordCd = 3.6 + G.rng() * 2; m.aimT = 1; setPose(e, 'aim', 18); yield* hold(G, e, AI, .42, null, 9);
  for (let i = 0; i < n; i++) {
    const f = muzzle(G, e, new THREE.Vector3()), b = G.boss, sp = (i - (n - 1) / 2) * 1.5, a = toBoss(G, e), text = WORDS[Math.floor(G.rng() * WORDS.length)];
    G.combat.shootBoss(e, { from: f, to: { x: b.pos.x + Math.cos(a) * sp + (b.vel?.x || 0) * .3, y: 1.5, z: b.pos.z - Math.sin(a) * sp + (b.vel?.z || 0) * .3 }, speed: 16, r: .6, dmg: 15, life: 1.5, move: 'words', align: false, dispose: false, mesh: G.headless ? null : () => K.wordMesh(text, { h: .85, glow: 1.9 }),
      onStep: (q, dt) => { if (q.mesh) { const k = .3 + Math.min(1, q.age * 6) * .9; q.mesh.scale.setScalar(k); q.mesh.quaternion.copy(G.camera.quaternion); q.mesh.rotateZ(Math.sin(q.age * 14) * .16); } } });
    m.kick = .5; G.sfx?.('os-pop', { pos: e.pos, vol: .8, rate: .92 + i * .1 }); G.fx?.spawn?.('muzzle', f, { color: 0xff2e88 }); yield* hold(G, e, AI, .17, null, 6);
  }
  m.aimT = 0; yield* hold(G, e, AI, .3); setPose(e, null);
}
function* bill(G, e, AI) { setPose(e, 'hype', 20); dropBill(G, e); if (G.rng() < .6) bark(G, e, 'bill'); yield* hold(G, e, AI, .5); setPose(e, null); }
function* feedback(G, e, AI) { // too close: the scream that makes everybody in the room take the headset off
  const m = kit(G, e); setPose(e, 'aim', 26); m.aimT = 1; G.sfx?.('mk-feedback', { pos: e.pos, vol: .9 }); yield* hold(G, e, AI, .34, null, 14); m.kick = .8;
  if (distBoss(G, e) < 4.6) G.combat.hurtBoss(18, { move: 'feedback', emp: e, pos: new THREE.Vector3(G.boss.pos.x, 1.5, G.boss.pos.z) }); G.fx?.spawn?.('ring', { x: e.pos.x, y: .1, z: e.pos.z }, { r: 4.4, color: 0xff2e88 }); G.shake?.(.3, .3);
  e._keepVel = true; for (let t = 0; t < .34; t += AI.dt) { const v = 13 * (1 - t / .34); e.vel.x = -Math.sin(e.yaw) * v; e.vel.z = -Math.cos(e.yaw) * v; yield; } e._keepVel = false; m.aimT = 0; yield* hold(G, e, AI, .22); setPose(e, null);
}
function* hydrate(G, e, AI) { const m = kit(G, e); m.aimT = 0; setPose(e, null); e.play?.('heal', 1.2); if (G.rng() < .5) bark(G, e, 'heal'); yield* hold(G, e, AI, 1.15, null, 2); m.hype = 3; G.fx?.spawn?.('heal', e.pos, { emp: e, color: 0x38b6ff }); }
function* rebrand(G, e, AI) { // THE PHASE CHANGE. Everything about it is new except him.
  const m = kit(G, e); m.rebranding = true; m.broken = false; setPose(e, 'hype', 10); bark(G, e, 'rebrand', 3); popWord(G, e, 'PHASE 2', e.pos.x, 3.4, e.pos.z, 2.6, 1.5); G.sfx?.('mk-rebrand', { pos: e.pos, vol: 1 }); G.bus.emit('rebrand', { emp: e, start: true });
  let c = 0; m.count = 5; yield* hold(G, e, AI, 2.3, (k, dt) => { m.countK = k; c -= dt; if (c <= 0 && !G.headless) { c = .22; const a = G.rng() * 6.28; m.conf.burst(e.pos.x + Math.cos(a) * 1.6, .2, e.pos.z + Math.sin(a) * 1.6, 0, 1.2, 0, 34, 9, .3); } }, 4);
  m.rebranding = false; m.rebranded = true; m.count = 0; m.countK = 0; m.hype = 3; m.launchCd = .4; e.hp = Math.min(e.maxHp, e.hp + 20); e.name = 'SKIP ADD 2.0'; // now with 20 % more
  const k = e.rig?.mk; if (k && !G.headless) { k.mega.visible = false; k.gold.visible = true; k.star.material = K.starMat('NEWER!', '#ffe9a0', '#8a5a00'); m.conf.burst(e.pos.x, 2.4, e.pos.z, 0, .6, 0, 220, 11, 1); G.flash?.('#ffd21f', .3); }
  popWord(G, e, 'NOW WITH 20% MORE', e.pos.x, 3.2, e.pos.z, 1.8, .8); G.shake?.(.4, .4); G.bus.emit('rebrand', { emp: e, done: true }); G.bus.emit('empRename', { emp: e, name: e.name }); setPose(e, null);
}

const def = {
  id: 'marketing', order: 6, name: 'SKIP ADD', title: 'VP Marketing', years: 5, dept: 'Marketing',
  hp: 100, stamina: 100, heals: 3, forces2: false, tier: 3,
  voice: 'charlie', how: 'hyped infomercial host',
  blurb: 'Counts down. Loudly. Every time.',
  hint: 'He cannot move while he counts. And you can hit what he launches.',
  colors: { main: K.PAL.teal, accent: K.PAL.pink },
  skill: { react: .26, dodge: .87, greed: .5, spacing: 7.2, aggression: .75, whiff: .1, learn: .55, reserve: 26, healAt: .42 },
  moves: [
    { id: 'pitch', type: 'light', name: 'THE PITCH', range: 2.5, windup: .26, active: .12, recover: .22, dmg: 11, stamina: 13, chain: 'pitch2', anim: 'slashR', lunge: 1.0 },
    { id: 'pitch2', type: 'chain', name: 'THE FOLLOW-UP', range: 2.5, windup: .24, active: .12, recover: .3, dmg: 12, stamina: 13, chain: 'elevator', anim: 'slashL', lunge: .8 },
    { id: 'elevator', type: 'chain', name: 'ELEVATOR PITCH', range: 2.6, windup: .5, active: .14, recover: .55, dmg: 24, stamina: 24, anim: 'overhead', lunge: 1.1, heavy: true, fx: 'slam' },
    { id: 'launch', type: 'special', name: 'THE LAUNCH', range: 30, min: 3, windup: 2.2, recover: 1, dmg: LAUNCH.dmg, stamina: 22, w: 0, when: () => 0, *run(G, e, AI) { yield* launch(G, e, AI); } },
    { id: 'words', type: 'special', name: 'BUZZWORDS', range: 14, min: 3, windup: .45, recover: .4, dmg: 13, stamina: 16, w: 0, when: () => 0, *run(G, e, AI) { yield* words(G, e, AI); } },
    { id: 'bill', type: 'special', name: 'OUTDOOR ADVERTISING', range: 30, windup: .3, recover: .2, stamina: 6, w: 0, when: () => 0, *run(G, e, AI) { yield* bill(G, e, AI); } },
    { id: 'feedback', type: 'special', name: 'FEEDBACK', range: 3, windup: .34, recover: .45, dmg: 18, stamina: 18, w: 0, when: () => 0, *run(G, e, AI) { yield* feedback(G, e, AI); } },
    { id: 'hydrate', type: 'special', name: 'ENERGY DRINK', range: 30, windup: .8, recover: .3, stamina: 0, w: 0, when: () => 0, *run(G, e, AI) { yield* hydrate(G, e, AI); } },
    { id: 'rebrand', type: 'special', name: 'PHASE TWO', range: 30, windup: 2.6, recover: .3, stamina: 0, w: 0, when: () => 0, *run(G, e, AI) { yield* rebrand(G, e, AI); } },
    { id: 'drop', type: 'jump', name: 'HOT DROP', range: 5.6, windup: .48, active: .16, recover: .6, dmg: 22, stamina: 26, anim: 'leap', lunge: 4.4, heavy: true, fx: 'slam' },
  ],
  lines: {
    enter: ['We are not calling it a layoff. We are calling it Freedom, version one.', 'Is this thing on? Great. You are discontinued!', 'Big news, everyone! The boss is going away!'],
    hit: ['That hurt the brand!', 'Okay, that is not going in the trailer.', 'Can we not film this?'],
    dodge: ['Skipped! After five seconds!', 'Terrible reach. Just terrible.', 'Low engagement!'],
    heal: ['And now, a word from my sponsor.', 'Do not go anywhere. I will be right back.', 'Hydration! Brought to you by hydration!'],
    land: ['That is what we call reach!', 'Somebody clip that!', 'Impressions! Those are impressions!'],
    taunt: ['It ships when it ships!', 'Nobody needs it. That is why we launch it.', 'Let us make some noise, people! Both of you!'],
    exhausted: ['I am between campaigns.'],
    lowhp: ['We are pivoting! We are pivoting!'],
    phase2: ['Okay. Now that is a rebrand.'],
    die: ['Unsubscribe.', 'Tell them it was a soft launch.'],
    win: ['We are not laying people off. We are launching them.', 'Thrilled to announce: you are all alumni!'],
    three: ['Three!'], two: ['Two!'], one: ['One!'], launch: ['Launch!'], early: ['Early access!'], late: ['Slight delay!'],
    postponed: ['We are pushing the launch!', 'New date! New date!'], refund: ['No refunds! No refunds!'],
    rebrand: ['Phase two! All new! Same me!'], leaked: ['That was under embargo!'], bill: ['Look at the sign! Look at the sign!'],
  },

  look(G, rig) {
    rig.dress?.({ height: 1.83, build: .3, fem: 0, age: .3, skin: 0xc98e68, hair: { style: 'short', color: 0xf0d27a }, brows: 0x9a7a3a, eyes: '#2fa39a', hat: { style: 'cap', color: '#ff2e88' },
      top: { type: 'hoodie', color: '#12b5a6', inner: '#f7f4ea', accent: '#ff2e88' }, bottom: { type: 'trousers', color: K.PAL.navy }, shoes: { type: 'sneaker', color: K.PAL.white }, lanyard: '#ffd21f', badge: { name: 'SKIP', title: 'MARKETING' } });
    const mega = K.megaphone(false), gold = K.megaphone(true), hold = new THREE.Group(); hold.name = 'mk-hold'; hold.rotation.x = -Math.PI / 2; hold.add(mega, gold); gold.visible = false; mega.scale.setScalar(1.18); gold.scale.setScalar(1.18);
    (rig.gripR || rig.j?.handR)?.add(hold); rig.curl?.('R', .9);
    // NEW! on a pole, on his back
    const flag = new THREE.Group(), white = K.mat('mshell', K.PAL.white), pole = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, 1.25, 8), white); pole.position.y = .5; pole.castShadow = true; flag.add(pole);
    const star = new THREE.Mesh(K.starGeo(.36, 15, .035), K.starMat('NEW!')); star.position.set(0, 1.16, 0); star.castShadow = true; flag.add(star); const back = rig.back || rig.j?.chest; flag.rotation.set(-.12, 0, .2); flag.position.set(.04, -.1, -.03); back?.add(flag);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(.26, .3, .1), K.mat('mdark', K.PAL.ink)); pack.position.set(0, 0, -.02); pack.castShadow = true; back?.add(pack);
    // headset mic
    const hs = new THREE.Group(), dk = K.mat('mdark', K.PAL.ink); const boom = new THREE.Mesh(new THREE.TorusGeometry(.085, .0055, 6, 14, 1.7), dk); boom.rotation.set(Math.PI / 2, 0, .1); boom.position.set(.03, .055, .03); hs.add(boom); const mic = new THREE.Mesh(new THREE.SphereGeometry(.014, 10, 8), K.mat('mband', K.PAL.pink)); mic.position.set(.035, .045, .122); hs.add(mic); rig.j?.head?.add(hs);
    const k = rig.mk = { hold, mega, gold, flag, star, fx: 0, fz: 0, vx: 0, vz: 0, px: null, pz: null, w: 0, pose: null, rate: 14, e: null };
    const ru = rig.update; rig.update = dt => { ru.call(rig, dt); try { def.rigUpdate(G, rig, dt); } catch (err) { if (!k.bad) { k.bad = 1; console.warn('marketing rig', err); } } };
  },

  // the rig every frame, AFTER the shared animation: my poses on top, the flag, the horn on the shoulder. In scenes and in the fight.
  rigUpdate(G, r, dt) {
    const k = r.mk, e = k?.e || { rig: r, yaw: r.root.rotation.y, pos: r.root.position }; if (!k || !dt) return; const m = e.mk, p = e.pos || r.root.position;
    const busy = e.state === 'script' || k.force, w = k.w += ((busy && k.pose ? 1 : 0) - k.w) * Math.min(1, dt * (k.rate || 14)); if (!busy) k.pose0 = null;
    const ps = k.pose || k.pose0; if (w > .01 && ps) { for (const n in ps) { const a = ps[n]; if (n === 'pos') { r.j.hips.position.x += a[0] * w; r.j.hips.position.y += ((r.rest.hipsY + a[1]) - r.j.hips.position.y) * w; r.j.hips.position.z += (a[2] - r.j.hips.position.z) * w; continue; } const q = r.j[n]?.rotation; if (!q) continue; q.set(q.x + (a[0] - q.x) * w, q.y + (a[1] - q.y) * w, q.z + (a[2] - q.z) * w); } }
    if (k.px != null) { const c = Math.cos(e.yaw || 0), s = Math.sin(e.yaw || 0), ax = (p.x - k.px) / dt, az = (p.z - k.pz) / dt, lx = clamp(ax * c - az * s, -9, 9), lz = clamp(ax * s + az * c, -9, 9); k.vx += (-lz * .05 - k.fx) * 90 * dt - k.vx * 7 * dt; k.vz += (lx * .05 - k.fz) * 90 * dt - k.vz * 7 * dt; k.fx += k.vx * dt; k.fz += k.vz * dt; } k.px = p.x; k.pz = p.z;
    k.flag.rotation.set(-.12 + clamp(k.fx, -.7, .7), 0, .2 + clamp(k.fz, -.7, .7)); k.star.rotation.z = Math.sin((G.t || 0) * 2.1) * .12; if (m?.count) k.star.rotation.y += dt * (4 + m.countK * 22); else k.star.rotation.y *= Math.exp(-6 * dt);
    const core = (k.gold.visible ? k.gold : k.mega).userData.core, c = m ? m.aim * (1 + m.countK * 5) : 0; core.scale.setScalar(1 + c * .55); core.material.color.setRGB(3 + c * 2.4, .7 + c * 1.5, 1.6 + c * .3);
    if (!m || (m.aim < .002 && m.aimT === 0)) { if (k.off) { k.off = false; k.hold.position.set(0, 0, 0); k.hold.quaternion.setFromEuler(E1.set(-Math.PI / 2, 0, 0)); } return; }
    // on the shoulder like a rocket launcher: blend from the hand to the shoulder in world space
    const par = k.hold.parent, ch = r.j.chest; r.root.updateWorldMatrix(true, true); k.off = true;
    P1.set(-.235, .245, .02 - m.kick * .26).applyMatrix4(ch.matrixWorld); r.root.getWorldQuaternion(Q1); Q2.setFromEuler(E1.set(-.06 - m.kick * .3 + Math.sin(G.t * 60) * .006 * m.countK, 0, 0)); Q1.multiply(Q2); M1.compose(P1, Q1, S1);
    P2.set(0, 0, 0); Q2.setFromEuler(E1.set(-Math.PI / 2, 0, 0)); M2.compose(P2, Q2, S1).premultiply(par.matrixWorld); const a = ease(m.aim); M1.decompose(P1, Q1, S1); M2.decompose(P2, Q2, S1); P2.lerp(P1, a); Q2.slerp(Q1, a); S1.set(1, 1, 1);
    M1.compose(P2, Q2, S1); BLACK.copy(par.matrixWorld).invert().multiply(M1); BLACK.decompose(k.hold.position, k.hold.quaternion, S1); S1.set(1, 1, 1);
  },

  update(G, e, dt) {
    const m = kit(G, e); m.t += dt; m.launchCd -= dt; m.wordCd -= dt; m.billCd -= dt; m.aim += (m.aimT - m.aim) * Math.min(1, dt * 13); if (m.aimT === 0 && m.aim < .01) m.aim = 0; m.kick *= Math.exp(-7 * dt);
    const b = m.bill;
    if (b) { b.t += dt; if (!b.down) { b.v += 34 * dt; b.y -= b.v * dt; if (b.y <= 0) { b.y = 0; b.down = true; G.sfx?.('mk-billland', { pos: b, vol: 1 }); G.shake?.(.35, .25); G.fx?.spawn?.('dust', { x: b.x, y: 0, z: b.z }, { r: 2.4 }); } if (b.mesh) b.mesh.position.y = b.y; }
      else { if (b.mesh) { const q = Math.max(0, 1 - (b.t - .7) * 3); b.mesh.rotation.x = Math.sin(b.t * 30) * .05 * q; }
        const s = Math.sin(b.yaw), c = Math.cos(b.yaw); for (const p of G.combat.projs) if (!p.enemy && p.pos.y < 3) { const dx = p.pos.x - b.x, dz = p.pos.z - b.z, f = dx * s + dz * c, l = dx * c - dz * s; if (Math.abs(f) < .5 + p.r && Math.abs(l) < 2.3) { p.life = -1; b.hits = (b.hits || 0) + 1; if (b.hits >= 2) { breakBill(G, e, { x: p.pos.x - p.vel.x, z: p.pos.z - p.vel.z }); break; } } }
        if (m.bill && Math.hypot(G.boss.pos.x - b.x, G.boss.pos.z - b.z) < 1.7) breakBill(G, e, G.boss.pos); if (m.bill && b.t > 11) breakBill(G, e, null); } }
    if (G.headless) return;
    m.conf.update(dt); m.disks.update(dt);
    m.stage.visible = m.count > 0; if (m.count) { m.stage.position.set(e.pos.x, 0, e.pos.z); m.stage.userData.set(clamp(m.countK, 0, 1), G.t); }
    const cam = G.camera; for (let i = 0; i < 4; i++) { const w = m.digits[i], on = m.count === i + 1; if (on && !w.visible) w.userData.t = 0; w.visible = on; if (on) { const t = w.userData.t += dt, k = t < .09 ? .4 + t / .09 * .95 : 1 + .35 * Math.exp(-(t - .09) * 11); w.position.set(e.pos.x, 3.15, e.pos.z); w.quaternion.copy(cam.quaternion); w.scale.setScalar(k); } }
    for (const w of m.big.values()) if (w.visible) { const u = w.userData; u.life -= dt; const t = u.sec - u.life; w.quaternion.copy(cam.quaternion); w.position.y = Math.max(w.position.y + dt * .35, 2.5 + .2 * w.position.distanceTo(cam.position) * Math.tan(cam.fov * .00873)); /* always above his speech bubble, which covered half the word */ w.scale.setScalar((t < .1 ? t / .1 * 1.25 : 1 + .25 * Math.exp(-(t - .1) * 12)) * Math.min(1, u.life * 6)); if (u.life <= 0) w.visible = false; }
    for (let i = m.shards.length - 1; i >= 0; i--) { const o = m.shards[i], u = o.userData; u.t += dt; u.v.y -= 15 * dt; o.position.addScaledVector(u.v, dt); if (o.position.y < .05) { o.position.y = .05; u.v.multiplyScalar(.55); u.v.y = Math.abs(u.v.y) > 1.5 ? -u.v.y * .4 : 0; u.w.multiplyScalar(.4); } o.rotation.x += u.w.x * dt; o.rotation.y += u.w.y * dt; o.rotation.z += u.w.z * dt; if (u.t > 2.6) o.scale.setScalar(Math.max(.001, 1 - (u.t - 2.6) * 2)); if (u.t > 3.1) { G.scene.remove(o); m.shards.splice(i, 1); } }
  },

  // THE PLAYER behind him: found one weapon art, looked nothing else up. Any gap, any opening: the big one.
  *brain(G, e, AI) {
    const m = kit(G, e), g = AI.gap(), k = e.hp / e.maxHp, op = AI.opening(), rnd = G.rng, side = rnd() < .5 ? 1 : -1;
    if (!m.rebranded && k <= .5 && !m.leakedTwice) { if (g < 6) yield* AI.retreat(7, { sprint: e.st > 20, max: 1.3 }); if (AI.gap() > 4 || AI.opening() > .4) { m.tries = (m.tries || 0) + 1; if (m.tries > 2) m.leakedTwice = true; yield* AI.move('rebrand'); return; } }
    if (k < .42 && e.heals > 0) { yield* AI.default(); return; }
    if (m.hype < 1) { if (g < 6.5) yield* AI.retreat(8, { sprint: e.st > 30, max: 1.6 }); if (AI.gap() > 4.5) yield* AI.move('hydrate'); return; }
    if (g < 2.7 && op < .3 && rnd() < .5 && e.st > 30) { yield* AI.move('feedback'); return; }
    if (op > .3 && g < 3.4 && m.launchCd > 0) { yield* AI.punish(); return; }
    if (m.launchCd <= 0 && e.st > 24 && (op > .2 || g > 5)) {
      if (g < 4.2 && op < 1.2) { if (!(yield* AI.retreat(5.5, { sprint: true, max: .8 }))) return; }
      if (m.billCd <= 0 && !m.bill && AI.gap() > 5 && op < .8) { if (!(yield* AI.move('bill'))) return; yield* AI.wait(.2); }
      yield* AI.move('launch'); if (rnd() < .5) yield* AI.dodge(Math.cos(toBoss(G, e)) * side, -Math.sin(toBoss(G, e)) * side); return;
    }
    if (m.wordCd <= 0 && g > 3.5 && g < 13 && e.st > 36) { yield* AI.move('words'); return; }
    if (rnd() < .3 && e.st > 52 && !G.boss.atk) { if (g > 3.4 && rnd() < .5) { if (yield* AI.approach(4.6, { sprint: true, max: 1.3 })) yield* AI.move('drop'); } else if (yield* AI.approach(1.6, { bend: side * .6, max: 1.6 })) yield* AI.combo(1 + Math.floor(rnd() * 3), 'pitch'); if (e.st > 26) { const a = toBoss(G, e) + Math.PI + side * .7; yield* AI.dodge(Math.sin(a), Math.cos(a)); } return; }
    yield* AI.strafe(.3 + rnd() * .5, side, { dist: 7.2 });
  },

  // hit while he counts: postponed. Hit in the middle of his big phase two: leaked.
  onHurt(G, e, dmg) {
    const m = e.mk; if (!m) return; setPose(e, null); if (m.count || m.rebranding) { const leak = m.rebranding; m.count = 0; m.aimT = 0; m.broken = true; m.rebranding = false; m.postponed++; m.hype = Math.max(0, m.hype - 1); m.launchCd = 3.2; popWord(G, e, leak ? 'LEAKED!' : 'POSTPONED', e.pos.x, 3, e.pos.z, 1.5, 1); bark(G, e, leak ? 'leaked' : 'postponed'); G.sfx?.('power-down', { pos: e.pos }); G.bus.emit('postponed', { emp: e }); setPose(e, null); }
  },
  onDeath(G, e) { const m = e.mk; if (m) { m.count = 0; m.aimT = 0; if (!G.headless) { for (const d of m.digits) d.visible = false; m.stage.visible = false; for (const w of m.big.values()) w.visible = false; /* update() no longer runs once he's dead */ m.conf.burst(e.pos.x, 1.5, e.pos.z, 0, .8, 0, 200, 8, .8); skipButton('Ad skipped ' + SKIP, 2.6); } } },
  start(G, e) { kit(G, e); if (e.rig?.mk) e.rig.mk.e = e; if (!G.headless && G.state !== 'fight') { skipButton('Skip Ad ' + SKIP, 9); G.bus.once('fight', () => skipButton(null)); } },
  end(G, e) { dispose(G, e); },
};
export default def;
export { kit, fire, dropBill, popWord, bark, POSE, LAUNCH, WORDS, K, clamp, distBoss, toBoss, skipButton, SKIP, muzzle };
