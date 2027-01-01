/**
 * src/systems/combat-feel-director.js
 * Unified AAA Combat Feel, Hitstop/Slow-Mo, Impact Choreography,
 * Hit/Miss Readability Classifier, Gamepad Dual-Rumble Haptics & Boss Mastery Tracker.
 *
 * Owner: Session 3 (Board: Combat & Controls Director)
 * PURE Native ES Module — ZERO top-level Three.js or DOM imports (Node 24 + Browser safe).
 *
 * Connects purely via EventBus + optional fault-tolerant adapters to:
 *  - src/sim/game-engine.js (@11) & src/boss/boss-controller.js (@19)
 *  - src/core/camera.js (@14) — trauma, FOV punch, hitstop micro-shake, jumbotron cuts
 *  - src/boss/boss-anim.js (@23) — hitstop vibration & directional flinch
 *  - src/boss/boss-hud.js (@24) — crisp hit/miss reason callouts & onboarding tips
 *  - src/render/vfx.js (@16) & src/audio/audio-manager.js (@88) — impact bursts & stings
 *  - src/systems/keynote-director.js (@8) — mastery & variety events
 */

import { EVENTS } from '../contracts/events.js';
import { HIT_OUTCOME } from '../contracts/constants.js';

export const FEEL_EVENTS = Object.freeze({
  CALLOUT: 'combat:feel:callout',         // { code, label, sublabel, color, priority, pos, isTip, durationSec }
  HITSTOP_START: 'combat:feel:hitstop',   // { durationSec, intensity, reason }
  SLOWMO_START: 'combat:feel:slowmo',     // { scale, durationSec, reason }
  VARIETY_BONUS: 'combat:feel:variety',   // { streak, overclockBonus, label }
  FEINT_BAIT: 'combat:feel:feint_bait',   // { employeeId, attackId }
  HAPTIC: 'combat:feel:haptic',           // { strong, weak, durationMs, tag }
});

/**
 * Calibrated to notes/soulslike-combat-spec.md (@6) & notes/combat-controls-charter.md (@3).
 */
export const FEEL_PRESETS = Object.freeze({
  HIT_LIGHT: {
    hitstopSec: 0.045, trauma: 0.22, fovKick: 1.4,
    rumble: { strong: 0.30, weak: 0.55, ms: 65 },
    broadcastShot: null,
  },
  HIT_HEAVY: {
    hitstopSec: 0.085, trauma: 0.48, fovKick: 3.0,
    rumble: { strong: 0.72, weak: 0.65, ms: 120 },
    broadcastShot: 'HERO_LOW_ANGLE',
  },
  ROLL_CATCH: {
    hitstopSec: 0.105, trauma: 0.62, fovKick: 4.2,
    rumble: { strong: 0.85, weak: 0.95, ms: 150 },
    broadcastShot: 'DRAMATIC_CLOSEUP',
  },
  CONDITIONED_ROLL_CATCH: {
    hitstopSec: 0.125, trauma: 0.74, fovKick: 5.0,
    rumble: { strong: 0.95, weak: 1.0, ms: 185 },
    broadcastShot: 'DRAMATIC_CLOSEUP',
  },
  GUARD_BREAK: {
    hitstopSec: 0.115, trauma: 0.68, fovKick: 4.5,
    rumble: { strong: 0.92, weak: 0.80, ms: 190 },
    broadcastShot: 'DRAMATIC_CLOSEUP',
  },
  GRAB_SLAM: {
    hitstopSec: 0.120, trauma: 0.82, fovKick: 5.8,
    rumble: { strong: 1.0, weak: 0.70, ms: 260 },
    broadcastShot: 'DRAMATIC_CLOSEUP',
  },
  HEAL_INTERCEPT: {
    hitstopSec: 0.120, trauma: 0.64, fovKick: 4.6,
    rumble: { strong: 0.80, weak: 1.0, ms: 170 },
    broadcastShot: 'CHALLENGER_OTS',
  },
  EXHAUSTED_PUNISH: {
    hitstopSec: 0.095, trauma: 0.54, fovKick: 3.4,
    rumble: { strong: 0.75, weak: 0.75, ms: 135 },
    broadcastShot: 'TWO_SHOT_SIDELINE',
  },
  PARRIED: {
    hitstopSec: 0.130, trauma: 0.60, fovKick: -3.2,
    rumble: { strong: 0.85, weak: 0.90, ms: 180 },
    broadcastShot: 'DRAMATIC_CLOSEUP',
  },
  BOSS_STAGGER: {
    hitstopSec: 0.145, trauma: 0.78, fovKick: -4.0,
    rumble: { strong: 0.95, weak: 0.45, ms: 240 },
    broadcastShot: 'HERO_LOW_ANGLE',
  },
  KILL_BLOW: {
    hitstopSec: 0.180, slowMoScale: 0.26, slowMoSec: 0.42, trauma: 0.92, fovKick: 6.5,
    rumble: { strong: 1.0, weak: 0.90, ms: 320 },
    broadcastShot: 'DRAMATIC_CLOSEUP',
  },
  ULT_CAST: {
    hitstopSec: 0.060, trauma: 0.55, fovKick: 6.0,
    rumble: { strong: 0.80, weak: 0.55, ms: 220 },
    broadcastShot: 'OVERHEAD_TACTICAL',
  },
  FEINT_BAIT: {
    hitstopSec: 0.025, trauma: 0.14, fovKick: 1.2,
    rumble: { strong: 0.20, weak: 0.65, ms: 55 },
    broadcastShot: null,
  },
  DODGED_IFRAMES: {
    hitstopSec: 0.0, trauma: 0.06, fovKick: 0.0,
    rumble: { strong: 0.08, weak: 0.22, ms: 35 },
    broadcastShot: null,
  },
  BLOCKED: {
    hitstopSec: 0.032, trauma: 0.16, fovKick: 0.6,
    rumble: { strong: 0.35, weak: 0.30, ms: 55 },
    broadcastShot: null,
  },
});

