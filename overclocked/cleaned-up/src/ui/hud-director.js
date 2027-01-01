/**
 * One thing at a time.
 *
 * Some twenty small panels want to be seen during a fight. Each keeps its own logic; this
 * only decides whose turn it is. Every corner has one place (styles/hud-slots.css says where),
 * and in every place one panel shows while the others wait, most important first. What is up
 * stays up long enough to be read.
 *
 * Reads only class names, ten times a second: no layout is measured, nothing is built.
 */

const FIGHT_STATES = new Set(['FIGHTING', 'EMPLOYEE_ENTRANCE', 'EMPLOYEE_FINISHER', 'FIGHT', 'ENTRANCE', 'FINISHER']);
const END_STATES = new Set(['CINEMATIC_VICTORY', 'CINEMATIC_DEFEAT', 'VICTORY', 'DEFEAT']);
const TICK_MS = 100;
const READ_MS = 1600; // what is up may be read for this long before something more important takes over
const NARROW = 1576;   // free width left of the call; below this his bars reach the place beside the ticker
const GAP_MS = 250;   // one panel has faded out before the next one comes in

const has = (el, cls) => el.classList.contains(cls);
const child = (el, sel) => el.querySelector(sel) !== null;
const shown = (el) => el.style.display !== 'none';

/** Cards whose news stands at the target, over Jett or in the call's own notice anyway */
const SAID_ELSEWHERE = /parried|denied|breached|offline|learned|singularity/i;
const saysSomethingNew = (el) => {
  const title = el.querySelector('.kn-callout .kn-callout-title');
  return title !== null && !SAID_ELSEWHERE.test(title.textContent);
};

/** Most important first. `on` says whether the panel itself wants to be seen right now. */
const NEWS = 4;
const PLACES = [
  [ // beside the ticker (in a laptop's window his bars reach that far: then it takes turns with the lessons)
    ['.ov-ticker-slot', (el) => el.childElementCount > 0, (ctx) => !ctx.narrow],
    ['.vrdt-rating', (el) => !has(el, 'is-idle'), (ctx) => !ctx.narrow],
  ],
  [ // upper left: lessons
    ['#input-trainer-root', (el) => has(el, 'it-visible')],
    ['#onboarding-coach-root', (el, ctx) => ctx.firstFight && el.childElementCount > 0 && !has(el, 'oc-hidden')],
    ['.ov-challenger-card', (el) => has(el, 'is-visible')],
    ['#onboarding-coach-root', (el) => el.childElementCount > 0 && !has(el, 'oc-hidden')],
    ['.kn-callout-zone', (el) => has(el, 'is-visible') && saysSomethingNew(el)],
    ['.ov-ticker-slot', (el, ctx) => !ctx.short && el.childElementCount > 0, (ctx) => ctx.narrow],
    ['.vrdt-rating', (el, ctx) => !ctx.short && !has(el, 'is-idle'), (ctx) => ctx.narrow],
  ],
  [ // upper right
    ['.wl-org-slide-card', (el) => has(el, 'is-open')],
    ['.kn-xray-panel', (el) => has(el, 'is-open')],
    ['.opl-dock', (el) => !has(el, 'opl-hidden')],
    ['.wlc-ledger', (el) => has(el, 'wlc-visible')],
    ['.oc-speedrun-panel', shown],
    ['.wl-org-mute-banner', (el) => has(el, 'is-open')],
    ['.wl-music-pill', (el) => has(el, 'is-visible')],
    ['.oc-run-pill', shown],
  ],
  [ // under his bars: why
    ['.wlc-rec-banner', (el) => has(el, 'wlc-visible')],
    ['.ov-reason-whisper', (el, ctx) => has(el, 'is-visible') && !ctx.teaching(el)],
    ['.vrdt-flow-break-banner', (el) => has(el, 'visible')],
    ['.ov-toast-stack-center', (el) => child(el, '.ov-toast.is-visible')],
    ['.wl-cam-toast', (el) => has(el, 'is-visible')],
    ['.vrdt-composure-pill', (el) => has(el, 'visible')],
  ],
  [ // lower right: news from the call
    ['.vrdt-severance-card', (el) => has(el, 'visible')],
    ['.oc-screenshare-card', shown],
    ['.ov-toast-stack', (el) => child(el, '.ov-toast.is-visible')],
    ['.wl-replay-pip', (el) => has(el, 'is-visible')],
    ['#wl-polls-hud-root', (el) => child(el, '.wl-poll-card:not(.is-collapsed), .wl-t5t-toast')],
    ['.oc-mutator-toasts', (el) => el.childElementCount > 0],
    ['#synergy-toast-stack', (el) => child(el, '.syn-visible')],
    ['.vrdt-fac-pill-wrap', (el) => child(el, '.vrdt-fac-pill.visible, .vrdt-fac-toast')],
    ['.wl-toast-mount', (el) => child(el, '.wl-toast-card:not(.is-leaving)')],
  ],
].map((items) => ({
  current: null,
  since: 0,
  items: items.map(([sel, on, here]) => ({ sel, on, here, el: null, wants: false })),
}));

