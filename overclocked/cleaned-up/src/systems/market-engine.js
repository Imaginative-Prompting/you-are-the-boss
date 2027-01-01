/**
 * Verdant Silicon ($VRDT) Live Market, Corporate Showmanship Rating,
 * Severance Receipt Generator & 5 Hidden Keynote Parody Secrets Engine.
 *
 * PURE HEADLESS ES MODULE — ZERO Three.js, ZERO DOM imports!
 * Runs identically in Node.js headless simulations and 60Hz browser gameplay.
 *
 * Owner: Session 9 (@research) — Canonical $VRDT Stock & Showmanship Engine
 * Syncs with @8 (keynote-director.js), @6 (attack-synergies.js),
 * @10 (run-mutator-director.js), @81 (inworld-graphics.js), @5 (src/main.js).
 */

import { EVENTS, GAME_STATE, BOSS_ACTION_STATE } from '../contracts/index.js';

/** Additive market & showmanship event names emitted on the shared EventBus */
export const MARKET_EVENTS = Object.freeze({
  UPDATE: 'market:update',               // full snapshot throttled (~10Hz) or on shock
  HEADLINE: 'market:headline',           // { text, deltaT, deltaPct, sentiment, tag }
  RATING_UP: 'market:rating_up',         // { tierIndex, tierId, label, color, score, reason }
  RECEIPT: 'market:receipt',             // SeveranceReceipt object on employee defeat
  SHINY_JACKET: 'market:shiny_jacket',   // Jacket Vault shattered -> glossy KeyPulse '25 leather finish
  SECRET: 'market:secret',               // { id, title, desc, chatLine }
});

/** 6 Escalating Corporate Performance Rating tiers (anti-spam style meter) */
export const RATING_TIERS = Object.freeze([
  Object.freeze({ id: 'pip',            minScore: 0,  label: 'PIP',                subtitle: 'Performance Review',  color: '#8E96A0' }),
  Object.freeze({ id: 'meets',          minScore: 18, label: 'MEETS EXPECTATIONS', subtitle: 'On Guidance',         color: '#6BB8FF' }),
  Object.freeze({ id: 'exceeds',        minScore: 36, label: 'EXCEEDS GUIDANCE',   subtitle: 'Beat Consensus',      color: '#4CFF1A' }),
  Object.freeze({ id: 'disruptive',     minScore: 56, label: 'DISRUPTIVE SYNERGY', subtitle: 'Category Leader',     color: '#00F0A8' }),
  Object.freeze({ id: 'speed_of_light', minScore: 76, label: 'SPEED OF LIGHT',     subtitle: 'Zero Friction',       color: '#E6B84C' }),
  Object.freeze({ id: 'ten_trillion',   minScore: 92, label: '$10T SINGULARITY',   subtitle: 'It Just Works',       color: '#FFCE3A' }),
]);

export const PARODY_SECRETS_CATALOG = Object.freeze([
  Object.freeze({ id: 'secret_360_synergy',     title: '360-Degree Pivot',        hint: 'Spin 5 full chair turns mid-fight' }),
  Object.freeze({ id: 'secret_shiny_jacket',    title: 'Do You Like The Jacket?', hint: 'Shatter the Glass Jacket Vault' }),
  Object.freeze({ id: 'secret_digital_twin',    title: 'The Kitchen Was Rendered',hint: 'Expose the PrismVerse CGI Kitchen' }),
  Object.freeze({ id: 'secret_booth_four',      title: 'Booth #4 Legacy',         hint: 'Reveal the 1993 Pancake Napkin' }),
  Object.freeze({ id: 'secret_no_teleprompter', title: 'No Teleprompter Needed',  hint: 'Win a duel with zero repeat spam' }),
]);

const BASE_MARKET_CAP_T = 4.20;
const BASE_SHARE_PRICE = 142.80;
const HISTORY_LEN = 64;
const TWO_PI = Math.PI * 2;

/** Trademark-clean display labels for all 24 canonical attacks (both p1_/p2_ & attack-XX- keys) */
const ATTACK_LABELS = Object.freeze({
  p1_oven_pull:                    'The Oven Pull',
  p1_chair_cleave:                 'Spinning Chair Cleave',
  p1_wafer_discus:                 'Silicon Wafer Discus',
  p1_hockey_stick:                 'Hockey-Stick Slam',
  p1_buy_more_barrage:             'More You Buy Barrage',
  p1_pink_slip_grab:               'Pink-Slip Grab',
  p1_caster_drift:                 'Caster Drift Bulldoze',
  p1_coolant_spill:                'Liquid-Coolant Arc',
  p1_flat_org_combo:               'Flat-Org Swivel Combo',
  p1_laser_sweep:                  'Keynote Laser Sweep',
  p1_rack_drop:                    'V-Rack Drop',
  p1_table_quake:                  'Pneumatic Floor Quake',
  p2_frame_gen_combo:              '4x Phantom-Frame Combo',
  p2_prism_cataclysm:              'Prism Cataclysm',
  p2_fan_maelstrom:                'Six-Wing Maelstrom',
  p2_wafer_judgment:               'Wafer-Halberd Judgment',
  p2_matrix_meteor:                'Matrix-Core Meteor Rain',
  p2_reorg_grab:                   'Singularity Grab',
  p2_monolith_prison:              'Monolith Prison',
  p2_prism_halos:                  'Prism-Core Sawblades',
  p2_thermal_floor:                'Thermal Throttling Floor',
  p2_bandwidth_blink:              'Bandwidth Blink Pierce',
  p2_stock_skybeam:                'Stock-Split Sky-Beam',
  p2_sovereign_supernova:          'Sovereign Supernova',
  'attack-01-oven-pull':           'The Oven Pull',
  'attack-02-chair-cleave':        'Spinning Chair Cleave',
  'attack-03-wafer-discus':        'Silicon Wafer Discus',
  'attack-04-hockey-stick':        'Hockey-Stick Slam',
  'attack-05-buy-more-barrage':    'More You Buy Barrage',
  'attack-06-pink-slip-grab':      'Pink-Slip Grab',
  'attack-07-caster-drift':        'Caster Drift Bulldoze',
  'attack-08-coolant-spill':       'Liquid-Coolant Arc',
  'attack-09-flat-org-combo':      'Flat-Org Swivel Combo',
  'attack-10-laser-sweep':         'Keynote Laser Sweep',
  'attack-11-rack-drop':           'V-Rack Drop',
  'attack-12-table-quake':         'Pneumatic Floor Quake',
  'attack-01-frame-gen-combo':     '4x Phantom-Frame Combo',
  'attack-02-prism-cataclysm':     'Prism Cataclysm',
  'attack-03-fan-maelstrom':       'Six-Wing Maelstrom',
  'attack-04-wafer-judgment':      'Wafer-Halberd Judgment',
  'attack-05-matrix-meteor':       'Matrix-Core Meteor Rain',
  'attack-06-reorg-grab':          'Singularity Grab',
  'attack-07-monolith-prison':     'Monolith Prison',
  'attack-08-prism-halos':         'Prism-Core Sawblades',
  'attack-09-thermal-floor':       'Thermal Throttling Floor',
  'attack-10-bandwidth-blink':     'Bandwidth Blink Pierce',
  'attack-11-stock-skybeam':       'Stock-Split Sky-Beam',
  'attack-12-sovereign-supernova': 'Sovereign Supernova',
});

