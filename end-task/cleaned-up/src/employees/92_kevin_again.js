// GAG: Kevin the intern has been laid off by you so often that he is now better at it than you. Level one, no healing, no armour,
//      ten WELCOME balloons = ten attempts. Whatever kills him once he has learned. So: ten different ways to die.
import * as THREE from 'three';
import kevin, { mem, dressKevin, buildUmbrella, buildBeanie } from './01_intern.js';

const LIVES = 10;
const spots = G => { const x = G.arena.hx - 2, z = G.arena.hz - 1.5; return [[0, z], [x, z], [-x, z], [x, -z * .4], [-x, -z * .4]]; };
const poof = (G, p, n = 26) => { try { G.fx.spawn('smoke', { x: p.x, y: 1, z: p.z }, { n: 10, color: '#cfe9ea', size: 1.1 }); G.fx.spawn('sparks', { x: p.x, y: 1.1, z: p.z }, { n, color: '#ffe7a3', size: .5 }); } catch (e) { } };
const bark = (G, e, key) => { let ok = 0; try { ok = G.empVoice?.bark?.(key); } catch (_) { } const l = e.def.lines[key]; if (!ok && l) G.say?.(e.def.id, l[Math.floor(Math.random() * l.length)], { emp: e, kind: key }); };

// he dies, a balloon pops, and two seconds later he comes running in again, like everybody who has ever played one of these
function* again(G, e, AI) {
  const K = e.k; K.next = 0; K.dying = 1; e.noMove = true; e.ghost = true;
  for (let t = 0; t < .62; t += AI.dt) { e.inv = .3; yield; }
  poof(G, e.pos); e.root.visible = false;
  for (let t = 0; t < .75; t += AI.dt) { e.inv = .3; yield; }
  // through the door, and when you camp the door: through another one
  const S = spots(G).map(p => ({ p, d: Math.hypot(p[0] - G.boss.pos.x, p[1] - G.boss.pos.z), bad: (G.threats || []).some(t => Math.hypot((t.x || 0) - p[0], (t.z || 0) - p[1]) < (t.r || 2) + 1) || (G.zones || []).some(q => Math.hypot(q.x - p[0], q.z - p[1]) < (q.r || 1) + 1) }));
  const ok = S.filter(s => s.d > 8 && !s.bad), pick = K.deaths < 3 && !S[0].bad && S[0].d > 8 ? S[0] : (ok.length ? ok[Math.floor(AI.rnd() * ok.length)] : S.sort((a, b) => b.d - a.d)[0]);
  e.pos.set(pick.p[0], 0, pick.p[1]); e.vel.set(0, 0, 0); e.yaw = Math.atan2(G.boss.pos.x - e.pos.x, G.boss.pos.z - e.pos.z);
  e.root.visible = true; e.noMove = false; e.ghost = false; e.st = e.maxSt; e.tilt = 0; K.dying = 0; e.inv = .8; poof(G, e.pos, 14); bark(G, e, 'again');
}

