/**
 * src/main.js (v2.0 — Full Triple-A Studio Integration)
 * Master browser bootstrap, 60Hz fixed-timestep orchestrator, full production subsystem
 * integrator (149+ Native ESM modules), dual-camera WorkLink jumbotron bridge,
 * directed cinematics, spatial audio, bonus AAA systems hub, and window.__QA__ telemetry.
 *
 * Owner: Session 5 (Board: Technical & Integration Director)
 * Native ES Module (.js) — ZERO build step required.
 */

import * as THREE from 'three';
import {
  loadAvailableFileSet,
  loadAllSimPlugins,
  loadBrowserSubsystems,
  normalizeCanonicalId,
  safeImport,
  safeCall,
} from './core/plugin-loader.js';
import {
  WORLD,
  GAME_STATE,
  BOSS_PHASE,
  BOSS_ACTION_STATE,
  EMP_ACTION_STATE,
  EVENTS,
  FIXED_DT,
  MAX_FRAME_DT,
  EventBus,
  createInitialBossState,
  createInitialLearningState,
  createRunConfig,
} from './contracts/index.js';
import { createRng } from './sim/rng.js';
import { createStepInput } from './core/step-input.js';
import { warmUp } from './render/warmup.js';

const APP_VERSION = '2.0.0-aaa-integrated';

// ---------------------------------------------------------------------------
// 1. URL Query Parameter & DOM Helpers
// ---------------------------------------------------------------------------

function parseBootQuery() {
  const sp = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const truthy = (k) => {
    const v = sp.get(k);
    return v === '1' || v === 'true' || v === 'yes';
  };
  const num = (k, fallback = null) => {
    const v = sp.get(k);
    if (v == null || v === '') return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  };
  return {
    skipIntro: truthy('skipIntro') || truthy('skipintro') || truthy('fight'),
    practice: truthy('practice'),
    empParam: sp.get('emp') || sp.get('employee') || sp.get('secret') || null,
    secretParam: sp.get('secret') || null,
    phase: num('phase', 1) === 2 ? 2 : 1,
    run: Math.max(1, num('run', 1) || 1),
    seed: num('seed', 1337) || 1337,
    cinematic: sp.get('cinematic') || sp.get('scene') || null,
    menu: truthy('menu'),
    muted: truthy('muted'),
    autoDemo: truthy('demo'),
  };
}

function findRoot(...ids) {
  if (typeof document === 'undefined') return null;
  for (const id of ids) {
    const el = document.getElementById(id);
    if (el) return el;
  }
  return null;
}

function toHyphenId(id) {
  return String(id || '').trim().toLowerCase().replace(/_/g, '-');
}

// ---------------------------------------------------------------------------
// 2. Hitbox Geometry Helper (pure math fallback if PhysicsWorld isn't queried directly)
// ---------------------------------------------------------------------------

function testShapeHitXZ(hb, tx, tz, tRadius = 0.52) {
  const ox = Number(hb.x ?? 0);
  const oz = Number(hb.z ?? 0);
  const yaw = Number(hb.yaw ?? 0);
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  const offF = Number(hb.offsetForward ?? 0);
  const offR = Number(hb.offsetRight ?? 0);
  const cx = ox + fx * offF + rx * offR;
  const cz = oz + fz * offF + rz * offR;

  const dx = tx - cx;
  const dz = tz - cz;
  const dist = Math.hypot(dx, dz);
  const shape = String(hb.shape || 'circle').toLowerCase();

  if (shape === 'ring' || shape === 'annulus') {
    const outer = Number(hb.radius ?? hb.outerRadius ?? 5.0) + tRadius;
    const inner = Math.max(0, Number(hb.innerRadius ?? 0) - tRadius);
    return dist <= outer && dist >= inner;
  }
  if (shape === 'line' || shape === 'beam' || shape === 'box' || shape === 'rect' || shape === 'obb') {
    const length = Number(hb.length ?? hb.range ?? 10.0);
    const halfW = Number(hb.width ?? 2.4) * 0.5 + tRadius;
    const fwd = dx * fx + dz * fz;
    const lat = Math.abs(dx * rx + dz * rz);
    return fwd >= -tRadius && fwd <= length + tRadius && lat <= halfW;
  }
  if (shape === 'cone' || shape === 'arc') {
    const rad = Number(hb.radius ?? hb.range ?? 4.8) + tRadius;
    if (dist > rad) return false;
    if (dist < 0.75) return true;
    const angle = Number(hb.angle ?? hb.arc ?? Math.PI * 0.65);
    const dot = (dx * fx + dz * fz) / dist;
    return dot >= Math.cos(angle * 0.5);
  }
  // circle / sphere / cylinder / grab default
  const rad = Number(hb.radius ?? hb.range ?? 3.5) + tRadius;
  return dist <= rad;
}

// ---------------------------------------------------------------------------
// 3. Production Pure-Sim Combat Orchestrator
//    Unites REAL BossController (@19), P1/P2 Registries (@25/@38), EmployeeRoster
//    + EmployeeBrain + WorkLinkLearning (@51), PhysicsWorld (@15), ArenaLayout (@66),
//    and ProgressionManager (@17) — AND seamlessly delegates if src/sim/game-engine.js lands!
// ---------------------------------------------------------------------------

class ProductionSimOrchestrator {
  constructor(opts) {
    this.query = opts.query;
    this.bus = opts.bus;
    this.rng = opts.rng;
    this.mods = opts.mods;
    this.errors = opts.errors;
    this.progression = opts.progression;
    this.p1Registry = opts.p1Registry;
    this.p2Registry = opts.p2Registry;
    this.rosterReg = opts.rosterReg;

    this.runConfig = createRunConfig({
      practice: this.query.practice,
      bossInvincible: this.query.practice,
      startPhase: this.query.phase,
      runNumber: this.query.run,
      skipIntro: this.query.skipIntro,
      seed: this.query.seed,
    });

    // Pure-sim PhysicsWorld (@15)
    this.physics = null;
    if (this.mods.physics?.createPhysicsWorld) {
      try {
        this.physics = this.mods.physics.createPhysicsWorld({ seed: this.query.seed });
        this.physics.bindEventBus?.(this.bus);
        const props = this.mods.arenaLayout?.INITIAL_DESTRUCTIBLES;
        if (Array.isArray(props)) this.physics.loadArenaProps?.(props);
      } catch (err) {
        this.errors.push(`[physics] ${err?.message || err}`);
      }
    }

    // Pure-sim Arena Destructibles (@66 arena-layout.js)
    this.arenaSim = this.mods.arenaLayout?.createArenaSimState
      ? this.mods.arenaLayout.createArenaSimState(this.runConfig.runNumber)
      : { destructibles: [], destroyedCount: 0 };

    // Shared WorkLink Call-Learning Engine (@51)
    this.worklinkLearner = this.mods.worklinkLearning?.WorkLinkLearning
      ? new this.mods.worklinkLearning.WorkLinkLearning({ runNumber: this.runConfig.runNumber })
      : null;

    // REAL BossController (@19) wired to ALL 24 P1 & P2 attacks!
    this.bossController = null;
    if (this.mods.bossController?.createBossController) {
      try {
        this.bossController = this.mods.bossController.createBossController({
          eventBus: this.bus,
          bus: this.bus,
          rng: () => this.rng.next(),
          p1Registry: this.p1Registry,
          p2Registry: this.p2Registry,
          invincible: this.runConfig.bossInvincible,
          startPhase: this.runConfig.startPhase,
        });
        this.bossController.setAttackRegistries?.(this.p1Registry, this.p2Registry);
      } catch (err) {
        this.errors.push(`[bossController] ${err?.message || err}`);
        this.bossController = null;
      }
    }

    // State fields
    this.state = GAME_STATE.MENU;
    this.simTime = 0;
    this.tickCount = 0;
    this.hitstopTimer = 0;
    this.timeScale = 1.0;
    this.waveIndex = 0;
    this.defeatedIds = [];
    this.seenSecretIds = new Set();
    this.projectiles = [];
    this.hazards = [];
    this.activeHitboxes = [];
    this.frameEvents = [];
    this.props = this.arenaSim?.destructibles || [];
    this.learning = createInitialLearningState();
    this.lastInputDevice = 'kbm';
    this.lastChat = '';
    this.runMetrics = { grabsLanded: 0, grabAttempts: 0, majorFixturesDestroyed: 0, qaDevkitSmashed: false };
    this.phase2SeenThisSession = false;
    this._pendingNextWaveTimer = 0;
    this._pendingCinematicActive = false;

    // Compatible registry wrappers for VFX / HUD / QA
    this.attacksP1 = this.p1Registry;
    this.attacksP2 = this.p2Registry;
    this.employees = this.rosterReg;

    // Build initial lineup from REAL ProgressionManager + EmployeeRosterRegistry
    this.roster = [];
    this.brain = null;
    this.employee = null;
    this.boss = this._syncBossView();

    this._buildRunLineup();
    this._spawnEmployeeAtIndex(this._resolveInitialWaveIndex());
    this._bindInternalEvents();
  }

  _bindInternalEvents() {
    // Maren (#10) / Kyle (#13) mandatory Phase 2 survival override from @51 EmployeeBrain!
    this.bus.on('employee_force_phase2', (payload = {}) => {
      if (this.boss.phase === 1 && this.state === GAME_STATE.FIGHTING) {
        const empId = payload.employeeId || this.employee?.id || '';
        const reason = String(empId).includes('maren') ? 'maren_override' : 'kyle_speedrun_push';
        this.triggerPhase2({ reason, forcedByEmployeeId: empId });
      }
    });

    // Hank's Floor Buffer Hazard Clear
    this.bus.on('hazard:clear', (payload = {}) => {
      const cx = payload.x ?? this.employee?.x ?? 0;
      const cz = payload.z ?? this.employee?.z ?? 0;
      const r = payload.radius ?? 5.5;
      this.hazards = this.hazards.filter((h) => Math.hypot((h.x || 0) - cx, (h.z || 0) - cz) > r);
    });

    // Employee-spawned projectiles & hazards (Priya mines, Elena clones, Sora bolts, Quinn seals)
    this.bus.on(EVENTS.PROJECTILE_SPAWN, (p) => {
      if (!p || p._fromSim) return;
      if (p.owner === 'employee') {
        this.projectiles.push({
          ...p,
          _fromSim: true,
          id: p.id || `emp_proj_${this.tickCount}_${this.projectiles.length}`,
          x: p.x ?? p.pos?.x ?? this.employee?.x ?? 0,
          y: p.y ?? p.pos?.y ?? 1.1,
          z: p.z ?? p.pos?.z ?? this.employee?.z ?? 0,
          vx: p.vx ?? p.vel?.x ?? 0,
          vz: p.vz ?? p.vel?.z ?? 0,
          radius: p.radius ?? 0.55,
          damage: p.damage ?? 28,
          poiseDamage: p.poiseDamage ?? 10,
          life: p.life ?? p.duration ?? 2.2,
          color: p.color || '#ff5566',
        });
      }
    });

    // Propagate boss phase 2 trigger from BossController
    this.bus.on(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, (payload = {}) => {
      if (!payload._handledBySim) {
        this.triggerPhase2({
          reason: payload.reason || 'half_health',
          forcedByEmployeeId: payload.forcedByEmployeeId || null,
          alreadyEmitted: true,
        });
      }
    });
  }

  _buildRunLineup() {
    const runPlan = this.progression?.buildRunPlan?.(this.runConfig.runNumber) || null;
    const lastDefeatedBy = this.progression?.getLastDefeatedBy?.() || this.progression?.state?.lastDefeatedBy || null;
    const practiceEmpId = this.runConfig.practice ? this.query.empParam : null;

    if (this.rosterReg?.buildRunLineup) {
      try {
        const built = this.rosterReg.buildRunLineup({
          runNumber: this.runConfig.runNumber,
          runPlan,
          lastDefeatedBy,
          practiceEmployeeId: practiceEmpId,
        });
        if (Array.isArray(built) && built.length > 0) {
          this.roster = built;
          return;
        }
      } catch (err) {
        this.errors.push(`[roster.buildRunLineup] ${err?.message || err}`);
      }
    }

    if (this.rosterReg?.getMainLadder) {
      this.roster = this.rosterReg.getMainLadder();
    }
    if (!this.roster || this.roster.length === 0) {
      this.roster = [
        {
          id: 'emp-01-devon',
          index: 1,
          name: 'Devon',
          fullName: 'Devon Park',
          role: 'Summer Intern',
          tenure: '2 wks',
          stats: { maxHp: 280, maxStamina: 100, flasks: 1 },
        },
      ];
    }
  }

  _resolveInitialWaveIndex() {
    const p = this.query.empParam;
    if (!p) return 0;

    // Check roster registry for exact ID, hyphen/underscore alias, or numeric order 1..13
    const found = this.rosterReg?.get?.(p) || this.rosterReg?.getById?.(p) || this.rosterReg?.getByOrder?.(Number(p));
    if (found) {
      const targetId = normalizeCanonicalId(found.id);
      const existingIdx = this.roster.findIndex((r) => normalizeCanonicalId(r.id) === targetId);
      if (existingIdx >= 0) return existingIdx;
      // Inject requested secret or specific opponent at slot 0 for direct launch (?emp=11..13 / ?secret=kyle)
      this.roster = [found, ...this.roster];
      return 0;
    }

    const n = Number(p);
    if (Number.isFinite(n) && n >= 1 && n <= this.roster.length) {
      return n - 1;
    }
    return 0;
  }

