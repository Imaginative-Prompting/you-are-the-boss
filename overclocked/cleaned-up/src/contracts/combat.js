/**
 * Core Simulation State, Input, Camera, Renderer, Progression, & QA Telemetry Contracts.
 * PURE JS — ZERO Three.js, ZERO DOM imports!
 */

import {
  BOSS_ACTION_STATE,
  BOSS_PHASE,
  COMBAT_TUNING,
  EMP_ACTION_STATE,
  GAME_STATE,
  WORLD,
} from './constants.js';

/**
 * @typedef {Object} InputFrame
 * @property {number} moveX - [-1, 1] strafe right (+1) / left (-1) relative to camera
 * @property {number} moveY - [-1, 1] forward (+1) / backward (-1) relative to camera
 * @property {number} cameraYawDelta - radians horizontal look nudge (mouse/right-stick)
 * @property {number} cameraPitchDelta - radians vertical look nudge
 * @property {string | null} attackSlot - ATTACK_SLOTS.* triggered this frame (edge-triggered/buffered)
 * @property {string | null} attackIdOverride - optional direct attack ID (used by Practice/QA/Bots)
 * @property {boolean} attackHeld - whether current attack button is being held (delayed roll-catch!)
 * @property {boolean} feintPressed - Shift / Space / B (windup feint cancel or swivel snap)
 * @property {boolean} lockTogglePressed - Tab / RS
 * @property {boolean} skipPressed - Space / Esc / A during cinematics
 * @property {boolean} pausePressed - Esc / Start
 * @property {'kbm' | 'gamepad'} device - live active input device for HUD prompts
 */

/** @returns {InputFrame} */
export function createEmptyInputFrame(device = 'kbm') {
  return {
    moveX: 0,
    moveY: 0,
    cameraYawDelta: 0,
    cameraPitchDelta: 0,
    attackSlot: null,
    attackIdOverride: null,
    attackHeld: false,
    feintPressed: false,
    lockTogglePressed: false,
    skipPressed: false,
    pausePressed: false,
    device,
  };
}

/**
 * @typedef {Object} ActiveAttackState
 * @property {string} attackId
 * @property {string} slot
 * @property {1 | 2} phase
 * @property {'WINDUP' | 'ACTIVE' | 'RECOVERY'} stage
 * @property {number} elapsed - seconds since attack began
 * @property {number} stageElapsed - seconds in current stage
 * @property {number} windupSec
 * @property {number} activeSec
 * @property {number} recoverySec
 * @property {number} delayHeldSec - extra charge/delay held for roll-catch!
 * @property {number} comboStep - 0..N
 * @property {boolean} queuedNextCombo
 * @property {boolean} hitConnected - true once at least one hit landed
 * @property {Set<string>} hitTargets - prevents double-hitting per hitbox instance
 * @property {Set<number>} spawnedHitboxIdx
 * @property {Record<string, any>} custom - scratch bag for custom attack hooks
 */

/**
 * @typedef {Object} BossState
 * @property {number} x
 * @property {number} y
 * @property {number} z
 * @property {number} vx
 * @property {number} vy
 * @property {number} vz
 * @property {number} yaw - radians (0 = +Z)
 * @property {number} angularVel - rad/s chair spin speed
 * @property {number} chairWheelSpin - radians accumulated caster rotation (for visuals!)
 * @property {number} tiltX - chair/body lean pitch (radians)
 * @property {number} tiltZ - chair/body lean roll (radians)
 * @property {1 | 2} phase
 * @property {number} hp
 * @property {number} maxHp
 * @property {number} poise
 * @property {number} maxPoise
 * @property {number} poiseRegenTimer
 * @property {number} overclock - 0..100 meter
 * @property {string} actionState - BOSS_ACTION_STATE.*
 * @property {number} stateTimer
 * @property {number} feintCooldown
 * @property {boolean} invincible - true in Practice Mode or brief phase-shift armor
 * @property {ActiveAttackState | null} activeAttack
 * @property {Record<string, number>} attackCooldowns - attackId -> remaining seconds
 * @property {string | null} lastAttackId
 * @property {number} lastComboStep
 * @property {number} comboWindowTimer
 */

