import { init as atmosphere } from './atmosphere.js';
import { init as impact } from './impact.js';
import { init as transform } from './transform.js';
import { init as debris } from './debris.js';
import { init as post } from './post.js';

export function init(ctx) {
  const layers = [atmosphere(ctx), debris(ctx), impact(ctx), transform(ctx)];
  const lens = post(ctx);
  return {
    update(dt) {
      if (!ctx.state.paused) {
        for (const layer of layers) layer.update(dt);
        lens.update(dt);
      }
    },
    render: lens.render,
    prepare() { for (const layer of layers) layer.prepare?.(); },
    rehearse: lens.rehearse,
    target: lens.target,
    dispose() {
      for (const layer of layers) layer.dispose?.();
      lens.dispose();
    },
  };
}
