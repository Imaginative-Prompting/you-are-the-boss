// combat.js: everything that hurts. Attack API (A), attack runner, threats, projectiles, hit tests, telegraphs.
// Runs headless in node too (no DOM/WebGL needed there).
import * as THREE from 'three';
import { createTelegraphs } from './telegraph.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const EMP_R = 0.35;
let UID = 1;

// ---------- pure geometry: is point (x,z) inside this threat's area (pad = extra metres)? ----------
export function contains(th, x, z, pad = 0) {
  const dx = x - th.x, dz = z - th.z;
  switch (th.shape) {
    case 'circle': case 'zone': case 'body': case 'proj': return dx * dx + dz * dz < (th.r + pad) ** 2;
    case 'ring': { const d = Math.hypot(dx, dz); return d < th.r + pad && d > (th.r0 || 0) - pad; }
    case 'arc': case 'grab': {
      const d = Math.hypot(dx, dz); if (d > th.r + pad || d < (th.r0 || 0) - pad) return false;
      if (d < .5) return true;
      const off = Math.abs(wrap(Math.atan2(dx, dz) - th.yaw));
      return off <= th.angle / 2 + Math.atan2(pad, d);
    }
    case 'line': {
      const s = Math.sin(th.yaw), c = Math.cos(th.yaw), f = dx * s + dz * c, r = dx * c - dz * s;
      return f > -pad && f < th.len + pad && Math.abs(r) < th.w / 2 + pad;
    }
    case 'rect': {
      const s = Math.sin(th.yaw || 0), c = Math.cos(th.yaw || 0), f = dx * s + dz * c, r = dx * c - dz * s;
      return Math.abs(f) < th.len / 2 + pad && Math.abs(r) < th.w / 2 + pad;
    }
    case 'wave': { const d = Math.hypot(dx, dz); return Math.abs(d - th.r) < th.width / 2 + pad; }
    case 'field': { const S = th.safe || th.o?.safe || []; for (const s of S) if (s.inside ? s.inside(x, z, -pad) : (x - s.x) ** 2 + (z - s.z) ** 2 < Math.max(.1, s.r - pad) ** 2) return false; return true; }
    case 'wall': { const s = Math.sin(th.yaw), c = Math.cos(th.yaw), f = dx * s + dz * c, r = dx * c - dz * s; return Math.abs(f) < th.thick / 2 + pad && Math.abs(r) < th.halfW + pad && !(Math.abs(r - th.gap) < th.gapW / 2 - pad); }
    case 'cells': { const h = (th.s || 1) / 2 + pad; for (const c of th.cells) if (!c.off && Math.abs(x - c.x) < h && Math.abs(z - c.z) < h) return true; return false; }
  }
  return false;
}

