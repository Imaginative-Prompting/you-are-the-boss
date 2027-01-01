/**
 * Employee #09: Gideon Shaw — Distinguished Architect (12 years, Badge #01104)
 * Dept 6 (@employees) — Owned by Session 60
 *
 * Pure headless Native ES Module (.js).
 * ZERO Three.js / DOM / window / document / Math.random() calls — safe for 60Hz
 * browser sim AND 1000x deterministic headless Node.js balance sims (@96).
 *
 * Spec-locked to:
 *   - notes/soulslike-combat-spec.md (@6): 420 HP, 160ms reaction, Med roll, 4 flasks
 *     (1.70s / +45% @ 0.85s), Light 24-32 dmg, Heavy 60-78 dmg, Crit 185 dmg, ZERO HP bloat.
 *   - notes/employee-ai-architecture.md v2 (@51) & src/contracts/employee.js (@11).
 *   - notes/employee-appearance-bible.md (@65), src/data/dialogue.js (@78),
 *     src/audio/employee-sfx.js (@93), & src/core/progression.js (@17).
 *
 * Archetype: 500-Hour Souls Colossal Greatsword Veteran ("Tape-Out")
 *   1. Active-Edge Micro-Spacing: walks just outside swing arcs to save stamina.
 *   2. Signature FAKE-HEAL BAIT: crooked 1-hand thermos lift, NO steam, wafer tip
 *      flaring emerald behind hip (+ tighter cap-pop SFX via isFakeBait: true!).
 *      Reacts ONLY after 160ms visual perception to Boss lunges/beams -> rolls
 *      diagonally into Crouch-Poke or Revision Flip ("Thought I was drinking?").
 *      Calling his bluff sets hitInfo.wasFakeHealPunish=true and emits
 *      `combat:fake_heal_punished` + `worklink:feinted` ('bluff_called')!
 *   3. Bus-Bar Poise Trade (`tape_out_lock`): hyper-armor trade vs light swipes;
 *      shattered cleanly by Grabs or Heavy stagger hits.
 *   4. Die-Split Lithography Wave: blueprint-traced ground beam punishing keep-away.
 *   5. Authentic Flaw (`micro_recovery`): ~0.56s marble floor-embed recovery on
 *      committed Overheads & Flips (punishing while embedded fires `embed_punished`!),
 *      stamina bankruptcy under layered AoEs, and Phase-2 thermal-budget recalibration.
 *   6. Run 2 / Run 5 ("Tape-Out Rev2 Gideon") / Run 9 / Acting CEO Nemesis builds
 *      with ZERO HP inflation (strictly tactical & moveset escalation!).
 */

const CLAMP = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function distXZ(ax, az, bx, bz) {
  return Math.hypot((bx || 0) - (ax || 0), (bz || 0) - (az || 0));
}

function nextRand(empState, ctx) {
  const rng = ctx?.rng;
  if (typeof rng === 'function') return rng();
  if (rng && typeof rng.next === 'function') return rng.next();
  if (rng && typeof rng.random === 'function') return rng.random();
  // Deterministic LCG fallback so even direct hook tests never call Math.random()
  const seed = (((empState?._gideonSeed ?? 0x60a91d0e) * 1664525 + 1013904223) >>> 0);
  if (empState) empState._gideonSeed = seed;
  return seed / 4294967296;
}

function emitHookEvent(ctx, type, payload = {}) {
  if (!ctx || !type) return;
  if (typeof ctx.emit === 'function') {
    // Canonical ai-brain.js signature: ctx.emit(type, payload)
    ctx.emit(type, payload);
  } else if (Array.isArray(ctx.events)) {
    ctx.events.push({ type, ...payload });
  }
}

function ensureCustomState(empState) {
  if (!empState.custom) empState.custom = {};
  if (!empState.customState) empState.customState = empState.custom;
  const s = empState.custom;
  if (s._gideonInit) return s;

  s._gideonInit = true;
  s.fakeHealActive = false;
  s.fakeHealTimer = 0;
  s.fakeHealDuration = 0.70;
  s.fakeHealCooldown = 2.2;
  s.fakeHealBaitsAttempted = 0;
  s.fakeHealBaitsSucceeded = 0;
  s.fakeHealBluffsCalled = 0;
  s.consecutiveFakeBaits = 0;
  s.postBaitFollowup = null;

  s.poiseTradeCooldown = 0;
  s.poiseTradeActive = false;
  s.bladeEmbedTimer = 0;
  s.blueprintLineTimer = 0;
  s.blueprintLineAngle = 0;
  s.p2RecalibrateTimer = 0;
  s.waferOverclocked = false;

  s.runNumber = 1;
  s.rev2Mode = false;
  s.actingCeoMode = false;
  s.observedTopBossMove = null;
  s.careerFavoriteBossMove = null;
  s.passivePressureTimer = 0;
  s.sawPhantomFrameGen = false;
  s.sawWaferDiscus = false;
  s.sawHalos = false;
  s.announcedKeepaway = false;
  s.announcedCareerCounter = false;
  s.embedPunishesTaken = 0;
  return s;
}

function syncVisualFlags(empState, s) {
  if (!empState.visualFlags) empState.visualFlags = {};
  const vf = empState.visualFlags;
  const inFakeHeal = empState.state === 'fake_heal' || s.fakeHealActive;

  // Canonical flags read by @65 visual-rig.js (notes/employee-ai-architecture.md v2 + visual-rig.js:2880)
  vf.fakeHealBait = inFakeHeal;
  vf.fakeHealFeint = inFakeHeal;
  vf.isActingCeo = s.actingCeoMode || Boolean(empState.isActingCeo);
  vf.actingCeo = vf.isActingCeo;
  vf.actingCeoAura = vf.isActingCeo;
  vf.hyperArmor = s.poiseTradeActive || Boolean(empState.hyperArmor);

  // Determine highest-priority bespoke visual state for @65
  if (inFakeHeal) {
    vf.customState = 'fake_heal_bait';
  } else if (s.poiseTradeActive) {
    vf.customState = 'poise_anchor';
  } else if (s.bladeEmbedTimer > 0) {
    vf.customState = 'wafer_floor_embed';
  } else if (s.blueprintLineTimer > 0) {
    vf.customState = 'blueprint_trace';
  } else if (s.p2RecalibrateTimer > 1.05) {
    vf.customState = 'p2_thermal_shock';
  } else {
    vf.customState = null;
  }

  // Detailed Gideon-specific sub-flags for extra visual polish
  vf.flaskCrooked = inFakeHeal;
  vf.flaskSteam = empState.state === 'heal' && !inFakeHeal;
  vf.swordTipFlare = inFakeHeal || s.poiseTradeActive || s.waferOverclocked;
  vf.bladeEmbedded = s.bladeEmbedTimer > 0;
  vf.embedSparks = s.bladeEmbedTimer > 0;
  vf.waferOverclocked = s.waferOverclocked;
  vf.rev2GoldCircuit = s.rev2Mode;
  vf.blueprintTraceActive = s.blueprintLineTimer > 0;
  vf.blueprintTraceAngle = s.blueprintLineAngle;
  vf.p2Recalibrating = s.p2RecalibrateTimer > 0;
}

