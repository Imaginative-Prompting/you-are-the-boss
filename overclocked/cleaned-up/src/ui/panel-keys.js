/**
 * panel-keys.js — the keyboard's way out of the panels that lie over a menu or an end screen:
 * Sound Lab, Replay, Codex, Recap, Keynote deck, Invoice, Dossier.
 *
 * Escape or Backspace closes the one on top, and only that one. (In a browser Escape belongs to the browser first,
 * so Backspace does the same everywhere.) While a panel is open, menus.js, overlays.js and the end scenes ask
 * panelOpen() and keep their keys to themselves, so nothing underneath gets pressed by accident.
 */

const PANELS = [
  ['#prism-sound-lab-overlay', '[data-action="close"]'],
  ['.wl-reel-modal.is-open', '.wl-reel-head button'],
  ['#synergy-codex-modal.open', '.syn-codex-close'],
  ['.vrdt-invoice-backdrop.open', '[data-close-invoice]'],
  ['#keynote-deck-modal.is-open', '[data-close-deck]'],
  ['.wl-dossier-modal.is-open', '[data-action="close-dossier"]'],
  ['.wl-recap-drawer.is-open', '[aria-label="Close"]'],
];

/** These are read, not fought in: they open from the title, from Pause and from the end screens. */
const CALM_STATES = new Set(['BOOT', 'MENU', 'PAUSED', 'CINEMATIC_VICTORY', 'CINEMATIC_DEFEAT']);

/** @returns {{ el: Element, closeBtn: Element|null } | null} the open panel, if there is one */
export function panelOpen() {
  if (typeof document === 'undefined') return null;
  for (const [sel, close] of PANELS) {
    const el = document.querySelector(sel);
    if (el && el.style.display !== 'none') return { el, closeBtn: el.querySelector(close) };
  }
  return null;
}

/** May a key open a side panel right now? Not in the middle of a fight or a scene, and never one on top of another. */
export function panelMayOpen() {
  if (typeof window === 'undefined') return false;
  const state = window.__GAME__?.sim?.state;
  return (!state || CALM_STATES.has(state)) && !panelOpen() && !document.body?.classList.contains('photo-mode-active');
}

let installed = false;

export function installPanelKeys() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.code !== 'Escape' && e.code !== 'Backspace') return;
      const tag = e.target?.tagName;
      if (tag === 'TEXTAREA' || (tag === 'INPUT' && e.target.type !== 'range')) return;
      const panel = panelOpen();
      if (!panel?.closeBtn) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) panel.closeBtn.click();
    },
    true
  );
}
