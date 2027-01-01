/**
 * Employee #03: Marcus Vance — Growth Hacker (Demand Gen & Viral Loops)
 * Tenure: 11 months ("Thirty days from my vesting cliff!")
 * Archetype: Dual Dash Blades — One-Trick Lunge Spammer (Viral-Guide 'OP Dash Build' Player)
 * Owner: Session 54 (@employees)
 *
 * Pure headless ES2022 module (ZERO Three.js, DOM, window, or document imports).
 * Fully aligned with:
 *   - notes/soulslike-combat-spec.md (binding HP/stamina/react/damage/flask numbers)
 *   - notes/employee-ai-architecture.md v2 (canonical ai-brain & WorkLinkLearning contract)
 *   - src/contracts/employee.js (full dual-schema compatibility)
 *   - notes/employee-appearance-bible.md (exact @65 palette & visual states)
 *   - notes/replayability-spec.md (ZERO HP inflation across Run 1-10+, Acting CEO Nemesis)
 *
 * Signature Human Psychology & Counterplay:
 * 1. Obsessive Mid-Range Spacer (~7.2m sweet spot) who spams his blazing '10x Viral Lunge'
 *    (Variant A): high-speed linear commit, heavy stamina burn, and overshoot skid tail.
 *    Naive instant single swings get dashed past; delayed Margit cleaves, floor hazards
 *    (Coolant/Racks/Hockey-Stick), and pivot grabs crush his commitment!
 * 2. Unexpected Twist #1 — A/B Test Pivot ('Variant B'): Punish Variant A twice (or force
 *    3 clean whiffs, or burn him with a floor hazard on his line) -> Marcus tilts visibly,
 *    posts a dry corporate pivot line on WorkLink, and switches to 'Variant B: Curved Funnel
 *    Cross-Dash' — a 2-stage 42-degree lateral zigzag jink into diagonal dash with even steeper
 *    stamina burn! He still cannot quit his one-trick!
 * 3. Unexpected Twist #2 — Conversion Streak Adrenaline: Landing a lunge cleanly sparks ego,
 *    greedily chaining 'KPI Twin-Arrow Scissor' -> 'Churn-Bounce Backstep Cut' back to 7.2m.
 * 4. Unexpected Twist #3 — Q4 Burn-Rate Crunch: Below 35% HP with 0 Cold-Brew shakers left,
 *    commits recklessly to 'Q4 Burn-Rate Double-Tap' which drains stamina straight to 0 ->
 *    hands-on-knees panting exhaustion ('Rate... limited... need runway...')!
 * 5. Run 2-10+ Escalation (ZERO HP inflation!):
 *    - Run 2 ('Series B Pivot'): Unlocks 'Clickbait Crouch-Feint' (fakes orange lunge crouch
 *      to bait premature Boss swings, then side-hops into Variant B) & pivots after 1 punish!
 *    - Run 4 ('Inner 100x Funnel'): Unlocks 'Funnel Snap-Cut' agile close counter + tighter reads.
 *    - Run 7 ('Leaked Playbook') & Run 10 ('Vesting Cliff Survivor'): Crisp spacing, fake-heal
 *      shaker feints, and relentless feint-lunge pressure without adding a single point of HP!
 */

export const MARCUS_VARIANTS = Object.freeze({
  A: 'A',
  B: 'B',
});

export const MARCUS_STATES = Object.freeze({
  VARIANT_A: 'variant_a_lunge',
  VARIANT_B: 'variant_b_curved',
  CLICKBAIT_FEINT: 'clickbait_feint',
  BURN_RATE_CRUNCH: 'burn_rate_crunch',
  SHAKER_INTERRUPTED: 'shaker_interrupted',
});

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function distXZ(ax, az, bx, bz) {
  return Math.hypot((bx || 0) - (ax || 0), (bz || 0) - (az || 0));
}

function nextRand(state, ctx) {
  if (ctx && typeof ctx.rng === 'function') return ctx.rng();
  if (ctx && ctx.rng && typeof ctx.rng.next === 'function') return ctx.rng.next();
  if (ctx && ctx.rng && typeof ctx.rng.random === 'function') return ctx.rng.random();
  const s = (((state && state._fallbackSeed) || 0x54a3c19) * 1664525 + 1013904223) >>> 0;
  if (state) state._fallbackSeed = s;
  return s / 4294967296;
}

function emitEvent(ctx, event) {
  if (!ctx || !event) return;
  if (typeof ctx.emit === 'function') {
    ctx.emit(event.type, event);
  } else if (Array.isArray(ctx.events)) {
    ctx.events.push(event);
  }
}

function moveClampedXZ(state, dx, dz, maxRadius = 17.4) {
  const nx = (state.x || 0) + dx;
  const nz = (state.z || 0) + dz;
  const r = Math.hypot(nx, nz);
  if (r > maxRadius && r > 0.001) {
    const scale = maxRadius / r;
    state.x = nx * scale;
    state.z = nz * scale;
  } else {
    state.x = nx;
    state.z = nz;
  }
}

function ensureMarcusState(empState) {
  if (!empState.custom) empState.custom = {};
  if (!empState.customState) empState.customState = empState.custom;
  const s = empState.custom;
  if (s.initialized) return s;

  s.initialized = true;
  s.abVariant = MARCUS_VARIANTS.A;
  s.lungeAttempts = 0;
  s.lungeHits = 0;
  s.lungeWhiffs = 0;
  s.consecutiveLungePunishes = 0;
  s.lastLungeEndTime = -10;
  s.lastAttackId = null;
  s.wasAttacking = false;
  s.wasHealing = false;
  s.currentAttackLanded = false;
  s.conversionStreak = 0;
  s.tiltLevel = 0;
  s.curveSign = 1; // +1 right jink, -1 left jink
  s.pivotAnnounced = false;
  s.burnRateTriggered = false;
  s.burnRateAnnounced = false;
  s.feintArmedUntil = -1;
  s.feintCooldownUntil = 0;
  s.phase2HeroicLungePending = false;
  s.phase2ShockDone = false;
  s.hazardLessonLearned = false;
  s.metricPadCounterCalls = 0;
  s.shakerInterrupts = 0;
  s.lastCalloutTime = -10;
  s.runNumber = empState.runNumber || 1;
  s.isActingCeo = Boolean(empState.isActingCeo);
  s.variantBThreshold = s.runNumber >= 2 || s.isActingCeo ? 1 : 2;
  s.lastVariantSwitchTime = -10;
  s.doubleTapSecondBurstDone = false;
  s.lungeSkidDirX = 0;
  s.lungeSkidDirZ = 0;
  s.customStateLabel = null;

  // Acting CEO Nemesis starts already in Variant B swagger wearing Jett's spare jacket!
  if (s.isActingCeo) {
    s.abVariant = MARCUS_VARIANTS.B;
  }

  return s;
}

