/**
 * Employee #13 (Secret C): Kyle Briggs — Night-Shift QA ("Box-Head Speedrunner")
 * Owner: Session 64 (@employees)
 *
 * Pure headless Native ES Module (ZERO Three.js / DOM / window imports).
 * Dual-compatible with BOTH src/contracts/employee.js (@11) and
 * notes/employee-ai-architecture.md v2 (@51) + soulslike-combat-spec.md (@6/@4).
 *
 * Triggered on Run 10+ (mid-run "QA Smoke Test" if 0 wins, and post-Maren
 * "True Final Duel"), post-victory mastery, or smashing the hidden QA Dev-Kit
 * Easter egg in Zone 7 ("LET ME LAY HIM OFF").
 *
 * Design Pillars:
 * - True naked glass-cannon speedrunner (240 HP, light-roll, zero armor, 1 energy can):
 *   2-3 clean Boss heavy hits delete him, making every read/feint feel massive,
 *   while his blistering footwork, 0-stamina lateral micro-strafing, and 180-dmg
 *   Hotfix Riposte threaten any sloppy Boss!
 * - 100% FAIR human-like play (ZERO input reading!):
 *   135ms elite speedrunner visual reaction delay (+/-25ms jitter), strict 40%
 *   stamina reserve, and deep WorkLink VOD memory.
 * - Unforgettable Signature Mechanics (pure-sim hooks):
 *   1. Polite Soulslike Duel Bow (1.15s): honoring it starts an honorable duel;
 *      hitting Kyle mid-bow triggers P0 Bug-Report Rude-Opener Mode.
 *   2. No-Hit World-Record Pace vs. Marathon Strats: live split timer; first
 *      clean hit shatters his no-hit streak with a brief human disbelief beat
 *      ("Run's dead. Switching to marathon strats.") and unlocks Marathon combos
 *      & his single Q4 Crunch energy can.
 *   3. Patch-Note Off-Script Vulnerability: Kyle strongly trusts memorized
 *      WorkLink hold-delay timings — deliberately shifting hold timings, breaking
 *      combos, or unveiling unseen moves catches him off-script for 1.25x hits!
 *   4. Mandatory Phase 2 Force ("Any% Phase-2 Skip"): at <= 40% HP while Boss
 *      is still in Phase 1, Kyle forces Phase 2 so the leaderboard split counts!
 *   5. Dramatic GPU-Box Helmet Pop (<= 30% HP): emits `emp:helmet_pop` and sets
 *      `visualFlags.boxKnockedOff = true`, knocking off the VTX 9090 retail box
 *      to reveal glowing speedrunner glasses for the final clutch!
 * - ZERO HP bloat across Run 10+ / Run 11+ / Run 13+ overrides (strictly Inner
 *   moves, tactical fake-can baits, and cleaner spacing).
 */

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function distXZ(ax, az, bx, bz) {
  return Math.hypot(bx - ax, bz - az);
}

export function formatSplitTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  const whole = Math.floor(rem);
  const hundredths = Math.floor((rem - whole) * 100);
  const padWhole = whole < 10 ? `0${whole}` : `${whole}`;
  const padHund = hundredths < 10 ? `0${hundredths}` : `${hundredths}`;
  return `${mins}:${padWhole}.${padHund}`;
}

function ensureKyleState(empState) {
  const bag = empState.custom || empState.customState || (empState.custom = {});
  empState.custom = bag;
  empState.customState = bag;
  if (bag.initialized) return bag;

  bag.initialized = true;
  bag.splitTimer = 0;
  bag.wasBowing = Boolean(empState.state === 'bow');
  bag.bowCompleted = false;
  bag.bowDisrespected = false;

  bag.noHitStreak = true;
  bag.noHitBreakStun = 0;
  bag.hitsTaken = 0;
  bag.marathonMode = false;

  bag.helmetPopped = false;
  bag.forcedP2CalloutSent = false;
  bag.phase2EnteredAt = -1;
  bag.lastBossPhase = 1;

  bag.lastSplitCalloutAt = 0;
  bag.splitCalloutIdx = 0;
  bag.offScriptTimer = 0;
  bag.offScriptCount = 0;
  bag.lastOffScriptAt = -10;
  bag.lastSeenTelegraphKey = null;

  bag.keycapCooldown = 0;
  bag.consecutiveStrafes = 0;
  bag.flankDir = 1;
  bag.parryRiposteWindow = 0;
  bag.parrySuccessFlash = 0;
  bag.fakeCanUsed = false;
  bag.smokeTestMode = Boolean(empState.kyleMode === 'smoke_test');

  return bag;
}

function pushEvent(ctx, evt) {
  if (!ctx || !evt) return;
  if (typeof ctx.emit === 'function') {
    if (evt.type) {
      const { type, ...payload } = evt;
      ctx.emit(type, payload);
    } else {
      ctx.emit('employee:custom', evt);
    }
  } else if (Array.isArray(ctx.events)) {
    ctx.events.push(evt);
  }
}

function emitCallout(ctx, text, channel = 'worklink', tag = 'kyle', voiceCueId = null) {
  pushEvent(ctx, {
    type: 'employee_callout',
    employeeId: 'emp_13_kyle',
    speakerId: 'emp_13_kyle',
    speaker: 'Kyle (QA-000)',
    speakerName: 'Kyle',
    channel,
    tag,
    voiceCueId,
    text,
  });
}

function emitStateMilestone(ctx, empState, subtype, detail = {}) {
  pushEvent(ctx, {
    type: 'employee:state',
    subtype,
    employeeId: 'emp_13_kyle',
    employeeName: 'Kyle',
    x: empState?.x ?? 0,
    z: empState?.z ?? 0,
    detail,
  });
}

