import { makeEntrance } from './enter.js';
import { makeRecoil } from './recoil.js';
import { init as createFight } from './fight.js';
import { init as createOpen } from './open.js';
import { init as createEnd } from './end.js';
import { init as createTransform } from './transform.js';

export function init(ctx) {
  const { camera, state } = ctx;
  const fight = createFight(ctx);
  const open = createOpen(ctx);
  const end = createEnd(ctx);
  const transform = createTransform(ctx);
  const enter = makeEntrance(ctx, fight);
  const recoil = makeRecoil(ctx);
  let previous = null;

  function update(dt) {
    if (state.paused || state.mode === 'pause') return;
    const mode = state.mode;
    camera.up.set(0, 1, 0);
    ctx.focusDistance = ctx.aperture = 0;
    if (mode === 'fight') {
      if (previous !== mode) fight.snap();
      else fight.update(dt);
      recoil.update(dt);
    } else {
      if (mode === 'menu' || mode === 'intro') open.update(dt);
      else if (mode === 'enter') enter();
      else if (mode === 'transform') transform.update(dt);
      else if (mode === 'victory' || mode === 'win' || mode === 'defeat') end.update(dt);
      else fight.snap();
      if ((mode === 'victory' || mode === 'defeat') && state.modeTime < .34) recoil.update(dt);
      else recoil.clear();
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    previous = mode;
  }
  return {
    update, fight,
    dispose() {
      recoil.dispose();
      open.dispose?.();
      end.dispose?.();
      transform.dispose?.();
      fight.dispose?.();
    },
  };
}
