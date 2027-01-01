// GAG: remote since 1997, nobody has ever seen them. They fight you through a telepresence robot, with a controller in their hands and a cat on the desk. When they win, their announcement freezes in the middle of the sentence.
// 11 · DESMOND QUILL, QA Lead (Remote), 24 years (owner s64). The NETPLAY player: nearly perfect hands, terrible connection.
//  The four bars over the tablet tell the truth.
//  1 LAG          bars go amber (about a second of warning), then red: the robot is FROZEN = your free hit. Then it rubber-bands to where the inputs took it; the hologram shows you where.
//  2 LAG SWITCH   they also fake it: "Reconnecting..." on the tablet, but the bars stay GREEN. Swing at that and they're behind you.
//  3 BAD WI-FI    everything you smash in the room makes the connection worse. Heavy hits knock out packets too.
//  4 THE CAT      about once a minute it walks across the desk. Two seconds of random buttons.
//  5 BATTERY      it can't drink: it runs off and plugs itself into the wall. The cable is right there.
import * as THREE from 'three';
import { buildRobot } from './_remote_model.js';

const HEADLESS = typeof document === 'undefined';
const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

const lines = {
  enter: ['Hi. Can everybody hear me? Good. Hold still.', 'Remote since the nineties. You never noticed.', 'First day in the office. Nice chair.'],
  hit: ['Filing that as a bug.', 'That did not register on my end.', 'Ow. That was company property.'],
  land: ['Steps to reproduce: do that again.', 'Confirmed. Reproducible.'],
  dodge: ['Sorry, you cut out.', 'I think you froze.', 'Could you repeat that swing?'],
  heal: ['One second. Low battery.', 'Be right back. Charging.'],
  exhausted: ['My thumbs. My thumbs.'],
  taunt: ['You are on mute.', 'Can everybody see my scream?', "I'm not even wearing trousers.", 'I have a hard stop in two minutes.'],
  freeze: ['No, no, not now. Can you still h', 'Hello? Hel', 'Wait, my connec'],
  back: ["And I'm back.", 'Sorry. Where were we?'],
  fake: ["Let's take this offline.", 'Oh no. I am lagging. So much.'],
  cat: ['Get off the keyboard. Off!', 'That was the cat.'],
  phase2: ['Is that a filter? Turn off the filter.'],
  die: ['I was never here.', 'Connection lost. Finally, a weekend.'],
  win: ['Hi all. Quick one. As of today, you are all f', 'Can everybody hear me? Great. You are all'],
};

