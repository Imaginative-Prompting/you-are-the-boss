/**
 * Employee #12 (Secret B): Hank Kowalski — Building Operations Lead (18 years tenure, Badge #0008)
 * Trigger: Run 6+ ("Facilities Lockdown") OR Room-Wreck Trigger (>= 55% arena destruction / >= 3 major fixtures / oven + desk destroyed)
 * Weapons: Industrial 1800-RPM Rotary Floor Buffer Hammer + 480V Main-Panel Breaker Shield
 * Archetype: Heavy Strength/Greatshield Poise Veteran — selective capacitor guard, Elden-style guard-counters,
 *            hyper-armor heavy trades, active Boss hazard scrubbing -> Fresh Wax Strips (caster drift in P1!),
 *            and interruptible 480V Breaker-Trip Arc (heavy/grab interrupt triggers Panel Short-Circuit!).
 *
 * Calibrated 1:1 to notes/soulslike-combat-spec.md (@6), notes/employee-ai-architecture.md (@51),
 * notes/replayability-spec.md (@10), notes/employee-appearance-bible.md (@65), and src/contracts/employee.js (@11).
 *
 * Pure headless Native ES Module (.js): ZERO Three.js, DOM, window, or document imports.
 * ZERO HP bloat across Run 6/8/10 or Acting CEO Nemesis — escalation is strictly tactical & mechanical!
 */

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

const distXZ = (ax, az, bx, bz) => Math.hypot(bx - ax, bz - az);

const RANGED_OR_ENERGY_CATEGORIES = new Set([
  'ranged',
  'beam',
  'projectile',
  'barrage',
  'laser',
  'missile',
  'orbital',
  'sawblade',
  'skybeam',
  'meteor',
  'snipe',
]);

const SCRUBBABLE_HAZARD_KINDS = new Set([
  'coolant',
  'coolant_puddle',
  'scorch',
  'burn',
  'thermal',
  'thermal_floor',
  'fissure',
  'skid',
  'debris',
  'puddle',
  'ground_zone',
]);

function emitEvent(ctx, eventBus, name, payload) {
  if (ctx && typeof ctx.emit === 'function') {
    // Support both ctx.emit(name, payload) and ctx.emit({ type, ...payload }) styles defensively
    if (ctx.emit.length >= 2) {
      ctx.emit(name, payload);
    } else {
      ctx.emit({ type: name, ...payload });
    }
  }
  if (eventBus && typeof eventBus.emit === 'function') {
    eventBus.emit(name, payload);
  }
  if (ctx && Array.isArray(ctx.events)) {
    ctx.events.push({ type: name, ...payload });
  }
}

function getAttackById(id) {
  return HANK_ATTACKS.find((a) => a.id === id) || null;
}

function isCooldownReady(empState, attackId, now) {
  // Support @51 ai-brain.js `moveCooldowns` (remaining seconds <= 0) AND timestamp-based `cooldowns`
  const mcd = empState?.moveCooldowns;
  if (mcd && typeof mcd[attackId] === 'number' && mcd[attackId] > 0) {
    return false;
  }
  const cds = empState?.cooldowns;
  if (!cds) return true;
  if (cds instanceof Map) {
    return (cds.get(attackId) ?? 0) <= now;
  }
  return (cds[attackId] ?? 0) <= now;
}

function setLocalCooldown(empState, attackId, duration, now) {
  if (!empState) return;
  const st = ensureCustomState(empState);
  st.localCooldowns[attackId] = now + duration;
}

function isLocalCooldownReady(empState, attackId, now) {
  const localCd = empState?.customState?.localCooldowns?.[attackId] ?? 0;
  return localCd <= now && isCooldownReady(empState, attackId, now);
}

function createInitialCustomState() {
  return {
    capacitorCharge: 0, // 0..1 built by blocking beams/ranged/electrical hits
    breakerLeds: 0, // 0..6 illuminated breaker toggles on left shield
    guardCounterReadyTimer: 0, // >0 right after a clean shield block
    activeBrownoutTimer: 0, // >0 during penthouse light brownout
    phase2WattageMode: false, // switches from wax focus to 480V grounding in P2
    gogglesDown: false,
    wantScrubClean: false,
    bufferSpinRpm: 600, // visual telemetry: 600 idle -> 1800 active rev
    waxStrips: [], // [{ x, z, radius, expiresAt }]
    pylons: [], // [{ id, x, z, radius, expiresAt, intact }]
    pylonSeq: 0,
    hazardsCleanedCount: 0,
    shortCircuitsSuffered: 0,
    guardCountersLanded: 0,
    roomWreckSeen: 0,
    roomWreckBarkStage: 0, // 0 -> 1 (45%) -> 2 (75%)
    lastCalloutTime: -99,
    lastAttackIdSeen: null,
    lastAttackPhaseSeen: null,
    lastActiveFiredKey: null,
    lastSyncedShieldCharge: 0,
    prevBlocking: false,
    localCooldowns: {},
    nextP2BreakerAt: 0,
    capacitorFullAnnounced: false,
    shortCircuitSparksTimer: 0,
    waxScrubFlashTimer: 0,
    pendingShortCircuitStun: 0,
    capacitorGainMult: 1.0,
    startsWithPylon: false,
    startingCapacitor: 0,
    hasSpawnedOpeningPylon: false,
    chainToBreakerArc: false,
    isActingCeo: false,
  };
}

function getAttackElapsed(empState) {
  return Number(empState?.moveElapsed ?? empState?.attackElapsed ?? 0);
}

function isInAttackWindup(empState, attackId, windupLimit) {
  if (!empState || empState.state !== 'attack') return false;
  const activeId = empState.activeAttack?.id ?? empState.activeMoveId;
  if (attackId && activeId !== attackId) return false;
  if (empState.actionState === 'ATTACK_WINDUP' || empState.attackPhase === 'windup') return true;
  return getAttackElapsed(empState) < windupLimit;
}

function ensureCustomState(empState) {
  if (!empState.customState || typeof empState.customState.capacitorCharge !== 'number') {
    empState.customState = createInitialCustomState();
  }
  return empState.customState;
}

function syncVisualFlags(empState, st) {
  if (!empState.visualFlags || typeof empState.visualFlags !== 'object') {
    empState.visualFlags = {};
  }
  const vf = empState.visualFlags;
  const elapsed = getAttackElapsed(empState);
  const inBreakerWindup = isInAttackWindup(empState, 'breaker_trip_arc', 0.68);
  const inHeavyRev =
    empState.state === 'attack' &&
    (empState.activeAttack?.id ?? empState.activeMoveId) === 'rotary_grind_slam';

  vf.capacitorCharge = Number(st.capacitorCharge.toFixed(3));
  vf.shieldCharge = vf.capacitorCharge;
  vf.breakerLeds = st.breakerLeds;
  vf.breakerShieldActive = Boolean(empState.isBlocking);
  vf.shieldHeat = st.capacitorCharge;
  vf.guardCounterGlint = st.guardCounterReadyTimer > 0;
  vf.breakerOverloadWindup = inBreakerWindup;
  vf.rotaryHyperArmor = inHeavyRev && elapsed >= 0.22 && elapsed <= 0.78;
  vf.bufferSpinRpm = Math.round(st.bufferSpinRpm);
  vf.gogglesDown = st.gogglesDown;
  vf.waxScrubActive = st.waxScrubFlashTimer > 0;
  vf.shortCircuitSparks = st.shortCircuitSparksTimer > 0;
  vf.brownoutActive = st.activeBrownoutTimer > 0;
  vf.pylonCount = st.pylons.length;
  vf.waxStripCount = st.waxStrips.length;
  vf.actingCeoJacketOverVest = st.isActingCeo;
  st.lastSyncedShieldCharge = vf.shieldCharge;
}

