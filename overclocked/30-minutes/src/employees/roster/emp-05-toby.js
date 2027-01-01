/**
 * Employee #05: Toby Brooks — Product Manager (3.5 yrs, Badge #31088)
 *
 * Archetype: The Mid-Game Greatshield-Poke Wall ("The Q4 Alignment Wall")
 * Core Human Flaw: Over-trusts his towering Q4 Roadmap Greatshield (holds L1
 * instead of rolling, eats grabs early, bleeds stamina under heavy/multi-hit
 * pressure into a dramatic sticky-note Guard Break, and reflexively fires a
 * baitable Elden-Ring-style Guard Counter "Per My Last Email" after blocks).
 *
 * PURE HEADLESS ES MODULE — ZERO Three.js, ZERO DOM, ZERO Math.random().
 * Compatible with both @51 (ai-brain.js / employee-ai-architecture v2)
 * and @11 (src/contracts/employee.js).
 */

const STICKY_NOTE_LABELS = Object.freeze(['P0', 'Q4', 'ALIGN', 'SCOPE', 'SYNC', 'SHIP']);
const GUARD_ARC_DEG = 145;
const GUARD_ARC_RAD = (GUARD_ARC_DEG * Math.PI) / 180;

/** Deterministic tiny PRNG fallback if ctx.rng is not supplied. */
function nextRand(state, ctx) {
  if (ctx && typeof ctx.rng === 'function') return ctx.rng();
  if (ctx && ctx.rng && typeof ctx.rng.next === 'function') return ctx.rng.next();
  const c = state.custom || (state.custom = {});
  c._seed = ((c._seed ?? 56051337) * 1664525 + 1013904223) >>> 0;
  return c._seed / 4294967296;
}

/**
 * Safe event emitter compatible with ai-brain ctx.emit(type, payload),
 * legacy ctx.events.push(event), and state.events.
 */
function emitEvent(ctx, state, event) {
  if (!event || !event.type) return;
  if (ctx && typeof ctx.emit === 'function') {
    const { type, ...payload } = event;
    ctx.emit(type, payload);
    return;
  }
  if (ctx && Array.isArray(ctx.events)) {
    ctx.events.push(event);
    return;
  }
  if (state && Array.isArray(state.events)) {
    state.events.push(event);
  }
}

/** Shared deduplicated block-impact handler (shed sticky notes + arm Guard Counter!). */
function recordShieldBlockImpact(state, c, impactMetric, attackId, ctx, simTime) {
  if (simTime - (c.lastBlockEventTime ?? -999) < 0.04) return;
  c.lastBlockEventTime = simTime;
  c.blocksLanded += 1;
  c.lastBlockedAttackId = attackId || null;

  // Shed 1 sticky note on medium/heavy block, 2 on colossal slam
  const shed = impactMetric >= 32 ? 2 : impactMetric >= 12 ? 1 : 0;
  if (shed > 0 && c.stickyNotes > 0) {
    c.stickyNotes = Math.max(0, c.stickyNotes - shed);
    c.shieldHeat = Math.min(1, 1 - c.stickyNotes / c.maxStickyNotes);
    emitEvent(ctx, state, {
      type: 'employee:state',
      subtype: 'toby_sticky_shed',
      employeeId: employeeDef.id,
      employeeName: employeeDef.name,
      x: state.x,
      z: state.z,
      detail: {
        remainingNotes: c.stickyNotes,
        shedCount: shed,
        label: STICKY_NOTE_LABELS[c.stickyNotes] || 'P0',
      },
    });
  }

  // Arm Elden-Ring-style Guard Counter ("Per My Last Email") if Toby still has stamina!
  if (!state.isGuardBroken && !state.isExhausted && state.stamina >= 24 && c.guardCounterCooldown <= 0) {
    c.guardCounterWindow = 0.78;
    c.guardCounterReactDelay = 0.17 + nextRand(state, ctx) * 0.06; // 170–230ms human reaction
  }
}

/** Shortest signed angle delta in [-PI, PI]. */
function angleDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Read WorkLink grab threat safely across contract versions & WorkLinkLearning.
 * Guard against sample-size-1 distortion (1st grab of the run = 1/1 = 100%):
 * watching employees need >= 2 observed grab attempts (or >= 1 landed grab)
 * before WorkLink warns Toby to stop trusting his Greatshield!
 */
function readWorklinkGrabThreat(worklink, learnWeight = 0.55) {
  if (!worklink) return { grabAttempts: 0, grabHits: 0, grabRate: 0, warned: false };
  const h = worklink.habits || null;
  if (h && typeof h.grabAttempts === 'number') {
    const attempts = Number(h.grabAttempts || 0);
    const hits = Number(h.grabHits || 0);
    const total = Math.max(1, Number(h.totalAttacks || 1));
    const rate = attempts / total;
    const warned = hits >= 1 || (attempts >= 2 && rate >= 0.24);
    return { grabAttempts: attempts, grabHits: hits, grabRate: rate, warned };
  }
  const fallbackRate = Number(
    typeof worklink.grabRate === 'number'
      ? worklink.grabRate
      : typeof worklink.getGrabRate === 'function'
        ? worklink.getGrabRate()
        : worklink.stats?.grabRate ?? 0
  );
  return {
    grabAttempts: fallbackRate >= 0.3 ? 2 : 0,
    grabHits: 0,
    grabRate: fallbackRate,
    warned: fallbackRate >= 0.30,
  };
}

/** Read WorkLink top spammed attack info safely across Map & plain-object implementations. */
function readWorklinkSpamInfo(worklink, attackId, learnWeight = 0.55, simTime = 0) {
  if (!worklink || !attackId) return { timesSeen: 0, spamCount: 0, confidence: 0 };
  if (typeof worklink.getAttackIntel === 'function') {
    const intel = worklink.getAttackIntel(attackId, learnWeight, simTime);
    if (intel) return intel;
  }
  const entry =
    (worklink.attacks instanceof Map ? worklink.attacks.get(attackId) : worklink.attacks?.[attackId]) ||
    (worklink.byAttack && worklink.byAttack[attackId]) ||
    (worklink.callMemory && worklink.callMemory[attackId]) ||
    null;
  if (!entry) return { timesSeen: 0, spamCount: 0, confidence: 0 };
  return {
    timesSeen: Number(entry.timesSeen ?? entry.uses ?? 0),
    spamCount: Number(entry.spamCount ?? entry.recentTimes?.length ?? entry.timesSpamRepeated ?? 0),
    confidence: Number(entry.confidence ?? entry.familiarity ?? 0),
  };
}