// reach is measured from the boss' surface. the ring light is two metres of tripod: a glaive
const moves = [
  { id: 'share', type: 'light', name: 'SCREEN SHARE', range: 2.3, windup: .28, active: .12, recover: .26, dmg: 11, stamina: 12, chain: 'share2', anim: 'slashR', arc: 2.2, lunge: 1.5, w: 1.2 },
  { id: 'share2', type: 'light', name: 'SCREEN SHARE', range: 2.3, windup: .24, active: .12, recover: .28, dmg: 11, stamina: 12, chain: 'share3', anim: 'slashL', arc: 2.2, lunge: 1.2 },
  { id: 'share3', type: 'light', name: 'NEXT SLIDE', range: 2.5, windup: .40, active: .16, recover: .46, dmg: 18, stamina: 16, anim: 'spin', arc: 6.2, lunge: 1 },
  { id: 'poke', type: 'light', name: 'QUICK QUESTION', range: 3.0, windup: .30, active: .10, recover: .30, dmg: 12, stamina: 13, anim: 'thrust', arc: 1.0, lunge: 1.4, w: 1 },
  { id: 'drift', type: 'run', name: 'DRIVE-BY', range: 2.4, min: 3.2, windup: .42, active: .18, recover: .46, dmg: 18, stamina: 20, anim: 'dashslash', lunge: 6, arc: 2.2, w: .8, cd: 5, when: (G, e, c) => c.opening > .45 || !live(G).length ? 1 : 0 },
  { id: 'slam', type: 'heavy', name: 'ESCALATION', range: 2.6, windup: .80, active: .14, recover: .72, dmg: 26, stamina: 22, anim: 'overhead', arc: 1.5, lunge: 1.6, w: 1.1, when: (G, e, c) => c.opening > .7 || G.boss?.state === 'stagger' ? 1 : 0, melee: true, fire: (G, e) => { if (e.robot) e.robot.flash.v = 1; } },
  { id: 'disc', type: 'special', name: 'BETTER LIGHTING', range: 15, min: 6, windup: .58, active: .1, recover: .5, dmg: 13, stamina: 18, anim: 'throw', cd: 7, w: .5, when: G => live(G).length ? 0 : 1, proj: { speed: 17, r: .5, dmg: 13, mesh: () => disc() } },
  { id: 'behind', type: 'chain', name: "LET'S TAKE THIS OFFLINE", range: 2.7, windup: .34, active: .14, recover: .56, dmg: 32, stamina: 14, anim: 'heavy', arc: 2.4, lunge: 1.8, starter: false, w: 0 },
];
let discM = null;
const disc = () => { if (HEADLESS) return null; discM ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .93, .8).multiplyScalar(2.2) }); const m = new THREE.Mesh(new THREE.TorusGeometry(.42, .05, 8, 40), discM); m.rotation.x = 1.2; return m; };

/* ---------------------------------------------------------------- the connection */
// one state machine per fight, stepped around e.update: the same rules in the browser and in the headless sim
function net(e) {
  return e.net || (e.net = { st: 'ok', t: 0, next: 7, wreck: 0, cat: -1, catNext: 32, gx: 0, gz: 0, fakeCd: 11, want: null, spd: 0, lx: e.pos.x, lz: e.pos.z, lyaw: e.yaw, mood: 0, moodN: 'calm', plug: null, dead: 0 });
}
const clampIn = (G, x, z) => { const hx = (G.arena?.hx ?? 17) - 1, hz = (G.arena?.hz ?? 13) - 1; return [cl(x, -hx, hx), cl(z, -hz, hz)]; };
const bark = (G, e, key, chance = 1) => { const l = lines[key]; if (!l || G.headless || G.rng() > chance) return; if (G.empVoice?.bark) { try { if (G.empVoice.bark(key)) return; } catch { } } G.say?.(def.id, l[Math.floor(G.rng() * l.length)], { emp: e, kind: key }); };
const live = G => (G.threats || []);
const reachOf = t => (t.shape === 'line' || t.shape === 'rect' ? t.len || 8 : t.shape === 'wave' ? t.maxR || 12 : t.r || 2);

// where the inputs took them while the picture stood still: out of whatever is coming, then to the boss's worst side
function reckon(G, e, close) {
  const b = G.boss, side = G.rng() < .5 ? 1 : -1, back = b.yaw + Math.PI + side * (close ? .5 : .5 + G.rng() * .7), R = (b.radius || b.r || 1.35), d = R + (close ? 1.7 : 3 + G.rng() * 1.8);
  let best = null, bs = -1e9;
  for (let i = 0; i < 8; i++) {
    const a = back + (i ? (G.rng() - .5) * (close ? 1.2 : 2.8) : 0), [x, z] = clampIn(G, b.pos.x + Math.sin(a) * d, b.pos.z + Math.cos(a) * d);
    let s = -Math.abs(Math.hypot(x - b.pos.x, z - b.pos.z) - d) * 2 - i * .1;
    for (const th of live(G)) if (Math.hypot(x - (th.x || 0), z - (th.z || 0)) < reachOf(th) * (th.shape === 'line' ? .3 : 1) + .6) s -= 2;
    if (s > bs) { bs = s; best = [x, z]; }
  }
  return best;
}
function snap(G, e, n, x, z) {
  const R = e.robot, ox = e.pos.x, oz = e.pos.z;
  if (R && !HEADLESS) for (let i = 0; i < 5; i++) { const k = i / 4; R.ghost(G.scene, ox + (x - ox) * k, oz + (z - oz) * k, e.yaw + k * .8, .2 + k * .34, .7 - k * .22); }
  G.fx?.spawn?.('sparks', { x: ox, y: 1, z: oz }, { color: 0x2ff0ff, n: 18 });
  e.stagger(.01, { anim: 'idle' }); e.pos.x = x; e.pos.z = z; e.vel.x = e.vel.z = 0; e.yaw = Math.atan2(G.boss.pos.x - x, G.boss.pos.z - z); n.lx = x; n.lz = z;
  G.sfx?.('remote_snap', { pos: e.pos, vol: .8 });
}
const go = (G, e, n, st) => { n.st = st; n.t = 0; n.shown = false; G.bus?.emit('net', { emp: e, st }); };
const idle = e => e.state === 'free' || e.state === 'block';

