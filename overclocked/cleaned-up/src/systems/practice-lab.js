/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/systems/practice-lab.js — Executive Practice Dojo, 24-Attack Mastery Tracker,
 * 5 Guided Onboarding Drills, AI Sparring Presets & Live Hit/Miss Clarity Engine.
 *
 * Owner: Session 17 (@engine)
 * Pure headless ES2022 module (ZERO Three.js, ZERO DOM/window dependencies).
 * Runs identically in browser (1920x1080) and headless Node 24 test harnesses.
 *
 * Zero real trademarks: strictly Verdant Silicon / WorkLink / Prism-Core / Matrix-Core satire.
 */

import {
  ALL_EMPLOYEE_IDS,
  EMPLOYEE_META,
  normalizeAttackId,
  resolveEmployeeId,
} from '../core/progression.js';

// ============================================================================
// CANONICAL 24-ATTACK CATALOG (12 P1 Chair + 12 P2 Overclocked Singularity)
// Aligned 1:1 with notes/combat-controls-charter.md (6x2 TAP/HOLD + FEINT)
// ============================================================================

export const PRACTICE_MOVE_CATALOG = Object.freeze([
  // Phase 1 — Executive Chair Moveset
  { id: 'p1_flat_org_combo',     phase: 1, slot: 'STRIKE_TAP',     kbm: 'LMB Tap',  pad: 'RB Tap',  name: 'Flat-Org Swivel Combo',     role: '3-Hit Chain' },
  { id: 'p1_chair_cleave',       phase: 1, slot: 'STRIKE_HOLD',    kbm: 'LMB Hold', pad: 'RB Hold', name: 'Spinning Chair Cleave',     role: 'Delay Roll-Catch' },
  { id: 'p1_oven_pull',          phase: 1, slot: 'SLAM_TAP',       kbm: 'RMB Tap',  pad: 'RT Tap',  name: 'The Oven Pull',             role: 'Heavy Slam' },
  { id: 'p1_hockey_stick',       phase: 1, slot: 'SLAM_HOLD',      kbm: 'RMB Hold', pad: 'RT Hold', name: 'Hockey-Stick Keynote Slam', role: 'Floor Wave' },
  { id: 'p1_wafer_discus',       phase: 1, slot: 'KEYNOTE_TAP',    kbm: 'Q Tap',    pad: 'X Tap',   name: 'Silicon Wafer Discus',      role: 'Boomerang' },
  { id: 'p1_laser_sweep',        phase: 1, slot: 'KEYNOTE_HOLD',   kbm: 'Q Hold',   pad: 'X Hold',  name: 'Keynote Laser Sweep',       role: 'Anti-Heal Beam' },
  { id: 'p1_coolant_spill',      phase: 1, slot: 'DEPLOY_TAP',     kbm: 'E Tap',    pad: 'Y Tap',   name: 'Liquid-Coolant Arc',        role: 'Zone Detonate' },
  { id: 'p1_rack_drop',          phase: 1, slot: 'DEPLOY_HOLD',    kbm: 'E Hold',   pad: 'Y Hold',  name: 'Server Rack Drop',          role: 'Cage Trap' },
  { id: 'p1_pink_slip_grab',     phase: 1, slot: 'EXEC_TAP',       kbm: 'F Tap',    pad: 'B Tap',   name: 'Pink-Slip Grab',            role: 'Unblockable Grab' },
  { id: 'p1_caster_drift',       phase: 1, slot: 'EXEC_HOLD',      kbm: 'F Hold',   pad: 'B Hold',  name: 'Caster Drift Bulldoze',     role: 'Chair Charge' },
  { id: 'p1_buy_more_barrage',   phase: 1, slot: 'OVERCLOCK_TAP',  kbm: 'R Tap',    pad: 'LB Tap',  name: '"More You Buy" Barrage',    role: 'Carpet Salvo' },
  { id: 'p1_table_quake',        phase: 1, slot: 'OVERCLOCK_HOLD', kbm: 'R Hold',   pad: 'LB Hold', name: 'Pneumatic Floor Quake',     role: 'P1 Ultimate' },

  // Phase 2 — Mercer, Overclocked Singularity Moveset
  { id: 'p2_frame_gen_combo',    phase: 2, slot: 'STRIKE_TAP',     kbm: 'LMB Tap',  pad: 'RB Tap',  name: '4x Phantom-Frame Combo',    role: 'Delayed Echoes' },
  { id: 'p2_fan_maelstrom',      phase: 2, slot: 'STRIKE_HOLD',    kbm: 'LMB Hold', pad: 'RB Hold', name: 'Six-Wing Cooling Maelstrom',role: 'Vortex + Blast' },
  { id: 'p2_wafer_judgment',     phase: 2, slot: 'SLAM_TAP',       kbm: 'RMB Tap',  pad: 'RT Tap',  name: 'Wafer-Halberd Judgment',    role: 'X-Cleave Fissure' },
  { id: 'p2_thermal_floor',      phase: 2, slot: 'SLAM_HOLD',      kbm: 'RMB Hold', pad: 'RT Hold', name: 'Thermal Throttling Floor',  role: 'Arena Grid' },
  { id: 'p2_prism_halos',        phase: 2, slot: 'KEYNOTE_TAP',    kbm: 'Q Tap',    pad: 'X Tap',   name: 'Prism-Core Orbital Halos',  role: 'Orbit Sawblades' },
  { id: 'p2_prism_cataclysm',    phase: 2, slot: 'KEYNOTE_HOLD',   kbm: 'Q Hold',   pad: 'X Hold',  name: 'Ray-Traced Prism Cataclysm',role: 'Laser Web' },
  { id: 'p2_monolith_prison',    phase: 2, slot: 'DEPLOY_TAP',     kbm: 'E Tap',    pad: 'Y Tap',   name: 'Rack-Scale Monolith Prison',role: 'Collapse Ring' },
  { id: 'p2_stock_skybeam',      phase: 2, slot: 'DEPLOY_HOLD',    kbm: 'E Hold',   pad: 'Y Hold',  name: 'Stock-Split Sky-Beam',      role: 'Orbital Pillar' },
  { id: 'p2_reorg_grab',         phase: 2, slot: 'EXEC_TAP',       kbm: 'F Tap',    pad: 'B Tap',   name: 'Overclock Singularity Grab',role: 'Blink Grab' },
  { id: 'p2_bandwidth_blink',    phase: 2, slot: 'EXEC_HOLD',      kbm: 'F Hold',   pad: 'B Hold',  name: 'Bandwidth Blink Pierce',    role: 'Triple Teleport' },
  { id: 'p2_matrix_meteor',      phase: 2, slot: 'OVERCLOCK_TAP',  kbm: 'R Tap',    pad: 'LB Tap',  name: 'Matrix-Core Meteor Rain',   role: 'Sky Bombardment' },
  { id: 'p2_sovereign_supernova',phase: 2, slot: 'OVERCLOCK_HOLD', kbm: 'R Hold',   pad: 'LB Hold', name: 'Sovereign Supernova',       role: 'P2 Ultimate' },
]);