  _syncBossView() {
    if (this.bossController) {
      const snap = this.bossController.getSnapshot();
      const b = snap || this.bossController;
      return {
        x: b.x ?? b.pos?.x ?? 0,
        y: b.y ?? b.pos?.y ?? (b.phase === 2 ? WORLD.BOSS_P2_HOVER_Y : 0),
        z: b.z ?? b.pos?.z ?? -6.0,
        vx: b.vx ?? b.vel?.x ?? 0,
        vy: b.vy ?? b.vel?.y ?? 0,
        vz: b.vz ?? b.vel?.z ?? 0,
        yaw: b.yaw ?? b.facingYaw ?? 0,
        facingYaw: b.facingYaw ?? b.yaw ?? 0,
        angularVel: b.angularVel ?? b.yawVelocity ?? 0,
        chairWheelSpin: b.chairWheelSpin ?? b.wheelSpin ?? 0,
        tiltX: b.tiltX ?? b.chairPitch ?? 0,
        tiltZ: b.tiltZ ?? b.chairRoll ?? 0,
        phase: b.phase === 2 ? 2 : 1,
        hp: b.hp ?? 1000,
        maxHp: b.maxHp ?? 1000,
        poise: b.poise ?? 100,
        maxPoise: b.maxPoise ?? 100,
        heat: b.heat ?? 0,
        throttledTimer: b.throttledTimer ?? b.throttleTimer ?? 0,
        overclock: b.overclock ?? b.overclockMeter ?? 0,
        actionState: b.actionState ?? b.state ?? BOSS_ACTION_STATE.IDLE,
        state: b.state ?? b.actionState ?? BOSS_ACTION_STATE.IDLE,
        stateTime: b.stateTime ?? 0,
        invincible: Boolean(b.invincible ?? this.runConfig.bossInvincible),
        activeAttack: b.activeAttack || (b.currentAttack ? {
          attackId: b.currentAttack.id,
          id: b.currentAttack.id,
          name: b.currentAttack.name,
          slot: b.currentAttack.slot,
          stage: b.attackStage || b.state,
          elapsed: b.attackElapsed || 0,
          stageElapsed: b.stateTime || 0,
          delayHeldSec: b.holdDelayElapsed || 0,
        } : null),
        currentAttack: b.currentAttack || null,
        cooldowns: b.cooldowns || {},
        comboStep: b.comboStep ?? 0,
        comboWindowTimer: b.comboWindowTimer ?? 0,
        damageFlash: b.damageFlash ?? 0,
        poseHint: b.poseHint ?? null,
        hoverY: b.hoverY ?? (b.phase === 2 ? WORLD.BOSS_P2_HOVER_Y : 0),
        raw: b,
      };
    }
    const fallback = createInitialBossState(this.runConfig.startPhase, this.runConfig.bossInvincible);
    fallback.x = 0;
    fallback.z = -6.0;
    fallback.heat = 0;
    fallback.throttledTimer = 0;
    return fallback;
  }

  _spawnEmployeeAtIndex(idx) {
    this.waveIndex = Math.max(0, Math.min(idx, Math.max(0, this.roster.length - 1)));
    const empDef = this.roster[this.waveIndex];
    if (!empDef) return;

    const BrainCtor = this.mods.aiBrain?.EmployeeBrain;
    if (BrainCtor) {
      try {
        this.brain = new BrainCtor(empDef, {
          worklink: this.worklinkLearner,
          rng: () => this.rng.next(),
          runNumber: this.runConfig.runNumber,
          isActingCeo: Boolean(empDef.isActingCeo),
          eventBus: this.bus,
        });
        this.employee = this._formatEmployeeFromBrain(empDef, this.brain.state);
        return;
      } catch (err) {
        this.errors.push(`[EmployeeBrain:${empDef.id}] ${err?.message || err}`);
        this.brain = null;
      }
    }

    // Minimal safe fallback only if EmployeeBrain failed to instantiate
    this.employee = {
      id: toHyphenId(empDef.id || `emp-${this.waveIndex + 1}`),
      rawId: empDef.id,
      index: empDef.index ?? empDef.order ?? this.waveIndex + 1,
      name: empDef.name || 'Employee',
      fullName: empDef.fullName || empDef.name || 'Employee',
      role: empDef.role || empDef.title || 'Staff',
      tenure: empDef.tenure || '1 yr',
      def: empDef,
      x: 0,
      y: 0,
      z: 7.5,
      vx: 0,
      vz: 0,
      yaw: Math.PI,
      hp: empDef.stats?.maxHp ?? empDef.maxHp ?? 280,
      maxHp: empDef.stats?.maxHp ?? empDef.maxHp ?? 280,
      stamina: empDef.stats?.maxStamina ?? empDef.maxStamina ?? 100,
      maxStamina: empDef.stats?.maxStamina ?? empDef.maxStamina ?? 100,
      flasks: empDef.stats?.flasks ?? empDef.flasks ?? 1,
      maxFlasks: empDef.stats?.flasks ?? empDef.flasks ?? 1,
      actionState: EMP_ACTION_STATE.IDLE,
      state: 'idle',
      isInvulnerable: false,
      isBlocking: false,
      isParrying: false,
      isExhausted: false,
      isHealing: false,
      healProgress: 0,
      visualFlags: {},
      animState: 'idle',
    };
  }

  _formatEmployeeFromBrain(def, s) {
    return {
      id: toHyphenId(def.id || s.id),
      rawId: def.id || s.id,
      index: def.index ?? def.order ?? this.waveIndex + 1,
      name: def.name || s.name || 'Employee',
      fullName: def.fullName || def.name || s.name || 'Employee',
      role: def.role || def.title || 'Verdant Staff',
      tenure: def.tenure || '',
      def,
      x: s.x ?? 0,
      y: s.y ?? 0,
      z: s.z ?? 7.5,
      vx: s.vx ?? 0,
      vz: s.vz ?? 0,
      yaw: s.yaw ?? Math.PI,
      hp: s.hp ?? 280,
      maxHp: s.maxHp ?? 280,
      stamina: s.stamina ?? 100,
      maxStamina: s.maxStamina ?? 100,
      flasks: s.flasks ?? 1,
      maxFlasks: s.maxFlasks ?? def.stats?.flasks ?? 1,
      actionState: s.actionState || s.state || EMP_ACTION_STATE.IDLE,
      state: s.state || s.actionState || 'idle',
      isInvulnerable: Boolean(s.isInvulnerable),
      isBlocking: Boolean(s.isBlocking),
      isParrying: Boolean(s.isParrying),
      isExhausted: Boolean(s.isExhausted),
      isHealing: Boolean(s.isHealing),
      healProgress: Number(s.healProgress ?? 0),
      animState: s.animState || s.state || 'idle',
      visualFlags: s.visualFlags || {},
      custom: s.custom || {},
      raw: s,
    };
  }

  // --- Campaign / Practice / Rematch Lifecycle ---

  startRun({ practice = false, startPhase = 1, opponentId = null, keepWave = false, skipOpening = false } = {}) {
    this.runConfig.practice = Boolean(practice);
    this.runConfig.bossInvincible = Boolean(practice);
    this.runConfig.startPhase = startPhase === 2 ? 2 : 1;
    this.runConfig.practiceEmployeeId = opponentId || null;
    this._pendingNextWaveTimer = 0;

    if (!keepWave) {
      this.defeatedIds = [];
      this.seenSecretIds.clear();
      this.runMetrics = { grabsLanded: 0, grabAttempts: 0, majorFixturesDestroyed: 0, qaDevkitSmashed: false };
      if (this.progression?.startRun) {
        try {
          this.progression.startRun({
            mode: practice ? 'PRACTICE' : 'CAMPAIGN',
            practice,
            startPhase: this.runConfig.startPhase,
            opponentId,
          });
          this.runConfig.runNumber = this.progression.getRunNumber?.() ?? this.runConfig.runNumber;
        } catch (err) {
          this.errors.push(`[progression.startRun] ${err?.message || err}`);
        }
      }
      if (this.worklinkLearner?.reset) {
        this.worklinkLearner.reset({ runNumber: this.runConfig.runNumber });
      }
      this._buildRunLineup();
      if (opponentId) {
        const found = this.rosterReg?.get?.(opponentId);
        if (found) {
          this.roster = [found, ...this.roster.filter((r) => normalizeCanonicalId(r.id) !== normalizeCanonicalId(found.id))];
          this.waveIndex = 0;
        }
      } else {
        this.waveIndex = this._resolveInitialWaveIndex();
      }
    }

    this._resetArenaAndBossForWave(this.runConfig.startPhase);
    this._spawnEmployeeAtIndex(this.waveIndex);

    this.bus.emit(EVENTS.RUN_STARTED, {
      runNumber: this.runConfig.runNumber,
      practice: this.runConfig.practice,
      rosterIds: this.roster.map((e) => e.id),
      roster: this.roster,
    });

    const shouldPlayOpening = !practice && !keepWave && !skipOpening && !this.query.skipIntro;
    if (shouldPlayOpening && this.onRequestCinematic) {
      this.setState(GAME_STATE.CINEMATIC_OPENING);
      this.onRequestCinematic('opening', {
        runNumber: this.runConfig.runNumber,
        roster: this.roster,
        onComplete: () => this._beginActiveWave(),
      });
    } else {
      this._beginActiveWave();
    }
  }

  _resetArenaAndBossForWave(phase = 1) {
    this.projectiles.length = 0;
    this.hazards.length = 0;
    this.activeHitboxes.length = 0;
    this.physics?.resetCombatState?.({ clearDebris: false, resetProps: false, clearSurfaces: true });

    if (this.bossController) {
      this.bossController.resetForNewEmployee({
        phase,
        invincible: this.runConfig.bossInvincible,
        x: 0,
        z: -6.0,
        yaw: 0,
      });
    }
    this.boss = this._syncBossView();
    this.onPhaseVisual?.(this.boss.phase, true);
  }

  _beginActiveWave() {
    this.setState(GAME_STATE.FIGHTING);
    this.onEmployeeVisual?.(this.employee);
    this.bus.emit(EVENTS.WAVE_STARTED, {
      waveIndex: this.waveIndex,
      totalWaves: this.roster.length,
      employee: this.employee,
      employeeId: this.employee?.id,
    });
  }

  setState(nextState, meta = {}) {
    const prev = this.state;
    if (prev === nextState) return;
    this.state = nextState;
    this.bus.emit(EVENTS.STATE_CHANGED, { prev, next: nextState, state: nextState, meta });
  }

  instantRematch() {
    this.startRun({
      practice: this.runConfig.practice,
      startPhase: this.runConfig.startPhase,
      opponentId: this.runConfig.practiceEmployeeId,
      keepWave: this.state === GAME_STATE.CINEMATIC_DEFEAT && !this.runConfig.practice,
      skipOpening: true,
    });
  }

  setInvincible(inv) {
    this.runConfig.bossInvincible = Boolean(inv);
    if (this.bossController) this.bossController.invincible = Boolean(inv);
    if (this.boss) this.boss.invincible = Boolean(inv);
  }

  triggerPhase2({ reason = 'half_health', forcedByEmployeeId = null, alreadyEmitted = false } = {}) {
    if (this.boss.phase === 2) return;

    // @61 catch: ensure Maren/Kyle forced override clamps survivor HP cleanly so P2 duel always happens!
    if (this.brain && this.employee?.def?.forcesPhase2 && (reason === 'maren_override' || reason === 'kyle_speedrun_push')) {
      const minHp = Math.round(this.brain.state.maxHp * 0.58);
      if (this.brain.state.hp < minHp) {
        this.brain.state.hp = minHp;
        this.employee.hp = minHp;
      }
    }

    if (this.bossController && this.bossController.phase !== 2) {
      if (typeof this.bossController.triggerPhase2 === 'function') {
        this.bossController.triggerPhase2({ reason, forcedByEmployeeId, instant: true });
      } else if (typeof this.bossController.completePhase2Transition === 'function') {
        this.bossController.phase = 2;
        this.bossController.completePhase2Transition();
      }
    }
    this.boss = this._syncBossView();
    this.boss.phase = 2;
    this.learning.witnessedPhase2 = true;
    this.worklinkLearner?.recordPhase2Witnessed?.(this.simTime);

    const firstTime = !this.phase2SeenThisSession;
    this.phase2SeenThisSession = true;

    if (!alreadyEmitted) {
      this.bus.emit(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, {
        firstTime,
        reason,
        forcedByEmployeeId,
        boss: this.boss,
        employee: this.employee,
        _handledBySim: true,
      });
    }

    this.onPhaseVisual?.(2, false);

    if (this.onRequestCinematic && !this._pendingCinematicActive && this.state === GAME_STATE.FIGHTING) {
      const sceneId = firstTime ? 'phase2' : 'phase2fast';
      this.setState(GAME_STATE.CINEMATIC_PHASE2);
      this.onRequestCinematic(sceneId, {
        firstTime,
        reason,
        forcedByEmployeeId,
        employee: this.employee,
        boss: this.boss,
        onComplete: () => {
          this.setState(GAME_STATE.FIGHTING);
          this.bus.emit(EVENTS.BOSS_PHASE_SHIFT_COMPLETE, { boss: this.boss });
        },
      });
    } else {
      this.bus.emit(EVENTS.BOSS_PHASE_SHIFT_COMPLETE, { boss: this.boss });
    }
  }

  // --- 60Hz Fixed-Timestep Simulation Step ---

