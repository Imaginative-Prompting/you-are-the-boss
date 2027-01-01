/**
 * src/sim/game-engine.js
 * Pure 60Hz Headless Production Simulation Engine & Master State Machine.
 *
 * ZERO Three.js imports, ZERO unguarded browser DOM/window/localStorage access!
 * Runs identically in Desktop Browsers (driven by src/main.js) and Headless Node 24
 * (driven by notes/sim/balance-sim.mjs & QA verification suites).
 *
 * Composes ALL real production simulation subsystems:
 *  - src/contracts/index.js          (Canonical enums, WORLD, COMBAT_TUNING, EVENTS, EventBus)
 *  - src/sim/rng.js                  (Deterministic SeededRNG / createRng)
 *  - src/core/physics.js             (PhysicsWorld, swept hitboxes, separation, debris, destructibles)
 *  - src/boss/boss-controller.js     (BossController: P1 rolly chair + P2 Silicon Seraph + poise/heat/feints)
 *  - src/attacks/p1/registry.js      (All 12 real Phase 1 attacks)
 *  - src/attacks/p2/registry.js      (All 12 real Phase 2 attacks)
 *  - src/employees/ai-brain.js       (Human-like EmployeeBrain + shared WorkLinkLearning)
 *  - src/employees/roster/index.js   (All 13 employees: Devon..Maren + Secrets Quinn, Hank, Kyle)
 *  - src/arena/arena-layout.js       (Prism Penthouse bounds, anchors, triangular floor, destructibles)
 *  - src/core/progression.js         (Run 1-10+ ladder, Usurper, Secret Triggers, Practice Mode, Achievements)
 */

import {
  WORLD,
  GAME_STATE,
  BOSS_PHASE,
  BOSS_ACTION_STATE,
  EMP_ACTION_STATE,
  EVENTS,
  COMBAT_TUNING,
  FIXED_DT,
  HIT_OUTCOME,
  EventBus,
  normalizeSlotId,
} from '../contracts/index.js';
import { createRng, SeededRNG } from './rng.js';
import {
  PhysicsWorld,
  getEntityHurtbox,
  intersectHitboxVsHurtbox,
  resolveEntitySeparation,
  forwardFromYaw,
} from '../core/physics.js';
import { BossController, BOSS_STATES } from '../boss/boss-controller.js';
import { p1Registry, loadP1Attacks } from '../attacks/p1/registry.js';
import { loadP2AttackRegistry } from '../attacks/p2/registry.js';
import { EmployeeBrain, WorkLinkLearning } from '../employees/ai-brain.js';
import { loadEmployeeRoster } from '../employees/roster/index.js';
import {
  ARENA_CONSTANTS,
  INITIAL_DESTRUCTIBLES,
  createArenaSimState,
  damageDestructiblesInRadius,
  getArenaDestructionStats,
  clampToArena,
} from '../arena/arena-layout.js';
import { createProgressionManager, resolveEmployeeId } from '../core/progression.js';

const ENGINE_VERSION = '1.0.0-production-sim';
const ARENA_WALL_RADIUS = WORLD.ARENA_WALL_RADIUS || ARENA_CONSTANTS.ARENA_WALL_RADIUS || 17.6;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function normalizeAngle(a) {
  a = Number.isFinite(a) ? a - Math.PI * 2 * Math.round(a / (Math.PI * 2)) : 0;
  return a;
}

function mapBossStateToContract(rawState, phase) {
  switch (rawState) {
    case BOSS_STATES.IDLE: return BOSS_ACTION_STATE.IDLE;
    case BOSS_STATES.MOVE: return BOSS_ACTION_STATE.ROLLING;
    case BOSS_STATES.PRE_COMMIT:
    case BOSS_STATES.WINDUP:
    case BOSS_STATES.WINDUP_HOLD: return BOSS_ACTION_STATE.WINDUP;
    case BOSS_STATES.ACTIVE: return BOSS_ACTION_STATE.ACTIVE;
    case BOSS_STATES.RECOVERY:
    case BOSS_STATES.THERMAL_THROTTLE: return BOSS_ACTION_STATE.RECOVERY;
    case BOSS_STATES.GRAB_HOLD: return BOSS_ACTION_STATE.GRAB_HOLD;
    case BOSS_STATES.FEINT: return BOSS_ACTION_STATE.FEINT_SWIVEL;
    case BOSS_STATES.STAGGERED: return BOSS_ACTION_STATE.STAGGERED;
    case BOSS_STATES.PHASE_SHIFT: return BOSS_ACTION_STATE.TRANSFORMING;
    case BOSS_STATES.DEAD: return BOSS_ACTION_STATE.DEAD;
    default: return phase === 2 ? BOSS_ACTION_STATE.IDLE : BOSS_ACTION_STATE.IDLE;
  }
}

function extractNumericDamage(atk) {
  if (!atk) return 90;
  if (typeof atk.damage === 'number' && atk.damage > 0) return atk.damage;
  if (atk.damage && typeof atk.damage === 'object') {
    const vals = Object.values(atk.damage).filter((v) => typeof v === 'number' && v > 0);
    if (vals.length) return vals[0];
  }
  if (Array.isArray(atk.hitboxes) && atk.hitboxes.length > 0) {
    const d = Number(atk.hitboxes[0].damage);
    if (d > 0) return d;
  }
  if (atk.combat?.damage > 0) return atk.combat.damage;
  if (atk.tuning?.damage > 0) return atk.tuning.damage;
  if (atk.isGrab) return 135;
  if (atk.isUltimate || atk.category === 'ultimate') return 155;
  if (atk.category === 'barrage') return 55;
  return 95;
}

function testBossHitAgainstEmployee(hb, empState) {
  const empHurtbox = getEntityHurtbox({
    pos: { x: empState.x, y: empState.y || 0, z: empState.z },
    radius: empState.radius || WORLD.EMPLOYEE_RADIUS || 0.5,
    height: WORLD.EMPLOYEE_HEIGHT || 1.75,
  });

  const rawShape = String(hb.shape || 'circle').toLowerCase();
  let physShape = 'sphere';
  if (rawShape === 'circle' || rawShape === 'cylinder') physShape = 'cylinder';
  else if (rawShape === 'cone' || rawShape === 'arc') physShape = 'arc';
  else if (rawShape === 'ring') physShape = 'ring';
  else if (rawShape === 'line' || rawShape === 'beam' || rawShape === 'ray') physShape = 'beam';
  else if (rawShape === 'box' || rawShape === 'obb') physShape = 'obb';
  else if (rawShape === 'sphere' || rawShape === 'capsule') physShape = rawShape;

  const fwd = forwardFromYaw(hb.yaw ?? 0);
  const physHb = {
    shape: physShape,
    x: hb.x ?? hb.origin?.x ?? 0,
    y: hb.y ?? 0.9,
    z: hb.z ?? hb.origin?.z ?? 0,
    radius: hb.radius ?? hb.outerRadius ?? 3.0,
    innerRadius: hb.innerRadius ?? 0,
    outerRadius: hb.outerRadius ?? hb.radius ?? 4.0,
    height: hb.height ?? 2.6,
    yaw: hb.yaw ?? 0,
    halfAngle: (hb.arcRad ?? hb.angle ?? Math.PI * 0.85) * 0.5,
    range: hb.range ?? hb.length ?? hb.radius ?? 5.0,
    length: hb.length ?? hb.range ?? 14.0,
    width: hb.width ?? 2.2,
    hx: (hb.width ?? 2.4) * 0.5,
    hy: (hb.height ?? 2.5) * 0.5,
    hz: (hb.length ?? 4.0) * 0.5,
    dirX: fwd.x,
    dirZ: fwd.z,
  };

  try {
    const res = intersectHitboxVsHurtbox(physHb, empHurtbox, 0.15);
    return Boolean(res && res.hit);
  } catch {
    const dist = Math.hypot(empState.x - physHb.x, empState.z - physHb.z);
    return dist <= (physHb.radius || 3.5) + empHurtbox.radius;
  }
}

let _cachedSimAssets = null;

/**
 * Load all production simulation registries (P1 attacks, P2 attacks, 13-employee roster).
 * Cached across engine instances for fast headless Node runs and instant rematches.
 */
export async function loadSimAssets() {
  if (_cachedSimAssets) return _cachedSimAssets;
  const [p1LoadResult, p2Registry, rosterRegistry] = await Promise.all([
    loadP1Attacks(),
    loadP2AttackRegistry(),
    loadEmployeeRoster(),
  ]);
  _cachedSimAssets = {
    p1Registry,
    p1LoadResult,
    p2Registry,
    rosterRegistry,
  };
  return _cachedSimAssets;
}

/**
 * Pure 60Hz Headless Production Game Engine.
 */
/** Types the engine reports itself, once, with the brain's fields merged in (see _makeBrainBus). */
const ENGINE_REPORTED = new Set([
  'emp:hit',
  'emp:block',
  'emp:parry',
  'emp:dead',
  'emp:exhausted',
  'emp:heal:start',
  'emp:heal:complete',
  'emp:heal:interrupted',
  'world:projectile:spawn',
  'world:hazard:spawn',
]);

/**
 * Every blow one sees of these attacks lands now, two to three times as many as before. So each takes a smaller share,
 * and one use of the attack costs an employee about what it always did (measured in whole fights, notes/whole/percast.mjs).
 */
const BLOW_SHARE = {
  p2_frame_gen_combo: 0.45,
  p2_matrix_meteor: 0.5,
  p2_stock_skybeam: 0.5,
  p2_wafer_judgment: 0.62,
  p2_sovereign_supernova: 0.9,
};

export class GameEngine {
  /**
   * @param {{
   *   assets: { p1Registry: any, p2Registry: any, rosterRegistry: any },
   *   bus?: EventBus,
   *   progression?: any,
   *   seed?: number,
   *   runNumber?: number,
   *   practice?: boolean,
   *   practiceInvincible?: boolean,
   *   startPhase?: 1 | 2,
   *   headless?: boolean,
   *   autoAdvanceCinematics?: boolean,
   *   externalCinematicControl?: boolean
   * }} opts
   */
  constructor(opts = {}) {
    if (!opts.assets?.p1Registry || !opts.assets?.p2Registry || !opts.assets?.rosterRegistry) {
      throw new Error('[GameEngine] Requires loaded assets from loadSimAssets() or createGameEngine().');
    }

    this.assets = opts.assets;
    this.bus = opts.bus || new EventBus();
    this.seed = Number.isFinite(opts.seed) ? opts.seed : 1337;
    this.rng = createRng(this.seed);
    this.seededRng = new SeededRNG(this.seed);
    this.headless = Boolean(opts.headless);
    this.autoAdvanceCinematics = opts.autoAdvanceCinematics ?? this.headless;
    this.externalCinematicControl = Boolean(opts.externalCinematicControl);

    // Progression (@17)
    this.progression = opts.progression || createProgressionManager({ autoLoad: !this.headless });
    if (typeof this.progression.attachEventBus === 'function') {
      this.progression.attachEventBus(this.bus);
    }

    // Physics (@15) & Arena Sim (@66)
    this.physics = new PhysicsWorld({ seed: this.seed });
    if (typeof this.physics.bindEventBus === 'function') {
      this.physics.bindEventBus(this.bus);
    }
    this.arenaSim = createArenaSimState(opts.runNumber || 1);
    this.physics.loadArenaProps(INITIAL_DESTRUCTIBLES);

    // Run & State Machine State
    this.state = GAME_STATE.MENU;
    this.prevStateBeforePause = GAME_STATE.FIGHTING;
    this.simTime = 0;
    this.tickCount = 0;
    this.stateTimer = 0;
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.slowMoScale = 1.0;
    this.lastInputDevice = 'kbm';
    this.lastChat = null;

    this.runConfig = {
      mode: opts.practice ? 'PRACTICE' : 'CAMPAIGN',
      practice: Boolean(opts.practice),
      practiceInvincible: Boolean(opts.practiceInvincible ?? opts.practice),
      practiceAiLearning: true,
      startPhase: opts.startPhase === 2 ? 2 : 1,
      runNumber: Math.max(1, Number(opts.runNumber) || 1),
      seed: this.seed,
      mutators: [],
    };

    // Active Run Rosters & Live WorkLink Memory
    this.worklink = new WorkLinkLearning({ runNumber: this.runConfig.runNumber });
    this.worklinkLearner = this.worklink; // alias for main.js & HUD consumers
    this.roster = [];
    this.waveIndex = 0;
    this.defeatedIds = [];
    this.injectedSecretIds = new Set();
    this.defeatedBy = null;
    this.runStats = this._createFreshRunStats();

    // Active Combatants
    this.bossController = new BossController({
      p1Registry: this.assets.p1Registry,
      p2Registry: this.assets.p2Registry,
      rng: () => this.rng.next(),
      seenPhase2Cinema: this.headless,
      eventBus: this.bus,
      config: this.headless
        ? { phase2TransitionFirstSec: 0.45, phase2TransitionFastSec: 0.35 }
        : { phaseShiftAnnouncedByEngine: true },
    });
    this.empBrain = null;
    this.currentEmployeeDef = null;

    // Live World Entities (synced to render/VFX every frame!)
    this.activeHitboxes = [];
    this.projectiles = [];
    this.hazards = [];
    this.empProjectiles = [];
    this.empHazards = [];
    /** What the employee did since the last drawn frame; employee-deployables-vfx.js draws it and empties the list. */
    this.frameEvents = [];
    this.telegraphs = [];
    this.pluginErrors = [];

    // Internal combat trackers
    this._bossPassiveTimer = 0;
    this._lastGrabDamage = 135;
    this._nextEntitySerial = 1;
    this._castHitTracker = new Map();
    this._ovenBurstTriggered = false;
    this._activeCinematic = { playing: false, sceneId: null, canSkip: false, duration: 0, elapsed: 0 };
    this._phase2PendingCinematic = false;
    this._finisherPendingNext = false;

    // Optional browser visual/cinematic hooks attached by src/main.js
    this.onPhaseVisual = null;
    this.onEmployeeVisual = null;
    this.onRequestCinematic = null;

    // Convenience unified mirrors for src/main.js, renderer, HUD & camera!
    this.boss = this._buildBossMirror();
    this.employee = null;
  }

