// builds the MINESWEEPER board once at load (no hitch in the fight) and keeps it ticking after the attack: see src/attacks/p1/_minefield.js
import { MF, View } from '../attacks/p1/_minefield.js';
export default {
  id: 'minefield', order: 46,
  init(G) {
    MF.G = G; if (!G.headless && typeof document !== 'undefined') MF.view = new View(G);
    for (const ev of ['empEnter', 'half', 'phase', 'bossDead']) G.bus.on(ev, () => MF.clear()); G.bus.on('state', d => { if (d.to === 'title' && d.from !== 'boot') MF.clear(); });
    G.bus.on('empDead', () => { if (MF.on) { MF.lastBoom = 0; MF.end(.5); } });   // game over: the board folds up under them
    G.bus.on('impact', d => MF.impact(d));
  },
  update(G, dt) { MF.update(G, dt); }
};
