/**
 * Employee #07 — Darius Grant, Staff Security Engineer (7 years tenure, Badge #09811)
 * Dept 6 (@employees) — Owned by Session 58
 *
 * Pure headless Native ES Module (.js) — ZERO Three.js, ZERO DOM, ZERO browser globals.
 * Verified end-to-end against real `src/employees/ai-brain.js` (60Hz) and `worklink-learning.js`.
 *
 * Archetype: Sekiro / PvP Active-Parry Veteran ("Zero-Trust Katana + Honeypot Mindgame")
 *  - Fair human visual perception: 190ms latency + seeded jitter (ZERO frame-0 input reading!).
 *  - Active Zero-Trust Katana Deflect ("Verify Payload") on parriable melee swings ->
 *    terrifying "Revoke Root" Parry Riposte (175 dmg crit, pushing Boss fast toward Phase 2!).
 *  - Authentic DELAYED-SWING vulnerability: when Boss holds/delays a swing past Darius's
 *    WorkLink-learned or naive timing, Darius's parry active window expires early into native
 *    `parry_whiff` ("AUTH TIMEOUT" amber flash for 0.40s -> 1.30x counter-hit + `worklink:feinted`!).
 *  - Signature "Honeypot" Grab-Bait: holds provocative mid-range parry guard (`state: 'honeypot'`)
 *    to bait Pink-Slip Grab, then executes an exact backward Air-Gap Roll out of grab reach
 *    straight into "Zero-Day Iaido Draw" counter-punish! (Countered by delayed sweeps,
 *    ranged wafers/lasers, or floor AoEs catching his backstep landing!)
 *  - Disciplined 25% stamina reserve — cracked by layered multi-beat pressure or his subtle
 *    human flaw: "Audit Momentum" (brief post-parry swagger committing 1 extra follow-up cut).
 *  - Tactical Chaff Firewall disengage (`chaff_smoke`) before sipping his Encrypted Cold-Brew Canteen.
 *  - ZERO HP bloat across runs: Run 2 ("VOD Review"), Run 5 ("Red-Team Darius" Shadow-Feint
 *    Iaido + 3-token fan), Run 9 ("Kernel Zero-Day" WAF Signature Blacklist), and Acting CEO
 *    Nemesis escalate strictly through moves, tactics, flask discipline & WorkLink intel.
 */

const UNPARRYABLE_CATEGORIES = new Set([
  'grab',
  'command_grab',
  'aoe',
  'ground',
  'floor',
  'beam',
  'laser',
  'barrage',
  'projectile',
  'missile',
  'overhead',
  'overhead_drop',
  'rack_drop',
  'suction',
  'ultimate',
  'nova',
]);

function nextRandom(ctx, state) {
  const rng = ctx?.rng ?? ctx;
  if (typeof rng === 'function') return rng();
  if (rng && typeof rng.next === 'function') return rng.next();
  if (rng && typeof rng.random === 'function') return rng.random();
  const s = state || { _seed: 0x5d17a3 };
  s._seed = (Math.imul(s._seed || 0x5d17a3, 1664525) + 1013904223) >>> 0;
  return s._seed / 0x100000000;
}

function getBossVectors(empState, boss) {
  const dx = (boss?.x ?? 0) - (empState?.x ?? 0);
  const dz = (boss?.z ?? 0) - (empState?.z ?? 0);
  const dist = Math.hypot(dx, dz);
  const inv = dist > 0.001 ? 1 / dist : 0;
  const fx = dx * inv;
  const fz = dz * inv;
  const sign = empState?.strafeSign || 1;
  // Perpendicular lateral unit vector
  const lx = fz * sign;
  const lz = -fx * sign;
  return { dx, dz, dist, fx, fz, lx, lz };
}

function isTelegraphUnparryable(cue) {
  if (!cue) return true;
  if (cue.isGrab || cue.isUnblockable) return true;
  if (cue.isParryable === false) return true;
  const cat = String(cue.category || cue.kind || '').toLowerCase();
  if (UNPARRYABLE_CATEGORIES.has(cat)) return true;
  const shape = String(cue.threatShape || cue.dangerShape || '').toLowerCase();
  if (shape === 'beam' || shape === 'ring' || shape === 'barrage' || shape === 'multi_zone') {
    return true;
  }
  const id = String(cue.attackId || cue.id || cue.name || '').toLowerCase();
  if (
    id.includes('grab') ||
    id.includes('laser') ||
    id.includes('beam') ||
    id.includes('quake') ||
    id.includes('barrage') ||
    id.includes('meteor') ||
    id.includes('rack') ||
    id.includes('coolant') ||
    id.includes('thermal') ||
    id.includes('supernova') ||
    id.includes('maelstrom') ||
    id.includes('monolith') ||
    id.includes('skybeam') ||
    id.includes('hockey') ||
    id.includes('oven')
  ) {
    return true;
  }
  // Explicitly parryable melee sweeps (e.g. Chair Cleave, Flat-Org Combo, Frame-Gen, Wafer Judgment)
  // may have wide reach (>= 4.2m) that harnesses tag as isAoE — allow Darius to parry them!
  if (cue.isParryable === true) return false;
  return Boolean(cue.isAoE);
}

function isGrabCue(cue) {
  if (!cue) return false;
  if (cue.isGrab) return true;
  const cat = String(cue.category || cue.kind || '').toLowerCase();
  const id = String(cue.attackId || cue.id || cue.name || '').toLowerCase();
  return cat.includes('grab') || id.includes('grab') || id.includes('pink-slip') || id.includes('reorg');
}

function isPhantomFrameCue(cue) {
  const id = String(cue?.attackId || cue?.id || cue?.name || '').toLowerCase();
  return id.includes('frame-gen') || id.includes('frame_gen') || id.includes('phantom');
}

function emitSimEvent(ctx, type, payload) {
  if (!ctx) return;
  if (typeof ctx.emit === 'function') {
    // EmployeeBrain._makeCtx provides emit(type, payload)
    ctx.emit(type, payload);
  } else if (Array.isArray(ctx.events)) {
    ctx.events.push({ type, ...payload });
  }
}

function emitCallout(ctx, cs, text, subtype = 'combat', cooldownSec = 3.2) {
  if (!text || cs.calloutCooldown > 0) return;
  cs.calloutCooldown = cooldownSec;
  emitSimEvent(ctx, 'employee_callout', {
    employeeId: 'emp-07-darius',
    employeeName: 'Darius',
    name: 'Darius',
    kind: subtype,
    text,
  });
}