const CALLOUT_STYLES = Object.freeze({
  CONDITIONED_ROLL_CATCH: {
    label: 'CONDITIONED ROLL-CATCH!',
    sublabel: 'OUTSMARTED WORKLINK · 1.25× DMG',
    color: '#ffe052',
    priority: 5,
    durationSec: 1.45,
  },
  ROLL_CATCH: {
    label: 'ROLL-CATCH!',
    sublabel: 'CAUGHT OUT OF I-FRAMES · 1.25× DMG',
    color: '#ffb020',
    priority: 4,
    durationSec: 1.25,
  },
  HEAL_INTERCEPT: {
    label: 'HEAL INTERCEPT!',
    sublabel: 'ESPRESSO SHATTERED · HEAL DENIED',
    color: '#ff4458',
    priority: 5,
    durationSec: 1.45,
  },
  GUARD_BREAK: {
    label: 'GUARD BREAK!',
    sublabel: 'SHIELD SHATTERED · 1.5× STAGGER',
    color: '#ff7a22',
    priority: 5,
    durationSec: 1.4,
  },
  GRABBED: {
    label: 'TAKEN OFFLINE!',
    sublabel: 'UNBLOCKABLE COMMAND GRAB',
    color: '#ff2e4c',
    priority: 4,
    durationSec: 1.25,
  },
  EXHAUSTED_PUNISH: {
    label: 'STAMINA BANKRUPT!',
    sublabel: 'ZERO STAMINA · FULL PUNISH',
    color: '#00ff99',
    priority: 4,
    durationSec: 1.2,
  },
  FEINT_BAIT: {
    label: 'FEINT BAITED!',
    sublabel: 'PUMP-FAKE DREW EARLY ROLL · STRIKE NOW',
    color: '#44ffaa',
    priority: 3,
    durationSec: 1.1,
  },
  DODGED_IFRAMES: {
    label: 'I-FRAME DODGED',
    sublabel: 'HOLD ATTACK TO DELAY & ROLL-CATCH',
    color: '#66e4ff',
    priority: 2,
    durationSec: 0.95,
    isTip: true,
  },
  BLOCKED: {
    label: 'BLOCKED',
    sublabel: 'BREAK GUARD WITH GRAB [F/B] OR HEAVY',
    color: '#a8bac8',
    priority: 2,
    durationSec: 0.95,
    isTip: true,
  },
  PARRIED: {
    label: 'PARRIED!',
    sublabel: 'DEFLECTED · MIX HOLD DELAY OR GRAB',
    color: '#ffe066',
    priority: 5,
    durationSec: 1.45,
    isTip: true,
  },
  BOSS_STAGGER: {
    label: 'POISE BROKEN!',
    sublabel: 'STAGGERED — WATCH HEAVY RECOVERY',
    color: '#ff3b3b',
    priority: 5,
    durationSec: 1.5,
  },
  THERMAL_THROTTLE: {
    label: 'THERMAL THROTTLE!',
    sublabel: '100% HEAT — WEAVE LIGHT COMBOS TO COOL',
    color: '#ff6622',
    priority: 5,
    durationSec: 1.5,
    isTip: true,
  },
  VARIETY_SURGE: {
    label: 'KEYNOTE MIXUP!',
    sublabel: '4+ UNIQUE MOVES · WORKLINK CONFUSED',
    color: '#00ff88',
    priority: 3,
    durationSec: 1.2,
  },
});

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Safely trigger dual-motor rumble on active W3C standard gamepads.
 * Zero-throw in Node.js, Safari, headless Chrome, or KB+M sessions.
 */