/** Canonical Phase-1 / Base attack kit (5 moves). */
const BASE_ATTACKS = [
  {
    id: 'sprint_spear_poke',
    name: 'Scope Creep Poke',
    kind: 'light',
    minRange: 0.0,
    maxRange: 4.1,
    windup: 0.24,
    active: 0.14,
    recovery: 0.26,
    damage: 30,
    poiseDamage: 12,
    staminaCost: 13,
    lungeSpeed: 3.2,
    hitArc: 0.95,
    hitRange: 4.2,
    cooldown: 0.40,
    blocksWhileAttacking: true, // Classic Greatshield shield-poke!
    shieldPokeReduction: 0.65,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: ['double_scope_poke'],
    animState: 'shield_poke',
    projectile: null,
    deployable: null,
  },
  {
    id: 'double_scope_poke',
    name: 'Sprint Extension',
    kind: 'light',
    minRange: 0.0,
    maxRange: 4.5,
    windup: 0.27,
    active: 0.15,
    recovery: 0.38,
    damage: 32,
    poiseDamage: 16,
    staminaCost: 15,
    lungeSpeed: 4.4,
    hitArc: 1.00,
    hitRange: 4.6,
    cooldown: 0.75,
    blocksWhileAttacking: false, // Over-extends past shield rim — punishable!
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'attack_heavy',
    projectile: null,
    deployable: null,
  },
  {
    id: 'guard_counter_thrust',
    name: 'Per My Last Email',
    kind: 'counter',
    minRange: 0.0,
    maxRange: 5.2,
    windup: 0.34,
    active: 0.17,
    recovery: 0.50, // Big punish if Boss baits block & follows up with delay/grab!
    damage: 76,
    poiseDamage: 32,
    staminaCost: 24,
    lungeSpeed: 7.4,
    hitArc: 1.15,
    hitRange: 5.3,
    cooldown: 1.25,
    blocksWhileAttacking: false,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'guard_counter_glint',
    projectile: null,
    deployable: null,
  },
  {
    id: 'aggressive_timeline_bash',
    name: 'Aggressive Timeline',
    kind: 'lunge',
    minRange: 3.4,
    maxRange: 10.2,
    windup: 0.44,
    active: 0.36,
    recovery: 0.52, // Heavy skid recovery if Boss sidesteps or interrupts tail!
    damage: 68,
    poiseDamage: 34,
    staminaCost: 24,
    lungeSpeed: 11.6,
    hitArc: 1.40,
    hitRange: 3.6,
    cooldown: 2.4,
    blocksWhileAttacking: true, // Shield-first freight-train charge!
    shieldPokeReduction: 0.75,
    hyperArmor: true, // Shrugs off light taps during shoulder bash; loses to grabs/heavy!
    clearsHazards: false,
    tethersBoss: false,
    chainTo: ['sprint_spear_poke'],
    animState: 'shield_charge',
    projectile: null,
    deployable: null,
  },
  {
    id: 'laser_pointer_ping',
    name: 'Quick Ping',
    kind: 'ranged',
    minRange: 6.2,
    maxRange: 16.0,
    windup: 0.34,
    active: 0.12,
    recovery: 0.34,
    damage: 28,
    poiseDamage: 12,
    staminaCost: 14,
    lungeSpeed: 0.0,
    hitArc: 0.50,
    hitRange: 16.0,
    cooldown: 1.9,
    blocksWhileAttacking: false,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'attack_ranged',
    projectile: {
      speed: 20.0,
      radius: 0.38,
      lifetime: 1.2,
      damage: 28,
      poiseDamage: 12,
      color: '#10b981',
      kind: 'roadmap_dart',
      homing: 0.0,
    },
    deployable: null,
  },
];

/** Run 4+ ("Q2 Re-Org: Agile Pivot Greatbow + Spear") bonus anti-keep-away shot. */
const RUN4_GREATBOW_ATTACK = {
  id: 'okr_greatarrow',
  name: 'Q2 OKR Greatarrow',
  kind: 'ranged',
  minRange: 6.5,
  maxRange: 17.0,
  windup: 0.58, // Readable kneel-and-draw tell so Boss can rush or beam-trade!
  active: 0.14,
  recovery: 0.56,
  damage: 68,
  poiseDamage: 28,
  staminaCost: 26,
  lungeSpeed: -1.2, // Slight recoil step
  hitArc: 0.40,
  hitRange: 17.0,
  cooldown: 4.0,
  blocksWhileAttacking: false,
  hyperArmor: false,
  clearsHazards: false,
  tethersBoss: false,
  chainTo: [],
  animState: 'greatbow_shot',
  projectile: {
    speed: 23.0,
    radius: 0.42,
    lifetime: 1.0,
    damage: 68,
    poiseDamage: 28,
    color: '#34d399',
    kind: 'okr_greatarrow',
    homing: 0.0,
  },
  deployable: null,
};

/** Build @11 src/contracts/employee.js compatible `moves` mirror from `attacks`. */
function toContractMoves(attacks) {
  return attacks.map((atk) => ({
    id: atk.id,
    name: atk.name,
    kind: atk.kind === 'counter' ? 'heavy' : atk.kind,
    range: atk.maxRange,
    windupSec: atk.windup,
    activeSec: atk.active,
    recoverySec: atk.recovery,
    damage: atk.damage,
    poiseDamage: atk.poiseDamage,
    staminaCost: atk.staminaCost,
    cooldownSec: atk.cooldown,
    isCombo: Boolean(atk.chainTo && atk.chainTo.length > 0),
    maxChain: atk.chainTo && atk.chainTo.length > 0 ? 2 : 1,
    animId: atk.animState,
  }));
}

