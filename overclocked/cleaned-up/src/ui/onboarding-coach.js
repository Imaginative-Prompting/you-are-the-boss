/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * Contextual 10-Second Onboarding Teleprompter & Practice 12-Move Mastery Checklist Coach
 * Owner: Session 99 (src/ui/onboarding-coach.js)
 *
 * Pure Native ES Module (.js), 100% offline, headless-safe (guards DOM/localStorage),
 * zero real trademarks, zero keybind collisions (toggle: F2).
 *
 * Two focused roles that make the game effortless to grasp in seconds & rewarding to master:
 *   1. Campaign Run-1 Reactive Teleprompter: surfaces ONE compact, live-synced KB+M/Gamepad
 *      coaching card at a time in response to actual combat events (dodge -> Hold to Roll-Catch,
 *      espresso heal -> Snipe with Q/X, shield block -> Unblockable Grab F/B, exhausted -> Heavy
 *      Slam, WorkLink adaptation -> Space/LT Feint, Phase 2 -> Seraph moveset). Auto-hides once
 *      mastered so Run 2+ stays spotless.
 *   2. Practice Mode 12-Move Mastery Checklist + Hit/Miss Live Explainer: tracks all 12 Phase 1
 *      and all 12 Phase 2 attacks live with KB+M/Gamepad glyphs, explains WHY each blow hit or
 *      missed (i-frames vs block vs roll-catch), and gives 1-click Phase 1<->2 & Reset controls.
 */

import { EVENTS } from '../contracts/events.js';

const CSS_LINK_ID = 'ov-onboarding-coach-css';
const DONE_STORAGE_KEY = 'clean.overclocked_onboarding_done_v1';
const P2_STORAGE_KEY = 'clean.overclocked_second_form_card_v1';

function readFlag(key) {
  try { return typeof localStorage !== 'undefined' && localStorage.getItem(key) === '1'; } catch { return false; }
}
function writeFlag(key) {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, '1'); } catch { /* ignore */ }
}

/** Canonical 6x2 Tap/Hold move reference — 100% locked to notes/combat-controls-charter.md */
export const PRACTICE_MOVESET = Object.freeze({
  1: Object.freeze([
    { slot: 'STRIKE_TAP',     name: 'Flat-Org Swivel Combo',    kbm: 'LMB Tap',  pad: 'RB Tap' },
    { slot: 'STRIKE_HOLD',    name: 'Spinning Chair Cleave',    kbm: 'LMB Hold', pad: 'RB Hold' },
    { slot: 'SLAM_TAP',       name: 'The Oven Pull',            kbm: 'RMB Tap',  pad: 'RT Tap' },
    { slot: 'SLAM_HOLD',      name: 'Hockey-Stick Slam',        kbm: 'RMB Hold', pad: 'RT Hold' },
    { slot: 'KEYNOTE_TAP',    name: 'Silicon Wafer Discus',     kbm: 'Q Tap',    pad: 'X Tap' },
    { slot: 'KEYNOTE_HOLD',   name: 'Keynote Laser Sweep',      kbm: 'Q Hold',   pad: 'X Hold' },
    { slot: 'DEPLOY_TAP',     name: 'Liquid-Coolant Arc',       kbm: 'E Tap',    pad: 'Y Tap' },
    { slot: 'DEPLOY_HOLD',    name: 'Server Rack Drop',         kbm: 'E Hold',   pad: 'Y Hold' },
    { slot: 'EXEC_TAP',       name: 'Pink-Slip Grab',           kbm: 'F Tap',    pad: 'B Tap' },
    { slot: 'EXEC_HOLD',      name: 'Caster Drift Bulldoze',    kbm: 'F Hold',   pad: 'B Hold' },
    { slot: 'OVERCLOCK_TAP',  name: 'More You Buy Barrage',     kbm: 'R Tap',    pad: 'LB Tap' },
    { slot: 'OVERCLOCK_HOLD', name: 'Pneumatic Floor Quake',    kbm: 'R Hold',   pad: 'LB Hold' },
  ]),
  2: Object.freeze([
    { slot: 'STRIKE_TAP',     name: '4x Phantom-Frame Combo',   kbm: 'LMB Tap',  pad: 'RB Tap' },
    { slot: 'STRIKE_HOLD',    name: 'Six-Wing Maelstrom',       kbm: 'LMB Hold', pad: 'RB Hold' },
    { slot: 'SLAM_TAP',       name: 'Wafer Cross-Judgment',     kbm: 'RMB Tap',  pad: 'RT Tap' },
    { slot: 'SLAM_HOLD',      name: 'Thermal Throttling Floor', kbm: 'RMB Hold', pad: 'RT Hold' },
    { slot: 'KEYNOTE_TAP',    name: 'Prism-Core Orbital Halos', kbm: 'Q Tap',    pad: 'X Tap' },
    { slot: 'KEYNOTE_HOLD',   name: 'Ray-Traced Prism Web',     kbm: 'Q Hold',   pad: 'X Hold' },
    { slot: 'DEPLOY_TAP',     name: 'Monolith Prison',          kbm: 'E Tap',    pad: 'Y Tap' },
    { slot: 'DEPLOY_HOLD',    name: 'Stock-Split Sky-Beam',     kbm: 'E Hold',   pad: 'Y Hold' },
    { slot: 'EXEC_TAP',       name: 'Singularity Blink Grab',   kbm: 'F Tap',    pad: 'B Tap' },
    { slot: 'EXEC_HOLD',      name: 'Bandwidth Triple-Pierce',  kbm: 'F Hold',   pad: 'B Hold' },
    { slot: 'OVERCLOCK_TAP',  name: 'Matrix-Core Meteor Rain',  kbm: 'R Tap',    pad: 'LB Tap' },
    { slot: 'OVERCLOCK_HOLD', name: 'Sovereign Supernova',      kbm: 'R Hold',   pad: 'LB Hold' },
  ]),
});