const MOVE_BY_ID = new Map(PRACTICE_MOVE_CATALOG.map((m) => [m.id, m]));

// ============================================================================
// AI SPARRING PRESETS (Practice Mode Drills)
// ============================================================================

export const AI_SPARRING_PRESETS = Object.freeze({
  normal: {
    id: 'normal',
    label: 'They fight normally',
    desc: 'Your opponent fights as in the real thing, and the call learns along.',
    aiPatch: {},
  },
  panic_roller: {
    id: 'panic_roller',
    label: 'They keep rolling',
    desc: 'For practicing the hold: let go of the button when their roll ends.',
    aiPatch: {
      panicRollTendency: 0.95,
      panicRollChance: 0.95,
      delayVulnerability: 0.92,
      delayReadSkill: 0.08,
      aggression: 0.45,
    },
  },
  shield_turtle: {
    id: 'shield_turtle',
    label: 'They keep blocking',
    desc: 'For practicing the grab: tap F / B. It goes through any guard.',
    aiPatch: {
      blockTendency: 0.95,
      canBlock: true,
      panicRollTendency: 0.10,
      panicRollChance: 0.10,
      aggression: 0.30,
      staminaReserve: 0.80, // strikes only when rested, holds the shield up the rest of the time
    },
  },
  flask_healer: {
    id: 'flask_healer',
    label: 'They keep drinking',
    desc: 'For practicing the laser: hold Q / X and end the coffee break.',
    aiPatch: {
      healThreshold: 0.92,
      healDiscipline: 0.15,
      aggression: 0.35,
    },
  },
  sandbox_dummy: {
    id: 'sandbox_dummy',
    label: 'They stand still',
    desc: 'Hardly any dodging or attacking. Try out all 24 attacks in peace.',
    aiPatch: {
      aggression: 0.02,
      dodgeAccuracy: 0.05,
      panicRollTendency: 0.0,
      panicRollChance: 0.0,
      blockTendency: 0.0,
      parrySkill: 0.0,
      parryTendency: 0.0,
      fakeHealChance: 0.0,
      perceptionDelay: 9, // sees a blow only long after it has landed, so it stands still for it
      staminaReserve: 9, // never has the breath it wants for a blow of its own
      customActions: false,
    },
  },
});