function syncVisualFlags(empState, cs) {
  if (!empState.visualFlags) empState.visualFlags = {};
  const vf = empState.visualFlags;

  // Canonical @51 / @65 visualFlags contract
  vf.exhausted = Boolean(empState.isExhausted || empState.state === 'exhausted');
  vf.healing = Boolean(empState.isHealing || empState.state === 'heal');
  vf.fakeHealBait = Boolean(empState.state === 'fake_heal');
  vf.parryStance = Boolean(empState.isParrying || empState.state === 'parry');
  vf.parrySuccess = cs.parrySuccessFlash > 0;
  vf.speedGhosts = Boolean(
    empState.state === 'roll' ||
    empState.state === 'sprint' ||
    cs.bowDisrespected ||
    cs.helmetPopped
  );
  vf.phase2Shock = empState.state === 'phase2_shock';
  vf.bowing = empState.state === 'bow';
  vf.noHitStreak = cs.noHitStreak;

  // Kyle bespoke flags (@65 visual-rig & @76 meeting-tiles)
  vf.boxKnockedOff = cs.helmetPopped;
  vf.noHitBroken = !cs.noHitStreak;
  vf.splitStatus = cs.noHitStreak ? 'gold' : 'red';
  vf.splitTimeLabel = formatSplitTime(cs.splitTimer);
  vf.noHitBrokenFlash = cs.noHitBreakStun > 0;
  vf.offScriptGlitch = cs.offScriptTimer > 0;
  vf.marathonMode = cs.marathonMode;
  vf.rgbOverdrive = cs.marathonMode || cs.helmetPopped || cs.parryRiposteWindow > 0;
  vf.boxTiltAwe = empState.state === 'phase2_shock' && !cs.helmetPopped;
  vf.customState = empState.state === 'bow'
    ? 'bow_emote'
    : cs.noHitBreakStun > 0
      ? 'no_hit_broken'
      : cs.offScriptTimer > 0
        ? 'off_script_glitch'
        : cs.helmetPopped
          ? 'unmasked_clutch'
          : null;
}

function queryWorkLinkIntel(worklinkMemory, attackId, simTime = 0) {
  if (!worklinkMemory || !attackId) return null;
  if (typeof worklinkMemory.getAttackIntel === 'function') {
    return worklinkMemory.getAttackIntel(attackId, 1.0, simTime);
  }
  const rec = worklinkMemory.attacks?.get?.(attackId) || worklinkMemory.attacks?.[attackId];
  if (!rec) return null;
  const timesSeen = rec.timesSeen ?? rec.count ?? 0;
  return {
    timesSeen,
    spamCount: rec.recentTimes?.length ?? rec.spamCount ?? 0,
    consecutiveUses: 0,
    confidence: rec.confidence ?? clamp(timesSeen / 3, 0, 1),
    effectiveConfidence: rec.confidence ?? clamp(timesSeen / 3, 0, 1),
    isOOD: timesSeen <= 1,
    isConditioned: (rec.releaseSamples?.length ?? 0) >= 2 && (rec.releaseVariance ?? 0.2) < 0.14,
    expectedRelease: rec.avgRelease ?? null,
    releaseVariance: rec.releaseVariance ?? 0.2,
    knownSafeZone: rec.knownSafeZone ?? 'lateral_roll',
    dodgeBoost: 0,
    punishBoost: 0,
    isSpamAlert: (rec.recentTimes?.length ?? 0) >= 3,
  };
}

function queryHabitModifiers(worklinkMemory) {
  if (!worklinkMemory) {
    return { grabAlertness: 0, healDisciplineBoost: 0, antiPassiveBoost: 0, healPunishRate: 0 };
  }
  if (typeof worklinkMemory.getHabitModifiers === 'function') {
    const mods = worklinkMemory.getHabitModifiers(1.0);
    const healOpps = worklinkMemory.habits?.healOpportunities ?? 0;
    const healHits = worklinkMemory.habits?.healPunishHits ?? 0;
    return {
      ...mods,
      healPunishRate: healOpps > 0 ? healHits / healOpps : mods.healDisciplineBoost,
    };
  }
  return {
    grabAlertness: worklinkMemory.grabRate ?? 0,
    healDisciplineBoost: worklinkMemory.healPunishRate ?? 0,
    antiPassiveBoost: 0,
    healPunishRate: worklinkMemory.healPunishRate ?? 0,
  };
}