/** Reactive first-run coaching cards (short, plain words, live KB+M & Gamepad glyphs) */
export const ONBOARDING_TIPS = Object.freeze({
  move_strike: {
    id: 'move_strike',
    eyebrow: 'KEYNOTE TELEPROMPTER · 1/6',
    title: 'You Are the Slow, Heavy Boss',
    desc: 'They come up one at a time. Beat all ten and you keep the chair. You can\'t dodge, so hit first and hit wide.',
    keys: {
      kbm: [{ k: 'W A S D', l: 'Roll the chair' }, { k: 'LMB', l: 'Left click: strike' }, { k: 'RMB', l: 'Right click: slam' }],
      gamepad: [{ k: 'L-STICK', l: 'Roll the chair' }, { k: 'RB', l: 'Strike' }, { k: 'RT', l: 'Slam' }],
    },
  },
  roll_catch: {
    id: 'roll_catch',
    eyebrow: 'KEYNOTE TELEPROMPTER · 2/6',
    title: 'They Roll Away From Single Swings',
    desc: 'Hold the button instead of tapping it: the swing waits until you let go. Let go when their roll ends (+25% damage).',
    keys: {
      kbm: [{ k: 'HOLD LMB', l: 'Spin all around you' }, { k: 'HOLD RMB', l: 'Wave across the floor' }],
      gamepad: [{ k: 'HOLD RB', l: 'Spin all around you' }, { k: 'HOLD RT', l: 'Wave across the floor' }],
    },
  },
  heal_snipe: {
    id: 'heal_snipe',
    eyebrow: 'KEYNOTE TELEPROMPTER · 3/6',
    title: 'They Run Away to Drink Coffee',
    desc: 'Coffee heals them. Hit them from afar before the cup is empty, and the heal is lost.',
    keys: {
      kbm: [{ k: 'Q', l: 'Throw a wafer' }, { k: 'HOLD Q', l: 'Laser' }],
      gamepad: [{ k: 'X', l: 'Throw a wafer' }, { k: 'HOLD X', l: 'Laser' }],
    },
  },
  shield_grab: {
    id: 'shield_grab',
    eyebrow: 'KEYNOTE TELEPROMPTER · 4/6',
    title: 'Blocked? Grab Them',
    desc: 'A raised guard stops normal swings. The pink-slip grab goes straight through it.',
    keys: {
      kbm: [{ k: 'F', l: 'Pink-Slip Grab' }],
      gamepad: [{ k: 'B', l: 'Pink-Slip Grab' }],
    },
  },
  stamina_punish: {
    id: 'stamina_punish',
    eyebrow: 'KEYNOTE TELEPROMPTER · 5/6',
    title: 'They Are Out of Stamina',
    desc: 'Their green bar is empty: they can\'t roll for a moment. Hit them now, with something big.',
    keys: {
      kbm: [{ k: 'RMB', l: 'Oven slam' }, { k: 'R', l: 'GPU barrage' }],
      gamepad: [{ k: 'RT', l: 'Oven slam' }, { k: 'LB', l: 'GPU barrage' }],
    },
    keys2: {
      kbm: [{ k: 'RMB', l: 'Cross-Judgment' }, { k: 'R', l: 'Matrix Meteors' }],
      gamepad: [{ k: 'RT', l: 'Cross-Judgment' }, { k: 'LB', l: 'Matrix Meteors' }],
    },
  },
  feint_bait: {
    id: 'feint_bait',
    eyebrow: 'KEYNOTE TELEPROMPTER · 6/6',
    title: 'The Call Is Learning Your Attacks',
    desc: 'The more you repeat an attack, the better they dodge it. Mix it up, or cancel a swing with a feint so they roll for nothing.',
    keys: {
      kbm: [{ k: 'SPACE', l: 'Feint' }, { k: '1', l: 'Mute the call: they forget' }],
      gamepad: [{ k: 'LT', l: 'Feint' }, { k: 'D-PAD ◀', l: 'Mute the call: they forget' }],
    },
  },
  phase2_kit: {
    id: 'phase2_kit',
    eyebrow: 'OVERCLOCKED SINGULARITY',
    title: '12 Brand-New Attacks',
    desc: 'Same buttons, tap or hold, but every attack is new. They reach further now: fill the whole room.',
    keys: {
      kbm: [{ k: 'H', l: 'See all of them (pauses)' }],
      gamepad: [{ k: 'BACK', l: 'See all of them (pauses)' }],
    },
  },
});