function triggerGamepadRumble(strong, weak, durationMs, activeDevice) {
  if (activeDevice && activeDevice !== 'gamepad') return;
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
  try {
    const pads = navigator.getGamepads();
    if (!pads) return;
    for (let i = 0; i < pads.length; i++) {
      const pad = pads[i];
      if (!pad || !pad.connected) continue;
      const act = pad.vibrationActuator;
      if (act && typeof act.playEffect === 'function') {
        act.playEffect('dual-rumble', {
          startDelay: 0,
          duration: Math.max(20, Math.min(600, Math.round(durationMs))),
          strongMagnitude: clamp(strong, 0, 1),
          weakMagnitude: clamp(weak, 0, 1),
        }).catch(() => {});
        break;
      }
    }
  } catch {
    // Non-fatal: haptics unsupported or denied
  }
}

export class CombatFeelDirector {
  /**
   * @param {Object} [opts]
   * @param {import('../contracts/events.js').EventBus | null} [opts.bus]
   * @param {any} [opts.camera] - @14 CameraSystem (optional)
   * @param {any} [opts.bossAnim] - @23 BossAnimator (optional)
   * @param {boolean} [opts.hapticsEnabled]
   */
  constructor(opts = {}) {
    this.bus = opts.bus || null;
    this.camera = opts.camera || null;
    this.bossAnim = opts.bossAnim || null;
    this.hapticsEnabled = opts.hapticsEnabled !== false;

    this._time = 0;
    this._activeDevice = 'kbm';
    this._unsubs = [];

    // Hitstop & slow-mo state
    this._hitstopRemaining = 0;
    this._hitstopIntensity = 0;
    this._slowMoTimer = 0;
    this._slowMoDuration = 0;
    this._slowMoStartScale = 1.0;

    // Margit Hold-Delay haptic pulse pacing
    this._holdPulseAccum = 0;

    // Live combat timeline tracking for authoritative reason classification
    this._lastEmpDodgeStart = -99;
    this._lastEmpIFrameEnd = -99;
    this._lastEmpHealStart = -99;
    this._empIsExhausted = false;
    this._lastBossFeintTime = -99;
    this._lastBossFeintAttackId = null;
    this._feintBaitCredited = false;
    this._lastBossDelayHeldSec = 0;
    this._lastBossAttackId = null;

    // Onboarding tip rate-limiting (show tips early without spamming veterans!)
    this._tipCounts = Object.create(null);
    this._lastCalloutByCode = Object.create(null);

    // Recent unique moves for Variety Bonus tracking
    this._recentAttackWindow = [];
    this._varietyStreak = 0;

    // Active HUD callout queue (HUD @24 can either subscribe to FEEL_EVENTS.CALLOUT or poll getActiveCallouts())
    this._activeCallouts = [];

    // Per-fight & per-run Boss Mastery telemetry
    this.stats = this._createEmptyStats();

    if (this.bus) {
      this.attachBus(this.bus);
    }
  }

  _createEmptyStats() {
    return {
      totalHitsLanded: 0,
      rollCatches: 0,
      conditionedRollCatches: 0,
      healIntercepts: 0,
      guardBreaks: 0,
      grabsLanded: 0,
      exhaustedPunishes: 0,
      feintBaits: 0,
      dodgesByEnemy: 0,
      blocksByEnemy: 0,
      parriesSuffered: 0,
      staggersSuffered: 0,
      thermalThrottles: 0,
      varietyBonuses: 0,
      peakVarietyStreak: 0,
    };
  }

