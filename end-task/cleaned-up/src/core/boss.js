// THE BOSS CONTROLLER (s13). Pure logic: no three, no DOM, so the headless sim can run it too.
// Chair physics (phase 1), serpent physics (phase 2), attack slots + chains + staleness + synergy, hurt / poise / stagger / half health.
// Visual code reads: b.pos b.yaw b.vel b.seatYaw b.baseYaw b.roll b.tilt{x,z} b.seatH b.kick{side,t,power} b.dizzy b.spinRate b.trail b.rear b.state b.atk b.flinch
import { runAttack } from './attack.js';
import { P1_MOVES, P2_MOVES } from './bossmoves.js';

export const TUNE = {
  hp: 1000,
  poise: 100, poiseRegen: 10, poiseDelay: 2, staggerT: 1.8, crit: 60,      // notes/DESIGN.md: composure
  half: 0.5,
  // chair
  maxV: 4.0, kick: 2.3, kickEvery: 0.5, drive: 3.8, grip: 3.6, coast: 1.15, coastLin: 0.42, brake: 10.5,
  turn: 2.3,
  // serpent
  v2: 7.4, acc2: 13, steer2: 3.3, drag2: 2.4, turn2: 3.4,
  // chains: up to 3 attacks flow into each other, then he is winded = the opening everybody waits for
  // S4: combos have a price. Every link adds its weight; at the end of a chain he is winded for windBase + windK * load seconds.
  // And the next one only flows in after gate * weight seconds of recovery, never at the very moment the last blow lands.
  chainMax: 3, chainMax2: 4, weight: { light: 0.35, range: 0.8, heavy: 1, room: 1.5, ult: 1.5 }, windBase: 0.6, windK: 0.55, gate: 0.4,
  buffer: 0.55,
};
export const ALIAS = { swing: 'light', slam: 'heavy', soft: 'range', software: 'range', grab: 'room', wreck: 'room', light: 'light', heavy: 'heavy', range: 'range', room: 'room', ult: 'ult', ultimate: 'ult', special: 'ult' };
export const DIRS = { neutral: 'n', forward: 'f', back: 'b', side: 's', n: 'n', f: 'f', b: 'b', s: 's', l: 's', r: 's', left: 's', right: 's' };
const ACTIONS = ['light', 'heavy', 'range', 'room', 'ult'], MOVES = ['kick', 'spin', 'taunt'];

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const toward = (a, b, d) => { const k = wrap(b - a); return a + clamp(k, -d, d); };
const ap = (v, to, d) => v < to ? Math.min(to, v + d) : Math.max(to, v - d);