// === CANONICAL ATTACK / MOVE KIT (tuned to notes/soulslike-combat-spec.md!) ===
// Light: 24-32 dmg | Heavy/Special: 60-78 dmg | Parry Riposte Crit: 170-200 dmg!
const KYLE_ATTACKS = [
  {
    id: 'blue_switch_double',
    name: 'Blue-Switch Double-Tap',
    kind: 'light',
    minRange: 0.0,
    maxRange: 3.3,
    range: 3.3,
    windup: 0.24,
    windupSec: 0.24,
    active: 0.14,
    activeSec: 0.14,
    recovery: 0.26,
    recoverySec: 0.26,
    damage: 30,
    poiseDamage: 10,
    staminaCost: 14,
    lungeSpeed: 5.2,
    hitArc: 1.55,
    hitRange: 3.5,
    cooldown: 0.36,
    cooldownSec: 0.36,
    isCombo: true,
    maxChain: 2,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: ['f5_refresh_cut', 'ctrl_alt_del_macro'],
    animState: 'attack_light',
    animId: 'attack_light',
    vfxCue: 'rgb_keyboard_slash',
    sfxCue: 'emp_kyle_keyboards',
    projectile: null,
    deployable: null,
  },
  {
    id: 'f5_refresh_cut',
    name: 'F5 Refresh Back-Cut',
    kind: 'light',
    minRange: 0.0,
    maxRange: 3.1,
    range: 3.1,
    windup: 0.22,
    windupSec: 0.22,
    active: 0.12,
    activeSec: 0.12,
    recovery: 0.22,
    recoverySec: 0.22,
    damage: 26,
    poiseDamage: 9,
    staminaCost: 14,
    lungeSpeed: -6.2,
    hitArc: 1.45,
    hitRange: 3.3,
    cooldown: 1.35,
    cooldownSec: 1.35,
    isCombo: false,
    maxChain: 1,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'attack_backstep',
    animId: 'attack_backstep',
    vfxCue: 'cyan_backstep_slash',
    sfxCue: 'emp_kyle_keyboards',
    projectile: null,
    deployable: null,
  },
  {
    id: 'alt_tab_flank',
    name: 'Alt+Tab Shadow-Step',
    kind: 'lunge',
    minRange: 2.6,
    maxRange: 7.4,
    range: 7.4,
    windup: 0.28,
    windupSec: 0.28,
    active: 0.16,
    activeSec: 0.16,
    recovery: 0.34,
    recoverySec: 0.34,
    damage: 46,
    poiseDamage: 18,
    staminaCost: 18,
    lungeSpeed: 12.8,
    flankAngleOffset: 0.42,
    hitArc: 1.4,
    hitRange: 3.8,
    cooldown: 1.15,
    cooldownSec: 1.15,
    isCombo: true,
    maxChain: 2,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: ['blue_switch_double'],
    animState: 'attack_lunge',
    animId: 'attack_lunge',
    vfxCue: 'cyan_speed_ghost_dash',
    sfxCue: 'emp_kyle_keyboards',
    projectile: null,
    deployable: null,
  },
  {
    id: 'ctrl_alt_del_macro',
    name: 'Ctrl+Alt+Del Macro Flurry',
    kind: 'heavy',
    minRange: 0.0,
    maxRange: 3.8,
    range: 3.8,
    windup: 0.34,
    windupSec: 0.34,
    active: 0.28,
    activeSec: 0.28,
    recovery: 0.46,
    recoverySec: 0.46,
    damage: 72,
    poiseDamage: 28,
    staminaCost: 26,
    lungeSpeed: 5.6,
    hitArc: 1.85,
    hitRange: 4.0,
    cooldown: 1.95,
    cooldownSec: 1.95,
    isCombo: true,
    maxChain: 3,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'ctrl_alt_del',
    animId: 'ctrl_alt_del',
    vfxCue: 'rgb_triple_flurry_keycaps',
    sfxCue: 'emp_kyle_keyboards',
    projectile: null,
    deployable: null,
  },
  {
    id: 'keycap_scatter',
    name: 'Keycap Scatter Roll-Out',
    kind: 'ranged',
    minRange: 4.0,
    maxRange: 13.5,
    range: 13.5,
    windup: 0.26,
    windupSec: 0.26,
    active: 0.12,
    activeSec: 0.12,
    recovery: 0.32,
    recoverySec: 0.32,
    damage: 26,
    poiseDamage: 9,
    staminaCost: 18,
    lungeSpeed: -4.2,
    hitArc: 1.1,
    hitRange: 13.0,
    cooldown: 3.1,
    cooldownSec: 3.1,
    isCombo: false,
    maxChain: 1,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'attack_ranged',
    animId: 'attack_ranged',
    vfxCue: 'keycap_burst',
    sfxCue: 'emp_kyle_keyboards',
    projectile: {
      speed: 18.0,
      radius: 0.45,
      lifetime: 1.05,
      damage: 26,
      poiseDamage: 9,
      color: '#00f0a8',
      kind: 'keycap_volley',
      spreadCount: 3,
      spreadAngle: 0.22,
    },
    deployable: {
      kind: 'keycap_burst',
      radius: 1.75,
      armDelay: 0.20,
      duration: 4.5,
      maxActive: 2,
      damage: 16,
      casterSlipSlow: 0.35,
    },
  },
  {
    id: 'spacebar_repro_slam',
    name: 'Spacebar Repro Slam',
    kind: 'special',
    minRange: 1.2,
    maxRange: 5.8,
    range: 5.8,
    windup: 0.52,
    windupSec: 0.52,
    active: 0.16,
    activeSec: 0.16,
    recovery: 0.48,
    recoverySec: 0.48,
    damage: 78,
    poiseDamage: 28,
    staminaCost: 26,
    lungeSpeed: 9.2,
    hitArc: 1.65,
    hitRange: 4.2,
    cooldown: 3.0,
    cooldownSec: 3.0,
    isCombo: false,
    maxChain: 1,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'attack_heavy',
    animId: 'attack_heavy',
    vfxCue: 'rgb_spacebar_shockwave',
    sfxCue: 'emp_kyle_keyboards',
    projectile: null,
    deployable: null,
  },
  {
    id: 'patch_note_riposte',
    name: 'Hotfix Riposte',
    kind: 'counter',
    minRange: 0.0,
    maxRange: 4.0,
    range: 4.0,
    windup: 0.16,
    windupSec: 0.16,
    active: 0.14,
    activeSec: 0.14,
    recovery: 0.34,
    recoverySec: 0.34,
    damage: 185,
    poiseDamage: 34,
    staminaCost: 14,
    lungeSpeed: 8.0,
    hitArc: 1.5,
    hitRange: 4.2,
    cooldown: 1.8,
    cooldownSec: 1.8,
    isCombo: false,
    maxChain: 1,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'parry_riposte',
    animId: 'parry_riposte',
    vfxCue: 'cyan_hotfix_burst',
    sfxCue: 'emp_kyle_keyboards',
    projectile: null,
    deployable: null,
  },
];

// Inner Run 11+ bonus attack (zero HP inflation — pure technical speedrunner skill!)
const KYLE_INNER_ATTACK = {
  id: 'esc_frame_cancel',
  name: 'ESC Frame-Cancel Jab',
  kind: 'light',
  minRange: 0.0,
  maxRange: 3.0,
  range: 3.0,
  windup: 0.20,
  windupSec: 0.20,
  active: 0.10,
  activeSec: 0.10,
  recovery: 0.18,
  recoverySec: 0.18,
  damage: 25,
  poiseDamage: 9,
  staminaCost: 12,
  lungeSpeed: 4.0,
  hitArc: 1.3,
  hitRange: 3.0,
  cooldown: 0.9,
  cooldownSec: 0.9,
  isCombo: true,
  maxChain: 2,
  hyperArmor: false,
  clearsHazards: false,
  tethersBoss: false,
  chainTo: ['f5_refresh_cut'],
  animState: 'attack_light',
  animId: 'attack_light',
  vfxCue: 'cyan_frame_cancel_spark',
  sfxCue: 'emp_kyle_keyboards',
  projectile: null,
  deployable: null,
};