function ensureCustomState(empState) {
  const shared = empState.custom || empState.customState || {};
  empState.custom = shared;
  empState.customState = shared;
  if (!shared._dariusInit) {
    shared._dariusInit = true;
    shared._seed = 7192026;
    shared.runLevel = 1;
    shared.actingCeo = false;
    shared.mode = 'zero_trust'; // 'zero_trust' | 'incident_response' | 'red_team'
    shared.honeypotTimer = 0;
    shared.honeypotCooldown = 3.0;
    shared.honeypotSuccessCount = 0;
    shared.pendingRiposte = false;
    shared.riposteWindowTimer = 0;
    shared.pendingHoneypotCounter = false;
    shared.honeypotCounterTimer = 0;
    shared.parryWhiffTimer = 0;
    shared.parrySuccessFlashTimer = 0;
    shared.auditMomentumTimer = 0; // subtle human crack: post-parry swagger!
    shared.chaffCooldown = 0;
    shared.feintCooldown = 4.2;
    shared.phase2Recalibrating = 0;
    shared.seenPhantomFrames = 0;
    shared.consecutiveSameBossMove = 0;
    shared.lastBossAttackId = null;
    shared.blacklistedAttackId = null;
    shared.lastCueKey = null;
    shared.localTimingMemory = Object.create(null);
    shared.totalParriesLanded = 0;
    shared.totalParriesWhiffed = 0;
    shared.calloutCooldown = 0;
    shared.lastBossPos = { x: 0, z: -6 };
  }
  return shared;
}

function syncCustomVisualFlags(empState, cs) {
  if (!empState.visualFlags || typeof empState.visualFlags !== 'object') {
    empState.visualFlags = {};
  }
  const vf = empState.visualFlags;
  // Custom Darius flags (never fight ai-brain's core parryStance/parryWhiff/parrySuccess!)
  vf.parryGlint = Boolean(empState.isParrying || cs.honeypotTimer > 0 || cs.pendingRiposte);
  vf.authTimeout = empState.state === 'parry_whiff' || cs.parryWhiffTimer > 0;
  vf.honeypotBait = cs.honeypotTimer > 0 || empState.state === 'honeypot';
  vf.iaidoReady = cs.pendingRiposte || cs.pendingHoneypotCounter;
  vf.auditMomentum = cs.auditMomentumTimer > 0;
  vf.incidentResponse = cs.mode === 'incident_response';
  vf.redTeamMode = cs.mode === 'red_team';
  vf.signatureBlacklisted = Boolean(cs.blacklistedAttackId);
  vf.blacklistedAttackId = cs.blacklistedAttackId || null;

  if (cs.parrySuccessFlashTimer > 0) vf.customState = 'parry_success';
  else if (empState.state === 'parry_whiff' || cs.parryWhiffTimer > 0) vf.customState = 'parry_whiff';
  else if (cs.honeypotTimer > 0 || empState.state === 'honeypot') vf.customState = 'parry_stance';
  else if (cs.pendingRiposte || cs.pendingHoneypotCounter) vf.customState = 'iaido_draw';
  else vf.customState = null;
}

function queryWorkLink(worklink, attackId, learnWeight, simTime) {
  if (!worklink) {
    return {
      timesSeen: 0,
      expectedRelease: null,
      confidence: 0,
      isOOD: true,
      isConditioned: false,
      isSpamAlert: false,
      grabAlertness: 0,
    };
  }
  const intel =
    attackId && typeof worklink.getAttackIntel === 'function'
      ? worklink.getAttackIntel(attackId, learnWeight, simTime)
      : null;
  const habits =
    typeof worklink.getHabitModifiers === 'function'
      ? worklink.getHabitModifiers(learnWeight)
      : null;

  return {
    timesSeen: intel?.timesSeen ?? 0,
    expectedRelease: intel?.expectedRelease ?? null,
    confidence: intel?.effectiveConfidence ?? intel?.confidence ?? 0,
    isOOD: intel?.isOOD ?? true,
    isConditioned: Boolean(intel?.isConditioned),
    isSpamAlert: Boolean(intel?.isSpamAlert),
    grabAlertness: habits?.grabAlertness ?? 0,
  };
}