/**
 * Gideon's Colossal 300mm Wafer Greatsword ("Tape-Out") Moveset.
 * Strictly calibrated to notes/soulslike-combat-spec.md (@6):
 *   - Light moves: 24-32 dmg, 8-12 poise, 14-16 stam, ~0.24-0.34s windup
 *   - Heavy/Jump/Special/Wave moves: 60-78 dmg, 24-30 poise, 26-28 stam, ~0.46-0.60s windup
 */
const BASE_ATTACKS = [
  {
    id: 'crouch_poke',
    name: 'Die-Edge Crouch Poke',
    kind: 'light',
    minRange: 0.0,
    maxRange: 4.1,
    range: 4.1,
    windup: 0.24,
    windupSec: 0.24,
    active: 0.13,
    activeSec: 0.13,
    recovery: 0.30,
    recoverySec: 0.30,
    damage: 28,
    poiseDamage: 10,
    staminaCost: 14,
    lungeSpeed: 5.8,
    hitArc: 0.95,
    hitRange: 4.3,
    cooldown: 0.60,
    cooldownSec: 0.60,
    isCombo: true,
    maxChain: 2,
    chainTo: ['wafer_sweep'],
    animState: 'attack_crouch_poke',
    animId: 'attack_crouch_poke',
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    projectile: null,
    deployable: null,
    vfxCue: { type: 'wafer_thrust_flash', color: '#22e58b', secondary: '#d4af37' },
    sfxCue: 'emp_swing_heavy',
  },
  {
    id: 'wafer_sweep',
    name: '300mm Wafer Cleave',
    kind: 'light',
    minRange: 0.0,
    maxRange: 4.4,
    range: 4.4,
    windup: 0.32,
    windupSec: 0.32,
    active: 0.15,
    activeSec: 0.15,
    recovery: 0.36,
    recoverySec: 0.36,
    damage: 32,
    poiseDamage: 12,
    staminaCost: 16,
    lungeSpeed: 3.4,
    hitArc: 2.15,
    hitRange: 4.5,
    cooldown: 0.85,
    cooldownSec: 0.85,
    isCombo: true,
    maxChain: 2,
    chainTo: ['wafer_backhand'],
    animState: 'attack_heavy_sweep',
    animId: 'attack_heavy_sweep',
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    projectile: null,
    deployable: null,
    vfxCue: { type: 'wafer_arc_slash', color: '#d4af37', secondary: '#10b981' },
    sfxCue: 'emp_swing_heavy',
  },
  {
    id: 'wafer_backhand',
    name: 'Lithography Backhand',
    kind: 'light',
    minRange: 0.0,
    maxRange: 4.2,
    range: 4.2,
    windup: 0.28,
    windupSec: 0.28,
    active: 0.14,
    activeSec: 0.14,
    recovery: 0.42,
    recoverySec: 0.42,
    damage: 30,
    poiseDamage: 11,
    staminaCost: 15,
    lungeSpeed: 3.0,
    hitArc: 2.0,
    hitRange: 4.3,
    cooldown: 1.15,
    cooldownSec: 1.15,
    isCombo: false,
    maxChain: 1,
    chainTo: [],
    animState: 'attack_backhand',
    animId: 'attack_backhand',
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    projectile: null,
    deployable: null,
    vfxCue: { type: 'wafer_arc_slash', color: '#10b981', secondary: '#d4af37' },
    sfxCue: 'emp_swing_heavy',
  },
  {
    id: 'tape_out_overhead',
    name: 'Tape-Out Heavy Overhead',
    kind: 'heavy',
    minRange: 1.2,
    maxRange: 4.7,
    range: 4.7,
    windup: 0.56,
    windupSec: 0.56,
    active: 0.16,
    activeSec: 0.16,
    recovery: 0.58, // Authentic micro_recovery punish window: 300mm wafer embeds in marble!
    recoverySec: 0.58,
    damage: 76,
    poiseDamage: 28,
    staminaCost: 26,
    lungeSpeed: 4.2,
    hitArc: 1.15,
    hitRange: 4.8,
    cooldown: 2.1,
    cooldownSec: 2.1,
    isCombo: false,
    maxChain: 1,
    chainTo: [],
    animState: 'attack_overhead_slam',
    animId: 'attack_overhead_slam',
    hyperArmor: true,
    hyperArmorStart: 0.22,
    hyperArmorEnd: 0.70,
    embedRecovery: 0.54,
    clearsHazards: false,
    tethersBoss: false,
    projectile: null,
    deployable: null,
    vfxCue: { type: 'wafer_floor_embed', color: '#d4af37', secondary: '#22e58b', radius: 2.2 },
    sfxCue: 'emp_wafer_greatsword',
  },
  {
    id: 'lion_wafer_flip',
    name: 'Revision Flip Slam',
    kind: 'lunge',
    minRange: 3.6,
    maxRange: 9.4,
    range: 9.4,
    windup: 0.48,
    windupSec: 0.48,
    active: 0.18,
    activeSec: 0.18,
    recovery: 0.56, // High-commitment jump-heavy floor embed if dodged or baited!
    recoverySec: 0.56,
    damage: 70,
    poiseDamage: 26,
    staminaCost: 28,
    lungeSpeed: 10.6,
    hitArc: 1.35,
    hitRange: 4.6,
    cooldown: 3.0,
    cooldownSec: 3.0,
    isCombo: false,
    maxChain: 1,
    chainTo: [],
    animState: 'attack_jump_flip_slam',
    animId: 'attack_jump_flip_slam',
    hyperArmor: true,
    hyperArmorStart: 0.16,
    hyperArmorEnd: 0.62,
    embedRecovery: 0.52,
    clearsHazards: false,
    tethersBoss: false,
    projectile: null,
    deployable: null,
    vfxCue: { type: 'wafer_flip_impact', color: '#22e58b', secondary: '#d4af37', radius: 2.6 },
    sfxCue: 'emp_wafer_greatsword',
  },
  {
    id: 'tape_out_lock',
    name: 'Bus-Bar Poise Trade',
    kind: 'special',
    minRange: 0.0,
    maxRange: 4.3,
    range: 4.3,
    windup: 0.38,
    windupSec: 0.38,
    active: 0.16,
    activeSec: 0.16,
    recovery: 0.46,
    recoverySec: 0.46,
    damage: 64,
    poiseDamage: 26,
    staminaCost: 26,
    lungeSpeed: 3.6,
    hitArc: 1.85,
    hitRange: 4.4,
    cooldown: 4.6,
    cooldownSec: 4.6,
    isCombo: false,
    maxChain: 1,
    chainTo: [],
    animState: 'attack_poise_uppercut',
    animId: 'attack_poise_uppercut',
    hyperArmor: true,
    hyperArmorStart: 0.06,
    hyperArmorEnd: 0.52,
    damageReductionDuringWindup: 0.35, // Trades cleanly vs light swipes; broken by grabs/heavy staggers!
    breakableByGrab: true,
    clearsHazards: false,
    tethersBoss: false,
    projectile: null,
    deployable: null,
    vfxCue: { type: 'busbar_poise_burst', color: '#d4af37', secondary: '#10b981' },
    sfxCue: 'emp_wafer_greatsword',
  },
  {
    id: 'die_split_wave',
    name: 'Die-Split Lithography Wave',
    kind: 'ranged',
    minRange: 5.8,
    maxRange: 16.5,
    range: 16.5,
    windup: 0.52,
    windupSec: 0.52,
    active: 0.16,
    activeSec: 0.16,
    recovery: 0.48,
    recoverySec: 0.48,
    damage: 60,
    poiseDamage: 24,
    staminaCost: 26,
    lungeSpeed: 2.2,
    hitArc: 0.85,
    hitRange: 5.0,
    cooldown: 3.2,
    cooldownSec: 3.2,
    isCombo: false,
    maxChain: 1,
    chainTo: [],
    animState: 'attack_ground_wave',
    animId: 'attack_ground_wave',
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    projectile: {
      kind: 'wafer_litho_wave',
      speed: 16.0,
      radius: 1.05,
      lifetime: 1.25,
      damage: 60,
      poiseDamage: 24,
      color: '#22e58b',
      secondaryColor: '#d4af37',
      homing: 0.0,
      groundHugging: true,
    },
    deployable: null,
    vfxCue: { type: 'blueprint_floor_wave', color: '#22e58b', secondary: '#d4af37', length: 15.0 },
    sfxCue: 'emp_wafer_greatsword',
  },
];

