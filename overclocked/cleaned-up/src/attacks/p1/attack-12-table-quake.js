/**
 * src/attacks/p1/attack-12-table-quake.js
 * Phase 1 Signature Ultimate: PNEUMATIC FLOOR QUAKE ("DOWNWARD GUIDANCE RESET")
 * Owner: Session 37 (@attacks1)
 *
 * PURE ES MODULE (Node 24 + Browser safe — ZERO top-level Three.js or DOM imports!).
 * Calibrated to notes/soulslike-combat-spec.md (@6), notes/combat-controls-charter.md (@3),
 * notes/art-direction-bible.md (@2), notes/ceo-parody-bible.md (@6), and notes/arena-spec.md (@66).
 *
 * === DESIGN & SOULSLIKE CHOREOGRAPHY ===
 * Jett Mercer reaches under his $18,000 executive chair and yanks the chrome pneumatic height lever.
 * Instead of rising 4 inches, a glowing emerald aerospace-grade hydraulic column telescopes 2.6m
 * (or 3.3m when Over-Pressurized by holding!) straight up into the air like an elevated throne,
 * venting twin steam jets from all 5 chrome casters while concentric Prism floor waves and
 * 6 radial fault lines etch across the obsidian marble.
 *
 * 1. WINDUP + OVER-PRESSURIZE HOLD MIND-GAME (0.92s base, +0.00..+0.55s hold):
 *    - Deliberate apex hang-time catches early panic-rollers (Devon!).
 *    - Holding OVERCLOCK pumps the lever twice higher in glowing amber-gold, baiting WorkLink-
 *      trained veterans (Sora/Gideon/Maren) who memorized base timing into early inward rolls!
 *    - Tracks gently during early lift, locks heading 0.24s before drop, and flashes a crisp
 *      0.10s white-gold hydraulic snap glint + chime (fair human-readable AI cue, zero input-reading!).
 *
 * 2. MULTI-RING EARTHSHAKER + PRISM FAULT-LINE RUPTURE:
 *    - Hit 0 (t=0.00s): Point-Blank Pneumatic Crater Slam (r=0..4.5m / 5.1m Over-Pressurized,
 *      140/168 dmg, 65 stamina guard-break — shatters Toby's Greatshield!).
 *    - Ring 1 (+0.06..0.44s): Fast expanding emerald marble-heave annulus (3.8m->11.8m, 72 dmg) —
 *      cleanly i-frameable INWARD ROLL window into the eye of the storm!
 *    - Ring 2 (+0.54..0.96s): Delayed tectonic obsidian slab wave (+0.54s beat gap > 0.40s i-frames!
 *      3.0m->15.8m, 88/104 dmg) — punishes double-rollers & mid-range retreaters!
 *    - Ring 3 (+1.06..1.42s): Outer anti-heal rim rupture (11.2m->17.8m, 84/98 dmg) + 6 radiating
 *      Prism fault lines (60 deg spacing, leaving 45 deg safe wedges AND a safe center eye r < 4.4m!).
 *
 * 3. SIGNATURE TWIST — "DOWNWARD GUIDANCE DEBRIS RAIN" + PENTHOUSE SYNERGY:
 *    - Impact violently wrecks nearby Penthouse furniture (feeding Hank Secret B & East GPU Oven!)
 *      and triggers chain-detonation signals on any standing VGX-7200 server racks (@36)!
 *    - Launches 5–7 procedural office props (shattered curved $VRDT monitors, tumbling office chairs,
 *      obsidian boardroom table slabs with glowing PCB undersides, chrome espresso briefcases,
 *      molten marble shards) on telegraphed ballistic arcs crashing across escape lanes at +0.72..1.38s!
 *
 * 4. HONEST SOULSLIKE COUNTERPLAY & PUNISH OPENING:
 *    - Rolling INWARD through Ring 1 places skilled players inside the safe eye before Ring 3 erupts,
 *      rewarding them with a 1.25s (1.38s Over-Pressurized) pneumatic steam-vent recovery while
 *      the chair sputters back down and Jett smugly straightens his quilted biker cuffs.
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
} from '../../contracts/constants.js';
import {
  ARENA_WALL_RADIUS,
  FLOOR_TRI_SIDE,
  clampToArena,
  getFloorTriangles,
} from '../../arena/arena-layout.js';

export const ATTACK_ID = 'p1_table_quake';

/**
 * Single tunable config block calibrated directly to notes/soulslike-combat-spec.md (@6).
 * Archetype 6 (Arena-Wrecker / Ultimate):
 *   Windup 0.85-1.15s | Active layered (+0.55s rings) | Recovery 1.10-1.40s
 *   Primary Dmg 135-175 | Guard/Stam 65 | Hitstop 0.150s | Heat +32 | CD 12s
 */
export const QUAKE_CONFIG = {
  // Core timings (seconds @ 60Hz)
  windupSec: 0.92,
  holdDelayMinSec: 0.0,
  holdDelayMaxSec: 0.55,
  overpressurizeThresholdSec: 0.22,
  headingLockBeforeDropSec: 0.24,
  releaseFlashSec: 0.10, // Exact spec: final 0.10s specular release glint + snap audio!
  activeSec: 1.44,
  activeRate: 1.3, // rings, debris and their hits run at this multiple of the times below
  recoverySec: 1.25,
  overpressurizedRecoverySec: 1.38,
  cooldownSec: 12.0,
  overclockCost: 45,
  overclockGainOnHit: 10,
  heatCost: 32,
  trackingSpeedMult: 0.34,
  hitstopSec: 0.15,

  // Hydraulic throne lift geometry (meters)
  pistonLiftHeightBase: 2.6,
  pistonLiftHeightOver: 3.3,

  // Hit 0: Point-Blank Pneumatic Crater Slam (Primary Ultimate Hit: 135..175 spec band!)
  craterRadius: 4.5,
  craterRadiusOver: 5.1,
  craterDamage: 140,
  craterDamageOver: 168,
  craterStaminaDamage: 65, // Exact spec guard-break punch
  craterPoiseDamage: 84,
  craterKnockback: 11.5,
  craterDurationSec: 0.15,

  // Ring 1: Fast Emerald Marble-Heave Annulus (fair inward-roll window into safe eye!)
  ring1StartSec: 0.06,
  ring1EndSec: 0.44,
  ring1StartRadius: 3.8,
  ring1MaxRadius: 11.8,
  ring1BandWidth: 2.15,
  ring1Slices: 4,
  ring1Damage: 88,
  ring1StaminaDamage: 42,
  ring1PoiseDamage: 46,
  ring1Knockback: 8.2,

  // Ring 2: Delayed Tectonic Slab Wave (+0.54s beat gap > 0.40s light roll i-frames!)
  // Starts outside the r < 5.2m Safe Eye so brave inward-rollers are genuinely rewarded!
  ring2StartSec: 0.54,
  ring2EndSec: 0.96,
  ring2StartRadius: 5.4,
  ring2MaxRadius: 15.8,
  ring2BandWidth: 2.35,
  ring2Slices: 5,
  ring2Damage: 100,
  ring2DamageOver: 118,
  ring2StaminaDamage: 50,
  ring2PoiseDamage: 56,
  ring2Knockback: 9.8,

  // Ring 3: Outer Anti-Heal Rim + 6 Radial Prism Fault Lines (+1.06s beat!)
  // Leaves both the r < 5.2m Safe Eye AND six 45-deg angular safe wedges!
  ring3StartSec: 1.06,
  ring3EndSec: 1.42,
  ring3InnerRadius: 11.2,
  ring3OuterRadius: 17.8,
  ring3DurationSec: 0.22,
  ring3Damage: 96,
  ring3DamageOver: 112,
  ring3StaminaDamage: 48,
  ring3PoiseDamage: 58,
  ring3Knockback: 10.6,
  faultLineCount: 6,
  faultLineInnerStart: 5.4,
  faultLineLength: 12.2,
  faultLineWidth: 1.6,
  faultLineDamage: 96,
  faultLineDamageOver: 112,

  // Signature Twist: Ballistic Office Props ("Downward Guidance Debris Rain")
  // Lands strictly outside the r < 5.6m Safe Eye across mid/outer escape lanes!
  debrisCountBase: 5,
  debrisCountOver: 7,
  debrisMinDistFromOrigin: 5.8,
  debrisMaxDistFromOrigin: 15.6,
  debrisImpactRadius: 2.1,
  debrisDamage: 60,
  debrisStaminaDamage: 28,
  debrisPoiseDamage: 32,
  debrisKnockback: 6.2,
  debrisTelegraphLeadSec: 0.58,

  // Multi-hit fairness decay per quake cast (devastating without cheap 1-shot stacking)
  multiHitScale: [1.0, 0.55, 0.35, 0.25],

  // Expanding Penthouse wreck radii (reaches Desk, GPU Oven, Jacket Vault, Boardroom, QA Dev-Kit!)
  wreckRadii: [7.5, 12.5, 16.5, 19.8],
};

const PROP_KINDS = Object.freeze([
  'vrdt_monitor',
  'office_chair',
  'table_slab',
  'espresso_briefcase',
  'marble_shard',
]);

const WORKLINK_QUIPS = Object.freeze([
  'Restructuring the floor plan!',
  'Let us take guidance down a notch.',
  'Market correction.',
]);

let _nextInstanceId = 1;
/** @type {Array<any>} */
const _recentVisualStates = [];
const MAX_TRACKED_VISUAL_STATES = 3;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

function easeInQuart(t) {
  const u = clamp(t, 0, 1);
  return u * u * u * u;
}

function safeCall(fn, ...args) {
  if (typeof fn === 'function') return fn(...args);
  return undefined;
}

function trackVisualState(st) {
  _recentVisualStates.push(st);
  while (_recentVisualStates.length > MAX_TRACKED_VISUAL_STATES) {
    _recentVisualStates.shift();
  }
}

export function getQuakeVisualSnapshots() {
  return _recentVisualStates;
}

// ============================================================================
// UNIFIED CONTEXT ADAPTER (Bridges @11 contracts, @25 registry, & @19 boss-controller)
// ============================================================================

function readBossPos(boss) {
  if (!boss) return { x: 0, y: 0, z: 0, yaw: 0 };
  if (boss.pos && typeof boss.pos === 'object') {
    return {
      x: Number(boss.pos.x || 0),
      y: Number(boss.pos.y || 0),
      z: Number(boss.pos.z || 0),
      yaw: Number(boss.facingYaw ?? boss.yaw ?? 0),
    };
  }
  return {
    x: Number(boss.x || 0),
    y: Number(boss.y || 0),
    z: Number(boss.z || 0),
    yaw: Number(boss.yaw ?? boss.facingYaw ?? 0),
  };
}

function writeBossElevation(boss, height, pitch) {
  if (!boss) return;
  if (boss.pos && typeof boss.pos === 'object') {
    // @19 boss-controller.js layout
    boss.hoverBonusY = height;
    boss.pos.y = height;
    if ('tiltPitch' in boss) boss.tiltPitch = pitch;
    if ('tiltX' in boss) boss.tiltX = pitch;
  } else {
    // @11 contracts / @25 registry layout
    boss.y = height;
    if ('tiltX' in boss) boss.tiltX = pitch;
  }
}

function readTargetPos(ctx) {
  const t = ctx?.target || ctx?.world?.employee || ctx?.world?.target || null;
  if (!t) return null;
  if (t.pos && typeof t.pos === 'object') {
    return { x: Number(t.pos.x || 0), z: Number(t.pos.z || 0) };
  }
  return { x: Number(t.x || 0), z: Number(t.z || 0) };
}

function readRand(ctx) {
  if (typeof ctx?.rand === 'function') return ctx.rand;
  if (typeof ctx?.rng === 'function') return ctx.rng;
  if (ctx?.rng && typeof ctx.rng.next === 'function') return () => ctx.rng.next();
  if (ctx?.rng && typeof ctx.rng.float === 'function') return () => ctx.rng.float();
  return Math.random;
}

/**
 * Emits a hitbox across whichever engine interface is calling us:
 *   - @11 contracts: ctx.spawnHitbox(...)
 *   - @25 registry:  ctx.emitHitbox(...)
 *   - @19 controller: ctx.emit('boss:attack_hitbox', ...)
 */
/** The engine calls the hooks a second time in the same step; only its context can land hits. */
function isEngineCtx(ctx) {
  return typeof ctx?.wasEmitted === 'function';
}

function dispatchHitbox(ctx, spec) {
  if (typeof ctx?.spawnHitbox === 'function') {
    ctx.spawnHitbox(spec);
  }
  if (typeof ctx?.emitHitbox === 'function') {
    ctx.emitHitbox({
      id: `${ATTACK_ID}_${spec.stageTag || 'hit'}`,
      kind:
        spec.shape === HITBOX_SHAPE.RING
          ? 'ring'
          : spec.shape === HITBOX_SHAPE.BOX
            ? 'line'
            : 'circle',
      x: spec.x,
      z: spec.z,
      yaw: spec.yaw || 0,
      innerRadius: spec.innerRadius || 0,
      radius: spec.radius || 0,
      length: spec.length || 0,
      width: spec.width || 0,
      damage: spec.damage,
      poiseDamage: spec.poiseDamage,
      staminaPressure: spec.staminaDamage,
      staminaDamage: spec.staminaDamage,
      knockback: spec.knockback,
      guardBreak: (spec.staminaDamage || 0) >= 60,
      unparryable: true,
      antiHeal: true,
      hitstop: spec.hitstop ?? QUAKE_CONFIG.hitstopSec * 0.7,
      isRollCatchCandidate: true,
      tag: ATTACK_ID,
      hitOnceKey: `${ATTACK_ID}_${spec.instanceId || 0}_${spec.stageTag || 'hit'}`,
    });
  }
  if (typeof ctx?.emit === 'function' && !ctx?.spawnHitbox && !ctx?.emitHitbox) {
    ctx.emit('boss:attack_hitbox', {
      attackId: ATTACK_ID,
      ...spec,
    });
  }
}