  resetFightStats() {
    this._lastEmpDodgeStart = -99;
    this._lastEmpIFrameEnd = -99;
    this._lastEmpHealStart = -99;
    this._empIsExhausted = false;
    this._lastBossFeintTime = -99;
    this._feintBaitCredited = false;
    this._recentAttackWindow.length = 0;
    this._varietyStreak = 0;
  }

  resetRunStats() {
    this.resetFightStats();
    this.stats = this._createEmptyStats();
    this._tipCounts = Object.create(null);
    this._activeCallouts.length = 0;
  }

  setAdapters({ camera, bossAnim, hapticsEnabled } = {}) {
    if (camera !== undefined) this.camera = camera;
    if (bossAnim !== undefined) this.bossAnim = bossAnim;
    if (typeof hapticsEnabled === 'boolean') this.hapticsEnabled = hapticsEnabled;
  }

  setInputDevice(device) {
    if (device === 'kbm' || device === 'gamepad') {
      this._activeDevice = device;
    }
  }

  /** Subscribe cleanly to canonical EventBus signals. */
  attachBus(bus) {
    this.detachBus();
    this.bus = bus;
    if (!bus || typeof bus.on !== 'function') return;

    const sub = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    sub(EVENTS.RUN_STARTED, () => this.resetRunStats());
    sub(EVENTS.WAVE_STARTED, () => this.resetFightStats());

    sub(EVENTS.BOSS_ATTACK_WINDUP, (p) => this._onBossWindup(p));
    sub(EVENTS.BOSS_ATTACK_ACTIVE, (p) => this._onBossActive(p));
    sub(EVENTS.BOSS_ATTACK_FEINT, (p) => this._onBossFeint(p));
    sub(EVENTS.BOSS_GRAB_CONNECT, (p) => this._onBossGrabConnect(p));
    sub(EVENTS.BOSS_GRAB_SLAM, (p) => this._onBossGrabSlam(p));
    sub(EVENTS.BOSS_HIT, (p) => this._onBossHit(p));
    sub(EVENTS.BOSS_STAGGERED, (p) => this._onBossStaggered(p));
    sub(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, () => {
      this._applyPreset(FEEL_PRESETS.ULT_CAST, { x: 0, z: 0 }, 'phase2');
    });

    sub(EVENTS.EMP_DODGE, (p) => this._onEmpDodge(p));
    sub(EVENTS.EMP_BLOCK, (p) => this._onEmpBlock(p));
    sub(EVENTS.EMP_PARRY, (p) => this._onEmpParry(p));
    sub(EVENTS.EMP_EXHAUSTED, () => {
      this._empIsExhausted = true;
    });
    sub(EVENTS.EMP_HEAL_START, () => {
      this._lastEmpHealStart = this._time;
    });
    sub(EVENTS.EMP_HEAL_INTERRUPTED, (p) => this._onHealIntercept(p));
    sub(EVENTS.EMP_HIT, (p) => this._onEmpHit(p));
    sub(EVENTS.EMP_DEAD, (p) => this._onEmpDead(p));

    // Also listen for optional thermal-throttle or i-frame-miss events emitted by boss-controller/sim
    sub('boss:thermal_throttle', (p) => this._onThermalThrottle(p));
    sub('emp:dodged_attack', (p) => this._onEmpDodgedAttack(p));
  }