/**
 * Run 5+ ("Tape-Out Rev2 Gideon", per notes/replayability-spec.md):
 * Gains Charged Wafer-Cleave + Rev2 Dual-Die Cross Wave — ZERO HP inflation!
 */
const REV2_EXTRA_ATTACKS = [
  {
    id: 'charged_wafer_cleave',
    name: 'Rev2 Charged Wafer-Cleave',
    kind: 'heavy',
    minRange: 1.0,
    maxRange: 5.4,
    range: 5.4,
    windup: 0.60,
    windupSec: 0.60,
    active: 0.18,
    activeSec: 0.18,
    recovery: 0.56,
    recoverySec: 0.56,
    damage: 78,
    poiseDamage: 30,
    staminaCost: 28,
    lungeSpeed: 5.2,
    hitArc: 2.45,
    hitRange: 5.4,
    cooldown: 4.0,
    cooldownSec: 4.0,
    isCombo: false,
    maxChain: 1,
    chainTo: [],
    animState: 'attack_charged_cleave',
    animId: 'attack_charged_cleave',
    hyperArmor: true,
    hyperArmorStart: 0.24,
    hyperArmorEnd: 0.74,
    embedRecovery: 0.48,
    clearsHazards: false,
    tethersBoss: false,
    projectile: {
      kind: 'wafer_arc_crescent',
      speed: 14.5,
      radius: 1.25,
      lifetime: 0.75,
      damage: 62,
      poiseDamage: 24,
      color: '#d4af37',
      secondaryColor: '#22e58b',
      homing: 0.0,
      groundHugging: true,
    },
    deployable: null,
    vfxCue: { type: 'charged_wafer_arc', color: '#d4af37', secondary: '#22e58b', radius: 5.4 },
    sfxCue: 'emp_wafer_greatsword',
  },
  {
    id: 'twin_litho_cross',
    name: 'Rev2 Dual-Die Cross Wave',
    kind: 'ranged',
    minRange: 5.4,
    maxRange: 17.0,
    range: 17.0,
    windup: 0.54,
    windupSec: 0.54,
    active: 0.20,
    activeSec: 0.20,
    recovery: 0.52,
    recoverySec: 0.52,
    damage: 62,
    poiseDamage: 24,
    staminaCost: 28,
    lungeSpeed: 2.8,
    hitArc: 1.1,
    hitRange: 5.0,
    cooldown: 4.4,
    cooldownSec: 4.4,
    isCombo: false,
    maxChain: 1,
    chainTo: [],
    animState: 'attack_ground_wave_double',
    animId: 'attack_ground_wave_double',
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    projectile: {
      kind: 'wafer_litho_cross',
      speed: 16.4,
      radius: 1.15,
      lifetime: 1.35,
      damage: 62,
      poiseDamage: 24,
      color: '#d4af37',
      secondaryColor: '#22e58b',
      homing: 0.06,
      spreadAngles: [-0.19, 0.19],
      groundHugging: true,
    },
    deployable: null,
    vfxCue: { type: 'blueprint_cross_wave', color: '#d4af37', secondary: '#22e58b', length: 16.0 },
    sfxCue: 'emp_wafer_greatsword',
  },
];

