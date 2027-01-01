// draws the screensaver pipes (src/attacks/p1/pipes.js) and clears them away between fights
import { fieldOf } from '../attacks/p1/pipes.js';
export default {
  id: 'pipefield', order: 45,
  init(G) {
    const F = fieldOf(G); for (const ev of ['empEnter', 'phase', 'run']) G.bus.on(ev, () => F.clear()); G.bus.on('state', d => { if (d.to === 'title' && d.from !== 'boot') F.clear(); });
    G.bus.on('stagger', () => { if (F.on && F.t < 1.2) F.abort(); }); for (const ev of ['half', 'empDead', 'bossDead', 'scene']) G.bus.on(ev, () => F.collapse());
    // first use must not hitch: one pass with everything in view, compiled while the title is up
    F.g.visible = true; for (const m of [F.cyl, F.ball, F.col, F.frag]) { m.count = 1; m.visible = true; } F.g.position.y = -40; this.warm = 3;
  },
  update(G, dt) { const F = fieldOf(G); if (this.warm > 0) { if (--this.warm === 0) { F.g.position.y = 0; F.clear(); } return; } F.draw(dt); }
};