const DARIUS_ATTACKS = [
  {
    id: 'packet_sniff',
    name: 'Zero-Trust Slash',
    kind: 'light',
    minRange: 0.0,
    maxRange: 3.5,
    range: 3.5,
    windup: 0.22,
    windupSec: 0.22,
    active: 0.12,
    activeSec: 0.12,
    recovery: 0.24,
    recoverySec: 0.24,
    damage: 32, // @6 spec: Emp Light 24-32
    poiseDamage: 10,
    staminaCost: 13,
    lungeSpeed: 4.8,
    hitArc: 1.65,
    hitRange: 3.6,
    cooldown: 0.38,
    cooldownSec: 0.38,
    isCombo: true,
    maxChain: 2,
    chainTo: ['packet_verify_followup'],
    animState: 'attack_light',
    animId: 'attack_light',
    vfxCue: 'katana_slash_cyan',
    projectile: null,
    deployable: null,
  },
  {
    id: 'packet_verify_followup',
    name: 'Handshake Double-Cut',
    kind: 'light',
    minRange: 0.0,
    maxRange: 3.6,
    range: 3.6,
    windup: 0.20,
    windupSec: 0.20,
    active: 0.12,
    activeSec: 0.12,
    recovery: 0.28,
    recoverySec: 0.28,
    damage: 32, // @6 spec: Emp Light 24-32
    poiseDamage: 12,
    staminaCost: 13,
    lungeSpeed: 5.0,
    hitArc: 1.70,
    hitRange: 3.7,
    cooldown: 0.55,
    cooldownSec: 0.55,
    chainTo: [],
    animState: 'attack_light_combo',
    animId: 'attack_light_combo',
    vfxCue: 'katana_cross_cyan',
    projectile: null,
    deployable: null,
  },
  {
    id: 'revoke_root',
    name: 'Revoke Root (Parry Riposte)',
    kind: 'counter',
    minRange: 0.0,
    maxRange: 5.4,
    range: 5.4,
    windup: 0.14,
    windupSec: 0.14,
    active: 0.15,
    activeSec: 0.15,
    recovery: 0.30,
    recoverySec: 0.30,
    damage: 195, // @6 spec: Parry/Stance Crit 170-200!
    poiseDamage: 55,
    staminaCost: 14,
    lungeSpeed: 12.5,
    hitArc: 1.70,
    hitRange: 5.0,
    cooldown: 0.70,
    cooldownSec: 0.70,
    isRiposte: true,
    chainTo: ['packet_verify_followup'], // Audit Momentum can tempt 1 extra slash!
    animState: 'iaido_draw',
    animId: 'iaido_draw',
    vfxCue: 'katana_riposte_burst',
    projectile: null,
    deployable: null,
  },
  {
    id: 'zero_day_lunge',
    name: 'Zero-Day Iaido Draw',
    kind: 'lunge',
    minRange: 3.0,
    maxRange: 8.8,
    range: 8.8,
    windup: 0.34,
    windupSec: 0.34,
    active: 0.16,
    activeSec: 0.16,
    recovery: 0.40, // Clean sheath-recovery tail if side-pivoted or hyper-armored!
    recoverySec: 0.40,
    damage: 72, // @6 spec: Heavy/Lunge 60-78
    poiseDamage: 26,
    staminaCost: 22,
    lungeSpeed: 16.5,
    hitArc: 1.45,
    hitRange: 4.5,
    cooldown: 1.75,
    cooldownSec: 1.75,
    chainTo: [],
    animState: 'iaido_draw',
    animId: 'iaido_draw',
    vfxCue: 'iaido_cyan_dash',
    projectile: null,
    deployable: null,
  },
  {
    id: 'rate_limit_ping',
    name: 'Rate-Limit Hex Tokens',
    kind: 'ranged',
    minRange: 5.8,
    maxRange: 16.5,
    range: 16.5,
    windup: 0.22,
    windupSec: 0.22,
    active: 0.10,
    activeSec: 0.10,
    recovery: 0.24,
    recoverySec: 0.24,
    damage: 30, // @6 spec Light/Ranged poke; mercilessly punishes passive keep-away cheese!
    poiseDamage: 10,
    staminaCost: 12,
    lungeSpeed: 0.0,
    hitArc: 0.65,
    hitRange: 16.5,
    cooldown: 1.40,
    cooldownSec: 1.40,
    chainTo: [],
    animState: 'attack_ranged',
    animId: 'attack_ranged',
    vfxCue: 'hex_token_throw',
    projectile: {
      kind: 'hex_token',
      speed: 23.0,
      radius: 0.34,
      lifetime: 1.40,
      damage: 30,
      poiseDamage: 10,
      count: 2,
      spreadRad: 0.14,
      color: '#22d3ee',
      homing: 0.10,
    },
    deployable: null,
  },
  {
    id: 'firewall_chaff_step',
    name: 'Chaff Firewall Disengage',
    kind: 'deploy',
    minRange: 0.0,
    maxRange: 7.5,
    range: 7.5,
    windup: 0.15,
    windupSec: 0.15,
    active: 0.14,
    activeSec: 0.14,
    recovery: 0.24,
    recoverySec: 0.24,
    damage: 16,
    poiseDamage: 5,
    staminaCost: 14,
    lungeSpeed: -11.5, // Tactical back-hop disengage before Cold-Brew heal
    hitArc: 2.2,
    hitRange: 2.4,
    cooldown: 6.00,
    cooldownSec: 6.00,
    chainTo: [],
    animState: 'honeypot_backstep',
    animId: 'honeypot_backstep',
    vfxCue: 'chaff_smoke',
    projectile: null,
    deployable: {
      kind: 'chaff_smoke',
      radius: 2.2,
      armDelay: 0.05,
      duration: 2.4,
      maxActive: 1,
      damage: 0,
      color: '#06b6d4',
    },
  },
  {
    id: 'lockdown_cross_cut',
    name: 'Incident Response Cross-Cut',
    kind: 'heavy',
    minRange: 0.8,
    maxRange: 4.8,
    range: 4.8,
    windup: 0.38,
    windupSec: 0.38,
    active: 0.18,
    activeSec: 0.18,
    recovery: 0.44, // Heavy commitment recovery -> Boss punish opening!
    recoverySec: 0.44,
    damage: 78, // @6 spec: Heavy 60-78
    poiseDamage: 28,
    staminaCost: 24,
    lungeSpeed: 8.4,
    hitArc: 2.0,
    hitRange: 4.6,
    cooldown: 2.10,
    cooldownSec: 2.10,
    phase2Preferred: true,
    chainTo: [],
    animState: 'attack_heavy',
    animId: 'attack_heavy',
    vfxCue: 'katana_x_cleave_cyan',
    projectile: null,
    deployable: null,
  },
];

