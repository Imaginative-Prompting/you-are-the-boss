// WARMUP (s47): the first use of an attack must not stutter. Any attack may have  prewarm(G) -> Object3D|null.
// Those kits are all built while the loading bar is up, the ones he can use first come first, and nofreeze.js (s99) compiles them and draws them once.
export default {
  id: 'warmup', order: 90,
  init(G) {
    if (G.headless) return;
    const two = G.q?.p2 != null, a = [...(G.attacks[two ? 2 : 1] || []), ...(G.attacks[two ? 1 : 2] || [])], list = [...new Set(a)].filter(x => typeof x.prewarm === 'function');
    G.warm = { left: list.length, done: [] };
    // never parked in the scene: an attack that asks 'have I got a parent already?' would stay invisible for the whole game
    if (G.warmup) G.warmup.kits = () => list.map(x => () => { G.warm.left--; G.warm.done.push(x.id); return x.prewarm(G); });
  },
};