  _createFreshRunStats() {
    return {
      startedAtSimTime: this.simTime,
      grabsAttempted: 0,
      grabsLanded: 0,
      roomDestructionEvents: 0,
      majorFixturesDestroyed: 0,
      qaDevkitSmashed: false,
      phase2Shifts: 0,
      bossHitsLanded: 0,
      bossDamageDealt: 0,
      bossDamageTaken: 0,
      empExhaustions: 0,
      empHealsStarted: 0,
      empHealsPunished: 0,
      rollCatches: 0,
      guardBreaks: 0,
      parriesAgainstBoss: 0,
      feintsTriggered: 0,
      wavesCleared: 0,
      uniqueAttacksUsed: new Set(),
    };
  }

  // -------------------------------------------------------------------------
  // Lifecycle: Campaign, Practice, Instant Rematch, State Transitions
  // -------------------------------------------------------------------------

  /**
   * Unified entry point called by src/main.js & menus for both Campaign & Practice runs.
   */
  startRun(options = {}) {
    if (options.practice) {
      return this.startPractice({
        phase: options.startPhase ?? options.phase ?? 1,
        startPhase: options.startPhase ?? options.phase ?? 1,
        employeeId: options.opponentId ?? options.employeeId ?? options.startEmployee ?? options.emp ?? 'emp-01-devon',
        invincible: options.bossInvincible ?? options.invincible ?? true,
        aiLearning: options.aiLearning ?? true,
        seed: options.seed,
      });
    }
    const skip = Boolean(options.skipIntro || options.skipOpening);
    const keepWaveIdx = options.keepWave ? this.waveIndex : null;
    const res = this.startCampaign({
      ...options,
      startPhase: options.startPhase ?? options.phase ?? 1,
      startEmployee: options.startEmployee ?? options.opponentId ?? options.employeeId ?? options.emp ?? (keepWaveIdx != null && this.roster[keepWaveIdx] ? this.roster[keepWaveIdx].id : null),
      skipOpening: skip,
      skipEntrance: options.skipEntrance !== undefined ? Boolean(options.skipEntrance) : skip,
    });
    return res;
  }

  startCampaign(options = {}) {
    const runNum = Number.isFinite(options.runNumber)
      ? Math.max(1, options.runNumber)
      : (this.progression?.getState?.()?.runCount || 1);

    this.runConfig = {
      mode: 'CAMPAIGN',
      practice: false,
      practiceInvincible: false,
      practiceAiLearning: true,
      startPhase: (options.startPhase ?? options.phase) === 2 ? 2 : 1,
      runNumber: runNum,
      seed: Number.isFinite(options.seed) ? options.seed : this.seed,
      mutators: [],
    };

    const runPlan = this.progression?.startRun?.({
      mode: 'campaign',
      runNumber: runNum,
      runNumberOverride: runNum,
      runCountOverride: runNum,
      seed: this.runConfig.seed,
      forceSecret: options.forceSecret || null,
    }) || null;

    if (runPlan?.mutators) {
      this.runConfig.mutators = Array.isArray(runPlan.mutators) ? [...runPlan.mutators] : [];
    }

    this._resetArenaAndRunState(runNum, runPlan, options);

    const empSel = options.startEmployee ?? options.opponentId ?? options.employeeId ?? options.emp;
    if (empSel != null) {
      const idx = this._findRosterIndex(empSel);
      if (idx >= 0) this.waveIndex = idx;
      else {
        const directDef = this.assets.rosterRegistry.get(empSel);
        if (directDef) {
          this.roster.unshift(directDef);
          this.waveIndex = 0;
        }
      }
    }

    this.bus.emit(EVENTS.RUN_STARTED, {
      runNumber: this.runConfig.runNumber,
      practice: false,
      mutators: this.runConfig.mutators,
      rosterIds: this.roster.map((e) => e.id),
      runPlan,
    });

    if (options.skipOpening || options.skipIntro) {
      this._spawnWave(this.waveIndex, {
        skipEntrance: Boolean(options.skipEntrance ?? options.skipIntro),
        startPhase: this.runConfig.startPhase,
      });
    } else {
      this._enterCinematic(GAME_STATE.CINEMATIC_OPENING, 'opening', 10.5);
    }

    return this.getQATelemetry();
  }

  startPractice(options = {}) {
    const startPhase = (options.startPhase ?? options.phase) === 2 ? 2 : 1;
    const empTarget = options.employee ?? options.employeeId ?? options.opponentId ?? options.startEmployee ?? options.emp ?? 'emp-01-devon';
    const empDef = this.assets.rosterRegistry.get(empTarget) || this.assets.rosterRegistry.listMain()[0];

    this.runConfig = {
      mode: 'PRACTICE',
      practice: true,
      practiceInvincible: (options.bossInvincible ?? options.invincible) !== false,
      practiceAiLearning: options.aiLearning !== false,
      startPhase,
      runNumber: 1,
      seed: Number.isFinite(options.seed) ? options.seed : this.seed,
      mutators: [],
    };

    if (typeof this.progression?.startPractice === 'function') {
      try {
        this.progression.startPractice({
          startPhase,
          opponentId: empDef?.id || 'emp_01_devon',
          invincibleBoss: this.runConfig.practiceInvincible,
          aiLearningEnabled: this.runConfig.practiceAiLearning,
        });
      } catch (_) {}
    }

    this._resetArenaAndRunState(1, null, { practiceEmployeeId: empDef?.id });
    if (empDef) {
      this.roster = [empDef];
      this.waveIndex = 0;
    }

    this.bus.emit(EVENTS.RUN_STARTED, {
      runNumber: 1,
      practice: true,
      mutators: [],
      rosterIds: this.roster.map((e) => e.id),
    });

    this._spawnWave(0, { skipEntrance: true, startPhase });
    return this.getQATelemetry();
  }

  setInvincible(enabled) {
    const v = Boolean(enabled);
    this.runConfig.practiceInvincible = v;
    if (this.bossController) this.bossController.invincible = v;
    if (this.boss) this.boss.invincible = v;
  }

  rematch(options = {}) {
    return this.instantRematch(options);
  }

  returnToMenu() {
    this._clearCombatEntities();
    this._activeCinematic = { playing: false, sceneId: null, canSkip: false, duration: 0, elapsed: 0 };
    // The stage as on the first visit: Jett on his chair at his place, nobody up here yet
    this.bossController.resetForNewEmployee({ startPhase: BOSS_PHASE.PHASE_1, practiceInvincible: false, spawnPos: WORLD.BOSS_SPAWN });
    this.boss = this._buildBossMirror();
    this.employee = null;
    this.empBrain = null;
    this.setState(GAME_STATE.MENU);
  }

  notifyCinematicComplete(sceneId = null) {
    return this.completeCinematic(sceneId);
  }

  forcePhase2(options = {}) {
    return this.triggerPhase2(typeof options === 'string' ? { reason: options } : options);
  }

  jumpToEmployee(idOrIndex, options = {}) {
    return this.selectEmployee(idOrIndex, options);
  }

  getSnapshot() {
    return this.getWorldSnapshot();
  }

  instantRematch(options = {}) {
    if (this.runConfig.practice) {
      return this.startPractice({
        phase: this.runConfig.startPhase,
        employee: this.currentEmployeeDef?.id || this.roster[0]?.id,
        invincible: this.runConfig.practiceInvincible,
        aiLearning: this.runConfig.practiceAiLearning,
        ...options,
      });
    }
    const nextRun = this.progression?.getState?.()?.runCount || (this.runConfig.runNumber + 1);
    return this.startCampaign({
      runNumber: nextRun,
      skipOpening: true,
      skipEntrance: Boolean(options.skipEntrance),
      ...options,
    });
  }

  selectEmployee(idOrIndex, options = {}) {
    const def = this.assets.rosterRegistry.get(idOrIndex);
    if (!def) return false;
    const existingIdx = this.roster.findIndex((r) => r.id === def.id);
    if (existingIdx >= 0) {
      this.waveIndex = existingIdx;
    } else {
      this.roster.splice(this.waveIndex, 0, def);
    }
    this._spawnWave(this.waveIndex, {
      skipEntrance: options.skipEntrance !== false,
      startPhase: options.phase || this.runConfig.startPhase,
    });
    return true;
  }

  setState(nextState, meta = {}) {
    if (!nextState || this.state === nextState) return;
    const prev = this.state;
    this.state = nextState;
    this.stateTimer = 0;
    this.bus.emit(EVENTS.STATE_CHANGED, { prev, next: nextState, meta });
  }

  togglePause() {
    if (this.state === GAME_STATE.FIGHTING) {
      this.prevStateBeforePause = this.state;
      this.setState(GAME_STATE.PAUSED);
    } else if (this.state === GAME_STATE.PAUSED) {
      this.setState(this.prevStateBeforePause || GAME_STATE.FIGHTING);
    }
  }

  setPaused(paused) {
    if (paused && this.state === GAME_STATE.FIGHTING) {
      this.prevStateBeforePause = this.state;
      this.setState(GAME_STATE.PAUSED);
    } else if (!paused && this.state === GAME_STATE.PAUSED) {
      this.setState(this.prevStateBeforePause || GAME_STATE.FIGHTING);
    }
  }

  /**
   * Called by browser CinematicSequencer (@82) or player skip input when a directed scene finishes.
   */
  completeCinematic(sceneId = null) {
    const activeId = sceneId || this._activeCinematic.sceneId;
    if (activeId) {
      this.progression?.markCinematicSeen?.(activeId);
      this.bus.emit(EVENTS.CINEMATIC_END, { sceneId: activeId });
    }
    this._activeCinematic = { playing: false, sceneId: null, canSkip: false, duration: 0, elapsed: 0 };

    if (this.state === GAME_STATE.CINEMATIC_OPENING) {
      this._spawnWave(this.waveIndex, { skipEntrance: false });
    } else if (this.state === GAME_STATE.EMPLOYEE_ENTRANCE) {
      this._beginLiveFight();
    } else if (this.state === GAME_STATE.CINEMATIC_PHASE2) {
      this.completePhase2Cinematic();
    } else if (this.state === GAME_STATE.EMPLOYEE_FINISHER) {
      this._advanceAfterEmployeeDefeated();
    }
  }

  skipCinematic() {
    if (!this._activeCinematic.playing) return false;
    const sceneId = this._activeCinematic.sceneId;
    this.bus.emit(EVENTS.CINEMATIC_SKIP, { sceneId });
    this.completeCinematic(sceneId);
    return true;
  }

  completePhase2Cinematic() {
    // Asked for twice (the scene's own end and the safety net): the second time there is nothing left to do.
    if (!this._phase2PendingCinematic && this.state !== GAME_STATE.CINEMATIC_PHASE2) return;
    this._phase2PendingCinematic = false;
    this.bossController.completePhase2Transition();
    this.boss = this._buildBossMirror();
    this.bus.emit(EVENTS.BOSS_PHASE_SHIFT_COMPLETE, { boss: this.boss });
    if (this.state === GAME_STATE.CINEMATIC_PHASE2) {
      this.setState(GAME_STATE.FIGHTING, { phase: 2 });
    }
  }

  triggerPhase2(options = {}) {
    if (this.bossController.phase === 2) return false;
    if (this._phase2PendingCinematic) return false;
    const firstTime = this._wantsFullPhase2Scene() && !options.fast;
    this.bossController.forcePhase2({
      reason: options.reason || 'hp_threshold',
      fast: !firstTime,
    });
    this._beginPhase2Scene({ firstTime, reason: options.reason, forcedBy: options.forcedBy });
    return true;
  }

  /**
   * The change at half health, from the very blow that crosses it: announce it once, then the scene.
   * The boss's own transform timer only runs down in headless fights; in the browser the scene decides when it's over.
   */
  _wantsFullPhase2Scene() {
    // The whole scene the first time, or every time if the setting says so
    return this.progression?.shouldPlayFullPhase2?.() ?? !this.progression?.hasSeenCinematic?.('phase2');
  }

  _beginPhase2Scene({ firstTime, reason = 'hp_threshold', forcedBy = null } = {}) {
    if (this._phase2PendingCinematic) return;
    const first = firstTime ?? this._wantsFullPhase2Scene();
    this.runStats.phase2Shifts++;
    this.worklink.recordPhase2Observed?.(this.simTime);
    this.boss = this._buildBossMirror();

    this.bus.emit(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, {
      firstTime: first,
      forcedByEmployeeId: forcedBy || this.currentEmployeeDef?.id || null,
      reason,
      boss: this.boss,
    });
    try { this.onPhaseVisual?.(2, { firstTime: first, reason }); } catch (_) {}

    if (!this.headless) {
      this._phase2PendingCinematic = true;
      // A little longer than the scenes themselves (9.25 s / 2.45 s): the scene ends it, this is only the safety net.
      this._enterCinematic(GAME_STATE.CINEMATIC_PHASE2, first ? 'phase2' : 'phase2fast', first ? 9.85 : 3.05);
    }
  }