export default {
  id: 'kevin_again', order: 92, guest: true, kevin: true, name: 'KEVIN AGAIN', title: 'Intern, tenth first day', years: 0.01,
  hint: 'One hit, one balloon, and he has ten. What has hit him once he knows: use something else every time.',
  hp: LIVES * 10, stamina: 110, heals: 0, forces2: true, voice: 'will', how: 'calm, focused', speed: 1.08,
  skill: { react: .23, dodge: .84, greed: .34, spacing: 4.2, aggression: .7, whiff: .04, learn: .8, through: .6, hold: .5, reserve: 24, healAt: 0 },
  roll: { cost: 17, dur: .5, inv: .4 }, gasp: .8,
  anim: { ...kevin.anim, bounce: .8, energy: 1.6, stance: { ...kevin.anim.stance, L: [-.05, -.62, .36], Lw: [-.2, .1, .95], Le: [.6, -.5, -.5], hip: [0, -.11, 0], spine: [13, 0, 0] } },

  look(G, rig) {
    dressKevin(G, rig, { dress: { top: { type: 'tee', color: '#1d1f27', sleeves: 'short' }, bottom: { type: 'shorts', color: '#39404d' }, glasses: { style: 'shades', color: '#111318' }, hair: { style: 'messy', color: '#8a4b22' }, beard: 'stubble', badge: { name: 'KEVIN', title: 'DAY 3 (x10)' } } });
    if (G.headless || typeof document === 'undefined') return;
    const umb = buildUmbrella(), hat = buildBeanie(); umb.userData.flip = 1; rig.gripR.add(umb); (rig.headTop || rig.j.head).add(hat); hat.position.set(0, -.03, -.004); hat.rotation.set(.12, .4, -.12);
    const pack = new THREE.Group(); pack.userData = { duck: new THREE.Object3D() }; rig.back.add(pack);
    rig.kevin = { umb, tray: null, hat, pack, balloons: null };
  },

  moves: [
    { id: 'jab', type: 'light', range: 2.0, windup: .24, active: .08, recover: .3, dmg: 6, stamina: 10, chain: 'jab2', anim: 'thrust', lunge: 1.4 },
    { id: 'jab2', range: 2.0, windup: .18, active: .08, recover: .3, dmg: 6, stamina: 10, chain: 'jab3', anim: 'slash2', lunge: 1 },
    { id: 'jab3', range: 2.1, windup: .2, active: .1, recover: .36, dmg: 7, stamina: 12, chain: 'jab4', anim: 'slash1', lunge: 1 },
    { id: 'jab4', range: 2.3, windup: .36, active: .1, recover: .6, dmg: 12, stamina: 16, anim: 'spin', lunge: 1.4 },
    { id: 'rollcatch', type: 'run', range: 2.3, min: 2.6, windup: .3, active: .12, recover: .42, dmg: 9, stamina: 15, anim: 'running', lunge: 5, chain: 'jab2', w: .9 },
    { id: 'parachute', type: 'jump', range: 2.4, min: 3.2, windup: .66, active: .14, recover: .7, dmg: 15, stamina: 24, anim: 'jump', lunge: 7, iframes: [.12, .5], cd: 6, w: .8 },
    { id: 'again', w: 0, when: () => 0, stamina: 0, windup: .1, recover: .1, *run(G, e, AI) { yield* again(G, e, AI); } },
  ],

  start(G, e) { e.k = { cups: 0, caf: 1, umb: 'broken', tray: false, nBal: LIVES, deaths: 0, dying: 0, over: 0, crash: 0, panic: 0 }; mem(G); G.bus.emit('rare', { id: 'kevin_again' }); },
  // one blow, one balloon. A touch is as good as a hammer: only the number of DIFFERENT mistakes counts
  onHurt(G, e, dmg, o = {}) {
    const K = e.k; if (!K) return; if (K.dying || o.dot) return 'negate';
    K.deaths++; const V = e.rig.kevin; if (V && V.balloons) V.balloons.pop(); K.nBal = Math.max(0, K.nBal - 1);
    const id = o.atk?.id || o.atk || o.id; if (id) { const m = e.memory && e.memory[id]; if (m) m.n += 7; }              // seen it, felt it, knows it
    G.bus.emit('kevin', { what: 'life', left: LIVES - K.deaths, atk: id, emp: e });
    if (K.deaths < LIVES) K.next = 1; return 10;
  },
  update(G, e, dt) { const K = e.k; if (K.dying) { e.inv = Math.max(e.inv, .1); if (e.state !== 'script') { K.dying = 0; e.noMove = false; e.ghost = false; e.root.visible = true; } } },
  end(G, e) { kevin.end(G, e); },
  *brain(G, e, AI) {
    const K = e.k;
    if (!K.hello) { K.hello = 1; e.play?.('bow', 1.1); yield* AI.wait(.7); return; }
    if (K.next) { yield* AI.move('again'); if (!K.next) yield* AI.approach(5, { sprint: true, max: 2 }); return; }
    if (AI.opening() > .15) { yield* AI.punish(AI.rnd() < .12 ? 1 : 0); return; }
    // he doesn't wait for you to make a mistake, he goes and gets one
    if (!G.boss.cur && AI.rnd() < .5 && e.st > 40) { const g = AI.gap(); if (g > 3.4 && g < 9 && AI.rnd() < .6) { yield* AI.move(AI.rnd() < .5 ? 'rollcatch' : 'parachute'); return; } if (yield* AI.approach(1.2, { max: 1, bend: .5 })) { yield* AI.combo(2 + Math.floor(AI.rnd() * 3), 'jab'); const a = AI.rnd() * 6.28; if (AI.rnd() < .6) yield* AI.dodge(Math.sin(a), Math.cos(a)); } return; }
    yield* AI.default();
  },

  lines: {
    enter: ['Attempt four hundred and twelve.', 'I do not need the onboarding anymore.', 'No armor. No healing. No benefits.'],
    again: ['Again.', 'Okay. That one I know now.', 'Good. New data.', 'Almost. Again.'],
    land: ['That opening is exactly one second long.', 'Frame perfect.'],
    dodge: ['I have dodged that in my sleep.', 'Too early? No. Exactly on time.'],
    taunt: ['You always do that one third.', 'Chat says you hold it when you are scared.', 'I used to bring you coffee.'],
    lowhp: ['Last balloon. Nobody breathe.'],
    phase2: ['Oh good. The fun part.'],
    die: ['Good fight. Again next week?', 'So close. I am so putting this on my resume.'],
    win: ['First try.', 'Hi team. We are bringing the coffee order back in house.'],
  },
};
