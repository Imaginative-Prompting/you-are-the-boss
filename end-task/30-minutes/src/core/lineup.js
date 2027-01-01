// Who comes up to the office in this run, and what is different about it (S96). No DOM: also runs headless.
//   install(G)  -> G.hooks.lineup (called by newRun) and G.special / G.nemesis
//   Every run from the second on has ONE thing that has never happened before ("special"). It waits in fight 2 or 3,
//   and it stays the next one until you have really met it, so an early death doesn't cost you the surprise.
//   After the list is through: a wild mix, every guest and every accident can come back, two at a time.
//
//   special = { id, guest?:employeeId, mod?:modId, slot, order?:'reverse', nemesis?:true }
//   Bus: 'special' {id, first} when it begins.
const TIERS = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12], [13]];

// the order in which the surprises come. n = the first run in which it may happen
export const SPECIALS = [
  { id: 'nemesis', n: 2, slot: 1, nemesis: true, needs: G => !!killerId(G) },   // whoever beat you comes back, on your old chair
  { id: 'firedrill', n: 3, slot: 1, mod: 'wet' },                               // sprinklers: the floor is ice for everybody
  { id: 'consultant', n: 4, slot: 1, guest: 'consultant' },                     // never attacks. Bills you.
  { id: 'powercut', n: 5, slot: 1, mod: 'dark' },                               // they only see what their torch sees
  { id: 'thistime', n: 6, slot: 0, prepared: true },                            // the intern again, with a plan
  { id: 'quiet', n: 7, slot: 2, guest: 'quiet' },                               // refuses to fight. What do you do?
  { id: 'replacement', n: 8, slot: 2, guest: 'replacement' },                   // the AI that got everybody's job
  { id: 'reverse', n: 9, slot: 0, order: 'reverse' },                           // two weeks' notice: the last one first
  { id: 'kevin_again', n: 10, slot: 1, guest: 'kevin_again' },                  // the tenth run: the intern remembers all of them (s54)
  { id: 'roleswap', n: 10, slot: 1, theirs: true },                             // S4: you are the one who was laid off
  { id: 'invader', n: 12, slot: 2, guest: 'invader' },                          // bows first. What do you do?
  { id: 'contractor', n: 11, slot: 2, guest: 'contractor' },                    // s68: has been watching through the window since run 1
  { id: 'board', n: 13, slot: 1, guest: 'board' },                              // the board has decided
];

export function killerId(G) { return G.save?.lastWinner || G.save?.flags?.killer || null; }

const runNo = G => +(G.q && G.q.run) || (G.run && G.run.n) || (G.save.runs || 0) + 1;   // ?run=10 for a look into the future
const seen = (G, id) => (G.save.flags && G.save.flags.specials && G.save.flags.specials[id]) || 0;

export function nextSpecial(G) {
  const n = runNo(G);
  if (G.q && G.q.special) { const s = SPECIALS.find(x => x.id === G.q.special); if (s) return s; }      // ?special=board
  for (const s of SPECIALS) {
    if (seen(G, s.id)) continue;
    if (s.id === 'roleswap') { if (n >= 10 && !seen(G, 'roleswap')) return s; continue; }
    if (s.n > n) break;
    if (s.needs && !s.needs(G)) continue;
    if (s.guest && !G.employees.some(e => e.id === s.guest)) continue;
    return s;
  }
  if (n < 6) return null;
  // everything has been seen once: rare ones. Something in about every second run, never the same as last time
  if (G.rng() < .5) return null;
  const pool = SPECIALS.filter(s => s.id !== 'roleswap' && s.id !== G.save.flags.lastSpecial && (!s.needs || s.needs(G)) && (!s.guest || G.employees.some(e => e.id === s.guest)));
  return pool.length ? pool[Math.floor(G.rng() * pool.length) % pool.length] : null;
}