function readContext() {
  const sim = window.__GAME__?.sim || null;
  const state = String(sim?.state || 'MENU');
  const practice = Boolean(sim?.runConfig?.practice);
  const callWidth = parseFloat(document.documentElement.style?.getPropertyValue?.('--wl-right-inset')) || 0;
  return {
    fighting: FIGHT_STATES.has(state),
    ended: END_STATES.has(state),
    // A short scene inside the fight: only who comes, and news from the call
    short: state === 'EMPLOYEE_ENTRANCE' || state === 'EMPLOYEE_FINISHER',
    scene: state === 'CINEMATIC_OPENING' || state === 'CINEMATIC_PHASE2',
    change: state === 'CINEMATIC_PHASE2',
    paused: state === 'PAUSED',
    practice,
    narrow: window.innerWidth - callWidth < NARROW,
    chatOpen: callWidth > 400,
    firstFight: !practice && (sim?.waveIndex ?? 0) === 0,
    // The teaching card explains rolls and shields already; only what happens to YOU is said twice.
    teaching: (el) => PLACES[1].current?.sel === '#onboarding-coach-root' && !/poise|parried|stagger/i.test(el.textContent),
  };
}

function setFlag(name, value) {
  const root = document.documentElement;
  if (value) {
    if (root.getAttribute(name) !== value) root.setAttribute(name, value);
  } else if (root.hasAttribute(name)) {
    root.removeAttribute(name);
  }
}

function settle(place, ctx, now, quiet = false) {
  let next = null;
  const items = place.items.filter((item) => !item.here || item.here(ctx));
  for (const item of items) {
    if (!item.el || !item.el.isConnected) item.el = document.querySelector(item.sel);
    item.wants = !quiet && Boolean(item.el) && Boolean(item.on(item.el, ctx));
    if (item.wants && !next) next = item;
  }
  const cur = items.includes(place.current) ? place.current : null;
  if (cur?.wants && next !== cur && now - place.since < READ_MS) next = cur;
  if (cur && !cur.wants) place.freeAt = now + GAP_MS;
  if (next && next !== cur && now < (place.freeAt || 0)) next = null;
  if (next?.el !== cur?.el) place.since = now;
  place.current = next;
  for (const item of items) {
    if (item.el) item.el.toggleAttribute('data-hud-wait', item.el !== next?.el);
  }
}

function release() {
  for (const place of PLACES) {
    place.current = null;
    for (const item of place.items) item.el?.removeAttribute('data-hud-wait');
  }
}

let wasFighting = false;
let wasScene = false;

function tick() {
  const ctx = readContext();
  // The pause menu lies over a standing fight: leave everything as it is underneath.
  if (ctx.paused && wasFighting) return;
  setFlag('data-hud', ctx.fighting ? 'fight' : ctx.ended ? 'end' : ctx.scene ? 'scene' : 'menu');
  setFlag('data-short', ctx.fighting && ctx.short ? '1' : ''); // somebody comes or goes, and says something
  setFlag('data-practice', ctx.practice ? '1' : '');
  setFlag('data-narrow', ctx.narrow ? '1' : '');
  setFlag('data-chat-open', ctx.chatOpen ? '1' : '');
  const now = performance.now();
  if (ctx.fighting) {
    PLACES.forEach((place, i) => settle(place, ctx, now, ctx.short && i !== 1 && i !== NEWS));
  } else if (ctx.scene || ctx.ended) {
    // A scene belongs to the scene: the fight's panels wait, only notices from the call may come
    PLACES.forEach((place, i) => settle(place, ctx, now, i !== NEWS || ctx.change));
  } else if (wasFighting || wasScene) {
    release();
  }
  wasFighting = ctx.fighting;
  wasScene = ctx.scene || ctx.ended;
}

function addStylesheet() {
  if (document.getElementById('hud-slots-css')) return;
  const link = document.createElement('link');
  link.id = 'hud-slots-css';
  link.rel = 'stylesheet';
  link.href = new URL('../../styles/hud-slots.css', import.meta.url).href;
  document.head.appendChild(link);
}

export function startHudDirector() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  if (window.__HUD_DIRECTOR__) return window.__HUD_DIRECTOR__;
  addStylesheet();
  tick();
  const timer = setInterval(() => {
    try { tick(); } catch (err) { console.warn('[hud-director]', err?.message || err); }
  }, TICK_MS);
  window.__HUD_DIRECTOR__ = { stop: () => { clearInterval(timer); release(); }, tick };
  return window.__HUD_DIRECTOR__;
}

export default startHudDirector;
