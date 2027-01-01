import reflections from './reflections.js';
import light from './lighting.js';
import sky from './sky.js';
import skyline from './skyline.js';
import shell from './shell.js';
import desks from './desks.js';
import garden from './garden.js';
import throne from './throne.js';
import ceiling from './ceiling.js';
import lift from './lift.js';
import floor from './floor.js';

export function init(ctx) {
  const lighting = light(ctx), horizon = sky(ctx), marble = floor(ctx);
  const systems = [lighting,horizon,marble,skyline(ctx),shell(ctx),desks(ctx),
                   garden(ctx),throne(ctx),lift(ctx),ceiling(ctx)];
  // Bind reflections to the final lens. Simulating without presenting a
  // frame must never queue GPU work or retain an old camera on a cut.
  const mirror = reflections(ctx,marble);
  const stop = ctx.on('beforeRender',()=>mirror.update(ctx.state));
  const ready = Promise.all(systems.map(part=>part.ready));

  return {
    ready,
    rehearse: mirror.rehearse,
    update(dt) {
      const step = ctx.state.paused ? 0 : dt;
      for (const part of systems) part.update?.(ctx.state,step);
    },
    dispose() {
      stop?.();
      mirror.dispose();
      for (const part of systems) part.dispose?.();
    }
  };
}
