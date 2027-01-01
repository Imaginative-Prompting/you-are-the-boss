// EMPLOYEE VOICES + BARK DIRECTOR (s90)
// Every line in an employee's lines:{} is a recorded clip (assets/audio/emp/index.json: "<id>|<letters of the text>" -> file).
// This system decides WHEN they open their mouth (events, priorities, cooldowns, unheard lines first) and plays whatever
// anybody lets them say with G.say(id, text): in the room at the employee's head, or out of the laptop speaker if they're in the call.
const norm = s => String(s).toLowerCase().replace(/\[[^\]]*\]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
const BASE = 'assets/audio/emp/';
// kind: [priority, chance, own cooldown s, shared cooldown s]
const KIND = {
  die: [100, 1, 0, 0], win: [100, 1, 0, 0], announce: [100, 1, 0, 0], prepared: [88, 1, 0, 0], again: [88, 1, 0, 0], enter: [90, 1, 0, 0], lost: [85, 1, 0, 0], closed: [80, 1, 0, 0], phase2: [80, 1, 0, 0],
  call: [70, 1, 0, 0], lowhp: [60, .9, 20, 2.5], exhausted: [50, .7, 11, 3.5], tired: [50, .7, 11, 3.5], heal: [48, .8, 8, 3], hit: [55, .5, 6, 3.4], land: [40, .5, 8, 4], bigdodge: [35, .6, 9, 5],
  dodge: [30, .28, 9, 5.5], taunt: [25, .5, 11, 6.5], meeting: [15, 1, 6, 3], parry: [45, .6, 5, 2.5], count: [72, 1, 0, 0],
};
// what the player must hear to play it right: warnings, counts, a plan that breaks. These may talk over the boss
for (const k of ['incident1', 'incident2', 'incident3', 'guardbreak', 'broken', 'three', 'two', 'one', 'launch', 'jamhit', 'freeze', 'collect', 'wrong', 'late', 'teaHit', 'tea', 'resign', 'remind1', 'remind2', 'remind3', 'crash', 'umbrella', 'call', 'served', 'verdict', 'count', 'rounds']) KIND[k] = [82, 1, 0, 0];
let idx = null, G = null;
const st = { cur: null, curP: 0, curEnd: 0, last: {}, any: -9, boss: -9, heard: null, enterAt: 0, combo: 0, comboT: -9, low: false, streak: 0 };
const cap = new Map();

const idOf = who => {
  if (!who) return null;
  if (typeof who === 'object') return who.def?.id || who.id || null;
  if (who === 'emp' || who === 'employee') return G.emp?.def?.id || G.emp?.id || null;
  if (who === 'boss' || who === 'ceo' || who === 'clip') return null;
  return who;
};
const curId = () => G.emp ? (G.emp.def?.id || G.emp.id) : null;
const defOf = id => (G.emp && curId() === id && G.emp.def) || (G.employees || G.reg?.employees || []).find?.(e => e.id === id) || G.emp || {};
const find = (id, text) => { const e = idx && idx[id + '|' + norm(text)]; return e ? { url: BASE + e.f, dur: e.d, kind: e.k, text: e.t || text } : null; };

function preload(id) {
  if (!idx || !id || cap.has(id) || !G.audio?.preload) return; cap.set(id, 1);
  const u = []; for (const k in idx) if (k.startsWith(id + '|')) u.push(BASE + idx[k].f);
  try { G.audio.preload(u); } catch (e) { /* plays on demand */ }
}
const headPos = () => { const e = G.emp; if (!e) return null; const p = e.pos || e.obj?.position || e.position; return p ? { x: p.x, y: (p.y || 0) + 1.6, z: p.z } : null; };

function stop(f = .06) { if (st.cur) { try { st.cur.stop(f); } catch (e) { /* gone */ } st.cur = null; } G.speaking = null; }

