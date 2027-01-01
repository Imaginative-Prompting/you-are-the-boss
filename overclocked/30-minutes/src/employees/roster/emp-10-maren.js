/**
 * Employee #10: Maren Lindqvist — Co-Founder & Fellow (Badge #001, 16 yrs)
 * Owner: Session 61 (@employees)
 *
 * Pure headless Native ES Module (.js) — ZERO Three.js, DOM, window, or document dependencies.
 * Harmonized 1:1 with:
 * - notes/soulslike-combat-spec.md (@6): 440 HP, 145ms react, Light Roll, 4 flasks (1.70s @ 0.85s),
 *   Light dmg 24-32, Heavy/Lunge 60-78, Parry Riposte 170-200, ZERO run-override HP bloat!
 * - notes/employee-ai-architecture.md (@51) & src/contracts/employee.js (@11)
 * - notes/replayability-spec.md (@10): Run 8+ Rev-1.0 Dual-Die Awakened + Acting CEO Nemesis
 * - notes/ceo-parody-bible.md (@6): Zero real trademarks, safe keynote/corporate satire only.
 *
 * Signature Reverse-Soulslike Design:
 * 1. 1,000-Hour Soulslike Legend: Zero panic-rolling, surgical micro-spacing (0-stamina strafe),
 *    strict 35% stamina floor, exact 1-2 hit punishes, safe recovery-only Pour-Over healing,
 *    and brass Pour-Over Fake-Heal Baits. Fair human reaction latency (145ms +/- 18ms) — NEVER 0ms.
 * 2. MANDATORY PHASE 2 GUARANTEE ("Co-Founder Override — Rev-0 Limiter Pull"):
 *    With Maren, Phase 2 ALWAYS occurs no matter how flawlessly the Boss plays.
 *    - Organic path: Pushes Boss to <=50% HP and splits Prototype Twin-Spear into Dual-Lances.
 *    - Domination path: Phase-1 Survival Gate prevents skipping Phase 2; at <=35% HP (or lethal P1 hit),
 *      Maren cleanly disengages, jams her Twin-Spear into the Penthouse floor power bus, emits
 *      'employee_force_phase2' ({ reason: 'maren_override' }), splits into Dual-Lances, and pops
 *      her 1-time Co-Founder Reserve Surge (~58% HP, fresh stamina) so Phase 2 is a genuine climax.
 * 3. Dual-Stance Weapon ("REV-0 Die-Breaker"):
 *    - Phase 1: Coupled Prototype Twin-Spear (long-reach polearm thrusts, pole-vault over floor waves).
 *    - Phase 2: Split Dual-Lances (emerald-cooled + copper-overvolted cross-rends & lance dives).
 * 4. Authentic Human Exploitable Flaws (Fair, Learnable, Baitable):
 *    - Muscle-Memory Over-Read: High WorkLink confidence (>=3 consistent sightings) makes her commit
 *      to a deflect/counter on that exact beat -> conditioning + hold-delay shift (>=0.24s) or windup
 *      feint catches her wide open for a 1.25x roll-catch / counter-punish!
 *    - First-Sight OOD Respect: Any attack withheld across Employees #1-#9 catches her slower (+115ms).
 *    - P2 Multi-Hazard Stamina Burn: Layered Phase 2 denial drains stamina during Dual-Lance combos.
 *    - <18% Boss HP Finisher Itch: Even legends get greedy for the final blow (2 -> 3 hit punish).
 */

// ---------------------------------------------------------------------------
// Attack Kits (Strictly calibrated to notes/soulslike-combat-spec.md @6)
// Light: 24-32 dmg | Heavy/Lunge: 60-78 dmg | Parry Riposte: 170-200 dmg
// ---------------------------------------------------------------------------

const P1_COUPLED_ATTACKS = [
  {
    id: 'die_breaker_thrust',
    name: 'Die-Breaker Thrust',
    stance: 'coupled',
    kind: 'light',
    minRange: 0.0,
    maxRange: 4.5,
    range: 4.5,
    windup: 0.25,
    windupSec: 0.25,
    active: 0.13,
    activeSec: 0.13,
    recovery: 0.30,
    recoverySec: 0.30,
    damage: 28,
    poiseDamage: 10,
    staminaCost: 14,
    lungeSpeed: 4.6,
    hitArc: 0.78,
    hitRange: 4.6,
    cooldown: 0.45,
    cooldownSec: 0.45,
    isCombo: true,
    maxChain: 2,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: ['twin_spear_sweep'],
    animState: 'attack_light',
    animId: 'attack_light',
    projectile: null,
    deployable: null,
  },
  {
    id: 'twin_spear_sweep',
    name: 'Busbar Twin-Sweep',
    stance: 'coupled',
    kind: 'light',
    minRange: 0.0,
    maxRange: 3.9,
    range: 3.9,
    windup: 0.28,
    windupSec: 0.28,
    active: 0.15,
    activeSec: 0.15,
    recovery: 0.34,
    recoverySec: 0.34,
    damage: 32,
    poiseDamage: 12,
    staminaCost: 16,
    lungeSpeed: 3.4,
    hitArc: 2.1,
    hitRange: 4.0,
    cooldown: 0.72,
    cooldownSec: 0.72,
    isCombo: true,
    maxChain: 2,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: ['napkin_vault_cleave'],
    animState: 'attack_sweep',
    animId: 'attack_sweep',
    projectile: null,
    deployable: null,
  },
  {
    id: 'napkin_vault_cleave',
    name: 'Booth-Four Pole-Vault',
    stance: 'coupled',
    kind: 'lunge',
    minRange: 3.2,
    maxRange: 7.4,
    range: 7.4,
    windup: 0.48,
    windupSec: 0.48,
    active: 0.18,
    activeSec: 0.18,
    recovery: 0.46,
    recoverySec: 0.46,
    damage: 66,
    poiseDamage: 26,
    staminaCost: 26,
    lungeSpeed: 10.6,
    hitArc: 1.35,
    hitRange: 4.2,
    cooldown: 2.4,
    cooldownSec: 2.4,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    vaultsLowHazards: true,
    chainTo: [],
    animState: 'attack_vault',
    animId: 'attack_vault',
    projectile: null,
    deployable: null,
  },
  {
    id: 'architect_counter_vault',
    name: 'Rev-0 Counter-Vault',
    stance: 'both',
    kind: 'heavy',
    minRange: 0.0,
    maxRange: 5.2,
    range: 5.2,
    windup: 0.46,
    windupSec: 0.46,
    active: 0.16,
    activeSec: 0.16,
    recovery: 0.48,
    recoverySec: 0.48,
    damage: 74,
    poiseDamage: 28,
    staminaCost: 24,
    lungeSpeed: 8.6,
    hitArc: 1.25,
    hitRange: 4.8,
    cooldown: 2.2,
    cooldownSec: 2.2,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'counter_vault',
    animId: 'counter_vault',
    projectile: null,
    deployable: null,
  },
  {
    id: 'busbar_volt_dart',
    name: 'Busbar Arc Flick',
    stance: 'coupled',
    kind: 'ranged',
    minRange: 6.2,
    maxRange: 15.5,
    range: 15.5,
    windup: 0.34,
    windupSec: 0.34,
    active: 0.12,
    activeSec: 0.12,
    recovery: 0.36,
    recoverySec: 0.36,
    damage: 26,
    poiseDamage: 8,
    staminaCost: 16,
    lungeSpeed: 0.5,
    hitArc: 0.6,
    hitRange: 15.5,
    cooldown: 2.6,
    cooldownSec: 2.6,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'attack_ranged',
    animId: 'attack_ranged',
    projectile: {
      speed: 23.0,
      radius: 0.42,
      lifetime: 0.95,
      damage: 26,
      poiseDamage: 8,
      color: '#10e890',
      kind: 'busbar_volt',
    },
    deployable: null,
  },
];

