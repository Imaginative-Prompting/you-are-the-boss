// WARMUP (s47): the first use of an attack must not stutter. Any attack may have  prewarm(G) -> Object3D|null.
// Those kits are built one by one while the title and the opening run, the ones he can use first come first, and are handed to
// nofreeze.js (s99), which compiles them in the background without putting them into the scene.
let list = null, wait = .6;
export default {
  id: 'warmup', order: 90,
  init(G) {
    if (G.headless) return;
    const two = G.q?.p2 != null, a = [...(G.attacks[two ? 2 : 1] || []), ...(G.attacks[two ? 1 : 2] || [])];
    list = [...new Set(a)].filter(x => typeof x.prewarm === 'function');
    G.warm = { left: list.length, done: [] };
  },
  update(G, dt, raw) {
    if (!list || (wait -= raw) > 0) return;
    const a = list.shift(); if (!a) { list = null; return; }
    wait = G.state === 'fight' ? .5 : .06;          // slowly while somebody is fighting
    let o = null; try { o = a.prewarm(G); } catch (e) { G.err?.('prewarm ' + a.id, e); }
    // never parked in the scene: an attack that asks 'have I got a parent already?' would stay invisible for the whole game
    if (o && o.isObject3D && !o.parent) try { G.warmup?.add?.(o); } catch (e) { G.err?.('warmup ' + a.id, e); }
    G.warm.left = list.length; G.warm.done.push(a.id);
  },
};
