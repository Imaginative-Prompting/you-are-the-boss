import { createEnd } from '../meeting/endscreens.js';
let E; const PREJOIN = false; // switched on once it has been seen in the game
export default { id: 'endscreens', order: 85, init(G) { E = G.endscreens = createEnd(G);
  // the very first run starts before the call does: 3 s of him checking his picture (src/scenes/prejoin.js)
  setTimeout(() => { const start = G.start; if (start && !G.headless) G.start = (o = {}) => (PREJOIN || G.q?.prejoin) && !o.skipIntro && !o.practice && !G.save?.seen?.intro && G.scenes?.prejoin && G.endscreens?.prejoin
    ? G.playScene('prejoin', {}, () => start(o)) : start(o); }, 0);
  // ?end=removed|recap|alone|prejoin|won: look at one screen with made-up numbers
  const w = G.q?.end; if (w) setTimeout(() => { const L = G.employees || []; if (!G.run) G.start?.({ skipIntro: true }); setTimeout(() => { const S = E.stats, a = (G.attacks?.[1] || []).map(x => x.id); if (!a.length) a.push('stamp', 'reply_all', 'cards'); S.fights.length = 0; const n = w === 'removed' || w === 'recap' ? Math.min(4, L.length) : L.length;
    for (let i = 0; i < n; i++) { const d = L[i], last = i === n - 1 && w !== 'alone' && w !== 'won'; S.fights.push({ id: d.id, def: d, name: d.name, title: d.title, years: d.years, index: i, t0: i * 66, t1: i * 66 + 40 + i * 5, atk: { [a[0]]: 11, [a[1 % a.length]]: 5, [a[2 % a.length]]: 3 }, hits: { [a[0]]: 3, [a[1 % a.length]]: 2 }, out: 300, in: 1000, late: 620, moves: { 'Reach-around': 520 }, heals: 2, dodges: 14, perfect: 5, exh: 3, exhHit: 0, miss: 12, land: 6, hurt: 21, phase: i > 2 ? 2 : 1, result: last ? 'won' : 'gone', left: 11 }); }
    S.cur = S.fights[n - 1]; if (w === 'won') E.recap('won'); else if (w === 'recap') E.recap('lost'); else E[w]?.(); }, 1500); }, 200); },
  late() { E?.update(); } };
