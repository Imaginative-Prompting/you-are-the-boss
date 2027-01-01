/**
 * Executive Secret Input Sequences, Chair Spin-O-Meter & Execution Mastery Tracker.
 * Owns: src/core/secret-inputs.js (Session 13, @engine)
 *
 * Pure-JS module (Node 24 headless safe; DOM hooks strictly guarded).
 * Rewards playful player agency ("the degree to which the game recognizes and
 * responds to players choices and actions") with live WorkLink reactions,
 * visual/audio cues, and secret achievements — ZERO interference with combat!
 */

import { BOSS_PHASE, EVENTS } from '../contracts/index.js';
import { GP_BUTTON } from './input.js';

export const SECRET_ACHIEVEMENTS = Object.freeze({
  KONAMI_KEYNOTE: Object.freeze({
    id: 'secret_more_you_input',
    title: 'THE MORE YOU INPUT, THE MORE YOU SAVE',
    desc: 'Entered the Executive Keynote Code (↑↑↓↓←→←→BA) to unlock $10T Wafer Gold Mode.',
    secret: true,
  }),
  CHAIR_SPIN: Object.freeze({
    id: 'secret_revolving_door',
    title: 'REVOLVING DOOR POLICY',
    desc: 'Spun Jett Mercer’s executive rolly chair 4 full revolutions live on WorkLink.',
    secret: true,
  }),
  VAPORWARE_DEMO: Object.freeze({
    id: 'secret_vaporware_demo',
    title: 'PRE-RENDERED KEYNOTE DEMO',
    desc: 'Feinted 3 windups in a row without swinging, causing mass WorkLink confusion.',
    secret: true,
  }),
  MARGIT_MASTER: Object.freeze({
    id: 'secret_delayed_layoff',
    title: 'PENDING HR APPROVAL',
    desc: 'Landed 5 Roll-Catches using manual Hold-to-Delay timing in a single run.',
    secret: true,
  }),
});

/** Canonical 10-step Konami sequence in normalized token space */
const KONAMI_SEQUENCE = Object.freeze([
  'UP',
  'UP',
  'DOWN',
  'DOWN',
  'LEFT',
  'RIGHT',
  'LEFT',
  'RIGHT',
  'B',
  'A',
]);

const KB_CODE_TO_TOKEN = Object.freeze({
  ArrowUp: 'UP',
  ArrowDown: 'DOWN',
  ArrowLeft: 'LEFT',
  ArrowRight: 'RIGHT',
  KeyB: 'B',
  KeyA: 'A',
});

const GP_BTN_TO_TOKEN = Object.freeze({
  [GP_BUTTON.UP]: 'UP',
  [GP_BUTTON.DOWN]: 'DOWN',
  [GP_BUTTON.LEFT]: 'LEFT',
  [GP_BUTTON.RIGHT]: 'RIGHT',
  [GP_BUTTON.B]: 'B',
  [GP_BUTTON.A]: 'A',
});

const CHAIR_SPIN_QUIPS = Object.freeze([
  { speakerId: 'emp_01_devon', speakerName: 'Devon (Intern)', role: 'Summer Intern', text: 'Wait... is he just spinning in his chair on camera?' },
  { speakerId: 'emp_04_priya', speakerName: 'Priya', role: 'DevOps Engineer', text: 'HR, please attach a clip of this to my severance packet.' },
  { speakerId: 'emp_10_maren', speakerName: 'Maren', role: 'Co-Founder & Fellow', text: 'He did this exact thing for forty seconds before the Q3 earnings call.' },
]);

const VAPORWARE_QUIPS = Object.freeze([
  { speakerId: 'emp_08_sora', speakerName: 'Sora', role: 'Principal ML', text: 'Hold on—is he actually swinging or is this another pre-rendered demo?!' },
  { speakerId: 'emp_07_darius', speakerName: 'Darius', role: 'Staff Security', text: 'Stop pump-faking my parry timer. Commit to a deliverable!' },
]);