export const employeeDef = {
  // === IDENTITY & ROSTER (@51 + @11 dual-compatible) ===
  id: 'emp-05-toby',
  index: 5,
  order: 5,
  isSecret: false,
  secretTrigger: null,
  name: 'Toby',
  fullName: 'Toby Brooks',
  role: 'Product Manager',
  title: 'Product Manager',
  department: 'Product Management',
  tenure: '3.5 yrs',
  tenureMonths: 42,
  badgeNumber: '#31088',
  tier: 'mid',
  expectedFlaw: 'over_block',
  forcesPhase2: false,

  // === TOP-LEVEL MIRRORS FOR @11 src/contracts/employee.js ===
  maxHp: 360,
  maxStamina: 100,
  moveSpeed: 5.2,
  sprintSpeed: 8.2,
  flasks: 2,

  // === CORE COMBAT STATS (1:1 synced to @6 notes/soulslike-combat-spec.md) ===
  stats: {
    maxHp: 360,             // Exact @6 spec: 3–5 clean unblocked/guard-broken Boss hits; tanky ONLY if Boss slaps shield!
    maxStamina: 100,        // Exact @6 spec baseline
    staminaRegen: 34,       // Exact @6 spec baseline; drops to 35% while holding Greatshield up!
    staminaRegenDelay: 0.55,
    exhaustedDuration: 1.35,// Exact @6 spec
    poise: 52,              // Sturdy upright posture, broken cleanly by heavy slams & grabs
    moveSpeed: 5.2,         // Slightly heavier equip-load stride behind Greatshield
    sprintSpeed: 8.2,
    sprintStaminaPerSec: 18,
    radius: 0.54,
    flasks: 2,              // Exact @6 spec: 2 Matcha-Espresso tumblers (Run 1)
    flaskHealFraction: 0.45,// Exact @6 spec: +45% maxHp (162 HP) at 0.85s mark!
    flaskHealAmount: 162,
    flaskDuration: 1.70,    // Exact @6 spec: 0.85s interruptible windup + 0.85s recovery
    flaskHealAt: 0.50,
  },

  // === DEFENSE PROFILE (Heavy Greatshield Turtle) ===
  defense: {
    rollClass: 'heavy',     // Authentic clunky fat-roll when forced to dodge grabs/P2!
    rollSpeed: 9.0,
    rollDuration: 0.73,
    rollIFramesStart: 0.03,
    rollIFramesEnd: 0.33,   // 0.30s (18f) i-frames per @6 spec
    rollRecovery: 0.40,     // 0.40s (24f) roll-catchable tail per @6 spec!
    rollStaminaCost: 22,    // Exact @6 spec
    canBlock: true,
    guardArcDeg: GUARD_ARC_DEG,
    guardArcRad: GUARD_ARC_RAD,
    blockDamageMult: 0.12,  // Absorbs 88% of front-arc blockable chip!
    blockStaminaMult: 0.55, // Heavy slams (55 poise -> 30 stam) break him cleanly in 2–3 blows; light spam gets walled!
    shieldUpRegenMult: 0.42,// Holding shield up slows stamina regen to 42% (classic Souls!)
    blockRangedChargesCapacitor: false,
    guardBreakDuration: 1.60, // Kneeling sticky-note explosion punish window (@6/@8 spec!)
    guardBreakDamageMult: 1.50,
    canParry: false,
    parryWindup: 0.14,
    parryActive: 0.16,
    parryRecovery: 0.46,
    parryStaminaCost: 20,
    canBlink: false,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (ZERO INPUT READING — synced w/ @6 + @8 + @51 + @11) ===
  ai: {
    // @51 + @6 + @11 unified reaction & learning aliases (zero dropped fields!)
    perceptionDelay: 0.235,
    reactionDelayMs: 235,   // Exact @6 spec: 235ms human visual reaction (NEVER < 140ms!)
    reactionDelaySec: 0.235,
    reactionJitterMs: 25,
    timingErrorStd: 0.10,
    naiveWindupGuess: 0.46,
    delayReadSkill: 0.42,   // Holds guard through early windup; still fooled by extreme delays/feints
    backRollBias: 0.42,
    strafeDodgeSkill: 0.14,
    staminaReserve: 0.20,   // Exact @6 spec: 20% stamina reserve
    panicRollChance: 0.14,  // Doesn't panic-roll — panic-BLOCKS!
    greedFactor: 0.32,      // Cautious 1–2 pokes, eager to fire Guard Counter!
    maxPunishHits: 2,
    preferredRange: 3.4,    // Optimal Greatshield + Sprint Spear poke range
    activeEdgeRange: 5.8,
    healThreshold: 0.45,
    healSafeDist: 9.2,      // Backpedals shield-first to ~9.2m before dropping shield to sip
    healDiscipline: 0.52,
    fakeHealChance: 0.0,    // Unlocked slightly in Run 7+
    blockTendency: 0.78,    // Core signature flaw: strongly prefers Greatshield over rolling!
    parryTendency: 0.0,
    grabBaitTendency: 0.0,
    oneTrickBias: 0.22,
    learningWeight: 0.55,   // Exact @6 spec: 0.55 WorkLink learning weight
    callLearnWeight: 0.55,
    learningRate: 0.55,
    oodSensitivity: 0.25,
    openingObserveSec: 1.6, // Brief cautious "let's align on scope" shield-up probe
    phase2ShockDuration: 1.35,
    phase2ShockSec: 1.35,   // Stunned by 6 liquid-cooled wings ("NOT in the spec!")
    aggression: 0.68,
    flankBias: 0.30,        // Circles frontally behind shield rather than reckless back-flanking
    antiPassiveRate: 1.32,  // Advances steadily shield-first + Shield Bash + Quick Ping vs passive CEO
    bowAtStart: false,

    // @11 contract fields (100% consistent)
    skillTier: 5,
    dodgeAccuracy: 0.62,
    delayVulnerability: 0.56,
    panicRollTendency: 0.14,
    greedTendency: 0.32,
    parrySkill: 0.0,
    feintSusceptibility: 0.60,
    primaryFlaw: 'shield_turtle',
  },

  // === HERO MOVESET (@51 `attacks` + @11 `moves`) ===
  attacks: BASE_ATTACKS,
  moves: toContractMoves(BASE_ATTACKS),

  // === RUN 2+ / RUN 4+ ("Q2 RE-ORG") / RUN 7+ / RUN 9+ OVERRIDES ===
  // ZERO maxHp inflation (per @4 charter & prompt: harder via tactics, moves & learning, NEVER HP bloat!)
  runOverrides: {
    2: {
      note: 'All-Hands VOD Review — tighter flask discipline, faster WorkLink uptake, watches for grab baits.',
      statsPatch: { flasks: 3 },
      aiPatch: {
        perceptionDelay: 0.218,
        reactionDelayMs: 218,
        reactionDelaySec: 0.218,
        learningWeight: 0.65,
        callLearnWeight: 0.65,
        learningRate: 0.65,
        healDiscipline: 0.62,
      },
    },
    4: {
      note: 'Q2 Re-Org Loadout — Agile Pivot Folding Greatbow + Sprint Spear (punishes keep-away!).',
      statsPatch: { flasks: 3, moveSpeed: 5.5 },
      defensePatch: { rollClass: 'medium', rollRecovery: 0.27, blockStaminaMult: 0.60 },
      aiPatch: {
        perceptionDelay: 0.205,
        reactionDelayMs: 205,
        reactionDelaySec: 0.205,
        blockTendency: 0.66,
        learningWeight: 0.72,
        callLearnWeight: 0.72,
        learningRate: 0.72,
        preferredRange: 4.2,
      },
      extraAttacks: [RUN4_GREATBOW_ATTACK],
    },
    7: {
      note: 'Thermal Throttle Crisis — Cryo-Matcha Tumbler & disciplined Guard-Counter pacing.',
      statsPatch: { flasks: 3, staminaRegen: 38 },
      aiPatch: {
        perceptionDelay: 0.192,
        reactionDelayMs: 192,
        reactionDelaySec: 0.192,
        fakeHealChance: 0.18,
        delayReadSkill: 0.58,
      },
      extraAttacks: [RUN4_GREATBOW_ATTACK],
    },
    9: {
      note: 'Hostile Board Takeover — Triple-Tempered Roadmap Shield & pre-hardened grab awareness.',
      statsPatch: { flasks: 3, staminaRegen: 40 },
      defensePatch: { rollClass: 'medium', blockStaminaMult: 0.55, guardBreakDuration: 1.45 },
      aiPatch: {
        perceptionDelay: 0.180,
        reactionDelayMs: 180,
        reactionDelaySec: 0.180,
        blockTendency: 0.58,
        delayReadSkill: 0.66,
        learningWeight: 0.85,
        callLearnWeight: 0.85,
        learningRate: 0.85,
      },
      extraAttacks: [RUN4_GREATBOW_ATTACK],
    },
  },

  // === ACTING CEO NEMESIS PROMOTION (if Toby beat Boss last run — tactical escalation, ZERO HP bloat!) ===
  actingCeoOverride: {
    title: 'Acting CEO (Pending Alignment)',
    badgeText: 'ACTING CEO // Q4',
    statsPatch: { flasks: 3 },
    aiPatch: {
      perceptionDelay: 0.205,
      reactionDelayMs: 205,
      reactionDelaySec: 0.205,
      aggression: 0.66,
      learningWeight: 0.70,
      callLearnWeight: 0.70,
    },
    introLine: 'Quick leadership update — I am keeping the chair until Q4 alignment closes.',
  },

  // === VISUAL DESCRIPTOR (synced 1:1 with @65 employee-appearance-bible.md & @11) ===
  visual: {
    // @51 / @65 fields
    archetype: 'product_manager',
    height: 1.78,
    build: 'medium',
    palette: {
      primary: '#2b3a4d',   // Slate-navy crewneck sweater
      secondary: '#b5a285', // Khaki chinos
      accent: '#10b981',    // Verdant emerald PM // ROADMAP lanyard & Gantt bars
      skin: '#e5b898',
      hair: '#6a4c36',      // Neat side-part light-brown
    },
    outfit: 'navy_sweater_collar_chinos',
    headgear: 'earpiece',
    weaponModel: 'sprint_spear',
    offhandModel: 'roadmap_greatshield',
    flaskModel: 'matcha_espresso_tumbler',
    lanyardText: 'PM // ROADMAP',
    customStates: [
      'greatshield_guard',
      'shield_poke',
      'guard_counter_glint',
      'guard_broken',
      'shield_charge',
      'fat_roll',
      'greatbow_shot',
      'exhausted_pant',
      'flask_heal',
    ],

    // @11 contract mirror fields
    outfitStyle: 'pm_sweater_chinos',
    primaryColor: '#2b3a4d',
    accentColor: '#10b981',
    hairColor: '#6a4c36',
    weaponType: 'greatshield_spear',
    offhandType: 'greatshield',
    heightScale: 1.02,
  },

  // === DIALOGUE, WORKLINK CALLOUTS & CHAIR TAKEOVER (@51 + @11 + @78 + @91) ===
  // Strictly safe corporate/keynote satire; voice actor 'chris' per @91 casting matrix.
  dialogue: {
    voiceActor: 'chris',
    entrance: 'Before we sunset my role, let us align on Q4 deliverables.',
    elevatorIntro: [
      'Before we sunset my role, let us align on Q4 deliverables.',
      'I put thirty minutes on your calendar for this. Nobody declined.',
    ],
    combatBarks: [
      'Marked out of scope.',
      'Per my last email!',
      'Flagging that as a P0 blocker.',
      'Pulling this into the current sprint!',
      'Let us table that swing for Q1.',
    ],
    guardCounterBark: [
      'Per my last email!',
      'Circling back with high priority!',
    ],
    guardBreakBark: [
      'Blocked by dependencies! Need a second!',
      'My Q4 roadmap — completely shattered!',
    ],
    exhaustedBark: [
      'Low bandwidth... need a quick sync...',
      'Blocked by dependencies! Need a second!',
    ],
    healBark: [
      'Quick bio break — circling back.',
      'Grabbing a quick matcha refill, hold my action items.',
    ],
    healLine: 'Quick bio break — circling back.',
    phase2Shock: [
      'Six cooling wings?! That was NOT in the product spec!',
      'Who approved copper busbars without a product review?!',
    ],
    phase2Reaction: 'Six cooling wings?! That was NOT in the product spec!',
    defeated: [
      'Moving myself... to the icebox...',
      'Go ahead... mark my ticket... won’t fix.',
    ],
    eliminatedLine: 'Moving myself... to the icebox...',
    chairTakeover: [
      'Hey team, quick sync. Executive leadership is now on a quarterly roadmap. Action item one: everyone is rehired, pending a brief three-hour alignment workshop. Let us take this online!',
    ],
    defeatBossLine:
      'Hey team, quick sync. Executive leadership is now on a quarterly roadmap. Action item one: everyone is rehired, pending a brief three-hour alignment workshop. Let us take this online!',
    learningCallout: 'Flagging that chair spin as a P0 blocker for everyone still on the call.',
    worklinkLearnLines: {
      spam: ['Adding {attackName} to the P0 backlog — stop feeding it, hold block or flank!'],
      delay: ['Timeline slipped — {attackName} has a delayed ship date, do NOT roll early!'],
      grab: ['Red flag everyone: he is bypassing roadmaps with grabs! Roll sideways!'],
      healPunish: ['Do not step away for matcha in neutral — wait for his chair to lock up!'],
      feinted: ['Wait — he shipped EARLY?! That was NOT in the sprint review!'],
      ood: ['Unscoped feature! Logging an urgent spike on that attack!'],
    },
  },

  // === SIGNATURE PURE-SIM HOOKS (ZERO Three.js / ZERO DOM / ZERO Input-Reading!) ===
  hooks: {
    /** Initialize Toby's custom Greatshield state cleanly at fight start. */
    onInit(state, ctx) {
      const runNumber = Number(ctx?.runNumber ?? ctx?.runCount ?? 1);
      const isActingCeo = Boolean(ctx?.isActingCeo || ctx?.nemesisId === 'emp-05-toby');
      const worklinkGrab = readWorklinkGrabThreat(ctx?.worklinkMemory ?? ctx?.worklink);

      state.custom = {
        _seed: (56051337 + runNumber * 7919) >>> 0,
        runNumber,
        isActingCeo,
        stickyNotes: STICKY_NOTE_LABELS.length, // 6 neon sticky notes on Greatshield
        maxStickyNotes: STICKY_NOTE_LABELS.length,
        guardCounterWindow: 0,       // Active golden-glint counter readiness timer
        guardCounterReactDelay: 0,   // Human reaction delay before firing Guard Counter
        guardCounterCooldown: 0,
        grabsEaten: 0,
        blocksLanded: 0,
        guardBreaksSuffered: 0,
        flankHitsTaken: 0,
        trustsShieldVsGrab: !worklinkGrab.warned && runNumber < 9,
        p0Escalated: false,          // Triggers <= 55% HP ("Pulling this into the current sprint!")
        p2SawShift: false,
        lastGuardBrokenFlag: false,
        passivePressureTimer: 0,
        hasGreatbow: runNumber >= 4,
        lastBlockedAttackId: null,
        lastBlockEventTime: -999,
        prevHp: state.hp,
        prevStamina: state.stamina,
        wasBlockingLastTick: false,
        shieldHeat: 0,               // 0..1 visual heat & wobble as sticky notes shed
      };

      // Expose diegetic shield cues to @65 visual-rig.js
      if (state.visualFlags) {
        state.visualFlags.blocking = false;
        state.visualFlags.guardBroken = false;
        state.visualFlags.shieldStickyNotes = STICKY_NOTE_LABELS.length;
        state.visualFlags.shieldHeat = 0;
        state.visualFlags.guardCounterGlint = false;
        state.visualFlags.isActingCeo = isActingCeo;
        state.visualFlags.actingCeo = isActingCeo;
        state.visualFlags.actingCeoAura = isActingCeo;
        state.visualFlags.hasGreatbow = runNumber >= 4;
      }
    },

    /** Per-tick 60Hz pure simulation update for Greatshield physics & tells. */
    onUpdate(state, worldView, dt, ctx) {
      const c = state.custom;
      if (!c) return;
      const simTime = Number(ctx?.time ?? state.time ?? 0);

      // 0. Authentic Greatshield Shield-Poke & Shield-Bash active guard frames!
      // Keeps frontal guard active during windup & active frames of shield-up moves.
      if (state.state === 'attack' && state.activeAttack && state.activeAttack.blocksWhileAttacking) {
        const guardCutoff = Number(state.activeAttack.windup ?? 0.3) + Number(state.activeAttack.active ?? 0.14);
        state.isBlocking = (state.moveElapsed ?? 0) <= guardCutoff;
      }

      // 0b. Live block-impact detection (ai-brain.applyHit returns early on BLOCKED before onTakeDamage!)
      const isHoldingBlock = Boolean(state.isBlocking || state.state === 'block' || state.state === 'BLOCKING');
      const isGuardBrokenNow = Boolean(
        state.isGuardBroken || state.state === 'guard_broken' || state.state === 'GUARD_BROKEN'
      );
      if ((isHoldingBlock || c.wasBlockingLastTick) && !isGuardBrokenNow && state.state !== 'roll') {
        const stamDrop = (c.prevStamina ?? state.stamina) - state.stamina;
        const hpDrop = (c.prevHp ?? state.hp) - state.hp;
        if (stamDrop >= 8 && hpDrop > 0 && hpDrop <= 40) {
          const bossAtkId = worldView?.boss?.activeAttack?.attackId || worldView?.boss?.activeAttack?.id || null;
          recordShieldBlockImpact(state, c, stamDrop, bossAtkId, ctx, simTime);
        }
      }

      // 1. Decay Guard-Counter timers
      if (c.guardCounterCooldown > 0) c.guardCounterCooldown = Math.max(0, c.guardCounterCooldown - dt);
      if (c.guardCounterReactDelay > 0) c.guardCounterReactDelay = Math.max(0, c.guardCounterReactDelay - dt);
      if (c.guardCounterWindow > 0) {
        c.guardCounterWindow = Math.max(0, c.guardCounterWindow - dt);
      }

      // 2. Authentic Dark Souls / Elden Ring SHIELD-UP STAMINA REGEN PENALTY!
      // Holding a Greatshield up slows stamina regeneration (34/s -> ~14/s) ONLY when
      // stamina is actively regenerating (staminaRegenDelay <= 0) — NEVER actively draining!
      if (
        isHoldingBlock &&
        state.state === 'block' &&
        (state.staminaRegenDelay ?? 0) <= 0 &&
        state.stamina < state.maxStamina
      ) {
        const baseRegen = Number(employeeDef.stats.staminaRegen || 34);
        const slowdown = baseRegen * (1 - employeeDef.defense.shieldUpRegenMult) * dt;
        const floor = Math.min(state.stamina, Math.max(15, c.prevStamina ?? 15));
        state.stamina = Math.max(floor, state.stamina - slowdown * 0.65);
      }

      // 3. Detect Guard-Break transition & recovery (sticky-note explosion + re-sticking)
      if (isGuardBrokenNow && !c.lastGuardBrokenFlag) {
        c.lastGuardBrokenFlag = true;
        c.guardBreaksSuffered += 1;
        c.stickyNotes = 0;
        c.shieldHeat = 1.0;
        c.guardCounterWindow = 0;
        emitEvent(ctx, state, {
          type: 'employee:state',
          subtype: 'guard_broken',
          employeeId: employeeDef.id,
          employeeName: employeeDef.name,
          x: state.x,
          z: state.z,
          detail: {
            stickyBurst: true,
            guardBreaksSuffered: c.guardBreaksSuffered,
            bark: employeeDef.dialogue.guardBreakBark[
              c.guardBreaksSuffered % employeeDef.dialogue.guardBreakBark.length
            ],
          },
        });
      } else if (!isGuardBrokenNow && c.lastGuardBrokenFlag) {
        c.lastGuardBrokenFlag = false;
        // Re-sticks 4 fresh sticky notes onto his frosted-glass shield when standing back up!
        c.stickyNotes = Math.min(c.maxStickyNotes, 4);
        c.shieldHeat = 0.25;
      }

      // 4. Sub-55% HP "Current Sprint Escalation" ("Pulling this into the current sprint!")
      const hpRatio = state.maxHp > 0 ? state.hp / state.maxHp : 1;
      if (!c.p0Escalated && hpRatio <= 0.55 && hpRatio > 0) {
        c.p0Escalated = true;
        emitEvent(ctx, state, {
          type: 'employee:state',
          subtype: 'p0_escalation',
          employeeId: employeeDef.id,
          employeeName: employeeDef.name,
          x: state.x,
          z: state.z,
          detail: { bark: 'Pulling this into the current sprint!' },
        });
      }

      // 5. Track passive keep-away Boss distance (anti-keep-away enforcement)
      const boss = worldView && worldView.boss;
      if (boss) {
        const dx = boss.x - state.x;
        const dz = boss.z - state.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 7.6) {
          c.passivePressureTimer += dt;
        } else {
          c.passivePressureTimer = Math.max(0, c.passivePressureTimer - dt * 1.5);
        }
      }

      // 6. Cool shieldHeat gently when not blocking
      if (!isHoldingBlock && !isGuardBrokenNow) {
        const targetHeat = 1 - c.stickyNotes / c.maxStickyNotes;
        c.shieldHeat += (targetHeat - c.shieldHeat) * Math.min(1, dt * 2.5);
      }

      // 7. Sync visual flags for @65 visual-rig.js
      if (state.visualFlags) {
        state.visualFlags.shieldStickyNotes = c.stickyNotes;
        state.visualFlags.shieldHeat = Math.max(0, Math.min(1, c.shieldHeat));
        state.visualFlags.guardCounterGlint = c.guardCounterWindow > 0;
        state.visualFlags.p0Escalated = c.p0Escalated;
        state.visualFlags.isActingCeo = c.isActingCeo;
        state.visualFlags.actingCeo = c.isActingCeo;
        state.visualFlags.customState = c.guardCounterWindow > 0
          ? 'guard_counter_glint'
          : isGuardBrokenNow
            ? 'guard_broken'
            : isHoldingBlock
              ? 'greatshield_guard'
              : null;
      }

      // Snapshot vitals for next-tick block detection
      c.prevHp = state.hp;
      c.prevStamina = state.stamina;
      c.wasBlockingLastTick = isHoldingBlock;
    },

    /**
     * React ONLY to delayed VisibleCue delivered by ai-brain.js after Toby's
     * human reactionDelayMs (~235ms). ZERO frame-0 input reading!
     */
    onBossCue(state, cue, worklink, ctx) {
      const c = state.custom;
      if (!c || !cue) return null;

      // Never override while incapacitated
      if (state.isExhausted || state.isGuardBroken || state.isGrabbed) return null;

      const isGrab = Boolean(
        cue.isGrab ||
        cue.isUnblockable ||
        cue.category === 'grab' ||
        cue.kind === 'grab' ||
        (typeof cue.attackId === 'string' && cue.attackId.includes('grab'))
      );

      const isGroundAoe = Boolean(
        cue.dangerShape === 'RING' ||
        cue.dangerShape === 'TRIANGLE' ||
        cue.category === 'aoe' ||
        cue.category === 'ground_zone' ||
        cue.isGroundZone
      );

      const learnW = Number(state.ai?.learningWeight ?? employeeDef.ai.learningWeight ?? 0.55);
      const intel = readWorklinkSpamInfo(worklink, cue.attackId || cue.id, learnW, Number(ctx?.time ?? ctx?.simTime ?? 0));
      const worklinkGrab = readWorklinkGrabThreat(worklink, learnW);

      // Update grab awareness fairly from what he's actually seen on the call (>=2 attempts or >=1 hit) or eaten!
      if (worklinkGrab.warned || c.grabsEaten >= 1) {
        c.trustsShieldVsGrab = false;
      }

      // 1. SIGNATURE HUMAN FLAW: Turtle instinct vs Unblockable Grabs!
      if (isGrab) {
        if (c.trustsShieldVsGrab) {
          // Real greatshield-player mistake: freezes in L1 guard against first Pink-Slip Grab!
          return {
            overrideResponse: 'block',
            delay: 0.0,
            reason: 'toby_turtle_grab_mistake',
          };
        }
        // Once burned by a grab (or warned by WorkLink), switches to clunky Heavy Fat-Roll!
        // Compute a true lateral { x, z } unit vector relative to Boss (matches ai-brain._startRoll)!
        const bossPos = ctx?.worldView?.boss || cue.origin;
        let latDir = null;
        if (bossPos && Number.isFinite(bossPos.x) && Number.isFinite(bossPos.z)) {
          const dx = bossPos.x - state.x;
          const dz = bossPos.z - state.z;
          const len = Math.max(0.001, Math.hypot(dx, dz));
          const sign = nextRand(state, ctx) < 0.5 ? 1 : -1;
          latDir = { x: (dz / len) * sign, z: (-dx / len) * sign };
        }
        return {
          overrideResponse: 'roll',
          dir: latDir,
          delay: 0.04,
          reason: 'toby_adapted_grab_fatroll',
        };
      }

      // 2. Floor / Ground-Zone AoEs (Coolant Ignite, Thermal Floor, Hockey-Stick Pillars):
      // Early on he tries to shield-tank them unless he's seen them >=2 times on WorkLink!
      if (isGroundAoe) {
        const knowsGroundBypasses = intel.timesSeen >= 2 || c.flankHitsTaken >= 2 || c.p2SawShift;
        if (knowsGroundBypasses && state.stamina >= 28) {
          const bossPos = ctx?.worldView?.boss || cue.origin;
          let awayDir = null;
          if (bossPos && Number.isFinite(bossPos.x) && Number.isFinite(bossPos.z)) {
            const dx = state.x - bossPos.x;
            const dz = state.z - bossPos.z;
            const len = Math.max(0.001, Math.hypot(dx, dz));
            awayDir = { x: dx / len, z: dz / len };
          }
          return {
            overrideResponse: 'roll',
            dir: awayDir,
            delay: 0.06,
            reason: 'toby_avoid_ground_aoe',
          };
        }
        if (state.stamina >= 35) {
          return {
            overrideResponse: 'block',
            delay: 0.0,
            reason: 'toby_shield_tank_aoe',
          };
        }
        return null;
      }

      // 3. Anti-Spam WorkLink Guard + Counterplay:
      // If Boss spams the SAME linear swing/projectile >=3 times, Toby confidently blocks
      // (or flanks if stamina is tight) to trigger his golden Guard Counter!
      const staminaRatio = state.maxStamina > 0 ? state.stamina / state.maxStamina : 0;
      if (intel.spamCount >= 3 && staminaRatio >= 0.38) {
        return {
          overrideResponse: 'block',
          delay: 0.0,
          reason: 'toby_worklink_guard_counter_setup',
        };
      }

      // 4. General Greatshield Turtle reflex: if stamina >= 30% and not heavily pressured,
      // prefers raising the Q4 Roadmap Greatshield over fat-rolling!
      if (staminaRatio >= 0.30 && nextRand(state, ctx) < (c.p0Escalated ? 0.68 : 0.78)) {
        return {
          overrideResponse: 'block',
          delay: 0.0,
          reason: 'toby_default_greatshield',
        };
      }

      return null;
    },

    /**
     * Bespoke mid-combat actions:
     * (A) Elden-Ring-style "Per My Last Email" Guard Counter right after blocking!
     * (B) Anti-Keep-Away "Aggressive Timeline" Shield-Bash Charge or Run 4+ OKR Greatarrow!
     * (C) Acting CEO Nemesis opening Shield-Charge!
     */
    evaluateCustomAction(state, worldView, ctx) {
      const c = state.custom;
      const boss = worldView && worldView.boss;
      if (!c || !boss) return null;
      if (state.isExhausted || state.isGuardBroken || state.isGrabbed) return null;

      const dist = Math.hypot(boss.x - state.x, boss.z - state.z);
      const bossAttack = boss.activeAttack || null;
      const bossGrabbing = Boolean(
        bossAttack && (bossAttack.isGrab || bossAttack.isUnblockable || bossAttack.category === 'grab')
      );

      // (A) GUARD COUNTER REFLEX ("Per My Last Email")
      // Fires after blocking a Boss hit + 0.18s human confirmation beat!
      // Intentionally BAITABLE: if Boss cancels/chains into a delayed hit 2 or grab,
      // Toby still commits to his lunging counter-thrust if he didn't spot a grab yet!
      if (
        c.guardCounterWindow > 0 &&
        c.guardCounterReactDelay <= 0 &&
        c.guardCounterCooldown <= 0 &&
        dist <= 5.2 &&
        state.stamina >= 26 &&
        !bossGrabbing
      ) {
        c.guardCounterWindow = 0;
        c.guardCounterCooldown = 1.25;
        emitEvent(ctx, state, {
          type: 'employee:state',
          subtype: 'guard_counter',
          employeeId: employeeDef.id,
          employeeName: employeeDef.name,
          x: state.x,
          z: state.z,
          detail: {
            attackId: 'guard_counter_thrust',
            bark: employeeDef.dialogue.guardCounterBark[
              c.blocksLanded % employeeDef.dialogue.guardCounterBark.length
            ],
          },
        });
        return {
          type: 'attack',
          attackId: 'guard_counter_thrust',
          reason: 'toby_guard_counter',
        };
      }

      // (B) ANTI-KEEP-AWAY PRESSURE: Stop passive rolling/kiting CEO!
      const bossIsPassive = Boolean(
        (boss.passiveTimer && boss.passiveTimer > 1.2) || c.passivePressureTimer > 1.25
      );
      if (bossIsPassive && dist >= 6.0 && state.stamina >= 32) {
        // Run 4+ Agile Pivot Greatbow shot at long distance!
        if (c.hasGreatbow && dist >= 7.2 && dist <= 16.5 && nextRand(state, ctx) < 0.55) {
          c.passivePressureTimer = 0.2;
          return {
            type: 'attack',
            attackId: 'okr_greatarrow',
            reason: 'toby_run4_greatbow_anti_keepaway',
          };
        }
        // Shield-up freight-train charge ("Aggressive Timeline") at mid-long distance!
        if (dist <= 9.6 && nextRand(state, ctx) < (c.p0Escalated ? 0.72 : 0.58)) {
          c.passivePressureTimer = 0.0;
          return {
            type: 'attack',
            attackId: 'aggressive_timeline_bash',
            reason: 'toby_shield_charge_anti_keepaway',
          };
        }
        // Quick Pointer Ping harass at very long range
        if (dist <= 15.5) {
          c.passivePressureTimer = 0.35;
          return {
            type: 'attack',
            attackId: 'laser_pointer_ping',
            reason: 'toby_quick_ping_anti_keepaway',
          };
        }
      }

      // (C) CRISPLY PUNISH BOSS STAGGER, RECOVERY & LAZY NEUTRAL WITH SHIELD-POKES!
      const bossStaggered = boss.state === 'STAGGERED' || boss.actionState === 'STAGGERED';
      const bossRecovering = Boolean(boss.isRecovering || boss.state === 'RECOVERY' || boss.actionState === 'RECOVERY');
      if (bossStaggered && dist <= 5.2 && state.stamina >= 26) {
        return {
          type: 'attack',
          attackId: 'guard_counter_thrust',
          reason: 'toby_stagger_heavy_punish',
        };
      }
      if (bossRecovering && dist <= 4.3 && state.stamina >= 30 && !bossAttack) {
        // Punishes sloppy recoveries with heavy Guard Counter if huge opening, else crisp Shield-Poke!
        if (Number(boss.recoveryRemaining ?? 0) >= 0.72 && state.stamina >= 44 && nextRand(state, ctx) < 0.55) {
          return {
            type: 'attack',
            attackId: 'guard_counter_thrust',
            reason: 'toby_heavy_recovery_punish',
          };
        }
        return {
          type: 'attack',
          attackId: c.p0Escalated && dist <= 4.5 && nextRand(state, ctx) < 0.45
            ? 'double_scope_poke'
            : 'sprint_spear_poke',
          reason: 'toby_recovery_shield_poke_punish',
        };
      }
      // Classic Elden Ring Greatshield-Poke pressure: if Boss hovers passively right in spear range
      // without swinging and Toby isn't mid-guard hold, poke through the raised Greatshield!
      if (
        !bossAttack &&
        state.state !== 'block' &&
        dist <= 4.0 &&
        state.stamina >= 52 &&
        (state.moveCooldowns?.sprint_spear_poke ?? 0) <= 0
      ) {
        return {
          type: 'attack',
          attackId: 'sprint_spear_poke',
          reason: 'toby_neutral_shield_poke',
        };
      }

      return null;
    },

    /**
     * Track blocked hits (shed sticky notes + arm Guard Counter!), grabs eaten
     * (teach him to stop trusting shield vs grabs!), back-arc flanks, and baited counters!
     */
    onTakeDamage(state, hitInfo, ctx) {
      const c = state.custom;
      if (!c || !hitInfo) return;

      const blocked = Boolean(hitInfo.blocked || hitInfo.wasBlocked);
      const isGrab = Boolean(hitInfo.isGrab || hitInfo.damageType === 'GRAB' || hitInfo.kind === 'grab');
      const rawDamage = Number(hitInfo.rawDamage ?? hitInfo.damage ?? 0);

      // Case 1: Clean Block on the Q4 Roadmap Greatshield (if engine routes blocks here too)
      if (blocked) {
        const simTime = Number(ctx?.time ?? state.time ?? 0);
        recordShieldBlockImpact(state, c, rawDamage * 0.45, hitInfo.attackId, ctx, simTime);
        return;
      }

      // Case 2: Unblocked Grab landed — shatter Toby's naive shield confidence!
      if (isGrab) {
        c.grabsEaten += 1;
        c.guardCounterWindow = 0;
        c.trustsShieldVsGrab = false;
        emitEvent(ctx, state, {
          type: 'worklink:adapt',
          reason: 'grab',
          attackId: hitInfo.attackId || 'pink_slip_grab',
          attackName: hitInfo.attackName || 'Pink-Slip Grab',
          speakerId: employeeDef.id,
          speakerName: employeeDef.name,
          text:
            c.grabsEaten === 1
              ? 'HR! That grab bypassed my entire Q4 roadmap! Rolling next time!'
              : 'Stop blocking grabs — he is pulling everyone offline!',
          confidence: Math.min(1, 0.55 + c.grabsEaten * 0.25),
          dodgeBoost: 0.22,
        });
        return;
      }

      // Case 3: Boss baited Toby's Guard Counter ("Per My Last Email") and caught him mid-lunge!
      const activeAtkId = state.activeAttack && (state.activeAttack.id || state.activeAttack);
      if (activeAtkId === 'guard_counter_thrust' || c.guardCounterWindow > 0) {
        c.guardCounterWindow = 0;
        emitEvent(ctx, state, {
          type: 'worklink:feinted',
          reason: 'timing_feint',
          attackId: hitInfo.attackId || 'combo_followup',
          attackName: hitInfo.attackName || 'Follow-Up',
          victimId: employeeDef.id,
          victimName: employeeDef.name,
          text: 'Wait — that was NOT the end of the email thread?!',
        });
      }

      // Case 4: Check if Boss hit Toby cleanly from behind his 145° Greatshield arc!
      if (typeof hitInfo.originX === 'number' && typeof hitInfo.originZ === 'number') {
        const toHitYaw = Math.atan2(hitInfo.originX - state.x, hitInfo.originZ - state.z);
        const rel = Math.abs(angleDiff(toHitYaw, state.yaw || 0));
        if (rel > GUARD_ARC_RAD * 0.5) {
          c.flankHitsTaken += 1;
        }
      }
    },

    /** Track successful hits by Toby (dry corporate taunt feedback). */
    onDealDamage(state, hitInfo, ctx) {
      const c = state.custom;
      if (!c || !hitInfo) return;
      if (hitInfo.attackId === 'guard_counter_thrust') {
        emitEvent(ctx, state, {
          type: 'employee:state',
          subtype: 'toby_guard_counter_hit',
          employeeId: employeeDef.id,
          employeeName: employeeDef.name,
          x: state.x,
          z: state.z,
          detail: { bark: 'As noted in my previous email.' },
        });
      }
    },

    /** Phase 2 Silicon Seraph shock — Toby drops his clipboard/shield in disbelief! */
    onPhase2Shift(state, worldView, ctx) {
      const c = state.custom;
      if (!c) return;
      c.p2SawShift = true;
      c.guardCounterWindow = 0;
      // Drops shield trust slightly against airborne 6-wing AoEs so he starts fat-rolling beams/floors
      c.trustsShieldVsGrab = false;
      emitEvent(ctx, state, {
        type: 'employee:state',
        subtype: 'phase2_shock',
        employeeId: employeeDef.id,
        employeeName: employeeDef.name,
        x: state.x,
        z: state.z,
        detail: {
          bark: employeeDef.dialogue.phase2Shock[0],
        },
      });
    },
  },
};

export const employee = employeeDef;
export default employeeDef;