// returns true while the robot stands still: then the shared brain and body don't run at all
function stepNet(G, e, dt) {
  const n = net(e), R = e.robot, b = G.boss; if (e.dead || !b) return false;
  n.t += dt; n.next -= dt; n.fakeCd -= dt; n.catNext -= dt;
  if (n.cat >= 0) { n.cat += dt / 2.2; if (n.cat >= 1) { n.cat = -1; e.noReflex = false; } }
  if (e.state === 'grabbed' && (n.st === 'frozen' || n.st === 'fake')) { go(G, e, n, 'ok'); n.next = 9 + G.rng() * 4; return false; }   // a hand on the robot beats any connection
  switch (n.st) {
    case 'ok':
      if (n.cat < 0 && n.catNext <= 0 && idle(e)) { n.cat = 0; e.noReflex = true; e.interrupted = true; n.catNext = 44 + G.rng() * 24; bark(G, e, 'cat'); G.sfx?.('remote_cat', { pos: e.pos, vol: .9 }); }
      else if (n.next <= 0 && n.cat < 0 && e.state !== 'grabbed') { go(G, e, n, 'warn'); G.sfx?.('remote_bars', { pos: e.pos, vol: .7 }); }
      return false;
    case 'warn': // about a second: the bars drop one by one
      if (n.t > .95 && e.state !== 'grabbed' && e.state !== 'down') { const p = reckon(G, e, false); n.gx = p[0]; n.gz = p[1]; n.dur = .95 + Math.min(.45, n.wreck * .06); e.inv = 0; go(G, e, n, 'frozen'); G.sfx?.('remote_freeze', { pos: e.pos, vol: .9 }); bark(G, e, 'freeze', .7); }
      return n.st === 'frozen';
    case 'frozen': // your free hit. the second half shows where the packets went
      e.inv = Math.max(0, e.inv - dt);
      if (!n.shown && n.t > n.dur * .5) { n.shown = true; if (R && !HEADLESS) R.ghost(G.scene, n.gx, n.gz, Math.atan2(b.pos.x - n.gx, b.pos.z - n.gz), n.dur * .55, .5); }
      if (n.t >= n.dur) { snap(G, e, n, n.gx, n.gz); n.next = Math.max(5, 12.5 - n.wreck * .9) * (b.phase === 2 ? 1.25 : 1) + G.rng() * 5; go(G, e, n, 'ok'); bark(G, e, 'back', .35); return false; }
      return true;
    case 'fake': { // standing there on purpose. the bars are green.
      const inc = live(G).some(t => { const left = (t.hitAt ?? 0) - G.t; return left < .36 && left > -.05 && Math.hypot(e.pos.x - (t.x || 0), e.pos.z - (t.z || 0)) < reachOf(t) + 1; });
      if (inc) { const p = reckon(G, e, true); snap(G, e, n, p[0], p[1]); n.want = 'behind'; n.fakeCd = 15 + G.rng() * 9; go(G, e, n, 'ok'); bark(G, e, 'fake'); return false; }
      if (n.t > 1.6) { n.fakeCd = 9 + G.rng() * 6; go(G, e, n, 'ok'); return false; }
      return true;
    }
  }
  return false;
}