// Shared pure-sim hook implementations (supports both v1 and v2 callback names!)
function handleBossCue(empState, cue, worklinkOrCtx, maybeCtx) {
  const cs = ensureKyleState(empState);
  if (!cue || empState.state === 'dead') return null;

  // Resolve signature differences:
  // v2 (@51): onBossCue(state, cue, worklink, ctx)
  // v1:       onBossTelegraph(state, telegraph, brainCtx)
  const isWorklinkObj =
    worklinkOrCtx &&
    (typeof worklinkOrCtx.getAttackIntel === 'function' || worklinkOrCtx.attacks instanceof Map);
  const worklink = isWorklinkObj
    ? worklinkOrCtx
    : worklinkOrCtx?.worklinkMemory || worklinkOrCtx?.worldView?.worklinkMemory || null;
  const ctx = maybeCtx || (isWorklinkObj ? null : worklinkOrCtx);
  const simTime = ctx?.time ?? ctx?.worldView?.time ?? cs.splitTimer;

  // Honorable duel bow: Kyle finishes most of his bow unless almost done
  if (empState.state === 'bow' && (empState.stateTimer ?? 0) > 0.25) {
    return null;
  }

  const attackId = cue.attackId || cue.id;
  const attackName = cue.attackName || cue.name || attackId || 'that move';
  const intel = queryWorkLinkIntel(worklink, attackId, simTime);
  const familiarity = intel?.effectiveConfidence ?? intel?.confidence ?? 0;
  const spamCount = intel?.spamCount ?? 0;
  const stamRatio = empState.maxStamina > 0 ? empState.stamina / empState.maxStamina : 1;

  // 1. CONDITIONED OFF-SCRIPT FEINT VULNERABILITY (THE FAIR BOSS WIN PATH!)
  // Kyle deeply trusts low-variance WorkLink VOD frame data. ONLY when strictly
  // conditioned (low variance!) and Boss shifts timing by >=0.28s (with 4.5s cooldown
  // so it stays crisp & readable, never spammy!), Kyle commits on his old VOD timing!
  const expectedRelease = intel?.expectedRelease ?? null;
  const actualWindup = cue.windup ?? cue.apparentWindup ?? null;
  const cueKey = `${attackId}:${Math.round((cue.startedAt ?? simTime) * 5)}`;
  if (
    intel?.isConditioned &&
    expectedRelease != null &&
    actualWindup != null &&
    Math.abs(actualWindup - expectedRelease) >= 0.28 &&
    simTime - cs.lastOffScriptAt >= 4.5 &&
    cs.lastSeenTelegraphKey !== cueKey
  ) {
    cs.lastSeenTelegraphKey = cueKey;
    cs.lastOffScriptAt = simTime;
    cs.offScriptTimer = 0.42;
    cs.offScriptCount += 1;
    const feintLines = employeeDef.dialogue.worklinkLearnLines.feinted;
    const line = feintLines[cs.offScriptCount % feintLines.length];
    emitCallout(ctx, line, 'worklink', 'kyle_off_script', 'emp_13_call_learn');
    // Note: ai-brain/WorkLinkLearning natively emits worklink:feinted on release;
    // return early-timing roll so Kyle genuinely gets roll-caught without freezing still!
    return {
      overrideResponse: 'roll',
      type: 'roll',
      delay: Math.max(0.05, expectedRelease - 0.14),
      offScript: true,
    };
  }

  // 2. PATCH-NOTE PARRY — strictly against SPAMMED (>=3x), non-grab, parryable, non-delayed melee!
  // Recognizes core parryable melee sweeps even if harness tags wide swings with isAoE.
  // Never gambles parry on unfamiliar or delayed swings; punishes lazy melee spam w/ 185-dmg riposte!
  const isGrab = Boolean(cue.isGrab || cue.category === 'grab');
  const isUnblockable = Boolean(cue.isUnblockable || isGrab);
  const isDelayed = Boolean(cue.isDelayed);
  const meleeParryWhitelist =
    attackId === 'p1_flat_org_combo' ||
    attackId === 'p1_chair_cleave' ||
    attackId === 'p1_oven_pull' ||
    attackId === 'p2_frame_gen_combo' ||
    attackId === 'p2_wafer_judgment';
  const parryable = cue.isParryable === true || (cue.isParryable !== false && !cue.isAoE) || meleeParryWhitelist;
  const dist = cue.distance ?? (ctx?.worldView?.boss ? distXZ(empState.x, empState.z, ctx.worldView.boss.x, ctx.worldView.boss.z) : 99);
  if (
    !isGrab &&
    !isUnblockable &&
    parryable &&
    !isDelayed &&
    (intel?.isSpamAlert || spamCount >= 3) &&
    stamRatio >= 0.35 &&
    dist <= 4.4
  ) {
    return {
      overrideResponse: 'parry',
      type: 'parry',
      reason: 'kyle_patch_note_parry',
    };
  }

  // 3. ZERO-STAMINA LATERAL MICRO-STRAFE ONLY on genuinely narrow beams at safe range!
  // Against wide sweeps/circles/close slashes, Kyle uses his ultra-crisp Light-Roll i-frames!
  const shape = cue.threatShape || cue.dangerShape || '';
  const isNarrowBeam = shape === 'beam' || shape === 'line';
  if (
    isNarrowBeam &&
    !isGrab &&
    familiarity >= 0.45 &&
    (cue.dangerRadius ?? 2.0) <= 1.35 &&
    dist >= 4.5
  ) {
    cs.consecutiveStrafes += 1;
    if (cs.consecutiveStrafes % 2 === 0) cs.flankDir *= -1;
    return {
      overrideResponse: 'strafe_dodge',
      type: 'strafe_dodge',
      dir: cs.flankDir,
      direction: cs.flankDir,
      saveStamina: true,
    };
  }

  return null;
}

