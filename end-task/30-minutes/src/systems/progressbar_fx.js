// Warms the 99% sword at load, so its first swing doesn't hitch (S34).
import { build } from '../attacks/p1/progressbar.js';
let left = 0, o = null;
export default {
  id: 'progressbar_fx', order: 61,
  init(G) { o = build(); o.wrap.position.y = o.blocks.position.y = -40; o.fan.visible = o.ants.visible = true; o.stamp.position.y = -40; o.number('99%'); G.scene.add(o.wrap, o.blocks, o.stamp); left = 5; },
  update(G) { if (left > 0 && --left === 0) { o.wrap.removeFromParent(); o.blocks.removeFromParent(); o.stamp.removeFromParent(); o.wrap.position.y = o.blocks.position.y = 0; o.fan.visible = o.ants.visible = false; } }
};
