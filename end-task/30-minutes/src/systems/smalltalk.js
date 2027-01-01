// SMALL TALK (s91): what the call says when you pick up somebody's things, and the few lines that hint at what really happened today.
// (hits, misses, coffee, deaths ... = banter.js (s92), habits = learn.js (s78), polls and pictures = chatbrain.js (s77)). Lines: src/text/lines.js 'chat.*'
import { pick } from '../text/lines.js';
let G, last = -99, lastMine = -99, mute = false, want = null, mystery = 0;
const now = () => G.rt || 0;
function crew() { const R = G.run; if (!R?.list || G.practice) return []; const me = G.emp?.def?.id, dead = R.dead || []; return R.list.slice((R.index || 0) + 1).map(e => e.id || e).filter(i => i && i !== me && i !== 'nightguard' && !dead.includes(i) && !G.chat?.left?.has?.(i)); }
// p = how badly it wants to be said. The strongest reason of the last moment wins
function ask(key, p, ctx = {}, who) { if (!want || p > want.p || now() - want.t > 2.2) want = { key, p, ctx, who, t: now() }; }
export default {
  id: 'smalltalk', order: 72,
  init(g) {
    G = g; const on = (n, f) => G.bus.on(n, d => { try { f(d || {}); } catch (e) { G.err('smalltalk', e); } });
    on('chat', () => { if (!mute) last = now(); });
    on('lostFound', d => { const o = G.employees.find(e => e.id === d.who); const first = o ? o.name.toLowerCase().split(' ')[0] : 'someone'; ask(d.lore ? 'chat.lore' : 'chat.found', .95, { item: d.name.toLowerCase(), owner: first === 'the' ? 'the guard' : first }); });
    on('goalposts', () => ask('chat.goalposts', .9)); on('safe', () => ask('chat.safe', .85));
    on('runStart', () => { mystery = 25 + Math.random() * 60; want = null; });
  },
  update(g, dt, raw) {
    if (G.state !== 'fight' || G.paused || G.practice || !G.chat) return; const t = now(); mystery -= dt;
    if (mystery < 0 && t - last > 4) { mystery = 90 + Math.random() * 80; ask('chat.mystery', .8); }
    if (!want || t - want.t < .5) return; const quiet = t - last, gap = 3.4 - want.p * 2.2; // a strong reason needs less silence
    if (quiet < gap || t - lastMine < 5.2 - want.p * 2) { if (t - want.t > 2.4) want = null; return; }
    const c = crew(); if (!c.length) { want = null; return; } const w = want; want = null; const l = pick(w.key, w.ctx); if (!l) return;
    let s = l.t; for (const k in w.ctx) if (typeof w.ctx[k] === 'string') s = s.replaceAll('{' + k + '}', w.ctx[k]); const who = c[(Math.random() * Math.min(c.length, 8)) | 0];
    mute = true; try { G.chat(who, s.replace(/\b(Kevin|Bradley|Rhonda|Dale|Pam|Tally|Collette|Cora|Desmond|Constance|KEVIN|BRADLEY|RHONDA|DALE|PAM|TALLY|COLLETTE|CORA|DESMOND|CONSTANCE)\b/g, m => m.toLowerCase())); } finally { mute = false; } last = lastMine = t;
  },
};
