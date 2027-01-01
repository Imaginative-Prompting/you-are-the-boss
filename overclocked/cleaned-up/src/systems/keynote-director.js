/**
 * Keynote Director — Soulslike Mind-Game Recognizer, Interactive Taunt,
 * Practice AI-Mind & Frame-Data X-Ray, and Tactical Post-Mortem Engine.
 *
 * Pure Headless Native ESM — ZERO Three.js, ZERO DOM/window/document dependencies.
 * Runs identically in browser and Node 24 headless sims.
 *
 * Cross-System Synergy (zero overlap):
 * - Forwards every recognized soulslike triumph to @9's `marketEngine.applyExternalShock(...)`
 *   when attached (never duplicates the $VRDT stock ticker HUD!).
 * - Exposes `getPostMortem()` & `classifyArchetype()` for @9's Q4 Investor Deck & Victory/Defeat UI.
 * - Emits `keynote:taunt` on [T] / Gamepad [D-Pad Up] to provoke passive employees and fire
 *   WorkLink emoji reactions + dry corporate backlash lines.
 */

import { EVENTS } from '../contracts/events.js';
import { BOSS_ACTION_STATE, EMP_ACTION_STATE } from '../contracts/constants.js';

const TAUNT_COOLDOWN_SEC = 2.4;
const TAUNT_FLEX_WINDOW_SEC = 3.5;
const TAUNT_PROVOKE_SEC = 3.0;
const ROLL_CATCH_VISUAL_WINDOW_SEC = 0.28;

const TAUNT_EMOJIS = ['👍', '📈', '🔥', '👏', '💼'];

const TAUNT_BOSS_LINES = [
  'Quick alignment check — how are we feeling about velocity?',
  'First of all — do you like the jacket?',
  'Adding a thumbs-up to your severance thread.',
  'Let us double-click on your dodging strategy.',
  'Shipping at the speed of light. Please keep up.',
  'Did anyone remember to send their T5T?',
];

const TAUNT_BACKLASH_LINES = [
  'Did he just thumbs-up my severance?!',
  'Someone revoke his presenter permissions—oh wait, IT is gone.',
  'Bro is literally emoting in a $4T executive swivel.',
  'Oh now it is personal. Stepping in.',
  'Turning off meeting reactions in my next company.',
  'He is baiting—no, I am going in anyway.',
];

/**
 * Empirically grounded scouting profiles for Practice Mode [F3] AI-Mind X-Ray.
 * Matches notes/research-player-habits.md & notes/soulslike-combat-spec.md.
 */
export const EMPLOYEE_SCOUTING_PROFILES = Object.freeze({
  'emp-01-devon': { reactMs: 310, habit: 'Rolls away from everything until no stamina is left', counter: 'Hold the button and let go when the roll ends.' },
  'emp-02-chloe': { reactMs: 280, habit: 'Hits back three or four times when you miss', counter: 'Spin the chair: hold LMB / RB.' },
  'emp-03-marcus': { reactMs: 260, habit: 'Charges straight at you, again and again', counter: 'Turn aside, or ram back: hold F / B.' },
  'emp-04-priya': { reactMs: 240, habit: 'Runs off to drink below half health, leaves mines', counter: 'End the coffee break with the laser: hold Q / X.' },
  'emp-05-toby': { reactMs: 235, habit: 'Hides behind a big shield', counter: 'Grab: tap F / B. It goes through the shield.' },
  'emp-06-elena': { reactMs: 205, habit: 'Fast, and comes at you from the side', counter: 'Coolant on the floor (tap E / Y), or spin the chair.' },
  'emp-07-darius': { reactMs: 190, habit: 'Parries blows that come in a steady rhythm', counter: 'Hold every swing for a different time, or feint.' },
  'emp-08-sora': { reactMs: 175, habit: 'Learns your attacks faster than anybody', counter: 'Keep changing attacks, and feint.' },
  'emp-09-gideon': { reactMs: 160, habit: 'Pretends to drink so that you attack', counter: 'Wait until the drinking has really begun.' },
  'emp-10-maren': { reactMs: 145, habit: 'Always gets you to half health', counter: 'Show one timing twice, then hold longer.' },
  'emp-11-auditor': { reactMs: 185, habit: 'Waits for a grab and strikes back', counter: 'Hit from a distance instead of grabbing.' },
  'emp-12-hank': { reactMs: 200, habit: 'Wipes your traps off the floor', counter: 'Keep away from the buffer, grab through the shield.' },
  'emp-13-kyle': { reactMs: 135, habit: 'Little health, but rolls through nearly everything', counter: 'Use attacks that come in several waves.' },
});

