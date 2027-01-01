// Launch party (S26): builds and compiles the stage at load, runs it (the mirror ball outlives the attack), lets the confetti go on falling.
import party from '../attacks/p1/launchparty.js';
export default { id: 'launchparty_fx', order: 61,
  init(G) { const g = party.init(G); if (g && G.gfx?.prewarm) setTimeout(() => { try { if (!g.parent) G.gfx.prewarm(g); } catch (e) {} }, 0); },
  update(G, dt) { party.tick(G, dt); } };