/** A card stays up long enough to be read, and goes away by itself when it has been */
const TIP_MIN_SEC = 5;
const TIP_MAX_SEC = 11;

const HIT_REASON_COACH = Object.freeze({
  ROLL_CATCH: { good: true, kbm: 'ROLL-CATCH (+25% DMG)! Caught right as their i-frames ended.', pad: 'ROLL-CATCH (+25% DMG)! Caught right as their i-frames ended.' },
  HEAL_INTERCEPT: { good: true, kbm: 'HEAL INTERCEPTED! Cancelled their Espresso Flask + bonus stagger.', pad: 'HEAL INTERCEPTED! Cancelled their Espresso Flask + bonus stagger.' },
  GUARD_BREAK: { good: true, kbm: 'GUARD BROKEN (1.5× DMG)! Shield shattered — follow up now!', pad: 'GUARD BROKEN (1.5× DMG)! Shield shattered — follow up now!' },
  GRABBED: { good: true, kbm: 'UNBLOCKABLE GRAB! Pierced guard cleanly.', pad: 'UNBLOCKABLE GRAB! Pierced guard cleanly.' },
  EXHAUSTED_PUNISH: { good: true, kbm: 'EXHAUSTED PUNISH! Zero stamina = zero dodge escape.', pad: 'EXHAUSTED PUNISH! Zero stamina = zero dodge escape.' },
  DODGED_IFRAMES: { good: false, kbm: 'DODGED (i-frames) — HOLD LMB/RMB ~0.3s longer or Space-Feint to Roll-Catch!', pad: 'DODGED (i-frames) — HOLD RB/RT ~0.3s longer or LT-Feint to Roll-Catch!' },
  BLOCKED: { good: false, kbm: 'BLOCKED — Tap [F] Pink-Slip Grab to shatter shields!', pad: 'BLOCKED — Tap [B] Pink-Slip Grab to shatter shields!' },
  PARRIED: { good: false, kbm: 'PARRIED! Mix up your hold timing or use unblockable [F] Grab.', pad: 'PARRIED! Mix up your hold timing or use unblockable [B] Grab.' },
  WHIFFED: { good: false, kbm: 'WHIFFED — Close distance with [HOLD F] Drift or zone with [Q] / [E].', pad: 'WHIFFED — Close distance with [HOLD B] Drift or zone with [X] / [Y].' },
});