const P2_SPLIT_LANCE_ATTACKS = [
  {
    id: 'lance_cross_rend',
    name: 'Dual-Die Cross Rend',
    stance: 'split',
    kind: 'light',
    minRange: 0.0,
    maxRange: 3.9,
    range: 3.9,
    windup: 0.24,
    windupSec: 0.24,
    active: 0.14,
    activeSec: 0.14,
    recovery: 0.28,
    recoverySec: 0.28,
    damage: 32,
    poiseDamage: 12,
    staminaCost: 15,
    lungeSpeed: 5.6,
    hitArc: 1.75,
    hitRange: 4.0,
    cooldown: 0.45,
    cooldownSec: 0.45,
    isCombo: true,
    maxChain: 2,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: ['overvolt_step_flurry'],
    animState: 'attack_dual_cross',
    animId: 'attack_dual_cross',
    projectile: null,
    deployable: null,
  },
  {
    id: 'overvolt_step_flurry',
    name: 'Overvolt Step Flurry',
    stance: 'split',
    kind: 'heavy',
    minRange: 0.0,
    maxRange: 4.4,
    range: 4.4,
    windup: 0.50,
    windupSec: 0.50,
    active: 0.22,
    activeSec: 0.22,
    recovery: 0.48,
    recoverySec: 0.48,
    damage: 72,
    poiseDamage: 28,
    staminaCost: 26,
    lungeSpeed: 7.2,
    hitArc: 1.9,
    hitRange: 4.3,
    cooldown: 1.9,
    cooldownSec: 1.9,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'attack_dual_flurry',
    animId: 'attack_dual_flurry',
    projectile: null,
    deployable: null,
  },
  {
    id: 'thermal_pin_dive',
    name: 'Thermal-Pin Lance Dive',
    stance: 'split',
    kind: 'lunge',
    minRange: 3.5,
    maxRange: 8.6,
    range: 8.6,
    windup: 0.48,
    windupSec: 0.48,
    active: 0.18,
    activeSec: 0.18,
    recovery: 0.46,
    recoverySec: 0.46,
    damage: 74,
    poiseDamage: 28,
    staminaCost: 26,
    lungeSpeed: 12.6,
    hitArc: 1.15,
    hitRange: 4.5,
    cooldown: 2.1,
    cooldownSec: 2.1,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    vaultsLowHazards: true,
    chainTo: ['lance_cross_rend'],
    animState: 'attack_lance_dive',
    animId: 'attack_lance_dive',
    projectile: null,
    deployable: null,
  },
  {
    id: 'dual_arc_discharge',
    name: 'Twin-Busbar Discharge',
    stance: 'split',
    kind: 'ranged',
    minRange: 6.5,
    maxRange: 16.5,
    range: 16.5,
    windup: 0.32,
    windupSec: 0.32,
    active: 0.14,
    activeSec: 0.14,
    recovery: 0.38,
    recoverySec: 0.38,
    damage: 30,
    poiseDamage: 10,
    staminaCost: 18,
    lungeSpeed: 0.8,
    hitArc: 0.85,
    hitRange: 16.5,
    cooldown: 2.4,
    cooldownSec: 2.4,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'attack_dual_ranged',
    animId: 'attack_dual_ranged',
    projectile: {
      speed: 26.0,
      radius: 0.48,
      lifetime: 0.95,
      damage: 30,
      poiseDamage: 10,
      color: '#ff9640',
      kind: 'overvolt_lance_arc',
    },
    deployable: null,
  },
];

// Dedicated Parry Riposte (exact 170-200 Parry/Stance Crit band in @6 spec; ONLY used off a real deflect!)
// minRange/maxRange set to 99 so neutral random AI never picks it — only evaluateCustomAction after onParryResult(true)!
const PARRY_RIPOSTE_ATTACK = {
  id: 'rev0_parry_riposte',
  name: 'Rev-0 Critical Riposte',
  stance: 'both',
  kind: 'counter',
  onlyOnParry: true,
  minRange: 99,
  maxRange: 99,
  range: 4.8,
  windup: 0.24,
  windupSec: 0.24,
  active: 0.16,
  activeSec: 0.16,
  recovery: 0.50,
  recoverySec: 0.50,
  damage: 180,
  poiseDamage: 34,
  staminaCost: 20,
  lungeSpeed: 9.0,
  hitArc: 1.2,
  hitRange: 4.6,
  cooldown: 3.0,
  cooldownSec: 3.0,
  hyperArmor: true,
  clearsHazards: false,
  tethersBoss: false,
  chainTo: [],
  animState: 'counter_vault',
  animId: 'counter_vault',
  projectile: null,
  deployable: null,
};

const RUN8_AWAKENED_ATTACKS = [
  {
    id: 'rev1_synchronizer_sweep',
    name: 'Rev-1.0 Synchronizer Cross',
    stance: 'split',
    kind: 'special',
    minRange: 1.2,
    maxRange: 5.6,
    range: 5.6,
    windup: 0.52,
    windupSec: 0.52,
    active: 0.22,
    activeSec: 0.22,
    recovery: 0.52,
    recoverySec: 0.52,
    damage: 78,
    poiseDamage: 30,
    staminaCost: 28,
    lungeSpeed: 8.0,
    hitArc: 2.35,
    hitRange: 5.1,
    cooldown: 3.4,
    cooldownSec: 3.4,
    hyperArmor: true,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'attack_dual_flurry',
    animId: 'attack_dual_flurry',
    projectile: null,
    deployable: null,
  },
  {
    id: 'booth_four_reprise',
    name: 'Founders Protocol Reprise',
    stance: 'both',
    kind: 'lunge',
    minRange: 4.0,
    maxRange: 9.2,
    range: 9.2,
    windup: 0.48,
    windupSec: 0.48,
    active: 0.20,
    activeSec: 0.20,
    recovery: 0.48,
    recoverySec: 0.48,
    damage: 76,
    poiseDamage: 28,
    staminaCost: 26,
    lungeSpeed: 13.4,
    hitArc: 1.4,
    hitRange: 4.8,
    cooldown: 3.2,
    cooldownSec: 3.2,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    vaultsLowHazards: true,
    chainTo: ['lance_cross_rend'],
    animState: 'attack_vault',
    animId: 'attack_vault',
    projectile: null,
    deployable: null,
  },
];

// ---------------------------------------------------------------------------
// Internal Pure-Sim Helpers (Deterministic, Zero External State)
// ---------------------------------------------------------------------------

function ensureCustomState(state) {
  if (!state.custom || typeof state.custom !== 'object') {
    state.custom = {};
  }
  const c = state.custom;
  if (c.initialized) return c;
  c.initialized = true;
  c.weaponMode = 'coupled'; // 'coupled' | 'split'
  c.overrideTriggered = false;
  c.phase2Seen = false;
  c.overrideSurgeTimer = 0;
  c.bracePoseTimer = 0;
  c.overReadExposedTimer = 0;
  c.overReadCooldown = 0;
  c.oodHesitationTimer = 0;
  c.waferAegisTimer = 0;
  c.neutralPokeCooldown = 0.8;
  c.fakeHealCooldown = 5.5;
  c.fakeHealActiveTimer = 0;
  c.fakeHealBiteWindow = 0;
  c.counterVaultReady = false;
  c.parryRiposteReady = false;
  c.counterVaultAttackId = null;
  c.lastBossPhase = 1;
  c.finisherItchActive = false;
  c.finisherItchSpoken = false;
  c.runNumber = 1;
  c.isAwakenedRev1 = false;
  c.seenUnseenIds = Object.create(null);
  c.p1GateClamps = 0;
  c.catalogAttacks = null;
  return c;
}

function syncStanceAttacks(state, c) {
  if (!Array.isArray(c.catalogAttacks) || c.catalogAttacks.length === 0) return;
  const targetStance = c.weaponMode === 'split' ? 'split' : 'coupled';
  const filtered = c.catalogAttacks.filter(
    (a) => !a.stance || a.stance === 'both' || a.stance === targetStance
  );
  if (filtered.length > 0) {
    state.attacks = filtered;
  }
}