/**
 * Pure helper usable by @17 (progression.js), @51 (roster/index.js), and @100 (QA tests)
 * to determine if Secret B (Hank, Building Ops) should intervene in the current run.
 */
export function evaluateHankSecretTrigger(runTelemetry = {}) {
  const runNumber = Number(runTelemetry.runNumber ?? runTelemetry.runCount ?? 1);
  const destructionRatio = Number(
    runTelemetry.destructionRatio ??
      runTelemetry.roomDestructionRatio ??
      runTelemetry.roomWreckRatio ??
      runTelemetry.roomWreckScore ??
      0
  );
  const majorFixturesDestroyed = Number(runTelemetry.majorFixturesDestroyed ?? 0);
  const propsDestroyed = Number(
    Array.isArray(runTelemetry.propsDestroyed)
      ? runTelemetry.propsDestroyed.length
      : (runTelemetry.propsDestroyed ?? runTelemetry.fixturesDestroyed ?? 0)
  );
  const ovenSmashed = Boolean(runTelemetry.ovenDestroyed ?? runTelemetry.ovenSmashed ?? runTelemetry.kitchenDestroyed ?? false);
  const deskSmashed = Boolean(runTelemetry.deskDestroyed ?? runTelemetry.deskSmashed ?? false);
  const alreadyFoughtThisRun = Boolean(runTelemetry.hankFoughtThisRun ?? false);

  if (alreadyFoughtThisRun) {
    return { triggered: false, reason: 'already_fought' };
  }
  if (runNumber >= 6) {
    return {
      triggered: true,
      reason: 'run_6_facilities_lockdown',
      label: 'Facilities Lockdown (Run 6+)',
    };
  }
  if (
    destructionRatio >= 0.55 ||
    majorFixturesDestroyed >= 3 ||
    propsDestroyed >= 8 ||
    (ovenSmashed && deskSmashed)
  ) {
    return {
      triggered: true,
      reason: 'room_wreck_intervention',
      label: 'Emergency Facilities Intervention (Penthouse Wrecked)',
    };
  }
  return { triggered: false, reason: 'threshold_not_met' };
}

// === HANK'S 6-MOVE FACILITIES MOVESET (calibrated to @6 Combat Spec: Light 24-32 | Heavy 60-78) ===
export const HANK_ATTACKS = [
  {
    id: 'wax_scrub_sweep',
    name: 'Rotary Wax Scrub',
    kind: 'light',
    minRange: 0.0,
    maxRange: 3.9,
    range: 3.9,
    windup: 0.30,
    windupSec: 0.30,
    active: 0.14,
    activeSec: 0.14,
    recovery: 0.36,
    recoverySec: 0.36,
    damage: 32, // spec Light 24-32
    poiseDamage: 14,
    staminaCost: 14, // spec Light 14
    lungeSpeed: 4.8,
    hitArc: 2.95, // ~170 deg wide floor-buffer sweep
    hitRange: 4.2,
    cooldown: 0.75,
    cooldownSec: 0.75,
    isCombo: true,
    maxChain: 2,
    chainTo: ['rotary_grind_slam'],
    animState: 'wax_scrub',
    animId: 'wax_scrub',
    cleansHazards: true,
    clearsHazards: true,
    cleanRadius: 4.2,
    projectile: null,
    // Keep deployable=null so ai-brain.js ALWAYS emits full melee activeHitbox;
    // Fresh Wax Strip hazard is emitted explicitly inside hooks.onAttackActive!
    deployable: null,
    waxStripSpec: {
      kind: 'fresh_wax_strip',
      radius: 3.2,
      armDelay: 0.05,
      duration: 6.0,
      maxActive: 2,
      casterTractionMult: 0.34,
      spinDriftMult: 1.6,
    },
    tags: ['melee', 'sweep', 'hazard_clear', 'wax_strip'],
  },
  {
    id: 'rotary_grind_slam',
    name: '1800-RPM Floor Buffer Slam',
    kind: 'heavy',
    minRange: 0.4,
    maxRange: 4.6,
    range: 4.6,
    windup: 0.52,
    windupSec: 0.52,
    active: 0.22,
    activeSec: 0.22,
    recovery: 0.50, // heavy momentum recovery tail -> fair Boss punish window!
    recoverySec: 0.50,
    damage: 76, // spec Heavy 60-78
    poiseDamage: 32,
    staminaCost: 26, // spec Heavy 26
    lungeSpeed: 6.2,
    hitArc: 1.75,
    hitRange: 4.6,
    cooldown: 2.4,
    cooldownSec: 2.4,
    hyperArmor: true,
    hyperArmorStart: 0.22,
    hyperArmorEnd: 0.78,
    chainTo: [],
    animState: 'rotary_rev_slam',
    animId: 'rotary_rev_slam',
    cleansHazards: true,
    clearsHazards: true,
    cleanRadius: 3.6,
    projectile: null,
    deployable: null,
    tags: ['melee', 'heavy', 'hyper_armor', 'poise_breaker'],
  },
  {
    id: 'breaker_guard_counter',
    name: '480V Breaker Guard-Counter',
    kind: 'special',
    minRange: 0.0,
    maxRange: 4.1,
    range: 4.1,
    windup: 0.30,
    windupSec: 0.30,
    active: 0.14,
    activeSec: 0.14,
    recovery: 0.44, // vulnerable if Boss chains a delayed 2nd combo follow-up!
    recoverySec: 0.44,
    damage: 70, // spec Heavy/Special punish 60-78
    poiseDamage: 30,
    staminaCost: 20,
    lungeSpeed: 8.2,
    hitArc: 1.45,
    hitRange: 4.1,
    cooldown: 1.8,
    cooldownSec: 1.8,
    requiresGuardCounter: true,
    chainTo: [],
    animState: 'guard_counter_bash',
    animId: 'guard_counter_bash',
    projectile: null,
    deployable: null,
    tags: ['melee', 'guard_counter', 'electrical', 'shield_bash'],
  },
  {
    id: 'breaker_trip_arc',
    name: 'Master Breaker Trip: 480V Arc',
    kind: 'special',
    minRange: 1.2,
    maxRange: 9.5,
    range: 9.5,
    windup: 0.68, // unmistakable red-cyan overload windup -> interruptible for Short-Circuit!
    windupSec: 0.68,
    active: 0.22,
    activeSec: 0.22,
    recovery: 0.54,
    recoverySec: 0.54,
    damage: 78, // spec top-end Heavy/Special 60-78
    poiseDamage: 34,
    staminaCost: 26,
    lungeSpeed: 1.8,
    hitArc: 0.85, // high-voltage ground conduit cone
    hitRange: 9.5,
    cooldown: 7.0,
    cooldownSec: 7.0,
    interruptibleByHeavyOrGrab: true,
    shortCircuitBonusDamage: 75,
    shortCircuitStaggerSec: 1.75,
    brownoutDuration: 1.6,
    bossHeatSpike: 18,
    chainTo: [],
    animState: 'breaker_trip_arc',
    animId: 'breaker_trip_arc',
    projectile: null,
    deployable: null,
    tags: ['electrical', 'conduit_arc', 'capacitor_release', 'interruptible'],
  },
  {
    id: 'debris_golf_launch',
    name: 'Work-Order Shrapnel Launch',
    kind: 'ranged',
    minRange: 5.8,
    maxRange: 17.5,
    range: 17.5,
    windup: 0.38,
    windupSec: 0.38,
    active: 0.12,
    activeSec: 0.12,
    recovery: 0.34,
    recoverySec: 0.34,
    damage: 32, // spec Light/Ranged poke 24-32
    poiseDamage: 16,
    staminaCost: 16,
    lungeSpeed: 1.6,
    hitArc: 0.55,
    hitRange: 17.5,
    cooldown: 2.6,
    cooldownSec: 2.6,
    chainTo: [],
    animState: 'attack_ranged',
    animId: 'attack_ranged',
    projectile: {
      kind: 'marble_shrapnel',
      speed: 20.0,
      radius: 0.60,
      lifetime: 1.25,
      damage: 32,
      poiseDamage: 16,
      color: '#e8b824',
      homing: 0.0,
    },
    deployable: null,
    tags: ['ranged', 'anti_keepaway', 'debris'],
  },
  {
    id: 'wet_floor_pylon',
    name: 'Caution Pylon: Do Not Roll',
    kind: 'deploy',
    minRange: 6.5,
    maxRange: 10.5,
    range: 3.6,
    windup: 0.36,
    windupSec: 0.36,
    active: 0.12,
    activeSec: 0.12,
    recovery: 0.28,
    recoverySec: 0.28,
    damage: 0,
    poiseDamage: 0,
    staminaCost: 14,
    lungeSpeed: 0.0,
    hitArc: 1.0,
    hitRange: 3.6,
    cooldown: 18.0,
    cooldownSec: 18.0,
    chainTo: [],
    animState: 'deploy_pylon',
    animId: 'deploy_pylon',
    projectile: null,
    deployable: {
      kind: 'wet_floor_pylon',
      radius: 3.6,
      armDelay: 0.15,
      duration: 11.0,
      maxActive: 2,
      destructible: true,
      staminaRegenBonus: 0.22,
      label: 'WET FLOOR — DO NOT ROLL',
    },
    tags: ['deploy', 'utility', 'destructible_prop'],
  },
];