const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function makeLineup(G) {
  const flags = G.save.flags || (G.save.flags = {});
  const on = e => { try { return !e.when || !!e.when(G); } catch { return false; } };
  const all = G.employees.filter(e => !e.secret && !e.guest && (e.order || 99) <= 13 && on(e));
  const after = G.employees.filter(e => !e.secret && !e.guest && (e.order || 99) > 13 && on(e));   // turn up after the last one (s54: Kevin again)
  const byId = id => G.employees.find(e => e.id === id);
  G.special = null; G.nemesis = null;
  if (G.practice || !all.length) return all;
  const n = runNo(G);
  const last = (flags.lastLineup || []).join();
  const killer = byId(killerId(G));
  let list = [];
  for (let tryNo = 0; tryNo < 8; tryNo++) {
    list = [];
    for (const orders of TIERS) {
      let pool = all.filter(e => orders.includes(e.order));
      const want = orders.length > 1 ? 2 : 1;
      if (n > 1) pool = shuffle(pool, G.rng);
      let got = pool.slice(0, want);
      if (killer && pool.includes(killer) && !got.includes(killer)) got[got.length - 1] = killer;   // who beat you is always in it
      got.sort((a, b) => a.order - b.order);
      list.push(...got);
    }
    // employees nobody put into a tier (order > 13) join before the last one
    if (list.map(e => e.id).join() !== last || all.length <= 9) break;
  }
  if (!list.length) list = all.slice();
  list.push(...after);
  flags.lastLineup = list.map(e => e.id);

  const s = nextSpecial(G);
  if (s) {
    G.special = { ...s, first: !seen(G, s.id), begun: false };
    flags.lastSpecial = s.id;
    if (s.guest) list.splice(Math.min(s.slot, list.length - 1), 0, byId(s.guest));
    if (s.order === 'reverse') list.reverse();
    if (s.prepared) { const i = list.findIndex(e => e.order === 1); const first = i >= 0 ? list.splice(i, 1)[0] : all[0]; list.unshift(first); }
    if (s.nemesis && killer) {
      // not at his old place: he comes early, because he already knows the way up
      const i = list.indexOf(killer); if (i >= 0) list.splice(i, 1);
      list.splice(Math.min(s.slot, list.length), 0, killer);
    }
  }
  // a veteran's run: the building itself starts to fail as well, one accident somewhere in the later fights
  if (n > 14 && list.length > 5 && G.rng() < .4 && !(s && s.mod)) G.extra = { mod: G.rng() < .5 ? 'wet' : 'dark', slot: 3 + Math.floor(G.rng() * 3) }; else G.extra = null;
  if (killer) G.nemesis = { id: killer.id, name: killer.name, chair: !!(s && s.nemesis) };
  return list;
}

// is the special one going on in the fight that is running now?
export function specialNow(G) {
  const s = G.special; if (!s || !G.run) return null;
  const e = G.emp && G.emp.def;
  if (s.guest) return e && e.id === s.guest ? s : null;
  if (s.nemesis) return e && G.nemesis && e.id === G.nemesis.id && G.run.index <= s.slot + 1 ? s : null;
  if (s.order) return s;
  if (s.prepared) return G.run.index === 0 ? s : null;
  if (s.mod) return G.run.index >= s.slot && G.run.index <= s.slot + 1 ? s : null;   // accidents last for two fights
  return G.run.index === s.slot ? s : null;
}

export function install(G) {
  G.mods = G.mods || {};
  G.hooks.lineup = () => makeLineup(G);
  G.markSpecial = id => { const f = G.save.flags || (G.save.flags = {}); const m = f.specials || (f.specials = {}); m[id] = (m[id] || 0) + 1; G.saveNow?.(); return m[id]; };
  // remember who sits in the chair (S5 keeps lastWinner; this survives if that ever goes away)
  G.bus.on('bossDead', d => { const id = d.emp?.def?.id; if (id && !G.practice) { (G.save.flags || (G.save.flags = {})).killer = id; } });
  // the fight begins: is it the special one?
  G.bus.on('empEnter', () => {
    if (G.practice) { G.mods = {}; return; }
    const s = specialNow(G);
    const mods = {};
    if (s) {
      if (s.mod) mods[s.mod] = 1;
      if (s.nemesis) mods.nemesis = 1;
      if (s.prepared) mods.prepared = 1;
      if (!s.begun && !s.theirs) { G.special.begun = true; const k = G.markSpecial(s.id); G.bus.emit('special', { id: s.id, first: k === 1, special: G.special }); }
    }
    if (G.extra && G.run && (G.run.index === G.extra.slot || G.run.index === G.extra.slot + 1)) { mods[G.extra.mod] = 1; if (!G.extra.begun) { G.extra.begun = true; G.bus.emit('special', { id: G.extra.mod === 'wet' ? 'firedrill' : 'powercut', first: false, special: G.extra }); } }
    G.mods = mods;
  });
  // the role swap (events/roleswap.js) has been offered: the next new thing may come
  G.bus.on('event', d => { if (d.id === 'roleswap' && G.special && G.special.id === 'roleswap' && !G.special.begun) { G.special.begun = true; G.markSpecial('roleswap'); G.bus.emit('rare', { id: 'roleswap' }); } });
  G.bus.on('state', d => { if (d.to === 'title') G.mods = {}; });
}
export default install;
