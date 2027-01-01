// S28: builds the desk of CLEAN DESK POLICY at load (no hitch at the first use) and takes the wreck away afterwards.
import { buildDesk, tidyDesk } from '../attacks/p1/deskplow.js';
let warm = 0, V = null;
export default {
  id: 'deskplow_fx', order: 48,
  init(G) { V = buildDesk(G); V.root.visible = true; V.root.position.y = -30; warm = 4; },
  update(G) { if (warm > 0) { if (--warm === 0) { V.root.visible = false; V.root.position.y = 0; } return; } tidyDesk(G); },
};
