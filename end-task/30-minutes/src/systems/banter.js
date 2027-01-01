// BANTER (s92): the call talks about what YOU just did, not about the weather. No line without a reason, unheard lines first, remembered across runs.
//   somebody goes dark  -> what killed them, how (mid sip, one hit short, twelve seconds), what this colleague thinks of that colleague, the automatic reply of the dead one
//   a new run           -> who sat in your chair last time, how often you've read them this announcement
//   things break        -> Tally reads out the real bill
//   half a minute later -> Desmond, whose connection is a bit behind
//   you crash, wait, cancel, hit somebody who is drinking, let somebody finish the coffee, string four hits together -> somebody can't not mention it
import { PEOPLE, BY_ATTACK, HOW, DID, BILL, AGAIN, EXCEO, LATE } from '../writing/employees.js';
import EXTRA from '../data/lines_emp.js';
import { pick } from '../text/lines.js';

// spoken lines that name somebody: only true while that is true
const fighting = id => idOf(G.emp) === id, gone = id => (G.run?.dead || []).includes(id), inCall = id => crew().includes(id);
const ONLY = { 'Close him, Kevin': () => fighting('intern'), 'Who is Kevin': () => fighting('intern'), 'I have a hard stop after Bra': () => fighting('sales') || inCall('sales'), 'Everybody breathe': () => fighting('sales') || inCall('sales'),
  'Use I statements': () => fighting('helpdesk'), 'I am writing off Bradley': () => gone('sales'), 'Somebody has to staple Rhond': () => gone('rhonda'), 'Somebody is not on mute': () => inCall('marketing'), 'Wait, for me it is still Kev': () => gone('intern'),
  'That window was eighteen': () => st.bill >= 18400, 'And that was the other w': () => st.bill >= 36800, 'That was my favorite desk': () => st.bill > 9000,
  'We are already two people': () => (G.run?.dead || []).length === 2 };
const may = t => { for (const k in ONLY) if (t.startsWith(k.slice(0, 20))) return ONLY[k](); return true; };
// some people type the way they talk to a judge
const PROPER = new Set(['assistant', 'legal', 'copyroom', 'accountant', 'hr']);
const typed = (who, t) => !PROPER.has(who) || t.startsWith('@') ? t : (t[0].toUpperCase() + t.slice(1)).replace(/([a-zA-Z0-9])$/, /^(did|does|do|is|are|am|can|could|who|what|why|how|was|were|should|has|have|will|would|so who|so do)\b/i.test(t) && !/^(who|what) (is|was) .*,/.test(t) ? '$1?' : '$1.').replace(/\bi\b/g, 'I').replace(/([.?!]) ([a-z])/g, (m, a, b) => a + ' ' + b.toUpperCase());

let G = null; const q = []; const st = {};
const now = () => G.rt || 0;
const idOf = e => e && (e.def?.id || e.id) || null;
const first = id => PEOPLE[id]?.first || String(G.employees.find(e => e.id === id)?.name || 'Somebody').toLowerCase().replace(/^the /, '').replace(/\b[a-z]/g, c => c.toUpperCase()).split(' ')[0];
const money = n => Math.round(n).toLocaleString('en-US');
const rnd = a => a[Math.floor(Math.random() * a.length) % a.length];
// who is still in the call: later in the list than the one who's fighting, and somebody who was invited at all
function crew() {
  const R = G.run; if (!R?.list) return [];
  const me = idOf(G.emp), dead = R.dead || [], A = G.chat?.left;
  return R.list.slice((R.index || 0) + 1).map(idOf).filter(i => i && i !== me && i !== 'nightguard' && !dead.includes(i) && !A?.has?.(i) && !G.employees.find(e => e.id === i)?.guest);
}
const heard = () => (G.save.banter ||= {});
const key = t => t.slice(0, 26);
// the ones that can be said right now by somebody who's there; unheard first
function choose(list, c, vars) {
  let best = null, bs = 1e9; const H = heard();
  for (const l of list || []) {
    const who = typeof l === 'string' ? 'any' : l.who, text = typeof l === 'string' ? l : l.text;
    if (who !== 'any' && !c.includes(who)) continue; if (who === 'any' && !c.length) continue;
    const s = (H[key(text)] || 0) * 10 + Math.random() * 3 - (who !== 'any' ? 1.2 : 0); if (s < bs) { bs = s; best = { who, text }; }
  }
  if (!best) return null; H[key(best.text)] = (H[key(best.text)] || 0) + 1;
  if (best.who === 'any') { const f = c.filter(i => i !== st.lastWho); best.who = rnd(f.length ? f : c); }
  best.text = typed(best.who, fill(best.text, vars)); return best;
}
const fill = (t, v) => v ? t.replace(/\{(\w+)\}/g, (m, k) => v[k] != null ? v[k] : m) : t;
const L8 = [], later = (s, f) => L8.push({ t: now() + s, f });
function post(who, text, delay = 0, o) { q.push({ t: now() + delay, who, text, o }); st.lastWho = who; }
function line(list, delay, vars, o) { const c = crew(), l = choose(list, c, vars); if (l) post(l.who, l.text, delay, o); return l; }
// something you did. Each kind has its own long pause, all together a short one
function did(kind, vars, chance = 1) {
  if (G.state !== 'fight' || now() < (st.quiet || 0) || now() < (st.cd[kind] || 0) || Math.random() > chance) return;
  if (line(DID[kind], .3 + Math.random() * .5, vars)) { st.cd[kind] = now() + 38 + Math.random() * 30; st.quiet = now() + 6; }
}
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