function emitCallout(empState, ctx, now, category, text, minGap = 2.4, voiceCueId = null, force = false) {
  const s = ensureMarcusState(empState);
  if (!text || (!force && now - s.lastCalloutTime < minGap)) return false;
  s.lastCalloutTime = now;
  emitEvent(ctx, {
    type: 'employee_callout',
    employeeId: 'emp-03-marcus',
    employeeName: 'Marcus',
    speaker: 'Marcus',
    category,
    text,
    voiceCueId,
    time: now,
  });
  return true;
}

function syncVisualFlags(empState, s) {
  if (!empState.visualFlags) empState.visualFlags = {};
  const vf = empState.visualFlags;
  const activeAtk = empState.state === 'attack' && empState.activeAttack ? empState.activeAttack : null;
  const activeId = activeAtk ? activeAtk.id : null;
  const isLungeMove =
    activeId === 'viral_lunge' ||
    activeId === 'funnel_cross_dash' ||
    activeId === 'burn_rate_double_lunge';

  const isExhausted = Boolean(empState.isExhausted || empState.state === 'exhausted');
  const isHealing = Boolean(empState.isHealing || empState.state === 'heal');
  const isFakeHeal = Boolean(empState.state === 'fake_heal');
  const isPhase2Shock = Boolean(empState.state === 'phase2_shock');

  // Canonical v2 visualFlags (@65 visual-rig.js)
  vf.exhausted = isExhausted;
  vf.healing = isHealing;
  if (typeof vf.healProgress !== 'number') vf.healProgress = 0;
  vf.fakeHealBait = isFakeHeal;
  vf.parryStance = false;
  vf.parrySuccess = false;
  vf.parryWhiff = false;
  vf.guardBroken = Boolean(empState.isGuardBroken || empState.state === 'guard_broken');
  vf.blocking = false;
  vf.shieldCharge = 0;
  vf.hyperArmor = false;
  const elapsed = empState.moveElapsed ?? empState.animTime ?? 0;
  vf.speedGhosts = Boolean(
    empState.state === 'roll' || (isLungeMove && elapsed >= 0.28)
  );
  vf.phase2Shock = isPhase2Shock;
  vf.pagerFlash = false;
  vf.oodGlitch = false;
  vf.confidenceLevel = clamp(s.conversionStreak * 0.35, 0, 1);
  vf.bowing = false;
  vf.noHitStreak = false;

  // Marcus signature visual states & telemetry (consumed by visual-rig.js + meeting-tiles.js)
  vf.abVariant = s.abVariant;
  vf.variantBActive = s.abVariant === MARCUS_VARIANTS.B;
  vf.tiltLevel = Number(s.tiltLevel.toFixed(2));
  vf.burnRateAura = s.burnRateTriggered;
  vf.sprinterCrouch = Boolean(
    (isLungeMove && elapsed < (activeAtk.windup || 0.4)) ||
      activeId === 'clickbait_feint'
  );
  vf.zigzagSparks = Boolean(activeId === 'funnel_cross_dash');
  vf.chevronColor = s.burnRateTriggered
    ? '#ff5a1f'
    : s.abVariant === MARCUS_VARIANTS.B
      ? '#00f5a0'
      : '#ffaa22';
  vf.conversionRatePct =
    s.lungeAttempts > 0 ? Math.round((s.lungeHits / s.lungeAttempts) * 100) : 100;
  vf.shakerGlow = isHealing;
  vf.handsOnKneesPant = isExhausted;
  vf.wearingStolenJacket = s.isActingCeo;
  vf.heartRateBpm = Math.round(
    132 + s.tiltLevel * 38 + (s.burnRateTriggered ? 28 : 0) + (isExhausted ? 18 : 0)
  );

  if (activeId === 'clickbait_feint') {
    vf.customState = MARCUS_STATES.CLICKBAIT_FEINT;
  } else if (activeId === 'funnel_cross_dash') {
    vf.customState = MARCUS_STATES.VARIANT_B;
  } else if (activeId === 'viral_lunge') {
    vf.customState = MARCUS_STATES.VARIANT_A;
  } else if (s.burnRateTriggered) {
    vf.customState = MARCUS_STATES.BURN_RATE_CRUNCH;
  } else {
    vf.customState = s.customStateLabel;
  }
}

function hasHazardAlongLine(empState, boss, hazards) {
  if (!Array.isArray(hazards) || hazards.length === 0 || !boss) return false;
  const dx = boss.x - empState.x;
  const dz = boss.z - empState.z;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1.0) return false;

  for (let i = 0; i < hazards.length; i++) {
    const h = hazards[i];
    if (!h || h.owner === 'employee' || h.owner === empState.id) continue;
    const t = clamp(((h.x - empState.x) * dx + (h.z - empState.z) * dz) / lenSq, 0.1, 0.95);
    const px = empState.x + dx * t;
    const pz = empState.z + dz * t;
    const r = (h.radius || 1.8) + 0.75;
    const ddx = h.x - px;
    const ddz = h.z - pz;
    if (ddx * ddx + ddz * ddz <= r * r) return true;
  }
  return false;
}