function ensureVisualFlags(state) {
  if (!state.visualFlags || typeof state.visualFlags !== 'object') {
    state.visualFlags = {};
  }
  return state.visualFlags;
}

function safeEmit(ctx, eventName, payload) {
  if (!ctx) return;
  try {
    if (typeof ctx.emit === 'function') {
      ctx.emit(eventName, payload);
    }
    if (Array.isArray(ctx.events)) {
      ctx.events.push({ type: eventName, ...payload });
    }
    if (ctx.eventBus && typeof ctx.eventBus.emit === 'function') {
      ctx.eventBus.emit(eventName, payload);
    }
  } catch (_) {
    // Pure headless safety guard
  }
}

function emitCallout(ctx, state, subtype, text, extra = {}) {
  const payload = {
    subtype,
    employeeId: 'emp-10-maren',
    employeeName: 'Maren',
    speakerId: 'emp-10-maren',
    speakerName: 'Maren',
    x: state?.x ?? 0,
    z: state?.z ?? 0,
    text,
    detail: { text, ...extra },
  };
  safeEmit(ctx, 'employee:state', payload);
  safeEmit(ctx, 'employee_callout', payload);
}

function distXZ(a, b) {
  const dx = (b?.x ?? 0) - (a?.x ?? 0);
  const dz = (b?.z ?? 0) - (a?.z ?? 0);
  return Math.hypot(dx, dz);
}

function angleTo(from, to) {
  return Math.atan2((to?.x ?? 0) - (from?.x ?? 0), (to?.z ?? 0) - (from?.z ?? 0));
}

function readWorkLinkIntel(worklink, attackId, simTime = 0) {
  if (!worklink || !attackId) {
    return {
      timesSeen: 0,
      spamCount: 0,
      confidence: 0,
      isOOD: true,
      isConditioned: false,
      expectedRelease: null,
      variance: 0.25,
      isSpamAlert: false,
    };
  }
  try {
    if (typeof worklink.getAttackIntel === 'function') {
      const info = worklink.getAttackIntel(attackId, 1.0, simTime);
      if (info) {
        return {
          timesSeen: info.timesSeen ?? info.uses ?? 0,
          spamCount: info.spamCount ?? info.recentSpam ?? 0,
          confidence: info.effectiveConfidence ?? info.confidence ?? info.familiarity ?? 0,
          isOOD: info.isOOD ?? (info.timesSeen ?? 0) === 0,
          isConditioned: Boolean(info.isConditioned),
          expectedRelease: info.expectedRelease ?? info.avgReleaseTime ?? info.avgDelay ?? null,
          variance: info.releaseVariance ?? info.delayVariance ?? 0.25,
          isSpamAlert: Boolean(info.isSpamAlert || (info.spamCount ?? 0) >= 3),
        };
      }
    }
    const map = worklink.attacks || worklink.attackStats || worklink.seen || worklink.memory;
    const entry = map && typeof map.get === 'function' ? map.get(attackId) : map?.[attackId];
    if (entry) {
      const seen = entry.timesSeen ?? entry.uses ?? entry.count ?? 0;
      const variance = entry.releaseVariance ?? entry.variance ?? 0.25;
      const conf = entry.confidence ?? entry.familiarity ?? Math.min(1, seen / 4);
      const spamCount = entry.spamCount ?? entry.recentTimes?.length ?? 0;
      return {
        timesSeen: seen,
        spamCount,
        confidence: conf,
        isOOD: seen === 0,
        isConditioned: seen >= 2 && variance < 0.14 && conf >= 0.45,
        expectedRelease: entry.avgRelease ?? entry.avgReleaseTime ?? entry.avgDelay ?? null,
        variance,
        isSpamAlert: spamCount >= 3,
      };
    }
  } catch (_) {
    // Ignore schema mismatches gracefully
  }
  return {
    timesSeen: 0,
    spamCount: 0,
    confidence: 0,
    isOOD: true,
    isConditioned: false,
    expectedRelease: null,
    variance: 0.25,
    isSpamAlert: false,
  };
}

function applyOverrideVisualAndVigor(state, c) {
  c.overrideTriggered = true;
  c.phase2Seen = true;
  c.weaponMode = 'split';
  c.overrideSurgeTimer = 1.15;
  c.bracePoseTimer = 1.6;
  c.overReadExposedTimer = 0;

  // Reserve surge keeps Phase 2 showdown tense and authentic while STILL rewarding
  // a player who dominated Phase 1 (she enters Phase 2 wounded at ~58% HP, not 100%).
  const maxHp = state.maxHp || 440;
  const targetReserveHp = Math.round(maxHp * 0.58);
  if (typeof state.hp === 'number' && state.hp < targetReserveHp) {
    state.hp = targetReserveHp;
  }
  if (typeof state.maxStamina === 'number') {
    state.stamina = state.maxStamina;
  }
  state.isExhausted = false;
  state.isGuardBroken = false;
  state.stance = 'split';
  syncStanceAttacks(state, c);

  const vf = ensureVisualFlags(state);
  vf.weaponMode = 'split';
  vf.overrideSurge = true;
  vf.bracePose = true;
  vf.fakeHealBait = false;
  vf.fakeHealFeint = false;
  vf.customState = 'override_surge';
}

function triggerCoFounderOverride(state, worldView, ctx) {
  const c = ensureCustomState(state);
  if (c.overrideTriggered) return false;

  const alreadySignaledByBrain = Boolean(state.forcedPhase2Triggered);
  applyOverrideVisualAndVigor(state, c);

  const overridePayload = {
    reason: 'maren_override',
    employeeId: 'emp-10-maren',
    speakerId: 'emp_10',
    employeeName: 'Maren',
    skipThresholdCheck: true,
    fast: false,
    weaponMode: 'split',
    voiceSlot: 'override_p2',
    voiceKey: 'emp_10_override_p2',
    text: 'Stop hiding behind the desk. Pulling the thermal limiter myself.',
  };

  if (!alreadySignaledByBrain) {
    // Prefer ctx.forceBossPhase2 (which sets state.forcedPhase2Triggered = true & emits ONCE in ai-brain!)
    let invokedBridge = false;
    try {
      if (typeof ctx?.forceBossPhase2 === 'function') {
        ctx.forceBossPhase2(overridePayload);
        invokedBridge = true;
      } else if (typeof ctx?.boss?.forcePhase2 === 'function') {
        ctx.boss.forcePhase2(overridePayload);
        invokedBridge = true;
      } else if (typeof worldView?.boss?.forcePhase2 === 'function') {
        worldView.boss.forcePhase2(overridePayload);
        invokedBridge = true;
      }
    } catch (_) {
      invokedBridge = false;
    }

    state.forcedPhase2Triggered = true;
    if (!invokedBridge) {
      safeEmit(ctx, 'employee_force_phase2', overridePayload);
    }
    safeEmit(ctx, 'employee:state', {
      subtype: 'force_phase2',
      employeeId: 'emp-10-maren',
      employeeName: 'Maren',
      x: state.x ?? 0,
      z: state.z ?? 0,
      detail: overridePayload,
    });
  }

  return true;
}

function getStanceAttackPool(weaponMode, isAwakenedRev1) {
  if (weaponMode === 'split') {
    const base = [...P2_SPLIT_LANCE_ATTACKS, P1_COUPLED_ATTACKS[3]]; // includes architect_counter_vault
    if (isAwakenedRev1) {
      base.push(...RUN8_AWAKENED_ATTACKS);
    }
    return base;
  }
  if (isAwakenedRev1) {
    return [...P1_COUPLED_ATTACKS, RUN8_AWAKENED_ATTACKS[1]];
  }
  return P1_COUPLED_ATTACKS;
}

const COMBINED_ATTACKS = [...P1_COUPLED_ATTACKS, ...P2_SPLIT_LANCE_ATTACKS, PARRY_RIPOSTE_ATTACK];

