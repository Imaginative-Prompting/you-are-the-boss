/**
 * pad-panels.js — walking through buttons by direction, and the controller in the panels
 * that only knew the mouse and Escape (the list is in panel-keys.js): Replay, Codex, Sound Lab, Recap, Invoice, Dossier.
 *
 * menus.js asks handlePadInPanel() on every controller poll. While such a panel is open it gets the
 * buttons, and the menu underneath gets none: B closes it, D-pad / left stick walk its buttons,
 * left / right move a slider, A presses.
 */

import { panelOpen } from './panel-keys.js';

const FOCUS_CLASS = 'om-pad-focus';
const REPEAT_FIRST_MS = 340;
const REPEAT_MS = 130;

const state = { el: null, idx: 0, dir: null, nextAt: 0 };

/**
 * The button one sees in that direction from the current one. Up and down wrap round at the ends.
 * @param {Element[]} list @param {number} idx @param {'up'|'down'|'left'|'right'} dir
 * @returns {number} index to focus (the same one when there is nothing that way)
 */
export function nextFocus(list, idx, dir) {
  if (!list.length) return -1;
  const from = list[idx]?.getBoundingClientRect?.();
  if (!from) return 0;
  const vertical = dir === 'up' || dir === 'down';
  const forward = dir === 'down' || dir === 'right';
  const [near, far, sideA, sideB] = vertical ? ['top', 'bottom', 'left', 'right'] : ['left', 'right', 'top', 'bottom'];

  let best = -1;
  let bestScore = Infinity;
  let wrap = idx;
  let wrapScore = Infinity;
  for (let i = 0; i < list.length; i++) {
    if (i === idx) continue;
    const r = list[i].getBoundingClientRect();
    if (!r.width && !r.height) continue;
    const ahead = forward ? r[near] - from[far] : from[near] - r[far];
    const aside = Math.max(0, r[sideA] - from[sideB], from[sideA] - r[sideB]);
    const offCentre = Math.abs(r[sideA] + r[sideB] - from[sideA] - from[sideB]) * 0.02;
    if (ahead > -4) {
      const score = Math.max(0, ahead) + aside * 2 + offCentre;
      if (score < bestScore) { bestScore = score; best = i; }
    } else if (vertical && (forward ? r[far] <= from[near] + 4 : r[near] >= from[far] - 4)) {
      const score = (forward ? r[near] : -r[far]) + aside * 0.5 + offCentre;
      if (score < wrapScore) { wrapScore = score; wrap = i; }
    }
  }
  return best >= 0 ? best : wrap;
}

/** Move a focused slider one step. Returns false when the element isn't a slider. */
export function nudgeSlider(el, dir) {
  if (!el || el.tagName !== 'INPUT' || el.type !== 'range') return false;
  if (dir !== 'left' && dir !== 'right') return false;
  const min = Number(el.min || 0);
  const max = Number(el.max || 100);
  const step = Math.max(Number(el.step) || 1, (max - min) / 20);
  const next = Math.min(max, Math.max(min, Number(el.value) + (dir === 'right' ? step : -step)));
  el.value = String(Number(next.toFixed(4)));
  el.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

/** Scrolls the part of a panel that holds more than fits (dy in pixels). Returns false when there is nothing more that way. */
export function scrollPanel(root, dy, smooth = true) {
  if (!root?.querySelectorAll || typeof getComputedStyle !== 'function') return false;
  for (const el of [root, ...root.querySelectorAll('div, aside, section, ul')]) {
    if (el.clientHeight < 80 || el.scrollHeight <= el.clientHeight + 4 || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
    if (dy > 0 ? el.scrollTop + el.clientHeight >= el.scrollHeight - 2 : el.scrollTop <= 1) continue;
    el.scrollBy({ top: dy, behavior: smooth ? 'smooth' : 'auto' });
    return true;
  }
  return false;
}

/** The next button that way, or, where only text is left that way, the panel scrolls on and the choice stays. */
export function stepFocus(root, list, idx, dir) {
  const next = nextFocus(list, idx, dir);
  if (dir === 'up' || dir === 'down') {
    const way = dir === 'down' ? 1 : -1;
    // the buttons stand in reading order: one further back means the walk is about to wrap round
    if ((next - idx) * way <= 0 && scrollPanel(root, way * 170)) return idx;
  }
  return next;
}

/** Photo Mode and the Keynote deck read the controller themselves; the menus only have to keep still. */
function readsPadItself() {
  return document.body.classList.contains('photo-mode-active') || Boolean(document.querySelector('#keynote-deck-modal.is-open'));
}

function markFocus(list) {
  list.forEach((el, i) => el.classList.toggle(FOCUS_CLASS, i === state.idx));
}

/**
 * @param {{ justPressed: (i: number) => boolean, dir: 'up'|'down'|'left'|'right'|null, now: number, scroll?: number }} pad
 *        scroll: right stick, -1 up to 1 down
 * @returns {boolean} true when a panel has the controller and the menus must ignore it
 */
export function handlePadInPanel({ justPressed, dir, now, scroll = 0 }) {
  if (typeof document === 'undefined' || !document.body) return false;
  if (readsPadItself()) return true;

  const panel = panelOpen();
  if (!panel) {
    state.el = null;
    return false;
  }

  const list = [...panel.el.querySelectorAll('button, input[type="range"]')].filter((el) => !el.disabled && el.offsetParent !== null);
  if (state.el !== panel.el) {
    state.el = panel.el;
    state.dir = dir;
    state.nextAt = now + REPEAT_FIRST_MS;
    const first = list.findIndex((el) => el !== panel.closeBtn);
    state.idx = Math.max(0, first);
    markFocus(list);
  }
  panel.closeBtn?.classList.add('om-pad-close');
  if (state.idx >= list.length) state.idx = Math.max(0, list.length - 1);
  if (list[state.idx] && !list[state.idx].classList.contains(FOCUS_CLASS)) markFocus(list);

  if (justPressed(1)) {
    list.forEach((el) => el.classList.remove(FOCUS_CLASS));
    state.el = null;
    panel.closeBtn?.click();
    return true;
  }
  if (justPressed(0)) {
    const el = list[state.idx];
    if (el && el.tagName === 'BUTTON') el.click();
    return true;
  }

  if (scroll) scrollPanel(panel.el, scroll * 16, false);

  if (!dir) {
    state.dir = null;
  } else if (dir !== state.dir || now >= state.nextAt) {
    state.nextAt = now + (dir !== state.dir ? REPEAT_FIRST_MS : REPEAT_MS);
    state.dir = dir;
    if (!nudgeSlider(list[state.idx], dir)) {
      state.idx = stepFocus(panel.el, list, state.idx, dir);
      markFocus(list);
      try { list[state.idx]?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch { /* ignore */ }
    }
  }
  return true;
}
