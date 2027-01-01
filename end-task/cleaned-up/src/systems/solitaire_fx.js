// Keeps SOLITAIRE's cards alive (trails, litter, the toppling King) after the attack itself is over, and builds the
// textures and materials of solitaire + start menu while the game loads, so the first use doesn't stutter.
import { pool } from '../attacks/p1/_solitaire_cards.js';
import { prewarm } from '../attacks/p1/startmenu.js';
export default {
  id: 'solitaire_fx', order: 60,
  init(G){ if (G.headless || typeof document === 'undefined') return; pool(G); prewarm(G);
    const tidy = () => G._cardPool && G._cardPool.clear(); G.bus.on('run', tidy); G.bus.on('state', d => { if (d.to === 'title' && d.from !== 'boot') tidy(); }); },   // nobody wants to sit behind a playing card on the title
  update(G, dt){ if (G._cardPool) G._cardPool.update(dt); }
};
