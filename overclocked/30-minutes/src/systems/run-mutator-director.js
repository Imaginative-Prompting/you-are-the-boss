/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/systems/run-mutator-director.js — Live Run 1–10+ Mutator, Secret & Easter-Egg Director
 *
 * Owner: Session 10 (@research — Replayability, Run 1-10+, Secrets & Call-Learning)
 * PURE HEADLESS ES2022 MODULE: ZERO Three.js, ZERO DOM/window/document imports.
 * Runs identically in browser (1920x1080) and headless Node 24 balance/QA sims!
 *
 * Brings EVERY Run 1–10+ twist & interactive Penthouse Easter egg to life in real time:
 *  - Run 2+: Acting CEO Usurper grudge aura + "Hostile Takeover Reversed" payoff
 *  - Run 4/5+: Interruptible WorkLink "Screen-Share Coaching" tactical slide (smash/heavy to disconnect!)
 *  - Run 7 (or Directive): Thermal Throttle Crisis — 3 live floor Overvolt Conduits (chain-stun vs Heat vent!)
 *  - Run 8: Prototype Severance Shield Drone orbiting employees + 65% HP Early Overclock + Rev-1.0 Sprinklers
 *  - Run 9: Hostile Board Takeover career-counter familiarity seeding into WorkLinkLearning
 *  - Run 10+ & Kyle: Live Any% Layoff% Speedrun Split Timer + Run-10 Mid-Run Smoke-Test "Verified Fix" boon
 *  - All Runs (Run 1+): Dynamic behavioral triggers for Secret A (Quinn Hale) & Secret B (Hank),
 *    collectible Spare Leather Jacket pickups from shattered Jacket Vault, and hidden QA Dev-Kit console!
 */

import { EVENTS } from '../contracts/events.js';

/** Normalize hyphenated or uppercase IDs defensively to canonical snake_case. */
export function normalizeId(id) {
  if (id == null) return '';
  return String(id).trim().toLowerCase().replace(/-/g, '_');
}

export const RUN_EVENTS = Object.freeze({
  1:  { id: 'first_all_hands',         title: 'The Original Call',                   badge: 'RUN 1 · ALL-HANDS',      summary: 'Standard 10-employee gauntlet. Behavioral secrets active.' },
  2:  { id: 'acting_ceo_vod_review',   title: 'All-Hands VOD Review & Acting CEO',   badge: 'RUN 2 · ACTING CEO',     summary: 'Your conqueror wears your spare jacket as Acting CEO; VOD scouting active.' },
  3:  { id: 'compliance_audit',        title: 'Unscheduled Compliance Audit',        badge: 'RUN 3 · LEGAL AUDIT',    summary: 'Secret A (Quinn Hale) hijacks the elevator with Red-Tape Chains.' },
  4:  { id: 'q2_reorg_loadouts',       title: 'Q2 Re-Org Loadouts',                  badge: 'RUN 4 · Q2 RE-ORG',      summary: 'Shuffled mid-ladder, Alt Build kits & live WorkLink Screen-Share Coaching.' },
  5:  { id: 'board_emergency_session', title: 'Board Emergency Session',             badge: 'RUN 5 · BOARD ALERT',    summary: 'Veteran Alt Builds, rapid call intel & Screen-Share Coaching.' },
  6:  { id: 'facilities_lockdown',     title: 'Facilities Lockdown',                 badge: 'RUN 6 · BUILDING OPS',   summary: 'Secret B (Hank, 18 yrs) breaches with Rotary Floor Buffer & 480V Shield.' },
  7:  { id: 'thermal_throttle_crisis', title: 'Thermal Throttle Crisis',             badge: 'RUN 7 · BROWNOUT',       summary: 'Emergency green lighting & 3 surging Overvolt Conduits on the floor.' },
  8:  { id: 'founders_rev1_prototype', title: "Founder's Rev-1.0 Prototype",         badge: 'RUN 8 · REV-1.0',        summary: 'Severance Shield Drones, 65% Early Overclock & Awakened Maren.' },
  9:  { id: 'hostile_board_takeover',  title: 'Hostile Board Takeover',              badge: 'RUN 9 · LEAKED TAPE',    summary: 'Veterans counter-spec against your career #1 most-used attack.' },
  10: { id: 'qa_ticket_0001',          title: 'TICKET #0001: "Let Me Lay Him Off"',  badge: 'RUN 10 · QA SPEEDRUN',   summary: 'Kyle (QA) joins live with an Any% split timer — mid-run & final duel!' },
});

const SCREEN_SHARE_SLIDES = Object.freeze([
  { speaker: 'Priya (DevOps)',  title: 'SLIDE 1/4: CHAIR TURN RADIUS',      tip: 'Flank left during heavy windup — swivel lag is 0.4s!' },
  { speaker: 'Sora (ML)',       title: 'SLIDE 2/4: POST-SWING RECOVERY',    tip: 'Punish right after the caster brake squeaks.' },
  { speaker: 'Darius (Sec)',    title: 'SLIDE 3/4: GRAB TELEGRAPH',         tip: 'Zero-trust posture: sidestep the red lunge glint!' },
  { speaker: 'Toby (PM)',       title: 'Q3 ACTION ITEM: STAMINA BUDGET',    tip: 'Keep 25% stamina in reserve — do NOT panic-roll.' },
  { speaker: 'Gideon (Arch)',   title: 'POST-MORTEM: ESPRESSO TIMING',      tip: 'Only sip behind cover or during boss recovery.' },
  { speaker: 'Elena (Gfx)',     title: 'FRAME DATA: PHASE 2 WINGS',         tip: 'Ignore the 3 translucent phantom slashes — roll the solid one!' },
]);

const CONDUIT_COORDS = Object.freeze([
  { id: 'conduit_n',  x: 0.0,   z: -8.5 },
  { id: 'conduit_se', x: 7.36,  z: 4.25 },
  { id: 'conduit_sw', x: -7.36, z: 4.25 },
]);

const QA_DEVKIT_POS = Object.freeze({ x: 13.2, z: 11.4, radius: 1.45 });

const JACKET_SPAWN_OFFSETS = Object.freeze([
  { x: -3.2, z: -13.5 },
  { x: 0.4,  z: -14.2 },
  { x: 3.4,  z: -13.3 },
]);

const KYLE_PB_SPLITS = Object.freeze([
  { id: 'no_hit_break', label: 'No-Hit Broken',       pbSec: 12.0 },
  { id: 'chair_breach', label: 'Any% Phase-2 Skip',   pbSec: 26.0 },
  { id: 'helmet_pop',   label: 'VTX-9090 Box Pop',    pbSec: 48.0 },
  { id: 'layoff_clear', label: 'Layoff% Finish',      pbSec: 72.0 },
]);

function distXZ(ax, az, bx, bz) {
  const dx = ax - bx;
  const dz = az - bz;
  return Math.hypot(dx, dz);
}

