// EMPLOYEE = BODY + BRAIN (owner: s51).
// ---------------------------------------------------------------------------------------------------------
// The BRAIN never moves the body. It holds a VIRTUAL PAD and presses buttons like a person on a couch would:
//   e.pad = { mx, mz (-1..1 world direction), sprint, block (held), dodge, light, heavy, special, heal (pressed this tick), move:'id' }
// The BODY executes the pad with one rulebook for everybody: stamina, i-frames, input buffer, recovery lock-outs, rooted healing.
// Set e.human = true and write e.pad yourself and a real person plays the employee.
// The brain knows only what a person could SEE: G.threats and the boss' windup, after its own reaction time, plus its MEMORY of timings.
// It never reads the player's keys.
//
// EMPLOYEE FILE HOOKS (all optional, all get (G, e, ...)):
//   start(G,e) · update(G,e,dt) · end(G,e) · onIncoming(G,e,hit)->true swallows the hit · onHurt(G,e,dmg,atk) -> number changes the damage, 'negate'
//   onHit(G,e,move) my blow landed · onDodge(G,e,threat) · onHeal(G,e) -> true: I do my own healing · onHealed(G,e) · onExhausted(G,e) · onThreat(G,e,th)
//   onBossAttack(G,e,atk) · onPhase2(G,e) · onDeath(G,e)
// MOVES: { id, type:'light|heavy|run|jump|special', range (reach from the boss' surface), min, windup, active, recover, dmg, stamina, chain:'nextId',
//          anim, lunge (metres), arc (radians, default 1.6), kb, iframes:[from,to], armor:true, hits:n, w (weight), cd, when(G,e,ctx)->0..1,
//          proj:{speed,r,dmg,…} or fire(G,e,move) at the active frame, *run(G,e,AI) = the move is your own generator }
// *brain(G,e,AI): your own play style as a generator; the reflexes (seeing and dodging) keep running underneath unless e.noReflex = true.
//   yield* AI.approach(dist,{sprint}) · AI.retreat(dist) · AI.strafe(sec,dir) · AI.combo(n) · AI.move(id) · AI.dodge(dx,dz) · AI.heal() · AI.wait(sec)
//   AI.block(sec) · AI.punish() · AI.default() (one decision of the shared brain). Each returns false when it was interrupted by danger or a hit.
//   AI.opening() seconds the boss stays open as far as this person can tell (0 = not open) · AI.dist() · AI.danger() · AI.say(kind)
// LIVE FIELDS: e.pos e.vel e.yaw e.hp e.maxHp e.st e.maxSt e.heals e.inv e.state e.skill e.tilt (0..1 panic) e.speedMul e.buff
// ---------------------------------------------------------------------------------------------------------
import * as THREE from 'three';
import { contains, } from './combat.js';
import { createMemory } from './memory.js';
const rigMod = await import('./rig.js').catch(e => (console.warn('rig', e), null));
let AnimMod = null; import('../emp/anim.js').then(m => AnimMod = m).catch(() => {});

export const BODY = {
  r: .38, walk: 2.7, run: 6.3, sprint: 9.0, accel: 48,
  roll: { cost: 23, dur: .58, inv: .40, dist: 4.7, rec: .13 },
  stRegen: 40, stDelay: .4, exhausted: 1.2,           // empty: this long bent over, no buttons
  heal: { dur: 1.35, at: .92, amount: .5 }, sprintCost: 10, buffer: .25,
  hurt: .42, grace: .5, down: 1.0, wake: .5,
};
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const wrap = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
const hyp = Math.hypot;

// ---- what G.threats look like (combat.js, s10): shape,x,z,yaw,r,r0,angle,len,w,speed,safe,cells · hitAt/endAt/until (G.t) · atk (the attack's def) · kind
const idOf = a => a ? (typeof a === 'string' ? a : a.id) : null;
const hitAt = (th, now) => Math.max(now, th.startAt ?? th.hitAt ?? th.at ?? now);
const inside = (th, x, z, pad) => contains(th, x, z, pad);