// what you see of it (browser only)
function show(G, e, dt) {
  const R = e.robot, n = net(e), s = R.s; n.mood -= dt;
  if (e.dead) return;                                                     // the robot switches itself off (model: dying), in every scene
  s.bars = n.st === 'frozen' ? 0 : n.st === 'warn' ? Math.max(1, 3 - Math.floor(n.t / .33)) : n.wreck > 4 ? 3 : 4;
  s.net = n.st === 'frozen' ? 'bad' : n.st === 'warn' ? 'warn' : 'ok'; s.frozen = n.st === 'frozen'; s.fake = n.st === 'fake';
  s.label = n.st === 'frozen' ? 'NO SIGNAL' : n.st === 'warn' ? 'UNSTABLE' : n.cat >= 0 ? 'CAT' : n.plug ? 'CHARGING' : '';
  s.cat = n.cat >= 0 ? n.cat : 0; s.charge = cl(e.st / e.maxSt);
  s.mood = n.mood > 0 ? n.moodN : n.st === 'fake' ? 'smirk' : n.cat >= 0 ? 'panic' : e.state === 'attack' || e.state === 'roll' ? 'focus' : 'calm';
}
const mood = (e, m, t) => { const n = net(e); n.moodN = m; n.mood = t; };

// the wall sockets: nearest one that the boss isn't sitting next to
function socket(G, e) {
  const hx = (G.arena?.hx ?? 17) - .9, hz = (G.arena?.hz ?? 13) - .9, b = G.boss.pos; let best = null, bs = 1e9;
  for (const [x, z] of [[hx, -hz * .55], [hx, 0], [hx, hz * .55], [-hx, -hz * .55], [-hx, 0], [-hx, hz * .55], [-hx * .5, hz], [hx * .5, hz], [0, hz]]) {
    const s = Math.hypot(x - e.pos.x, z - e.pos.z) - 1.5 * Math.min(12, Math.hypot(x - b.x, z - b.z)); if (s < bs) { bs = s; best = [x, z]; }
  }
  return best;
}