  step(dt, inputFrame) {
    this.tickCount++;
    this.frameEvents.length = 0;
    if (inputFrame?.device) this.lastInputDevice = inputFrame.device;

    if (this.state !== GAME_STATE.FIGHTING) return;

    // Between-wave brief transition timer
    if (this._pendingNextWaveTimer > 0) {
      this._pendingNextWaveTimer -= dt;
      if (this._pendingNextWaveTimer <= 0) {
        // Boss resets to FULL HP & Phase 1 for every new employee (like a real soulslike boss!)
        this._resetArenaAndBossForWave(this.runConfig.startPhase);
        this._spawnEmployeeAtIndex(this.waveIndex + 1);
        this._beginActiveWave();
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    this.simTime += dt;

    // 1. Step REAL BossController (@19) with FULL 24-attack worldContext callbacks!
    const worldContext = this._createBossWorldContext();
    if (this.bossController) {
      safeCall(
        this.bossController.update.bind(this.bossController),
        [dt, inputFrame, worldContext],
        this.errors,
        'bossController.update'
      );
      this.boss = this._syncBossView();
    }

    // 2. Step Active Boss Hitboxes (swept/multi-frame from P1/P2 plugins)
    this._stepActiveHitboxes(dt);

    // 3. Step Projectiles & Persistent Hazards (runs custom attack onTick callbacks!)
    this._stepProjectilesAndHazards(dt);

    // 4. Step REAL EmployeeBrain (@51) with fair visual-only worldView!
    if (this.brain && this.employee && this.employee.actionState !== EMP_ACTION_STATE.DEAD) {
      const watchingNames = this.roster
        .slice(this.waveIndex + 1)
        .map((r) => r.name || r.id);
      const worldView = {
        time: this.simTime,
        boss: this.boss,
        hazards: this.hazards,
        projectiles: this.projectiles,
        watchingEmployees: watchingNames,
        arenaWallRadius: WORLD.ARENA_WALL_RADIUS ?? 17.6,
        phase: this.boss.phase,
      };
      const out = safeCall(
        this.brain.step.bind(this.brain),
        [dt, worldView, () => this.rng.next()],
        this.errors,
        'employeeBrain.step'
      );
      if (out) {
        this.employee = this._formatEmployeeFromBrain(this.employee.def, out.state || this.brain.state);
        if (Array.isArray(out.events) && out.events.length > 0) {
          this.frameEvents.push(...out.events);
        }
        // Resolve Employee Attack Hitbox -> BossController.takeDamage!
        if (out.activeHitbox) {
          this._resolveEmployeeHitbox(out.activeHitbox);
        }
      }
    }

    // 5. Step PhysicsWorld (@15) debris & entity separation
    if (this.physics?.step) {
      safeCall(
        this.physics.step.bind(this.physics),
        [dt, { boss: this.boss, employee: this.employee }],
        this.errors,
        'physics.step'
      );
    }
    this._enforceSeparation();

    // 6. Check Boss Half-Health Phase 2 & Boss Defeat
    if (this.boss.phase === 1 && this.boss.hp > 0 && this.boss.hp <= this.boss.maxHp * 0.5) {
      this.triggerPhase2({ reason: 'half_health' });
    }
    if (this.boss.hp <= 0 && !this.boss.invincible) {
      this._handleBossDefeated();
    }
  }

  _createBossWorldContext() {
    const self = this;
    return {
      simTime: this.simTime,
      target: this.employee,
      targetPos: this.employee ? { x: this.employee.x, y: this.employee.y || 0, z: this.employee.z } : null,
      arenaRadius: WORLD.ARENA_RADIUS,
      arenaWallRadius: 17.6,
      spawnHitbox(spec) {
        if (!spec) return;
        const hb = {
          ...spec,
          id: spec.id || `hb_${self.tickCount}_${self.activeHitboxes.length}`,
          x: spec.x ?? self.boss.x,
          y: spec.y ?? self.boss.y,
          z: spec.z ?? self.boss.z,
          yaw: spec.yaw ?? self.boss.yaw,
          delay: Math.max(0, Number(spec.hitDelaySec ?? spec.delay ?? 0)),
          life: Math.max(0.05, Number(spec.durationSec ?? spec.duration ?? 0.16)),
          hitEmployee: false,
          hitProps: false,
        };
        if (hb.delay <= 0) {
          self._evaluateBossHitbox(hb);
        }
        if (hb.life > FIXED_DT || hb.delay > 0) {
          self.activeHitboxes.push(hb);
        }
      },
      spawnProjectile(spec) {
        if (!spec) return null;
        const id = spec.id || `proj_${self.tickCount}_${self.projectiles.length}`;
        const p = {
          ...spec,
          id,
          owner: spec.owner || 'boss',
          x: spec.x ?? spec.pos?.x ?? self.boss.x,
          y: spec.y ?? spec.pos?.y ?? 1.2,
          z: spec.z ?? spec.pos?.z ?? self.boss.z,
          vx: spec.vx ?? spec.vel?.x ?? Math.sin(spec.yaw ?? self.boss.yaw) * (spec.speed ?? 18),
          vz: spec.vz ?? spec.vel?.z ?? Math.cos(spec.yaw ?? self.boss.yaw) * (spec.speed ?? 18),
          radius: Number(spec.radius ?? 0.9),
          damage: Number(spec.damage ?? 78),
          poiseDamage: Number(spec.poiseDamage ?? 22),
          life: Number(spec.life ?? spec.duration ?? 2.4),
          color: spec.color || '#ffd452',
          _fromSim: true,
        };
        self.projectiles.push(p);
        self.bus.emit(EVENTS.PROJECTILE_SPAWN, p);
        return id;
      },
      spawnHazard(spec) {
        if (!spec) return null;
        const id = spec.id || `haz_${self.tickCount}_${self.hazards.length}`;
        const h = {
          ...spec,
          id,
          x: spec.x ?? spec.pos?.x ?? self.boss.x,
          y: spec.y ?? spec.pos?.y ?? 0,
          z: spec.z ?? spec.pos?.z ?? self.boss.z,
          radius: Number(spec.radius ?? 3.2),
          damage: Number(spec.damage ?? 64),
          poiseDamage: Number(spec.poiseDamage ?? 24),
          duration: Number(spec.duration ?? spec.life ?? 2.0),
          age: 0,
          detonateAt: spec.detonateAt ?? spec.delay ?? null,
          detonated: false,
          tickInterval: Number(spec.tickInterval ?? 0.45),
          tickAccum: 0,
          color: spec.color || '#00f080',
          _fromSim: true,
        };
        self.hazards.push(h);
        self.bus.emit(EVENTS.HAZARD_SPAWN, h);
        return id;
      },
      spawnTelegraph(spec) {
        if (!spec) return null;
        const id = spec.id || `tel_${self.tickCount}`;
        self.bus.emit(EVENTS.TELEGRAPH_SPAWN, {
          ...spec,
          id,
          pos: spec.pos || { x: spec.x ?? self.boss.x, y: 0.05, z: spec.z ?? self.boss.z },
          x: spec.x ?? spec.pos?.x ?? self.boss.x,
          z: spec.z ?? spec.pos?.z ?? self.boss.z,
          yaw: spec.yaw ?? self.boss.yaw,
        });
        return id;
      },
      applyTargetForce(fx, fz, staminaDrainPerSec = 0) {
        if (!self.brain || !self.employee) return;
        const s = self.brain.state;
        s.x += fx * FIXED_DT;
        s.z += fz * FIXED_DT;
        if (staminaDrainPerSec > 0) {
          s.stamina = Math.max(0, s.stamina - staminaDrainPerSec * FIXED_DT);
        }
      },
      tryGrabTarget(spec = {}) {
        self.runMetrics.grabAttempts++;
        if (!self.brain || !self.employee) return false;
        const reach = Number(spec.radius ?? spec.range ?? 4.2);
        const d = Math.hypot(self.employee.x - self.boss.x, self.employee.z - self.boss.z);
        if (d > reach + 0.6) return false;
        const res = self._damageEmployee({
          attackId: spec.attackId || self.boss.activeAttack?.attackId || 'boss_grab',
          damage: Number(spec.damage ?? 130),
          poiseDamage: Number(spec.poiseDamage ?? 65),
          isGrab: true,
          isUnblockable: true,
          isParryable: false,
        });
        if (res?.connected) {
          self.runMetrics.grabsLanded++;
          self.bus.emit(EVENTS.BOSS_GRAB_CONNECT, { attackId: spec.attackId, boss: self.boss, employee: self.employee });
          self.bus.emit(EVENTS.BOSS_GRAB_SLAM, { attackId: spec.attackId, damage: res.damage, boss: self.boss, employee: self.employee });
          return true;
        }
        return false;
      },
      shatterTargetFlask(antiHealSec = 5.0) {
        if (!self.brain) return false;
        const s = self.brain.state;
        if (s.isHealing) {
          s.isHealing = false;
          s.state = 'hitstun';
          s.stateTimer = 0.6;
          self.bus.emit(EVENTS.EMP_HEAL_INTERRUPTED, { employeeId: self.employee?.id });
        }
        s.antiHealTimer = Math.max(s.antiHealTimer || 0, antiHealSec);
        return true;
      },
      applyTargetDebuff(type, duration = 3.0, mult = 0.7) {
        if (!self.brain) return;
        self.brain.state.debuffs = self.brain.state.debuffs || {};
        self.brain.state.debuffs[type] = { remaining: duration, mult };
      },
      wreckPropsInRadius(x, z, radius = 4.0, force = 80) {
        self._damageArenaProps(x, z, radius, force);
      },
      impulseProps(x, z, radius = 4.0, force = 60) {
        self._damageArenaProps(x, z, radius, force);
      },
    };
  }

  _stepActiveHitboxes(dt) {
    for (let i = this.activeHitboxes.length - 1; i >= 0; i--) {
      const hb = this.activeHitboxes[i];
      if (hb.delay > 0) {
        hb.delay -= dt;
        continue;
      }
      if (!hb.hitEmployee) {
        this._evaluateBossHitbox(hb);
      }
      hb.life -= dt;
      if (hb.life <= 0) this.activeHitboxes.splice(i, 1);
    }
  }

  _evaluateBossHitbox(hb) {
    if (!hb.hitProps && hb.destroysProps !== false) {
      hb.hitProps = true;
      this._damageArenaProps(hb.x, hb.z, Math.max(2.5, hb.radius || 3.5), hb.damage || 60);
    }
    if (!this.employee || this.employee.actionState === EMP_ACTION_STATE.DEAD) return;
    if (!testShapeHitXZ(hb, this.employee.x, this.employee.z, this.employee.def?.stats?.radius ?? 0.52)) return;

    hb.hitEmployee = true;
    const res = this._damageEmployee({
      attackId: hb.attackId || this.boss.activeAttack?.attackId || 'boss_attack',
      damage: Number(hb.damage ?? 80),
      poiseDamage: Number(hb.poiseDamage ?? 32),
      isGrab: Boolean(hb.isGrab),
      isUnblockable: Boolean(hb.unblockable || hb.isUnblockable || hb.isGrab),
      isParryable: hb.parryable !== false && !hb.isGrab && !hb.unblockable,
      isRanged: Boolean(hb.isRanged),
      isBeam: hb.shape === 'beam' || hb.shape === 'line',
      isCounterBait: Boolean(this.boss.activeAttack?.delayHeldSec > 0.14),
    });

    if (res?.parried && this.bossController) {
      // Employee parried our predictable light swing -> Boss takes posture/stagger recoil!
      this.bossController.takeDamage?.({ damage: 0, poiseDamage: 55, attackerId: this.employee.id, reason: 'PARRIED' });
    }
  }

  _damageEmployee(hitSpec) {
    if (!this.employee || this.employee.actionState === EMP_ACTION_STATE.DEAD) return { connected: false };

    let res = null;
    if (this.brain?.applyHit) {
      res = safeCall(
        this.brain.applyHit.bind(this.brain),
        [{ ...hitSpec, bossPhase: this.boss.phase }, this.simTime],
        this.errors,
        'employeeBrain.applyHit'
      );
      if (this.brain.state) {
        this.employee = this._formatEmployeeFromBrain(this.employee.def, this.brain.state);
      }
    } else {
      const dmg = Math.round(hitSpec.damage || 75);
      this.employee.hp = Math.max(0, this.employee.hp - dmg);
      res = { hit: true, connected: true, damage: dmg, reason: 'HIT' };
    }

    const connected = Boolean(res?.hit ?? res?.connected ?? (res?.damage > 0));
    if (connected) {
      const reason = res?.reason || (res?.isRollCatch ? 'ROLL_CATCH' : res?.healInterrupted ? 'HEAL_INTERCEPT' : 'HIT');
      this.hitstopTimer =
        reason === 'GRABBED' || reason === 'GUARD_BREAK' || reason === 'HEAL_INTERCEPT'
          ? 0.115
          : reason === 'ROLL_CATCH' || (res?.damage || 0) >= 95
          ? 0.085
          : 0.045;
      this.bus.emit(EVENTS.HITSTOP, { duration: this.hitstopTimer });
      this.bus.emit(EVENTS.EMP_HIT, {
        employeeId: this.employee.id,
        attackId: hitSpec.attackId,
        damage: Math.round(res?.damage ?? hitSpec.damage ?? 0),
        reason,
        isRollCatch: reason === 'ROLL_CATCH' || Boolean(res?.isRollCatch),
        isCounter: reason === 'HEAL_INTERCEPT' || reason === 'EXHAUSTED_PUNISH',
        pos: { x: this.employee.x, y: 1.0, z: this.employee.z },
      });

      // Notify BossController onHit so overclock/heat/attack plugin onHit hooks fire!
      this.bossController?.notifyAttackHit?.(res, this.employee);

      // Check Employee Defeat!
      if (this.employee.hp <= 0) {
        this._handleEmployeeDefeated(hitSpec.attackId);
      }
    }

    return { ...(res || {}), connected };
  }

  _resolveEmployeeHitbox(hb) {
    if (!hb) return;
    const tx = this.boss.x;
    const tz = this.boss.z;
    const hit = testShapeHitXZ(
      {
        x: hb.x ?? this.employee.x,
        z: hb.z ?? this.employee.z,
        yaw: hb.yaw ?? this.employee.yaw,
        shape: hb.shape || 'circle',
        radius: hb.radius ?? hb.range ?? 2.6,
        offsetForward: hb.offsetForward ?? 1.0,
      },
      tx,
      tz,
      this.boss.phase === 2 ? WORLD.BOSS_P2_RADIUS : WORLD.BOSS_P1_RADIUS
    );
    if (!hit) return;

    const dmg = Number(hb.damage ?? 28);
    const poiseDmg = Number(hb.poiseDamage ?? 10);
    if (this.bossController?.takeDamage) {
      this.bossController.takeDamage({
        damage: this.runConfig.bossInvincible ? 0 : dmg,
        poiseDamage: poiseDmg,
        attackerId: this.employee?.id,
        moveId: hb.moveId || hb.id,
        isCrit: Boolean(hb.isParryCrit || hb.isRiposte),
        pos: { x: tx, y: 1.2, z: tz },
      });
      this.boss = this._syncBossView();
    }
  }

  _stepProjectilesAndHazards(dt) {
    // Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (typeof p.onTick === 'function') {
        safeCall(p.onTick, [p, this, dt], this.errors, `proj:${p.id}`);
      } else {
        p.x += (p.vx || 0) * dt;
        p.z += (p.vz || 0) * dt;
      }
      p.life -= dt;

      if (p.owner === 'employee') {
        if (Math.hypot(this.boss.x - p.x, this.boss.z - p.z) <= (p.radius || 0.6) + 0.95) {
          this._resolveEmployeeHitbox({ x: p.x, z: p.z, radius: p.radius + 0.8, damage: p.damage, poiseDamage: p.poiseDamage });
          this.bus.emit(EVENTS.PROJECTILE_HIT, { id: p.id, target: 'boss', pos: { x: p.x, y: p.y, z: p.z } });
          this.projectiles.splice(i, 1);
          continue;
        }
      } else if (this.employee && this.employee.actionState !== EMP_ACTION_STATE.DEAD) {
        if (Math.hypot(this.employee.x - p.x, this.employee.z - p.z) <= (p.radius || 0.9) + 0.55) {
          this._damageEmployee({
            attackId: p.attackId || p.id,
            damage: p.damage || 78,
            poiseDamage: p.poiseDamage || 22,
            isRanged: true,
            isParryable: false,
          });
          this.bus.emit(EVENTS.PROJECTILE_HIT, { id: p.id, target: 'employee', pos: { x: p.x, y: p.y, z: p.z } });
          if (!p.piercing) {
            this.projectiles.splice(i, 1);
            continue;
          }
        }
      }

      if (p.life <= 0 || Math.hypot(p.x, p.z) > 22) {
        this.bus.emit(EVENTS.PROJECTILE_EXPIRE, { id: p.id, pos: { x: p.x, y: p.y, z: p.z } });
        this.projectiles.splice(i, 1);
      }
    }

    // Persistent Hazards (supports bespoke onTick, delayed detonations, & DoT zones!)
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.age += dt;
      if (typeof h.onTick === 'function') {
        safeCall(h.onTick, [h, this, dt], this.errors, `hazard:${h.id}`);
      }

      if (h.detonateAt != null && !h.detonated && h.age >= h.detonateAt) {
        h.detonated = true;
        this.bus.emit(EVENTS.HAZARD_DETONATE, { id: h.id, kind: h.kind, pos: { x: h.x, y: 0.1, z: h.z }, radius: h.radius });
        this._damageArenaProps(h.x, h.z, h.radius, h.damage || 60);
        if (this.employee && testShapeHitXZ(h, this.employee.x, this.employee.z, 0.55)) {
          this._damageEmployee({ attackId: h.attackId || h.id, damage: h.damage || 84, poiseDamage: h.poiseDamage || 30, isParryable: false });
        }
      } else if (h.detonateAt == null && h.damage > 0) {
        h.tickAccum += dt;
        if (h.tickAccum >= h.tickInterval) {
          h.tickAccum -= h.tickInterval;
          if (this.employee && testShapeHitXZ(h, this.employee.x, this.employee.z, 0.55)) {
            this._damageEmployee({ attackId: h.attackId || h.id, damage: h.damage, poiseDamage: h.poiseDamage || 16, isParryable: false });
          }
        }
      }

      if (h.age >= h.duration) {
        this.bus.emit(EVENTS.HAZARD_EXPIRE, { id: h.id });
        this.hazards.splice(i, 1);
      }
    }
  }

  _damageArenaProps(x, z, radius, damage) {
    if (!this.mods.arenaLayout?.damageDestructiblesInRadius || !this.arenaSim) return;
    const hit = this.mods.arenaLayout.damageDestructiblesInRadius(this.arenaSim, x, z, radius, damage);
    if (Array.isArray(hit)) {
      for (const p of hit) {
        if (p.justDestroyed) {
          this.learning.propsWrecked++;
          this.runMetrics.majorFixturesDestroyed++;
          if (String(p.id).includes('devkit')) this.runMetrics.qaDevkitSmashed = true;
          this.bus.emit(EVENTS.PROP_DESTROYED, {
            propId: p.id,
            zoneId: p.zoneId,
            pos: { x: p.x, y: 0.8, z: p.z },
            interactiveTrigger: p.interactiveEffect || null,
          });
          if (p.interactiveEffect === 'gpu_oven_thermal_burst') {
            this.bus.emit(EVENTS.ARENA_INTERACTIVE, { kind: 'gpu_oven_thermal_burst', zoneId: p.zoneId, pos: { x: p.x, y: 1.0, z: p.z } });
            if (this.employee && Math.hypot(this.employee.x - p.x, this.employee.z - p.z) < 6.5) {
              this._damageEmployee({ attackId: 'arena_gpu_oven_burst', damage: 95, poiseDamage: 45, isUnblockable: true });
            }
          }
        } else {
          this.bus.emit(EVENTS.PROP_DAMAGED, { propId: p.id, zoneId: p.zoneId, hp: p.hp, maxHp: p.maxHp, pos: { x: p.x, y: 0.8, z: p.z } });
        }
      }
    }
  }

  _enforceSeparation() {
    if (!this.employee || !this.boss) return;
    const dx = this.employee.x - this.boss.x;
    const dz = this.employee.z - this.boss.z;
    const d = Math.hypot(dx, dz) || 0.001;
    const minDist = 1.45;
    if (d < minDist) {
      const push = (minDist - d) * 0.5;
      const nx = dx / d;
      const nz = dz / d;
      if (this.brain?.state) {
        this.brain.state.x += nx * push;
        this.brain.state.z += nz * push;
        this.employee.x = this.brain.state.x;
        this.employee.z = this.brain.state.z;
      }
      if (this.bossController?.pos) {
        this.bossController.pos.x -= nx * push * 0.35;
        this.bossController.pos.z -= nz * push * 0.35;
      }
    }
  }

  _handleEmployeeDefeated(killerAttackId) {
    const e = this.employee;
    if (!e) return;
    e.actionState = EMP_ACTION_STATE.DEAD;
    this.hitstopTimer = 0.22;
    this.defeatedIds.push(e.id);

    this.bus.emit(EVENTS.EMP_DEAD, { employeeId: e.id, employee: e, killerAttackId, pos: { x: e.x, y: 1.0, z: e.z } });
    this.bus.emit(EVENTS.WAVE_CLEARED, { waveIndex: this.waveIndex, employee: e });

    // Check dynamic mid-run Secret Boss injection (Quinn Auditor / Hank Building Ops / Kyle QA!)
    if (!this.runConfig.practice && this.rosterReg?.checkDynamicSecretTrigger) {
      const totalProps = Math.max(1, this.props.length);
      const dyn = this.rosterReg.checkDynamicSecretTrigger(
        {
          grabsLanded: this.runMetrics.grabsLanded,
          grabAttempts: this.runMetrics.grabAttempts,
          destructionRatio: this.learning.propsWrecked / totalProps,
          majorFixturesDestroyed: this.runMetrics.majorFixturesDestroyed,
          qaDevkitSmashed: this.runMetrics.qaDevkitSmashed,
          runNumber: this.runConfig.runNumber,
        },
        this.seenSecretIds
      );
      if (dyn?.employee && !this.roster.some((r) => normalizeCanonicalId(r.id) === normalizeCanonicalId(dyn.employee.id))) {
        this.seenSecretIds.add(dyn.employee.id);
        this.roster.splice(this.waveIndex + 1, 0, dyn.employee);
        this.bus.emit(EVENTS.SECRET_TRIGGERED, { secretId: dyn.employee.id, employeeId: dyn.employee.id, reason: dyn.reason });
      }
    }

    if (this.waveIndex + 1 >= this.roster.length) {
      // VICTORY — "You're the only one here."
      this.setState(GAME_STATE.CINEMATIC_VICTORY);
      this.progression?.finishRun?.('victory', { defeatedCount: this.defeatedIds.length, elapsedSec: this.simTime });
      this.bus.emit(EVENTS.RUN_ENDED, { victory: true, runNumber: this.runConfig.runNumber, defeatedCount: this.defeatedIds.length });
      if (this.onRequestCinematic) {
        this.onRequestCinematic('victory', {
          runNumber: this.runConfig.runNumber,
          defeatedCount: this.defeatedIds.length,
          totalRoster: this.roster.length,
          elapsedSec: this.simTime,
        });
      }
    } else {
      this._pendingNextWaveTimer = 1.15;
    }
  }

  _handleBossDefeated() {
    this.setState(GAME_STATE.CINEMATIC_DEFEAT);
    const killerId = this.employee?.id || 'emp-01-devon';
    this.progression?.finishRun?.('defeat', { defeatedBy: killerId, defeatedCount: this.defeatedIds.length, elapsedSec: this.simTime });
    this.bus.emit(EVENTS.BOSS_DEAD, { killerId, boss: this.boss });
    this.bus.emit(EVENTS.RUN_ENDED, { victory: false, defeatedBy: killerId, runNumber: this.runConfig.runNumber });
    if (this.onRequestCinematic) {
      this.onRequestCinematic('defeat', {
        killerId,
        employee: this.employee,
        fromPhase2: this.boss.phase === 2,
        runNumber: this.runConfig.runNumber,
        defeatedCount: this.defeatedIds.length,
        totalRoster: this.roster.length,
        elapsedSec: this.simTime,
      });
    }
  }

  getQATelemetry(perfStats, extraMeta = {}) {
    const b = this.boss;
    const e = this.employee;
    const learnSnap = this.worklinkLearner?.getSnapshot?.() || {
      spamScore: this.learning.spamScore,
      mostSpammedAttack: this.learning.mostSpammedAttackId,
      witnessedPhase2: this.learning.witnessedPhase2,
    };

    return {
      // Nested ARCHITECTURE.md schema
      ready: true,
      version: APP_VERSION,
      simTick: this.tickCount,
      sceneState: this.state,
      mode: this.runConfig.practice ? 'PRACTICE' : 'CAMPAIGN',
      runCount: this.runConfig.runNumber,
      phase: b.phase,
      boss: {
        hp: Math.round(b.hp),
        maxHp: b.maxHp,
        poise: Math.round(b.poise),
        maxPoise: b.maxPoise,
        heat: Math.round(b.heat || 0),
        x: Number((b.x || 0).toFixed(2)),
        y: Number((b.y || 0).toFixed(2)),
        z: Number((b.z || 0).toFixed(2)),
        yaw: Number((b.yaw || 0).toFixed(2)),
        state: b.actionState,
        currentAttack: b.activeAttack?.attackId || null,
        invincible: Boolean(b.invincible),
      },
      employee: e
        ? {
            id: e.id,
            rawId: e.rawId,
            index: e.index,
            name: e.name,
            role: e.role,
            hp: Math.round(e.hp),
            maxHp: e.maxHp,
            stamina: Math.round(e.stamina),
            maxStamina: e.maxStamina,
            flasks: e.flasks,
            x: Number((e.x || 0).toFixed(2)),
            y: Number((e.y || 0).toFixed(2)),
            z: Number((e.z || 0).toFixed(2)),
            yaw: Number((e.yaw || 0).toFixed(2)),
            state: e.actionState,
            exhausted: Boolean(e.isExhausted),
            healing: Boolean(e.isHealing),
          }
        : null,
      activeHazards: this.hazards.length + this.projectiles.length,
      worklink: {
        aliveCount: Math.max(0, this.roster.length - this.defeatedIds.length),
        totalCount: this.roster.length,
        learningSnapshot: learnSnap,
        lastChat: this.lastChat,
      },
      inputMode: this.lastInputDevice,
      cinematic: extraMeta.cinematic || { playing: false, sceneId: null, canSkip: true },
      loadedPlugins: {
        p1: this.p1Registry?.getAll?.().map((a) => a.id) || [],
        p2: this.p2Registry?.list?.().map((a) => a.id) || this.p2Registry?.getAll?.().map((a) => a.id) || [],
        employees: this.rosterReg?.listAll?.().map((emp) => emp.id) || [],
        zones: extraMeta.zones || [],
        extras: extraMeta.extras || [],
        errors: this.errors.slice(0, 30),
      },
      audio: extraMeta.audio || null,
      perf: perfStats,

      // Flat buildQATelemetry() schema compatibility (@11 / @95 / @99)
      gameState: this.state,
      simTime: Number(this.simTime.toFixed(3)),
      tick: this.tickCount,
      runNumber: this.runConfig.runNumber,
      practice: this.runConfig.practice,
      bossHP: Math.round(b.hp),
      bossMaxHP: b.maxHp,
      bossOverclock: Math.round(b.overclock || 0),
      bossAction: b.actionState,
      bossAttackId: b.activeAttack?.attackId || null,
      bossPos: { x: Number((b.x || 0).toFixed(2)), y: Number((b.y || 0).toFixed(2)), z: Number((b.z || 0).toFixed(2)), yaw: Number((b.yaw || 0).toFixed(2)) },
      waveIndex: this.waveIndex,
      totalWaves: this.roster.length,
      defeatedCount: this.defeatedIds.length,
      empId: e?.id || null,
      empName: e?.name || null,
      empHP: e ? Math.round(e.hp) : 0,
      empMaxHP: e?.maxHp || 0,
      empStamina: e ? Math.round(e.stamina) : 0,
      empFlasks: e?.flasks || 0,
      empAction: e?.actionState || null,
      empPos: e ? { x: Number((e.x || 0).toFixed(2)), y: 0, z: Number((e.z || 0).toFixed(2)) } : { x: 0, y: 0, z: 0 },
      activeProjectiles: this.projectiles.length,
      inputDevice: this.lastInputDevice,
      p1AttacksLoaded: this.p1Registry?.getAll?.().length || 0,
      p2AttacksLoaded: this.p2Registry?.list?.().length || this.p2Registry?.getAll?.().length || 0,
      employeesLoaded: this.rosterReg?.listAll?.().length || 0,
    };
  }
}