/** @returns {BossState} */
export function createInitialBossState(phase = BOSS_PHASE.PHASE_1, invincible = false) {
  const isP2 = phase === BOSS_PHASE.PHASE_2;
  const maxHp = COMBAT_TUNING.bossMaxHp;
  const maxPoise = isP2 ? COMBAT_TUNING.bossP2Poise : COMBAT_TUNING.bossP1Poise;
  return {
    x: WORLD.BOSS_SPAWN.x,
    y: isP2 ? WORLD.BOSS_P2_HOVER_Y : 0,
    z: WORLD.BOSS_SPAWN.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: WORLD.BOSS_SPAWN.yaw,
    angularVel: 0,
    chairWheelSpin: 0,
    tiltX: 0,
    tiltZ: 0,
    phase: isP2 ? BOSS_PHASE.PHASE_2 : BOSS_PHASE.PHASE_1,
    hp: isP2 ? Math.round(maxHp * COMBAT_TUNING.bossPhase2HpRatio) : maxHp,
    maxHp,
    poise: maxPoise,
    maxPoise,
    poiseRegenTimer: 0,
    heat: isP2 ? 35 : 0,             // Thermal Heat 0..100 (75-99 = OVERCLOCKED +12% cadence; 100 = THERMAL THROTTLE!)
    maxHeat: 100,
    thermalThrottled: false,
    thermalThrottleTimer: 0,
    overclock: isP2 ? 35 : 0,        // Synced alias for HUD/legacy consumers
    poseHint: 'idle',
    actionState: BOSS_ACTION_STATE.IDLE,
    stateTimer: 0,
    feintCooldown: 0,
    invincible: Boolean(invincible),
    activeAttack: null,
    attackCooldowns: {},
    lastAttackId: null,
    lastComboStep: 0,
    comboWindowTimer: 0,
  };
}

/**
 * @typedef {Object} EmployeeState
 * @property {string} id
 * @property {number} order
 * @property {string} name
 * @property {string} title
 * @property {string} tenure
 * @property {number} x
 * @property {number} y
 * @property {number} z
 * @property {number} vx
 * @property {number} vz
 * @property {number} yaw
 * @property {number} hp
 * @property {number} maxHp
 * @property {number} stamina
 * @property {number} maxStamina
 * @property {number} staminaRegenDelay
 * @property {number} flasks
 * @property {number} maxFlasks
 * @property {string} actionState - EMP_ACTION_STATE.*
 * @property {number} stateTimer
 * @property {boolean} isInvulnerable - true during dodge i-frames
 * @property {boolean} isBlocking
 * @property {boolean} isParrying
 * @property {boolean} isExhausted
 * @property {boolean} isHealing
 * @property {number} healProgress - 0..1
 * @property {string | null} activeMoveId
 * @property {number} moveElapsed
 * @property {boolean} moveHitDone
 * @property {number} comboCount
 * @property {number} dodgeDirX
 * @property {number} dodgeDirZ
 * @property {Record<string, number>} moveCooldowns
 * @property {Record<string, any>} aiMemory - internal brain scratchpad
 */

/**
 * @param {import('./employee.js').EmployeeDefinition} def
 * @returns {EmployeeState}
 */
export function createInitialEmployeeState(def) {
  return {
    id: def.id,
    order: def.order,
    name: def.name,
    title: def.title,
    tenure: def.tenure,
    x: WORLD.EMPLOYEE_DUEL_START.x,
    y: 0,
    z: WORLD.EMPLOYEE_DUEL_START.z,
    vx: 0,
    vz: 0,
    yaw: WORLD.EMPLOYEE_DUEL_START.yaw,
    hp: def.maxHp,
    maxHp: def.maxHp,
    stamina: def.maxStamina,
    maxStamina: def.maxStamina,
    staminaRegenDelay: 0,
    flasks: def.flasks,
    maxFlasks: def.flasks,
    actionState: EMP_ACTION_STATE.IDLE,
    stateTimer: 0,
    isInvulnerable: false,
    isBlocking: false,
    isParrying: false,
    isExhausted: false,
    isHealing: false,
    healProgress: 0,
    activeMoveId: null,
    moveElapsed: 0,
    moveHitDone: false,
    comboCount: 0,
    dodgeDirX: 0,
    dodgeDirZ: 0,
    moveCooldowns: {},
    aiMemory: {},
  };
}