export function createBoss(G) {
  const V3 = G.THREE ? G.THREE.Vector3 : class { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } multiplyScalar(k) { this.x *= k; this.y *= k; this.z *= k; return this; } };
  const b = {
    isBoss: true, name: 'WILL PORTCULLIS', title: 'Lord of Panes',
    pos: new V3(0, 0, -4.5), vel: new V3(), yaw: 0, radius: 0.95, yawRate: 0,
    hp: TUNE.hp, maxHp: TUNE.hp, phase: 1, state: 'idle', stateT: 0,
    poise: TUNE.poise, maxPoise: TUNE.poise, poiseT: 0,
    atk: null, A: null, canPhase2: true, rig: null, root: null, focus: 1, press: null, heldX: 0, lock: 0, dmgMul: 1,
    // for the bodies
    seatYaw: 0, seatV: 0, baseYaw: 0, roll: 0, tilt: { x: 0, z: 0, vx: 0, vz: 0 }, seatH: 0, seatHV: 0,
    kick: { side: 1, t: 9, power: 0, x: 0, z: 1 }, dizzy: 0, spinRate: 0, flinch: 0, flinchDir: 0, skid: 0,
    trail: [], rear: 1, heading: 0, minimized: 0, coil: 0,
    // fighting
    cds: {}, lastUse: {}, stale: {}, recent: [], chain: 0, chainT: 0, load: 0, recT: 0, synergy: 0, power: 1, moveMul: 1, trackRate: null,
    armor: 1, invuln: 0, deflect: false, lastHurt: -9, lastHit: -9, denied: null, queue: null, index: {},
    stats: { used: {}, hits: 0, misses: 0, taken: 0, dealt: 0, staggers: 0 },
  };
  const emit = (n, d) => G.bus && G.bus.emit(n, d);

  // ───────────────────────────── attacks: which one does button × direction mean right now
  const allAtk = () => Array.isArray(G.attacks) ? G.attacks : G.attacks ? [...(G.attacks[1] || []), ...(G.attacks[2] || [])] : [];   // game.js: {1:[…], 2:[…]}
  b.reindex = () => {
    b.index = { 1: {}, 2: {} };
    const list = allAtk();
    for (const a of list) {
      if (!a || !a.run) continue;
      const btn = ALIAS[a.btn || a.slot] || 'light', dir = btn === 'ult' ? 'n' : DIRS[a.dir || 'n'] || 'n';
      for (const p of [].concat(a.phase || 1)) ((b.index[p] || (b.index[p] = {}))[btn + dir] || (b.index[p][btn + dir] = [])).push(a);
    }
    b.indexN = list.length;
    // nothing may be unreachable: say which attacks no button can bring out
    for (const p of [1, 2]) { const seen = new Set(); for (const k in b.index[p]) if (/^(light|heavy|range|room)[nfbs]$/.test(k) || k.startsWith('ult')) for (const a of b.index[p][k]) seen.add(a.id); for (const a of list) if ([].concat(a.phase || 1).includes(p) && !seen.has(a.id)) console.warn('[boss] no button reaches', a.id, a.btn, a.dir); }
    return b.index;
  };
  b.slot = (btn, dir) => {
    if (allAtk().length !== b.indexN) b.reindex();
    btn = ALIAS[btn] || btn; dir = btn === 'ult' ? 'n' : DIRS[dir] || dir || 'n';
    const ix = b.index[b.phase] || {};
    return ix[btn + dir] || [];
  };
  // the one that comes out if you press now (the HUD shows exactly this)
  b.pick = (btn, dir) => {
    const seen = new Set();
    for (const d of [dir, 'n', 'f', 's', 'b']) {
      if (seen.has(d)) continue; seen.add(d);
      const l = b.slot(btn, d); if (!l.length) continue;
      const ready = l.filter(a => b.cdLeft(a) <= 0 && !b.isBanned(a) && (!a.when || a.when(G, b)));
      if (ready.length) return ready.sort((x, y) => (b.lastUse[x.id] ?? -1) - (b.lastUse[y.id] ?? -1))[0];
      if (d === dir) continue;           // this slot is cooling down: the button still does something
    }
    return null;
  };
  b.peek = (btn, dir) => b.pick(btn, dir) || b.slot(btn, dir)[0] || b.slot(btn, 'n')[0] || null;
  b.cdLeft = a => Math.max(0, (b.cds[a.id] || 0) - G.t);
  b.isBanned = a => !!(G.banned && G.banned[a.id] > G.t);           // LEGAL has served an injunction
  b.find = id => allAtk().find(a => a.id === id) || [...P1_MOVES, ...P2_MOVES].find(a => a.id === id);

  b.free = () => b.state === 'idle';
  b.recovering = () => !!(b.atk && b.A && b.A.recovering);      // last strike has landed, nothing pending: this is the opening
  b.winding = () => !!(b.atk && b.A && b.A.windup);
  b.open = () => b.state === 'stagger' || b.state === 'winded' || b.recovering();

  b.tryAttack = (btn, dir = 'n', opt) => {
    btn = ALIAS[btn] || btn;
    if (btn === 'ult' && b.synergy < 1 && !G.practice) { b.denied = { btn, dir, t: G.t }; emit('denied', { btn, why: 'synergy' }); return false; }
    const forced = G.practice && G.practice.atk && b.find(G.practice.atk), a = forced && [].concat(forced.phase).includes(b.phase) ? forced : b.pick(btn, dir);
    if (!a) { const w = b.peek(btn, dir); b.denied = { btn, dir, t: G.t }; emit('denied', { btn, dir, why: w && b.isBanned(w) ? 'banned' : 'cooldown', atk: w }); return false; }
    return b.startAttack(a, opt);
  };
  b.startAttack = (a, opt = {}) => {
    if (typeof a === 'string') a = b.find(a);
    if (!a) return false;
    if (b.atk) b.clear();                                       // the runner lets what is already falling fall
    if (a.btn === 'ult') b.synergy = 0;
    // using the same thing over and over: weaker and slower to come back. The room has seen it.
    const st = b.stale[a.id] || 0;
    b.dmgMul = b.power * (1 - 0.4 * st);
    if (!a.internal) {
      b.stale[a.id] = Math.min(1, st + 0.34);
      for (const k in b.stale) if (k !== a.id) b.stale[k] = Math.max(0, b.stale[k] - 0.12);
      b.recent.push(a.id); if (b.recent.length > 6) b.recent.shift();
      b.stats.used[a.id] = (b.stats.used[a.id] || 0) + 1;
      b.chain++; b.chainT = 0; b.load = (b.chain === 1 ? 0 : b.load) + b.weight(a);
    }
    b.recT = 0;
    b.cds[a.id] = G.t + (a.cd ?? 3) * (1 + 0.6 * st);
    b.lastUse[a.id] = G.t;
    b.atk = a; b.moveMul = a.move ?? 0.3; b.trackRate = null;
    b.set('attack');
    const press = opt.press || null; b.press = press;
    b.A = runAttack(G, b, a, { ...opt, press, btn: b.holdAct || a.btn, hold: press && press.holding ? () => press.holding() : undefined, dmgMul: b.dmgMul, chain: b.chain, combo: b.chain - 1 });
    b.power = 1;
    if (!b.A) { b.clear(); b.set('idle'); return false; }
    return true;
  };
  b.setMove = v => { b.moveMul = v; };                          // how much he can still roll while this attack runs
  b.clear = () => { b.atk = null; b.A = null; b.press = null; b.moveMul = 1; b.trackRate = null; b.armor = 1; b.deflect = false; b.spinRate = 0; b.minimized = 0; b.coil = 0; };
  b.stopAttack = why => { const A = b.A; b.clear(); if (A && A.stop && !A.done) A.stop(why); };
  // the blow that never comes: cheap, but not free
  b.feint = (why = 'feint') => {
    const a = b.atk; if (!a) return false;
    emit('feint', { id: a.id, atk: a, why });
    b.cds[a.id] = G.t + (b.cds[a.id] - G.t) * 0.3; if (!a.internal) { b.chain = Math.max(0, b.chain - 1); b.stale[a.id] = Math.max(0, (b.stale[a.id] || 0) - 0.34); }
    b.stopAttack('feint'); b.set('idle'); b.lock = 0.22;
    const w = b.wish(); if (w.l > 0.2) b.push(Math.atan2(w.x, w.z), 2.2);          // a feint is also a small step
    return true;
  };
  b.endAttack = a => {                                  // the generator ran out by itself
    b.stopAttack('end');
    const t = a && !a.internal && b.chain >= 2 ? TUNE.windBase + TUNE.windK * b.load : 0;
    if (t > 0) { b.set('winded'); b.windT = t; emit('winded', { t, chain: b.chain }); }
    else b.set('idle');
  };
  b.weight = a => TUNE.weight[ALIAS[a.btn || a.slot]] ?? 0.8;
  b.set = s => { if (b.state !== s) { const from = b.state; b.state = s; b.stateT = 0; emit('bossState', { to: s, from }); } };

  // the attack code tells us what landed
  b.onHit = (dmg, atk) => {
    b.stats.hits++; b.stats.dealt += dmg; b.lastHit = G.t; if (dmg >= 12) b.focus = Math.min(3, b.focus + 1); if (dmg >= 30) b.poise = Math.min(b.maxPoise, b.poise + 25);
    const fresh = atk && !b.recent.slice(0, -1).slice(-4).includes(atk.id);
    if (atk && atk.btn !== 'ult') b.synergy = Math.min(1, b.synergy + (atk.internal ? 0.03 : fresh ? 0.2 : 0.06));
  };

  // ───────────────────────────── being hit
  b.hurt = (h = {}) => {
    if (b.state === 'dead' || b.state === 'transform' || b.state === 'scene' || b.invuln > 0) return 0;
    let dmg = (h.dmg || 0) * b.armor;
    const crit = b.state === 'stagger' && b.critLeft > 0;
    if (crit) { b.critLeft--; dmg = Math.max(dmg, b.critDmg); } else if (b.state === 'stagger') dmg *= 1.2;
    dmg = Math.max(0, Math.round(dmg * 10) / 10);
    const god = G.god || G.practice;
    b.hp -= dmg; b.lastHurt = G.t; b.stats.taken += dmg;
    b.synergy = Math.min(1, b.synergy + 0.025);
    b.flinch = Math.min(1, 0.35 + dmg / 60);
    const from = h.emp || G.emp;
    b.flinchDir = from ? Math.atan2(from.pos.x - b.pos.x, from.pos.z - b.pos.z) - b.yaw : 0;
    b.seatHV -= Math.min(1.6, 0.5 + dmg / 25);          // every blow lets a bit of gas out of the chair
    if (from) { const dx = b.pos.x - from.pos.x, dz = b.pos.z - from.pos.z, l = Math.hypot(dx, dz) || 1, k = Math.min(1.4, dmg / 26); b.vel.x += dx / l * k; b.vel.z += dz / l * k; }
    b.poiseT = 0;
    const pd = (h.poise ?? h.move?.poise ?? (dmg <= 15 ? 7 : dmg <= 27 ? 18 : 30)) * b.armor;     // blows never interrupt him, they shake his composure
    if (b.state !== 'stagger') b.poise -= pd;
    emit('bossHurt', { dmg, move: h.move, emp: from, hp: b.hp, crit });
    if (god && b.hp < b.maxHp * 0.12) b.hp = b.maxHp * (b.phase === 1 ? 1 : TUNE.half);
    if (b.phase === 1 && b.canPhase2 && b.hp <= b.maxHp * TUNE.half && !G.noPhase2 && !(G.practice && G.practice.stay1)) return b.goHalf(), dmg;   // practice, 'stay in the first form': game.js plays no change, so he mustn't wait for one
    if (b.hp <= 0) { b.hp = 0; b.die(from, h.move); return dmg; }
    if (b.poise <= 0 && b.state !== 'stagger') b.stagger(TUNE.staggerT);
    return dmg;
  };
  b.stagger = (t = TUNE.staggerT, o = {}) => {
    if (b.state === 'dead' || b.state === 'transform') return;
    b.stopAttack('stagger'); b.queue = null; b.chain = 0;
    b.poise = b.maxPoise; b.set('stagger'); b.staggerT = t; b.critLeft = 1; b.critDmg = o.parried ? 40 : TUNE.crit; b.stats.staggers++;
    b.spinKick = (Math.random() < 0.5 ? -1 : 1) * 9;     // the chair whirls round when the balance goes
    emit('stagger', { t, parried: !!o.parried });
  };
  b.goHalf = () => {
    if (b.phase !== 1 || b.state === 'transform' || b.state === 'dead') return;
    b.hp = Math.max(b.hp, b.maxHp * TUNE.half); b.stopAttack('half'); b.queue = null; b.chain = 0;
    b.vel.x = b.vel.z = 0; b.set('transform');                    // game.js sees hp <= half, plays the scene and calls setPhase(2)
  };
  b.forceHalf = () => { if (b.phase === 1) { b.hp = Math.min(b.hp, b.maxHp * TUNE.half); b.goHalf(); } };
  b.setPhase = n => {
    b.stopAttack('phase'); b.phase = n; b.chain = 0; b.queue = null; b.cds = {}; b.stale = {}; b.recent = [];
    b.poise = b.maxPoise = n === 2 ? TUNE.poise * 1.5 : TUNE.poise;
    b.radius = n === 2 ? 1.15 : 0.95; b.dizzy = 0; b.spinRate = 0; b.spinKick = 0; b.heading = b.yaw; b.rear = 1; b.minimized = 0; b.coil = 0;
    b.trail.length = 0; for (let i = 0; i < 48; i++) b.trail.push({ x: b.pos.x - Math.sin(b.yaw) * i * 0.2, z: b.pos.z - Math.cos(b.yaw) * i * 0.2 });
    b.invuln = 0.6; b.set('idle');
  };
  b.die = (emp, move) => { b.stopAttack('dead'); b.queue = null; b.set('dead'); b.killer = emp; b.killMove = move; };
  // every new employee: full health, first form, like a boss at every new try
  b.reset = (o = {}) => {
    if (typeof o === 'number') o = { phase: o };
    if (!o.pos) o.pos = { x: 0, z: -4.5 }; if (o.yaw == null) o.yaw = 0;
    b.stopAttack('reset');
    Object.assign(b, { hp: b.maxHp, phase: 1, poise: TUNE.poise, maxPoise: TUNE.poise, chain: 0, chainT: 9, queue: null, cds: {}, stale: {}, recent: [], synergy: o.keepSynergy ? b.synergy : 0,
      power: 1, dizzy: 0, spinRate: 0, spinKick: 0, invuln: 0, flinch: 0, seatH: 0, seatHV: 0, radius: 0.95, minimized: 0, coil: 0, rear: 1, armor: 1, lastHurt: -9, focus: 1, lock: 0, freeRoll: 0, dmgMul: 1, skid: 0 });
    b.stats = { used: {}, hits: 0, misses: 0, taken: 0, dealt: 0, staggers: 0 };
    if (o.pos) { b.pos.x = o.pos.x; b.pos.z = o.pos.z; b.vel.x = b.vel.z = 0; }
    if (o.yaw != null) b.yaw = b.seatYaw = b.heading = o.yaw;
    b.canPhase2 = o.phase2 !== false; b.trail.length = 0;
    b.set('idle'); if (o.phase === 2) { b.setPhase(2); b.hp = b.maxHp * TUNE.half; }
  };

  // ───────────────────────────── helpers for attacks
  b.forward = (y = b.yaw) => ({ x: Math.sin(y), z: Math.cos(y) });
  b.yawTo = p => p ? Math.atan2(p.x - b.pos.x, p.z - b.pos.z) : b.yaw;
  b.push = (yaw, v) => { b.vel.x += Math.sin(yaw) * v; b.vel.z += Math.cos(yaw) * v; };
  b.setVel = (yaw, v) => { b.vel.x = Math.sin(yaw) * v; b.vel.z = Math.cos(yaw) * v; };
  b.speed = () => Math.hypot(b.vel.x, b.vel.z);
  // the stick, turned into the world. Locked on: forward = to the target
  b.wish = () => {
    const I = G.bossInput || G.input, m = (I && !I.blocked && I.move) || { x: 0, y: 0 }; const l = Math.hypot(m.x, m.y);
    if (l < 0.14 || G.state !== 'fight') return { x: 0, z: 0, l: 0 };
    const cy = G.camYaw ?? (G.emp ? b.yawTo(G.emp.pos) : b.yaw), s = Math.sin(cy), c = Math.cos(cy), k = Math.min(1, l) / l;
    return { x: (s * m.y - c * m.x) * k, z: (c * m.y + s * m.x) * k, l: Math.min(1, l) };
  };

  // ───────────────────────────── the frame
  b.update = dt => {
    if (!(dt > 0)) return;
    b.stateT += dt; b.chainT += dt; b.invuln = Math.max(0, b.invuln - dt); b.flinch = Math.max(0, b.flinch - dt * 3.2); b.kick.t += dt; b.skid = Math.max(0, b.skid - dt * 3);
    b.dizzy = Math.max(0, b.dizzy - dt * 0.55);
    if ((b.poiseT += dt) > TUNE.poiseDelay && b.poise < b.maxPoise) b.poise = Math.min(b.maxPoise, b.poise + TUNE.poiseRegen * dt);
    for (const k in b.stale) if (b.stale[k] > 0) b.stale[k] = Math.max(0, b.stale[k] - dt * 0.035);
    if (b.chainT > 1.4 && !b.atk && b.state !== 'winded') b.chain = 0;

    const fighting = G.state === 'fight';
    b.lock = Math.max(0, b.lock - dt);
    if (fighting) input();
    if (b.state === 'stagger' && b.stateT > b.staggerT) { b.set('idle'); emit('recovered', {}); }
    if (b.state === 'winded' && b.stateT > b.windT) { b.chain = 0; b.set('idle'); }

    // the attack drives itself, then says goodbye
    if (b.atk && b.recovering()) b.recT += dt;
    if (b.A) { const A = b.A, a = b.atk; if (A.update) A.update(dt); if (b.A === A && A.done) b.endAttack(a); }

    const w = (b.state === 'idle' || b.state === 'attack' || b.state === 'winded') ? b.wish() : { x: 0, z: 0, l: 0 };
    const mul = b.state === 'attack' ? b.moveMul : b.state === 'winded' ? 0.25 : 1;
    if (b.phase === 2) serpent(dt, w, mul); else chair(dt, w, mul);
    b.pos.x += b.vel.x * dt; b.pos.z += b.vel.z * dt;
    walls(dt);
    turn(dt);
    body(dt, w);
  };

  function input() {
    const I = G.bossInput || G.input; if (!I || !I.take) return;
    if (b.state === 'dead' || b.state === 'transform' || b.state === 'scene' || b.state === 'stagger') { b.queue = null; return; }
    const wind = b.winding();
    // a held windup can be let go of (feint), or turned into something else (costs one focus)
    if (wind && !b.atk.internal && I.take('feint')) { b.feint(); return; }
    let p = null, act = null;
    for (const a of ACTIONS) if ((p = I.take(a))) { act = a; break; }
    if (!p) for (const a of MOVES) if ((p = I.take(a))) { act = a; break; }
    if (p) b.queue = { act, btn: act, move: MOVES.includes(act), dir: (p && p.dir) || I.dir || 'n', side: (p && p.side) || I.side || 1, press: typeof p === 'object' ? p : { holding: () => !!(I.down || I.held)(act), held: () => I.heldFor?.(act) || 0 }, t: G.t };
    const q = b.queue; if (!q) return;
    if (G.t - q.t > TUNE.buffer && !q.press.holding()) { b.queue = null; return; }
    if (b.lock > 0) return;
    let opt = { press: q.press, side: q.side };
    if (b.state === 'attack') {
      const max = b.phase === 2 ? TUNE.chainMax2 : TUNE.chainMax;
      if (wind && !b.atk.internal && !q.move && b.A.held > 0.08 && b.focus >= 1 && q.act !== b.holdAct) { b.focus--; b.feint('switch'); b.lock = 0; opt.windupMul = 0.8; }
      else if (b.atk.internal) { if (b.atk.cancel === false || b.A.t < (b.atk.cancelAt ?? 0.25)) return; }
      else {                                                    // flows on a moment after the last strike has landed
        const w = b.weight(b.atk);
        if (!b.recovering() || b.chain >= max || b.recT < TUNE.gate * w) return;
        if (b.chain === 1 && w >= 1 && b.A.A && !b.A.A.hits) return;                          // a big one that missed: he pays the whole bill
      }
    } else if (b.state !== 'idle') return;
    b.queue = null; b.holdAct = q.act; b.side = q.side;
    if (q.move) { const m = (b.phase === 2 ? P2_MOVES : P1_MOVES).find(x => x.slot === q.act); if (m && b.cdLeft(m) <= 0) { if (b.atk && !b.atk.internal) { b.chain++; b.chainT = 0; } b.startAttack(m, opt); } return; }
    b.tryAttack(q.act, q.dir, opt);
  }

  // PHASE 1. A man on five plastic wheels: he shoves himself along with his feet, coasts, drifts, and needs his heels to stop.
  function chair(dt, w, mul) {
    const v = b.vel, sp = Math.hypot(v.x, v.z), max = TUNE.maxV * mul * (1 - 0.35 * b.dizzy);
    if (b.freeRoll > 0) { b.freeRoll -= dt; }                // an attack has thrown the chair: physics keeps its hands off
    if (w.l > 0 && mul > 0.02) {
      const along = v.x * w.x / w.l + v.z * w.z / w.l;
      if (along < -0.6) {                                     // heels down
        const k = Math.max(0, 1 - TUNE.brake * dt / Math.max(sp, 0.01)); v.x *= k; v.z *= k;
        if (sp > 2.2) { b.skid = 1; if (!b.skidding) { b.skidding = true; emit('skid', { pos: b.pos, speed: sp }); } }
      } else b.skidding = false;
      if (b.kick.t > TUNE.kickEvery / Math.max(0.5, mul) || (sp < 0.5 && b.kick.t > 0.22)) {
        const first = sp < 1, p = TUNE.kick * (first ? 1.2 : 1) * w.l * clamp(1.15 - Math.max(0, along) / Math.max(max, 0.1), 0, 1) * Math.min(1, mul + 0.15);
        if (p > 0.12) { v.x += w.x / w.l * p; v.z += w.z / w.l * p; b.kick.side *= -1; b.kick.t = 0; b.kick.power = p / TUNE.kick; b.kick.x = w.x; b.kick.z = w.z; emit('kick', { side: b.kick.side, power: b.kick.power, pos: b.pos }); }
      }
      if (along < max) { v.x += w.x * TUNE.drive * mul * dt; v.z += w.z * TUNE.drive * mul * dt; }
      // casters: the direction follows slowly, that's the drift
      const s2 = Math.hypot(v.x, v.z);
      if (s2 > 0.3 && along > -0.6) {
        const cur = Math.atan2(v.x, v.z), want = Math.atan2(w.x, w.z), n = toward(cur, want, TUNE.grip * dt * (1.25 - 0.4 * Math.min(1, s2 / TUNE.maxV)));
        v.x = Math.sin(n) * s2; v.z = Math.cos(n) * s2;
      }
      const s3 = Math.hypot(v.x, v.z); if (s3 > max && !(b.freeRoll > 0)) { const k = Math.max(max / s3, 1 - 3.2 * dt); v.x *= k; v.z *= k; }
    } else {
      b.skidding = false;
      const s = Math.hypot(v.x, v.z); if (s > 0 && !(b.freeRoll > 0)) { const drag = (TUNE.coast + (b.state === 'attack' ? 2.2 : 0) + TUNE.coastLin * s * (b.state === 'attack' ? 2.5 : 1.6)) * dt, k = Math.max(0, 1 - drag / s); v.x *= k; v.z *= k; }
    }
  }

  // PHASE 2. Four hundred kilos of chrome wire: no strafing, it goes where the head points and the body follows in waves.
  function serpent(dt, w, mul) {
    const v = b.vel;
    if (b.freeRoll > 0) { b.freeRoll -= dt; return; }
    if (w.l > 0 && mul > 0.02) {
      const want = Math.atan2(w.x, w.z), sp = Math.hypot(v.x, v.z);
      if (sp < 0.8) b.heading = toward(b.heading, want, 9 * dt); else b.heading = toward(b.heading, want, TUNE.steer2 * dt * (1.5 - 0.5 * Math.min(1, sp / TUNE.v2)));
      const off = Math.abs(wrap(want - b.heading)), go = TUNE.v2 * mul * w.l * (1 - 0.6 * clamp(off / 2.2, 0, 1)), ns = ap(sp, go, TUNE.acc2 * dt);
      b.slitherT = (b.slitherT || 0) + ns * dt;
      const sway = Math.sin(b.slitherT * 1.5) * 0.28 * Math.min(1, ns / 4);
      v.x = Math.sin(b.heading + sway) * ns; v.z = Math.cos(b.heading + sway) * ns;
      b.rear = ap(b.rear, 1 - 0.75 * Math.min(1, ns / TUNE.v2), dt * 2.6);
    } else {
      const s = Math.hypot(v.x, v.z), k = Math.max(0, 1 - (1.5 + TUNE.drag2 * s) * dt / Math.max(s, 0.01)); v.x *= k; v.z *= k;
      b.rear = ap(b.rear, 1, dt * 1.9); if (s < 0.5) b.heading = toward(b.heading, b.yaw, 1.6 * dt);
    }
  }

  function walls() {
    const ar = G.arena || { hx: 18, hz: 13 }, r = b.radius, v = b.vel, sp = Math.hypot(v.x, v.z); let hit = null;
    if (Math.abs(b.pos.x) > ar.hx - r) { hit = { x: Math.sign(b.pos.x), z: 0 }; b.pos.x = hit.x * (ar.hx - r); if (v.x * hit.x > 0) v.x *= -0.38; }
    if (Math.abs(b.pos.z) > ar.hz - r) { hit = { x: 0, z: Math.sign(b.pos.z) }; b.pos.z = hit.z * (ar.hz - r); if (v.z * hit.z > 0) v.z *= -0.38; }
    if (hit && sp > 3 && !(G.t - (b.crashT ?? -9) < 0.5)) { b.crashT = G.t; emit('crash', { pos: { ...b.pos }, n: hit, speed: sp }); if (G.shake) G.shake(Math.min(0.5, sp * 0.05), 0.25); b.tilt.vx += 2; }
    // furniture: a slow chair bumps into it, a fast one goes through it
    if (ar.collide) { const c = ar.collide(b.pos, r, b); if (c && c.broke) { v.x *= 0.72; v.z *= 0.72; } }
  }

  function turn(dt) {
    b.spinKick = (b.spinKick || 0) * Math.exp(-dt * 2.1);
    const run = G.combat && G.combat.run, RA = run && b.atk ? run.A : null;
    b.spinRate = RA && RA._spin || 0;
    // an attack that says nothing about turning still follows a little until the first blow falls
    let rate = b.state === 'attack' ? (RA && (RA._track || RA.strikes || RA._spin) ? 0 : b.trackRate ?? 1) : b.state === 'stagger' || b.state === 'dead' || b.state === 'transform' || b.state === 'scene' ? 0 : b.state === 'winded' ? 0.8 : b.phase === 2 ? TUNE.turn2 : TUNE.turn;
    rate *= 1 - 0.6 * b.dizzy;
    const o = b.yaw;
    if (b.state === 'stagger' && b.phase === 1) b.yaw += b.spinKick * dt;
    else if (G.emp && rate > 0 && G.emp.state !== 'dead') { const off = Math.abs(wrap(b.yawTo(G.emp.pos) - b.yaw)); b.yaw = toward(b.yaw, b.yawTo(G.emp.pos), rate * dt * (off > 1.7 ? 1.35 : 1)); }
    b.yaw = wrap(b.yaw); b.yawV = b.yawRate = wrap(b.yaw - (b.pyaw ?? o)) / dt; b.pyaw = b.yaw;
  }

  // everything the eye reads as weight
  function body(dt, w) {
    const h = Math.min(dt, 1 / 30);
    // the seat swivels after the man, and past him
    const e = wrap(b.yaw - b.seatYaw); b.seatV += (e * 120 - b.seatV * 13) * h; b.seatYaw = wrap(b.seatYaw + b.seatV * h); if (b.spinRate) { b.seatYaw = b.yaw; b.seatV = b.spinRate; }
    const sp = Math.hypot(b.vel.x, b.vel.z); b.roll += sp * dt;
    if (sp > 0.4) b.baseYaw = toward(b.baseYaw, Math.atan2(b.vel.x, b.vel.z), Math.min(1, sp / 3) * 7 * dt); else b.baseYaw += (b.yawV || 0) * dt * 0.25;
    // lean against the acceleration
    const ax = (b.vel.x - (b.pvx ?? b.vel.x)) / dt, az = (b.vel.z - (b.pvz ?? b.vel.z)) / dt; b.pvx = b.vel.x; b.pvz = b.vel.z;
    const s = Math.sin(b.yaw), c = Math.cos(b.yaw), fwd = clamp(ax * s + az * c, -14, 14), side = clamp(ax * c - az * s, -14, 14), T = b.tilt;
    T.vx += ((-fwd * 0.02 - T.x) * 90 - T.vx * 11) * h; T.x += T.vx * h; T.vz += ((side * 0.02 + (b.yawV || 0) * 0.014 - T.z) * 90 - T.vz * 11) * h; T.z += T.vz * h;
    // the gas lift: it sags with his health, and hisses back up for the next one
    const goal = b.phase === 1 ? -0.17 * clamp((1 - b.hp / b.maxHp) / TUNE.half, 0, 1) : 0;
    b.seatHV += ((goal - b.seatH) * 60 - b.seatHV * 9) * h; b.seatH = clamp(b.seatH + b.seatHV * h, -0.34, 0.12);
    if (b.phase === 2) {
      const l = b.trail, p = l[0]; if (!p || Math.hypot(p.x - b.pos.x, p.z - b.pos.z) > 0.2) { l.unshift({ x: b.pos.x, z: b.pos.z }); if (l.length > 48) l.pop(); }
    }
    b.wishL = w.l;
  }
  b.TUNE = TUNE;
  Object.defineProperty(b, 'cur', { get: () => b.atk });
  if (G.bus) {
    G.bus.on('hit', h => { if (!h || h.emp === b) return; b.onHit(h.dmg || 0, h.atk); });
    G.bus.on('miss', () => { b.stats.misses++; });
  }
  return b;
}
export default createBoss;