// the plain running commentary (texts: s91, src/text/lines.js 'chat.*'), only when nobody has anything better to say
function gen(k, chance = 1, ctx, gap = 3.6) {
  if (G.state !== 'fight' || G.practice || now() < (st.quiet || 0) || now() < (st.genAt || 0) || Math.random() > chance) return false;
  const c = crew(); if (!c.length) return false; const e = G.emp?.def || {}, f = c.filter(i => i !== st.lastWho), who = rnd(f.length ? f : c);
  const l = pick('chat.' + k, { name: e.name && first(idOf(G.emp)), first: first(idOf(G.emp)), title: e.title, years: e.years, ...ctx }); if (!l?.t) return false;
  post(who, typed(who, l.t), .15 + Math.random() * .4); st.genAt = now() + gap + Math.random() * 2.5; st.said = now(); return true;
}

export default {
  id: 'banter', order: 64,
  init(g) {
    G = g; Object.assign(st, { cd: {}, quiet: 0, log: [], hurt: 0, hits: 0, streak: 0, lastAtk: 0, talkAt: 0, spoke: -9, prev: 'idle', bill: 0, healT: 0 });
    for (const e of G.employees || []) { const x = EXTRA[e.id]; if (!x) continue; const L = e.lines ||= {}; for (const k in x) if (!L[k]?.length) L[k] = x[k]; }
    const on = (n, f) => G.bus.on(n, d => { try { f(d || {}); } catch (e) { console.warn('banter', n, e); } });

    on('run', () => { q.length = 0; L8.length = 0; st.recent = []; st.said = now(); st.log.length = 0; st.cd = {}; st.loud = null; st.saidAlone = false; st.bill = 0; st.ex = G.save.lastWinner || null; st.begun = false; });
    on('fight', d => {
      st.fightAt = now(); st.hurt = 0; st.hits = 0; st.streak = 0; st.lastAtk = now(); st.talkAt = now() + 9 + Math.random() * 6;
      if (st.begun || (d.index || 0) > 0 || G.practice) return; st.begun = true; const n = G.save.runs || 1, c = crew(); let t = 2;
      if (st.ex && PEOPLE[st.ex]) {
        if (c.includes(st.ex) && Math.random() < .6) { const e = rnd(EXCEO), a = rnd(c.filter(i => i !== st.ex)); if (a) { post(a, fill(e[0], { x: first(st.ex).toLowerCase() }), t); post(st.ex, e[1], t + 2.4); t += 6; } }
        else if (line((PEOPLE[st.ex].ceo || []).filter(l => l.who !== st.ex), t)) t += 5;
      }
      const A = AGAIN[n] || (n > 10 && n % 5 === 0 ? [{ who: 'any', text: 'number ' + n + '. he still says "good" like he means it' }] : null);
      if (A) for (const l of A) { if (l.who !== 'any' && !crew().includes(l.who)) continue; const c2 = crew().filter(i => i !== st.lastWho); const who = l.who === 'any' ? rnd(c2.length ? c2 : crew()) : l.who; if (who) { post(who, typed(who, l.text), t); t += 2.6; } }
      if (t <= 2) { const c3 = crew(); for (let i = 0; i < 2 && c3.length; i++) { const l = pick('chat.open', {}), who = c3[(i * 3 + n) % c3.length]; if (l?.t) post(who, typed(who, l.t), 1.2 + i * 2.2); } t = 6; }
      st.quiet = now() + t + 2;
    });
    on('attack', d => {
      st.lastAtk = now(); st.healT = 0; const a = d.atk || {}, id = d.id || a.id; if (!id || a.internal) return; const name = String(a.name || id).toLowerCase();
      const S = G.run ? (G.run.chatSeen ||= {}) : {}, isNew = !S[id]; S[id] = (S[id] || 0) + 1; st.recent = [...(st.recent || []).slice(-4), id];
      const n = st.recent.filter(x => x === id).length;
      if (n >= 3) gen('repeat', .55, { atk: name, n: S[id] }); else if (isNew && (G.fightT || 0) > 6) later(1.1, () => gen('new', .3));
    });
    on('miss', () => later(.25, () => gen('miss', .3)));
    on('exhausted', () => gen('exhausted', .6));
    on('phase', d => { if (d.n === 2) later(2.5, () => { st.quiet = 0; gen('half', 1, null, 2); later(3, () => gen('half', 1, null, 2)); later(6.5, () => gen('half', .7)); }); });
    on('hit', d => {
      if (d.emp && d.emp !== G.emp) return; st.hits++; st.streak++; st.how = st.prev; const id = idOf(G.emp);
      st.log.push({ t: now(), k: 'hit', x: String(typeof d.atk === 'string' ? d.atk : d.atk?.name || 'that').toLowerCase() });
      if (/heal/.test(st.prev)) { st.healT = 0; if ((G.emp?.hp ?? 1) > 0) did('healhit'); } else if (st.streak >= 4 && id) did('streak', { n: WORDS[st.streak] || st.streak });
      const hp = (G.emp?.hp ?? 1) / (G.emp?.maxHp || 100); if (hp > 0) { if (st.combo >= 3 && now() - st.comboT < 1.6) gen('greedy', .8); else if (hp < .3) gen('lowemp', .6); else gen((d.dmg || 0) >= 34 ? 'bighit' : 'hitemp', .5); }
    });
    on('bossHurt', d => { st.hurt += d.dmg || 1; st.streak = 0; const t = now(); st.combo = t - (st.comboT || 0) < 1.6 ? (st.combo || 0) + 1 : 1; st.comboT = t; const b = G.boss, hp = b ? b.hp / (b.maxHp || 1000) : 1; if (hp < .2 && hp > 0) gen('lowboss', .7); else gen('hitboss', .28 + .12 * st.combo); });
    on('heal', () => { st.healT = now(); gen('heal', .5); });
    on('crash', d => { if ((d.speed ?? 5) > 4) did('crash', null, .6); });
    on('feint', () => did('feint', null, .4));
    on('winded', () => did('winded', null, .5));
    on('half', () => { st.log.push({ t: now(), k: 'half', x: '' }); st.quiet = now() + 9; });
    // the destruction system sends the bill ({label, price, total}); Tally only reads it out
    on('bill', d => {
      const a = st.bill; st.bill = d.total ?? a + (d.price || 0); let hit = null; for (const k in BILL) if (a < +k && st.bill >= +k) hit = BILL[k];
      if (hit && now() > (st.billAt || 0) && crew().includes('accountant')) { post('accountant', hit.replace('${n}', '$' + money(st.bill)), 1.2); st.quiet = now() + 5; st.billAt = now() + 12; }
    });
    on('empDead', d => {
      const id = idOf(d.emp), P = PEOPLE[id], b = G.boss; q.length = 0; st.log.push({ t: now(), k: 'dead', x: first(id) }); st.healT = 0;
      if (G.practice) return; const c = crew(); if (!c.length) return;
      const sec = Math.round(G.fightT || 0), hp = b ? Math.max(1, Math.round(b.hp / (b.maxHp || 1000) * 100)) : 100, V = { s: sec, m: Math.floor(sec / 60), hp, x: first(id) };
      const how = hp <= 15 ? 'close' : /heal/.test(st.how || '') ? 'healing' : st.hurt <= 0 && sec > 6 ? 'flawless' : sec < 22 ? 'quick' : /exhaust|gasp/.test(st.how || '') ? 'exhausted' : sec > 150 ? 'long' : null;
      let t = .9, loudBy = null;
      // and once in a while somebody says it out loud, into the silence
      const loud = c.length === 1 && EXTRA[c[0]]?.alone && !st.saidAlone ? [{ who: c[0], text: EXTRA[c[0]].alone[0] }] : c.flatMap(i => (EXTRA[i]?.['after_' + id] || []).map(text => ({ who: i, text })));
      const rec = loud.filter(l => !G.empVoice?.index || G.empVoice.find(l.who, l.text)); if (rec.length) { const l = choose(rec, c); if (l) { if (c.length === 1) st.saidAlone = true; loudBy = l.who; st.loud = { t: now() + 2.6, who: l.who, text: l.text, until: now() + 14 }; } }
      const atk = typeof d.atk === 'string' ? d.atk : d.atk?.id, by = BY_ATTACK[atk] || BY_ATTACK[String(atk || '').replace(/_.*/, '')];
      if (by && (!how || Math.random() < .7)) { if (line(by, t, V)) t += 1.5; }
      if (how) { if (line(HOW[how], t, V)) t += 1.6; }
      const after = (P?.after || []).filter(l => l.who !== loudBy);
      if (after.length) { if (line(after, t, V, { react: Math.random() < .5 ? 'laugh' : 'heart' })) t += 2; if (c.length > 3 && Math.random() < .6 && line(after, t, V)) t += 2; }
      // somebody writes to them anyway, and gets the automatic reply
      const H = heard(), k = 'ooo_' + id; if (P?.ooo && (!H[k] || Math.random() < .3)) { H[k] = 1; const a = rnd(c); post(a, rnd(['@{x} you ok?', '@{x} are you still there', '@{x} can you send me the file', '@{x} do you have a second']).replace('{x}', first(id)), t + 1); post(id, P.ooo.startsWith('Automatic reply') ? P.ooo : 'Automatic reply: ' + P.ooo, t + 2.7, { ghost: true, now: true }); }
      st.quiet = now() + t + 5; try { G.saveNow?.(); } catch { /* private mode */ }
    });
    on('speak', d => { st.spoke = now() + (d.dur || 1.5); });
    on('say', d => { st.spoke = Math.max(st.spoke, now() + Math.min(5, String(d.text || '').length * .06)); });
    on('bossDead', () => { q.length = 0; });
    G.banter = { crew, post, PEOPLE, get bill() { return st.bill; } };
  },
  update(g, dt, raw) {
    const t = now();
    for (let i = 0; i < q.length; i++) if (q[i].t <= t) { const m = q.splice(i--, 1)[0]; try { if (G.chat) G.chat(m.who, m.text, m.o || {}); else G.bus.emit('chat', { who: m.who, text: m.text }); } catch (e) { console.warn('banter post', e); } }
    if (st.loud && t > st.loud.t) { if (t > st.loud.until) st.loud = null; else if (t - st.spoke > .35 && !G.speaking) { G.say(st.loud.who, st.loud.text, { call: true, kind: 'after', prio: 65 }); st.loud = null; } }
    const e = G.emp; if (e) st.prev = String(e.state || '');
    if (G.state !== 'fight' || !e || G.paused || G.practice) { st.lastAtk = t; return; }
    if (t - st.lastAtk > 9 && (G.boss?.state === 'idle' || !G.boss?.atk)) { did('idle'); st.lastAtk = t - 2; }
    if (st.healT && t - st.healT > 2.6) { st.healT = 0; if (t - st.lastAtk > 3) did('mercy'); }
    // Desmond. His picture is about half a minute behind
    if (t > (st.lateAt || 0) && t > st.quiet) {
      st.lateAt = t + 4; const c = crew();
      if (c.includes('remote')) {
        const L = st.log.filter(x => t - x.t > 22 && t - x.t < 48), x = L.find(x => x.k === 'dead') || L.find(x => x.k === 'half') || (Math.random() < .25 ? L.pop() : null);
        if (x) { st.log.splice(st.log.indexOf(x), 1); if (line(LATE[x.k].map(s => ({ who: 'remote', text: s })), .2, { x: x.x, X: x.x.toUpperCase() })) { st.lateAt = t + 30; st.quiet = t + 6; } }
      }
      while (st.log.length && t - st.log[0].t > 50) st.log.shift();
    }
    for (let i = 0; i < L8.length; i++) if (L8[i].t <= t) { const f = L8.splice(i--, 1)[0].f; try { f(); } catch (x) { console.warn('banter', x); } }
    // silence in the chat: small talk, or somebody notices how few they are
    if (t - (st.said || 0) > 11 && t > st.quiet && t > (st.genAt || 0)) { const c = crew().length, b = G.boss, wall = b && Math.abs(b.pos.x) > (G.arena?.hx || 17) - 3 && Math.abs(b.pos.z) > (G.arena?.hz || 13) - 3; gen(c === 1 && Math.random() < .4 ? 'last' : c <= 3 && Math.random() < .5 ? 'few' : wall ? 'corner' : t - st.lastAtk > 6 ? 'boring' : 'idle'); st.said = t; }
    // out loud, over the laptop speaker, into a pause of the fight
    if (t > st.talkAt && t - st.spoke > 2.2 && !G.speaking) {
      const c = crew(), H = heard(); let best = null, bs = 1e9;
      c.slice(0, 7).forEach((id, i) => { for (const s of EXTRA[id]?.meeting || []) { if (!may(s) || (G.empVoice?.index && !G.empVoice.find(id, s))) continue; const v = (H[key(s)] || 0) * 10 + Math.random() * 4 + i * .35; if (v < bs) { bs = v; best = { id, s }; } } });
      st.talkAt = t + 15 + Math.random() * 11; if (best) { H[key(best.s)] = (H[key(best.s)] || 0) + 1; G.say(best.id, best.s, { call: true, kind: 'meeting' }); }
    }
  },
};