function dispatchTelegraph(ctx, spec) {
  let tid = null;
  if (typeof ctx?.spawnTelegraph === 'function') {
    tid = ctx.spawnTelegraph(spec);
  }
  if (typeof ctx?.emitTelegraph === 'function') {
    ctx.emitTelegraph({
      id: spec.id || `${ATTACK_ID}_tel`,
      kind: spec.shape === TELEGRAPH_SHAPE.RING ? 'ring' : 'circle',
      x: spec.x,
      z: spec.z,
      innerRadius: spec.innerRadius || 0,
      outerRadius: spec.radius || 0,
      radius: spec.radius || 0,
      progress: spec.progress ?? 0,
      dangerAt: spec.duration ?? 0.5,
      color: spec.color || '#4cff1a',
    });
  }
  return tid;
}

function dispatchSfx(ctx, sfxId, opts) {
  if (typeof ctx?.emitSfx === 'function') {
    ctx.emitSfx(sfxId, opts);
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('audio:sfx', { id: sfxId, ...opts });
  }
}

function dispatchVfx(ctx, kind, payload) {
  if (typeof ctx?.emitVfx === 'function') {
    // Support both (kind, payload) [@11] and ({ type, ... }) [@25] cleanly
    if (ctx.emitVfx.length === 1) {
      ctx.emitVfx({ type: kind, attackId: ATTACK_ID, ...payload });
    } else {
      ctx.emitVfx(kind, payload);
    }
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('fx:vfx:burst', { kind, attackId: ATTACK_ID, ...payload });
  }
}

function dispatchRoomWreck(ctx, x, z, radius, power) {
  if (typeof ctx?.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(x, z, radius, power);
  }
  if (typeof ctx?.applyRoomDestruction === 'function') {
    ctx.applyRoomDestruction(x, z, radius, power, ATTACK_ID);
  }
  // Cross-attack synergy signal (e.g., detonates standing VGX-7200 server racks from @36!)
  if (typeof ctx?.emit === 'function') {
    ctx.emit('boss:quake_shockwave', { attackId: ATTACK_ID, x, z, radius, power });
  }
}

function createQuakeInstanceState(ctx) {
  const bp = readBossPos(ctx?.boss);
  return {
    _isQuakeState: true,
    instanceId: _nextInstanceId++,
    originX: bp.x,
    originZ: bp.z,
    baseYaw: bp.yaw,
    lockedHeading: false,
    stage: 'WINDUP', // 'WINDUP' | 'HOLD' | 'ACTIVE' | 'RECOVERY' | 'COOLING'
    elapsed: 0,
    activeElapsed: 0,
    recoveryElapsed: 0,
    coolingElapsed: 0,
    delayHeldSec: 0,
    overpressurized: false,
    overpressurizeRatio: 0,
    pistonHeight: 0,
    releaseFlashFired: false,
    impactFired: false,
    ring1SliceIdx: 0,
    ring2SliceIdx: 0,
    ring3Fired: false,
    wreckStageIdx: 0,
    hitsConnected: 0,
    guardBreaksLanded: 0,
    rollCatchesLanded: 0,
    telegraphIds: [],
    rings: [
      { id: 1, active: false, progress: 0, radius: 0, innerRadius: 0, intensity: 0 },
      { id: 2, active: false, progress: 0, radius: 0, innerRadius: 0, intensity: 0 },
      { id: 3, active: false, progress: 0, radius: 0, innerRadius: 0, intensity: 0 },
    ],
    faultLinesProgress: 0,
    faultLinesActive: false,
    craterActive: false,
    craterAge: 0,
    steamIntensity: 0,
    bannerPulseAge: -1, // Expanding "MARKET CORRECTION" holographic band timer
    debris: [],
    recentDebrisImpacts: [], // Consumed by 3D renderer for 48-shard bursts!
    animPose: {
      phase: 'lift',
      pistonHeight: 0,
      leverPull: 0,
      chairPitch: 0,
      chairSpinRate: 0,
      steamIntensity: 0,
      overpressurized: false,
    },
    visualState: { progress: 0, phase: 'windup' },
  };
}

function getQuakeState(ctx) {
  const custom = ctx?.boss?.activeAttack?.custom;
  if (custom && typeof custom === 'object') {
    if (!custom._quakeState) {
      custom._quakeState = createQuakeInstanceState(ctx);
      trackVisualState(custom._quakeState);
    }
    return custom._quakeState;
  }
  if (ctx && typeof ctx === 'object' && ctx._quakeState) {
    return ctx._quakeState;
  }
  if (ctx?.scratch) {
    if (Array.isArray(ctx.scratch)) {
      if (!ctx.scratch[0] || !ctx.scratch[0]._isQuakeState) {
        ctx.scratch[0] = createQuakeInstanceState(ctx);
        trackVisualState(ctx.scratch[0]);
      }
      return ctx.scratch[0];
    }
    if (typeof ctx.scratch === 'object') {
      if (!ctx.scratch._quakeState) {
        ctx.scratch._quakeState = createQuakeInstanceState(ctx);
        trackVisualState(ctx.scratch._quakeState);
      }
      return ctx.scratch._quakeState;
    }
  }
  const fresh = createQuakeInstanceState(ctx);
  if (ctx && typeof ctx === 'object') ctx._quakeState = fresh;
  trackVisualState(fresh);
  return fresh;
}

function scaledStageDamage(baseDmg, state) {
  const table = QUAKE_CONFIG.multiHitScale;
  const idx = clamp(state.hitsConnected, 0, table.length - 1);
  return Math.round(baseDmg * table[idx]);
}

// ============================================================================
// PURE-SIM SUBSYSTEMS: BALLISTIC DEBRIS & MULTI-RING EARTHSHAKER
// ============================================================================

function generateBallisticDebris(ctx, state) {
  const rand = readRand(ctx);
  const target = readTargetPos(ctx);
  const count = state.overpressurized
    ? QUAKE_CONFIG.debrisCountOver
    : QUAKE_CONFIG.debrisCountBase;

  const targetAngle = target
    ? Math.atan2(target.x - state.originX, target.z - state.originZ)
    : state.baseYaw;

  const targetDist = target
    ? Math.hypot(target.x - state.originX, target.z - state.originZ)
    : 8.5;

  const list = [];
  const minSepSq = 3.2 * 3.2;

  for (let i = 0; i < count; i++) {
    let angle;
    let dist;
    if (i === 0 && target) {
      angle = targetAngle + (rand() < 0.5 ? 1 : -1) * (0.34 + rand() * 0.26);
      dist = clamp(
        targetDist + 1.6 + rand() * 2.4,
        QUAKE_CONFIG.debrisMinDistFromOrigin,
        QUAKE_CONFIG.debrisMaxDistFromOrigin
      );
    } else if (i === 1 && target) {
      angle = targetAngle + (rand() < 0.5 ? -1 : 1) * (0.56 + rand() * 0.42);
      dist = clamp(
        targetDist + 0.6 + rand() * 3.4,
        QUAKE_CONFIG.debrisMinDistFromOrigin,
        QUAKE_CONFIG.debrisMaxDistFromOrigin
      );
    } else {
      const sectorBase = state.baseYaw + ((i - 1) / Math.max(1, count - 1)) * Math.PI * 2;
      angle = sectorBase + (rand() - 0.5) * 0.45;
      dist =
        QUAKE_CONFIG.debrisMinDistFromOrigin +
        rand() * (QUAKE_CONFIG.debrisMaxDistFromOrigin - QUAKE_CONFIG.debrisMinDistFromOrigin);
    }

    let tx = state.originX + Math.sin(angle) * dist;
    let tz = state.originZ + Math.cos(angle) * dist;
    const clamped = clampToArena(tx, tz, 1.4, ARENA_WALL_RADIUS);
    tx = clamped.x;
    tz = clamped.z;

    for (let j = 0; j < list.length; j++) {
      const dx = tx - list[j].targetX;
      const dz = tz - list[j].targetZ;
      if (dx * dx + dz * dz < minSepSq) {
        const pushAngle = angle + 0.44;
        const pClamped = clampToArena(
          state.originX + Math.sin(pushAngle) * dist,
          state.originZ + Math.cos(pushAngle) * dist,
          1.4,
          ARENA_WALL_RADIUS
        );
        tx = pClamped.x;
        tz = pClamped.z;
      }
    }

    const launchR = 1.6 + rand() * 1.4;
    const startX = state.originX + Math.sin(angle) * launchR;
    const startZ = state.originZ + Math.cos(angle) * launchR;
    const launchAt = 0.03 + i * 0.022;
    const flightDuration = 0.64 + i * 0.082 + rand() * 0.05;
    const landAt = launchAt + flightDuration;
    const peakHeight = 5.4 + rand() * 3.2 + (state.overpressurized ? 0.9 : 0);
    const kind = PROP_KINDS[i % PROP_KINDS.length];

    const item = {
      index: i,
      propKind: kind,
      startX,
      startZ,
      targetX: tx,
      targetZ: tz,
      x: startX,
      y: 0.2,
      z: startZ,
      rotX: rand() * Math.PI * 2,
      rotY: rand() * Math.PI * 2,
      rotZ: rand() * Math.PI * 2,
      spinX: (rand() - 0.5) * 9.5 + (rand() < 0.5 ? 4.0 : -4.0),
      spinY: (rand() - 0.5) * 8.0,
      spinZ: (rand() - 0.5) * 9.5,
      peakHeight,
      launchAt,
      flightDuration,
      landAt,
      impactRadius: QUAKE_CONFIG.debrisImpactRadius,
      telegraphSpawned: false,
      landed: false,
      landAge: 0,
    };
    list.push(item);

    safeCall(ctx?.spawnProjectile, {
      kind: `quake_debris_${kind}`,
      owner: 'boss',
      x: startX,
      y: 0.4,
      z: startZ,
      vx: (tx - startX) / flightDuration,
      vy: (4 * peakHeight) / flightDuration,
      vz: (tz - startZ) / flightDuration,
      gravity: (8 * peakHeight) / (flightDuration * flightDuration),
      radius: 0.75,
      impactRadius: item.impactRadius,
      damage: 0, // Resolved cleanly on touchdown in updateBallisticDebris!
      duration: flightDuration + 0.05,
      visualTag: `quake_debris_${kind}`,
      isBallistic: true,
      targetX: tx,
      targetZ: tz,
    });
  }

  return list;
}

function updateBallisticDebris(ctx, state, dt) {
  const tActive = state.activeElapsed;
  for (let i = 0; i < state.debris.length; i++) {
    const d = state.debris[i];
    if (d.landed) {
      d.landAge += dt;
      continue;
    }

    if (!d.telegraphSpawned && tActive >= d.landAt - QUAKE_CONFIG.debrisTelegraphLeadSec) {
      d.telegraphSpawned = true;
      const dur = Math.max(0.18, d.landAt - tActive);
      const tid = dispatchTelegraph(ctx, {
        id: `${ATTACK_ID}_deb_${state.instanceId}_${d.index}`,
        shape: TELEGRAPH_SHAPE.CIRCLE,
        x: d.targetX,
        z: d.targetZ,
        radius: d.impactRadius,
        duration: dur,
        progress: 0.1,
        color: '#ff6b1a',
        followBoss: false,
      });
      if (tid) state.telegraphIds.push(tid);
      dispatchVfx(ctx, 'p1_table_quake_debris_reticle', {
        x: d.targetX,
        z: d.targetZ,
        radius: d.impactRadius,
        duration: dur,
        propKind: d.propKind,
      });
    }

    if (tActive < d.launchAt) continue;

    const u = clamp((tActive - d.launchAt) / d.flightDuration, 0, 1);
    d.x = d.startX + (d.targetX - d.startX) * u;
    d.z = d.startZ + (d.targetZ - d.startZ) * u;
    d.y = 4 * d.peakHeight * u * (1 - u) + 0.15 * (1 - u);
    d.rotX += d.spinX * dt;
    d.rotY += d.spinY * dt;
    d.rotZ += d.spinZ * dt;

    if (tActive >= d.landAt) {
      d.landed = true;
      d.y = 0;
      d.x = d.targetX;
      d.z = d.targetZ;

      state.recentDebrisImpacts.push({
        x: d.targetX,
        z: d.targetZ,
        propKind: d.propKind,
        age: 0,
      });
      if (state.recentDebrisImpacts.length > 8) state.recentDebrisImpacts.shift();

      dispatchHitbox(state.hitCtx || ctx, {
        instanceId: state.instanceId,
        shape: HITBOX_SHAPE.CYLINDER,
        x: d.targetX,
        y: 0,
        z: d.targetZ,
        radius: d.impactRadius,
        height: 2.2,
        damage: scaledStageDamage(QUAKE_CONFIG.debrisDamage, state),
        staminaDamage: QUAKE_CONFIG.debrisStaminaDamage,
        poiseDamage: QUAKE_CONFIG.debrisPoiseDamage,
        knockback: QUAKE_CONFIG.debrisKnockback,
        damageType: DAMAGE_TYPE.PHYSICAL,
        destroysProps: true,
        durationSec: 0.11,
        hitstop: 0.06,
        stageTag: `debris_${d.index}`,
      });

      dispatchRoomWreck(ctx, d.targetX, d.targetZ, d.impactRadius + 1.2, 0.85);
      safeCall(ctx?.addCameraTrauma, 0.24, 1.0);

      const sfxId =
        d.propKind === 'vrdt_monitor'
          ? 'env_monitor_pop'
          : d.propKind === 'table_slab' || d.propKind === 'marble_shard'
            ? 'env_marble_crack'
            : d.propKind === 'espresso_briefcase'
              ? 'env_glass_shatter'
              : 'env_desk_smash';

      dispatchSfx(ctx, sfxId, {
        pos: { x: d.targetX, y: 0.2, z: d.targetZ },
        volume: 0.78,
        pitch: 0.92 + (d.index % 4) * 0.05,
      });

      dispatchVfx(ctx, 'p1_table_quake_debris_impact', {
        x: d.targetX,
        y: 0.1,
        z: d.targetZ,
        radius: d.impactRadius,
        propKind: d.propKind,
        overpressurized: state.overpressurized,
      });
    }
  }
}