export const AI_PRESET_ORDER = Object.freeze([
  'normal',
  'panic_roller',
  'shield_turtle',
  'flask_healer',
  'sandbox_dummy',
]);

// ============================================================================
// 5 GUIDED 15-SECOND EXECUTIVE ONBOARDING DRILLS
// ============================================================================

export const PRACTICE_DRILL_DEFS = Object.freeze([
  {
    id: 'drill_roll_catch',
    title: 'Catch a Roll',
    kbmHint: 'Hold LMB or RMB, and let go when their roll ends.',
    padHint: 'Hold RB or RT, and let go when their roll ends.',
    recommendedPreset: 'panic_roller',
    recommendedPhase: 1,
    targetCount: 1,
  },
  {
    id: 'drill_guard_break',
    title: 'Go Through a Guard',
    kbmHint: 'Tap F when they block: a grab goes through any guard.',
    padHint: 'Tap B when they block: a grab goes through any guard.',
    recommendedPreset: 'shield_turtle',
    recommendedPhase: 1,
    targetCount: 1,
  },
  {
    id: 'drill_anti_heal',
    title: 'Cancel The Coffee Break',
    kbmHint: 'While they drink: hold Q for the laser, or grab with F.',
    padHint: 'While they drink: hold X for the laser, or grab with B.',
    recommendedPreset: 'flask_healer',
    recommendedPhase: 1,
    targetCount: 1,
  },
  {
    id: 'drill_mind_game',
    title: 'Fool Them',
    kbmHint: 'Start an attack, press Space to call it off. They roll for nothing: strike then.',
    padHint: 'Start an attack, press LT or A to call it off. They roll for nothing: strike then.',
    recommendedPreset: 'normal',
    recommendedPhase: 1,
    targetCount: 1,
  },
  {
    id: 'drill_seraph_combo',
    title: 'The Second Form',
    kbmHint: 'Switch to the second form (F6) and land three different attacks.',
    padHint: 'Switch to the second form and land three different attacks.',
    recommendedPreset: 'normal',
    recommendedPhase: 2,
    targetCount: 3,
  },
]);

// ============================================================================
// PRACTICE LAB ENGINE
// ============================================================================

export class PracticeLabEngine {
  /**
   * @param {object} [opts]
   * @param {object} [opts.progression] ProgressionManager instance
   * @param {object} [opts.bus]         EventBus instance
   * @param {object} [opts.sim]         Optional GameController/Sim reference
   */
  constructor(opts = {}) {
    this._progression = opts.progression || null;
    this._bus = null;
    this._busUnsubs = [];
    this._sim = opts.sim || null;
    this._subscribers = new Set();

    this._active = Boolean(this._progression?.getPracticeConfig?.()?.enabled);
    this._phase = this._progression?.getPracticeConfig?.()?.startPhase === 2 ? 2 : 1;
    this._opponentId = this._progression?.getPracticeConfig?.()?.opponentId || 'emp_01_devon';
    this._presetId = 'normal';
    this._callLearningEnabled = true;
    this._zeroCooldowns = false;
    this._tuned = null; // { brain, ai, canBlock }: the opponent's own behaviour before a drill changed it
    this._inputMode = 'kbm'; // 'kbm' | 'gamepad'

    // 24-attack mastery tracking
    this._movesUsed = new Set();
    this._movesLanded = new Set();
    this._p2MovesLanded = new Set();

    // Rolling DPS & peak impact
    this._hitWindow = []; // [{ t, dmg }]
    this._simTime = 0;
    this._peakHit = 0;
    this._comboCount = 0;
    this._comboResetTimer = 0;
    this._totalPracticeDamage = 0;

    // Live "Why It Hit / Missed" clarity banner
    this._lastClarity = {
      kind: 'ready', // 'ready'|'hit'|'roll_catch'|'exhausted'|'guard_break'|'heal_interrupt'|'feint'|'dodged'|'blocked'|'parried'
      headline: 'PRACTICE LAB READY — BOSS IS INVINCIBLE',
      detail: 'Experiment freely with all 12 Phase 1 & 12 Phase 2 attacks. Press F6 to swap Phase 1 ⇄ Phase 2!',
      tone: 'emerald',
      timestamp: 0,
      ttl: 0,
    };

    // Guided onboarding drills progress
    this._drills = {};
    for (const d of PRACTICE_DRILL_DEFS) {
      this._drills[d.id] = { count: 0, completed: false, completedAt: null };
    }

    const busRef = opts.bus || opts.eventBus || null;
    if (busRef) this.attachEventBus(busRef);
  }