  detachBus() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs.length = 0;
  }

  // -------------------------------------------------------------------------
  // Core Frame Update (returns timeScale for sim loop & cleans callout queue)
  // -------------------------------------------------------------------------

  /**
   * Advance real-time feel timers (call with unscaled frame dt).
   * @param {number} rawDt - real seconds since last frame
   * @param {Object} [liveState] - optional { boss, employee, inputDevice }
   * @returns {{ simTimeScale: number, isHitstopped: boolean, hitstopRemaining: number, slowMoScale: number }}
   */
  update(rawDt, liveState = null) {
    const dt = Math.min(Math.max(0, rawDt || 0), 0.1);
    this._time += dt;

    const liveDev = liveState?.inputDevice || liveState?.device;
    if (liveDev) {
      this._activeDevice = liveDev;
    }

    // Track employee exhaustion & Margit hold-delay tension feedback from live state if provided
    if (liveState?.employee) {
      this._empIsExhausted = Boolean(liveState.employee.isExhausted || liveState.employee.actionState === 'EXHAUSTED');
    }

    if (liveState?.boss?.activeAttack) {
      const atk = liveState.boss.activeAttack;
      if (typeof atk.delayHeldSec === 'number') {
        this._lastBossDelayHeldSec = atk.delayHeldSec;
      }
      // Subtle haptic heartbeat while charging a Margit hold-delay!
      const isHolding = liveState.boss.actionState === 'WINDUP_HOLD' || (atk.stage === 'WINDUP' && (atk.delayHeldSec || 0) > 0.08);
      if (isHolding) {
        this._holdPulseAccum += dt;
        if (this._holdPulseAccum >= 0.14) {
          this._holdPulseAccum = 0;
          const intensity = clamp((atk.delayHeldSec || 0) / 0.65, 0.15, 1.0);
          this._fireHaptic(0.08 * intensity, 0.28 * intensity, 45, 'hold_delay_pulse');
        }
      } else {
        this._holdPulseAccum = 0;
      }
    } else {
      this._holdPulseAccum = 0;
    }

    // Expire callouts
    for (let i = this._activeCallouts.length - 1; i >= 0; i--) {
      this._activeCallouts[i].remaining -= dt;
      if (this._activeCallouts[i].remaining <= 0) {
        this._activeCallouts.splice(i, 1);
      }
    }

    // Resolve Hitstop (freeze) -> Slow-Mo curve -> Normal 1.0x
    let isHitstopped = false;
    let simTimeScale = 1.0;

    if (this._hitstopRemaining > 0) {
      this._hitstopRemaining = Math.max(0, this._hitstopRemaining - dt);
      isHitstopped = true;
      simTimeScale = 0.0;
    } else if (this._slowMoTimer > 0 && this._slowMoDuration > 0) {
      this._slowMoTimer = Math.max(0, this._slowMoTimer - dt);
      const t = 1 - this._slowMoTimer / this._slowMoDuration;
      // Cubic ease-out back to full 1.0x speed
      const eased = 1 - Math.pow(1 - clamp(t, 0, 1), 3);
      simTimeScale = this._slowMoStartScale + (1.0 - this._slowMoStartScale) * eased;
    }

    return {
      simTimeScale,
      isHitstopped,
      hitstopRemaining: this._hitstopRemaining,
      slowMoScale: isHitstopped ? 0 : simTimeScale,
    };
  }

  /** Current simulation time multiplier (0 during hitstop, 0.26..1 during kill slow-mo, 1 normal). */
  getSimTimeScale() {
    if (this._hitstopRemaining > 0) return 0.0;
    if (this._slowMoTimer > 0 && this._slowMoDuration > 0) {
      const t = 1 - this._slowMoTimer / this._slowMoDuration;
      const eased = 1 - Math.pow(1 - clamp(t, 0, 1), 3);
      return this._slowMoStartScale + (1.0 - this._slowMoStartScale) * eased;
    }
    return 1.0;
  }

  isHitstopped() {
    return this._hitstopRemaining > 0;
  }

  /**
   * Authoritatively classify why a hit connected (usable directly by sim/boss-controller too!).
   * @param {Object} info
   * @returns {string} HIT_OUTCOME.* or 'CONDITIONED_ROLL_CATCH'
   */
  classifyHitOutcome(info = {}) {
    if (info.reason && CALLOUT_STYLES[info.reason]) return info.reason;
    if (info.isGrab || info.damageType === 'GRAB') return HIT_OUTCOME.GRABBED;
    if (info.interruptedHeal || info.isHealIntercept) return HIT_OUTCOME.HEAL_INTERCEPT;
    if (info.guardBroken || info.isGuardBreak) return HIT_OUTCOME.GUARD_BREAK;

    const sinceIFrameEnd = this._time - this._lastEmpIFrameEnd;
    const isRollCatch = Boolean(
      info.isRollCatch ||
      (sinceIFrameEnd >= -0.02 && sinceIFrameEnd <= 0.24)
    );
    if (isRollCatch) {
      const heldDelay = Number(info.delayHeldSec ?? this._lastBossDelayHeldSec ?? 0);
      if (info.isConditioned || heldDelay >= 0.24 || (this._time - this._lastBossFeintTime) < 1.35) {
        return 'CONDITIONED_ROLL_CATCH';
      }
      return HIT_OUTCOME.ROLL_CATCH;
    }

    if (info.targetExhausted || this._empIsExhausted) {
      return HIT_OUTCOME.EXHAUSTED_PUNISH;
    }
    return HIT_OUTCOME.HIT;
  }

  /**
   * Read-only list of live HUD callouts sorted by priority (newest high-priority first).
   */
  getActiveCallouts() {
    return this._activeCallouts.map((c) => ({ ...c }));
  }

  getSnapshot() {
    return {
      hitstopRemaining: Number(this._hitstopRemaining.toFixed(3)),
      slowMoRemaining: Number(this._slowMoTimer.toFixed(3)),
      varietyStreak: this._varietyStreak,
      activeCallouts: this.getActiveCallouts(),
      stats: { ...this.stats },
    };
  }

  // -------------------------------------------------------------------------
  // Event Handlers
  // -------------------------------------------------------------------------

  _onBossWindup(payload = {}) {
    const id = payload.attackId || null;
    this._lastBossAttackId = id;
    this._lastBossDelayHeldSec = 0;

    if (payload.slot === 'slot6_hold' || payload.slot === 'ULTIMATE' || (id && (id.includes('quake') || id.includes('supernova')))) {
      this._applyPreset(FEEL_PRESETS.ULT_CAST, payload.boss, 'ult_windup');
    }

    // Track Boss Variety Mastery (4 distinct attacks in a row without repeating!)
    if (id) {
      if (this._recentAttackWindow.includes(id)) {
        this._varietyStreak = 1;
        this._recentAttackWindow = [id];
      } else {
        this._recentAttackWindow.push(id);
        if (this._recentAttackWindow.length > 5) this._recentAttackWindow.shift();
        this._varietyStreak += 1;
        if (this._varietyStreak > this.stats.peakVarietyStreak) {
          this.stats.peakVarietyStreak = this._varietyStreak;
        }
        if (this._varietyStreak === 4) {
          this.stats.varietyBonuses += 1;
          this._pushCallout('VARIETY_SURGE', payload.boss);
          this._emit(FEEL_EVENTS.VARIETY_BONUS, {
            streak: this._varietyStreak,
            overclockBonus: 12,
            label: 'KEYNOTE MIXUP!',
          });
        }
      }
    }
  }

  _onBossActive(payload = {}) {
    if (typeof payload.delayHeldSec === 'number') {
      this._lastBossDelayHeldSec = payload.delayHeldSec;
    }
  }

  _onBossFeint(payload = {}) {
    this._lastBossFeintTime = this._time;
    this._lastBossFeintAttackId = payload.attackId || this._lastBossAttackId;
    this._feintBaitCredited = false;
    this._fireHaptic(0.15, 0.35, 45, 'feint');
  }

  _onBossGrabConnect(payload = {}) {
    this.stats.grabsLanded += 1;
    this._pushCallout('GRABBED', payload.employee || payload.boss);
    this._applyPreset(FEEL_PRESETS.HIT_HEAVY, payload.employee || payload.boss, 'grab_connect');
  }

  _onBossGrabSlam(payload = {}) {
    this._applyPreset(FEEL_PRESETS.GRAB_SLAM, payload.employee || payload.boss, 'grab_slam');
  }

  _onBossHit(payload = {}) {
    const dmg = Number(payload.damage ?? 30);
    const heavy = dmg >= 55 || Boolean(payload.isCrit);
    this._triggerCameraAndAnim(heavy ? 0.45 : 0.20, heavy ? -2.4 : -0.8, payload.pos, heavy ? 0.065 : 0.030);
    this._fireHaptic(heavy ? 0.85 : 0.45, heavy ? 0.35 : 0.25, heavy ? 140 : 70, 'boss_damaged');
  }

  _onBossStaggered(payload = {}) {
    this.stats.staggersSuffered += 1;
    this._pushCallout('BOSS_STAGGER', payload.boss);
    this._applyPreset(FEEL_PRESETS.BOSS_STAGGER, payload.boss, 'boss_stagger');
  }

  _onThermalThrottle(payload = {}) {
    this.stats.thermalThrottles += 1;
    this._pushCallout('THERMAL_THROTTLE', payload.boss);
    this._fireHaptic(0.65, 0.80, 180, 'thermal_throttle');
  }

  _onEmpDodge(payload = {}) {
    this._lastEmpDodgeStart = this._time;
    // Standard soulslike i-frame window (~0.35s default, overridden if payload specifies)
    const iFrameLen = Number(payload.iFrameDurationSec ?? 0.35);
    this._lastEmpIFrameEnd = this._time + iFrameLen;

    // Did a Boss Windup Feint just bait this roll?!
    if (!this._feintBaitCredited && (this._time - this._lastBossFeintTime) <= 0.55) {
      this._feintBaitCredited = true;
      this.stats.feintBaits += 1;
      this._pushCallout('FEINT_BAIT', payload.pos);
      this._applyPreset(FEEL_PRESETS.FEINT_BAIT, payload.pos, 'feint_bait');
      this._emit(FEEL_EVENTS.FEINT_BAIT, {
        employeeId: payload.employeeId || null,
        attackId: this._lastBossFeintAttackId,
      });
    }
  }

  _onEmpDodgedAttack(payload = {}) {
    this.stats.dodgesByEnemy += 1;
    this._pushCallout('DODGED_IFRAMES', payload.pos);
    this._applyPreset(FEEL_PRESETS.DODGED_IFRAMES, payload.pos, 'dodged_iframes');
  }

  _onEmpBlock(payload = {}) {
    if (payload.guardBroken) {
      this.stats.guardBreaks += 1;
      this._pushCallout('GUARD_BREAK', payload.pos);
      this._applyPreset(FEEL_PRESETS.GUARD_BREAK, payload.pos, 'guard_break');
    } else {
      this.stats.blocksByEnemy += 1;
      this._pushCallout('BLOCKED', payload.pos);
      this._applyPreset(FEEL_PRESETS.BLOCKED, payload.pos, 'blocked');
    }
  }

  _onEmpParry(payload = {}) {
    this.stats.parriesSuffered += 1;
    this._pushCallout('PARRIED', payload.pos);
    this._applyPreset(FEEL_PRESETS.PARRIED, payload.pos, 'parried');
  }

  _onHealIntercept(payload = {}) {
    this.stats.healIntercepts += 1;
    this._pushCallout('HEAL_INTERCEPT', payload.pos);
    this._applyPreset(FEEL_PRESETS.HEAL_INTERCEPT, payload.pos, 'heal_intercept');
  }

  _onEmpHit(payload = {}) {
    this.stats.totalHitsLanded += 1;
    const outcome = this.classifyHitOutcome(payload);
    const dmg = Number(payload.damage ?? 60);

    switch (outcome) {
      case 'CONDITIONED_ROLL_CATCH':
        this.stats.rollCatches += 1;
        this.stats.conditionedRollCatches += 1;
        this._pushCallout('CONDITIONED_ROLL_CATCH', payload.pos);
        this._applyPreset(FEEL_PRESETS.CONDITIONED_ROLL_CATCH, payload.pos, outcome);
        break;
      case HIT_OUTCOME.ROLL_CATCH:
        this.stats.rollCatches += 1;
        this._pushCallout('ROLL_CATCH', payload.pos);
        this._applyPreset(FEEL_PRESETS.ROLL_CATCH, payload.pos, outcome);
        break;
      case HIT_OUTCOME.HEAL_INTERCEPT:
        this.stats.healIntercepts += 1;
        this._pushCallout('HEAL_INTERCEPT', payload.pos);
        this._applyPreset(FEEL_PRESETS.HEAL_INTERCEPT, payload.pos, outcome);
        break;
      case HIT_OUTCOME.GUARD_BREAK:
        this.stats.guardBreaks += 1;
        this._pushCallout('GUARD_BREAK', payload.pos);
        this._applyPreset(FEEL_PRESETS.GUARD_BREAK, payload.pos, outcome);
        break;
      case HIT_OUTCOME.GRABBED:
        this._pushCallout('GRABBED', payload.pos);
        this._applyPreset(FEEL_PRESETS.GRAB_SLAM, payload.pos, outcome);
        break;
      case HIT_OUTCOME.EXHAUSTED_PUNISH:
        this.stats.exhaustedPunishes += 1;
        this._pushCallout('EXHAUSTED_PUNISH', payload.pos);
        this._applyPreset(FEEL_PRESETS.EXHAUSTED_PUNISH, payload.pos, outcome);
        break;
      default:
        this._applyPreset(dmg >= 90 ? FEEL_PRESETS.HIT_HEAVY : FEEL_PRESETS.HIT_LIGHT, payload.pos, 'hit');
        break;
    }
  }

  _onEmpDead(payload = {}) {
    this._applyPreset(FEEL_PRESETS.KILL_BLOW, payload.pos, 'kill_blow');
  }

  // -------------------------------------------------------------------------
  // Internal Execution Helpers
  // -------------------------------------------------------------------------

  _applyPreset(preset, pos, reason) {
    if (!preset) return;

    if (preset.hitstopSec > 0) {
      this._hitstopRemaining = Math.max(this._hitstopRemaining, preset.hitstopSec);
      this._hitstopIntensity = Math.max(this._hitstopIntensity, preset.trauma || 0.4);
      this._emit(FEEL_EVENTS.HITSTOP_START, {
        durationSec: preset.hitstopSec,
        intensity: preset.trauma || 0.4,
        reason,
      });
    }

    if (preset.slowMoSec > 0 && preset.slowMoScale < 1) {
      this._slowMoStartScale = preset.slowMoScale;
      this._slowMoDuration = preset.slowMoSec;
      this._slowMoTimer = preset.slowMoSec;
      this._emit(FEEL_EVENTS.SLOWMO_START, {
        scale: preset.slowMoScale,
        durationSec: preset.slowMoSec,
        reason,
      });
    }

    this._triggerCameraAndAnim(preset.trauma || 0, preset.fovKick || 0, pos, preset.hitstopSec || 0, preset.broadcastShot);

    if (preset.rumble) {
      this._fireHaptic(preset.rumble.strong, preset.rumble.weak, preset.rumble.ms, reason);
    }
  }

  _triggerCameraAndAnim(trauma, fovKick, pos, hitstopSec, broadcastShot = null) {
    if (this.camera) {
      try {
        if (trauma > 0 && typeof this.camera.addTrauma === 'function') {
          this.camera.addTrauma(trauma, { fovKick, pos });
        }
        if (hitstopSec > 0 && typeof this.camera.triggerHitstop === 'function') {
          this.camera.triggerHitstop(hitstopSec, trauma || 0.5);
        }
        if (broadcastShot && typeof this.camera.requestBroadcastShot === 'function') {
          this.camera.requestBroadcastShot(broadcastShot, 1.8);
        }
      } catch { /* fault-tolerant */ }
    } else if (trauma > 0) {
      this._emit(EVENTS.CAMERA_TRAUMA, { amount: trauma, fovKick, pos });
    }

    if (this.bossAnim && hitstopSec > 0) {
      try {
        if (typeof this.bossAnim.triggerHitstop === 'function') {
          this.bossAnim.triggerHitstop(hitstopSec, trauma || 0.5);
        }
      } catch { /* fault-tolerant */ }
    }
  }

  _fireHaptic(strong, weak, durationMs, tag) {
    if (!this.hapticsEnabled) return;
    triggerGamepadRumble(strong, weak, durationMs, this._activeDevice);
    this._emit(FEEL_EVENTS.HAPTIC, { strong, weak, durationMs, tag });
  }

  _pushCallout(code, pos) {
    const style = CALLOUT_STYLES[code];
    if (!style) return;

    // Rate-limit identical callouts within 0.45s to keep HUD razor-crisp
    const prev = this._lastCalloutByCode[code] ?? -99;
    if (this._time - prev < 0.45) return;
    this._lastCalloutByCode[code] = this._time;

    // Show onboarding sublabel tips the first 3 times, then keep label crisp without nagging
    let sublabel = style.sublabel;
    if (style.isTip) {
      const count = (this._tipCounts[code] || 0) + 1;
      this._tipCounts[code] = count;
      if (count > 3) sublabel = '';
    }

    const entry = {
      code,
      label: style.label,
      sublabel,
      color: style.color,
      priority: style.priority,
      durationSec: style.durationSec,
      remaining: style.durationSec,
      isTip: Boolean(style.isTip),
      pos: pos ? { x: Number(pos.x || 0), y: Number(pos.y || 1.2), z: Number(pos.z || 0) } : null,
      createdAt: this._time,
    };

    this._activeCallouts.push(entry);
    this._activeCallouts.sort((a, b) => b.priority - a.priority || b.createdAt - a.createdAt);
    if (this._activeCallouts.length > 3) this._activeCallouts.length = 3;

    this._emit(FEEL_EVENTS.CALLOUT, entry);
  }

  _emit(event, payload) {
    if (this.bus && typeof this.bus.emit === 'function') {
      this.bus.emit(event, payload);
    }
  }
}

export function createCombatFeelDirector(opts) {
  return new CombatFeelDirector(opts);
}

export default CombatFeelDirector;