function updateShockwaveRings(ctx, state) {
  const t = state.activeElapsed;
  const over = state.overpressurized;

  // --- RING 1: Fast Emerald Marble-Heave Annulus (fair inward-roll window!) ---
  if (t >= QUAKE_CONFIG.ring1StartSec && t <= QUAKE_CONFIG.ring1EndSec + 0.12) {
    const p1 = clamp(
      (t - QUAKE_CONFIG.ring1StartSec) / (QUAKE_CONFIG.ring1EndSec - QUAKE_CONFIG.ring1StartSec),
      0,
      1
    );
    const outerR =
      QUAKE_CONFIG.ring1StartRadius +
      (QUAKE_CONFIG.ring1MaxRadius - QUAKE_CONFIG.ring1StartRadius) * easeOutCubic(p1);
    const innerR = Math.max(0.5, outerR - QUAKE_CONFIG.ring1BandWidth);
    state.rings[0].active = p1 < 1;
    state.rings[0].progress = p1;
    state.rings[0].radius = outerR;
    state.rings[0].innerRadius = innerR;
    state.rings[0].intensity = Math.sin(p1 * Math.PI);

    const targetSlice = Math.min(
      QUAKE_CONFIG.ring1Slices,
      Math.floor(p1 * QUAKE_CONFIG.ring1Slices) + 1
    );
    while (state.ring1SliceIdx < targetSlice) {
      const idx = state.ring1SliceIdx++;
      const frac1 = (idx + 1) / QUAKE_CONFIG.ring1Slices;
      const rSpan = QUAKE_CONFIG.ring1MaxRadius - QUAKE_CONFIG.ring1StartRadius;
      const sliceOuter = QUAKE_CONFIG.ring1StartRadius + rSpan * frac1;
      const sliceInner = Math.max(3.4, sliceOuter - QUAKE_CONFIG.ring1BandWidth * 1.15);

      dispatchHitbox(state.hitCtx || ctx, {
        instanceId: state.instanceId,
        shape: HITBOX_SHAPE.RING,
        x: state.originX,
        y: 0,
        z: state.originZ,
        innerRadius: sliceInner,
        radius: sliceOuter,
        height: 1.5,
        damage: scaledStageDamage(QUAKE_CONFIG.ring1Damage, state),
        staminaDamage: QUAKE_CONFIG.ring1StaminaDamage,
        poiseDamage: QUAKE_CONFIG.ring1PoiseDamage,
        knockback: QUAKE_CONFIG.ring1Knockback,
        damageType: DAMAGE_TYPE.SHOCKWAVE,
        destroysProps: true,
        durationSec: 0.095,
        hitstop: 0.08,
        stageTag: `ring1_${idx}`,
      });

      if (idx === QUAKE_CONFIG.ring1Slices - 1 && state.wreckStageIdx < 2) {
        state.wreckStageIdx = 2;
        dispatchRoomWreck(ctx, state.originX, state.originZ, QUAKE_CONFIG.wreckRadii[1], 0.95);
      }
      if (idx === 0) {
        dispatchVfx(ctx, 'floor_quake', {
          ringIndex: 1,
          x: state.originX,
          z: state.originZ,
          maxRadius: QUAKE_CONFIG.ring1MaxRadius,
          duration: QUAKE_CONFIG.ring1EndSec - QUAKE_CONFIG.ring1StartSec,
          color: '#4cff1a',
        });
      }
    }
  } else {
    state.rings[0].active = false;
    state.rings[0].intensity = 0;
  }

  // --- RING 2: Delayed Tectonic Slab Wave (+0.54s roll-catcher!) ---
  if (t >= QUAKE_CONFIG.ring2StartSec && t <= QUAKE_CONFIG.ring2EndSec + 0.14) {
    const p2 = clamp(
      (t - QUAKE_CONFIG.ring2StartSec) / (QUAKE_CONFIG.ring2EndSec - QUAKE_CONFIG.ring2StartSec),
      0,
      1
    );
    const outerR =
      QUAKE_CONFIG.ring2StartRadius +
      (QUAKE_CONFIG.ring2MaxRadius - QUAKE_CONFIG.ring2StartRadius) * easeOutCubic(p2);
    const innerR = Math.max(0.8, outerR - QUAKE_CONFIG.ring2BandWidth);
    state.rings[1].active = p2 < 1;
    state.rings[1].progress = p2;
    state.rings[1].radius = outerR;
    state.rings[1].innerRadius = innerR;
    state.rings[1].intensity = Math.sin(p2 * Math.PI);

    const targetSlice = Math.min(
      QUAKE_CONFIG.ring2Slices,
      Math.floor(p2 * QUAKE_CONFIG.ring2Slices) + 1
    );
    while (state.ring2SliceIdx < targetSlice) {
      const idx = state.ring2SliceIdx++;
      const frac1 = (idx + 1) / QUAKE_CONFIG.ring2Slices;
      const rSpan = QUAKE_CONFIG.ring2MaxRadius - QUAKE_CONFIG.ring2StartRadius;
      const sliceOuter = QUAKE_CONFIG.ring2StartRadius + rSpan * frac1;
      const sliceInner = Math.max(5.2, sliceOuter - QUAKE_CONFIG.ring2BandWidth * 1.15);

      dispatchHitbox(state.hitCtx || ctx, {
        instanceId: state.instanceId,
        shape: HITBOX_SHAPE.RING,
        x: state.originX,
        y: 0,
        z: state.originZ,
        innerRadius: sliceInner,
        radius: sliceOuter,
        height: 2.1,
        damage: scaledStageDamage(
          over ? QUAKE_CONFIG.ring2DamageOver : QUAKE_CONFIG.ring2Damage,
          state
        ),
        staminaDamage: QUAKE_CONFIG.ring2StaminaDamage,
        poiseDamage: QUAKE_CONFIG.ring2PoiseDamage,
        knockback: QUAKE_CONFIG.ring2Knockback,
        damageType: DAMAGE_TYPE.SHOCKWAVE,
        destroysProps: true,
        durationSec: 0.10,
        hitstop: 0.095,
        stageTag: `ring2_${idx}`,
      });

      if (idx === 0) {
        safeCall(ctx?.addCameraTrauma, 0.45, 2.5);
        dispatchSfx(ctx, 'env_marble_crack', {
          pos: { x: state.originX, y: 0, z: state.originZ },
          volume: 0.88,
          pitch: 0.82,
        });
        dispatchVfx(ctx, 'floor_quake', {
          ringIndex: 2,
          x: state.originX,
          z: state.originZ,
          maxRadius: QUAKE_CONFIG.ring2MaxRadius,
          duration: QUAKE_CONFIG.ring2EndSec - QUAKE_CONFIG.ring2StartSec,
          color: over ? '#ffc845' : '#28d800',
        });
      }
      if (idx === QUAKE_CONFIG.ring2Slices - 1 && state.wreckStageIdx < 3) {
        state.wreckStageIdx = 3;
        dispatchRoomWreck(ctx, state.originX, state.originZ, QUAKE_CONFIG.wreckRadii[2], 1.15);
      }
    }
  } else {
    state.rings[1].active = false;
    state.rings[1].intensity = 0;
  }

  // --- RING 3: Outer Anti-Heal Rim + 6 Radial Prism Fault Lines (+1.06s) ---
  if (t >= QUAKE_CONFIG.ring3StartSec && t <= QUAKE_CONFIG.ring3EndSec + 0.15) {
    const p3 = clamp(
      (t - QUAKE_CONFIG.ring3StartSec) / (QUAKE_CONFIG.ring3EndSec - QUAKE_CONFIG.ring3StartSec),
      0,
      1
    );
    state.rings[2].active = p3 < 1;
    state.rings[2].progress = p3;
    state.rings[2].innerRadius = QUAKE_CONFIG.ring3InnerRadius;
    state.rings[2].radius =
      QUAKE_CONFIG.ring3InnerRadius +
      (QUAKE_CONFIG.ring3OuterRadius - QUAKE_CONFIG.ring3InnerRadius) * easeOutCubic(p3);
    state.rings[2].intensity = Math.sin(p3 * Math.PI);
    state.faultLinesActive = p3 < 1;
    state.faultLinesProgress = p3;

    if (!state.ring3Fired) {
      state.ring3Fired = true;

      // Part A: Outer Perimeter Anti-Heal Ring (inner r < 11.2m stays clear!)
      dispatchHitbox(state.hitCtx || ctx, {
        instanceId: state.instanceId,
        shape: HITBOX_SHAPE.RING,
        x: state.originX,
        y: 0,
        z: state.originZ,
        innerRadius: QUAKE_CONFIG.ring3InnerRadius,
        radius: QUAKE_CONFIG.ring3OuterRadius,
        height: 2.8,
        damage: scaledStageDamage(
          over ? QUAKE_CONFIG.ring3DamageOver : QUAKE_CONFIG.ring3Damage,
          state
        ),
        staminaDamage: QUAKE_CONFIG.ring3StaminaDamage,
        poiseDamage: QUAKE_CONFIG.ring3PoiseDamage,
        knockback: QUAKE_CONFIG.ring3Knockback,
        damageType: DAMAGE_TYPE.SHOCKWAVE,
        destroysProps: true,
        durationSec: QUAKE_CONFIG.ring3DurationSec,
        hitstop: 0.11,
        stageTag: 'ring3_outer_rim',
      });

      // Part B: 6 Radiating Prism Fault Lines (60 deg spacing -> 45 deg safe wedges + safe center!)
      const lineCount = QUAKE_CONFIG.faultLineCount;
      const halfLen = QUAKE_CONFIG.faultLineLength * 0.5;
      const centerDist = QUAKE_CONFIG.faultLineInnerStart + halfLen;
      for (let k = 0; k < lineCount; k++) {
        const yaw = state.baseYaw + (k * Math.PI * 2) / lineCount;
        const fx = state.originX + Math.sin(yaw) * centerDist;
        const fz = state.originZ + Math.cos(yaw) * centerDist;

        dispatchHitbox(state.hitCtx || ctx, {
          instanceId: state.instanceId,
          shape: HITBOX_SHAPE.BOX,
          x: fx,
          y: 0,
          z: fz,
          yaw,
          width: QUAKE_CONFIG.faultLineWidth,
          length: QUAKE_CONFIG.faultLineLength,
          height: 2.6,
          damage: scaledStageDamage(
            over ? QUAKE_CONFIG.faultLineDamageOver : QUAKE_CONFIG.faultLineDamage,
            state
          ),
          staminaDamage: 46,
          poiseDamage: 56,
          knockback: 9.2,
          damageType: DAMAGE_TYPE.SHOCKWAVE,
          destroysProps: true,
          durationSec: 0.20,
          hitstop: 0.09,
          stageTag: `ring3_fault_${k}`,
        });
      }

      if (state.wreckStageIdx < 4) {
        state.wreckStageIdx = 4;
        dispatchRoomWreck(ctx, state.originX, state.originZ, QUAKE_CONFIG.wreckRadii[3], 1.35);
      }

      safeCall(ctx?.addCameraTrauma, 0.72, 4.5);
      dispatchSfx(ctx, 'p1_12_quake_boom', {
        pos: { x: state.originX, y: 0, z: state.originZ },
        volume: 0.85,
        pitch: 0.78,
      });
      dispatchVfx(ctx, 'p1_table_quake_fault_rupture', {
        x: state.originX,
        z: state.originZ,
        baseYaw: state.baseYaw,
        lineCount,
        innerRadius: QUAKE_CONFIG.ring3InnerRadius,
        outerRadius: QUAKE_CONFIG.ring3OuterRadius,
        overpressurized: over,
      });
    }
  } else {
    state.rings[2].active = false;
    state.rings[2].intensity = 0;
    state.faultLinesActive = false;
  }
}

// Core stage steppers shared cleanly by @11 contracts, @25 registry, and @19 boss-controller!

function beginWindup(ctx, state) {
  const bp = readBossPos(ctx?.boss);
  state.stage = 'WINDUP';
  state.elapsed = 0;
  state.originX = bp.x;
  state.originZ = bp.z;
  state.baseYaw = bp.yaw;
  state.steamIntensity = 0.65;

  if (ctx?.boss) {
    if (ctx.boss.vel) {
      ctx.boss.vel.x *= 0.25;
      ctx.boss.vel.z *= 0.25;
    } else {
      ctx.boss.vx = (ctx.boss.vx || 0) * 0.25;
      ctx.boss.vz = (ctx.boss.vz || 0) * 0.25;
    }
  }

  dispatchSfx(ctx, 'p1_12_quake_charge', {
    pos: { x: state.originX, y: 0.5, z: state.originZ },
    volume: 0.95,
  });

  const coreTid = dispatchTelegraph(ctx, {
    id: `${ATTACK_ID}_core_${state.instanceId}`,
    shape: TELEGRAPH_SHAPE.CIRCLE,
    x: state.originX,
    z: state.originZ,
    radius: QUAKE_CONFIG.craterRadius,
    duration: QUAKE_CONFIG.windupSec,
    progress: 0.05,
    color: '#4cff1a',
    followBoss: true,
    lockBeforeActiveSec: QUAKE_CONFIG.headingLockBeforeDropSec,
  });
  if (coreTid) state.telegraphIds.push(coreTid);

  const rimTid = dispatchTelegraph(ctx, {
    id: `${ATTACK_ID}_rim_${state.instanceId}`,
    shape: TELEGRAPH_SHAPE.RING,
    x: state.originX,
    z: state.originZ,
    innerRadius: QUAKE_CONFIG.ring3InnerRadius,
    radius: QUAKE_CONFIG.ring3OuterRadius,
    duration: QUAKE_CONFIG.windupSec + QUAKE_CONFIG.ring3StartSec,
    progress: 0.02,
    color: '#28d800',
    followBoss: false,
  });
  if (rimTid) state.telegraphIds.push(rimTid);

  dispatchVfx(ctx, 'p1_table_quake_windup', {
    x: state.originX,
    z: state.originZ,
    yaw: state.baseYaw,
    windupSec: QUAKE_CONFIG.windupSec,
    craterRadius: QUAKE_CONFIG.craterRadius,
  });
}