export function createEmployee(G, def) {
  const rnd = () => (G.rng ? G.rng() : Math.random());
  const gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += rnd(); return (s - 2) * .87; };   // ~N(0,.5)
  const sk = Object.assign({ react: .28, dodge: .6, greed: .4, spacing: 6, aggression: .5, whiff: .12, learn: .3, healAt: .45, healDist: 8, reserve: 28, through: .3 }, def.skill || {});
  // the better they are, the more they wait for the blow instead of rolling at the pose; and whoever has been here for years has seen most of it before
  if (def.skill?.hold == null) sk.hold = clamp(.05 + sk.dodge * .8, 0, .85); if (sk.prior == null) sk.prior = clamp((sk.dodge - .55) * 1.5, 0, .6);
  let rig = null; try { rig = rigMod?.createRig?.(G, { kind: 'human', def }); } catch (err) { console.warn('employee rig', err); }
  if (!rig) rig = { root: new THREE.Group(), j: {}, pose() { }, play() { }, update() { } };
  if (!G.headless || G.forceLook) try { def.look?.(G, rig); } catch (err) { console.warn('look() of', def.id, err); }
  const e = {
    def, id: def.id, name: def.name, isEmployee: true, rig, root: rig.root, skill: sk,
    pos: new THREE.Vector3(0, 0, 8), vel: new THREE.Vector3(), yaw: PI, r: BODY.r,
    hp: def.hp || 100, maxHp: def.hp || 100, st: def.stamina || 100, maxSt: def.stamina || 100, heals: def.heals ?? 2, maxHeals: def.heals ?? 2,
    state: 'free', t: 0, inv: 0, age: 0, tilt: 0, speedMul: def.speed || 1, buff: 1, human: false, dead: false, noReflex: false,
    pad: { mx: 0, mz: 0, sprint: false, block: false, dodge: false, light: false, heavy: false, special: false, heal: false, move: null },
    cur: null, stats: { hits: 0, dodges: 0, rolls: 0, hurt: 0, heals: 0, dealt: 0 }, cds: {}, scale: 1,
  };
  // equip load and endurance: beginners fat-roll and gasp, veterans roll light and breathe. Same buttons, same rules.
  const ROLL = { ...BODY.roll, dur: lerp(.64, .47, sk.dodge), rec: lerp(.22, .03, sk.dodge), inv: lerp(.33, .42, sk.dodge), cost: lerp(24, 15, sk.dodge), dist: lerp(4.1, 4.6, sk.dodge), ...(def.roll || {}) };
  const REGEN = BODY.stRegen * lerp(.8, 1.4, sk.dodge) * (def.stRegen || 1), GASP = lerp(1.25, .5, sk.dodge) * (def.gasp || 1);
  let buf = null, stWait = 0, roll = null, script = null, comboN = 0, anim = null, lastAnim = '', hitBoss = 0, slowMul = 1;
  const moves = (def.moves && def.moves.length ? def.moves : [{ id: 'poke', type: 'light', range: 1.8, windup: .24, active: .1, recover: .3, dmg: 6, stamina: 14, chain: 'poke2', anim: 'slash1', lunge: 1 },
    { id: 'poke2', type: 'chain', range: 1.8, windup: .2, active: .1, recover: .38, dmg: 7, stamina: 15, anim: 'slash2', lunge: .8 }]);
  const byId = Object.fromEntries(moves.map(m => [m.id, m]));
  const chained = new Set(moves.map(m => m.chain).filter(Boolean));
  const hook = (name, ...a) => { const f = def[name]; if (!f) return undefined; try { return f.call(def, G, e, ...a); } catch (err) { if (!e['_' + name]) { e['_' + name] = 1; console.warn(def.id + '.' + name, err); } } };
  const say = (kind, chance = 1) => { const l = def.lines?.[kind]; if (l && l.length && rnd() < chance && G.rt - (e._said || -9) > 2.2) { e._said = G.rt; G.say?.(def.id, l[Math.floor(rnd() * l.length)], { emp: e, kind }); } };
  const bossR = () => G.boss ? (G.boss.radius || G.boss.r || (G.boss.phase === 2 ? 1.7 : 1.35)) : 1.3;
  const B = () => G.boss.pos;
  const dist = () => hyp(B().x - e.pos.x, B().z - e.pos.z);
  const gap = () => Math.max(0, dist() - bossR());
  const toBoss = () => Math.atan2(B().x - e.pos.x, B().z - e.pos.z);

  // ===================================================================== BODY ==========================================
  function playAnim(name, dur, o) {
    lastAnim = name; if (G.headless) return;
    try { if (anim) anim.play(name, { dur, ...o }); else rig.play?.(name, dur, o); } catch (err) { if (!e._an) { e._an = 1; console.warn('anim', name, err); } }
  }
  e.play = playAnim;
  const setState = (s, t = 0) => { e.state = s; e.t = t; };
  function spend(n) { e.st -= n; stWait = BODY.stDelay; if (e.st <= 0) { e.st = 0; e._empty = true; } }
  e.spend = spend;
  function press(what) { buf = { what, t: BODY.buffer }; }

  function startRoll(dx, dz) {
    const R = ROLL; if (e.st < 4) return false;
    const m = hyp(dx, dz); if (m < .1) { const y = toBoss(); dx = -Math.sin(y); dz = -Math.cos(y); } else { dx /= m; dz /= m; }
    spend(R.cost); roll = { dx, dz, R, dodged: false, away: dx * (B().x - e.pos.x) + dz * (B().z - e.pos.z) < 0 };
    e.inv = R.inv; e.dodgeAt = G.t; e.stats.rolls++; setState('roll'); e.yaw = Math.atan2(dx, dz); e.cur = null;
    playAnim(R.anim || 'roll', R.dur, { dx, dz }); G.sfx?.('emp_roll', { pos: e.pos, vol: .5 });
    if (e._empty) exhaustSoon(); return true;
  }
  function exhaustSoon() { e._gasp = true; e._empty = false; }
  function startMove(m) {
    if (!m) return false; if (e.st < Math.min(6, m.stamina || 0)) return false;
    if ((e.cds[m.id] || 0) > G.t) return false; if (m.cd) e.cds[m.id] = G.t + m.cd;
    spend(m.stamina ?? 12); if (e._empty) exhaustSoon();
    e.cur = { m, hit: 0, fired: false, len: m.windup + (m.active || .1) + m.recover }; setState('attack'); hitBoss = 0;
    if (m.run) { script = m.run.call(m, G, e, AI); e.state = 'script'; }
    else playAnim(m.anim || m.id, e.cur.len, { windup: m.windup, active: m.active || .1, recover: m.recover, move: m });
    if (m.say) G.say?.(def.id, m.say, { emp: e }); G.bus?.emit('empMove', { emp: e, move: m });
    return true;
  }
  function pickType(type) {
    const c = moves.filter(m => !chained.has(m.id) && (m.type || 'light') === type && (e.cds[m.id] || 0) <= G.t);
    return c.length ? c[Math.floor(rnd() * c.length)] : null;
  }
  function doBuffered() {
    if (!buf) return false; const w = buf.what, p = e.pad; buf = null;
    if (w === 'dodge') return startRoll(p.mx, p.mz);
    if (w === 'heal') { if (e.heals <= 0) return false; if (hook('onHeal') === true) return true; setState('heal'); e._healed = false; playAnim('heal', BODY.heal.dur); G.bus?.emit('heal', { emp: e }); e.stats.heals++; say('heal', .7); return true; }
    if (w.move) return startMove(byId[w.move]);
    return startMove(pickType(w) || pickType('light') || moves[0]);
  }
  function hitCheck(m, c) {
    const need = (m.hits || 1); if (c.hit >= need) return;
    const reach = (m.range || 2) * e.scale; if (gap() > reach || Math.abs(wrap(toBoss() - e.yaw)) > (m.arc || 1.7) / 2 + .35) return;
    if (need > 1 && c.nextHit > e.t) return; c.hit++; c.nextHit = e.t + (m.active || .1) / need; hitBoss++;
    const dmg = (m.dmg || 6) * e.buff; e.stats.hits++; e.stats.dealt += dmg;
    const o = { emp: e, move: m, pos: new THREE.Vector3(B().x + Math.sin(e.yaw + PI) * bossR(), 1.4, B().z + Math.cos(e.yaw + PI) * bossR()), from: e.pos, heavy: m.type === 'heavy' || m.type === 'jump' || dmg > 12, back: Math.abs(wrap(Math.atan2(e.pos.x - B().x, e.pos.z - B().z) - G.boss.yaw)) > 2.2 };
    try { (G.combat?.hurtBoss || G.boss.hurt)?.call(G.combat?.hurtBoss ? G.combat : G.boss, dmg, o); } catch (err) { if (!e._hb) { e._hb = 1; console.warn('hurtBoss', err); } }
    hook('onHit', m, o); if (rnd() < .12) say('land');
  }
  const accelTo = (vx, vz, dt, a = BODY.accel) => { const dx = vx - e.vel.x, dz = vz - e.vel.z, m = hyp(dx, dz), k = m > a * dt ? a * dt / m : 1; e.vel.x += dx * k; e.vel.z += dz * k; };
  const turnTo = (y, rate, dt) => { e.yaw = wrap(e.yaw + clamp(wrap(y - e.yaw), -rate * dt, rate * dt)); };

  function body(dt) {
    const p = e.pad; if (e.slowUntil > G.t && e.slowMul) slowMul = Math.min(slowMul, e.slowMul); if (e.grabbed && e.state !== 'grabbed') { script = null; e.cur = null; buf = null; setState('grabbed'); e.lock = 0; playAnim('grabbed', 1); } else if (e.state === 'grabbed' && !e.grabbed && !e.lock) { setState('down'); e.lock = .75; e.inv = .5; playAnim('knockdown', .75); } const spd = e.speedMul * slowMul; e.t += dt; e.inv = Math.max(0, e.inv - dt); if (buf && (buf.t -= dt) <= 0) buf = null;
    if (p.dodge) press('dodge'); else if (p.heal) press('heal'); else if (p.move) press({ move: p.move }); else if (p.heavy) press('heavy'); else if (p.special) press('special'); else if (p.light) press('light');
    p.dodge = p.heal = p.heavy = p.light = p.special = false; p.move = null;
    const regen = (k = 1) => { if (G.boss?.state === 'winded' || G.boss?.state === 'stagger') k *= 1.5; if (stWait <= 0) e.st = Math.min(e.maxSt, e.st + REGEN * k * (e.state === 'block' ? .35 : 1) * dt); }; stWait -= dt;
    switch (e.state) {
      case 'free': case 'block': {
        if (e._gasp) { e._gasp = false; setState('exhausted'); playAnim('exhausted', BODY.exhausted * GASP); G.bus?.emit('exhausted', { emp: e }); hook('onExhausted'); say('exhausted', .8); break; }
        if (buf && doBuffered()) break;
        if (p.block !== (e.state === 'block')) setState(p.block ? 'block' : 'free');
        let m = hyp(p.mx, p.mz), v = 0; if (m > 1) { p.mx /= m; p.mz /= m; m = 1; }
        const sprint = p.sprint && m > .5 && e.st > 1 && e.state === 'free';
        if (m > .08) v = (sprint ? BODY.sprint : m > .62 ? BODY.run : BODY.walk) * spd * (e.state === 'block' ? .5 : 1);
        accelTo(m > .08 ? p.mx / m * v : 0, m > .08 ? p.mz / m * v : 0, dt); e.sprinting = sprint;
        if (sprint) { e.st = Math.max(0, e.st - BODY.sprintCost * dt); stWait = Math.max(stWait, .15); turnTo(Math.atan2(p.mx, p.mz), 14, dt); } else { regen(); turnTo(toBoss(), 12, dt); }
        break;
      }
      case 'roll': {
        const R = roll.R, k = clamp(e.t / R.dur, 0, 1), v = R.dist / R.dur * 1.9 * (1 - k * .95) * spd; e.vel.x = roll.dx * v; e.vel.z = roll.dz * v;
        if (k >= 1) { e.vel.x *= .3; e.vel.z *= .3; if (e.t > R.dur + R.rec) { setState('free'); if (buf) doBuffered(); } } break;
      }
      case 'attack': {
        const c = e.cur, m = c.m, A0 = m.windup, A1 = A0 + (m.active || .1);
        if (e.t < A0) { turnTo(toBoss(), 7, dt); }
        if (e.t < A1) { const want = Math.max(0, gap() - (m.range || 2) * .55), v = Math.min((m.lunge || 0) / A1, want / Math.max(.05, A1 - e.t)) * spd; e.vel.x = Math.sin(e.yaw) * v; e.vel.z = Math.cos(e.yaw) * v; } else accelTo(0, 0, dt, 40);
        if (m.iframes && e.t > m.iframes[0] && e.t < m.iframes[1]) e.inv = Math.max(e.inv, .03);
        if (e.t >= A0 && e.t <= A1 + dt) {
          if (!c.fired) { c.fired = true; G.sfx?.(m.sfx || 'emp_swing', { pos: e.pos, vol: .6 }); if (m.fire) { try { m.fire(G, e, m); } catch (err) { console.warn(m.id, err); } } else if (m.proj) fireProj(m); }
          if (!m.proj && !m.fire || m.melee) hitCheck(m, c);
        }
        const canChain = e.t > A1 + .06 && (buf || e._chain > 0);
        if (canChain) {
          if (e._chain > 0 && m.chain && byId[m.chain] && e.st > 3) { e._chain--; comboN++; startMove(byId[m.chain]); break; }
          if (buf?.what === 'dodge' && e.t > A1 + m.recover * lerp(.75, .2, sk.dodge)) { if (doBuffered()) break; }
        }
        if (e.t >= c.len) { e.cur = null; setState('free'); comboN = 0; if (buf) doBuffered(); } break;
      }
      case 'script': {
        let r; try { r = script.next(dt); } catch (err) { console.warn(def.id + ' move', err); r = { done: true }; }
        if (r.done && e.state === 'script') { script = null; e.cur = null; setState('free'); } else if (e.state === 'script') { if (!e._keepVel) accelTo(0, 0, dt, 30); } break;
      }
      case 'heal': { regen(.8);
        accelTo(p.mx * .8, p.mz * .8, dt, 20); turnTo(toBoss(), 5, dt);
        if (!e._healed && e.t > BODY.heal.at) { e._healed = true; e.heals--; e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (def.healAmount || BODY.heal.amount)); e.tilt *= .5; G.fx?.spawn?.('heal', e.pos, { emp: e }); G.sfx?.('emp_heal', { pos: e.pos }); hook('onHealed'); G.bus?.emit('healed', { emp: e }); }
        if (e.t > BODY.heal.dur) setState('free'); break;
      }
      case 'exhausted': { accelTo(0, 0, dt, 25); e.st = Math.min(e.maxSt, e.st + REGEN * .8 * dt); if (e.t > BODY.exhausted * GASP) { setState('free'); buf = null; } break; }
      case 'hurt': { accelTo(0, 0, dt, 22); regen(.8); if (e.t > e.lock) { setState('free'); if (buf) doBuffered(); } break; }
      case 'down': { accelTo(0, 0, dt, 14); regen(.8); if (e.t > e.lock) { e.inv = Math.max(e.inv, BODY.wake); setState('free'); playAnim('idle', .2); if (buf) doBuffered(); } break; }
      case 'grabbed': { e.vel.set(0, 0, 0); if (e.t > 9 || !G.boss?.atk && e.t > .7) { e.grabbed = false; e.pos.y = 0; setState('down'); e.lock = .7; e.inv = .5; break; } if (e.lock && e.t > e.lock) { setState('down'); e.lock = .7; } break; }
      default: accelTo(0, 0, dt, 30);
    }
    slowMul = 1;
    if (e.state !== 'grabbed' && !e.noMove) { e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; collide(); }
  }
  function collide() {
    const hx = (G.arena?.hx || 18) - e.r, hz = (G.arena?.hz || 13) - e.r; e.pos.x = clamp(e.pos.x, -hx, hx); if (e.state !== 'enter') e.pos.z = clamp(e.pos.z, -hz, hz);
    if (G.boss && !e.ghost) { const dx = e.pos.x - B().x, dz = e.pos.z - B().z, d = hyp(dx, dz), R = bossR() * .85 + e.r; if (d < R && e.state !== 'roll') { const k = d > .01 ? R / d : 1; e.pos.x = B().x + (d > .01 ? dx : 1) * k; e.pos.z = B().z + dz * k; } }
    for (const s of G.arena?.solids || G.solids || []) { if (s.gone || s.broken) continue; const dx = e.pos.x - s.x, dz = e.pos.z - s.z, d = hyp(dx, dz), R = (s.r || .5) + e.r; if (d < R && d > .001) { e.pos.x = s.x + dx / d * R; e.pos.z = s.z + dz / d * R; e._bump = G.t; } }
  }
  function fireProj(m) {
    const y = toBoss(), lead = gap() / (m.proj.speed || 16) * .5; const bx = B().x + (G.boss.vel?.x || 0) * lead, bz = B().z + (G.boss.vel?.z || 0) * lead;
    const P = { ...m.proj, from: { x: e.pos.x + Math.sin(y) * .6, y: 1.3, z: e.pos.z + Math.cos(y) * .6 }, to: { x: bx, y: 1.6, z: bz }, dmg: (m.proj.dmg ?? m.dmg ?? 6) * e.buff, emp: e, move: m, side: 'emp' };
    if (G.combat?.shootBoss) { G.combat.shootBoss(e, { ...m.proj, from: P.from, to: P.to, dmg: P.dmg, r: P.r || .3, speed: P.speed || 16, move: m, mesh: m.proj.mesh ? () => m.proj.mesh(G) : undefined, onHit: () => { e.stats.dealt += P.dmg; hook('onHit', m, { ranged: true }); } }); return; }
    e.shots.push({ x: P.from.x, y: 1.3, z: P.from.z, vx: (bx - P.from.x), vz: (bz - P.from.z), s: P.speed || 16, r: P.r || .3, dmg: P.dmg, life: 2.6, m, mesh: m.proj.mesh ? m.proj.mesh(G) : defaultShot() });
  }
  e.shots = [];
  function defaultShot() { if (G.headless) return null; const s = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffae3a', emissiveIntensity: 2.4 })); return s; }
  function updShots(dt) {
    for (let i = e.shots.length - 1; i >= 0; i--) {
      const s = e.shots[i], L = hyp(s.vx, s.vz) || 1; s.x += s.vx / L * s.s * dt; s.z += s.vz / L * s.s * dt; s.life -= dt; if (s.mesh) { if (!s.mesh.parent) G.scene?.add(s.mesh); s.mesh.position.set(s.x, s.y, s.z); s.mesh.rotation.x += dt * 12; }
      const hit = hyp(s.x - B().x, s.z - B().z) < bossR() + s.r; if (hit) { const o = { emp: e, move: s.m, from: { x: s.x, z: s.z }, ranged: true }; (G.combat?.hurtBoss || G.boss.hurt)?.call(G.combat?.hurtBoss ? G.combat : G.boss, s.dmg, o); e.stats.dealt += s.dmg; hook('onHit', s.m, o); G.fx?.spawn?.('spark', { x: s.x, y: s.y, z: s.z }, {}); }
      if (hit || s.life <= 0) { if (s.mesh) { s.mesh.parent?.remove(s.mesh); s.mesh.geometry?.dispose?.(); } e.shots.splice(i, 1); }
    }
  }

  // ---- being hit. combat.js calls e.hurt(dmg, {atk, kb, from, unblockable, grab, slow}) after it has checked e.inv ---------------------
  e.hurt = (dmg, o = {}) => {
    if (e.dead || e.state === 'enter' || e.state === 'gone') return 0; if (hook('onIncoming', { dmg, kind: o.th?.kind || 'strike', atk: o.atk, threat: o.th, unblockable: !!o.unblockable, dir: o.dir, x: o.th?.x ?? B().x, z: o.th?.z ?? B().z, from: B() }) === true) return 0;
    const r = hook('onHurt', dmg, o); if (r === 'negate') return 0; if (typeof r === 'number') dmg = r;
    e.hp -= dmg; e.stats.hurt += dmg; e._lastHurt = G.t; e.tilt = clamp(e.tilt + dmg / e.maxHp * (1.4 - sk.dodge), 0, 1); e._healing = false;
    if (o.soft || o.noStagger) { if (e.hp <= 0) { e.hp = 0; e.dead = true; setState('dead'); e.vel.set(0, 0, 0); playAnim('die', 1.4); hook('onDeath'); } return dmg; }
    const fx = o.dir ? o.dir.x : o.from ? e.pos.x - (o.from.x ?? 0) : -Math.sin(toBoss()), fz = o.dir ? o.dir.z : o.from ? e.pos.z - (o.from.z ?? 0) : -Math.cos(toBoss()), m = hyp(fx, fz) || 1, kb = o.kb ?? clamp(dmg / 5, 2, 9);
    if (e.hp <= 0) { e.hp = 0; e.dead = true; setState('dead'); e.vel.set(fx / m * kb, 0, fz / m * kb); playAnim('die', 1.4, { dx: fx / m, dz: fz / m }); hook('onDeath'); say('die'); return dmg; }
    const armored = e.state === 'attack' && e.cur?.m.armor && dmg < e.maxHp * .3 || o.light || o.dot;
    if (!armored) {
      script = null; e.cur = null; e._chain = 0; buf = null; e.interrupted = true;
      e.vel.x = fx / m * kb; e.vel.z = fz / m * kb;
      if (dmg > e.maxHp * .27 || kb > 8 || o.down) { setState('down'); e.lock = BODY.down; e.inv = .8; playAnim('knockdown', BODY.down, { dx: fx / m, dz: fz / m }); } else { setState('hurt'); e.lock = BODY.hurt; e.inv = BODY.grace; playAnim('stagger', BODY.hurt, { dx: fx / m, dz: fz / m }); }
      // hands on the pad: the panicky mash dodge while they're still lying there
      if (rnd() < e.tilt * (1.1 - sk.dodge)) e._mash = 2;
    }
    if (rnd() < .35) say('hit'); return dmg;
  };
  e.slow = k => { slowMul = Math.min(slowMul, k); };
  e.grab = (on, o = {}) => { if (on) { script = null; e.cur = null; buf = null; setState('grabbed'); e.lock = o.time || 0; playAnim('grabbed', 1); } else if (e.state === 'grabbed') { setState('down'); e.lock = .7; e.inv = .5; } };
  e.stagger = (sec, o = {}) => { if (e.dead) return; script = null; e.cur = null; e._chain = 0; buf = null; e.interrupted = true; setState('hurt'); e.lock = sec; playAnim(o.anim || 'stagger', sec); };
  e.dodged = th => { if (roll && !roll.dodged && e.state === 'roll') { roll.dodged = true; e.stats.dodges++; hook('onDodge', th); if (rnd() < .06) say('dodge'); } };
  

  // ===================================================================== BRAIN =========================================
  // MEMORY: what I know about each attack = my own fight + what I watched in the meeting (weaker: watching isn't playing)
  const shared = G.memory?.shared || G.memory; let mem = null;
  try { mem = createMemory({ rng: rnd, dump: shared?.dump ? shared.dump() : null, blur: clamp(.25 + sk.learn * .75, .1, 1) }); } catch (err) { console.warn('memory', err); mem = createMemory({ rng: rnd }); }
  e.mem = mem;
  e.memory = new Proxy({}, { get: (_, id) => { if (typeof id !== 'string') return undefined; const x = mem.expect(id); return x.n ? { n: x.n, times: [{ mean: x.t, n: x.n }], open: mem.opening(id, 0), held: x.holdRate } : undefined; }, ownKeys: () => Object.keys(mem.book), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }), deleteProperty: (_, id) => { delete mem.book[id]; return true; } });
  const reaches = G.empReach || (G.empReach = {});
  const seen = new Map(); e.see = th => seen.get(th);            // threat -> what I make of it
  let atk = null, lastAtkEnd = -9, idleSince = 0, strafeDir = rnd() < .5 ? 1 : -1, strafeT = 0, plan = null, gen = null, custom = null, wanderT = 0, wantHits = 0;
  const know = id => id ? clamp(Math.max(sk.prior, mem.familiar(id) * lerp(.6, 1.15, sk.learn)), 0, 1) : 0;      // 0 = never seen, 1 = in my sleep

  const offs = [];
  const on = (n, f) => { const u = G.bus?.on?.(n, f); offs.push(typeof u === 'function' ? u : () => G.bus?.off?.(n, f)); };
  on('attack', d => {
    if (e.dead || !d) return; const id = d.id || idOf(d.atk); if (!id) return; const k = know(id);
    const react = Math.max(.15, sk.react * (1 + e.tilt * .4) - .07 * k + (k < .2 ? .1 * (1.15 - sk.dodge) : 0)) + (e.state === 'attack' || e.state === 'heal' ? .06 : 0);
    const plan = mem.plan(id, { react, discipline: sk.hold, noise: lerp(.13, .025, sk.dodge), lead: .13 });
    atk = { id, A: d.atk, t0: G.t, see: G.t + (e.sawItComing && G.t - e.sawItComing < .1 ? .7 : 1) * react * (.85 + rnd() * .3), last: 0, k, released: false, held: false, done: false, plan, noticed: false, wrong: rnd() < (1 - sk.dodge) * (k < .2 ? .5 : .22) };
    hook('onBossAttack', d);
  });
  on('release', d => { if (atk && (!d || !d.id || d.id === atk.id)) { atk.released = true; atk.held = (d?.held || 0) > .15; } });
  // the blow hangs (s7): I can't read any more when it comes. What I had seen of it is worthless, my thumb still knows the usual rhythm, and the release has to be seen anew
  on('hold', d => { if (atk && (!d?.id || d.id === atk.id)) { atk.released = false; atk.last = 0; for (const th of [...seen.keys()]) if (!th.fired && idOf(th.atk) === atk.id) seen.delete(th); } });
  on('feint', () => { if (atk) { atk.feint = true; atk.released = true; } });
  on('attackEnd', d => { if (atk && (!d?.id || d.id === atk.id)) { atk = null; } lastAtkEnd = idleSince = G.t; });
  on('phase', d => { if (d?.n === 2 || d === 2) { atk = null; seen.clear(); hook('onPhase2'); say('phase2'); } });

  const tHit = (th, x, z, pad) => G.combat?.tHit ? G.combat.tHit(th, x, z, pad) : (inside(th, x, z, pad) ? Math.max(0, hitAt(th, G.t) - G.t) : Infinity);
  const reachOf = th => { const d = hyp(th.x - B().x, th.z - B().z); return th.shape === 'field' ? 40 : th.shape === 'wave' ? (th.maxR || 12) : th.shape === 'proj' ? 20 : d + (th.shape === 'line' || th.shape === 'rect' ? (th.len || 8) : (th.r || 1)); };
  function perceive() {
    const T = G.threats || [];
    for (const th of T) if (!seen.has(th)) {
      const id = idOf(th.atk), k = know(id), busy = e.state === 'attack' || e.state === 'heal' || e.state === 'script' ? .07 * (1.2 - sk.dodge) : 0;
      let rt = Math.max(.13, sk.react * (1 + e.tilt * .35) - .06 * k + busy + gauss() * .05 + (k < .15 ? .05 : 0)); if (atk && atk.id === id && (atk.released || atk.noticed) && G.t > atk.see) rt *= .82;   // already looking at it
      seen.set(th, { see: G.t + rt, err: gauss() * lerp(.17, .035, sk.dodge) * (1.3 - .5 * k) * (1 + e.tilt * .6), miss: rnd() < lerp(.26, .006, sk.dodge) * (1.2 - k) * (1 + e.tilt * .5), id, k }); hook('onThreat', th);
      if (id) { const r = reachOf(th); reaches[id] = Math.max((reaches[id] || 0) * .97, r); }
      if (atk && id === atk.id) { atk.last = Math.max(atk.last, th.endAt || th.hitAt || G.t); atk.released = true; }
    }
    if (atk) { if (!atk.noticed && G.t > atk.see) atk.noticed = true; for (const th of T) if (idOf(th.atk) === atk.id && th.kind !== 'zone') atk.last = Math.max(atk.last, th.shape === 'proj' || th.shape === 'wave' || th.shape === 'body' ? G.t : (th.hitAt || 0)); }
    if (seen.size > T.length + 24) for (const th of seen.keys()) if (!T.includes(th)) seen.delete(th);
  }
  // when does this threat reach the point (x,z)? absolute G.t, Infinity = never.
  function hitTime(th, x, z, pad) { if (th.dead || th.gone || th.hit && th.shape !== 'zone' || th.lob) return Infinity; const h = tHit(th, x, z, pad); return h === Infinity || h !== h ? Infinity : G.t + Math.max(0, h); }
  // cost of being on a path: from here with velocity v for `len` metres, i-frames until invT
  const known = [];
  function gather() { known.length = 0; for (const th of G.threats || []) { const s = seen.get(th); if (!s || s.miss || G.t < s.see) continue; known.push(th); } return known; }
  function pathCost(dx, dz, v, len, inv0, inv1) {
    let cost = 0, first = Infinity, who = null; const hx = (G.arena?.hx || 18) - .6, hz = (G.arena?.hz || 13) - .6;
    for (const th of known) {
      const at = hitAt(th, G.t); let t = at - G.t; if (th.shape === 'wave' || th.shape === 'proj' || th.shape === 'body' || th.shape === 'wall') t = Math.min(1.2, Math.max(0, hitTime(th, e.pos.x + dx * Math.min(len, 1.5), e.pos.z + dz * Math.min(len, 1.5), .5) - G.t)); if (!(t < 2.6)) continue;
      const m = Math.min(len, v * t), x = clamp(e.pos.x + dx * m, -hx, hx), z = clamp(e.pos.z + dz * m, -hz, hz), T = hitTime(th, x, z, e.r + .22); if (T === Infinity) continue; const dt = T - G.t; if (dt >= inv0 - .02 && dt <= inv1) { if (((th.endAt || 0) - at > .3 || th.shape === 'zone') && inside(th, e.pos.x + dx * len, e.pos.z + dz * len, .2)) cost += .5; continue; }
      cost += (th.dmg || 10) / 12 * (1.6 - Math.min(1.2, dt) * .6); if (dt < first) { first = dt; who = th; }
    }
    return { cost, first, who };
  }
  const zonesAt = (x, z) => { for (const q of G.combat?.zones || []) if ((q.dps || q.slow) && inside(q, x, z, .3)) return 1; return 0; };

  // REFLEX: am I about to be hit? walk out of it if there's time, roll at the last moment if not. Good players roll THROUGH and stay close.
  let dodgePlan = null; const why = e.why = {};
  const bd0 = () => toBoss();
  const note = k => { why[k] = (why[k] || 0) + 1; };
  function reflex() {
    if (e.noReflex || !G.boss) return false; gather(); const p = e.pad, canMove = e.state === 'free' || e.state === 'block';
    if (e.hesitate > G.t && e.state === 'free') { p.mx = p.mz = 0; return true; }              // baited by the call: flat-footed for a moment (s78)
    const tip = !atk && G.learn?.guess?.(e);
    if (tip && G.t >= tip.at - .18 && e.st > 26 && canMove) { G.learn.acted?.(e, tip); if (dist() < Math.min(8, reaches[tip.atk] ?? 7) + 1.5) { const a = toBoss() + ({ in: 0, b: PI, l: PI / 2 + .3, r: -PI / 2 - .3 })[tip.dir]; p.mx = Math.sin(a); p.mz = Math.cos(a); p.dodge = true; e.interrupted = true; note('tip'); return true; } }
    const stay = pathCost(0, 0, 0, 0, 9, 9);
    // the windup is running, nothing visible yet, but my thumb knows when it comes: roll on the remembered rhythm, or in panic at the first twitch
    if (atk && !atk.done && !atk.released && atk.noticed && atk.plan && atk.plan.mode !== 'react' && G.t >= atk.t0 + atk.plan.at) {
      atk.done = true; const R = Math.min(6.5, reaches[atk.id] ?? 5.5);
      if (gap() < R + .6) {
        if (atk.plan.mode === 'predict' && mem.inhibits(atk.id, sk.hold)) note('inhibit');      // it should have come by now ... wait for it
        else if (e.st > (sk.dodge > .7 ? 24 : 5) && (free() || e.state === 'attack')) { rollBest(atk.wrong); note(atk.plan.mode); return true; }
      }
    }
    if (e._mash > 0 && canMove) { e._mash--; if (e.st > 5) { rollBest(); note('mash'); return true; } }
    if (stay.cost <= .01) {
      dodgePlan = null; if (atk && atk.noticed && !atk.released && !atk.last && canMove && atk.space === undefined) atk.space = sk.dodge > .5 && atk.k > .25 && rnd() < sk.dodge * .8 - sk.aggression * .3;
      if (atk && atk.space && !atk.released && canMove) { const R = reaches[atk.id]; if (R && R < 7.5 && gap() + bossR() < R + .5) { const a = bd0() + PI + strafeDir * .5; p.mx = Math.sin(a); p.mz = Math.cos(a); note('space'); return true; } }
      return false;
    }
    // what would a run in each direction bring? Running is free, sprinting costs breath: only if it has to be.
    const bd = toBoss(), n = 14, off = rnd() * .3; let best = null; const hx = (G.arena?.hx || 18) - 1, hz = (G.arena?.hz || 13) - 1;
    for (const spr of e.st > (sk.dodge > .62 ? 50 : 14) ? [0, 1] : [0]) {
      const v = (spr ? BODY.sprint : BODY.run) * e.speedMul * .92;
      for (let i = 0; i < n; i++) {
        const a = bd + off + i / n * TAU, dx = Math.sin(a), dz = Math.cos(a);
        for (const len of [1.6, 4.2]) {
          const c = pathCost(dx, dz, v, len, 9, 9), x = e.pos.x + dx * len, z = e.pos.z + dz * len, wall = Math.abs(x) > hx || Math.abs(z) > hz ? .3 : 0, nd = hyp(x - B().x, z - B().z);
          const s = c.cost + wall + Math.abs(nd - sk.spacing) * .025 + (nd < bossR() + .7 ? .3 : 0) + zonesAt(x, z) * .5 + spr * .12 + rnd() * (1 - sk.dodge) * .45; if (!best || s < best.s) best = { s, dx, dz, c, len, spr };
        }
      }
      if (best.c.cost < .04 || best.c.first > .7) break;
    }
    const sn = seen.get(stay.who) || { err: 0 }, first = stay.first, bf = best.c.first, lead = .14 + sn.err;
    if (canMove && (best.c.cost < .05 && first > .1 || bf > Math.max(lead, .16) + .1 && bf > first + .08)) { p.mx = best.dx; p.mz = best.dz; p.sprint = !!best.spr && e.st > 8; p.block = false; dodgePlan = null; note('walk'); return true; }
    // can't walk out: roll so that the i-frames cover the blow. The error is the human part.
    if (canMove && first > lead + .12 && best.c.cost < stay.cost) { p.mx = best.dx; p.mz = best.dz; p.sprint = false; }
    if (first <= Math.max(.03, lead) && G.t - (e._rolled || -9) > .22) {
      if (e.state === 'attack' && rnd() < sk.greed * .12) { e._rolled = G.t; note('greedy'); return true; }
      const tiny = sk.dodge > .62 && e.st < ROLL.cost && (stay.who?.dmg || 20) < 19 && e.hp > 40; if (tiny) { note('eat'); if (canMove) { p.mx = best.dx; p.mz = best.dz; } return true; }
      if (e.st > 4) { rollBest(); e._rolled = G.t; note('roll'); if (rnd() < (1 - sk.dodge) * .4 + e.tilt * .2) e._mash = 1; } else note('empty');
    }
    return true;
  }
  function rollBest(wrong) {
    const bd = toBoss(), R = ROLL; let best = null;
    for (let i = 0; i < 12; i++) {
      const a = bd + i / 12 * TAU, dx = Math.sin(a), dz = Math.cos(a), c = pathCost(dx, dz, R.dist / R.dur, R.dist, 0, R.inv - .03), x = e.pos.x + dx * R.dist, z = e.pos.z + dz * R.dist, nd = hyp(x - B().x, z - B().z);
      const wall = Math.abs(x) > (G.arena?.hx || 18) - .5 || Math.abs(z) > (G.arena?.hz || 13) - .5 ? .6 : 0, fwd = Math.cos(a - bd);
      const s = c.cost * 1.5 + wall + zonesAt(x, z) * .6 - (rnd() < 1 ? fwd * lerp(-.5, .35, sk.through) : 0) + Math.abs(Math.sin(a - bd)) * -.15 + rnd() * (1.1 - sk.dodge) * (wrong ? 2.2 : .5) + (nd > 15 ? .3 : 0); if (!best || s < best.s) best = { s, dx, dz };
    }
    e.pad.mx = best.dx; e.pad.mz = best.dz; e.pad.dodge = true; e.interrupted = true; if (e._chain) e._chain = 0; return true;
  }

  // ---- what a person can tell about the boss' opening
  function opening() {
    const b = G.boss; if (!b) return 0;
    if (b.state === 'stagger') return b.stateT < sk.react * .5 ? 0 : Math.max(.25, (b.staggerT || 1.6) - (b.stateT || 0) - .1); if (b.state === 'winded') return b.stateT < sk.react * .5 ? 0 : Math.max(0, (b.windT || .9) - (b.stateT || 0));
    if (!b.atk || !atk) return 0; const run = G.combat?.run, rec = run ? run.recovering : (b.recovering?.() ?? (atk.last && G.t > atk.last));
    if (!rec) { atk.rec = 0; return 0; } if (!atk.rec) atk.rec = G.t; const since = G.t - atk.rec; if (since < sk.react * .55) return 0;
    return Math.max(0, mem.opening(atk.id, sk.greed * .7) - since + ((b.chain || 0) >= 2 ? .6 : 0));
  }
  // breath I keep back: two rolls if I know what I'm doing, nothing if I don't look at the green bar
  const keep = () => sk.dodge > .62 ? ROLL.cost * 2 + 3 : sk.dodge > .45 ? ROLL.cost : (1 - sk.greed) * 10;
  const swings = m => Math.floor((e.st - keep()) / (m?.stamina || 13));

  // ---- building blocks. All are generators: one `yield` = one tick.
  const go = (dx, dz, sprint) => { const m = hyp(dx, dz) || 1; e.pad.mx = dx / m; e.pad.mz = dz / m; e.pad.sprint = !!sprint; };
  const stop = () => { e.pad.mx = e.pad.mz = 0; e.pad.sprint = false; };
  const free = () => e.state === 'free' || e.state === 'block';
  const AI = {
    G, e, rnd, opening, dist, gap, say, know, pick: a => a[Math.floor(rnd() * a.length)], danger: () => dodgePlan || e._danger, move1: id => byId[id],
    *wait(s) { e.interrupted = false; for (let t = 0; t < s; t += AI.dt) { stop(); yield; if (e.interrupted) return false; } return true; },
    *approach(d = 2, o = {}) { e.interrupted = false; let t = 0; while (gap() > d && t < (o.max || 2.5)) { const a = toBoss() + (o.bend || 0) * Math.min(1, gap() / 6); go(Math.sin(a), Math.cos(a), o.sprint ?? (gap() > d + 3 && e.st > sk.reserve)); t += AI.dt; yield; if (e.interrupted) return false; } stop(); return true; },
    *retreat(d = 8, o = {}) { e.interrupted = false; let t = 0; while (gap() < d && t < (o.max || 2.2)) { let a = toBoss() + PI + strafeDir * (o.bend ?? .45); const x = e.pos.x + Math.sin(a) * 3, z = e.pos.z + Math.cos(a) * 3, X = (G.arena?.hx || 18) - 1.2, Z = (G.arena?.hz || 13) - 1.2; if (Math.abs(x) > X || Math.abs(z) > Z) { const c = Math.atan2(-e.pos.x, -e.pos.z), s = wrap(c - a); a += clamp(s, -1.5, 1.5); } go(Math.sin(a), Math.cos(a), o.sprint ?? e.st > 12); t += AI.dt; yield; if (e.interrupted) return false; } stop(); return true; },
    *strafe(s = .6, dir = strafeDir, o = {}) { e.interrupted = false; for (let t = 0; t < s; t += AI.dt) { const want = o.dist ?? sk.spacing, err = clamp((gap() - want) / 2.5, -1, 1), a = toBoss() + dir * lerp(PI / 2, err > 0 ? .5 : 2.6, Math.abs(err)); const k = o.run || Math.abs(err) > .5 ? 1 : .5; e.pad.mx = Math.sin(a) * k; e.pad.mz = Math.cos(a) * k; e.pad.sprint = !!o.sprint; yield; if (e.interrupted) return false; if (o.watch !== false && opening() > .25) return true; } stop(); return true; },
    *move(id, o = {}) { e.interrupted = false; const m = byId[id]; if (!m) return false; for (let t = 0; t < .5 && !free(); t += AI.dt) yield; e.pad.move = id; e._chain = 0; yield; yield; while (e.state === 'attack' || e.state === 'script') { yield; if (e.interrupted) return false; } return true; },
    *combo(n = 1, first) {
      e.interrupted = false; for (let t = 0; t < .4 && !free(); t += AI.dt) yield; const m = first ? byId[first] : choose(); if (!m) return false; e._chain = Math.max(0, n - 1); e.pad.move = m.id; yield; yield;
      while (e.state === 'attack' || e.state === 'script') { stop(); yield; if (e.interrupted) { e._chain = 0; return false; } // I see the next blow coming: a careful player stops here, a greedy one doesn't
        if (e._chain && (atk && atk.noticed && !atk.last && untilBlow() < .5 || e._danger) && rnd() < (1 - sk.greed) * .5) e._chain = 0; } e._chain = 0; return true;
    },
    *dodge(dx, dz) { if (dx === undefined) { rollBest(); } else { e.pad.mx = dx; e.pad.mz = dz; e.pad.dodge = true; } yield; while (e.state === 'roll') yield; e.interrupted = false; return true; },
    *heal() { if (e.heals <= 0) return false; e.interrupted = false; for (let t = 0; t < .4 && !free(); t += AI.dt) yield; stop(); e.pad.heal = true; yield; yield; while (e.state === 'heal' || e.state === 'script') { stop(); yield; } return !e.interrupted; },
    *block(s = .6) { e.interrupted = false; for (let t = 0; t < s; t += AI.dt) { stop(); e.pad.block = true; yield; if (e.interrupted) break; } e.pad.block = false; return !e.interrupted; },
    *punish(extra = 0) {      // the boss is open: get there, swing as often as fits (the greedy: once or twice more), and out
      let did = false;
      for (let k = 0; k < 5; k++) {
        const o = opening(); if (o <= .1) break; const run = Math.max(0, gap() - 2.2) / (BODY.sprint * .9 * e.speedMul); if (run > o * lerp(1.8, 1.05, sk.dodge)) break;
        if (!(yield* AI.approach(1.5, { sprint: gap() > 3 && e.st > 26, max: 1.6 }))) return did; const m = choose(); if (!m) break;
        let n = Math.floor((opening() + .12) / timeOf(m)); n = Math.round(clamp(Math.max(1, n) + sk.greed * 2.2 - .3 + gauss() * .5 + extra, 1, 6)); n = Math.min(n, Math.max(sk.dodge > .62 ? 0 : 1, swings(m))); if (n < 1) break;
        did = true; if (!(yield* AI.combo(n, m.id))) return true; if (opening() < .28) break;
      }
      if (did) yield* leave(1); return did;
    },
    *default() { yield* think(); },
  };
  AI.dt = 1 / 60; e.AI = AI;

  function choose() {   // which button now? range first, then what they like
    let tot = 0; const g = gap(), c = []; const op = opening();
    for (const m of moves) { if (chained.has(m.id) && !m.starter) continue; if ((e.cds[m.id] || 0) > G.t || e.st < Math.min(m.stamina || 10, e.maxSt * .9) * .6) continue; let w = m.w ?? (m.type === 'heavy' ? .5 : m.type === 'jump' || m.type === 'run' ? .5 : m.type === 'special' ? .6 : 1); if (m.min && g < m.min) continue; const reach = (m.range || 2) + (m.lunge || 0) * .9; if (g > reach + 1) continue; if (m.when) { let k = 0; try { k = +m.when(G, e, { gap: g, opening: op, AI }) || 0; } catch { } w *= k; } if (op && m.windup + (m.run ? .7 : 0) > op) w *= .08 + sk.greed * .35; if (w > 0) { c.push([m, w]); tot += w; } }
    let r = rnd() * tot; for (const [m, w] of c) if ((r -= w) <= 0) return m; return c[0]?.[0] || moves.find(m => !chained.has(m.id) && (e.cds[m.id] || 0) <= G.t && (m.range || 2) > 1);
  }

  // seconds until the running windup comes down as far as I remember (Infinity: no idea / nothing running)
  const untilBlow = () => { if (!atk || !atk.noticed || atk.last || atk.released) return Infinity; const x = mem.expect(atk.id); return x.n < .5 ? atk.t0 + .85 - G.t : atk.t0 + x.t - G.t; };
  let stance = sk.spacing, stanceT = 0;     // hug the back, stand at the edge, or give it room: a person changes their mind every few seconds
  const timeOf = m => m ? m.windup + (m.active || .1) + .05 : .4;
  AI.untilBlow = untilBlow; AI.keep = keep; AI.free = free; AI.toBoss = toBoss; AI.roll = AI.dodge;
  function* leave(n) {     // after my hits: roll out, walk out or simply stay on the back, whatever the breath allows
    const back = Math.abs(wrap(Math.atan2(e.pos.x - B().x, e.pos.z - B().z) - G.boss.yaw)) > 2; const a = toBoss() + PI + strafeDir * (.5 + rnd() * .9);
    if (opening() > .35 && e.st > 30) return; if (back && rnd() < .5) { yield* AI.strafe(.3, strafeDir, { dist: 1.8, run: true }); return; }
    if (e.st > keep() + 24 && rnd() < .4 - sk.dodge * .3) yield* AI.dodge(Math.sin(a), Math.cos(a)); else yield* AI.retreat(sk.spacing - .6, { max: .5, sprint: false });
  }
  function* think() {     // ONE decision of the shared brain
    const hpK = e.hp / e.maxHp, g = gap(), op = opening(), low = hpK < sk.healAt + e.tilt * .1, bossLow = G.boss.hp < G.boss.maxHp * .2;
    if (G.t > stanceT) { stanceT = G.t + 1.6 + rnd() * 2.6; const r = rnd(); stance = low ? sk.spacing + 2 : r < .2 + sk.aggression * .45 ? 1.5 : r < .8 ? Math.min(sk.spacing, 3.2) : sk.spacing; }
    // 1 heal: run first (the good ones), or drink it right there (the bad ones). When the boss is nearly dead: one more hit, he's one hit!
    if (low && e.heals > 0 && !(bossLow && rnd() < sk.greed)) {
      const ub = untilBlow(), calm = !atk || atk.last || ub > 1.1, safe = Math.min(sk.healDist, 13) * (op > .5 || atk?.last ? .65 : 1);
      if (op > 1 && g > 2 && sk.dodge > .5 || g >= safe && calm || sk.dodge < .5 && rnd() < .12 + e.tilt * .3) { yield* AI.heal(); return; }
      yield* AI.retreat(safe, { sprint: e.st > sk.reserve * .6, max: 2.4 }); if (gap() < safe * .75) return; if (atk && !atk.last && untilBlow() < 1.1 && sk.dodge > .45) { yield* AI.strafe(.25, strafeDir, { dist: safe }); return; } yield* AI.heal(); return;
    }
    // 2 out of breath: give it room and breathe. The bad ones don't look at the green bar.
    if (e.st < keep() && op < .5 && rnd() < sk.dodge + .1) { yield* AI.strafe(.3 + rnd() * .3, strafeDir, { dist: Math.min(4.2, sk.spacing) }); return; }
    // 3 an opening
    if (op > .18) { if (yield* AI.punish(bossLow ? 1.5 : 0)) return; }
    // 4 a long windup is an opening too, if I know how long: hit and be gone before it lands
    const ub = untilBlow(); if (ub < 9 && ub > .42 && sk.dodge > .4 && g < 4.5 && !(atk && atk.space)) {
      const m = choose(); if (m && ub > Math.max(0, g - 2) / BODY.run + timeOf(m) + lerp(-.1, .18, sk.dodge) && swings(m) >= 1) { if (yield* AI.approach(1.4, { sprint: false, max: .8 })) { yield* AI.combo(clamp(Math.floor((untilBlow() - .2) / timeOf(m)) + (rnd() < sk.greed ? 1 : 0), 1, Math.max(1, swings(m))), m.id); } return; }
    }
    // 5 ranged or long moves as pressure
    const lm = moves.filter(m => (m.proj || m.fire || m.run || (m.range || 0) + (m.lunge || 0) > 5) && !chained.has(m.id) && (e.cds[m.id] || 0) <= G.t && g > (m.min || 3) && g < (m.range || 2) + (m.lunge || 0) + .5 && e.st > (m.stamina || 10) + sk.reserve * .5 && (!m.when || m.when(G, e, { gap: g, opening: op, AI }) > rnd()));
    if (lm.length && rnd() < .2 + sk.aggression * .35) { yield* AI.move(AI.pick(lm).id); return; }
    // 6 the boss does nothing: nobody waits forever. Go in, hit, get out.
    const idle = !G.boss.atk ? G.t - idleSince : 0, patience = lerp(1.5, .22, sk.aggression) * (.5 + rnd() * .8);
    if ((idle > patience || rnd() < sk.aggression * .08 || e.tilt > .5 && sk.dodge < .75) && e.st > keep() + 13 && !(ub < .6 && sk.dodge > .5)) {
      if (yield* AI.approach(1.4, { bend: strafeDir * .45, max: 1.8, sprint: g > 7 && e.st > 70 })) {
        for (let k = 0; k < 4; k++) {
          const m = choose(); let n = Math.round(clamp(2 + sk.greed * 2.5 + sk.aggression + gauss() + (bossLow ? 1.5 : 0), 1, 6)); if (sk.dodge > .45) n = Math.min(n, Math.max(k || sk.dodge > .62 ? 0 : 1, swings(m)));
          if (!m || n < 1 || atk && atk.noticed && !atk.last && untilBlow() < .45 && rnd() < sk.dodge) break; if (!(yield* AI.combo(n, m.id))) return; if (atk && atk.noticed || gap() > 2.4 || rnd() < .12) break;
        }
        yield* leave(1);
      } idleSince = G.t - patience * .5; return;
    }
    // 7 footsies: circle towards the back, step in and out at the edge of the range, bait
    if (rnd() < .2) strafeDir = -strafeDir; const bait = sk.dodge > .4 && rnd() < .3;
    yield* AI.strafe(.15 + rnd() * .3, strafeDir, { dist: bait ? Math.max(1.5, stance - 1.4) : stance, run: bait || stance < 2.5 });
  }
  function* defaultBrain() { for (; ;) { yield* think(); yield; } }
  function* customBrain() { for (; ;) { const g = def.brain(G, e, AI); if (g && g.next) yield* g; yield; } }

  // the whole floor goes off except a few safe circles (s41, s48): rolling doesn't help, you have to BE there in time
  const fieldT = () => { for (const t of G.threats || []) if (t.shape === 'field' && !t.gone && G.t < (t.endAt || t.hitAt)) { const s = seen.get(t); if (s && G.t > s.see + (1 - sk.dodge) * 1.1) return t; } return null; };
  function goSafe(t) {
    let b = null, bd = 1e9; for (const s of t.safe || t.o?.safe || []) { const d = hyp(e.pos.x - s.x, e.pos.z - s.z) - s.r * .5; if (d < bd) { bd = d; b = s; } } if (!b) return false;
    const left = t.hitAt - G.t, need = Math.max(0, bd) / BODY.run + lerp(.35, 1, sk.dodge); if (bd > 0 && left > need) return false;
    if (bd > 0) { const a = Math.atan2(b.x - e.pos.x, b.z - e.pos.z); e.pad.mx = Math.sin(a); e.pad.mz = Math.cos(a); e.pad.sprint = e.st > 10; if (left < .5 && left > .1 && bd > 1 && bd < 5 && e.st > 20) e.pad.dodge = true; } else e.pad.mx = e.pad.mz = 0;
    return bd > 0 || left < 1.1;
  }
  function brain(dt) {
    AI.dt = dt; if (!G.boss) return; perceive(); e.pad.mx = e.pad.mz = 0; e.pad.sprint = false; e.tilt = Math.max(0, e.tilt - dt * lerp(.05, .16, sk.dodge));
    if (e.state === 'dead' || e.state === 'grabbed') return; const ft = free() && !e.noReflex && fieldT(); if (ft && goSafe(ft)) { e.interrupted = true; e._danger = true; return; }
    const danger = e._danger = reflex(); if (danger && free()) { e.interrupted = true; }
    const op = opening(); if (op <= 0) e._pun = 0;      // whatever somebody is up to: an open boss is an open boss
    if (op > .3 && !e._pun && free() && e.st > keep() * .6 + 12 && !def.ignoresOpenings && def.brain && !e._noCustom && rnd() < .3 + sk.dodge * .5) { e._pun = 1; try { gen?.return?.(); } catch { } gen = (function* () { yield* AI.punish(); yield* customBrain(); })(); } else if (op > .3 && !e._pun) e._pun = def.brain ? (free() ? 1 : 0) : 1;
    // whoever is good looks after health and breath first, whatever their own style is (s6: custom brains died with full flasks)
    if (def.brain && !e._noCustom && !e._surv && !e.noReflex && free() && sk.dodge > .5 && (e.heals > 0 && e.hp / e.maxHp < sk.healAt || e.st < keep() * .6 && opening() < .5)) {
      gen = (function* () { e._surv = 1; try { yield* think(); } finally { e._surv = 0; } })();
    }
    if (!gen) gen = def.brain && !e._noCustom ? customBrain() : defaultBrain();
    if (danger && (free() || e.state === 'roll')) { return; }
    const held = { ...e.pad }; try { if (gen.next().done) gen = null; } catch (err) { console.warn('brain of', def.id, err); e._noCustom = true; gen = defaultBrain(); }
    if (danger) { if (held.dodge) e.pad.dodge = true; if (held.mx || held.mz) { e.pad.mx = held.mx; e.pad.mz = held.mz; } }
  }

  // ===================================================================== FRAME =========================================
  e.revive = (hp = e.hp) => { e.dead = false; e.hp = Math.max(1, hp); e.st = e.maxSt; script = null; buf = null; e.cur = null; gen = null; setState('down'); e.lock = .9; e.inv = 1.4; e.vel.set(0, 0, 0); seen.clear(); atk = null; playAnim('getup', .9); hook('onRevive'); };
  e.update = dt => {
    e.age += dt; if (e.state === 'gone') return; if (e.dead && e.hp > 0) e.revive();
    if (e.state !== 'dead' && e.state !== 'enter' && !e.frozen) { if (!e.human) brain(dt); hook('update', dt); }
    if (!e.frozen) body(dt); updShots(dt);
    e.root.position.copy(e.pos); if (e.y) e.root.position.y += e.y; e.root.rotation.y = e.yaw;
    if (G.headless) return;
    if (!anim && AnimMod) { const C = AnimMod.HumanAnim || AnimMod.default; if (C) try { anim = C.prototype ? new C(rig, e) : C(rig, e); e.anim = anim; } catch (err) { console.warn('HumanAnim', err); AnimMod = null; } }
    try { if (anim) anim.update(dt, { vel: e.vel, yaw: e.yaw, facing: e.yaw, state: e.state, sprint: e.sprinting, block: e.state === 'block', t: e.t, emp: e, stamina: e.st / e.maxSt, hp: e.hp / e.maxHp }); rig.update?.(dt); } catch (err) { if (!e._au) { e._au = 1; console.warn('anim.update', err); } }
  };
  e.enter = (x = 0, z = 12) => { e.pos.set(x, 0, z); setState('enter'); };
  e.ready = () => { if (e.state === 'enter') setState('free'); idleSince = G.t; };
  e.remove = () => { hook('end'); for (const f of offs) try { f(); } catch { } offs.length = 0; for (const s of e.shots) s.mesh?.parent?.remove(s.mesh); e.shots.length = 0; e.root.parent?.remove(e.root); e.state = 'gone'; };
  G.scene?.add(e.root); hook('start'); return e;
}
export default createEmployee;
