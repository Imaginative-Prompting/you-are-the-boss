// Save data (S95). import {initSave} from './core/save.js'; initSave(G) → G.save, G.saveNow(), G.resetSave()
// Never throws: blocked, full or broken storage just means nothing is remembered.
const KEY = 'clean.endtask.save', BACKUP = 'clean.endtask.save.bak', V = 1;

export function freshSave() {
  return {
    v: V,
    born: Date.now(),
    runs: 0, wins: 0, losses: 0,
    best: 0,               // most employees beaten in one run
    bestTime: 0,           // fastest win, seconds of fight time
    streak: 0, bestStreak: 0, // employees beaten in a row without losing the chair (over runs)
    playTime: 0,           // seconds in the fight, all runs
    beaten: {}, lostTo: {}, fought: {}, fastest: {}, // by employee id
    seen: {},              // scenes, events, secrets: how many times
    atk: {},               // by attack id: {use, hit, kill}
    ach: {},               // achievement id → ms when it was approved
    bonus: 0,              // dollars
    flags: {},             // free for everyone (secrets, variety…)
    equip: {},             // what is worn / sat on: {chair:'gaming'}
    settings: {},
    history: [],           // the last 30 runs: {n, beaten, killer, won, time, date}
  };
}

const isObj = o => o && typeof o === 'object' && !Array.isArray(o);

// takes over what is known and has the right type, so an old or damaged save can't break the game
function merge(base, got) {
  if (!isObj(got)) return base;
  for (const k in got) {
    if (!(k in base)) { base[k] = got[k]; continue; }
    const b = base[k], g = got[k];
    if (typeof b === 'number') { if (Number.isFinite(g)) base[k] = g; }
    else if (Array.isArray(b)) { if (Array.isArray(g)) base[k] = g; }
    else if (isObj(b)) { if (isObj(g)) base[k] = { ...b, ...g }; }
    else if (typeof g === typeof b) base[k] = g;
  }
  return base;
}

function read(key) {
  try { const t = globalThis.localStorage?.getItem(key); return t ? JSON.parse(t) : null; } catch { return null; }
}

export function initSave(G) {
  const got = read(KEY) || read(BACKUP);
  G.save = merge(freshSave(), got);
  G.save.v = V;
  // the options live in ONE object with two names (opts and settings)
  const join = () => { G.save.settings = G.save.opts = { vol: 1, music: .7, voice: 1, shake: 1, quality: 'auto', ...(G.save.settings || {}), ...(G.save.opts || {}) }; };
  join();
  let timer = 0, dirty = false;
  const flush = () => {
    clearTimeout(timer); timer = 0;
    if (!dirty) return; dirty = false;
    try {
      const old = localStorage.getItem(KEY);
      if (old) localStorage.setItem(BACKUP, old);
      localStorage.setItem(KEY, JSON.stringify(G.save));
    } catch { /* private window, full disk: play on */ }
  };
  // call as often as you like: written at most twice a second. G.saveNow(true) writes at once
  G.saveNow = now => { dirty = true; if (now === true) flush(); else if (!timer) timer = setTimeout(flush, 500); };
  G.resetSave = () => {
    const keep = { ...G.save.settings }; const f = freshSave();
    for (const k in G.save) delete G.save[k];
    Object.assign(G.save, f, { settings: keep }); join(); G.saveNow(true);
    G.bus?.emit?.('saveReset', {});
  };
  if (typeof addEventListener === 'function') {
    addEventListener('pagehide', flush);
    globalThis.document?.addEventListener?.('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  }
  return G.save;
}
export default initSave;