/**
 * Live Run 1–10+ Mutator, Secret-Encounter & Arena Easter-Egg Director.
 */
export class RunMutatorDirector {
  /**
   * @param {Object} [opts]
   * @param {import('../contracts/events.js').EventBus | null} [opts.eventBus]
   * @param {Object | null} [opts.progression]
   * @param {Object | null} [opts.worklinkLearning]
   */
  constructor(opts = {}) {
    this.eventBus = opts.eventBus || null;
    this.progression = opts.progression || null;
    this.worklinkLearning = opts.worklinkLearning || null;

    this._unsubs = [];
    this.resetRun({ runNumber: 1 });
    this._bindEvents();
  }

  /** Cleanly unbind all event listeners. */
  dispose() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* noop */ }
    }
    this._unsubs.length = 0;
  }

  destroy() {
    this.dispose();
  }

  /**
   * Initialize state for a new Campaign or Practice run.
   * @param {Object} config
   */
  resetRun(config = {}) {
    const runNum = Math.max(1, Number(config.runNumber ?? 1));
    const clampedEventKey = runNum >= 10 ? 10 : runNum;
    const baseEvent = RUN_EVENTS[clampedEventKey] || RUN_EVENTS[1];

    this.runNumber = runNum;
    this.isPractice = Boolean(config.isPractice);
    this.runEvent = runNum > 10
      ? {
          id: 'new_fiscal_quarter',
          title: `Q${runNum - 6} Earnings: Director Mode`,
          badge: `RUN ${runNum} · DIRECTOR`,
          summary: 'Dynamic remix of unlocked twists, Usurper grudge & Board Directives.',
        }
      : { ...baseEvent };

    this.boardDirectives = {
      allInnerVeterans: Boolean(config.boardDirectives?.allInnerVeterans),
      thermalCrisisAlways: Boolean(config.boardDirectives?.thermalCrisisAlways),
      secretGauntletRush: Boolean(config.boardDirectives?.secretGauntletRush),
    };

    this.usurperId = normalizeId(config.usurperId || '');
    this.topSpammedMoveLastRun = normalizeId(config.topSpammedMoveLastRun || '');
    this.careerFavoriteAttackId = normalizeId(
      config.careerFavoriteAttackId || config.favoriteCounterAttackId || ''
    );
    this.vodFamiliaritySeeds = (config.vodFamiliaritySeeds && typeof config.vodFamiliaritySeeds === 'object')
      ? { ...config.vodFamiliaritySeeds }
      : {};
    this.priorVictories = Math.max(0, Number(config.victories ?? 0));
    this.baseOverclockThreshold = Number(config.overclockThresholdRatio ?? 0.50);
    this.dynamicSecretRules = {
      auditorGrabsLanded: Number(config.dynamicSecretRules?.auditorGrabsLanded ?? 3),
      auditorGrabAttempts: Number(config.dynamicSecretRules?.auditorGrabAttempts ?? 4),
      hankWreckRatio: Number(config.dynamicSecretRules?.hankWreckRatio ?? 0.55),
      hankMajorFixtures: Number(config.dynamicSecretRules?.hankMajorFixtures ?? 3),
    };
    if (config.runEventTitle) this.runEvent.title = config.runEventTitle;
    if (config.runEventSummary) this.runEvent.summary = config.runEventSummary;

    // Active mutator flags computed deterministically from runNumber + directives
    this.activeMutators = new Set(Array.isArray(config.activeMutators) ? config.activeMutators : []);
    if (runNum >= 2 && this.usurperId) this.activeMutators.add('acting_ceo_usurper');
    if (runNum === 2 && this.topSpammedMoveLastRun) this.activeMutators.add('vod_review_seed');
    if (runNum >= 4) this.activeMutators.add('screenshare_coaching');
    if (runNum === 7 || this.boardDirectives.thermalCrisisAlways || (runNum >= 11 && runNum % 3 === 1)) {
      this.activeMutators.add('thermal_crisis_vents');
    }
    if (runNum === 8 || (runNum >= 11 && runNum % 3 === 2)) {
      this.activeMutators.add('severance_shield_drone');
      this.activeMutators.add('early_overclock_65');
      this.activeMutators.add('maren_rev1_awakened');
    }
    if (runNum >= 9 && this.careerFavoriteAttackId) {
      this.activeMutators.add('career_counter_loadout');
    }
    if (runNum >= 10) {
      this.activeMutators.add('qa_tile_watching');
    }

    // Run-wide counters (for dynamic secret triggers & achievements)
    this.runTime = 0;
    this.fightIndex = 0;
    this.currentEmployeeId = '';
    this.grabsLanded = 0;
    this.grabAttempts = 0;
    this.destructionRatio = 0;
    this.majorFixturesDestroyed = new Set();
    this.triggeredSecretsThisRun = new Set();
    this.queuedSecrets = [];
    this.verifiedFixBuff = false; // Granted if Boss beats Kyle's Run-10 Smoke Test!
    this.screenSharesInterrupted = 0;
    this.conduitChainStuns = 0;
    this.shieldDronesShattered = 0;
    this.jacketsSwapped = 0;

    // Interactive Arena Secrets (live on EVERY run, Run 1-10+!)
    this.jacketVaultSmashed = false;
    this.jacketPickups = []; // [{ id, x, z, collected, bobPhase }]
    this.qaDevKit = {
      id: 'easter_egg_qa_devkit',
      x: QA_DEVKIT_POS.x,
      z: QA_DEVKIT_POS.z,
      radius: QA_DEVKIT_POS.radius,
      hp: 55,
      maxHp: 55,
      destroyed: false,
    };

    // Per-fight live mutator entities
    this._resetFightEntities();

    // Seed cross-run VOD / Career familiarity into WorkLinkLearning if provided
    this._seedCrossRunLearning();

    // Recent notifications for UI toast layer (drained or inspected)
    this.activeBanner = {
      title: this.runEvent.badge,
      subtitle: this.runEvent.title,
      detail: this.runEvent.summary,
      accent: runNum >= 10 ? '#ffd700' : '#00ff88',
      ttl: 5.0,
    };
    this.toasts = [];
  }

  _resetFightEntities() {
    this.fightTime = 0;
    this.usurperActive = false;
    this.jacketSwappedThisFight = false;

    // Screen-share coaching state (Run 4+)
    this.screenShare = {
      active: false,
      slideIndex: 0,
      slide: null,
      remainingSec: 0,
      cooldownSec: 11.0,
      disconnectedFlashSec: 0,
      perceptionBonusSec: 0,
    };

    // Thermal Throttle Crisis conduits (Run 7 / Directive)
    this.conduitsEnabled = false;
    this.conduits = CONDUIT_COORDS.map((c, idx) => ({
      id: c.id,
      x: c.x,
      z: c.z,
      radius: 2.8,
      state: 'IDLE',           // 'IDLE' | 'CHARGING' | 'SURGING' | 'SABOTAGED'
      timer: idx * 3.8,        // Staggered phase offset so 1 conduit heats up at a time!
      stunCooldown: 0,
      pulse: 0,
    }));

    // Prototype Severance Shield Drone (Run 8)
    this.shieldDrone = {
      enabled: false,
      intact: false,
      orbitAngle: 0,
      orbitRadius: 1.65,
      x: 0,
      z: 0,
      y: 1.55,
      respawnTimer: 0,
      fireTimer: 5.5,
      shatterFlashSec: 0,
    };

    // Maren Rev-1.0 Prototype Sprinklers (Run 8/9 Phase 2)
    this.sprinklers = {
      enabled: false,
      active: false,
      slickRings: [],          // [{ x, z, radius, ttl }]
      spawnTimer: 6.0,
    };

    // Kyle Live Any% Speedrun Splits (Run 10 / Secret C — synced 1:1 with @64 emp-13-kyle.js!)
    this.speedrun = {
      active: false,
      mode: 'true_final',      // 'smoke_test' | 'true_final'
      elapsedSec: 0,
      finished: false,
      noHitStreak: true,
      bowStatus: 'pending',    // 'pending' | 'bowing' | 'honored' | 'disrespected'
      splitStatus: 'gold',     // 'gold' | 'red'
      splitTimeLabel: '0:00.00',
      boxKnockedOff: false,
      offScriptGlitch: false,
      rgbOverdrive: false,
      marathonMode: false,
      splits: KYLE_PB_SPLITS.map((s) => ({
        id: s.id,
        label: s.label,
        pbSec: s.pbSec,
        actualSec: null,
        deltaSec: null,
        isGold: false,
      })),
    };

    // Effective Phase 2 HP threshold for this fight (0.50 standard; 0.65 on Run 8 clashes)
    this.effectivePhase2Threshold = 0.50;
  }

  _seedCrossRunLearning() {
    if (!this.worklinkLearning) return;
    // Ingest explicit RunPlan vodFamiliaritySeeds from @17 progression.buildRunPlan()
    if (this.vodFamiliaritySeeds) {
      for (const [rawId, fam] of Object.entries(this.vodFamiliaritySeeds)) {
        const cleanId = normalizeId(rawId);
        if (cleanId && Number(fam) > 0) {
          this._applyLearningSeed(cleanId, Number(fam), 'RunPlan VOD scouting');
        }
      }
    }
    if (this.activeMutators.has('vod_review_seed') && this.topSpammedMoveLastRun) {
      this._applyLearningSeed(this.topSpammedMoveLastRun, 0.35, 'VOD review from last run');
    }
    if (this.activeMutators.has('career_counter_loadout') && this.careerFavoriteAttackId) {
      this._applyLearningSeed(this.careerFavoriteAttackId, 0.75, '8 quarters of leaked keynote tape');
    }
  }

  _applyLearningSeed(attackId, familiarity, sourceLabel) {
    const wl = this.worklinkLearning;
    if (!wl || !attackId) return;
    if (typeof wl.seedFamiliarity === 'function') {
      wl.seedFamiliarity(attackId, familiarity, sourceLabel);
    } else if (wl.attacks instanceof Map) {
      const existing = wl.attacks.get(attackId) || {
        attackId,
        attackName: attackId,
        count: 0,
        recentTimes: [],
        avgRelease: 0.55,
        releaseVariance: 0.04,
        familiarity: 0,
      };
      existing.count = Math.max(existing.count, Math.ceil(familiarity * 5));
      existing.familiarity = Math.max(existing.familiarity || 0, familiarity);
      wl.attacks.set(attackId, existing);
      if (wl.seenCount) wl.seenCount[attackId] = existing.count;
    }
  }

  /**
   * Call whenever a new employee steps off the elevator to begin a fight.
   * @param {Object} empInfo - { id, order/index, name, role, mode }
   */
  startFight(empInfo = {}) {
    this._resetFightEntities();
    this.fightIndex += 1;
    const empId = normalizeId(empInfo.id || '');
    const order = Number(empInfo.order ?? empInfo.index ?? this.fightIndex);
    this.currentEmployeeId = empId;

    // 1. Acting CEO Usurper check (Run 2+)
    if (this.activeMutators.has('acting_ceo_usurper') && this.usurperId && empId === this.usurperId) {
      this.usurperActive = true;
      this._pushToast('ACTING CEO GRUDGE MATCH', `${empInfo.name || 'Your Usurper'} is wearing your spare leather jacket!`, '#ffd700');
      this._emitChat(empId, empInfo.name || 'Acting CEO', 'ACTING CEO',
        'I already reorganized your desk, Jett. Keep the chair warm? No thanks.', 'usurper');
    }

    // 2. Thermal Throttle Crisis conduits (Run 7 / Directive, Fights #3-#8 or always on Directive)
    if (
      this.activeMutators.has('thermal_crisis_vents') &&
      (this.boardDirectives.thermalCrisisAlways || (order >= 3 && order <= 8))
    ) {
      this.conduitsEnabled = true;
      this._pushToast('THERMAL THROTTLE CRISIS', '3 Floor Overvolt Conduits live — slam enemies into surging nodes!', '#00ffaa');
    }

    // 3. Prototype Severance Shield Drone & Early Overclock 65% (Run 8, Fights #4, #7, #10)
    if (
      this.activeMutators.has('severance_shield_drone') &&
      (order === 4 || order === 7 || order === 10 || this.boardDirectives.secretGauntletRush)
    ) {
      this.shieldDrone.enabled = true;
      this.shieldDrone.intact = true;
      this.effectivePhase2Threshold = 0.65;
      this._pushToast('THERMAL RUNAWAY CLASH', 'Severance Shield Drone active · Phase 2 unlocks early at 65% HP!', '#38f8c4');
    }

    // 4. Maren Rev-1.0 Awakened (Run 8+ vs emp_10_maren)
    if (this.activeMutators.has('maren_rev1_awakened') && empId === 'emp_10_maren') {
      this.sprinklers.enabled = true;
      this._pushToast("FOUNDER'S REV-1.0 PROTOCOL", 'Maren unlocked Wafer-Aegis & P2 Emergency Coolant Sprinklers!', '#00e5ff');
    }

    // 5. Run 9 Career Counter-Loadout announcement on veterans (#6+)
    if (this.activeMutators.has('career_counter_loadout') && order >= 6 && this.careerFavoriteAttackId) {
      this._emitChat(empId, empInfo.name || 'Senior Staff', empInfo.role || 'Veteran',
        `We reviewed eight quarters of keynote tape — we know you open with ${this.careerFavoriteAttackId.replace(/_/g, ' ')}.`,
        'learning');
    }

    // 6. Kyle from QA Live Speedrun Splits (emp_13_kyle)
    if (empId === 'emp_13_kyle') {
      this.speedrun.active = true;
      this.speedrun.mode = empInfo.mode === 'smoke_test' ? 'smoke_test' : 'true_final';
      this._pushToast(
        this.speedrun.mode === 'smoke_test' ? 'QA SMOKE TEST — REPRO #10' : 'TICKET #0001: WONTFIX',
        'Kyle (QA) started a live Any% Layoff% split timer!',
        '#ffd700'
      );
    }

    // 7. Re-spawn uncollected spare jackets if Vault already broken earlier in the run
    if (this.jacketVaultSmashed && this.jacketPickups.length === 0) {
      this._spawnJacketPickups();
    }

    return this.getFightModifiers();
  }

  /**
   * Returns pure-data combat modifiers that game-engine.js / ai-brain.js / boss-controller.js can query cleanly.
   */
  getFightModifiers() {
    return {
      runNumber: this.runNumber,
      runEventId: this.runEvent.id,
      usurperActive: this.usurperActive,
      usurperFlaskBonus: this.usurperActive ? 1 : 0,
      usurperAggressionBonus: this.usurperActive ? 0.12 : 0,
      effectivePhase2Threshold: this.effectivePhase2Threshold,
      overclockGainMult: this.verifiedFixBuff ? 1.2 : 1.0,
      screenSharePerceptionBonusSec: this.screenShare.active ? this.screenShare.perceptionBonusSec : 0,
      shieldDroneIntact: this.shieldDrone.enabled && this.shieldDrone.intact,
      conduitsEnabled: this.conduitsEnabled,
      lightingMode: this.conduitsEnabled ? 'emergency_emerald' : 'standard',
      speedrunActive: this.speedrun.active,
      queuedSecrets: [...this.queuedSecrets],
    };
  }

  /**
   * Fixed-timestep update (60 Hz). Mutates only self state + returns actionable commands
   * so caller (game-engine.js / main.js) can apply damage/overclock/poise cleanly without tight coupling!
   *
   * @param {number} dt - Fixed timestep seconds
   * @param {Object} simState - { boss, employee, phase, activeHitboxes?, arena? }
   * @returns {Object} frameActions - { bossPoiseAdd, bossOverclockAdd, bossHeatDelta, empBonusDamage, empStaggerSec, droneBlockedHit, droneShot, slickModifier }
   */
  step(dt, simState = {}) {
    const safeDt = Math.max(0, Math.min(0.1, Number(dt || 0)));
    this.runTime += safeDt;
    this.fightTime += safeDt;

    const actions = {
      bossPoiseAdd: 0,
      bossOverclockAdd: 0,
      bossHeatDelta: 0,
      empBonusDamage: 0,
      empStaggerSec: 0,
      empPoiseDamage: 0,
      droneShot: null,
      slickFloorActive: false,
      events: [],
    };

    // Decay UI timers
    if (this.activeBanner && this.activeBanner.ttl > 0) {
      this.activeBanner.ttl = Math.max(0, this.activeBanner.ttl - safeDt);
    }
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      this.toasts[i].ttl -= safeDt;
      if (this.toasts[i].ttl <= 0) this.toasts.splice(i, 1);
    }

    const boss = simState.boss || null;
    const emp = simState.employee || null;
    const phase = Number(simState.phase ?? boss?.phase ?? 1);

    // Defensive auto-sync: if caller changed runNumber or switched to a new employee without
    // explicitly calling resetRun()/startFight(), detect and activate the fight's mutators automatically!
    const liveRunNum = Number(simState.runNumber ?? 0);
    if (liveRunNum >= 1 && liveRunNum !== this.runNumber) {
      const plan = this.progression?.buildRunPlan?.(liveRunNum, this.progression?.getSave?.()) || { runNumber: liveRunNum };
      this.resetRun(plan);
    }
    const liveEmpId = normalizeId(emp?.id || emp?.def?.id || '');
    if (liveEmpId && liveEmpId !== this.currentEmployeeId) {
      this.startFight({
        id: liveEmpId,
        order: emp?.order ?? emp?.index ?? emp?.def?.order ?? emp?.def?.index ?? (this.fightIndex + 1),
        name: emp?.name || emp?.def?.name || liveEmpId,
        role: emp?.role || emp?.title || emp?.def?.title || '',
        mode: emp?.mode || (this.runNumber === 10 && this.priorVictories === 0 && this.fightIndex < 5 ? 'smoke_test' : 'true_final'),
      });
    }

    // 1. Update Live Speedrun Split Timer (Kyle — syncs directly with @64 visualFlags when present!)
    if (this.speedrun.active && !this.speedrun.finished) {
      this.speedrun.elapsedSec += safeDt;
      const vf = emp?.visualFlags || null;
      if (vf) {
        if (typeof vf.noHitStreak === 'boolean') this.speedrun.noHitStreak = vf.noHitStreak;
        if (vf.bowing && this.speedrun.bowStatus === 'pending') this.speedrun.bowStatus = 'bowing';
        if (vf.splitStatus) this.speedrun.splitStatus = vf.splitStatus;
        if (vf.splitTimeLabel) this.speedrun.splitTimeLabel = vf.splitTimeLabel;
        if (vf.boxKnockedOff) {
          this.speedrun.boxKnockedOff = true;
          this._recordKyleSplit('helmet_pop');
        }
        this.speedrun.offScriptGlitch = Boolean(vf.offScriptGlitch);
        this.speedrun.rgbOverdrive = Boolean(vf.rgbOverdrive);
        this.speedrun.marathonMode = Boolean(vf.marathonMode);
      } else {
        const mins = Math.floor(this.speedrun.elapsedSec / 60);
        const secs = (this.speedrun.elapsedSec % 60).toFixed(2).padStart(5, '0');
        this.speedrun.splitTimeLabel = `${mins}:${secs}`;
      }
      if (phase === 2) {
        this._recordKyleSplit('chair_breach');
      }
      if (emp && emp.maxHp > 0 && emp.hp < emp.maxHp && this.speedrun.noHitStreak && !vf) {
        this.speedrun.noHitStreak = false;
        this.speedrun.splitStatus = 'red';
        this._recordKyleSplit('no_hit_break');
      }
      if (emp && emp.maxHp > 0 && emp.hp / emp.maxHp <= 0.30) {
        this.speedrun.boxKnockedOff = true;
        this._recordKyleSplit('helmet_pop');
      }
    }

    // 2. Update Screen-Share Coaching (Run 4+, Fights #2+)
    if (this.activeMutators.has('screenshare_coaching') && this.fightIndex >= 2) {
      this._stepScreenShare(safeDt, emp);
    }

    // 3. Update Thermal Throttle Crisis Overvolt Conduits (Run 7 / Directive)
    if (this.conduitsEnabled) {
      this._stepConduits(safeDt, boss, emp, actions);
    }

    // 4. Update Orbiting Prototype Severance Shield Drone (Run 8)
    if (this.shieldDrone.enabled && emp) {
      this._stepShieldDrone(safeDt, boss, emp, actions);
    }

    // 5. Update Maren Rev-1.0 Phase 2 Emergency Coolant Sprinklers (Run 8+)
    if (this.sprinklers.enabled && phase === 2) {
      this._stepSprinklers(safeDt, boss, emp, actions);
    }

    // 6. Update Interactive Spare Leather Jacket Pickups (ALL Runs!)
    if (boss && this.jacketPickups.length > 0) {
      this._stepJacketPickups(safeDt, boss, actions);
    }

    // 7. Update Hidden QA Dev-Kit Console hit check (ALL Runs!)
    if (!this.qaDevKit.destroyed && boss) {
      this._stepQaDevKit(boss, simState.activeHitboxes, actions);
    }

    // 8. Mirror live destruction ratio from simState.arena if provided
    if (simState.arena && typeof simState.arena.destructionRatio === 'number') {
      this.updateArenaDestruction(
        simState.arena.destructionRatio,
        simState.arena.propsDestroyed || []
      );
    }

    return actions;
  }

  _stepScreenShare(dt, emp) {
    const ss = this.screenShare;
    if (ss.disconnectedFlashSec > 0) {
      ss.disconnectedFlashSec = Math.max(0, ss.disconnectedFlashSec - dt);
    }
    if (ss.active) {
      ss.remainingSec -= dt;
      if (ss.remainingSec <= 0) {
        ss.active = false;
        ss.perceptionBonusSec = 0;
        ss.cooldownSec = 15.0;
      }
    } else if (emp && emp.hp > 0) {
      ss.cooldownSec -= dt;
      if (ss.cooldownSec <= 0) {
        const slide = SCREEN_SHARE_SLIDES[ss.slideIndex % SCREEN_SHARE_SLIDES.length];
        ss.slideIndex += 1;
        ss.slide = slide;
        ss.active = true;
        ss.remainingSec = 7.5;
        ss.perceptionBonusSec = 0.02; // Subtle fair human focus boost (always obeys >=135ms floor)
        this._emitChat('worklink_screenshare', slide.speaker, 'Screen Share',
          `[SHARING SCREEN] ${slide.title} — ${slide.tip}`, 'screenshare');
      }
    }
  }

  /**
   * Called when Boss lands a Heavy/Roll-Catch/Counter-Bait/Grab OR smashes a prop.
   * Disconnects an active WorkLink Screen Share for a juicy tactical payoff!
   */
  tryDisconnectScreenShare(reason = 'heavy_hit') {
    const ss = this.screenShare;
    if (!ss.active) return null;
    ss.active = false;
    ss.perceptionBonusSec = 0;
    ss.disconnectedFlashSec = 1.6;
    ss.cooldownSec = 18.0;
    this.screenSharesInterrupted += 1;

    this._pushToast('SCREEN SHARE DISCONNECTED!', `Interrupted coaching slide (${reason.replace(/_/g, ' ')})! +12% Overclock`, '#00ff88');
    this._emitChat('worklink_screenshare', ss.slide?.speaker || 'Colleague', 'WorkLink',
      'Wait—my stream froze at 144p! Who tripped over the fiber uplink?!', 'screenshare_broken');
    this._emit(EVENTS.VFX_BURST, { kind: 'screenshare_glitch', color: '#00ff88', scale: 1.2 });

    return {
      bossOverclockAdd: 12,
      empPoiseDamage: 24,
      empStaggerSec: 0.35,
    };
  }

  _stepConduits(dt, boss, emp, actions) {
    for (const c of this.conduits) {
      c.timer += dt;
      if (c.stunCooldown > 0) c.stunCooldown = Math.max(0, c.stunCooldown - dt);

      // 12s deterministic cycle: 0..6 IDLE, 6..8.5 CHARGING, 8.5..12 SURGING
      const phaseTime = c.timer % 12.0;
      if (c.state === 'SABOTAGED') {
        if (phaseTime < 0.2) c.state = 'IDLE';
        c.pulse = 0;
        continue;
      }

      if (phaseTime < 6.0) {
        c.state = 'IDLE';
        c.pulse = 0.12;
      } else if (phaseTime < 8.5) {
        c.state = 'CHARGING';
        c.pulse = (phaseTime - 6.0) / 2.5;
      } else {
        c.state = 'SURGING';
        c.pulse = 1.0;

        // If employee attacks inside an active conduit while far from boss, they sabotage it & vent Boss Heat!
        if (
          emp &&
          (emp.state === 'ATTACK_ACTIVE' || emp.state === 'attack') &&
          distXZ(emp.x, emp.z, c.x, c.z) <= c.radius
        ) {
          c.state = 'SABOTAGED';
          actions.bossHeatDelta -= 15;
          actions.bossOverclockAdd -= 10;
          actions.events.push({ type: 'conduit_sabotaged', conduitId: c.id });
          this._pushToast('CONDUIT VENTED!', 'Employee sabotaged a surging floor node (-15% Heat)!', '#ffaa33');
          this._emit(EVENTS.VFX_BURST, { kind: 'steam_vent', pos: { x: c.x, y: 0.3, z: c.z }, color: '#66ddff', scale: 1.4 });
        }
      }
    }
  }

  /**
   * Check whether an employee hit occurred inside a SURGING Overvolt Conduit!
   * Call from `emp:hit` handler or directly from combat resolution.
   */
  evaluateConduitChainStun(empPos) {
    if (!this.conduitsEnabled || !empPos) return null;
    for (const c of this.conduits) {
      if (c.state === 'SURGING' && c.stunCooldown <= 0) {
        if (distXZ(empPos.x, empPos.z, c.x, c.z) <= c.radius + 0.6) {
          c.stunCooldown = 4.0;
          this.conduitChainStuns += 1;
          this._pushToast('OVERVOLT CHAIN-STUN!', '+55 Shock Damage + 0.9s Stagger from Floor Conduit!', '#00ffaa');
          this._emit(EVENTS.VFX_BURST, {
            kind: 'overvolt_arc',
            pos: { x: c.x, y: 0.5, z: c.z },
            color: '#00ffaa',
            scale: 2.0,
          });
          this._emit(EVENTS.HITSTOP, { duration: 0.085 });
          return { bonusDamage: 55, staggerSec: 0.9, conduitId: c.id };
        }
      }
    }
    return null;
  }

  _stepShieldDrone(dt, boss, emp, actions) {
    const d = this.shieldDrone;
    if (d.shatterFlashSec > 0) d.shatterFlashSec = Math.max(0, d.shatterFlashSec - dt);

    if (d.intact) {
      d.orbitAngle += dt * 2.4;
      d.x = emp.x + Math.cos(d.orbitAngle) * d.orbitRadius;
      d.z = emp.z + Math.sin(d.orbitAngle) * d.orbitRadius;
      d.y = 1.55 + Math.sin(this.fightTime * 3.8) * 0.14;

      // Periodically fires a slow, telegraphed chip-bolt toward Boss
      d.fireTimer -= dt;
      if (d.fireTimer <= 0 && boss) {
        d.fireTimer = 7.5;
        const dx = boss.x - d.x;
        const dz = boss.z - d.z;
        const len = Math.hypot(dx, dz) || 1;
        actions.droneShot = {
          kind: 'severance_drone_bolt',
          owner: 'employee',
          pos: { x: d.x, y: d.y, z: d.z },
          vel: { x: (dx / len) * 9.5, y: 0, z: (dz / len) * 9.5 },
          radius: 0.35,
          damage: 14,
          poiseDamage: 6,
          visualTag: 'emerald_drone_bolt',
        };
        this._emit(EVENTS.PROJECTILE_SPAWN, actions.droneShot);
      }
    } else {
      d.respawnTimer -= dt;
      if (d.respawnTimer <= 0) {
        d.intact = true;
        d.fireTimer = 5.5;
        this._pushToast('DRONE REDEPLOYED', 'Prototype Severance Shield Drone back online!', '#38f8c4');
      }
    }
  }

  /**
   * Intercepts a hit against the employee if their Run-8 Shield Drone is intact.
   * Unblockable Grabs ALWAYS bypass the Shield Drone!
   * @returns {{ blocked: boolean, shattered: boolean }}
   */
  tryAbsorbHitWithDrone(hitInfo = {}) {
    const d = this.shieldDrone;
    if (!d.enabled || !d.intact) return { blocked: false, shattered: false };
    if (hitInfo.isGrab || hitInfo.unblockable) {
      return { blocked: false, shattered: false };
    }
    d.intact = false;
    d.respawnTimer = 18.0;
    d.shatterFlashSec = 0.85;
    this.shieldDronesShattered += 1;

    this._pushToast('SHIELD DRONE SHATTERED!', 'Barrier broken — follow up before 18s redeploy!', '#00ff88');
    this._emit(EVENTS.VFX_BURST, {
      kind: 'drone_shatter',
      pos: { x: d.x, y: d.y, z: d.z },
      color: '#38f8c4',
      scale: 1.5,
    });
    this._emit(EVENTS.HITSTOP, { duration: 0.06 });
    return { blocked: true, shattered: true };
  }

  _stepSprinklers(dt, boss, emp, actions) {
    const sp = this.sprinklers;
    sp.active = true;
    sp.spawnTimer -= dt;
    if (sp.spawnTimer <= 0) {
      sp.spawnTimer = 8.5;
      const angle = (this.fightTime * 1.7) % (Math.PI * 2);
      sp.slickRings.push({
        x: Math.cos(angle) * 5.2,
        z: Math.sin(angle) * 5.2,
        radius: 3.8,
        ttl: 9.0,
      });
      if (sp.slickRings.length > 3) sp.slickRings.shift();
    }
    for (let i = sp.slickRings.length - 1; i >= 0; i--) {
      sp.slickRings[i].ttl -= dt;
      if (sp.slickRings[i].ttl <= 0) {
        sp.slickRings.splice(i, 1);
      } else if (boss && distXZ(boss.x, boss.z, sp.slickRings[i].x, sp.slickRings[i].z) <= sp.slickRings[i].radius) {
        actions.slickFloorActive = true;
      }
    }
  }

  _spawnJacketPickups() {
    this.jacketVaultSmashed = true;
    this.jacketPickups = JACKET_SPAWN_OFFSETS.map((p, idx) => ({
      id: `spare_jacket_${idx + 1}`,
      x: p.x,
      z: p.z,
      radius: 1.45,
      collected: false,
      bobPhase: idx * 2.1,
    }));
    this._pushToast('JACKET VAULT SHATTERED!', '12 identical leather jackets spilled onto the floor — roll over one!', '#00ff88');
  }

  _stepJacketPickups(dt, boss, actions) {
    for (const jp of this.jacketPickups) {
      if (jp.collected) continue;
      jp.bobPhase += dt * 3.0;
      const damaged = boss.maxHp > 0 ? boss.hp < boss.maxHp * 0.90 : true;
      if (!this.jacketSwappedThisFight && damaged && distXZ(boss.x, boss.z, jp.x, jp.z) <= jp.radius + 0.85) {
        jp.collected = true;
        this.jacketSwappedThisFight = true;
        this.jacketsSwapped += 1;
        actions.bossPoiseAdd += 35;
        actions.bossOverclockAdd += 8;
        actions.events.push({ type: 'jacket_vault_swap', pickupId: jp.id });

        this._pushToast('IDENTICAL JACKET EQUIPPED!', '+35 Poise Refreshed · +8% Overclock', '#00ff88');
        this._emitChat('worklink_all', 'Chloe (UX)', 'WorkLink',
          'Did he just put on the EXACT same black leather jacket mid-fight?!', 'easter_egg');
        this._emit(EVENTS.ARENA_INTERACTIVE, {
          kind: 'jacket_vault_swap',
          zoneId: 'zone_01_exec_desk',
          pos: { x: jp.x, y: 0.6, z: jp.z },
          by: 'boss',
        });
        this._unlockAchievement('wardrobe_malfunction');
        break;
      }
    }
  }

  _stepQaDevKit(boss, activeHitboxes, actions) {
    const dk = this.qaDevKit;
    if (dk.destroyed) return;
    // Check explicit hitboxes OR boss close-range active attack proximity
    let hitDmg = 0;
    if (Array.isArray(activeHitboxes)) {
      for (const hb of activeHitboxes) {
        if (!hb || hb.owner === 'employee') continue;
        const hx = hb.x ?? hb.pos?.x ?? boss.x;
        const hz = hb.z ?? hb.pos?.z ?? boss.z;
        const hr = Number(hb.radius ?? 3.0);
        if (distXZ(hx, hz, dk.x, dk.z) <= hr + dk.radius) {
          hitDmg = Math.max(hitDmg, Number(hb.damage ?? 40));
        }
      }
    } else if (boss.state === 'ACTIVE' && distXZ(boss.x, boss.z, dk.x, dk.z) <= 4.8) {
      hitDmg = 60;
    }

    if (hitDmg > 0) {
      dk.hp -= hitDmg;
      if (dk.hp <= 0) {
        this.triggerQaDevKitEasterEgg(actions);
      }
    }
  }

  /** Trigger hidden QA Dev-Kit console destruction -> summons Kyle (Secret C)! */
  triggerQaDevKitEasterEgg(actions = null) {
    if (this.qaDevKit.destroyed) return false;
    this.qaDevKit.destroyed = true;
    this.qaDevKit.hp = 0;
    this._queueSecret('emp_13_kyle', 'qa_devkit_easter_egg');
    this._pushToast('TICKET-0001 REOPENED!', 'You smashed the QA Dev-Kit — Kyle (Box-Head Speedrunner) joined the call!', '#ffd700');
    this._emitChat('emp_13_kyle', 'Kyle (QA)', 'Night-Shift QA',
      'Whoa hey, that dev-kit was running my overnight repro suite. Coming right up.', 'secret');
    this._emit(EVENTS.ARENA_INTERACTIVE, {
      kind: 'qa_devkit',
      zoneId: 'zone_07_destruction_state',
      pos: { x: this.qaDevKit.x, y: 0.6, z: this.qaDevKit.z },
      by: 'boss',
    });
    if (actions) actions.events.push({ type: 'qa_devkit_destroyed' });
    return true;
  }

  /** Track arena destruction ratio + major fixture breaks -> Secret B (Hank) + Achievement! */
  updateArenaDestruction(ratio, propsDestroyed = []) {
    this.destructionRatio = Math.max(this.destructionRatio, Math.min(1, Number(ratio || 0)));
    const majorSet = new Set(['exec_desk', 'gpu_oven', 'jacket_vault', 'boardroom_table', 'wafer_chandelier']);
    for (const rawId of propsDestroyed) {
      const pid = normalizeId(rawId);
      if (majorSet.has(pid)) this.majorFixturesDestroyed.add(pid);
      if (pid === 'jacket_vault' && !this.jacketVaultSmashed) {
        this._spawnJacketPickups();
      }
      if (pid === 'easter_egg_qa_devkit' || pid === 'qa_devkit') {
        this.triggerQaDevKitEasterEgg();
      }
    }

    if (
      !this.triggeredSecretsThisRun.has('emp_12_hank') &&
      (this.destructionRatio >= this.dynamicSecretRules.hankWreckRatio ||
        this.majorFixturesDestroyed.size >= this.dynamicSecretRules.hankMajorFixtures)
    ) {
      this._queueSecret('emp_12_hank', 'room_destruction_threshold');
      this._pushToast('FACILITIES LOCKDOWN!', 'Hank (Building Ops, 18 yrs) cut elevator power — service breach incoming!', '#ffaa33');
      this._emitChat('emp_12_hank', 'Hank', 'Building Ops',
        'That terrazzo floor cost more than your keynote jacket vault. Stay right there.', 'secret');
    }

    if (this.destructionRatio >= 0.80) {
      this._unlockAchievement('property_damage_exceeds_severance');
    }
  }

  /** Track grab attempts/landings -> Secret A (Quinn Hale)! */
  recordGrabEvent(landed = false) {
    this.grabAttempts += 1;
    if (landed) this.grabsLanded += 1;
    if (
      !this.triggeredSecretsThisRun.has('emp_11_auditor') &&
      (this.grabsLanded >= this.dynamicSecretRules.auditorGrabsLanded ||
        this.grabAttempts >= this.dynamicSecretRules.auditorGrabAttempts)
    ) {
      this._queueSecret('emp_11_auditor', 'grab_spam_threshold');
      this._pushToast('UNSCHEDULED COMPLIANCE AUDIT!', 'Quinn Hale (Legal/Audit) hijacked the elevator!', '#ff5566');
      this._emitChat('emp_11_auditor', 'Quinn Hale', 'Compliance Auditor',
        'Legal flagged excessive physical offboarding on this call. Initiating Section 4B audit.', 'secret');
    }
  }

  _queueSecret(empId, reason) {
    const id = normalizeId(empId);
    if (!id || this.triggeredSecretsThisRun.has(id)) return;
    this.triggeredSecretsThisRun.add(id);
    if (!this.queuedSecrets.includes(id)) {
      this.queuedSecrets.push(id);
    }
    this._emit(EVENTS.SECRET_TRIGGERED, {
      secretId: id,
      employeeId: id,
      reason,
      runNumber: this.runNumber,
    });
    if (this.progression && typeof this.progression.queueSecret === 'function') {
      try { this.progression.queueSecret(id, reason); } catch { /* noop */ }
    }
  }

  /** Pop next dynamically queued secret challenger for elevator arrival, or null. */
  consumeNextQueuedSecret() {
    return this.queuedSecrets.shift() || null;
  }

  _recordKyleSplit(splitId) {
    const split = this.speedrun.splits.find((s) => s.id === splitId);
    if (!split || split.actualSec !== null) return;
    split.actualSec = Number(this.speedrun.elapsedSec.toFixed(2));
    split.deltaSec = Number((split.actualSec - split.pbSec).toFixed(2));
    split.isGold = split.deltaSec <= 0;
  }

  _bindEvents() {
    if (!this.eventBus || typeof this.eventBus.on !== 'function') return;

    this._unsubs.push(
      this.eventBus.on(EVENTS.BOSS_ATTACK_START, (p = {}) => {
        const id = normalizeId(p.attackId);
        if (p.isGrab || id === 'p1_pink_slip_grab' || id === 'p2_reorg_grab') {
          this.recordGrabEvent(false);
        }
      }),

      this.eventBus.on(EVENTS.BOSS_GRAB_CONNECT, () => {
        this.recordGrabEvent(true);
        this.tryDisconnectScreenShare('command_grab');
      }),

      this.eventBus.on(EVENTS.EMP_HIT, (p = {}) => {
        if (p.isRollCatch || p.isCounter || Number(p.damage || 0) >= 85) {
          this.tryDisconnectScreenShare(p.isRollCatch ? 'roll_catch' : 'heavy_hit');
        }
        if (p.pos) {
          this.evaluateConduitChainStun(p.pos);
        }
      }),

      this.eventBus.on(EVENTS.PROP_DESTROYED, (p = {}) => {
        const pid = normalizeId(p.propId);
        if (pid) this.updateArenaDestruction(this.destructionRatio, [pid]);
        this.tryDisconnectScreenShare('prop_destroyed');
      }),

      this.eventBus.on(EVENTS.EMP_DEAD, (p = {}) => {
        const deadId = normalizeId(p.employeeId || this.currentEmployeeId);
        if (this.usurperActive && deadId === this.usurperId) {
          this.usurperActive = false;
          this._pushToast('HOSTILE TAKEOVER REVERSED!', 'Reclaimed your leather jacket! +25% Overclock Surge!', '#ffd700');
          this._emit('run:usurper_defeated', { employeeId: deadId, runNumber: this.runNumber });
          this._unlockAchievement('acting_ceo_evicted');
        }
        if (deadId === 'emp_13_kyle' && this.speedrun.active) {
          this._recordKyleSplit('layoff_clear');
          this.speedrun.finished = true;
          if (this.speedrun.mode === 'smoke_test') {
            this.verifiedFixBuff = true;
            this._pushToast('VERIFIED FIX!', 'Beat Kyle QA Smoke Test — +20% Overclock gain for rest of run!', '#ffd700');
          } else {
            this._unlockAchievement('box_head_dethroned');
          }
        }
      }),

      // 1:1 Kyle (@64 emp-13-kyle.js) speedrun split events
      this.eventBus.on('kyle_split_start', (p = {}) => {
        this.speedrun.active = true;
        this.speedrun.noHitStreak = p.noHitStreak !== false;
        this.speedrun.splitStatus = 'gold';
      }),

      this.eventBus.on('kyle_bow_honored', () => {
        this.speedrun.bowStatus = 'honored';
        this._pushToast('SPEEDRUNNER HONOR', 'You respected Kyle\'s bow — clean split engaged!', '#ffd700');
      }),

      this.eventBus.on('kyle_bow_disrespected', () => {
        this.speedrun.bowStatus = 'disrespected';
        this.speedrun.rgbOverdrive = true;
        this._pushToast('BOW DISRESPECTED!', 'Kyle activated RGB OVERDRIVE — dual keyboards blazing!', '#ff4466');
      }),

      this.eventBus.on('kyle_no_hit_broken', (p = {}) => {
        this.speedrun.noHitStreak = false;
        this.speedrun.splitStatus = 'red';
        if (p.splitLabel) this.speedrun.splitTimeLabel = p.splitLabel;
        this._recordKyleSplit('no_hit_break');
        this._pushToast('NO-HIT STREAK BROKEN!', `Kyle lost gold pace at ${this.speedrun.splitTimeLabel}!`, '#00ff88');
      }),

      this.eventBus.on('emp:helmet_pop', () => {
        this.speedrun.boxKnockedOff = true;
        this._recordKyleSplit('helmet_pop');
        this._pushToast('VTX-9090 BOX POPPED!', 'Kyle\'s cardboard helmet went flying — final phase!', '#ffd700');
      }),

      this.eventBus.on('employee_force_phase2', () => {
        if (this.speedrun.active) this._recordKyleSplit('chair_breach');
      }),

      this.eventBus.on('employee:state', (p = {}) => {
        if (this.speedrun.active && p?.subtype === 'force_phase2') {
          this._recordKyleSplit('chair_breach');
        }
      }),

      this.eventBus.on('worklink:feinted', () => {
        if (this.speedrun.active) this.speedrun.offScriptGlitch = true;
        this.tryDisconnectScreenShare('timing_feint');
      })
    );
  }

  _unlockAchievement(id) {
    if (this.progression && typeof this.progression.unlockAchievement === 'function') {
      try { this.progression.unlockAchievement(id); } catch { /* noop */ }
    }
    this._emit(EVENTS.ACHIEVEMENT_UNLOCKED, { id });
  }

  _pushToast(title, detail, accent = '#00ff88') {
    this.toasts.push({ title, detail, accent, ttl: 4.5 });
    if (this.toasts.length > 4) this.toasts.shift();
  }

  _emitChat(speakerId, speakerName, role, text, tag = 'mutator') {
    this._emit(EVENTS.WORKLINK_CHAT_MSG, { speakerId, speakerName, role, text, tag });
  }

  _emit(event, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(event, payload);
    }
  }

  /**
   * Compact serializable snapshot consumed by:
   * - `src/render/run-mutators-vfx.js` (3D meshes/lights)
   * - `src/ui/speedrun-mutator-hud.js` (UI widgets)
   * - `window.__QA__.runMutators` & `@100` QA tests
   */
  getSnapshot() {
    return {
      runNumber: this.runNumber,
      runEvent: this.runEvent,
      activeMutators: Array.from(this.activeMutators),
      usurperActive: this.usurperActive,
      usurperId: this.usurperId || null,
      effectivePhase2Threshold: this.effectivePhase2Threshold,
      verifiedFixBuff: this.verifiedFixBuff,
      lightingMode: this.conduitsEnabled ? 'emergency_emerald' : 'standard',
      screenShare: {
        active: this.screenShare.active,
        slide: this.screenShare.slide,
        remainingSec: Number(this.screenShare.remainingSec.toFixed(2)),
        disconnectedFlashSec: Number(this.screenShare.disconnectedFlashSec.toFixed(2)),
      },
      conduitsEnabled: this.conduitsEnabled,
      conduits: this.conduits.map((c) => ({
        id: c.id,
        x: c.x,
        z: c.z,
        radius: c.radius,
        state: c.state,
        pulse: Number(c.pulse.toFixed(3)),
      })),
      shieldDrone: {
        enabled: this.shieldDrone.enabled,
        intact: this.shieldDrone.intact,
        x: Number(this.shieldDrone.x.toFixed(3)),
        y: Number(this.shieldDrone.y.toFixed(3)),
        z: Number(this.shieldDrone.z.toFixed(3)),
        shatterFlashSec: Number(this.shieldDrone.shatterFlashSec.toFixed(2)),
      },
      sprinklers: {
        enabled: this.sprinklers.enabled,
        active: this.sprinklers.active,
        rings: this.sprinklers.slickRings.map((r) => ({ ...r })),
      },
      jacketPickups: this.jacketPickups.map((j) => ({ ...j })),
      qaDevKit: { ...this.qaDevKit },
      speedrun: {
        active: this.speedrun.active,
        mode: this.speedrun.mode,
        elapsedSec: Number(this.speedrun.elapsedSec.toFixed(2)),
        finished: this.speedrun.finished,
        noHitStreak: this.speedrun.noHitStreak,
        bowStatus: this.speedrun.bowStatus,
        splitStatus: this.speedrun.splitStatus,
        splitTimeLabel: this.speedrun.splitTimeLabel,
        boxKnockedOff: this.speedrun.boxKnockedOff,
        offScriptGlitch: this.speedrun.offScriptGlitch,
        rgbOverdrive: this.speedrun.rgbOverdrive,
        marathonMode: this.speedrun.marathonMode,
        splits: this.speedrun.splits.map((s) => ({ ...s })),
      },
      queuedSecrets: [...this.queuedSecrets],
      stats: {
        grabsLanded: this.grabsLanded,
        grabAttempts: this.grabAttempts,
        destructionRatio: Number(this.destructionRatio.toFixed(3)),
        screenSharesInterrupted: this.screenSharesInterrupted,
        conduitChainStuns: this.conduitChainStuns,
        shieldDronesShattered: this.shieldDronesShattered,
        jacketsSwapped: this.jacketsSwapped,
      },
      activeBanner: this.activeBanner && this.activeBanner.ttl > 0 ? { ...this.activeBanner } : null,
      toasts: this.toasts.map((t) => ({ ...t })),
    };
  }
}

export default RunMutatorDirector;