export const employeeDef = {
  // === IDENTITY & ROSTER (dual-compatible with @51 & @11) ===
  id: 'emp-09-gideon',
  shortId: 'emp-09',
  voiceId: 'emp_09',
  index: 9,
  order: 9,
  isSecret: false,
  secretTrigger: null,
  name: 'Gideon',
  fullName: 'Gideon Shaw',
  role: 'Distinguished Architect',
  title: 'Distinguished Architect',
  department: 'Core Silicon Architecture',
  tenure: '12 yrs',
  tenureMonths: 144,
  badgeNumber: '#01104',
  tier: 'late',
  voiceActor: 'bill',
  expectedFlaw: 'micro_recovery',
  forcesPhase2: false,
  targetPhase2Rate: 0.90,

  // Flat top-level mirrors for src/contracts/employee.js (@11)
  maxHp: 420,
  maxStamina: 100,
  moveSpeed: 6.0,
  sprintSpeed: 8.5,
  flasks: 4,
  stanceBreakCritDamage: 185,

  // === STATS (exact @6 notes/soulslike-combat-spec.md numbers!) ===
  stats: {
    maxHp: 420,
    maxStamina: 100,
    staminaRegen: 36,
    staminaRegenDelay: 0.50,
    exhaustedDuration: 1.35,
    poise: 62,
    moveSpeed: 6.0,
    sprintSpeed: 8.5,
    sprintStaminaPerSec: 18,
    radius: 0.56,
    flasks: 4,
    flaskHealFraction: 0.45,    // +45% maxHp (+189 HP) at 0.85s
    flaskHealAmount: 189,
    flaskDuration: 1.70,        // Exact 1.70s Espresso Flask duration
    flaskHealAt: 0.50,          // Exact 0.85s (51f) tick; hit <0.85s CANCELS heal!
  },

  // === DEFENSE (Research-aligned Medium Roll per @8 & @51) ===
  defense: {
    rollClass: 'medium',        // 0.02..0.37s i-frames (0.35s), 0.27s recovery, 10.6 m/s
    rollSpeed: 10.6,
    rollDuration: 0.64,
    rollIFramesStart: 0.02,
    rollIFramesEnd: 0.37,
    rollRecovery: 0.27,
    rollStaminaCost: 22,
    canBlock: true,
    blockDamageMult: 0.35,
    blockStaminaMult: 0.72,
    blockRangedChargesCapacitor: false,
    guardBreakDuration: 1.60,
    guardBreakDamageMult: 1.50,
    canParry: false,            // Darius owns parry; Gideon owns Fake-Heal Baits & Poise Trades!
    parryWindup: 0.11,
    parryActive: 0.18,
    parryRecovery: 0.44,
    parryStaminaCost: 18,
    canBlink: false,
    blinkDistance: 0,
    blinkStaminaCost: 0,
    blinkCooldown: 0,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (ZERO INPUT READING!) ===
  ai: {
    // @51 v2 canonical fields
    reactionDelayMs: 160,       // Exact @6 spec: 160ms (>= 140ms strict fairness floor)
    reactionJitterMs: 25,
    timingErrorStd: 0.055,
    naiveWindupGuess: 0.52,
    delayReadSkill: 0.80,
    backRollBias: 0.12,         // Rolls THROUGH swings toward Boss's blind flank!
    strafeDodgeSkill: 0.68,     // Walks around narrow swings for 0 stamina!
    staminaReserve: 0.30,       // Exact @6 spec: 30% stamina reserve
    panicRollChance: 0.06,      // Veteran discipline; cracks only when stamina-bankrupted
    greedFactor: 0.12,          // Exact punish discipline
    maxPunishHits: 2,
    preferredRange: 4.6,        // Active Edge of 300mm Wafer Greatsword
    activeEdgeRange: 6.4,
    healThreshold: 0.44,
    healSafeDist: 9.2,
    healDiscipline: 0.90,       // Never chugs openly in neutral; waits for recovery or baits!
    fakeHealChance: 0.48,       // Signature Fake-Heal Bait!
    blockTendency: 0.12,        // Rare flat-blade emergency guard only
    parryTendency: 0.0,
    grabBaitTendency: 0.0,
    oneTrickBias: 0.0,
    callLearnWeight: 0.90,      // Exact @6 spec: 0.90 WorkLink learning!
    oodSensitivity: 0.18,
    openingObserveSec: 1.8,     // Composed veteran read before closing with lethal precision
    phase2ShockSec: 1.35,       // Brief architectural awe on first Phase 2 sight
    aggression: 0.78,
    flankBias: 0.68,
    bowAtStart: false,

    // Compatibility aliases for @11 src/contracts/employee.js & v1 consumers
    skillTier: 9,
    perceptionDelay: 0.16,
    reactionDelaySec: 0.16,
    dodgeAccuracy: 0.88,
    delayVulnerability: 0.22,
    panicRollTendency: 0.06,
    greedTendency: 0.12,
    parrySkill: 0.0,
    learningWeight: 0.90,
    learningRate: 0.90,
    feintSusceptibility: 0.34,
    staminaReserveRatio: 0.30,
    phase2ShockDuration: 1.35,
    antiPassiveRate: 1.35,
    primaryFlaw: 'micro_recovery',
  },

  // === EMPLOYEE HERO MOVESET (dual: `attacks` for @51, `moves` for @11) ===
  attacks: BASE_ATTACKS,
  moves: BASE_ATTACKS,

  // === RUN 2+ / RUN 5+ / RUN 9+ ESCALATIONS (STRICTLY ZERO HP BLOAT!) ===
  // Per @4 audit & user prompt: difficulty climbs via tactics, movesets & WorkLink intel, NEVER more HP!
  runOverrides: {
    2: {
      buildName: 'Post-Mortem VOD Review',
      note: 'Reviewed Run 1 WorkLink footage — sharper crouch-poke spacing, faster WorkLink recall, and higher Fake-Heal discipline.',
      aiPatch: {
        reactionDelayMs: 155,
        reactionDelaySec: 0.155,
        perceptionDelay: 0.155,
        timingErrorStd: 0.05,
        callLearnWeight: 0.94,
        learningWeight: 0.94,
        fakeHealChance: 0.52,
      },
      statsPatch: {},
      extraAttacks: [],
    },
    5: {
      buildName: 'Tape-Out Rev2 Gideon',
      note: 'Board Emergency Session — unlocks Rev2 Charged Wafer-Cleave & Dual-Die Cross Wave, sharper delay reads, and tighter Fake-Heal cancels.',
      aiPatch: {
        reactionDelayMs: 150,
        reactionDelaySec: 0.15,
        perceptionDelay: 0.15,
        timingErrorStd: 0.045,
        delayReadSkill: 0.86,
        strafeDodgeSkill: 0.76,
        fakeHealChance: 0.58,
        aggression: 0.74,
      },
      statsPatch: {}, // ZERO maxHp inflation!
      extraAttacks: REV2_EXTRA_ATTACKS,
      addAttacks: REV2_EXTRA_ATTACKS,
      customFlags: { rev2Mode: true },
    },
    9: {
      buildName: 'Hostile Board Architecture',
      note: 'Hostile Board Takeover — inspects career attack history, max WorkLink intel, and double-layered Fake-Heal & anti-keepaway pressure.',
      aiPatch: {
        reactionDelayMs: 145,
        reactionDelaySec: 0.145,
        perceptionDelay: 0.145,
        timingErrorStd: 0.04,
        delayReadSkill: 0.90,
        strafeDodgeSkill: 0.82,
        callLearnWeight: 0.98,
        learningWeight: 0.98,
        fakeHealChance: 0.62,
        antiPassiveRate: 1.50,
      },
      statsPatch: {}, // ZERO maxHp inflation!
      extraAttacks: REV2_EXTRA_ATTACKS,
      addAttacks: REV2_EXTRA_ATTACKS,
      customFlags: { rev2Mode: true, boardCounterIntel: true },
    },
  },

  // === VISUAL SPEC (1:1 match with @65 notes/employee-appearance-bible.md & @11) ===
  visual: {
    archetype: 'distinguished_architect',
    height: 1.81,
    heightScale: 1.03,
    build: 'tall',
    palette: {
      primary: '#2c3038',    // Tailored charcoal architect cardigan
      secondary: '#4e5968',  // Slate button-down shirt
      accent: '#d4af37',     // Gold silicon-wafer lapel pin & copper traces
      emissive: '#22e58b',   // Photolithography emerald edge
      skin: '#c99778',
      hair: '#8f959e',       // Neat silver-streaked grey hair & trimmed beard
    },
    // @11 visual contract mirrors
    outfitStyle: 'architect_cardigan_slacks',
    primaryColor: '#2c3038',
    accentColor: '#d4af37',
    hairColor: '#8f959e',
    weaponType: 'greatsword',
    offhandType: 'none',

    // @65 visual-rig fields
    outfit: 'architect_cardigan_slacks',
    headgear: 'glasses',
    glassesStyle: 'wire_drafting_glasses',
    lanyard: 'braided_titanium_12yr',
    badgeLabel: '12 YR // ARCH',
    weaponModel: 'wafer_greatsword',
    weaponName: 'Tape-Out (300mm Wafer Greatsword)',
    offhandModel: 'none',
    flaskModel: 'brushed_steel_thermos',
    tells: {
      realHeal: 'two_hand_thermos_steady_emerald_steam',
      fakeHealBait: 'crooked_one_hand_flask_no_steam_sword_tip_flare',
      poiseTrade: 'golden_busbar_shoulder_shimmer',
      floorEmbed: 'wafer_blade_stuck_in_marble_sparks',
      dieSplitWave: 'floor_emerald_blueprint_grid_trace',
    },
    customStates: [
      'fake_heal_bait',
      'poise_anchor',
      'wafer_floor_embed',
      'blueprint_trace',
      'p2_thermal_shock',
    ],
  },

  // === VOICE / WORKLINK DIALOGUE / CHAIR TAKEOVER ===
  // 1:1 synced with src/data/dialogue.js (@78) & voice-emp-manifest.js (@91, voice: bill)!
  dialogue: {
    // @11 contract flat strings (matched verbatim to voiced audio cues!)
    entrance: 'Twelve years designing silicon from bare sand. Your leather jacket does not intimidate a foundry veteran.',
    combatBarks: [
      'Yield loss is unacceptable. Hold still.',
      'Thought I was drinking? Oldest trick in the book, Jett.',
      'Built to thermal spec.',
      'Three interpolated swings and one real one. I told marketing that was dishonest.',
    ],
    phase2Reaction: 'Exposed copper busbars on an executive suit. Show-off.',
    healLine: 'Step back. Recalibrating.',
    defeatBossLine: 'Alright, listen up. We are going back to fundamentals. Engineering runs the schedule, marketing stops multiplying frame counts by four, and everyone keep your badges. Back to work Monday.',
    eliminatedLine: 'Clean die cut... Maren is next, Jett.',
    learningCallout: 'He punishes panic heals on sight. Bait the laser first, then punish his recovery.',
    voiceActor: 'bill',

    // @51 / @78 rich arrays
    elevatorIntro: [
      'Twelve years designing silicon from bare sand. Your leather jacket does not intimidate a foundry veteran.',
      'I designed the silicon inside that chair. Let us run a post-mortem.',
    ],
    actingCeoIntro: [
      'I kept the chair warm, Jett. Now let us review your exit package.',
    ],
    callReaction: [
      'Note for the architecture doc: his windup is theatrical, not fast.',
      'Stop rolling backwards. You are giving him free floor coverage.',
    ],
    worklinkLearnLines: {
      spam: [
        'Observed pattern: {attackName} repeated. Adjusting step vector.',
        'Three consecutive {attackName}s. Poor throughput, Jett.',
      ],
      delay: [
        'Watch the hold cadence on {attackName}. Wait for the shoulder drop.',
      ],
      grab: [
        'He is fishing for the Pink-Slip Grab. Do not anchor in front of him.',
      ],
      healPunish: [
        'He punishes panic heals on sight. Bait the laser first, then punish his recovery.',
      ],
      feinted: [
        'Early release. Noted. Updating timing table.',
        'Hmph. You actually varied the clock cycle.',
      ],
      ood: [
        'Undocumented silicon revision. Recalibrating.',
      ],
    },
    fakeHealBaitSuccess: [
      'Thought I was drinking? Oldest trick in the book, Jett.',
      'Read the spec, Jett. That thermos was empty.',
      'Predictable branch prediction.',
    ],
    fakeHealBluffCalled: [
      'You did not bite. Good patience.',
      'Fine. Credit where due — you held the line.',
    ],
    poiseTradeBark: [
      'Yield loss is unacceptable. Hold still.',
      'Built to thermal spec.',
    ],
    embedPunishBark: [
      'Bad thermal clearance...',
      'Caught the wafer drag. Clean read.',
    ],
    phantomFrameBark: 'Three interpolated swings and one real one. I told marketing that was dishonest.',
    phase2Shock: [
      'Exposed copper busbars on an executive suit. Show-off.',
      'Six liquid-cooled radiator wings. That was not in the V9 thermal budget.',
    ],
    exhaustedBark: [
      'Thermal ceiling... give me a beat.',
      'Clock speed... dropping...',
    ],
    healBark: [
      'Step back. Recalibrating.',
      'Brief maintenance window.',
    ],
    defeated: [
      'Clean die cut... Maren is next, Jett.',
      'Architecture holds... even when the founder does not...',
    ],
    chairTakeover: [
      'Alright, listen up. We are going back to fundamentals. Engineering runs the schedule, marketing stops multiplying frame counts by four, and everyone keep your badges. Back to work Monday.',
    ],
  },

  // === PURE-SIM SIGNATURE HOOKS (Deterministic, Zero Three.js / DOM) ===
  hooks: {
    /**
     * Initialize Gideon's per-fight state, apply Run 5+ Rev2 / Run 9 / Acting CEO
     * tactical bonuses (ZERO HP bloat!), and read prior WorkLink call observations.
     */
    onInit(empState, ctx = {}) {
      const s = ensureCustomState(empState);
      const runNum = ctx.runNumber ?? ctx.runCount ?? empState.runNumber ?? 1;
      s.runNumber = runNum;
      s.rev2Mode = runNum >= 5 || Boolean(empState.customFlags?.rev2Mode);
      s.actingCeoMode = Boolean(ctx.isActingCeo || empState.isActingCeo);
      s.waferOverclocked = s.rev2Mode;
      // Note: roster/index.js buildEmployeeVariant already applies Acting CEO +1 flask & +0.10 aggression (ZERO HP bloat).

      // Inspect WorkLink memory from earlier employees to log Boss's most repeated P1 move
      const wl = ctx.worklink || ctx.worklinkMemory || ctx.callMemory;
      if (wl && typeof wl.getSnapshot === 'function') {
        const snap = wl.getSnapshot();
        if (snap?.trackedMoves?.length > 0 && snap.trackedMoves[0].seen >= 2) {
          s.observedTopBossMove = snap.trackedMoves[0].id;
        }
      }
      if (ctx.careerFavoriteAttackId && runNum >= 9) {
        s.careerFavoriteBossMove = ctx.careerFavoriteAttackId;
      }

      syncVisualFlags(empState, s);
    },

    /**
     * Per-60Hz tick maintenance: cooldowns, marble floor-embed window,
     * blueprint grid trace angle, Fake-Heal Bait state tracking, and keep-away pressure.
     */
    onUpdate(empState, worldView, dt, ctx = {}) {
      const s = ensureCustomState(empState);
      if (s.fakeHealCooldown > 0) s.fakeHealCooldown = Math.max(0, s.fakeHealCooldown - dt);
      if (s.poiseTradeCooldown > 0) s.poiseTradeCooldown = Math.max(0, s.poiseTradeCooldown - dt);
      if (s.bladeEmbedTimer > 0) s.bladeEmbedTimer = Math.max(0, s.bladeEmbedTimer - dt);
      if (s.p2RecalibrateTimer > 0) s.p2RecalibrateTimer = Math.max(0, s.p2RecalibrateTimer - dt);
      if (s.blueprintLineTimer > 0) s.blueprintLineTimer = Math.max(0, s.blueprintLineTimer - dt);

      const boss = worldView?.boss;
      const dist = boss ? distXZ(empState.x, empState.z, boss.x, boss.z) : 99;

      // Sync fakeHealActive cleanly with ai-brain's real 'fake_heal' state
      const inFakeHeal = empState.state === 'fake_heal';
      if (inFakeHeal && !s.fakeHealActive) {
        s.fakeHealActive = true;
        s.fakeHealTimer = 0;
        s.fakeHealBaitsAttempted += 1;
      } else if (inFakeHeal) {
        s.fakeHealTimer += dt;
      } else if (s.fakeHealActive && !inFakeHeal) {
        // Exited fake_heal (either rolled out on boss bite, timed out, or got hit)
        s.fakeHealActive = false;
        s.fakeHealTimer = 0;
        if (s.fakeHealCooldown < 5.5) s.fakeHealCooldown = 6.5;
      }

      // Track active attack signature states (floor-embed recovery, poise trade, blueprint trace)
      const atk = empState.activeAttack;
      if (empState.state === 'attack' && atk) {
        const atkId = atk.id || atk.attackId;
        const elapsed = empState.moveElapsed ?? atk.elapsed ?? empState.animTime ?? 0;

        if (atkId === 'tape_out_overhead' || atkId === 'lion_wafer_flip' || atkId === 'charged_wafer_cleave') {
          const activeEnd = (atk.windup ?? 0.50) + (atk.active ?? 0.16);
          if (elapsed >= activeEnd) {
            s.bladeEmbedTimer = Math.max(s.bladeEmbedTimer, 0.14);
          }
        }

        if (atkId === 'tape_out_lock') {
          const windup = atk.windup ?? 0.38;
          s.poiseTradeActive = elapsed >= 0.06 && elapsed <= windup + 0.14;
        } else {
          s.poiseTradeActive = false;
        }

        if (atkId === 'die_split_wave' || atkId === 'twin_litho_cross') {
          if (elapsed < (atk.windup ?? 0.52) && boss) {
            s.blueprintLineAngle = Math.atan2(boss.x - empState.x, boss.z - empState.z);
            s.blueprintLineTimer = 0.24;
          }
        }
      } else {
        s.poiseTradeActive = false;
      }

      // Track passive keep-away boss stalling
      if (boss && ((boss.passiveTimer ?? empState.passiveBossTimer ?? 0) > 1.5 || (dist > 8.5 && !boss.activeAttack))) {
        s.passivePressureTimer += dt;
      } else {
        s.passivePressureTimer = Math.max(0, s.passivePressureTimer - dt * 1.5);
      }

      if (boss && boss.phase === 2 && !s.waferOverclocked) {
        s.waferOverclocked = true;
      }

      syncVisualFlags(empState, s);
    },

    /**
     * Spawn Run 5+ Rev2 Dual-Die Cross Wave's twin angled side lithography wave
     * cleanly alongside ai-brain's primary projectile!
     */
    onAttackActive(empState, atk, worldView, ctx = {}) {
      if (!atk) return;
      const s = ensureCustomState(empState);
      if (atk.id === 'twin_litho_cross') {
        const yaw = empState.yaw || 0;
        const speed = atk.projectile?.speed || 16.4;
        for (const offset of [-0.22, 0.22]) {
          const a = yaw + offset;
          emitHookEvent(ctx, 'world:projectile:spawn', {
            id: `${employeeDef.id}_rev2_cross_${Math.round((ctx.time || 0) * 100)}_${offset > 0 ? 'R' : 'L'}`,
            kind: 'wafer_litho_cross',
            owner: 'employee',
            pos: { x: empState.x + Math.sin(a) * 0.9, y: 0.35, z: empState.z + Math.cos(a) * 0.9 },
            vel: { x: Math.sin(a) * speed, y: 0, z: Math.cos(a) * speed },
            radius: 0.95,
            damage: 44,
            poiseDamage: 18,
            lifetime: 1.25,
            color: '#d4af37',
          });
        }
      }
      if (atk.id === 'tape_out_overhead' || atk.id === 'lion_wafer_flip' || atk.id === 'charged_wafer_cleave') {
        s.bladeEmbedTimer = 0.48;
      }
      syncVisualFlags(empState, s);
    },

    /**
     * Gideon's veteran decision layer (runs in neutral/strafe states inside ai-brain.js):
     *   1. Queued post-Fake-Heal-Bait punish immediately after diagonal roll finishes!
     *   2. Selective Bus-Bar Poise Trade (`tape_out_lock`) vs non-grab close light/medium windups
     *      (ONLY after 160ms human perception delay — zero input reading!).
     *   3. Initiate Signature Fake-Heal Bait at mid-long range (6.0-12.8m) when hurt & flasks > 0.
     *   4. Shut down keep-away cheese with Die-Split Lithography Wave / Revision Flip.
     *   5. Exact recovery punishes (zero greed — matches recovery length to move weight!).
     */
    evaluateCustomAction(empState, worldView, ctx = {}) {
      const s = ensureCustomState(empState);
      const boss = worldView?.boss;
      if (!boss) return null;

      if (
        empState.isExhausted ||
        empState.isGuardBroken ||
        empState.isGrabbed ||
        empState.state === 'staggered' ||
        empState.state === 'dead' ||
        empState.state === 'phase2_shock'
      ) {
        return null;
      }

      const dist = distXZ(empState.x, empState.z, boss.x, boss.z);
      const hpRatio = empState.hp / Math.max(1, empState.maxHp);
      const stamRatio = empState.stamina / Math.max(1, empState.maxStamina);
      const reactionSec = (empState.ai?.reactionDelayMs ?? 160) / 1000;

      // 1. Execute queued post-Fake-Heal-Bait punish once roll finishes!
      if (s.postBaitFollowup && empState.state !== 'roll' && empState.state !== 'fake_heal') {
        const chosenId = s.postBaitFollowup;
        s.postBaitFollowup = null;
        if (dist <= 9.2 && empState.stamina >= 22) {
          const attackId = dist <= 4.3 ? (s.rev2Mode && nextRand(empState, ctx) < 0.45 ? 'charged_wafer_cleave' : 'crouch_poke') : chosenId;
          return {
            type: 'attack',
            attackId,
            reason: 'fake_heal_bait_punish',
          };
        }
      }

      // 2. Selective Bus-Bar Poise Trade vs close non-grab light/medium Boss startup (strictly >=160ms!)
      const bossAtk = boss.activeAttack;
      if (
        bossAtk &&
        (bossAtk.elapsed ?? 0) >= reactionSec &&
        !bossAtk.isGrab &&
        !bossAtk.isUnblockable &&
        bossAtk.category !== 'ultimate' &&
        bossAtk.category !== 'ranged' &&
        dist <= 4.1 &&
        hpRatio >= 0.58 &&
        empState.stamina >= 48 && // Keeps >=22 stamina (1 emergency roll!) after 26-stam Poise Trade!
        s.poiseTradeCooldown <= 0 &&
        s.p2RecalibrateTimer <= 0 &&
        (empState.moveCooldowns?.tape_out_lock ?? 0) <= 0
      ) {
        if (nextRand(empState, ctx) < 0.08) {
          s.poiseTradeCooldown = 6.5;
          s.poiseTradeActive = true;
          const barks = employeeDef.dialogue.poiseTradeBark;
          const line = barks[Math.floor(nextRand(empState, ctx) * barks.length) % barks.length];
          emitHookEvent(ctx, 'employee_callout', {
            channel: 'combat',
            voiceCueId: 'emp_09_combat_1',
            text: line,
          });
          return {
            type: 'attack',
            attackId: 'tape_out_lock',
            reason: 'busbar_poise_trade',
          };
        }
      }

      // 3. Initiate Signature FAKE-HEAL BAIT at mid-to-long range!
      const wl = ctx.worklink || worldView.worklinkMemory;
      const habitMods = wl && typeof wl.getHabitModifiers === 'function'
        ? wl.getHabitModifiers(empState.ai?.callLearnWeight ?? 0.90)
        : null;
      const healDisciplineBoost = habitMods?.healDisciplineBoost ?? 0;

      const baitChance = CLAMP(
        (empState.ai?.fakeHealChance ?? employeeDef.ai.fakeHealChance) +
          (healDisciplineBoost > 0.12 ? 0.16 : 0) -
          s.consecutiveFakeBaits * 0.22,
        0.14,
        0.78
      );

      if (
        hpRatio < 0.85 &&
        hpRatio > 0.16 &&
        (empState.flasks ?? 0) > 0 &&
        dist >= 3.6 &&
        dist <= 13.5 &&
        !boss.activeAttack &&
        (!boss.isRecovering || (boss.recoveryRemaining ?? 0) <= 0.25) &&
        stamRatio >= 0.36 &&
        s.fakeHealCooldown <= 0 &&
        s.p2RecalibrateTimer <= 0
      ) {
        if (nextRand(empState, ctx) < baitChance * 0.16) {
          s.fakeHealActive = true;
          s.fakeHealTimer = 0;
          s.fakeHealBaitsAttempted += 1;
          syncVisualFlags(empState, s);

          emitHookEvent(ctx, 'emp:heal:start', {
            isFakeBait: true,
            flasksLeft: empState.flasks,
            pos: { x: empState.x, z: empState.z },
          });
          return {
            type: 'fake_heal',
            reason: 'gideon_fake_heal_bait',
          };
        }
      }

      // 4. Anti-Keep-Away Punish: shut down passive stalling & whiff-punish camping!
      const bossStalling = (boss.passiveTimer ?? empState.passiveBossTimer ?? 0) >= 1.2;
      if ((s.passivePressureTimer >= 0.75 || bossStalling) && !boss.activeAttack && empState.stamina >= 48) {
        if (dist >= 5.8 && dist <= 16.5) {
          s.passivePressureTimer = 0;
          if (!s.announcedKeepaway) {
            s.announcedKeepaway = true;
            emitHookEvent(ctx, 'employee_callout', {
              channel: 'worklink',
              voiceCueId: 'emp_09_react_keepaway',
              text: "Don't let him kite from across the marble—pressure the casters.",
            });
          }
          if (dist <= 8.6 && empState.stamina >= 50 && (empState.moveCooldowns?.lion_wafer_flip ?? 0) <= 0 && nextRand(empState, ctx) < 0.38) {
            return {
              type: 'attack',
              attackId: 'lion_wafer_flip',
              reason: 'anti_keepaway_gapclose',
            };
          }
          const useRev2Cross = s.rev2Mode && (empState.moveCooldowns?.twin_litho_cross ?? 0) <= 0 && nextRand(empState, ctx) < 0.60;
          const waveId = useRev2Cross ? 'twin_litho_cross' : 'die_split_wave';
          if ((empState.moveCooldowns?.[waveId] ?? 0) <= 0) {
            return {
              type: 'attack',
              attackId: waveId,
              reason: 'anti_keepaway_wave',
            };
          }
        }
      }

      // 5. Exact Recovery Punish (true 500-hr spacing discipline: NEVER swings into closing recovery!)
      if (boss.isRecovering && (boss.recoveryRemaining ?? 0) >= 0.50 && empState.stamina >= 42) {
        if (dist <= 4.6) {
          if (boss.recoveryRemaining >= 0.85 && hpRatio > 0.32 && empState.stamina >= 52 && nextRand(empState, ctx) < 0.62) {
            const useRev2Cleave = s.rev2Mode && (empState.moveCooldowns?.charged_wafer_cleave ?? 0) <= 0 && nextRand(empState, ctx) < 0.50;
            const heavyId = useRev2Cleave ? 'charged_wafer_cleave' : 'tape_out_overhead';
            if ((empState.moveCooldowns?.[heavyId] ?? 0) <= 0) {
              return {
                type: 'attack',
                attackId: heavyId,
                reason: 'heavy_recovery_punish',
              };
            }
          }
          if ((empState.moveCooldowns?.crouch_poke ?? 0) <= 0) {
            return {
              type: 'attack',
              attackId: nextRand(empState, ctx) < 0.68 ? 'crouch_poke' : 'wafer_sweep',
              reason: 'disciplined_recovery_punish',
            };
          }
        }
        if (dist <= 9.2 && boss.recoveryRemaining >= 0.72 && empState.stamina >= 52 && (empState.moveCooldowns?.lion_wafer_flip ?? 0) <= 0) {
          return {
            type: 'attack',
            attackId: 'lion_wafer_flip',
            reason: 'ranged_recovery_punish',
          };
        }
      }

      return null;
    },

    /**
     * Fair Telegraph Cue Hook (v2 canonical `onBossCue`, called ONLY after 160ms perception delay!).
     * - When Boss bites Gideon's active Fake-Heal Bait, arms post-roll Crouch-Poke / Revision Flip
     *   punish + plays his signature voiced line ("Thought I was drinking? Oldest trick in the book, Jett.")!
     * - Fires bespoke silicon-architect callout on 4x Phantom-Frame Gen & Run 9 career favorites!
     */
    onBossCue(empState, cue, worklink, ctx = {}) {
      const s = ensureCustomState(empState);
      if (!cue) return null;

      // Special bespoke voiced reactions to iconic Boss silicon attacks (synced 1:1 to @91 voice-emp-manifest.js!)
      const atkId = String(cue.attackId || cue.id || '');
      if (!s.sawWaferDiscus && atkId.includes('wafer') && (atkId.includes('discus') || atkId.includes('03'))) {
        s.sawWaferDiscus = true;
        emitHookEvent(ctx, 'employee_callout', {
          channel: 'worklink',
          voiceCueId: 'emp_09_react_wafer_discus',
          text: 'Did he just throw a 300mm production wafer like a boomerang?!',
        });
      }
      if (!s.sawHalos && (atkId.includes('halo') || atkId.includes('sawblade') || atkId.includes('08'))) {
        s.sawHalos = true;
        emitHookEvent(ctx, 'employee_callout', {
          channel: 'worklink',
          voiceCueId: 'emp_09_react_halos',
          text: 'Spinning silicon sawblades orbiting the CEO. Who signed off on that?',
        });
      }
      if (!s.sawPhantomFrameGen && (atkId.includes('frame-gen') || atkId.includes('frame_gen') || atkId.includes('phantom'))) {
        s.sawPhantomFrameGen = true;
        emitHookEvent(ctx, 'employee_callout', {
          channel: 'worklink',
          text: employeeDef.dialogue.phantomFrameBark,
        });
      }

      // Run 9 Hostile Board career counter callout (voiced emp_09_run9_override!)
      if (s.runNumber >= 9 && s.careerFavoriteBossMove && atkId === s.careerFavoriteBossMove && !s.announcedCareerCounter) {
        s.announcedCareerCounter = true;
        emitHookEvent(ctx, 'employee_callout', {
          channel: 'worklink',
          voiceCueId: 'emp_09_run9_override',
          text: 'Founder root access activated. Maren and I are pulling the safety limiters.',
        });
      }

      // FAKE-HEAL BAIT PAYOFF! Boss attacked while Gideon was holding his crooked thermos!
      // Alternates between his 2 real generated Fake-Heal voice cues (emp_09_fake_heal & emp_09_combat_2)!
      if (empState.state === 'fake_heal' || s.fakeHealActive) {
        const bossPos = cue.origin || { x: 0, z: 0 };
        const dist = distXZ(empState.x, empState.z, bossPos.x, bossPos.z);
        s.fakeHealActive = false;
        s.fakeHealTimer = 0;
        s.fakeHealCooldown = 7.2;
        s.fakeHealBaitsSucceeded += 1;
        s.consecutiveFakeBaits = 0;
        s.postBaitFollowup = dist <= 5.4 ? 'crouch_poke' : 'lion_wafer_flip';

        const useAltVoice = s.fakeHealBaitsSucceeded % 2 === 1;
        const voiceCueId = useAltVoice ? 'emp_09_fake_heal' : 'emp_09_combat_2';
        const line = useAltVoice
          ? 'Read the spec, Jett. That thermos was empty.'
          : 'Thought I was drinking? Oldest trick in the book, Jett.';
        emitHookEvent(ctx, 'employee:state', {
          subtype: 'fake_heal_bait',
          x: empState.x,
          z: empState.z,
          detail: {
            phase: 'triggered',
            isFakeBait: true,
            bossAttackId: atkId,
            voiceCueId,
            line,
          },
        });
        emitHookEvent(ctx, 'employee_callout', {
          channel: 'combat',
          voiceCueId,
          text: line,
        });
        syncVisualFlags(empState, s);
        return null;
      }

      return null;
    },

    /**
     * Damage-taken hook (v2 canonical `onTakeDamage`):
     * - Catching Gideon during Fake-Heal Bait sets hitInfo.wasFakeHealPunish=true and emits
     *   `combat:fake_heal_punished` + `worklink:feinted` ('bluff_called')!
     * - Catching Gideon during marble floor-embed recovery emits `embed_punished`!
     * - Hitting Bus-Bar Poise Trade with a Grab or Heavy stagger shatters his poise anchor!
     */
    onTakeDamage(empState, hitInfo = {}, ctx = {}) {
      const s = ensureCustomState(empState);

      if (s.fakeHealActive || empState.state === 'fake_heal') {
        s.fakeHealActive = false;
        s.fakeHealTimer = 0;
        s.fakeHealCooldown = 9.0;
        s.fakeHealBluffsCalled += 1;
        s.consecutiveFakeBaits = 0;
        s.postBaitFollowup = null;
        empState.stamina = Math.max(0, (empState.stamina ?? 0) - 22);

        const lines = employeeDef.dialogue.fakeHealBluffCalled;
        const line = lines[(s.fakeHealBluffsCalled - 1) % lines.length];

        if (hitInfo && typeof hitInfo === 'object') {
          hitInfo.wasFakeHealPunish = true;
        }

        // Exact event contract for @10/@17 achievement 'fake_heal_bluff_called'
        emitHookEvent(ctx, 'combat:fake_heal_punished', {
          achievementId: 'fake_heal_bluff_called',
          wasFakeHealPunish: true,
          bossAttackId: hitInfo.attackId || null,
          bonusDamageMult: 1.25,
          text: line,
        });
        emitHookEvent(ctx, 'worklink:feinted', {
          reason: 'bluff_called',
          attackId: hitInfo.attackId || 'bluff_punish',
          attackName: hitInfo.attackName || 'Bluff Punish',
          victimId: employeeDef.id,
          victimName: employeeDef.name,
          text: line,
        });
        emitHookEvent(ctx, 'employee:state', {
          subtype: 'fake_heal_bluff_called',
          x: empState.x,
          z: empState.z,
          detail: { line },
        });
      }

      // Reward Boss for exploiting Gideon's genuine micro_recovery flaw (wafer embedded in marble!)
      if (s.bladeEmbedTimer > 0) {
        s.embedPunishesTaken += 1;
        s.bladeEmbedTimer = 0;
        if (hitInfo && typeof hitInfo === 'object') {
          hitInfo.wasEmbedPunish = true;
        }
        const barks = employeeDef.dialogue.embedPunishBark;
        const bark = barks[(s.embedPunishesTaken - 1) % barks.length];
        emitHookEvent(ctx, 'employee:state', {
          subtype: 'embed_punished',
          x: empState.x,
          z: empState.z,
          detail: { bonusDamageMult: 1.15, line: bark },
        });
      }

      if (s.poiseTradeActive && (hitInfo.isGrab || (hitInfo.poiseDamage ?? 0) >= 65)) {
        s.poiseTradeActive = false;
        empState.hyperArmor = false;
        emitHookEvent(ctx, 'employee:state', {
          subtype: 'poise_trade_shattered',
          x: empState.x,
          z: empState.z,
          detail: { byGrab: Boolean(hitInfo.isGrab) },
        });
      }

      syncVisualFlags(empState, s);
    },

    /**
     * Damage-dealt hook (v2 canonical `onDealDamage`):
     * Triggers visible marble floor-embed sparks after heavy overheads/flips.
     */
    onDealDamage(empState, hitInfo = {}, ctx = {}) {
      const s = ensureCustomState(empState);
      const atkId = hitInfo.attackId || empState.activeAttack?.id;
      if (atkId === 'tape_out_overhead' || atkId === 'lion_wafer_flip' || atkId === 'charged_wafer_cleave') {
        s.bladeEmbedTimer = 0.44;
      }
      syncVisualFlags(empState, s);
    },

    /**
     * Phase 2 Transformation Reaction ("Mercer, Overclocked Singularity"):
     * Shakes Gideon's architectural timing table for 2.4s before he overclocks his Wafer Greatsword.
     */
    onPhase2Shift(empState, worldView, ctx = {}) {
      const s = ensureCustomState(empState);
      s.fakeHealActive = false;
      s.fakeHealTimer = 0;
      s.postBaitFollowup = null;
      s.p2RecalibrateTimer = 2.4;
      s.waferOverclocked = true;

      const line = employeeDef.dialogue.phase2Shock[0];
      emitHookEvent(ctx, 'employee_callout', {
        channel: 'worklink',
        voiceCueId: 'emp_09_p2_react',
        text: line,
      });
      syncVisualFlags(empState, s);
    },
  },
};

/**
 * Pure helper to resolve Gideon's effective definition for a given run number & Nemesis state,
 * preserving ZERO HP inflation across all runs!
 */
export function getGideonForRun(runNumber = 1, options = {}) {
  const effective = {
    ...employeeDef,
    stats: { ...employeeDef.stats },
    defense: { ...employeeDef.defense },
    ai: { ...employeeDef.ai },
    attacks: [...employeeDef.attacks],
    moves: [...employeeDef.moves],
    customFlags: { ...(options.customFlags || {}) },
    isActingCeo: Boolean(options.isActingCeo),
    runNumber,
  };

  const tiers = Object.keys(employeeDef.runOverrides)
    .map(Number)
    .sort((a, b) => a - b);

  for (const tier of tiers) {
    if (runNumber >= tier) {
      const ov = employeeDef.runOverrides[tier];
      if (ov.statsPatch) Object.assign(effective.stats, ov.statsPatch);
      if (ov.aiPatch) Object.assign(effective.ai, ov.aiPatch);
      if (ov.customFlags) Object.assign(effective.customFlags, ov.customFlags);
      const extras = ov.extraAttacks || ov.addAttacks || [];
      for (const extra of extras) {
        if (!effective.attacks.some((a) => a.id === extra.id)) {
          effective.attacks.push(extra);
          effective.moves.push(extra);
        }
      }
      effective.activeBuildName = ov.buildName;
    }
  }

  // Enforce ZERO HP bloat invariant
  effective.maxHp = employeeDef.stats.maxHp;
  effective.stats.maxHp = employeeDef.stats.maxHp;

  return effective;
}

export const employee = employeeDef;
export default employeeDef;
