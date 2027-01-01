/**
 * Fair Human-Like Soulslike Hero AI Brain (Pure 60Hz Headless ESM)
 * ----------------------------------------------------------------
 * ZERO Three.js, ZERO DOM, ZERO window/document, deterministic with injectable RNG.
 *
 * Core Soulslike Principles:
 * 1. ZERO INPUT READING: Never reads Boss button presses on frame 0.
 *    Reacts strictly to public Boss VisibleCues after human `perceptionDelay`
 *    (135ms Kyle / 145ms Maren .. 310ms Devon, plus +-25ms seeded jitter).
 * 2. REAL SOULSLIKE HERO MECHANICS:
 *    - Tiered Dodge Rolls ('light' 0.40s / 'medium' 0.35s / 'heavy' 0.30s i-frames
 *      + explicit vulnerable recovery tail for Roll-Catches!)
 *    - 0.18s Input Buffer enabling authentic novice panic-roll chaining
 *    - Stamina Pool (100) + Exhaustion Bankruptcy Lock (1.35s hunched/panting!)
 *    - Espresso Flask Healing (1.70s total, +45% maxHp at 0.85s, CANCELABLE < 0.85s!)
 *    - Guard / Guard-Break (1.60s kneeling stagger, 1.5x damage taken, bypassed by Grabs)
 *    - Active-Frame Parry + Whiff Recovery (amber punish window!)
 *    - Fake-Heal Baits (veterans flash flask -> roll-cancel Boss snipes!)
 * 3. LIVE WORKLINK CALL-LEARNING & BOSS COUNTER-BAITS:
 *    - Consumes shared WorkLinkLearning memory so repeating one attack spikes
 *      dodge accuracy + safe-pocket positioning + recovery punishes.
 *    - Conditioning employees on a hold-delay or combo and breaking it makes
 *      them bite the feint and eat a Conditioned Roll-Catch (1.25x dmg)!
 * 4. ANTI-KEEP-AWAY / ANTI-WHIFF-PUNISH:
 *    - Never swings blindly at empty air. If Boss stalls/retreats, calmly regens
 *      stamina, heals safely, pokes ranged, and sprint-flanks to force engagement.
 * 5. FULL CUSTOM HOOK SUPPORT:
 *    - Invokes all optional employee roster hooks inside try/catch so every
 *      employee's bespoke signature mechanic (Priya's mines, Darius's honeypot,
 *      Sora's OOD blink, Gideon's fake-heal, Maren's forced P2, Quinn's tether,
 *      Hank's floor buffer & 480V shield, Kyle's bow & no-hit streak) shines!
 */

import { EMP_ACTION_STATE, WORLD } from '../contracts/constants.js';
import { WorkLinkLearning } from './worklink-learning.js';

export const ROLL_CLASSES = Object.freeze({
  light: Object.freeze({
    rollSpeed: 11.8,
    rollDuration: 0.60,
    iFramesStart: 0.02,
    iFramesEnd: 0.42, // 0.40s (24f @ 60Hz)
    recovery: 0.20,   // 12f vulnerable tail
  }),
  medium: Object.freeze({
    rollSpeed: 10.6,
    rollDuration: 0.62,
    iFramesStart: 0.02,
    iFramesEnd: 0.37, // 0.35s (21f @ 60Hz)
    recovery: 0.27,   // 16f vulnerable tail
  }),
  heavy: Object.freeze({
    rollSpeed: 9.0,
    rollDuration: 0.70,
    iFramesStart: 0.03,
    iFramesEnd: 0.33, // 0.30s (18f @ 60Hz)
    recovery: 0.40,   // 24f vulnerable tail
  }),
});

const STATE_TO_CONTRACT = Object.freeze({
  intro: EMP_ACTION_STATE.ENTERING,
  bow: EMP_ACTION_STATE.IDLE,
  idle: EMP_ACTION_STATE.IDLE,
  strafe: EMP_ACTION_STATE.STRAFE,
  approach: EMP_ACTION_STATE.STRAFE,
  sprint: EMP_ACTION_STATE.SPRINT,
  retreat: EMP_ACTION_STATE.HEAL_RETREAT,
  roll: EMP_ACTION_STATE.DODGE_ROLL,
  blink: EMP_ACTION_STATE.DODGE_ROLL,
  block: EMP_ACTION_STATE.BLOCKING,
  parry: EMP_ACTION_STATE.PARRY_WINDOW,
  parry_whiff: EMP_ACTION_STATE.HITSTUN,
  honeypot: EMP_ACTION_STATE.BLOCKING,
  attack: EMP_ACTION_STATE.ATTACK_WINDUP,
  heal: EMP_ACTION_STATE.HEALING,
  fake_heal: EMP_ACTION_STATE.HEAL_RETREAT,
  exhausted: EMP_ACTION_STATE.EXHAUSTED,
  guard_broken: EMP_ACTION_STATE.GUARD_BROKEN,
  staggered: EMP_ACTION_STATE.HITSTUN,
  grabbed: EMP_ACTION_STATE.GRABBED,
  phase2_shock: EMP_ACTION_STATE.HITSTUN,
  dead: EMP_ACTION_STATE.DEAD,
});

function createDefaultRng(seed = 1337) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Centre to centre distance at which the drawn weapons (1.0 to 1.9 m) touch Jett in his chair. */
const BLADE_TOUCH_DIST = 1.7;

function hypot2(x, z) {
  return Math.sqrt(x * x + z * z);
}

function normalizeAngle(a) {
  a = Number.isFinite(a) ? a - Math.PI * 2 * Math.round(a / (Math.PI * 2)) : 0;
  return a;
}

function lerpAngle(a, b, t) {
  return a + normalizeAngle(b - a) * clamp(t, 0, 1);
}

function gaussianRng(rng) {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function normalizeEmployeeId(id) {
  if (!id) return '';
  return String(id).trim().toLowerCase().replace(/-/g, '_');
}

function normalizeAttack(a, idx) {
  const windup = Number(a.windup ?? a.windupSec ?? 0.30);
  const active = Number(a.active ?? a.activeSec ?? 0.14);
  const recovery = Number(a.recovery ?? a.recoverySec ?? 0.36);
  const maxRange = Number(a.maxRange ?? a.range ?? 3.4);
  const minRange = Number(a.minRange ?? 0);
  return {
    ...a,
    id: String(a.id || `emp_atk_${idx}`),
    name: String(a.name || a.id || 'Strike'),
    kind: String(a.kind || 'light'),
    minRange,
    maxRange,
    range: maxRange,
    hitRange: Number(a.hitRange ?? maxRange + 0.35),
    hitArc: Number(a.hitArc ?? 1.45),
    windup,
    windupSec: windup,
    active,
    activeSec: active,
    recovery,
    recoverySec: recovery,
    damage: Number(a.damage ?? 28),
    poiseDamage: Number(a.poiseDamage ?? 12),
    staminaCost: Number(a.staminaCost ?? 16),
    lungeSpeed: Number(a.lungeSpeed ?? (a.kind === 'lunge' ? 9.5 : 3.2)),
    cooldown: Number(a.cooldown ?? a.cooldownSec ?? 0.55),
    cooldownSec: Number(a.cooldown ?? a.cooldownSec ?? 0.55),
    hyperArmor: Boolean(a.hyperArmor),
    clearsHazards: Boolean(a.clearsHazards),
    tethersBoss: Boolean(a.tethersBoss),
    chainTo: Array.isArray(a.chainTo) ? [...a.chainTo] : [],
    animState: String(a.animState || a.animId || `attack_${a.kind || 'light'}`),
    projectile: a.projectile || null,
    deployable: a.deployable || null,
  };
}

/**
 * Lossless dual-schema normalizer.
 * Accepts BOTH @51 EmployeeDef ({ index, stats, defense, ai, attacks, hooks, runOverrides })
 * AND @11 EmployeeDefinition ({ order, maxHp, moves, customBehavior }), preserving EVERY field!
 */
export function adaptEmployeeDef(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('adaptEmployeeDef: invalid employee definition');
  }
  const index = Number(raw.index ?? raw.order ?? 1);
  const rawStats = raw.stats || {};
  const rawDef = raw.defense || {};
  const rawAi = raw.ai || {};

  // Perception / reaction delay normalization (enforces >= 0.135s human floor — NEVER 0ms!)
  let perceptionDelay = 0.24;
  if (Number.isFinite(rawAi.perceptionDelay)) {
    perceptionDelay = rawAi.perceptionDelay > 5 ? rawAi.perceptionDelay / 1000 : rawAi.perceptionDelay;
  } else if (Number.isFinite(rawAi.reactionDelaySec)) {
    perceptionDelay = rawAi.reactionDelaySec;
  } else if (Number.isFinite(rawAi.reactionDelayMs)) {
    perceptionDelay = rawAi.reactionDelayMs / 1000;
  } else {
    perceptionDelay = Math.max(0.145, 0.32 - index * 0.017);
  }
  perceptionDelay = clamp(perceptionDelay, 0.135, 0.45);

  const rollClass = rawDef.rollClass || (rawDef.rollSpeed >= 11.4 ? 'light' : rawDef.rollSpeed <= 9.4 ? 'heavy' : 'medium');
  const rc = ROLL_CLASSES[rollClass] || ROLL_CLASSES.medium;

  const maxHp = Math.max(50, Number(rawStats.maxHp ?? raw.maxHp ?? 340));
  const maxStamina = Math.max(60, Number(rawStats.maxStamina ?? raw.maxStamina ?? 100));
  const flasks = Math.max(0, Number(rawStats.flasks ?? raw.flasks ?? 2));
  const flaskDuration = Number(rawStats.flaskDuration ?? 1.70);
  const flaskHealAt = clamp(Number(rawStats.flaskHealAt ?? 0.50), 0.25, 0.85);
  const flaskHealFraction = Number(
    rawStats.flaskHealFraction ?? (rawStats.flaskHealAmount ? rawStats.flaskHealAmount / maxHp : 0.45)
  );
  const flaskHealAmount = Math.round(rawStats.flaskHealAmount ?? maxHp * flaskHealFraction);

  const learningWeight = clamp(
    Number(rawAi.learningWeight ?? rawAi.callLearnWeight ?? rawAi.learningRate ?? Math.min(1.0, 0.10 + index * 0.09)),
    0,
    1
  );
  const staminaReserve = clamp(
    Number(rawAi.staminaReserve ?? rawAi.staminaReserveRatio ?? Math.max(0, (index - 1) * 0.035)),
    0,
    0.55
  );
  const backRollBias = clamp(
    Number(rawAi.backRollBias ?? rawAi.backwardRollBias ?? Math.max(0.08, 0.70 - index * 0.06)),
    0,
    0.95
  );
  const phase2ShockDuration = Number(rawAi.phase2ShockDuration ?? rawAi.phase2ShockSec ?? 1.25);

  const rawAttacks = Array.isArray(raw.attacks) && raw.attacks.length > 0
    ? raw.attacks
    : Array.isArray(raw.moves) && raw.moves.length > 0
      ? raw.moves
      : [
          {
            id: 'quick_strike',
            name: 'Quick Strike',
            kind: 'light',
            maxRange: 3.1,
            windup: 0.26,
            active: 0.14,
            recovery: 0.34,
            damage: 28,
            poiseDamage: 10,
            staminaCost: 14,
          },
          {
            id: 'heavy_lunge',
            name: 'Heavy Lunge',
            kind: 'lunge',
            maxRange: 4.8,
            windup: 0.44,
            active: 0.18,
            recovery: 0.48,
            damage: 64,
            poiseDamage: 26,
            staminaCost: 26,
          },
        ];

  const attacks = rawAttacks.map(normalizeAttack);
  const canonicalId = String(raw.id || `emp_${String(index).padStart(2, '0')}`);

  const baseStamRegen = Number(rawStats.staminaRegen ?? 36);
  const baseStamDelay = Number(rawStats.staminaRegenDelay ?? 0.55);
  const stats = {
    ...rawStats,
    maxHp,
    maxStamina,
    // Veterans (index >= 6) manage stamina crisply (46-53/s, 0.28-0.36s delay); novices stay slow & exhaust!
    staminaRegen: index >= 6 ? Math.max(baseStamRegen, 46 + Math.min(5, index - 6) * 1.4) : baseStamRegen,
    staminaRegenDelay: index >= 6 ? Math.min(baseStamDelay, Math.max(0.28, 0.36 - Math.min(5, index - 6) * 0.015)) : baseStamDelay,
    exhaustedDuration: Number(rawStats.exhaustedDuration ?? 1.35),
    poise: Number(rawStats.poise ?? 40 + index * 4),
    moveSpeed: Number(rawStats.moveSpeed ?? raw.moveSpeed ?? 5.8 + index * 0.08),
    sprintSpeed: Number(rawStats.sprintSpeed ?? raw.sprintSpeed ?? 8.4 + index * 0.12),
    sprintStaminaPerSec: Number(rawStats.sprintStaminaPerSec ?? 18),
    radius: Number(rawStats.radius ?? WORLD.EMPLOYEE_RADIUS),
    flasks,
    flaskHealAmount,
    flaskHealFraction,
    flaskDuration,
    flaskHealAt,
  };

  const baseRollCost = Number(rawDef.rollStaminaCost ?? 22);
  const defense = {
    ...rawDef,
    rollClass,
    rollSpeed: Number(rawDef.rollSpeed ?? rc.rollSpeed),
    rollDuration: Number(rawDef.rollDuration ?? rc.rollDuration),
    rollIFramesStart: Number(rawDef.rollIFramesStart ?? rc.iFramesStart),
    rollIFramesEnd: Number(rawDef.rollIFramesEnd ?? rc.iFramesEnd),
    rollRecovery: Number(rawDef.rollRecovery ?? rc.recovery),
    // Veterans conserve roll stamina (16 Light / 18 Med-Heavy); novices still burn 22 & panic-exhaust!
    rollStaminaCost: index >= 6 ? Math.min(baseRollCost, rollClass === 'light' ? 16 : 18) : baseRollCost,
    canBlock: Boolean(rawDef.canBlock),
    blockDamageMult: Number(rawDef.blockDamageMult ?? 0.22),
    blockStaminaMult: Number(rawDef.blockStaminaMult ?? 0.65),
    blockRangedChargesCapacitor: Boolean(rawDef.blockRangedChargesCapacitor),
    guardBreakDuration: Number(rawDef.guardBreakDuration ?? 1.60),
    guardBreakDamageMult: Number(rawDef.guardBreakDamageMult ?? 1.50),
    canParry: Boolean(rawDef.canParry),
    parryWindup: Number(rawDef.parryWindup ?? 0.11),
    parryActive: Number(rawDef.parryActive ?? 0.18),
    parryRecovery: Number(rawDef.parryRecovery ?? 0.44),
    parryStaminaCost: Number(rawDef.parryStaminaCost ?? 18),
    canBlink: Boolean(rawDef.canBlink),
    blinkDistance: Number(rawDef.blinkDistance ?? 5.5),
    blinkStaminaCost: Number(rawDef.blinkStaminaCost ?? 26),
    blinkCooldown: Number(rawDef.blinkCooldown ?? 2.0),
  };

  const ai = {
    ...rawAi,
    skillTier: Number(rawAi.skillTier ?? clamp(index, 1, 10)),
    perceptionDelay,
    reactionDelaySec: perceptionDelay,
    reactionDelayMs: Math.round(perceptionDelay * 1000),
    reactionJitterSec: Number(rawAi.reactionJitterMs ? rawAi.reactionJitterMs / 1000 : 0.025),
    timingErrorStd: Number(rawAi.timingErrorStd ?? Math.max(0.035, 0.17 - index * 0.013)),
    naiveWindupGuess: Number(rawAi.naiveWindupGuess ?? 0.44),
    delayReadSkill: clamp(Number(rawAi.delayReadSkill ?? (1 - (rawAi.delayVulnerability ?? Math.max(0.10, 0.90 - index * 0.08)))), 0.05, 0.96),
    delayVulnerability: clamp(Number(rawAi.delayVulnerability ?? (1 - (rawAi.delayReadSkill ?? 0.35))), 0.04, 0.95),
    panicRollChance: clamp(Number(rawAi.panicRollChance ?? rawAi.panicRollTendency ?? Math.max(0.03, 0.72 - index * 0.07)), 0, 0.95),
    backRollBias,
    backwardRollBias: backRollBias,
    strafeDodgeSkill: clamp(Number(rawAi.strafeDodgeSkill ?? Math.max(0, (index - 5) * 0.15)), 0, 0.85),
    staminaReserve,
    staminaReserveRatio: staminaReserve,
    greedFactor: clamp(Number(rawAi.greedFactor ?? rawAi.greedTendency ?? Math.max(0.10, 0.65 - index * 0.05)), 0, 0.98),
    maxPunishHits: Math.max(1, Number(rawAi.maxPunishHits ?? (index === 2 ? 4 : index >= 8 ? 2 : 2))),
    preferredRange: Number(rawAi.preferredRange ?? 3.8),
    activeEdgeRange: Number(rawAi.activeEdgeRange ?? 6.2),
    healThreshold: clamp(Number(rawAi.healThreshold ?? 0.48), 0.15, 0.75),
    healSafeDist: Number(rawAi.healSafeDist ?? 8.5),
    healDiscipline: clamp(Number(rawAi.healDiscipline ?? Math.min(0.95, 0.15 + index * 0.08)), 0, 1),
    fakeHealChance: clamp(Number(rawAi.fakeHealChance ?? 0), 0, 0.85),
    blockTendency: clamp(Number(rawAi.blockTendency ?? (defense.canBlock ? 0.55 : 0)), 0, 0.95),
    parryTendency: clamp(Number(rawAi.parryTendency ?? rawAi.parrySkill ?? (defense.canParry ? 0.45 : 0)), 0, 0.90),
    grabBaitTendency: clamp(Number(rawAi.grabBaitTendency ?? 0), 0, 0.8),
    oneTrickBias: clamp(Number(rawAi.oneTrickBias ?? 0), 0, 0.95),
    learningWeight,
    callLearnWeight: learningWeight,
    learningRate: learningWeight,
    oodSensitivity: clamp(Number(rawAi.oodSensitivity ?? 0), 0, 1),
    openingObserveSec: Number(rawAi.openingObserveSec ?? (index >= 7 ? 2.4 : 0)),
    phase2ShockDuration,
    phase2ShockSec: phase2ShockDuration,
    aggression: clamp(Number(rawAi.aggression ?? 0.58), 0.15, 0.98),
    flankBias: clamp(Number(rawAi.flankBias ?? 0.50), 0, 1),
    antiPassiveRate: Number(rawAi.antiPassiveRate ?? 1.0),
    bowAtStart: Boolean(rawAi.bowAtStart),
    primaryFlaw: String(rawAi.primaryFlaw || raw.expectedFlaw || 'balanced'),
  };

  return {
    ...raw,
    id: canonicalId,
    canonicalId: normalizeEmployeeId(canonicalId),
    index,
    order: index,
    isSecret: Boolean(raw.isSecret || index > 10),
    forcesPhase2: Boolean(raw.forcesPhase2 || index === 10 || index === 13),
    forcesPhase2HpRatio: Number(raw.forcesPhase2HpRatio ?? (index === 13 ? 0.40 : 0.35)),
    name: String(raw.name || canonicalId),
    fullName: String(raw.fullName || raw.name || canonicalId),
    title: String(raw.title || raw.role || 'Employee'),
    role: String(raw.role || raw.title || 'Employee'),
    tenure: String(raw.tenure || '1 yr'),
    maxHp,
    maxStamina,
    moveSpeed: stats.moveSpeed,
    sprintSpeed: stats.sprintSpeed,
    flasks,
    stats,
    defense,
    ai,
    attacks,
    moves: attacks,
    hooks: raw.hooks || {},
    customBehavior: typeof raw.customBehavior === 'function' ? raw.customBehavior : null,
    runOverrides: raw.runOverrides || {},
    visual: raw.visual || {},
    dialogue: raw.dialogue || {},
  };
}

