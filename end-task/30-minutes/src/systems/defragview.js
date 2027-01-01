// keeps the DEFRAG blocks moving, also after the attack itself has ended (s42)
import { defragView } from '../attacks/p2/_defragview.js';
export default {
  id: 'defragview', order: 60,
  init(G) { if (!G.headless) { const v = defragView(G); G.bus.on('state', d => { if (d.to === 'title' || d.to === 'over' || d.to === 'ending') v.kill(); }); G.bus.on('empEnter', () => v.kill()); } },
  update(G, dt) { if (!G.headless) defragView(G).step(dt); },
};