export const employeeDef = {
  // === IDENTITY & ROSTER (dual-compatible w/ @51 ai-brain, @17 progression, @11 contracts) ===
  id: 'emp-12-hank',
  canonicalId: 'emp_12_hank',
  aliases: ['emp_12_hank', 'emp-12', 'emp_12', 'hank', 'hank-kowalski', 'ops', 'facilities', 'secret_b', 'secret-b'],
  index: 12,
  order: 12,
  isSecret: true,
  secretCode: 'SECRET_B',
  secretTrigger: {
    minRun: 6,
    orMetric: {
      destructionRatio: 0.55,
      roomWreckRatio: 0.55,
      majorFixturesDestroyed: 3,
      propsDestroyed: 8,
    },
    replacesIndex: 6,
    mode: 'mid_gauntlet_intervention',
    achievementOnDefeat: 'janitorial_dispute',
    achievementsOnDefeat: ['janitorial_dispute', 'hank_polished', 'property_damage'],
    evaluate: evaluateHankSecretTrigger,
  },
  name: 'Hank',
  fullName: 'Hank Kowalski',
  title: 'Building Ops Lead',
  department: 'Facilities & Power Systems',
  tenure: '18 years',
  tenureMonths: 216,
  badgeNumber: '#0008',
  tier: 'secret',
  forcesPhase2: false,
  arrivalSource: 'freight_elevator',

  // Top-level aliases for src/contracts/employee.js normalizeEmployeeDefinition()
  maxHp: 430,
  maxStamina: 100,
  moveSpeed: 5.7,
  sprintSpeed: 8.6,
  flasks: 3,

  // === CORE COMBAT STATS (locked 1:1 to @6 notes/soulslike-combat-spec.md!) ===
  stats: {
    maxHp: 430, // Exact @6 spec for Hank (dies in ~4-5 clean Boss hits!)
    maxStamina: 100, // Exact @6 baseline (drainable by multi-beat / guard pressure!)
    staminaRegen: 38, // @6/@8 veteran stamina regen (34-42/s envelope)
    staminaRegenDelay: 0.48, // crisp veteran recovery delay
    exhaustedDuration: 1.35, // Exact @6 spec (1.35s panting lock!)
    poise: 82, // High Str/Poise tank build; breaks on heavy slams / grabs / Short-Circuit
    moveSpeed: 5.7,
    sprintSpeed: 8.6,
    sprintStaminaPerSec: 18, // Exact @6 spec (18/s)
    radius: 0.58,
    flasks: 3, // Exact @6 spec (3 Facility Thermos heals)
    flaskHealAmount: 194, // +45% of 430 HP (exact @6 spec!)
    flaskDuration: 1.70, // Exact @6 spec (1.70s total)
    flaskHealAt: 0.50, // Exact @6 spec (0.85s cancelable windup!)
  },

  // === ROLL / GUARD / PARRY CAPABILITIES (exact Heavy Roll spec from @6/@8!) ===
  defense: {
    rollClass: 'heavy',
    rollType: 'heavy',
    rollSpeed: 9.8,
    rollDuration: 0.62,
    rollIFramesStart: 0.03,
    rollIFramesEnd: 0.33, // 0.30s (18f) heavy-roll i-frames
    rollStaminaCost: 22, // Exact @6 spec (22 stam)
    rollRecovery: 0.40, // 0.40s (24f) heavy-roll vulnerable tail!
    canBlock: true, // 480V Main-Panel Breaker Shield
    blockDamageMult: 0.14, // Strong chip absorption vs beams/projectiles; ZERO vs grabs!
    blockStaminaMult: 0.55, // Solid stability, still guard-breaks under heavy combos
    blockRangedChargesCapacitor: true, // Native @51 ai-brain.js Capacitor Charge bridge!
    guardBreakDuration: 1.50, // Exact @6 spec (1.5s kneel, 1.5x damage!)
    canParry: false, // Guard-Counter + Capacitor tank, NOT a katana parry duelist
    parryWindup: 0.14,
    parryActive: 0.14,
    parryRecovery: 0.48,
    parryStaminaCost: 22,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (ZERO INPUT READING! Calibrated to @6/@8!) ===
  ai: {
    // @51 ai-brain.js fields
    perceptionDelay: 0.20, // Exact @6 spec: 200ms veteran visual reaction
    timingErrorStd: 0.065,
    naiveWindupGuess: 0.48,
    delayReadSkill: 0.68, // Reads basic delays; still caught by conditioned feints & P2 fakes
    panicRollChance: 0.10, // Stands ground / times heavy rolls cleanly instead of panic-rolling
    greedFactor: 0.42, // Exploitable flaw: Heavy Momentum Commitment (commits to heavy/guard-counter!)
    maxPunishHits: 2,
    preferredRange: 3.9,
    staminaReserveRatio: 0.25, // Exact @6/@8 spec (25% stam reserve)
    healThreshold: 0.48,
    healSafeDist: 8.8,
    healDiscipline: 0.74, // Waits for Boss recovery or cover before sipping Thermos
    fakeHealChance: 0.0, // No-nonsense blue-collar grit: commits honestly when sipping
    blockTendency: 0.48, // Selective reactive guard via onBossTelegraph (never gets stuck in passive block_strafe!)
    parryTendency: 0.0,
    oneTrickBias: 0.0,
    learningWeight: 0.70, // Exact @6 spec: 0.70 WorkLink call-learning weight
    phase2ShockDuration: 0.85, // Deadpan drops safety goggles & checks amp-clamp
    aggression: 0.78,
    flankBias: 0.48,
    antiPassiveRate: 1.40, // Shuts down keep-away cheese with shrapnel launch & relentless advance

    // src/contracts/employee.js compatibility fields
    skillTier: 8,
    reactionDelaySec: 0.20,
    dodgeAccuracy: 0.74,
    delayVulnerability: 0.32,
    panicRollTendency: 0.12,
    greedTendency: 0.44,
    parrySkill: 0.0,
    learningRate: 0.70,
    feintSusceptibility: 0.42,
    primaryFlaw: 'heavy_momentum_commitment',
  },

  // === HERO MOVESET ===
  attacks: HANK_ATTACKS,
  moves: HANK_ATTACKS, // src/contracts/employee.js alias

  // === RUN 6+ / RUN 8+ / RUN 10+ ESCALATION (STRICTLY ZERO maxHp BLOAT!) ===
  runOverrides: {
    6: {
      note: 'Facilities Lockdown — deploys opening OSHA Wet-Floor Pylon, sharper WorkLink intel & tighter 480V guard stability.',
      aiPatch: { perceptionDelay: 0.19, learningWeight: 0.76 },
      defensePatch: { blockStaminaMult: 0.48 },
      customPatch: { startsWithPylon: true, capacitorGainMult: 1.12 },
    },
    8: {
      note: 'Master Electrician (Three-Phase 480V) — faster Capacitor charge, tighter delay reads, and Sweep-to-Arc mixups.',
      aiPatch: { perceptionDelay: 0.175, delayReadSkill: 0.76, healDiscipline: 0.80, learningWeight: 0.82 },
      defensePatch: { blockStaminaMult: 0.46 },
      customPatch: { startsWithPylon: true, capacitorGainMult: 1.25, chainToBreakerArc: true },
    },
    10: {
      note: 'Union Foreman — rides the freight lift with Breaker B-4 pre-charged to 50% and sharp call-learning.',
      aiPatch: { perceptionDelay: 0.16, delayReadSkill: 0.82, healDiscipline: 0.84, learningWeight: 0.88 },
      defensePatch: { blockStaminaMult: 0.44 },
      customPatch: { startsWithPylon: true, capacitorGainMult: 1.30, startingCapacitor: 0.50, chainToBreakerArc: true },
    },
  },

  // === VISUAL SPEC (100% synced with @65 employee-appearance-bible.md & @76 meeting-tiles.js) ===
  visual: {
    archetype: 'facilities_tank',
    portraitKey: 'emp-12-hank',
    height: 1.82,
    heightScale: 1.04,
    build: 'stocky',
    palette: {
      primary: '#1f2c3d', // dark navy work coveralls
      secondary: '#d8f020', // neon hi-vis reflective safety vest
      accent: '#e8b824', // yellow-slate safety hard-hat & brass buffer disc
      skin: '#cf9b7c',
      hair: '#6d655e',
    },
    // src/contracts/employee.js visual aliases
    outfitStyle: 'hivis_coveralls_toolbelt',
    primaryColor: '#1f2c3d',
    accentColor: '#d8f020',
    hairColor: '#6d655e',
    weaponType: 'floor_buffer',
    offhandType: 'breaker_shield',

    // @65 visual-rig.js fields
    outfit: 'hivis_coveralls_toolbelt',
    headgear: 'hardhat', // yellow-slate Safety Hard-Hat #e8b824 + drop-down safety goggles
    badgeLabel: 'OPS // 18 YR',
    weaponModel: 'floor_buffer_hammer', // T-handle rotary buffer pole + spinning brass/emerald scrub disc
    offhandModel: 'breaker_shield', // 480V electrical breaker panel w/ 6 LEDs & HV chevrons
    flaskModel: 'facility_thermos', // dented brushed-steel Sub-Basement Brew thermos
    deployableProps: ['fresh_wax_strip', 'wet_floor_pylon', 'marble_shrapnel'],
    customStates: [
      'breaker_guard',
      'guard_counter_bash',
      'rotary_rev_slam',
      'breaker_trip_arc',
      'panel_short_circuit',
      'wax_scrub',
      'deploy_pylon',
      'exhausted_pant',
      'phase2_react',
    ],
    meetingBackdrop: 'basement_mechanical_b2', // flickering fluorescent + breaker box wall (@76)
  },

  // === VOICE / WORKLINK DIALOGUE / CHAIR TAKEOVER (1:1 synced with src/data/dialogue.js & @91 `callum`) ===
  dialogue: {
    voiceActor: 'callum',
    voiceKeyPrefix: 'emp_12',
    sfxProfile: {
      light: 'emp_swing_heavy',
      heavy: 'emp_hank_buffer',
      special: 'emp_hank_buffer',
      weaponKey: 'floor_buffer',
    },

    // @11 contracts/employee.js singular aliases (1:1 with voiced lines in src/data/dialogue.js)
    entrance: 'Hank, Building Ops. Eighteen years waxing this marble, and you drift a five-caster chair across it.',
    phase2Reaction: 'You blew the skylight motor?! That is coming out of the security deposit!',
    healLine: 'Thermos coffee. Black. Two seconds.',
    defeatBossLine:
      'Alright, everybody shut up and listen. Layoffs are cancelled because nobody else knows where the shutoff valves are. Thermostat stays at sixty-eight, no ovens on the fortieth floor, and all chairs get rubber wheels. Dismissed.',
    eliminatedLine: 'Fine... wax it yourself... I am clocking out...',
    learningCallout: 'Watch the floor joints—every time he slams, he cracks another twenty-thousand-dollar tile.',

    // @51 / @78 rich structured dialogue arrays
    elevatorIntro: [
      'Hank, Building Ops. Eighteen years waxing this marble, and you drift a five-caster chair across it.',
      'Freight lift took four minutes because somebody blew out the atrium conduit. Put the chair in park, Jett.',
    ],
    roomWreckIntro: [
      'That penthouse oven is an unpermitted residential appliance!',
      'Security called me from the lobby. They said you wrecked forty million dollars of terrazzo on floor forty-two.',
    ],
    actingCeoIntro: [
      'I am keeping the black leather jacket over my safety vest as collateral until Facilities gets a real budget.',
    ],
    callReaction: [
      'You tripped four-eighty-volt Breaker B-Four! Sign the work order!',
      'That terrazzo floor took three coats of industrial sealant on Sunday.',
      'Okay, that was the cantilevered conference table. I am taking the freight elevator up.',
    ],
    worklinkLearnLines: {
      spam: ['Watch the floor joints—every time he slams, he cracks another twenty-thousand-dollar tile.'],
      delay: ['He is holding {attackName} again. Keep the breaker panel steady until he drops it.'],
      grab: ['He is reaching for the Pink-Slip Grab. Step off the shield, do not eat it.'],
      healPunish: ['He snipes coffee breaks on sight. Wait until he finishes spinning.'],
      feinted: ['Hold on, he let go early. Alright, fair play.'],
    },
    combatBarks: {
      waxScrub: ['Fresh wax! Keep your casters off the seal!', 'Cleaning up your coolant spill!'],
      heavySlam: ['You tripped four-eighty-volt Breaker B-Four! Sign the work order!', 'Eighteen hundred R P M! Hold still!'],
      guardCounter: ['Four-eighty volts, return to sender!'],
      capacitorFull: ['Breaker panel is at full charge! Pulling the main switch!'],
      breakerTrip: ['Tripping Main Breaker B-Four! Lights out!'],
      shortCircuit: ['Who wired neutral to ground?!'],
      pylonPlaced: ['Wet floor sign is down. Read the yellow plastic, Jett.'],
      pylonSmashed: ['That caution sign cost forty-five dollars!'],
      debrisLaunch: ['That penthouse oven is an unpermitted residential appliance!', 'You left plenty of marble chunks lying around!'],
      roomWreckMidFight: [
        'Stop dragging steel casters across the inlay!',
        'That is coming straight out of executive catering.',
      ],
    },
    phase2Shock: [
      'You blew the skylight motor?! That is coming out of the security deposit!',
    ],
    exhaustedBark: ['Too old... for overtime...'],
    healBark: ['Thermos coffee. Black. Two seconds.'],
    defeated: ['Fine... wax it yourself... I am clocking out...'],
    chairTakeover: [
      'Alright, everybody shut up and listen. Layoffs are cancelled because nobody else knows where the shutoff valves are. Thermostat stays at sixty-eight, no ovens on the fortieth floor, and all chairs get rubber wheels. Dismissed.',
    ],
  },

  // === PURE-SIM CUSTOM HOOKS (ZERO DOM / THREE.JS!) ===
  hooks: {
    onInit(empState, ctx = {}) {
      const st = createInitialCustomState();
      const runNumber = Number(ctx.runNumber ?? ctx.runCount ?? 1);
      const isActingCeo = Boolean(ctx.isActingCeo ?? ctx.isUsurper ?? empState.isUsurper ?? false);

      if (runNumber >= 6 || isActingCeo) {
        st.startsWithPylon = true;
        st.capacitorGainMult = 1.12;
      }
      if (runNumber >= 8) {
        st.capacitorGainMult = 1.25;
        st.chainToBreakerArc = true;
      }
      if (runNumber >= 10) {
        st.capacitorGainMult = 1.30;
        st.startingCapacitor = 0.50;
        st.capacitorCharge = 0.50;
        st.breakerLeds = 3;
      }
      if (isActingCeo) {
        st.isActingCeo = true;
        st.capacitorCharge = Math.max(st.capacitorCharge, 0.35);
        st.breakerLeds = Math.min(6, Math.ceil(st.capacitorCharge * 6));
      }

      empState.customState = st;
      syncVisualFlags(empState, st);
    },

    onUpdate(empState, worldView, dt, ctx = {}) {
      const st = ensureCustomState(empState);
      const now = Number(worldView?.time ?? 0);
      const safeDt = Math.max(0, Math.min(0.1, Number(dt ?? 1 / 60)));
      const eventBus = ctx?.eventBus ?? worldView?.eventBus;

      // 1. Tick short timers & honor pending Panel Short-Circuit stun extension
      if (st.pendingShortCircuitStun > 0 && empState.state === 'staggered') {
        empState.stateTimer = Math.max(empState.stateTimer ?? 0, st.pendingShortCircuitStun);
        empState.animState = 'panel_short_circuit';
        st.pendingShortCircuitStun = 0;
      }
      if (st.guardCounterReadyTimer > 0) st.guardCounterReadyTimer = Math.max(0, st.guardCounterReadyTimer - safeDt);
      if (st.activeBrownoutTimer > 0) st.activeBrownoutTimer = Math.max(0, st.activeBrownoutTimer - safeDt);
      if (st.shortCircuitSparksTimer > 0) st.shortCircuitSparksTimer = Math.max(0, st.shortCircuitSparksTimer - safeDt);
      if (st.waxScrubFlashTimer > 0) st.waxScrubFlashTimer = Math.max(0, st.waxScrubFlashTimer - safeDt);

      // Sync Capacitor Charge if @51 ai-brain.js natively charged visualFlags.shieldCharge on a ranged/beam block!
      const externalShieldCharge = Number(empState.visualFlags?.shieldCharge ?? 0);
      if (externalShieldCharge > st.lastSyncedShieldCharge + 0.01) {
        const delta = (externalShieldCharge - st.lastSyncedShieldCharge) * st.capacitorGainMult;
        st.capacitorCharge = clamp(st.capacitorCharge + delta, 0, 1);
        st.breakerLeds = Math.min(6, Math.ceil(st.capacitorCharge * 6));
        if (!empState.isGuardBroken && (empState.stamina ?? 0) >= 22) {
          st.guardCounterReadyTimer = 0.68;
        }
        emitEvent(ctx, eventBus, 'hank:capacitor-charge', {
          employeeId: employeeDef.id,
          capacitorCharge: st.capacitorCharge,
          breakerLeds: st.breakerLeds,
          guardCounterReady: st.guardCounterReadyTimer > 0,
        });
        if (st.capacitorCharge >= 0.95 && !st.capacitorFullAnnounced) {
          st.capacitorFullAnnounced = true;
          st.lastCalloutTime = now;
          emitEvent(ctx, eventBus, 'employee_callout', {
            employeeId: employeeDef.id,
            speaker: 'Hank',
            category: 'capacitor_full',
            text: employeeDef.dialogue.combatBarks.capacitorFull[0],
          });
        }
      }

      // Slow passive capacitor bleed when idle
      if (!empState.isBlocking && st.capacitorCharge > 0 && empState.activeAttack?.id !== 'breaker_trip_arc') {
        st.capacitorCharge = Math.max(0, st.capacitorCharge - 0.018 * safeDt);
        st.breakerLeds = Math.min(6, Math.ceil(st.capacitorCharge * 6));
      }

      // Spin RPM telemetry for @65 visual-rig
      const targetRpm =
        empState.isExhausted || empState.isGuardBroken || empState.state === 'dead'
          ? 0
          : empState.state === 'attack' &&
              (empState.activeAttack?.id === 'rotary_grind_slam' || empState.activeAttack?.id === 'wax_scrub_sweep')
            ? 1800
            : empState.state === 'attack'
              ? 1200
              : 650;
      st.bufferSpinRpm += (targetRpm - st.bufferSpinRpm) * Math.min(1, safeDt * 8);

      // 2. Run 6+ / Acting CEO opening Wet-Floor Pylon deployment right after intro
      if (st.startsWithPylon && !st.hasSpawnedOpeningPylon && empState.state !== 'intro' && empState.state !== 'dead') {
        st.hasSpawnedOpeningPylon = true;
        const px = (empState.x ?? 0) + Math.sin(empState.yaw ?? 0) * 1.4;
        const pz = (empState.z ?? 0) + Math.cos(empState.yaw ?? 0) * 1.4;
        const pylon = {
          id: `hank-pylon-${++st.pylonSeq}`,
          x: px,
          z: pz,
          radius: 3.6,
          expiresAt: now + 14.0,
          intact: true,
        };
        st.pylons.push(pylon);
        emitEvent(ctx, eventBus, 'employee_deploy', {
          employeeId: employeeDef.id,
          kind: 'wet_floor_pylon',
          id: pylon.id,
          x: px,
          z: pz,
          radius: pylon.radius,
          duration: 14.0,
          destructible: true,
          label: 'WET FLOOR — DO NOT ROLL',
        });
      }

      // 3. Detect transition into active phase of Hank's attacks cleanly
      const curAtkId = empState.state === 'attack' ? empState.activeAttack?.id ?? null : null;
      const curPhase = empState.attackPhase ?? (empState.activeHitbox ? 'active' : null);
      if (curAtkId && curPhase === 'active' && (curAtkId !== st.lastAttackIdSeen || curPhase !== st.lastAttackPhaseSeen)) {
        employeeDef.hooks.onAttackActive(empState, empState.activeAttack, worldView, ctx);
      }
      st.lastAttackIdSeen = curAtkId;
      st.lastAttackPhaseSeen = curPhase;

      // 4. Prune expired wax strips & pylons; OSHA pylon grants modest stamina regen boost when Hank fights near it
      st.waxStrips = st.waxStrips.filter((w) => w.expiresAt > now);
      st.pylons = st.pylons.filter((p) => p.intact && p.expiresAt > now);

      if (st.pylons.length > 0 && !empState.isExhausted && empState.state !== 'dead') {
        const nearPylon = st.pylons.some((p) => distXZ(empState.x ?? 0, empState.z ?? 0, p.x, p.z) <= p.radius);
        if (nearPylon && typeof empState.stamina === 'number' && typeof empState.maxStamina === 'number') {
          empState.stamina = Math.min(empState.maxStamina, empState.stamina + 6.5 * safeDt);
        }
      }

      // 5. Boss attacks can smash intact Wet-Floor Pylons into flying yellow plastic!
      const boss = worldView?.boss;
      if (boss && st.pylons.length > 0 && boss.activeAttack) {
        const atk = boss.activeAttack;
        const inActive = atk.elapsed >= (atk.windup ?? atk.windupSec ?? 0) && atk.elapsed <= (atk.activeEnd ?? 99);
        if (inActive) {
          const hitX = atk.dangerOrigin?.x ?? boss.x ?? 0;
          const hitZ = atk.dangerOrigin?.z ?? boss.z ?? 0;
          const hitR = (atk.dangerRadius ?? 3.5) + 0.8;
          for (const p of st.pylons) {
            if (p.intact && distXZ(hitX, hitZ, p.x, p.z) <= hitR) {
              p.intact = false;
              emitEvent(ctx, eventBus, 'hank:pylon-smashed', {
                employeeId: employeeDef.id,
                pylonId: p.id,
                x: p.x,
                z: p.z,
              });
              if (now - st.lastCalloutTime > 3.5) {
                st.lastCalloutTime = now;
                emitEvent(ctx, eventBus, 'employee_callout', {
                  employeeId: employeeDef.id,
                  speaker: 'Hank',
                  category: 'pylon_smashed',
                  text: employeeDef.dialogue.combatBarks.pylonSmashed[0],
                });
              }
            }
          }
          st.pylons = st.pylons.filter((p) => p.intact);
        }
      }

      // 6. Fresh Wax Strip surface effect on Phase 1 Boss rolling casters (hovering P2 Seraph is immune!)
      if (boss && (boss.phase ?? 1) === 1 && st.waxStrips.length > 0) {
        const onWax = st.waxStrips.find((w) => distXZ(boss.x ?? 0, boss.z ?? 0, w.x, w.z) <= w.radius);
        if (onWax) {
          emitEvent(ctx, eventBus, 'boss_surface_effect', {
            source: employeeDef.id,
            kind: 'fresh_wax',
            x: onWax.x,
            z: onWax.z,
            tractionMult: 0.34,
            spinDriftMult: 1.6,
            duration: 0.2,
          });
        }
      }

      // 7. Monitor live room-wreck telemetry for dry facilities barks
      const wreck = Number(
        worldView?.arena?.destructionRatio ??
          worldView?.destructionRatio ??
          worldView?.worklinkMemory?.habits?.roomWreckScore ??
          worldView?.worklinkMemory?.roomWreckScore ??
          0
      );
      if (wreck > st.roomWreckSeen) {
        st.roomWreckSeen = wreck;
        if (wreck >= 0.45 && st.roomWreckBarkStage < 1 && now - st.lastCalloutTime > 5.0) {
          st.roomWreckBarkStage = 1;
          st.lastCalloutTime = now;
          emitEvent(ctx, eventBus, 'employee_callout', {
            employeeId: employeeDef.id,
            speaker: 'Hank',
            category: 'room_wreck',
            text: employeeDef.dialogue.combatBarks.roomWreckMidFight[0],
          });
        } else if (wreck >= 0.75 && st.roomWreckBarkStage < 2 && now - st.lastCalloutTime > 5.0) {
          st.roomWreckBarkStage = 2;
          st.lastCalloutTime = now;
          emitEvent(ctx, eventBus, 'employee_callout', {
            employeeId: employeeDef.id,
            speaker: 'Hank',
            category: 'room_wreck',
            text: employeeDef.dialogue.combatBarks.roomWreckMidFight[1],
          });
        }
      }

      // 8. Check if nearby Boss ground hazards want scrubbing
      const hazards = Array.isArray(worldView?.hazards) ? worldView.hazards : [];
      st.wantScrubClean = hazards.some(
        (h) =>
          h &&
          h.active !== false &&
          h.owner !== employeeDef.id &&
          SCRUBBABLE_HAZARD_KINDS.has(String(h.kind || '').toLowerCase()) &&
          distXZ(empState.x ?? 0, empState.z ?? 0, h.x ?? 0, h.z ?? 0) <= 5.5
      );

      syncVisualFlags(empState, st);
    },

    /**
     * Called ONLY AFTER ai-brain enforces Hank's 200ms human visual perception delay (ZERO input reading!).
     */
    onBossTelegraph(empState, telegraph, brainCtx = {}) {
      if (!telegraph || empState.isExhausted || empState.isGuardBroken || empState.state === 'dead') {
        return null;
      }
      const st = ensureCustomState(empState);
      const stam = Number(empState.stamina ?? 0);
      const category = String(telegraph.category ?? telegraph.visualFamily ?? '').toLowerCase();

      // 1. Unlike Toby (PM), Hank refuses to turtle into Grabs — heavy-rolls away if he has stamina!
      if (telegraph.isGrab || category === 'grab') {
        if (stam >= employeeDef.defense.rollStaminaCost) {
          return { action: 'roll', mode: 'back', reason: 'hank_evade_grab' };
        }
        return null;
      }

      // 2. Against beams, wafers, missile barrages, and energy attacks: brace the 480V Breaker Shield to charge Capacitor!
      const isRangedOrEnergy = RANGED_OR_ENERGY_CATEGORIES.has(category);
      if (isRangedOrEnergy && !telegraph.isUnblockable && stam >= 28 && st.capacitorCharge < 0.98) {
        return {
          action: 'block',
          duration: clamp((telegraph.windup ?? telegraph.apparentWindup ?? 0.5) + 0.35, 0.45, 1.35),
          reason: 'hank_capacitor_guard',
        };
      }

      // 3. Against coolant/floor-hazard telegraphs, flag scrub cleanup right after dodging
      if (category === 'hazard' || category === 'zone' || category === 'coolant') {
        st.wantScrubClean = true;
      }

      return null;
    },

    evaluateCustomAction(empState, worldView, brainCtx = {}) {
      if (empState.isExhausted || empState.isGuardBroken || empState.state === 'dead') {
        return null;
      }
      const st = ensureCustomState(empState);
      const boss = worldView?.boss;
      if (!boss) return null;

      const now = Number(worldView?.time ?? 0);
      const dist = distXZ(empState.x ?? 0, empState.z ?? 0, boss.x ?? 0, boss.z ?? 0);
      const stam = Number(empState.stamina ?? 0);
      const reserve = (empState.maxStamina ?? 100) * 0.25;

      // Priority 1: Elden-style 480V Breaker Guard-Counter immediately after a clean shield block!
      if (
        st.guardCounterReadyTimer > 0 &&
        dist <= 4.1 &&
        stam >= 22 &&
        isLocalCooldownReady(empState, 'breaker_guard_counter', now)
      ) {
        st.guardCounterReadyTimer = 0;
        st.guardCountersLanded += 1;
        setLocalCooldown(empState, 'breaker_guard_counter', 2.0, now);
        return { action: 'attack', attackId: 'breaker_guard_counter', reason: 'hank_guard_counter' };
      }

      // Priority 2: Master Breaker Trip (480V Arc) when Capacitor >= 75% OR Phase 2 high-wattage window!
      const breakerReady =
        (st.capacitorCharge >= 0.75 || (st.phase2WattageMode && now >= st.nextP2BreakerAt)) &&
        dist >= 1.2 &&
        dist <= 9.2 &&
        stam >= 26 &&
        isLocalCooldownReady(empState, 'breaker_trip_arc', now);
      if (breakerReady) {
        setLocalCooldown(empState, 'breaker_trip_arc', 7.0, now);
        if (st.phase2WattageMode) st.nextP2BreakerAt = now + 11.0;
        return { action: 'attack', attackId: 'breaker_trip_arc', reason: 'hank_breaker_trip' };
      }

      // Priority 2.5: Surgical Heavy Punish during Boss recovery / stagger (Hank hits HARD on real openings!)
      const bossRecovering = Boolean(boss.isRecovering || boss.actionState === 'RECOVERY' || boss.actionState === 'STAGGERED');
      if (bossRecovering && dist <= 4.5 && stam >= 26 && isLocalCooldownReady(empState, 'rotary_grind_slam', now)) {
        setLocalCooldown(empState, 'rotary_grind_slam', 2.4, now);
        return { action: 'attack', attackId: 'rotary_grind_slam', reason: 'hank_recovery_heavy' };
      }
      if (bossRecovering && dist <= 4.0 && stam >= 16 && isLocalCooldownReady(empState, 'wax_scrub_sweep', now)) {
        setLocalCooldown(empState, 'wax_scrub_sweep', 0.85, now);
        return { action: 'attack', attackId: 'wax_scrub_sweep', reason: 'hank_recovery_scrub' };
      }

      // Priority 3: Anti-keepaway Marble Shrapnel Golf-Launch if Boss camps at mid-long range!
      const bossKeepingAway = dist >= 7.2 || Number(boss.passiveTimer ?? 0) >= 1.2;
      if (
        bossKeepingAway &&
        dist >= 5.8 &&
        dist <= 17.2 &&
        stam >= 24 &&
        isLocalCooldownReady(empState, 'debris_golf_launch', now)
      ) {
        setLocalCooldown(empState, 'debris_golf_launch', 2.6, now);
        return { action: 'attack', attackId: 'debris_golf_launch', reason: 'hank_anti_keepaway' };
      }

      // Priority 4: Active Hazard Scrubbing — Hank sweeps right through coolant/scorch decals when Boss isn't mid-swing!
      if (
        st.wantScrubClean &&
        !boss.activeAttack &&
        dist <= 4.6 &&
        stam >= reserve + 14 &&
        isLocalCooldownReady(empState, 'wax_scrub_sweep', now)
      ) {
        st.wantScrubClean = false;
        setLocalCooldown(empState, 'wax_scrub_sweep', 1.2, now);
        return { action: 'attack', attackId: 'wax_scrub_sweep', reason: 'hank_hazard_scrub' };
      }

      // Priority 5: Deploy OSHA Wet-Floor Pylon at safe mid-range when none are up & Boss is neutral
      if (
        st.pylons.length === 0 &&
        dist >= 5.2 &&
        dist <= 10.5 &&
        !boss.activeAttack &&
        stam >= reserve + 16 &&
        isLocalCooldownReady(empState, 'wet_floor_pylon', now)
      ) {
        setLocalCooldown(empState, 'wet_floor_pylon', 13.0, now);
        return { action: 'attack', attackId: 'wet_floor_pylon', reason: 'hank_deploy_pylon' };
      }

      return null;
    },

    onAttackActive(empState, attack, worldView, ctx = {}) {
      if (!attack) return;
      const st = ensureCustomState(empState);
      const now = Number(worldView?.time ?? 0);
      const activeKey = `${attack.id}_${Math.floor(now * 20)}`;
      if (st.lastActiveFiredKey === activeKey) return;
      st.lastActiveFiredKey = activeKey;
      const eventBus = ctx?.eventBus ?? worldView?.eventBus;
      const fwdX = Math.sin(empState.yaw ?? 0);
      const fwdZ = Math.cos(empState.yaw ?? 0);
      const sweepX = (empState.x ?? 0) + fwdX * 1.9;
      const sweepZ = (empState.z ?? 0) + fwdZ * 1.9;

      // 1. Floor Buffer Sweep / Slam cleans Boss scorch, skid, and coolant decals (wired 1:1 to @73 Zone 7 & @10 Spec!)
      if (attack.cleansHazards || attack.clearsHazards) {
        const radius = attack.cleanRadius ?? 4.2;
        st.waxScrubFlashTimer = 0.45;
        st.hazardsCleanedCount += 1;

        const cleanPayload = {
          source: employeeDef.id,
          employeeId: employeeDef.id,
          x: sweepX,
          z: sweepZ,
          radius,
          polishFloor: true,
          waxStrip: attack.id === 'wax_scrub_sweep',
          attackId: attack.id,
        };
        emitEvent(ctx, eventBus, 'hank:buffer-sweep', cleanPayload);
        emitEvent(ctx, eventBus, 'hazard:clear', cleanPayload);

        // Also deactivate matching pure-sim Boss ground hazards inside the sweep radius
        if (Array.isArray(worldView?.hazards)) {
          for (const h of worldView.hazards) {
            if (
              h &&
              h.active !== false &&
              h.owner !== employeeDef.id &&
              SCRUBBABLE_HAZARD_KINDS.has(String(h.kind || '').toLowerCase()) &&
              distXZ(sweepX, sweepZ, h.x ?? 0, h.z ?? 0) <= radius + (h.radius ?? 0)
            ) {
              h.active = false;
              h.clearedBy = employeeDef.id;
            }
          }
        }

        // Lay down Fresh Wax Strip (Phase 1 Boss caster drift hazard!)
        if (attack.id === 'wax_scrub_sweep') {
          st.waxStrips.push({ x: sweepX, z: sweepZ, radius: 3.2, expiresAt: now + 6.0 });
          if (st.waxStrips.length > 2) st.waxStrips.shift();
          const waxPayload = {
            id: `${employeeDef.id}_wax_${Math.round(now * 100)}`,
            employeeId: employeeDef.id,
            owner: 'employee',
            kind: 'fresh_wax_strip',
            x: sweepX,
            z: sweepZ,
            pos: { x: sweepX, y: 0, z: sweepZ },
            radius: 3.2,
            duration: 6.0,
            casterTractionMult: 0.34,
            spinDriftMult: 1.6,
          };
          emitEvent(ctx, eventBus, 'employee_deploy', waxPayload);
          emitEvent(ctx, eventBus, 'world:hazard:spawn', waxPayload);
        }
      }

      // 2. Master Breaker Trip unleashes 480V Arc + Penthouse Brownout!
      if (attack.id === 'breaker_trip_arc') {
        st.capacitorCharge = 0;
        st.breakerLeds = 0;
        st.capacitorFullAnnounced = false;
        st.activeBrownoutTimer = attack.brownoutDuration ?? 1.6;
        emitEvent(ctx, eventBus, 'arena:brownout', {
          source: employeeDef.id,
          duration: st.activeBrownoutTimer,
          intensity: 0.72,
          bossHeatSpike: attack.bossHeatSpike ?? 18,
          x: empState.x ?? 0,
          z: empState.z ?? 0,
        });
        if (now - st.lastCalloutTime > 2.5) {
          st.lastCalloutTime = now;
          emitEvent(ctx, eventBus, 'employee_callout', {
            employeeId: employeeDef.id,
            speaker: 'Hank',
            category: 'breaker_trip',
            text: employeeDef.dialogue.combatBarks.breakerTrip[0],
          });
        }
      }

      // 3. Wet Floor Pylon deployment
      if (attack.id === 'wet_floor_pylon') {
        const px = (empState.x ?? 0) + fwdX * 1.5;
        const pz = (empState.z ?? 0) + fwdZ * 1.5;
        const pylon = {
          id: `hank-pylon-${++st.pylonSeq}`,
          x: px,
          z: pz,
          radius: 3.6,
          expiresAt: now + 11.0,
          intact: true,
        };
        st.pylons.push(pylon);
        if (st.pylons.length > 2) st.pylons.shift();
        emitEvent(ctx, eventBus, 'employee_deploy', {
          employeeId: employeeDef.id,
          kind: 'wet_floor_pylon',
          id: pylon.id,
          x: px,
          z: pz,
          radius: pylon.radius,
          duration: 11.0,
          destructible: true,
          label: 'WET FLOOR — DO NOT ROLL',
        });
      }

      syncVisualFlags(empState, st);
    },

    onTakeHit(empState, hitInfo = {}, ctx = {}) {
      const st = ensureCustomState(empState);
      const now = Number(ctx?.time ?? hitInfo.time ?? 0);
      const eventBus = ctx?.eventBus;

      // 1. Clean 480V Breaker Shield Block -> builds Capacitor Charge + opens Guard-Counter window!
      if (hitInfo.blocked) {
        const category = String(hitInfo.category ?? '').toLowerCase();
        const isEnergy =
          Boolean(hitInfo.isBeam || hitInfo.isRanged || hitInfo.isProjectile) ||
          RANGED_OR_ENERGY_CATEGORIES.has(category) ||
          Number(hitInfo.bossPhase ?? 1) === 2 ||
          /laser|beam|wafer|barrage|meteor|skybeam|prism|halo|missile/i.test(String(hitInfo.attackId ?? ''));
        const baseGain = isEnergy ? 0.34 : 0.18;
        st.capacitorCharge = clamp(st.capacitorCharge + baseGain * st.capacitorGainMult, 0, 1);
        st.breakerLeds = Math.min(6, Math.ceil(st.capacitorCharge * 6));

        if (!empState.isGuardBroken && (empState.stamina ?? 0) >= 22) {
          st.guardCounterReadyTimer = 0.68;
        }

        emitEvent(ctx, eventBus, 'hank:capacitor-charge', {
          employeeId: employeeDef.id,
          capacitorCharge: st.capacitorCharge,
          breakerLeds: st.breakerLeds,
          guardCounterReady: st.guardCounterReadyTimer > 0,
        });

        if (st.capacitorCharge >= 0.95 && !st.capacitorFullAnnounced) {
          st.capacitorFullAnnounced = true;
          st.lastCalloutTime = now;
          emitEvent(ctx, eventBus, 'employee_callout', {
            employeeId: employeeDef.id,
            speaker: 'Hank',
            category: 'capacitor_full',
            text: employeeDef.dialogue.combatBarks.capacitorFull[0],
          });
        }
        syncVisualFlags(empState, st);
        return null;
      }

      // 2. PANEL SHORT-CIRCUIT INTERACTIVE COUNTER!
      // Hitting Hank with a Heavy Slam, Grab, or high-poise breaker while he winds up Master Breaker Trip short-circuits his panel!
      const windingUpBreaker = isInAttackWindup(empState, 'breaker_trip_arc', 0.68);
      const hitDamage = Number(hitInfo.damageApplied ?? hitInfo.damage ?? 0);
      const qualifiesForShortCircuit =
        Boolean(hitInfo.isGrab || hitInfo.isUnblockable) ||
        Number(hitInfo.poiseDamage ?? hitInfo.guardDamage ?? 0) >= 35 ||
        hitDamage >= 95;

      if (windingUpBreaker && qualifiesForShortCircuit) {
        st.capacitorCharge = 0;
        st.breakerLeds = 0;
        st.capacitorFullAnnounced = false;
        st.shortCircuitsSuffered += 1;
        st.shortCircuitSparksTimer = 1.75;
        st.guardCounterReadyTimer = 0;
        st.pendingShortCircuitStun = 1.75;

        // Apply bonus electrical counter damage & clear hyperArmor directly so it works even if caller ignores return value!
        if (typeof empState.hp === 'number' && empState.hp > 0) {
          empState.hp = Math.max(0, empState.hp - 75);
        }
        empState.hyperArmor = false;

        emitEvent(ctx, eventBus, 'hank:panel-short-circuit', {
          employeeId: employeeDef.id,
          bonusDamage: 75,
          staggerDuration: 1.75,
          x: empState.x ?? 0,
          z: empState.z ?? 0,
        });
        emitEvent(ctx, eventBus, 'employee_callout', {
          employeeId: employeeDef.id,
          speaker: 'Hank',
          category: 'short_circuit',
          text: employeeDef.dialogue.combatBarks.shortCircuit[0],
        });
        syncVisualFlags(empState, st);

        return {
          bonusDamage: 75,
          forceStagger: 1.75,
          cancelCurrentAttack: true,
          reason: 'PANEL_SHORT_CIRCUIT',
          animState: 'panel_short_circuit',
        };
      }

      if (hitInfo.guardBroken || empState.isGuardBroken) {
        st.guardCounterReadyTimer = 0;
      }

      syncVisualFlags(empState, st);
      return null;
    },

    onDealHit(empState, hitInfo = {}, ctx = {}) {
      const st = ensureCustomState(empState);
      const eventBus = ctx?.eventBus;

      if (hitInfo.attackId === 'breaker_trip_arc') {
        emitEvent(ctx, eventBus, 'boss_heat_spike', {
          source: employeeDef.id,
          amount: 18,
          reason: 'breaker_trip_480v',
        });
      }
      if (hitInfo.attackId === 'rotary_grind_slam' && st.chainToBreakerArc && st.capacitorCharge >= 0.65) {
        st.capacitorCharge = Math.min(1, st.capacitorCharge + 0.2);
        st.breakerLeds = Math.min(6, Math.ceil(st.capacitorCharge * 6));
      }
      syncVisualFlags(empState, st);
    },

    onPhase2Shift(empState, worldView, ctx = {}) {
      const st = ensureCustomState(empState);
      const now = Number(worldView?.time ?? 0);
      const eventBus = ctx?.eventBus ?? worldView?.eventBus;

      // Hank doesn't panic at Phase 2 — drops his safety goggles and absorbs ambient 135kW surge!
      st.phase2WattageMode = true;
      st.gogglesDown = true;
      st.capacitorCharge = clamp(st.capacitorCharge + 0.40, 0, 1);
      st.breakerLeds = Math.min(6, Math.ceil(st.capacitorCharge * 6));
      st.nextP2BreakerAt = now + 4.5;
      st.lastCalloutTime = now;

      emitEvent(ctx, eventBus, 'employee_callout', {
        employeeId: employeeDef.id,
        speaker: 'Hank',
        category: 'phase2_shock',
        text: employeeDef.dialogue.phase2Shock[0],
      });
      syncVisualFlags(empState, st);
    },

    onHazardEvent(empState, hazardEvent, ctx = {}) {
      if (!hazardEvent) return;
      const st = ensureCustomState(empState);
      if (
        hazardEvent.owner !== employeeDef.id &&
        SCRUBBABLE_HAZARD_KINDS.has(String(hazardEvent.kind || '').toLowerCase())
      ) {
        st.wantScrubClean = true;
      }
    },

    onHazardDestroyed(empState, hazardInfo = {}, ctx = {}) {
      const st = ensureCustomState(empState);
      const eventBus = ctx?.eventBus;
      if (!hazardInfo?.id) return;
      const idx = st.pylons.findIndex((p) => p.id === hazardInfo.id);
      if (idx !== -1) {
        const [pylon] = st.pylons.splice(idx, 1);
        emitEvent(ctx, eventBus, 'hank:pylon-smashed', {
          employeeId: employeeDef.id,
          pylonId: pylon.id,
          x: pylon.x,
          z: pylon.z,
        });
        emitEvent(ctx, eventBus, 'employee_callout', {
          employeeId: employeeDef.id,
          speaker: 'Hank',
          category: 'pylon_smashed',
          text: employeeDef.dialogue.combatBarks.pylonSmashed[0],
        });
        syncVisualFlags(empState, st);
      }
    },
  },
};

export const employee = employeeDef;

export function getHankAttack(id) {
  return getAttackById(id);
}

export default employeeDef;