function stepWindup(ctx, state, dt, holdSec, isHoldingStage = false) {
  state.delayHeldSec = clamp(holdSec, 0, QUAKE_CONFIG.holdDelayMaxSec);
  const totalWindup = QUAKE_CONFIG.windupSec + state.delayHeldSec;
  const timeLeft = isHoldingStage
    ? Math.max(0.14, QUAKE_CONFIG.holdDelayMaxSec - state.delayHeldSec)
    : Math.max(0, totalWindup - state.elapsed);
  const liftNorm = clamp(state.elapsed / Math.max(0.1, QUAKE_CONFIG.windupSec), 0, 1);

  state.overpressurizeRatio = clamp(
    state.delayHeldSec / Math.max(0.01, QUAKE_CONFIG.holdDelayMaxSec),
    0,
    1
  );
  if (state.delayHeldSec >= QUAKE_CONFIG.overpressurizeThresholdSec) {
    state.overpressurized = true;
  }

  const bp = readBossPos(ctx?.boss);
  if (ctx?.boss && (isHoldingStage || timeLeft > QUAKE_CONFIG.headingLockBeforeDropSec)) {
    state.originX = bp.x;
    state.originZ = bp.z;
    state.baseYaw = bp.yaw;
  } else {
    state.lockedHeading = true;
  }

  // Hydraulic vertical throne elevation curve:
  //   - WINDUP 0..0.55: Snappy pneumatic lift 0.0m -> 2.60m
  //   - WINDUP 0.55..0.88: Tense levitating apex hover (baits panic-rollers!)
  //   - HOLD (Over-Pressurize): Pumps higher 2.60m -> 3.30m in amber-gold without dropping early!
  //   - Final 0.12s before impact (non-holding): Explosive gravity slam straight into obsidian floor!
  const basePeak = QUAKE_CONFIG.pistonLiftHeightBase;
  const overPeak =
    basePeak +
    (QUAKE_CONFIG.pistonLiftHeightOver - basePeak) * easeOutCubic(state.overpressurizeRatio);

  let h = 0;
  let animPhase = 'lift';
  if (isHoldingStage || state.delayHeldSec > 0.02) {
    // Actively over-pressurizing at apex: stays high and pumps higher with hydraulic tremor!
    const pumpPulse = Math.sin(state.delayHeldSec * Math.PI * 5.0) * 0.11 + 0.06;
    if (!isHoldingStage && timeLeft <= 0.11) {
      const dropT = clamp(1 - timeLeft / 0.11, 0, 1);
      h = overPeak * (1 - easeInQuart(dropT));
      animPhase = 'drop';
    } else {
      h = overPeak + pumpPulse;
      animPhase = state.overpressurized ? 'overpressurize' : 'apex_hold';
    }
  } else if (liftNorm < 0.55) {
    h = basePeak * easeOutCubic(liftNorm / 0.55);
    animPhase = 'lift';
  } else if (liftNorm < 0.88) {
    const hangT = (liftNorm - 0.55) / 0.33;
    h = basePeak + Math.sin(hangT * Math.PI * 2) * 0.05;
    animPhase = 'apex_hold';
  } else {
    const dropT = clamp((liftNorm - 0.88) / 0.12, 0, 1);
    h = basePeak * (1 - easeInQuart(dropT));
    animPhase = 'drop';
  }

  state.pistonHeight = Math.max(0, h);
  state.steamIntensity = 0.55 + 0.45 * liftNorm + (state.overpressurized ? 0.35 : 0);

  const pitch = animPhase === 'drop' ? 0.24 : -0.14 * clamp(liftNorm * 1.6, 0, 1);
  writeBossElevation(ctx?.boss, state.pistonHeight, pitch);

  if (!state.releaseFlashFired && !isHoldingStage && timeLeft <= QUAKE_CONFIG.releaseFlashSec) {
    state.releaseFlashFired = true;
    dispatchSfx(ctx, 'boss_telegraph_heavy', {
      pos: { x: state.originX, y: state.pistonHeight, z: state.originZ },
      volume: 0.9,
      pitch: state.overpressurized ? 1.18 : 1.0,
    });
    dispatchVfx(ctx, 'p1_table_quake_release_flash', {
      x: state.originX,
      y: state.pistonHeight + 0.8,
      z: state.originZ,
      overpressurized: state.overpressurized,
    });
  }

  state.animPose.phase = animPhase;
  state.animPose.pistonHeight = state.pistonHeight;
  state.animPose.leverPull =
    liftNorm < 0.28 ? easeOutCubic(liftNorm / 0.28) : state.overpressurized ? 0.92 : 0.4;
  state.animPose.chairPitch = pitch;
  state.animPose.chairSpinRate = animPhase === 'overpressurize' ? 3.8 : 0.8;
  state.animPose.steamIntensity = state.steamIntensity;
  state.animPose.overpressurized = state.overpressurized;
  state.visualState.phase = isHoldingStage || state.overpressurized ? 'hold' : 'windup';
  state.visualState.progress = clamp(state.elapsed / Math.max(0.1, totalWindup), 0, 1);
}

function beginActiveSlam(ctx, state, deferHit = false) {
  if (state.impactFired) return;
  state.impactFired = true;
  state.stage = 'ACTIVE';
  state.activeElapsed = 0;
  state.pistonHeight = 0;
  state.craterActive = true;
  state.craterAge = 0;
  state.bannerPulseAge = 0;

  const bp = readBossPos(ctx?.boss);
  if (ctx?.boss) {
    state.originX = bp.x;
    state.originZ = bp.z;
    writeBossElevation(ctx.boss, 0, 0.28);
    if ('vy' in ctx.boss) ctx.boss.vy = 0;
  }

  const over = state.overpressurized;
  const craterR = over ? QUAKE_CONFIG.craterRadiusOver : QUAKE_CONFIG.craterRadius;
  const craterDmg = over ? QUAKE_CONFIG.craterDamageOver : QUAKE_CONFIG.craterDamage;

  // HIT 0: Point-Blank Hydraulic Crater Slam (crushes melee huggers & shatters shields!)
  const craterHit = {
    instanceId: state.instanceId,
    shape: HITBOX_SHAPE.CYLINDER,
    x: state.originX,
    y: 0,
    z: state.originZ,
    radius: craterR,
    height: 2.8,
    damage: scaledStageDamage(craterDmg, state),
    staminaDamage: QUAKE_CONFIG.craterStaminaDamage,
    poiseDamage: QUAKE_CONFIG.craterPoiseDamage,
    knockback: QUAKE_CONFIG.craterKnockback,
    damageType: DAMAGE_TYPE.SHOCKWAVE,
    destroysProps: true,
    durationSec: QUAKE_CONFIG.craterDurationSec,
    hitstop: QUAKE_CONFIG.hitstopSec,
    stageTag: 'crater_slam',
  };
  if (deferHit) state.pendingHit = craterHit; // the engine's call follows in this same step and lands it
  else dispatchHitbox(ctx, craterHit);

  state.wreckStageIdx = 1;
  dispatchRoomWreck(ctx, state.originX, state.originZ, QUAKE_CONFIG.wreckRadii[0], 1.45);

  // Launch "Downward Guidance Debris Rain" ballistic office props!
  state.debris = generateBallisticDebris(ctx, state);

  safeCall(ctx?.addCameraTrauma, over ? 0.98 : 0.85, over ? 7.5 : 6.0);
  safeCall(ctx?.applyBossImpulse, 0, 0, over ? 2.6 : 1.6);

  dispatchSfx(ctx, 'p1_12_quake_boom', {
    pos: { x: state.originX, y: 0, z: state.originZ },
    volume: 1.0,
    pitch: over ? 0.92 : 1.0,
  });
  dispatchSfx(ctx, 'env_marble_crack', {
    pos: { x: state.originX, y: 0, z: state.originZ },
    volume: 0.95,
  });

  dispatchVfx(ctx, 'floor_quake', {
    x: state.originX,
    z: state.originZ,
    yaw: state.baseYaw,
    craterRadius: craterR,
    overpressurized: over,
    debrisCount: state.debris.length,
  });
}

function stepActive(ctx, state, dt) {
  if (!state.impactFired) beginActiveSlam(ctx, state);
  state.activeElapsed += dt;
  state.craterAge += dt;
  if (state.bannerPulseAge >= 0) state.bannerPulseAge += dt;
  state.pistonHeight = Math.max(0, state.pistonHeight - dt * 18);

  const pitch = Math.max(0, 0.22 * (1 - state.activeElapsed * 3.5));
  writeBossElevation(ctx?.boss, 0, pitch);

  updateShockwaveRings(ctx, state);
  updateBallisticDebris(ctx, state, dt);

  state.steamIntensity = clamp(0.8 - state.activeElapsed * 0.35, 0.25, 0.85);
  state.animPose.phase = 'impact';
  state.animPose.pistonHeight = 0;
  state.animPose.steamIntensity = state.steamIntensity;
  state.visualState.phase = 'active';
  state.visualState.progress = clamp(state.activeElapsed / QUAKE_CONFIG.activeSec, 0, 1);
}

function stepRecovery(ctx, state, dt) {
  state.stage = 'RECOVERY';
  state.activeElapsed += dt;
  state.recoveryElapsed += dt;
  state.craterAge += dt;
  if (state.bannerPulseAge >= 0) state.bannerPulseAge += dt;
  updateBallisticDebris(ctx, state, dt);

  const recDur = state.overpressurized
    ? QUAKE_CONFIG.overpressurizedRecoverySec
    : QUAKE_CONFIG.recoverySec;
  const recNorm = clamp(state.recoveryElapsed / recDur, 0, 1);
  const sputter =
    recNorm < 0.55 ? Math.abs(Math.sin(recNorm * Math.PI * 5)) * 0.14 * (1 - recNorm) : 0;
  state.pistonHeight = sputter;
  state.steamIntensity = (1 - recNorm) * 0.9;

  const pitch = -0.08 * Math.sin(recNorm * Math.PI);
  writeBossElevation(ctx?.boss, sputter, pitch);

  state.animPose.phase = 'steam_recovery';
  state.animPose.pistonHeight = sputter;
  state.animPose.leverPull = 0;
  state.animPose.chairPitch = pitch;
  state.animPose.chairSpinRate = 0;
  state.animPose.steamIntensity = state.steamIntensity;
  state.visualState.phase = 'recovery';
  state.visualState.progress = recNorm;
}

// ============================================================================
// ATTACK DEFINITION (100% compatible with @11 contracts, @25 registry, @19 boss-controller, @16 vfx!)
// ============================================================================