// ---------------------------------------------------------------------------
// 4. Master Browser Boot Function (called by index.html)
// ---------------------------------------------------------------------------

export async function boot() {
  // Each step keeps the page busy, so the bar moves on and is drawn before the step begins
  const setStatus = (m, percent) => {
    if (typeof window === 'undefined') return Promise.resolve();
    window.__setBootProgress?.(percent, m);
    return new Promise((resolve) => {
      const late = setTimeout(resolve, 80); // a hidden tab draws nothing
      requestAnimationFrame(() => setTimeout(() => { clearTimeout(late); resolve(); }, 0));
    });
  };

  await setStatus('Loading the penthouse…', 24);
  const query = parseBootQuery();
  await loadAvailableFileSet(true);

  const [subRes, pluginRes] = await Promise.all([
    loadBrowserSubsystems(),
    loadAllSimPlugins(),
  ]);

  const errors = [...subRes.errors, ...pluginRes.errors];
  const mods = subRes.modules;

  // 1. Font Pre-Warming (@18 — fast 250ms cap so boot stays snappy!)
  const fontsPromise = mods.runtimeGuard?.ensureFontsReady
    ? safeCall(mods.runtimeGuard.ensureFontsReady, [250], errors, 'runtimeGuard.ensureFontsReady')
    : Promise.resolve();

  const bus = new EventBus();
  const rng = createRng(query.seed);

  // 2. Canonical DOM Roots (defensive alias lookup — zero null mounts!)
  const canvas = findRoot('game-canvas');
  const roots = {
    canvas,
    hud: findRoot('boss-hud-root', 'hud-layer'),
    worklink: findRoot('worklink-root', 'meeting-layer'),
    cinematic: findRoot('cinematic-letterbox', 'cinematic-layer'),
    overlays: findRoot('overlays-root', 'overlay-layer'),
    menus: findRoot('menus-root', 'menu-layer'),
  };

  // 3. Progression Manager (@17) — attach EventBus + Debug Hooks immediately!
  let progression = null;
  if (mods.progression?.createProgressionManager) {
    try {
      progression = mods.progression.createProgressionManager();
      progression.attachEventBus?.(bus);
      if (typeof window !== 'undefined') progression.attachDebugHooks?.(window);
    } catch (err) {
      errors.push(`[progression] ${err?.message || err}`);
    }
  }

  // 4. Load ALL 24 Real Bespoke Attack Plugins & ALL 13 Real Employees IN PARALLEL!
  await setStatus('Loading 24 attacks and 13 employees…', 44);
  const [p1Registry, p2Registry, rosterReg] = await Promise.all([
    pluginRes.p1Registry?.loadP1Attacks
      ? pluginRes.p1Registry.loadP1Attacks().catch((err) => { errors.push(`[p1Registry] ${err?.message || err}`); return null; })
      : null,
    pluginRes.p2Registry?.loadP2AttackRegistry
      ? pluginRes.p2Registry.loadP2AttackRegistry().catch((err) => { errors.push(`[p2Registry] ${err?.message || err}`); return null; })
      : null,
    mods.employeeRoster?.loadEmployeeRoster
      ? mods.employeeRoster.loadEmployeeRoster().catch((err) => { errors.push(`[employeeRoster] ${err?.message || err}`); return null; })
      : null,
    fontsPromise,
  ]);

  // 5. WebGL2 Renderer (@12) + AdaptivePerfGovernor (@18)
  await setStatus('Preparing the picture…', 47);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06090e);
  scene.fog = new THREE.FogExp2(0x06090e, 0.014);

  let gameRenderer = null;
  let webglRenderer = null;
  const rendererMod = mods.renderer || mods.rendererAlt;
  if (rendererMod?.createRenderer) {
    try {
      gameRenderer = rendererMod.createRenderer(canvas, {
        width: window.innerWidth,
        height: window.innerHeight,
      });
      webglRenderer = gameRenderer.renderer;
      safeCall(gameRenderer.applyEnvironment?.bind(gameRenderer), [scene, query.phase], errors, 'renderer.applyEnvironment');
      safeCall(gameRenderer.setupLighting?.bind(gameRenderer), [scene], errors, 'renderer.setupLighting');
      safeCall(gameRenderer.attachEventBus?.bind(gameRenderer), [bus], errors, 'renderer.attachEventBus');
    } catch (err) {
      errors.push(`[renderer] ${err?.message || err}`);
      gameRenderer = null;
    }
  }
  if (!gameRenderer) {
    webglRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    webglRenderer.setSize(window.innerWidth, window.innerHeight, false);
    webglRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    webglRenderer.toneMappingExposure = 1.15;
    webglRenderer.shadowMap.enabled = true;
    webglRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x0b1a14, 0.8));
    const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
    key.position.set(10, 18, 12);
    key.castShadow = true;
    scene.add(key);
  }

  // 6. Dual-Camera System (@14)
  let cameraSystem = null;
  if (mods.camera?.createCameraSystem) {
    try {
      cameraSystem = mods.camera.createCameraSystem();
      cameraSystem.attachEventBus?.(bus);
      cameraSystem.setAspect?.(window.innerWidth / Math.max(1, window.innerHeight), 16 / 9);
    } catch (err) {
      errors.push(`[camera] ${err?.message || err}`);
    }
  }
  const fallbackCamera = new THREE.PerspectiveCamera(52, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 200);
  fallbackCamera.position.set(0, 4.2, -13.5);
  fallbackCamera.lookAt(0, 1.4, 2);

  // 7. Prism Penthouse Arena (@66 + ALL 7 Zones + @74 Materials + @81 Inworld + @2 3D WorkLink Jumbotron!)
  await setStatus('Building the penthouse…', 51);
  let arenaMaterials = null;
  if (mods.arenaMaterials?.createArenaMaterials) {
    try {
      arenaMaterials = mods.arenaMaterials.createArenaMaterials(THREE, webglRenderer);
    } catch (err) {
      errors.push(`[arenaMaterials] ${err?.message || err}`);
    }
  }

  let inworldGraphics = null;
  if (mods.inworldGraphics?.createInworldGraphicsManager) {
    try {
      inworldGraphics = mods.inworldGraphics.createInworldGraphicsManager({ THREE, bus });
    } catch (err) {
      errors.push(`[inworldGraphics] ${err?.message || err}`);
    }
  }

  let arenaManager = null;
  if (mods.arenaManager?.createArenaManager) {
    try {
      arenaManager = mods.arenaManager.createArenaManager({
        THREE,
        scene,
        renderer: webglRenderer,
        bus,
        materials: arenaMaterials,
        inworldGraphics: inworldGraphics || mods.inworldGraphics,
      });
      await arenaManager.init();
      const bTex = gameRenderer?.getBroadcastTexture?.();
      if (bTex) arenaManager.setBroadcastTexture?.(bTex);
    } catch (err) {
      errors.push(`[arenaManager] ${err?.message || err}`);
      arenaManager = null;
    }
  }

  // 8. Boss 3D Assembly (@20 P1 + @21 Chair w/ groundOrigin:true + @22 P2 Seraph + @23 BossAnimator!)
  await setStatus('Getting Jett Mercer ready…', 61);
  let bossP1Visual = null;
  let bossChairVisual = null;
  let bossP2Visual = null;
  let bossAnim = null;
  const bossFallbackRoot = new THREE.Group();

  if (mods.chairModel?.createChairModel) {
    try {
      bossChairVisual = mods.chairModel.createChairModel(THREE, { groundOrigin: true });
    } catch (err) {
      errors.push(`[chairModel] ${err?.message || err}`);
    }
  }
  if (mods.bossModelP1?.createBossP1Model) {
    try {
      bossP1Visual = mods.bossModelP1.createBossP1Model(THREE);
    } catch (err) {
      errors.push(`[bossModelP1] ${err?.message || err}`);
    }
  }
  if (mods.bossModelP2?.createBossP2Model) {
    try {
      bossP2Visual = mods.bossModelP2.createBossP2Model(THREE);
    } catch (err) {
      errors.push(`[bossModelP2] ${err?.message || err}`);
    }
  }

  if (mods.bossAnim?.createBossAnimator && (bossP1Visual || bossP2Visual)) {
    try {
      bossAnim = mods.bossAnim.createBossAnimator(THREE, {
        p1: bossP1Visual,
        chair: bossChairVisual,
        p2: bossP2Visual,
      });
      if (bossAnim.rootGroup) {
        scene.add(bossAnim.rootGroup);
      }
    } catch (err) {
      errors.push(`[bossAnim] ${err?.message || err}`);
      bossAnim = null;
    }
  }

  if (!bossAnim) {
    // Graceful direct mount if BossAnimator unavailable
    if (bossChairVisual?.group && bossP1Visual?.group && typeof bossChairVisual.mountRider === 'function') {
      bossChairVisual.mountRider(bossP1Visual.group);
      bossFallbackRoot.add(bossChairVisual.group);
    } else {
      if (bossChairVisual?.group) bossFallbackRoot.add(bossChairVisual.group);
      if (bossP1Visual?.group) bossFallbackRoot.add(bossP1Visual.group);
    }
    if (bossP2Visual?.group) {
      bossP2Visual.group.visible = false;
      bossFallbackRoot.add(bossP2Visual.group);
    }
    scene.add(bossFallbackRoot);
  }

  // 9. GPU VFX Manager (@16) + ALL 24 Bespoke Attack Shaders!
  await setStatus('Getting the attacks ready…', 66);
  let vfx = null;
  if (mods.vfx?.createVFXManager) {
    try {
      vfx = mods.vfx.createVFXManager(scene, { renderer: gameRenderer, THREE });
      vfx.attachRenderer?.(gameRenderer);
      vfx.bindEventBus?.(bus);
      gameRenderer?.attachVfx?.(vfx);
    } catch (err) {
      errors.push(`[vfx] ${err?.message || err}`);
      vfx = null;
    }
  }

  // Register ALL 12 P1 & ALL 12 P2 bespoke GLSL visuals cleanly via VFXManager (@16 handles all 24 with 0-DC idle sleep!)
  if (vfx && p1Registry) {
    safeCall(() => p1Registry.mountAllVisuals?.(vfx), [], errors, 'p1.mountAllVisuals');
    safeCall(() => vfx.registerAttackRegistry?.(p1Registry, { bossModel: bossP1Visual }), [], errors, 'vfx.regP1');
  }
  if (vfx && p2Registry) {
    safeCall(() => vfx.registerAttackRegistry?.(p2Registry, { bossModel: bossP2Visual }), [], errors, 'vfx.regP2');
  }

  // Real-time 30Hz Obsidian Marble Planar Mirror Reflections (@12 — 1 draw call!)
  let planarReflection = null;
  if (mods.planarReflection?.createPlanarReflection) {
    planarReflection = safeCall(
      () => {
        const pr = mods.planarReflection.createPlanarReflection({ THREE, scene, renderer: gameRenderer || webglRenderer, bus });
        gameRenderer?.attachPlanarReflection?.(pr);
        return pr;
      },
      [],
      errors,
      'planarReflection'
    );
  }

  // 10. Core Simulation (Auto-adopts REAL @11 src/sim/game-engine.js with shared EventBus + all 24 attacks + all 13 EmployeeBrains!)
  const worklinkLearner = mods.worklinkLearning?.WorkLinkLearning
    ? new mods.worklinkLearning.WorkLinkLearning({ runNumber: query.run })
    : null;

  let sim = null;
  let isExternalGameEngine = false;
  if (mods.gameEngine?.createGameEngine) {
    try {
      sim = await mods.gameEngine.createGameEngine({
        eventBus: bus,
        bus,
        seed: query.seed,
        p1Registry,
        p2Registry,
        employees: rosterReg,
        rosterReg,
        EmployeeBrain: mods.aiBrain?.EmployeeBrain || null,
        worklinkLearning: worklinkLearner,
        progression,
        arenaProps: mods.arenaLayout?.INITIAL_DESTRUCTIBLES || null,
        runConfig: {
          practice: query.practice,
          bossInvincible: query.practice,
          startPhase: query.phase,
          runNumber: query.run,
          skipIntro: query.skipIntro,
          seed: query.seed,
        },
      });
      isExternalGameEngine = Boolean(sim);
    } catch (err) {
      errors.push(`[gameEngine] ${err?.message || err}`);
      sim = null;
      isExternalGameEngine = false;
    }
  }
  if (!sim) {
    sim = new ProductionSimOrchestrator({
      query,
      bus,
      rng,
      mods,
      errors,
      progression,
      p1Registry,
      p2Registry,
      rosterReg,
    });
  }

  // Unified safe helpers bridging BOTH @11 GameEngine & ProductionSimOrchestrator cleanly!
  const setSimState = (nextState, meta = {}) => {
    if (typeof sim.setState === 'function') {
      sim.setState(nextState, meta);
    } else if (nextState === GAME_STATE.MENU && typeof sim.returnToMenu === 'function') {
      sim.returnToMenu();
    } else if (nextState === GAME_STATE.PAUSED && typeof sim.setPaused === 'function') {
      sim.setPaused(true);
    } else if (nextState === GAME_STATE.FIGHTING && sim.state === GAME_STATE.PAUSED && typeof sim.setPaused === 'function') {
      sim.setPaused(false);
    } else if (typeof sim._setState === 'function') {
      sim._setState(nextState, meta);
    } else {
      const prev = sim.state;
      sim.state = nextState;
      bus.emit(EVENTS.STATE_CHANGED, { prev, next: nextState, state: nextState, meta });
    }
  };

  const setSimInvincible = (inv) => {
    const flag = Boolean(inv);
    if (typeof sim.setInvincible === 'function') {
      sim.setInvincible(flag);
    } else {
      if (sim.runConfig) sim.runConfig.bossInvincible = flag;
      if (sim.boss) sim.boss.invincible = flag;
      if (sim.bossController) sim.bossController.invincible = flag;
    }
  };

  // 11. Employee 3D Visual Rig (@65) + Deployables VFX (@55) + Kyle Spectacle (@64) + Debris (@15) + Severance Relics (@58)
  const empContainer = new THREE.Group();
  scene.add(empContainer);
  let empRig = null;
  let empRigId = null;
  let empBatch = null;
  const prebuiltRigs = new Map(); // id -> { rig, group, batch }

  const rebuildEmployeeRig = (emp) => {
    const id = emp?.id || emp?.rawId || 'emp-01-devon';
    if (id === empRigId && empRig) return;
    empRigId = id;
    if (empBatch) gameRenderer.releaseRig(empBatch);
    empBatch = null;
    if (empRig?.dispose) safeCall(empRig.dispose.bind(empRig), [], errors, 'empRig.dispose');
    while (empContainer.children.length) empContainer.remove(empContainer.children[0]);
    empRig = null;

    const ready = prebuiltRigs.get(toHyphenId(id));
    if (ready) {
      // built and drawn once while loading, so his entrance doesn't stop the picture
      prebuiltRigs.delete(toHyphenId(id));
      empRig = ready.rig;
      empBatch = ready.batch;
      empContainer.add(ready.group);
      return;
    }

    if (mods.employeeRig?.createEmployeeRig) {
      try {
        empRig = mods.employeeRig.createEmployeeRig(emp?.def || id, { THREE });
        const meshGroup = empRig?.group || empRig?.root || empRig;
        if (meshGroup?.isObject3D) {
          empContainer.add(meshGroup);
          empBatch = gameRenderer?.batchRig?.(meshGroup, 'EmployeeBatch') || null;
        }
      } catch (err) {
        errors.push(`[employeeRig:${id}] ${err?.message || err}`);
      }
    }
  };

  let depVfx = null;
  if (mods.employeeDeployablesVfx?.createEmployeeDeployablesVFX) {
    depVfx = safeCall(() => mods.employeeDeployablesVfx.createEmployeeDeployablesVFX(THREE, scene), [], errors, 'deployablesVfx');
  }

  let kyleVfx = null;
  if (mods.kyleSpectacle?.KyleSpectacleVFX) {
    kyleVfx = safeCall(() => new mods.kyleSpectacle.KyleSpectacleVFX(THREE, scene, bus), [], errors, 'kyleSpectacle');
  }

  let debrisRenderer = null;
  if (mods.debrisRenderer?.createDebrisRenderer) {
    debrisRenderer = safeCall(
      () => mods.debrisRenderer.createDebrisRenderer({ scene, physics: sim.physics || null, bus }),
      [],
      errors,
      'debrisRenderer'
    );
  }

  let severanceRelics = null;
  let severanceRelicsVfx = null;
  // The fallen badges are run and drawn by extras-hub.js. A second director here said every line twice and drew every badge twice.
  if (severanceRelics && mods.severanceRelicsVfx?.createSeveranceRelicRenderer) {
    severanceRelicsVfx = safeCall(() => mods.severanceRelicsVfx.createSeveranceRelicRenderer(scene), [], errors, 'severanceRelicsVfx');
  }

  // 12. Composure Engine & HR Severance Receipt Card (@52)
  let composureEngine = null;
  let severanceCard = null;
  if (mods.composureEngine?.createComposureEngine) {
    composureEngine = safeCall(() => {
      const c = mods.composureEngine.createComposureEngine();
      c.attach?.(bus);
      return c;
    }, [], errors, 'composureEngine');
  }
  if (mods.severanceCard?.createSeveranceCardUI) {
    severanceCard = safeCall(() => mods.severanceCard.createSeveranceCardUI({ bus, root: roots.overlays }), [], errors, 'severanceCard');
  }

  // 13. Real Input Manager (@13 — KB+M + Gamepad 6x2 Tap/Hold + Feint + Taunt + Rumble)
  let inputManager = null;
  if (mods.input?.InputManager) {
    try {
      inputManager = new mods.input.InputManager({
        canvas: roots.canvas,
        eventBus: bus,
        sceneState: sim.state,
      });
    } catch (err) {
      errors.push(`[input] ${err?.message || err}`);
    }
  }

  // 14. Spatial Audio Engine (@88–@94 — non-blocking submodule load so first frame paints immediately!)
  await setStatus('Loading voices and sounds…', 70);
  const audioManager = mods.audio?.audioManager || null;
  if (audioManager?.init) {
    const initP = safeCall(
      audioManager.init.bind(audioManager),
      [{ eventBus: bus, bus, muted: query.muted }],
      errors,
      'audio.init'
    );
    Promise.resolve(initP).then(() => {
      if (typeof audioManager.loadSubmodules === 'function') {
        Promise.resolve(safeCall(audioManager.loadSubmodules.bind(audioManager), [], errors, 'audio.loadSubmodules')).catch(() => {});
      }
    }).catch(() => {});
  }

  // 15. Unified 1:1 WorkLink UI Hub (@75 + @76 + @77 + @78 + @79 + @80 + @24 BossHUD)
  await setStatus('Connecting the call…', 72);
  let uiHub = null;

  const applyPhaseVisual = (phase, instant = false) => {
    const isP2 = phase === 2;
    if (bossP2Visual?.group) bossP2Visual.group.visible = isP2;
    if (bossP2Visual?.root) bossP2Visual.root.visible = isP2;
    if (bossAnim) {
      safeCall(() => bossAnim.setPhase(phase), [], errors, 'bossAnim.setPhase');
    } else {
      if (bossChairVisual?.group) bossChairVisual.group.visible = !isP2;
      if (bossP1Visual?.group) bossP1Visual.group.visible = !isP2;
    }
    arenaManager?.setPhase?.(phase, instant);
    gameRenderer?.setPhase?.(phase, instant);
  };

  // The next run is the one the save says comes next (it goes up after every real win or loss; ?run=N still works).
  const nextRunNumber = () => Math.max(1, Number(progression?.getRunNumber?.()) || query.run);

  const beginSessionRun = ({ practice = false, startPhase = 1, opponentId = null, skipIntro = false, runNumber = nextRunNumber(), invincible = true, aiLearning = true } = {}) => {
    leaveEndScene();
    const numEmp = opponentId != null && /^\d+$/.test(String(opponentId)) ? Number(opponentId) : opponentId;
    if (practice && typeof sim.startPractice === 'function') {
      sim.startPractice({
        phase: startPhase,
        startPhase,
        employeeId: numEmp ?? 1,
        startEmployee: numEmp ?? 1,
        practiceEmployeeId: typeof numEmp === 'string' ? numEmp : null,
        opponentId: numEmp ?? 1,
        invincible,
        bossInvincible: invincible,
        aiLearning,
        skipIntro: true,
        runNumber,
        seed: query.seed,
      });
    } else if (typeof sim.startCampaign === 'function') {
      sim.startCampaign({
        runNumber,
        startPhase,
        phase: startPhase,
        startEmployee: numEmp,
        employeeId: numEmp,
        opponentId: numEmp,
        skipIntro: Boolean(skipIntro),
        skipOpening: Boolean(skipIntro),
        seed: query.seed,
      });
      if (numEmp != null && typeof sim.selectEmployee === 'function') {
        sim.selectEmployee(numEmp, { phase: startPhase, skipEntrance: Boolean(skipIntro) });
      }
      if (startPhase === 2 && sim.boss && sim.boss.phase !== 2 && typeof sim.triggerPhase2 === 'function') {
        sim.triggerPhase2({ instant: true, reason: 'query_phase2' });
      }
    } else if (typeof sim.startRun === 'function') {
      sim.startRun({
        practice,
        bossInvincible: practice,
        startPhase,
        opponentId: numEmp,
        skipIntro: Boolean(skipIntro || practice),
        skipOpening: Boolean(skipIntro || practice),
      });
    }

    if (skipIntro || practice) {
      if (sim.state === GAME_STATE.CINEMATIC_OPENING || sim.state === GAME_STATE.EMPLOYEE_ENTRANCE) {
        if (typeof sim.skipCinematic === 'function') sim.skipCinematic();
        if (sim.state !== GAME_STATE.FIGHTING) setSimState(GAME_STATE.FIGHTING);
      }
      uiHub?.menus?.hide?.();
      uiHub?.setMode?.('combat');
      uiHub?.bossHud?.setVisible?.(true);
    }
    applyPhaseVisual(sim.boss?.phase || startPhase, true);
    if (sim.employee) rebuildEmployeeRig(sim.employee);
  };

  // Ends a running or held end scene before anything new begins, so that nothing of it (speech, pose, camera) runs on.
  const leaveEndScene = () => {
    safeCall(() => cinematics?.abortForRematch?.(), [], errors, 'cinematics.abortForRematch');
    activeCinematicFlag = false;
    uiHub?.setCinematicActive?.(false);
  };

  const triggerRematch = () => {
    leaveEndScene();
    if (typeof sim.instantRematch === 'function') sim.instantRematch(sim.runConfig?.practice ? {} : { runNumber: nextRunNumber() });
    else if (typeof sim.rematch === 'function') sim.rematch();
    else beginSessionRun({ practice: Boolean(sim.runConfig?.practice), startPhase: sim.runConfig?.startPhase || 1, skipIntro: true });
    uiHub?.menus?.hide?.();
    uiHub?.setMode?.('combat');
    uiHub?.bossHud?.setVisible?.(true);
    applyPhaseVisual(sim.boss?.phase || 1, true);
    if (sim.employee) rebuildEmployeeRig(sim.employee);
  };

  const uiCallbacks = {
    startCampaign: (opts = {}) =>
      beginSessionRun({
        practice: false,
        startPhase: 1,
        skipIntro: Boolean(opts.instantRematch || opts.skipOpening || opts.skipIntro),
      }),
    startPractice: (opts = {}) =>
      beginSessionRun({
        practice: true,
        startPhase: opts.startPhase || opts.phase || 1,
        opponentId: opts.opponentId || opts.employeeId || null,
        skipIntro: true,
        invincible: opts.invincible !== false,
        aiLearning: opts.callLearningEnabled !== false,
      }),
    instantRematch: () => triggerRematch(),
    resume: () => {
      if (sim.state === GAME_STATE.PAUSED) {
        setSimState(GAME_STATE.FIGHTING);
        uiHub?.menus?.hide?.();
        uiHub?.setMode?.('combat');
      }
    },
    pause: () => {
      if (sim.state === GAME_STATE.FIGHTING) setSimState(GAME_STATE.PAUSED);
    },
    isFighting: () => sim.state === GAME_STATE.FIGHTING,
    restartFight: () => triggerRematch(),
    openMenu: () => {
      leaveEndScene();
      // The title looks as on the first visit, whatever form and corner the fight ended in
      safeCall(() => sim.returnToMenu?.(), [], errors, 'sim.returnToMenu');
      setSimState(GAME_STATE.MENU);
      applyPhaseVisual(1, true);
      depVfx?.clear?.();
      if (!sim.employee) {
        rebuildEmployeeRig(null);
        empContainer.position.set(0, 0, 0);
        empContainer.rotation.y = 0;
      }
      uiHub?.menus?.showMainMenu?.();
    },
    toggleInvincible: (inv) => setSimInvincible(inv),
    onMenuPreviewChange: ({ phase, opponentId } = {}) => {
      if (phase) applyPhaseVisual(phase, true);
      if (opponentId) {
        const emp = rosterReg?.get?.(opponentId);
        if (emp) rebuildEmployeeRig({ id: toHyphenId(emp.id), def: emp });
      }
    },
  };

  if (mods.worklinkUiHub?.mountWorkLinkUI) {
    try {
      uiHub = await mods.worklinkUiHub.mountWorkLinkUI({
        roots,
        bus,
        progression,
        input: inputManager,
        audio: audioManager,
        renderer: gameRenderer,
        jumbotron: arenaManager?._jumbotronExternal || null,
        attacksP1: p1Registry,
        attacksP2: p2Registry,
        callbacks: uiCallbacks,
        errors,
      });
      if (arenaManager && uiHub?.shell) {
        safeCall(
          () => arenaManager.bindJumbotronUI?.({ worklinkShell: uiHub.shell, meetingTiles: uiHub.tiles, meetingChat: uiHub.chat }),
          [],
          errors,
          'arena.bindJumbotronUI'
        );
      }
    } catch (err) {
      errors.push(`[worklinkUiHub] ${err?.message || err}`);
      uiHub = null;
    }
  }

  // 16. All 5 Film-Grade Directed Cinematics (@82–@87)
  let cinematics = null;
  if (mods.cinematicsIndex?.initCinematics) {
    try {
      const uiHandles = uiHub?.getCinematicsHandles?.() || {};
      cinematics = await mods.cinematicsIndex.initCinematics({
        THREE,
        scene,
        renderer: gameRenderer,
        camera: cameraSystem,
        arena: arenaManager,
        materials: arenaMaterials,
        boss: {
          root: bossAnim?.rootGroup || bossFallbackRoot,
          controller: sim.bossController,
          modelP1: bossP1Visual,
          chair: bossChairVisual,
          modelP2: bossP2Visual,
        },
        bossAnim,
        modelP1: bossP1Visual,
        chairModel: bossChairVisual,
        modelP2: bossP2Visual,
        get employee() {
          return { state: sim.employee, rig: empRig };
        },
        get employeeRig() {
          return empRig;
        },
        vfx,
        audio: audioManager,
        bus,
        sim,
        progression,
        input: inputManager,
        ...uiHandles,
      });
    } catch (err) {
      errors.push(`[cinematics] ${err?.message || err}`);
      cinematics = null;
    }
  }

  // Wire Sim & EventBus -> Visuals & Directed Cinematics Hooks (works cleanly with BOTH GameEngine & fallback!)
  let activeCinematicFlag = false;

  const requestCinematic = (sceneId, payload = {}) => {
    if (!cinematics?.play) {
      payload.onComplete?.();
      sim.completeCinematic?.(sceneId);
      return;
    }
    activeCinematicFlag = true;
    if (roots.cinematic) roots.cinematic.style.display = '';
    uiHub?.setCinematicActive?.(true);
    const enrichedPayload = {
      ...payload,
      onRematch: () => {
        cinematics.stop?.();
        activeCinematicFlag = false;
        uiHub?.setCinematicActive?.(false);
        triggerRematch();
      },
      onPractice: () => {
        cinematics.stop?.();
        activeCinematicFlag = false;
        uiHub?.setCinematicActive?.(false);
        beginSessionRun({ practice: true, startPhase: 1, skipIntro: true });
      },
      onMainMenu: () => {
        cinematics.stop?.();
        activeCinematicFlag = false;
        uiHub?.setCinematicActive?.(false);
        uiCallbacks.openMenu();
      },
    };
    const done = () => {
      activeCinematicFlag = false;
      uiHub?.setCinematicActive?.(false);
      payload.onComplete?.();
      if (sceneId === 'phase2' || sceneId === 'phase2fast') {
        sim.completePhase2Cinematic?.();
      } else {
        sim.completeCinematic?.(sceneId);
      }
      if (sim.state === GAME_STATE.FIGHTING) {
        uiHub?.setMode?.('combat');
        uiHub?.bossHud?.setVisible?.(true);
        hideLetterboxIfFighting();
      }
    };
    try {
      const p = cinematics.play(sceneId, enrichedPayload);
      if (p && typeof p.then === 'function') {
        p.then(done).catch((err) => {
          errors.push(`[cinematics:${sceneId}] ${err?.message || err}`);
          done();
        });
      }
    } catch (err) {
      errors.push(`[cinematics:${sceneId}] ${err?.message || err}`);
      done();
    }
  };

  sim.onPhaseVisual = applyPhaseVisual;
  sim.onEmployeeVisual = (emp) => {
    rebuildEmployeeRig(emp);
    depVfx?.clear?.();
  };
  // The scenes get the real facts of the run, so the end screens don't have to guess them.
  sim.onRequestCinematic = (sceneId, payload = {}) =>
    requestCinematic(sceneId, {
      ...payload,
      killerId: payload.killerId ?? sim.employee?.id ?? 'emp-01-devon',
      defeatedCount: payload.defeatedCount ?? sim.defeatedIds?.length ?? 0,
      totalRoster: payload.totalRoster ?? sim.roster?.length ?? 10,
      elapsedSec: payload.elapsedSec ?? sim.simTime ?? 0,
      ...(/^(victory|defeat)$/.test(sceneId) && !payload.stats && !sim.runConfig?.practice
        ? { stats: progression?.getState?.()?.lastRunSummary || undefined }
        : {}),
    });

  // EventBus bridges keeping visuals, UI combat rail & cinematics 100% locked to GameEngine state!
  const hideLetterboxIfFighting = () => {
    if (activeCinematicFlag) return;
    if (roots.cinematic) {
      roots.cinematic.style.display = 'none';
      roots.cinematic.classList.remove('is-active', 'active', 'visible');
    }
    cinematics?.sequencer?.setLetterbox?.(0);
    cinematics?.sequencer?.hideSkipPrompt?.();
  };

  bus.on(EVENTS.STATE_CHANGED, (ev) => {
    const next = ev?.next || ev?.state;
    if (next === GAME_STATE.FIGHTING && !activeCinematicFlag) {
      uiHub?.menus?.hide?.();
      uiHub?.setMode?.('combat');
      uiHub?.bossHud?.setVisible?.(true);
      hideLetterboxIfFighting();
    }
  });
  bus.on(EVENTS.WAVE_STARTED, (ev) => {
    const emp = ev?.employee || sim.employee;
    if (emp) rebuildEmployeeRig(emp);
    depVfx?.clear?.();
    applyPhaseVisual(sim.boss?.phase || 1, true);
  });
  bus.on(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, () => {
    applyPhaseVisual(2, false);
  });
  bus.on(EVENTS.CINEMATIC_START, (ev) => {
    // GameEngine asks for its scenes itself (sim.onRequestCinematic above). Answering its event as well started every
    // directed scene twice, and the interrupted first start fired all of its critical cues in one frame.
    if (isExternalGameEngine) return;
    if (!ev?.sceneId || activeCinematicFlag) return;
    const rawId = String(ev.sceneId).toLowerCase();
    const resolved =
      rawId === 'opening'
        ? 'opening'
        : rawId === 'phase2' || rawId === 'phase2_full'
        ? ev.payload?.firstTime === false
          ? 'phase2fast'
          : 'phase2'
        : rawId === 'phase2fast' || rawId === 'phase2_short'
        ? 'phase2fast'
        : rawId === 'victory'
        ? 'victory'
        : rawId === 'defeat'
        ? 'defeat'
        : null;
    if (resolved) {
      requestCinematic(resolved, {
        ...(ev.payload || {}),
        employee: sim.employee,
        boss: sim.boss,
        killerId: sim.employee?.id || 'emp-01-devon',
        runNumber: sim.runConfig?.runNumber || query.run,
        defeatedCount: sim.defeatedIds?.length || 0,
        totalRoster: sim.roster?.length || 10,
      });
    }
  });

  // 17. Unified Bonus AAA Systems Hub (@7 — mounted async immediately without delaying first painted 3D frame!)
  let extrasHub = null;
  let gameHandle = null; // becomes window.__GAME__ once loading is really over
  let extrasReady = Promise.resolve();
  if (mods.extrasHub?.createExtrasHub) {
    extrasReady = mods.extrasHub
      .createExtrasHub({
        bus,
        sim,
        THREE,
        scene,
        cameraSystem,
        renderer: gameRenderer,
        bossAnim,
        input: inputManager,
        worklinkShell: uiHub?.shell || null,
        worklinkLearning: sim.worklinkLearner || worklinkLearner,
        progression,
        inworldGraphics,
        bossP1RootGetter: () => bossP1Visual?.group || bossP1Visual?.root || bossAnim?.rootGroup || bossFallbackRoot,
      })
      .then((hub) => {
        extrasHub = hub;
        if (gameHandle) gameHandle.extrasHub = hub;
      })
      .catch((err) => {
        errors.push(`[extrasHub] ${err?.message || err}`);
      });
  }

  // Runtime Guard install (WebGL context loss + visibility pause + prevent browser scroll quirks)
  if (mods.runtimeGuard?.installRuntimeGuard) {
    safeCall(
      () =>
        mods.runtimeGuard.installRuntimeGuard({
          canvas,
          onVisibilityPause: (hidden) => {
            if (sim.state === GAME_STATE.FIGHTING) setSimState(GAME_STATE.PAUSED);
            // In another tab the picture stands still, so voices and music wait there too
            const ctx = audioManager?.ctx;
            if (ctx && ctx.state !== 'closed') Promise.resolve(hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
          },
          onContextLost: () => {
            if (sim.state === GAME_STATE.FIGHTING) setSimState(GAME_STATE.PAUSED);
          },
        }),
      [],
      errors,
      'runtimeGuard.install'
    );
  }

  // Draw what belongs together in one go: the standing penthouse, the boss in both forms, his chair
  if (gameRenderer?.batchStatic) {
    if (arenaManager?.root) safeCall(() => gameRenderer.batchStatic(arenaManager.root, { depth: 1 }), [], errors, 'batchStatic');
    for (const [visual, name] of [[bossP1Visual, 'BossP1Batch'], [bossChairVisual, 'BossChairBatch'], [bossP2Visual, 'BossP2Batch']]) {
      const g = visual?.group || visual?.root;
      if (g) safeCall(() => gameRenderer.batchRig(g, name), [], errors, name);
    }
  }

  // 18. Initial Launch State (respecting ?cinematic=..., ?skipIntro=1, ?practice=1, ?emp=N, ?phase=2!)
  rebuildEmployeeRig(sim.employee);
  applyPhaseVisual(query.phase, true);

  if (query.cinematic) {
    const cid = query.cinematic.toLowerCase();
    const targetState =
      cid === 'victory'
        ? GAME_STATE.CINEMATIC_VICTORY
        : cid === 'defeat'
        ? GAME_STATE.CINEMATIC_DEFEAT
        : cid.startsWith('phase2')
        ? GAME_STATE.CINEMATIC_PHASE2
        : GAME_STATE.CINEMATIC_OPENING;
    setSimState(targetState);
    if (cid.startsWith('phase2')) applyPhaseVisual(2, false);
    requestCinematic(cid, {
      killerId: sim.employee?.id || 'emp-01-devon',
      employee: sim.employee,
      runNumber: query.run,
      defeatedCount: cid === 'victory' ? (sim.roster?.length || 10) : 0,
      totalRoster: sim.roster?.length || 10,
      onComplete: () => {
        if (cid === 'opening' || cid.startsWith('phase2')) {
          beginSessionRun({ practice: query.practice, startPhase: cid.startsWith('phase2') ? 2 : 1, skipIntro: true });
        }
      },
    });
  } else if (query.skipIntro || query.practice || query.empParam || query.phase === 2) {
    beginSessionRun({
      practice: query.practice,
      startPhase: query.phase,
      opponentId: query.empParam,
      skipIntro: true,
    });
    hideLetterboxIfFighting();
  } else {
    setSimState(GAME_STATE.MENU);
    uiHub?.menus?.showMainMenu?.();
    hideLetterboxIfFighting();
  }

  // 19. Window Resize
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    if (gameRenderer) gameRenderer.resize(w, h);
    else if (webglRenderer) webglRenderer.setSize(w, h, false);
    if (cameraSystem) cameraSystem.setAspect?.(w / h, 16 / 9);
    else {
      fallbackCamera.aspect = w / h;
      fallbackCamera.updateProjectionMatrix();
    }
  });

  // 20. Expose Read-Only Dual-Schema window.__QA__ & window.__GAME__
  const perfStats = { drawCalls: 0, triangles: 0, jsMs: 0 };
  const _camForward = new THREE.Vector3();

  Object.defineProperty(window, '__QA__', {
    configurable: true,
    enumerable: true,
    get() {
      const extraMeta = {
        zones: arenaManager?.getLoadedZoneIds?.() || [],
        extras: extrasHub?.loaded || [],
        audio: audioManager?.getDebugState?.() || null,
        cinematic: {
          playing: Boolean(cinematics?.isPlaying?.() || activeCinematicFlag),
          sceneId: cinematics?.getCurrentSceneId?.() || sim.activeCinematicId || null,
          canSkip: true,
        },
      };
      const base = sim.getQATelemetry(perfStats, extraMeta) || {};
      const b = sim.boss || {};
      const e = sim.employee || null;
      return {
        ...base,
        ready: true,
        version: APP_VERSION,
        engineMode: isExternalGameEngine ? 'GameEngine' : 'ProductionSimOrchestrator',
        simTick: base.simTick ?? base.tick ?? sim.tickCount ?? 0,
        sceneState: base.sceneState ?? base.gameState ?? sim.state,
        gameState: base.gameState ?? base.sceneState ?? sim.state,
        mode: sim.runConfig?.practice ? 'PRACTICE' : 'CAMPAIGN',
        runCount: base.runCount ?? base.runNumber ?? sim.runConfig?.runNumber ?? 1,
        phase: base.phase ?? b.phase ?? 1,
        boss: base.boss || {
          hp: Math.round(b.hp ?? 1000),
          maxHp: b.maxHp ?? 1000,
          poise: Math.round(b.poise ?? 100),
          maxPoise: b.maxPoise ?? 100,
          heat: Math.round(b.heat ?? 0),
          x: Number((b.x ?? 0).toFixed(2)),
          y: Number((b.y ?? 0).toFixed(2)),
          z: Number((b.z ?? 0).toFixed(2)),
          yaw: Number((b.yaw ?? 0).toFixed(2)),
          state: b.actionState || 'IDLE',
          currentAttack: b.activeAttack?.attackId || null,
          invincible: Boolean(b.invincible),
        },
        employee: base.employee || (e ? {
          id: e.id,
          name: e.name,
          role: e.title || e.role || '',
          hp: Math.round(e.hp ?? 0),
          maxHp: e.maxHp ?? 0,
          stamina: Math.round(e.stamina ?? 0),
          maxStamina: e.maxStamina ?? 100,
          flasks: e.flasks ?? 0,
          x: Number((e.x ?? 0).toFixed(2)),
          y: Number((e.y ?? 0).toFixed(2)),
          z: Number((e.z ?? 0).toFixed(2)),
          yaw: Number((e.yaw ?? 0).toFixed(2)),
          state: e.actionState || 'IDLE',
          exhausted: Boolean(e.isExhausted),
          healing: Boolean(e.isHealing),
        } : null),
        inputMode: base.inputMode ?? base.inputDevice ?? sim.lastInputDevice ?? 'kbm',
        cinematic: extraMeta.cinematic,
        loadedPlugins: {
          p1: p1Registry?.getAll?.().map((a) => a.id) || [],
          p2: p2Registry?.list?.().map((a) => a.id) || p2Registry?.getAll?.().map((a) => a.id) || [],
          employees: rosterReg?.listAll?.().map((emp) => emp.id) || [],
          zones: extraMeta.zones,
          extras: extraMeta.extras,
          errors: errors.slice(0, 30),
        },
        audio: extraMeta.audio,
        perf: perfStats,
      };
    },
  });

  gameHandle = {
    sim,
    scene,
    THREE,
    cameraSystem,
    gameRenderer,
    arena: arenaManager,
    bossAnim,
    bossP1Visual,
    bossChairVisual,
    bossP2Visual,
    get empRig() { return empRig; },
    vfx,
    ui: uiHub,
    cinematics,
    audio: audioManager,
    input: inputManager,
    progression,
    extrasHub,
    bus,
    mods,
    errors,
  };

  // 21. Main 60Hz Fixed-Timestep Simulation + Render Loop
  let lastTime = performance.now();
  let accumulator = 0;
  const stepInputs = createStepInput();

  function sampleInput(rawDt) {
    if (inputManager?.sample) {
      return safeCall(
        inputManager.sample.bind(inputManager),
        [
          rawDt,
          {
            sceneState: sim.state,
            bossActionState: sim.boss.actionState,
            bossBusy: Boolean(sim.boss.activeAttack) || (sim.boss.throttledTimer || 0) > 0,
            inLightCombo: Boolean(sim.boss.activeAttack?.slot === 'STRIKE_TAP' || (sim.boss.comboWindowTimer || 0) > 0),
            isBossCharging: sim.boss.activeAttack?.stage === 'WINDUP',
            bossYaw: sim.boss.yaw,
            cameraBasis: cameraSystem?.getMovementBasis?.() || null,
          },
        ],
        errors,
        'input.sample'
      ) || { moveX: 0, moveY: 0, device: 'kbm' };
    }
    return { moveX: 0, moveY: 0, device: 'kbm' };
  }

  function syncScene(rawDt, inputFrame) {
    const b = sim.boss;
    const e = sim.employee;

    // Boss Animation & Models (@23 + @20/@21/@22)
    if (bossAnim) {
      safeCall(bossAnim.update.bind(bossAnim), [rawDt, b, { targetPos: e, simTime: sim.simTime }], errors, 'bossAnim.update');
    } else {
      bossFallbackRoot.position.set(b.x || 0, b.y || 0, b.z || 0);
      bossFallbackRoot.rotation.set(b.tiltX || 0, b.yaw || 0, b.tiltZ || 0);
    }

    // Employee Visual Rig (@65) + Deployables VFX (@55) + Kyle Spectacle (@64)
    if (e && empRig?.update) {
      safeCall(
        empRig.update.bind(empRig),
        [e, rawDt, { bossPos: b, simTime: sim.simTime, camera: cameraSystem?.mainCamera || fallbackCamera }],
        errors,
        'empRig.update'
      );
    } else if (e) {
      empContainer.position.set(e.x || 0, e.y || 0, e.z || 0);
      empContainer.rotation.y = e.yaw || 0;
    }

    if (depVfx?.update) {
      safeCall(depVfx.update.bind(depVfx), [rawDt, e, b, sim.frameEvents, sim.empProjectiles], errors, 'depVfx.update');
    }
    if (kyleVfx?.update && e && String(e.id || '').includes('kyle')) {
      safeCall(kyleVfx.update.bind(kyleVfx), [rawDt, e, b], errors, 'kyleVfx.update');
    }

    // Arena Manager (@66 + all 7 zones + 3D WorkLink Jumbotron)
    if (arenaManager?.update) {
      safeCall(
        arenaManager.update.bind(arenaManager),
        [
          rawDt,
          {
            phase: b.phase,
            boss: b,
            employee: e,
            defeatedCount: sim.defeatedIds.length,
            totalEmployees: sim.roster.length,
            runNumber: sim.runConfig.runNumber,
            gameState: sim.state,
          },
        ],
        errors,
        'arenaManager.update'
      );
    }

    // Inworld Graphics (@81)
    if (inworldGraphics?.update) {
      safeCall(inworldGraphics.update.bind(inworldGraphics), [rawDt, sim], errors, 'inworldGraphics.update');
    }

    // Cinematics Director (@82)
    if (cinematics?.update) {
      safeCall(cinematics.update.bind(cinematics), [rawDt, inputFrame], errors, 'cinematics.update');
    }

    // Dual-Camera System (@14)
    const activeCam = cameraSystem?.mainCamera || fallbackCamera;
    if (cameraSystem?.update) {
      safeCall(
        cameraSystem.update.bind(cameraSystem),
        [
          rawDt,
          {
            gameState: sim.state,
            boss: b,
            employee: e,
            phase: b.phase,
            arenaRadius: WORLD.ARENA_RADIUS,
            ceilingHeight: WORLD.CEILING_HEIGHT,
            lockedOn: true,
            hitstopRemaining: sim.hitstopTimer,
            input: inputFrame,
          },
        ],
        errors,
        'camera.update'
      );
    }

    // VFX Manager (@16 — hosts all 24 bespoke P1 & P2 GLSL shaders with 0-DC idle sleep!)
    if (vfx?.update) {
      safeCall(vfx.update.bind(vfx), [rawDt, activeCam, sim], errors, 'vfx.update');
    }

    // Instanced 3D Debris & Skid Marks (@15) + Severance Relics (@58)
    if (debrisRenderer?.update) {
      safeCall(debrisRenderer.update.bind(debrisRenderer), [rawDt, { boss: b, employee: e }], errors, 'debrisRenderer.update');
    }
    if (severanceRelicsVfx?.update && severanceRelics?.getSnapshot) {
      safeCall(severanceRelicsVfx.update.bind(severanceRelicsVfx), [severanceRelics.getSnapshot(), rawDt], errors, 'severanceRelicsVfx.update');
    }

    // UI Hub (@75 + @76 + @77 + @79 + @80 + @24)
    if (uiHub?.update) {
      safeCall(
        uiHub.update.bind(uiHub),
        [sim, rawDt, { inputSnapshot: inputFrame, camera: activeCam }],
        errors,
        'uiHub.update'
      );
    }

    // Bonus AAA Extras Hub (@7)
    if (extrasHub?.render) {
      safeCall(extrasHub.render.bind(extrasHub), [rawDt, inputFrame], errors, 'extrasHub.render');
    }

    // Spatial Audio (@88 + @89 + @94)
    if (audioManager?.update) {
      activeCam.getWorldDirection(_camForward);
      safeCall(
        audioManager.update.bind(audioManager),
        [
          rawDt,
          {
            boss: b,
            employee: e,
            phase: b.phase,
            bossHpRatio: b.hp / Math.max(1, b.maxHp),
            bossHeat: b.heat ?? 0,
            empIndex: e?.index ?? sim.waveIndex + 1,
            empId: e?.id ?? '',
            timeScale: sim.timeScale ?? 1,
            listener: {
              pos: { x: activeCam.position.x, y: activeCam.position.y, z: activeCam.position.z },
              forward: { x: _camForward.x, y: _camForward.y, z: _camForward.z },
            },
          },
        ],
        errors,
        'audio.update'
      );
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const t0 = performance.now();
    const rawDt = Math.min(MAX_FRAME_DT, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    // Photo mode freeze support (@18)
    const photoFrozen = Boolean(extrasHub?.photoMode?.isActive?.() || extrasHub?.photoMode?.active);
    const inputFrame = sampleInput(rawDt);

    // Escape, P and START are answered by the menus alone (they know which panel is open); this is only the way without them
    if (inputFrame.pausePressed && !photoFrozen && !uiHub?.menus) {
      if (sim.state === GAME_STATE.FIGHTING) {
        setSimState(GAME_STATE.PAUSED);
        uiHub?.menus?.showPause?.({ mode: sim.runConfig?.practice ? 'PRACTICE' : 'CAMPAIGN', phase: sim.boss?.phase || 1 });
      } else if (sim.state === GAME_STATE.PAUSED) {
        setSimState(GAME_STATE.FIGHTING);
        uiHub?.menus?.hide?.();
        uiHub?.setMode?.('combat');
      }
    }

    if (!photoFrozen) {
      const feelScale = extrasHub?.getSimTimeScale ? extrasHub.getSimTimeScale() : 1.0;
      accumulator += rawDt * Math.max(0.05, Math.min(1.5, feelScale));
      let steps = 0;
      stepInputs.offer(inputFrame);
      while (accumulator >= FIXED_DT && steps < 4) {
        // One press = one step, on any screen speed (pause is already handled above)
        const stepInput = stepInputs.takeStepInput(inputFrame, sim.state === GAME_STATE.FIGHTING && sim.hitstopTimer > 0);
        safeCall(sim.step.bind(sim), [FIXED_DT, stepInput], errors, 'sim.step'); // one bad step must never stop the picture for good
        if (extrasHub?.step) safeCall(extrasHub.step.bind(extrasHub), [FIXED_DT, stepInput], errors, 'extrasHub.step');
        if (composureEngine?.step) safeCall(composureEngine.step.bind(composureEngine), [FIXED_DT], errors, 'composure.step');
        if (severanceRelics?.step) {
          safeCall(
            severanceRelics.step.bind(severanceRelics),
            [FIXED_DT, { time: sim.simTime, boss: sim.boss, employee: sim.employee, worklink: sim.worklinkLearner || worklinkLearner, marketEngine: extrasHub?.marketEngine || null }],
            errors,
            'severanceRelics.step'
          );
        }
        accumulator -= FIXED_DT;
        steps++;
      }
    }

    if (photoFrozen) stepInputs.clear();
    syncScene(photoFrozen ? 0 : rawDt, inputFrame);

    // Render Main + 30Hz Live WorkLink Broadcast Camera!
    if (gameRenderer) {
      safeCall(
        gameRenderer.render.bind(gameRenderer),
        [scene, cameraSystem || fallbackCamera, null, rawDt, { boss: sim.boss, employee: sim.employee, phase: sim.boss.phase }],
        errors,
        'renderer.render'
      );
      const tex = gameRenderer.getBroadcastTexture?.();
      if (tex && arenaManager?.setBroadcastTexture) {
        arenaManager.setBroadcastTexture(tex);
      }
      const stats = gameRenderer.getStats?.();
      perfStats.drawCalls = stats?.drawCalls ?? stats?.calls ?? webglRenderer?.info?.render?.calls ?? 0;
      perfStats.triangles = stats?.triangles ?? webglRenderer?.info?.render?.triangles ?? 0;
    } else if (webglRenderer) {
      webglRenderer.render(scene, cameraSystem?.mainCamera || fallbackCamera);
      perfStats.drawCalls = webglRenderer.info.render.calls;
      perfStats.triangles = webglRenderer.info.render.triangles;
    }

    perfStats.jsMs = Number((performance.now() - t0).toFixed(2));
  }

  // Build and draw everything once now, behind the loading screen, so that nothing stops the picture later
  if (gameRenderer?.webgl) {
    const progress = (from, to) => (p) => window.__setBootProgress?.(from + (to - from) * p);
    const warm = (root, from, to) =>
      warmUp({
        webgl: gameRenderer.webgl,
        target: gameRenderer._hdrTarget,
        also: [gameRenderer._broadcastRawTarget],
        scene,
        camera: cameraSystem?.mainCamera || fallbackCamera,
        root,
        onProgress: progress(from, to),
      });
    try {
      await setStatus('Warming up the penthouse…', 76);
      await Promise.race([extrasReady, new Promise((r) => setTimeout(r, 4000))]);
      const rigHall = new THREE.Group();
      rigHall.name = 'EmployeeWaitingRoom';
      rigHall.visible = false;
      scene.add(rigHall);
      const defs = rosterReg?.listAll?.() || rosterReg?.getAll?.() || [];
      for (const def of defs) {
        const id = toHyphenId(def?.id);
        if (!id || id === toHyphenId(empRigId) || prebuiltRigs.has(id) || !mods.employeeRig?.createEmployeeRig) continue;
        try {
          const rig = mods.employeeRig.createEmployeeRig(def, { THREE });
          const group = rig?.group || rig?.root || rig;
          if (!group?.isObject3D) continue;
          rigHall.add(group);
          prebuiltRigs.set(id, { rig, group, batch: gameRenderer.batchRig?.(group, 'EmployeeBatch') || null });
        } catch (err) {
          errors.push(`[employeeRig:${id}] ${err?.message || err}`);
        }
        await new Promise((r) => setTimeout(r, 0));
      }
      // Scene props, breaking chair, dropped things: built once now, so their first real use doesn't stop the picture
      const { buildLazyRigs } = await import('./render/prewarm-rigs.js');
      const lazy = await buildLazyRigs({ scene, chair: bossChairVisual, vfx, cinematicsCtx: { THREE, scene } });
      const report = await warm(scene, 76, 99);
      lazy.dispose();
      report.lazy = lazy.report;
      window.__WARMUP__ = report;
      scene.remove(rigHall); // they wait outside, so nobody computes them
    } catch (err) {
      errors.push(`[warmup] ${err?.message || err}`);
    }
  }

  // A few real pictures behind the loading screen: glow, colour and the call's camera are built by drawing them
  if (gameRenderer) {
    for (let i = 0; i < 6; i++) {
      syncScene(1 / 60, sampleInput(0));
      safeCall(
        gameRenderer.render.bind(gameRenderer),
        [scene, cameraSystem || fallbackCamera, null, 1 / 60, { boss: sim.boss, employee: sim.employee, phase: sim.boss.phase }],
        errors,
        'renderer.render'
      );
      await new Promise((r) => {
        const late = setTimeout(r, 80);
        requestAnimationFrame(() => { clearTimeout(late); r(); });
      });
    }
  }

  await setStatus('Entering The Prism Penthouse…', 100);
  window.__GAME__ = gameHandle;
  if (typeof window !== 'undefined' && typeof window.__hideBootSplash === 'function') {
    window.__hideBootSplash();
  }
  const splashEl = typeof document !== 'undefined' ? document.getElementById('boot-splash') : null;
  if (splashEl) {
    splashEl.classList.add('is-hidden');
    splashEl.style.display = 'none';
  }
  requestAnimationFrame(frame);
  return window.__GAME__;
}

export default boot;