export const employeeDef = {
  // === IDENTITY & ROSTER (Aligned 1:1 with @51 v2 + @11 contracts + @78 dialogue.js) ===
  id: 'emp-07-darius',
  shortId: 'darius',
  voiceId: 'emp_07',
  index: 7,
  order: 7,
  isSecret: false,
  secretTrigger: null,
  name: 'Darius',
  fullName: 'Darius Grant',
  role: 'Staff Security Engineer',
  title: 'Staff Security Engineer',
  department: 'Information Security & Incident Response',
  tenure: '7 yrs',
  tenureMonths: 84,
  badgeNumber: '#09811',
  tier: 'late',
  expectedFlaw: 'parry_bait_delay',
  forcesPhase2: false, // Naturally forces Phase 2 ~65-85% of fights via parry ripostes & discipline

  // Top-level contract aliases (@11 src/contracts/employee.js)
  maxHp: 390,
  maxStamina: 100,
  moveSpeed: 6.1,
  sprintSpeed: 9.2,
  flasks: 3,

  // === CORE COMBAT STATS (1:1 with @6 notes/soulslike-combat-spec.md) ===
  stats: {
    maxHp: 390,              // Exact @6 spec for Darius (#07)
    maxStamina: 100,
    staminaRegen: 36,
    staminaRegenDelay: 0.45,
    exhaustedDuration: 1.35,
    poise: 46,
    moveSpeed: 6.1,
    sprintSpeed: 9.2,
    sprintStaminaPerSec: 18,
    radius: 0.50,
    flasks: 3,               // Encrypted Cold-Brew Canteen
    flaskHealFraction: 0.45, // +45% maxHp (~176 HP) at 0.85s mark
    flaskHealAmount: 176,
    flaskDuration: 1.70,     // Exact @6/@8 spec (0.85s interruptible windup + 0.85s recovery)
    flaskHealAt: 0.50,
  },

  // === ROLL / GUARD / PARRY CAPABILITIES ===
  defense: {
    rollClass: 'medium',     // Exact @6/@8 spec: 0.35s i-frames + 0.27s recovery
    rollSpeed: 10.6,
    rollDuration: 0.64,
    rollIFramesStart: 0.02,
    rollIFramesEnd: 0.37,
    rollRecovery: 0.27,
    rollStaminaCost: 22,
    canBlock: true,
    blockDamageMult: 0.20,
    blockStaminaMult: 0.60,
    guardBreakDuration: 1.60,
    guardBreakDamageMult: 1.50,
    canParry: true,
    parryWindup: 0.07,
    parryActive: 0.24,       // Crisp Sekiro deflect window — catches predictable melee cadence!
    parryRecovery: 0.38,     // Native `parry_whiff` amber AUTH TIMEOUT punish window (1.30x dmg)!
    parryStaminaCost: 14,
    canBlink: false,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (ZERO INPUT READING — 1:1 with @6/@8/@51 v2!) ===
  ai: {
    skillTier: 7,
    perceptionDelay: 0.19,   // 190ms canonical @6 spec
    reactionDelaySec: 0.19,
    reactionDelayMs: 190,
    reactionJitterMs: 20,
    timingErrorStd: 0.045,   // Sharp veteran deflect read; shrinks further via WorkLink intel
    naiveWindupGuess: 0.45,  // Unseen delayed swings bait early parry -> AUTH TIMEOUT!
    delayReadSkill: 0.72,
    delayVulnerability: 0.32,
    dodgeAccuracy: 0.84,
    backRollBias: 0.14,      // Rolls through/lateral rather than panic-rolling backward
    strafeDodgeSkill: 0.62,  // Walks around narrow swings for 0 stamina
    staminaReserve: 0.25,    // Exact @6 spec: 25% reserve floor
    staminaReserveRatio: 0.25,
    panicRollChance: 0.04,
    panicRollTendency: 0.04,
    greedFactor: 0.24,       // Disciplined 1-2 hit punishes (except Audit Momentum!)
    greedTendency: 0.24,
    maxPunishHits: 2,
    preferredRange: 4.0,
    activeEdgeRange: 5.5,
    healThreshold: 0.46,
    healSafeDist: 8.6,
    healDiscipline: 0.84,    // Waits for Boss recovery or pops Chaff Firewall before sipping
    fakeHealChance: 0.0,     // Darius owns Honeypot Grab-Bait (Gideon/Maren own fake-heal)
    blockTendency: 0.12,
    parryTendency: 0.78,
    parrySkill: 0.78,
    grabBaitTendency: 0.48,  // Signature Honeypot Grab-Bait frequency
    oneTrickBias: 0.0,
    learningWeight: 0.75,    // Exact @6 spec: 0.75 WorkLink learning weight
    callLearnWeight: 0.75,
    learningRate: 0.75,
    feintSusceptibility: 0.48,
    oodSensitivity: 0.20,
    openingObserveSec: 1.1,  // Crisp tactical scan before engaging
    phase2ShockDuration: 0.85,
    phase2ShockSec: 0.85,
    aggression: 0.84,
    flankBias: 0.74,
    antiPassiveRate: 1.50,
    bowAtStart: false,
    primaryFlaw: 'parry_bait_delay',
  },

  // === HERO MOVESET (dual-aliased as `attacks` & `moves`) ===
  attacks: DARIUS_ATTACKS,
  moves: DARIUS_ATTACKS,

  // === RUN 2+ / RUN 5 ("RED-TEAM DARIUS") / RUN 9 ESCALATIONS (ZERO HP BLOAT!) ===
  runOverrides: {
    2: {
      note: 'All-Hands VOD Review: sharper deflect timing & Honeypot reads (ZERO HP bloat).',
      aiPatch: {
        perceptionDelay: 0.178,
        reactionDelayMs: 178,
        reactionDelaySec: 0.178,
        timingErrorStd: 0.056,
        learningWeight: 0.82,
        callLearnWeight: 0.82,
      },
    },
    5: {
      note: 'Red-Team Darius Alt Build: Shadow-Feint Iaido flank cancels + 3-token fan bursts (ZERO HP bloat).',
      titleOverride: 'Principal Red-Team Lead',
      aiPatch: {
        perceptionDelay: 0.165,
        reactionDelayMs: 165,
        reactionDelaySec: 0.165,
        timingErrorStd: 0.048,
        delayReadSkill: 0.78,
        learningWeight: 0.88,
        callLearnWeight: 0.88,
        grabBaitTendency: 0.58,
        aggression: 0.78,
      },
      defensePatch: {
        parryActive: 0.22,
        parryRecovery: 0.36,
      },
      extraAttacks: [
        {
          id: 'shadow_feint_iaido',
          name: 'Red-Team Shadow Feint',
          kind: 'special',
          minRange: 3.0,
          maxRange: 7.4,
          range: 7.4,
          windup: 0.34,
          windupSec: 0.34,
          active: 0.15,
          activeSec: 0.15,
          recovery: 0.40,
          recoverySec: 0.40,
          damage: 68, // @6 spec Heavy 60-78
          poiseDamage: 24,
          staminaCost: 26,
          lungeSpeed: 13.5,
          flankAngleRad: 0.85,
          hitArc: 1.60,
          hitRange: 4.1,
          cooldown: 4.2,
          cooldownSec: 4.2,
          chainTo: ['packet_sniff'],
          animState: 'iaido_draw',
          animId: 'iaido_draw',
          vfxCue: 'red_team_feint_slash',
          projectile: null,
          deployable: null,
        },
      ],
    },
    9: {
      note: 'Hostile Board Takeover: Kernel-Level Zero-Day WAF Signature Blacklist (ZERO HP bloat).',
      statsPatch: {
        flasks: 4, // Tactical extra flask only — NEVER maxHp inflation!
      },
      aiPatch: {
        perceptionDelay: 0.155,
        reactionDelayMs: 155,
        reactionDelaySec: 0.155,
        timingErrorStd: 0.042,
        delayReadSkill: 0.84,
        learningWeight: 0.94,
        callLearnWeight: 0.94,
      },
    },
  },

  // === VISUAL DESCRIPTOR (Synced with @65 notes/employee-appearance-bible.md — ZERO trademarks!) ===
  visual: {
    archetype: 'security_veteran',
    outfitStyle: 'security_tactical',
    height: 1.81,
    heightScale: 1.03,
    build: 'athletic',
    primaryColor: '#16191f',
    accentColor: '#22d3ee',
    hairColor: '#111216',
    palette: {
      primary: '#16191f',    // Matte-obsidian tactical zip-hoodie
      secondary: '#262b35',  // Charcoal techwear trousers
      accent: '#22d3ee',     // Electric cyan zero-trust piping & blade hash strip
      warning: '#f59e0b',    // Amber AUTH TIMEOUT parry-whiff flash
      skin: '#6b442a',
      hair: '#111216',
    },
    outfit: 'tactical_zip_hoodie_cyan_piping',
    headgear: 'glasses',
    glassesStyle: 'rimless_blue_light',
    lanyard: 'hardware_crypto_key_lanyard',
    weaponType: 'katana',
    weaponModel: 'zero_trust_katana',
    offhandType: 'none',
    offhandModel: 'magnetic_hip_scabbard',
    flaskModel: 'encrypted_cold_brew_canteen',
    customStates: [
      'parry_stance',
      'parry_success',
      'parry_whiff',
      'iaido_draw',
      'honeypot_backstep',
      'chaff_smoke',
    ],
  },

  // === DRY CORPORATE-SECURITY DIALOGUE & WORKLINK CHAT (Synced 1:1 with src/data/dialogue.js!) ===
  dialogue: {
    voiceActor: 'harry',
    entrance: 'My badge still worked. Filed a P0 ticket on your penthouse door.',
    elevatorIntro: [
      'My badge still worked. Filed a P0 ticket on your penthouse door.',
      'Seven years securing your wafers, and you cut my access from a webcam.',
    ],
    actingCeoIntro: [
      'Temporary Acting CEO. Reviewing your security clearance in person.',
    ],
    callReaction: [
      'Did he seriously run a company-wide layoff without two-factor approval?',
      'Logging this entire call as an unauthorized insider threat.',
    ],
    combatBarks: [
      'Unverified payload. Rejected.',
      'Classic social engineering. Nice try.',
      'Did not pass code review.',
    ],
    learningCallout: 'Count two beats on the chair windup. And he reaches for the grab whenever you block.',
    worklinkLearnLines: {
      spam: [
        'Same payload again — {attackName} is signature-matched. Deflect on beat two.',
        'Repeated {attackName} pattern logged. Easy parry window.',
      ],
      delay: [
        'Count two beats on the chair windup. Hold deflect until the shoulder drops on {attackName}.',
        'Watch {attackName} — he is stalling the handshake by half a beat.',
      ],
      grab: [
        'He reaches for the grab whenever you block. Bait it and hop back.',
        'Classic social engineering on that grab. Do not stand still.',
      ],
      healPunish: [
        'He tracks flasks across the room. Pop chaff and wait for his recovery.',
      ],
      feinted: [
        'Okay. Non-standard timing. Logging that.',
        'Wait — he changed the release cadence mid-fight. Recalibrating.',
      ],
      ood: [
        'Unrecognized attack signature — shifting to defensive scan.',
      ],
    },
    parrySuccessBark: [
      'Unverified payload. Rejected.',
      'Access denied.',
      'Did not pass code review.',
    ],
    parryWhiffBark: [
      'Auth timeout—!',
      'Non-standard timing. Logging that.',
    ],
    honeypotBaitBark: [
      'Classic social engineering. Nice try.',
      'Honeypot triggered. Escalating privileges.',
    ],
    phantomFramesBark: [
      'Three hallucinated hitboxes?! Unverified frames!',
    ],
    blacklistBark: [
      'Signature blacklisted in the firewall. Try a new payload.',
    ],
    phase2Reaction: 'Unauthorized hardware escalation. Moving to incident response.',
    phase2Shock: [
      'Unauthorized hardware escalation. Moving to incident response.',
      'One hundred thirty-five kilowatts without a change ticket? Lockdown mode.',
    ],
    exhaustedBark: [
      'Rate-limited. Backing off.',
      'Need... a cool-down cycle...',
    ],
    healLine: 'Applying emergency patch.',
    healBark: [
      'Applying emergency patch.',
      'Applying hotfix.',
    ],
    eliminatedLine: 'Rotating my keys... on the way out...',
    defeated: [
      'Rotating my keys... on the way out...',
      'Ticket... closed... as will not fix...',
    ],
    defeatBossLine:
      'Attention all personnel. Zero-trust begins at the top. Mandatory hardware keys, no more unapproved kitchen ovens, and everyone gets their repos back. Call is now encrypted. Dismissed.',
    chairTakeover: [
      'Attention all personnel. Zero-trust begins at the top. Mandatory hardware keys, no more unapproved kitchen ovens, and everyone gets their repos back. Call is now encrypted. Dismissed.',
      'Root access revoked. Effective immediately, nobody ships to production from a leather chair.',
    ],
  },

  // === PURE-SIM SIGNATURE HOOKS (Strictly aligned 1:1 with src/employees/ai-brain.js!) ===
  hooks: {
    onInit(empState, ctx) {
      const cs = ensureCustomState(empState);
      const runNumber = ctx?.runNumber ?? ctx?.run ?? empState.runNumber ?? 1;
      const isActingCeo = Boolean(ctx?.isUsurper || ctx?.actingCeo || empState.isActingCeo);

      cs.runLevel = runNumber;
      cs.actingCeo = isActingCeo;
      cs.mode = runNumber >= 5 ? 'red_team' : 'zero_trust';
      cs.honeypotCooldown = runNumber >= 5 || isActingCeo ? 2.2 : 3.0;
      cs.parryWhiffTimer = 0;
      cs.parrySuccessFlashTimer = 0;
      cs.auditMomentumTimer = 0;
      cs.pendingRiposte = false;
      cs.pendingHoneypotCounter = false;

      // Acting CEO Nemesis tactical boost (ZERO HP bloat: +1 flask if not already granted by roster/index.js!)
      if (isActingCeo) {
        if (typeof empState.flasks === 'number' && empState.flasks <= employeeDef.stats.flasks) {
          empState.flasks += 1;
          empState.maxFlasks = Math.max(empState.maxFlasks || 0, empState.flasks);
        }
        emitCallout(ctx, cs, employeeDef.dialogue.actingCeoIntro[0], 'acting_ceo', 1.0);
      }

      // Run 5+ ("Red-Team Darius") upgrades Rate-Limit Hex Tokens to a 3-token fan burst!
      if (runNumber >= 5 && Array.isArray(empState.attacks)) {
        const ping = empState.attacks.find((a) => a.id === 'rate_limit_ping');
        if (ping && ping.projectile) {
          ping.projectile = { ...ping.projectile, count: 3, spreadRad: 0.20, speed: 21.0 };
        }
      }

      syncCustomVisualFlags(empState, cs);
    },

    onUpdate(empState, worldView, dt, ctx) {
      const cs = ensureCustomState(empState);
      const step = Math.max(0, dt || 0);

      if (worldView?.boss) {
        cs.lastBossPos.x = worldView.boss.x ?? cs.lastBossPos.x;
        cs.lastBossPos.z = worldView.boss.z ?? cs.lastBossPos.z;
      }

      if (cs.honeypotTimer > 0) cs.honeypotTimer = Math.max(0, cs.honeypotTimer - step);
      if (cs.honeypotCooldown > 0) cs.honeypotCooldown = Math.max(0, cs.honeypotCooldown - step);
      if (cs.riposteWindowTimer > 0) {
        cs.riposteWindowTimer = Math.max(0, cs.riposteWindowTimer - step);
        if (cs.riposteWindowTimer === 0) cs.pendingRiposte = false;
      }
      if (cs.honeypotCounterTimer > 0) {
        cs.honeypotCounterTimer = Math.max(0, cs.honeypotCounterTimer - step);
        if (cs.honeypotCounterTimer === 0) cs.pendingHoneypotCounter = false;
      }
      if (cs.parryWhiffTimer > 0) cs.parryWhiffTimer = Math.max(0, cs.parryWhiffTimer - step);
      if (cs.parrySuccessFlashTimer > 0) {
        cs.parrySuccessFlashTimer = Math.max(0, cs.parrySuccessFlashTimer - step);
      }
      if (cs.auditMomentumTimer > 0) cs.auditMomentumTimer = Math.max(0, cs.auditMomentumTimer - step);
      if (cs.chaffCooldown > 0) cs.chaffCooldown = Math.max(0, cs.chaffCooldown - step);
      if (cs.feintCooldown > 0) cs.feintCooldown = Math.max(0, cs.feintCooldown - step);
      if (cs.phase2Recalibrating > 0) cs.phase2Recalibrating = Math.max(0, cs.phase2Recalibrating - step);
      if (cs.calloutCooldown > 0) cs.calloutCooldown = Math.max(0, cs.calloutCooldown - step);

      // Subtle human flaw: Audit Momentum raises greed slightly when Boss is low HP (<28%)
      const boss = worldView?.boss;
      if (boss && boss.maxHp > 0 && boss.hp / boss.maxHp < 0.28 && cs.auditMomentumTimer <= 0.1) {
        cs.auditMomentumTimer = 0.8;
      }

      syncCustomVisualFlags(empState, cs);
    },

    /**
     * Canonical @51 ai-brain.js hook: called AFTER human perceptionDelay (190ms ± 22ms)!
     * Returns { overrideResponse, dir: {x, z} } or null to defer to ai-brain's fair solver.
     */
    onBossCue(empState, cue, worklink, ctx) {
      const cs = ensureCustomState(empState);
      if (!cue || empState.isExhausted || empState.state === 'dead' || empState.state === 'grabbed') {
        return null;
      }

      const simTime = ctx?.time ?? empState.time ?? 0;
      const bossRef = cue.origin || cs.lastBossPos;
      const { dist, fx, fz, lx, lz } = getBossVectors(empState, bossRef);
      const attackId = cue.attackId || cue.id || 'unknown';
      const cueKey = cue.key || `${attackId}:${Math.round((cue.startedAt ?? simTime) * 20)}`;

      // Track repetition for Run 9+ WAF Signature Blacklist
      if (cs.lastCueKey !== cueKey) {
        cs.lastCueKey = cueKey;
        if (cs.lastBossAttackId === attackId) {
          cs.consecutiveSameBossMove += 1;
        } else {
          cs.lastBossAttackId = attackId;
          cs.consecutiveSameBossMove = 1;
          if (cs.blacklistedAttackId && cs.blacklistedAttackId !== attackId) {
            cs.blacklistedAttackId = null;
          }
        }

        if (cs.runLevel >= 9 && cs.consecutiveSameBossMove >= 3 && !isTelegraphUnparryable(cue)) {
          if (cs.blacklistedAttackId !== attackId) {
            cs.blacklistedAttackId = attackId;
            emitCallout(ctx, cs, employeeDef.dialogue.blacklistBark[0], 'worklink_learn', 4.5);
          }
        }
      }

      // 1) HONEYPOT GRAB-BAIT PAYOFF!
      // Boss visually committed to a Grab or slow Lunge while Darius was flashing bait posture!
      if ((cs.honeypotTimer > 0 || empState.state === 'honeypot') && (isGrabCue(cue) || cue.category === 'lunge') && dist <= 7.8) {
        cs.honeypotTimer = 0;
        cs.honeypotSuccessCount += 1;
        cs.pendingHoneypotCounter = true;
        cs.honeypotCounterTimer = 1.05;
        const lines = employeeDef.dialogue.honeypotBaitBark;
        emitCallout(ctx, cs, lines[cs.honeypotSuccessCount % lines.length], 'honeypot', 3.0);
        emitSimEvent(ctx, 'employee:state', {
          subtype: 'honeypot_triggered',
          x: empState.x,
          z: empState.z,
          detail: { attackId, dist: Number(dist.toFixed(2)) },
        });
        syncCustomVisualFlags(empState, cs);
        // Exact unit vector stepping BACKWARD away from Boss grab reach (with slight lateral angle)
        const bx = -fx * 0.92 + lx * 0.39;
        const bz = -fz * 0.92 + lz * 0.39;
        return {
          overrideResponse: 'roll',
          dir: { x: bx, z: bz },
          reason: 'honeypot_grab_evade',
        };
      }

      // 2) UNPARRYABLE ATTACKS (Grabs, Floor AoEs, Beams, Racks, Missiles, Oven):
      // Darius knows Zero-Trust Katana cannot parry these -> Air-Gap Quickstep / Roll!
      if (isTelegraphUnparryable(cue)) {
        if (cs.honeypotTimer > 0) {
          // Boss called his Honeypot bluff with an AoE/beam/ranged sweep!
          cs.honeypotTimer = 0;
          syncCustomVisualFlags(empState, cs);
        }
        const threatRange = (cue.dangerRadius ?? cue.dangerLength ?? 6.5) + 1.8;
        if (dist <= threatRange && empState.stamina >= employeeDef.defense.rollStaminaCost) {
          const evadeVec = isGrabCue(cue)
            ? { x: -fx * 0.85 + lx * 0.52, z: -fz * 0.85 + lz * 0.52 }
            : { x: lx, z: lz };
          return {
            overrideResponse: 'roll',
            dir: evadeVec,
            reason: 'unparryable_air_gap_evade',
          };
        }
        return null;
      }

      // 3) PHASE 2 4x PHANTOM-FRAME GEN SPECIAL INTERACTION!
      if (isPhantomFrameCue(cue)) {
        cs.seenPhantomFrames += 1;
        if (cs.seenPhantomFrames === 1) {
          emitCallout(ctx, cs, employeeDef.dialogue.phantomFramesBark[0], 'p2_react', 4.0);
          if (dist <= 6.2 && empState.stamina >= employeeDef.defense.parryStaminaCost) {
            return {
              overrideResponse: 'parry',
              reason: 'phantom_frame_first_sight',
            };
          }
        }
      }

      // 4) ZERO-TRUST ACTIVE KATANA PARRY ON PARRIABLE MELEE SWINGS
      // ai-brain schedules the parry using Darius's fair WorkLink/naive timing estimate, so
      // delayed swings naturally make his parry window expire early into `parry_whiff` (AUTH TIMEOUT)!
      if (dist <= 6.2 && empState.stamina >= employeeDef.defense.parryStaminaCost + 8) {
        const wl = queryWorkLink(worklink, attackId, employeeDef.ai.callLearnWeight, simTime);
        let parryChance = employeeDef.ai.parryTendency;
        if (cs.blacklistedAttackId === attackId || wl.isSpamAlert) {
          parryChance = 0.92;
        } else if (wl.timesSeen >= 2) {
          parryChance = Math.min(0.86, parryChance + wl.confidence * 0.14);
        } else if (cs.phase2Recalibrating > 0) {
          parryChance *= 0.52;
        }

        if (nextRandom(ctx, cs) < parryChance) {
          return {
            overrideResponse: 'parry',
            reason: cs.blacklistedAttackId === attackId ? 'signature_blacklisted_parry' : 'zero_trust_deflect',
          };
        }
      }

      return null;
    },

    /**
     * Evaluates Darius's signature custom neutral/punish actions.
     * Strictly uses commands recognized by EmployeeBrain._applyCustomCommand!
     */
    evaluateCustomAction(empState, worldView, ctx) {
      const cs = ensureCustomState(empState);
      const boss = worldView?.boss;
      if (!boss || empState.isExhausted || empState.state === 'dead' || empState.state === 'grabbed') {
        return null;
      }

      const { dist } = getBossVectors(empState, boss);
      const stamRatio = empState.maxStamina > 0 ? empState.stamina / empState.maxStamina : 1;
      const hpRatio = empState.maxHp > 0 ? empState.hp / empState.maxHp : 1;
      const reserveFloor = cs.auditMomentumTimer > 0 ? 0.13 : employeeDef.ai.staminaReserve;
      const cds = empState.moveCooldowns || {};

      // 1) IMMEDIATE PARRY RIPOSTE ("Revoke Root" — 175 dmg crit!)
      if (cs.pendingRiposte && dist <= 5.6 && empState.stamina > 18 && (cds.revoke_root ?? 0) <= 0) {
        cs.pendingRiposte = false;
        cs.riposteWindowTimer = 0;
        cs.auditMomentumTimer = 2.5;
        syncCustomVisualFlags(empState, cs);
        return {
          type: 'attack',
          attackId: 'revoke_root',
          reason: 'parry_riposte_revoke_root',
        };
      }

      // 2) HONEYPOT COUNTER-PUNISH ("Zero-Day Iaido Draw") right after dodging a baited grab!
      if (cs.pendingHoneypotCounter && dist >= 2.0 && dist <= 8.5 && empState.stamina > 28 && (cds.zero_day_lunge ?? 0) <= 0) {
        cs.pendingHoneypotCounter = false;
        cs.honeypotCounterTimer = 0;
        syncCustomVisualFlags(empState, cs);
        return {
          type: 'attack',
          attackId: 'zero_day_lunge',
          reason: 'honeypot_iaido_punish',
        };
      }

      // 3) MAINTAIN ACTIVE HONEYPOT BAIT POSTURE while timer is live & Boss hasn't swung yet!
      if (cs.honeypotTimer > 0 && !boss.activeAttack && dist <= 6.2) {
        return {
          type: 'hold_pose',
          state: 'honeypot',
          animState: 'parry_stance',
          faceBoss: true,
          reason: 'hold_honeypot_bait',
        };
      }

      // 4) TACTICAL CHAFF DISENGAGE BEFORE COLD-BREW HEAL!
      if (
        hpRatio <= employeeDef.ai.healThreshold &&
        (empState.flasks ?? 0) > 0 &&
        dist < 7.2 &&
        cs.chaffCooldown <= 0 &&
        (cds.firewall_chaff_step ?? 0) <= 0 &&
        empState.stamina >= 22
      ) {
        cs.chaffCooldown = 7.5;
        return {
          type: 'attack',
          attackId: 'firewall_chaff_step',
          reason: 'tactical_chaff_before_heal',
        };
      }

      // 5) ANTI-PASSIVE KEEP-AWAY PUNISH: Rate-Limit Hex Tokens + Zero-Day Iaido Draw!
      const bossPassive = (empState.passiveBossTimer ?? boss.passiveTimer ?? 0) >= 1.0;
      if (dist >= 6.0 && dist <= 16.2 && empState.stamina >= 32 && !boss.activeAttack) {
        if (
          (bossPassive || boss.isRecovering) &&
          dist <= 8.8 &&
          empState.stamina >= 44 &&
          (cds.zero_day_lunge ?? 0) <= 0 &&
          nextRandom(ctx, cs) < 0.55
        ) {
          return {
            type: 'attack',
            attackId: 'zero_day_lunge',
            reason: 'close_gap_iaido_draw',
          };
        }
        if ((cds.rate_limit_ping ?? 0) <= 0 && (bossPassive || dist >= 7.5 || nextRandom(ctx, cs) < 0.48)) {
          return {
            type: 'attack',
            attackId: 'rate_limit_ping',
            reason: 'anti_passive_hex_tokens',
          };
        }
      }

      // 6) RUN 5+ RED-TEAM SHADOW-FEINT IAIDO (flanks around Boss chair turn arc!)
      if (
        cs.runLevel >= 5 &&
        cs.feintCooldown <= 0 &&
        (cds.shadow_feint_iaido ?? 0) <= 0 &&
        dist >= 3.2 &&
        dist <= 7.2 &&
        stamRatio >= 0.46 &&
        !boss.activeAttack &&
        nextRandom(ctx, cs) < 0.28
      ) {
        cs.feintCooldown = 5.0;
        return {
          type: 'attack',
          attackId: 'shadow_feint_iaido',
          reason: 'red_team_shadow_feint',
        };
      }

      // 7) INITIATE HONEYPOT GRAB-BAIT POSTURE at mid-close range!
      if (
        cs.honeypotCooldown <= 0 &&
        cs.honeypotTimer <= 0 &&
        dist >= 3.0 &&
        dist <= 5.4 &&
        stamRatio >= 0.42 &&
        !boss.activeAttack &&
        !boss.isRecovering
      ) {
        const wl = queryWorkLink(worldView?.worklinkMemory, null, employeeDef.ai.callLearnWeight, worldView?.time ?? 0);
        const grabBias = Math.min(0.32, wl.grabAlertness * 0.45);
        const postParryBonus = cs.totalParriesLanded > 0 ? 0.14 : 0.0;
        const baitChance = 0.16 + grabBias + postParryBonus;
        if (nextRandom(ctx, cs) < baitChance) {
          cs.honeypotTimer = 0.56;
          cs.honeypotCooldown = cs.runLevel >= 5 || cs.actingCeo ? 4.2 : 5.4;
          syncCustomVisualFlags(empState, cs);
          return {
            type: 'honeypot',
            duration: 0.56,
            reason: 'honeypot_grab_bait_posture',
          };
        }
      }

      // 8) CRISP RECOVERY PUNISH: Incident Response Cross-Cut or Zero-Day Lunge!
      if (boss.isRecovering && (boss.recoveryRemaining ?? 0) >= 0.45 && !boss.activeAttack) {
        if (dist <= 4.7 && empState.stamina >= 36 && (cds.lockdown_cross_cut ?? 0) <= 0) {
          return {
            type: 'attack',
            attackId: 'lockdown_cross_cut',
            reason: 'heavy_recovery_cross_cut',
          };
        }
        if (dist > 4.7 && dist <= 8.6 && empState.stamina >= 38 && (cds.zero_day_lunge ?? 0) <= 0) {
          return {
            type: 'attack',
            attackId: 'zero_day_lunge',
            reason: 'mid_recovery_iaido_punish',
          };
        }
      }

      // 9) STAMINA RESERVE DISCIPLINE (25% floor unless Audit Momentum is active!)
      if (stamRatio < reserveFloor && cs.auditMomentumTimer <= 0 && !boss.isRecovering) {
        return {
          type: 'strafe',
          reason: 'stamina_reserve_discipline',
        };
      }

      return null;
    },

    /**
     * Called directly by EmployeeBrain on parry success (applyHit) or parry whiff (_stepParry)!
     * Note: ai-brain already emits `emp:parry` and `employee:state` ('parry_success'/'parry_whiff').
     */
    onParryResult(empState, success, bossAttack, ctx) {
      const cs = ensureCustomState(empState);
      if (success) {
        cs.totalParriesLanded += 1;
        cs.parryWhiffTimer = 0;
        cs.parrySuccessFlashTimer = 0.45;
        cs.pendingRiposte = true;
        cs.riposteWindowTimer = 0.85;
        cs.auditMomentumTimer = 2.5;
        const barks = employeeDef.dialogue.parrySuccessBark;
        emitCallout(ctx, cs, barks[cs.totalParriesLanded % barks.length], 'parry_success', 2.4);
      } else {
        cs.totalParriesWhiffed += 1;
        cs.parryWhiffTimer = employeeDef.defense.parryRecovery;
        cs.pendingRiposte = false;
        emitCallout(ctx, cs, employeeDef.dialogue.parryWhiffBark[0], 'parry_whiff', 2.8);
      }
      syncCustomVisualFlags(empState, cs);
    },

    /**
     * Called by EmployeeBrain.applyHit after computing core damage & multipliers.
     * Note: ai-brain already applies 1.30x when `state === 'parry_whiff'`!
     */
    onTakeDamage(empState, hitInfo, ctx) {
      const cs = ensureCustomState(empState);
      cs.honeypotTimer = 0;
      cs.pendingRiposte = false;
      cs.pendingHoneypotCounter = false;

      const caughtInAuthTimeout = empState.state === 'parry_whiff' || cs.parryWhiffTimer > 0;
      if (caughtInAuthTimeout) {
        cs.parryWhiffTimer = 0;
        emitCallout(ctx, cs, employeeDef.dialogue.parryWhiffBark[1], 'counter_hit', 2.4);
        emitSimEvent(ctx, 'combat:counter_bait', {
          employeeId: employeeDef.id,
          attackId: hitInfo?.attackId || 'unknown',
          reason: 'auth_timeout_parry_whiff',
          damageApplied: hitInfo?.damageApplied ?? hitInfo?.damage ?? 0,
        });
        const wl = ctx?.worklink;
        if (wl && typeof wl.emitCustomFeint === 'function') {
          const feintEv = wl.emitCustomFeint(
            'parry_bait',
            hitInfo?.attackId || 'delayed_swing',
            hitInfo?.attackName || hitInfo?.attackId || 'Delayed Swing',
            { id: employeeDef.id, name: employeeDef.name },
            ctx?.time ?? empState.time ?? 0,
            'Okay. Non-standard timing. Logging that.'
          );
          emitSimEvent(ctx, 'worklink:feinted', feintEv);
        }
      }

      syncCustomVisualFlags(empState, cs);
    },

    onDealDamage(empState, hitInfo, ctx) {
      const cs = ensureCustomState(empState);
      if (hitInfo?.attackId === 'revoke_root' || hitInfo?.attackId === 'zero_day_lunge') {
        cs.auditMomentumTimer = Math.max(cs.auditMomentumTimer, 2.2);
      }
      syncCustomVisualFlags(empState, cs);
    },

    onHazardDestroyed(empState, hazard, ctx) {
      const cs = ensureCustomState(empState);
      if (hazard && hazard.owner === 'boss' && cs.honeypotTimer > 0) {
        cs.honeypotTimer = 0;
        syncCustomVisualFlags(empState, cs);
      }
    },

    onPhase2Shift(empState, worldView, ctx) {
      const cs = ensureCustomState(empState);
      cs.mode = 'incident_response';
      cs.phase2Recalibrating = 2.2;
      cs.honeypotTimer = 0;
      cs.blacklistedAttackId = null;
      cs.consecutiveSameBossMove = 0;
      emitCallout(ctx, cs, employeeDef.dialogue.phase2Shock[0], 'phase2_shock', 1.0);
      syncCustomVisualFlags(empState, cs);
    },
  },
};

export default employeeDef;