const def = {
  id: 'remote', order: 11, hint: 'Bars red: the robot is frozen, hit it. Bars green and it still stands there: that is bait. The more of the office you break, the worse the connection.', name: 'DESMOND QUILL', title: 'QA Lead (Remote)', years: 24, hp: 100, stamina: 100, heals: 4, forces2: true,
  voice: 'eric', how: 'calm, on a headset', initials: 'DQ', color: '#0f7b6c', status: 'Remote', stance: 'spear', weapon: 'Ring light on a tripod',
  skill: { react: .225, dodge: .93, greed: .2, spacing: 4.4, aggression: .62, whiff: .05, learn: .85, healAt: .42, healDist: 9, reserve: 30, through: .7, hold: .55 },
  roll: { anim: 'dash', dur: .54, dist: 4.9 },
  moves, lines,
  look(G, rig) {
    rig.dress?.({ height: 1.75 });
    if (G.headless || HEADLESS) return;
    const R = rig.robot = buildRobot(rig, { headY: .13 }), up = rig.update; rig.root.rotation.order = 'YXZ';
    rig.update = dt => { up(dt); R.update(dt, R.vF || 0, R.vT || 0); };       // the robot follows the bones wherever somebody animates them
  },
  start(G, e) {
    e.stance = 'spear'; e.robot = e.rig.robot; const n = net(e), base = e.update; e.offs = [];
    // everything that breaks in the room was holding a router
    e.offs.push(G.bus.on('break', () => { n.wreck = Math.min(8, n.wreck + 1); if (n.st === 'ok') n.next -= .8; }));
    e.offs.push(G.bus.on('secondWind', () => { if (e.robot) { e.robot.dying = false; e.robot.power = 1; } n.dead = 0; go(G, e, n, 'ok'); n.next = 8; }));
    e.offs.push(G.bus.on('bossDead', () => { mood(e, 'laugh', 4); if (e.robot) e.robot.freezeIn = 5.2; }));
    e.update = dt => {
      const still = !e.frozen && G.state !== 'scene' && stepNet(G, e, dt);
      if (still) { e.age += dt; e.root.position.x = e.pos.x; e.root.position.z = e.pos.z; } else base(dt);
      const R = e.robot; if (!R || HEADLESS) return;
      if (!e.trail && G.fx?.trail) e.trail = G.fx.trail(R.weapon, { x: 0, y: 1.94, z: 0 }, { x: 0, y: 1.05, z: 0 }, { life: .24, color: 0xffe2b0, on: false });
      if (e.trail) { const c = e.state === 'attack' && e.cur, hot = c && e.t > c.m.windup - .07 && e.t < c.m.windup + (c.m.active || .1) + .1 && !still; hot ? e.trail.on() : e.trail.off(); }
      const charging = n.plug && e.state === 'heal' && !e.dead;
      if (charging) { R.plugIn(G.scene, n.plug[0], n.plug[1], e.pos.x, e.pos.z, G.t); n.zap = (n.zap || 0) - dt; if (n.zap <= 0) { n.zap = .16; G.fx?.bolt?.({ x: n.plug[0], y: .62, z: n.plug[1] }, { x: e.pos.x, y: 1.25, z: e.pos.z }, { color: 0xffc46b, life: .16, width: .09, jitter: .16 }); } } else if (R.cable.visible) R.unplug();
      const dx = e.pos.x - n.lx, dz = e.pos.z - n.lz, k = 1 / Math.max(dt, .001), f = cl((dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)) * k, -14, 14), sd = cl((dx * Math.cos(e.yaw) - dz * Math.sin(e.yaw)) * k, -14, 14), tu = cl(wrap(e.yaw - n.lyaw) * k, -12, 12);
      const a = Math.min(1, dt * 12); n.lx = e.pos.x; n.lz = e.pos.z; n.lyaw = e.yaw;
      if (still) { R.vF = R.vT = 0; show(G, e, dt); R.update(dt, 0, 0); return; }
      const acc = f - n.spd; n.spd += acc * a; n.side = (n.side || 0) + (sd - (n.side || 0)) * a; R.vF = n.spd; R.vT = tu;
      // two wheels: it leans into everything it does, and a dodge is a doughnut
      if (e.dead) { e.root.rotation.x *= .9; e.root.rotation.z *= .9; show(G, e, dt); return; }
      e.root.rotation.x = cl(n.spd * .018 + acc * .03, -.35, .4); e.root.rotation.z = cl(-n.side * .032, -.38, .38);
      if (e.state === 'roll') { const q = cl(e.t / .5); e.root.rotation.y += (1 - (1 - q) ** 3) * TAU * (n.spinDir || 1); } else n.spinDir = n.side < 0 ? -1 : 1;
      show(G, e, dt);
    };
  },
  end(G, e) { e.trail?.off?.(); e.trail?.kill?.(); e.trail?.stop?.(); for (const f of e.offs || []) if (typeof f === 'function') f(); if (e.robot) e.robot.dispose(); },
  *brain(G, e, AI) {
    const n = net(e);
    if (n.want) { const id = n.want; n.want = null; if (yield* AI.move(id)) yield* AI.dodge(); return; }
    if (n.cat >= 0) { // the cat is on the keyboard: random buttons, no eyes
      const r = AI.rnd(), a = AI.rnd() * TAU; if (r < .3) e.pad.light = true; else if (r < .5) { e.pad.mx = Math.sin(a); e.pad.mz = Math.cos(a); e.pad.dodge = true; }
      for (let i = 0; i < 16 && n.cat >= 0; i++) { e.pad.mx = Math.sin(a + i * .3); e.pad.mz = Math.cos(a + i * .3); yield; } return;
    }
    // the battery: run to a socket, plug in, watch the bar. The cable is right there.
    const low = e.hp < e.maxHp * e.skill.healAt && e.heals > 0; if (!low) n.lowAt = 0; else n.lowAt ||= G.t;
    const waited = low ? G.t - n.lowAt : 0;             // nobody runs away for ever: fight a bit, then risk it
    if (low && !(waited > 5 && waited < 7.5)) {
      const p = socket(G, e); e.interrupted = false; let t = 0;
      while (t < 3.2 && Math.hypot(p[0] - e.pos.x, p[1] - e.pos.z) > .8) { const dx = p[0] - e.pos.x, dz = p[1] - e.pos.z, m = Math.hypot(dx, dz) || 1; e.pad.mx = dx / m; e.pad.mz = dz / m; e.pad.sprint = e.st > 10; t += AI.dt; yield; if (e.interrupted) return; }
      const near = live(G).some(t => Math.hypot(e.pos.x - (t.x || 0), e.pos.z - (t.z || 0)) < reachOf(t) + 1.5);
      if ((AI.gap() < 6.5 || near) && AI.opening() < 1.2 && waited < 8) { if (near) yield* AI.strafe(.35); else yield* AI.retreat(9, { max: 1.2 }); return; }
      n.plug = p; yield* AI.heal(); n.plug = null; n.lowAt = 0; return;
    }
    n.plug = null;
    // they see the bars drop as well: get away from the boss before the picture stops
    if (n.st === 'warn' && AI.gap() < 9) { yield* AI.retreat(10, { sprint: e.st > 14, max: .9 }); return; }
    // the lag switch: only when you're close enough to be tempted
    if (n.fakeCd <= 0 && n.st === 'ok' && n.next > 3 && AI.gap() < 6 && AI.gap() > 1.4 && !live(G).length && e.st > 40) { go(G, e, n, 'fake'); yield; return; }
    yield* AI.default();
  },
  onHurt(G, e, dmg) {
    const n = net(e); mood(e, 'hurt', .8);
    if (e.robot) e.robot.jolt = 1;
    G.fx?.spawn?.('sparks', { x: e.pos.x, y: 1.1, z: e.pos.z }, { color: 0xffb347, n: 14 });
    if (n.st === 'frozen' || n.st === 'fake') { go(G, e, n, 'ok'); n.next = 9 + G.rng() * 5; }        // the hit lands and ends it: no rubber band
    else if (dmg >= 22 && G.t - (n.loose ?? -99) > 16) { n.loose = G.t; n.next = Math.min(n.next, 4 + G.rng() * 2); }  // a proper hit shakes something loose, now and then
    if (n.cat >= 0) { n.cat = -1; e.noReflex = false; }
    if (n.plug) { n.plug = null; return dmg * 1.25; }                                                  // plugged in: short circuit
  },
  onHit(G, e) { mood(e, 'laugh', 1); },
  onDodge(G, e) { mood(e, 'smirk', .9); },
  onPhase2(G, e) { net(e).next = 10; },
  onDeath(G, e) { if (e.robot) e.robot.dying = true; G.sfx?.('remote_off', { pos: e.pos }); },
  viewUpdate(G, e) { const R = e.rig.robot; if (!R || typeof location === 'undefined') return; const q = new URLSearchParams(location.search); R.s.net = q.get('net') || 'ok'; R.s.bars = +(q.get('bars') || 4); R.s.mood = q.get('mood') || 'calm'; R.s.frozen = q.get('frozen') === '1'; R.s.cat = +(q.get('cat') || 0); R.s.label = q.get('label') || ''; },
};
export default def;