  destroy() {
    this.detachEventBus();
    this._subscribers.clear();
  }

  // --------------------------------------------------------------------------
  // LIFECYCLE & EVENT BUS
  // --------------------------------------------------------------------------

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this._subscribers.add(fn);
    return () => this._subscribers.delete(fn);
  }

  _notify() {
    const snap = this.getSnapshot();
    for (const fn of this._subscribers) {
      try {
        fn(snap);
      } catch {
        // Isolate listener error
      }
    }
  }

  attachEventBus(bus) {
    this.detachEventBus();
    if (!bus || typeof bus.on !== 'function') return;
    this._bus = bus;

    const bind = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._busUnsubs.push(off);
    };

    bind('boss:attack:windup', (p) => this._onBossAttackWindup(p));
    bind('boss:attack:feint', (p) => this._onBossFeint(p));
    bind('boss:grab:connect', (p) => this._onBossGrab(p));
    bind('boss:phase2:start', () => {
      this._phase = 2;
      this._notify();
    });
    bind('emp:hit', (p) => this._onEmpHit(p));
    bind('emp:dodge', (p) => this._onEmpDodge(p));
    bind('emp:block', (p) => this._onEmpBlock(p));
    bind('emp:parry', (p) => this._onEmpParry(p));
    bind('emp:exhausted', () => this._onEmpExhausted());
    bind('emp:heal:interrupted', () => this._onHealInterrupted());
    bind('combat:counter_bait', () => this._onCounterBait());
    bind('worklink_feinted', () => this._onCounterBait());
    bind('run:started', (p) => {
      if (!p) return;
      this._active = Boolean(p.practice);
      if (p.startPhase === 1 || p.startPhase === 2) this._phase = p.startPhase;
      const emp = resolveEmployeeId(p.practiceEmployeeId || p.opponentId || p.rosterIds?.[0]);
      if (emp && this._active) this._opponentId = emp;
      this._notify();
    });
    bind('wave:started', (p) => {
      if (!this._active) return;
      const emp = resolveEmployeeId(p?.employee?.id || p?.employeeId);
      if (emp) {
        this._opponentId = emp;
        this._notify();
      }
      this.applyToFight();
    });
    bind('menu:start_practice', (p) => {
      if (!p) return;
      const immortal = p.invincible !== false;
      this._lastClarity.headline = immortal ? 'PRACTICE LAB READY — BOSS IS INVINCIBLE' : 'PRACTICE LAB READY — BOSS CAN LOSE';
      if (AI_SPARRING_PRESETS[p.aiBehavior]) this._presetId = p.aiBehavior;
      if (p.callLearningEnabled !== undefined) this._callLearningEnabled = Boolean(p.callLearningEnabled);
      this._zeroCooldowns = Boolean(p.infiniteCooldowns);
    });
    bind('progression:practice:started', (cfg) => this.syncFromPracticeConfig(cfg));
    bind('progression:practice:changed', (cfg) => this.syncFromPracticeConfig(cfg));
    bind('progression:practice:exited', () => {
      this._active = false;
      this._notify();
    });
  }

  detachEventBus() {
    for (const off of this._busUnsubs) {
      try {
        off();
      } catch {
        // Ignore
      }
    }
    this._busUnsubs = [];
    this._bus = null;
  }

  syncFromPracticeConfig(cfg) {
    if (!cfg) return;
    this._active = Boolean(cfg.enabled);
    if (cfg.startPhase === 1 || cfg.startPhase === 2) this._phase = cfg.startPhase;
    const emp = resolveEmployeeId(cfg.opponentId || cfg.targetEmployeeId);
    if (emp) this._opponentId = emp;
    if (cfg.callLearningEnabled !== undefined) this._callLearningEnabled = Boolean(cfg.callLearningEnabled);
    this._notify();
  }

  setInputMode(mode) {
    const m = mode === 'gamepad' ? 'gamepad' : 'kbm';
    if (this._inputMode !== m) {
      this._inputMode = m;
      this._notify();
    }
  }

  step(dt, simState = null) {
    const safeDt = Math.max(0, Math.min(0.2, Number(dt) || 0));
    this._simTime += safeDt;

    if (simState) {
      if (simState.inputDevice) this._inputMode = simState.inputDevice === 'gamepad' ? 'gamepad' : 'kbm';
      if (simState.practice !== undefined) this._active = Boolean(simState.practice);
      if (simState.phase === 1 || simState.phase === 2) this._phase = simState.phase;
    }

    // "Zero Cooldowns" from the practice menu: every attack is ready again at once (practice only)
    if (this._zeroCooldowns && this._active && this._sim?.runConfig?.practice) {
      const waiting = this._sim.bossController?.cooldowns;
      for (const key in waiting) delete waiting[key];
    }

    // Shield Turtle: between blows he gets his breath back, or he'd be too tired to hold the shield up at all.
    // While he blocks, every blow still costs him stamina, so heavy ones break the guard as always (practice only).
    if (this._presetId === 'shield_turtle' && this._active && this._sim?.runConfig?.practice) {
      const foe = this._sim.empBrain?.state;
      if (foe && !foe.isBlocking && !foe.isExhausted && !/block|guard_broken|dead/.test(foe.state)) {
        foe.stamina = Math.max(foe.stamina, foe.maxStamina * 0.6);
      }
    }

    if (this._comboResetTimer > 0) {
      this._comboResetTimer -= safeDt;
      if (this._comboResetTimer <= 0) this._comboCount = 0;
    }

    if (this._lastClarity.ttl > 0) {
      this._lastClarity.ttl = Math.max(0, this._lastClarity.ttl - safeDt);
    }

    // Prune rolling 6-second DPS window
    const cutoff = this._simTime - 6.0;
    while (this._hitWindow.length > 0 && this._hitWindow[0].t < cutoff) {
      this._hitWindow.shift();
    }
  }

  // --------------------------------------------------------------------------
  // PRACTICE CONTROLS (Phase Swap, 13-Employee Cycle, AI Preset, Reset)
  // --------------------------------------------------------------------------

  setPhase(phase) {
    const target = phase === 2 ? 2 : 1;
    this._phase = target;
    if (this._progression?.setPractice) {
      this._progression.setPractice({ startPhase: target, enabled: true, invincibleBoss: true });
    }
    this._setClarity(
      'ready',
      target === 2 ? 'PHASE 2: OVERCLOCKED SINGULARITY' : 'PHASE 1: EXECUTIVE CASTER THRONE',
      target === 2
        ? 'All 12 Silicon Seraph attacks unlocked — land 3 distinct moves to complete Drill #5!'
        : 'Back on the rolling executive chair — test delays, spins, grabs & room-wrecking slams!',
      'emerald',
      3.5
    );
    if (this._bus?.emit) {
      this._bus.emit('practice:phase_switch', { phase: target });
    }
    this._notify();
    return target;
  }

  togglePhase() {
    return this.setPhase(this._phase === 1 ? 2 : 1);
  }

  setOpponent(empId) {
    const cid = resolveEmployeeId(empId);
    if (!cid) return this._opponentId;
    this._opponentId = cid;
    if (this._progression?.setPractice) {
      this._progression.setPractice({ opponentId: cid, enabled: true, invincibleBoss: true });
    }
    const meta = EMPLOYEE_META[cid];
    this._setClarity(
      'ready',
      `OPPONENT: ${meta.fullName.toUpperCase()} (${meta.role})`,
      meta.forcesPhase2
        ? 'Legendary challenger — always forces Phase 2 when pushed low!'
        : `Tenure: ${meta.tenure} · Boss HP stays invincible in Practice Lab.`,
      'cyan',
      3.5
    );
    if (this._bus?.emit) {
      this._bus.emit('practice:opponent_switch', { employeeId: cid });
    }
    this._notify();
    return cid;
  }

  cycleOpponent(delta = 1) {
    const idx = Math.max(0, ALL_EMPLOYEE_IDS.indexOf(this._opponentId));
    const nextIdx = (idx + delta + ALL_EMPLOYEE_IDS.length) % ALL_EMPLOYEE_IDS.length;
    return this.setOpponent(ALL_EMPLOYEE_IDS[nextIdx]);
  }

  /** Puts the chosen drill and the learning switch to work on the running spar. Never touches a real run. */
  applyToFight() {
    const sim = this._sim;
    const brain = sim?.empBrain;
    if (!this._active || !sim?.runConfig?.practice || !brain?.def?.ai) return;
    if (this._tuned?.brain !== brain) {
      this._tuned = { brain, ai: { ...brain.def.ai }, canBlock: brain.def.defense?.canBlock, custom: brain.def.customBehavior, hooks: brain.def.hooks };
    }
    const patch = (AI_SPARRING_PRESETS[this._presetId] || AI_SPARRING_PRESETS.normal).aiPatch;
    Object.assign(brain.def.ai, this._tuned.ai, patch);
    if (brain.def.defense) brain.def.defense.canBlock = patch.canBlock ?? this._tuned.canBlock;
    const free = patch.customActions !== false; // the dummy leaves its own special moves out
    brain.def.customBehavior = free ? this._tuned.custom : null;
    brain.def.hooks = free ? this._tuned.hooks : { ...this._tuned.hooks, evaluateCustomAction: undefined };
    if (brain.worklink) brain.worklink.learningDisabled = !this._callLearningEnabled;
  }

  setPreset(presetId) {
    if (!AI_SPARRING_PRESETS[presetId]) return this._presetId;
    this._presetId = presetId;
    this.applyToFight();
    const preset = AI_SPARRING_PRESETS[presetId];
    this._setClarity('ready', `AI DRILL PRESET: ${preset.label.toUpperCase()}`, preset.desc, 'gold', 3.5);
    if (this._bus?.emit) {
      this._bus.emit('practice:preset_changed', { presetId, aiPatch: { ...preset.aiPatch } });
    }
    this._notify();
    return presetId;
  }

  cyclePreset() {
    const idx = Math.max(0, AI_PRESET_ORDER.indexOf(this._presetId));
    const nextId = AI_PRESET_ORDER[(idx + 1) % AI_PRESET_ORDER.length];
    return this.setPreset(nextId);
  }

  toggleCallLearning() {
    this._callLearningEnabled = !this._callLearningEnabled;
    if (this._progression?.setPractice) {
      this._progression.setPractice({ callLearningEnabled: this._callLearningEnabled });
    }
    this.applyToFight();
    this._setClarity(
      'ready',
      `WORKLINK CALL LEARNING: ${this._callLearningEnabled ? 'ENABLED' : 'PAUSED'}`,
      this._callLearningEnabled
        ? 'Opponent adapts to repeated attacks — practice Feints & Delay Roll-Catches!'
        : 'Call-learning paused — drill raw move spacing and combo chains cleanly.',
      'cyan',
      3.0
    );
    this._notify();
    return this._callLearningEnabled;
  }

  getAiPresetPatch() {
    const preset = AI_SPARRING_PRESETS[this._presetId] || AI_SPARRING_PRESETS.normal;
    return {
      ...preset.aiPatch,
      callLearningEnabled: this._callLearningEnabled,
    };
  }

  resetStats() {
    this._hitWindow = [];
    this._peakHit = 0;
    this._comboCount = 0;
    this._comboResetTimer = 0;
    this._totalPracticeDamage = 0;
    this._notify();
  }

  // --------------------------------------------------------------------------
  // COMBAT CLARITY & DRILL HANDLERS
  // --------------------------------------------------------------------------

  _setClarity(kind, headline, detail, tone = 'emerald', ttl = 4.0) {
    this._lastClarity = {
      kind,
      headline,
      detail,
      tone,
      timestamp: this._simTime,
      ttl,
    };
  }

  _advanceDrill(drillId, amount = 1) {
    const def = PRACTICE_DRILL_DEFS.find((d) => d.id === drillId);
    const st = this._drills[drillId];
    if (!def || !st || st.completed) return false;
    st.count = Math.min(def.targetCount, st.count + amount);
    if (st.count >= def.targetCount) {
      st.completed = true;
      st.completedAt = Date.now();
      if (this._bus?.emit) {
        this._bus.emit('practice:drill_complete', { drillId, title: def.title });
      }
      return true;
    }
    return false;
  }

  _onBossAttackWindup(p = {}) {
    const atkId = normalizeAttackId(p.attackId || p.id);
    if (atkId && MOVE_BY_ID.has(atkId)) {
      this._movesUsed.add(atkId);
      this._notify();
    }
  }

  _onBossFeint() {
    const isPad = this._inputMode === 'gamepad';
    this._advanceDrill('drill_mind_game', 1);
    this._setClarity(
      'feint',
      'WINDUP FEINTED!',
      isPad
        ? 'Canceled cleanly with LT/A — punish their early dodge with a quick RB/RT follow-up!'
        : 'Canceled cleanly with Space — punish their early dodge with a quick LMB/RMB follow-up!',
      'gold',
      3.5
    );
    this._notify();
  }

  _onBossGrab() {
    this._advanceDrill('drill_guard_break', 1);
    this._setClarity(
      'guard_break',
      'COMMAND GRAB CONNECTED — UNBLOCKABLE!',
      'Bypasses shields and punishes turtling employees for massive TERMINATED slam damage!',
      'gold',
      4.0
    );
    this._notify();
  }

  _onEmpHit(p = {}) {
    const atkId = normalizeAttackId(p.attackId || p.id);
    const dmg = Math.max(0, Math.round(Number(p.damage) || 0));
    const isPad = this._inputMode === 'gamepad';

    if (dmg > 0) {
      this._hitWindow.push({ t: this._simTime, dmg });
      this._totalPracticeDamage += dmg;
      if (dmg > this._peakHit) this._peakHit = dmg;
      this._comboCount += 1;
      this._comboResetTimer = 3.2;
    }

    if (atkId && MOVE_BY_ID.has(atkId)) {
      this._movesUsed.add(atkId);
      this._movesLanded.add(atkId);
      if (MOVE_BY_ID.get(atkId).phase === 2 && !this._p2MovesLanded.has(atkId)) {
        this._p2MovesLanded.add(atkId);
        this._advanceDrill('drill_seraph_combo', 1);
      }
      if (atkId === 'p1_pink_slip_grab' || atkId === 'p2_reorg_grab') {
        this._advanceDrill('drill_guard_break', 1);
      }
    }

    if (p.isRollCatch || p.wasRollCatch || p.conditionedRollCatch) {
      this._advanceDrill('drill_roll_catch', 1);
      if (p.conditionedRollCatch) this._advanceDrill('drill_mind_game', 1);
      this._setClarity(
        'roll_catch',
        `ROLL-CATCH COUNTER! (${dmg} DMG, +25%)`,
        'Your delayed swing caught them right as their roll i-frames ended!',
        'gold',
        4.0
      );
    } else if (p.wasHealPunish) {
      this._advanceDrill('drill_anti_heal', 1);
      this._setClarity(
        'heal_interrupt',
        `HEAL PUNISH! (${dmg} DMG)`,
        'Caught them mid-Espresso sip — their recovery flask is wasted!',
        'emerald',
        4.0
      );
    } else if (p.wasStaminaExhausted || p.targetExhausted) {
      this._setClarity(
        'exhausted',
        `EXHAUSTED PUNISH! (${dmg} DMG)`,
        'They drained their stamina bar dry and could not dodge — unload your heavy slam!',
        'emerald',
        3.8
      );
    } else {
      const moveName = (atkId && MOVE_BY_ID.get(atkId)?.name) || 'Boss Strike';
      this._setClarity(
        'hit',
        `CLEAN HIT: ${moveName.toUpperCase()} (${dmg} DMG)`,
        isPad
          ? 'Keep rotating RB/RT/X/Y/B/LB so WorkLink viewers cannot predict your rhythm!'
          : 'Keep rotating LMB/RMB/Q/E/F/R so WorkLink viewers cannot predict your rhythm!',
        'emerald',
        3.0
      );
    }

    this._notify();
  }

  _onEmpDodge(p = {}) {
    const isPad = this._inputMode === 'gamepad';
    const isPanic = Boolean(p.isPanicRoll);
    this._setClarity(
      'dodged',
      isPanic ? 'PANIC-ROLLED THROUGH SWING!' : 'DODGED VIA I-FRAMES!',
      isPad
        ? 'Hold RB or RT +0.35s longer next time to catch their roll recovery (1.25x Roll-Catch)!'
        : 'Hold LMB or RMB +0.35s longer next time to catch their roll recovery (1.25x Roll-Catch)!',
      'amber',
      3.5
    );
    this._notify();
  }

  _onEmpBlock(p = {}) {
    const isPad = this._inputMode === 'gamepad';
    if (p.guardBroken) {
      this._advanceDrill('drill_guard_break', 1);
      this._setClarity(
        'guard_break',
        'GUARD SHATTERED! (+50% STAGGER)',
        'Heavy poise damage broke their shield — follow up immediately!',
        'gold',
        3.8
      );
    } else {
      this._setClarity(
        'blocked',
        'BLOCKED BY SHIELD!',
        isPad
          ? 'Press B (Tap) for unblockable Pink-Slip Grab, or break guard with RT Heavy Slam!'
          : 'Press F (Tap) for unblockable Pink-Slip Grab, or break guard with RMB Heavy Slam!',
        'amber',
        3.8
      );
    }
    this._notify();
  }

  _onEmpParry() {
    const isPad = this._inputMode === 'gamepad';
    this._setClarity(
      'parried',
      'PARRIED BY VETERAN!',
      isPad
        ? 'Predictable timing got parried! Hold your swing longer or Feint with LT/A.'
        : 'Predictable timing got parried! Hold your swing longer or Feint with Space.',
      'crimson',
      4.0
    );
    this._notify();
  }

  _onEmpExhausted() {
    this._setClarity(
      'exhausted',
      'OPPONENT EXHAUSTED (0 STAMINA)!',
      'They are panting and cannot roll for 1.35s — punish with Heavy Slam or Ultimate!',
      'emerald',
      3.0
    );
    this._notify();
  }

  _onHealInterrupted() {
    this._advanceDrill('drill_anti_heal', 1);
    this._setClarity(
      'heal_interrupt',
      'ESPRESSO FLASK SHATTERED!',
      'Interrupted their heal before it applied — relentless pressure wins!',
      'gold',
      4.0
    );
    this._notify();
  }

  _onCounterBait() {
    this._advanceDrill('drill_mind_game', 1);
    this._setClarity(
      'feint',
      'READ LIKE A DECK — WORKLINK BAITED!',
      'They dodged on your old timing and walked straight into your shifted swing!',
      'gold',
      4.2
    );
    this._notify();
  }

  // --------------------------------------------------------------------------
  // SNAPSHOT
  // --------------------------------------------------------------------------

  getRollingDps() {
    if (this._hitWindow.length === 0) return 0;
    const sum = this._hitWindow.reduce((acc, item) => acc + item.dmg, 0);
    return Math.round(sum / 6.0);
  }

  getSnapshot() {
    const empMeta = EMPLOYEE_META[this._opponentId] || EMPLOYEE_META.emp_01_devon;
    const preset = AI_SPARRING_PRESETS[this._presetId] || AI_SPARRING_PRESETS.normal;
    const moves = PRACTICE_MOVE_CATALOG.map((m) => ({
      ...m,
      used: this._movesUsed.has(m.id),
      landed: this._movesLanded.has(m.id),
    }));
    const drills = PRACTICE_DRILL_DEFS.map((d) => ({
      ...d,
      hint: this._inputMode === 'gamepad' ? d.padHint : d.kbmHint,
      count: this._drills[d.id]?.count || 0,
      completed: Boolean(this._drills[d.id]?.completed),
    }));

    return {
      active: this._active,
      phase: this._phase,
      opponentId: this._opponentId,
      opponentMeta: { ...empMeta },
      opponentPosition: ALL_EMPLOYEE_IDS.indexOf(this._opponentId) + 1,
      opponentTotal: ALL_EMPLOYEE_IDS.length,
      presetId: this._presetId,
      presetLabel: preset.label,
      callLearningEnabled: this._callLearningEnabled,
      inputMode: this._inputMode,
      clarity: { ...this._lastClarity },
      metrics: {
        rollingDps: this.getRollingDps(),
        peakHit: this._peakHit,
        comboCount: this._comboCount,
        totalDamage: this._totalPracticeDamage,
        movesUsedCount: this._movesUsed.size,
        movesLandedCount: this._movesLanded.size,
        movesTotal: PRACTICE_MOVE_CATALOG.length,
        drillsCompletedCount: drills.filter((d) => d.completed).length,
        drillsTotal: drills.length,
      },
      moves,
      drills,
    };
  }
}

export function createPracticeLab(opts = {}) {
  return new PracticeLabEngine(opts);
}

export default PracticeLabEngine;
