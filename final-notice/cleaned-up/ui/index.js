import { init as menu } from './menu.js';
import { init as health } from './health.js';
import { init as attacks } from './attacks.js';
import { init as feedback } from './feedback.js';
import { init as scenes } from './scenes.js';
import { init as panels } from './panels.js';
import { init as awards } from './awards.js';
import { init as bindings } from './bindings.js';
import { init as replay } from './replay.js';
import { init as review } from './review.js';
import { init as mute } from './mute.js';

// Components share a design plane and one path for keyboard and pad navigation.
// Only the frontmost panel receives an action, including on synchronous cuts.
const components = { menu, health, attacks, feedback, scenes, panels, awards, bindings, review, replay, mute };

export function init(ctx) {
  const state = ctx.state;
  const stack = Object.create(null);
  const cleanup = [];
  const root = document.createElement('div');
  root.className = 'fn-stage';
  ctx.root.append(root);
  const ui = {
    root, panel: '', width: 1920, height: 1080,
    open(panel = '') {
      ui.panel = panel;
      stack.menu?.update(0);
    },
    sound(action) { ctx.emit('ui', {action}); },
    style(css) {
      const style = document.createElement('style');
      style.textContent = css;
      document.head.append(style);
      cleanup.push(() => style.remove());
    },
  };
  function resize() {
    const w = ctx.width || innerWidth, h = ctx.height || innerHeight;
    // Keep captions registered to the desktop meeting on all aspect ratios.
    const scale = Math.min(w / 1920, h / 1080);
    root.style.transform = 'scale(' + scale + ')';
    ui.width = w / scale;
    ui.height = h / scale;
    root.style.setProperty('--bleed-x', Math.max(0, .5 * ui.width - 960) + 'px');
    root.style.setProperty('--bleed-y', Math.max(0, .5 * ui.height - 540) + 'px');
  }
  resize();
  cleanup.push(ctx.on('resize', resize));

  const pause = document.createElement('button');
  pause.type = 'button';
  pause.className = 'fn-pause';
  pause.setAttribute('aria-label', 'Pause');
  // A small dark plate keeps the sign readable over windows and gold wings.
  pause.innerHTML = '<svg aria-hidden="true" width="13" height="14" viewBox="0 0 14 15" fill="currentColor"><path d="M2 1h3.4v13H2zM8.6 1H12v13H8.6z"/></svg><kbd class="fn-pause-kb">Esc</kbd><i class="fn-pause-kb">/</i><kbd class="fn-pause-kb">P</kbd><kbd class="fn-pause-pad">Start</kbd>';
  pause.hidden = true;
  pause.addEventListener('click', () => { if (state.mode === 'fight') ctx.action('pause'); });
  root.append(pause);

  for (const [name, mount] of Object.entries(components)) {
    stack[name] = mount(ctx, ui);
  }
  function nav(event) {
    const {mode, key} = event;
    if (event.handled || state.mode !== mode || ctx.photo?.active) return;
    if (mode === 'pause' && key === 'start') {
      event.handled = true;
      ui.sound('back');
      ctx.action('resume');
      return;
    }
    const target = ui.panel === 'meeting' ? ctx.systems.meeting
      : ui.panel === 'replay' ? stack.replay
      : ui.panel === 'bindings' ? stack.bindings
      : ui.panel === 'career' ? stack.awards
      : ui.panel || mode === 'pause' ? stack.panels
      : mode === 'menu' ? stack.menu
      : mode === 'win' || mode === 'defeat' ? stack.scenes : null;
    if (target?.nav) {
      event.handled = true;
      target.nav(key);
    }
  }
  cleanup.push(ctx.on('nav', nav));
  cleanup.push(ctx.on('mode', () => ui.open()));
  // The lock-on camera does the aiming. Clear an idle pointer off the target,
  // while retaining ordinary pointer behavior on pause, menus and cutscenes.
  let pointerTimeout;
  function restorePointer() {
    clearTimeout(pointerTimeout);
    ctx.canvas.classList.remove('fn-cursor-away');
    if (state.mode === 'fight') {
      pointerTimeout = setTimeout(() => ctx.canvas.classList.add('fn-cursor-away'), 1250);
    }
  }
  ctx.canvas.addEventListener('pointermove', restorePointer);
  cleanup.push(() => {
    ctx.canvas.removeEventListener('pointermove', restorePointer);
    clearTimeout(pointerTimeout);
    ctx.canvas.classList.remove('fn-cursor-away');
  });
  let priorMode = '', lastDevice;
  const entries = Object.values(stack);
  function update(dt) {
    if (priorMode !== state.mode || lastDevice !== state.pad) {
      restorePointer();
      priorMode = state.mode;
      lastDevice = state.pad;
      root.dataset.mode = state.mode;
      pause.hidden = state.mode !== 'fight';
      pause.classList.toggle('is-pad', !!state.pad);
    }
    for (const part of entries) part?.update?.(dt);
  }
  function dispose() {
    for (const part of entries) part?.dispose?.();
    for (const release of cleanup) release?.();
    root.remove();
  }
  return {update, dispose, open:ui.open, get panel(){ return ui.panel; }};
}
