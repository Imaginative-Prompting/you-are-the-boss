// Input is sampled once each render frame, including when the combat clock is stopped.
// Tap edges survive down + up between frames. Only the combat sim owns input buffering.
import { createRumble } from './rumble.js';
import { attacks, padAttacks } from './bindings.js';

const directions = {
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right'
};
const navigation = {
  ...directions, Enter: 'confirm', NumpadEnter: 'confirm', Space: 'confirm',
  Escape: 'back', Backspace: 'back'
};
// In full screen the browser may keep Escape to itself, so P pauses as well.
const pauseKeys = { Escape: true, KeyP: true };
const dpad = ['up', 'down', 'left', 'right'];
const uiTarget = 'button,a,input,select,textarea,[role="button"],[data-ui],[contenteditable=true]';

function attackFlags(mask) {
  return [!!(mask & 1), !!(mask & 2), !!(mask & 4), !!(mask & 8)];
}

function pads() {
  // getGamepads can throw in embedded play surfaces without a gamepad permission.
  try { return navigator.getGamepads?.() || []; } catch { return []; }
}

function padButtons(pad, previous) {
  let mask = 0;
  for (let i = 0; i < Math.min(16, pad.buttons.length); i++) {
    const button = pad.buttons[i];
    const bit = 1 << i;
    // Give the analogue trigger a little hysteresis on release.
    if (button?.pressed || button?.value > (previous & bit ? .22 : .43)) mask |= bit;
  }
  return mask;
}

function stickDirection(x, y, last) {
  const strength = Math.max(Math.abs(x), Math.abs(y));
  if (strength < .34) return '';
  if (strength < .6) return last;
  if (last && Math.abs(Math.abs(x) - Math.abs(y)) < .14) return last;
  return Math.abs(x) > Math.abs(y) ? x > 0 ? 'right' : 'left' : y > 0 ? 'up' : 'down';
}