// === MARCUS'S HERO MOVESET (Tuned to @6 soulslike-combat-spec: Light 24-32, Heavy/Lunge 58-74) ===
export const MARCUS_ATTACKS = [
  {
    id: 'viral_lunge',
    name: '10x Viral Lunge',
    kind: 'lunge',
    minRange: 3.4,
    maxRange: 8.2,
    windup: 0.4, // Clear low sprinter crouch + flaring neon-amber KPI chevrons!
    active: 0.22,
    recovery: 0.54, // Overshoot skid tail -> juicy Boss delayed-cleave / grab / hazard punish!
    damage: 60, // Punishes sloppy Bosses hard; fits @6 heavy/lunge 60-78 envelope!
    poiseDamage: 22,
    staminaCost: 28,
    lungeSpeed: 19.5,
    hitArc: 1.25,
    hitRange: 4.1, // Swept forward dash reach synced to 3.5m windup travel + Boss radius!
    cooldown: 1.05,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    weight: 4.4,
    chainTo: ['kpi_cross_slash'],
    animState: 'attack_lunge',
    projectile: null,
    deployable: null,
    customMeta: {
      isOneTrickLunge: true,
      variant: 'A',
      linearCommit: true,
      skidOvershootSpeed: 4.8,
    },
  },
  {
    id: 'funnel_cross_dash',
    name: 'Variant B: Curved Funnel Cross-Dash',
    kind: 'lunge',
    minRange: 3.6,
    maxRange: 9.0,
    windup: 0.46, // Jinks 42 deg sideways w/ holo-green sparks before snapping diagonally in!
    active: 0.24,
    recovery: 0.58, // Big punish window if Boss tracks the cut-in or drops an AoE!
    damage: 66,
    poiseDamage: 24,
    staminaCost: 34, // Heavy stamina burn — two Variant B dashes risk exhaustion!
    lungeSpeed: 20.5,
    hitArc: 1.4,
    hitRange: 4.3,
    cooldown: 1.35,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    weight: 0.35, // Dynamically boosted by hooks after A/B Test Pivot!
    chainTo: ['kpi_cross_slash'],
    animState: 'attack_lunge_curved',
    projectile: null,
    deployable: null,
    customMeta: {
      isOneTrickLunge: true,
      variant: 'B',
      requiresVariantB: true,
      curveAngleRad: 0.73,
      skidOvershootSpeed: 5.0,
    },
  },
  {
    id: 'kpi_cross_slash',
    name: 'KPI Twin-Arrow Scissor',
    kind: 'light',
    minRange: 0.0,
    maxRange: 3.3,
    windup: 0.25,
    active: 0.14,
    recovery: 0.34,
    damage: 28, // Exact @6 Light 24-32 envelope
    poiseDamage: 9,
    staminaCost: 14,
    lungeSpeed: 4.6,
    hitArc: 1.55,
    hitRange: 3.3,
    cooldown: 0.55,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    weight: 1.1,
    chainTo: ['disengage_backcut'],
    animState: 'attack_light',
    projectile: null,
    deployable: null,
  },
  {
    id: 'disengage_backcut',
    name: 'Churn-Bounce Backstep Cut',
    kind: 'special',
    minRange: 0.0,
    maxRange: 3.7,
    windup: 0.24,
    active: 0.12,
    recovery: 0.32,
    damage: 24,
    poiseDamage: 8,
    staminaCost: 18,
    lungeSpeed: -10.5, // Snaps BACKWARD while raking blades, resetting toward 7.2m lunge band!
    hitArc: 1.5,
    hitRange: 3.3,
    cooldown: 2.1,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    weight: 0.9,
    chainTo: [],
    animState: 'attack_backstep',
    projectile: null,
    deployable: null,
  },
  {
    id: 'burn_rate_double_lunge',
    name: 'Q4 Burn-Rate Double-Tap',
    kind: 'heavy',
    minRange: 3.6,
    maxRange: 9.2,
    windup: 0.46,
    active: 0.34,
    recovery: 0.7, // Desperate stamina-bankrupting commit -> triggers hands-on-knees pant!
    damage: 74, // Top of @6 Heavy 60-78 envelope
    poiseDamage: 26,
    staminaCost: 44,
    lungeSpeed: 21.0,
    hitArc: 1.5,
    hitRange: 4.5,
    cooldown: 4.0,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    weight: 0.05, // Triggered by hooks below 35% HP & 0 flasks!
    chainTo: [],
    animState: 'attack_heavy',
    projectile: null,
    deployable: null,
    customMeta: {
      isOneTrickLunge: true,
      desperationOnly: true,
      drainsToExhaust: true,
    },
  },
  {
    id: 'cold_call_kunai',
    name: 'Cold-Outreach Arrow',
    kind: 'ranged',
    minRange: 8.4,
    maxRange: 17.5,
    windup: 0.32,
    active: 0.1,
    recovery: 0.34,
    damage: 24,
    poiseDamage: 6,
    staminaCost: 14,
    lungeSpeed: 2.0,
    hitArc: 0.55,
    hitRange: 16.0,
    cooldown: 2.5,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    weight: 0.7,
    chainTo: [],
    animState: 'attack_ranged',
    projectile: {
      speed: 22.0,
      radius: 0.32,
      lifetime: 1.1,
      damage: 24,
      poiseDamage: 6,
      color: '#ffaa22',
      kind: 'kpi_arrow_dart',
    },
    deployable: null,
  },
];

// Run 2+ / Acting CEO exclusive feint move (never seen on Run 1!)
const RUN2_FEINT_ATTACK = {
  id: 'clickbait_feint',
  name: 'Clickbait Crouch-Feint',
  kind: 'special',
  minRange: 5.2,
  maxRange: 10.6,
  windup: 0.24,
  active: 0.08,
  recovery: 0.14,
  damage: 0,
  poiseDamage: 0,
  staminaCost: 12,
  lungeSpeed: 0.0,
  hitArc: 0.0,
  hitRange: 0.0,
  cooldown: 3.8,
  hyperArmor: false,
  clearsHazards: false,
  tethersBoss: false,
  weight: 0.2,
  chainTo: ['funnel_cross_dash'],
  animState: 'lunge_feint',
  projectile: null,
  deployable: null,
  customMeta: {
    minRun: 2,
    isFeint: true,
  },
};

// Extra Inner move unlocked on Run 4+ ('Inner 100x Funnel' — zero HP bloat!)
const INNER_RUN4_ATTACKS = [
  RUN2_FEINT_ATTACK,
  {
    id: 'funnel_snap_cut',
    name: '100x Funnel Snap-Cut',
    kind: 'light',
    minRange: 0.0,
    maxRange: 3.8,
    windup: 0.22,
    active: 0.14,
    recovery: 0.3,
    damage: 32,
    poiseDamage: 12,
    staminaCost: 16,
    lungeSpeed: 7.5,
    hitArc: 1.65,
    hitRange: 3.8,
    cooldown: 1.4,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    weight: 1.3,
    chainTo: ['disengage_backcut'],
    animState: 'attack_light',
    projectile: null,
    deployable: null,
  },
];

// Dual-contract projection for src/contracts/employee.js (`moves` shape)
const CONTRACT_MOVES = MARCUS_ATTACKS.map((a) => ({
  id: a.id,
  name: a.name,
  kind: a.kind,
  range: a.maxRange,
  windupSec: a.windup,
  activeSec: a.active,
  recoverySec: a.recovery,
  damage: a.damage,
  poiseDamage: a.poiseDamage,
  staminaCost: a.staminaCost,
  cooldownSec: a.cooldown,
  isCombo: Array.isArray(a.chainTo) && a.chainTo.length > 0,
  maxChain: a.id === 'viral_lunge' || a.id === 'funnel_cross_dash' ? 3 : 2,
  animId: a.animState,
}));