  _enterCinematic(gameState, sceneId, durationSec) {
    const canSkip = Boolean(this.progression?.hasSeenCinematic?.(sceneId) || sceneId === 'opening' || sceneId === 'entrance');
    this._activeCinematic = {
      playing: true,
      sceneId,
      canSkip,
      duration: durationSec,
      elapsed: 0,
    };
    const payload = {
      runNumber: this.runConfig.runNumber,
      employee: this.currentEmployeeDef,
      defeatedBy: this.defeatedBy,
      boss: this.boss,
      roster: this.roster,
    };
    this.setState(gameState, { sceneId, canSkip });
    this.bus.emit(EVENTS.CINEMATIC_START, {
      sceneId,
      skippable: canSkip,
      duration: durationSec,
      payload,
    });
    try { this.onRequestCinematic?.(sceneId, payload); } catch (_) {}
  }

  _resetArenaAndRunState(runNum, runPlan, options = {}) {
    this.rng = createRng(this.runConfig.seed);
    this.seededRng = new SeededRNG(this.runConfig.seed);
    this.simTime = 0;
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.slowMoScale = 1.0;
    this.defeatedIds = [];
    this.injectedSecretIds = new Set();
    this.defeatedBy = null;
    this._ovenBurstTriggered = false;
    this.runStats = this._createFreshRunStats();

    this._clearCombatEntities();
    this.arenaSim = createArenaSimState(runNum);
    this.physics = new PhysicsWorld({ seed: this.runConfig.seed });
    if (typeof this.physics.bindEventBus === 'function') {
      this.physics.bindEventBus(this.bus);
    }
    this.physics.loadArenaProps(INITIAL_DESTRUCTIBLES);

    // One shared WorkLink call-learning memory across the entire run!
    this.worklink = new WorkLinkLearning({ runNumber: runNum });

    // Build run lineup using real roster registry + progression plan!
    const saveState = this.progression?.getState?.() || {};
    const lineup = this.assets.rosterRegistry.buildRunLineup({
      runNumber: runNum,
      runPlan,
      lastDefeatedBy: saveState.lastDefeatedBy || null,
      practiceEmployeeId: options.practiceEmployeeId || null,
    });
    this.roster = Array.isArray(lineup) && lineup.length > 0
      ? lineup
      : this.assets.rosterRegistry.listMain();
    this.waveIndex = 0;
  }

  _clearCombatEntities() {
    this.activeHitboxes.length = 0;
    this.projectiles.length = 0;
    this.hazards.length = 0;
    this.empProjectiles.length = 0;
    this.empHazards.length = 0;
    this.frameEvents.length = 0;
    this.telegraphs.length = 0;
  }

  _findRosterIndex(idOrIndex) {
    if (typeof idOrIndex === 'number' || /^\d+$/.test(String(idOrIndex))) {
      const num = Number(idOrIndex);
      const byIdx = this.roster.findIndex((e) => e.index === num);
      if (byIdx >= 0) return byIdx;
      return num >= 1 && num <= this.roster.length ? num - 1 : -1;
    }
    const norm = resolveEmployeeId(idOrIndex) || String(idOrIndex).toLowerCase();
    return this.roster.findIndex((e) => e.id === norm || e.slug === norm || e.name?.toLowerCase() === norm);
  }

  _spawnWave(waveIdx, opts = {}) {
    const def = this.roster[waveIdx];
    if (!def) {
      this._triggerRunVictory();
      return;
    }

    this.waveIndex = waveIdx;
    this.currentEmployeeDef = def;
    this._clearCombatEntities();
    this._bossPassiveTimer = 0;
    this._phase2PendingCinematic = false;
    this._finisherPendingNext = false;

    // EVERY new employee resets Boss to full HP (1,000) and Phase 1 (unless Practice P2)!
    const startPhase = opts.startPhase || (this.runConfig.practice ? this.runConfig.startPhase : BOSS_PHASE.PHASE_1);
    this.bossController.resetForNewEmployee({
      startPhase,
      practiceInvincible: this.runConfig.practice && this.runConfig.practiceInvincible,
      spawnPos: WORLD.BOSS_SPAWN,
    });
    if (startPhase === 2) {
      this.bossController.forcePhase2({ reason: 'practice_start_p2', fast: true });
      this.bossController.completePhase2Transition();
    }

    // Apply Run 1-10+ behavioral modifiers (NEVER HP bloat!)
    const runMods = this.progression?.getEmployeeRunModifiers?.(def.id, this.runConfig.runNumber) || {};
    const empBrain = new EmployeeBrain(def, {
      worklink: this.runConfig.practice && !this.runConfig.practiceAiLearning
        ? new WorkLinkLearning({ runNumber: 1, learningDisabled: true })
        : this.worklink,
      rng: () => this.rng.next(),
      runNumber: this.runConfig.runNumber,
      isActingCeo: Boolean(def.isActingCeo || runMods.isActingCeo),
      runModifiers: runMods,
      eventBus: this._makeBrainBus(),
      spawnPos: { x: WORLD.EMPLOYEE_DUEL_START.x, z: WORLD.EMPLOYEE_DUEL_START.z },
    });
    this.empBrain = empBrain;

    this.boss = this._buildBossMirror();
    this.employee = this._buildEmployeeMirror();
    this._castHitTracker.clear();

    try { this.onPhaseVisual?.(startPhase, { reset: true }); } catch (_) {}
    try { this.onEmployeeVisual?.(def, this.employee); } catch (_) {}

    this.bus.emit(EVENTS.WAVE_STARTED, {
      waveIndex: waveIdx,
      totalWaves: this.roster.length,
      employee: this.employee,
      employeeDef: def,
    });
    this.bus.emit(EVENTS.WORKLINK_TILE_STATE, {
      employeeId: def.id,
      status: 'fighting',
    });

    if (opts.skipEntrance || this.headless) {
      this._beginLiveFight();
    } else {
      this._enterCinematic(GAME_STATE.EMPLOYEE_ENTRANCE, 'entrance', 1.85);
    }
  }

  _beginLiveFight() {
    this._activeCinematic = { playing: false, sceneId: null, canSkip: false, duration: 0, elapsed: 0 };
    this.setState(GAME_STATE.FIGHTING, {
      waveIndex: this.waveIndex,
      employeeId: this.currentEmployeeDef?.id || null,
    });
  }

  // -------------------------------------------------------------------------
  // Main 60Hz Fixed-Timestep Simulation Update
  // -------------------------------------------------------------------------

  /**
   * Advance the production simulation by fixed timestep `dt` (typically 1/60s).
   * @param {number} dt
   * @param {object} [inputFrame]
   */
  step(dt = FIXED_DT, inputFrame = {}) {
    if (this._brainSaid?.size) this._flushBrainSaid();
    this.tickCount++;
    if (inputFrame?.device) this.lastInputDevice = inputFrame.device;

    // Handle Pause toggle
    if (inputFrame?.pausePressed) {
      if (this.state === GAME_STATE.FIGHTING || this.state === GAME_STATE.PAUSED) {
        this.togglePause();
        return;
      }
    }

    // Handle Cinematic states
    if (this._activeCinematic.playing && this.state !== GAME_STATE.FIGHTING) {
      this._activeCinematic.elapsed += dt;
      this.stateTimer += dt;
      if ((inputFrame?.skipCinematic || inputFrame?.skipPressed) && this._activeCinematic.canSkip) {
        this.skipCinematic();
        return;
      }
      // Auto-advance timer when headless, when browser sequencer isn't driving, OR hard safety ceiling (+2.5s) to prevent deadlocks!
      const safetyTimeout = this._activeCinematic.duration > 0 && this._activeCinematic.elapsed >= this._activeCinematic.duration + 2.5;
      if (
        safetyTimeout ||
        ((this.autoAdvanceCinematics || !this.externalCinematicControl) &&
          this._activeCinematic.duration > 0 &&
          this._activeCinematic.elapsed >= this._activeCinematic.duration)
      ) {
        this.completeCinematic(this._activeCinematic.sceneId);
      }
      return;
    }

    if (this.state !== GAME_STATE.FIGHTING) {
      this.stateTimer += dt;
      return;
    }

    // Hitstop freeze frame (impact punch!)
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Slow-motion scaling (kill finisher / Phase 2 trigger drama)
    let simDt = dt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      simDt = dt * this.slowMoScale;
      if (this.slowMoTimer <= 0) this.slowMoScale = 1.0;
    }

    this.simTime += simDt;
    this.stateTimer += simDt;

    if (!this.empBrain) {
      this.boss = this._buildBossMirror();
      return;
    }

    const eState = this.empBrain.state;
    const bossCtrl = this.bossController;
    const prevBossState = bossCtrl.state;
    const prevPhase = bossCtrl.phase;

    // Whatever brought the boss to half health: the change starts now, he never stands around waiting for it.
    if (!this.headless && prevBossState === BOSS_STATES.PHASE_SHIFT && !this._phase2PendingCinematic) {
      this._beginPhase2Scene();
      return;
    }

    // Track passive boss stalling for anti-keep-away AI pressure
    const isBossNeutral = bossCtrl.state === BOSS_STATES.IDLE || bossCtrl.state === BOSS_STATES.MOVE;
    if (isBossNeutral) this._bossPassiveTimer += simDt;
    else this._bossPassiveTimer = 0;

    // 1. Step real BossController (@19)
    const normalizedInput = this._adaptInputFrameForBoss(inputFrame);
    const bossSnap = bossCtrl.update(simDt, normalizedInput, {
      targetPos: { x: eState.x, y: eState.y || 0, z: eState.z },
      targetVel: { x: eState.vx || 0, y: 0, z: eState.vz || 0 },
      targetId: this.empBrain.def.id,
      targetState: eState.state,
      dragTarget: this._dragEmployee || (this._dragEmployee = (dx, dz) => {
        // Wind drags the employee along the floor (fan maelstrom). A roll shrugs most of it off, a grab all of it.
        const e = this.empBrain?.state;
        if (!e || e.hp <= 0 || e.isGrabbed) return;
        const k = e.isInvulnerable ? 0.22 : 1;
        const c = clampToArena(e.x + dx * k, e.z + dz * k, 0.48, ARENA_WALL_RADIUS);
        e.x = c.x;
        e.z = c.z;
      }),
    });

    // Enforce clean arena perimeter wall clamp
    const bClamp = clampToArena(bossCtrl.pos.x, bossCtrl.pos.z, bossCtrl.phase === 2 ? 1.0 : 0.85, ARENA_WALL_RADIUS);
    bossCtrl.pos.x = bClamp.x;
    bossCtrl.pos.z = bClamp.z;

    // Detect Phase 2 shift triggered internally by BossController (HP <= 50%!)
    if (prevPhase === 1 && bossCtrl.phase === 2 && !this._phase2PendingCinematic) {
      this.runStats.phase2Shifts++;
      this.worklink.recordPhase2Observed?.(this.simTime);
      const firstTime = !this.progression?.hasSeenCinematic?.('phase2');
      this.bus.emit(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, {
        firstTime,
        forcedByEmployeeId: this.empBrain.def.id,
        reason: 'hp_threshold',
        boss: this._buildBossMirror(),
      });
      try { this.onPhaseVisual?.(2, { firstTime, reason: 'hp_threshold' }); } catch (_) {}
      if (!this.headless) {
        this._phase2PendingCinematic = true;
        this._enterCinematic(GAME_STATE.CINEMATIC_PHASE2, firstTime ? 'phase2' : 'phase2fast', firstTime ? 8.5 : 2.3);
      }
    }

    // Whoever is grabbed hangs from the boss's hand until the slam; the attack says where that is.
    if (bossCtrl.state === BOSS_STATES.GRAB_HOLD && eState.isGrabbed) bossCtrl.currentAttack?.carryTarget?.(eState, bossCtrl);

    // Release command-grab victim when Boss exits GRAB_HOLD!
    if (prevBossState === BOSS_STATES.GRAB_HOLD && bossCtrl.state !== BOSS_STATES.GRAB_HOLD && eState.isGrabbed) {
      const slamDmg = this._lastGrabDamage;
      eState.y = 0;
      this.empBrain.releaseGrab(slamDmg, this.simTime);
      this.bus.emit(EVENTS.BOSS_GRAB_SLAM, {
        attackId: bossCtrl.currentAttack?.id || 'p1_pink_slip_grab',
        damage: slamDmg,
        boss: this._buildBossMirror(),
        employee: this._buildEmployeeMirror(),
      });
      this._triggerHitstop(COMBAT_TUNING.hitstopGrabSec, 0.9);
      this.bus.emit(EVENTS.CAMERA_TRAUMA, { amount: 0.72, fovKick: 4 });
    } else if (eState.isGrabbed && prevBossState !== BOSS_STATES.GRAB_HOLD && bossCtrl.state !== BOSS_STATES.GRAB_HOLD) {
      // The change at half health can cut a grab short in the very step it connects: nobody stays in a hand that isn't there.
      eState.y = 0;
      this.empBrain.releaseGrab(0, this.simTime);
    }

    // Process BossController tickEvents -> EventBus + attack materialization
    this._processBossTickEvents(bossSnap.tickEvents || []);

    // Run continuous onTick hooks on active attacks if provided
    this._tickActiveBossAttackPlugin(simDt);

    // 2. Step real EmployeeBrain (@51) using ONLY public VisibleCue worldView (ZERO input reading!)
    const watchingEmployees = this.roster
      .slice(this.waveIndex + 1)
      .filter((e) => !this.defeatedIds.includes(e.id));