export function createCombat(G) {
  const headless = G.headless || typeof document === 'undefined';
  const threats = G.threats = [];
  const strikes = [], waves = [], projs = [], bodies = [], zones = [], forks = [];
  const tele = headless ? null : createTelegraphs(G);
  const V = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 0, 1);
  const now = () => G.t || 0;
  const emit = (n, d) => G.bus && G.bus.emit(n, d);
  const hx = () => (G.arena?.hx ?? 18), hz = () => (G.arena?.hz ?? 13);
  const alive = e => e && !e.dead && e.hp > 0 && !e.gone;
  let run = null, defaultProjGeo = null; const projMats = new Map();

  const drop = (arr, o) => { const i = arr.indexOf(o); if (i >= 0) { arr[i] = arr[arr.length - 1]; arr.pop(); } };
  // at / end / t0: the names the employee brain uses for the same things
  const ALIAS = { at: { get() { return this.hitAt ?? this.born; }, set(v) { this.hitAt = v; }, configurable: true }, end: { get() { return this.endAt ?? this.until ?? this.hitAt; }, set(v) { this.endAt = v; }, configurable: true }, t0: { get() { return this.startAt ?? this.born; }, configurable: true } };
  const addThreat = th => { th.uid = UID++; th.born = now(); for (const k in ALIAS) if (!(k in th)) Object.defineProperty(th, k, ALIAS[k]); threats.push(th); return th; };

  // ---------- damage ----------
  function hurtEmp(dmg, o = {}) {
    const e = G.emp; if (!alive(e)) return false;
    const def = o.atk;
    if (e.inv > 0 && !o.ignoreInv) {
      if (!o.quietDodge) {
        const since = e.dodgeAt != null ? now() - e.dodgeAt : 1;
        const toB = G.boss ? dirFrom(e.pos, G.boss.pos) : { x: 0, z: 1 }, through = e.vel ? e.vel.x * toB.x + e.vel.z * toB.z > 1.5 : false;
        lastDodge = { t: now(), through }; if (o.th) e.dodged?.(o.th);
        emit('dodge', { emp: e, perfect: since < .17, through, atk: def, th: o.th });
      }
      return false;
    }
    const own = o.th?.owner, mul = (G.tune?.bossDmg ?? 1) * (own ? (own.dmgMul ?? 1) * (own.power || 1) : 1) * (G.boss?.dmgBuff ?? 1);
    dmg = Math.max(1, Math.round(dmg * mul));
    const dir = o.dir || dirFrom(o.from || G.boss?.pos, e.pos);
    const kb = o.kb ?? clamp(2 + dmg * .16, 2, 11);
    const reason = told(o.why || o.th?.o?.why, e, def);
    if (e.hurt?.(dmg, { ...o, dir, kb, atk: def, from: o.from || o.th || G.boss?.pos, reason }) === 0) { emit('blocked', { emp: e, dmg, atk: def, th: o.th }); if (!o.soft) G.hitstop?.(.05); return false; }
    if (run) { run.hits++; run.landed = true; }
    if (G.run?.stats) G.run.stats.dmgDealt = (G.run.stats.dmgDealt || 0) + dmg;
    if (!o.soft) {
      G.hitstop?.(clamp(.045 + dmg / 420, .05, .16));
      G.shake?.(clamp(dmg / 70, .12, .75), .22 + dmg / 200);
      G.fx?.spawn?.('hit', { x: e.pos.x, y: 1.15, z: e.pos.z }, { dir, dmg, color: o.color, big: dmg > 28 });
      G.sfx?.(o.hitSfx || (dmg > 28 ? 'hit_heavy' : 'hit'), { pos: e.pos, vol: clamp(.5 + dmg / 60, .5, 1) });
    }
    emit('hit', { dmg, atk: def, emp: e, dir, killed: e.hp <= 0, th: o.th, reason });
    return true;
  }
  // why it hit: the game says it, so that everybody learns from it (S6's design)
  let lastDodge = null, seenBy = null, seen = {}, rolls = [], rollN = 0;
  // An attack may name what it is built to catch (why: 'PANIC ROLL'). That is only said when they really did it, otherwise what was seen is said (S13).
  const rolled = (sec, n = 1) => { const t = now(); let k = 0; for (const r of rolls) if (t - r < sec) k++; return k >= n; };
  const CAUGHT = {
    'CAUGHT DRINKING': e => e.state === 'heal', 'OUT OF STAMINA': e => e.state === 'exhausted' || (e.st != null && e.st < 20), GREEDY: e => e.state === 'attack' || e.state === 'script',
    'ROLLED EARLY': () => rolled(1.3), 'ROLLED AWAY': () => rolled(1.3), 'PANIC ROLL': () => rolled(1.6, 2), 'NEVER SEEN THAT': (e, def) => !((seen[def?.id] || 0) > 1),
    'NOWHERE TO GO': (e, def) => /^(zip|notresponding)$/.test(def?.id || '') || Math.abs(e.pos.x) > hx() - 1.6 || Math.abs(e.pos.z) > hz() - 1.6 || zones.some(z => contains(z, e.pos.x, e.pos.z, .6)),   // those two build the walls themselves
  };
  function told(label, e, def) { const w = why(e, def), is = CAUGHT[label]; return !label || (is && !is(e, def)) ? w : label; }
  function why(e, def) {
    const t = now(), id = def?.id, first = id && !seen[id]; if (id) seen[id] = (seen[id] || 0) + 1;
    const rolled = rolls.length ? t - rolls[rolls.length - 1] : 9, st = e.state;
    if (st === 'heal') return 'CAUGHT DRINKING';
    if (st === 'exhausted' || (e.st != null && e.st < 4)) return 'OUT OF STAMINA';
    if (rolls.filter(r => t - r < .95).length >= 2) return 'PANIC ROLL';
    if (rolled < .75) { const b = G.boss, d = b && dirFrom(b.pos, e.pos); return d && e.vel && e.vel.x * d.x + e.vel.z * d.z > .8 ? 'ROLLED AWAY' : 'ROLLED EARLY'; }
    if (st === 'attack' || st === 'script') return 'GREEDY';
    if (first) return 'NEVER SEEN THAT';
    if (Math.abs(e.pos.x) > hx() - 1.6 || Math.abs(e.pos.z) > hz() - 1.6 || zones.some(z => contains(z, e.pos.x, e.pos.z, .6))) return 'NOWHERE TO GO';
    return 'TOO LATE';
  }
  function watchRolls() {
    const e = G.emp; if (!e) { rolls.length = 0; return; }
    if (e !== seenBy) { seenBy = e; seen = {}; rolls = []; rollN = e.stats?.rolls || 0; lastDodge = null; }
    const n = e.stats?.rolls; if (n != null ? n !== rollN : (e.state === 'roll' && e._wasRoll !== true)) { rollN = n; e.dodgeAt = now(); rolls.push(now()); if (rolls.length > 6) rolls.shift(); }
    e._wasRoll = e.state === 'roll';
  }
  const whyMiss = r => lastDodge && now() - lastDodge.t < r.t ? (lastDodge.through ? 'ROLLED THROUGH' : 'DODGED') : (seen[r.def.id] || 0) >= 2 ? 'HE KNOWS THAT ONE' : 'TOO SLOW';
  function hurtBoss(dmg, o = {}) {
    const b = G.boss; if (!b || b.dead || b.hp <= 0) return false;
    dmg *= (G.tune?.empDmg ?? 1);
    if (typeof b.hurt === 'function') return b.hurt({ ...o, dmg, move: o.move, emp: o.emp || G.emp });
    b.hp = Math.max(G.god ? 1 : 0, b.hp - dmg); emit('bossHurt', { dmg, move: o.move, emp: o.emp || G.emp });
    return true;
  }
  const dirFrom = (a, b) => { const dx = (b?.x || 0) - (a?.x || 0), dz = (b?.z || 0) - (a?.z || 0), d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d }; };

  // ---------- strikes: telegraph -> hit -> done ----------
  function strike(o, b, def, owner) {
    const yaw = o.yaw ?? b.yaw;
    let x = o.at ? o.at.x : b.pos.x, z = o.at ? o.at.z : b.pos.z;
    const ahead = o.ahead || 0; if (ahead) { x += Math.sin(yaw) * ahead; z += Math.cos(yaw) * ahead; }
    const delay = Math.max(0, o.delay || 0), shape = o.shape || 'circle';
    const th = addThreat({
      shape, x, z, yaw, r: o.r ?? 2, r0: o.r0 || 0, angle: o.angle ?? 2, len: o.len ?? 6, w: o.w ?? 1.6,
      hitAt: now() + delay, endAt: now() + delay + (o.dur || 0), delay, dmg: o.dmg || 0, kb: o.kb, unblockable: !!o.unblockable, breaks: !!o.breaks,
      atk: def, follow: o.follow ? b : null, ahead, o, owner, hit: false, fired: false, kind: o.unblockable ? 'unblockable' : 'strike', y: o.y || 0,
    });
    th.cancel = () => { th.dead = true; };
    if (o.mark !== false && tele) th.mark = tele.add(th, o.color, o);
    strikes.push(th); if (owner) owner.strikes++;
    if (delay === 0) stepStrike(th, 0);
    return th;
  }
  function impact(th) {
    th.fired = true; if (th.owner) th.owner.lastStrikeAt = th.owner.t; const o = th.o, p = { x: th.x, y: th.y || 0, z: th.z };
    if (th.shape === 'line') { p.x += Math.sin(th.yaw) * th.len / 2; p.z += Math.cos(th.yaw) * th.len / 2; }
    if (o.fx !== false && !headless) G.fx?.spawn?.(o.fx || 'impact', p, { r: th.shape === 'line' ? th.w : th.r, yaw: th.yaw, len: th.len, w: th.w, angle: th.angle, shape: th.shape, color: o.color, dmg: th.dmg });
    if (o.sfx) G.sfx?.(o.sfx, { pos: p });
    emit('impact', { th, x: p.x, z: p.z, r: th.r, breaks: th.breaks, dmg: th.dmg, atk: th.atk });
    o.onImpact?.(th);
  }
  function stepStrike(th, dt) {
    if (th.frozen && !th.dead) return false;
    if (th.follow) { const b = th.follow, y = th.o.yaw != null ? th.yaw : b.yaw; th.yaw = y; th.x = b.pos.x + Math.sin(y) * th.ahead; th.z = b.pos.z + Math.cos(y) * th.ahead; }
    const t = now();
    if (!th.fired && t >= th.hitAt - 1e-6) impact(th);
    if (th.fired && !th.hit) {
      const e = G.emp;
      if (alive(e) && contains(th, e.pos.x, e.pos.z, EMP_R * .6)) {
        const dir = th.shape === 'line' ? { x: Math.sin(th.yaw), z: Math.cos(th.yaw) } : dirFrom(th, e.pos);
        const grp = th.o.group, G0 = th.owner;
        const gated = grp && G0 && t - (G0.groups[grp] ?? -9) < (th.o.gap ?? .45);
        if (!gated) {
          if (hurtEmp(th.dmg, { atk: th.atk, dir, kb: th.kb, th, from: th, color: th.o.color, unblockable: th.unblockable })) {
            th.hit = true; if (grp && G0) G0.groups[grp] = t; if (G0) G0.hits++;
            th.o.onHit?.(e, th);
          } else if (!th.dodged) { th.dodged = true; if (!(th.o.dur > .2)) th.hit = true; } // i-framed the active moment: this blow is over for them
        }
      }
    }
    if (th.dead || (th.fired && t >= th.endAt)) { th.gone = true; if (th.mark) tele.fire(th.mark, th.dead && !th.fired); drop(threats, th); return true; }
    return false;
  }

  // ---------- expanding ring: dodge THROUGH it ----------
  function wave(o, b, def, owner) {
    const at = o.at || b.pos;
    const th = addThreat({ shape: 'wave', x: at.x, z: at.z, r: o.r0 ?? 1, r0: o.r0 ?? 1, speed: o.speed ?? 9, width: o.width ?? .9, maxR: o.maxR ?? 20, dmg: o.dmg || 0, kb: o.kb, atk: def, o, owner, hitAt: now(), kind: 'wave', yaw: 0, delay: o.delay || 0, hit: false });
    th.startAt = now() + th.delay; th.cancel = () => { th.dead = true; };
    if (tele && o.mark !== false) th.mark = tele.add(th, o.color, o);
    waves.push(th); if (owner) owner.strikes++; return th;
  }
  function stepWave(th, dt) {
    if (th.frozen && !th.dead) return false;
    if (now() >= th.startAt) {
      if (!th.fired) { th.fired = true; if (th.o.sfx) G.sfx?.(th.o.sfx, { pos: th }); if (!headless && th.o.fx) G.fx?.spawn?.(th.o.fx, { x: th.x, y: 0, z: th.z }, { r: th.maxR, speed: th.speed, color: th.o.color }); }
      th.r += th.speed * dt;
      const e = G.emp;
      if (!th.hit && alive(e) && contains(th, e.pos.x, e.pos.z, .1)) {
        if (hurtEmp(th.dmg, { atk: th.atk, dir: dirFrom(th, e.pos), kb: th.kb, th, color: th.o.color })) { th.o.onHit?.(e, th); th.owner && th.owner.hits++; }
        th.hit = true;
      }
      emit('sweep', { x: th.x, z: th.z, r: th.r, th });
    }
    if (th.dead || th.r > th.maxR) { th.gone = true; if (th.mark) tele.remove(th.mark); drop(threats, th); return true; }
    return false;
  }

  // ---------- projectiles (boss -> employee, or employee -> boss when enemy:true) ----------
  function shoot(o, b, def, owner) {
    const from = o.from ? V.set(o.from.x, o.from.y ?? 1.4, o.from.z).clone() : new THREE.Vector3(b.pos.x + Math.sin(b.yaw) * 1.2, 1.5, b.pos.z + Math.cos(b.yaw) * 1.2);
    const p = { shape: 'proj', pos: from, vel: new THREE.Vector3(), r: o.r ?? .35, dmg: o.dmg || 0, life: o.life ?? 4, age: 0, homing: o.homing || 0, gravity: o.gravity || 0, enemy: !!o.enemy, o, atk: def, owner, bounce: o.bounce || 0, kb: o.kb, kind: 'proj', hit: false };
    if (o.vel) p.vel.set(o.vel.x, o.vel.y || 0, o.vel.z);
    else {
      const to = o.to || (o.enemy ? G.boss?.pos : G.emp?.pos) || { x: 0, z: 0 };
      const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || .01;
      const lob = o.lob || o.time || o.blast && o.gravity !== 0 && o.arc;
      if (lob) {
        const T = p.lobT = o.time || d / (o.speed || 11), g = p.gravity = o.gravity || 20;
        p.vel.set(dx / T, ((o.to?.y ?? .1) - from.y) / T + g * T / 2, dz / T); p.life = T + .02; p.lob = true;
        if (o.blast && o.mark !== false) p.landing = strike({ shape: 'circle', at: { x: to.x, z: to.z }, r: o.blast.r, delay: T, dmg: o.blast.dmg, kb: o.blast.kb, fx: o.blast.fx || 'explosion', sfx: o.blast.sfx, color: o.color, breaks: o.blast.breaks ?? true, group: o.group, gap: o.gap, onHit: o.onHit, onImpact: o.blast.onImpact }, b, def, owner);
      } else {
        const s = o.speed || 14, ty = (o.to?.y ?? 1.1) - from.y; p.vel.set(dx / d * s, o.flat === false ? ty / d * s : clamp(ty / d * s, -s, s), dz / d * s);
      }
    }
    if (!headless) {
      let m = o.mesh; if (typeof m === 'function') m = m();
      if (!m) {
        defaultProjGeo ||= new THREE.IcosahedronGeometry(1, 1); const c = o.color ?? 0xffa040;
        let mat = projMats.get(c); if (!mat) projMats.set(c, mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2) }));
        m = new THREE.Mesh(defaultProjGeo, mat); m.scale.setScalar(p.r * .9);
      }
      m.position.copy(from); G.scene.add(m); p.mesh = m;
    }
    if (!p.enemy) { addThreat(p); p.x = from.x; p.z = from.z; p.vx = p.vel.x; p.vz = p.vel.z; }
    projs.push(p); if (owner && !p.landing) owner.strikes++;
    p.kill = () => { p.life = -1; p.silent = true; };
    return p;
  }
  function endProj(p) {
    if (p.ended) return; p.ended = true;
    if (p.mesh) { G.scene.remove(p.mesh); if (p.o.dispose !== false && p.mesh.userData.own) disposeObj(p.mesh); }
    if (!p.silent) {
      if (p.o.blast && !p.landing && !p.enemy) strike({ shape: 'circle', at: { x: p.pos.x, z: p.pos.z }, r: p.o.blast.r, delay: p.o.blast.delay || 0, dmg: p.o.blast.dmg, kb: p.o.blast.kb, fx: p.o.blast.fx || 'explosion', sfx: p.o.blast.sfx, color: p.o.color, breaks: p.o.blast.breaks ?? true, group: p.o.group, onHit: p.o.onHit, onImpact: p.o.blast.onImpact }, G.boss, p.atk, p.owner);
      p.o.onEnd?.(p);
    }
    if (!p.enemy) drop(threats, p);
  }
  function stepProj(p, dt) {
    if (p.frozen && p.life > 0) return false;
    p.age += dt; p.life -= dt;
    if (p.homing) {
      const tgt = p.enemy ? G.boss?.pos : G.emp?.pos;
      if (tgt && (!p.o.homeTime || p.age < p.o.homeTime)) {
        const s = Math.hypot(p.vel.x, p.vel.z), cur = Math.atan2(p.vel.x, p.vel.z), want = Math.atan2(tgt.x - p.pos.x, tgt.z - p.pos.z), n = cur + clamp(wrap(want - cur), -p.homing * dt, p.homing * dt);
        p.vel.x = Math.sin(n) * s; p.vel.z = Math.cos(n) * s;
        if (!p.gravity) p.vel.y += ((p.enemy ? 1.6 : 1.1) - p.pos.y) * 3 * dt;
      }
    }
    if (p.o.accel) { const s = p.vel.length() || 1; p.vel.multiplyScalar(1 + p.o.accel * dt / s); }
    if (p.gravity) p.vel.y -= p.gravity * dt;
    p.pos.addScaledVector(p.vel, dt); p.x = p.pos.x; p.z = p.pos.z; p.vx = p.vel.x; p.vz = p.vel.z;
    p.o.onStep?.(p, dt);
    if (p.mesh) {
      p.mesh.position.copy(p.pos);
      if (p.o.spin) { p.mesh.rotation.x += (p.o.spin.x || 0) * dt; p.mesh.rotation.y += (p.o.spin.y || 0) * dt; p.mesh.rotation.z += (p.o.spin.z || 0) * dt; }
      else if (p.o.align !== false) { V.copy(p.vel).normalize(); if (V.lengthSq() > .5) p.mesh.quaternion.setFromUnitVectors(UP, V); }
      if (p.o.trail) { p.tr = (p.tr || 0) - dt; if (p.tr <= 0) { p.tr = p.o.trailGap || .035; G.fx?.spawn?.(p.o.trail === true ? 'trail' : p.o.trail, p.pos, { color: p.o.color, vel: p.vel, r: p.r }); } }
    }
    // contact
    if (!p.hit && p.dmg && !p.lob) {
      if (p.enemy) {
        const b = G.boss; if (b && b.hp > 0 && p.pos.y < 3.6 && (p.pos.x - b.pos.x) ** 2 + (p.pos.z - b.pos.z) ** 2 < (p.r + (b.radius ?? .9)) ** 2) {
          p.hit = true; hurtBoss(p.dmg, { move: p.o.move, emp: p.o.emp || G.emp, pos: p.pos.clone(), ranged: true }); p.o.onHit?.(b, p); if (!p.o.pierce) { p.life = -1; }
        }
      } else {
        const e = G.emp; if (alive(e) && p.pos.y < 2.3 && (p.pos.x - e.pos.x) ** 2 + (p.pos.z - e.pos.z) ** 2 < (p.r + EMP_R) ** 2) {
          const g = p.o.group, gated = g && p.owner && now() - (p.owner.groups[g] ?? -9) < (p.o.gap ?? .35);
          if (!gated) {
            if (hurtEmp(p.dmg, { atk: p.atk, dir: norm(p.vel), kb: p.kb, th: p, color: p.o.color })) { p.hit = true; if (g && p.owner) p.owner.groups[g] = now(); p.owner && p.owner.hits++; p.o.onHit?.(e, p); if (!p.o.pierce) p.life = -1; }
            else p.hit = true;
          }
        }
      }
    }
    // walls, floor
    const lx = hx() + .6, lz = hz() + .6;
    if (Math.abs(p.pos.x) > lx || Math.abs(p.pos.z) > lz) {
      if (p.bounce > 0) { p.bounce--; if (Math.abs(p.pos.x) > lx) { p.vel.x *= -1; p.pos.x = clamp(p.pos.x, -lx, lx); } else { p.vel.z *= -1; p.pos.z = clamp(p.pos.z, -lz, lz); } p.hit = false; p.o.onBounce?.(p); }
      else if (!p.lob) { p.o.onWall?.(p); p.life = -1; }
    }
    if (p.gravity && p.pos.y <= .06) { if (p.bounce > 0) { p.bounce--; p.pos.y = .06; p.vel.y = Math.abs(p.vel.y) * (p.o.restitution ?? .55); p.o.onBounce?.(p); } else p.life = -1; }
    if (p.life <= 0) { endProj(p); return true; }
    return false;
  }
  const norm = v => { const d = Math.hypot(v.x, v.z) || 1; return { x: v.x / d, z: v.z / d }; };

  // ---------- boss body contact while it charges ----------
  function body(o, b, def, owner) {
    const th = addThreat({ shape: 'body', x: b.pos.x, z: b.pos.z, r: o.r ?? 1.3, until: now() + (o.dur ?? .5), dmg: o.dmg || 0, kb: o.kb ?? 9, atk: def, o, owner, b, kind: 'body', last: -9, hitAt: now(), vx: 0, vz: 0 });
    th.cancel = () => { th.dead = true; }; bodies.push(th); if (owner) owner.strikes++; return th;
  }
  function stepBody(th, dt) {
    if (th.frozen && !th.dead) return false;
    const b = th.b; th.vx = (b.pos.x - th.x) / Math.max(dt, 1e-3); th.vz = (b.pos.z - th.z) / Math.max(dt, 1e-3); th.x = b.pos.x; th.z = b.pos.z;
    const e = G.emp, t = now();
    if (alive(e) && t - th.last > (th.o.every ?? 9) && contains(th, e.pos.x, e.pos.z, EMP_R)) {
      if (hurtEmp(th.dmg, { atk: th.atk, dir: dirFrom(th, e.pos), kb: th.kb, th, color: th.o.color })) { th.owner && th.owner.hits++; th.o.onHit?.(e, th); }
      th.last = t; if (!th.o.every) th.spent = true;
    }
    if (th.dead || t >= th.until || (th.spent && !th.o.every)) { drop(threats, th); return true; }
    return false;
  }

  // ---------- zones that stay on the floor ----------
  function zone(o, b, def, owner) {
    const at = o.at || b.pos;
    const th = addThreat({ shape: o.shape || 'zone', x: at.x, z: at.z, r: o.r ?? 2, r0: o.r0, len: o.len, w: o.w, yaw: o.yaw || 0, until: now() + (o.dur ?? 4) + (o.delay || 0), startAt: now() + (o.delay || 0), dps: o.dps || 0, slow: o.slow, dmg: (o.dps || 0), atk: def, o, owner, kind: 'zone', hitAt: now() + (o.delay || 0), tick: 0 });
    th.cancel = () => { th.dead = true; };
    if (!headless) { let m = o.mesh; if (typeof m === 'function') m = m(); if (m) { m.position.x = at.x; m.position.z = at.z; G.scene.add(m); th.mesh = m; } if (o.mark !== false && tele) th.mark = tele.add(th, o.color, { ...o, zone: true }); }
    zones.push(th); return th;
  }
  function stepZone(th, dt) {
    const t = now(), e = G.emp;
    if (t >= th.startAt && alive(e) && contains(th, e.pos.x, e.pos.z, 0)) {
      if (th.slow) { if (e.slow) e.slow(th.slow); else { e.slowMul = th.slow; e.slowUntil = t + .12; } }
      if (th.dps) { th.tick -= dt; if (th.tick <= 0) { th.tick = .3; hurtEmp(th.dps * .3, { atk: th.atk, soft: true, kb: 0, quietDodge: true, th, noStagger: true }); } }
      th.o.onStay?.(e, th, dt);
    }
    if (th.mesh && th.o.fade !== false) { const k = clamp((th.until - t) / .5, 0, 1); if (k < 1) th.mesh.scale.y = Math.max(.001, k); }
    if (th.dead || t >= th.until) { if (th.mesh) G.scene.remove(th.mesh); if (th.mark) tele.remove(th.mark); th.o.onEnd?.(th); drop(threats, th); return true; }
    return false;
  }

  function disposeObj(o) { o.traverse?.(m => { m.geometry?.dispose?.(); }); }

  // ---------- THE DELAYED BLOW FOR EVERYBODY (s7) ----------
  // Attacks that don't use A.windup themselves: button still down when the first blow is about to fall -> .30 s before it lands everything stands
  // dead still (attack, pose, missiles in the air, telegraph) until it's let go. Release -> impact is .30 s for all of them, so hands can learn it:
  // let go when you see the roll. While it hangs nobody can read when it comes: the release is the honest cue (born = now, reactions start there).
  const FREEZE_MAX = 1.2, REL = .30;
  // an attack that has looked at A.holding before its first blow does something of its own with the held button: hands off
  const mine = (A, x) => x.owner === A && !x.fired && !x.frozen && !(x.life <= 0);
  function gate(A, th) {
    const r = run; if (!th || !r || r.A !== A) return th; const F = A.frz;
    if (F && F.on) { catchIt(F, th, true); if (th.landing) catchIt(F, th.landing, true); return th; }
    if (F || A.wound || A.winding || r.auto || A.ownHold || A.def.hold === false) return th;
    const key = th.landing || th, left = key.shape === 'proj' || key.shape === 'wave' || key.shape === 'body' ? 0 : key.hitAt - now();
    A.wait4 = A.wait4 && A.wait4.hitAt <= key.hitAt ? A.wait4 : key;             // the first one to land decides
    if (left <= REL + .04 && A.t > .12) { if (A.down()) freeze(A, true); else { A.wound = true; } }
    return th;
  }
  function catchIt(F, x, hide) { x.frozen = true; F.items.push(x); drop(threats, x); if (hide && x.mark) { x.hid = x.mark.alpha; x.mark.alpha = 0; } }
  function freeze(A, hide) {
    const F = A.frz = { h: 0, on: true, items: [], calls: [] }; A.wound = true; A.winding = true; A.wait4 = null;
    for (const arr of [strikes, waves, projs, bodies]) for (const x of arr) if (mine(A, x)) catchIt(F, x, hide && x.shape !== 'proj');
  }
  const later = (A, f) => { if (A.frz && A.frz.on) { A.frz.calls.push(f); return true; } return false; };
  function stepFreeze(A, dt) {
    const F = A.frz, b = A.b;
    if (!F) { const w = A.wait4; if (!w || A.wound || A.winding) return false; if (w.dead || w.fired || A.ownHold || !A.down()) { if (w.dead || w.fired) A.wait4 = null; return false; } if (w.hitAt == null || w.hitAt - now() > REL) return false; freeze(A, false); return stepFreeze(A, dt); }
    if (!F.on) return false;
    if (F.tail == null && A.down() && F.h < FREEZE_MAX) {
      if (!F.told) { F.told = true; emit('hold', { id: A.def.id, atk: A.def }); b.rig?.hold?.(true); }
      F.h += dt; A._held = F.h; for (const x of F.items) { if (x.hitAt != null) x.hitAt += dt; if (x.endAt != null) x.endAt += dt; if (x.startAt != null) x.startAt += dt; if (x.until != null) x.until += dt; }
      return true;
    }
    if (F.tail == null) {                                                       // let go: from here it is always the same time to the blow
      if (F.told) b.rig?.hold?.(false); emit('release', { id: A.def.id, held: F.h, atk: A.def });
      let left = 9; for (const x of F.items) if (x.hitAt != null && x.shape !== 'proj' && x.shape !== 'wave' && x.shape !== 'body') left = Math.min(left, x.hitAt - now()); F.tail = F.h > .1 && left < .24 ? REL - left : 0;
    }
    if (F.tail > 0) { F.tail -= dt; for (const x of F.items) { if (x.hitAt != null) x.hitAt += dt; if (x.endAt != null) x.endAt += dt; if (x.startAt != null) x.startAt += dt; if (x.until != null) x.until += dt; } return true; }
    thaw(A);
    if (F.h > .15) A.power = 1 + .35 * clamp(F.h / FREEZE_MAX, 0, 1);
    for (const f of F.calls) f(); F.calls.length = 0; return false;
  }
  function thaw(A) { const F = A.frz; if (!F || !F.on) return; F.on = false; A.winding = false; for (const x of F.items) { x.frozen = false; if (x.gone || x.ended) continue; x.born = now(); threats.push(x); if (x.hid != null && x.mark) { x.mark.alpha = x.hid; x.mark.age = 0; x.hid = null; } } }

  // ---------- A: what an attack works with ----------
  function makeA(def, b, opts = {}) {
    const A = {
      def, b, t: 0, hits: 0, strikes: 0, landed: false, groups: {}, objs: [], _track: 0, _spin: 0, _lunge: null, btn: opts.btn || def.btn, combo: opts.combo || 0, power: opts.power || 1,
      get target() { return G.emp; },
      get dist() { const e = G.emp; return e ? Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z) : 99; },
      get near() { return this.dist < 4.2; },
      get holding() { this.ownHold = true; return this.down(); },
      down() { return opts.press?.holding ? !!opts.press.holding() : opts.hold ? !!opts.hold() : !!(G.input?.held?.(this.btn) ?? G.input?.down?.(this.btn)); },
      get held() { return this._held || 0; },
      predict(sec = .4) {
        const e = G.emp; if (!e) return fwd(4);
        const v = e.vel || { x: 0, z: 0 }; return { x: clamp(e.pos.x + v.x * sec, -hx(), hx()), z: clamp(e.pos.z + v.z * sec, -hz(), hz()) };
      },
      fwd, right: (d = 1) => ({ x: b.pos.x + Math.cos(b.yaw) * d, z: b.pos.z - Math.sin(b.yaw) * d }),
      angleTo: () => { const e = G.emp; return e ? Math.atan2(e.pos.x - b.pos.x, e.pos.z - b.pos.z) : b.yaw; },
      rand: (a = 0, c = 1) => a + (c - a) * rnd(),
      strike: o => gate(A, strike(o, b, def, A)), wave: o => gate(A, wave(o, b, def, A)), shoot: o => gate(A, shoot(o, b, def, A)), body: o => gate(A, body(o, b, def, A)), zone: o => zone(o, b, def, A),
      track(r) { A._track = r || 0; }, spin(r) { A._spin = r || 0; },
      face() { b.yaw = A.angleTo(); },
      lunge(dist, time = .4, o = {}) { A._lunge = { dist, time, t: 0, yaw: o.yaw ?? null, ease: o.ease || 'out' }; },
      stop() { A._lunge = null; A._spin = 0; A._track = 0; if (b.vel) b.vel.multiplyScalar?.(.2); },
      pose(p, time) { if (!later(A, () => b.rig?.pose?.(p, time))) b.rig?.pose?.(p, time); }, play(a, time) { if (!later(A, () => b.rig?.play?.(a, time))) b.rig?.play?.(a, time); },
      fx(n, p, o) { if (later(A, () => A.fx(n, p, o))) return; if (!headless) return G.fx?.spawn?.(n, p || b.pos, o || {}); },
      sfx(n, o) { if (later(A, () => A.sfx(n, o))) return; return G.sfx?.(n, { pos: b.pos, ...(o || {}) }); },
      say(t, o) { return G.say?.('boss', t, o || {}); },
      shake(n, t) { if (!later(A, () => G.shake?.(n, t))) G.shake?.(n, t); },
      add(obj) { if (!headless && obj) { G.scene.add(obj); A.objs.push(obj); } return obj; },
      remove(obj) { G.scene?.remove?.(obj); drop(A.objs, obj); },
      // a background task with the same helpers: goes on after the attack has ended (until reset / phase change / scene)
      fork(f) { const g = typeof f === 'function' ? f(A) : f; const k = { g, wait: 0, A, def, t: 0, stop() { k.dead = true; } }; forks.push(k); return k; },
      // windup you can hold (delayed swing) and feint out of. sec = normal windup, max = how long it can be held on top
      *windup(sec = .6, o = {}) {
        A.winding = true; let t = 0; sec *= opts.windupMul || 1;
        while (t < sec) t += (yield) || G.dt || 1 / 60;
        if (o.hold !== false) yield* holdPeak(o.max ?? 1.2, o.onHold);
        A.winding = false; A.wound = true; if (o.keepTrack !== true) A._track = 0; return A._held || 0;
      },
      recover() { A.recovering = true; }, cancelable(v = true) { A.canCombo = v; },
      *wait(s) { let left = s; while (left > 0) left -= (yield) || 0; },
      *tween(sec, f) { let k = 0; f(0); while (k < sec) { k += (yield) || G.dt || 1 / 60; f(clamp(k / sec, 0, 1)); } },
      // the delayed swing: hold the button to hold the blow (max seconds), returns how long it was held
      *charge(max = 1.2, onHold) { let h = 0; A.wound = true; while (A.down() && h < max) { h += (yield) || G.dt || 1 / 60; A._held = h; onHold?.(clamp(h / max, 0, 1)); } return h; },
      *grab(o = {}) {
        if (!A.wound && !A.winding && !A.strikes && !A.ownHold && def.hold !== false && A.t > .12 && A.down()) { A.wound = true; A.winding = true; yield* holdPeak(1.2); A.winding = false; }
        const delay = o.delay ?? .3, th = addThreat({ shape: 'grab', x: b.pos.x, z: b.pos.z, yaw: b.yaw, r: o.range ?? 3, angle: o.angle ?? 1.2, hitAt: now() + delay, endAt: now() + delay + .08, dmg: o.dmg || 0, unblockable: true, atk: def, o, kind: 'grab', delay });
        if (tele && o.mark !== false) th.mark = tele.add(th, o.color ?? 0xff2bd6, o);
        A.strikes++; let left = delay;
        while (left > 0) { left -= (yield) || G.dt || 1 / 60; th.x = b.pos.x; th.z = b.pos.z; th.yaw = b.yaw; }
        const e = G.emp; let got = false;
        if (alive(e) && contains(th, e.pos.x, e.pos.z, .15)) {
          if (e.inv > 0) emit('dodge', { emp: e, perfect: e.dodgeAt != null && now() - e.dodgeAt < .17, atk: def, th }); else got = true;
        }
        if (th.mark) tele.fire(th.mark, false); drop(threats, th);
        if (!got) return false;
        A.hits++; A.landed = true; e.grabbed = true; e.grabbedBy = b; e.grab?.(true); emit('grab', { emp: e, atk: def }); G.hitstop?.(.12); G.shake?.(.4, .3);
        o.onGrab?.(e);
        let h = o.hold ?? .9; const ahead = o.ahead ?? 1.5, up = o.up ?? 1.1;
        try { while (h > 0 && alive(e)) { h -= (yield) || G.dt || 1 / 60; if (o.at) { const p = o.at(e); e.pos.set(p.x, p.y ?? up, p.z); } else { e.pos.x = b.pos.x + Math.sin(b.yaw) * ahead; e.pos.z = b.pos.z + Math.cos(b.yaw) * ahead; e.pos.y = up; } } }
        finally { e.grabbed = false; e.pos.y = 0; e.grab?.(false); }
        if (o.dmg) hurtEmp(o.dmg, { atk: def, ignoreInv: true, kb: o.kb ?? 10, dir: { x: Math.sin(b.yaw), z: Math.cos(b.yaw) }, th });
        o.onThrow?.(e); return true;
      },
    };
    function* holdPeak(max, onHold) {
      let h = 0, told = false;
      while (A.down() && h < max) { if (!told) { told = true; emit('hold', { id: def.id, atk: def }); b.rig?.hold?.(true); } h += (yield) || G.dt || 1 / 60; A._held = h; onHold?.(clamp(h / max, 0, 1)); }
      if (told) b.rig?.hold?.(false); emit('release', { id: def.id, held: h, atk: def });
      if (h > .15) A.power = 1 + .35 * clamp(h / max, 0, 1); // held longer = hits harder
    }
    A._holdPeak = holdPeak;
    function fwd(d = 1, y = 0, side = 0) { return new THREE.Vector3(b.pos.x + Math.sin(b.yaw) * d + Math.cos(b.yaw) * side, y, b.pos.z + Math.cos(b.yaw) * d - Math.sin(b.yaw) * side); }
    A.forward = fwd;
    return A;
  }
  const rnd = () => (G.rng ? G.rng() : Math.random());

  // ---------- runner: one attack at a time, `yield s` waits s seconds, `yield` one frame (and returns dt) ----------
  function start(def, b = G.boss, opts = {}) {
    if (run) cancel('next');
    const A = makeA(def, b, opts); let gen;
    try { gen = def.run(G, b, A); } catch (e) { console.error('attack', def.id, e); return null; }
    A.owns = o => o.owner === A; A.opts = opts; A.press = opts.press || null; A.dmgMul = opts.dmgMul ?? 1;
    run = C.run = { def, A, gen, wait: 0, t: 0, done: false,
      get windup() { return !this.done && !!(A.winding || r_isAuto(this) || (A.wait4 && !A.wound && !A.wait4.fired)); },
      // the opening: marked by the attack itself, or everything it had has landed
      get recovering() { if (this.done) return true; if (A.recovering) return true; if (A.winding || !A.strikes || A.t < .3 || A._lunge) return false; for (const s of strikes) if (s.owner === A && !s.fired) return false; for (const s of bodies) if (s.owner === A) return false; for (const k of threats) if (k.kind === 'grab' && k.atk === def) return false; for (const s of projs) if (s.owner === A && s.age < .12) return false; return this.t - (A.lastStrikeAt ?? 0) > .12; }, get hits() { return A.hits; }, set hits(v) { A.hits = v; }, get landed() { return A.landed; }, set landed(v) { A.landed = v; } };
    if (G.run) { (G.run.used ||= {})[def.id] = (G.run.used[def.id] || 0) + 1; }
    emit('attack', { id: def.id, atk: def, A });
    stepRun(0); return run;
  }
  const r_isAuto = r => r.auto > 0;
  function stepRun(dt) {
    const r = run; if (!r) return; const A = r.A, b = A.b; A.t += dt; r.t += dt; G.dt = dt || G.dt || 1 / 60;
    if ((A.frz ? A.frz.on : A.wait4) && stepFreeze(A, dt)) return;
    if (A._track && !A._spin && G.emp) { const w = wrap(A.angleTo() - b.yaw); b.yaw = wrap(b.yaw + clamp(w, -A._track * dt, A._track * dt)); }
    if (A._spin) b.yaw = wrap(b.yaw + A._spin * dt);
    if (A._lunge) {
      const L = A._lunge, k0 = clamp(L.t / L.time, 0, 1); L.t += dt; const k1 = clamp(L.t / L.time, 0, 1), E = L.ease === 'in' ? k => k * k : L.ease === 'lin' ? k => k : k => 1 - (1 - k) ** 2.2;
      const d = L.dist * (E(k1) - E(k0)), y = L.yaw ?? b.yaw; b.pos.x = clamp(b.pos.x + Math.sin(y) * d, -hx() + .5, hx() - .5); b.pos.z = clamp(b.pos.z + Math.cos(y) * d, -hz() + .5, hz() - .5);
      if (k1 >= 1) A._lunge = null;
    }
    r.wait -= dt; let guard = 0;
    while (r.wait <= 1e-6 && guard++ < 200) {
      if (A.frz && A.frz.on) break;                          // frozen inside this very step
      let s; try { s = r.gen.next(dt); } catch (e) { console.error('attack', r.def.id, e); return finish('error'); }
      if (run !== r) return; // the attack ended itself (cancel inside)
      if (s.done) return finish('done');
      if (typeof s.value === 'number' && s.value > 0) {
        // the first long wait before anything was thrown IS the windup: it can be held and feinted, whoever wrote the attack
        if (!r.A.wound && !r.A.winding && !r.A.strikes && !r.A.autoed && s.value >= .3 && r.def.hold !== false) {
          r.A.autoed = true; r.auto = 1; const inner = r.gen, sec = s.value * (r.A.opts.windupMul || 1), AA = r.A;
          r.gen = (function* () { let t = 0; AA.winding = true; while (t < sec) t += (yield) || 1 / 60; AA.winding = false; r.auto = 0; let v = inner.next(0); while (!v.done) v = inner.next(yield v.value); })();
          r.gen.return = v => { try { inner.return?.(v); } catch (e) { } return { done: true, value: v }; };
          r.wait = 0; continue;
        }
        r.wait += s.value;
      } else { r.wait = 0; break; }
    }
  }
  function finish(why) {
    const r = run; if (!r) return; run = C.run = null; r.done = true; r.why = why; const A = r.A;
    if (why !== 'done') { try { r.gen.return?.(); } catch (e) { } }
    for (const o of A.objs) { G.scene?.remove?.(o); if (o.userData?.own) disposeObj(o); } A.objs.length = 0;
    emit('attackEnd', { id: r.def.id, atk: r.def, hits: A.hits, strikes: A.strikes, why, t: r.t });
    if (why === 'done' || A.strikes) seen[r.def.id] = Math.max(1, seen[r.def.id] || 0);
    if (A.strikes && !A.hits && why === 'done') emit('miss', { atk: r.def, reason: whyMiss(r) });
  }
  function cancel(why = 'cancel') {
    if (!run) return; const A = run.A;
    if (A.frz && A.frz.on) { const it = A.frz.items.slice(); thaw(A); for (const s of it) { if (s.shape === 'proj') { s.silent = true; s.life = -1; } else s.dead = true; } }
    if (why !== 'next') for (const s of strikes) if (s.owner === A && !s.fired) s.dead = true; // staggered: what hasn't fallen yet doesn't fall
    for (const s of bodies) if (s.owner === A) s.dead = true;
    finish(why);
  }

  // ---------- for the employees ----------
  // seconds until this threat would hit somebody standing at (x,z). Infinity: never. pad: safety margin in metres.
  function tHit(th, x, z, pad = .2) {
    const t = now();
    switch (th.shape) {
      case 'wave': { const d = Math.hypot(x - th.x, z - th.z), w = Math.max(0, th.startAt - t); if (d > th.maxR + pad || d < th.r - th.width / 2 - pad) return Infinity; return Math.max(0, w + (d - th.r - th.width / 2) / th.speed); }
      case 'proj': {
        if (th.lob) return Infinity; const px = x - th.x, pz = z - th.z, v2 = th.vx * th.vx + th.vz * th.vz; if (v2 < .01) return contains(th, x, z, pad + EMP_R) ? 0 : Infinity;
        const s = (px * th.vx + pz * th.vz) / v2; if (s < 0 || s > th.life + .1) return Infinity;
        const m = Math.hypot(px - th.vx * s, pz - th.vz * s), tol = th.r + EMP_R + pad + (th.homing ? Math.min(2.5, th.homing * s * 1.5) : 0); return m < tol ? Math.max(0, s - (th.r + EMP_R) / Math.sqrt(v2)) : Infinity;
      }
      case 'wall': { const s = Math.sin(th.yaw), c = Math.cos(th.yaw), f = (x - th.x) * s + (z - th.z) * c, r = (x - th.x) * c - (z - th.z) * s; if (f < -th.thick / 2 - pad || f > th.reach + pad || Math.abs(r) > th.halfW + pad || Math.abs(r - th.gap) < th.gapW / 2 - pad) return Infinity; return Math.max(0, Math.max(0, (th.startAt ?? 0) - t) + (f - th.thick / 2) / Math.max(th.speed, .5)); }
      case 'body': {
        const px = x - th.x, pz = z - th.z, v2 = th.vx * th.vx + th.vz * th.vz, d = Math.hypot(px, pz); if (d < th.r + EMP_R + pad) return 0; if (v2 < 1) return Infinity;
        const s = (px * th.vx + pz * th.vz) / v2; if (s < 0 || s > th.until - t + .2) return Infinity; return Math.hypot(px - th.vx * s, pz - th.vz * s) < th.r + EMP_R + pad ? Math.max(0, s - (th.r + EMP_R) / Math.sqrt(v2)) : Infinity;
      }
      default: {
        if (!contains(th, x, z, pad)) return Infinity;
        return Math.max(0, (th.hitAt ?? t) - t);
      }
    }
  }
  // the soonest threat that would hit (x,z) among those older than `react` seconds
  function danger(x, z, react = 0, pad = .2, horizon = 1.5) {
    let best = null, bt = horizon; const t = now();
    for (const th of threats) { if (t - th.born < react) continue; const h = tHit(th, x, z, pad); if (h < bt) { bt = h; best = th; } }
    return best ? { th: best, t: bt } : null;
  }
  // an employee's blow against the boss: true if it connected
  function meleeBoss(e, o) {
    const b = G.boss; if (!b) return false; const dx = b.pos.x - e.pos.x, dz = b.pos.z - e.pos.z, d = Math.hypot(dx, dz) - (b.radius ?? .9);
    if (d > (o.range ?? 1.6)) return false; if (Math.abs(wrap(Math.atan2(dx, dz) - e.yaw)) > (o.angle ?? 1.6) / 2 && d > .3) return false;
    const back = Math.abs(wrap(Math.atan2(-dx, -dz) - b.yaw)) > 2.1;
    hurtBoss(o.dmg * (back ? 1.15 : 1), { move: o.move, emp: e, back, pos: new THREE.Vector3(b.pos.x - dx / (Math.hypot(dx, dz) || 1) * (b.radius ?? .9), 1.4, b.pos.z - dz / (Math.hypot(dx, dz) || 1) * (b.radius ?? .9)), heavy: o.heavy }); return true;
  }
  const shootBoss = (e, o) => shoot({ ...o, enemy: true, emp: e, from: o.from || { x: e.pos.x, y: 1.35, z: e.pos.z } }, G.boss, null, null);

  function stepFork(k, dt) {
    if (k.dead) { try { k.g.return?.(); } catch (e) { } return true; }
    if (k.A && k.A.frz && k.A.frz.on) return false;
    k.t += dt; k.wait -= dt; let n = 0;
    while (k.wait <= 1e-6 && n++ < 200) { const s = k.g.next(dt); if (s.done) return true; if (typeof s.value === 'number' && s.value > 0) k.wait += s.value; else { k.wait = 0; break; } }
    return false;
  }
  const sweep = (arr, f, dt) => { for (let i = arr.length - 1; i >= 0; i--) { const o = arr[i]; let end; try { end = f(o, dt); } catch (e) { console.error('combat', o.atk?.id, e); end = true; drop(threats, o); } if (end) { const j = arr.indexOf(o); if (j >= 0) arr.splice(j, 1); } } };

  const C = {
    run: null, forks, contains, tHit, danger, start, cancel, makeA, hurtEmp, hurtBoss, meleeBoss, shootBoss, strikes, waves, projs, zones, bodies, tele,
    // for scenes, props, events: a blow without an attack around it
    strike: o => strike(o, G.boss, o.atk || null, null), shoot: o => shoot(o, G.boss, o.atk || null, null), wave: o => wave(o, G.boss, null, null), zone: o => zone(o, G.boss, null, null),
    update(dt) {
      watchRolls(); stepRun(dt); sweep(strikes, stepStrike, dt); sweep(waves, stepWave, dt); sweep(projs, stepProj, dt); sweep(bodies, stepBody, dt); sweep(zones, stepZone, dt); sweep(forks, stepFork, dt);
      tele?.update(dt);
    },
    reset() {
      if (run) finish('reset');
      for (const p of projs) { p.silent = true; if (p.mesh) G.scene.remove(p.mesh); } for (const z of zones) if (z.mesh) G.scene.remove(z.mesh);
      for (const k of forks) { try { k.g.return?.(); } catch (e) { } } forks.length = 0;
      strikes.length = waves.length = projs.length = bodies.length = zones.length = threats.length = 0; tele?.clear();
    },
  };
  G.combat = C;
  return C;
}
export const runAttack = (G, b, def, opts) => G.combat.start(def, b, opts);