function readOnboardingDone() {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(DONE_STORAGE_KEY) === '1';
    }
  } catch { /* ignore */ }
  return false;
}

function writeOnboardingDone(val) {
  try {
    if (typeof localStorage !== 'undefined') {
      if (val) localStorage.setItem(DONE_STORAGE_KEY, '1');
      else localStorage.removeItem(DONE_STORAGE_KEY);
    }
  } catch { /* ignore */ }
}

function normalizeSlot(slot) {
  if (!slot) return null;
  const s = String(slot).toUpperCase();
  const alias = {
    SLOT1_TAP: 'STRIKE_TAP', LIGHT_TAP: 'STRIKE_TAP',
    SLOT1_HOLD: 'STRIKE_HOLD', LIGHT_HOLD: 'STRIKE_HOLD',
    SLOT2_TAP: 'SLAM_TAP', HEAVY_TAP: 'SLAM_TAP',
    SLOT2_HOLD: 'SLAM_HOLD', HEAVY_FORWARD: 'SLAM_HOLD', HEAVY_FWD: 'SLAM_HOLD',
    SLOT3_TAP: 'KEYNOTE_TAP', RANGED_TAP: 'KEYNOTE_TAP', SPECIAL_TAP: 'KEYNOTE_TAP',
    SLOT3_HOLD: 'KEYNOTE_HOLD', RANGED_HOLD: 'KEYNOTE_HOLD', SPECIAL_FWD: 'KEYNOTE_HOLD',
    SLOT4_TAP: 'DEPLOY_TAP', AREA_HOLD: 'DEPLOY_TAP', SPECIAL_BACK: 'DEPLOY_TAP',
    SLOT4_HOLD: 'DEPLOY_HOLD', HEAVY_HOLD: 'DEPLOY_HOLD', HEAVY_BACK: 'DEPLOY_HOLD',
    SLOT5_TAP: 'EXEC_TAP', GRAB: 'EXEC_TAP',
    SLOT5_HOLD: 'EXEC_HOLD', LIGHT_FORWARD: 'EXEC_HOLD', LIGHT_FWD: 'EXEC_HOLD',
    SLOT6_TAP: 'OVERCLOCK_TAP', AREA_TAP: 'OVERCLOCK_TAP', SPECIAL_HOLD: 'OVERCLOCK_TAP',
    SLOT6_HOLD: 'OVERCLOCK_HOLD', ULTIMATE: 'OVERCLOCK_HOLD', ULT: 'OVERCLOCK_HOLD',
  };
  return alias[s] || s;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export class OnboardingCoach {
  constructor(opts = {}) {
    this.bus = opts.bus || null;
    this.input = opts.input || null;
    this.onSwapPhase = typeof opts.onSwapPhase === 'function' ? opts.onSwapPhase : null;
    this.onResetPractice = typeof opts.onResetPractice === 'function' ? opts.onResetPractice : null;

    this.inputMode = 'kbm';
    this.isPractice = false;
    this.phase = 1;
    this.sceneState = 'MENU';
    this.runNumber = 1;
    this.userHidden = false;
    this.onboardingDone = readOnboardingDone();

    this.completedTips = new Set();
    this.activeTipId = 'move_strike';
    this.queuedTipId = null;
    this.tipShownCount = {};
    this.tipFlashTimer = 0;
    this.tipHoldTimer = 0;

    this.testedMoves = { 1: new Set(), 2: new Set() };
    this.lastHitReason = null;

    this.root = null;
    this._unsubs = [];
    this._keyHandler = null;
    this._destroyed = false;

    if (typeof document !== 'undefined') {
      this._ensureStylesheet();
      this._mount(opts.root || null);
      this._bindKeys();
    }
    if (this.bus) this.bindEventBus(this.bus);
    if (this.input && typeof this.input.onDeviceChange === 'function') {
      const off = this.input.onDeviceChange((dev) => this.setInputMode(dev));
      if (typeof off === 'function') this._unsubs.push(off);
    }
  }

  _ensureStylesheet() {
    if (typeof document === 'undefined' || document.getElementById(CSS_LINK_ID)) return;
    const link = document.createElement('link');
    link.id = CSS_LINK_ID;
    link.rel = 'stylesheet';
    link.href = './styles/onboarding-coach.css';
    document.head?.appendChild(link);
  }

  _mount(customRoot) {
    if (customRoot) {
      this.root = customRoot;
    } else {
      let existing = document.getElementById('onboarding-coach-root');
      if (!existing) {
        existing = document.createElement('div');
        existing.id = 'onboarding-coach-root';
        existing.setAttribute('aria-live', 'polite');
        document.body?.appendChild(existing);
      }
      this.root = existing;
    }
    this.root.dataset.inputMode = this.inputMode;
    this.root.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-oc-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-oc-action');
      if (action === 'dismiss') {
        this.userHidden = true;
        this.render();
      } else if (action === 'swap-phase') {
        const nextPhase = this.phase === 1 ? 2 : 1;
        this.phase = nextPhase;
        this.onSwapPhase?.(nextPhase);
        this.render();
      } else if (action === 'reset-practice') {
        this.onResetPractice?.();
      }
    });
    this.render();
  }

  _bindKeys() {
    if (typeof window === 'undefined') return;
    this._keyHandler = (e) => {
      if (this._destroyed || e.repeat) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'F2') {
        e.preventDefault();
        this.userHidden = !this.userHidden;
        if (!this.userHidden && this.onboardingDone && !this.isPractice) {
          this.onboardingDone = false;
        }
        this.render();
      }
    };
    window.addEventListener('keydown', this._keyHandler);
  }

  bindEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return;
    const sub = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    sub('input:deviceChange', (p) => this.setInputMode(p?.device || p));
    sub('input:deviceChanged', (p) => this.setInputMode(p?.device || p));

    sub(EVENTS.RUN_STARTED, (p) => {
      this.isPractice = Boolean(p?.practice);
      this.runNumber = Number(p?.runNumber || 1);
      this.phase = p?.startPhase === 2 ? 2 : 1;
      if (this.isPractice) this.userHidden = false;
      this.render();
    });

    // A new opponent always meets the chair: the second form's card must not hang over from the last fight.
    sub(EVENTS.WAVE_STARTED, () => { if (!this.isPractice && this.activeTipId === 'phase2_kit') this._showTip(null); });
    sub(EVENTS.STATE_CHANGED, (p) => {
      this.sceneState = String(p?.next || p?.state || this.sceneState);
      this.render();
    });

    sub(EVENTS.BOSS_ATTACK_WINDUP, (p) => {
      const slot = normalizeSlot(p?.slot);
      const ph = p?.phase === 2 ? 2 : this.phase;
      if (slot && this.testedMoves[ph]) {
        this.testedMoves[ph].add(slot);
      }
      if (!this.completedTips.has('move_strike')) {
        this._completeTip('move_strike');
      }
      if (this.isPractice) this.render();
    });

    sub(EVENTS.BOSS_ATTACK_FEINT, () => {
      this._completeTip('feint_bait');
      this.recordHitReason('FEINT');
    });

    sub(EVENTS.BOSS_GRAB_CONNECT, () => {
      this._completeTip('shield_grab');
      this.recordHitReason('GRABBED');
    });

    sub(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, () => {
      this.phase = 2;
      if (!this.isPractice && !readFlag(P2_STORAGE_KEY)) {
        writeFlag(P2_STORAGE_KEY);
        this._showTip('phase2_kit');
      }
      this.render();
    });

    sub(EVENTS.EMP_DODGE, () => {
      this._suggestTip('roll_catch');
      if (this.isPractice) this.recordHitReason('DODGED_IFRAMES');
    });

    sub(EVENTS.EMP_HEAL_START, () => {
      this._suggestTip('heal_snipe');
    });

    sub(EVENTS.EMP_HEAL_INTERRUPTED, () => {
      this._completeTip('heal_snipe');
      this.recordHitReason('HEAL_INTERCEPT');
    });

    sub(EVENTS.EMP_BLOCK, (p) => {
      if (p?.guardBroken) {
        this._completeTip('shield_grab');
        this.recordHitReason('GUARD_BREAK');
      } else {
        this._suggestTip('shield_grab');
        this.recordHitReason('BLOCKED');
      }
    });

    sub(EVENTS.EMP_PARRY, () => {
      this.recordHitReason('PARRIED');
    });

    sub(EVENTS.EMP_EXHAUSTED, () => {
      this._suggestTip('stamina_punish');
    });

    sub(EVENTS.EMP_HIT, (p) => {
      if (p?.isRollCatch) {
        this._completeTip('roll_catch');
        this.recordHitReason('ROLL_CATCH');
      } else if (p?.reason) {
        this.recordHitReason(p.reason);
      }
      if (this.activeTipId === 'stamina_punish') {
        this._completeTip('stamina_punish');
      }
    });

    sub(EVENTS.WORKLINK_LEARNING_UPDATE, () => {
      this._suggestTip('feint_bait');
    });
  }

  setInputMode(mode) {
    const norm = String(mode || '').toLowerCase().includes('pad') ? 'gamepad' : 'kbm';
    if (norm === this.inputMode) return;
    this.inputMode = norm;
    if (this.root) this.root.dataset.inputMode = norm;
    this.render();
  }

  setContext({ sceneState, practice, phase, runNumber, inputMode } = {}) {
    let dirty = false;
    if (sceneState !== undefined && sceneState !== this.sceneState) {
      this.sceneState = sceneState;
      dirty = true;
    }
    if (practice !== undefined && Boolean(practice) !== this.isPractice) {
      this.isPractice = Boolean(practice);
      if (this.isPractice) this.userHidden = false;
      dirty = true;
    }
    if ((phase === 1 || phase === 2) && phase !== this.phase) {
      this.phase = phase;
      dirty = true;
    }
    if (runNumber !== undefined && Number(runNumber) !== this.runNumber) {
      this.runNumber = Number(runNumber);
      dirty = true;
    }
    if (inputMode !== undefined) {
      this.setInputMode(inputMode);
    }
    if (dirty) this.render();
  }

  recordMoveUsed(slot, phase = this.phase) {
    const norm = normalizeSlot(slot);
    const ph = phase === 2 ? 2 : 1;
    if (!norm) return;
    const prevSize = this.testedMoves[ph].size;
    this.testedMoves[ph].add(norm);
    if (!this.completedTips.has('move_strike')) this._completeTip('move_strike');
    if (this.isPractice && this.testedMoves[ph].size !== prevSize) {
      this.render();
    }
  }

  recordHitReason(reason) {
    const key = String(reason || '').toUpperCase();
    if (!HIT_REASON_COACH[key]) return;
    this.lastHitReason = key;
    if (this.isPractice) this.render();
  }

  _suggestTip(tipId) {
    if (this.isPractice || this.onboardingDone) return;
    if (!ONBOARDING_TIPS[tipId] || this.completedTips.has(tipId)) return;
    if (this.activeTipId === tipId) return;
    if ((this.tipShownCount[tipId] || 0) >= 2) return;
    // The first card stays until the first swing, every other one until it has been read
    if (this.activeTipId === 'move_strike' || (this.activeTipId && this.tipHoldTimer < TIP_MIN_SEC)) {
      this.queuedTipId = tipId;
      return;
    }
    this._showTip(tipId);
  }

  _showTip(tipId) {
    this.queuedTipId = null;
    this.activeTipId = tipId;
    this.tipHoldTimer = 0;
    if (tipId) this.tipShownCount[tipId] = (this.tipShownCount[tipId] || 0) + 1;
    this.render();
  }

  _completeTip(tipId) {
    if (!ONBOARDING_TIPS[tipId] || this.completedTips.has(tipId)) return;
    this.completedTips.add(tipId);
    if (this.activeTipId === tipId) this.tipFlashTimer = 0.9;
    // Mark full campaign onboarding mastered once core 4 mechanics are demonstrated
    if (this.completedTips.size >= 4 && !this.onboardingDone) {
      this.onboardingDone = true;
      writeOnboardingDone(true);
    }
    this.render();
  }

  update(dt = 1 / 60) {
    if (this._destroyed) return;
    // Sync passive input mode from documentElement.dataset.inputMode if updated externally
    if (typeof document !== 'undefined') {
      const domMode = document.documentElement?.dataset?.inputMode;
      if (domMode && domMode !== this.inputMode) {
        this.setInputMode(domMode);
      }
    }
    const fighting = this.sceneState === 'FIGHTING' || this.sceneState === 'FIGHT';
    if (this.isPractice || !fighting) return;
    if (this.tipFlashTimer > 0) {
      this.tipFlashTimer = Math.max(0, this.tipFlashTimer - dt);
      if (this.tipFlashTimer === 0) {
        // The next card comes when the fight gives a reason for it, not at once
        const next = this.queuedTipId && !this.completedTips.has(this.queuedTipId) ? this.queuedTipId : null;
        this._showTip(next);
      }
      return;
    }
    if (!this.activeTipId || this.activeTipId === 'move_strike') return;
    this.tipHoldTimer += dt;
    if (this.queuedTipId && this.tipHoldTimer >= TIP_MIN_SEC) {
      this._showTip(this.completedTips.has(this.queuedTipId) ? null : this.queuedTipId);
    } else if (this.tipHoldTimer >= TIP_MAX_SEC) {
      this._showTip(null);
    }
  }

  shouldShow() {
    if (this.userHidden) return false;
    const fighting = this.sceneState === 'FIGHTING' || this.sceneState === 'FIGHT';
    if (!fighting) return false;
    if (this.isPractice) return true;
    if (this.activeTipId === 'phase2_kit') return true;
    if (this.onboardingDone || this.runNumber > 4) return false;
    return Boolean(this.activeTipId && ONBOARDING_TIPS[this.activeTipId]);
  }

  getPracticeProgress(phase = this.phase) {
    const ph = phase === 2 ? 2 : 1;
    const total = PRACTICE_MOVESET[ph].length;
    const done = this.testedMoves[ph].size;
    return { phase: ph, done, total, complete: done >= total };
  }

  render() {
    if (!this.root || this._destroyed) return;
    if (!this.shouldShow()) {
      this.root.classList.add('oc-hidden');
      return;
    }
    this.root.classList.remove('oc-hidden');
    this.root.dataset.inputMode = this.inputMode;

    const isPad = this.inputMode === 'gamepad';
    const p2Class = this.phase === 2 ? ' oc-phase2' : '';

    if (this.isPractice) {
      const list = PRACTICE_MOVESET[this.phase] || PRACTICE_MOVESET[1];
      const tested = this.testedMoves[this.phase];
      const pct = Math.round((tested.size / list.length) * 100);
      const reasonInfo = this.lastHitReason ? HIT_REASON_COACH[this.lastHitReason] : null;
      const rowsHtml = list.map((m) => {
        const done = tested.has(m.slot);
        const bind = isPad ? m.pad : m.kbm;
        return `
          <div class="oc-move-row ${done ? 'oc-done' : ''}" data-slot="${m.slot}">
            <div class="oc-move-left">
              <span class="oc-check">${done ? '✓' : ''}</span>
              <span class="oc-move-name">${escapeHtml(m.name)}</span>
            </div>
            <span class="oc-move-bind">${escapeHtml(bind)}</span>
          </div>`;
      }).join('');

      const hasPracticeLab = typeof document !== 'undefined' &&
        Boolean(document.querySelector('[data-testid="practice-lab-dock"], #practice-lab-hud, .opl-dock'));

      this.root.innerHTML = `
        <div class="oc-card${p2Class}" data-testid="practice-mastery-coach">
          <div class="oc-header">
            <span class="oc-eyebrow">PRACTICE · P${this.phase} MASTERY (${tested.size}/${list.length})</span>
            <button class="oc-dismiss-btn" data-oc-action="dismiss" data-testid="coach-hide">F2</button>
          </div>
          <div class="oc-progress-bar"><div class="oc-progress-fill" style="width:${pct}%"></div></div>
          <div class="oc-practice-list">${rowsHtml}</div>
          ${reasonInfo ? `<div class="oc-reason-pill ${reasonInfo.good ? 'oc-reason-good' : ''}">${escapeHtml(isPad ? reasonInfo.pad : reasonInfo.kbm)}</div>` : ''}
          ${hasPracticeLab ? '' : `<div class="oc-practice-actions">
            <button class="oc-prac-btn" data-oc-action="swap-phase" data-testid="coach-swap-phase">→ PHASE ${this.phase === 1 ? '2 SERAPH' : '1 CHAIR'}</button>
            <button class="oc-prac-btn" data-oc-action="reset-practice" data-testid="coach-reset-duel">RESET DUEL</button>
          </div>`}
        </div>
      `;
      return;
    }

    // Campaign Run-1 Reactive Onboarding Teleprompter
    const tip = ONBOARDING_TIPS[this.activeTipId];
    if (!tip) {
      this.root.classList.add('oc-hidden');
      return;
    }
    const set = (this.phase === 2 && tip.keys2) || tip.keys;
    const keys = isPad ? set.gamepad : set.kbm;
    const keysHtml = keys
      .map((item) => `<span class="oc-pair"><span class="oc-kbd">${escapeHtml(item.k)}</span><span class="oc-key-label">${escapeHtml(item.l)}</span></span>`)
      .join('');
    const flashClass = this.tipFlashTimer > 0 ? ' oc-completed-flash' : '';
    const pct = Math.min(100, Math.round((this.completedTips.size / 4) * 100));

    this.root.innerHTML = `
      <div class="oc-card${p2Class}${flashClass}" data-testid="onboarding-teleprompter" data-tip-id="${tip.id}">
        <div class="oc-header">
          <span class="oc-eyebrow">${this.tipFlashTimer > 0 ? '✓ GOT IT' : escapeHtml(tip.eyebrow)}</span>
          <span class="oc-dismiss-btn" data-testid="coach-dismiss">F2 HIDES</span>
        </div>
        <h4 class="oc-title">${escapeHtml(tip.title)}</h4>
        <p class="oc-desc">${escapeHtml(tip.desc)}</p>
        <div class="oc-keys-row">${keysHtml}</div>
        <div class="oc-progress-bar"><div class="oc-progress-fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }

  destroy() {
    this._destroyed = true;
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs = [];
    if (typeof window !== 'undefined' && this._keyHandler) {
      window.removeEventListener('keydown', this._keyHandler);
    }
    this.root?.remove?.();
    this.root = null;
  }
}

export function createOnboardingCoach(opts = {}) {
  return new OnboardingCoach(opts);
}

export default OnboardingCoach;