/**
 * Create a fresh runtime EmployeeState compatible with both
 * src/contracts/combat.js AND @65 visual-rig.js AND roster hooks.
 */
export function createEmployeeRuntimeState(rawDef, opts = {}) {
  const def = rawDef.stats && rawDef.defense && rawDef.attacks ? rawDef : adaptEmployeeDef(rawDef);
  const startPos = opts.spawnPos || WORLD.EMPLOYEE_DUEL_START;

  return {
    id: def.id,
    canonicalId: def.canonicalId || normalizeEmployeeId(def.id),
    index: def.index,
    order: def.order,
    name: def.name,
    fullName: def.fullName,
    title: def.title,
    role: def.role,
    tenure: def.tenure,
    runNumber: Number(opts.runNumber ?? 1),
    isActingCeo: Boolean(opts.isActingCeo),

    // Transform & motion
    x: Number(startPos.x ?? 0),
    y: Number(startPos.y ?? 0),
    z: Number(startPos.z ?? 8.0),
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Number(startPos.yaw ?? Math.PI),
    radius: def.stats.radius,

    // Vitals
    hp: def.stats.maxHp,
    maxHp: def.stats.maxHp,
    stamina: def.stats.maxStamina,
    maxStamina: def.stats.maxStamina,
    staminaRegenDelay: 0,
    poise: def.stats.poise,
    maxPoise: def.stats.poise,
    flasks: def.stats.flasks,
    maxFlasks: def.stats.flasks,

    // Dual-synced state machine
    state: def.ai.bowAtStart ? 'bow' : 'idle',
    actionState: EMP_ACTION_STATE.IDLE,
    stateTimer: def.ai.bowAtStart ? 1.1 : 0,
    animState: def.ai.bowAtStart ? 'bow_emote' : 'idle',
    animTime: 0,
    time: 0,

    // Combat flags
    isInvulnerable: false,
    isBlocking: false,
    isParrying: false,
    isExhausted: false,
    isGuardBroken: false,
    isHealing: false,
    isGrabbed: false,
    hyperArmor: false,
    healProgress: 0,
    healApplied: false,

    // Active attack / dodge / counters
    attacks: def.attacks.map((a) => ({ ...a })),
    ai: { ...def.ai },
    activeAttack: null,
    activeMoveId: null,
    activeHitbox: null,
    moveElapsed: 0,
    moveHitDone: false,
    comboCount: 0,
    dodgeDirX: 0,
    dodgeDirZ: 0,
    rollElapsed: 0,
    rollDuration: def.defense.rollDuration,
    rollIFramesStart: def.defense.rollIFramesStart,
    rollIFramesEnd: def.defense.rollIFramesEnd,
    rollSpeed: def.defense.rollSpeed,
    panicRollsQueued: 0,
    inputBuffer: null,
    moveCooldowns: {},
    blinkCooldown: 0,
    strafeSign: 1,
    strafeSwitchTimer: 1.4,
    passiveBossTimer: 0,
    fightElapsed: 0,
    lastBossPhase: 1,
    forcedPhase2Triggered: false,

    // Custom hook scratchbags (roster files use state.custom OR state.customState OR state.aiMemory)
    custom: {},
    customState: null,
    aiMemory: {},

    // Visual tells read by @65 visual-rig.js & @24 HUD
    visualFlags: {
      exhausted: false,
      healing: false,
      healProgress: 0,
      fakeHealBait: false,
      parryStance: false,
      parrySuccess: false,
      parryWhiff: false,
      guardBroken: false,
      blocking: false,
      shieldCharge: 0,
      hyperArmor: false,
      speedGhosts: false,
      phase2Shock: false,
      pagerFlash: false,
      oodGlitch: false,
      confidenceLevel: 0,
      bowing: Boolean(def.ai.bowAtStart),
      noHitStreak: def.index === 13,
      actingCeo: Boolean(opts.isActingCeo),
      weaponMode: 'coupled',
      overrideSurge: false,
      customState: null,
    },
  };
}

/**
 * Primary Human-Like Soulslike AI Controller.
 */
export class EmployeeBrain {
  /**
   * @param {object} rawDef - Raw or adapted EmployeeDef
   * @param {object} [opts]
   * @param {WorkLinkLearning} [opts.worklink]
   * @param {() => number} [opts.rng]
   * @param {number} [opts.seed]
   * @param {number} [opts.runNumber]
   * @param {boolean} [opts.isActingCeo]
   * @param {object} [opts.eventBus]
   */
  constructor(rawDef, opts = {}) {
    this.def = adaptEmployeeDef(rawDef);
    this.worklink = opts.worklink || new WorkLinkLearning({ runNumber: opts.runNumber ?? 1 });
    this.rng = typeof opts.rng === 'function' ? opts.rng : createDefaultRng(opts.seed ?? 1337 + this.def.index * 97);
    this.eventBus = opts.eventBus || null;
    this.runNumber = Number(opts.runNumber ?? 1);
    this.isActingCeo = Boolean(opts.isActingCeo);

    this.state = createEmployeeRuntimeState(this.def, {
      runNumber: this.runNumber,
      isActingCeo: this.isActingCeo,
      spawnPos: opts.spawnPos,
    });

    // Delayed visual perception queue — enforces ZERO frame-0 input reading!
    /** @type {Array<object>} */
    this._pendingCues = [];
    /** @type {object | null} */
    this._plannedDefense = null;
    this._lastSeenBossAttackKey = null;
    this._lastObservedBossAttackReleaseKey = null;
    this._lastBossAttackStartElapsed = 0;
    this._parrySuccessTimer = 0;
    this._oodGlitchTimer = 0;

    // Invoke optional onInit hook safely
    this._frameEvents = [];
    this._callHook('onInit', this.state, this._makeCtx(null, 0));
  }

  _makeCtx(worldView, simTime) {
    const emit = (type, payload = {}) => this._emit(type, payload);
    return {
      time: simTime,
      runNumber: this.runNumber,
      runCount: this.runNumber,
      isActingCeo: this.isActingCeo,
      rng: this.rng,
      worklink: this.worklink,
      worklinkMemory: this.worklink,
      callMemory: this.worklink,
      worldView,
      eventBus: this.eventBus || { emit },
      emit,
      forceBossPhase2: (meta = {}) => {
        emit('employee_force_phase2', {
          reason: meta.reason || 'employee_override',
          employeeId: this.def.id,
          ...meta,
        });
      },
    };
  }