    const activeTele = bossCtrl.getActiveTelegraph();
    const worldView = {
      time: this.simTime,
      arenaWallRadius: ARENA_WALL_RADIUS,
      watchingEmployees,
      hazards: this.hazards,
      projectiles: this.projectiles,
      boss: {
        x: bossCtrl.pos.x,
        y: bossCtrl.pos.y,
        z: bossCtrl.pos.z,
        vx: bossCtrl.vel.x,
        vz: bossCtrl.vel.z,
        yaw: bossCtrl.facingYaw,
        hp: bossCtrl.hp,
        maxHp: bossCtrl.maxHp,
        phase: bossCtrl.phase,
        actionState: bossCtrl.state,
        isRecovering: bossCtrl.isOpen(),
        recoveryRemaining: bossCtrl.isOpen() ? Math.max(0, bossCtrl.stateDuration - bossCtrl.stateTime) : 0,
        passiveTimer: this._bossPassiveTimer,
        activeAttack: activeTele
          ? {
              attackId: activeTele.attackId,
              id: activeTele.attackId,
              name: activeTele.name,
              phase: bossCtrl.phase,
              stage: activeTele.phase,
              elapsed: activeTele.elapsed,
              windupSec: bossCtrl.currentStepDef?.windup ?? bossCtrl.currentAttack?.windupSec ?? 0.55,
              windup: bossCtrl.currentStepDef?.windup ?? bossCtrl.currentAttack?.windupSec ?? 0.55,
              delayHeldSec: activeTele.holdDelayElapsed,
              isDelayed: activeTele.isDelayable || activeTele.isHoldingDelay,
              isGrab: Boolean(bossCtrl.currentAttack?.isGrab || activeTele.attackId?.includes('grab')),
              isUnblockable: activeTele.isUnblockable,
              isParryable: !activeTele.isUnparryable,
              isAoE: activeTele.arcRad >= Math.PI * 1.4 || activeTele.radius >= 4.2,
              dangerRadius: activeTele.radius,
              dangerLength: activeTele.range,
              category: bossCtrl.currentAttack?.category || activeTele.family || 'melee',
              comboStep: activeTele.comboStep,
            }
          : null,
      },
    };

    const empRes = this.empBrain.step(simDt, worldView, () => this.rng.next());
    this._processEmployeeEvents(empRes.events || []);

    // 3. Resolve all Combat Collisions (Hitboxes, Projectiles, Delayed Hazards)
    this._stepBossHitboxes();
    this._stepBossProjectiles(simDt);
    this._stepBossHazards();
    this._stepEmployeeAttackAndProjectiles(simDt, empRes.activeHitbox);

    // 4. Step PhysicsWorld debris & soft entity separation (@15)
    if (!eState.isInvulnerable && !eState.isGrabbed && eState.hp > 0) {
      const bRad = bossCtrl.phase === 2 ? 0.95 : 0.85;
      const bEnt = { pos: bossCtrl.pos, radius: bRad, mass: 160 };
      const eEnt = { pos: { x: eState.x, y: 0, z: eState.z }, radius: 0.48, mass: 70 };
      resolveEntitySeparation(bEnt, eEnt);
      const eClamp = clampToArena(eEnt.pos.x, eEnt.pos.z, 0.48, ARENA_WALL_RADIUS);
      eState.x = eClamp.x;
      eState.z = eClamp.z;
    }