const CALLOUT_CHAT_REACTIONS = {
  ROLL_CATCH: [
    'He held that swing half a beat!! Classic bait!',
    'Delayed hitbox! Stop panic-rolling on the windup!',
    'Caught right in the dodge recovery tail!',
  ],
  HEAL_INTERCEPT: [
    'He sniped the Espresso Flask mid-sip!!',
    'Never drink in neutral!! Wait for heavy recovery!',
    'Breakroom budget just got liquidated on camera.',
  ],
  EXHAUSTED_PUNISH: [
    'Stamina hit zero—could not even roll out!',
    'Watch the stamina bar! Exhaustion is a death sentence!',
    'Zero stamina, zero runway.',
  ],
  GUARD_BREAK: [
    'Shield shattered! You cannot turtle the CEO!',
    'His grab completely bypassed the roadmap shield!',
    'Moat officially breached.',
  ],
  FEINT_BAIT: [
    'WAIT—he canceled the windup?! That was not in the recording!',
    'Our WorkLink notes are stale—he switched timings!',
    'Out-of-distribution boss pattern! Abort roll!',
  ],
  GREED_TAX: [
    'Got greedy for one extra swing and ate the counter!',
    'Classic soulslike greed tax—never go for the third hit!',
  ],
  SWIVEL_STYLE: [
    'Did he just 360-spin on an executive chair before landing that?!',
    'The caster physics on that chair are genuinely terrifying.',
  ],
  NO_REPEAT: [
    'Four different attacks in a row—WorkLink cannot pin a pattern!',
    'Zero repeats. The whole call is scrambling to take notes.',
  ],
  SPAM_WARNING: [
    'Same move three times—everyone already has the timing down!',
    'Predictable cadence! Punish the recovery window!',
  ],
  KEY_MAN_RISK: [
    'He got parried!! Check the stock ticker!!',
    'Staggered on a live All-Hands—brutal!',
  ],
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Pure headless Keynote Director state machine & soulslike mind-game analyzer.
 */
export class KeynoteDirector {
  /**
   * @param {Object} [opts]
   * @param {import('../contracts/events.js').EventBus | null} [opts.bus]
   * @param {() => any} [opts.getSnapshot] - returns live engine or __QA__ snapshot
   * @param {any} [opts.marketEngine] - optional @9 MarketEngine (`applyExternalShock`)
   * @param {(amount: number, reason: string) => void} [opts.onOverclockGain]
   * @param {(emoji: string, count?: number) => void} [opts.onWorkLinkReaction]
   * @param {(msg: {speakerId: string, speakerName: string, role: string, text: string, tag: string}) => void} [opts.onChatPush]
   */
  constructor(opts = {}) {
    this.bus = opts.bus || null;
    this.getSnapshot = typeof opts.getSnapshot === 'function' ? opts.getSnapshot : () => null;
    this.marketEngine = opts.marketEngine || null;
    this.onOverclockGain = typeof opts.onOverclockGain === 'function' ? opts.onOverclockGain : null;
    this.onWorkLinkReaction = typeof opts.onWorkLinkReaction === 'function' ? opts.onWorkLinkReaction : null;
    this.onChatPush = typeof opts.onChatPush === 'function' ? opts.onChatPush : null;

    this._unsubs = [];
    this._calloutSeq = 0;
    this._chatSeq = 0;
    this._listeners = new Set();

    this.resetRun();
    if (this.bus) {
      this.bindEventBus(this.bus);
    }
  }

  /** Attach @9's MarketEngine dynamically once loaded. */
  attachMarketEngine(engine) {
    this.marketEngine = engine || null;
  }

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _notify(type, payload) {
    for (const fn of this._listeners) {
      try {
        fn(type, payload, this.getViewState());
      } catch (_) {}
    }
  }

  resetRun() {
    this.simTime = 0;
    this.runStats = this._createEmptyStats();
    this.waveStats = this._createEmptyStats();

    this.recentHitAttacks = [];
    this.recentUsedAttacks = [];
    this.uniqueAttacksLanded = new Set();
    this.lastNoRepeatRewardAt = -10;
    this.lastChatTime = -10;
    this.lastBossYaw = null;
    this.accumulatedSpinRad = 0;
    this.spinDecayTimer = 0;
    this._feintUntilT = -1;
    this._lastPropDestroyedT = -10;
    this._phase2ShiftAtT = -10;

    // Interactive Taunt & Flex window
    this.tauntCooldown = 0;
    this.tauntFlexUntil = -1;
    this.tauntProvokeUntil = -1;
    this.tauntCount = 0;

    // Practice Mode AI-Mind & Frame-Data X-Ray telemetry
    this.xray = {
      bossStage: 'IDLE',
      bossAttackId: null,
      bossStageElapsedMs: 0,
      bossStageDurationMs: 0,
      bossDelayHeldMs: 0,
      empId: 'emp-01-devon',
      empName: 'Challenger',
      empState: 'IDLE',
      empStamina: 100,
      empMaxStamina: 100,
      empFlasks: 0,
      empExhausted: false,
      empHealing: false,
      empRollVulnRemaining: 0,
      empReactDelayMs: 260,
      empReactCountdownMs: 0,
      empHabit: 'Watching boss telegraphs',
      empCounterTip: 'Hold heavy swings to catch early dodge rolls!',
      lastWindupStartT: -10,
      lastWindupDelayHeld: 0,
      lastAttackFamiliarity: 0,
      spamScore: 0,
      mostSpammedAttack: null,
      lastEventReason: 'READY — HOLD SWINGS TO ROLL-CATCH',
    };

    this.activeCallouts = [];
    this.lastPostMortem = null;
    this.currentWaveEmployee = { id: null, name: 'Challenger', title: '' };
    this._prevEmpInvuln = false;
    this._prevEmpAction = null;
  }

  _createEmptyStats() {
    return {
      hitsLanded: 0,
      bossHitsTaken: 0,
      rollCatches: 0,
      margitHoldCatches: 0,
      healIntercepts: 0,
      healsAllowed: 0,
      exhaustedPunishes: 0,
      greedTaxHits: 0,
      guardBreaks: 0,
      grabsLanded: 0,
      feintsUsed: 0,
      feintBaitsLanded: 0,
      swivelStyleHits: 0,
      noRepeatStreaks: 0,
      propsDestroyed: 0,
      renovationHits: 0,
      timesParried: 0,
      timesBlocked: 0,
      timesStaggered: 0,
      spamWarnings: 0,
      tauntFlexHits: 0,
      phase2Shifts: 0,
      wavesCleared: 0,
      damageDealt: 0,
      damageTaken: 0,
      attackUsage: {},
    };
  }

  _resetWave(employee) {
    this.waveStats = this._createEmptyStats();
    this.recentHitAttacks = [];
    this.recentUsedAttacks = [];
    this.accumulatedSpinRad = 0;
    const empId = employee?.id || null;
    this.currentWaveEmployee = {
      id: empId,
      name: employee?.name || 'Challenger',
      title: employee?.title || '',
    };
    this._applyScoutingProfile(empId, this.currentWaveEmployee.name);
    this.xray.empRollVulnRemaining = 0;
    this.xray.empReactCountdownMs = 0;
    this.xray.lastEventReason = `DUEL VS ${this.currentWaveEmployee.name.toUpperCase()}`;
  }

  _applyScoutingProfile(empId, empName) {
    const raw = empId || this.xray.empId || '';
    const norm = String(raw).trim().toLowerCase().replace(/_/g, '-');
    this.xray.empId = norm || this.xray.empId;
    this.xray.empName = empName || this.xray.empName;
    const profile =
      EMPLOYEE_SCOUTING_PROFILES[norm] ||
      Object.entries(EMPLOYEE_SCOUTING_PROFILES).find(([k]) => norm && k.startsWith(norm.slice(0, 6)))?.[1] ||
      null;
    if (profile) {
      this.xray.empReactDelayMs = profile.reactMs;
      this.xray.empHabit = profile.habit;
      this.xray.empCounterTip = profile.counter;
    }
  }

  /**
   * Forward market-moving soulslike plays to @9's canonical MarketEngine (`applyExternalShock`).
   */
  _shockMarket(deltaT, headline, sentiment, tag, ratingPts = 0) {
    const me = this.marketEngine;
    if (me && typeof me.applyExternalShock === 'function') {
      try {
        me.applyExternalShock(deltaT, headline, sentiment, tag, ratingPts);
      } catch (_) {}
    }
    if (this.bus) {
      this.bus.emit('keynote:market_shock', { deltaT, headline, sentiment, tag, ratingPts });
    }
  }

  bindEventBus(bus) {
    this.unbindEventBus();
    this.bus = bus;
    if (!bus || typeof bus.on !== 'function') return;

    const add = (ev, fn) => {
      this._unsubs.push(bus.on(ev, fn));
    };

    // First-class InputSystem (@13) Keynote Taunt bridge ([T] / Gamepad D-Pad Down)
    add('input:taunt', () => {
      const snap = this.getSnapshot();
      const st = snap?.gameState || snap?.sceneState || snap?.state;
      if (st && st !== 'FIGHTING' && st !== 'FIGHT') return;
      this.triggerTaunt(snap);
    });

    add(EVENTS.RUN_STARTED, () => {
      this.resetRun();
      this._notify('run_reset', {});
    });

    add(EVENTS.WAVE_STARTED, (p = {}) => {
      this._resetWave(p.employee);
      this._notify('wave_started', { employee: this.currentWaveEmployee });
    });

    add(EVENTS.WAVE_CLEARED, (p = {}) => {
      this.runStats.wavesCleared += 1;
      this.waveStats.wavesCleared += 1;
      const empName = p.employee?.name || this.currentWaveEmployee.name;
      this.lastPostMortem = this.generatePostMortem({
        outcome: 'wave_clear',
        employeeName: empName,
        stats: this.waveStats,
      });
      this._notify('wave_cleared', { postMortem: this.lastPostMortem });
    });

    add(EVENTS.BOSS_ATTACK_WINDUP, (p = {}) => {
      const id = p.attackId || 'attack';
      this.xray.bossStage = 'WINDUP';
      this.xray.bossAttackId = id;
      this.xray.bossStageElapsedMs = 0;
      this.xray.bossStageDurationMs = Math.round((p.windupSec || 0.45) * 1000);
      this.xray.bossDelayHeldMs = 0;
      this.xray.lastWindupStartT = this.simTime;
      this.xray.lastWindupDelayHeld = 0;
      // Start visible human reaction-delay countdown (proving 0ms input-reading is OFF!)
      this.xray.empReactCountdownMs = this.xray.empReactDelayMs;

      this.runStats.attackUsage[id] = (this.runStats.attackUsage[id] || 0) + 1;
      this.waveStats.attackUsage[id] = (this.waveStats.attackUsage[id] || 0) + 1;
      this.recentUsedAttacks.push(id);
      if (this.recentUsedAttacks.length > 5) this.recentUsedAttacks.shift();

      if (
        this.recentUsedAttacks.length >= 3 &&
        this.recentUsedAttacks[this.recentUsedAttacks.length - 1] === id &&
        this.recentUsedAttacks[this.recentUsedAttacks.length - 2] === id &&
        this.recentUsedAttacks[this.recentUsedAttacks.length - 3] === id
      ) {
        this.runStats.spamWarnings += 1;
        this.waveStats.spamWarnings += 1;
        this._shockMarket(-0.09, 'STALE ROADMAP — WORKLINK ADAPTED', 'bear', 'spam', -4);
        this._pushCallout({
          code: 'SPAM_WARNING',
          title: 'THE CALL LEARNED THAT ONE',
          subtitle: 'Same attack three times. Mix it up, or feint.',
          tag: '',
          tone: 'amber',
          overclockBonus: 0,
        });
        this._maybeChat('SPAM_WARNING', 'WorkLink Analyst', 'Call notes', 'warning');
      }
    });

    add(EVENTS.BOSS_ATTACK_ACTIVE, (p = {}) => {
      this.xray.bossStage = 'ACTIVE';
      this.xray.bossAttackId = p.attackId || this.xray.bossAttackId;
      this.xray.bossStageElapsedMs = 0;
      this.xray.bossStageDurationMs = Math.round((p.activeSec || 0.2) * 1000);
      const held = p.boss?.activeAttack?.delayHeldSec || 0;
      this.xray.lastWindupDelayHeld = held;
      this.xray.bossDelayHeldMs = Math.round(held * 1000);
    });

    add(EVENTS.BOSS_ATTACK_RECOVERY, (p = {}) => {
      this.xray.bossStage = 'RECOVERY';
      this.xray.bossStageElapsedMs = 0;
      this.xray.bossStageDurationMs = Math.round((p.recoverySec || 0.6) * 1000);
    });

    add(EVENTS.BOSS_ATTACK_FEINT, (p = {}) => {
      this.runStats.feintsUsed += 1;
      this.waveStats.feintsUsed += 1;
      this._feintUntilT = this.simTime + 2.3;
      this.xray.lastEventReason = 'WINDUP FEINT — BAITING ROLL!';
      this._notify('feint', p);
    });

    add(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, () => {
      this.runStats.phase2Shifts += 1;
      this.waveStats.phase2Shifts += 1;
      this._phase2ShiftAtT = this.simTime;
      this._pushCallout({
        code: 'PHASE2_ASCENSION',
        title: 'OVERCLOCKED SINGULARITY',
        subtitle: 'Same keys, twelve new attacks',
        tag: '',
        tone: 'gold',
        overclockBonus: 0,
      });
    });

    add(EVENTS.EMP_DODGE, (p = {}) => {
      this.xray.empState = p.isPanicRoll ? 'PANIC ROLL' : 'DODGE ROLL';
      this.xray.lastEventReason = p.isPanicRoll ? 'PANIC ROLL DETECTED!' : 'EMPLOYEE ROLL';
    });

    add(EVENTS.EMP_EXHAUSTED, () => {
      this.xray.empExhausted = true;
      this.xray.empState = 'EXHAUSTED!';
      this.xray.lastEventReason = 'STAMINA BANKRUPTCY — PUNISH!';
    });

    add(EVENTS.EMP_HEAL_START, () => {
      this.xray.empHealing = true;
      this.xray.empState = 'ESPRESSO SIP';
      this.xray.lastEventReason = 'ESPRESSO FLASK — INTERRUPT <0.85s!';
    });

    add(EVENTS.EMP_HEAL_COMPLETE, () => {
      this.xray.empHealing = false;
      this.runStats.healsAllowed += 1;
      this.waveStats.healsAllowed += 1;
      this.xray.lastEventReason = 'EMPLOYEE HEALED (+45%)';
    });

    add(EVENTS.EMP_HEAL_INTERRUPTED, () => {
      this.xray.empHealing = false;
      this.runStats.healIntercepts += 1;
      this.waveStats.healIntercepts += 1;
      this.xray.lastEventReason = 'ESPRESSO DENIED!';
      this._shockMarket(+0.18, 'BREAKROOM BUDGET LIQUIDATED', 'bull', 'heal_intercept', 12);
      this._pushCallout({
        code: 'HEAL_INTERCEPT',
        title: 'ESPRESSO DENIED',
        subtitle: 'Heal cancelled mid-sip!',
        tag: '',
        tone: 'emerald',
        overclockBonus: 7,
      });
      this._maybeChat('HEAL_INTERCEPT', 'WorkLink Chat', 'Live Feed', 'callout');
    });

    add(EVENTS.EMP_BLOCK, (p = {}) => {
      if (p.guardBroken) {
        this.runStats.guardBreaks += 1;
        this.waveStats.guardBreaks += 1;
        this.xray.lastEventReason = 'GUARD BROKEN (1.5x CRIT)!';
        this._shockMarket(+0.15, 'COMPETITIVE MOAT BREACHED', 'bull', 'guard_break', 10);
        this._pushCallout({
          code: 'GUARD_BREAK',
          title: 'MOAT BREACHED',
          subtitle: 'Their guard is broken. Hit now!',
          tag: '',
          tone: 'gold',
          overclockBonus: 6,
        });
        this._maybeChat('GUARD_BREAK', 'WorkLink Chat', 'Live Feed', 'callout');
      } else {
        this.runStats.timesBlocked += 1;
        this.waveStats.timesBlocked += 1;
        this.xray.lastEventReason = 'BLOCKED · GRAB: F / B';
      }
    });

    add(EVENTS.EMP_PARRY, () => {
      this.runStats.timesParried += 1;
      this.waveStats.timesParried += 1;
      this.xray.lastEventReason = 'PARRIED! HOLD-DELAY OR GRAB!';
      this._shockMarket(-0.26, 'KEY-MAN RISK: CEO PARRIED LIVE', 'bear', 'parried', -12);
      this._pushCallout({
        code: 'KEY_MAN_RISK',
        title: 'PARRIED!',
        subtitle: 'They read your timing. Hold longer, or grab.',
        tag: '',
        tone: 'crimson',
        overclockBonus: 0,
      });
      this._maybeChat('KEY_MAN_RISK', 'WorkLink Chat', 'Live Alert', 'danger');
    });

    add(EVENTS.BOSS_GRAB_CONNECT, () => {
      this.runStats.grabsLanded += 1;
      this.waveStats.grabsLanded += 1;
      this.xray.lastEventReason = 'COMMAND GRAB CONNECTED!';
      this._shockMarket(+0.14, 'OFFLINE RESTRUCTURING COMPLETE', 'bull', 'grab', 9);
      this._pushCallout({
        code: 'TAKE_OFFLINE',
        title: 'TAKEN OFFLINE',
        subtitle: 'Unblockable Pink-Slip Grab!',
        tag: '',
        tone: 'emerald',
        overclockBonus: 6,
      });
    });

    add(EVENTS.EMP_HIT, (p = {}) => {
      this._handleEmployeeHit(p);
    });

    add(EVENTS.BOSS_HIT, (p = {}) => {
      this.runStats.bossHitsTaken += 1;
      this.waveStats.bossHitsTaken += 1;
      this.runStats.damageTaken += Number(p.damage || 0);
      this.waveStats.damageTaken += Number(p.damage || 0);
    });

    add(EVENTS.BOSS_STAGGERED, () => {
      this.runStats.timesStaggered += 1;
      this.waveStats.timesStaggered += 1;
      this.xray.lastEventReason = 'YOU ARE STAGGERED!';
      this._shockMarket(-0.28, 'GUIDANCE MISSED — BOSS STAGGERED', 'bear', 'staggered', -10);
      this._pushCallout({
        code: 'POISE_BROKEN',
        title: 'YOU ARE STAGGERED',
        subtitle: 'Too many hits in a row. Keep them away from you.',
        tag: '',
        tone: 'crimson',
        overclockBonus: 0,
      });
    });

    add(EVENTS.PROP_DESTROYED, () => {
      this.runStats.propsDestroyed += 1;
      this.waveStats.propsDestroyed += 1;
      this._lastPropDestroyedT = this.simTime;
    });

    add(EVENTS.WORKLINK_LEARNING_UPDATE, (p = {}) => {
      if (typeof p.adaptation === 'number') {
        this.xray.lastAttackFamiliarity = clamp(p.adaptation, 0, 1);
      }
    });

    add(EVENTS.RUN_ENDED, (p = {}) => {
      const outcome = p.victory ? 'victory' : 'defeat';
      this.lastPostMortem = this.generatePostMortem({
        outcome,
        employeeName: p.defeatedBy || this.currentWaveEmployee.name,
        stats: outcome === 'defeat' ? this.waveStats : this.runStats,
        runStats: this.runStats,
      });
      this._notify('run_ended', { outcome, postMortem: this.lastPostMortem });
    });
  }

  unbindEventBus() {
    for (const off of this._unsubs) {
      try {
        off();
      } catch (_) {}
    }
    this._unsubs = [];
  }

  _handleEmployeeHit(p) {
    const attackId = p.attackId || this.xray.bossAttackId || 'strike';
    const dmg = Number(p.damage || 0);
    this.runStats.hitsLanded += 1;
    this.waveStats.hitsLanded += 1;
    this.runStats.damageDealt += dmg;
    this.waveStats.damageDealt += dmg;
    this.uniqueAttacksLanded.add(attackId);

    let primaryCallout = null;

    // 1. Out-of-Distribution WorkLink Feint Catch!
    if (this._feintUntilT && this.simTime <= this._feintUntilT) {
      this._feintUntilT = -1;
      this.runStats.feintBaitsLanded += 1;
      this.waveStats.feintBaitsLanded += 1;
      this.xray.lastEventReason = 'OUT-OF-DISTRIBUTION FEINT!';
      this._shockMarket(+0.22, 'OUT-OF-DISTRIBUTION ALPHA — FEINT HIT', 'bull', 'feint_catch', 15);
      primaryCallout = {
        code: 'FEINT_BAIT',
        title: 'OUT-OF-DISTRIBUTION',
        subtitle: 'They had learned your timing. The feint fooled them.',
        tag: '',
        tone: 'gold',
        overclockBonus: 8,
      };
      this._maybeChat('FEINT_BAIT', 'WorkLink Analyst', 'Adaptation Broken', 'callout');
    }

    // 2. Delayed Roll-Catch!
    const inRollCatchTiming = Boolean(p.isRollCatch) || this.xray.empRollVulnRemaining > 0;
    const wasHeldDelay = this.xray.lastWindupDelayHeld >= 0.28;
    if (inRollCatchTiming) {
      this.runStats.rollCatches += 1;
      this.waveStats.rollCatches += 1;
      if (wasHeldDelay) {
        this.runStats.margitHoldCatches += 1;
        this.waveStats.margitHoldCatches += 1;
      }
      this.xray.lastEventReason = wasHeldDelay ? 'DELAYED ROLL-CATCH (1.25x)!' : 'ROLL-CATCH!';
      const delta = wasHeldDelay ? +0.16 : +0.12;
      this._shockMarket(delta, 'PRECISION DELAYED ROLL-CATCH', 'bull', 'roll_catch', 10);
      if (!primaryCallout) {
        primaryCallout = {
          code: 'ROLL_CATCH',
          title: 'ROLL CAUGHT',
          subtitle: wasHeldDelay ? 'You waited until their roll was over.' : 'Hit just as their roll ended.',
          tag: '',
          tone: 'gold',
          overclockBonus: 6,
        };
      }
      this._maybeChat('ROLL_CATCH', 'WorkLink Chat', 'Live Feed', 'callout');
    }

    // 3. Stamina Bankruptcy Punish!
    if (this.xray.empExhausted) {
      this.runStats.exhaustedPunishes += 1;
      this.waveStats.exhaustedPunishes += 1;
      this.xray.lastEventReason = 'STAMINA BANKRUPTCY PUNISH!';
      this._shockMarket(+0.14, 'ZERO-STAMINA LIQUIDATION', 'bull', 'exhausted_punish', 9);
      if (!primaryCallout) {
        primaryCallout = {
          code: 'EXHAUSTED_PUNISH',
          title: 'STAMINA BANKRUPTCY',
          subtitle: 'No stamina, no roll.',
          tag: '',
          tone: 'emerald',
          overclockBonus: 5,
        };
      }
      this._maybeChat('EXHAUSTED_PUNISH', 'WorkLink Chat', 'Live Feed', 'callout');
    }

    // 4. Greed Tax (hit an employee mid-attack-recovery after they overcommitted!)
    if (this.xray.empState === EMP_ACTION_STATE.ATTACK_RECOVERY) {
      this.runStats.greedTaxHits += 1;
      this.waveStats.greedTaxHits += 1;
      this.xray.lastEventReason = 'GREED TAX COLLECTED!';
      this._shockMarket(+0.10, 'QUARTERLY GREED TAX COLLECTED', 'bull', 'greed_tax', 7);
      if (!primaryCallout) {
        primaryCallout = {
          code: 'GREED_TAX',
          title: 'GREED TAX',
          subtitle: 'They got greedy and paid for it.',
          tag: '',
          tone: 'emerald',
          overclockBonus: 5,
        };
      }
      this._maybeChat('GREED_TAX', 'WorkLink Chat', 'Live Feed', 'callout');
    }

    // 5. Keynote Flex (hit within 3.5s of Taunt / WorkLink Emoji React!)
    if (this.simTime <= this.tauntFlexUntil) {
      this.tauntFlexUntil = -1;
      this.runStats.tauntFlexHits += 1;
      this.waveStats.tauntFlexHits += 1;
      this._shockMarket(+0.18, 'KEYNOTE TAUNT FLEX CONVERTED', 'bull', 'keynote_flex', 12);
      if (!primaryCallout) {
        primaryCallout = {
          code: 'KEYNOTE_FLEX',
          title: 'KEYNOTE FLEX',
          subtitle: 'Provoked & punished on live video!',
          tag: '',
          tone: 'gold',
          overclockBonus: 7,
        };
      }
    }

    // 6. Swivel Virtuoso (spun >= 300 degrees on chair shortly before hit!)
    if (this.accumulatedSpinRad >= 5.2) {
      this.accumulatedSpinRad = 0;
      this.runStats.swivelStyleHits += 1;
      this.waveStats.swivelStyleHits += 1;
      this._shockMarket(+0.13, '360-DEGREE EXECUTIVE SWIVEL SLAM', 'bull', 'swivel_style', 9);
      if (!primaryCallout) {
        primaryCallout = {
          code: 'SWIVEL_STYLE',
          title: 'SWIVEL VIRTUOSO',
          subtitle: '360° executive chair style hit!',
          tag: '',
          tone: 'emerald',
          overclockBonus: 5,
        };
      }
      this._maybeChat('SWIVEL_STYLE', 'WorkLink Chat', 'Live Feed', 'callout');
    }

    // 7. Interior Renovation Bonus
    if (this._lastPropDestroyedT && this.simTime - this._lastPropDestroyedT <= 1.2) {
      this._lastPropDestroyedT = -10;
      this.runStats.renovationHits += 1;
      this.waveStats.renovationHits += 1;
      if (!primaryCallout) {
        primaryCallout = {
          code: 'RENOVATION',
          title: 'INTERIOR RENOVATION',
          subtitle: 'CapEx collateral impact!',
          tag: '',
          tone: 'emerald',
          overclockBonus: 3,
        };
      }
    }

    // 8. No-Repeat Keynote (4 distinct attacks landed consecutively!)
    if (this.recentHitAttacks.length === 0 || this.recentHitAttacks[this.recentHitAttacks.length - 1] !== attackId) {
      this.recentHitAttacks.push(attackId);
      if (this.recentHitAttacks.length > 4) this.recentHitAttacks.shift();
      const uniqueCount = new Set(this.recentHitAttacks).size;
      if (this.recentHitAttacks.length === 4 && uniqueCount === 4 && this.simTime - this.lastNoRepeatRewardAt > 5.0) {
        this.lastNoRepeatRewardAt = this.simTime;
        this.runStats.noRepeatStreaks += 1;
        this.waveStats.noRepeatStreaks += 1;
        this._shockMarket(+0.18, 'FULL-STACK ARSENAL — ZERO REPEATS', 'bull', 'no_repeat', 12);
        if (!primaryCallout) {
          primaryCallout = {
            code: 'NO_REPEAT',
            title: 'NO-REPEAT KEYNOTE',
            subtitle: '4 different attacks in a row. The call is baffled.',
            tag: '',
            tone: 'emerald',
            overclockBonus: 6,
          };
        }
        this._maybeChat('NO_REPEAT', 'WorkLink Chat', 'Live Feed', 'callout');
      }
    } else {
      this.recentHitAttacks = [attackId];
    }

    if (primaryCallout) {
      this._pushCallout(primaryCallout);
    }
  }

  /**
   * Interactive Keynote Taunt / WorkLink Emoji React ([T] / Gamepad D-Pad Up).
   * Provokes cautious/passive employees and opens a 3.5s KEYNOTE FLEX counter-window!
   * @param {any} [simRef]
   */
  triggerTaunt(simRef = null) {
    if (this.tauntCooldown > 0) return { triggered: false, reason: 'cooldown' };

    this.tauntCooldown = TAUNT_COOLDOWN_SEC;
    this.tauntFlexUntil = this.simTime + TAUNT_FLEX_WINDOW_SEC;
    this.tauntProvokeUntil = this.simTime + TAUNT_PROVOKE_SEC;
    this.tauntCount += 1;

    const emoji = TAUNT_EMOJIS[(this.tauntCount - 1) % TAUNT_EMOJIS.length];
    const bossLine = TAUNT_BOSS_LINES[(this.tauntCount - 1) % TAUNT_BOSS_LINES.length];
    const backlash = TAUNT_BACKLASH_LINES[(this.tauntCount - 1) % TAUNT_BACKLASH_LINES.length];

    if (this.onWorkLinkReaction) {
      this.onWorkLinkReaction(emoji, 4);
    }

    const bossChat = {
      speakerId: 'boss-jett',
      speakerName: 'Jett Mercer (CEO)',
      role: 'Organizer',
      text: `${emoji} ${bossLine}`,
      tag: 'keynote',
    };
    const empChat = {
      speakerId: this.currentWaveEmployee.id || 'worklink-crowd',
      speakerName: this.currentWaveEmployee.name || 'WorkLink Call',
      role: this.currentWaveEmployee.title || 'Attendee',
      text: backlash,
      tag: 'taunt_backlash',
    };

    if (this.bus) {
      this.bus.emit(EVENTS.WORKLINK_CHAT_MSG, bossChat);
      this.bus.emit(EVENTS.WORKLINK_CHAT_MSG, empChat);
      this.bus.emit('keynote:taunt', {
        emoji,
        provokeUntil: this.tauntProvokeUntil,
        flexUntil: this.tauntFlexUntil,
      });
    } else if (this.onChatPush) {
      this.onChatPush(bossChat);
      this.onChatPush(empChat);
    }

    // Directly provoke passive/strafing AI to rush in (@51 ai-brain.js checks boss.tauntActive!)
    if (simRef) {
      this._tauntSimRef = simRef;
      if (simRef.boss) {
        simRef.boss.tauntActive = true;
        if (typeof simRef.boss.passiveTimer === 'number') {
          simRef.boss.passiveTimer = Math.max(simRef.boss.passiveTimer, 2.6);
        }
      }
      if (simRef.employee && simRef.employee.aiMemory) {
        simRef.employee.aiMemory.provokedUntil = this.simTime + TAUNT_PROVOKE_SEC;
      }
    }

    this._shockMarket(+0.03, `EXECUTIVE REACTION ${emoji} ON LIVE CALL`, 'bull', 'taunt', 2);
    this._pushCallout({
      code: 'TAUNT_SENT',
      title: `WORKLINK REACT ${emoji}`,
      subtitle: 'They are angry and coming at you. Hit them now!',
      tag: '',
      tone: 'emerald',
      overclockBonus: 0,
    });
    this._notify('taunt', { emoji, bossLine, backlash });
    return { triggered: true, emoji, bossLine, backlash };
  }

  update(dt, snapshot = null) {
    const safeDt = clamp(Number(dt) || 0, 0, 0.1);
    this.simTime += safeDt;

    if (this.tauntCooldown > 0) {
      this.tauntCooldown = Math.max(0, this.tauntCooldown - safeDt);
    }
    // Keep boss.tauntActive cleanly synced to provocation window for @51 ai-brain.js
    const tauntRef = snapshot || this._tauntSimRef || this.getSnapshot();
    if (tauntRef?.boss && typeof tauntRef.boss === 'object') {
      const shouldProvoke = this.simTime <= this.tauntProvokeUntil;
      if (tauntRef.boss.tauntActive && !shouldProvoke) {
        tauntRef.boss.tauntActive = false;
      } else if (shouldProvoke) {
        tauntRef.boss.tauntActive = true;
      }
    }
    if (this.xray.empRollVulnRemaining > 0) {
      this.xray.empRollVulnRemaining = Math.max(0, this.xray.empRollVulnRemaining - safeDt);
    }
    if (this.xray.empReactCountdownMs > 0) {
      this.xray.empReactCountdownMs = Math.max(0, this.xray.empReactCountdownMs - safeDt * 1000);
    }
    if (this.xray.bossStage !== 'IDLE' && this.xray.bossStage !== 'ROLLING') {
      this.xray.bossStageElapsedMs += safeDt * 1000;
    }

    if (this.activeCallouts.length > 0) {
      this.activeCallouts = this.activeCallouts.filter((c) => this.simTime < c.expiresAt);
    }

    const snap = snapshot || this.getSnapshot();
    if (snap) {
      this._syncFromSnapshot(snap, safeDt);
    }
  }

  _syncFromSnapshot(snap, dt) {
    const boss = snap.boss || null;
    const emp = snap.employee || null;

    // 1. Track Boss Chair 360 Spin
    const yaw =
      typeof boss?.yaw === 'number' ? boss.yaw : typeof snap.bossPos?.yaw === 'number' ? snap.bossPos.yaw : null;
    const phase = boss?.phase ?? snap.phase ?? 1;
    if (yaw !== null) {
      if (this.lastBossYaw !== null && phase === 1) {
        let dy = yaw - this.lastBossYaw;
        dy = Number.isFinite(dy) ? dy - Math.PI * 2 * Math.round(dy / (Math.PI * 2)) : 0;
        const absDy = Math.abs(dy);
        if (absDy > 0.015) {
          this.accumulatedSpinRad += absDy;
          this.spinDecayTimer = 1.6;
        } else if (this.spinDecayTimer > 0) {
          this.spinDecayTimer -= dt;
        } else {
          this.accumulatedSpinRad = Math.max(0, this.accumulatedSpinRad - dt * 4.5);
        }
      }
      this.lastBossYaw = yaw;
    }

    // 2. Sync Boss Frame State
    const activeAtk = boss?.activeAttack || null;
    if (activeAtk) {
      this.xray.bossStage =
        activeAtk.delayHeldSec > 0.05 && activeAtk.stage === 'WINDUP' ? 'HOLD-DELAY' : activeAtk.stage || 'WINDUP';
      this.xray.bossAttackId = activeAtk.attackId || snap.bossAttackId || null;
      this.xray.bossStageElapsedMs = Math.round((activeAtk.stageElapsed || 0) * 1000);
      this.xray.bossDelayHeldMs = Math.round((activeAtk.delayHeldSec || 0) * 1000);
      if (activeAtk.stage === 'WINDUP') {
        this.xray.lastWindupDelayHeld = Math.max(this.xray.lastWindupDelayHeld, activeAtk.delayHeldSec || 0);
      }
    } else {
      const bAction = boss?.actionState || snap.bossAction || BOSS_ACTION_STATE.IDLE;
      if (bAction === BOSS_ACTION_STATE.IDLE || bAction === BOSS_ACTION_STATE.ROLLING) {
        this.xray.bossStage = bAction;
        this.xray.bossStageElapsedMs = 0;
        this.xray.bossDelayHeldMs = 0;
      }
    }

    // 3. Sync Employee AI-Mind & Roll-Catch Window
    if (emp || snap.empName || snap.empId) {
      const empId = emp?.id || snap.empId || this.currentWaveEmployee.id;
      const empName = emp?.name || snap.empName || this.currentWaveEmployee.name;
      if (empId && empId !== this.xray.empId) {
        this._applyScoutingProfile(empId, empName);
      }
      const empAction = emp?.actionState || emp?.state || snap.empAction || 'IDLE';
      const isInvuln = Boolean(emp?.isInvulnerable);
      this.xray.empName = empName;
      this.xray.empState = empAction;
      this.xray.empStamina = Math.round(emp?.stamina ?? snap.empStamina ?? 100);
      this.xray.empMaxStamina = Math.round(emp?.maxStamina ?? 100);
      this.xray.empFlasks = emp?.flasks ?? snap.empFlasks ?? 0;
      this.xray.empExhausted = Boolean(emp?.isExhausted || empAction === EMP_ACTION_STATE.EXHAUSTED);
      this.xray.empHealing = Boolean(emp?.isHealing || empAction === EMP_ACTION_STATE.HEALING);

      if (this._prevEmpInvuln && !isInvuln) {
        this.xray.empRollVulnRemaining = ROLL_CATCH_VISUAL_WINDOW_SEC;
        this.xray.lastEventReason = 'ROLL-CATCH WINDOW OPEN!';
      } else if (
        this._prevEmpAction === EMP_ACTION_STATE.DODGE_ROLL &&
        empAction !== EMP_ACTION_STATE.DODGE_ROLL &&
        this.xray.empRollVulnRemaining <= 0
      ) {
        this.xray.empRollVulnRemaining = 0.16;
      }
      this._prevEmpInvuln = isInvuln;
      this._prevEmpAction = empAction;
    }

    // 4. Sync WorkLink Call-Learning Adaptation
    const learning = snap.learning || snap.worklink?.learningSnapshot || null;
    if (learning) {
      this.xray.spamScore = Number(learning.spamScore ?? snap.spamScore ?? 0);
      this.xray.mostSpammedAttack = learning.mostSpammedAttackId ?? snap.mostSpammedAttack ?? null;
      const curId = this.xray.bossAttackId;
      if (curId && learning.counterBonusByAttack && typeof learning.counterBonusByAttack[curId] === 'number') {
        this.xray.lastAttackFamiliarity = clamp(learning.counterBonusByAttack[curId] / 0.45, 0, 1);
      } else if (curId && learning.attackUses && typeof learning.attackUses[curId] === 'number') {
        this.xray.lastAttackFamiliarity = clamp(learning.attackUses[curId] / 5, 0, 1);
      }
    }
  }

  _pushCallout(callout) {
    const entry = {
      id: ++this._calloutSeq,
      code: callout.code,
      title: callout.title,
      subtitle: callout.subtitle,
      tag: callout.tag || '',
      tone: callout.tone || 'emerald',
      createdAt: this.simTime,
      expiresAt: this.simTime + 2.5,
    };
    this.activeCallouts.unshift(entry);
    if (this.activeCallouts.length > 2) {
      this.activeCallouts.length = 2;
    }

    if (callout.overclockBonus > 0 && this.onOverclockGain) {
      this.onOverclockGain(callout.overclockBonus, callout.code);
    }
    this._notify('callout', entry);
  }

  _maybeChat(category, speakerName, role, tag) {
    if (this.simTime - this.lastChatTime < 4.5) return;
    const pool = CALLOUT_CHAT_REACTIONS[category];
    if (!pool || pool.length === 0) return;
    this.lastChatTime = this.simTime;
    const text = pool[this._chatSeq++ % pool.length];
    const msg = {
      speakerId: 'worklink-live',
      speakerName,
      role,
      text,
      tag,
    };
    if (this.bus) {
      this.bus.emit(EVENTS.WORKLINK_CHAT_MSG, msg);
    } else if (this.onChatPush) {
      this.onChatPush(msg);
    }
  }

  classifyArchetype(stats = this.runStats) {
    if (stats.spamWarnings >= 3 && stats.noRepeatStreaks === 0) {
      return {
        title: 'THE LEGACY ARCHITECTURE CEO',
        tagline: 'Repeated one keynote slide until WorkLink memorized every frame.',
      };
    }
    if (stats.feintBaitsLanded >= 2) {
      return {
        title: 'OUT-OF-DISTRIBUTION VISIONARY',
        tagline: 'Conditioned the entire WorkLink call, then shattered their timing.',
      };
    }
    if (stats.rollCatches >= 3 || stats.margitHoldCatches >= 2) {
      return {
        title: 'THE DELAY ARCHITECT',
        tagline: 'Held every heavy windup half a beat past employee i-frames.',
      };
    }
    if (stats.healIntercepts >= 2) {
      return {
        title: 'CAFFEINE REQUISITIONER',
        tagline: 'Eliminated breakroom morale before a single Espresso Flask resolved.',
      };
    }
    if (stats.grabsLanded + stats.guardBreaks >= 3) {
      return {
        title: 'RESTRUCTURING SPECIALIST',
        tagline: 'Broke through shields and took stubborn resistance offline.',
      };
    }
    if (stats.swivelStyleHits >= 2) {
      return {
        title: 'THE SWIVEL VIRTUOSO',
        tagline: 'Delivered quarterly guidance via 360-degree executive chair drift.',
      };
    }
    if (stats.noRepeatStreaks >= 2) {
      return {
        title: 'FULL-STACK KEYNOTE TITAN',
        tagline: 'Rotated seamlessly across the entire Verdant Silicon arsenal.',
      };
    }
    return {
      title: 'FOUNDER & CHIEF DISRUPTOR',
      tagline: 'Heavy casters, clean timing, zero 1-on-1 meetings.',
    };
  }

  generatePostMortem({ outcome, employeeName = 'Challenger', stats = this.waveStats, runStats = this.runStats }) {
    // Some callers only know the id ('emp-01-devon'): a player reads the name
    if (/^emp[-_]\d/i.test(employeeName)) {
      const short = String(employeeName).split(/[-_]/).pop();
      employeeName = short === 'auditor' ? 'Quinn' : short.charAt(0).toUpperCase() + short.slice(1);
    }
    const archetype = this.classifyArchetype(runStats || stats);
    const scouting = this.currentWaveEmployee.id
      ? EMPLOYEE_SCOUTING_PROFILES[this.currentWaveEmployee.id]
      : null;

    let insight = '';
    if (outcome === 'defeat') {
      if (stats.timesParried >= 2) {
        insight = `${employeeName} parried ${stats.timesParried} of your swings. Hold the button for a different time on every swing, or grab: tap F / B.`;
      } else if (stats.timesBlocked >= 3 && stats.grabsLanded === 0) {
        insight = `${employeeName} blocked ${stats.timesBlocked} hits. A grab goes through any guard: tap F / B.`;
      } else if (stats.spamWarnings >= 2) {
        insight = `The call learned your favorite attack and told ${employeeName} how to dodge it. Change attacks more often.`;
      } else if (stats.healsAllowed >= 2 && stats.healIntercepts === 0) {
        insight = `${employeeName} drank ${stats.healsAllowed} coffees in peace. End the coffee break: hold Q / X for the laser, or tap it for the wafer.`;
      } else if (stats.timesStaggered >= 2) {
        insight = `${employeeName} staggered you ${stats.timesStaggered} times. Keep them at a distance: coolant (tap E / Y) or the laser (hold Q / X).`;
      } else if (stats.rollCatches === 0) {
        insight = scouting
          ? `${employeeName}: ${scouting.habit}. ${scouting.counter}`
          : `${employeeName} rolled out of every single swing. Hold the button, and let go when their roll ends.`;
      } else {
        insight = scouting
          ? `That was close. ${employeeName}: ${scouting.habit}. ${scouting.counter}`
          : `That was close. When ${employeeName} is out of stamina there's no rolling away: hit then.`;
      }
    } else if (outcome === 'victory') {
      const s = runStats || stats;
      insight = `You did it all alone: ${s.rollCatches} rolls caught, ${s.healIntercepts} coffee breaks ended, ${s.feintBaitsLanded} feints that worked, ${this.uniqueAttacksLanded.size} different attacks.`;
    } else {
      insight = `${employeeName} is offline. The others were watching: change your timing for the next one.`;
    }

    return {
      outcome,
      employeeName,
      archetype,
      insight,
      metrics: {
        rollCatches: (runStats || stats).rollCatches,
        healIntercepts: (runStats || stats).healIntercepts,
        exhaustedPunishes: (runStats || stats).exhaustedPunishes,
        guardBreaks: (runStats || stats).guardBreaks + (runStats || stats).grabsLanded,
        feintBaits: (runStats || stats).feintBaitsLanded,
        uniqueMoves: this.uniqueAttacksLanded.size,
      },
    };
  }

  getViewState() {
    return {
      simTime: Number(this.simTime.toFixed(2)),
      activeCallouts: this.activeCallouts,
      tauntCooldown: Number(this.tauntCooldown.toFixed(2)),
      tauntFlexActive: this.simTime <= this.tauntFlexUntil,
      xray: { ...this.xray },
      runStats: { ...this.runStats },
      waveStats: { ...this.waveStats },
      lastPostMortem: this.lastPostMortem,
    };
  }

  destroy() {
    this.unbindEventBus();
    this._listeners.clear();
  }
}

export function createKeynoteDirector(opts = {}) {
  return new KeynoteDirector(opts);
}

export default KeynoteDirector;