  _emit(type, payload = {}) {
    // Support both emit('event_name', payload) AND emit({ type: 'event_name', ... }) used by roster hooks!
    let evType = type;
    let evPayload = payload;
    if (type && typeof type === 'object') {
      evPayload = type;
      evType = type.type || 'employee:custom';
    }
    evType = String(evType || 'employee:custom');

    // Latch mandatory Phase 2 override strictly once per fight (Maren/Kyle hook + ai-brain guard)
    if (evType === 'employee_force_phase2') {
      if (this.state.forcedPhase2Triggered) return null;
      this.state.forcedPhase2Triggered = true;
    }

    const ev = {
      employeeId: this.def.id,
      employeeName: this.def.name,
      ...(evPayload && typeof evPayload === 'object' ? evPayload : {}),
      type: evType,
    };
    this._frameEvents.push(ev);
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(evType, ev);
    }
    return ev;
  }

  _callHook(name, ...args) {
    const fn = this.def.hooks?.[name];
    if (typeof fn !== 'function') return undefined;
    try {
      return fn(...args);
    } catch (err) {
      // Fault-tolerant: a single hook glitch never crashes the 60Hz sim!
      this._frameEvents.push({ type: 'employee:hook_error', hook: name, employeeId: this.def.id, error: String(err?.message || err) });
      return undefined;
    }
  }

  _setState(nextState, duration = 0, anim = null) {
    const s = this.state;
    s.state = nextState;
    s.actionState = STATE_TO_CONTRACT[nextState] || EMP_ACTION_STATE.IDLE;
    s.stateTimer = duration;
    if (anim) {
      s.animState = anim;
      s.animTime = 0;
    }
    if (nextState !== 'roll' && nextState !== 'blink') s.isInvulnerable = false;
    if (nextState !== 'block' && nextState !== 'honeypot') s.isBlocking = false;
    if (nextState !== 'parry') s.isParrying = false;
    if (nextState !== 'heal') s.isHealing = false;
    if (nextState !== 'attack') {
      s.activeAttack = null;
      s.activeMoveId = null;
      s.activeHitbox = null;
      s.hyperArmor = false;
    }
  }

  _triggerExhausted() {
    const s = this.state;
    if (s.isExhausted || s.state === 'dead' || s.state === 'guard_broken' || s.state === 'grabbed') return;
    s.exhaustAfterAction = false;
    s.isExhausted = true;
    s.panicRollsQueued = 0;
    this._plannedDefense = null;
    this._setState('exhausted', this.def.stats.exhaustedDuration, 'exhausted_pant');
    this._emit('emp:exhausted', { duration: this.def.stats.exhaustedDuration });
    this._emit('employee:state', {
      subtype: 'exhausted',
      x: s.x,
      z: s.z,
      detail: { duration: this.def.stats.exhaustedDuration },
    });
  }

  _spendStamina(amount, deferExhaust = true) {
    const s = this.state;
    s.stamina -= amount;
    s.staminaRegenDelay = this.def.stats.staminaRegenDelay;
    if (s.stamina <= 0) {
      s.stamina = 0;
      const inCommittedAction =
        s.state === 'roll' || s.state === 'blink' || s.state === 'attack' || s.state === 'parry';
      if (deferExhaust && inCommittedAction) {
        // Negative-stamina debt: let the committed roll/attack/parry
        // FINISH its animation & i-frames, then enter 1.35s exhausted_pant immediately after!
        s.exhaustAfterAction = true;
      } else {
        this._triggerExhausted();
      }
      return false;
    }
    return true;
  }

  /**
   * Step the employee AI forward by `dt` seconds (typically 1/60s).
   * Returns `{ state, events, activeHitbox, deployables, projectiles }`.
   */
  step(dt, worldView, rngOverride = null) {
    if (typeof rngOverride === 'function') this.rng = rngOverride;
    const safeDt = clamp(Number(dt) || 1 / 60, 0, 0.05);
    this._frameEvents = [];

    const s = this.state;
    const simTime = Number(worldView?.time ?? s.time + safeDt);
    s.time = simTime;
    s.fightElapsed += safeDt;
    s.animTime += safeDt;
    s.activeHitbox = null;

    if (s.state === 'dead' || s.hp <= 0) {
      s.state = 'dead';
      s.actionState = EMP_ACTION_STATE.DEAD;
      s.vx = 0;
      s.vz = 0;
      this._syncVisualFlags();
      return this._packResult();
    }

    const boss = worldView?.boss || { x: 0, z: -6, yaw: 0, vx: 0, vz: 0, hp: 1000, maxHp: 1000, phase: 1 };
    const arenaRadius = Number(worldView?.arenaWallRadius ?? WORLD.ARENA_WALL_RADIUS);
    const watchingEmps = worldView?.watchingEmployees || [];
    const ctx = this._makeCtx(worldView, simTime);

    // Tick cooldowns & transient visual timers
    for (const k of Object.keys(s.moveCooldowns)) {
      s.moveCooldowns[k] = Math.max(0, s.moveCooldowns[k] - safeDt);
    }
    if (s.blinkCooldown > 0) s.blinkCooldown = Math.max(0, s.blinkCooldown - safeDt);
    if (s.surgeInvulnTimer > 0) s.surgeInvulnTimer = Math.max(0, s.surgeInvulnTimer - safeDt);
    if (s.spamCounterReadTimer > 0) s.spamCounterReadTimer = Math.max(0, s.spamCounterReadTimer - safeDt);
    if (this._parrySuccessTimer > 0) this._parrySuccessTimer = Math.max(0, this._parrySuccessTimer - safeDt);
    if (this._oodGlitchTimer > 0) this._oodGlitchTimer = Math.max(0, this._oodGlitchTimer - safeDt);

    // 1. Detect Boss Phase 2 transition (full shock on 1st sight, shorter if watched on WorkLink)
    if ((boss.phase || 1) === 2 && s.lastBossPhase === 1) {
      s.lastBossPhase = 2;
      const wlEv = this.worklink.observePhase2Shift(simTime, watchingEmps);
      if (wlEv) this._frameEvents.push(wlEv);
      const alreadyWatched = this.worklink.habits.phase2SeenCount > 1;
      const shockDur = this.def.ai.phase2ShockDuration * (alreadyWatched ? 0.5 : 1.0);
      if (shockDur > 0.15 && s.state !== 'grabbed') {
        this._plannedDefense = null;
        this._setState('phase2_shock', shockDur, 'phase2_shock');
        this._emit('employee:state', { subtype: 'phase2_shock', x: s.x, z: s.z, detail: { duration: shockDur } });
      }
      this._callHook('onPhase2Shift', s, worldView, ctx);
    }

    // 2. Mandatory Phase 2 Override Check (Maren <= 35% HP, Kyle <= 40% HP!)
    if (
      this.def.forcesPhase2 &&
      (boss.phase || 1) === 1 &&
      !s.forcedPhase2Triggered &&
      s.hp / Math.max(1, s.maxHp) <= this.def.forcesPhase2HpRatio
    ) {
      s.visualFlags.overrideSurge = true;
      this._emit('employee_force_phase2', {
        reason: this.def.index === 10 ? 'maren_override' : 'kyle_speedrun_push',
        employeeId: this.def.id,
        hpRatio: Number((s.hp / Math.max(1, s.maxHp)).toFixed(3)),
      });
      this._emit('employee:state', { subtype: 'force_phase2', x: s.x, z: s.z, detail: { forced: true } });
    }

    // 3. Stamina regeneration (paused during actions, exhaustion, or regen delay)
    const staminaBlocked =
      s.state === 'roll' ||
      s.state === 'attack' ||
      s.state === 'sprint' ||
      s.state === 'block' ||
      s.state === 'parry' ||
      s.state === 'exhausted' ||
      s.state === 'guard_broken' ||
      s.state === 'grabbed';
    if (s.staminaRegenDelay > 0) {
      s.staminaRegenDelay = Math.max(0, s.staminaRegenDelay - safeDt);
    } else if (!staminaBlocked && s.stamina < s.maxStamina) {
      s.stamina = Math.min(s.maxStamina, s.stamina + this.def.stats.staminaRegen * safeDt);
    }

    // 4. Observe Boss VisibleCues (STRICTLY delayed by human reactionDelay — ZERO input reading!)
    this._pollBossVisibleCues(boss, worldView, simTime, watchingEmps);
    this._processPerceivedCues(boss, worldView, simTime, ctx);

    // 5. Anti-Keep-Away tracking: if Boss sits far away passively, employees pressure cleanly
    const dxToBoss = boss.x - s.x;
    const dzToBoss = boss.z - s.z;
    const distToBoss = hypot2(dxToBoss, dzToBoss);
    const bossAttacking = Boolean(boss.activeAttack);
    const isBossPassive = !bossAttacking && !boss.isRecovering && distToBoss > this.def.ai.activeEdgeRange + 1.5;
    if (isBossPassive) {
      s.passiveBossTimer += safeDt;
    } else {
      s.passiveBossTimer = Math.max(0, s.passiveBossTimer - safeDt * 1.5);
    }
    const passiveEv = this.worklink.observePassiveKeepAway(safeDt, s.passiveBossTimer > 1.8, simTime, this.def, watchingEmps);
    if (passiveEv) this._frameEvents.push(passiveEv);

    // 6. Run employee's custom onUpdate hook safely
    this._callHook('onUpdate', s, worldView, safeDt, ctx);

    // 7. Execute committed / locked states first
    if (s.state === 'grabbed') {
      s.vx = 0;
      s.vz = 0;
      this._syncVisualFlags();
      return this._packResult();
    }

    if (s.state === 'exhausted' || s.state === 'guard_broken' || s.state === 'staggered' || s.state === 'phase2_shock' || s.state === 'parry_whiff') {
      s.stateTimer -= safeDt;
      s.vx *= Math.max(0, 1 - 10 * safeDt);
      s.vz *= Math.max(0, 1 - 10 * safeDt);
      if (s.stateTimer <= 0) {
        const wasExhausted = s.state === 'exhausted';
        const wasGuardBroken = s.state === 'guard_broken';
        s.isExhausted = false;
        s.isGuardBroken = false;
        if (wasExhausted || wasGuardBroken) {
          s.stamina = Math.max(s.stamina, s.maxStamina * 0.52);
        }
        this._setState('idle', 0, 'idle');
        // Execute buffered panic-roll if queued during hitstun!
        if (s.panicRollsQueued > 0 && s.stamina > 0) {
          s.panicRollsQueued -= 1;
          this._startRoll(boss, true, simTime);
        }
      }
      this._integrateMotion(safeDt, arenaRadius, boss);
      this._syncVisualFlags();
      return this._packResult();
    }

    if (s.state === 'bow') {
      s.stateTimer -= safeDt;
      s.vx = 0;
      s.vz = 0;
      s.yaw = Math.atan2(dxToBoss, dzToBoss);
      if (s.stateTimer <= 0) {
        s.visualFlags.bowing = false;
        this._setState('idle', 0, 'idle');
      }
      this._syncVisualFlags();
      return this._packResult();
    }

    if (s.state === 'roll' || s.state === 'blink') {
      this._stepRoll(safeDt, boss, simTime);
      this._integrateMotion(safeDt, arenaRadius, boss);
      this._syncVisualFlags();
      return this._packResult();
    }

    if (s.state === 'parry') {
      this._stepParry(safeDt, boss);
      this._integrateMotion(safeDt, arenaRadius, boss);
      this._syncVisualFlags();
      return this._packResult();
    }

    if (s.state === 'heal') {
      this._stepHeal(safeDt, boss, simTime);
      this._integrateMotion(safeDt, arenaRadius, boss);
      this._syncVisualFlags();
      return this._packResult();
    }

    if (s.state === 'fake_heal') {
      this._stepFakeHeal(safeDt, boss, simTime);
      this._integrateMotion(safeDt, arenaRadius, boss);
      this._syncVisualFlags();
      return this._packResult();
    }

    if (s.state === 'block' || s.state === 'honeypot') {
      // Allow Darius's Honeypot or scheduled dodge/parry overrides to break guard cleanly!
      if (this._plannedDefense && simTime >= this._plannedDefense.executeAt && this._plannedDefense.type !== 'block') {
        const plan = this._plannedDefense;
        this._plannedDefense = null;
        s.isBlocking = false;
        this._executePlannedDefense(plan, boss, simTime);
        this._integrateMotion(safeDt, arenaRadius, boss);
        this._syncVisualFlags();
        return this._packResult();
      }
      // Let custom guard-counter hooks (e.g. Toby 'Per My Last Email' / Hank capacitor discharge!) fire out of block!
      const blockCmd = this._callHook('evaluateCustomAction', s, worldView, ctx);
      if (blockCmd && (blockCmd.type || blockCmd.action) && (blockCmd.type || blockCmd.action) !== 'block') {
        s.isBlocking = false;
        if (this._applyCustomCommand(blockCmd, boss, simTime)) {
          this._integrateMotion(safeDt, arenaRadius, boss);
          this._syncVisualFlags();
          return this._packResult();
        }
      }
      s.stateTimer -= safeDt;
      s.isBlocking = true;
      s.yaw = lerpAngle(s.yaw, Math.atan2(dxToBoss, dzToBoss), clamp(safeDt * 10, 0, 1));
      const inv = 1 / Math.max(0.001, distToBoss);
      const rx = (dzToBoss * inv) * s.strafeSign;
      const rz = (-dxToBoss * inv) * s.strafeSign;
      s.vx = rx * this.def.stats.moveSpeed * 0.42;
      s.vz = rz * this.def.stats.moveSpeed * 0.42;
      if (s.stateTimer <= 0 || s.stamina <= 0) {
        s.isBlocking = false;
        this._setState('idle', 0, 'idle');
      }
      this._integrateMotion(safeDt, arenaRadius, boss);
      this._syncVisualFlags();
      return this._packResult();
    }

    if (s.state === 'attack') {
      this._stepAttack(safeDt, boss, worldView, simTime, ctx);
      this._integrateMotion(safeDt, arenaRadius, boss);
      this._syncVisualFlags();
      return this._packResult();
    }

    // 8. Check scheduled defensive reaction timing (dodge / parry / block / blink!)
    if (this._plannedDefense && simTime >= this._plannedDefense.executeAt) {
      const plan = this._plannedDefense;
      // Fair visual hold-patience: skilled soulslike veterans visibly see the Boss STILL holding
      // a delayed windup (not yet in the final 0.10s release glint) and hold their roll!
      // Novices (delayReadSkill <= 0.35) do NOT hold -> they panic-roll early & get Roll-Caught!
      const atk = boss.activeAttack;
      const maxHoldWait = Math.max(0, (this.def.ai.delayReadSkill - 0.32) * 1.15);
      if (
        atk &&
        atk.stage === 'WINDUP' &&
        !plan.bittenFeint &&
        maxHoldWait > 0.05 &&
        (plan.heldWait || 0) < maxHoldWait
      ) {
        const totalWindup = Number(atk.windupSec ?? atk.windup ?? 0.5) + Number(atk.delayHeldSec ?? 0);
        const timeToRelease = totalWindup - Number(atk.elapsed ?? 0);
        // Boss hasn't flashed the 0.12s release glint yet -> veteran waits calmly!
        if (timeToRelease > 0.14) {
          plan.heldWait = (plan.heldWait || 0) + safeDt;
          plan.executeAt = simTime + 0.04;
        } else {
          this._plannedDefense = null;
          this._executePlannedDefense(plan, boss, simTime);
          this._integrateMotion(safeDt, arenaRadius, boss);
          this._syncVisualFlags();
          return this._packResult();
        }
      } else {
        this._plannedDefense = null;
        this._executePlannedDefense(plan, boss, simTime);
        this._integrateMotion(safeDt, arenaRadius, boss);
        this._syncVisualFlags();
        return this._packResult();
      }
    }

    // 9. Check custom employee action hook (`evaluateCustomAction`)
    const customCmd = this._callHook('evaluateCustomAction', s, worldView, ctx);
    if (customCmd && this._applyCustomCommand(customCmd, boss, simTime)) {
      this._integrateMotion(safeDt, arenaRadius, boss);
      this._syncVisualFlags();
      return this._packResult();
    }
    if (this.def.customBehavior) {
      try {
        const legacyCmd = this.def.customBehavior({ state: s, def: this.def, worldView, worklink: this.worklink, rng: this.rng });
        if (legacyCmd && this._applyCustomCommand(legacyCmd, boss, simTime)) {
          this._integrateMotion(safeDt, arenaRadius, boss);
          this._syncVisualFlags();
          return this._packResult();
        }
      } catch (_) { /* isolated */ }
    }

    // 10. Core Soulslike Neutral / Heal / Punish / Pressure Decision Tree
    this._decideNeutralAction(safeDt, boss, distToBoss, dxToBoss, dzToBoss, worldView, simTime);
    this._integrateMotion(safeDt, arenaRadius, boss);
    this._syncVisualFlags();
    return this._packResult();
  }

  /**
   * Polls Boss's public telegraph state and enqueues VisibleCues ONLY after
   * human perceptionDelay (+ seeded jitter). ZERO frame-0 input reading!
   */
  _pollBossVisibleCues(boss, worldView, simTime, watchingEmps) {
    const atk = boss.activeAttack;
    if (atk) {
      const attackId = atk.attackId || atk.id || 'boss_attack';
      const elapsed = Number(atk.elapsed ?? 0);
      const startStamp = Math.round((simTime - elapsed) * 10);
      const key = `${attackId}_${atk.comboStep ?? 0}_${startStamp}`;

      // Enqueue visual cue once telegraph becomes visible (elapsed >= 0.015s)
      if (elapsed >= 0.015 && key !== this._lastSeenBossAttackKey) {
        this._lastSeenBossAttackKey = key;
        const baseWindup = Number(atk.windupSec ?? atk.windup ?? 0.50);
        const totalPlannedWindup = baseWindup + Number(atk.delayHeldSec ?? 0);
        const preIntel = this.worklink.getAttackIntel(attackId, this.def.ai.learningWeight, simTime);
        // True timing shift ONLY when WorkLink was conditioned on a prior hold & Boss genuinely shifted >=0.24s!
        const isTimingShift = Boolean(
          atk.wasFeinted ||
          (preIntel.isConditioned &&
            preIntel.expectedRelease != null &&
            Math.abs(totalPlannedWindup - preIntel.expectedRelease) >= 0.24)
        );
        const cue = {
          key,
          attackId,
          attackName: atk.name || atk.attackName || attackId,
          phase: boss.phase || atk.phase || 1,
          category: atk.category || (atk.isGrab ? 'grab' : 'melee'),
          apparentWindup: isTimingShift ? totalPlannedWindup : (preIntel.expectedRelease ?? baseWindup),
          baseWindup,
          isTimingShift,
          wasFeinted: Boolean(atk.wasFeinted),
          isDelayed: Boolean(atk.isDelayed || baseWindup >= 0.60 || (atk.delayHeldSec ?? 0) > 0.1),
          isGrab: Boolean(atk.isGrab || atk.category === 'grab'),
          isUnblockable: Boolean(atk.isUnblockable || atk.isGrab),
          isParryable: atk.isParryable !== undefined ? Boolean(atk.isParryable) : !atk.isGrab && !atk.isAoE && !atk.isUnblockable,
          isAoE: Boolean(atk.isAoE || atk.dangerShape === 'ring' || atk.dangerShape === 'circle'),
          threatShape: atk.threatShape || atk.dangerShape || 'arc',
          dangerRadius: Number(atk.dangerRadius ?? 4.5),
          dangerLength: Number(atk.dangerLength ?? 8.0),
          origin: { x: boss.x, z: boss.z },
          facing: boss.yaw,
          startedAt: simTime - elapsed,
        };

        // Feed WorkLink call-learning engine (watching employees observe the visible telegraph!)
        const wlEvents = this.worklink.observeTelegraph(cue, simTime, this.def, watchingEmps);
        for (const ev of wlEvents) this._forwardWorklinkEvent(ev);

        // Compute fair human perception arrival time (HARD FLOOR >= 0.135s!)
        const jitter = (this.rng() * 2 - 1) * this.def.ai.reactionJitterSec;
        const reactDelay = Math.max(0.135, this.def.ai.perceptionDelay + jitter);
        this._pendingCues.push({ cue, perceiveAt: simTime + reactDelay });
      }

      // When Boss attack actually enters ACTIVE, observe its real release timing
      // so WorkLink learns delays & detects Boss Timing Feints!
      const isNowActive = atk.stage === 'ACTIVE' || (elapsed >= Number(atk.windupSec ?? atk.windup ?? 0.5));
      if (isNowActive && key !== this._lastObservedBossAttackReleaseKey) {
        this._lastObservedBossAttackReleaseKey = key;
        const actualWindup = Number(atk.windupSec ?? atk.windup ?? 0.5) + Number(atk.delayHeldSec ?? 0);
        const rel = this.worklink.observeRelease(attackId, actualWindup, simTime, this.def);
        if (rel.event) this._forwardWorklinkEvent(rel.event);
      }
    } else {
      // Boss feint-canceled windup! A nervous/conditioned player who already perceived the cue may still panic-roll!
      this._lastSeenBossAttackKey = null;
    }

    // Also perceive imminent Boss hazards & incoming Boss projectiles with strict >=0.135s human delay!
    const hazards = worldView?.hazards;
    if (Array.isArray(hazards) && hazards.length > 0 && !this._plannedDefense) {
      for (const h of hazards) {
        if (!h || h.owner === 'employee' || h.owner === this.def.id) continue;
        const hx = h.x ?? h.pos?.x ?? boss.x;
        const hz = h.z ?? h.pos?.z ?? boss.z;
        const dist = hypot2(hx - this.state.x, hz - this.state.z);
        const threatR = Number(h.radius ?? 2.2) + 1.0;
        const timeToDet = h.detonateAt !== undefined ? h.detonateAt - simTime : 0.36;
        // Throttle multi-puddle spam when stamina is low unless detonation is imminent!
        if (dist <= threatR && timeToDet > 0 && timeToDet <= 0.48 && (this.state.stamina >= 32 || timeToDet <= 0.24)) {
          const hKey = `hz_${h.id || Math.round(hx)}_${Math.round(hz)}`;
          if (!this._pendingCues.some((p) => p.cue.key === hKey)) {
            const reactDelay = Math.max(0.135, this.def.ai.perceptionDelay);
            this._pendingCues.push({
              cue: {
                key: hKey,
                attackId: h.attackId || h.kind || 'boss_hazard',
                attackName: h.kind || 'Hazard',
                isAoE: true,
                isGrab: false,
                isUnblockable: true,
                isParryable: false,
                threatShape: 'circle',
                dangerRadius: threatR,
                origin: { x: hx, z: hz },
                startedAt: simTime,
                apparentWindup: timeToDet,
                isHazard: true,
              },
              perceiveAt: simTime + Math.max(0.135, reactDelay),
            });
            break;
          }
        }
      }
    }

    const projectiles = worldView?.projectiles;
    if (Array.isArray(projectiles) && projectiles.length > 0 && !this._plannedDefense && this.state.stamina >= 22) {
      for (const p of projectiles) {
        if (!p || p.owner === 'employee' || p.owner === this.def.id) continue;
        const px = p.x ?? p.pos?.x ?? 0;
        const pz = p.z ?? p.pos?.z ?? 0;
        const vx = p.vx ?? p.vel?.x ?? 0;
        const vz = p.vz ?? p.vel?.z ?? 0;
        const spd = hypot2(vx, vz);
        if (spd < 1.0) continue;
        const rx = this.state.x - px;
        const rz = this.state.z - pz;
        const tHit = (rx * vx + rz * vz) / (spd * spd);
        if (tHit > 0.08 && tHit <= 0.55) {
          const closestDist = hypot2(rx - vx * tHit, rz - vz * tHit);
          if (closestDist <= (p.radius || 0.65) + 1.15) {
            const pKey = `proj_${p.id || Math.round(px)}_${Math.round(pz)}`;
            if (!this._pendingCues.some((it) => it.cue.key === pKey)) {
              const reactDelay = Math.max(0.135, this.def.ai.perceptionDelay);
              this._pendingCues.push({
                cue: {
                  key: pKey,
                  attackId: p.attackId || p.kind || 'boss_projectile',
                  attackName: p.kind || 'Projectile',
                  category: 'ranged',
                  isAoE: false,
                  isGrab: false,
                  isUnblockable: false,
                  isParryable: false,
                  threatShape: 'line',
                  dangerRadius: 2.0,
                  origin: { x: px, z: pz },
                  startedAt: simTime,
                  apparentWindup: tHit,
                  isHazard: true,
                },
                perceiveAt: simTime + Math.max(0.135, reactDelay),
              });
              break;
            }
          }
        }
      }
    }
  }

  /**
   * Process cues whose human reactionDelay has now elapsed!
   */
  _processPerceivedCues(boss, worldView, simTime, ctx) {
    if (this._pendingCues.length === 0) return;
    const ready = [];
    const remaining = [];
    for (const item of this._pendingCues) {
      if (simTime >= item.perceiveAt) ready.push(item);
      else remaining.push(item);
    }
    this._pendingCues = remaining;

    for (const { cue } of ready) {
      this._reactToPerceivedCue(cue, boss, worldView, simTime, ctx);
    }
  }

  _reactToPerceivedCue(cue, boss, worldView, simTime, ctx) {
    const s = this.state;
    if (s.state === 'dead' || s.state === 'grabbed' || s.state === 'exhausted' || s.state === 'guard_broken') {
      return;
    }

    const ai = this.def.ai;
    const def = this.def.defense;
    const intel = this.worklink.getAttackIntel(cue.attackId, ai.learningWeight, simTime);
    const habits = this.worklink.getHabitModifiers(ai.learningWeight);
    s.visualFlags.confidenceLevel = intel.effectiveConfidence;

    // Give roster hook (onBossCue OR onBossTelegraph — never double-fire!) first shot at bespoke responses
    const cueHookName = typeof this.def.hooks?.onBossCue === 'function' ? 'onBossCue' : 'onBossTelegraph';
    const hookResp =
      cueHookName === 'onBossCue'
        ? this._callHook('onBossCue', s, cue, this.worklink, ctx)
        : this._callHook('onBossTelegraph', s, cue, ctx);

    // If employee is in fake_heal_bait and Boss bites with a ranged/charge/lunge, roll-cancel & punish!
    if (s.state === 'fake_heal') {
      this._startRoll(boss, false, simTime, 'through');
      return;
    }

    // Check distance relevance — don't panic-roll across the entire penthouse for a tiny melee swing
    const dist = hypot2(boss.x - s.x, boss.z - s.z);
    const threatReach = cue.isAoE ? Math.max(cue.dangerRadius + 2.0, 8.5) : cue.category === 'ranged' ? 24.0 : Math.max(cue.dangerRadius + 2.2, 6.8);
    if (dist > threatReach && !cue.isHazard) {
      // Safe distance — competent players may even use this to heal or close in!
      return;
    }

    // Sora / OOD sensitivity: unseen move causes brief human hesitation glitch!
    if (intel.isOOD && ai.oodSensitivity > 0.25 && this.rng() < ai.oodSensitivity * 0.75) {
      this._oodGlitchTimer = 0.22;
      this._emit('employee:state', { subtype: 'ood_glitch', x: s.x, z: s.z, detail: { attackId: cue.attackId } });
    }

    // Estimate release impact time using human skill + WorkLink learning!
    // Unseen delayed attacks trick novices & even veterans into rolling early on naiveWindupGuess!
    let estimatedWindup;
    const knowsRealTiming = intel.isConditioned || (intel.timesSeen >= 2 && ai.learningWeight >= 0.45);
    if (knowsRealTiming && intel.expectedRelease) {
      // Rely on WorkLink conditioned timing -> VULNERABLE TO BOSS TIMING FEINTS!
      estimatedWindup = intel.expectedRelease;
    } else if (cue.isDelayed) {
      // Blend naive early guess (0.44s) vs true apparentWindup by delayReadSkill
      const readSkill = clamp(ai.delayReadSkill + intel.dodgeBoost * 0.5, 0.05, 0.96);
      estimatedWindup = ai.naiveWindupGuess * (1 - readSkill) + cue.apparentWindup * readSkill;
    } else {
      estimatedWindup = cue.apparentWindup;
    }

    // Shrink timing error as WorkLink confidence & spam climb!
    // Memorized / spammed attacks (timesSeen>=3 or isSpamAlert, NOT feinted!) on index>=5
    // get razor-sharp WorkLink mastery (<=0.015s err, +0.06s i-frames, 1.35x counter-read punish!).
    // Zero bonus when Boss timing-feints so Conditioned Roll-Catches still crush them!
    const isMemorizedUnfeinted =
      this.def.index >= 5 &&
      !cue.isTimingShift &&
      !cue.wasFeinted &&
      (intel.timesSeen >= 3 || intel.isSpamAlert);
    const spamShrink = isMemorizedUnfeinted
      ? Math.max(0.08, 1 - intel.effectiveConfidence * 0.90)
      : Math.max(0.25, 1 - intel.effectiveConfidence * 0.55 - intel.dodgeBoost * 0.5);
    const rawSwingBonus = !cue.isDelayed && !cue.isTimingShift && this.def.index >= 6 ? 0.48 : 1.0;
    const errStd = isMemorizedUnfeinted
      ? Math.min(0.015, Math.max(0.008, ai.timingErrorStd * spamShrink))
      : Math.max(0.018, ai.timingErrorStd * spamShrink * rawSwingBonus);
    const timingErr = gaussianRng(this.rng) * errStd;
    const predictedImpactAt = cue.startedAt + Math.max(0.18, estimatedWindup + timingErr);

    // Choose defensive response: hook override -> grab dodge -> blink -> parry -> block -> 0-stam strafe -> roll!
    let responseType = 'roll';
    let rollMode = this.rng() < ai.backRollBias ? 'back' : 'through';

    if (hookResp && (hookResp.overrideResponse || hookResp.action || hookResp.type)) {
      responseType = hookResp.overrideResponse || hookResp.action || hookResp.type;
    } else if (cue.isGrab) {
      // Shield turtles with low grab alertness keep blocking and GET GRABBED!
      const recognizesGrab = ai.delayReadSkill + habits.grabAlertness >= 0.50 || intel.timesSeen >= 2;
      if (!recognizesGrab && def.canBlock && this.rng() < ai.blockTendency) {
        responseType = 'block';
      } else {
        responseType = 'roll';
        rollMode = 'lateral';
      }
    } else if (def.canBlink && s.blinkCooldown <= 0 && s.stamina >= def.blinkStaminaCost && (intel.effectiveConfidence >= 0.45 || cue.isAoE)) {
      responseType = 'blink';
    } else if (def.canParry && cue.isParryable && s.stamina >= def.parryStaminaCost && this.rng() < ai.parryTendency + intel.dodgeBoost * 0.25) {
      responseType = 'parry';
    } else if (def.canBlock && !cue.isUnblockable && s.stamina >= 28 && this.rng() < ai.blockTendency) {
      responseType = 'block';
    } else if (
      !cue.isAoE &&
      cue.threatShape === 'line' &&
      ai.strafeDodgeSkill > 0.35 &&
      this.rng() < ai.strafeDodgeSkill + intel.dodgeBoost * 0.3
    ) {
      responseType = 'strafe_dodge';
    } else {
      responseType = 'roll';
      if (intel.isSpamAlert || ai.learningWeight >= 0.6) {
        rollMode = intel.knownSafeZone === 'out_of_range' ? 'back' : intel.knownSafeZone === 'lateral_roll' ? 'lateral' : 'through';
      }
    }

    // Lead time so i-frames / parry active window overlap predictedImpactAt!
    const leadTime =
      responseType === 'parry'
        ? def.parryWindup + def.parryActive * 0.4
        : responseType === 'block'
          ? 0.14
          : Math.min(0.18, def.rollIFramesEnd * 0.42);

    const executeAt = Math.max(simTime, predictedImpactAt - leadTime + (this._oodGlitchTimer > 0 ? 0.14 : 0));

    // If currently healing and a lethal threat is perceived, panic-novices stay locked (get sniped!),
    // while veterans abort heal only if still very early (<0.25)
    if (s.state === 'heal') {
      if (ai.healDiscipline >= 0.72 && s.healProgress < 0.22) {
        s.isHealing = false;
        this._setState('idle', 0, 'idle');
      } else {
        return; // Committed to heal -> Boss gets the Heal-Intercept!
      }
    }

    // If attacking, respect commitment (cannot roll-cancel mid-windup/active;
    // veterans can roll-cancel late attack recovery via this buffered defense!)
    if (s.state === 'attack') {
      s.inputBuffer = {
        type: responseType,
        rollMode,
        cue,
        executeAt: hookResp && Number.isFinite(hookResp.delay) ? Math.max(simTime, simTime + hookResp.delay) : executeAt,
        expiresAt: simTime + 0.70,
        customDir: hookResp?.dir || null,
      };
      return;
    }

    this._plannedDefense = {
      type: isMemorizedUnfeinted && cue.category === 'ranged' ? 'roll' : responseType,
      rollMode: isMemorizedUnfeinted && cue.category === 'ranged' ? 'lateral' : rollMode,
      cue,
      executeAt: hookResp && Number.isFinite(hookResp.delay) ? Math.max(simTime, simTime + hookResp.delay) : executeAt,
      intel,
      memorizedUnfeinted: isMemorizedUnfeinted,
      bittenFeint: Boolean(cue.isTimingShift || hookResp?.offScript),
      heldWait: 0,
      customDir: hookResp?.dir || null,
    };
  }

  _executePlannedDefense(plan, boss, simTime) {
    const s = this.state;
    const def = this.def.defense;
    const ai = this.def.ai;

    if (plan.type === 'blink' && def.canBlink && s.blinkCooldown <= 0 && s.stamina >= def.blinkStaminaCost) {
      this._startBlink(boss, simTime, plan.customDir);
      return;
    }
    if (plan.type === 'parry' && def.canParry && s.stamina >= def.parryStaminaCost) {
      this._spendStamina(def.parryStaminaCost);
      if (s.state === 'exhausted') return;
      s.isParrying = false; // becomes true after parryWindup!
      this._setState('parry', def.parryWindup + def.parryActive + def.parryRecovery, 'parry_stance');
      s.moveElapsed = 0;
      return;
    }
    if (plan.type === 'block' && def.canBlock && s.stamina > 8) {
      s.isBlocking = true;
      this._setState('block', 0.55, 'block_guard');
      return;
    }
    if (plan.type === 'strafe_dodge') {
      // 0-stamina veteran lateral sidestep!
      const toBossAngle = Math.atan2(boss.x - s.x, boss.z - s.z);
      const perp = toBossAngle + (Math.PI / 2) * s.strafeSign;
      s.vx = Math.sin(perp) * this.def.stats.sprintSpeed * 0.92;
      s.vz = Math.cos(perp) * this.def.stats.sprintSpeed * 0.92;
      this._setState('strafe', 0.35, 'strafe_fast');
      return;
    }

    // Default: Dodge Roll (with authentic novice panic-roll chaining!)
    const isPanic = !plan.memorizedUnfeinted && this.rng() < ai.panicRollChance && (plan.cue?.isDelayed || s.hp / s.maxHp < 0.65);
    if (isPanic && ai.panicRollChance > 0.35) {
      s.panicRollsQueued = Math.min(2, s.panicRollsQueued + (this.rng() < ai.panicRollChance * 0.7 ? 2 : 1));
    }
    if (this._startRoll(boss, isPanic, simTime, plan.rollMode, plan.customDir) && plan.memorizedUnfeinted) {
      // Memorized WorkLink spam read (unfeinted): +0.06s crisp evade window + 1.35x Counter-Read punish!
      s.rollIFramesEnd = Math.min(s.rollDuration - 0.04, s.rollIFramesEnd + 0.06);
      s.spamCounterReadTimer = 1.65;
    }
  }

  _startRoll(boss, isPanic = false, simTime = 0, mode = null, customDir = null) {
    const s = this.state;
    const def = this.def.defense;
    if (s.isExhausted || s.stamina <= 0) return false;

    const dx = boss.x - s.x;
    const dz = boss.z - s.z;
    const len = Math.max(0.001, hypot2(dx, dz));
    const fx = dx / len;
    const fz = dz / len;
    const rx = fz * s.strafeSign;
    const rz = -fx * s.strafeSign;

    let dirX = rx;
    let dirZ = rz;
    if (customDir && typeof customDir === 'object' && Number.isFinite(customDir.x) && Number.isFinite(customDir.z)) {
      const cl = Math.max(0.001, hypot2(customDir.x, customDir.z));
      dirX = customDir.x / cl;
      dirZ = customDir.z / cl;
    } else {
      let chosen = mode || (this.rng() < this.def.ai.backRollBias ? 'back' : 'through');
      if (typeof customDir === 'string') {
        if (/back/i.test(customDir)) chosen = 'back';
        else if (/side|left|right|lateral/i.test(customDir)) chosen = /forward/i.test(customDir) ? 'through' : 'lateral';
        else if (/forward|through/i.test(customDir)) chosen = 'through';
      }
      if (chosen === 'back') {
        dirX = -fx * 0.88 + rx * 0.25;
        dirZ = -fz * 0.88 + rz * 0.25;
      } else if (chosen === 'through') {
        // Classic veteran soulslike roll INTO and PAST the Boss's flank!
        dirX = fx * 0.58 + rx * 0.82;
        dirZ = fz * 0.58 + rz * 0.82;
      } else {
        dirX = rx;
        dirZ = rz;
      }
      const dl = Math.max(0.001, hypot2(dirX, dirZ));
      dirX /= dl;
      dirZ /= dl;
    }

    s.dodgeDirX = dirX;
    s.dodgeDirZ = dirZ;
    s.rollElapsed = 0;
    s.rollDuration = def.rollDuration;
    s.rollIFramesStart = def.rollIFramesStart;
    s.rollIFramesEnd = def.rollIFramesEnd;
    s.rollSpeed = def.rollSpeed;
    s.yaw = Math.atan2(dirX, dirZ);

    this._setState('roll', def.rollDuration, isPanic ? 'panic_roll' : 'dodge_roll');
    this._spendStamina(def.rollStaminaCost);
    this._emit('emp:dodge', { dir: { x: dirX, z: dirZ }, isPanicRoll: isPanic, staminaLeft: Math.round(s.stamina) });
    return true;
  }

  _startBlink(boss, simTime, customDir = null) {
    const s = this.state;
    const def = this.def.defense;
    let tx, tz;
    if (customDir && Number.isFinite(customDir.x) && Number.isFinite(customDir.z)) {
      const cl = Math.max(0.001, hypot2(customDir.x, customDir.z));
      tx = customDir.x / cl;
      tz = customDir.z / cl;
    } else {
      const dx = boss.x - s.x;
      const dz = boss.z - s.z;
      const len = Math.max(0.001, hypot2(dx, dz));
      const fx = dx / len;
      const fz = dz / len;
      const rx = fz * s.strafeSign;
      const rz = -fx * s.strafeSign;
      tx = fx * 0.5 + rx * 0.86;
      tz = fz * 0.5 + rz * 0.86;
    }

    const blinkIFrames = Number(def.blinkIFrames ?? 0.34);
    const blinkRecovery = Number(def.blinkRecovery ?? 0.22);
    const blinkDur = blinkIFrames + blinkRecovery;

    s.x += tx * def.blinkDistance;
    s.z += tz * def.blinkDistance;
    s.dodgeDirX = tx;
    s.dodgeDirZ = tz;
    s.rollElapsed = 0;
    s.rollDuration = blinkDur;
    s.rollIFramesStart = 0;
    s.rollIFramesEnd = blinkIFrames;
    s.rollSpeed = 3.2;
    s.blinkCooldown = def.blinkCooldown;

    this._setState('blink', blinkDur, 'blink_ghost');
    this._spendStamina(def.blinkStaminaCost);
    this._emit('emp:dodge', { dir: { x: tx, z: tz }, isBlink: true, staminaLeft: Math.round(s.stamina) });
  }

  _stepRoll(dt, boss, simTime) {
    const s = this.state;
    s.rollElapsed += dt;
    s.isInvulnerable = s.rollElapsed >= s.rollIFramesStart && s.rollElapsed <= s.rollIFramesEnd;
    const speedCurve = s.rollElapsed <= s.rollIFramesEnd ? 1.0 : 0.35; // slows during vulnerable recovery tail!
    s.vx = s.dodgeDirX * s.rollSpeed * speedCurve;
    s.vz = s.dodgeDirZ * s.rollSpeed * speedCurve;

    if (s.rollElapsed >= s.rollDuration) {
      s.isInvulnerable = false;
      // If negative-stamina debt triggered on this final roll, enter exhaustion NOW (after i-frames!)
      if (s.exhaustAfterAction) {
        this._triggerExhausted();
        return;
      }
      // WorkLink Spam Counter: if a spammed Boss attack is STILL active as roll ends, chain a clean 2nd evade!
      const spammedStillActive =
        this.def.index >= 6 &&
        boss.activeAttack &&
        boss.activeAttack.stage === 'ACTIVE' &&
        s.stamina >= this.def.defense.rollStaminaCost + 12 &&
        this.worklink.getAttackIntel(boss.activeAttack.attackId || boss.activeAttack.id, this.def.ai.learningWeight, simTime).isSpamAlert;
      if (spammedStillActive) {
        this._startRoll(boss, false, simTime, 'through');
        return;
      }
      // Clean roll near Boss opens an immediate soulslike roll-attack punish window!
      if (hypot2(boss.x - s.x, boss.z - s.z) <= 5.2) {
        s.postRollPunishTimer = 0.55;
      }
      this._setState('idle', 0, 'idle');
      // Chain queued panic-rolls if stamina permits (classic intern stamina-suicide!)
      if (s.panicRollsQueued > 0 && s.stamina > 0 && !s.isExhausted) {
        s.panicRollsQueued -= 1;
        this._startRoll(boss, true, simTime, 'back');
      }
    }
  }

  _stepParry(dt, boss) {
    const s = this.state;
    const def = this.def.defense;
    s.moveElapsed += dt;
    s.vx *= 0.82;
    s.vz *= 0.82;
    s.yaw = Math.atan2(boss.x - s.x, boss.z - s.z);

    const activeStart = def.parryWindup;
    const activeEnd = def.parryWindup + def.parryActive;
    s.isParrying = s.moveElapsed >= activeStart && s.moveElapsed <= activeEnd;

    if (s.moveElapsed > activeEnd) {
      // Missed parry -> amber AUTH TIMEOUT whiff punish window!
      s.isParrying = false;
      this._callHook('onParryResult', s, false, boss.activeAttack, this._makeCtx(null, s.time));
      this._setState('parry_whiff', def.parryRecovery, 'parry_whiff');
      this._emit('employee:state', { subtype: 'parry_whiff', x: s.x, z: s.z });
    }
  }

  _stepHeal(dt, boss, simTime) {
    const s = this.state;
    const dur = this.def.stats.flaskDuration;
    s.stateTimer -= dt;
    s.isHealing = true;
    s.vx *= 0.78;
    s.vz *= 0.78;
    s.yaw = Math.atan2(boss.x - s.x, boss.z - s.z);
    s.healProgress = clamp(1 - s.stateTimer / Math.max(0.1, dur), 0, 1);

    if (!s.healApplied && s.healProgress >= this.def.stats.flaskHealAt) {
      s.healApplied = true;
      s.flasks = Math.max(0, s.flasks - 1);
      const healAmt = Math.round(s.maxHp * this.def.stats.flaskHealFraction);
      s.hp = Math.min(s.maxHp, s.hp + healAmt);
      this.worklink.observeHealPunish(false, simTime, this.def);
      this._emit('emp:heal:complete', { healAmount: healAmt, flasksLeft: s.flasks });
      this._emit('employee:state', { subtype: 'heal_complete', x: s.x, z: s.z, detail: { healAmount: healAmt, flasksLeft: s.flasks } });
    }

    if (s.stateTimer <= 0) {
      s.isHealing = false;
      s.healProgress = 0;
      this._setState('idle', 0, 'idle');
    }
  }

  _stepFakeHeal(dt, boss, simTime) {
    const s = this.state;
    s.stateTimer -= dt;
    s.vx *= 0.8;
    s.vz *= 0.8;
    s.yaw = Math.atan2(boss.x - s.x, boss.z - s.z);
    if (s.stateTimer <= 0) {
      // Boss did not bite the fake heal!
      const ev = this.worklink.emitCustomFeint('bluff_called', 'fake_heal', 'Fake-Heal Bait', this.def, simTime);
      this._frameEvents.push(ev);
      this._setState('idle', 0, 'idle');
    }
  }

  _startAttack(atk, boss, simTime) {
    const s = this.state;
    if (!atk || s.isExhausted || s.stamina <= 0) return false;

    const dx = boss.x - s.x;
    const dz = boss.z - s.z;
    s.yaw = Math.atan2(dx, dz);
    s.activeAttack = atk;
    s.activeMoveId = atk.id;
    s.moveElapsed = 0;
    s.stepIn = 0;
    s.moveHitDone = false;
    s.hyperArmor = Boolean(atk.hyperArmor);
    s.moveCooldowns[atk.id] = atk.cooldown;

    const total = atk.windup + atk.active + atk.recovery;
    this._setState('attack', total, atk.animState);
    s.actionState = EMP_ACTION_STATE.ATTACK_WINDUP;
    this._spendStamina(atk.staminaCost);

    this._emit('emp:attack:start', { moveId: atk.id, moveName: atk.name, windupSec: atk.windup, pos: { x: s.x, z: s.z } });
    return true;
  }

  _stepAttack(dt, boss, worldView, simTime, ctx) {
    const s = this.state;
    const atk = s.activeAttack;
    if (!atk) {
      this._setState('idle', 0, 'idle');
      return;
    }

    s.moveElapsed += dt;
    const windupEnd = atk.windup;
    const activeEnd = atk.windup + atk.active;
    const total = activeEnd + atk.recovery;

    if (s.moveElapsed < windupEnd) {
      s.actionState = EMP_ACTION_STATE.ATTACK_WINDUP;
      // Gentle tracking during windup only
      s.yaw = lerpAngle(s.yaw, Math.atan2(boss.x - s.x, boss.z - s.z), clamp(dt * 8, 0, 1));
      // He steps in so that the blade one sees touches: the blow itself covers the same ground as before,
      // the way he walks here is taken off its range below (s.stepIn).
      let lunge = atk.lungeSpeed * 0.45;
      if (!atk.projectile && !atk.deployable && !atk.area) {
        const gap = hypot2(boss.x - s.x, boss.z - s.z) - BLADE_TOUCH_DIST;
        const step = clamp(gap / Math.max(dt, windupEnd - s.moveElapsed), 0, 12);
        if (step > lunge) {
          s.stepIn = (s.stepIn || 0) + (step - lunge) * dt;
          lunge = step;
        }
      }
      s.vx = Math.sin(s.yaw) * lunge;
      s.vz = Math.cos(s.yaw) * lunge;
    } else if (s.moveElapsed <= activeEnd) {
      s.actionState = EMP_ACTION_STATE.ATTACK_ACTIVE;
      s.vx = Math.sin(s.yaw) * atk.lungeSpeed;
      s.vz = Math.cos(s.yaw) * atk.lungeSpeed;

      if (!s.moveHitDone) {
        s.moveHitDone = true;
        this._callHook('onAttackActive', s, atk, worldView, ctx);

        // Veteran offense (+25% dmg, +30% poise for index>=6) + WorkLink Counter-Read (+35% on memorized spam!)
        const bossOpening = Boolean(
          boss.isRecovering ||
          boss.actionState === 'RECOVERY' ||
          boss.actionState === 'STAGGERED' ||
          boss.activeAttack?.stage === 'RECOVERY' ||
          s.passiveBossTimer > 0.9
        );
        const toEmpYaw = Math.atan2(s.x - boss.x, s.z - boss.z);
        const isFlankOrBack = Math.abs(normalizeAngle(toEmpYaw - (boss.yaw || 0))) >= 1.25;
        const vetDmgMult = this.def.index >= 6 ? 1.25 : 1.0;
        const vetPoiseMult = this.def.index >= 6 ? 1.30 : 1.0;
        const punishBonus = this.def.index >= 6 && (bossOpening || isFlankOrBack);
        const counterReadMult = s.spamCounterReadTimer > 0 && bossOpening ? 1.35 : 1.0;
        if (counterReadMult > 1.0) s.spamCounterReadTimer = 0;
        const finalDmg = Math.round(atk.damage * vetDmgMult * (punishBonus ? 1.15 : 1.0) * counterReadMult);
        const finalPoise = Math.round(atk.poiseDamage * vetPoiseMult * (punishBonus ? 1.20 : 1.0));

        // Emit projectile, deployable, hazard-clear, or melee activeHitbox!
        if (atk.clearsHazards) {
          this._emit('hazard:clear', { source: this.def.id, x: s.x, z: s.z, radius: atk.hitRange || 4.0, polishFloor: true });
        }
        if (atk.projectile) {
          const p = atk.projectile;
          this._emit('world:projectile:spawn', {
            id: `${this.def.id}_${atk.id}_${Math.round(simTime * 100)}`,
            kind: p.kind || atk.id,
            owner: 'employee',
            employeeId: this.def.id,
            pos: { x: s.x + Math.sin(s.yaw) * 0.8, y: 1.1, z: s.z + Math.cos(s.yaw) * 0.8 },
            vel: { x: Math.sin(s.yaw) * (p.speed || 18), y: 0, z: Math.cos(s.yaw) * (p.speed || 18) },
            radius: p.radius || 0.4,
            damage: Math.round((p.damage ?? atk.damage) * (punishBonus ? 1.25 : 1.0)),
            poiseDamage: Math.round((p.poiseDamage ?? atk.poiseDamage) * (punishBonus ? 1.35 : 1.0)),
            lifetime: p.lifetime || 2.5,
            color: p.color || '#10b981',
          });
        } else if (atk.deployable) {
          const d = atk.deployable;
          this._emit('world:hazard:spawn', {
            id: `${this.def.id}_${d.kind || 'mine'}_${Math.round(simTime * 100)}`,
            kind: d.kind || 'alert_mine',
            owner: 'employee',
            employeeId: this.def.id,
            pos: { x: s.x + Math.sin(s.yaw) * 1.4, y: 0, z: s.z + Math.cos(s.yaw) * 1.4 },
            radius: d.radius || 2.2,
            armDelay: d.armDelay || 0.5,
            duration: d.duration || 14.0,
            damage: d.damage ?? finalDmg,
            poiseDamage: finalPoise,
          });
        } else {
          // Standard melee / lunge hitbox consumed by sim/physics!
          s.activeHitbox = {
            attackId: atk.id,
            name: atk.name,
            owner: 'employee',
            employeeId: this.def.id,
            x: s.x + Math.sin(s.yaw) * (atk.hitRange * 0.5),
            z: s.z + Math.cos(s.yaw) * (atk.hitRange * 0.5),
            yaw: s.yaw,
            range: Math.max(1.0, atk.hitRange - (s.stepIn || 0)),
            arc: atk.hitArc,
            damage: finalDmg,
            poiseDamage: finalPoise,
            isFlankPunish: punishBonus,
            tethersBoss: atk.tethersBoss,
          };
          this._emit('employee_hit_window', s.activeHitbox);
        }
      }
    } else {
      s.actionState = EMP_ACTION_STATE.ATTACK_RECOVERY;
      s.hyperArmor = false;
      s.vx *= Math.max(0, 1 - 12 * dt);
      s.vz *= Math.max(0, 1 - 12 * dt);

      // Late-recovery roll-cancel!
      // Novices (1-3) cannot cancel; Mid (4-6) cancel late (68%); Veterans (7-13) cancel cleanly (40%)!
      const recProgress = (s.moveElapsed - activeEnd) / Math.max(0.05, atk.recovery);
      const cancelGate = this.def.index >= 7 ? 0.40 : this.def.index >= 4 ? 0.68 : 1.01;
      if (recProgress >= cancelGate && s.inputBuffer && simTime <= s.inputBuffer.expiresAt && simTime >= (s.inputBuffer.executeAt || 0)) {
        const buf = s.inputBuffer;
        s.inputBuffer = null;
        s.comboCount = 0;
        this._executePlannedDefense(buf, boss, simTime);
        return;
      }
    }

    if (s.moveElapsed >= total) {
      if (s.exhaustAfterAction) {
        this._triggerExhausted();
        return;
      }
      // Distinguish SAFE punish follow-up (veterans!) vs UNSAFE greed extension (Chloe!)
      const finished = atk;
      const bossRecovering = Boolean(
        boss.isRecovering ||
        boss.actionState === 'RECOVERY' ||
        boss.actionState === 'STAGGERED' ||
        boss.activeAttack?.stage === 'RECOVERY'
      );
      const bossThreatening = Boolean(boss.activeAttack && boss.activeAttack.stage !== 'RECOVERY' && !bossRecovering);
      const recLeft = Number(boss.recoveryRemaining ?? (bossRecovering ? 0.55 : 0));
      const minStam = s.maxStamina * this.def.ai.staminaReserve;
      const dist = hypot2(boss.x - s.x, boss.z - s.z);
      const nextId = finished.chainTo?.[0];
      const nextAtk =
        (nextId && s.attacks.find((a) => a.id === nextId)) ||
        s.attacks.find((a) => a.kind === 'heavy' || a.kind === 'light') ||
        finished;

      const canAfford = s.stamina >= nextAtk.staminaCost + minStam && dist <= nextAtk.maxRange + 1.0;
      const safePunishLimit = this.def.index >= 8 ? 3 : this.def.index >= 5 ? 2 : 1;
      const isSafePunish =
        bossRecovering &&
        !bossThreatening &&
        recLeft >= Math.min(0.28, nextAtk.windup) &&
        s.comboCount + 1 < safePunishLimit &&
        canAfford;

      const isUnsafeGreed =
        !bossRecovering &&
        !bossThreatening &&
        s.comboCount + 1 < this.def.ai.maxPunishHits &&
        s.stamina > 16 &&
        dist <= finished.maxRange + 1.1 &&
        this.rng() < this.def.ai.greedFactor * 0.72;

      if (isSafePunish || isUnsafeGreed) {
        s.comboCount += 1;
        this._startAttack(nextAtk, boss, simTime);
        return;
      }

      s.comboCount = 0;
      this._setState('idle', 0, 'idle');

      // Flush buffered defensive roll/parry/blink if queued during attack!
      if (s.inputBuffer && simTime <= s.inputBuffer.expiresAt) {
        const buf = s.inputBuffer;
        s.inputBuffer = null;
        if (simTime >= (buf.executeAt || 0)) {
          this._executePlannedDefense(buf, boss, simTime);
        } else {
          this._plannedDefense = { ...buf, heldWait: 0 };
        }
      }
    }
  }

  _applyCustomCommand(cmd, boss, simTime) {
    const s = this.state;
    const kind = cmd.type || cmd.action;
    if (!kind) return false;

    if (kind === 'hold_pose') {
      this._setState(cmd.state || 'idle', 0.05, cmd.animState || 'idle');
      s.vx = Number(cmd.moveX || 0);
      s.vz = Number(cmd.moveZ || 0);
      if (cmd.faceBoss) s.yaw = Math.atan2(boss.x - s.x, boss.z - s.z);
      return true;
    }
    if (kind === 'attack') {
      const atk = s.attacks.find((a) => a.id === cmd.attackId) || s.attacks[0];
      return this._startAttack(atk, boss, simTime);
    }
    if (kind === 'roll') {
      return this._startRoll(boss, Boolean(cmd.isPanic), simTime, cmd.mode || null, cmd.dir || null);
    }
    if (kind === 'blink' && this.def.defense.canBlink && s.blinkCooldown <= 0) {
      this._startBlink(boss, simTime);
      return true;
    }
    if (kind === 'heal' && s.flasks > 0) {
      this._beginHeal(simTime);
      return true;
    }
    if (kind === 'fake_heal' || kind === 'fake_heal_bait') {
      this._beginFakeHeal(simTime);
      return true;
    }
    if (kind === 'block' || kind === 'honeypot') {
      s.isBlocking = true;
      this._setState(kind, Number(cmd.duration ?? 0.55), kind === 'honeypot' ? 'parry_stance' : 'block_guard');
      return true;
    }
    if (kind === 'parry' && this.def.defense.canParry) {
      this._spendStamina(this.def.defense.parryStaminaCost);
      if (s.state !== 'exhausted') {
        s.moveElapsed = 0;
        this._setState('parry', this.def.defense.parryWindup + this.def.defense.parryActive + this.def.defense.parryRecovery, 'parry_stance');
      }
      return true;
    }
    if (kind === 'retreat' || kind === 'sprint' || kind === 'strafe') {
      const dx = boss.x - s.x;
      const dz = boss.z - s.z;
      const len = Math.max(0.001, hypot2(dx, dz));
      const fx = dx / len;
      const fz = dz / len;
      if (kind === 'retreat') {
        s.vx = -fx * this.def.stats.sprintSpeed;
        s.vz = -fz * this.def.stats.sprintSpeed;
        this._setState('retreat', 0.1, 'sprint');
      } else if (kind === 'sprint') {
        s.vx = fx * this.def.stats.sprintSpeed;
        s.vz = fz * this.def.stats.sprintSpeed;
        this._setState('sprint', 0.1, 'sprint');
      } else {
        s.vx = fz * s.strafeSign * this.def.stats.moveSpeed;
        s.vz = -fx * s.strafeSign * this.def.stats.moveSpeed;
        this._setState('strafe', 0.1, 'strafe');
      }
      s.yaw = Math.atan2(dx, dz);
      return true;
    }
    return false;
  }

  _beginHeal(simTime) {
    const s = this.state;
    s.healApplied = false;
    s.healProgress = 0;
    s.isHealing = true;
    this._setState('heal', this.def.stats.flaskDuration, 'heal_espresso');
    this._emit('emp:heal:start', { flasksLeft: s.flasks, pos: { x: s.x, z: s.z } });
    this._emit('employee:state', { subtype: 'heal_start', x: s.x, z: s.z, detail: { flasksLeft: s.flasks } });
  }

  _beginFakeHeal(simTime) {
    const s = this.state;
    this._setState('fake_heal', 0.48, 'fake_heal_bait');
    this._emit('employee:state', { subtype: 'fake_heal_bait', x: s.x, z: s.z });
  }

  _decideNeutralAction(dt, boss, dist, dx, dz, worldView, simTime) {
    const s = this.state;
    const ai = this.def.ai;
    const habits = this.worklink.getHabitModifiers(ai.learningWeight);
    const hpRatio = s.hp / Math.max(1, s.maxHp);
    const stamRatio = s.stamina / Math.max(1, s.maxStamina);
    const bossRecovering = Boolean(
      boss.isRecovering ||
      boss.actionState === 'RECOVERY' ||
      boss.actionState === 'STAGGERED' ||
      boss.activeAttack?.stage === 'RECOVERY'
    );
    const bossThreatening = Boolean(boss.activeAttack && boss.activeAttack.stage !== 'RECOVERY' && !bossRecovering);

    s.yaw = lerpAngle(s.yaw, Math.atan2(dx, dz), clamp(dt * 12, 0, 1));
    s.strafeSwitchTimer -= dt;
    if (s.strafeSwitchTimer <= 0) {
      s.strafeSign = this.rng() < 0.5 ? -1 : 1;
      s.strafeSwitchTimer = 1.2 + this.rng() * 1.6;
    }

    // A. Espresso Flask Healing & Veteran Fake-Heal Bait!
    const effHealDiscipline = clamp(ai.healDiscipline + habits.healDisciplineBoost, 0, 0.98);
    let wantsToDrink = false;
    if (s.flasks > 0 && hpRatio <= ai.healThreshold) {
      const safeToSip =
        effHealDiscipline < 0.35
          ? dist >= ai.healSafeDist * 0.78 // Novice panic-heals in neutral!
          : (bossRecovering && Number(boss.recoveryRemaining ?? 0.9) >= 0.60) ||
            dist >= ai.healSafeDist + 1.5 ||
            (s.passiveBossTimer > 1.4 && dist >= 7.5);

      if (safeToSip && !bossThreatening) {
        // Veterans sometimes throw a Fake-Heal Bait first!
        if (ai.fakeHealChance > 0 && !bossRecovering && dist >= 7.0 && this.rng() < ai.fakeHealChance) {
          this._beginFakeHeal(simTime);
          return;
        }
        this._beginHeal(simTime);
        return;
      }

      // Sprint back to heal spacing (preserving 1 emergency roll for veterans!)
      // Two lines, not one: whoever runs keeps running until he is clearly far enough or clearly out of
      // breath, whoever stands starts only when he really has to. With one line for both he turned round
      // on every single frame and shivered on the spot.
      const running = s.state === 'retreat';
      const breath = (this.def.index >= 6 ? 38 : 22) + (running ? -7 : 7);
      if (dist < ai.healSafeDist + (running ? 2.2 : 1.5) && s.stamina > breath) {
        const inv = 1 / Math.max(0.001, dist);
        let ax = -dx * inv;
        let az = -dz * inv;
        // With his back to the wall he runs along it instead of against it
        const r = hypot2(s.x, s.z);
        const wall = Number(worldView?.arenaWallRadius ?? WORLD.ARENA_WALL_RADIUS);
        if (r > wall - 0.6) {
          const nx = s.x / r;
          const nz = s.z / r;
          const out = ax * nx + az * nz;
          if (out > 0) {
            const side = Math.sign(-nz * ax + nx * az) || s.strafeSign;
            ax = -nz * side;
            az = nx * side;
          }
        }
        s.vx = ax * this.def.stats.sprintSpeed;
        s.vz = az * this.def.stats.sprintSpeed;
        s.stamina = Math.max(0, s.stamina - this.def.stats.sprintStaminaPerSec * dt * 0.8);
        this._setState('retreat', 0, 'sprint_retreat');
        return;
      }
      wantsToDrink = true;
    }

    // B. Veterans' Opening Data-Collection Phase (cut short if Boss uses Keynote Taunt!)
    const bossTaunting = Boolean(boss.tauntActive || boss.isTaunting || (boss.tauntTimer ?? 0) > 0);
    const inOpeningObserve = !bossTaunting && s.fightElapsed < ai.openingObserveSec && !bossRecovering;

    // C. Attack Selection — NEVER blindly swing at empty air; Veterans ALWAYS keep a roll in reserve!
    const minReserve = s.maxStamina * ai.staminaReserve;
    const readyAttacks = s.attacks.filter(
      (a) =>
        (s.moveCooldowns[a.id] ?? 0) <= 0 &&
        dist >= a.minRange &&
        dist <= a.maxRange &&
        s.stamina >= (this.def.index >= 5 ? a.staminaCost + minReserve : Math.max(a.staminaCost, minReserve))
    );

    // Punish Boss recovery, post-roll openings, OR press advantage when Boss stalls/taunts!
    if (s.postRollPunishTimer > 0) s.postRollPunishTimer = Math.max(0, s.postRollPunishTimer - dt);
    const tauntBoost = bossTaunting ? 0.35 : 0;
    const isPunishWindow = bossRecovering || s.postRollPunishTimer > 0;
    const skillTempo = 0.80 + (this.def.index / 10) * 1.10; // Novices hesitant -> Veterans razor-sharp!
    const attackDesire = isPunishWindow
      ? clamp(0.95 * skillTempo, 0.82, 1.0)
      : inOpeningObserve
        ? 0.08
        : s.passiveBossTimer > 0.8 || bossTaunting
          ? clamp(ai.aggression + 0.42 + tauntBoost, 0.65, 1.0)
          : ai.aggression * (0.52 + (this.def.index >= 6 ? 0.28 : 0));

    const triggerRate = isPunishWindow ? (this.def.index >= 6 ? 55.0 : 30.0) : (s.passiveBossTimer > 0.8 ? 26.0 : 12.0);
    if (readyAttacks.length > 0 && !bossThreatening && this.rng() < attackDesire * dt * triggerRate) {
      let chosen = null;
      // One-trick spammers (Marcus!) strongly prefer their signature lunge!
      if (ai.oneTrickBias > 0.45 && this.rng() < ai.oneTrickBias) {
        chosen = readyAttacks.find((a) => a.kind === 'lunge' || a.kind === 'special') || readyAttacks[0];
      } else if (isPunishWindow && (Number(boss.recoveryRemaining ?? 0.6) >= 0.45 || this.def.index >= 6)) {
        // Veterans punish Boss recovery with heavy/high-damage weapon hits!
        chosen =
          readyAttacks.find((a) => a.kind === 'heavy' || a.kind === 'special' || a.damage >= 55) ||
          readyAttacks[0];
      } else {
        chosen = readyAttacks[Math.floor(this.rng() * readyAttacks.length)];
      }
      if (chosen) {
        s.postRollPunishTimer = 0;
        s.comboCount = 0;
        this._startAttack(chosen, boss, simTime);
        return;
      }
    }

    // D. Shield Turtle Stance (Toby / Hank hold guard at mid-close range!)
    if (this.def.defense.canBlock && dist <= 5.8 && stamRatio > 0.45 && ai.blockTendency >= 0.55 && !bossRecovering) {
      s.isBlocking = true;
      const inv = 1 / Math.max(0.001, dist);
      const rx = (dz * inv) * s.strafeSign;
      const rz = (-dx * inv) * s.strafeSign;
      s.vx = rx * this.def.stats.moveSpeed * 0.55;
      s.vz = rz * this.def.stats.moveSpeed * 0.55;
      this._setState('block', 0, 'block_strafe');
      return;
    }

    // E. Locomotion: Engage inside actual weapon range + relentless Anti-Keep-Away Sprint-Close!
    const inv = 1 / Math.max(0.001, dist);
    const fx = dx * inv;
    const fz = dz * inv;
    const rx = fz * s.strafeSign;
    const rz = -fx * s.strafeSign;

    // Step inside actual weapon reach so veterans don't orbit harmlessly outside sword range!
    const bestMeleeRange = s.attacks.reduce((m, a) => (a.kind !== 'ranged' && a.maxRange > m ? a.maxRange : m), 3.0);
    const engageRange = Math.min(ai.preferredRange, bestMeleeRange * 0.90);
    const targetRange = bossRecovering || s.passiveBossTimer > 0.8 || bossTaunting
      ? Math.max(1.9, engageRange * 0.72)
      : inOpeningObserve
        ? ai.preferredRange
        : engageRange;
    // Veterans stop sprinting with >= 2 emergency rolls remaining (minReserve + 28)!
    // (each of these has a line for starting and one for stopping, so nobody changes his mind every frame)
    const sprinting = s.state === 'sprint';
    const walking = sprinting || s.state === 'approach';
    const sprintStamFloor = minReserve + (this.def.index >= 6 ? 28 : 16) + (sprinting ? -6 : 6);
    const needsSprintClose =
      dist > targetRange + (sprinting ? 1.0 : 1.6) &&
      (bossRecovering || s.passiveBossTimer > (sprinting ? 0.55 : 0.75) || bossTaunting || habits.antiPassiveBoost > 0.20 || dist > ai.activeEdgeRange - (sprinting ? 0.6 : 0)) &&
      s.stamina > sprintStamFloor;

    if (wantsToDrink && !bossRecovering && dist < ai.healSafeDist + 3.0) {
      // Hurt, thirsty and out of breath, or far enough but not safe yet: keep facing him and give ground
      const back = dist < ai.healSafeDist + 1.8 ? 0.55 : 0;
      const mx = -fx * back + rx * 0.75;
      const mz = -fz * back + rz * 0.75;
      const ml = Math.max(0.001, hypot2(mx, mz));
      s.vx = (mx / ml) * this.def.stats.moveSpeed * 0.7;
      s.vz = (mz / ml) * this.def.stats.moveSpeed * 0.7;
      this._setState('strafe', 0, 'strafe');
    } else if (needsSprintClose) {
      // Sprint on a slight flanking curve so Boss projectiles/beams miss!
      const flank = 0.28 * ai.flankBias;
      const sx = fx + rx * flank;
      const sz = fz + rz * flank;
      const sl = Math.max(0.001, hypot2(sx, sz));
      s.vx = (sx / sl) * this.def.stats.sprintSpeed;
      s.vz = (sz / sl) * this.def.stats.sprintSpeed;
      s.stamina = Math.max(0, s.stamina - this.def.stats.sprintStaminaPerSec * dt);
      s.staminaRegenDelay = 0.25;
      this._setState('sprint', 0, 'sprint');
    } else if (dist > targetRange + (walking ? 0.4 : 0.8)) {
      const mx = fx * 0.8 + rx * 0.45 * ai.flankBias;
      const mz = fz * 0.8 + rz * 0.45 * ai.flankBias;
      const ml = Math.max(0.001, hypot2(mx, mz));
      s.vx = (mx / ml) * this.def.stats.moveSpeed;
      s.vz = (mz / ml) * this.def.stats.moveSpeed;
      this._setState('approach', 0, 'jog');
    } else if (dist < targetRange - 1.0 && !bossRecovering) {
      const mx = -fx * 0.65 + rx * 0.75;
      const mz = -fz * 0.65 + rz * 0.75;
      const ml = Math.max(0.001, hypot2(mx, mz));
      s.vx = (mx / ml) * this.def.stats.moveSpeed * 0.85;
      s.vz = (mz / ml) * this.def.stats.moveSpeed * 0.85;
      this._setState('strafe', 0, 'strafe');
    } else {
      // Crisp micro-spacing circle-strafe around Boss blind flank!
      s.vx = rx * this.def.stats.moveSpeed * 0.9;
      s.vz = rz * this.def.stats.moveSpeed * 0.9;
      this._setState('strafe', 0, 'strafe');
    }
  }

  _integrateMotion(dt, arenaRadius, boss) {
    const s = this.state;
    s.x += s.vx * dt;
    s.z += s.vz * dt;

    // Soft character separation with Boss (avoid overlapping inside chair!)
    const dx = s.x - boss.x;
    const dz = s.z - boss.z;
    const d = hypot2(dx, dz);
    const minSep = (boss.phase === 2 ? WORLD.BOSS_P2_RADIUS : WORLD.BOSS_P1_RADIUS) + s.radius;
    if (d > 0.001 && d < minSep && s.state !== 'grabbed') {
      const push = minSep - d;
      s.x += (dx / d) * push;
      s.z += (dz / d) * push;
    }

    // Hard circular arena boundary clamp (17.6m)
    const r = hypot2(s.x, s.z);
    if (r > arenaRadius) {
      s.x = (s.x / r) * arenaRadius;
      s.z = (s.z / r) * arenaRadius;
      // Flip strafe direction smoothly along wall (once, then walk that way, not back and forth every frame)
      if (s.time - (s.wallTurnAt ?? -9) > 0.7) {
        s.strafeSign *= -1;
        s.wallTurnAt = s.time;
      }
    }
  }

  /**
   * Resolve an incoming Boss hit against this Employee.
   * Handles i-frames, active Parry, Shield Block / Guard Break (1.5x crit!),
   * Grab unblockable bypass, Roll-Catch (1.25x!), Heal-Intercept (<0.85s cancel!),
   * Counter-Bait (+20%!), Exhausted Punish, and Kyle's Bow Interrupt!
   */
  applyHit(hitInfo, simTime = this.state.time) {
    const s = this.state;
    const def = this.def;
    const ctx = this._makeCtx(null, simTime);
    const attackId = hitInfo?.attackId || 'boss_attack';
    const baseDmg = Math.max(0, Number(hitInfo?.damage ?? 70));
    const poiseDmg = Number(hitInfo?.poiseDamage ?? hitInfo?.guardDamage ?? 30);
    const isGrab = Boolean(hitInfo?.isGrab);
    const isUnblockable = Boolean(hitInfo?.isUnblockable || isGrab);
    const isParryable = hitInfo?.isParryable !== undefined ? Boolean(hitInfo.isParryable) : !isUnblockable;
    const isRangedOrBeam = Boolean(hitInfo?.isRanged || hitInfo?.isBeam);

    if (s.state === 'dead') return { outcome: 'WHIFFED', damageApplied: 0, events: [] };

    // Defensive per-cast hit deduplication (prevents multi-sub-hitbox casts from 1-shotting on 1 frame!)
    // True multi-beat attacks spaced >=0.30s apart OR explicit distinct beatIndex still land cleanly!
    if (!hitInfo?.allowMultiTick) {
      const castKey = `${hitInfo?.castId || attackId}:${hitInfo?.beatIndex ?? 0}`;
      if (!this._lastHitTimeByCast) this._lastHitTimeByCast = new Map();
      const prevHitT = this._lastHitTimeByCast.get(castKey);
      if (prevHitT !== undefined && simTime - prevHitT < 0.28) {
        return { outcome: 'DEDUPED', damageApplied: 0, events: [] };
      }
      this._lastHitTimeByCast.set(castKey, simTime);
    }

    // 1. Dodge i-Frames & P2-Override Surge i-Frames check (ZERO damage!)
    if (s.isInvulnerable || s.surgeInvulnTimer > 0) {
      this.worklink.recordOutcome(attackId, true);
      return { outcome: 'DODGED_IFRAMES', damageApplied: 0, events: [] };
    }

    // 2. Active Parry check (Darius / Maren / Kyle!)
    if (s.isParrying && isParryable) {
      s.isParrying = false;
      this._parrySuccessTimer = 0.45;
      this._setState('idle', 0, 'parry_success');
      this._callHook('onParryResult', s, true, hitInfo, ctx);
      const ev = this._emit('emp:parry', { attackId });
      this._emit('employee:state', { subtype: 'parry_success', x: s.x, z: s.z, detail: { attackId } });
      return { outcome: 'PARRIED', damageApplied: 0, events: [ev] };
    }

    // 3. Shield Block check (bypassed completely by Grabs / Unblockables!)
    if (s.isBlocking && !isUnblockable) {
      const stamDrain = Math.round(poiseDmg * def.defense.blockStaminaMult);
      s.stamina -= stamDrain;
      s.staminaRegenDelay = def.stats.staminaRegenDelay;

      // Hank's 480V Breaker Shield absorbs ranged/beams into capacitorCharge!
      if (def.defense.blockRangedChargesCapacitor && isRangedOrBeam) {
        s.visualFlags.shieldCharge = clamp((s.visualFlags.shieldCharge || 0) + 0.35, 0, 1);
      }

      if (s.stamina <= 0) {
        // GUARD BREAK! Kneeling stagger (1.60s) taking 1.5x next hit!
        s.stamina = 0;
        s.isBlocking = false;
        s.isGuardBroken = true;
        this._setState('guard_broken', def.defense.guardBreakDuration, 'guard_broken');
        const chip = Math.round(baseDmg * def.defense.blockDamageMult * 1.3);
        s.hp = Math.max(0, s.hp - chip);
        const blockHit = { ...hitInfo, blocked: true, guardBroken: true, isRanged: isRangedOrBeam, damageApplied: chip, outcome: 'GUARD_BREAK' };
        this._callHook('onTakeDamage', s, blockHit, ctx);
        this._callHook('onTakeHit', s, blockHit, ctx);
        const ev = this._emit('emp:block', { guardBroken: true, staminaLeft: 0 });
        this._emit('employee:state', { subtype: 'guard_broken', x: s.x, z: s.z });
        this._syncVisualFlags();
        return { outcome: 'GUARD_BREAK', damageApplied: chip, guardBroken: true, events: [ev] };
      }

      const chip = Math.round(baseDmg * def.defense.blockDamageMult);
      s.hp = Math.max(0, s.hp - chip);
      const blockHit = { ...hitInfo, blocked: true, guardBroken: false, isRanged: isRangedOrBeam, damageApplied: chip, outcome: 'BLOCKED' };
      this._callHook('onTakeDamage', s, blockHit, ctx);
      this._callHook('onTakeHit', s, blockHit, ctx);
      const ev = this._emit('emp:block', { guardBroken: false, staminaLeft: Math.round(s.stamina) });
      this._syncVisualFlags();
      return { outcome: 'BLOCKED', damageApplied: chip, events: [ev] };
    }

    // 4. Clean Hit! Compute authentic soulslike multipliers & outcomes
    this.worklink.recordOutcome(attackId, false);
    if (isGrab) this.worklink.observeGrabHit();

    let mult = 1.0;
    let outcome = isGrab ? 'GRABBED' : 'HIT';
    const isRollCatch = (s.state === 'roll' || s.state === 'blink') && !s.isInvulnerable; // caught in roll/blink recovery tail!
    const isHealIntercept = s.state === 'heal' && !s.healApplied; // interrupted BEFORE 0.85s heal tick!
    const isExhaustedPunish = s.isExhausted;
    const isGuardBreakCrit = s.isGuardBroken;
    const isParryWhiffPunish = s.state === 'parry_whiff';
    const isBowInterrupted = s.state === 'bow';

    if (isGuardBreakCrit) {
      mult *= def.defense.guardBreakDamageMult; // 1.5x!
      outcome = 'GUARD_BREAK';
    } else if (isHealIntercept) {
      mult *= 1.25;
      outcome = 'HEAL_INTERCEPT';
      s.isHealing = false;
      s.healProgress = 0;
      const wlEv = this.worklink.observeHealPunish(true, simTime, def);
      if (wlEv) this._frameEvents.push(wlEv);
      this._emit('emp:heal:interrupted', { employeeId: def.id });
      this._emit('employee:state', { subtype: 'heal_cancelled', x: s.x, z: s.z });
    } else if (isRollCatch) {
      mult *= 1.25;
      outcome = 'ROLL_CATCH';
    } else if (isExhaustedPunish) {
      mult *= 1.20;
      outcome = 'EXHAUSTED_PUNISH';
    } else if (isParryWhiffPunish) {
      mult *= 1.30;
      outcome = 'ROLL_CATCH';
    }

    if (hitInfo?.isCounterBait) {
      mult *= 1.20;
    }

    if (isBowInterrupted) {
      s.visualFlags.bowing = false;
      this._emit('employee:state', { subtype: 'bow_interrupted', x: s.x, z: s.z });
    }

    const damageApplied = Math.round(baseDmg * mult);
    s.hp = Math.max(0, s.hp - damageApplied);

    // Mandatory Phase-1 Survival Gate for Maren (#10) & Kyle (#13): even a huge OR multi-hit
    // P1 burst CANNOT kill them before Boss enters Phase 2! Clamps HP & emits employee_force_phase2!
    const bossPhase = Number(hitInfo?.bossPhase ?? s.lastBossPhase ?? 1);
    if (
      def.forcesPhase2 &&
      bossPhase === 1 &&
      s.hp / Math.max(1, s.maxHp) <= def.forcesPhase2HpRatio
    ) {
      const surgeRatio = def.index === 10 ? 0.58 : 0.42;
      s.hp = Math.max(s.hp, Math.round(s.maxHp * surgeRatio));
      s.surgeInvulnTimer = 0.85;
      s.visualFlags.overrideSurge = true;
      if (!s.forcedPhase2Triggered) {
        this._emit('employee_force_phase2', {
          reason: def.index === 10 ? 'maren_override' : 'kyle_speedrun_push',
          forcedByEmployeeId: def.id,
          employeeId: def.id,
          hpRatio: Number((s.hp / Math.max(1, s.maxHp)).toFixed(3)),
        });
      }
    }

    // Invoke roster damage hooks (`onTakeDamage` & `onTakeHit`)
    const fullHit = { ...hitInfo, damageApplied, outcome, isRollCatch, isHealIntercept, isBowInterrupted };
    this._callHook('onTakeDamage', s, fullHit, ctx);
    this._callHook('onTakeHit', s, fullHit, ctx);

    // Apply knockback & stagger unless hyperArmor absorbed poise!
    if (s.hp <= 0) {
      this._setState('dead', 0, 'defeated');
      this._emit('emp:dead', { killerAttackId: attackId, pos: { x: s.x, z: s.z } });
      this._emit('employee:state', { subtype: 'defeated', x: s.x, z: s.z });
    } else if (isGrab) {
      s.isGrabbed = true;
      this._setState('grabbed', Number(hitInfo?.grabDuration ?? 1.1), 'grabbed');
    } else if (!s.hyperArmor) {
      const stun = isHealIntercept ? 0.65 : isRollCatch ? 0.48 : 0.34;
      this._setState('staggered', stun, 'hitstun');
      // Novice panic-roll reflex: taking a hit queues 1-2 buffered panic rolls!
      if (this.rng() < def.ai.panicRollChance) {
        s.panicRollsQueued = Math.min(2, s.panicRollsQueued + 1);
      }
    }

    const hitEv = this._emit('emp:hit', {
      attackId,
      damage: damageApplied,
      outcome,
      isRollCatch,
      isHealIntercept,
      pos: { x: s.x, z: s.z },
    });
    this._syncVisualFlags();
    return { outcome, damageApplied, isRollCatch, isHealIntercept, defeated: s.hp <= 0, events: [hitEv, ...this._frameEvents] };
  }

  /**
   * Notify employee that one of their deployables/mines was smashed by Boss (e.g., Priya's Cascade Pager-Stun!).
   */
  notifyHazardDestroyed(hazard, simTime = this.state.time) {
    const ctx = this._makeCtx(null, simTime);
    this._callHook('onHazardDestroyed', this.state, hazard, ctx);
    this._callHook('onHazardEvent', this.state, { type: 'destroyed', hazard }, ctx);
  }

  /**
   * Release employee after Boss command grab slam completes.
   */
  releaseGrab(slamDamage = 0, simTime = this.state.time) {
    const s = this.state;
    s.isGrabbed = false;
    if (slamDamage > 0) {
      s.hp = Math.max(0, s.hp - Math.round(slamDamage));
    }
    if (s.hp <= 0) {
      this._setState('dead', 0, 'defeated');
      this._emit('emp:dead', { killerAttackId: 'command_grab', pos: { x: s.x, z: s.z } });
    } else {
      this._setState('staggered', 0.55, 'knockdown');
    }
    this._syncVisualFlags();
  }

  _syncVisualFlags() {
    const s = this.state;
    const vf = s.visualFlags;
    const c = s.custom || {};
    vf.exhausted = s.isExhausted || s.state === 'exhausted';
    vf.healing = s.isHealing || s.state === 'heal';
    vf.healProgress = s.healProgress;
    vf.fakeHealBait = s.state === 'fake_heal' || Boolean(c.gideon?.fakeHealActive || c.fakeHealActiveTimer > 0 || c.fakeHealFeint);
    vf.parryStance = s.state === 'parry' || s.state === 'honeypot';
    vf.parrySuccess = this._parrySuccessTimer > 0;
    vf.parryWhiff = s.state === 'parry_whiff' || Boolean(c.overReadExposedTimer > 0 || c.parryWhiffTimer > 0);
    vf.guardBroken = s.isGuardBroken || s.state === 'guard_broken';
    vf.blocking = s.isBlocking || s.state === 'block' || s.state === 'honeypot';
    vf.hyperArmor = s.hyperArmor;
    vf.speedGhosts = s.state === 'roll' || s.state === 'blink' || (s.state === 'attack' && Math.abs(s.activeAttack?.lungeSpeed ?? 0) >= 7);
    vf.phase2Shock = s.state === 'phase2_shock';
    vf.oodGlitch = this._oodGlitchTimer > 0 || Boolean(c.sora?.oodGlitchTimer > 0 || c.desyncStaggerTimer > 0);
    vf.bowing = s.state === 'bow' || Boolean(c.bowActive);
    vf.actingCeo = this.isActingCeo;
  }

  _forwardWorklinkEvent(ev) {
    if (!ev || !ev.type) return;
    this._frameEvents.push(ev);
    const bus = this.eventBus;
    if (bus && typeof bus.emit === 'function') {
      bus.emit(ev.type, ev);
      if (ev.type === 'worklink:adapt') {
        bus.emit('worklink:learning', {
          observedAttackId: ev.attackId,
          attackName: ev.attackName,
          adaptation: ev.reason,
          calloutText: ev.text,
          speakerId: ev.speakerId,
          speakerName: ev.speakerName,
          confidence: ev.confidence,
          dodgeBoost: ev.dodgeBoost,
        });
        bus.emit('worklink:learn_callout', ev);
      } else if (ev.type === 'worklink:feinted') {
        bus.emit('worklink_feinted', ev);
        bus.emit('combat:counter_bait', ev);
      }
    }
  }

  _packResult() {
    const events = this._frameEvents;
    this._frameEvents = [];
    return {
      state: this.state,
      events,
      activeHitbox: this.state.activeHitbox,
    };
  }
}

export { WorkLinkLearning };
export default EmployeeBrain;