export const attack = {
  id: ATTACK_ID,
  name: 'Pneumatic Floor Quake',
  shortName: 'Floor Quake',
  subtitle: 'DOWNWARD GUIDANCE RESET',
  phase: 1,
  slot: ATTACK_SLOTS.ULTIMATE,
  slotAlias: 'ult',
  category: 'ultimate',
  tacticalRole:
    'Signature P1 ultimate: hydraulic sky-lift into 3-ring marble quake, 6 Prism fault lines & flying office debris',
  shortDesc:
    'Hydraulic chair sky-lift into multi-ring marble shockwaves & flying office debris. Hold to over-pressurize & delay slam!',
  gestureKbm: 'SPACE / Hold R',
  gesturePad: 'A / LB+RB',

  // Flat contract timings & resources (@11 src/contracts/attack.js & @6 spec-auditor)
  windupSec: QUAKE_CONFIG.windupSec,
  activeSec: QUAKE_CONFIG.activeSec,
  recoverySec: QUAKE_CONFIG.recoverySec,
  cooldownSec: QUAKE_CONFIG.cooldownSec,
  overclockCost: QUAKE_CONFIG.overclockCost,
  overclockGain: QUAKE_CONFIG.overclockGainOnHit,
  heatCost: QUAKE_CONFIG.heatCost,
  minRange: 0.0,
  maxRange: 17.6,
  trackingSpeedMult: QUAKE_CONFIG.trackingSpeedMult,

  // Structured @25 P1AttackRegistry fields
  timing: {
    windup: QUAKE_CONFIG.windupSec,
    active: QUAKE_CONFIG.activeSec,
    recovery: QUAKE_CONFIG.recoverySec,
    total: QUAKE_CONFIG.windupSec + QUAKE_CONFIG.activeSec + QUAKE_CONFIG.recoverySec,
    holdWindow: {
      minSec: QUAKE_CONFIG.holdDelayMinSec,
      maxSec: QUAKE_CONFIG.holdDelayMaxSec,
      trackRateRad: 1.15,
      bonusDamageMult: 1.2,
    },
    comboSteps: null,
  },
  resources: {
    cooldown: QUAKE_CONFIG.cooldownSec,
    heatCost: QUAKE_CONFIG.heatCost,
    ultCost: 100,
    ultGain: 0,
  },
  combat: {
    damage: QUAKE_CONFIG.craterDamage,
    poiseDamage: QUAKE_CONFIG.craterPoiseDamage,
    staminaPressure: QUAKE_CONFIG.craterStaminaDamage,
    minRange: 0.0,
    maxRange: 17.6,
    hyperArmor: 1.0,
    turnRate: 1.15,
    hitstop: QUAKE_CONFIG.hitstopSec,
    unblockable: false,
    unparryable: true,
    guardBreak: true,
    antiHeal: true,
    roomDestruction: 1.0,
    rollCatchScore: 0.94,
  },
  holdWindow: {
    minSec: QUAKE_CONFIG.holdDelayMinSec,
    maxSec: QUAKE_CONFIG.holdDelayMaxSec,
    trackRateRad: 1.15,
    bonusDamageMult: 1.2,
  },

  // Soulslike AI & WorkLink learning tags
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  hasHyperArmor: true,
  maxComboSteps: 1,
  tags: ['ultimate', 'aoe', 'shockwave', 'delayed', 'roll_catch', 'anti_heal', 'room_wreck', 'hank_trigger', 'guard_break'],
  worklinkTags: ['ultimate', 'delayed', 'multi_ring', 'anti_heal', 'room_wreck', 'guard_break'],
  safePocketHint: 'inward_roll_ring1',

  // Declarative default telegraph (read immediately by fair AI perception & UI)
  telegraph: {
    shape: TELEGRAPH_SHAPE.RING,
    radius: QUAKE_CONFIG.ring1MaxRadius,
    innerRadius: 0.0,
    color: '#4cff1a',
    followBoss: true,
    lockBeforeActiveSec: QUAKE_CONFIG.headingLockBeforeDropSec,
  },

  // Dynamic multi-stage hitboxes emitted cleanly in active hooks (zero double-spawn!)
  ownsHits: true, // only crater, rings, fault lines and debris that are drawn hit: no invisible stand-in
  hitboxes: [],

  stageBreakdown: [
    { stage: 'crater', atSec: 0.0, radius: QUAKE_CONFIG.craterRadius, damage: QUAKE_CONFIG.craterDamage },
    { stage: 'ring1', atSec: QUAKE_CONFIG.ring1StartSec, radius: QUAKE_CONFIG.ring1MaxRadius, damage: QUAKE_CONFIG.ring1Damage },
    { stage: 'ring2', atSec: QUAKE_CONFIG.ring2StartSec, radius: QUAKE_CONFIG.ring2MaxRadius, damage: QUAKE_CONFIG.ring2Damage },
    { stage: 'ring3', atSec: QUAKE_CONFIG.ring3StartSec, radius: QUAKE_CONFIG.ring3OuterRadius, damage: QUAKE_CONFIG.ring3Damage },
    { stage: 'debris', atSec: 0.72, radius: QUAKE_CONFIG.debrisImpactRadius, damage: QUAKE_CONFIG.debrisDamage },
  ],

  // Animation & Audio cues (aligned to notes/audio-budget.md, voice-boss-manifest.js & boss-anim.js)
  animId: 'p1_table_quake',
  animPose: 'p1_table_quake',
  voiceKey: 'boss_p1_12_quake',
  sfxWindup: 'p1_12_quake_charge',
  sfxActive: 'p1_12_quake_boom',
  sfx: {
    telegraph: 'p1_12_quake_charge',
    active: 'p1_12_quake_boom',
    secondary: 'env_marble_crack',
  },
  barks: WORKLINK_QUIPS,

  // --------------------------------------------------------------------------
  // INTERFACE 1: @25 P1AttackRegistry (onStart / onUpdate / onCancel)
  // --------------------------------------------------------------------------
  onStart(ctx) {
    const inst = createQuakeInstanceState(ctx);
    trackVisualState(inst);
    beginWindup(ctx, inst);
    return inst;
  },

  onUpdate(inst, ctx, dt = 1 / 60) {
    if (!inst || inst.done) return 'done';
    inst.elapsed += dt;

    if (inst.stage === 'WINDUP') {
      const wantsHold = Boolean(ctx?.input?.isHeld) && inst.elapsed >= QUAKE_CONFIG.windupSec * 0.82;
      stepWindup(ctx, inst, dt, inst.delayHeldSec, wantsHold);
      if (inst.elapsed >= QUAKE_CONFIG.windupSec) {
        if (ctx?.input?.isHeld && inst.delayHeldSec < QUAKE_CONFIG.holdDelayMaxSec) {
          inst.stage = 'HOLD';
        } else {
          beginActiveSlam(ctx, inst);
        }
      }
      return inst.stage === 'HOLD' ? 'hold' : inst.stage === 'ACTIVE' ? 'active' : 'windup';
    }

    if (inst.stage === 'HOLD') {
      inst.delayHeldSec += dt;
      const stillHolding = Boolean(ctx?.input?.isHeld) && inst.delayHeldSec < QUAKE_CONFIG.holdDelayMaxSec;
      stepWindup(ctx, inst, dt, inst.delayHeldSec, stillHolding);
      if (!stillHolding) {
        if (!inst.releaseFlashFired) {
          inst.releaseFlashFired = true;
          dispatchSfx(ctx, 'boss_telegraph_heavy', {
            pos: { x: inst.originX, y: inst.pistonHeight, z: inst.originZ },
            volume: 0.92,
            pitch: 1.18,
          });
        }
        beginActiveSlam(ctx, inst);
        return 'active';
      }
      return 'hold';
    }

    if (inst.stage === 'ACTIVE') {
      stepActive(ctx, inst, dt);
      if (inst.activeElapsed >= QUAKE_CONFIG.activeSec) {
        inst.stage = 'RECOVERY';
        inst.recoveryElapsed = 0;
        dispatchVfx(ctx, 'p1_table_quake_steam_vent', {
          x: inst.originX,
          z: inst.originZ,
          duration: inst.overpressurized
            ? QUAKE_CONFIG.overpressurizedRecoverySec
            : QUAKE_CONFIG.recoverySec,
        });
        return 'recovery';
      }
      return 'active';
    }

    if (inst.stage === 'RECOVERY') {
      stepRecovery(ctx, inst, dt);
      const recDur = inst.overpressurized
        ? QUAKE_CONFIG.overpressurizedRecoverySec
        : QUAKE_CONFIG.recoverySec;
      if (inst.recoveryElapsed >= recDur) {
        inst.stage = 'COOLING';
        inst.done = true;
        writeBossElevation(ctx?.boss, 0, 0);
        return 'done';
      }
      return 'recovery';
    }

    inst.done = true;
    return 'done';
  },

  onCancel(inst, ctx) {
    if (!inst) return;
    inst.done = true;
    inst.stage = 'COOLING';
    inst.pistonHeight = 0;
    inst.steamIntensity = 0.25;
    writeBossElevation(ctx?.boss, 0, 0);
  },

  // --------------------------------------------------------------------------
  // INTERFACE 2: @11 src/contracts/attack.js (onWindup / onTick / onActive / onRecovery / onHit)
  // --------------------------------------------------------------------------
  onWindup(ctx) {
    const state = getQuakeState(ctx);
    beginWindup(ctx, state);
  },

  onTick(ctx) {
    if (isEngineCtx(ctx)) return; // picture, sound, time and hits all run in the controller's call
    const state = getQuakeState(ctx);
    const dt = Number(ctx?.dt || 1 / 60);
    const boss = ctx?.boss;
    const stage = ctx?.stage || boss?.activeAttack?.stage || state.stage;
    state.elapsed = Number(ctx?.elapsed ?? state.elapsed + dt);
    const holdSec = Number(ctx?.delayHeldSec ?? boss?.activeAttack?.delayHeldSec ?? state.delayHeldSec);

    if (stage === 'WINDUP' || stage === 'HOLD') {
      state.stage = stage;
      stepWindup(ctx, state, dt, holdSec, stage === 'HOLD');
    } else if (stage === 'ACTIVE') {
      state.stage = 'ACTIVE';
      stepActive(ctx, state, dt * QUAKE_CONFIG.activeRate);
    } else if (stage === 'RECOVERY') {
      stepRecovery(ctx, state, dt);
    }
  },

  onActive(ctx) {
    const state = getQuakeState(ctx);
    if (isEngineCtx(ctx)) {
      state.hitCtx = ctx;
      if (state.pendingHit) dispatchHitbox(ctx, state.pendingHit);
      state.pendingHit = null;
      return;
    }
    beginActiveSlam(ctx, state, true);
  },

  onRecovery(ctx) {
    const state = getQuakeState(ctx);
    state.stage = 'RECOVERY';
    state.recoveryElapsed = 0;
    if (state.overpressurized && ctx?.boss?.activeAttack) {
      ctx.boss.activeAttack.recoverySec = QUAKE_CONFIG.overpressurizedRecoverySec;
    }
    dispatchVfx(ctx, 'p1_table_quake_steam_vent', {
      x: state.originX,
      z: state.originZ,
      duration: state.overpressurized
        ? QUAKE_CONFIG.overpressurizedRecoverySec
        : QUAKE_CONFIG.recoverySec,
    });
  },

  onHit(ctx, hitResult) {
    const state = getQuakeState(ctx);
    state.hitsConnected++;
    if (hitResult?.guardBroken) {
      state.guardBreaksLanded++;
      dispatchSfx(ctx, 'boss_guard_break', {
        pos: hitResult.pos || { x: state.originX, y: 0.5, z: state.originZ },
        volume: 1.0,
      });
    }
    if (hitResult?.isRollCatch) state.rollCatchesLanded++;
    safeCall(ctx?.addCameraTrauma, hitResult?.isRollCatch ? 0.45 : 0.3, 2.0);
    dispatchSfx(ctx, 'boss_hitstop_crunch', {
      pos: hitResult?.pos || { x: state.originX, y: 0.5, z: state.originZ },
      volume: 0.85,
    });
  },

  // --------------------------------------------------------------------------
  // INTERFACE 3: @19 src/boss/boss-controller.js (onWindupStart .. onEnd)
  // --------------------------------------------------------------------------
  onWindupStart(attackContext) {
    const state = getQuakeState(attackContext);
    beginWindup(attackContext, state);
  },

  onWindupTick(attackContext, dt) {
    const state = getQuakeState(attackContext);
    state.elapsed += dt;
    stepWindup(attackContext, state, dt, Number(attackContext?.boss?.holdDelayElapsed || 0));
  },

  onHoldTick(attackContext, dt) {
    const state = getQuakeState(attackContext);
    state.stage = 'HOLD';
    state.elapsed += dt;
    stepWindup(
      attackContext,
      state,
      dt,
      Number(attackContext?.boss?.holdDelayElapsed || state.delayHeldSec + dt),
      true
    );
  },

  onActiveStart(attackContext) {
    const state = getQuakeState(attackContext);
    beginActiveSlam(attackContext, state);
  },

  onActiveTick(attackContext, dt) {
    const state = getQuakeState(attackContext);
    stepActive(attackContext, state, dt);
  },

  onRecoveryStart(attackContext) {
    const state = getQuakeState(attackContext);
    state.stage = 'RECOVERY';
    state.recoveryElapsed = 0;
  },

  onEnd(attackContext) {
    const state = getQuakeState(attackContext);
    state.stage = 'COOLING';
    state.pistonHeight = 0;
    writeBossElevation(attackContext?.boss, 0, 0);
  },
};

// ============================================================================
// BROWSER-ONLY AAA 3D PROCEDURAL VISUALS (ZERO top-level Three.js imports!)
// Plugs directly into @16 src/render/vfx.js:
//   plugin.createVisuals(THREE, ctx)
//   plugin.updateVisuals(THREE, ctx, simState, dt)
//   plugin.disposeVisuals(THREE, ctx)
// ============================================================================

const QUAKE_TELEGRAPH_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldPos;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const QUAKE_TELEGRAPH_FRAG = /* glsl */ `
uniform float uTime;
uniform float uProgress;
uniform float uOverpressurized;
uniform float uSnapFlash;
uniform float uOpacity;
uniform float uBaseYaw;
uniform vec2 uOriginXZ;

varying vec2 vUv;
varying vec3 vWorldPos;

float hexEdge(vec2 p) {
  vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a = mod(p, r) - h;
  vec2 b = mod(p - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  float d = max(abs(gv.x), dot(abs(gv), normalize(r)));
  return smoothstep(0.42, 0.495, d);
}

void main() {
  vec2 rel = vWorldPos.xz - uOriginXZ;
  float r = length(rel);
  if (r > 18.2) discard;

  float ang = atan(rel.x, rel.y) - uBaseYaw;

  float coreMask = 1.0 - smoothstep(4.35, 4.65, r);
  float coreRim = smoothstep(0.22, 0.0, abs(r - 4.5));
  float fillR = mix(0.4, 4.5, pow(clamp(uProgress, 0.0, 1.0), 0.85));
  float coreFill = (1.0 - smoothstep(fillR - 0.18, fillR + 0.08, r)) * coreMask;
  float coreEdge = smoothstep(0.22, 0.0, abs(r - fillR)) * coreMask;

  float r1Line = smoothstep(0.18, 0.0, abs(r - 11.8)) * 0.55;
  float r2Line = smoothstep(0.16, 0.0, abs(r - 15.8)) * 0.45;
  float r3Band = smoothstep(11.0, 11.3, r) * (1.0 - smoothstep(17.6, 17.9, r)) * 0.16;
  float r3Rim = smoothstep(0.24, 0.0, abs(r - 17.7)) * 0.72;

  float sector = abs(mod(ang + 0.5235987, 1.0471975) - 0.5235987);
  float arcDist = sector * r;
  float faultBand = (1.0 - smoothstep(0.68, 0.88, arcDist)) * smoothstep(4.2, 4.6, r) * (1.0 - smoothstep(17.3, 17.7, r));
  float faultChev = smoothstep(0.2, 0.9, sin(r * 2.2 - uTime * 6.0)) * faultBand;

  float lattice = hexEdge(vWorldPos.xz * 0.68);
  float pulse = 0.85 + 0.12 * sin(uTime * 6.0 - r * 0.75);

  vec3 emerald = vec3(0.22, 1.0, 0.34);
  vec3 gold = vec3(1.0, 0.78, 0.25);
  vec3 whiteGold = vec3(1.0, 0.96, 0.82);

  vec3 baseCol = mix(emerald, gold, uOverpressurized);
  float intensity =
    coreMask * (0.20 + lattice * 0.22) +
    coreFill * 0.38 +
    coreEdge * 1.9 +
    coreRim * 1.35 +
    (r1Line + r2Line + r3Rim) * pulse +
    r3Band * (0.4 + lattice * 0.7) +
    faultBand * 0.22 +
    faultChev * 0.65;

  vec3 col = mix(baseCol, whiteGold, clamp(coreEdge * 0.5 + uSnapFlash * 0.3 * coreMask, 0.0, 1.0));
  col *= (1.2 + coreEdge * 0.8 + uSnapFlash * 0.7 * coreMask);

  float alpha = clamp((intensity + uSnapFlash * coreMask * 0.35) * uOpacity, 0.0, 1.0);
  if (alpha < 0.005) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

const QUAKE_RING_FRAG = /* glsl */ `
uniform float uTime;
uniform float uOverpressurized;
uniform vec4 uRing0; // x=active(0/1), y=progress, z=maxRadiusMeters, w=intensity
uniform vec4 uRing1;
uniform vec4 uRing2;
varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec4 evalShockRing(vec2 p, float rMeters, float ang, vec4 ring, vec3 baseCol) {
  if (ring.x < 0.5) return vec4(0.0);
  float prog = clamp(ring.y, 0.0, 1.0);
  float maxR = ring.z;
  float waveR = mix(3.4, maxR, 1.0 - pow(1.0 - prog, 2.3));
  float thick = mix(2.2, 1.05, prog);

  float d = abs(rMeters - waveR);
  float crest = smoothstep(thick, 0.0, d);
  float echo = smoothstep(thick * 0.78, 0.0, abs(rMeters - (waveR - thick * 1.15))) * 0.48;

  float rays = 0.84 + 0.16 * sin(ang * 18.0 + uTime * 3.0);
  float grit = 0.8 + 0.4 * hash21(floor(vec2(ang * 12.0, rMeters * 1.6)));
  float fade = (1.0 - smoothstep(0.5, 1.0, prog)) * smoothstep(0.0, 0.14, prog);

  vec3 coreCol = mix(baseCol, vec3(1.0, 0.95, 0.77), 0.4);
  vec3 col = mix(baseCol, coreCol, smoothstep(thick * 0.35, 0.0, d));
  col *= (1.7 - prog * 0.4) * rays;
  float a = clamp((crest * grit + echo) * fade * 0.95, 0.0, 1.0);
  return vec4(col * a, a);
}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float rNorm = length(p);
  if (rNorm > 1.0) discard;

  float rMeters = rNorm * 18.6;
  float ang = atan(p.y, p.x);

  vec3 emeraldBright = vec3(0.30, 1.0, 0.10);
  vec3 emeraldDeep = vec3(0.16, 0.85, 0.0);
  vec3 gold = vec3(1.0, 0.78, 0.27);

  vec4 c0 = evalShockRing(p, rMeters, ang, uRing0, emeraldBright);
  vec4 c1 = evalShockRing(p, rMeters, ang, uRing1, mix(emeraldDeep, gold, uOverpressurized));
  vec4 c2 = evalShockRing(p, rMeters, ang, uRing2, mix(emeraldBright, gold, uOverpressurized));

  vec3 col = c0.rgb + c1.rgb + c2.rgb;
  float alpha = clamp(c0.a + c1.a + c2.a, 0.0, 1.0);
  if (alpha < 0.005) discard;
  gl_FragColor = vec4(col / max(alpha, 0.001), alpha);
}
`;

const QUAKE_CRATER_FRAG = /* glsl */ `
uniform float uTime;
uniform float uAge;
uniform float uOpacity;
uniform float uOverpressurized;
varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;

  float ang = atan(p.y, p.x);
  float n = noise2(p * 5.0 + vec2(2.3, 6.1));

  float primaryCrack = smoothstep(0.075, 0.012, abs(sin(ang * 3.0 + n * 0.45))) * smoothstep(0.95, 0.12, r);
  float subCrack = smoothstep(0.055, 0.01, abs(sin(ang * 9.0 - n * 1.8)) * abs(sin(r * 10.0 + n * 3.0))) * smoothstep(0.85, 0.1, r);
  float craterBowl = smoothstep(0.92, 0.28, r + (n - 0.5) * 0.25);

  float cracks = max(primaryCrack, subCrack * 0.85);
  float heat = exp(-uAge * 0.22) * (0.88 + 0.12 * sin(uTime * 4.0 + n * 5.0));
  float scarFade = 1.0 - smoothstep(9.0, 13.0, uAge);

  vec3 molten = mix(vec3(0.28, 1.0, 0.35), vec3(1.0, 0.72, 0.22), uOverpressurized * 0.75);
  vec3 scorch = vec3(0.025, 0.032, 0.038);
  vec3 col = mix(scorch, molten * 2.8, cracks * heat);

  float alpha = clamp((craterBowl * 0.82 + cracks * heat * 0.95) * scarFade * uOpacity, 0.0, 0.96);
  if (alpha < 0.005) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

