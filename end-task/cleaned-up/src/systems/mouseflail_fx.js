// Builds the giant mouse once while the game loads, so that the first click doesn't hitch. The attack itself: src/attacks/p1/mouseflail.js
export default {
  id: 'mouseflail_fx', order: 60,
  async init(G) {
    if (G.headless) return;
    const g = (await import('../attacks/p1/mouseflail.js')).default.prewarm(G); if (!g) return;
    g.visible = false; G.scene.add(g);            // the loader's warm-up compiles everything it finds in the scene
  },
};