function handleTakeDamage(empState, hitInfo, ctx) {
  const cs = ensureKyleState(empState);
  const dmg = Number(hitInfo?.damageApplied ?? hitInfo?.damage ?? 0);
  cs.hitsTaken += 1;

  // 1. Rude Boss attacked Kyle mid-bow! (ai-brain natively sets hitInfo.isBowInterrupted & emits employee:state)
  if ((hitInfo?.isBowInterrupted || empState.state === 'bow') && !cs.bowDisrespected) {
    cs.wasBowing = false;
    cs.bowDisrespected = true;
    emitCallout(ctx, employeeDef.dialogue.bowDisrespected[0], 'voice', 'kyle_no_bow_p0', 'emp_13_bow_hit');
    pushEvent(ctx, {
      type: 'kyle_bow_disrespected',
      employeeId: 'emp_13_kyle',
      voiceCueId: 'emp_13_bow_hit',
      damage: dmg,
    });
  }

  // 2. First clean hit breaks Kyle's No-Hit World-Record Streak!
  if (cs.noHitStreak && dmg > 0) {
    cs.noHitStreak = false;
    cs.marathonMode = true;
    cs.noHitBreakStun = cs.bowDisrespected ? 0.14 : 0.26;
    emitCallout(ctx, employeeDef.dialogue.noHitBroken[0], 'voice', 'kyle_no_hit_broken', 'emp_13_exhausted');
    pushEvent(ctx, {
      type: 'kyle_no_hit_broken',
      employeeId: 'emp_13_kyle',
      voiceCueId: 'emp_13_exhausted',
      sfxCue: 'emp_kyle_box_bonk',
      splitTime: cs.splitTimer,
      splitLabel: formatSplitTime(cs.splitTimer),
    });
  }

  // 2b. PHASE-1 SURVIVAL GATE ("FRAME-PERFECT PIXEL SURVIVE"):
  // Guarantees Phase 2 ALWAYS triggers against Kyle even against multi-hit P1 waves!
  // Cannot die while bossPhase === 1; clamps HP to 28% (67 HP) on first trigger and
  // >= 20% (48 HP) on follow-up P1 hits until the Phase 2 cutscene completes!
  const bossPhase = ctx?.worldView?.boss?.phase ?? empState.lastBossPhase ?? cs.lastBossPhase ?? 1;
  if (bossPhase === 1 && empState.hp <= 0) {
    if (!empState.forcedPhase2Triggered) {
      empState.hp = Math.max(24, Math.round(empState.maxHp * 0.28));
      cs.forcedP2CalloutSent = true;
      emitCallout(
        ctx,
        'Frame-perfect pixel survive! Any-percent requires Phase Two — not letting P-one cheese void this split!',
        'voice',
        'kyle_force_p2',
        'emp_13_p2_react'
      );
      if (typeof ctx?.forceBossPhase2 === 'function') {
        ctx.forceBossPhase2({ reason: 'kyle_pixel_survive_p2_skip', label: 'ANY% PHASE-2 SKIP' });
      } else {
        empState.forcedPhase2Triggered = true;
        pushEvent(ctx, {
          type: 'employee_force_phase2',
          employeeId: 'emp_13_kyle',
          reason: 'kyle_pixel_survive_p2_skip',
          label: 'ANY% PHASE-2 SKIP',
        });
      }
    } else {
      // Multi-hit P1 wave protection before Phase 2 transition completes!
      empState.hp = Math.max(1, Math.round(empState.maxHp * 0.20));
    }
  }

  // 3. Dramatic GPU-Box Helmet Pop at <= 30% HP (even on a massive Phase 2 finishing blow!)
  const hpRatio = empState.maxHp > 0 ? empState.hp / empState.maxHp : 1;
  if (!cs.helmetPopped && hpRatio <= 0.30) {
    cs.helmetPopped = true;
    emitCallout(ctx, employeeDef.dialogue.helmetPopped[0], 'voice', 'kyle_helmet_pop', 'emp_13_combat_2');
    pushEvent(ctx, {
      type: 'emp:helmet_pop',
      employeeId: 'emp_13_kyle',
      x: empState.x ?? 0,
      z: empState.z ?? 0,
      sfxCue: 'emp_kyle_box_bonk',
      boxLabel: employeeDef.visual.headgearLabel,
    });
  }

  syncVisualFlags(empState, cs);
}

function handleDealDamage(empState, hitInfo, ctx) {
  const cs = ensureKyleState(empState);
  if (hitInfo?.fromParry) {
    cs.parryRiposteWindow = 0.65;
    cs.parrySuccessFlash = 0.45;
    emitCallout(ctx, employeeDef.dialogue.parrySuccessBark[0], 'worklink', 'kyle_parry');
  }
  cs.flankDir *= -1;
  syncVisualFlags(empState, cs);
}

function handleHazardDestroyed(empState, hazard, ctx) {
  const cs = ensureKyleState(empState);
  if (hazard?.kind === 'keycap_burst') {
    emitCallout(ctx, 'Hey, those switches were hand-lubed!', 'worklink', 'kyle_keycaps');
  }
  syncVisualFlags(empState, cs);
}