export const employeeDef = {
  // === IDENTITY & ROSTER (Dual-schema compatible: @51 v2 + @11 contracts/employee.js) ===
  id: 'emp-03-marcus',
  index: 3,
  order: 3,
  isSecret: false,
  secretTrigger: null,
  name: 'Marcus',
  fullName: 'Marcus Vance',
  role: 'Growth Hacker',
  title: 'Growth Hacker',
  department: 'Demand Gen & Viral Loops',
  tenure: '11 mos',
  tenureMonths: 11,
  badgeNumber: '#7104',
  tier: 'early',
  expectedFlaw: 'one_trick_lunge',
  forcesPhase2: false,

  // Top-level contract mirrors (src/contracts/employee.js)
  maxHp: 310,
  maxStamina: 100,
  moveSpeed: 6.0,
  sprintSpeed: 8.8,
  flasks: 2,

  // === CORE COMBAT STATS (Exact @6 soulslike-combat-spec.md binding numbers) ===
  stats: {
    maxHp: 310, // Binding @6 table: 3-4 clean Boss hits + 2 flasks
    maxStamina: 100,
    staminaRegen: 34,
    staminaRegenDelay: 0.55,
    exhaustedDuration: 1.35, // Crisp hands-on-knees panting punish window!
    poise: 40,
    moveSpeed: 6.0,
    sprintSpeed: 8.8,
    sprintStaminaPerSec: 18,
    radius: 0.5,
    flasks: 2, // Neon Cold-Brew Pre-Workout Shaker
    flaskHealFraction: 0.45, // +45% maxHp (~140 HP) at 0.85s mark!
    flaskHealAmount: 140,
    flaskDuration: 1.7, // Binding @6: 1.70s total, heal at 0.85s (cancelable before 0.85s!)
    flaskHealAt: 0.5,
  },

  // === DEFENSE (Light-roll speed/dash runner; zero shield/parry) ===
  defense: {
    rollClass: 'light', // 0.40s i-frames + 0.20s vuln recovery
    rollSpeed: 12.0,
    rollDuration: 0.62,
    rollIFramesStart: 0.02,
    rollIFramesEnd: 0.42,
    rollRecovery: 0.2,
    rollStaminaCost: 22,
    canBlock: false,
    blockDamageMult: 0.45,
    blockStaminaMult: 1.0,
    blockRangedChargesCapacitor: false,
    guardBreakDuration: 1.6,
    guardBreakDamageMult: 1.5,
    canParry: false,
    parryWindup: 0.12,
    parryActive: 0.16,
    parryRecovery: 0.45,
    parryStaminaCost: 20,
    canBlink: false,
    blinkDistance: 0,
    blinkStaminaCost: 0,
    blinkCooldown: 0,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (ZERO INPUT READING — exact @6/@8/@51 table) ===
  ai: {
    // @51 v2 fields
    reactionDelayMs: 260, // Exact @6/@8 table: 260ms human visual latency!
    reactionJitterMs: 25,
    timingErrorStd: 0.12, // Vulnerable to Margit hold-delays until WorkLink teaches him
    naiveWindupGuess: 0.45,
    delayReadSkill: 0.26,
    backRollBias: 0.45,
    strafeDodgeSkill: 0.18,
    staminaReserve: 0.1, // Exact @6/@8 table: 10% stamina reserve -> bankrupts on double lunges!
    panicRollChance: 0.34,
    greedFactor: 0.56, // 2-3 hit greed streak after landing a lunge
    maxPunishHits: 3,
    preferredRange: 6.4, // Obsessive mid-range lunge sweet spot (3.6-8.4m)!
    activeEdgeRange: 7.4,
    healThreshold: 0.42, // Sprints back & chugs Cold-Brew Pre-Workout below 42% HP
    healSafeDist: 7.4, // Chugs right outside lunge edge (~5.8m) -> juicy Laser/Wafer interrupt!
    healDiscipline: 0.3, // Fairly impatient neutral chugger -> great heal-punish teacher!
    fakeHealChance: 0.0,
    blockTendency: 0.0,
    parryTendency: 0.0,
    grabBaitTendency: 0.0,
    oneTrickBias: 0.8, // Signature flaw: heavily spams Viral Lunge!
    callLearnWeight: 0.35, // Exact @6/@8 table: 0.35 WorkLink adoption
    oodSensitivity: 0.1,
    openingObserveSec: 0.5, // Barely observes — wants to dash immediately!
    phase2ShockSec: 1.25,
    phase2ShockDuration: 1.25,
    aggression: 0.72,
    flankBias: 0.62,
    antiPassiveRate: 1.25,
    bowAtStart: false,

    // @11 src/contracts/employee.js mirror fields
    skillTier: 3,
    reactionDelaySec: 0.26,
    perceptionDelay: 0.26,
    dodgeAccuracy: 0.58,
    delayVulnerability: 0.68,
    panicRollTendency: 0.34,
    greedTendency: 0.56,
    parrySkill: 0.0,
    learningRate: 0.35,
    learningWeight: 0.35,
    feintSusceptibility: 0.65,
    primaryFlaw: 'one_trick_lunge',
  },

  // === ATTACKS (@51) & MOVES (@11) ===
  attacks: MARCUS_ATTACKS,
  moves: CONTRACT_MOVES,

  // === RUN 2-10+ ESCALATION (ZERO HP INFLATION! Skill, feints & Inner moves ONLY!) ===
  runOverrides: {
    2: {
      note: 'Series B Pivot: unlocks Clickbait Crouch-Feint & pivots to Variant B after 1 punish.',
      aiPatch: {
        reactionDelayMs: 235,
        reactionDelaySec: 0.235,
        timingErrorStd: 0.1,
        delayReadSkill: 0.36,
        healDiscipline: 0.42,
        callLearnWeight: 0.45,
        learningRate: 0.45,
      },
      statsPatch: {},
      extraAttacks: [RUN2_FEINT_ATTACK],
    },
    4: {
      note: 'Inner 100x Funnel: adds Funnel Snap-Cut close mixup & sharper curved dashes.',
      aiPatch: {
        reactionDelayMs: 215,
        reactionDelaySec: 0.215,
        timingErrorStd: 0.085,
        delayReadSkill: 0.46,
        staminaReserve: 0.16,
        healDiscipline: 0.54,
        callLearnWeight: 0.58,
        learningRate: 0.58,
        oneTrickBias: 0.74,
      },
      statsPatch: {},
      extraAttacks: INNER_RUN4_ATTACKS,
    },
    7: {
      note: 'Leaked Playbook: studies Boss favorite move on WorkLink & mixes Clickbait Feints.',
      aiPatch: {
        reactionDelayMs: 195,
        reactionDelaySec: 0.195,
        timingErrorStd: 0.072,
        delayReadSkill: 0.56,
        staminaReserve: 0.22,
        healDiscipline: 0.64,
        callLearnWeight: 0.72,
        learningRate: 0.72,
        oneTrickBias: 0.7,
      },
      statsPatch: { flasks: 3 },
      extraAttacks: INNER_RUN4_ATTACKS,
    },
    10: {
      note: 'Vesting Cliff Survivor: adds Shaker Fake-Heal Bait & ultra-crisp feint-lunge mixups.',
      aiPatch: {
        reactionDelayMs: 175,
        reactionDelaySec: 0.175,
        timingErrorStd: 0.06,
        delayReadSkill: 0.64,
        staminaReserve: 0.26,
        healDiscipline: 0.74,
        fakeHealChance: 0.22,
        callLearnWeight: 0.82,
        learningRate: 0.82,
        oneTrickBias: 0.66,
      },
      statsPatch: { flasks: 3 },
      extraAttacks: INNER_RUN4_ATTACKS,
    },
  },

  // === ACTING CEO NEMESIS OVERRIDE (If Marcus beats you on Run N -> wears your jacket on Run N+1!) ===
  actingCeoOverride: {
    note: 'Acting CEO Marcus: wears Jett spare quilted leather jacket, +1 flask, starts in Variant B!',
    aiPatch: {
      reactionDelayMs: 215,
      reactionDelaySec: 0.215,
      aggression: 0.82,
      callLearnWeight: 0.55,
    },
    statsPatch: {
      flasks: 3, // Tactical advantage only — ZERO HP bloat!
    },
    extraAttacks: [RUN2_FEINT_ATTACK],
    introLine: 'Borrowed your leather jacket, Jett. Conversion rate is already up four hundred percent.',
  },

  // === VISUAL DESCRIPTOR (Exact @65 notes/employee-appearance-bible.md palette & props!) ===
  visual: {
    archetype: 'growth_hacker',
    height: 1.78,
    heightScale: 1.02,
    build: 'athletic',
    palette: {
      primary: '#1b263b', // Navy quilted tech-bro fleece vest
      secondary: '#6e859c', // Slate-blue rolled-sleeve Oxford shirt
      accent: '#ffaa22', // Neon-amber KPI Growth-Arrow blade
      accentAlt: '#00f5a0', // Holographic-green Variant B glow & sneaker trim
      skin: '#c48a62',
      hair: '#3a281d', // Styled brown undercut
    },
    // @11 contract mirrors
    outfitStyle: 'quilted_vest_rolled_oxford',
    primaryColor: '#1b263b',
    accentColor: '#ffaa22',
    hairColor: '#3a281d',
    weaponType: 'dual_blades',
    offhandType: 'twin_blade',

    // @65 visual-rig.js fields
    outfit: 'quilted_vest_rolled_oxford',
    headgear: 'wireless_earbuds',
    accessories: ['smartwatch_bpm', 'ring_light_glint', 'growth_lanyard'],
    weaponModel: 'kpi_arrow_twin_daggers',
    offhandModel: 'twin_blade',
    flaskModel: 'cold_brew_shaker',
    customStates: [
      'attack_lunge',
      'attack_lunge_curved',
      'attack_backstep',
      'lunge_feint',
      'burn_rate_crunch',
      'exhausted_pant',
    ],
  },

  // === DIALOGUE & WORKLINK CALLOUTS (1:1 synced with notes/script-and-lines.md & @91 voice cues!) ===
  dialogue: {
    // @51 v2 array slots
    elevatorIntro: [
      'Eleven months. Thirty days from my vesting cliff. Let us optimize your churn rate, Jett.',
      'Ten thousand hours in this funnel and zero percent vested. Time to disrupt leadership.',
    ],
    actingCeoIntro: [
      'Borrowed your leather jacket, Jett. Conversion rate is already up four hundred percent.',
    ],
    callReaction: [
      'Zero funnel discipline. Watch how a closer dashes.',
      'Adding that recovery window straight to my MetricPad doc.',
    ],
    worklinkLearnLines: {
      spam: [
        'Saw that telegraph on the call. Patched my funnel, boys!',
        'Classic {attackName} spam — huge conversion gap on his right flank.',
      ],
      delay: [
        'Noted: {attackName} has artificial latency. Waiting for the flash.',
      ],
      grab: [
        'Heads up team, he is fishing for {attackName} — stay at seven meters.',
      ],
      healPunish: [
        'Do not pop your shaker in neutral, he tracks cold-brew sips.',
      ],
      feinted: [
        'Wait — he released early?! That was NOT in the funnel metrics!',
      ],
      ood: [
        'Unseen move?! Updating the growth deck mid-dash!',
      ],
    },
    signatureBarks: {
      viralLunge: ['Scaling vertically! Zero friction conversion!', 'Going viral!'],
      variantBPivot: [
        'Minor bounce rate! Pivoting to Variant B!',
        'Okay — A-B testing your blind spot.',
      ],
      burnRate: ['Q4 crunch — burning all runway!'],
      feint: ['Clickbait! Made you swing!'],
      shakerInterrupted: ['Hey! That shaker was forty bucks!'],
    },
    phase2Shock: [
      'Six wings?! That was not in the Q four deck!',
    ],
    exhaustedBark: [
      'Rate limited... need more runway.',
      'Throttled... out of bandwidth...',
    ],
    healBark: [
      'Quick seed round! Back in the funnel!',
      'Series B caffeine!',
    ],
    defeated: [
      'Guess my equity... never... vested.',
    ],
    chairTakeover: [
      'Hey team, quick pivot. Legacy leadership has been sunsetted. Good news: layoffs are reversed. Bad news: we are moving to a one hundred percent commission growth sprint. Let us crush Q one!',
    ],

    // @11 src/contracts/employee.js canonical string mirrors + voiceCueId map
    entrance:
      'Eleven months. Thirty days from my vesting cliff. Let us optimize your churn rate, Jett.',
    combatBarks: [
      'Scaling vertically! Zero friction conversion!',
      'Minor bounce rate! Pivoting to Variant B!',
      'Quick seed round! Back in the funnel!',
      'Rate limited... need more runway.',
    ],
    phase2Reaction: 'Six wings?! That was not in the Q four deck!',
    healLine: 'Quick seed round! Back in the funnel!',
    defeatBossLine:
      'Hey team, quick pivot. Legacy leadership has been sunsetted. Good news: layoffs are reversed. Bad news: we are moving to a one hundred percent commission growth sprint. Let us crush Q one!',
    eliminatedLine: 'Guess my equity... never... vested.',
    learningCallout: 'Saw that telegraph on the call. Patched my funnel, boys!',
    voiceActor: 'liam',
    voiceCues: {
      intro: 'emp_03_intro',
      combat1: 'emp_03_combat_1',
      combat2: 'emp_03_combat_2',
      heal: 'emp_03_heal',
      exhausted: 'emp_03_exhausted',
      p2React: 'emp_03_p2_react',
      callLearn: 'emp_03_call_learn',
      defeat: 'emp_03_defeat',
      takeover: 'emp_03_takeover',
    },
  },

  // === PURE-SIM SIGNATURE HOOKS (ZERO THREE.JS / DOM — wrapped in try/catch by ai-brain.js) ===
  hooks: {
    onInit(state, ctx) {
      const s = ensureMarcusState(state);
      if (ctx && typeof ctx.runNumber === 'number') {
        s.runNumber = ctx.runNumber;
      }
      if (ctx && ctx.isActingCeo) {
        s.isActingCeo = true;
        s.abVariant = MARCUS_VARIANTS.B;
      }
      s.variantBThreshold = s.runNumber >= 2 || s.isActingCeo ? 1 : 2;
      syncVisualFlags(state, s);
    },

    onUpdate(state, worldView, dt, ctx) {
      const s = ensureMarcusState(state);
      const now = worldView && typeof worldView.time === 'number' ? worldView.time : 0;
      const boss = worldView ? worldView.boss : null;

      // Detect heal interruption (if Boss cancels Marcus's Cold-Brew Shaker!)
      const isHealingNow = state.state === 'heal' || Boolean(state.isHealing);
      if (s.wasHealing && !isHealingNow && (state.state === 'staggered' || state.state === 'grabbed')) {
        s.shakerInterrupts += 1;
        s.tiltLevel = clamp(s.tiltLevel + 0.28, 0, 1);
        s.customStateLabel = MARCUS_STATES.SHAKER_INTERRUPTED;
        emitCallout(
          state,
          ctx,
          now,
          'shaker_interrupted',
          'Hey! That shaker was forty bucks!',
          0,
          null,
          true
        );
      }
      s.wasHealing = isHealingNow;

      // Track attack transitions to measure honest Variant A/B conversion rate
      const curAttack = state.state === 'attack' && state.activeAttack ? state.activeAttack : null;
      const curId = curAttack ? curAttack.id : null;

      if (curId && !s.wasAttacking) {
        s.wasAttacking = true;
        s.lastAttackId = curId;
        s.currentAttackLanded = false;
        s.doubleTapSecondBurstDone = false;

        if (
          curId === 'viral_lunge' ||
          curId === 'funnel_cross_dash' ||
          curId === 'burn_rate_double_lunge'
        ) {
          s.lungeAttempts += 1;
          s.curveSign = s.curveSign > 0 ? -1 : 1;
          if (boss) {
            const dx = boss.x - state.x;
            const dz = boss.z - state.z;
            const len = Math.hypot(dx, dz) || 1;
            s.lungeSkidDirX = dx / len;
            s.lungeSkidDirZ = dz / len;
          }
          if (curId === 'viral_lunge' && s.lungeAttempts % 2 === 1) {
            emitCallout(
              state,
              ctx,
              now,
              'signature_lunge',
              'Scaling vertically! Zero friction conversion!',
              4.2,
              'emp_03_combat_1'
            );
          }
        } else if (curId === 'clickbait_feint') {
          emitCallout(state, ctx, now, 'clickbait_feint', 'Clickbait! Made you swing!', 3.8);
        }
      } else if (!curId && s.wasAttacking) {
        // Previous attack just ended
        s.wasAttacking = false;
        if (
          s.lastAttackId === 'viral_lunge' ||
          s.lastAttackId === 'funnel_cross_dash' ||
          s.lastAttackId === 'burn_rate_double_lunge'
        ) {
          s.lastLungeEndTime = now;
          if (!s.currentAttackLanded) {
            s.lungeWhiffs += 1;
            s.conversionStreak = 0;
            s.tiltLevel = clamp(s.tiltLevel + 0.14, 0, 1);
            // 3 consecutive whiffed Variant A lunges -> Marcus pivots to Variant B!
            if (s.abVariant === MARCUS_VARIANTS.A && s.lungeWhiffs >= 3) {
              s.abVariant = MARCUS_VARIANTS.B;
              s.lastVariantSwitchTime = now;
              if (!s.pivotAnnounced) {
                s.pivotAnnounced = true;
                emitCallout(
                  state,
                  ctx,
                  now,
                  'variant_b_pivot',
                  'Minor bounce rate! Pivoting to Variant B!',
                  0,
                  'emp_03_combat_2',
                  true
                );
                emitEvent(ctx, {
                  type: 'employee:state',
                  subtype: 'variant_b_pivot',
                  employeeId: state.id || 'emp-03-marcus',
                  employeeName: 'Marcus',
                  x: state.x,
                  z: state.z,
                  detail: { reason: 'whiff_streak', whiffs: s.lungeWhiffs },
                });
              }
            }
          }
        }
        // Arm instant Variant B follow-up after Clickbait Crouch-Feint!
        if (s.lastAttackId === 'clickbait_feint') {
          s.feintArmedUntil = now + 0.95;
        }
      }

      // Physics Twist 1: Variant B Curved Funnel Cross-Dash 42-deg zigzag jink + overshoot skid!
      // Displaces XZ directly (clamped to arena wall) so ai-brain._stepAttack never overwrites our curve!
      const wallLimit = Math.max(12, ((worldView && worldView.arenaRadius) || 18.0) - 0.55);
      const safeDt = dt > 0 ? Math.min(0.1, dt) : 1 / 60;
      if (curAttack && curId === 'funnel_cross_dash' && boss) {
        const animT = state.moveElapsed ?? state.animTime ?? 0;
        const windup = curAttack.windup || 0.46;
        const activeEnd = windup + (curAttack.active || 0.24);
        const dx = boss.x - state.x;
        const dz = boss.z - state.z;
        const len = Math.hypot(dx, dz) || 1;
        const fx = dx / len;
        const fz = dz / len;
        const rx = fz * s.curveSign;
        const rz = -fx * s.curveSign;

        if (animT < windup * 0.72) {
          const jinkSpeed = 9.8;
          moveClampedXZ(state, rx * jinkSpeed * safeDt, rz * jinkSpeed * safeDt, wallLimit);
          state.vx = rx * jinkSpeed + fx * 3.4;
          state.vz = rz * jinkSpeed + fz * 3.4;
        } else if (animT >= activeEnd && !s.currentAttackLanded) {
          const skidFade = clamp(1 - (animT - activeEnd) / (curAttack.recovery || 0.58), 0, 1);
          const skidSpd = 4.5 * skidFade;
          moveClampedXZ(state, s.lungeSkidDirX * skidSpd * safeDt, s.lungeSkidDirZ * skidSpd * safeDt, wallLimit);
          state.vx = s.lungeSkidDirX * skidSpd;
          state.vz = s.lungeSkidDirZ * skidSpd;
        }
      }

      // Physics Twist 2: Variant A linear overshoot skid tail on whiff (juicy Boss punish!)
      if (curAttack && curId === 'viral_lunge') {
        const animT = state.moveElapsed ?? state.animTime ?? 0;
        const activeEnd = (curAttack.windup || 0.4) + (curAttack.active || 0.22);
        if (animT >= activeEnd && !s.currentAttackLanded) {
          const skidFade = clamp(1 - (animT - activeEnd) / (curAttack.recovery || 0.54), 0, 1);
          const skidSpd = 4.8 * skidFade;
          moveClampedXZ(state, s.lungeSkidDirX * skidSpd * safeDt, s.lungeSkidDirZ * skidSpd * safeDt, wallLimit);
          state.vx = s.lungeSkidDirX * skidSpd;
          state.vz = s.lungeSkidDirZ * skidSpd;
        }
      }

      // Physics Twist 3: Q4 Burn-Rate Double-Tap second surge + drains stamina near 0 so next action bankrupts him!
      if (curAttack && curId === 'burn_rate_double_lunge') {
        const animT = state.moveElapsed ?? state.animTime ?? 0;
        const windup = curAttack.windup || 0.46;
        const activeEnd = windup + (curAttack.active || 0.34);
        if (!s.doubleTapSecondBurstDone && animT >= windup + 0.14 && animT < activeEnd && boss) {
          s.doubleTapSecondBurstDone = true;
          const dx = boss.x - state.x;
          const dz = boss.z - state.z;
          const len = Math.hypot(dx, dz) || 1;
          moveClampedXZ(state, (dx / len) * 1.4, (dz / len) * 1.4, wallLimit);
          state.vx = (dx / len) * 19.0;
          state.vz = (dz / len) * 19.0;
          if (typeof state.stamina === 'number') {
            state.stamina = Math.min(state.stamina, 6);
          }
        }
      }

      // Physics Twist 4: Clickbait Feint crisp lateral hop
      if (curAttack && curId === 'clickbait_feint' && boss) {
        const animT = state.moveElapsed ?? state.animTime ?? 0;
        if (animT >= 0.12) {
          const dx = boss.x - state.x;
          const dz = boss.z - state.z;
          const len = Math.hypot(dx, dz) || 1;
          const rx = (dz / len) * s.curveSign;
          const rz = (-dx / len) * s.curveSign;
          moveClampedXZ(state, rx * 8.5 * safeDt, rz * 8.5 * safeDt, wallLimit);
          state.vx = rx * 8.5;
          state.vz = rz * 8.5;
        }
      }

      // Check Q4 Burn-Rate Crunch trigger (<35% HP & 0 flasks left!)
      const hpRatio = state.maxHp > 0 ? state.hp / state.maxHp : 1;
      if (!s.burnRateTriggered && hpRatio <= 0.35 && (state.flasks || 0) <= 0 && state.hp > 0) {
        s.burnRateTriggered = true;
        s.tiltLevel = clamp(s.tiltLevel + 0.35, 0, 1);
        if (!s.burnRateAnnounced) {
          s.burnRateAnnounced = true;
          emitCallout(
            state,
            ctx,
            now,
            'burn_rate_crunch',
            'Q4 crunch — burning all runway!',
            0,
            null,
            true
          );
          emitEvent(ctx, {
            type: 'employee:state',
            subtype: 'burn_rate_crunch',
            employeeId: state.id || 'emp-03-marcus',
            employeeName: 'Marcus',
            x: state.x,
            z: state.z,
            detail: { hpRatio: Number(hpRatio.toFixed(2)) },
          });
        }
      }

      if (dt > 0 && !s.burnRateTriggered) {
        s.tiltLevel = clamp(s.tiltLevel - dt * 0.02, 0, 1);
      }

      syncVisualFlags(state, s);
    },

    evaluateCustomAction(state, worldView, ctx) {
      const s = ensureMarcusState(state);
      if (!worldView || !worldView.boss) return null;
      if (
        state.isExhausted ||
        state.state === 'exhausted' ||
        state.state === 'staggered' ||
        state.state === 'grabbed' ||
        state.state === 'dead' ||
        state.state === 'phase2_shock'
      ) {
        return null;
      }

      const boss = worldView.boss;
      const now = worldView.time || 0;
      const dist = distXZ(state.x, state.z, boss.x, boss.z);
      const stam = typeof state.stamina === 'number' ? state.stamina : 100;
      const hpRatio = state.maxHp > 0 ? state.hp / state.maxHp : 1;
      const healThreshold = (state.ai && state.ai.healThreshold) || 0.4;

      // Yield to ai-brain Step 10 when hurt & holding Cold-Brew Shakers so Marcus retreats to heal
      // (creating the classic readable neutral heal-punish window, then Q4 Burn-Rate Crunch at 0 flasks!).
      if ((state.flasks || 0) > 0 && hpRatio <= healThreshold && !s.phase2HeroicLungePending) {
        return null;
      }

      const r = nextRand(state, ctx);

      const canUse = (id, minStam) => {
        if (stam < minStam) return false;
        if (ctx && typeof ctx.isAttackReady === 'function') return ctx.isAttackReady(id);
        const mcds = state.moveCooldowns;
        if (mcds && mcds[id] > 0) return false;
        const cds = state.attackCooldowns;
        if (cds && cds[id] > 0) return false;
        return true;
      };

      // 1. Heroic suicidal Variant B lunge right after Phase 2 shock!
      if (s.phase2HeroicLungePending && dist >= 3.6 && dist <= 9.2 && canUse('funnel_cross_dash', 36)) {
        s.phase2HeroicLungePending = false;
        s.abVariant = MARCUS_VARIANTS.B;
        return { type: 'attack', action: 'attack', attackId: 'funnel_cross_dash', priority: 90 };
      }

      // 2. Run 2+ / Acting CEO immediate follow-up after Clickbait Feint!
      if (now < s.feintArmedUntil && dist >= 3.6 && dist <= 9.0 && canUse('funnel_cross_dash', 36)) {
        s.feintArmedUntil = -1;
        return { type: 'attack', action: 'attack', attackId: 'funnel_cross_dash', priority: 88 };
      }

      // 3. Burn-Rate Crunch Desperation (<35% HP, 0 flasks): stamina-bankrupting Double-Tap Lunge!
      if (
        s.burnRateTriggered &&
        dist >= 3.6 &&
        dist <= 9.2 &&
        canUse('burn_rate_double_lunge', 46) &&
        r < 0.65
      ) {
        return { type: 'attack', action: 'attack', attackId: 'burn_rate_double_lunge', priority: 85 };
      }

      // 4. Anti-Keep-Away Pressure: if Boss camps far away (>8.8m) or stalls, flick Cold-Outreach Arrow!
      if (
        (dist > 8.8 || (boss.passiveTimer && boss.passiveTimer > 2.2 && dist > 7.8)) &&
        canUse('cold_call_kunai', 16) &&
        r < 0.58
      ) {
        return { type: 'attack', action: 'attack', attackId: 'cold_call_kunai', priority: 72 };
      }

      // 5. Run 2+ / Acting CEO Clickbait Crouch-Feint to bait premature Boss swing in neutral!
      if (
        (s.runNumber >= 2 || s.isActingCeo) &&
        !boss.activeAttack &&
        !boss.isRecovering &&
        now >= s.feintCooldownUntil &&
        dist >= 4.4 &&
        dist <= 8.8 &&
        stam >= 52 &&
        canUse('clickbait_feint', 14) &&
        r < 0.3
      ) {
        s.feintCooldownUntil = now + 5.2;
        return { type: 'attack', action: 'attack', attackId: 'clickbait_feint', priority: 74 };
      }

      // 6. Signature One-Trick Lunge Obsession in calibrated sweet-spot band (3.5m - 8.6m)!
      if (dist >= 3.5 && dist <= 8.6) {
        const blockedStraight =
          s.hazardLessonLearned && hasHazardAlongLine(state, boss, worldView.hazards);
        const wantVariantB = s.abVariant === MARCUS_VARIANTS.B || blockedStraight;
        const chosenLunge = wantVariantB ? 'funnel_cross_dash' : 'viral_lunge';
        const minStam = wantVariantB ? 36 : 30;
        const triggerChance = boss.isRecovering ? 0.88 : 0.72;

        if (canUse(chosenLunge, minStam) && r < triggerChance) {
          return { type: 'attack', action: 'attack', attackId: chosenLunge, priority: 70 };
        }
      }

      // 7. Close-range bounce-out: if too close (<3.4m) and not on a hot streak, backcut to reset to 7.2m!
      if (
        dist < 3.4 &&
        !boss.isRecovering &&
        s.conversionStreak === 0 &&
        canUse('disengage_backcut', 20) &&
        r < 0.5
      ) {
        return { type: 'attack', action: 'attack', attackId: 'disengage_backcut', priority: 65 };
      }

      return null;
    },

    onBossCue(state, cue, worklink, ctx) {
      const s = ensureMarcusState(state);
      if (!cue) return null;

      // Fair WorkLink learning ONLY (onBossCue fires strictly AFTER Marcus's 260ms perception delay!)
      const attackId = cue.attackId || cue.id;
      const now = (ctx && ctx.time) || 0;
      const learnWeight = (state.ai && state.ai.callLearnWeight) || 0.35;
      const intel =
        worklink && typeof worklink.getAttackIntel === 'function'
          ? worklink.getAttackIntel(attackId, learnWeight, now)
          : null;

      // If Boss spams the exact same move 3+ times, Marcus notes it in his MetricPad doc
      // and commits to a lateral roll (still genuinely baitable by Margit delays/feints!).
      if (intel && intel.isSpamAlert) {
        if (s.metricPadCounterCalls < 2) {
          s.metricPadCounterCalls += 1;
          emitCallout(
            state,
            ctx,
            now,
            'worklink_learn_spam',
            'Saw that telegraph on the call. Patched my funnel, boys!',
            3.5,
            'emp_03_call_learn'
          );
        }
        return {
          overrideResponse: 'roll',
          dir: s.curveSign > 0 ? 'right' : 'left',
          delay: 0,
        };
      }

      return null;
    },

    onTakeDamage(state, hitInfo, ctx) {
      const s = ensureMarcusState(state);
      const now = (hitInfo && typeof hitInfo.time === 'number' ? hitInfo.time : ctx && ctx.time) || 0;
      const activeId = state.activeAttack ? state.activeAttack.id : null;

      const punishedDuringOrAfterLunge =
        activeId === 'viral_lunge' ||
        activeId === 'funnel_cross_dash' ||
        activeId === 'burn_rate_double_lunge' ||
        now - s.lastLungeEndTime <= 0.9;

      if (hitInfo && (hitInfo.isHazard || hitInfo.source === 'hazard')) {
        s.hazardLessonLearned = true;
      }

      s.conversionStreak = 0;

      if (punishedDuringOrAfterLunge) {
        s.consecutiveLungePunishes += 1;
        s.tiltLevel = clamp(s.tiltLevel + 0.34, 0, 1);

        // THE SIGNATURE TWIST: Punish Variant A twice (once on Run 2+ / Acting CEO) -> Variant B Pivot!
        if (
          s.abVariant === MARCUS_VARIANTS.A &&
          s.consecutiveLungePunishes >= s.variantBThreshold
        ) {
          s.abVariant = MARCUS_VARIANTS.B;
          s.lastVariantSwitchTime = now;
          if (!s.pivotAnnounced) {
            s.pivotAnnounced = true;
            emitCallout(
              state,
              ctx,
              now,
              'variant_b_pivot',
              'Minor bounce rate! Pivoting to Variant B!',
              0,
              'emp_03_combat_2',
              true
            );
            emitEvent(ctx, {
              type: 'employee:state',
              subtype: 'variant_b_pivot',
              employeeId: state.id || 'emp-03-marcus',
              employeeName: 'Marcus',
              x: state.x,
              z: state.z,
              detail: { reason: 'lunge_punished', punishes: s.consecutiveLungePunishes },
            });
          }
        }
      } else {
        s.tiltLevel = clamp(s.tiltLevel + 0.14, 0, 1);
      }

      syncVisualFlags(state, s);
    },

    onDealDamage(state, hitInfo, ctx) {
      const s = ensureMarcusState(state);
      const now = (hitInfo && typeof hitInfo.time === 'number' ? hitInfo.time : ctx && ctx.time) || 0;
      s.currentAttackLanded = true;

      const attackId = (hitInfo && hitInfo.attackId) || (state.activeAttack && state.activeAttack.id);
      if (
        attackId === 'viral_lunge' ||
        attackId === 'funnel_cross_dash' ||
        attackId === 'burn_rate_double_lunge'
      ) {
        s.lungeHits += 1;
        s.lungeWhiffs = 0;
        s.consecutiveLungePunishes = Math.max(0, s.consecutiveLungePunishes - 1);
        s.conversionStreak += 1;

        if (s.conversionStreak === 2) {
          emitCallout(
            state,
            ctx,
            now,
            'conversion_streak',
            'Zero-friction conversion! Ten-X funnel!',
            3.0
          );
        }
      }

      syncVisualFlags(state, s);
    },

    onHazardDestroyed(state, hazard, ctx) {
      const s = ensureMarcusState(state);
      if (hazard && hazard.owner !== 'employee') {
        s.hazardLessonLearned = true;
      }
      syncVisualFlags(state, s);
    },

    onPhase2Shift(state, worldView, ctx) {
      const s = ensureMarcusState(state);
      if (s.phase2ShockDone) return;
      s.phase2ShockDone = true;
      s.abVariant = MARCUS_VARIANTS.B;
      s.phase2HeroicLungePending = true;
      s.tiltLevel = 1.0;

      const now = (worldView && worldView.time) || 0;
      emitCallout(
        state,
        ctx,
        now,
        'phase2_shock',
        'Six wings?! That was not in the Q four deck!',
        0,
        'emp_03_p2_react',
        true
      );
      syncVisualFlags(state, s);
    },
  },

  // @11 src/contracts/employee.js optional customBehavior bridge
  customBehavior(aiCtx) {
    if (!aiCtx || !aiCtx.state || !aiCtx.worldView) return null;
    return employeeDef.hooks.evaluateCustomAction(aiCtx.state, aiCtx.worldView, aiCtx);
  },
};

export default employeeDef;