// ---------------------------------------------------------------------------
// Canonical Employee Definition Export (Compatible with @51 & src/contracts/employee.js)
// ---------------------------------------------------------------------------

export const employeeDef = {
  // === IDENTITY ===
  id: 'emp-10-maren',
  shortId: 'maren',
  voiceId: 'emp_10',
  sfxKey: 'emp_twin_spear',
  index: 10,
  order: 10,
  isSecret: false,
  secretTrigger: null,
  name: 'Maren',
  fullName: 'Maren Lindqvist',
  role: 'Co-Founder & Fellow',
  title: 'Co-Founder & Fellow',
  department: 'Founding Architecture',
  tenure: '16 yrs',
  tenureMonths: 192,
  badgeNumber: '#001',
  tier: 'apex',
  expectedFlaw: 'over_read_counter_vault',
  forcesPhase2: true,
  forcesPhase2HpRatio: 0.35,
  forcePhase2HpThreshold: 0.35,
  phase2OverrideReason: 'maren_override',
  voiceActor: 'matilda',

  // Top-level aliases for src/contracts/employee.js normalizeEmployeeDefinition()
  maxHp: 440,
  maxStamina: 100,
  moveSpeed: 6.0,
  sprintSpeed: 8.5,
  flasks: 4,

  // === CORE COMBAT STATS (Locked 1:1 to notes/soulslike-combat-spec.md @6) ===
  stats: {
    maxHp: 440,
    maxStamina: 100,
    staminaRegen: 34,
    staminaRegenDelay: 0.55,
    exhaustedDuration: 1.35,
    poise: 55,
    moveSpeed: 6.0,
    sprintSpeed: 8.5,
    sprintStaminaPerSec: 18,
    radius: 0.52,
    flasks: 4,
    flaskHealFraction: 0.45,
    flaskHealAmount: 198, // 45% of 440 HP
    flaskDuration: 1.70,
    flaskHealAt: 0.50,    // 0.85s mark (cancelable <0.85s!)
  },

  // === DEFENSE (Light-roll legend + selective Twin-Spear deflect) ===
  defense: {
    rollClass: 'light',
    rollSpeed: 12.0,
    rollDuration: 0.62,
    rollIFramesStart: 0.02,
    rollIFramesEnd: 0.42, // 0.40s (24f) i-frames
    rollRecovery: 0.20,   // 0.20s (12f) vulnerable tail
    rollStaminaCost: 22,
    canBlock: true,
    blockDamageMult: 0.18,
    blockStaminaMult: 0.58,
    blockRangedChargesCapacitor: false,
    guardBreakDuration: 1.50,
    guardBreakDamageMult: 1.50,
    canParry: true,
    parryWindup: 0.10,
    parryActive: 0.18,
    parryRecovery: 0.42,  // Baited deflect whiff punish window!
    parryStaminaCost: 18,
    canBlink: false,
    blinkDistance: 0,
    blinkStaminaCost: 0,
    blinkCooldown: 0,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (1,000-Hour Soulslike Legend — ZERO Input Reading!) ===
  ai: {
    // Reaction latency aliases (strictly 145ms human ceiling, NEVER 0ms!)
    reactionDelayMs: 145,
    reactionJitterMs: 18,
    perceptionDelay: 0.145,
    reactionDelaySec: 0.145,

    // WorkLink learning aliases (1.00 = watched all 9 colleagues on WorkLink!)
    callLearnWeight: 1.00,
    learningWeight: 1.00,
    learningRate: 1.00,

    // Phase 2 shock aliases (composed Co-Founder — never panics, splits weapon!)
    phase2ShockSec: 0.35,
    phase2ShockDuration: 0.35,

    // Core @51 ai-brain.js traits
    timingErrorStd: 0.045,
    naiveWindupGuess: 0.52,
    delayReadSkill: 0.90,
    backRollBias: 0.08,
    strafeDodgeSkill: 0.85,
    staminaReserve: 0.35,
    panicRollChance: 0.06,
    greedFactor: 0.12,
    maxPunishHits: 2,
    preferredRange: 4.4,
    activeEdgeRange: 6.4,
    healThreshold: 0.46,
    healSafeDist: 9.2,
    healDiscipline: 0.92,
    fakeHealChance: 0.38,
    blockTendency: 0.12,
    parryTendency: 0.26,
    grabBaitTendency: 0.20,
    oneTrickBias: 0.0,
    oodSensitivity: 0.35,
    openingObserveSec: 1.8,
    aggression: 0.78,
    flankBias: 0.72,
    antiPassiveRate: 1.35,
    bowAtStart: false,

    // src/contracts/employee.js compat fields
    skillTier: 10,
    dodgeAccuracy: 0.94,
    delayVulnerability: 0.12,
    panicRollTendency: 0.06,
    greedTendency: 0.12,
    parrySkill: 0.35,
    feintSusceptibility: 0.36, // Muscle-memory over-read makes conditioned feints rewarding!
    primaryFlaw: 'over_read_counter_vault',
  },

  // === ATTACK KIT (both `attacks` for @51 and `moves` alias for @11 contract) ===
  attacks: COMBINED_ATTACKS,
  moves: COMBINED_ATTACKS,

  // === RUN 2+ / RUN 5+ / RUN 8+ ESCALATION (ZERO maxHp BLOAT — pure tactical & kit upgrades!) ===
  runOverrides: {
    2: {
      note: "Co-Founder's Addendum — watched yesterday's all-hands VOD; sharper reads and quicker pressure.",
      aiPatch: {
        timingErrorStd: 0.038,
        openingObserveSec: 1.1,
        fakeHealChance: 0.42,
        aggression: 0.82,
      },
      statsPatch: {},
      extraAttacks: [],
    },
    5: {
      note: 'Board Architecture Review — ruthless recovery punishes, tighter micro-spacing, and fake-heal traps.',
      aiPatch: {
        timingErrorStd: 0.034,
        openingObserveSec: 0.7,
        fakeHealChance: 0.48,
        delayReadSkill: 0.93,
        strafeDodgeSkill: 0.90,
      },
      statsPatch: {
        staminaRegen: 38,
      },
      extraAttacks: [],
    },
    8: {
      note: 'Founder Rev-1.0 Dual-Die Awakened — splits Dual-Lances early, Wafer-Aegis deflects repeated projectiles, and unlocks Founders Protocol attacks!',
      aiPatch: {
        reactionDelayMs: 140,
        perceptionDelay: 0.140,
        reactionDelaySec: 0.140,
        timingErrorStd: 0.030,
        openingObserveSec: 0.5,
        fakeHealChance: 0.52,
        aggression: 0.86,
        antiPassiveRate: 1.50,
      },
      statsPatch: {
        staminaRegen: 40,
        poise: 62,
      },
      extraAttacks: RUN8_AWAKENED_ATTACKS,
    },
  },

  // Acting CEO Nemesis override (tactical boost — NO HP bloat!)
  nemesisOverride: {
    title: 'Acting CEO & Co-Founder',
    note: 'Holds the Executive Chair from the prior run until Jett reclaims it.',
    statsPatch: { flasks: 5 },
    aiPatch: { aggression: 0.85, openingObserveSec: 0.6, fakeHealChance: 0.48 },
    introLine: 'Still trying to get your chair back, Jett? The board approved the lock change.',
  },

  // === VISUAL DESCRIPTOR (Synced with @65 employee-appearance-bible.md & @11 contract) ===
  visual: {
    archetype: 'cofounder_legend',
    outfitStyle: 'architectural_long_coat',
    height: 1.76,
    heightScale: 1.01,
    build: 'athletic',
    primaryColor: '#14171c',
    accentColor: '#10e890',
    hairColor: '#3b3d44',
    palette: {
      primary: '#14171c',    // Tailored obsidian architectural long coat
      secondary: '#b8c4cf',  // Brushed titanium collar & cuffs
      accent: '#10e890',     // Vintage REV 0.1 emerald / emerald-cooled lance
      copper: '#d97838',     // Copper-overvolted split lance & brass pour-over
      skin: '#ddb094',
      hair: '#3b3d44',       // Silver-streaked dark hair in sharp bun
    },
    outfit: 'architectural_long_coat',
    headgear: 'glasses',
    weaponModel: 'prototype_twin_spear',
    weaponType: 'twin_spear',
    offhandModel: 'split_lance_copper',
    offhandType: 'none',
    flaskModel: 'brass_pourover_thermos',
    lanyardText: 'REV 0.1 / #001',
    weaponModes: ['coupled', 'split'],
    customStates: [
      'override_surge',
      'counter_vault',
      'fake_heal_feint',
      'split_lances_ready',
      'over_read_exposed',
      'wafer_aegis_reflect',
    ],
  },

  // === VOICE / DIALOGUE / WORKLINK CALLOUTS (Synced 1:1 with @78 dialogue.js & @91 'matilda') ===
  dialogue: {
    // @11 contract scalar fields
    entrance: 'Badge zero-zero-one, Jett. You can lay off the org chart, not the co-founder.',
    phase2Reaction: 'There it is. The architecture we actually meant to ship.',
    healLine: 'Single-origin pour-over. Worth every second.',
    defeatBossLine: 'Good afternoon, everyone. Emergency co-founder override enacted. Jett Mercer has been transitioned to emeritus chair—without the chair. Effective immediately, we are rehiring the engineering floor and auctioning the leather jacket vault.',
    eliminatedLine: 'Same pancake napkin... different ending. Enjoy the empty call, Jett.',
    learningCallout: 'Watch his wrist before the hold—he delayed it on Darius too.',
    voiceActor: 'matilda',

    // @51 rich array/map fields
    elevatorIntro: [
      'Badge zero-zero-one, Jett. You can lay off the org chart, not the co-founder.',
      'Same pancake napkin, Booth Four. You kept the leather jacket; I kept the schematics.',
    ],
    nemesisIntro: [
      'Still trying to get your chair back, Jett? The board approved the lock change.',
    ],
    callReaction: [
      'Jett. Keep the call open. I am coming up.',
      'Mute me if you want, Jett. I still have root on the elevator.',
    ],
    worklinkLearnLines: {
      spam: [
        'You caught Marcus with {attackName}. It will not land twice on me.',
        'Still leaning on {attackName}, Jett? I read that timing three floors ago.',
      ],
      delay: [
        'Watch his wrist before {attackName}—he delayed it on Darius too.',
        'Classic keynote pause on {attackName}. Wait for the shoulder drop.',
      ],
      grab: [
        'He wants the Pink-Slip Grab. Step through his right caster.',
      ],
      healPunish: [
        'He tracks flasks across the room—bait the beam before you sip.',
      ],
      feinted: [
        '...You changed the timing. Clever.',
        'Fine. That cadence was not in the call recording.',
      ],
      ood: [
        'Wait—you never demoed {attackName} on the call. Noting it.',
      ],
    },
    overridePhase2: [
      'Stop hiding behind the desk. Pulling the thermal limiter myself.',
    ],
    phase2Shock: [
      'There it is. The architecture we actually meant to ship.',
      'One hundred thirty-five kilowatts. Now we are actually having a review.',
    ],
    combatBarks: [
      'I wrote the power spec for this building.',
      'You still telegraph the spin, Jett.',
      'Sixteen years of engineering against one keynote.',
    ],
    finisherItchBark: [
      'Sixteen years end right now, Jett.',
    ],
    fakeHealBark: [
      'Too predictable. Thought you would bite.',
    ],
    exhaustedBark: [
      'Sixteen years... my knees remember.',
    ],
    healBark: [
      'Single-origin pour-over. Worth every second.',
    ],
    defeated: [
      'Same pancake napkin... different ending. Enjoy the empty call, Jett.',
    ],
    chairTakeover: [
      'Good afternoon, everyone. Emergency co-founder override enacted. Jett Mercer has been transitioned to emeritus chair—without the chair. Effective immediately, we are rehiring the engineering floor and auctioning the leather jacket vault.',
    ],
  },

  // === PURE-SIM SIGNATURE HOOKS (Zero Three.js / Zero DOM!) ===
  hooks: {
    /**
     * Initialize Maren's dual-stance, Phase-1 Survival Gate, and Run 8+ flags.
     */
    onInit(state, ctx) {
      const c = ensureCustomState(state);
      const runNumber = ctx?.runCount ?? ctx?.runNumber ?? ctx?.progression?.runCount ?? 1;
      c.runNumber = runNumber;
      c.isAwakenedRev1 = runNumber >= 8;
      c.weaponMode = 'coupled';
      c.overrideTriggered = false;
      c.phase2Seen = false;

      const vf = ensureVisualFlags(state);
      vf.weaponMode = 'coupled';
      vf.overrideSurge = false;
      vf.bracePose = false;
      vf.fakeHealBait = false;
      vf.fakeHealFeint = false;
      vf.overReadExposed = false;
      vf.waferAegisReflect = false;
      vf.customState = null;

      state.stance = 'coupled';
      c.catalogAttacks = Array.isArray(state.attacks) && state.attacks.length > 0
        ? state.attacks.slice()
        : COMBINED_ATTACKS.slice();
      syncStanceAttacks(state, c);
    },

    /**
     * Per-tick 60Hz pure-sim update:
     * - Enforces Mandatory Phase 2 Override if Boss is still P1 and Maren <= 35% HP
     * - Manages Dual-Stance weapon visuals, Fake-Heal timers, Over-Read vulnerability,
     *   and her subtle <18% Boss HP human finisher-greed itch.
     */
    onUpdate(state, worldView, dt, ctx) {
      const c = ensureCustomState(state);
      const vf = ensureVisualFlags(state);
      const boss = worldView?.boss;
      const bossPhase = boss?.phase ?? 1;

      // Decrement transient timers cleanly
      if (c.overrideSurgeTimer > 0) c.overrideSurgeTimer = Math.max(0, c.overrideSurgeTimer - dt);
      if (c.bracePoseTimer > 0) c.bracePoseTimer = Math.max(0, c.bracePoseTimer - dt);
      if (c.overReadExposedTimer > 0) c.overReadExposedTimer = Math.max(0, c.overReadExposedTimer - dt);
      if (c.overReadCooldown > 0) c.overReadCooldown = Math.max(0, c.overReadCooldown - dt);
      if (c.oodHesitationTimer > 0) c.oodHesitationTimer = Math.max(0, c.oodHesitationTimer - dt);
      if (c.waferAegisTimer > 0) c.waferAegisTimer = Math.max(0, c.waferAegisTimer - dt);
      if (c.neutralPokeCooldown > 0) c.neutralPokeCooldown = Math.max(0, c.neutralPokeCooldown - dt);
      if (c.fakeHealCooldown > 0) c.fakeHealCooldown = Math.max(0, c.fakeHealCooldown - dt);
      if (c.fakeHealActiveTimer > 0) c.fakeHealActiveTimer = Math.max(0, c.fakeHealActiveTimer - dt);
      if (c.fakeHealBiteWindow > 0) c.fakeHealBiteWindow = Math.max(0, c.fakeHealBiteWindow - dt);

      // Detect organic Phase 2 transition if onPhase2Shift wasn't directly invoked
      if (bossPhase === 2 && c.lastBossPhase === 1) {
        c.phase2Seen = true;
        if (c.weaponMode !== 'split') {
          c.weaponMode = 'split';
          c.bracePoseTimer = Math.max(c.bracePoseTimer, 0.75);
          state.stance = 'split';
          syncStanceAttacks(state, c);
        }
      }
      c.lastBossPhase = bossPhase;

      // Run 8+ ("Rev-1.0 Dual-Die Awakened"): splits early at <= 50% HP even before override
      const hpRatio = state.maxHp > 0 ? state.hp / state.maxHp : 1;
      if (c.isAwakenedRev1 && hpRatio <= 0.50 && c.weaponMode !== 'split') {
        c.weaponMode = 'split';
        state.stance = 'split';
        syncStanceAttacks(state, c);
        emitCallout(ctx, state, 'split_lances_ready', 'Rev one point zero engaged. Splitting the busbar.');
      }

      // If ai-brain triggered forcedPhase2Triggered first, sync Maren's split & reserve vigor without double-emitting!
      if (state.forcedPhase2Triggered && !c.overrideTriggered) {
        applyOverrideVisualAndVigor(state, c);
      }

      // MANDATORY PHASE 2 GUARANTEE:
      // If Boss is STILL in Phase 1 and Maren has been pushed to <= 35% HP,
      // trigger Co-Founder Override -> shatters chair -> forces Phase 2!
      if (bossPhase === 1 && !c.overrideTriggered && state.state !== 'dead' && hpRatio <= 0.35) {
        triggerCoFounderOverride(state, worldView, ctx);
      }

      // Subtle human flaw: < 18% Boss HP Finisher Itch (even 1,000-hr legends push 1 extra hit!)
      if (boss && boss.maxHp > 0) {
        const bossHpRatio = boss.hp / boss.maxHp;
        const shouldItch = bossHpRatio > 0 && bossHpRatio <= 0.18 && bossPhase === 2;
        if (shouldItch && !c.finisherItchActive) {
          c.finisherItchActive = true;
          if (state.aiRuntime) {
            state.aiRuntime.maxPunishHits = 3;
            state.aiRuntime.staminaReserve = 0.20;
            state.aiRuntime.greedFactor = 0.34;
          }
          if (!c.finisherItchSpoken) {
            c.finisherItchSpoken = true;
            emitCallout(ctx, state, 'finisher_itch', 'Sixteen years end right now, Jett.');
          }
        } else if (!shouldItch && c.finisherItchActive) {
          c.finisherItchActive = false;
          if (state.aiRuntime) {
            state.aiRuntime.maxPunishHits = 2;
            state.aiRuntime.staminaReserve = 0.35;
            state.aiRuntime.greedFactor = 0.12;
          }
        }
      }

      // Sync visual flags every frame for @65 visual-rig.js & @84 scene-phase2.js
      vf.weaponMode = c.weaponMode;
      vf.overrideSurge = c.overrideSurgeTimer > 0;
      vf.bracePose = c.bracePoseTimer > 0;
      vf.fakeHealBait = c.fakeHealActiveTimer > 0;
      vf.fakeHealFeint = c.fakeHealActiveTimer > 0;
      vf.overReadExposed = c.overReadExposedTimer > 0;
      vf.waferAegisReflect = c.waferAegisTimer > 0;
      if (c.overReadExposedTimer > 0) {
        vf.parryWhiff = true;
      }

      if (vf.overrideSurge) {
        vf.customState = 'override_surge';
      } else if (vf.waferAegisReflect) {
        vf.customState = 'wafer_aegis_reflect';
      } else if (vf.fakeHealFeint) {
        vf.customState = 'fake_heal_feint';
      } else if (vf.overReadExposed) {
        vf.customState = 'over_read_exposed';
      } else if (c.weaponMode === 'split') {
        vf.customState = 'split_lances_ready';
      } else {
        vf.customState = null;
      }

      state.stance = c.weaponMode;
    },

    /**
     * Evaluate Maren's custom tactical decisions:
     * 1. Parry Critical Riposte (180 dmg — ONLY right after a real deflect!) or Fake-Heal Counter-Vault
     * 2. Brass Pour-Over Fake-Heal Bait (when hurt at mid-range and Boss is waiting to snipe)
     * 3. Stance-appropriate punishes (P1 Coupled Twin-Spear vs P2 Split Dual-Lances)
     * 4. Active anti-keep-away pressure so passive Boss play NEVER works
     */
    evaluateCustomAction(state, worldView, ctx) {
      const c = ensureCustomState(state);
      const boss = worldView?.boss;
      if (!boss || state.state === 'dead' || state.isExhausted || state.isGuardBroken || state.isGrabbed) {
        return null;
      }

      // During over-read vulnerability (player successfully feinted/delayed her!),
      // she briefly cannot override recovery — genuinely rewards player mind-games!
      if (c.overReadExposedTimer > 0) {
        return null;
      }

      const d = distXZ(state, boss);
      const stamRatio = state.maxStamina > 0 ? state.stamina / state.maxStamina : 1;
      const hpRatio = state.maxHp > 0 ? state.hp / state.maxHp : 1;
      const minStamFloor = c.finisherItchActive ? 0.20 : 0.35;

      // 1a. True Parry Critical Riposte (180 dmg spec band — only after real deflect!)
      if (c.parryRiposteReady && stamRatio >= 0.22 && d <= 4.8) {
        c.parryRiposteReady = false;
        c.counterVaultReady = false;
        return {
          type: 'attack',
          attackId: PARRY_RIPOSTE_ATTACK.id,
          attack: PARRY_RIPOSTE_ATTACK,
          targetYaw: angleTo(state, boss),
        };
      }

      // 1b. Fake-Heal Bait Counter-Vault punish
      if (c.counterVaultReady && stamRatio >= 0.28 && d <= 8.4) {
        c.counterVaultReady = false;
        const counterAttack = c.weaponMode === 'split'
          ? P2_SPLIT_LANCE_ATTACKS[2] // thermal_pin_dive (74 dmg)
          : P1_COUPLED_ATTACKS[3];    // architect_counter_vault (74 dmg)
        return {
          type: 'attack',
          attackId: counterAttack.id,
          attack: counterAttack,
          targetYaw: angleTo(state, boss),
        };
      }

      // 2. Yield to safe Pour-Over healing when critically wounded with flasks & safe window
      if ((state.flasks ?? 0) > 0 && hpRatio <= 0.44 && (boss.isRecovering || d >= 9.0)) {
        return null;
      }

      // 3. Brass Pour-Over FAKE-HEAL BAIT:
      // Wounded, has flasks, mid-range (6.4..12.2m), Boss NOT already recovering
      if (
        c.fakeHealCooldown <= 0 &&
        c.fakeHealActiveTimer <= 0 &&
        (state.flasks ?? 0) > 0 &&
        hpRatio < 0.58 &&
        hpRatio > 0.34 &&
        stamRatio >= 0.48 &&
        d >= 6.4 &&
        d <= 12.2 &&
        !boss.isRecovering &&
        !boss.activeAttack
      ) {
        const rng = ctx?.rng;
        const roll = typeof rng === 'function' ? rng() : (typeof rng?.next === 'function' ? rng.next() : 0.5);
        const chance = c.isAwakenedRev1 ? 0.52 : 0.38;
        if (roll < chance) {
          c.fakeHealCooldown = 9.5;
          c.fakeHealActiveTimer = 0.44;
          c.fakeHealBiteWindow = 0.85;
          emitCallout(ctx, state, 'fake_heal_bait', 'Single-origin pour-over — go ahead, fire the beam.');
          return {
            type: 'fake_heal',
            duration: 0.44,
            cancelableOnCue: true,
          };
        }
        c.fakeHealCooldown = 2.2;
      }

      // Helper to check cooldown availability before returning an attack
      const cdOf = (id) => (state.moveCooldowns?.[id] ?? 0);

      // 4. Stance-aware surgical punish during Boss recovery / stagger / throttle window!
      if (boss.isRecovering && (boss.recoveryRemaining ?? 0) >= 0.26 && stamRatio >= minStamFloor) {
        const pool = getStanceAttackPool(c.weaponMode, c.isAwakenedRev1);
        if (d <= 4.4) {
          const heavyOk = (boss.recoveryRemaining ?? 0) >= 0.58 && stamRatio >= 0.46;
          if (c.weaponMode === 'split') {
            const pick = heavyOk && c.isAwakenedRev1 && cdOf(RUN8_AWAKENED_ATTACKS[0].id) <= 0
              ? RUN8_AWAKENED_ATTACKS[0]
              : (heavyOk && cdOf(P2_SPLIT_LANCE_ATTACKS[1].id) <= 0 ? P2_SPLIT_LANCE_ATTACKS[1] : P2_SPLIT_LANCE_ATTACKS[0]);
            if (cdOf(pick.id) <= 0) {
              return { type: 'attack', attackId: pick.id, attack: pick, targetYaw: angleTo(state, boss) };
            }
          } else {
            const pick = heavyOk && cdOf(P1_COUPLED_ATTACKS[2].id) <= 0 && d >= 3.2
              ? P1_COUPLED_ATTACKS[2]
              : (heavyOk && cdOf(P1_COUPLED_ATTACKS[1].id) <= 0 ? P1_COUPLED_ATTACKS[1] : P1_COUPLED_ATTACKS[0]);
            if (cdOf(pick.id) <= 0) {
              return { type: 'attack', attackId: pick.id, attack: pick, targetYaw: angleTo(state, boss) };
            }
          }
        }
        if (d > 4.4 && d <= 8.8) {
          const gapCloser = c.weaponMode === 'split'
            ? P2_SPLIT_LANCE_ATTACKS[2]   // thermal_pin_dive (74 dmg)
            : P1_COUPLED_ATTACKS[2];      // napkin_vault_cleave (66 dmg)
          if (cdOf(gapCloser.id) <= 0) {
            return { type: 'attack', attackId: gapCloser.id, attack: gapCloser, targetYaw: angleTo(state, boss) };
          }
        }
        if (d > 8.8 && d <= 16.0) {
          const ranged = pool.find((a) => a.kind === 'ranged' && cdOf(a.id) <= 0);
          if (ranged) {
            return { type: 'attack', attackId: ranged.id, attack: ranged, targetYaw: angleTo(state, boss) };
          }
        }
      }

      // 5. Active Neutral Footsies & Anti-Keep-Away Pressure:
      // A 1,000-hour Soulslike legend doesn't stand idle waiting while Boss stalls or zones!
      if (!boss.activeAttack && c.neutralPokeCooldown <= 0 && stamRatio >= 0.56) {
        if (d <= 4.3) {
          const poke = c.weaponMode === 'split' ? P2_SPLIT_LANCE_ATTACKS[0] : P1_COUPLED_ATTACKS[0];
          if (cdOf(poke.id) <= 0) {
            c.neutralPokeCooldown = c.weaponMode === 'split' ? 0.65 : 0.85;
            return { type: 'attack', attackId: poke.id, attack: poke, targetYaw: angleTo(state, boss) };
          }
        } else if (d > 4.3 && d <= 8.4 && ((boss.passiveTimer ?? 0) > 1.0 || c.weaponMode === 'split')) {
          const lunge = c.weaponMode === 'split' ? P2_SPLIT_LANCE_ATTACKS[2] : P1_COUPLED_ATTACKS[2];
          if (cdOf(lunge.id) <= 0) {
            c.neutralPokeCooldown = 1.35;
            return { type: 'attack', attackId: lunge.id, attack: lunge, targetYaw: angleTo(state, boss) };
          }
        } else if (d > 7.2 && d <= 16.0 && ((boss.passiveTimer ?? 0) > 1.2 || d > 9.5)) {
          const ranged = c.weaponMode === 'split' ? P2_SPLIT_LANCE_ATTACKS[3] : P1_COUPLED_ATTACKS[4];
          if (cdOf(ranged.id) <= 0) {
            c.neutralPokeCooldown = 1.4;
            return { type: 'attack', attackId: ranged.id, attack: ranged, targetYaw: angleTo(state, boss) };
          }
        }
      }

      return null;
    },

    /**
     * React to Boss VisibleCue AFTER human reaction delay (145ms — ZERO frame-0 input reading!).
     * 1. Fake-Heal Bait Payoff: roll-cancels & primes Counter-Vault if Boss took the bait.
     * 2. First-Sight OOD Hesitation: unseen moves held back during Fights #1-#9 add +115ms lag!
     * 3. Muscle-Memory Over-Read Flaw: conditioned timing shift >= 0.24s or windup feint causes
     *    early deflect whiff -> glorious 1.25x counter-punish!
     * 4. Run 8+ Wafer-Aegis Reflect on repeated ranged projectiles (>=2 sightings).
     * 5. Unblockable Grab lateral/forward roll, Spam deflect, and 0-stamina Micro-Spacing.
     */
    onBossCue(state, cue, worklink, ctx) {
      const c = ensureCustomState(state);
      if (!cue || state.isExhausted || state.isGuardBroken || state.isGrabbed) return null;

      const attackId = cue.attackId || cue.id || 'unknown';
      const attackName = cue.attackName || cue.name || attackId;
      const simTime = ctx?.time ?? ctx?.simTime ?? 0;
      const intel = readWorkLinkIntel(worklink, attackId, simTime);
      const d = distXZ(state, { x: cue.origin?.x ?? cue.bossX ?? 0, z: cue.origin?.z ?? cue.bossZ ?? 0 });

      // 1. FAKE-HEAL BAIT SUCCESS: Boss fired while Maren was feinting her Pour-Over!
      if (c.fakeHealBiteWindow > 0) {
        c.fakeHealActiveTimer = 0;
        c.fakeHealBiteWindow = 0;
        c.counterVaultReady = true;
        c.counterVaultAttackId = attackId;
        emitCallout(ctx, state, 'fake_heal_payoff', 'Too predictable. Thought you would bite.');
        return {
          overrideResponse: 'roll',
          dir: 'forward_left',
          delay: 0.04,
        };
      }

      // 2. FIRST-SIGHT OOD RESPECT: Boss withheld a secret move across Fights #1-#9!
      if (intel.timesSeen === 0 && !c.seenUnseenIds[attackId]) {
        c.seenUnseenIds[attackId] = true;
        c.oodHesitationTimer = 0.45;
        safeEmit(ctx, 'worklink:feinted', {
          reason: 'ood_surprise',
          attackId,
          attackName,
          victimId: 'emp-10-maren',
          victimName: 'Maren',
          text: `Wait — you never demoed ${attackName} on the call. Noting it.`,
        });
        return {
          overrideResponse: 'roll',
          dir: 'side',
          delay: 0.115,
        };
      }

      // 3. MUSCLE-MEMORY OVER-READ FLAW (Genuine Conditioning -> Feint/Delay Mind-Game ONLY!):
      // Only fires on parryable melee attacks (NEVER on unparryable AOEs/beams/hazards!),
      // and carries a 6s human cooldown so she adapts after getting caught once!
      const cueWindup = cue.apparentWindup ?? cue.windup ?? null;
      const canParryThis = Boolean(cue.isParryable) && !cue.isAoE && !cue.isGrab && !cue.isUnblockable && !cue.isHazard;
      const explicitFeint = Boolean(cue.wasFeinted || cue.isTimingShift);
      const conditionedTimingShift =
        intel.isConditioned &&
        intel.timesSeen >= 4 &&
        intel.expectedRelease != null &&
        cueWindup != null &&
        !cue.isDelayed &&
        Math.abs(cueWindup - intel.expectedRelease) >= 0.30;

      if (c.overReadCooldown <= 0 && canParryThis && d <= 5.8 && (explicitFeint || conditionedTimingShift)) {
        c.overReadExposedTimer = 0.56;
        c.overReadCooldown = 6.0;
        safeEmit(ctx, 'worklink:feinted', {
          reason: 'timing_feint',
          attackId,
          attackName,
          victimId: 'emp-10-maren',
          victimName: 'Maren',
          text: '...You changed the timing. Clever.',
        });
        // Commits prematurely to a deflect on the OLD learned timing -> whiff punish!
        return {
          overrideResponse: 'parry',
          dir: 'forward',
          delay: 0.0,
        };
      }

      // 4. Unblockable Command Grab: Maren NEVER turtles grabs — rolls straight through!
      if (cue.isGrab || cue.isUnblockable) {
        return {
          overrideResponse: 'roll',
          dir: 'forward_right',
          delay: Math.max(0.05, (cueWindup ?? 0.62) - 0.30),
        };
      }

      // 5. Run 8+ Rev-1.0 Wafer-Aegis Projectile Deflect on repeated ranged pokes
      if (
        c.isAwakenedRev1 &&
        cue.category === 'ranged' &&
        !cue.isAoE &&
        !cue.isUnblockable &&
        intel.timesSeen >= 2 &&
        (state.stamina ?? 0) >= 38
      ) {
        c.waferAegisTimer = 0.45;
        emitCallout(ctx, state, 'wafer_aegis_reflect', 'Wafer-Aegis online. Return to sender.');
        return {
          overrideResponse: 'parry',
          dir: 'forward',
          delay: Math.max(0.06, (cueWindup ?? 0.48) - 0.14),
        };
      }

      // 6. High-Confidence Spam Counter (Anti-Single-Move Cheese!):
      if (
        canParryThis &&
        !cue.isDelayed &&
        (intel.isSpamAlert || intel.spamCount >= 3) &&
        intel.confidence >= 0.72 &&
        d <= 5.0 &&
        (state.stamina ?? 0) >= 38
      ) {
        return {
          overrideResponse: 'parry',
          dir: 'forward',
          delay: Math.max(0.06, (cueWindup ?? 0.45) - 0.16),
        };
      }

      // 7. Micro-Spacing Mastery: walk outside narrow melee swings for 0 stamina!
      if (
        !cue.isAoE &&
        cue.dangerShape !== 'ring' &&
        cue.dangerShape !== 'zone' &&
        d >= 4.9 &&
        d <= 6.8 &&
        (cue.dangerLength ?? 4.5) < d - 0.3
      ) {
        return {
          overrideResponse: 'strafe',
          dir: 'flank',
          delay: 0.02,
        };
      }

      return null;
    },

    /**
     * Parry outcome: successful deflect primes a lethal 180-dmg Critical Riposte;
     * baited whiff opens a crystal-clear counter-punish window.
     */
    onParryResult(state, success, bossAttack, ctx) {
      const c = ensureCustomState(state);
      const vf = ensureVisualFlags(state);
      if (success) {
        c.parryRiposteReady = true;
        c.counterVaultReady = true;
        c.counterVaultAttackId = bossAttack?.id ?? null;
        vf.parrySuccess = true;
        vf.parryWhiff = false;
        emitCallout(ctx, state, 'parry_success', 'You still telegraph the spin, Jett.');
      } else {
        c.overReadExposedTimer = 0.48;
        vf.parryWhiff = true;
        vf.overReadExposed = true;
        emitCallout(ctx, state, 'parry_whiff', '...Too early.');
      }
    },

    /**
     * Phase-1 Survival Gate + Co-Founder Override check on incoming damage!
     * Guarantees Phase 2 ALWAYS occurs against Maren even if Boss lands an insane burst combo!
     */
    onTakeDamage(state, hitInfo, ctx) {
      const c = ensureCustomState(state);
      const bossPhase = hitInfo?.bossPhase ?? ctx?.worldView?.boss?.phase ?? ctx?.boss?.phase ?? c.lastBossPhase ?? 1;
      const maxHp = state.maxHp || 440;

      // Cancel fake-heal feint cleanly if Boss called her bluff and smacked her!
      if (c.fakeHealActiveTimer > 0) {
        c.fakeHealActiveTimer = 0;
        c.fakeHealBiteWindow = 0;
        safeEmit(ctx, 'combat:fake_heal_punished', {
          employeeId: 'emp-10-maren',
          employeeName: 'Maren',
          attackId: hitInfo?.attackId ?? 'bluff_punish',
        });
        safeEmit(ctx, 'worklink:feinted', {
          reason: 'bluff_called',
          attackId: hitInfo?.attackId ?? 'bluff_punish',
          attackName: hitInfo?.attackName ?? 'Punish',
          victimId: 'emp-10-maren',
          victimName: 'Maren',
          text: 'You actually held your fire. Fair enough.',
        });
      }

      // Emit achievement hooks when Boss capitalizes on Over-Read Feint or OOD Unseen Move!
      if (c.overReadExposedTimer > 0) {
        c.overReadExposedTimer = 0;
        safeEmit(ctx, 'combat:counter_bait', {
          employeeId: 'emp-10-maren',
          employeeName: 'Maren',
          index: 10,
          attackId: hitInfo?.attackId ?? null,
          damageMult: 1.25,
        });
      }
      if (c.oodHesitationTimer > 0) {
        c.oodHesitationTimer = 0;
        safeEmit(ctx, 'combat:ood_hit', {
          employeeId: 'emp-10-maren',
          employeeName: 'Maren',
          index: 10,
          attackId: hitInfo?.attackId ?? null,
        });
      }

      // PHASE-1 SURVIVAL GATE (Ironclad even against multi-hit P1 waves!):
      // Maren CANNOT die while Boss is still in Phase 1.
      // 1) First drop <= 35% HP (or ai-brain gate firing first) triggers Co-Founder Override ONCE.
      // 2) Any lingering multi-hit P1 damage arriving before Boss.phase flips to 2 cannot kill her!
      if (bossPhase === 1) {
        const hpRatio = state.hp / maxHp;
        if (!c.overrideTriggered && (state.forcedPhase2Triggered || hpRatio <= 0.35 || state.hp <= 0)) {
          c.p1GateClamps += 1;
          const gateFloor = Math.ceil(maxHp * 0.28);
          if (state.hp < gateFloor) {
            state.hp = gateFloor;
          }
          if (state.state === 'dead') {
            state.state = 'staggered';
          }
          triggerCoFounderOverride(state, ctx?.worldView ?? null, ctx);
        } else if (c.overrideTriggered) {
          const lingeringFloor = Math.ceil(maxHp * 0.25);
          if (state.hp < lingeringFloor) {
            state.hp = lingeringFloor;
          }
          if (state.state === 'dead') {
            state.state = 'staggered';
          }
        }
      }
    },

    /**
     * Track momentum on landing hits; dry architectural commentary on boss stance break.
     */
    onDealDamage(state, hitInfo, ctx) {
      const c = ensureCustomState(state);
      if (hitInfo?.brokeBossPoise) {
        emitCallout(ctx, state, 'boss_poise_broken', 'Chair balance was always off-spec, Jett.');
      }
      if (c.weaponMode === 'split' && hitInfo?.attackId === 'thermal_pin_dive') {
        c.counterVaultReady = false;
      }
    },

    /**
     * Organic Phase 2 Shift (when Boss drops to 50% HP naturally):
     * Maren braces calmly, splits her Prototype Twin-Spear into Dual-Lances,
     * and enters her Phase 2 climax stance with zero panic!
     */
    onPhase2Shift(state, worldView, ctx) {
      const c = ensureCustomState(state);
      const vf = ensureVisualFlags(state);
      c.phase2Seen = true;
      c.weaponMode = 'split';
      c.bracePoseTimer = 1.1;
      state.stance = 'split';
      syncStanceAttacks(state, c);

      vf.weaponMode = 'split';
      vf.bracePose = true;
      vf.phase2Shock = false;
      vf.customState = 'split_lances_ready';

      if (!c.overrideTriggered) {
        emitCallout(
          ctx,
          state,
          'phase2_composed',
          'There it is. The architecture we actually meant to ship.',
          { weaponMode: 'split' },
        );
      }
    },
  },
};

export {
  P1_COUPLED_ATTACKS,
  P2_SPLIT_LANCE_ATTACKS,
  PARRY_RIPOSTE_ATTACK,
  RUN8_AWAKENED_ATTACKS,
  triggerCoFounderOverride,
};
export default employeeDef;