function formatAttackName(id) {
  if (!id) return 'Executive Restructuring';
  if (ATTACK_LABELS[id]) return ATTACK_LABELS[id];
  return String(id)
    .replace(/^(?:p[12]_|attack-\d+-)/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function normalizeSentiment(s) {
  const v = String(s || 'neutral').toLowerCase();
  if (v === 'bullish' || v === 'bull' || v === 'positive') return 'bull';
  if (v === 'bearish' || v === 'bear' || v === 'negative') return 'bear';
  if (v === 'halt' || v === 'halted' || v === 'limit_up') return 'halt';
  return 'neutral';
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function wrapAngleDelta(delta) {
  let d = delta;
  d = Number.isFinite(d) ? d - Math.PI * 2 * Math.round(d / (Math.PI * 2)) : 0;
  return d;
}

function pickCycle(list, index) {
  return list[index % list.length];
}

const HEADLINES = Object.freeze({
  rollCatch: [
    'ANALYSTS UPGRADE TIMING GUIDANCE',
    'DELAYED RELEASE CATCHES STREET OFF-GUARD',
    'EXECUTION CADENCE BEATS CONSENSUS',
  ],
  healIntercept: [
    'HOSTILE ACQUISITION — LIQUIDITY CUT OFF',
    'COMPETITOR RUNWAY TERMINATED MID-SIP',
    'GROSS MARGINS EXPAND ON HEAL DENIAL',
  ],
  grab: [
    'NO ONE-ON-ONES: ISSUE RESOLVED PUBLICLY',
    'OFFBOARDING ACCELERATED TO SPEED OF LIGHT',
    'GUARDRAILS REMOVED — SHAREHOLDERS CHEER',
  ],
  guardBreak: [
    'COMPETITIVE MOAT SHATTERED — BUY RATING',
    'ROADMAP SHIELD FAILS STRESS TEST',
  ],
  exhausted: [
    'CHALLENGER OUT OF STAMINA RUNWAY',
    'CASH BURN CRITICAL — SHORT INTEREST RISES',
  ],
  variety: [
    'DIVERSIFIED PRODUCT ROADMAP LIFTS $VRDT',
    'FULL-STACK DEMO EXCEEDS KEYPULSE TARGETS',
  ],
  spam: [
    'GUIDANCE UNCHANGED — MARKET PRICED THIS IN',
    'ANALYSTS FLAG REPETITIVE PLAYBOOK',
    'SINGLE-MOVE DEPENDENCY WEIGHS ON SHARES',
  ],
  bossHit: [
    'KEY-MAN RISK SPIKES ON LIVE ALL-HANDS',
    'BRIEF PULLBACK — BUY THE DIP?',
    'VOLATILITY ALERT IN PRISM PENTHOUSE',
  ],
  bossStagger: [
    'EARNINGS MISS FEARS AS CHAIR STAGGERS',
    'BOARD CONVENES EMERGENCY CALL',
  ],
  feint: [
    'CEO PIVOTS MID-KEYNOTE — STREET INTRIGUED',
    'FORWARD GUIDANCE REVISED IN REAL TIME',
  ],
  employeeDown: [
    'HEADCOUNT EFFICIENCY BEATS CONSENSUS',
    'OPEX SLASHED — $VRDT SURGES AFTER-HOURS',
    'ELECTRONS IN, SHAREHOLDER VALUE OUT',
    'FLATTER ORG CHART DELIVERS RECORD EPS',
  ],
});

/** Bespoke Wall Street Wire headline for each of the 13 employees upon offboarding! */
const EMPLOYEE_OFFBOARD_HEADLINES = Object.freeze({
  devon:   'SUMMER INTERNSHIP CONCLUDED — FREE SNACK BUDGET SAVED',
  chloe:   'UX DESIGN DEPRECATED — DARK MODE ONLY GOING FORWARD',
  marcus:  'GROWTH HACKER CHURNED — CUSTOMER ACQUISITION COST HITS ZERO',
  priya:   'FIVE-NINES UPTIME MAINTAINED WITH ZERO DEVOPS STAFF',
  toby:    'PRODUCT ROADMAP REPLACED BY SINGLE EMERALD SLIDE',
  elena:   'GRAPHICS TEAM CUT — 4x PHANTOM FRAMES FILL THE GAP',
  darius:  'ZERO-TRUST SECURITY REMOVED — STOCK TRUSTS ITSELF',
  sora:    'MODELS NOW TRAINING THEMSELVES — GROSS MARGINS AT 98%',
  gideon:  '300MM WAFER YIELD HITS 104% AFTER ARCHITECT EXIT',
  maren:   'CO-FOUNDER SHARES RECLAIMED — FOUNDER CONTROL 100%',
  auditor: 'INTERNAL COMPLIANCE AUDIT CLOSED — NO FURTHER QUESTIONS',
  quinn:   'INTERNAL COMPLIANCE AUDIT CLOSED — NO FURTHER QUESTIONS',
  hank:    'BUILDING OPS OUTSOURCED TO AUTONOMOUS SWIVEL CHAIRS',
  kyle:    'QA DEPARTMENT CLOSED: ALL REMAINING BUGS MARKED WONTFIX',
});

function pickEmployeeOffboardHeadline(empId, empName, fallbackCounter) {
  const hay = `${String(empId || '')} ${String(empName || '')}`.toLowerCase();
  for (const [key, line] of Object.entries(EMPLOYEE_OFFBOARD_HEADLINES)) {
    if (hay.includes(key)) return line;
  }
  return pickCycle(HEADLINES.employeeDown, fallbackCounter);
}

/**
 * Pure simulation $VRDT market, showmanship grade & parody secrets tracker.
 */
export class MarketShowmanshipEngine {
  /**
   * @param {import('../contracts/events.js').EventBus | null} bus
   * @param {{ practiceMode?: boolean }} [opts]
   */
  constructor(bus = null, opts = {}) {
    this.bus = bus;
    this.practiceMode = Boolean(opts.practiceMode);

    /** @type {Array<() => void>} */
    this._unsubs = [];
    this._headlineCounter = 0;
    this._elapsed = 0;
    this._sampleAccum = 0;
    this._emitAccum = 0;
    this._prevBossYaw = null;
    this._swivelWindow = [];

    this.resetRun({ practice: this.practiceMode });

    if (this.bus) {
      this._bindBus(this.bus);
    }
  }

  /** Reset all per-run market, rating, receipt, and secret states */
  resetRun(meta = {}) {
    this.practiceMode = Boolean(meta.practice);
    this.sceneState = GAME_STATE.MENU;
    this.phase = 1;
    this.runNumber = meta.runNumber || 1;
    this.victory = null;
    this.defeatedByName = null;
    this.defeatedByRole = null;

    this.marketCapT = BASE_MARKET_CAP_T;
    this.targetCapT = BASE_MARKET_CAP_T;
    this.peakCapT = BASE_MARKET_CAP_T;
    this.lowCapT = BASE_MARKET_CAP_T;
    this.openingCapT = BASE_MARKET_CAP_T;
    this.crossedTenTrillion = false;
    this.tradingHalted = false;
    this.haltTimer = 0;
    this.lastDeltaT = 0;
    this.lastSentiment = 'neutral';
    this.headline = 'ALL-HANDS LIVE — MARKETS AWAIT HEADCOUNT GUIDANCE';
    this.headlineTag = 'LIVE WIRE';
    this.headlineAge = 0;

    /** @type {number[]} */
    this.history = new Array(HISTORY_LEN).fill(BASE_MARKET_CAP_T);

    // Corporate Showmanship Rating
    this.ratingScore = 0;
    this.ratingTierIndex = 0;
    this.peakRatingTierIndex = 0;
    this.ratingDecayDelay = 0;
    this.lastRatingReason = '';
    this.lastRatingReasonAge = 99;
    this.spamWarningActive = false;

    // Move variety & anti-spam window
    /** @type {string[]} */
    this._recentAttacks = [];
    this._lastAttackId = null;
    this._repeatStreak = 0;
    this._uniqueAttacksRun = new Set();

    // Run totals
    this.totalPropertyDamageM = 0;
    this.totalRollCatches = 0;
    this.totalHealIntercepts = 0;
    this.totalGuardBreaks = 0;
    this.totalGrabs = 0;
    this.totalCounterBaits = 0;
    this.totalSynergies = 0;
    this.biggestSwingT = 0;
    this.biggestSwingReason = '';

    this._resetWaveStats(null);
    /** @type {Array<object>} */
    this.receipts = [];
    this.lastReceipt = null;

    this._triggeredSecrets = new Set();
    this.shinyJacketActive = false;
    this._prevBossYaw = null;
    this._swivelWindow = [];

    this._emitUpdate();
  }

  _resetWaveStats(employee) {
    this._wave = {
      employeeId: employee?.id || 'unknown',
      employeeName: employee?.name || 'Challenger',
      employeeRole: employee?.role || employee?.title || 'Verdant Staff',
      tenure: employee?.tenure || '',
      startTime: this._elapsed,
      startCapT: this.targetCapT,
      rollCatches: 0,
      healIntercepts: 0,
      guardBreaks: 0,
      grabsLanded: 0,
      counterBaits: 0,
      feintsUsed: 0,
      hitsTaken: 0,
      maxRepeatStreak: 0,
      attacksUsed: new Set(),
      usedPhase2: false,
      peakTierIndex: 0,
      panicRollsSeen: 0,
    };
    this._lastAttackId = null;
    this._repeatStreak = 0;
    this._recentAttacks = [];
  }

  /**
   * Public hook allowing peer systems (@8 Keynote Taunt, @6 Attack Synergies, @10 Run Mutators)
   * to drive live $VRDT stock & Showmanship Rating shocks cleanly!
   * @param {number} deltaT Market cap change in Trillions (e.g. +0.15 or -0.10)
   * @param {string} headline Wall Street wire headline
   * @param {'bull'|'bear'|'halt'|'neutral'} [sentiment]
   * @param {string} [tag]
   * @param {number} [ratingPts]
   */
  applyExternalShock(deltaT, headline, sentiment = 'bull', tag = 'WIRE', ratingPts = 0) {
    if (ratingPts !== 0) {
      this._addRating(ratingPts, tag || headline);
    }
    this._adjustMarket(Number(deltaT) || 0, String(headline || 'MARKET UPDATE'), normalizeSentiment(sentiment), tag);
    this._emitUpdate();
  }

  _bindBus(bus) {
    const on = (ev, fn) => this._unsubs.push(bus.on(ev, fn));

    on(EVENTS.STATE_CHANGED, (p) => {
      if (p?.next) this.sceneState = p.next;
      this._emitUpdate();
    });

    on(EVENTS.RUN_STARTED, (p) => {
      this.resetRun(p || {});
    });

    on(EVENTS.WAVE_STARTED, (p) => {
      this.phase = 1;
      this._resetWaveStats(p?.employee || p);
      this._prevBossYaw = null;
      this._swivelWindow = [];
      this._pushHeadline(`NEXT CHALLENGER: ${this._wave.employeeName.toUpperCase()} ENTERS PENTHOUSE`, 0, 'neutral', 'ALL-HANDS');
    });

    on(EVENTS.BOSS_ATTACK_WINDUP, (p) => {
      const id = p?.attackId;
      if (!id) return;
      this._uniqueAttacksRun.add(id);
      this._wave.attacksUsed.add(id);

      if (id === this._lastAttackId) {
        this._repeatStreak += 1;
      } else {
        this._lastAttackId = id;
        this._repeatStreak = 1;
      }
      if (this._repeatStreak > this._wave.maxRepeatStreak) {
        this._wave.maxRepeatStreak = this._repeatStreak;
      }

      this._recentAttacks.push(id);
      if (this._recentAttacks.length > 6) this._recentAttacks.shift();

      if (this._repeatStreak >= 3) {
        this.spamWarningActive = true;
        this._addRating(-10, 'PRICED IN: MIX UP MOVES!');
        this._adjustMarket(-0.14, pickCycle(HEADLINES.spam, this._headlineCounter++), 'bear', 'PRICED IN');
      } else {
        this.spamWarningActive = false;
      }
    });

    on(EVENTS.BOSS_ATTACK_FEINT, () => {
      this._wave.feintsUsed += 1;
      this._addRating(6, 'KEYNOTE FEINT');
      this._adjustMarket(0.05, pickCycle(HEADLINES.feint, this._headlineCounter++), 'bull', 'FEINT');
    });

    on(EVENTS.EMP_DODGE, (p) => {
      if (p?.isPanicRoll) this._wave.panicRollsSeen += 1;
    });

    on(EVENTS.EMP_HIT, (p) => {
      const dmg = Number(p?.damage) || 55;
      const isRollCatch = Boolean(p?.isRollCatch);
      const isCounter = Boolean(p?.isCounter);
      const atkId = p?.attackId;

      const recentSlice = this._recentAttacks.slice(-4);
      const uniqueRecent = new Set(recentSlice).size;
      const diverseBonus = recentSlice.length >= 3 && uniqueRecent >= 3 && this._repeatStreak === 1;

      if (isRollCatch) {
        this.totalRollCatches += 1;
        this._wave.rollCatches += 1;
        this._addRating(16, 'ROLL-CATCH +$140B');
        this._adjustMarket(0.14, pickCycle(HEADLINES.rollCatch, this._headlineCounter++), 'bull', 'ROLL-CATCH');
      } else if (isCounter) {
        this.totalCounterBaits += 1;
        this._wave.counterBaits += 1;
        this._addRating(20, 'READ LIKE A DECK +$180B');
        this._adjustMarket(0.18, 'WORKLINK READ SUBVERTED — ANALYSTS STUNNED', 'bull', 'COUNTER-BAIT');
      } else if (diverseBonus) {
        this._addRating(11, 'DIVERSIFIED KIT +$90B');
        this._adjustMarket(0.09, pickCycle(HEADLINES.variety, this._headlineCounter++), 'bull', 'SYNERGY');
      } else if (this._repeatStreak < 3) {
        const gain = clamp(dmg * 0.0011, 0.04, 0.11);
        this._addRating(7, formatAttackName(atkId).toUpperCase());
        this._adjustMarket(gain, `$VRDT FIRMS ON ${formatAttackName(atkId).toUpperCase()}`, 'bull', 'HIT');
      }
    });

    // Cross-module synergy & mind-game event hooks (@6, @8, @10)
    on('combat:counter_bait', () => {
      this.totalCounterBaits += 1;
      this._wave.counterBaits += 1;
      this._addRating(22, 'CONDITIONED BAIT +$200B');
      this._adjustMarket(0.20, 'CALL NOTES BACKFIRE — STREET RAISES TARGET', 'bull', 'BAIT BROKEN');
    });

    on('synergy:triggered', (p) => {
      this.totalSynergies += 1;
      const name = String(p?.name || p?.id || 'KEYNOTE SYNERGY').toUpperCase();
      this._addRating(18, `SYNERGY: ${name}`);
      this._adjustMarket(0.22, `CROSS-STACK SYNERGY: ${name}`, 'bull', 'SYNERGY');
    });

    on('keynote:taunt', () => {
      this._addRating(8, 'KEYNOTE FLEX');
      this._adjustMarket(0.06, 'CEO EMOTES ON LIVE CALL — RETAIL TRADERS BUYING', 'bull', 'FLEX');
    });

    on('run:usurper_defeated', () => {
      this._addRating(20, 'TAKEOVER REVERSED');
      this._adjustMarket(0.45, 'HOSTILE TAKEOVER DEFEATED — BOARD REAFFIRMS CEO', 'bull', 'RECLAIMED');
    });

    on('organizer:mute_all', () => {
      this._addRating(6, 'ORGANIZER MUTE ALL');
      this._adjustMarket(0.05, 'ALL-HANDS MUTED — MESSAGE DISCIPLINE RESTORED', 'bull', 'MUTED');
    });

    on('organizer:share_slide', () => {
      this._addRating(10, 'HOCKEY-STICK SLIDE');
      this._adjustMarket(0.11, 'AXIS-LESS BENCHMARK SLIDE TRIGGERS BUY ORDERS', 'bull', 'SLIDE');
    });

    on('organizer:record_toggle', (p) => {
      if (p?.active) {
        this._addRating(8, 'REC: ON THE RECORD');
        this._adjustMarket(0.08, 'LIVE RECORDING ENABLED — ANALYSTS TUNING IN', 'bull', '● REC');
      }
    });

    on(EVENTS.EMP_HEAL_INTERRUPTED, () => {
      this.totalHealIntercepts += 1;
      this._wave.healIntercepts += 1;
      this._addRating(18, 'HEAL INTERCEPT +$180B');
      this._adjustMarket(0.18, pickCycle(HEADLINES.healIntercept, this._headlineCounter++), 'bull', 'HEAL DENIAL');
    });

    on(EVENTS.EMP_BLOCK, (p) => {
      if (p?.guardBroken) {
        this.totalGuardBreaks += 1;
        this._wave.guardBreaks += 1;
        this._addRating(15, 'GUARD BREAK +$130B');
        this._adjustMarket(0.13, pickCycle(HEADLINES.guardBreak, this._headlineCounter++), 'bull', 'GUARD BREAK');
      }
    });

    on(EVENTS.EMP_EXHAUSTED, () => {
      this._addRating(10, 'STAMINA BANKRUPTCY');
      this._adjustMarket(0.08, pickCycle(HEADLINES.exhausted, this._headlineCounter++), 'bull', 'EXHAUSTED');
    });

    on(EVENTS.EMP_PARRY, () => {
      this._addRating(-14, 'PARRIED — GUIDANCE CUT');
      this._adjustMarket(-0.18, 'CEO PARRIED LIVE ON CALL — ALGOS SELLING', 'bear', 'PARRIED');
    });

    on(EVENTS.BOSS_GRAB_SLAM, () => {
      this.totalGrabs += 1;
      this._wave.grabsLanded += 1;
      this._addRating(17, 'PINK-SLIP SLAM +$160B');
      this._adjustMarket(0.16, pickCycle(HEADLINES.grab, this._headlineCounter++), 'bull', 'TERMINATED');
    });

    on(EVENTS.BOSS_HIT, (p) => {
      const dmg = Number(p?.damage) || 30;
      this._wave.hitsTaken += 1;
      const dip = -clamp(dmg * 0.0030, 0.06, 0.22);
      this._addRating(-Math.min(16, Math.round(dmg * 0.24)), 'KEY-MAN RISK');
      this._adjustMarket(dip, pickCycle(HEADLINES.bossHit, this._headlineCounter++), 'bear', 'PULLBACK');
    });

    on(EVENTS.BOSS_STAGGERED, () => {
      this._addRating(-20, 'POISE BROKEN');
      this._adjustMarket(-0.24, pickCycle(HEADLINES.bossStagger, this._headlineCounter++), 'bear', 'STAGGER');
    });

    on(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, () => {
      this.phase = 2;
      this._wave.usedPhase2 = true;
      this.tradingHalted = true;
      this.haltTimer = 5.5;
      this._addRating(24, '135kW SINGULARITY');
      this._adjustMarket(0.68, 'TRADING HALTED (LIMIT UP) — CEO ACHIEVES 135kW ASCENSION', 'halt', 'LIMIT UP');
    });

    on(EVENTS.EMP_DEAD, (p) => {
      this._onEmployeeDefeated(p || {});
    });

    on(EVENTS.PROP_DESTROYED, (p) => {
      this._onPropDestroyed(p || {});
    });

    on(EVENTS.ARENA_INTERACTIVE, (p) => {
      const kind = String(p?.kind || p?.id || '').toLowerCase();
      if (kind.includes('oven') || kind.includes('kitchen')) {
        this._triggerKitchenDigitalTwin();
      }
    });

    on('arena:easter_egg_triggered', (p) => {
      const id = String(p?.id || '').toLowerCase();
      if (id === 'jacket_vault_swap') this._triggerShinyJacket();
      else if (id === 'kitchen_oven_detonate') this._triggerKitchenDigitalTwin();
    });

    on(EVENTS.RUN_ENDED, (p) => {
      this.victory = Boolean(p?.victory);
      if (this.victory) {
        const boost = Math.max(0.45, 10.08 - this.targetCapT);
        this._adjustMarket(boost, 'HEADCOUNT ZERO — $VRDT CROSSES $10 TRILLION VALUATION', 'bull', '$10T');
      } else {
        this.defeatedByName = p?.defeatedByName || this._wave.employeeName || 'Challenger';
        this.defeatedByRole = p?.defeatedByRole || this._wave.employeeRole || 'Acting CEO';
        this._adjustMarket(-1.85, `FLASH CRASH — ${this.defeatedByName.toUpperCase()} ASSUMES EXECUTIVE CHAIR`, 'bear', 'CRASH');
      }
      this._emitUpdate();
    });
  }

  _onEmployeeDefeated(p) {
    const killerAttackId = p.killerAttackId || this._lastAttackId;
    const duration = Math.max(1, this._elapsed - this._wave.startTime);

    const surgeT = 0.48 + (this._wave.rollCatches * 0.03) + (this._wave.healIntercepts * 0.04);
    const empHeadline = pickEmployeeOffboardHeadline(
      p.employeeId || this._wave.employeeId,
      this._wave.employeeName,
      this._headlineCounter++
    );
    this._adjustMarket(surgeT, empHeadline, 'bull', 'OFFBOARDED');
    this._addRating(15, 'SEVERANCE DELIVERED');

    const skillful = (this._wave.rollCatches + this._wave.healIntercepts + this._wave.counterBaits + this._wave.guardBreaks) >= 1;
    if (this._wave.maxRepeatStreak <= 1 && this._wave.attacksUsed.size >= 3 && skillful) {
      this._triggerSecret(
        'secret_no_teleprompter',
        'No Teleprompter Needed',
        'Defeated an employee with zero repeat moves and a high-skill punish.',
        'Analyst Note: Zero teleprompter, zero repeat slides — pure keynote improvisation.',
        0.32
      );
    }

    const totalStockDeltaB = Math.round((this.targetCapT - this._wave.startCapT) * 1000);
    const tier = RATING_TIERS[Math.max(this.ratingTierIndex, this._wave.peakTierIndex)];

    let causeNote = `Final blow: ${formatAttackName(killerAttackId)}`;
    if (this._wave.rollCatches >= 2) {
      causeNote = `Caught ${this._wave.rollCatches} panic-rolls via ${formatAttackName(killerAttackId)}`;
    } else if (this._wave.healIntercepts >= 1) {
      causeNote = `Espresso Flask denied (${this._wave.healIntercepts}x) — ${formatAttackName(killerAttackId)}`;
    } else if (this._wave.grabsLanded >= 2) {
      causeNote = `Offboarded hands-on (${this._wave.grabsLanded} grabs)`;
    } else if (this._wave.guardBreaks >= 1) {
      causeNote = `Shield roadmap shattered (${this._wave.guardBreaks}x)`;
    } else if (this._wave.usedPhase2) {
      causeNote = `Forced 135kW Singularity — ${formatAttackName(killerAttackId)}`;
    }

    const receipt = {
      employeeId: p.employeeId || this._wave.employeeId,
      employeeName: this._wave.employeeName,
      employeeRole: this._wave.employeeRole,
      tenure: this._wave.tenure,
      durationSec: Number(duration.toFixed(1)),
      killerAttackId,
      killerAttackName: formatAttackName(killerAttackId),
      causeNote,
      stockDeltaB: totalStockDeltaB,
      ratingLabel: tier.label,
      ratingColor: tier.color,
      rollCatches: this._wave.rollCatches,
      healIntercepts: this._wave.healIntercepts,
      usedPhase2: this._wave.usedPhase2,
      hitsTaken: this._wave.hitsTaken,
    };

    this.receipts.push(receipt);
    this.lastReceipt = receipt;

    if (this.bus) {
      this.bus.emit(MARKET_EVENTS.RECEIPT, receipt);
    }
  }

  _onPropDestroyed(p) {
    const propId = String(p.propId || '').toLowerCase();
    const zoneId = String(p.zoneId || '').toLowerCase();

    let costM = 0.45;
    if (propId.includes('desk') || propId.includes('table')) costM = 2.8;
    else if (propId.includes('oven') || propId.includes('kitchen')) costM = 4.2;
    else if (propId.includes('vault') || propId.includes('jacket')) costM = 1.9;
    else if (propId.includes('chandelier') || propId.includes('wafer')) costM = 6.5;
    else if (propId.includes('rack') || propId.includes('monitor')) costM = 3.1;

    this.totalPropertyDamageM = Number((this.totalPropertyDamageM + costM).toFixed(2));
    this._addRating(5, `CAPEX WRITE-OFF $${costM.toFixed(1)}M`);

    if (propId.includes('jacket') || propId.includes('vault') || (zoneId.includes('01') && propId.includes('glass'))) {
      this._triggerShinyJacket();
    }
    if (propId.includes('oven') || propId.includes('kitchen') || zoneId.includes('02')) {
      this._triggerKitchenDigitalTwin();
    }
    if (propId.includes('napkin') || propId.includes('plaque') || propId.includes('award') || zoneId.includes('03')) {
      this._triggerBoothFourNapkin();
    }
  }

  _triggerShinyJacket() {
    if (this.shinyJacketActive) return;
    this.shinyJacketActive = true;
    this._triggerSecret(
      'secret_shiny_jacket',
      'Do You Like The Jacket?',
      'Shattered the Glass Jacket Vault and upgraded to the high-gloss KeyPulse \'25 leather finish.',
      'Wait—he just switched to the high-gloss metallic jacket. We are doomed.',
      0.22
    );
    if (this.bus) {
      this.bus.emit(MARKET_EVENTS.SHINY_JACKET, { finish: 'keypulse25_gloss_scale' });
    }
  }

  _triggerKitchenDigitalTwin() {
    this._triggerSecret(
      'secret_digital_twin',
      'The Kitchen Was Rendered',
      'Smashed the Keynote Kitchen Island and exposed the PrismVerse real-time CGI digital twin.',
      'WAIT—the penthouse kitchen just glitched into emerald wireframes?! None of it was real?!',
      0.16
    );
  }

  _triggerBoothFourNapkin() {
    this._triggerSecret(
      'secret_booth_four',
      'Booth #4 Legacy',
      'Uncovered the bulletproof 1993 Sunny\'s Pancake House founding napkin plaque.',
      'Of course the 1993 pancake napkin is behind six inches of sapphire glass.',
      0.12
    );
  }

  _triggerSecret(id, title, desc, chatLine, marketBoostT = 0.10) {
    if (this._triggeredSecrets.has(id)) return;
    this._triggeredSecrets.add(id);

    this._addRating(14, title.toUpperCase());
    this._adjustMarket(marketBoostT, `BREAKING: ${title.toUpperCase()}`, 'bull', 'SECRET');

    if (this.bus) {
      this.bus.emit(MARKET_EVENTS.SECRET, { id, title, desc, chatLine });
      this.bus.emit(EVENTS.ACHIEVEMENT_UNLOCKED, { id, title, desc });
      if (chatLine) {
        this.bus.emit(EVENTS.WORKLINK_CHAT_MSG, {
          speakerId: 'worklink_observer',
          speakerName: 'All-Hands Chat',
          role: 'Live Call',
          text: chatLine,
          tag: 'PARODY',
        });
      }
    }
  }

  _adjustMarket(deltaT, headlineText, sentiment, tag) {
    const prev = this.targetCapT;
    this.targetCapT = clamp(this.targetCapT + deltaT, 1.25, 14.90);
    if (this.targetCapT > this.peakCapT) this.peakCapT = this.targetCapT;
    if (this.targetCapT < this.lowCapT) this.lowCapT = this.targetCapT;

    if (!this.crossedTenTrillion && this.targetCapT >= 10.0) {
      this.crossedTenTrillion = true;
      if (this.bus) {
        this.bus.emit(EVENTS.WORKLINK_CHAT_MSG, {
          speakerId: 'worklink_observer',
          speakerName: 'All-Hands Chat',
          role: 'Live Call',
          text: '$VRDT just crossed TEN TRILLION DOLLARS mid-fight. My vested RSUs are conflicted.',
          tag: '$10T',
        });
      }
    }

    const actualDeltaT = this.targetCapT - prev;
    if (Math.abs(actualDeltaT) > Math.abs(this.biggestSwingT)) {
      this.biggestSwingT = Number(actualDeltaT.toFixed(2));
      this.biggestSwingReason = headlineText;
    }

    this._pushHeadline(headlineText, actualDeltaT, sentiment, tag);
  }

  _pushHeadline(text, deltaT, sentiment, tag) {
    const norm = normalizeSentiment(sentiment);
    this.lastDeltaT = deltaT;
    this.lastSentiment = norm;
    this.headline = text;
    this.headlineTag = String(tag || 'WIRE').replace(/_/g, ' ').toUpperCase();
    this.headlineAge = 0;

    if (this.bus) {
      this.bus.emit(MARKET_EVENTS.HEADLINE, {
        text,
        deltaT: Number(deltaT.toFixed(3)),
        deltaPct: Number(((deltaT / BASE_MARKET_CAP_T) * 100).toFixed(2)),
        sentiment: norm,
        tag: this.headlineTag,
      });
    }
  }

  _addRating(points, reason) {
    const prevTier = this.ratingTierIndex;
    this.ratingScore = clamp(this.ratingScore + points, 0, 100);
    if (points > 0) this.ratingDecayDelay = 5.5;
    if (reason) {
      this.lastRatingReason = reason;
      this.lastRatingReasonAge = 0;
    }

    let nextTier = 0;
    for (let i = RATING_TIERS.length - 1; i >= 0; i--) {
      if (this.ratingScore >= RATING_TIERS[i].minScore) {
        nextTier = i;
        break;
      }
    }
    this.ratingTierIndex = nextTier;
    if (nextTier > this.peakRatingTierIndex) this.peakRatingTierIndex = nextTier;
    if (nextTier > this._wave.peakTierIndex) this._wave.peakTierIndex = nextTier;

    if (nextTier > prevTier && this.bus) {
      const tier = RATING_TIERS[nextTier];
      this.bus.emit(MARKET_EVENTS.RATING_UP, {
        tierIndex: nextTier,
        tierId: tier.id,
        label: tier.label,
        color: tier.color,
        score: Math.round(this.ratingScore),
        reason: this.lastRatingReason,
      });
    }
  }

  /**
   * Advance smooth market interpolation, rating decay, sparkline sampling,
   * and the hidden "360-Degree Pivot" chair-spin Easter Egg!
   * @param {number} dt seconds
   * @param {{ boss?: { yaw?: number, state?: string, phase?: number }, sceneState?: string }} [simState]
   */
  update(dt, simState = null) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const clampedDt = Math.min(dt, 0.1);
    this._elapsed += clampedDt;
    this.headlineAge += clampedDt;
    this.lastRatingReasonAge += clampedDt;

    if (simState?.sceneState) {
      this.sceneState = simState.sceneState;
    }

    if (this.tradingHalted) {
      this.haltTimer -= clampedDt;
      if (this.haltTimer <= 0) {
        this.tradingHalted = false;
        this.haltTimer = 0;
      }
    }

    const lerpRate = 1 - Math.exp(-5.5 * clampedDt);
    this.marketCapT += (this.targetCapT - this.marketCapT) * lerpRate;

    if (this.sceneState === GAME_STATE.FIGHTING) {
      if (this.ratingDecayDelay > 0) {
        this.ratingDecayDelay -= clampedDt;
      } else if (this.ratingScore > 0) {
        this.ratingScore = Math.max(0, this.ratingScore - 5.5 * clampedDt);
        let tIdx = 0;
        for (let i = RATING_TIERS.length - 1; i >= 0; i--) {
          if (this.ratingScore >= RATING_TIERS[i].minScore) {
            tIdx = i;
            break;
          }
        }
        this.ratingTierIndex = tIdx;
      }

      // Hidden Secret #1: "360-Degree Pivot" — spin executive chair 5 full turns in 6.5s
      const boss = simState?.boss;
      if (boss && typeof boss.yaw === 'number') {
        const isIdleOrRolling =
          boss.state === BOSS_ACTION_STATE.IDLE ||
          boss.state === BOSS_ACTION_STATE.ROLLING ||
          boss.state === 'IDLE' ||
          boss.state === 'ROLLING';

        if (isIdleOrRolling && (boss.phase || this.phase) === 1) {
          if (this._prevBossYaw !== null) {
            const absD = Math.abs(wrapAngleDelta(boss.yaw - this._prevBossYaw));
            if (absD > 0.002 && absD < 1.5) {
              this._swivelWindow.push({ t: this._elapsed, d: absD });
            }
          }
          this._prevBossYaw = boss.yaw;

          const cutoff = this._elapsed - 6.5;
          while (this._swivelWindow.length > 0 && this._swivelWindow[0].t < cutoff) {
            this._swivelWindow.shift();
          }

          let totalSpin = 0;
          for (let i = 0; i < this._swivelWindow.length; i++) {
            totalSpin += this._swivelWindow[i].d;
          }
          if (totalSpin >= TWO_PI * 5) {
            this._swivelWindow = [];
            this._triggerSecret(
              'secret_360_synergy',
              '360-Degree Pivot',
              'Spun five full revolutions on the executive rolly chair mid-fight.',
              'Wait... is he just spinning on his chair?! The board is calling it a bold 360-degree pivot.',
              0.09
            );
          }
        } else {
          this._prevBossYaw = boss.yaw;
          this._swivelWindow = [];
        }
      }
    }

    // Sample sparkline at ~4 Hz
    this._sampleAccum += clampedDt;
    if (this._sampleAccum >= 0.25) {
      this._sampleAccum = 0;
      const microJitter = this.sceneState === GAME_STATE.FIGHTING
        ? Math.sin(this._elapsed * 11.3) * 0.012
        : 0;
      this.history.push(Number((this.marketCapT + microJitter).toFixed(3)));
      if (this.history.length > HISTORY_LEN) this.history.shift();
    }

    // Throttle market:update broadcast to ~10 Hz (for @81 3D monitor texture, @8 director & HUD)
    this._emitAccum += clampedDt;
    if (this._emitAccum >= 0.1) {
      this._emitAccum = 0;
      this._emitUpdate();
    }
  }

  _emitUpdate() {
    if (this.bus) {
      this.bus.emit(MARKET_EVENTS.UPDATE, this.getSnapshot());
    }
  }

  /**
   * Canonical read-only snapshot consumed by @81 3D monitors, @8 keynote-director,
   * market-hud.js, keynote-deck.js, and window.__QA__.
   */
  getSnapshot() {
    const sharePrice = BASE_SHARE_PRICE * (this.marketCapT / BASE_MARKET_CAP_T);
    const deltaPct = ((this.marketCapT - this.openingCapT) / this.openingCapT) * 100;
    const tier = RATING_TIERS[this.ratingTierIndex];
    return {
      ticker: '$VRDT',
      company: 'Verdant Silicon',
      marketCapT: Number(this.marketCapT.toFixed(2)),
      targetCapT: Number(this.targetCapT.toFixed(2)),
      peakCapT: Number(this.peakCapT.toFixed(2)),
      sharePrice: Number(sharePrice.toFixed(2)),
      deltaPct: Number(deltaPct.toFixed(2)),
      crossedTenTrillion: this.crossedTenTrillion,
      sentiment: this.lastSentiment,
      tradingHalted: this.tradingHalted,
      headline: this.headline,
      headlineTag: this.headlineTag,
      headlineAge: Number(this.headlineAge.toFixed(2)),
      history: this.history.slice(),
      rating: {
        score: Math.round(this.ratingScore),
        tierIndex: this.ratingTierIndex,
        tierId: tier.id,
        label: tier.label,
        subtitle: tier.subtitle,
        color: tier.color,
        reason: this.lastRatingReasonAge < 3.5 ? this.lastRatingReason : '',
        spamWarning: this.spamWarningActive,
      },
      shinyJacketActive: this.shinyJacketActive,
      secretsCount: this._triggeredSecrets.size,
      secretsUnlocked: Array.from(this._triggeredSecrets),
      propertyDamageM: this.totalPropertyDamageM,
      receiptsCount: this.receipts.length,
      lastReceipt: this.lastReceipt,
    };
  }

  /** Complete Q4 Headcount Earnings Summary for Victory/Defeat overlays & Q4 Keynote Slide Deck */
  getEarningsSummary() {
    const peakTier = RATING_TIERS[this.peakRatingTierIndex];
    return {
      ticker: '$VRDT',
      runNumber: this.runNumber,
      victory: this.victory,
      defeatedByName: this.defeatedByName,
      defeatedByRole: this.defeatedByRole,
      openingCapT: this.openingCapT,
      closingCapT: Number(this.targetCapT.toFixed(2)),
      peakCapT: Number(this.peakCapT.toFixed(2)),
      netChangePct: Number((((this.targetCapT - this.openingCapT) / this.openingCapT) * 100).toFixed(1)),
      peakGrade: peakTier.label,
      peakGradeColor: peakTier.color,
      uniqueAttacksUsed: this._uniqueAttacksRun.size,
      rollCatches: this.totalRollCatches,
      healIntercepts: this.totalHealIntercepts,
      guardBreaks: this.totalGuardBreaks,
      grabsLanded: this.totalGrabs,
      counterBaits: this.totalCounterBaits,
      synergiesTriggered: this.totalSynergies,
      propertyDamageM: this.totalPropertyDamageM,
      biggestSwingT: this.biggestSwingT,
      biggestSwingReason: this.biggestSwingReason,
      secretsUnlocked: Array.from(this._triggeredSecrets),
      receipts: this.receipts.slice(),
    };
  }

  destroy() {
    for (const off of this._unsubs) {
      try { off(); } catch (_) { /* ignore */ }
    }
    this._unsubs = [];
  }
}

export function createMarketEngine(bus, opts = {}) {
  return new MarketShowmanshipEngine(bus, opts);
}

export default MarketShowmanshipEngine;