/**
 * WorkLink Call-Learning Memory shared across watching employees!
 * Watching employees track what attacks the Boss repeats, how often they delay/feint,
 * and adapt their spacing/dodge timing — which skilled Boss players can BAIT with feints!
 *
 * @typedef {Object} WorkLinkLearningState
 * @property {Record<string, number>} attackUses - attackId -> total times seen on call
 * @property {Record<string, number>} attackHits - attackId -> times it hit someone
 * @property {string[]} recentAttacks - sliding window of last 8 attackIds
 * @property {number} feintCount - times boss feinted a windup
 * @property {number} grabCount - times boss used command grab (triggers Compliance Auditor secret!)
 * @property {number} propsWrecked - total arena props destroyed (triggers Hank secret!)
 * @property {number} spamScore - 0..1 how repetitive boss's recent attacks are
 * @property {string | null} mostSpammedAttackId
 * @property {Record<string, number>} counterBonusByAttack - 0..0.45 dodge/punish bonus against spammed moves
 * @property {boolean} witnessedPhase2 - watching employees saw Mercer's Seraph form!
 * @property {Array<{time: number, speakerId: string, text: string, attackId?: string}>} callouts
 */

/** @returns {WorkLinkLearningState} */
export function createInitialLearningState() {
  return {
    attackUses: {},
    attackHits: {},
    recentAttacks: [],
    feintCount: 0,
    grabCount: 0,
    propsWrecked: 0,
    spamScore: 0,
    mostSpammedAttackId: null,
    counterBonusByAttack: {},
    witnessedPhase2: false,
    callouts: [],
  };
}

/**
 * Practice mode & run launch configuration (used by @17 progression, @79 menus, @95 QA query params).
 * @typedef {Object} RunConfig
 * @property {boolean} practice
 * @property {boolean} bossInvincible
 * @property {1 | 2} startPhase
 * @property {string | null} practiceEmployeeId - null = full ladder
 * @property {number} runNumber - 1..N (drives Run 1-10+ escalations & secrets!)
 * @property {boolean} skipIntro
 * @property {number} seed - deterministic RNG seed
 * @property {string[]} activeMutators - e.g. ['faster_learning', 'overtime_frenzy']
 */

/** @param {Partial<RunConfig>} [opts] @returns {RunConfig} */
export function createRunConfig(opts = {}) {
  return {
    practice: Boolean(opts.practice),
    bossInvincible: Boolean(opts.bossInvincible ?? opts.practice),
    startPhase: opts.startPhase === 2 ? 2 : 1,
    practiceEmployeeId: opts.practiceEmployeeId || null,
    runNumber: Math.max(1, Number(opts.runNumber ?? 1)),
    skipIntro: Boolean(opts.skipIntro),
    seed: Number(opts.seed ?? 1337),
    activeMutators: Array.isArray(opts.activeMutators) ? [...opts.activeMutators] : [],
  };
}

/**
 * Read-only telemetry snapshot exposed at `window.__QA__` for @95-@100 automated shot verification.
 * @typedef {Object} QATelemetry
 * @property {string} gameState
 * @property {number} simTime
 * @property {number} tick
 * @property {number} runNumber
 * @property {boolean} practice
 * @property {1 | 2} phase
 * @property {number} bossHP
 * @property {number} bossMaxHP
 * @property {number} bossOverclock
 * @property {string} bossAction
 * @property {string | null} bossAttackId
 * @property {{x: number, y: number, z: number, yaw: number}} bossPos
 * @property {number} waveIndex
 * @property {number} totalWaves
 * @property {number} defeatedCount
 * @property {string | null} empId
 * @property {string | null} empName
 * @property {number} empHP
 * @property {number} empMaxHP
 * @property {number} empStamina
 * @property {number} empFlasks
 * @property {string | null} empAction
 * @property {{x: number, y: number, z: number}} empPos
 * @property {number} activeProjectiles
 * @property {number} activeHazards
 * @property {number} propsDestroyed
 * @property {number} propsTotal
 * @property {number} spamScore
 * @property {string | null} mostSpammedAttack
 * @property {boolean} witnessedPhase2
 * @property {string} inputDevice
 * @property {number} p1AttacksLoaded
 * @property {number} p2AttacksLoaded
 * @property {number} employeesLoaded
 */

/**
 * CameraContext passed into @14 CameraSystem.update(dt, ctx).
 * @typedef {Object} CameraContext
 * @property {string} gameState
 * @property {BossState} boss
 * @property {EmployeeState | null} employee
 * @property {number} arenaRadius
 * @property {number} ceilingHeight
 * @property {boolean} lockedOn
 * @property {number} orbitYawDelta
 * @property {number} orbitPitchDelta
 * @property {number} hitstopRemaining
 * @property {number} trauma
 * @property {number} fovKick
 * @property {string | null} activeCinematic
 */

/**
 * Build a clean QATelemetry snapshot matching BOTH notes/ARCHITECTURE.md (`window.__QA__` nested schema)
 * AND flat convenience keys so all QA scripts (@95-@100) work seamlessly.
 * @param {any} sim
 * @returns {any}
 */
