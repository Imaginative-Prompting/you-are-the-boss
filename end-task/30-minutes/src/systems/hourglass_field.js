// The thrown wait cursor lives on after the attack is over: this moves its picture every frame (s30). Logic: src/attacks/p1/hourglass.js
// Both of s30's attacks are built at boot, so that the warm-up pass compiles them and the first throw never hitches.
import { field } from '../attacks/p1/hourglass.js';
import { prewarm } from '../attacks/p1/eula.js';
let F = null;
export default {
  id: 'hourglass_field', order: 56,
  init(G) { F = field(G); F.vis(); prewarm(G); },
  update(G, dt) { if (F) F.draw(G, dt); },
};