    // Expire old telegraph descriptors
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      if (this.simTime >= this.telegraphs[i].expiresAt) {
        const removed = this.telegraphs.splice(i, 1)[0];
        this.bus.emit(EVENTS.TELEGRAPH_REMOVE, { id: removed.id });
      }
    }

    // Step rigid debris / environmental physics
    this.physics.step(simDt, { entities: [] });

    // Sync unified live mirrors
    this.boss = this._buildBossMirror();
    this.employee = this._buildEmployeeMirror();

    // 5. Check Wave Victory / Boss Defeat
    if (this.empBrain.state.hp <= 0 && !this._finisherPendingNext) {
      this._handleEmployeeDefeated();
    } else if (bossCtrl.hp <= 0 && !bossCtrl.invincible) {
      this._handleBossDefeated();
    }
  }

  _adaptInputFrameForBoss(input) {
    if (!input || typeof input !== 'object') return {};
    const adapted = {
      moveX: Number(input.moveX || 0),
      moveY: Number(input.moveY ?? 0),
      moveZ: Number(input.moveZ ?? input.moveY ?? 0),
      cameraYaw: Number.isFinite(input.cameraYaw) ? input.cameraYaw : undefined,
      worldMoveX: Number.isFinite(input.worldMoveX) ? input.worldMoveX : undefined,
      worldMoveZ: Number.isFinite(input.worldMoveZ) ? input.worldMoveZ : undefined,
      aimYaw: Number.isFinite(input.aimYaw) ? input.aimYaw : undefined,
      feint: Boolean(input.feint || input.feintPressed),
      feintPressed: Boolean(input.feintPressed || input.feint),
      attackHeld: Boolean(input.attackHeld || input.isHolding || input.isHeld),
      holdReleaseRequested: input.holdReleaseRequested,
      rawButtons: input.rawButtons,
    };

    // Pass through normalized canonical 6x2 slot trigger
    const rawSlot = input.attackSlot || input.directSlot || input.slot || input.requestedSlot || null;
    if (rawSlot) {
      const canonical = normalizeSlotId(rawSlot) || rawSlot;
      adapted.attackSlot = canonical;
      adapted.directSlot = canonical;
      adapted.slot = canonical;
      adapted.requestedSlot = canonical;
    }
    if (input.attackId) adapted.attackId = input.attackId;
    if (input.holdRatio != null) adapted.holdRatio = input.holdRatio;
    if (input.isHolding != null || input.attackHeld != null) adapted.isHolding = Boolean(input.isHolding ?? input.attackHeld);
    if (input.holdDuration != null) adapted.holdDuration = input.holdDuration;

    // Direct attackId trigger shortcut (for headless policies / QA tests)
    if (
      input.attackId &&
      (this.bossController.state === BOSS_STATES.IDLE || this.bossController.state === BOSS_STATES.MOVE)
    ) {
      this.bossController.triggerAttackBySlotOrId(input.attackId, {
        targetPos: this.empBrain ? { x: this.empBrain.state.x, y: 0, z: this.empBrain.state.z } : { x: 0, y: 0, z: 6 },
        targetId: this.empBrain?.def?.id,
      });
    }

    return adapted;
  }

  _processBossTickEvents(tickEvents) {
    const bossCtrl = this.bossController;
    for (const ev of tickEvents) {
      if (!ev || !ev.type) continue;
      if (ev.type === 'boss:plugin_error') {
        this._recordPluginError(`${ev.attackId}.${ev.hookName}: ${ev.message}`);
      } else if (ev.type === 'boss:attack_windup' || ev.type === EVENTS.BOSS_ATTACK_WINDUP) {
        const alreadyOnBus = ev.type === EVENTS.BOSS_ATTACK_WINDUP;
        this.runStats.uniqueAttacksUsed.add(ev.attackId);
        if (ev.isGrab || String(ev.attackId).includes('grab')) {
          this.runStats.grabsAttempted++;
        }
        const teleId = `tel_${this._nextEntitySerial++}`;
        const tele = {
          id: teleId,
          attackId: ev.attackId,
          shape: ev.shape || 'CIRCLE',
          pos: { x: ev.x ?? bossCtrl.pos.x, y: 0.03, z: ev.z ?? bossCtrl.pos.z },
          yaw: ev.yaw ?? bossCtrl.facingYaw,
          radius: ev.radius ?? 3.8,
          innerRadius: ev.innerRadius ?? 0,
          length: ev.range ?? 6.0,
          width: ev.width ?? 2.4,
          angle: ev.arcRad ?? Math.PI * 0.9,
          duration: ev.windupSec ?? 0.55,
          delayPulse: Boolean(ev.isDelayable),
          color: ev.isUnblockable || ev.isGrab ? '#ff2a4b' : bossCtrl.phase === 2 ? '#00f080' : '#76b900',
          owner: 'boss',
          expiresAt: this.simTime + (ev.windupSec ?? 0.55) + 0.65,
        };
        this.telegraphs.push(tele);
        // The racks mark their own spots around the employee; nothing comes down around Jett
        if (ev.attackId !== 'p1_rack_drop') this.bus.emit(EVENTS.TELEGRAPH_SPAWN, tele);
        if (!alreadyOnBus) {
          this.bus.emit(EVENTS.BOSS_ATTACK_WINDUP, {
            attackId: ev.attackId,
            slot: ev.slot,
            phase: bossCtrl.phase,
            comboStep: ev.comboStep || 0,
            windupSec: ev.windupSec ?? 0.55,
            telegraph: tele,
            boss: this._buildBossMirror(),
          });
        }
      } else if (ev.type === 'boss:attack_active' || ev.type === EVENTS.BOSS_ATTACK_ACTIVE) {
        const alreadyOnBus = ev.type === EVENTS.BOSS_ATTACK_ACTIVE;
        if (!alreadyOnBus) {
          this.bus.emit(EVENTS.BOSS_ATTACK_ACTIVE, {
            attackId: ev.attackId,
            slot: ev.slot,
            phase: bossCtrl.phase,
            comboStep: ev.comboStep || 0,
            boss: this._buildBossMirror(),
          });
        }
        const atkDef = bossCtrl.currentAttack || bossCtrl.resolveAttack(ev.attackId);
        if (atkDef) {
          this._materializeBossAttackActive(atkDef, ev);
        }
      } else if (ev.type === 'boss:attack_recovery' || ev.type === EVENTS.BOSS_ATTACK_RECOVERY) {
        if (ev.type !== EVENTS.BOSS_ATTACK_RECOVERY) {
          this.bus.emit(EVENTS.BOSS_ATTACK_RECOVERY, {
            attackId: ev.attackId,
            slot: ev.slot,
            phase: bossCtrl.phase,
            recoverySec: ev.recoverySec ?? 0.75,
            boss: this._buildBossMirror(),
          });
        }
      } else if (ev.type === 'boss:feint' || ev.type === EVENTS.BOSS_ATTACK_FEINT) {
        this.runStats.feintsTriggered++;
        if (ev.type !== EVENTS.BOSS_ATTACK_FEINT) {
          this.bus.emit(EVENTS.BOSS_ATTACK_FEINT, {
            attackId: ev.attackId,
            boss: this._buildBossMirror(),
          });
        }
      } else if (ev.type === 'boss:staggered' || ev.type === EVENTS.BOSS_STAGGERED) {
        if (ev.type !== EVENTS.BOSS_STAGGERED) {
          this.bus.emit(EVENTS.BOSS_STAGGERED, {
            duration: ev.duration ?? COMBAT_TUNING.bossStaggerDuration,
            boss: this._buildBossMirror(),
          });
        }
      }
    }
  }

  _buildPluginAttackContext(atkDef, serial) {
    const bossCtrl = this.bossController;
    const eState = this.empBrain?.state || { x: 0, y: 0, z: 6, vx: 0, vz: 0, hp: 300, maxHp: 300 };
    const fwd = forwardFromYaw(bossCtrl.facingYaw);
    const baseDamage = extractNumericDamage(atkDef) * (bossCtrl.holdDelayBonusMult || 1.0);
    const isGrab = Boolean(atkDef.isGrab || atkDef.id?.includes('grab'));
    const isUnblockable = Boolean(atkDef.isUnblockable || atkDef.unblockable || isGrab);
    const isParryable = !isUnblockable && !atkDef.unparryable && !(atkDef.category === 'barrage' || atkDef.category === 'ultimate');
    const poiseDamage = Number(atkDef.poiseDamage ?? 35);

    let emitted = false;
    const ctx = {
      boss: {
        x: bossCtrl.pos.x, y: bossCtrl.pos.y, z: bossCtrl.pos.z,
        vx: bossCtrl.vel.x, vy: bossCtrl.vel.y, vz: bossCtrl.vel.z,
        yaw: bossCtrl.facingYaw, phase: bossCtrl.phase, hp: bossCtrl.hp, maxHp: bossCtrl.maxHp,
      },
      target: {
        x: eState.x, y: eState.y || 0, z: eState.z,
        vx: eState.vx || 0, vz: eState.vz || 0, hp: eState.hp, maxHp: eState.maxHp,
      },
      elapsed: bossCtrl.stateTime,
      dt: FIXED_DT,
      comboStep: bossCtrl.comboStep || 0,
      delayHeldSec: bossCtrl.holdDelayElapsed || 0,
      rand: () => this.rng.next(),
      rng: () => this.rng.next(),
      scratch: bossCtrl.attackContext?.scratch || {},
      wasEmitted: () => emitted,

      spawnHitbox: (spec) => {
        if (!spec) return;
        emitted = true;
        const offF = Number(spec.offsetForward ?? 0);
        const offR = Number(spec.offsetRight ?? 0);
        const rx = -fwd.z;
        const rz = fwd.x;
        const x = spec.x ?? (bossCtrl.pos.x + fwd.x * offF + rx * offR);
        const z = spec.z ?? (bossCtrl.pos.z + fwd.z * offF + rz * offR);
        const delay = Math.max(0, Number(spec.hitDelaySec ?? 0));
        const dur = Math.max(0.08, Number(spec.durationSec ?? 0.22));
        const hb = {
          id: `hb_${this._nextEntitySerial++}`,
          attackId: atkDef.id,
          serial,
          shape: spec.shape || 'circle',
          x,
          y: spec.y ?? 0.9,
          z,
          yaw: spec.yaw ?? bossCtrl.facingYaw,
          radius: Number(spec.radius ?? 3.2),
          innerRadius: Number(spec.innerRadius ?? 0),
          outerRadius: Number(spec.outerRadius ?? spec.radius ?? 3.5),
          length: Number(spec.length ?? 6.0),
          width: Number(spec.width ?? 2.2),
          arcRad: Number(spec.angle ?? spec.arcRad ?? Math.PI * 0.85),
          range: Number(spec.range ?? spec.length ?? spec.radius ?? 5.0),
          damage: Number(spec.damage ?? baseDamage),
          poiseDamage: Number(spec.poiseDamage ?? spec.staminaDamage ?? poiseDamage),
          isGrab: Boolean(spec.isGrab || isGrab),
          isUnblockable: Boolean(spec.unblockable || isUnblockable),
          isParryable,
          isRanged: Boolean(atkDef.isAntiHeal || atkDef.category === 'ranged'),
          isBeam: Boolean(String(spec.shape || '').toLowerCase() === 'beam' || atkDef.id?.includes('laser') || atkDef.id?.includes('beam')),
          activateAt: this.simTime + delay,
          expiresAt: this.simTime + delay + dur,
          hitDone: false,
        };
        this.activeHitboxes.push(hb);
        return hb; // an attack whose blow travels moves this along (pink-slip grab)
      },

      spawnProjectile: (spec) => {
        if (!spec) return 'proj';
        emitted = true;
        const speed = Number(spec.speed ?? 20);
        const vx = spec.vx ?? spec.vel?.x ?? fwd.x * speed;
        const vz = spec.vz ?? spec.vel?.z ?? fwd.z * speed;
        const id = `bp_${this._nextEntitySerial++}`;
        const proj = {
          id,
          attackId: atkDef.id,
          serial,
          kind: spec.kind || atkDef.id,
          owner: 'boss',
          x: spec.x ?? spec.pos?.x ?? bossCtrl.pos.x + fwd.x * 1.1,
          y: spec.y ?? spec.pos?.y ?? 1.15,
          z: spec.z ?? spec.pos?.z ?? bossCtrl.pos.z + fwd.z * 1.1,
          vx,
          vy: 0,
          vz,
          radius: Number(spec.radius ?? 1.0),
          damage: Number(spec.damage ?? baseDamage),
          poiseDamage: Number(spec.poiseDamage ?? 28),
          isUnblockable: Boolean(spec.unblockable || isUnblockable),
          isRanged: true,
          boomerang: Boolean(spec.boomerang),
          color: spec.color || (bossCtrl.phase === 2 ? '#00f080' : '#e6b84c'),
          visualTag: spec.visualTag || atkDef.id,
          age: 0,
          lifetime: Number(spec.lifetime ?? spec.duration ?? 1.8),
          hitDone: false,
        };
        this.projectiles.push(proj);
        this.bus.emit(EVENTS.PROJECTILE_SPAWN, {
          id,
          kind: proj.kind,
          owner: 'boss',
          pos: { x: proj.x, y: proj.y, z: proj.z },
          vel: { x: proj.vx, y: 0, z: proj.vz },
          radius: proj.radius,
          visualTag: proj.visualTag,
        });
        return id;
      },

      spawnHazard: (spec) => {
        if (!spec) return 'haz';
        emitted = true;
        const detDelay = Number(spec.detonateDelay ?? spec.detonateDelaySec ?? spec.armDelaySec ?? spec.delay ?? 0.55);
        const id = `bh_${this._nextEntitySerial++}`;
        const haz = {
          id,
          owner: 'boss',
          attackId: atkDef.id,
          serial,
          kind: spec.kind || atkDef.id,
          x: spec.x ?? spec.pos?.x ?? eState.x,
          y: 0.05,
          z: spec.z ?? spec.pos?.z ?? eState.z,
          radius: Number(spec.radius ?? 2.6),
          damage: Number(spec.damage ?? spec.detonateDamage ?? baseDamage * 0.72),
          poiseDamage: Number(spec.poiseDamage ?? 32),
          isUnblockable: Boolean(spec.unblockable),
          color: spec.color || (bossCtrl.phase === 2 ? '#00f080' : '#ff5a1f'),
          visualTag: spec.visualTag || atkDef.id,
          spawnedAt: this.simTime,
          detonateAt: this.simTime + detDelay,
          expiresAt: this.simTime + detDelay + Number(spec.activeDuration ?? spec.duration ?? 0.25),
          detonated: false,
          hitDone: false,
          tick: typeof spec.tick === 'function' ? spec.tick : (typeof spec.onTick === 'function' ? spec.onTick : null),
        };
        this.hazards.push(haz);
        this.bus.emit(EVENTS.HAZARD_SPAWN, {
          id,
          kind: haz.kind,
          pos: { x: haz.x, y: haz.y, z: haz.z },
          radius: haz.radius,
          duration: detDelay + Number(spec.activeDuration ?? spec.duration ?? 0.25),
          visualTag: haz.visualTag,
        });
        return id;
      },

      spawnTelegraph: (spec) => {
        if (!spec) return 'tel';
        const id = `tel_${this._nextEntitySerial++}`;
        const dur = Number(spec.duration ?? 0.55);
        const tele = {
          id,
          attackId: atkDef.id,
          shape: spec.shape || 'CIRCLE',
          pos: spec.pos || { x: spec.x ?? eState.x, y: 0.03, z: spec.z ?? eState.z },
          yaw: spec.yaw ?? bossCtrl.facingYaw,
          radius: Number(spec.radius ?? 2.8),
          innerRadius: Number(spec.innerRadius ?? 0),
          length: Number(spec.length ?? 6.0),
          width: Number(spec.width ?? 2.0),
          angle: Number(spec.angle ?? Math.PI * 0.9),
          duration: dur,
          delayPulse: Boolean(spec.delayPulse),
          color: spec.color || '#00f080',
          owner: 'boss',
          expiresAt: this.simTime + dur + 0.1,
        };
        this.telegraphs.push(tele);
        this.bus.emit(EVENTS.TELEGRAPH_SPAWN, tele);
        return id;
      },

      emitVfx: (kind, payload = {}) => {
        this.bus.emit(EVENTS.VFX_BURST, {
          kind,
          pos: payload.pos || { x: bossCtrl.pos.x, y: 1.0, z: bossCtrl.pos.z },
          dir: payload.dir || { x: fwd.x, y: 0, z: fwd.z },
          scale: payload.scale ?? 1.0,
          color: payload.color,
          meta: payload,
        });
      },

      emitSfx: (id, payload = {}) => {
        this.bus.emit(EVENTS.SFX_TRIGGER, {
          id,
          pos: payload.pos || { x: bossCtrl.pos.x, y: 1.2, z: bossCtrl.pos.z },
          volume: payload.volume ?? 1.0,
          pitch: payload.pitch ?? 1.0,
        });
      },

      addCameraTrauma: (amount, dir = null, fovKick = 0) => {
        this.bus.emit(EVENTS.CAMERA_TRAUMA, { amount: Number(amount) || 0.3, dir, fovKick });
      },

      applyBossImpulse: (vx, vz) => {
        if (Number.isFinite(vx)) bossCtrl.vel.x += vx;
        if (Number.isFinite(vz)) bossCtrl.vel.z += vz;
      },

      blinkBossTo: (x, z, yaw = null) => {
        const cl = clampToArena(x, z, 1.0, ARENA_WALL_RADIUS);
        bossCtrl.teleportTo(cl.x, cl.z, yaw);
      },

      pullTarget: (strength, dtStep = FIXED_DT) => {
        if (!this.empBrain || this.empBrain.state.isInvulnerable) return;
        const dx = bossCtrl.pos.x - this.empBrain.state.x;
        const dz = bossCtrl.pos.z - this.empBrain.state.z;
        const d = Math.hypot(dx, dz) || 1;
        if (d > 1.8) {
          const pull = Number(strength || 6.0) * dtStep;
          this.empBrain.state.x += (dx / d) * pull;
          this.empBrain.state.z += (dz / d) * pull;
        }
      },

      wreckPropsInRadius: (x, z, radius, power = 1.0) => {
        this._wreckArenaPropsAt(x ?? bossCtrl.pos.x, z ?? bossCtrl.pos.z, radius ?? 4.5, 85 * power, power);
      },
    };
    return ctx;
  }

  _materializeBossAttackActive(atkDef, activePayload) {
    const bossCtrl = this.bossController;
    const eState = this.empBrain?.state || { x: 0, z: 6 };
    const fwd = forwardFromYaw(bossCtrl.facingYaw);
    const serial = activePayload?.serial || this._nextEntitySerial++;
    const baseDamage = extractNumericDamage(atkDef) * (bossCtrl.holdDelayBonusMult || 1.0);
    const isGrab = Boolean(atkDef.isGrab || atkDef.id?.includes('grab'));
    const poiseDamage = Number(atkDef.poiseDamage ?? activePayload?.poiseDamage ?? 35);

    const pluginCtx = this._buildPluginAttackContext(atkDef, serial);

    if (typeof atkDef.onActive === 'function') {
      try {
        atkDef.onActive(pluginCtx);
      } catch (err) {
        this._recordPluginError(`${atkDef.id}.onActive: ${err.message}`);
      }
    }

    if (!pluginCtx.wasEmitted() && Array.isArray(atkDef.hitboxes) && atkDef.hitboxes.length > 0) {
      for (const hb of atkDef.hitboxes) pluginCtx.spawnHitbox(hb);
    }

    // Room destruction pulse for heavy/room-wrecking moves
    if (atkDef.wrecksRoom || atkDef.category === 'ultimate' || atkDef.id?.includes('drift') || atkDef.id?.includes('quake') || atkDef.id?.includes('oven') || atkDef.id?.includes('rack')) {
      this._wreckArenaPropsAt(bossCtrl.pos.x + fwd.x * 2.5, bossCtrl.pos.z + fwd.z * 2.5, Number(atkDef.radius || 5.5) + 2.5, 75, 1.0);
    }

    // Spec-faithful materialization if attack uses declarative properties without imperative spawns.
    // ownsHits: the attack lands its own, drawn hits (some start later), so no invisible stand-in for it.
    if (!pluginCtx.wasEmitted() && !atkDef.ownsHits) {
      const id = String(atkDef.id || '');
      const range = Number(atkDef.maxRange ?? activePayload?.range ?? 5.5);
      const radius = Number(atkDef.radius ?? activePayload?.radius ?? 3.6);
      const arcRad = Number(activePayload?.arcRad ?? Math.PI * 0.9);
      const activeDur = Math.max(0.14, Number(activePayload?.duration ?? atkDef.activeSec ?? 0.22));

      if (id.includes('barrage') || id.includes('meteor') || id.includes('rack')) {
        const waves = 3;
        const perWave = id.includes('rack') ? 1 : 3;
        for (let w = 0; w < waves; w++) {
          const delay = 0.28 + w * 0.52;
          for (let k = 0; k < perWave; k++) {
            const spread = k === 0 ? 0.6 : 3.2;
            const ang = this.rng.next() * Math.PI * 2;
            const r = k === 0 ? this.rng.next() * spread : 1.5 + this.rng.next() * spread;
            pluginCtx.spawnHazard({
              kind: id,
              x: clamp(eState.x + Math.cos(ang) * r, -ARENA_WALL_RADIUS + 1.5, ARENA_WALL_RADIUS - 1.5),
              z: clamp(eState.z + Math.sin(ang) * r, -ARENA_WALL_RADIUS + 1.5, ARENA_WALL_RADIUS - 1.5),
              radius: id.includes('rack') ? 2.8 : 2.3,
              damage: Math.round(Math.max(42, Math.min(68, baseDamage * 0.62))),
              poiseDamage: 30,
              detonateDelay: delay,
              activeDuration: 0.20,
            });
          }
        }
      } else if (id.includes('discus') || id.includes('halos')) {
        pluginCtx.spawnProjectile({
          speed: 22.0,
          radius: 1.2,
          damage: baseDamage,
          poiseDamage: 28,
          boomerang: id.includes('discus'),
          lifetime: 1.5,
        });
      } else if (id.includes('laser') || id.includes('beam') || id.includes('skybeam') || id.includes('cataclysm')) {
        pluginCtx.spawnHitbox({
          shape: 'beam',
          x: bossCtrl.pos.x,
          z: bossCtrl.pos.z,
          yaw: bossCtrl.facingYaw,
          length: Math.max(18, range),
          width: 2.0,
          damage: baseDamage,
          poiseDamage: 32,
          durationSec: Math.max(0.22, activeDur),
        });
        pluginCtx.spawnHazard({
          kind: `${id}_echo`,
          x: eState.x,
          z: eState.z,
          radius: 2.5,
          damage: Math.round(baseDamage * 0.65),
          detonateDelay: 0.52,
          activeDuration: 0.18,
        });
      } else if (id.includes('coolant') || id.includes('thermal_floor') || id.includes('prison')) {
        pluginCtx.spawnHitbox({
          shape: 'circle',
          x: eState.x,
          z: eState.z,
          radius: 3.4,
          damage: Math.round(baseDamage * 0.55),
          poiseDamage: 26,
          durationSec: 0.18,
        });
        pluginCtx.spawnHazard({
          kind: `${id}_detonate`,
          x: eState.x,
          z: eState.z,
          radius: 4.5,
          damage: Math.round(baseDamage * 0.85),
          poiseDamage: 42,
          detonateDelay: 0.56,
          activeDuration: 0.22,
        });
      } else if (id.includes('quake') || id.includes('supernova') || id.includes('maelstrom') || id.includes('oven')) {
        pluginCtx.spawnHitbox({
          shape: 'circle',
          offsetForward: id.includes('oven') ? 2.2 : 0.4,
          radius: id.includes('supernova') ? 6.0 : 4.2,
          damage: baseDamage,
          poiseDamage: 55,
          durationSec: activeDur,
        });
        pluginCtx.spawnHitbox({
          shape: 'ring',
          offsetForward: 0,
          innerRadius: 3.6,
          outerRadius: id.includes('supernova') ? 12.0 : id.includes('quake') ? 10.0 : 7.4,
          radius: id.includes('supernova') ? 12.0 : 8.5,
          damage: Math.round(baseDamage * 0.72),
          poiseDamage: 45,
          hitDelaySec: 0.52,
          durationSec: 0.22,
        });
      } else if (isGrab) {
        const fwdDist = Math.min(4.8, Math.hypot(eState.x - bossCtrl.pos.x, eState.z - bossCtrl.pos.z) * 0.65);
        bossCtrl.pos.x = clamp(bossCtrl.pos.x + fwd.x * fwdDist * 0.55, -ARENA_WALL_RADIUS + 1, ARENA_WALL_RADIUS - 1);
        bossCtrl.pos.z = clamp(bossCtrl.pos.z + fwd.z * fwdDist * 0.55, -ARENA_WALL_RADIUS + 1, ARENA_WALL_RADIUS - 1);
        pluginCtx.spawnHitbox({
          shape: 'cone',
          offsetForward: 1.4,
          radius: 3.6,
          range: 4.2,
          angle: Math.PI * 0.72,
          damage: baseDamage,
          poiseDamage: 85,
          isGrab: true,
          unblockable: true,
          durationSec: Math.max(0.26, activeDur),
        });
      } else if (id.includes('hockey_stick')) {
        for (let stepIdx = 0; stepIdx < 3; stepIdx++) {
          const distStep = 3.2 + stepIdx * 3.8;
          pluginCtx.spawnHitbox({
            shape: 'circle',
            x: bossCtrl.pos.x + fwd.x * distStep,
            z: bossCtrl.pos.z + fwd.z * distStep,
            radius: 1.9 + stepIdx * 0.45,
            damage: Math.round(baseDamage * (0.75 + stepIdx * 0.15)),
            poiseDamage: 42,
            hitDelaySec: stepIdx * 0.26,
            durationSec: 0.18,
          });
        }
      } else if (id.includes('frame_gen') || id.includes('blink')) {
        pluginCtx.spawnHitbox({
          shape: 'arc',
          x: bossCtrl.pos.x,
          z: bossCtrl.pos.z,
          yaw: bossCtrl.facingYaw,
          radius: Math.max(4.6, range * 0.7),
          arcRad: Math.PI * 1.15,
          damage: baseDamage,
          poiseDamage: 32,
          durationSec: activeDur,
        });
        pluginCtx.spawnHitbox({
          shape: 'arc',
          x: bossCtrl.pos.x,
          z: bossCtrl.pos.z,
          yaw: bossCtrl.facingYaw,
          radius: Math.max(5.2, range * 0.78),
          arcRad: Math.PI * 1.2,
          damage: Math.round(baseDamage * 0.65),
          poiseDamage: 24,
          hitDelaySec: 0.38,
          durationSec: 0.16,
        });
      } else {
        pluginCtx.spawnHitbox({
          shape: arcRad >= Math.PI * 1.75 ? 'circle' : 'arc',
          x: bossCtrl.pos.x,
          z: bossCtrl.pos.z,
          yaw: bossCtrl.facingYaw,
          radius: Math.max(3.8, Math.min(7.0, radius)),
          arcRad,
          damage: baseDamage,
          poiseDamage,
          durationSec: activeDur,
        });
      }
    }
  }

  _tickActiveBossAttackPlugin(dt) {
    const atk = this.bossController.currentAttack;
    if (!atk || this.bossController.state !== BOSS_STATES.ACTIVE) return;
    if (typeof atk.onTick === 'function') {
      try {
        const ctx = this._buildPluginAttackContext(atk, this.bossController.attackSerial || 0);
        ctx.dt = dt;
        atk.onTick.call(atk, ctx);
      } catch (err) {
        this._recordPluginError(`${atk.id}.onTick: ${err.message}`);
      }
    }
  }

  /**
   * The brain tells the shared bus everything itself. What the engine reports as well would reach every
   * listener twice (two numbers, two sounds, two shakes, the same chat line twice). So those types wait
   * here for the engine's report, which goes out once with the brain's fields in it (_reportOnce).
   */
  _makeBrainBus() {
    const said = (this._brainSaid = new Map());
    const onBus = (this._brainOnBus = new WeakSet());
    let tick = -1;
    const thisTick = new Set();
    return {
      emit: (type, payload) => {
        if (payload && typeof payload === 'object') onBus.add(payload);
        if (ENGINE_REPORTED.has(type)) { said.set(type, payload); return; }
        // A hook that tells the brain AND the bus says it once.
        if (tick !== this.simTime) { tick = this.simTime; thisTick.clear(); }
        const p = payload || {};
        const key = `${type}|${p.subtype ?? ''}|${p.id ?? ''}|${p.attackId ?? ''}|${p.text ?? p.line ?? ''}`;
        if (thisTick.has(key)) return;
        thisTick.add(key);
        this.bus.emit(type, payload);
      },
      on: (...a) => this.bus.on(...a),
      off: (...a) => this.bus.off?.(...a),
    };
  }

  /** Something the brain said that the engine had nothing to add to: it still goes out, one step later. */
  _flushBrainSaid() {
    for (const [type, payload] of this._brainSaid) this.bus.emit(type, payload);
    this._brainSaid.clear();
  }

  _reportOnce(type, payload) {
    const said = this._brainSaid?.get(type);
    this._brainSaid?.delete(type);
    const es = this.empBrain?.state;
    // Without a place, sparks and sounds of a block or a breakdown appear in the middle of the room.
    const at = es ? { pos: { x: es.x, y: 1.1, z: es.z } } : null;
    this.bus.emit(type, { ...at, ...(said && typeof said === 'object' ? said : null), ...payload });
  }

  _processEmployeeEvents(events) {
    const eState = this.empBrain.state;
    for (const ev of events) {
      if (!ev || !ev.type) continue;
      if (this.frameEvents.length < 96) this.frameEvents.push(ev);
      if (ev.type === 'employee:hook_error') {
        this._recordPluginError(`emp:${ev.employeeId}.${ev.hook}: ${ev.error}`);
      } else if (ev.type === 'emp:exhausted') {
        this.runStats.empExhaustions++;
        this._reportOnce(EVENTS.EMP_EXHAUSTED, { employeeId: this.empBrain.def.id, duration: ev.duration ?? 1.35 });
      } else if (ev.type === 'emp:heal:start') {
        this.runStats.empHealsStarted++;
        this._reportOnce(EVENTS.EMP_HEAL_START, {
          employeeId: this.empBrain.def.id,
          flasksLeft: eState.flasks,
          pos: { x: eState.x, y: 0, z: eState.z },
        });
      } else if (ev.type === 'emp:heal:complete') {
        this._reportOnce(EVENTS.EMP_HEAL_COMPLETE, {
          employeeId: this.empBrain.def.id,
          healAmount: ev.healAmount ?? 0,
          flasksLeft: eState.flasks,
        });
      } else if (ev.type === 'emp:heal:interrupted') {
        this.runStats.empHealsPunished++;
        this._reportOnce(EVENTS.EMP_HEAL_INTERRUPTED, { employeeId: this.empBrain.def.id });
      } else if (ev.type === 'worklink:feinted') {
        if (!this._brainOnBus?.has(ev)) this.bus.emit('worklink_feinted', ev);
      } else if (ev.type === 'worklink:adapt') {
        this.lastChat = ev.calloutText || ev.text || this.lastChat;
        if (!this._brainOnBus?.has(ev)) {
          this.bus.emit(EVENTS.WORKLINK_LEARNING_UPDATE, { ...ev, observedAttackId: ev.attackId, adaptation: ev.adaptation || ev.reason, calloutText: ev.calloutText || ev.text });
        }
      } else if (ev.type === 'employee_force_phase2' && this.bossController.phase === 1) {
        this.triggerPhase2({ reason: ev.reason || 'employee_override', forcedBy: this.empBrain.def.id });
      } else if (ev.type === 'world:projectile:spawn' && ev.owner === 'employee') {
        const proj = {
          id: `ep_${this._nextEntitySerial++}`,
          owner: 'employee',
          x: ev.pos?.x ?? eState.x,
          y: ev.pos?.y ?? 1.1,
          z: ev.pos?.z ?? eState.z,
          vx: ev.vel?.x ?? 0,
          vz: ev.vel?.z ?? 0,
          radius: ev.radius ?? 0.45,
          damage: ev.damage ?? 28,
          poiseDamage: ev.poiseDamage ?? 10,
          lifetime: ev.lifetime ?? 2.0,
          age: 0,
          attackId: ev.kind || 'emp_proj',
          color: ev.color || '#6ec6ff',
        };
        this.empProjectiles.push(proj);
        this._reportOnce(EVENTS.PROJECTILE_SPAWN, { ...ev, ...proj, pos: { x: proj.x, y: proj.y, z: proj.z }, vel: { x: proj.vx, y: 0, z: proj.vz } });
      } else if (ev.type === 'world:hazard:spawn' && ev.owner === 'employee') {
        const mine = {
          id: ev.id || `eh_${this._nextEntitySerial++}`,
          owner: 'employee',
          x: ev.pos?.x ?? eState.x,
          y: 0.05,
          z: ev.pos?.z ?? eState.z,
          radius: ev.radius ?? 2.2,
          armAt: this.simTime + (ev.armDelay ?? 0.5),
          expiresAt: this.simTime + (ev.duration ?? 12.0),
          damage: ev.damage ?? 42,
          poiseDamage: ev.poiseDamage ?? 18,
          attackId: ev.kind || 'emp_mine',
        };
        // Priya keeps her own mines (drawn, blinking, smashable): a second one here would hit out of nothing.
        // And what has no damage of its own (Hank's polish and caution sign, Darius' smoke) doesn't hurt.
        const hurts = Number(ev.damage) > 0 || (ev.damage === undefined && mine.attackId === 'alert_mine');
        if (hurts && !Array.isArray(eState.custom?.mines)) this.empHazards.push(mine);
        this._reportOnce(EVENTS.HAZARD_SPAWN, { ...ev, id: mine.id, kind: mine.attackId, pos: { x: mine.x, y: 0.05, z: mine.z }, radius: mine.radius, duration: ev.duration ?? 12.0 });
      } else if (ev.type === 'world:hazard:detonate' && ev.owner === 'employee') {
        // A mine one can see has blinked and goes off: this is what hurts.
        if (ev.hitBoss && ev.damage > 0) {
          this._applyDamageToBoss({
            damage: ev.damage,
            poiseDamage: ev.poiseDamage ?? 18,
            attackId: ev.kind || 'emp_mine',
            attackerId: this.empBrain.def.id,
            sourcePos: { x: ev.x ?? ev.pos?.x ?? eState.x, y: 0, z: ev.z ?? ev.pos?.z ?? eState.z },
          });
        }
      } else if (ev.type === 'hazard:clear') {
        for (let i = this.hazards.length - 1; i >= 0; i--) {
          const h = this.hazards[i];
          if (Math.hypot(h.x - ev.x, h.z - ev.z) <= (ev.radius || 4.0) + h.radius) {
            this.hazards.splice(i, 1);
            this.bus.emit(EVENTS.HAZARD_EXPIRE, { id: h.id, kind: h.kind, pos: { x: h.x, y: 0, z: h.z } });
          }
        }
        if (!this._brainOnBus?.has(ev)) this.bus.emit('hazard:clear', ev);
      }
    }
  }

  _resolveHitOnEmployee(hitSpec) {
    if (!this.empBrain || this.empBrain.state.hp <= 0 || this.empBrain.state.state === 'dead') return;
    const share = BLOW_SHARE[hitSpec.attackId];
    if (share) hitSpec = { ...hitSpec, damage: (hitSpec.damage ?? 70) * share };

    // MANDATORY PER-CAST / PER-BEAT HIT DEDUPLICATION (@4 & @96 BALANCE LAW: >=0.42s beat CD, <=175 dmg cap!)
    const castSerial = hitSpec.serial || hitSpec.castId || this.bossController.actionSerial || 0;
    let castRec = null;
    if (castSerial > 0) {
      castRec = this._castHitTracker.get(castSerial);
      if (castRec) {
        if (this.simTime - castRec.lastHitTime < 0.42) return;
        if (castRec.totalDamage >= 175) return;
      }
    }
    const maxAllowed = castRec ? Math.max(0, 175 - castRec.totalDamage) : 175;
    const gatedHitSpec = {
      ...hitSpec,
      castId: castSerial || hitSpec.attackId,
      damage: Math.min(Math.round(hitSpec.damage ?? 70), maxAllowed),
    };
    if (gatedHitSpec.damage <= 0 && !gatedHitSpec.isGrab) return;

    for (const t of ['emp:hit', 'emp:block', 'emp:parry']) this._brainSaid?.delete(t);
    const res = this.empBrain.applyHit(gatedHitSpec, this.simTime);
    // Caught while drinking, exhausted or out of a roll is caught all the same: into Jett's hand and slammed.
    // (The other names made the boss miss his own grab, and the employee stood frozen for good.)
    if (gatedHitSpec.isGrab && this.empBrain.state.isGrabbed && this.empBrain.state.state === 'grabbed') res.outcome = HIT_OUTCOME.GRABBED;
    if (res.outcome === 'DEDUPED' || res.outcome === 'WHIFFED') return;
    const dmg = res.damageApplied || 0;

    if (castSerial > 0 && dmg > 0) {
      if (!castRec) this._castHitTracker.set(castSerial, { lastHitTime: this.simTime, totalDamage: dmg });
      else {
        castRec.lastHitTime = this.simTime;
        castRec.totalDamage += dmg;
      }
    }

    // MULTI-HIT FORCED PHASE-2 GATE (Maren #10 <=35% & Kyle #13 <=40% NEVER die before Phase 2!)
    let forcedP2 = false;
    if (Array.isArray(res.events) && res.events.length > 0) {
      for (const ev of res.events) {
        if (ev?.type === 'employee_force_phase2' && this.bossController.phase === 1) {
          forcedP2 = true;
        }
      }
      this._processEmployeeEvents(res.events);
    }
    const def = this.currentEmployeeDef;
    if (this.bossController.phase === 1 && def?.forcesPhase2) {
      const thresh = def.index === 13 || def.order === 13 ? 0.40 : 0.35;
      const floorHp = Math.max(1, Math.ceil(this.empBrain.state.maxHp * thresh));
      if (this.empBrain.state.hp <= floorHp) {
        this.empBrain.state.hp = floorHp;
        if (this.empBrain.state.state === 'dead') this.empBrain.state.state = 'staggered';
        forcedP2 = true;
      }
    }

    if (hitSpec.isGrab && res.outcome === HIT_OUTCOME.GRABBED) {
      this.runStats.grabsLanded++;
      this._lastGrabDamage = Math.max(85, (hitSpec.totalGrabDamage || 135) - 25);
      const grabAtk = this.bossController.currentAttack;
      this.bus.emit(EVENTS.BOSS_GRAB_CONNECT, {
        attackId: hitSpec.attackId,
        targetId: this.empBrain.def.id,
        duration: grabAtk?.grabDuration || 1.05,
        shattersFlask: Boolean(grabAtk?.shattersFlask),
        boss: this._buildBossMirror(),
        employee: this._buildEmployeeMirror(),
      });
    }

    if (res.outcome === HIT_OUTCOME.PARRIED) {
      this.runStats.parriesAgainstBoss++;
      this._reportOnce(EVENTS.EMP_PARRY, { employeeId: this.empBrain.def.id, attackId: hitSpec.attackId });
    } else if (res.outcome === HIT_OUTCOME.BLOCKED || res.outcome === HIT_OUTCOME.GUARD_BREAK) {
      if (res.outcome === HIT_OUTCOME.GUARD_BREAK) this.runStats.guardBreaks++;
      this._reportOnce(EVENTS.EMP_BLOCK, {
        employeeId: this.empBrain.def.id,
        guardBroken: res.outcome === HIT_OUTCOME.GUARD_BREAK,
        staminaLeft: this.empBrain.state.stamina,
      });
    } else if (res.outcome === HIT_OUTCOME.DODGED_IFRAMES) {
      // The roll itself was reported when it began (emp:dodge, with its sound); this is the blow that went through it.
      this.bus.emit('emp:dodged_attack', {
        employeeId: this.empBrain.def.id,
        attackId: hitSpec.attackId,
        reason: res.outcome,
        pos: { x: this.empBrain.state.x, y: 1.1, z: this.empBrain.state.z },
      });
    }

    if (dmg > 0 || res.outcome === HIT_OUTCOME.GRABBED) {
      this.runStats.bossHitsLanded++;
      this.runStats.bossDamageDealt += dmg;
      if (res.outcome === HIT_OUTCOME.ROLL_CATCH) this.runStats.rollCatches++;

      const hitstopDur = hitSpec.isGrab
        ? COMBAT_TUNING.hitstopGrabSec
        : dmg >= 100
          ? COMBAT_TUNING.hitstopHeavySec
          : COMBAT_TUNING.hitstopLightSec;
      this._triggerHitstop(hitstopDur, dmg >= 100 ? 0.85 : 0.45);
      this.bus.emit(EVENTS.CAMERA_TRAUMA, { amount: dmg >= 100 ? 0.52 : 0.28, fovKick: dmg >= 100 ? 2.5 : 1.0 });

      this._reportOnce(EVENTS.EMP_HIT, {
        employeeId: this.empBrain.def.id,
        attackId: hitSpec.attackId,
        damage: dmg,
        outcome: res.outcome,
        reason: res.outcome,
        isRollCatch: res.outcome === HIT_OUTCOME.ROLL_CATCH,
        isCounter: res.outcome === HIT_OUTCOME.HEAL_INTERCEPT || res.outcome === HIT_OUTCOME.EXHAUSTED_PUNISH,
        isHealIntercept: Boolean(res.isHealIntercept),
        pos: { x: this.empBrain.state.x, y: 1.0, z: this.empBrain.state.z },
      });
    }

    this.bossController.notifyAttackResolution({
      attackId: hitSpec.attackId,
      reason: res.outcome,
      damage: dmg,
      targetId: this.empBrain.def.id,
      killingBlow: Boolean(res.defeated && !forcedP2),
    });

    if (forcedP2) {
      this.triggerPhase2({ reason: `mandatory_${def?.id || 'override'}`, forcedBy: def?.id });
    }
  }

  _stepBossHitboxes() {
    for (let i = this.activeHitboxes.length - 1; i >= 0; i--) {
      if (this.state !== GAME_STATE.FIGHTING || !this.empBrain) break;
      const hb = this.activeHitboxes[i];
      if (!hb) continue;
      if (this.simTime > hb.expiresAt) {
        this.activeHitboxes.splice(i, 1);
        continue;
      }
      if (this.simTime < hb.activateAt || hb.hitDone) continue;
      if (testBossHitAgainstEmployee(hb, this.empBrain.state)) {
        hb.hitDone = true;
        this._resolveHitOnEmployee({
          serial: hb.serial,
          attackId: hb.attackId,
          damage: hb.isGrab ? 25 : hb.damage,
          totalGrabDamage: hb.damage,
          poiseDamage: hb.poiseDamage,
          isGrab: hb.isGrab,
          isUnblockable: hb.isUnblockable,
          isParryable: hb.isParryable,
          isRanged: hb.isRanged,
          isBeam: hb.isBeam,
          grabDuration: 0.95,
          bossPhase: this.bossController.phase,
        });
      }
    }
  }

  _stepBossProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      if (this.state !== GAME_STATE.FIGHTING || !this.empBrain) break;
      const p = this.projectiles[i];
      if (!p) continue;
      p.age += dt;
      if (p.boomerang && p.age > p.lifetime * 0.5 && !p.reversed) {
        p.reversed = true;
        p.vx = -p.vx;
        p.vz = -p.vz;
        p.hitDone = false;
      }
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      if (p.age >= p.lifetime || Math.hypot(p.x, p.z) > ARENA_WALL_RADIUS + 2.5) {
        this.projectiles.splice(i, 1);
        this.bus.emit(EVENTS.PROJECTILE_EXPIRE, { id: p.id, kind: p.kind, pos: { x: p.x, y: p.y, z: p.z } });
        continue;
      }
      if (!p.hitDone && Math.hypot(p.x - this.empBrain.state.x, p.z - this.empBrain.state.z) <= p.radius + 0.55) {
        p.hitDone = true;
        this.bus.emit(EVENTS.PROJECTILE_HIT, { id: p.id, kind: p.kind, pos: { x: p.x, y: p.y, z: p.z }, target: this.empBrain.def.id });
        this._resolveHitOnEmployee({
          serial: p.serial,
          attackId: p.attackId,
          damage: p.damage,
          poiseDamage: p.poiseDamage,
          isUnblockable: p.isUnblockable,
          isParryable: false,
          isRanged: true,
          bossPhase: this.bossController.phase,
        });
      }
    }
  }

  _stepBossHazards() {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      if (this.state !== GAME_STATE.FIGHTING || !this.empBrain) break;
      const h = this.hazards[i];
      if (!h) continue;
      if (typeof h.tick === 'function') {
        try { h.tick(h, this, FIXED_DT); } catch (err) { this._recordPluginError(`${h.attackId}.hazardTick: ${err.message}`); }
      }
      if (this.simTime > h.expiresAt) {
        this.hazards.splice(i, 1);
        this.bus.emit(EVENTS.HAZARD_EXPIRE, { id: h.id, kind: h.kind, pos: { x: h.x, y: 0, z: h.z } });
        continue;
      }
      if (this.simTime < h.detonateAt) continue;
      if (!h.detonated) {
        h.detonated = true;
        this.bus.emit(EVENTS.HAZARD_DETONATE, { id: h.id, kind: h.kind, pos: { x: h.x, y: 0.1, z: h.z }, radius: h.radius });
        this._wreckArenaPropsAt(h.x, h.z, h.radius + 1.2, 50, 0.8);
      }
      if (!h.hitDone && Math.hypot(h.x - this.empBrain.state.x, h.z - this.empBrain.state.z) <= h.radius + 0.52) {
        h.hitDone = true;
        this._resolveHitOnEmployee({
          serial: h.serial,
          attackId: h.attackId,
          damage: h.damage,
          poiseDamage: h.poiseDamage,
          isUnblockable: h.isUnblockable,
          isParryable: false,
          bossPhase: this.bossController.phase,
        });
      }
    }
  }

  _stepEmployeeAttackAndProjectiles(dt, activeHitbox) {
    const bossCtrl = this.bossController;
    const bossRad = bossCtrl.phase === 2 ? 0.95 : 0.85;

    if (activeHitbox) {
      const dx = bossCtrl.pos.x - this.empBrain.state.x;
      const dz = bossCtrl.pos.z - this.empBrain.state.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= (activeHitbox.range || 3.4) + bossRad) {
        const angToBoss = Math.atan2(dx, dz);
        const diff = Math.abs(normalizeAngle(angToBoss - (activeHitbox.yaw ?? this.empBrain.state.yaw)));
        if (diff <= (activeHitbox.arc || 1.5) * 0.65 || dist <= 1.65) {
          this._applyDamageToBoss({
            damage: activeHitbox.damage,
            poiseDamage: activeHitbox.poiseDamage,
            attackId: activeHitbox.attackId,
            attackerId: this.empBrain.def.id,
            sourcePos: { x: this.empBrain.state.x, y: 0, z: this.empBrain.state.z },
          });
        }
      }
    }

    for (let i = this.empProjectiles.length - 1; i >= 0; i--) {
      const p = this.empProjectiles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      if (p.age >= p.lifetime || Math.hypot(p.x, p.z) > ARENA_WALL_RADIUS + 2.5) {
        this.empProjectiles.splice(i, 1);
        continue;
      }
      if (Math.hypot(p.x - bossCtrl.pos.x, p.z - bossCtrl.pos.z) <= p.radius + bossRad) {
        this._applyDamageToBoss({
          damage: p.damage,
          poiseDamage: p.poiseDamage,
          attackId: p.attackId,
          attackerId: this.empBrain.def.id,
          sourcePos: { x: p.x, y: 0, z: p.z },
        });
        this.empProjectiles.splice(i, 1);
      }
    }

    for (let i = this.empHazards.length - 1; i >= 0; i--) {
      const m = this.empHazards[i];
      if (this.simTime > m.expiresAt) {
        this.empHazards.splice(i, 1);
        continue;
      }
      if (this.simTime < m.armAt) continue;
      if (Math.hypot(m.x - bossCtrl.pos.x, m.z - bossCtrl.pos.z) <= m.radius + bossRad) {
        this._applyDamageToBoss({
          damage: m.damage,
          poiseDamage: m.poiseDamage,
          attackId: m.attackId,
          attackerId: this.empBrain.def.id,
          sourcePos: { x: m.x, y: 0, z: m.z },
        });
        this.empHazards.splice(i, 1);
      }
    }
  }

  _applyDamageToBoss(hit) {
    const hitRes = this.bossController.takeDamage(hit);
    if (!hitRes?.applied) return;
    this.runStats.bossDamageTaken += hitRes.damage || 0;
    // boss:hit is reported once, by the boss controller itself.
    if (hitRes.triggeredPhase2 && !this.headless) {
      this._beginPhase2Scene({ reason: 'hp_threshold', forcedBy: hit.attackerId || null });
    }
    if ((hitRes.damage || 0) >= 65) {
      this._triggerHitstop(0.055, 0.6);
      this.bus.emit(EVENTS.CAMERA_TRAUMA, { amount: 0.42 });
    }
  }

  _wreckArenaPropsAt(x, z, radius, damage, power = 1.0) {
    const destroyed = damageDestructiblesInRadius(this.arenaSim, x, z, radius, damage, power);
    this.physics.damagePropsInRadius?.(x, z, radius, damage, { power });
    if (!Array.isArray(destroyed) || destroyed.length === 0) return;

    this.runStats.roomDestructionEvents += destroyed.length;
    for (const prop of destroyed) {
      this.runStats.majorFixturesDestroyed++;
      if (String(prop.id || '').includes('devkit') || String(prop.id || '').includes('qa')) {
        this.runStats.qaDevkitSmashed = true;
      }
      this.bus.emit(EVENTS.PROP_DESTROYED, {
        propId: prop.id,
        zoneId: prop.zoneId,
        pos: { x: prop.x, y: 0.5, z: prop.z },
        impulse: power,
        interactiveTrigger: prop.interactive || null,
      });

      // East GPU Kitchen Oven Interactive Thermal Explosion!
      if ((prop.id === 'east-gpu-oven' || prop.interactive === 'oven_thermal_burst') && !this._ovenBurstTriggered) {
        this._ovenBurstTriggered = true;
        this.bus.emit(EVENTS.ARENA_INTERACTIVE, {
          kind: 'oven_thermal_burst',
          zoneId: prop.zoneId,
          pos: { x: prop.x, y: 1.0, z: prop.z },
        });
        this.hazards.push({
          id: `oven_burst_${this._nextEntitySerial++}`,
          owner: 'environment',
          attackId: 'env_gpu_oven_burst',
          kind: 'oven_thermal_burst',
          x: prop.x,
          y: 0.2,
          z: prop.z,
          radius: 7.5,
          damage: 95,
          poiseDamage: 60,
          isUnblockable: true,
          color: '#ff5a1f',
          detonateAt: this.simTime + 0.15,
          expiresAt: this.simTime + 0.45,
          detonated: false,
          hitDone: false,
        });
      }
    }
  }

  _triggerHitstop(durationSec, intensity = 0.6) {
    if (this.headless) return;
    const dur = Math.min(0.18, Math.max(0, Number(durationSec) || 0));
    if (dur > this.hitstopTimer) this.hitstopTimer = dur;
    this.bossController.triggerHitstop?.(dur, intensity);
    this.bus.emit(EVENTS.HITSTOP, { duration: dur, intensity });
  }

  // -------------------------------------------------------------------------
  // Wave & Run Outcomes + Mid-Run Secret Triggers
  // -------------------------------------------------------------------------

  _handleEmployeeDefeated() {
    this._finisherPendingNext = true;
    const def = this.currentEmployeeDef;
    if (def && !this.defeatedIds.includes(def.id)) {
      this.defeatedIds.push(def.id);
    }
    this.runStats.wavesCleared++;

    const killerAttackId = this.bossController.currentAttack?.id || this._brainSaid?.get(EVENTS.EMP_DEAD)?.killerAttackId || 'boss_finisher';
    this._reportOnce(EVENTS.EMP_DEAD, {
      employeeId: def?.id,
      killerAttackId,
      pos: { x: this.empBrain.state.x, y: 0, z: this.empBrain.state.z },
    });
    this.bus.emit(EVENTS.WAVE_CLEARED, {
      waveIndex: this.waveIndex,
      employee: this.employee,
      duration: this.simTime,
      hitsTaken: this.runStats.bossDamageTaken,
    });
    this.bus.emit(EVENTS.WORKLINK_TILE_STATE, {
      employeeId: def?.id,
      status: 'defeated',
    });

    // Check dynamic mid-run secret challengers (Quinn Hale / Hank Kowalski / Kyle Briggs!)
    if (!this.runConfig.practice) {
      const destStats = getArenaDestructionStats(this.arenaSim);
      const secretHit = this.assets.rosterRegistry.checkDynamicSecretTrigger?.(
        {
          grabsLanded: this.runStats.grabsLanded,
          grabAttempts: this.runStats.grabsAttempted,
          destructionRatio: destStats?.ratio || 0,
          majorFixturesDestroyed: this.runStats.majorFixturesDestroyed,
          qaDevkitSmashed: this.runStats.qaDevkitSmashed,
          runNumber: this.runConfig.runNumber,
        },
        this.injectedSecretIds
      );
      if (secretHit?.employee && !this.roster.some((r) => r.id === secretHit.employee.id)) {
        this.injectedSecretIds.add(secretHit.employee.id);
        this.roster.splice(this.waveIndex + 1, 0, secretHit.employee);
        this.bus.emit(EVENTS.SECRET_TRIGGERED, {
          secretId: secretHit.secretId || secretHit.employee.id,
          employeeId: secretHit.employee.id,
          reason: secretHit.reason || 'dynamic_trigger',
        });
      }
    }

    if (this.headless) {
      this._advanceAfterEmployeeDefeated();
    } else {
      this._triggerHitstop(COMBAT_TUNING.hitstopKillSec, 1.0);
      this.slowMoTimer = COMBAT_TUNING.killSlowMoSec;
      this.slowMoScale = COMBAT_TUNING.killSlowMoScale;
      this._enterCinematic(GAME_STATE.EMPLOYEE_FINISHER, 'finisher', 2.2);
    }
  }

  _advanceAfterEmployeeDefeated() {
    this._finisherPendingNext = false;
    if (this.runConfig.practice) {
      // Practice mode immediately respawns selected employee for seamless drilling!
      this._spawnWave(this.waveIndex, { skipEntrance: true, startPhase: this.runConfig.startPhase });
      return;
    }

    const nextIdx = this.waveIndex + 1;
    if (nextIdx >= this.roster.length) {
      this._triggerRunVictory();
    } else {
      this._spawnWave(nextIdx, { skipEntrance: false });
    }
  }

  _triggerRunVictory() {
    this.bossController.standDown('victory');
    this._clearCombatEntities();
    this.boss = this._buildBossMirror(); // what's drawn: pose and light of the last blow stood still in the old one
    this.progression?.finishRun?.('victory', {
      wavesCleared: this.runStats.wavesCleared,
      defeatedIds: [...this.defeatedIds],
      totalRoster: this.roster.length,
      phase2Shifts: this.runStats.phase2Shifts,
      durationSec: this.simTime,
    });
    this.bus.emit(EVENTS.RUN_ENDED, {
      victory: true,
      defeatedBy: null,
      runNumber: this.runConfig.runNumber,
      stats: this._serializeRunStats(),
    });
    this._enterCinematic(GAME_STATE.CINEMATIC_VICTORY, 'victory', 12.0);
  }

  _handleBossDefeated() {
    const killer = this.currentEmployeeDef;
    this.defeatedBy = killer;
    this.bus.emit(EVENTS.BOSS_DEAD, {
      killerId: killer?.id || null,
      boss: this._buildBossMirror(),
    });
    this.progression?.finishRun?.('defeat', {
      defeatedBy: killer?.id || null,
      defeatedById: killer?.id || null,
      wavesCleared: this.runStats.wavesCleared,
      defeatedIds: [...this.defeatedIds],
      totalRoster: this.roster.length,
      durationSec: this.simTime,
    });
    this.bus.emit(EVENTS.RUN_ENDED, {
      victory: false,
      defeatedBy: killer?.id || null,
      runNumber: this.runConfig.runNumber,
      stats: this._serializeRunStats(),
    });
    this._enterCinematic(GAME_STATE.CINEMATIC_DEFEAT, 'defeat', 8.5);
  }

  _serializeRunStats() {
    return {
      ...this.runStats,
      uniqueAttacksUsed: Array.from(this.runStats.uniqueAttacksUsed),
    };
  }

  _recordPluginError(msg) {
    if (!this.pluginErrors.includes(msg)) {
      this.pluginErrors.push(msg);
      if (this.pluginErrors.length > 50) this.pluginErrors.shift();
    }
  }

  // -------------------------------------------------------------------------
  // Unified Mirrors & Telemetry (100% ARCHITECTURE.md window.__QA__ compliant)
  // -------------------------------------------------------------------------

  _buildBossMirror() {
    const b = this.bossController;
    const snap = b.getSnapshot();
    return {
      hp: Math.round(b.hp),
      maxHp: b.maxHp,
      poise: Math.round(b.poise),
      maxPoise: b.maxPoise,
      heat: Math.round(b.heat || 0),
      ultCharge: Math.round(b.ultCharge || 0),
      phase: b.phase,
      phase2Triggered: b.phase === 2,
      invincible: Boolean(b.invincible),
      x: b.pos.x,
      y: b.pos.y,
      z: b.pos.z,
      vx: b.vel.x,
      vy: b.vel.y,
      vz: b.vel.z,
      yaw: b.facingYaw,
      tiltX: snap.chairTiltX ?? b.chairTiltX ?? 0,
      tiltZ: snap.chairTiltZ ?? b.chairTiltZ ?? 0,
      chairWheelSpin: snap.chairSpinVel ?? b.chairSpinVel ?? 0,
      actionState: mapBossStateToContract(b.state, b.phase),
      rawState: b.state,
      activeAttack: b.currentAttack
        ? {
            attackId: b.currentAttack.id,
            name: b.currentAttack.name,
            slot: b.currentAttack.slot,
            stage: b.state,
            elapsed: b.stateTime,
            duration: b.stateDuration,
            comboStep: b.comboStep || 0,
          }
        : null,
      cooldowns: { ...b.cooldowns },
      throttledTimer: b.state === BOSS_STATES.THERMAL_THROTTLE ? Math.max(0, b.stateDuration - b.stateTime) : 0,
      isOpen: b.isOpen(),
    };
  }

  _buildEmployeeMirror() {
    if (!this.empBrain) return null;
    const d = this.empBrain.def;
    const s = this.empBrain.state;
    return {
      id: d.id,
      rawId: d.slug || d.id,
      index: d.index,
      name: d.name,
      fullName: d.fullName || d.name,
      role: d.role,
      tenure: d.tenure,
      hp: Math.round(s.hp),
      maxHp: s.maxHp,
      stamina: Math.round(s.stamina),
      maxStamina: s.maxStamina,
      flasks: s.flasks,
      x: s.x,
      y: s.y || 0,
      z: s.z,
      vx: s.vx || 0,
      vz: s.vz || 0,
      yaw: s.yaw || 0,
      actionState: s.actionState || EMP_ACTION_STATE.IDLE,
      rawState: s.state,
      // What the body needs to play a move: which one it is and how far along it is
      animTime: s.animTime || 0,
      moveElapsed: s.moveElapsed || 0,
      rollElapsed: s.rollElapsed || 0,
      rollDuration: s.rollDuration || 0,
      activeAttack: s.state === 'attack' ? s.activeAttack || null : null,
      isInvulnerable: Boolean(s.isInvulnerable),
      isBlocking: Boolean(s.isBlocking),
      isParrying: Boolean(s.isParrying),
      isExhausted: Boolean(s.isExhausted),
      isHealing: Boolean(s.isHealing),
      healProgress: s.healProgress || 0,
      isGrabbed: Boolean(s.isGrabbed),
      animState: s.animState || s.state,
      visualFlags: s.visualFlags || {},
      def: d,
    };
  }

  getBossSnapshot() {
    return this._buildBossMirror();
  }

  getEmployeeSnapshot() {
    return this._buildEmployeeMirror();
  }

  getWorldSnapshot() {
    return {
      simTime: this.simTime,
      tickCount: this.tickCount,
      state: this.state,
      boss: this.boss,
      employee: this.employee,
      projectiles: this.projectiles,
      hazards: this.hazards,
      empProjectiles: this.empProjectiles,
      empHazards: this.empHazards,
      telegraphs: this.telegraphs,
      destruction: getArenaDestructionStats(this.arenaSim),
    };
  }

  getQATelemetry(perfStats = { drawCalls: 0, triangles: 0, jsMs: 0 }) {
    const b = this.boss || this._buildBossMirror();
    const e = this.employee;
    const wlSnap = this.worklink.getSnapshot?.() || {};
    return {
      ready: true,
      version: ENGINE_VERSION,
      simTick: this.tickCount,
      sceneState: this.state,
      mode: this.runConfig.practice ? 'PRACTICE' : 'CAMPAIGN',
      runCount: this.runConfig.runNumber,
      phase: b.phase,
      boss: {
        hp: b.hp,
        maxHp: b.maxHp,
        poise: b.poise,
        maxPoise: b.maxPoise,
        heat: b.heat,
        x: Number(b.x.toFixed(2)),
        y: Number(b.y.toFixed(2)),
        z: Number(b.z.toFixed(2)),
        yaw: Number(b.yaw.toFixed(2)),
        state: b.actionState,
        currentAttack: b.activeAttack?.attackId || null,
        invincible: b.invincible,
      },
      employee: e
        ? {
            id: e.id,
            rawId: e.rawId,
            index: e.index,
            name: e.name,
            role: e.role,
            hp: e.hp,
            maxHp: e.maxHp,
            stamina: e.stamina,
            maxStamina: e.maxStamina,
            flasks: e.flasks,
            x: Number(e.x.toFixed(2)),
            y: Number(e.y.toFixed(2)),
            z: Number(e.z.toFixed(2)),
            yaw: Number(e.yaw.toFixed(2)),
            state: e.actionState,
            exhausted: e.isExhausted,
            healing: e.isHealing,
          }
        : null,
      activeHazards: this.hazards.length + this.projectiles.length + this.empHazards.length + this.empProjectiles.length,
      worklink: {
        aliveCount: Math.max(0, this.roster.length - this.defeatedIds.length),
        totalCount: this.roster.length,
        learningSnapshot: wlSnap,
        lastChat: this.lastChat,
      },
      inputMode: this.lastInputDevice,
      cinematic: {
        playing: this._activeCinematic.playing,
        sceneId: this._activeCinematic.sceneId,
        canSkip: this._activeCinematic.canSkip,
      },
      loadedPlugins: {
        p1: this.assets.p1Registry.list().map((a) => a.id),
        p2: this.assets.p2Registry.list().map((a) => a.id),
        employees: this.assets.rosterRegistry.listAll().map((emp) => emp.id),
        zones: [],
        errors: [...this.pluginErrors],
      },
      perf: {
        drawCalls: perfStats.drawCalls || 0,
        triangles: perfStats.triangles || 0,
        jsMs: perfStats.jsMs || 0,
      },
    };
  }
}

/**
 * Create and initialize a ready-to-step production GameEngine (Browser & Node 24 safe).
 * @param {object} [opts]
 * @returns {Promise<GameEngine>}
 */
export async function createGameEngine(opts = {}) {
  const assets = opts.assets || (await loadSimAssets());
  return new GameEngine({ ...opts, assets });
}

export default GameEngine;