export function buildQATelemetry(sim) {
  const b = sim.boss;
  const e = sim.employee;
  const aliveCount = Math.max(0, sim.roster.length - sim.defeatedIds.length);
  return {
    // ARCHITECTURE.md canonical window.__QA__ fields
    ready: true,
    simTick: sim.tickCount,
    sceneState: sim.state,
    mode: sim.runConfig.practice ? 'PRACTICE' : 'CAMPAIGN',
    runCount: sim.runConfig.runNumber,
    phase: b.phase,
    boss: {
      hp: Math.round(b.hp),
      maxHp: b.maxHp,
      poise: Math.round(b.poise),
      maxPoise: b.maxPoise,
      heat: Math.round(b.heat ?? b.overclock ?? 0),
      thermalThrottled: Boolean(b.thermalThrottled),
      x: Number(b.x.toFixed(2)),
      y: Number(b.y.toFixed(2)),
      z: Number(b.z.toFixed(2)),
      yaw: Number(b.yaw.toFixed(2)),
      state: b.actionState,
      currentAttack: b.activeAttack?.attackId || null,
      invincible: Boolean(b.invincible),
    },
    employee: e
      ? {
          id: e.id,
          index: e.order,
          name: e.name,
          role: e.title,
          hp: Math.round(e.hp),
          maxHp: e.maxHp,
          stamina: Math.round(e.stamina),
          maxStamina: e.maxStamina,
          flasks: e.flasks,
          x: Number(e.x.toFixed(2)),
          y: Number(e.y.toFixed(2)),
          z: Number(e.z.toFixed(2)),
          yaw: Number(e.yaw.toFixed(2)),
          state: e.actionState,
          exhausted: Boolean(e.isExhausted),
          healing: Boolean(e.isHealing),
        }
      : null,
    activeHazards: sim.hazards.length,
    worklink: {
      aliveCount,
      totalCount: sim.roster.length,
      learningSnapshot: {
        spamScore: Number(sim.learning.spamScore.toFixed(2)),
        mostSpammedAttack: sim.learning.mostSpammedAttackId,
        witnessedPhase2: sim.learning.witnessedPhase2,
        feintCount: sim.learning.feintCount,
        grabCount: sim.learning.grabCount,
      },
      lastChat: sim.learning.callouts.length > 0 ? sim.learning.callouts[sim.learning.callouts.length - 1] : null,
    },
    inputMode: sim.lastInputDevice || 'kbm',

    // Flat back-compat aliases
    gameState: sim.state,
    simTime: Number(sim.simTime.toFixed(3)),
    tick: sim.tickCount,
    runNumber: sim.runConfig.runNumber,
    practice: sim.runConfig.practice,
    bossHP: Math.round(b.hp),
    bossMaxHP: b.maxHp,
    bossOverclock: Math.round(b.heat ?? b.overclock ?? 0),
    bossAction: b.actionState,
    bossAttackId: b.activeAttack?.attackId || null,
    bossPos: { x: Number(b.x.toFixed(2)), y: Number(b.y.toFixed(2)), z: Number(b.z.toFixed(2)), yaw: Number(b.yaw.toFixed(2)) },
    waveIndex: sim.waveIndex,
    totalWaves: sim.roster.length,
    defeatedCount: sim.defeatedIds.length,
    empId: e?.id || null,
    empName: e?.name || null,
    empHP: e ? Math.round(e.hp) : 0,
    empMaxHP: e?.maxHp || 0,
    empStamina: e ? Math.round(e.stamina) : 0,
    empFlasks: e?.flasks || 0,
    empAction: e?.actionState || null,
    empPos: e ? { x: Number(e.x.toFixed(2)), y: Number(e.y.toFixed(2)), z: Number(e.z.toFixed(2)) } : { x: 0, y: 0, z: 0 },
    activeProjectiles: sim.projectiles.length,
    propsDestroyed: sim.props.filter((p) => p.destroyed).length,
    propsTotal: sim.props.length,
    spamScore: Number(sim.learning.spamScore.toFixed(2)),
    mostSpammedAttack: sim.learning.mostSpammedAttackId,
    witnessedPhase2: sim.learning.witnessedPhase2,
    inputDevice: sim.lastInputDevice || 'kbm',
    p1AttacksLoaded: sim.attacksP1.size(),
    p2AttacksLoaded: sim.attacksP2.size(),
    employeesLoaded: sim.employees.size(),
  };
}