export const employeeDef = {
  // === IDENTITY & ROSTER (Canonical underscore ID + hyphen alias!) ===
  id: 'emp_13_kyle',
  slug: 'emp-13-kyle',
  order: 13,
  index: 13,
  isSecret: true,
  secretCode: 'SECRET_C',
  secretTrigger: 'run>=10_or_post_victory_or_qa_devkit',
  secretTriggerMeta: {
    minRun: 10,
    orPostVictory: true,
    orEasterEggId: 'qa_devkit',
    appendsAfterIndex: 10,
    smokeTestAfterIndex: 3,
    hijackTitle: 'LET ME LAY HIM OFF',
    achievementId: 'wontfix',
  },
  name: 'Kyle',
  fullName: 'Kyle Briggs',
  role: 'Night-Shift QA ("Box-Head")',
  title: 'Night-Shift QA ("Box-Head")',
  department: 'Quality Assurance (Night Shift)',
  tenure: '4 yrs (Contractor)',
  tenureMonths: 48,
  badgeNumber: '#000-QA',
  tier: 'secret',
  expectedFlaw: 'scripted_speedrunner',
  forcesPhase2: true,
  forcesPhase2HpRatio: 0.40,
  forcePhase2HpRatio: 0.40,
  voiceActor: 'charlie',

  // === TOP-LEVEL CONTRACT STATS (src/contracts/employee.js @11) ===
  // Locked to notes/soulslike-combat-spec.md (@6/@4): 240 HP true glass cannon!
  maxHp: 240,
  maxStamina: 100,
  moveSpeed: 6.8,
  sprintSpeed: 10.4,
  flasks: 1,

  // === NESTED AI-BRAIN STATS (notes/employee-ai-architecture.md v2 @51) ===
  stats: {
    maxHp: 240,
    maxStamina: 100,
    staminaRegen: 38,
    staminaRegenDelay: 0.45,
    exhaustedDuration: 1.35,
    poise: 24,
    moveSpeed: 6.8,
    sprintSpeed: 10.4,
    sprintStaminaPerSec: 16,
    radius: 0.48,
    flasks: 1,
    flaskHealFraction: 0.45,
    flaskHealAmount: 108,
    flaskDuration: 1.70,
    flaskHealAt: 0.50,
  },

  // === ROLL / GUARD / PARRY CAPABILITIES ===
  // Light-roll speedrunner (0.40s i-frames, 0.20s recovery, 22 stamina per spec)
  defense: {
    rollClass: 'light',
    rollSpeed: 12.4,
    rollDuration: 0.60,
    rollIFramesStart: 0.02,
    rollIFramesEnd: 0.42,
    rollRecovery: 0.20,
    rollStaminaCost: 22,
    canBlock: false,
    blockDamageMult: 0.55,
    blockStaminaMult: 1.0,
    blockRangedChargesCapacitor: false,
    guardBreakDuration: 1.60,
    guardBreakDamageMult: 1.50,
    canParry: true,
    parryWindup: 0.11,
    parryActive: 0.18,
    parryRecovery: 0.44,
    parryStaminaCost: 18,
    canBlink: false,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (ZERO INPUT READING!) ===
  // Dual-compatible with both @51 ai-brain.js AND @11 src/contracts/employee.js!
  ai: {
    // @51 ai-brain fields (aligned with notes/soulslike-combat-spec.md: 135ms, 40% stam reserve, 1.00 learn)
    reactionDelayMs: 135,
    reactionJitterMs: 18,
    timingErrorStd: 0.028,
    naiveWindupGuess: 0.46,
    delayReadSkill: 0.94,
    backRollBias: 0.04,
    strafeDodgeSkill: 0.45,
    staminaReserve: 0.40,
    panicRollChance: 0.01,
    greedFactor: 0.06,
    maxPunishHits: 2,
    preferredRange: 4.6,
    activeEdgeRange: 5.8,
    healThreshold: 0.58,
    healSafeDist: 9.2,
    healDiscipline: 0.95,
    fakeHealChance: 0.34,
    blockTendency: 0.0,
    parryTendency: 0.22,
    grabBaitTendency: 0.0,
    oneTrickBias: 0.0,
    callLearnWeight: 1.0,
    oodSensitivity: 0.12,
    openingObserveSec: 1.10,
    phase2ShockSec: 0.42,
    phase2ShockDuration: 0.42,
    aggression: 0.80,
    flankBias: 0.92,
    bowAtStart: true,

    // @11 src/contracts/employee.js fields
    skillTier: 10,
    reactionDelaySec: 0.135,
    perceptionDelay: 0.135,
    dodgeAccuracy: 0.95,
    delayVulnerability: 0.18,
    panicRollTendency: 0.02,
    greedTendency: 0.08,
    parrySkill: 0.48,
    learningRate: 1.0,
    learningWeight: 1.0,
    feintSusceptibility: 0.48,
    primaryFlaw: 'scripted_speedrunner',
  },

  // === ATTACK KIT (both `attacks` for @51 and `moves` for @11) ===
  attacks: KYLE_ATTACKS,
  moves: KYLE_ATTACKS,

  // === RUN 11+ / NG+ ESCALATION (STRICTLY ZERO HP BLOAT — @4 RULE!) ===
  runOverrides: {
    11: {
      note: 'Any% Glitchless PB Attempt — adds ESC Frame-Cancel Jab, sharper timing & fake-can bait (ZERO HP inflation!).',
      aiPatch: {
        timingErrorStd: 0.038,
        aggression: 0.82,
        fakeHealChance: 0.40,
      },
      statsPatch: {},
      extraAttacks: [KYLE_INNER_ATTACK],
    },
    13: {
      note: 'World Record Grind — tighter strafe footwork & sharper spam-parry discipline (ZERO HP inflation!).',
      aiPatch: {
        timingErrorStd: 0.032,
        delayReadSkill: 0.92,
        strafeDodgeSkill: 0.96,
        parryTendency: 0.30,
        fakeHealChance: 0.48,
      },
      statsPatch: {
        moveSpeed: 7.1,
      },
      extraAttacks: [KYLE_INNER_ATTACK],
    },
  },

  // === VISUAL DESCRIPTOR (aligned 1:1 with @65 appearance bible, @76 tiles & @11 contract) ===
  visual: {
    // @51 / @65 fields
    archetype: 'qa_speedrunner',
    height: 1.76,
    build: 'lean',
    palette: {
      primary: '#2c3036',
      secondary: '#9b8c72',
      accent: '#00f0a8',
      accentSecondary: '#00d4ff',
      skin: '#e2b99b',
      hair: '#2b2420',
      boxPrimary: '#101419',
      boxAccent: '#00e676',
    },
    outfit: 'qa_nightshift_shorts',
    headgear: 'gpu_box',
    headgearLabel: 'VTX 9090 FOUNDRY EDITION — 4X PHANTOM FRAMES',
    lanyardLabel: 'CONTRACTOR - NO EQUITY',
    weaponModel: 'dual_rgb_keyboards',
    offhandModel: 'keyboard',
    flaskModel: 'q4_crunch_can',
    customStates: [
      'bow_emote',
      'no_hit_broken',
      'ctrl_alt_del',
      'patch_note_guard',
      'keycap_scatter',
      'off_script_glitch',
      'unmasked_clutch',
    ],

    // @11 src/contracts/employee.js fields
    outfitStyle: 'box_head_qa',
    primaryColor: '#2c3036',
    accentColor: '#00f0a8',
    hairColor: '#2b2420',
    weaponType: 'dual_keyboards',
    offhandType: 'keyboard',
    heightScale: 1.01,
  },

  // === VOICE / WORKLINK DIALOGUE / CHAIR TAKEOVER ===
  // 100% original safe satire; zero real trademarks; matches @91 'charlie' voice casting
  dialogue: {
    // @11 src/contracts/employee.js string fields
    entrance: 'Hey. HR forgot to deactivate my contractor badge. Mind if I test one last build?',
    combatBarks: [
      'Sub-two pace. Do not drop a frame on me.',
      'Gold split! Your recovery is forty milliseconds cleaner than Q3.',
      'Hitbox checks out. Filing a commendation.',
    ],
    phase2Reaction: 'Whoa — six liquid-cooled wings? Frame rate is holding. Let us go!',
    healLine: 'Need caffeine. Night shift started nineteen hours ago.',
    defeatBossLine:
      'Alright everyone, quick standup. First order of business: we are fixing the collider on the conference table, doubling QA headcount, and shipping zero fake frames. Meetings are now emails. Dismissed.',
    eliminatedLine: 'GG. Clean spacing. Check the bug tracker... I left forty-seven P-zeros...',
    learningCallout: 'Reproducible one hundred percent. Marking that move as won-t-fix.',
    voiceActor: 'charlie',

    // @51 ai-brain & WorkLink chat arrays
    elevatorIntro: [
      'Hey. HR forgot to deactivate my contractor badge. Mind if I test one last build?',
      'Let me lay him off. Timer starts on first input.',
    ],
    actingCeoIntro: [
      'Still wearing the box, mate — and I kept the leather jacket in QA staging. Splits are live.',
    ],
    bowHonored: [
      'Respect the bow. Splits are live — good luck, have fun.',
    ],
    bowDisrespected: [
      'Wow. No bow. Filing that as a P-zero right now.',
    ],
    callReaction: [
      'Hold on, did nobody tell QA about the all-hands?',
      'I have been watching from the test bench. Frame data is clean.',
    ],
    noHitSplits: [
      'Sub-two pace. Do not drop a frame on me.',
      'Gold split! Your recovery is forty milliseconds cleaner than Q3.',
      'Zero hits taken — chat, clip this build!',
    ],
    noHitBroken: [
      'Run is dead. Okay. Switching to marathon strats.',
    ],
    helmetPopped: [
      'Box popped! Fine — unmasking for the final split!',
    ],
    worklinkLearnLines: {
      spam: [
        'Reproducible one hundred percent on {attackName}. Marking as will-not-fix.',
        'Same move again? That is literally scripted RNG, mate.',
      ],
      delay: [
        'Noted the delayed hold on {attackName}. Adjusting split timing.',
      ],
      grab: [
        'Grab hitbox extends twelve centimeters past the hand mesh. Roll lateral.',
      ],
      healPunish: [
        'Input-check on flasks? No, you are just reading the can pop. Respect.',
      ],
      feinted: [
        'Wait — that is not in the patch notes!',
        'RNG ruined the split! Who hotfixed that windup?!',
        'Frame data changed mid-run?! Filing a regression ticket!',
      ],
      ood: [
        'Undocumented feature! Logging new frame data on the fly!',
      ],
    },
    forcePhase2: [
      'Any-percent requires Phase Two! I am not letting P-one cheese void this split!',
    ],
    phase2Shock: [
      'Whoa — six liquid-cooled wings? Frame rate is holding. Let us go!',
    ],
    exhaustedBark: [
      'Stamina bar is red — missed the crouch-cancel!',
    ],
    healBark: [
      'Need caffeine. Night shift started nineteen hours ago.',
    ],
    fakeHealBark: [
      'Baited the beam! Classic frame-trap!',
    ],
    parrySuccessBark: [
      'Hotfix applied! Frame-perfect block!',
    ],
    defeated: [
      'GG. Clean spacing. Check the bug tracker... I left forty-seven P-zeros...',
      'Fair play, mate. Submit that VOD — world record is yours.',
    ],
    chairTakeover: [
      'Alright everyone, quick standup. First order of business: we are fixing the collider on the conference table, doubling QA headcount, and shipping zero fake frames. Meetings are now emails. Dismissed.',
    ],
  },

  // === PURE-SIM SIGNATURE HOOKS (ZERO THREE.JS / DOM!) ===
  hooks: {
    onInit(empState, ctx) {
      const cs = ensureKyleState(empState);
      // Support Run 10 mid-run "QA Smoke Test" vs post-Maren "True Final Duel"
      if (ctx?.mode === 'smoke_test' || empState.kyleMode === 'smoke_test') {
        cs.smokeTestMode = true;
      }
      syncVisualFlags(empState, cs);
      pushEvent(ctx, {
        type: 'kyle_split_start',
        employeeId: 'emp_13_kyle',
        noHitStreak: true,
        smokeTestMode: cs.smokeTestMode,
      });
    },

    onUpdate(empState, worldView, dt, ctx) {
      const cs = ensureKyleState(empState);
      if (empState.state === 'dead') {
        syncVisualFlags(empState, cs);
        return;
      }

      cs.splitTimer += dt;
      if (worldView?.boss?.phase) cs.lastBossPhase = worldView.boss.phase;
      if (cs.keycapCooldown > 0) cs.keycapCooldown = Math.max(0, cs.keycapCooldown - dt);
      if (cs.offScriptTimer > 0) cs.offScriptTimer = Math.max(0, cs.offScriptTimer - dt);
      if (cs.parryRiposteWindow > 0) cs.parryRiposteWindow = Math.max(0, cs.parryRiposteWindow - dt);
      if (cs.parrySuccessFlash > 0) cs.parrySuccessFlash = Math.max(0, cs.parrySuccessFlash - dt);
      if (cs.noHitBreakStun > 0) cs.noHitBreakStun = Math.max(0, cs.noHitBreakStun - dt);

      // 1. Detect natural completion of ai-brain's polite Speedrunner Duel Bow (1.1s)
      if (empState.state === 'bow') {
        cs.wasBowing = true;
      } else if (cs.wasBowing && !cs.bowCompleted && !cs.bowDisrespected) {
        cs.wasBowing = false;
        cs.bowCompleted = true;
        emitCallout(ctx, employeeDef.dialogue.bowHonored[0], 'worklink', 'kyle_bow_honored');
        pushEvent(ctx, { type: 'kyle_bow_honored', employeeId: 'emp_13_kyle' });
      }

      // 2. Live Gold-Split commentary while No-Hit Streak stays alive
      if (
        cs.noHitStreak &&
        cs.bowCompleted &&
        cs.splitTimer - cs.lastSplitCalloutAt >= 13.0 &&
        cs.splitCalloutIdx < employeeDef.dialogue.noHitSplits.length
      ) {
        cs.lastSplitCalloutAt = cs.splitTimer;
        const line = employeeDef.dialogue.noHitSplits[cs.splitCalloutIdx];
        cs.splitCalloutIdx += 1;
        emitCallout(ctx, line, 'worklink', 'kyle_gold_split', cs.splitCalloutIdx === 1 ? 'emp_13_combat_1' : null);
      }

      // 3. Mandatory Phase 2 Force ("Any% Phase-2 Skip") at <= 40% HP if Boss still in P1
      // ai-brain.js emits employee_force_phase2 natively; we emit Kyle's voice/chat callout
      // without duplicating events (and emit fallback only if running standalone without ai-brain).
      const hpRatio = empState.maxHp > 0 ? empState.hp / empState.maxHp : 1;
      if (
        !cs.forcedP2CalloutSent &&
        worldView?.boss &&
        worldView.boss.phase === 1 &&
        empState.hp > 0 &&
        (empState.forcedPhase2Triggered || hpRatio <= employeeDef.forcesPhase2HpRatio)
      ) {
        cs.forcedP2CalloutSent = true;
        emitCallout(ctx, employeeDef.dialogue.forcePhase2[0], 'voice', 'kyle_force_p2', 'emp_13_p2_react');
        if (!empState.forcedPhase2Triggered) {
          empState.forcedPhase2Triggered = true;
          emitStateMilestone(ctx, empState, 'force_phase2', {
            reason: 'kyle_any_percent_p2_skip',
            label: 'ANY% PHASE-2 SKIP',
          });
          pushEvent(ctx, {
            type: 'employee_force_phase2',
            employeeId: 'emp_13_kyle',
            reason: 'kyle_any_percent_p2_skip',
            label: 'ANY% PHASE-2 SKIP',
          });
        }
      }

      syncVisualFlags(empState, cs);
    },

    evaluateCustomAction(empState, worldView, ctx) {
      const cs = ensureKyleState(empState);
      if (!worldView?.boss || empState.state === 'dead' || empState.state === 'bow') return null;

      // Note: noHitBreakStun & offScriptTimer drive visual tells/stamps ONLY —
      // never double-freeze Kyle on top of ai-brain's native hitstun!

      const boss = worldView.boss;
      const dist = distXZ(empState.x, empState.z, boss.x, boss.z);
      const stamRatio = empState.maxStamina > 0 ? empState.stamina / empState.maxStamina : 1;

      // Immediate 185-dmg Hotfix Riposte after landing a clean Patch-Note Parry!
      if (cs.parryRiposteWindow > 0 && dist <= 4.4 && empState.stamina >= 14) {
        cs.parryRiposteWindow = 0;
        return {
          type: 'attack',
          attackId: 'patch_note_riposte',
        };
      }

      // Single Fake-Can Bait in Marathon Mode if Boss has been sniping heals!
      const hpRatio = empState.maxHp > 0 ? empState.hp / empState.maxHp : 1;
      const habits = queryHabitModifiers(worldView.worklinkMemory);
      if (
        cs.marathonMode &&
        !cs.fakeCanUsed &&
        empState.flasks > 0 &&
        hpRatio < 0.60 &&
        dist >= 7.2 &&
        dist <= 12.2 &&
        !boss.activeAttack &&
        habits.healPunishRate >= 0.35 &&
        stamRatio >= 0.42
      ) {
        cs.fakeCanUsed = true;
        emitCallout(ctx, employeeDef.dialogue.fakeHealBark[0], 'worklink', 'kyle_fake_heal');
        return {
          type: 'fake_heal',
          duration: 0.38,
          animState: 'fake_heal',
        };
      }

      // Anti-keep-away pressure: punish passive backpedaling with Keycap Scatter or Alt+Tab Flank!
      if (
        (boss.passiveTimer ?? 0) >= 1.4 &&
        dist >= 5.2 &&
        dist <= 13.0 &&
        cs.keycapCooldown <= 0 &&
        stamRatio >= 0.45
      ) {
        cs.keycapCooldown = 3.2;
        return {
          type: 'attack',
          attackId: dist > 7.4 ? 'keycap_scatter' : 'alt_tab_flank',
        };
      }

      // Surgical heavy-recovery punish respecting 40% stamina reserve!
      // NEVER blindly lunges into neutral Boss — true 2,000-hr no-hit speedrunner discipline!
      if (boss.isRecovering && (boss.recoveryRemaining ?? 0) >= 0.68 && stamRatio >= 0.48) {
        if (dist <= 3.9 && cs.marathonMode) {
          return { type: 'attack', attackId: 'ctrl_alt_del_macro' };
        }
        if (dist >= 1.5 && dist <= 5.8) {
          return { type: 'attack', attackId: 'spacebar_repro_slam' };
        }
        if (dist <= 3.5) {
          return { type: 'attack', attackId: 'blue_switch_double' };
        }
      }

      // Crisp light recovery punish -> chains into F5 Refresh Back-Cut out of counter range!
      if (boss.isRecovering && (boss.recoveryRemaining ?? 0) >= 0.32 && dist <= 3.5 && stamRatio >= 0.44) {
        return { type: 'attack', attackId: 'blue_switch_double' };
      }

      return null;
    },

    // Canonical v2 hook names ONLY (ai-brain.js calls both v2 & v1 aliases if both exist!)
    onBossCue: handleBossCue,

    onParryResult(empState, success, _bossAttack, ctx) {
      const cs = ensureKyleState(empState);
      if (success) {
        cs.parryRiposteWindow = 0.70;
        cs.parrySuccessFlash = 0.45;
        cs.noHitBreakStun = 0;
        cs.offScriptTimer = 0;
        emitCallout(ctx, employeeDef.dialogue.parrySuccessBark[0], 'worklink', 'kyle_parry_success', 'emp_13_combat_2');
      }
      syncVisualFlags(empState, cs);
    },

    onTakeDamage: handleTakeDamage,
    onDealDamage: handleDealDamage,
    onHazardDestroyed: handleHazardDestroyed,

    onPhase2Shift(empState, worldView, ctx) {
      const cs = ensureKyleState(empState);
      cs.phase2EnteredAt = worldView?.time ?? cs.splitTimer;
      emitCallout(ctx, employeeDef.dialogue.phase2Shock[0], 'voice', 'kyle_p2_react', 'emp_13_p2_react');
      syncVisualFlags(empState, cs);
    },
  },

  // @11 contract optional hook bridge
  customBehavior(aiCtx) {
    if (!aiCtx?.empState) return null;
    return employeeDef.hooks.evaluateCustomAction(aiCtx.empState, aiCtx.worldView, aiCtx);
  },
};

export const employee = employeeDef;
export default employeeDef;