export function createInput(ctx) {
  const state = ctx.state;
  const down = new Set();
  const cleanup = [];
  let pending = 0, activeIndex = -1, previousButtons = 0, lastDirection = '';
  let padX = 0, padY = 0, padHeld = 0;
  let unplugged = -1, away = false, captureKey = null;
  state.pad = false;
  const rumble = createRumble(state, subscribe);

  function listen(target, event, fn) {
    target.addEventListener(event, fn);
    cleanup.push(() => target.removeEventListener(event, fn));
  }
  function subscribe(event, fn) {
    const off = ctx.on(event, fn);
    if (typeof off === 'function') cleanup.push(off);
  }
  function nav(key) {
    const { mode, pad } = state;
    if (mode !== 'fight' && !ctx.photo?.active) ctx.emit('nav', { key, pad, mode });
  }
  function shortcut(code) {
    if (state.mode === 'fight') return '';
    if (state.mode === 'pause' && code === 'KeyP') return 'start';
    const panel = ctx.systems?.ui?.panel;
    if (panel === 'controls' && (code === 'KeyR' || code === 3)) return 'rebind';
    if (panel) return '';
    if (state.modeTime >= state.modeDuration) {
      if (state.mode === 'defeat' && (code === 'KeyT' || code === 3)) return 'train';
      if ((state.mode === 'win' || state.mode === 'defeat') && (code === 'KeyP' || code === 2)) return 'save';
    }
    return '';
  }
  function capture(fn = null) {
    captureKey = fn;
    ctx.capturingBinding = !!fn;
  }
  // A key that was meant to skip a scene may arrive just after it. The flow can
  // tell such a press from a lost window or controller, which always pauses.
  function pause(key = false) {
    if (state.mode === 'fight') ctx.action('pause', { key });
  }
  function releaseAll() {
    down.clear();
    pending = padHeld = padX = padY = 0;
    rumble.stop();
  }
  function press(code) {
    if (down.has(code)) return;
    unplugged = -1;
    away = false;
    state.pad = false;
    if (state.mode === 'fight') {
      if (code in pauseKeys) return pause(true);
      if (code in attacks) pending |= 1 << attacks[code];
    } else {
      const key = navigation[code] || shortcut(code);
      if (key) nav(key);
      if (!(code in directions)) return;
    }
    down.add(code);
  }
  listen(window, 'keydown', event => {
    if (event.defaultPrevented || ctx.photo?.active) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (event.target?.closest?.('input,select,textarea,[contenteditable=true]')) return;
    const code = event.code;
    if (captureKey) {
      event.preventDefault();
      if (!event.repeat) {
        state.pad = false;
        captureKey(false, code);
      }
      return;
    }
    if (!(code in navigation || code in attacks || code in pauseKeys || shortcut(code))) return;
    event.preventDefault();
    if (!event.repeat) press(code);
  });
  listen(window, 'keyup', event => down.delete(event.code));
  listen(window, 'mousedown', event => {
    unplugged = -1;
    away = false;
    state.pad = false;
    const code = 'Mouse' + event.button;
    if (state.mode !== 'fight' || !(code in attacks) || event.target?.closest?.(uiTarget)) return;
    // Inside a frame on a website a prevented click doesn't bring the keyboard along.
    window.focus?.();
    event.preventDefault();
    press(code);
  });
  listen(window, 'mouseup', event => down.delete('Mouse' + event.button));
  // The right button is the slam. Whoever still clicks as the last blow lands
  // must not open the browser's own menu over the scene that follows.
  listen(window, 'contextmenu', event => event.preventDefault());
  // Nobody is at the controls once another window has the keyboard.
  listen(window, 'blur', () => {
    releaseAll();
    away = true;
    pause();
  });
  listen(window, 'focus', () => { away = false; });
  listen(document, 'visibilitychange', () => {
    if (document.hidden) {
      releaseAll();
      pause();
    }
  });
  let greeted = false;
  subscribe('mode', ({mode}) => {
    // Take the keyboard once, when the title stands. Later it's the player's to give.
    if (mode === 'menu' && !greeted) {
      greeted = true;
      window.focus?.();
    }
    pending = 0;
    capture();
    if (mode === 'menu' || mode === 'defeat' || mode === 'win') unplugged = -1;
    if (mode !== 'pause' && mode !== 'fight') {
      padHeld = 0;
      for (const code of down) if (code in attacks) down.delete(code);
    }
  });

  function pollController() {
    const list = pads();
    let gamepad = list[activeIndex];
    if (activeIndex !== -1 && (!gamepad || gamepad.connected === false)) {
      if (state.pad && ['intro','enter','transform','victory'].includes(state.mode)) {
        unplugged = activeIndex;
      }
      gamepad = null;
      activeIndex = -1;
      previousButtons = padX = padY = padHeld = 0;
      lastDirection = '';
      if (state.pad) { state.pad = false; pause(); }
    }
    if (unplugged >= 0 && list[unplugged]?.connected) unplugged = -1;
    // A second controller may take over an idle slot, never a held input.
    const idle = !gamepad || !previousButtons && !padX && !padY;
    for (let i = 0; idle && i < list.length; i++) {
      const other = list[i];
      if (!other || other.connected === false || i === activeIndex) continue;
      const moving = Math.hypot(other.axes[0] || 0, other.axes[1] || 0) > .34;
      const active = moving || padButtons(other, 0);
      if (!gamepad || active) {
        gamepad = other;
        activeIndex = i;
        previousButtons = padHeld = 0;
        lastDirection = '';
        if (active) break;
      }
    }
    rumble.setPad(gamepad);
    if (!gamepad) return;

    const buttons = padButtons(gamepad, previousButtons);
    const pressed = buttons & ~previousButtons;
    previousButtons = buttons;

    let x = gamepad.axes[0] || 0, y = -gamepad.axes[1] || 0;
    const magnitude = Math.hypot(x, y);
    // Circular dead zone preserves direction and gradual push. Full speed before the rim.
    const scale = magnitude > .17 ? Math.min(1, (magnitude - .17) / .77) / magnitude : 0;
    x *= scale;
    y *= scale;
    const direction = stickDirection(x, y, lastDirection);
    const stickEdge = direction && direction !== lastDirection;
    lastDirection = direction;
    if (pressed || stickEdge || (magnitude > .28 && Math.hypot(x - padX, y - padY) > .06)) {
      state.pad = true;
      away = false;
    }
    padX = x;
    padY = y;
    let held = 0, taps = 0;
    for (let i = 0; i < 4; i++) {
      if (buttons & (1 << padAttacks[i])) held |= 1 << i;
      if (pressed & (1 << padAttacks[i])) taps |= 1 << i;
    }
    padHeld &= held;

    if (ctx.photo?.active) return;
    const button = 31 - Math.clz32(pressed);
    if (captureKey) {
      if (pressed) captureKey(true, button);
      return;
    }
    const extra = pressed && shortcut(button);
    if (state.mode === 'fight') {
      if (pressed & (1 << 9)) return pause(true);
      padHeld |= taps;
      pending |= taps;
    } else if (pressed & (1 << 9)) {
      // START leaves a panel on the title screen, except where it starts practice.
      const panel = ctx.systems?.ui?.panel;
      nav(state.mode === 'pause' ? 'start' : panel && panel !== 'practice' ? 'back' : 'confirm');
    }
    else if (pressed & 2) nav('back');
    else if (pressed & 1) nav('confirm');
    else if (extra) nav(extra);
    else if (pressed & 0xf000) nav(dpad[31 - Math.clz32(pressed) - 12]);
    else if (stickEdge) nav(direction);
  }

  function read() {
    if (!document.hidden) pollController();
    // A cinematic can outlast the controller that started it.
    if (state.pad) unplugged = -1;
    // The same holds for a window that lost the keyboard during an entrance.
    if ((unplugged >= 0 || away) && state.mode === 'fight') {
      unplugged = -1;
      away = false;
      pause();
    }
    const key = (letter, arrow) => +(down.has(letter) || down.has(arrow));
    let x = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
    let y = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown');
    if (!x && !y) { x = padX; y = padY; }
    else if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    let held = padHeld;
    for (const code of down) if (code in attacks) held |= 1 << attacks[code];
    const fight = state.mode === 'fight';
    const result = {
      x, y, pressed: attackFlags(fight ? pending : 0), held: attackFlags(fight ? held : 0),
      pad: state.pad
    };
    pending = 0;
    return result;
  }

  return { read, capture, dispose() { cleanup.forEach(fn => fn()); capture(); releaseAll(); } };
}
