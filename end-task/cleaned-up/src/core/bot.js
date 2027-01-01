// PLAYERS: programs that play the BOSS. (owner: S98)  ?bot=mid in the browser, createSim({bot:'mid'}) in node.
//
// They press what a hand can press (I.press / I.setMove of input.js), they see only what a person sees (where somebody is, what
// his body is doing, his two bars, which of your attacks are ready) and they see it LATE. So what comes out of them means something.
//
//   idle            hands off the controller
//   masher          random buttons
//   novice          walks up, presses what comes to mind, no plan
//   mid             right attack for the distance, only taps
//   good            a good soulslike player on the first evening: varies the hold, waits for the roll, chases heals and tired people
//   expert          the same player ten runs later: knows what every attack is worth in which situation, feints, cuts off exits
//   turtle          the cheap way: keeps away and only hits whoever has just missed
//   spam:<attack>   the other cheap way: one favourite attack, again and again (spam:light = one favourite button)
//
//   makeBot(name, G, {weights:{attackId:n}, knowledge, fresh})  ->  {name, update(dt), dump(), log}
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const BTN = { swing:'light', light:'light', slam:'heavy', heavy:'heavy', soft:'range', range:'range', grab:'room', room:'room' };
const HOLDS = [0, .35, .7, 1.05];

const KINDS = {
  //         sees after   thinks every   plan 0..1   hold: how often it isn't a tap   catch: waits for the roll   feint   nerve = how much a price scares it
  idle:   { react:.30, think:9,   plan:0,   hold:0,   catch:0,   feint:0,   move:'none' },
  masher: { react:.30, think:.22, plan:0,   hold:.15, catch:0,   feint:0,   move:'mash' },
  novice: { react:.34, think:.55, plan:.25, hold:.08, catch:0,   feint:0,   move:'close' },
  mid:    { react:.27, think:.32, plan:.6,  hold:0,   catch:0,   feint:0,   move:'range' },
  good:   { react:.23, think:.20, plan:.85, hold:.45, catch:.45, feint:.08, move:'range' },
  expert: { react:.21, think:.13, plan:1,   hold:.55, catch:.65, feint:.16, move:'range' },
  turtle: { react:.23, think:.10, plan:1,   hold:0,   catch:0,   feint:0,   move:'away' },
  spam:   { react:.27, think:.12, plan:0,   hold:0,   catch:0,   feint:0,   move:'close' },
};

// what a player has learned about each attack. Shared by all bots of one process: that is "the same player, ten runs later".
const BOOK = {};
export const bookOf = () => BOOK;

function traits(a) {
  if (a._traits) return a._traits;
  const s = ((a.tip || '') + ' ' + (a.desc || '')).toLowerCase(), m = r => r.test(s) ? 1 : 0;
  return a._traits = {
    roll: m(/roller|roll|dodg|early|second beat|delay/), heal: m(/heal|coffee|flask|drink|runner|running|far|long/), hug: m(/hug|close|around|behind|near|melee/),
    stam: m(/stamina|tired|beats/), space: m(/space|zone|area|cut off|floor|room/), exh: m(/exhaust|slow|huge|punish/),
  };
}