function normalizeAngleDelta(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class SecretInputReactor {
  /**
   * @param {Object} [opts]
   * @param {import('../contracts/events.js').EventBus | null} [opts.eventBus]
   * @param {import('./input.js').InputManager | null} [opts.input]
   * @param {Window | null} [opts.targetWindow]
   * @param {Document | null} [opts.targetDocument]
   */
  constructor(opts = {}) {
    this._eventBus = opts.eventBus ?? null;
    this._input = opts.input ?? null;
    this._win = opts.targetWindow ?? (typeof window !== 'undefined' ? window : null);
    this._doc = opts.targetDocument ?? (typeof document !== 'undefined' ? document : null);

    // Konami Keynote sequence buffer
    /** @type {string[]} */
    this._codeHistory = [];
    this._lastCodeTime = 0;
    this._simTime = 0;
    this._gpPrevTokenBtns = new Map();

    // Active secret modes & unlocked flags
    this.goldenKeynoteMode = false;
    this._unlocked = new Set();

    // Chair Spin-O-Meter (Phase 1 continuous swivel without attacking)
    this._prevBossYaw = null;
    this._accumSpinRad = 0;
    this._spinDirection = 0;
    this._spinIdleTimer = 0;
    this._chairSpinCooldown = 0;
    this._chairSpinQuipIdx = 0;

    // Triple-Feint "Vaporware Demo" detector
    /** @type {number[]} */
    this._feintTimestamps = [];
    this._vaporwareCooldown = 0;
    this._vaporwareQuipIdx = 0;

    // Execution Mastery Metrics (for Run Summary & Telemetry)
    this.stats = {
      rollCatches: 0,
      feintsUsed: 0,
      holdReleases: 0,
      perfectHoldWindowReleases: 0,
      totalHoldMs: 0,
      deviceSwitches: 0,
      chairRevolutions: 0,
      konamiActivations: 0,
      vaporwareBaits: 0,
    };

    /** @type {Array<() => void>} */
    this._unsubs = [];
    this._attached = false;
    this._onKeyDown = (e) => {
      const token = KB_CODE_TO_TOKEN[e.code];
      if (token && !e.repeat) {
        this.pushCodeToken(token);
      }
    };

    if (this._eventBus) this.bindEventBus(this._eventBus);
    if (this._input) this.bindInput(this._input);
    if (this._win && opts.autoAttach !== false) this.attach();
  }

  attach() {
    if (this._attached || !this._win) return;
    this._attached = true;
    this._win.addEventListener('keydown', this._onKeyDown, { passive: true });
  }

  detach() {
    if (!this._attached || !this._win) return;
    this._attached = false;
    this._win.removeEventListener('keydown', this._onKeyDown);
  }

  dispose() {
    this.detach();
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs.length = 0;
  }

  /** @param {import('./input.js').InputManager} input */
  bindInput(input) {
    this._input = input;
    if (input && typeof input.onDeviceChange === 'function') {
      const off = input.onDeviceChange(() => {
        this.stats.deviceSwitches += 1;
      });
      this._unsubs.push(off);
    }
  }

  /** @param {import('../contracts/events.js').EventBus} bus */
  bindEventBus(bus) {
    this._eventBus = bus;
    if (!bus || typeof bus.on !== 'function') return;

    this._unsubs.push(
      bus.on(EVENTS.EMP_HIT, (p) => {
        if (p?.isRollCatch || p?.reason === 'ROLL_CATCH') {
          this.stats.rollCatches += 1;
          if (this.stats.rollCatches >= 5) {
            this._unlockAchievement(SECRET_ACHIEVEMENTS.MARGIT_MASTER);
          }
        }
      })
    );

    this._unsubs.push(
      bus.on(EVENTS.BOSS_ATTACK_FEINT, () => {
        this._recordFeint();
      })
    );

    this._unsubs.push(
      bus.on(EVENTS.BOSS_ATTACK_ACTIVE, () => {
        // Committing an actual swing resets consecutive feint-only streak & chair spin streak
        this._feintTimestamps.length = 0;
        this._accumSpinRad = 0;
      })
    );
  }

  /**
   * Push a normalized code token ('UP'|'DOWN'|'LEFT'|'RIGHT'|'B'|'A') into the Konami Keynote detector.
   * Safe to call directly in Node unit tests!
   * @param {string} token
   * @returns {boolean} true if the secret sequence just completed
   */
  pushCodeToken(token) {
    if (!token) return false;
    // Reset stale sequence if > 3.5s between presses
    if (this._simTime - this._lastCodeTime > 3.5) {
      this._codeHistory.length = 0;
    }
    this._lastCodeTime = this._simTime;
    this._codeHistory.push(token);
    if (this._codeHistory.length > KONAMI_SEQUENCE.length) {
      this._codeHistory.shift();
    }

    if (this._codeHistory.length === KONAMI_SEQUENCE.length) {
      let match = true;
      for (let i = 0; i < KONAMI_SEQUENCE.length; i++) {
        if (this._codeHistory[i] !== KONAMI_SEQUENCE[i]) {
          match = false;
          break;
        }
      }
      if (match) {
        this._codeHistory.length = 0;
        this._activateKonamiKeynote();
        return true;
      }
    }
    return false;
  }

  /**
   * Step detectors each frame/tick. Zero allocations in steady state.
   * @param {number} dt
   * @param {any} [inputFrame]
   * @param {any} [bossState]
   */
  update(dt, inputFrame = null, bossState = null) {
    const safeDt = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 1 / 60));
    this._simTime += safeDt;

    if (this._chairSpinCooldown > 0) this._chairSpinCooldown = Math.max(0, this._chairSpinCooldown - safeDt);
    if (this._vaporwareCooldown > 0) this._vaporwareCooldown = Math.max(0, this._vaporwareCooldown - safeDt);

    // 1. Poll Gamepad D-Pad + B/A for Konami Keynote Code
    this._pollGamepadCode();

    // 2. Track Hold-to-Delay precision & Feints from InputFrame (falls back to input.getLastFrame() if omitted)
    const frame = inputFrame || this._input?.getLastFrame?.() || null;
    if (frame) {
      if (frame.justReleased && frame.holdDuration >= 0.26) {
        const ms = Math.round(frame.holdDuration * 1000);
        this.stats.holdReleases += 1;
        this.stats.totalHoldMs += ms;
        // 510ms-760ms is the core Margit roll-catch sweet spot against 0.35s medium i-frames
        if (ms >= 510 && ms <= 760) {
          this.stats.perfectHoldWindowReleases += 1;
        }
      }
      if (frame.feintPressed && !this._eventBus) {
        // Fallback tracking when EventBus isn't wired
        this._recordFeint();
      }
    }

    // 3. Chair Spin-O-Meter (Phase 1 continuous 360° executive chair swivel!)
    if (bossState && bossState.phase === BOSS_PHASE.PHASE_1) {
      const attacking = Boolean(bossState.activeAttack);
      const yaw = Number(bossState.yaw ?? bossState.facingYaw);
      if (attacking || !Number.isFinite(yaw)) {
        this._accumSpinRad = 0;
        this._spinDirection = 0;
        this._prevBossYaw = Number.isFinite(yaw) ? yaw : null;
      } else if (this._prevBossYaw === null) {
        this._prevBossYaw = yaw;
      } else {
        const delta = normalizeAngleDelta(this._prevBossYaw, yaw);
        this._prevBossYaw = yaw;
        const absDelta = Math.abs(delta);
        if (absDelta > 0.015) {
          const dir = delta > 0 ? 1 : -1;
          if (this._spinDirection !== 0 && dir !== this._spinDirection) {
            // Reversed direction cleanly restarts revolution counter
            this._accumSpinRad = absDelta;
          } else {
            this._accumSpinRad += absDelta;
          }
          this._spinDirection = dir;
          this._spinIdleTimer = 0;

          // Count whole revolutions
          const revs = this._accumSpinRad / (Math.PI * 2);
          if (revs >= 4.0 && this._chairSpinCooldown <= 0) {
            this.stats.chairRevolutions += Math.floor(revs);
            this._accumSpinRad = 0;
            this._chairSpinCooldown = 14.0;
            this._triggerChairSpinSecret(bossState);
          }
        } else {
          this._spinIdleTimer += safeDt;
          if (this._spinIdleTimer > 0.85) {
            this._accumSpinRad = 0;
            this._spinDirection = 0;
          }
        }
      }
    } else {
      this._accumSpinRad = 0;
      this._prevBossYaw = null;
    }
  }

  resetRunStats() {
    this.stats.rollCatches = 0;
    this.stats.feintsUsed = 0;
    this.stats.holdReleases = 0;
    this.stats.perfectHoldWindowReleases = 0;
    this.stats.totalHoldMs = 0;
    this.stats.chairRevolutions = 0;
    this._accumSpinRad = 0;
    this._feintTimestamps.length = 0;
  }

  getSummary() {
    const avgHoldMs =
      this.stats.holdReleases > 0
        ? Math.round(this.stats.totalHoldMs / this.stats.holdReleases)
        : 0;
    return {
      ...this.stats,
      avgHoldMs,
      goldenKeynoteMode: this.goldenKeynoteMode,
      unlockedSecrets: Array.from(this._unlocked),
    };
  }

  // --------------------------------------------------------------------------
  // INTERNAL TRIGGERS
  // --------------------------------------------------------------------------

  _pollGamepadCode() {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || typeof nav.getGamepads !== 'function') return;
    let pads;
    try { pads = nav.getGamepads(); } catch { return; }
    if (!pads) return;

    let gp = null;
    for (let i = 0; i < pads.length; i++) {
      if (pads[i]?.connected) { gp = pads[i]; break; }
    }
    if (!gp || !gp.buttons) {
      this._gpPrevTokenBtns.clear();
      return;
    }

    for (const [btnIdxStr, token] of Object.entries(GP_BTN_TO_TOKEN)) {
      const idx = Number(btnIdxStr);
      const down = Boolean(gp.buttons[idx]?.pressed);
      const prev = Boolean(this._gpPrevTokenBtns.get(idx));
      this._gpPrevTokenBtns.set(idx, down);
      if (down && !prev) {
        this.pushCodeToken(token);
      }
    }
  }

  _recordFeint() {
    this.stats.feintsUsed += 1;
    const now = this._simTime;
    this._feintTimestamps.push(now);
    // Prune feints older than 4.5s
    while (this._feintTimestamps.length > 0 && now - this._feintTimestamps[0] > 4.5) {
      this._feintTimestamps.shift();
    }
    if (this._feintTimestamps.length >= 3 && this._vaporwareCooldown <= 0) {
      this._feintTimestamps.length = 0;
      this._vaporwareCooldown = 16.0;
      this.stats.vaporwareBaits += 1;
      this._triggerVaporwareSecret();
    }
  }

  _activateKonamiKeynote() {
    this.goldenKeynoteMode = !this.goldenKeynoteMode;
    this.stats.konamiActivations += 1;

    if (this._doc?.documentElement?.dataset) {
      if (this.goldenKeynoteMode) {
        this._doc.documentElement.dataset.goldenKeynote = '1';
      } else {
        delete this._doc.documentElement.dataset.goldenKeynote;
      }
    }

    this._unlockAchievement(SECRET_ACHIEVEMENTS.KONAMI_KEYNOTE);

    this._eventBus?.emit?.('secret:konami_keynote', {
      enabled: this.goldenKeynoteMode,
      label: this.goldenKeynoteMode ? '$10T WAFER GOLD EDITION' : 'STANDARD SILICON FINISH',
    });

    this._eventBus?.emit?.(EVENTS.WORKLINK_CHAT_MSG, {
      speakerId: 'system',
      speakerName: 'Verdant IR Bot',
      role: 'Investor Relations',
      text: this.goldenKeynoteMode
        ? '10-FOR-1 EXECUTIVE CONFIDENCE SPLIT ACTIVATED — The more you input, the more you save.'
        : 'Executive Gold Sheen returned to standard Obsidian Leather finish.',
      tag: 'secret',
    });

    this._input?.rumblePreset?.('phase2Shatter');
  }

  _triggerChairSpinSecret(bossState) {
    const quip = CHAIR_SPIN_QUIPS[this._chairSpinQuipIdx % CHAIR_SPIN_QUIPS.length];
    this._chairSpinQuipIdx += 1;

    this._unlockAchievement(SECRET_ACHIEVEMENTS.CHAIR_SPIN);
    this._eventBus?.emit?.('secret:chair_spin', {
      pos: { x: bossState.x ?? 0, y: 0.2, z: bossState.z ?? 0 },
      revolutions: 4,
    });
    this._eventBus?.emit?.(EVENTS.WORKLINK_CHAT_MSG, {
      ...quip,
      tag: 'easter_egg',
    });
    this._eventBus?.emit?.(EVENTS.VFX_BURST, {
      kind: 'caster_sparks',
      pos: { x: bossState.x ?? 0, y: 0.12, z: bossState.z ?? 0 },
      scale: 1.6,
      color: '#ffd166',
    });
    this._input?.rumblePreset?.('chairDrift');
  }

  _triggerVaporwareSecret() {
    const quip = VAPORWARE_QUIPS[this._vaporwareQuipIdx % VAPORWARE_QUIPS.length];
    this._vaporwareQuipIdx += 1;

    this._unlockAchievement(SECRET_ACHIEVEMENTS.VAPORWARE_DEMO);
    this._eventBus?.emit?.('secret:vaporware_feint', { count: 3 });
    this._eventBus?.emit?.(EVENTS.WORKLINK_CHAT_MSG, {
      ...quip,
      tag: 'mindgame',
    });
    this._input?.rumblePreset?.('feint');
  }

  _unlockAchievement(ach) {
    if (!ach || this._unlocked.has(ach.id)) return;
    this._unlocked.add(ach.id);
    this._eventBus?.emit?.(EVENTS.ACHIEVEMENT_UNLOCKED, { ...ach });
  }
}

export function createSecretInputReactor(opts = {}) {
  return new SecretInputReactor(opts);
}

export default SecretInputReactor;