function speak(id, text, o = {}) {
  const c = find(id, text); if (!c) return 0;
  const live = id === curId() && !o.call, now = G.rt || 0;
  const p = o.prio ?? (KIND[o.kind || c.kind]?.[0] ?? 40);
  if (live && !o.cine && p < 80 && now < st.boss - .1) return 0;       // the boss is talking: nobody talks over him
  if (st.cur && now < st.curEnd - .08) { if (p <= st.curP) return 0; stop(.05); }
  const opt = live ? { bus: 'voice', pos: () => headPos() || { x: 0, y: 1.6, z: 0 }, vol: o.vol ?? 1, duck: p >= 80 ? .5 : .25, rate: o.rate || 1 }
    : { bus: 'call', filter: o.dry ? undefined : 'laptop', vol: o.vol ?? .8, duck: .2 };
  if (id === 'replacement' && !opt.filter) opt.filter = 'os';
  if (o.flat || o.cine) { delete opt.pos; opt.bus = 'voice'; delete opt.filter; opt.vol = o.vol ?? 1; opt.duck = .6; if (id === 'replacement') opt.filter = 'os'; }
  try { st.cur = G.audio?.play?.(c.url, opt) || null; } catch (e) { st.cur = null; }
  st.curP = p; st.curEnd = now + c.dur; st.any = now; st.curId = id; st.live = live;
  G.speaking = { id, until: st.curEnd, live, text: c.text, dur: c.dur };
  G.bus.emit('speak', { id, dur: c.dur, live, text: c.text, kind: c.kind });
  return c.dur;
}

// unheard first, then the one heard longest ago
function pick(id, kind) {
  const L = defOf(id).lines?.[kind]; if (!L || !L.length) return null;
  const a = (Array.isArray(L) ? L : [L]).map(x => typeof x === 'string' ? x : x?.text).filter(Boolean); if (!a.length) return null;
  const h = st.heard; let best = null, bs = 1e18;
  for (const t of a) { const n = (h[id + '|' + norm(t)] || 0) + Math.random() * .6; if (n < bs) { bs = n; best = t; } }
  return best;
}
function bark(kind, o = {}) {
  const id = o.id || curId(); if (!id) return 0;
  const K = KIND[kind] || [70, 1, 0, 0], now = G.rt || 0;
  if (!o.force) {
    if (Math.random() > (o.chance ?? K[1])) return 0;
    if (now - (st.last[kind] ?? -99) < K[2] || (K[3] && now - st.any < K[3])) return 0;
    if (K[0] < 80 && now < st.boss) return 0;                         // the boss is talking: manners
    if (st.cur && now < st.curEnd - .05 && K[0] <= st.curP) return 0;
  }
  const text = pick(id, kind); if (!text) return 0;
  const key = id + '|' + norm(text); st.heard[key] = (st.heard[key] || 0) + 1; st.last[kind] = now; st.any = now;
  if (G.save) { G.save.heard = st.heard; st.dirty = true; }
  const c = find(id, text); st.said = null;
  G.say(id, text, { kind, dur: c?.dur, directed: true });                             // -> captions, chat, and our own 'say' handler below
  return st.said ?? (c?.dur || 1.2);
}