export function makeBot(name = 'mid', G, opts = {}) {
  if (typeof G === 'function' || !G) { opts = opts || {}; G = opts.G || globalThis.G; }
  const [kind, arg] = String(name).split(':');
  const P = Object.assign({}, KINDS[kind] || KINDS.mid, opts.tune || {});
  let rng = null; { let s = ((opts.seed ?? (G?.seed || 7)) * 7919 + 13) >>> 0; rng = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const book = opts.fresh ? {} : opts.knowledge || BOOK;
  const page = id => book[id] || (book[id] = { n:0, dmg:0, wind:.8, len:1.8, d:[{ n:0, v:0 }, { n:0, v:0 }, { n:0, v:0 }], s:{}, h:HOLDS.map(() => ({ n:0, v:0 })) });
  const film = []; let t = 0, nextThink = .5, cur = null, wait = null, last = [], strafe = 1, strafeT = 0, seenEmp = null, cheer = 0;
  const log = { used:{}, held:0, caught:0, feints:0, presses:0 };
  const pick = a => a[Math.floor(rng() * a.length) % a.length];

  // ---- eyes: one frame of the world, looked at `react` seconds later
  const inp = () => opts.input || (G.boss?.isBoss && G.bossInput) || G.input;
  function look() {
    const e = G.emp, b = G.boss; if (!e || !b) return null;
    const S = String(e.state || '').toLowerCase(), m = e.cur?.m, dx = e.pos.x - b.pos.x, dz = e.pos.z - b.pos.z;
    const over = m && S === 'attack' && e.t > (m.windup || 0) + (m.active || .1);                       // his swing is over: arms down, he can't do anything yet
    return { t, x:e.pos.x, z:e.pos.z, d:Math.hypot(dx, dz), hp:e.hp, sta:(e.st ?? e.stamina ?? 100) / (e.maxSt ?? e.maxStamina ?? 100),
      roll:S === 'roll', heal:S === 'heal', exh:S === 'exhausted' || S === 'gasp', rec:!!over || /recover|whiff/.test(S), atk:(S === 'attack' || S === 'script') && !over, down:/hurt|down|stagger|grabbed/.test(S), dead:!!e.dead || S === 'dead' || S === 'enter' };
  }
  function see() { const want = t - P.react; let i = film.length - 1; while (i > 0 && film[i].t > want) i--; return film[i]; }
  const situation = v => v.exh ? 'exh' : v.heal ? 'heal' : v.down ? 'down' : v.rec ? 'rec' : v.atk ? 'atk' : v.roll ? 'roll' : v.sta < .3 ? 'low' : 'free';
  const zone = d => d < 4 ? 0 : d < 8 ? 1 : 2;

  // ---- what every button × direction would give right now (exactly what the HUD shows: b.pick)
  const attackList = ph => { const A = G.attacks; return Array.isArray(A) ? A.filter(a => [].concat(a.phase || 1).includes(ph)) : A?.[ph] || []; };
  function moves() {
    const b = G.boss, out = [], got = new Set();
    const add = (a, btn, dir) => { if (a && !got.has(a.id)) { got.add(a.id); out.push({ a, btn, dir }); } };
    if (typeof b.pick === 'function') { for (const btn of ['light', 'heavy', 'range', 'room']) for (const dir of ['n', 'f', 's', 'b']) { let a = null; try { a = b.pick(btn, dir); } catch { } add(a, btn, dir); } }
    if (!out.length) for (const a of attackList(b.phase || 1)) { const btn = BTN[a.btn] || a.btn; if (btn && !((b.cdLeft?.(a) ?? 0) > 0)) add(a, btn, ({ neutral:'n', forward:'f', back:'b', side:'s' })[a.dir] || a.dir || 'n'); }
    if ((b.synergy ?? 0) >= 1 && P.plan > .3) { const u = b.pick?.('ult', 'n'); if (u) add(u, 'ult', 'n'); }
    return out;
  }
  // can he press now? free, or the last blow has landed and the next one would flow out of it (chains)
  const busy = () => { const b = G.boss; if (typeof b.free !== 'function') return !!(b.atk || b.busy); if (b.free()) return false; return !(b.recovering?.() && (b.chain || 0) < 3); };

  function worth(m, v) {
    const p = page(m.a.id), T = traits(m.a), S = situation(v), z = zone(v.d);
    // what the move list and common sense say
    let s = 10;
    if (S === 'heal') s += T.heal * 16 + (m.btn === 'range' ? 8 : 0) - p.wind * 6;
    if (S === 'exh' || S === 'down') s += T.exh * 14 + (m.btn === 'heavy' ? 7 : 0) + (m.btn === 'room' && z === 0 ? 3 : 0);
    if (S === 'rec' || S === 'atk') s += (m.btn === 'light' ? 7 : 0) - p.wind * 9;
    if (S === 'low') s += T.stam * 8 + T.roll * 6;
    if (S === 'free' || S === 'roll') s += T.roll * 6 + T.space * 4;
    if (z === 0) s += T.hug * 8 + (m.btn === 'light' ? 4 : 0);
    if (z === 1) s += (m.btn === 'heavy' ? 2 : 0) + (m.dir === 'f' ? 4 : 0);
    if (z === 2) s += T.heal * 6 + T.space * 4 + (m.btn === 'range' ? 8 : m.btn === 'light' ? -10 : 0);
    // what experience says. The more of it, the more it counts.
    const know = P.plan * p.n / (p.n + 5);
    if (know > 0) {
      const dz = p.d[z], sz = p.s[S], base = p.dmg / Math.max(1, p.n);
      const e = (dz.n * dz.v + 3 * base) / (dz.n + 3) * .5 + ((sz ? sz.n * sz.v : 0) + 3 * base) / ((sz ? sz.n : 0) + 3) * .5;
      s = s * (1 - know) + know * (e * 1.5 / Math.max(.8, p.len) * 1.6 + 2);
    }
    if (P.plan > .7) for (let i = 0; i < last.length; i++) if (last[last.length - 1 - i] === m.a.id) s *= i === 0 ? .35 : i === 1 ? .6 : .85;       // never the same thing twice in a row: they learn it
    if (opts.weights) s *= .3 + (opts.weights[m.a.id] || 0);
    return s;
  }

  function choose(v) {
    const ms = moves(); if (!ms.length) return null;
    if (kind === 'masher') return pick(ms);
    if (kind === 'spam') {
      const own = ms.filter(m => m.a.id === arg); if (own.length) return own[0];
      if (BTN[arg]) return ms.find(m => m.btn === BTN[arg] && m.dir === 'n') || null;
      const there = [1, 2].some(p => p === (G.boss.phase || 1) && attackList(p).some(a => a.id === arg)); if (there) return null;           // it's on cooldown: he waits for it
      if (!cheer) { const l = attackList(G.boss.phase || 1); cheer = (l[Math.floor(rng() * l.length)] || {}).id; }                       // the other form: a new favourite
      return ms.find(m => m.a.id === cheer) || null;
    }
    if (kind === 'turtle') {
      if (!(v.rec || v.exh || (v.heal && v.d < 9))) return null;
      return ms.sort((x, y) => page(x.a.id).wind - page(y.a.id).wind || (x.btn === 'light' ? -1 : 1))[0];
    }
    const w = ms.map(m => Math.max(.01, worth(m, v))), hot = .6 + P.plan * 3.4; let sum = 0;
    for (let i = 0; i < w.length; i++) { w[i] = Math.pow(w[i], hot); sum += w[i]; }
    let r = rng() * sum; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return ms[i]; }
    return ms[ms.length - 1];
  }

  function press(m, v) {
    const I = inp(); let hold = .05, mode = 'tap', hi = 0;
    const S = situation(v), rush = S === 'heal' || S === 'rec' || S === 'down';
    if (!rush && rng() < P.catch) { mode = 'catch'; hold = 1.15; hi = 3; }
    else if (!rush && rng() < P.hold) {
      const p = page(m.a.id);
      if (P.plan >= 1 && rng() > .3) { let best = -1; p.h.forEach((h, i) => { const u = (h.n * h.v + 12) / (h.n + 1) + 4 * Math.sqrt(Math.log(2 + p.n) / (h.n + 1)); if (u > best) { best = u; hi = i; } }); }
      else hi = 1 + Math.floor(rng() * 3);
      hold = HOLDS[hi] + .05; mode = hi ? 'hold' : 'tap';
    } else if (kind === 'masher') hold = .05 + rng() * .4;
    if (m.dir === 'n') I.setMove?.(0, 0);
    I.press(m.btn, hold, m.dir);
    log.presses++; log.used[m.a.id] = (log.used[m.a.id] || 0) + 1; last.push(m.a.id); if (last.length > 5) last.shift();
    cur = { id:m.a.id, t0:t, hi, mode, z:zone(v.d), S, dmg:0, taken:0, rolls:0, btn:m.btn, until:t + hold, sawRoll:0, imp:0 };
    if (mode !== 'tap') log.held++;
  }
  const letGo = () => { const I = inp(); if (I.release) I.release(cur.btn); else I.press(cur.btn, .001); cur.mode = 'let'; };

  function think(v) {
    const b = G.boss;
    if (kind === 'idle') return;
    if (busy()) {
      if (cur && cur.mode === 'catch') {                               // the button is down, he's waiting for the roll
        if (v.roll && !cur.sawRoll) { cur.sawRoll = t; log.caught++; wait = t + .06 + rng() * .06; }
        if (v.exh || (cur.sawRoll && t >= (wait || 0))) letGo();
      } else if (cur && P.feint && !cur.feint && t - cur.t0 > .3 && t - cur.t0 < .6 && v.sta < .55 && !v.exh && rng() < P.feint * P.think * 8) { cur.feint = 1; log.feints++; inp().press('feint', .05); }
      return;
    }
    if (cur && t - cur.t0 > .25) done();
    // the third in a row leaves him winded: a player who knows that only goes on when it's worth it
    if (!b.free?.() && (b.chain || 0) >= 2 && P.plan > .5 && !/exh|down|heal/.test(situation(v)) && rng() < .8) return;
    const m = choose(v); if (!m) return;
    // in reach? somebody who knows the attack waits until it can land, everybody else just swings
    if (P.plan > .5 && kind !== 'turtle') { const p = page(m.a.id), z = zone(v.d); if (m.btn === 'light' && z === 2 && v.d > 9 && rng() < .85) return; if (p.n > 6 && p.d[z].n > 3 && p.d[z].v < 1 && rng() < .7) return; }
    if ((kind === 'novice' || kind === 'spam') && m.btn === 'light' && v.d > 6.5) return;
    press(m, v);
  }
  function done() {
    const c = cur; cur = null; if (!c) return; const p = page(c.id), len = clamp(t - c.t0, .3, 8), v = c.dmg - c.taken * .07;      // he has 1000, they have 100: ten points of mine for one of theirs
    p.n++; p.dmg += v; p.len += (len - p.len) / Math.min(p.n, 12); if (c.imp) p.wind += (c.imp - (c.hi ? HOLDS[c.hi] : 0) - p.wind) / Math.min(p.n, 12);
    const up = o => { o.n++; o.v += (v - o.v) / Math.min(o.n, 25); };
    up(p.d[c.z]); up(p.s[c.S] || (p.s[c.S] = { n:0, v:0 })); up(p.h[c.hi]);
  }

  function steer(v) {
    const I = inp(); if (!I?.setMove) return; if (cur && t - cur.t0 < .12) return;
    if (t > strafeT) { strafeT = t + .7 + rng() * 1.4; strafe = rng() < .5 ? -1 : 1; }
    let x = 0, y = 0;
    if (P.move === 'mash') { x = strafe * (rng() < .5 ? 1 : 0); y = rng() < .7 ? 1 : -1; if (rng() > .08) return; }
    else if (P.move === 'close') { y = v.d > 2.6 ? 1 : 0; }
    else if (P.move === 'away') { y = v.d < 11 ? -1 : 0; x = strafe * .5; }
    else if (P.move === 'range') {
      if (v.heal || v.exh || v.down) y = 1;                              // that's the moment: go
      else if (v.d > 6) y = 1; else if (v.d < 2.4) { y = -.7; x = strafe * .7; } else { x = strafe * .8; y = .25; }
    }
    I.setMove(x, y);
  }

  const bot = {
    name, kind, log, book, tune:P,
    dump:() => JSON.parse(JSON.stringify(book)),
    update(a, b) {
      const dt = typeof a === 'number' ? a : typeof b === 'number' ? b : 1 / 60; t += dt;
      if (G.state !== 'fight' || !G.emp || !G.boss) { if (film.length) { film.length = 0; cur = null; inp()?.setMove?.(0, 0); } nextThink = t + .3; return; }
      if (G.emp !== seenEmp) { seenEmp = G.emp; film.length = 0; last.length = 0; cur = null; }
      const now = look(); if (now) { film.push(now); if (film.length > 60) film.shift(); }
      const v = see(); if (!v || v.dead || kind === 'idle') return;
      if (t >= nextThink) { nextThink = t + P.think * (.75 + rng() * .5); think(v); }
      steer(v);
    },
  };
  G?.bus?.on?.('hit', d => { const id = d.atk?.id ?? d.atk; if (cur && (!id || id === cur.id)) cur.dmg += d.dmg || 0; else if (id && book[id]) { const p = book[id]; p.dmg += d.dmg || 0; for (const o of p.d) if (o.n) o.v += (d.dmg || 0) / Math.min(o.n, 25) / 3; } });
  G?.bus?.on?.('bossHurt', d => { if (cur) cur.taken += d.dmg || 0; });
  G?.bus?.on?.('impact', () => { if (cur && !cur.imp) cur.imp = t - cur.t0; });
  G?.bus?.on?.('empDead', () => { if (cur) done(); });
  return bot;
}
export const createBot = (kind, seed, opts = {}) => makeBot(kind, opts.G || globalThis.G, Object.assign({ seed }, opts));
export const BOTS = Object.keys(KINDS);
export default makeBot;