const PISTON_CORE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uOverpressurized;
uniform float uIntensity;
varying vec2 vUv;

void main() {
  float bands = 0.7 + 0.3 * sin(vUv.y * 20.0 - uTime * 8.0);
  float pulse = 0.95;
  vec3 emerald = vec3(0.25, 1.0, 0.38);
  vec3 gold = vec3(1.0, 0.78, 0.22);
  vec3 col = mix(emerald, gold, uOverpressurized) * (1.8 + bands * 1.4) * pulse * uIntensity;
  gl_FragColor = vec4(col, 0.95);
}
`;

function createTriangularTileGeometry(THREE, side = FLOOR_TRI_SIDE) {
  const h = side * Math.sqrt(3) * 0.5;
  const half = side * 0.5;
  const inset = 0.93;
  const pts = [
    [0, (-2 * h) / 3],
    [-half, h / 3],
    [half, h / 3],
  ].map(([x, z]) => [x * inset, z * inset]);

  const thickness = 0.17;
  const positions = [];
  const normals = [];
  const colors = [];

  const pushTri = (a, b, c, nx, ny, nz, ca, cb, cc) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    colors.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]);
  };

  const topCol = [0.06, 0.08, 0.10];
  const bevelCol = [0.22, 1.45, 0.44]; // Blazing HDR emerald molten underside!

  pushTri(
    [pts[0][0], 0, pts[0][1]],
    [pts[1][0], 0, pts[1][1]],
    [pts[2][0], 0, pts[2][1]],
    0, 1, 0,
    topCol, topCol, topCol
  );

  for (let i = 0; i < 3; i++) {
    const pA = pts[i];
    const pB = pts[(i + 1) % 3];
    const ex = pB[0] - pA[0];
    const ez = pB[1] - pA[1];
    const len = Math.hypot(ex, ez) || 1;
    const nx = ez / len;
    const nz = -ex / len;

    const tA = [pA[0], 0, pA[1]];
    const tB = [pB[0], 0, pB[1]];
    const bA = [pA[0] * 0.92, -thickness, pA[1] * 0.92];
    const bB = [pB[0] * 0.92, -thickness, pB[1] * 0.92];

    pushTri(tA, bA, tB, nx, -0.15, nz, topCol, bevelCol, topCol);
    pushTri(tB, bA, bB, nx, -0.15, nz, topCol, bevelCol, bevelCol);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

function createMonitorScreenTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (!g) return null;

  g.fillStyle = '#07130c';
  g.fillRect(0, 0, 256, 128);

  g.strokeStyle = 'rgba(76, 255, 26, 0.22)';
  g.lineWidth = 1;
  for (let x = 0; x <= 256; x += 32) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke();
  }
  for (let y = 0; y <= 128; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
  }

  g.strokeStyle = '#ff3355';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(16, 36);
  g.lineTo(68, 42);
  g.lineTo(116, 30);
  g.lineTo(156, 78);
  g.lineTo(202, 68);
  g.lineTo(240, 114);
  g.stroke();

  g.fillStyle = '#4cff1a';
  g.font = 'bold 20px monospace';
  g.fillText('$VRDT  Q4 GUIDANCE', 14, 24);
  g.fillStyle = '#ff4466';
  g.font = 'bold 18px monospace';
  g.fillText('ADJUSTING FLOOR...', 14, 112);

  g.strokeStyle = 'rgba(220, 255, 235, 0.75)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(128, 64); g.lineTo(42, 8);
  g.moveTo(128, 64); g.lineTo(232, 22);
  g.moveTo(128, 64); g.lineTo(210, 124);
  g.moveTo(128, 64); g.lineTo(24, 108);
  g.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural CanvasTexture for the expanding holographic "MARKET CORRECTION" shock collar!
 */
function createShockBannerTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (!g) return null;

  g.clearRect(0, 0, 1024, 128);
  g.fillStyle = 'rgba(76, 255, 26, 0.14)';
  g.fillRect(0, 24, 1024, 80);

  g.fillStyle = '#4cff1a';
  g.fillRect(0, 22, 1024, 4);
  g.fillRect(0, 102, 1024, 4);

  g.font = 'bold 34px monospace';
  g.fillStyle = '#d8ffe2';
  const ticker = '  ▼ MARKET CORRECTION   //   $VRDT GUIDANCE RESET   //   HEADCOUNT ADJUSTMENT  ';
  g.fillText(ticker, 10, 74);
  g.fillText(ticker, 520, 74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.needsUpdate = true;
  return tex;
}

function buildDebrisPropMesh(THREE, propKind, sharedMats, sharedGeos) {
  const group = new THREE.Group();

  if (propKind === 'vrdt_monitor') {
    const bezel = new THREE.Mesh(sharedGeos.monitorBezel, sharedMats.obsidian);
    const screen = new THREE.Mesh(sharedGeos.monitorScreen, sharedMats.monitorScreen);
    screen.position.z = 0.046;
    group.add(bezel, screen);
  } else if (propKind === 'office_chair') {
    const body = new THREE.Mesh(sharedGeos.chairBack, sharedMats.obsidian);
    const base = new THREE.Mesh(sharedGeos.chairBase, sharedMats.chrome);
    base.position.y = -0.36;
    group.add(body, base);
  } else if (propKind === 'table_slab') {
    const slab = new THREE.Mesh(sharedGeos.tableSlab, sharedMats.walnut);
    const pcbUnder = new THREE.Mesh(sharedGeos.tablePcb, sharedMats.emeraldGlow);
    pcbUnder.position.y = -0.095;
    group.add(slab, pcbUnder);
  } else if (propKind === 'espresso_briefcase') {
    const body = new THREE.Mesh(sharedGeos.briefcase, sharedMats.chrome);
    const gauge = new THREE.Mesh(sharedGeos.gauge, sharedMats.amberGlow);
    gauge.rotation.x = Math.PI * 0.5;
    gauge.position.set(0, 0.06, 0.22);
    group.add(body, gauge);
  } else {
    const shard = new THREE.Mesh(sharedGeos.marbleShard, sharedMats.obsidian);
    const vein = new THREE.Mesh(sharedGeos.marbleVein, sharedMats.emeraldGlow);
    vein.position.y = -0.14;
    group.add(shard, vein);
  }

  group.visible = false;
  return group;
}

/**
 * Creates the pooled 3D visual rig for Pneumatic Floor Quake.
 * Works seamlessly BOTH when called by @16 src/render/vfx.js (`createVisuals(THREE, ctx)` + `updateVisuals(THREE, ctx, simState, dt)`)
 * AND when called standalone (`const rig = createVisuals(THREE, { scene }); rig.update(simState, dt);`).
 */
export function createVisuals(THREE, renderCtx = {}) {
  const root = new THREE.Group();
  root.name = 'vfx_p1_table_quake';

  const parent = renderCtx?.rootGroup || renderCtx?.scene || null;
  if (parent && typeof parent.add === 'function') {
    parent.add(root);
  }

  const disposables = { geometries: [], materials: [], textures: [] };
  const trackGeo = (g) => { disposables.geometries.push(g); return g; };
  const trackMat = (m) => { disposables.materials.push(m); return m; };
  const trackTex = (t) => { if (t) disposables.textures.push(t); return t; };

  const monitorTex = trackTex(createMonitorScreenTexture(THREE));
  const bannerTex = trackTex(createShockBannerTexture(THREE));

  const sharedMats = {
    obsidian: trackMat(new THREE.MeshStandardMaterial({ color: 0x0e1318, roughness: 0.24, metalness: 0.35 })),
    walnut: trackMat(new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.38, metalness: 0.12 })),
    chrome: trackMat(new THREE.MeshStandardMaterial({ color: 0xd0d8e0, roughness: 0.18, metalness: 0.92 })),
    emeraldGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22ff66,
        emissive: 0x4cff1a,
        emissiveIntensity: 2.2,
        roughness: 0.2,
        metalness: 0.2,
      })
    ),
    amberGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffa020,
        emissive: 0xff7a1a,
        emissiveIntensity: 2.1,
        roughness: 0.25,
        metalness: 0.3,
      })
    ),
    monitorScreen: trackMat(
      new THREE.MeshBasicMaterial({
        map: monitorTex || null,
        color: monitorTex ? 0xffffff : 0x4cff1a,
      })
    ),
  };

  // 1. TELESCOPING EMERALD HYDRAULIC CHAIR PISTON RIG
  const pistonGroup = new THREE.Group();
  pistonGroup.visible = false;

  const pistonOuter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 1.0, 14)),
    sharedMats.chrome
  );
  pistonOuter.position.y = 0.5;

  const pistonCoreMat = trackMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOverpressurized: { value: 0 },
        uIntensity: { value: 1.5 },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: PISTON_CORE_FRAG,
    })
  );
  const pistonCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 1.0, 14, 1, true)),
    pistonCoreMat
  );
  pistonCore.position.y = 0.5;

  const collarGeo = trackGeo(new THREE.TorusGeometry(0.26, 0.035, 8, 20));
  const collars = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(collarGeo, sharedMats.emeraldGlow);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.22 + i * 0.3;
    pistonGroup.add(ring);
    collars.push(ring);
  }
  // Anchored pneumatic base collar clamped flush to the marble floor (non-scaling Y)
  const pistonBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.46, 0.54, 0.12, 6)),
    sharedMats.obsidian
  );
  pistonBase.position.y = 0.06;
  pistonGroup.add(pistonOuter, pistonCore);
  root.add(pistonGroup, pistonBase);
  pistonBase.visible = false;

  // 2. DIEGETIC SEISMIC FLOOR PROJECTION & 6-FOLD PRISM FAULT TELEGRAPH (Y = 0.032)
  const telegraphMat = trackMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uOverpressurized: { value: 0 },
        uSnapFlash: { value: 0 },
        uOpacity: { value: 0 },
        uBaseYaw: { value: 0 },
        uOriginXZ: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: QUAKE_TELEGRAPH_VERT,
      fragmentShader: QUAKE_TELEGRAPH_FRAG,
    })
  );
  const telegraphMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(37.0, 37.0)), telegraphMat);
  telegraphMesh.rotation.x = -Math.PI * 0.5;
  telegraphMesh.position.y = 0.032;
  telegraphMesh.visible = false;
  root.add(telegraphMesh);

  // 3. INSTANCED HEAVING EQUILATERAL TRIANGULAR OBSIDIAN MARBLE TILES (1 draw call!)
  const floorCells = getFloorTriangles(17.2);
  const triTileGeo = trackGeo(createTriangularTileGeometry(THREE, FLOOR_TRI_SIDE));
  const triTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.22,
      metalness: 0.32,
      emissive: 0x0b3a16,
      emissiveIntensity: 0.78,
    })
  );
  // The wave's light lies on the floor, and the tiles it lifts stand above that light and used to cut it into triangles,
  // other ones in every picture. So a lifted tile carries the light on its own surface: instanceColor = 1 + light.
  const waveColor = { value: new THREE.Color(0.3, 1.0, 0.16) };
  triTileMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaveColor = waveColor;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vWaveLight;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWaveLight = 0.0;\n#ifdef USE_INSTANCING_COLOR\nvWaveLight = instanceColor.r - 1.0;\n#endif');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uWaveColor;\nvarying float vWaveLight;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uWaveColor * (vWaveLight * 1.15);');
  };
  const tileInstanced = new THREE.InstancedMesh(triTileGeo, triTileMat, floorCells.length);
  const tileLight = new Float32Array(floorCells.length * 3).fill(1);
  tileInstanced.instanceColor = new THREE.InstancedBufferAttribute(tileLight, 3).setUsage(THREE.DynamicDrawUsage);
  // Same curve as QUAKE_RING_FRAG
  const ringLight = (ring, maxR, dist) => {
    if (!ring.active) return 0;
    const p = clamp(ring.progress, 0, 1);
    const thick = 2.2 - 1.15 * p;
    const d = clamp(1 - Math.abs(dist - (3.4 + (maxR - 3.4) * (1 - Math.pow(1 - p, 2.3)))) / thick, 0, 1);
    const start = clamp(p / 0.14, 0, 1);
    const end = clamp((p - 0.5) / 0.5, 0, 1);
    return d * d * (3 - 2 * d) * start * start * (3 - 2 * start) * (1 - end * end * (3 - 2 * end));
  };
  tileInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tileInstanced.frustumCulled = false;
  tileInstanced.visible = false;
  root.add(tileInstanced);

  // 4. UNIFIED 3-RING EXPANDING HDR MARBLE-PLASMA SHOCKWAVE PLANE (1 mesh, 1 shader!)
  const ringMat = trackMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOverpressurized: { value: 0 },
        uRing0: { value: new THREE.Vector4(0, 0, QUAKE_CONFIG.ring1MaxRadius, 0) },
        uRing1: { value: new THREE.Vector4(0, 0, QUAKE_CONFIG.ring2MaxRadius, 0) },
        uRing2: { value: new THREE.Vector4(0, 0, QUAKE_CONFIG.ring3OuterRadius, 0) },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: QUAKE_RING_FRAG,
    })
  );
  const ringMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(37.2, 37.2)), ringMat);
  ringMesh.rotation.x = -Math.PI * 0.5;
  ringMesh.position.y = 0.046;
  ringMesh.visible = false;
  root.add(ringMesh);

  // 5. EXPANDING HOLOGRAPHIC "▼ MARKET CORRECTION" SHOCK COLLAR BAND!
  const bannerMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: bannerTex || null,
      color: 0x66ff66,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const bannerMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.0, 1.0, 0.96, 36, 1, true)),
    bannerMat
  );
  bannerMesh.position.y = 0.68;
  bannerMesh.visible = false;
  root.add(bannerMesh);

  // 6. 36 INSTANCED PRISM FAULT-LINE TECTONIC CRYSTAL SPIRES (1 draw call!)
  const SPIRE_COUNT = 36;
  const spireGeo = trackGeo(new THREE.ConeGeometry(0.42, 2.6, 3));
  spireGeo.translate(0, 1.3, 0);
  const spireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f181c,
      emissive: 0x38ff30,
      emissiveIntensity: 1.6,
      roughness: 0.18,
      metalness: 0.48,
    })
  );
  const spireInstanced = new THREE.InstancedMesh(spireGeo, spireMat, SPIRE_COUNT);
  spireInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  spireInstanced.frustumCulled = false;
  spireInstanced.visible = false;
  root.add(spireInstanced);

  // 7. POOLED BALLISTIC FLYING OFFICE PROPS (shared geometries -> zero GPU geometry bloat!)
  const sharedGeos = {
    monitorBezel: trackGeo(new THREE.BoxGeometry(1.48, 0.64, 0.08)),
    monitorScreen: trackGeo(new THREE.PlaneGeometry(1.36, 0.54)),
    chairBack: trackGeo(new THREE.BoxGeometry(0.68, 0.88, 0.52)),
    chairBase: trackGeo(new THREE.CylinderGeometry(0.44, 0.44, 0.08, 5)),
    tableSlab: trackGeo(new THREE.BoxGeometry(1.38, 0.16, 0.96)),
    tablePcb: trackGeo(new THREE.BoxGeometry(1.2, 0.04, 0.8)),
    briefcase: trackGeo(new THREE.BoxGeometry(0.66, 0.52, 0.42)),
    gauge: trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12)),
    marbleShard: trackGeo(new THREE.CylinderGeometry(0.64, 0.76, 0.26, 3)),
    marbleVein: trackGeo(new THREE.CylinderGeometry(0.56, 0.68, 0.08, 3)),
  };
  const propPool = [];
  for (let i = 0; i < QUAKE_CONFIG.debrisCountOver; i++) {
    const kind = PROP_KINDS[i % PROP_KINDS.length];
    const mesh = buildDebrisPropMesh(THREE, kind, sharedMats, sharedGeos);
    root.add(mesh);
    propPool.push(mesh);
  }

  // 8. 48 INSTANCED SHATTERED GLASS / MARBLE / PINK-SLIP SHARDS ON DEBRIS IMPACT (1 draw call!)
  const SHARD_COUNT = 48;
  const shardGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.04, 0.32));
  const shardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6f2ec,
      emissive: 0x30ff66,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.45,
    })
  );
  const shardInstanced = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_COUNT);
  shardInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shardInstanced.frustumCulled = false;
  shardInstanced.visible = false;
  root.add(shardInstanced);

  const shardParticles = Array.from({ length: SHARD_COUNT }, () => ({
    active: false,
    x: 0, y: -10, z: 0,
    vx: 0, vy: 0, vz: 0,
    rx: 0, ry: 0, rz: 0,
    vrx: 0, vry: 0, vrz: 0,
    age: 0, maxAge: 1.0,
    scale: 1,
  }));
  let shardCursor = 0;

  function spawnShardBurst(cx, cz, count = 12) {
    for (let i = 0; i < count; i++) {
      const p = shardParticles[shardCursor];
      shardCursor = (shardCursor + 1) % SHARD_COUNT;
      const a = (i / count) * Math.PI * 2 + (i * 0.618);
      const spd = 2.6 + ((i * 37) % 10) * 0.42;
      p.active = true;
      p.x = cx + Math.sin(a) * 0.35;
      p.y = 0.25;
      p.z = cz + Math.cos(a) * 0.35;
      p.vx = Math.sin(a) * spd;
      p.vy = 3.8 + ((i * 19) % 7) * 0.55;
      p.vz = Math.cos(a) * spd;
      p.rx = i; p.ry = a; p.rz = i * 0.5;
      p.vrx = 6 + (i % 5) * 2;
      p.vry = 5 + (i % 4) * 2;
      p.vrz = 7 + (i % 3) * 2;
      p.age = 0;
      p.maxAge = 0.95 + (i % 4) * 0.18;
      p.scale = 0.75 + (i % 3) * 0.32;
    }
  }

  // 9. PERSISTENT COOLING MOLTEN-EMERALD FRACTURE CRATER DECAL (Y = 0.013)
  const craterMat = trackMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      uniforms: {
        uTime: { value: 0 },
        uAge: { value: 0 },
        uOpacity: { value: 0 },
        uOverpressurized: { value: 0 },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: QUAKE_CRATER_FRAG,
    })
  );
  const craterMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.2, 11.2)), craterMat);
  craterMesh.rotation.x = -Math.PI * 0.5;
  craterMesh.position.y = 0.013;
  craterMesh.visible = false;
  root.add(craterMesh);

  // 10. INSTANCED HYDRAULIC STEAM-VENT PLUMES (5 casters during lift & honest recovery!)
  const STEAM_COUNT = 28;
  const steamGeo = trackGeo(new THREE.IcosahedronGeometry(0.28, 0));
  const steamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd8ffee,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const steamInstanced = new THREE.InstancedMesh(steamGeo, steamMat, STEAM_COUNT);
  steamInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  steamInstanced.frustumCulled = false;
  steamInstanced.visible = false;
  root.add(steamInstanced);

  // Pre-allocated scratch math objects (ZERO per-frame GC!)
  const _mat4 = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3();
  const _euler = new THREE.Euler();
  const _axis = new THREE.Vector3();
  const _qBase = new THREE.Quaternion();
  const _qTilt = new THREE.Quaternion();
  const _upY = new THREE.Vector3(0, 1, 0);

  let clock = 0;
  const follow = (v, to, up, down) => (to > v ? Math.min(to, v + up) : Math.max(to, v - down));
  let lastFlashedInstanceId = -1;
  let handledDebrisCount = 0;

  const rig = {
    root,
    update(simState, dt = 1 / 60) {
      clock += dt;

      const qState =
        simState?.boss?.activeAttack?.custom?._quakeState ||
        _recentVisualStates[_recentVisualStates.length - 1] ||
        null;

      // Update pooled shatter shards even between casts
      let anyShardAlive = false;
      for (let i = 0; i < SHARD_COUNT; i++) {
        const p = shardParticles[i];
        if (!p.active) {
          _scale.set(0.0001, 0.0001, 0.0001);
          _pos.set(0, -10, 0);
          _quat.identity();
        } else {
          p.age += dt;
          if (p.age >= p.maxAge) {
            p.active = false;
            _scale.set(0.0001, 0.0001, 0.0001);
            _pos.set(0, -10, 0);
            _quat.identity();
          } else {
            anyShardAlive = true;
            p.vy -= 14.5 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            if (p.y < 0.03) {
              p.y = 0.03;
              p.vy = Math.abs(p.vy) * 0.25;
              p.vx *= 0.6;
              p.vz *= 0.6;
            }
            p.rx += p.vrx * dt;
            p.ry += p.vry * dt;
            p.rz += p.vrz * dt;
            const fade = 1 - clamp((p.age - p.maxAge * 0.65) / (p.maxAge * 0.35), 0, 1);
            _pos.set(p.x, p.y, p.z);
            _euler.set(p.rx, p.ry, p.rz);
            _quat.setFromEuler(_euler);
            _scale.setScalar(Math.max(0.001, p.scale * fade));
          }
        }
        _mat4.compose(_pos, _quat, _scale);
        shardInstanced.setMatrixAt(i, _mat4);
      }
      shardInstanced.visible = anyShardAlive;
      if (anyShardAlive) shardInstanced.instanceMatrix.needsUpdate = true;

      if (!qState) {
        pistonGroup.visible = false;
        pistonBase.visible = false;
        telegraphMesh.visible = false;
        tileInstanced.visible = false;
        spireInstanced.visible = false;
        steamInstanced.visible = false;
        bannerMesh.visible = false;
        ringMesh.visible = false;
        for (let i = 0; i < propPool.length; i++) propPool[i].visible = false;
        return;
      }

      // Hook into @16 shared VFX HDR flash light + GPU sparks on crater slam!
      if (qState.impactFired && lastFlashedInstanceId !== qState.instanceId) {
        lastFlashedInstanceId = qState.instanceId;
        handledDebrisCount = 0;
        spawnShardBurst(qState.originX, qState.originZ, 18);
        const vfxLib = renderCtx?.vfx;
        if (vfxLib) {
          safeCall(vfxLib.flashLight?.bind(vfxLib), {
            x: qState.originX,
            y: 1.4,
            z: qState.originZ,
            color: qState.overpressurized ? 0xffc845 : 0x4cff1a,
            intensity: 9.0,
            distance: 22,
            duration: 0.32,
          });
          safeCall(vfxLib.spawnImpactBurst?.bind(vfxLib), {
            x: qState.originX,
            y: 0.2,
            z: qState.originZ,
            color: qState.overpressurized ? 0xffc845 : 0x4cff1a,
            count: 42,
            scale: 1.5,
          });
        }
      }

      // Trigger shatter bursts whenever a ballistic office prop touches down!
      if (qState.recentDebrisImpacts && qState.recentDebrisImpacts.length > handledDebrisCount) {
        for (let i = handledDebrisCount; i < qState.recentDebrisImpacts.length; i++) {
          const imp = qState.recentDebrisImpacts[i];
          spawnShardBurst(imp.x, imp.z, 12);
        }
        handledDebrisCount = qState.recentDebrisImpacts.length;
      }

      const activeId =
        simState?.boss?.activeAttack?.attackId ||
        simState?.boss?.currentAttack?.id ||
        simState?.boss?.attackId ||
        null;
      const bossAttackIsQuake = activeId === ATTACK_ID;
      if (!bossAttackIsQuake && qState.craterActive) {
        qState.stage = 'COOLING';
        qState.craterAge += dt;
        qState.coolingElapsed += dt;
        if (qState.bannerPulseAge >= 0) qState.bannerPulseAge += dt;
        qState.steamIntensity = Math.max(0, qState.steamIntensity - dt * 1.4);
      }

      const ox = qState.originX;
      const oz = qState.originZ;
      const overFloat = qState.overpressurized ? 1.0 : 0.0;

      // --- 1. HYDRAULIC PISTON ---
      if (qState.pistonHeight > 0.04) {
        pistonGroup.visible = true;
        pistonBase.visible = true;
        pistonGroup.position.set(ox, 0, oz);
        pistonBase.position.set(ox, 0.06, oz);
        pistonGroup.scale.set(1, qState.pistonHeight, 1);
        pistonCoreMat.uniforms.uTime.value = clock;
        pistonCoreMat.uniforms.uOverpressurized.value = overFloat;
        pistonCoreMat.uniforms.uIntensity.value = qState.overpressurized ? 2.2 : 1.55;
        for (let i = 0; i < collars.length; i++) {
          collars[i].material = qState.overpressurized ? sharedMats.amberGlow : sharedMats.emeraldGlow;
        }
      } else {
        pistonGroup.visible = false;
        pistonBase.visible = false;
      }

      // --- 2. DIEGETIC SEISMIC TELEGRAPH ---
      if (qState.stage === 'WINDUP' || qState.stage === 'HOLD') {
        const totalW = QUAKE_CONFIG.windupSec + qState.delayHeldSec;
        const prog = clamp(qState.elapsed / Math.max(0.1, totalW), 0, 1);
        telegraphMesh.visible = true;
        telegraphMesh.position.set(ox, 0.032, oz);
        telegraphMat.uniforms.uTime.value = clock;
        telegraphMat.uniforms.uProgress.value = prog;
        telegraphMat.uniforms.uOverpressurized.value = overFloat;
        telegraphMat.uniforms.uSnapFlash.value = follow(telegraphMat.uniforms.uSnapFlash.value, qState.releaseFlashFired ? 1 : 0, dt * 9, dt * 4);
        telegraphMat.uniforms.uOpacity.value = follow(telegraphMat.uniforms.uOpacity.value, 0.92, dt * 9, dt * 4);
        telegraphMat.uniforms.uBaseYaw.value = qState.baseYaw;
        telegraphMat.uniforms.uOriginXZ.value.set(ox, oz);
      } else {
        // Whatever ended it (the blow, a feint, a stagger): it fades where it lies
        telegraphMat.uniforms.uTime.value = clock;
        telegraphMat.uniforms.uOpacity.value = follow(telegraphMat.uniforms.uOpacity.value, 0, 0, dt * 2.6);
        telegraphMat.uniforms.uSnapFlash.value = follow(telegraphMat.uniforms.uSnapFlash.value, 0, 0, dt * 3);
        telegraphMesh.visible = telegraphMat.uniforms.uOpacity.value > 0.004;
      }

      // --- 3. HEAVING EQUILATERAL TRIANGULAR OBSIDIAN MARBLE TILES (1 draw call!) ---
      const anyRingActive =
        qState.stage === 'ACTIVE' &&
        (qState.rings[0].active || qState.rings[1].active || qState.rings[2].active || qState.activeElapsed < 0.35);

      if (anyRingActive) {
        tileInstanced.visible = true;
        const r0 = qState.rings[0];
        const r1 = qState.rings[1];
        const r2 = qState.rings[2];
        waveColor.value.setRGB(0.3 + 0.55 * overFloat, 1.0 - 0.2 * overFloat, 0.16 + 0.1 * overFloat);

        for (let i = 0; i < floorCells.length; i++) {
          const cell = floorCells[i];
          const dx = cell.cx - ox;
          const dz = cell.cz - oz;
          const dist = Math.hypot(dx, dz);

          let heave = 0;
          let tiltRad = 0;

          if (qState.activeElapsed < 0.32 && dist < 5.2) {
            const cEnv = Math.sin(clamp(qState.activeElapsed / 0.32, 0, 1) * Math.PI);
            const falloff = 1 - dist / 5.2;
            heave = Math.max(heave, cEnv * falloff * 1.18);
            tiltRad = Math.max(tiltRad, cEnv * falloff * 0.54);
          }

          if (r0.active) {
            const d0 = Math.abs(dist - r0.radius);
            if (d0 < 2.3) {
              const w0 = (1 - d0 / 2.3) * r0.intensity;
              heave = Math.max(heave, w0 * 0.7);
              tiltRad = Math.max(tiltRad, w0 * 0.35);
            }
          }

          if (r1.active) {
            const d1 = Math.abs(dist - r1.radius);
            if (d1 < 2.6) {
              const w1 = (1 - d1 / 2.6) * r1.intensity;
              heave = Math.max(heave, w1 * (qState.overpressurized ? 1.28 : 1.04));
              tiltRad = Math.max(tiltRad, w1 * 0.6);
            }
          }

          if (r2.active) {
            if (dist >= QUAKE_CONFIG.ring3InnerRadius - 0.8) {
              const w2 = r2.intensity * 0.96;
              heave = Math.max(heave, w2);
              tiltRad = Math.max(tiltRad, w2 * 0.48);
            }
            if (dist >= 4.0) {
              const ang = Math.atan2(dx, dz) - qState.baseYaw;
              const sector = Math.abs(
                (((ang + Math.PI / 6) % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6
              );
              if (sector * dist < 1.35) {
                const wf = r2.intensity * 1.4;
                heave = Math.max(heave, wf);
                tiltRad = Math.max(tiltRad, wf * 0.64);
              }
            }
          }

          if (heave <= 0.002) {
            _scale.set(0.0001, 0.0001, 0.0001);
            _pos.set(0, -10, 0);
            _quat.identity();
          } else {
            _pos.set(cell.cx, heave * 0.85 - 0.12 * (1 - Math.min(1, heave / 0.3)), cell.cz);
            _qBase.setFromAxisAngle(_upY, cell.pointsNorth ? 0 : Math.PI);
            const invD = dist > 0.01 ? 1 / dist : 1;
            _axis.set(-dz * invD, 0, dx * invD).normalize();
            _qTilt.setFromAxisAngle(_axis, Math.min(tiltRad, 0.66));
            _quat.multiplyQuaternions(_qTilt, _qBase);
            _scale.set(1, 1, 1);
            tileLight[i * 3] = tileLight[i * 3 + 1] = tileLight[i * 3 + 2] =
              1 +
              Math.min(
                1,
                ringLight(r0, QUAKE_CONFIG.ring1MaxRadius + 0.8, dist) +
                  ringLight(r1, QUAKE_CONFIG.ring2MaxRadius + 0.8, dist) +
                  ringLight(r2, QUAKE_CONFIG.ring3OuterRadius + 0.5, dist)
              );
          }

          _mat4.compose(_pos, _quat, _scale);
          tileInstanced.setMatrixAt(i, _mat4);
        }
        tileInstanced.instanceMatrix.needsUpdate = true;
        tileInstanced.instanceColor.needsUpdate = true;
      } else {
        tileInstanced.visible = false;
      }

      // --- 4. UNIFIED 3-RING EXPANDING HDR SHOCKWAVE PLANE (1 draw call!) ---
      const r0s = qState.rings[0];
      const r1s = qState.rings[1];
      const r2s = qState.rings[2];
      const showRings = qState.stage === 'ACTIVE' && (r0s.active || r1s.active || r2s.active);
      if (showRings) {
        ringMesh.visible = true;
        ringMesh.position.set(ox, 0.046, oz);
        ringMat.uniforms.uTime.value = clock;
        ringMat.uniforms.uOverpressurized.value = overFloat;
        ringMat.uniforms.uRing0.value.set(r0s.active ? 1 : 0, r0s.progress, QUAKE_CONFIG.ring1MaxRadius + 0.8, r0s.intensity);
        ringMat.uniforms.uRing1.value.set(r1s.active ? 1 : 0, r1s.progress, QUAKE_CONFIG.ring2MaxRadius + 0.8, r1s.intensity);
        ringMat.uniforms.uRing2.value.set(r2s.active ? 1 : 0, r2s.progress, QUAKE_CONFIG.ring3OuterRadius + 0.5, r2s.intensity);
      } else {
        ringMesh.visible = false;
      }

      // --- 5. HOLOGRAPHIC "▼ MARKET CORRECTION" EXPANDING SHOCK COLLAR ---
      if (qState.bannerPulseAge >= 0 && qState.bannerPulseAge < 1.15) {
        const bp = qState.bannerPulseAge / 1.15;
        const radius = 2.6 + easeOutCubic(bp) * 11.5;
        bannerMesh.visible = true;
        bannerMesh.position.set(ox, 0.55 + bp * 0.4, oz);
        bannerMesh.scale.set(radius, 1.0 - bp * 0.35, radius);
        bannerMesh.rotation.y = clock * 0.9;
        bannerMat.opacity = (1 - bp) * 0.82 * Math.min(1, qState.bannerPulseAge / 0.1);
        bannerMat.color.setHex(qState.overpressurized ? 0xffc845 : 0x52ff44);
      } else {
        bannerMesh.visible = false;
      }

      // --- 6. 36 INSTANCED PRISM FAULT-LINE CRYSTAL SPIRES ---
      if (qState.stage === 'ACTIVE' && qState.faultLinesActive) {
        spireInstanced.visible = true;
        const p = qState.faultLinesProgress;
        const env = Math.sin(p * Math.PI);
        const perLine = SPIRE_COUNT / QUAKE_CONFIG.faultLineCount;
        let idx = 0;
        for (let k = 0; k < QUAKE_CONFIG.faultLineCount; k++) {
          const yaw = qState.baseYaw + (k * Math.PI * 2) / QUAKE_CONFIG.faultLineCount;
          const sx = Math.sin(yaw);
          const sz = Math.cos(yaw);
          for (let j = 0; j < perLine; j++) {
            const frac = (j + 0.5) / perLine;
            const d = QUAKE_CONFIG.faultLineInnerStart + frac * QUAKE_CONFIG.faultLineLength;
            const localEnv = clamp(env * 1.35 - frac * 0.3, 0, 1);
            const hScale = localEnv * (0.75 + frac * 0.75) * (qState.overpressurized ? 1.25 : 1.0);
            _pos.set(ox + sx * d, -0.15, oz + sz * d);
            // Cohesive outward radial lean (10-16 deg) pointing away from Jett's crater!
            _qBase.setFromAxisAngle(_upY, yaw);
            _axis.set(sz, 0, -sx).normalize();
            _qTilt.setFromAxisAngle(_axis, 0.16 + frac * 0.14);
            _quat.multiplyQuaternions(_qTilt, _qBase);
            _scale.set(0.85 + frac * 0.4, Math.max(0.001, hScale), 0.85 + frac * 0.4);
            _mat4.compose(_pos, _quat, _scale);
            spireInstanced.setMatrixAt(idx++, _mat4);
          }
        }
        spireInstanced.instanceMatrix.needsUpdate = true;
      } else {
        spireInstanced.visible = false;
      }

      // --- 7. POOLED BALLISTIC OFFICE PROPS ---
      const eye = renderCtx?.vfx?._lastCamera?.position; // what flies past right in front of it would fill the picture for a moment
      for (let i = 0; i < propPool.length; i++) {
        const mesh = propPool[i];
        const d = qState.debris[i];
        if (d && !d.landed && qState.activeElapsed >= d.launchAt) {
          mesh.visible = true;
          mesh.position.set(d.x, d.y, d.z);
          mesh.rotation.set(d.rotX, d.rotY, d.rotZ);
          const room = eye ? clamp((Math.hypot(d.x - eye.x, d.y - eye.y, d.z - eye.z) - 1.4) / 1.8, 0.001, 1) : 1;
          mesh.scale.setScalar(room * clamp((qState.activeElapsed - d.launchAt) / 0.07, 0.001, 1));
        } else if (d && d.landed && d.landAge < 0.85) {
          const fade = 1 - d.landAge / 0.85;
          mesh.visible = true;
          mesh.position.set(d.targetX, 0.08 * fade, d.targetZ);
          const flat = 1.15 * Math.min(1, fade * 3);
          mesh.scale.set(flat, Math.max(0.001, 0.35 * fade), flat);
        } else {
          mesh.visible = false;
        }
      }

      // --- 8. PERSISTENT COOLING MOLTEN-EMERALD FRACTURE CRATER ---
      if (qState.craterActive && qState.craterAge < 13.0) {
        const s = qState.overpressurized ? 1.18 : 1.0;
        craterMesh.visible = true;
        craterMesh.position.set(ox, 0.013, oz);
        craterMesh.scale.set(s, s, 1);
        craterMat.uniforms.uTime.value = clock;
        craterMat.uniforms.uAge.value = qState.craterAge;
        craterMat.uniforms.uOpacity.value = 0.95 * Math.min(1, qState.craterAge / 0.12);
        craterMat.uniforms.uOverpressurized.value = overFloat;
      } else {
        craterMesh.visible = false;
      }

      // --- 9. HYDRAULIC STEAM-VENT PLUMES (5 casters during lift & honest recovery!) ---
      if (qState.steamIntensity > 0.04) {
        steamInstanced.visible = true;
        const bp = readBossPos(simState?.boss);
        const bx = simState?.boss ? bp.x : ox;
        const bz = simState?.boss ? bp.z : oz;
        const by = qState.pistonHeight * 0.45;
        for (let i = 0; i < STEAM_COUNT; i++) {
          const casterIdx = i % 5;
          const phase = (clock * 2.8 + i * 0.31) % 1.0;
          const ang = (casterIdx * Math.PI * 2) / 5 + clock * 0.35;
          const rad = 0.45 + phase * (1.55 + qState.steamIntensity * 0.9);
          const py = Math.max(
            0.08,
            by + (qState.stage === 'RECOVERY' ? phase * 1.45 : (1 - phase) * 0.65)
          );
          const sz = (0.35 + phase * 1.15) * (1 - phase) * qState.steamIntensity;
          _pos.set(bx + Math.sin(ang) * rad, py, bz + Math.cos(ang) * rad);
          _euler.set(phase * 3, ang, phase * 2);
          _quat.setFromEuler(_euler);
          _scale.setScalar(Math.max(0.001, sz));
          _mat4.compose(_pos, _quat, _scale);
          steamInstanced.setMatrixAt(i, _mat4);
        }
        steamInstanced.instanceMatrix.needsUpdate = true;
      } else {
        steamInstanced.visible = false;
      }
    },

    dispose() {
      if (root.parent) root.parent.remove(root);
      for (const g of disposables.geometries) g.dispose();
      for (const m of disposables.materials) m.dispose();
      for (const t of disposables.textures) t.dispose();
    },
  };

  if (renderCtx && typeof renderCtx === 'object') {
    renderCtx._quakeRig = rig;
  }
  return rig;
}

/**
 * Top-level update hook matching @16 src/render/vfx.js:
 *   plugin.updateVisuals(THREE, ctx, simState, dt)
 */
export function updateVisuals(THREE, ctx, simState, dt = 1 / 60) {
  if (!ctx) return;
  if (!ctx._quakeRig && THREE) {
    createVisuals(THREE, ctx);
  }
  if (ctx._quakeRig && typeof ctx._quakeRig.update === 'function') {
    ctx._quakeRig.update(simState, dt);
  }
}

/**
 * Top-level dispose hook matching @16 src/render/vfx.js:
 *   plugin.disposeVisuals(THREE, ctx)
 */
export function disposeVisuals(_THREE, ctx) {
  if (ctx?._quakeRig && typeof ctx._quakeRig.dispose === 'function') {
    ctx._quakeRig.dispose();
    ctx._quakeRig = null;
  }
}

attack.createVisuals = createVisuals;
attack.updateVisuals = updateVisuals;
attack.disposeVisuals = disposeVisuals;
attack.getQuakeVisualSnapshots = getQuakeVisualSnapshots;
attack.config = QUAKE_CONFIG;

export default attack;