export default {
  id: 'empVoices', order: 63,
  init(g) {
    G = g; st.heard = (G.save && (G.save.heard ||= {})) || {};
    G.empVoice = { bark: (k, o) => defOf(o?.id || curId()).lines?.[k]?.length ? bark(k, o) || 1e-3 : 0, speak, find, stop, pick, preload, get speaking() { return G.speaking; } };
    fetch(BASE + 'index.json').then(r => r.json()).then(j => { idx = j; G.empVoice.index = j; preload(curId()); }).catch(() => { idx = {}; });
    // the shared brain says its lines at random: they go through the director instead (unheard first, manners, one at a time)
    const raw = G.say, STD = new Set(['hit', 'land', 'dodge', 'heal', 'exhausted', 'lowhp', 'phase2', 'taunt', 'die', 'enter']);
    G.say = (who, text, o) => {
      if (idx && o && o.emp && o.kind && !o.directed && STD.has(o.kind) && o.emp === G.emp) {
        if (o.kind === 'enter') { if (st.enterDone) return; st.enterDone = true; st.enterAt = 0; }
        try { return bark(o.kind, { chance: 1 }); } catch (e) { console.warn('empVoices say', e); }
      }
      return raw(who, text, o);
    };
    const on = (n, f) => G.bus.on(n, d => { try { f(d || {}); } catch (e) { console.warn('empVoices', n, e); } });
    const mine = d => !d.emp || d.emp === G.emp;
    on('say', d => {
      const id = idOf(d.who);
      if (!id) { if (d.who === 'boss' || d.who === 'ceo' || d.who === 'clip') st.boss = (G.rt || 0) + Math.min(6, d.dur || String(d.text || '').length * .062 + .3); return; }
      if (d.kind && id === curId()) st.last[d.kind] = G.rt || 0;
      if (d.kind === 'enter' || find(id, d.text)?.kind === 'enter') { st.enterDone = true; st.enterWho = id; st.enterT = G.rt || 0; }   // the entrance scene already said hello
      if (d.voice === false) return;
      st.said = speak(id, d.text, d);
    });
    on('empEnter', d => { const id = idOf(d.emp) || curId(); st.last = {}; st.streak = 0; st.combo = 0; st.low = false; preload(id); st.enterAt = (G.rt || 0) + .55; st.enterDone = st.enterWho === id && (G.rt || 0) - st.enterT < 15; });
    on('dodge', d => { if (!mine(d)) return; st.streak++; if (d.perfect && st.streak >= 2 || st.streak >= 3) { if (!bark('bigdodge')) bark('dodge', { chance: .75 }); st.streak = 0; } else bark('dodge'); });
    on('hit', d => {
      if (!mine(d)) return; st.streak = 0; const e = G.emp; const hp = e ? (e.hp ?? 1) / (e.maxHp ?? e.hpMax ?? e.def?.hp ?? 100) : 1; if (hp <= 0) return;
      if (st.cur && st.live && (G.rt || 0) < st.curEnd && (d.dmg || 0) > 24 && st.curP < 100) stop(.03);          // a real blow knocks the sentence out of them
      if (hp < .34 && !st.low && defOf(curId()).lines?.lowhp) { st.low = true; if (bark('lowhp', { chance: 1 })) return; }
      later(.38, () => bark('hit', { chance: Math.min(.95, .4 + (d.dmg || 20) / 60) }));
    });
    on('heal', d => { if (mine(d)) later(.15, () => bark('heal')); });
    on('exhausted', d => { if (mine(d)) later(.2, () => bark('exhausted') || bark('tired')); });
    on('bossHurt', () => { const n = G.rt || 0; st.combo = n - st.comboT < 1.6 ? st.combo + 1 : 1; st.comboT = n; if (st.combo >= 2) later(.35, () => { const c = .3 + st.combo * .15; if (defOf(curId()).lines?.land?.length) bark('land', { chance: c }); else bark('taunt', { chance: c }); }); });
    on('half', () => { stop(.2); });
    on('phase', d => { if (d.n === 2 || d.phase === 2) later(1.6, () => bark('phase2', { chance: 1 })); });
    on('empDead', d => { if (d.emp?.peaceful) return; st.q = []; if ((G.rt || 0) - (st.last.die ?? -9) < 2) return; stop(.02); const id = idOf(d.emp) || curId(); later(.45, () => bark('die', { force: true, id })); });
    on('state', d => { if (d.to === 'title') { stop(.2); st.q = []; } });
  },
  update(g, dt, raw) {
    const now = G.rt || 0, r = raw || dt || .016;
    if (st.enterAt && now >= st.enterAt && G.state === 'fight') { st.enterAt = 0; if (!st.enterDone && now > st.boss - .2) { st.enterDone = true; bark('enter', { force: true }); } else if (!st.enterDone) st.enterAt = st.boss + .15; }
    if (st.q?.length) for (const q of st.q.slice()) if ((q.t -= r) <= 0) { st.q.splice(st.q.indexOf(q), 1); q.f(); }
    const talking = st.cur && now < st.curEnd;
    if (!talking && G.speaking && now >= G.speaking.until) { G.speaking = null; st.cur = null; }
    if (G.emp) { const want = talking && st.live ? .35 + .65 * (G.audio?.level?.('voice') ?? Math.abs(Math.sin(now * 17))) : 0; G.emp.talking = (G.emp.talking || 0) + (want - (G.emp.talking || 0)) * Math.min(1, r * 22); }
    if (st.dirty && now - (st.saved || 0) > 6) { st.saved = now; st.dirty = false; try { G.saveNow?.(); } catch (e) { /* private mode */ } }
    // small talk: if nobody has said anything for a while and they're circling, they fill the silence, like people do
    if (G.state === 'fight' && G.emp && (G.emp.hp ?? 1) > 0 && now - st.any > 11 && now > st.boss) bark('taunt', { chance: Math.min(1, r * .35) });
  },
};
function later(t, f) { (st.q ||= []).push({ t, f }); }
