// Loose paper of ATTACH (s38): keeps falling after the attack has ended, and warms the grab's materials at load.
import { attachFx } from '../attacks/p2/attach.js';
export default { id: 'attach_fx', order: 60, init(G) { attachFx.warm(G); }, update(G, dt) { attachFx.tick(dt); } };
