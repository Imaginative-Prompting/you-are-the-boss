/**
 * src/attacks/p1/attack-11-rack-drop.js
 * Phase 1 Attack 11 — SERVER RACK DROP ("SHIP IT TODAY")
 * Owner: Session 36 (@attacks1)
 *
 * Tuned strictly to:
 *   - notes/soulslike-combat-spec.md (@6 1-Page Combat Law)
 *   - notes/ceo-parody-bible.md (VGX-7200 Liquid Monolith, PrismLink, ZERO real trademarks)
 *   - notes/art-direction-bible.md ("Dark Luxury Silicon Gothic" PBR + HDR emissives)
 *   - src/attacks/p1/registry.js (@25), src/boss/boss-controller.js (@19), src/contracts/attack.js (@11)
 *   - src/arena/zones/zone-05-ceiling-gantry.js (@71 exact coords & event bus handoff)
 *   - src/audio/sfx-boss-manifest.js (@92 canonical + custom SFX cues)
 *
 * Signature Reverse-Soulslike Tactical Corral & Persistent Monolith Trap:
 *   1. Executive Snap Telegraph (0.56s base, holdable up to +0.48s "QA Sign-Off" delay!):
 *      Jett leans back on his executive chair, points to the overhead gantry, and slices
 *      his palm down ("Ship it today!"). Three polar gantry trolleys slew to target lanes
 *      and project crisp emerald holographic shipping reticles with inward-shrinking drop rings.
 *   2. Staggered 3-Rack Escape-Corral Drop (0.56s & 0.60s roll-catch gaps > 0.40s i-frames!):
 *      - Rack 1 (VGX-7200 // SKU-01, 1.3x2.6x1.3m): Forces immediate dodge or cancels heals.
 *      - Rack 2 (VGX-7200 // SKU-02, 1.3x2.6x1.3m): +0.56s predictive escape-lane roll-catcher
 *        (steerable via Boss aim/strafe to beat WorkLink call-learning!).
 *      - Rack 3 (VGX-7200 FLAGSHIP // 135kW, 1.65x3.1x1.65m gilded copper busbars): +0.60s
 *        (+ live Hold-to-Delay up to +0.48s!) shield-crushing closer sealing the triangle!
 *   3. Unexpected Twist — Persistent 135kW Monoliths + PrismLink Cage + Domino Detonation:
 *      - Landed racks STAY embedded in the cracked obsidian marble (~8.5s) as tilted physical
 *        obstacles venting pressurized liquid coolant!
 *      - Adjacent racks (<9.4m) snap pulsing emerald/copper PrismLink optical tripwires!
 *      - Smashing any embedded rack with another Boss attack (or thermal runaway at 100%)
 *        triggers a 0.58s critical shudder -> pressurized coolant-arc DETONATION that
 *        chain-detonates linked racks 0.24s later!
 *      - Fair Counterplay: Clear 3.15m flank pocket behind Jett's chair, honest 0.86s recovery,
 *        0.12s white-gold release flash, AND smart veterans can slash an embedded rack's copper
 *        busbar before shuddering to safely DECOMMISSION it and break the cage!
 *
 * PURE NATIVE ESM (.js): ZERO top-level 'three' or DOM/window imports (Node 24 safe!).
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

// =============================================================================
// 1. TUNABLE CONSTANTS (100% Aligned with notes/soulslike-combat-spec.md)
// =============================================================================

export const RACK_DROP_TUNING = {
  // Core envelope (Archetype #2 Delayed Heavy + Archetype #3 Multi-Beat Stamina Shred)
  windupSec: 0.56,             // Within 0.52-0.68s delayed / 0.45-0.60s multi-beat law
  activeSec: 0.34,             // Palm-down command release; persistent hazard runs drops + monoliths
  recoverySec: 0.86,           // Honest soulslike opening (0.68-0.90s law)
  cooldownSec: 6.5,
  heatCost: 22,                // Spec: +20..+24 multi-beat/zoning
  ultGain: 13,
  ultCost: 0,
  overclockGain: 13,
  overclockCost: 0,
  minRange: 2.5,
  maxRange: 17.0,
  hyperArmor: 0.72,
  turnRate: 1.6,
  trackingSpeedMult: 0.36,
  hitstopSec: 0.085,
  roomDestruction: 0.90,
  rollCatchScore: 0.94,

  // Hold-to-Delay ("QA Sign-Off" Margit Mind-Game on Flagship Rack 3 & Drop Tempo)
  holdWindow: {
    minSec: 0.0,
    maxSec: 0.48,              // Within 0-0.65s spec; defeats WorkLink timing memory!
    trackRateRad: 1.45,
    bonusDamageMult: 1.45,
  },

  // Spatial bounds (exact match with @66 R=18m floor & @71 R=17.5m, Y=12.6m gantry)
  maxDropRadius: 16.2,
  bossSafePocketRadius: 3.15,
  minRackSeparation: 2.75,
  gantryRailY: 12.6,
  rackSpawnBottomY: 11.0,
  fallDurationSec: 0.25,       // Heavy readable plunge from Y=10.6m -> Y=0m
  lockBeforeReleaseSec: 0.20,  // Fair soulslike lock window before gantry release
  releaseGlintLeadSec: 0.12,   // Mandatory >=0.10s white-gold specular glint for fair reads
  trolleySlewSpeed: 5.5,       // Max m/s overhead gantry glide during tracking (jukeable!)

  // 3-Rack Stagger Schedule (relative to cast start; 0.56s & 0.60s gaps > 0.40s i-frames!)
  // Damage scaled to 280-440 HP Employee Spec (notes/soulslike-combat-spec.md)
  racks: [
    {
      index: 0,
      sku: 'VGX-7200 // SKU-01',
      isFlagship: false,
      width: 1.30,
      height: 2.60,
      depth: 1.30,
      lockAtSec: 0.04,
      releaseAtSec: 0.58,      // Falls the moment the hand comes down: impact at 0.83s (+hold)
      crushRadius: 1.52,
      shockRadius: 3.30,
      shockDurationSec: 0.20,
      colliderRadius: 0.88,
      crushDamage: 58,         // Forces immediate roll or cancels 1.70s Espresso heal!
      crushStaminaDamage: 48,
      crushPoiseDamage: 50,
      shockDamage: 20,
      shockStaminaDamage: 24,
      shockPoiseDamage: 24,
      knockback: 7.2,
      hitstopSec: 0.075,
      cameraTrauma: 0.34,
    },
    {
      index: 1,
      sku: 'VGX-7200 // SKU-02',
      isFlagship: false,
      width: 1.30,
      height: 2.60,
      depth: 1.30,
      lockAtSec: 0.22,
      releaseAtSec: 1.10,      // Impact at 1.35s (+hold)
      crushRadius: 1.55,
      shockRadius: 3.40,
      shockDurationSec: 0.20,
      colliderRadius: 0.88,
      crushDamage: 60,         // more on a 1.25x Roll-Catch
      crushStaminaDamage: 54,
      crushPoiseDamage: 58,
      shockDamage: 20,
      shockStaminaDamage: 26,
      shockPoiseDamage: 26,
      knockback: 7.8,
      hitstopSec: 0.085,
      cameraTrauma: 0.40,
    },
    {
      index: 2,
      sku: 'VGX-7200 FLAGSHIP',
      isFlagship: true,
      width: 1.65,
      height: 3.10,
      depth: 1.65,
      lockAtSec: 0.44,
      releaseAtSec: 1.62,      // Impact at 1.87s (+hold)
      crushRadius: 1.92,
      shockRadius: 4.20,
      shockDurationSec: 0.24,
      colliderRadius: 1.12,
      crushDamage: 66,         // Guard-crushing flagship slam (more on a Roll-Catch)
      crushStaminaDamage: 82,  // Shatters Toby's Greatshield!
      crushPoiseDamage: 88,
      shockDamage: 24,
      shockStaminaDamage: 32,
      shockPoiseDamage: 34,
      knockback: 9.4,
      hitstopSec: 0.115,
      cameraTrauma: 0.56,
    },
  ],

  // Corral triangle geometry
  rack2CorralDist: 3.85,
  rack3CorralDist: 4.35,
  steerMaxAngleRad: 0.95,      // Boss strafe/aim rotates R2/R3 corral up to +/-54 deg

  // Persistent Embedded Monolith, PrismLink Cage & Domino Chain-Detonation
  monolithLifetimeSec: 8.5,
  thermalShudderSec: 0.58,     // Crystal-clear pre-blast shudder warning
  chainDelaySec: 0.24,         // Domino delay across PrismLink-connected racks
  linkMaxDistance: 9.4,
  linkActivationDelaySec: 0.25,
  linkTripDamage: 4,
  linkTripStaminaDamage: 18,
  linkTripPoiseDamage: 20,
  linkTripCooldownSec: 0.65,
  linkBeamHalfWidth: 0.46,
  detonateRadiusNormal: 3.80,
  detonateRadiusFlagship: 4.65,
  detonateDamageNormal: 26,
  detonateDamageFlagship: 32,
  detonateStaminaDamage: 56,
  detonatePoiseDamage: 62,
  detonateKnockback: 8.8,
  maxActiveMonoliths: 6,
  propWreckRadiusNormal: 4.2,
  propWreckRadiusFlagship: 5.4,
};

// =============================================================================
// 2. PURE MATH & CONTEXT NORMALIZATION ADAPTERS (Supports @11, @19, AND @25!)
// =============================================================================

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function hypot2(x, z) {
  return Math.sqrt(x * x + z * z);
}

function clampToArena(x, z, maxR = RACK_DROP_TUNING.maxDropRadius) {
  const r = hypot2(x, z);
  if (r <= maxR || r < 1e-6) return { x, z };
  const s = maxR / r;
  return { x: x * s, z: z * s };
}

function rotateXZ(x, z, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: x * c - z * s, z: x * s + z * c };
}

function normalizeXZ(x, z, fallbackX = 0, fallbackZ = 1) {
  const len = hypot2(x, z);
  if (len < 1e-5) return { x: fallbackX, z: fallbackZ };
  return { x: x / len, z: z / len };
}

function angleDiff(from, to) {
  let d = (to - from + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return d - Math.PI;
}

function distPointToSegmentXZ(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 1e-6) return hypot2(px - ax, pz - az);
  const t = clamp(((px - ax) * abx + (pz - az) * abz) / lenSq, 0, 1);
  return hypot2(px - (ax + abx * t), pz - (az + abz * t));
}

function readBossPose(ctx) {
  const b = ctx?.boss;
  if (!b) return { x: 0, y: 0, z: -4.5, vx: 0, vz: 0, yaw: 0, angularVel: 0 };
  return {
    x: Number(b.pos?.x ?? b.x ?? 0),
    y: Number(b.pos?.y ?? b.y ?? 0),
    z: Number(b.pos?.z ?? b.z ?? 0),
    vx: Number(b.vel?.x ?? b.vx ?? 0),
    vz: Number(b.vel?.z ?? b.vz ?? 0),
    yaw: Number(b.facingYaw ?? b.yaw ?? 0),
    angularVel: Number(b.chairSpinVel ?? b.angularVel ?? 0),
  };
}

/** The engine calls the hooks a second time in the same step; only its context can land hits. */
function isEngineCtx(ctx) {
  return typeof ctx?.wasEmitted === 'function';
}

function readTargetPose(ctx) {
  const t = ctx?.target || ctx?.world?.employee || ctx?.world?.target || ctx?.aim || null;
  if (t) {
    return {
      x: Number(t.pos?.x ?? t.x ?? 0),
      y: Number(t.pos?.y ?? t.y ?? 0),
      z: Number(t.pos?.z ?? t.z ?? 6),
      vx: Number(t.vel?.x ?? t.vx ?? 0),
      vz: Number(t.vel?.z ?? t.vz ?? 0),
      hp: Number(t.hp ?? 300),
      maxHp: Number(t.maxHp ?? 300),
      isHealing: Boolean(t.isHealing || t.state === 'heal' || t.actionState === 'HEALING'),
      isInvulnerable: Boolean(t.isInvulnerable),
    };
  }
  const tp = ctx?.world?.targetPos;
  if (tp) {
    const tv = ctx?.world?.targetVel || {};
    return {
      x: Number(tp.x ?? 0),
      y: Number(tp.y ?? 0),
      z: Number(tp.z ?? 6),
      vx: Number(tv.x ?? 0),
      vz: Number(tv.z ?? 0),
      hp: 300,
      maxHp: 300,
      isHealing: false,
      isInvulnerable: false,
    };
  }
  return null;
}

function getRng(ctx) {
  if (typeof ctx?.rand === 'function') return ctx.rand;
  if (typeof ctx?.rng === 'function') return ctx.rng;
  return Math.random;
}

function emitHitboxAny(ctx, spec) {
  if (!ctx) return;
  // From the first active step on, hits go through the engine's context: also those of racks and
  // links that outlive the attack itself.
  const hitCtx = rackField.hitCtx || ctx;
  if (typeof hitCtx.spawnHitbox === 'function') {
    hitCtx.spawnHitbox({
      shape: spec.shape || (spec.kind === 'ring' ? HITBOX_SHAPE.RING : HITBOX_SHAPE.CYLINDER),
      x: spec.x,
      y: spec.y ?? 0,
      z: spec.z,
      radius: spec.radius,
      innerRadius: spec.innerRadius ?? 0,
      height: spec.height ?? 2.6,
      damage: spec.damage,
      staminaDamage: spec.staminaDamage ?? spec.staminaPressure ?? 35,
      poiseDamage: spec.poiseDamage ?? 40,
      knockback: spec.knockback ?? 7.5,
      damageType: spec.damageType || DAMAGE_TYPE.PHYSICAL,
      unblockable: Boolean(spec.unblockable),
      destroysProps: spec.destroysProps !== false,
      hitDelaySec: spec.hitDelaySec ?? 0,
      durationSec: spec.durationSec ?? 0.14,
    });
  }
  if (typeof ctx.emitHitbox === 'function') {
    ctx.emitHitbox({
      id: spec.id || `p1_rack_hit_${Math.round(rackField.simTime * 1000)}`,
      kind: spec.kind || (spec.shape === HITBOX_SHAPE.RING ? 'ring' : 'circle'),
      x: spec.x,
      z: spec.z,
      innerRadius: spec.innerRadius ?? 0,
      radius: spec.radius,
      damage: spec.damage,
      poiseDamage: spec.poiseDamage ?? 40,
      staminaPressure: spec.staminaPressure ?? spec.staminaDamage ?? 35,
      knockback: spec.knockback ?? 7.5,
      unblockable: Boolean(spec.unblockable),
      unparryable: spec.unparryable !== false,
      guardBreak: Boolean(spec.guardBreak),
      antiHeal: spec.antiHeal !== false,
      hitstop: spec.hitstop ?? 0.085,
      isRollCatchCandidate: spec.isRollCatchCandidate !== false,
      tag: spec.tag || 'p1_rack_drop',
      hitOnceKey: spec.hitOnceKey || `${spec.id || 'rack'}_${Math.round(rackField.simTime * 60)}`,
    });
  } else if (typeof ctx.spawnHitbox !== 'function' && typeof ctx.emit === 'function') {
    ctx.emit('boss:hitbox_spawn', { attackId: 'p1_rack_drop', spec });
  }
}

function emitTelegraphAny(ctx, spec) {
  if (!ctx) return null;
  let id = null;
  if (typeof ctx.spawnTelegraph === 'function') {
    id = ctx.spawnTelegraph({
      shape: spec.shape || TELEGRAPH_SHAPE.BOX,
      x: spec.x,
      z: spec.z,
      width: spec.width ?? spec.radius * 2,
      length: spec.length ?? spec.radius * 2,
      radius: spec.radius,
      innerRadius: spec.innerRadius ?? 0,
      yaw: spec.yaw ?? 0,
      duration: spec.duration ?? 0.5,
      color: spec.color || '#28ff6a',
      lockBeforeActiveSec: spec.lockBeforeActiveSec ?? RACK_DROP_TUNING.lockBeforeReleaseSec,
    });
  }
  if (typeof ctx.emitTelegraph === 'function') {
    ctx.emitTelegraph({
      id: spec.id || `rack_tel_${spec.rackIndex ?? 0}`,
      kind: spec.kind || 'circle',
      x: spec.x,
      z: spec.z,
      radius: spec.radius,
      outerRadius: spec.radius,
      innerRadius: spec.innerRadius ?? 0,
      progress: spec.progress ?? 0,
      dangerAt: spec.dangerAt ?? spec.duration ?? 0.5,
      color: spec.color || '#28ff6a',
    });
  }
  return id;
}

function emitSfxAny(ctx, sfxId, opts = {}) {
  if (!ctx) return;
  if (typeof ctx.emitSfx === 'function') {
    ctx.emitSfx(sfxId, opts);
  } else if (typeof ctx.emit === 'function') {
    ctx.emit('audio:sfx', { id: sfxId, ...opts });
  }
}

function emitVfxAndBus(ctx, eventName, payload) {
  if (!ctx) return;
  if (typeof ctx.emitVfx === 'function') {
    try {
      ctx.emitVfx(eventName, payload);
    } catch (_e) {
      // Fallback for single-object emitVfx signature in registry.js
      try {
        ctx.emitVfx({ type: eventName, attackId: 'p1_rack_drop', ...payload });
      } catch (_e2) {}
    }
  }
  // Emit ONCE on the canonical event bus (avoid double-firing when ctx.emit delegates to boss.eventBus!)
  if (typeof ctx.emitEvent === 'function') {
    ctx.emitEvent(eventName, payload);
  } else if (typeof ctx.emit === 'function') {
    ctx.emit(eventName, payload);
  } else {
    const bus = ctx.eventBus || ctx.boss?.eventBus || null;
    if (bus && typeof bus.emit === 'function') {
      bus.emit(eventName, payload);
    }
  }
}

function wreckPropsAny(ctx, x, z, radius, force = 1.0) {
  if (!ctx) return;
  if (typeof ctx.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(x, z, radius, force);
  }
  if (typeof ctx.applyRoomDestruction === 'function') {
    ctx.applyRoomDestruction(x, z, radius, Math.min(1, force), 'p1_rack_drop');
  }
}

function pushOutOfBossPocket(pt, boss, minRadius) {
  const dx = pt.x - boss.x;
  const dz = pt.z - boss.z;
  const dist = hypot2(dx, dz);
  if (dist >= minRadius) return pt;
  const fwdX = Math.sin(boss.yaw || 0);
  const fwdZ = Math.cos(boss.yaw || 0);
  const dir = dist > 0.05 ? { x: dx / dist, z: dz / dist } : { x: fwdX, z: fwdZ };
  return clampToArena(boss.x + dir.x * minRadius, boss.z + dir.z * minRadius);
}

function enforceSeparation(pt, existingPts, minSep) {
  let x = pt.x;
  let z = pt.z;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < existingPts.length; i++) {
      const o = existingPts[i];
      const dx = x - o.x;
      const dz = z - o.z;
      const d = hypot2(dx, dz);
      if (d < minSep) {
        const dir = d > 1e-4 ? { x: dx / d, z: dz / d } : { x: Math.cos(i * 2.1), z: Math.sin(i * 2.1) };
        x = o.x + dir.x * minSep;
        z = o.z + dir.z * minSep;
      }
    }
    const clamped = clampToArena(x, z);
    x = clamped.x;
    z = clamped.z;
  }
  return { x, z };
}

function computeInitialCorralPositions(boss, target, steerBiasRad = 0, tight = 1) {
  const fwdX = Math.sin(boss.yaw || 0);
  const fwdZ = Math.cos(boss.yaw || 0);

  const tx = target ? target.x : boss.x + fwdX * 6.8;
  const tz = target ? target.z : boss.z + fwdZ * 6.8;
  const tvx = target ? target.vx : 0;
  const tvz = target ? target.vz : 0;

  // Rack 1: Employee's spot + mild 0.16s velocity lead, keeping fair Boss close-flank pocket
  let p1 = clampToArena(tx + tvx * 0.16, tz + tvz * 0.16);
  p1 = pushOutOfBossPocket(p1, boss, RACK_DROP_TUNING.bossSafePocketRadius);

  // Escape vector: away from Boss blended with employee's velocity, rotated by Boss player's steering!
  const away = normalizeXZ(p1.x - boss.x, p1.z - boss.z, fwdX, fwdZ);
  const velSpeed = hypot2(tvx, tvz);
  const velDir = velSpeed > 0.6 ? { x: tvx / velSpeed, z: tvz / velSpeed } : away;

  const escapeRaw = normalizeXZ(away.x * 0.58 + velDir.x * 0.42, away.z * 0.58 + velDir.z * 0.42, away.x, away.z);
  const flankSide = steerBiasRad < -0.05 ? -1 : steerBiasRad > 0.05 ? 1 : (boss.angularVel < 0 ? -1 : 1);
  const r2Dir = rotateXZ(escapeRaw.x, escapeRaw.z, flankSide * 0.46 + steerBiasRad * 0.65);

  let p2 = clampToArena(
    p1.x + r2Dir.x * RACK_DROP_TUNING.rack2CorralDist * tight,
    p1.z + r2Dir.z * RACK_DROP_TUNING.rack2CorralDist * tight
  );
  p2 = pushOutOfBossPocket(p2, boss, RACK_DROP_TUNING.bossSafePocketRadius);
  p2 = enforceSeparation(p2, [p1], RACK_DROP_TUNING.minRackSeparation);

  // Rack 3 (Flagship): Completes triangle cage OR seals heal-retreat lane!
  const lowHpOrHealing = Boolean(
    target && (target.isHealing || (target.maxHp > 0 && target.hp / target.maxHp < 0.52))
  );
  const r3Angle = lowHpOrHealing
    ? -flankSide * 0.24 + steerBiasRad * 0.45
    : -flankSide * 0.62 + steerBiasRad * 0.55;
  const r3Dir = rotateXZ(away.x, away.z, r3Angle);
  const r3Dist = lowHpOrHealing ? RACK_DROP_TUNING.rack3CorralDist * 1.14 * tight : RACK_DROP_TUNING.rack3CorralDist * tight;

  let p3 = clampToArena(p1.x + r3Dir.x * r3Dist, p1.z + r3Dir.z * r3Dist);
  p3 = pushOutOfBossPocket(p3, boss, RACK_DROP_TUNING.bossSafePocketRadius);
  p3 = enforceSeparation(p3, [p1, p2], RACK_DROP_TUNING.minRackSeparation + 0.35);

  return [p1, p2, p3];
}

// =============================================================================
// 3. PERSISTENT MONOLITH & PRISMLINK FIELD MANAGER (Pure 60Hz Headless Sim)
// =============================================================================

let _nextRackUid = 1;
let _nextLinkUid = 1;
let _nextCastSerial = 1;

class ServerRackField {
  constructor() {
    this.racks = [];
    this.links = [];
    this.shockwaves = [];
    this.detonations = [];
    this.chainBolts = [];       // Domino chain lightning arcs between linked racks
    this.coolantZones = [];     // Recent @33 Coolant Spill puddles for DEPLOY Flash-Boil synergy
    this.simTime = 0;
  }

  reset() {
    this.racks.length = 0;
    this.links.length = 0;
    this.shockwaves.length = 0;
    this.detonations.length = 0;
    this.chainBolts.length = 0;
    this.coolantZones.length = 0;
    this.simTime = 0;
    this.hitCtx = null;
  }

  registerCoolantZone(x, z, radius = 2.4, ttl = 5.5) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    this.coolantZones.push({ x, z, radius, expiresAt: this.simTime + ttl });
    if (this.coolantZones.length > 16) this.coolantZones.shift();
  }

  consumeNearbyCoolant(x, z, searchRadius) {
    let hit = false;
    for (let i = this.coolantZones.length - 1; i >= 0; i--) {
      const cz = this.coolantZones[i];
      if (cz.expiresAt <= this.simTime) {
        this.coolantZones.splice(i, 1);
        continue;
      }
      if (hypot2(cz.x - x, cz.z - z) <= searchRadius + cz.radius) {
        this.coolantZones.splice(i, 1);
        hit = true;
      }
    }
    return hit;
  }

  spawnRack(spec, x, z, castElapsed, rand, castSerial = 0) {
    const embedded = this.racks.filter((r) => r.state === 'embedded' || r.state === 'shuddering');
    if (embedded.length >= RACK_DROP_TUNING.maxActiveMonoliths) {
      const oldest = embedded[0];
      if (oldest) {
        oldest.state = 'expired';
        oldest.removeAfter = 0;
      }
    }

    const rFn = typeof rand === 'function' ? rand : () => 0.5;
    const tiltAngle = (rFn() - 0.5) * Math.PI * 2;
    const tiltMag = 0.085 + rFn() * 0.08;
    const yaw = (rFn() - 0.5) * 0.65;

    const rack = {
      uid: `vgx_${_nextRackUid++}`,
      castSerial,
      index: spec.index,
      sku: spec.sku,
      isFlagship: spec.isFlagship,
      width: spec.width,
      height: spec.height,
      depth: spec.depth,
      crushRadius: spec.crushRadius,
      shockRadius: spec.shockRadius,
      shockDurationSec: spec.shockDurationSec,
      colliderRadius: spec.colliderRadius,
      spec,

      x,
      y: RACK_DROP_TUNING.rackSpawnBottomY + spec.height * 0.5,
      z,
      yaw,
      tiltX: Math.cos(tiltAngle) * tiltMag,
      tiltZ: Math.sin(tiltAngle) * tiltMag,

      state: 'locking', // 'locking' -> 'falling' -> 'embedded' -> 'shuddering' -> 'detonated'|'disarmed'|'expired'
      age: 0,
      stateAge: 0,
      castLockAt: castElapsed,
      baseReleaseAt: spec.releaseAtSec,
      plannedReleaseAt: spec.releaseAtSec,
      extraHoldDelaySec: 0,
      telegraphDuration: Math.max(0.24, spec.releaseAtSec - spec.lockAtSec + RACK_DROP_TUNING.fallDurationSec),
      lockedCoords: false,
      flashEmitted: false,
      fallProgress: 0,
      impactTime: -1,

      thermalHeat: 0,
      shudderDuration: RACK_DROP_TUNING.thermalShudderSec,
      shudderTimer: 0,
      chainTriggered: false,
      chainDelayRemaining: 0,
      damageMult: 1.0,
      removeAfter: 0.5,
    };

    this.racks.push(rack);
    return rack;
  }

  rebuildLinks(ctx) {
    const activeRacks = this.racks.filter((r) => r.state === 'embedded' || r.state === 'shuddering');
    const desiredKeys = new Set();

    for (let i = 0; i < activeRacks.length; i++) {
      for (let j = i + 1; j < activeRacks.length; j++) {
        const a = activeRacks[i];
        const b = activeRacks[j];
        const dist = hypot2(b.x - a.x, b.z - a.z);
        if (dist <= RACK_DROP_TUNING.linkMaxDistance && dist >= 1.4) {
          const key = a.uid < b.uid ? `${a.uid}|${b.uid}` : `${b.uid}|${a.uid}`;
          desiredKeys.add(key);
          if (!this.links.some((l) => l.key === key)) {
            const link = {
              uid: `plink_${_nextLinkUid++}`,
              key,
              aUid: a.uid,
              bUid: b.uid,
              ax: a.x,
              az: a.z,
              bx: b.x,
              bz: b.z,
              age: 0,
              armed: false,
              tripCooldown: 0,
              critical: false,
            };
            this.links.push(link);
            emitVfxAndBus(ctx, 'rack:prismlink-connect', {
              uid: link.uid,
              ax: a.x,
              az: a.z,
              bx: b.x,
              bz: b.z,
            });
          }
        }
      }
    }

    for (let i = this.links.length - 1; i >= 0; i--) {
      if (!desiredKeys.has(this.links[i].key)) {
        this.links.splice(i, 1);
      }
    }
  }

  triggerShudder(rack, ctx, { fastChain = false, delaySec = 0 } = {}) {
    if (!rack || (rack.state !== 'embedded' && rack.state !== 'shuddering')) return false;
    if (delaySec > 0 && !rack.chainTriggered) {
      rack.chainTriggered = true;
      rack.chainDelayRemaining = delaySec;
      return true;
    }
    if (rack.state === 'shuddering') {
      if (!fastChain) {
        rack.shudderTimer = Math.max(rack.shudderTimer, rack.shudderDuration * 0.45);
      }
      return true;
    }
    rack.state = 'shuddering';
    rack.stateAge = 0;
    rack.thermalHeat = 1.0;
    rack.shudderDuration = fastChain
      ? Math.max(0.28, RACK_DROP_TUNING.thermalShudderSec * 0.56)
      : RACK_DROP_TUNING.thermalShudderSec;
    rack.shudderTimer = 0;

    const blastR = rack.isFlagship
      ? RACK_DROP_TUNING.detonateRadiusFlagship
      : RACK_DROP_TUNING.detonateRadiusNormal;

    emitTelegraphAny(ctx, {
      id: `${rack.uid}_shudder_tel`,
      kind: 'circle',
      shape: TELEGRAPH_SHAPE.CIRCLE,
      x: rack.x,
      z: rack.z,
      radius: blastR,
      duration: rack.shudderDuration,
      dangerAt: rack.shudderDuration,
      progress: 0,
      color: '#ff6b1a',
      lockBeforeActiveSec: 0.08,
    });
    emitSfxAny(ctx, 'p1_08_coolant_splash', {
      x: rack.x,
      z: rack.z,
      volume: 0.9,
      pitch: rack.isFlagship ? 0.88 : 1.08,
    });
    emitVfxAndBus(ctx, 'rack:thermal-shudder', {
      uid: rack.uid,
      x: rack.x,
      z: rack.z,
      radius: blastR,
      duration: rack.shudderDuration,
      isFlagship: rack.isFlagship,
    });
    return true;
  }

  detonateRack(rack, ctx) {
    if (!rack || rack.state === 'detonated' || rack.state === 'disarmed' || rack.state === 'expired') return;
    rack.state = 'detonated';
    rack.stateAge = 0;
    rack.removeAfter = 0.65;

    const blastR = rack.isFlagship
      ? RACK_DROP_TUNING.detonateRadiusFlagship
      : RACK_DROP_TUNING.detonateRadiusNormal;
    const baseDmg = rack.isFlagship
      ? RACK_DROP_TUNING.detonateDamageFlagship
      : RACK_DROP_TUNING.detonateDamageNormal;

    this.detonations.push({
      x: rack.x,
      z: rack.z,
      radius: blastR,
      isFlagship: rack.isFlagship,
      age: 0,
      duration: 0.62,
    });

    // Domino chain-detonation across PrismLink optical ribbons!
    for (let i = 0; i < this.links.length; i++) {
      const link = this.links[i];
      if (link.aUid === rack.uid || link.bUid === rack.uid) {
        const otherUid = link.aUid === rack.uid ? link.bUid : link.aUid;
        const other = this.racks.find((r) => r.uid === otherUid);
        if (other && other.state === 'embedded') {
          this.chainBolts.push({
            ax: rack.x, az: rack.z,
            bx: other.x, bz: other.z,
            age: 0, duration: 0.42,
            spawnedVfx: false,
          });
          this.triggerShudder(other, ctx, {
            fastChain: true,
            delaySec: RACK_DROP_TUNING.chainDelaySec,
          });
        }
      }
    }

    emitHitboxAny(ctx, {
      id: `${rack.uid}_detonate`,
      kind: 'circle',
      shape: HITBOX_SHAPE.CYLINDER,
      x: rack.x,
      y: 0,
      z: rack.z,
      radius: blastR,
      height: 3.6,
      damage: Math.round(baseDmg * (rack.damageMult || 1.0)),
      staminaDamage: RACK_DROP_TUNING.detonateStaminaDamage,
      poiseDamage: RACK_DROP_TUNING.detonatePoiseDamage,
      knockback: RACK_DROP_TUNING.detonateKnockback,
      damageType: DAMAGE_TYPE.THERMAL,
      unblockable: rack.isFlagship,
      guardBreak: true,
      destroysProps: true,
      hitstop: rack.isFlagship ? 0.105 : 0.08,
      durationSec: 0.16,
      tag: 'p1_rack_detonate',
      hitOnceKey: `${rack.uid}_det`,
    });

    wreckPropsAny(ctx, rack.x, rack.z, blastR + 1.4, 1.35);
    if (typeof ctx?.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(rack.isFlagship ? 0.62 : 0.44, rack.isFlagship ? 4.0 : 2.4);
    }
    emitSfxAny(ctx, 'p1_11_rack_detonate', {
      x: rack.x,
      z: rack.z,
      volume: 1.0,
      pitch: rack.isFlagship ? 0.85 : 1.02,
    });
    const detPayload = {
      rackId: rack.uid,
      rackIndex: rack.index,
      x: rack.x,
      z: rack.z,
      radius: blastR,
      isFlagship: rack.isFlagship,
    };
    emitVfxAndBus(ctx, 'attack:rack-detonate', detPayload);
    emitVfxAndBus(ctx, 'rack:detonate', detPayload);

    this.rebuildLinks(ctx);
  }

  onBossImpact(x, z, radius, ctx) {
    let triggered = 0;
    for (let i = 0; i < this.racks.length; i++) {
      const rack = this.racks[i];
      if (rack.state !== 'embedded') continue;
      if (hypot2(rack.x - x, rack.z - z) <= radius + rack.colliderRadius + 0.5) {
        if (this.triggerShudder(rack, ctx, { fastChain: true })) triggered++;
      }
    }
    return triggered;
  }

  onEmployeeStrike(x, z, radius, ctx) {
    let disarmed = 0;
    for (let i = 0; i < this.racks.length; i++) {
      const rack = this.racks[i];
      if (rack.state !== 'embedded') continue;
      if (hypot2(rack.x - x, rack.z - z) <= radius + rack.colliderRadius + 0.45) {
        rack.state = 'disarmed';
        rack.stateAge = 0;
        rack.removeAfter = 0.7;
        disarmed++;
        emitSfxAny(ctx, 'env_rack_topple', { x: rack.x, z: rack.z, volume: 0.78, pitch: 1.15 });
        emitVfxAndBus(ctx, 'rack:disarmed', { rackId: rack.uid, x: rack.x, z: rack.z });
      }
    }
    if (disarmed > 0) this.rebuildLinks(ctx);
    return disarmed;
  }

  step(dt, ctx) {
    this.simTime += dt;
    const target = readTargetPose(ctx);

    for (let i = this.racks.length - 1; i >= 0; i--) {
      const rack = this.racks[i];
      rack.age += dt;
      rack.stateAge += dt;

      if (rack.state === 'embedded') {
        if (rack.chainTriggered) {
          rack.chainDelayRemaining -= dt;
          if (rack.chainDelayRemaining <= 0) {
            this.triggerShudder(rack, ctx, { fastChain: true });
            continue;
          }
        }
        rack.thermalHeat = Math.min(1.0, rack.thermalHeat + dt / RACK_DROP_TUNING.monolithLifetimeSec);
        if (rack.thermalHeat >= 1.0) {
          this.triggerShudder(rack, ctx, { fastChain: false });
        }
      } else if (rack.state === 'shuddering') {
        rack.shudderTimer += dt;
        const blastR = rack.isFlagship
          ? RACK_DROP_TUNING.detonateRadiusFlagship
          : RACK_DROP_TUNING.detonateRadiusNormal;
        const prog = clamp(rack.shudderTimer / Math.max(0.05, rack.shudderDuration), 0, 1);
        if (ctx && typeof ctx.emitTelegraph === 'function') {
          ctx.emitTelegraph({
            id: `${rack.uid}_shudder_tel`,
            kind: 'circle',
            x: rack.x,
            z: rack.z,
            radius: blastR,
            progress: prog,
            dangerAt: Math.max(0, rack.shudderDuration - rack.shudderTimer),
            color: prog > 0.75 ? '#fff2c2' : '#ff6b1a',
          });
        }
        if (rack.shudderTimer >= rack.shudderDuration) {
          this.detonateRack(rack, ctx);
        }
      } else if (rack.state === 'detonated' || rack.state === 'disarmed' || rack.state === 'expired') {
        rack.removeAfter -= dt;
        if (rack.removeAfter <= 0) {
          this.racks.splice(i, 1);
        }
      }
    }

    // Step PrismLink optical tripwire beams
    for (let i = 0; i < this.links.length; i++) {
      const link = this.links[i];
      link.age += dt;
      link.tripCooldown = Math.max(0, link.tripCooldown - dt);
      if (!link.armed && link.age >= RACK_DROP_TUNING.linkActivationDelaySec) {
        link.armed = true;
      }
      const rackA = this.racks.find((r) => r.uid === link.aUid);
      const rackB = this.racks.find((r) => r.uid === link.bUid);
      link.critical = Boolean(
        (rackA && rackA.state === 'shuddering') || (rackB && rackB.state === 'shuddering')
      );

      if (link.armed && link.tripCooldown <= 0 && target && target.hp > 0 && !target.isInvulnerable) {
        const d = distPointToSegmentXZ(target.x, target.z, link.ax, link.az, link.bx, link.bz);
        if (d <= RACK_DROP_TUNING.linkBeamHalfWidth + (WORLD.EMPLOYEE_RADIUS || 0.48)) {
          link.tripCooldown = RACK_DROP_TUNING.linkTripCooldownSec;
          emitHitboxAny(ctx, {
            id: `${link.uid}_zap`,
            kind: 'circle',
            shape: HITBOX_SHAPE.CYLINDER,
            x: target.x,
            y: 0,
            z: target.z,
            radius: 0.78,
            height: 1.6,
            damage: RACK_DROP_TUNING.linkTripDamage,
            staminaDamage: RACK_DROP_TUNING.linkTripStaminaDamage,
            poiseDamage: RACK_DROP_TUNING.linkTripPoiseDamage,
            knockback: 2.6,
            damageType: DAMAGE_TYPE.SILICON_ENERGY,
            unblockable: false,
            destroysProps: false,
            hitstop: 0.04,
            durationSec: 0.08,
            tag: 'p1_rack_prismlink',
            hitOnceKey: `${link.uid}_${Math.round(this.simTime * 10)}`,
          });
          emitVfxAndBus(ctx, 'rack:prismlink-zap', { x: target.x, z: target.z, linkUid: link.uid });
          emitSfxAny(ctx, 'p1_08_coolant_splash', { x: target.x, z: target.z, volume: 0.55, pitch: 1.35 });
        }
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].age += dt;
      if (this.shockwaves[i].age >= this.shockwaves[i].duration) {
        this.shockwaves.splice(i, 1);
      }
    }
    for (let i = this.detonations.length - 1; i >= 0; i--) {
      this.detonations[i].age += dt;
      if (this.detonations[i].age >= this.detonations[i].duration) {
        this.detonations.splice(i, 1);
      }
    }
    for (let i = this.chainBolts.length - 1; i >= 0; i--) {
      this.chainBolts[i].age += dt;
      if (this.chainBolts[i].age >= this.chainBolts[i].duration) {
        this.chainBolts.splice(i, 1);
      }
    }
    for (let i = this.coolantZones.length - 1; i >= 0; i--) {
      if (this.coolantZones[i].expiresAt <= this.simTime) {
        this.coolantZones.splice(i, 1);
      }
    }
  }

  getObstacles() {
    const out = [];
    for (let i = 0; i < this.racks.length; i++) {
      const r = this.racks[i];
      if (r.state === 'embedded' || r.state === 'shuddering') {
        out.push({
          id: r.uid,
          x: r.x,
          z: r.z,
          radius: r.colliderRadius,
          height: r.height,
          isFlagship: r.isFlagship,
          thermalHeat: r.thermalHeat,
          shuddering: r.state === 'shuddering',
        });
      }
    }
    return out;
  }

  getHazards() {
    const out = [];
    for (let i = 0; i < this.racks.length; i++) {
      const r = this.racks[i];
      if (r.state === 'locking' || r.state === 'falling') {
        const remaining =
          r.state === 'falling'
            ? Math.max(0, (1 - r.fallProgress) * RACK_DROP_TUNING.fallDurationSec)
            : Math.max(0, r.telegraphDuration - r.stateAge);
        out.push({
          id: r.uid,
          owner: 'boss',
          kind: r.isFlagship ? 'rack_drop_flagship' : 'rack_drop',
          x: r.x,
          z: r.z,
          vx: 0,
          vz: 0,
          radius: r.shockRadius * 0.88,
          detonateAt: this.simTime + remaining,
          active: r.state === 'falling' && r.fallProgress > 0.78,
        });
      } else if (r.state === 'shuddering') {
        const blastR = r.isFlagship
          ? RACK_DROP_TUNING.detonateRadiusFlagship
          : RACK_DROP_TUNING.detonateRadiusNormal;
        out.push({
          id: `${r.uid}_blast`,
          owner: 'boss',
          kind: 'rack_thermal_detonation',
          x: r.x,
          z: r.z,
          vx: 0,
          vz: 0,
          radius: blastR,
          detonateAt: this.simTime + Math.max(0, r.shudderDuration - r.shudderTimer),
          active: false,
        });
      }
    }
    return out;
  }
}

export const rackField = new ServerRackField();
export function stepRackField(dt, ctx) {
  rackField.step(dt, ctx);
}
export function resetRackField() {
  rackField.reset();
}
export function getRackObstacles() {
  return rackField.getObstacles();
}
export function getRackHazards() {
  return rackField.getHazards();
}
export function onBossImpactNearRacks(x, z, radius, ctx) {
  return rackField.onBossImpact(x, z, radius, ctx);
}
export function onEmployeeStrikeNearRacks(x, z, radius, ctx) {
  return rackField.onEmployeeStrike(x, z, radius, ctx);
}

// =============================================================================
// 3b. CROSS-ATTACK & EMPLOYEE COUNTERPLAY SYNERGY BUS (Fault-Isolated WeakSet)
// =============================================================================

const _subscribedBuses = new WeakSet();

function attachSynergyListeners(ctx) {
  const bus = ctx?.eventBus || ctx?.boss?.eventBus || null;
  if (!bus || typeof bus.on !== 'function' || _subscribedBuses.has(bus)) return;
  _subscribedBuses.add(bus);

  // A new fight, a new opponent or the second form starts on a clean floor. So does the closing scene of a fight: a rack
  // beside the fallen employee stood right in front of its camera.
  for (const type of ['run:started', 'wave:started', 'wave:cleared', 'boss:phase2:start']) bus.on(type, () => rackField.reset());

  const makeBusCtx = () => ({
    eventBus: bus,
    emit: (type, payload) => bus.emit(type, payload),
    emitSfx: (id, opts) => bus.emit('audio:sfx', { id, ...opts }),
    emitVfx: (kind, payload) => bus.emit('fx:vfx:burst', { kind, ...payload }),
    addCameraTrauma: (amount, fovKick) => bus.emit('fx:camera:trauma', { amount, fovKick }),
  });

  // 1) Any OTHER Boss attack slamming near an embedded VGX-7200 monolith triggers +25% Synergy Overload!
  bus.on('boss:hitbox_spawn', (payload) => {
    if (!payload || payload.attackId === 'p1_rack_drop') return;
    const sp = payload.spec || payload;
    const hx = Number(sp.x ?? sp.pos?.x);
    const hz = Number(sp.z ?? sp.pos?.z);
    const hr = Number(sp.radius ?? sp.width ?? 2.4);
    if (!Number.isFinite(hx) || !Number.isFinite(hz)) return;
    const bctx = makeBusCtx();
    for (let i = 0; i < rackField.racks.length; i++) {
      const rack = rackField.racks[i];
      if (rack.state !== 'embedded' || rack.stateAge < 0.35) continue;
      if (hypot2(rack.x - hx, rack.z - hz) <= hr + rack.colliderRadius + 0.85) {
        rack.damageMult = Math.max(rack.damageMult || 1.0, 1.25);
        rackField.triggerShudder(rack, bctx, { fastChain: true });
        bus.emit('rack:synergy-detonate', {
          rackId: rack.uid,
          sourceAttackId: payload.attackId || 'boss_attack',
          x: rack.x,
          z: rack.z,
        });
      }
    }
  });

  // 2) DEPLOY-button synergy with @33 Liquid-Coolant Spill (E Tap -> E Hold = 135kW Flash-Boil!)
  bus.on('world:hazard:spawn', (payload) => {
    if (!payload) return;
    const kind = String(payload.kind || payload.visualTag || '').toLowerCase();
    if (kind.includes('coolant') || kind.includes('puddle')) {
      const x = Number(payload.x ?? payload.pos?.x);
      const z = Number(payload.z ?? payload.pos?.z);
      const r = Number(payload.radius ?? 2.3);
      rackField.registerCoolantZone(x, z, r, Number(payload.duration ?? 5.5));
    }
  });

  // 3) Fair Employee Counterplay: slashing near an embedded rack before critical shudder severs its copper busbar!
  bus.on('emp:attack:start', (payload) => {
    if (!payload || !payload.pos) return;
    const ex = Number(payload.pos.x);
    const ez = Number(payload.pos.z);
    if (!Number.isFinite(ex) || !Number.isFinite(ez)) return;
    rackField.onEmployeeStrike(ex, ez, 2.2, makeBusCtx());
  });
}

// =============================================================================
// 4. SHARED DROP SEQUENCE CONTROLLER (Driven identically by @11, @19, & @25!)
// =============================================================================

function createCastSequenceState(ctx) {
  const boss = readBossPose(ctx);
  const target = readTargetPose(ctx);
  const rightX = -Math.cos(boss.yaw);
  const rightZ = Math.sin(boss.yaw);
  const lateralSpeed = boss.vx * rightX + boss.vz * rightZ;
  const steerBiasRad = clamp(
    lateralSpeed * 0.16 + boss.angularVel * 0.18,
    -RACK_DROP_TUNING.steerMaxAngleRad,
    RACK_DROP_TUNING.steerMaxAngleRad
  );

  return {
    id: 'p1_rack_drop',
    castSerial: _nextCastSerial++,
    elapsed: 0,
    phase: 'windup',
    holdElapsed: 0,
    activeStart: null,
    recoveryStart: null,
    done: false,
    steerBiasRad,
    plannedPositions: computeInitialCorralPositions(boss, target, steerBiasRad),
    castRacks: [null, null, null],
    spawnedIndices: [false, false, false],
    persistentRunnerSpawned: false,
    visualState: { progress: 0, phase: 'windup', holdFrac: 0 },
  };
}

function spawnRackFromGantry(ctx, seq, rackIndex) {
  const spec = RACK_DROP_TUNING.racks[rackIndex];
  const pt = seq.plannedPositions[rackIndex] || { x: 0, z: 4 };
  const rack = rackField.spawnRack(spec, pt.x, pt.z, seq.elapsed, getRng(ctx), seq.castSerial);
  seq.castRacks[rackIndex] = rack;
  seq.spawnedIndices[rackIndex] = true;

  emitTelegraphAny(ctx, {
    id: `${rack.uid}_tel`,
    kind: 'circle',
    shape: TELEGRAPH_SHAPE.BOX,
    rackIndex,
    x: rack.x,
    z: rack.z,
    width: rack.width * 1.35,
    length: rack.depth * 1.35,
    radius: rack.shockRadius,
    yaw: rack.yaw,
    duration: rack.telegraphDuration,
    dangerAt: rack.telegraphDuration,
    progress: 0,
    color: rack.isFlagship ? '#ffc845' : '#28ff6a',
    lockBeforeActiveSec: RACK_DROP_TUNING.lockBeforeReleaseSec,
  });

  // Exact @71 Zone 05 Ceiling Gantry handoff payload!
  const gantryPayload = {
    rackId: rack.uid,
    rackIndex,
    x: rack.x,
    z: rack.z,
    telegraphSec: Math.max(0.22, spec.releaseAtSec - spec.lockAtSec),
    width: rack.width,
    height: rack.height,
    depth: rack.depth,
    radius: rack.crushRadius,
    isFlagship: rack.isFlagship,
    sku: rack.sku,
  };
  emitVfxAndBus(ctx, 'attack:rack-drop', gantryPayload);
  emitVfxAndBus(ctx, 'gantry:rack-lock', gantryPayload);
  emitSfxAny(ctx, 'p1_11_rack_warning', {
    x: rack.x,
    y: RACK_DROP_TUNING.gantryRailY,
    z: rack.z,
    volume: rack.isFlagship ? 0.95 : 0.78,
    pitch: 1.0 - rackIndex * 0.08,
  });
  return rack;
}

function releaseRackFromGantry(ctx, rack) {
  rack.state = 'falling';
  rack.stateAge = 0;
  rack.fallProgress = 0;
  rack.lockedCoords = true;

  const relPayload = {
    rackId: rack.uid,
    rackIndex: rack.index,
    x: rack.x,
    z: rack.z,
    isFlagship: rack.isFlagship,
  };
  emitVfxAndBus(ctx, 'gantry:rack-release', relPayload);
  emitSfxAny(ctx, 'p1_11_rack_warning', {
    x: rack.x,
    y: RACK_DROP_TUNING.gantryRailY,
    z: rack.z,
    volume: rack.isFlagship ? 0.92 : 0.78,
    pitch: rack.isFlagship ? 1.06 : 1.18,
  });
}

function impactRackOnMarble(ctx, rack) {
  const spec = rack.spec;
  rack.state = 'embedded';
  rack.stateAge = 0;
  rack.fallProgress = 1;
  rack.y = rack.height * 0.46;
  rack.impactTime = rackField.simTime;

  const holdBonus =
    rack.extraHoldDelaySec > 0.12
      ? 1 +
        (rack.extraHoldDelaySec / RACK_DROP_TUNING.holdWindow.maxSec) *
          (RACK_DROP_TUNING.holdWindow.bonusDamageMult - 1)
      : 1.0;
  rack.damageMult = holdBonus;

  // 1. Direct Crushing Core Hitbox (Flagship breaks shields unconditionally!)
  emitHitboxAny(ctx, {
    id: `${rack.uid}_crush`,
    kind: 'circle',
    shape: HITBOX_SHAPE.CYLINDER,
    x: rack.x,
    y: 0,
    z: rack.z,
    radius: spec.crushRadius,
    height: rack.height,
    damage: Math.round(spec.crushDamage * holdBonus),
    staminaDamage: spec.crushStaminaDamage,
    poiseDamage: spec.crushPoiseDamage,
    knockback: spec.knockback,
    damageType: DAMAGE_TYPE.PHYSICAL,
    unblockable: rack.isFlagship,
    unparryable: true,
    guardBreak: true,
    antiHeal: true,
    hitstop: spec.hitstopSec,
    destroysProps: true,
    durationSec: 0.14,
    tag: 'p1_rack_drop',
    hitOnceKey: `${rack.uid}_crush`,
  });

  // 1b. DEPLOY Button Synergy: check if rack slammed into a recent @33 Coolant Spill puddle -> 135kW FLASH-BOIL!
  const flashBoil = rackField.consumeNearbyCoolant(rack.x, rack.z, spec.shockRadius + 1.2);
  const effectiveShockRadius = flashBoil ? spec.shockRadius * 1.25 : spec.shockRadius;
  const effectiveShockDamage = Math.round(spec.shockDamage * holdBonus * (flashBoil ? 1.25 : 1.0));

  // 2. Expanding Marble Shock-Ring Hitbox (0.05s delayed outer roll-catch ring)
  emitHitboxAny(ctx, {
    id: `${rack.uid}_shock`,
    kind: 'ring',
    shape: HITBOX_SHAPE.RING,
    x: rack.x,
    y: 0,
    z: rack.z,
    innerRadius: spec.crushRadius * 0.65,
    radius: effectiveShockRadius,
    height: 1.15,
    damage: effectiveShockDamage,
    staminaDamage: spec.shockStaminaDamage + (flashBoil ? 10 : 0),
    poiseDamage: spec.shockPoiseDamage + (flashBoil ? 12 : 0),
    knockback: spec.knockback * (flashBoil ? 0.88 : 0.72),
    damageType: flashBoil ? DAMAGE_TYPE.THERMAL : DAMAGE_TYPE.SHOCKWAVE,
    unblockable: false,
    unparryable: true,
    guardBreak: flashBoil,
    antiHeal: true,
    hitstop: spec.hitstopSec * (flashBoil ? 0.95 : 0.75),
    destroysProps: true,
    hitDelaySec: 0.05,
    durationSec: spec.shockDurationSec,
    tag: flashBoil ? 'p1_rack_flash_boil' : 'p1_rack_shock',
    hitOnceKey: `${rack.uid}_shock`,
  });

  if (flashBoil) {
    emitSfxAny(ctx, 'p1_08_coolant_ignite', { x: rack.x, z: rack.z, volume: 0.95, pitch: 1.05 });
    emitVfxAndBus(ctx, 'rack:coolant-flash-boil', {
      rackId: rack.uid,
      x: rack.x,
      z: rack.z,
      radius: effectiveShockRadius,
    });
  }

  // 3. Smash nearby arena furniture (feeds Hank Secret B room-wreck trigger!)
  wreckPropsAny(
    ctx,
    rack.x,
    rack.z,
    rack.isFlagship ? RACK_DROP_TUNING.propWreckRadiusFlagship : RACK_DROP_TUNING.propWreckRadiusNormal,
    rack.isFlagship ? 1.4 : 1.0
  );

  // 4. Synergy: slamming next to a rack from an EARLIER cast triggers instant thermal shudder!
  //    (Never self-detonate racks from the SAME cast so the 3-monolith PrismLink cage stays intact!)
  for (let i = 0; i < rackField.racks.length; i++) {
    const other = rackField.racks[i];
    if (
      other.uid !== rack.uid &&
      other.castSerial !== rack.castSerial &&
      other.state === 'embedded' &&
      other.stateAge > 0.5
    ) {
      if (hypot2(other.x - rack.x, other.z - rack.z) <= spec.shockRadius + other.colliderRadius) {
        rackField.triggerShudder(other, ctx, { fastChain: true });
      }
    }
  }

  // 5. Rebuild PrismLink optical floor ribbons between embedded monoliths!
  rackField.rebuildLinks(ctx);

  // 6. Visual shockwave ring + Camera punch + SFX + @71 Ceiling Gantry notify
  rackField.shockwaves.push({
    x: rack.x,
    z: rack.z,
    maxRadius: effectiveShockRadius,
    isFlagship: rack.isFlagship,
    isFlashBoil: flashBoil,
    age: 0,
    duration: rack.isFlagship ? 0.52 : 0.42,
  });

  if (typeof ctx?.addCameraTrauma === 'function') {
    ctx.addCameraTrauma(spec.cameraTrauma + (flashBoil ? 0.14 : 0), rack.isFlagship ? 3.4 : 1.6);
  }
  emitSfxAny(ctx, 'p1_11_rack_crash', {
    x: rack.x,
    z: rack.z,
    volume: rack.isFlagship ? 1.0 : 0.88,
    pitch: rack.isFlagship ? 0.84 : 1.04 - rack.index * 0.05,
  });
  emitSfxAny(ctx, 'env_marble_crack', {
    x: rack.x,
    z: rack.z,
    volume: rack.isFlagship ? 0.85 : 0.65,
    pitch: rack.isFlagship ? 0.9 : 1.06,
  });

  const impactPayload = {
    rackId: rack.uid,
    rackIndex: rack.index,
    x: rack.x,
    z: rack.z,
    radius: spec.shockRadius,
    isFlagship: rack.isFlagship,
    sku: rack.sku,
  };
  emitVfxAndBus(ctx, 'attack:rack-impact', impactPayload);
  emitVfxAndBus(ctx, 'gantry:rack-impact', impactPayload);
  emitVfxAndBus(ctx, 'rack:impact', impactPayload);
}

/**
 * Advances the 3-rack drop choreography for one cast sequence.
 * Can run inside active cast OR inside the spawned persistent hazard runner after Boss recovers!
 */
function advanceDropSequence(seq, ctx, dt) {
  const boss = readBossPose(ctx);
  const target = readTargetPose(ctx);

  // Live directional steer during early cast (< 0.85s) so Boss players read veteran strafers
  if (seq.elapsed < 0.85) {
    const rightX = -Math.cos(boss.yaw);
    const rightZ = Math.sin(boss.yaw);
    const lateralSpeed = boss.vx * rightX + boss.vz * rightZ;
    const desiredSteer = clamp(
      lateralSpeed * 0.18 + boss.angularVel * 0.22,
      -RACK_DROP_TUNING.steerMaxAngleRad,
      RACK_DROP_TUNING.steerMaxAngleRad
    );
    seq.steerBiasRad += (desiredSteer - seq.steerBiasRad) * Math.min(1, dt * 6.0);
  }

  // 1. Spawn each staggered rack from ceiling gantry at its lockAtSec timestamp
  for (let i = 0; i < RACK_DROP_TUNING.racks.length; i++) {
    const spec = RACK_DROP_TUNING.racks[i];
    if (!seq.spawnedIndices[i] && seq.elapsed >= spec.lockAtSec) {
      if (i > 0 && target) {
        const fresh = computeInitialCorralPositions(boss, target, seq.steerBiasRad, seq.holdElapsed > 0 ? 0.55 : 1);
        const alreadyPlaced = seq.castRacks.filter(Boolean).map((r) => ({ x: r.x, z: r.z }));
        seq.plannedPositions[i] = enforceSeparation(
          fresh[i],
          alreadyPlaced,
          RACK_DROP_TUNING.minRackSeparation + (spec.isFlagship ? 0.35 : 0)
        );
      }
      spawnRackFromGantry(ctx, seq, i);
    }
  }

  // 2. Step each rack's gantry slew -> white-gold release flash -> heavy freefall -> impact
  for (let i = 0; i < seq.castRacks.length; i++) {
    const rack = seq.castRacks[i];
    if (!rack) continue;

    if (rack.state === 'locking') {
      // Hold-to-Delay: all three wait for the button to be let go
      const extraDelay = seq.holdElapsed;
      rack.extraHoldDelaySec = extraDelay;
      rack.plannedReleaseAt = rack.baseReleaseAt + extraDelay;
      // While he holds, the racks go on following; they lock and flash when the hand comes down
      const holding = seq.phase === 'hold' || (seq.phase === 'windup' && seq.holdElapsed > 0);
      const timeUntilRelease = holding
        ? Math.max(rack.plannedReleaseAt - seq.elapsed, RACK_DROP_TUNING.lockBeforeReleaseSec + 0.01)
        : rack.plannedReleaseAt - seq.elapsed;
      if (holding) {
        rack.flashEmitted = false;
        rack.lockedCoords = false;
      }
      const totalWait = Math.max(0.2, rack.plannedReleaseAt - rack.castLockAt);
      const prog = clamp((seq.elapsed - rack.castLockAt) / totalWait, 0, 1);

      // Fair overhead gantry slew tracking BEFORE lockBeforeReleaseSec
      if (timeUntilRelease > RACK_DROP_TUNING.lockBeforeReleaseSec && target) {
        const fresh = computeInitialCorralPositions(boss, target, seq.steerBiasRad, seq.holdElapsed > 0 ? 0.55 : 1);
        const desired = fresh[i];
        const dx = desired.x - rack.x;
        const dz = desired.z - rack.z;
        const dist = hypot2(dx, dz);
        if (dist > 0.05) {
          const step = Math.min(dist, RACK_DROP_TUNING.trolleySlewSpeed * (seq.holdElapsed > 0 ? 2.6 : 1) * dt);
          const nextPt = clampToArena(rack.x + (dx / dist) * step, rack.z + (dz / dist) * step);
          const others = seq.castRacks
            .filter((o) => o && o.uid !== rack.uid)
            .map((o) => ({ x: o.x, z: o.z }));
          const safePt = enforceSeparation(
            pushOutOfBossPocket(nextPt, boss, RACK_DROP_TUNING.bossSafePocketRadius),
            others,
            RACK_DROP_TUNING.minRackSeparation
          );
          rack.x = safePt.x;
          rack.z = safePt.z;
        }
      } else if (!rack.lockedCoords) {
        rack.lockedCoords = true;
      }

      // Per-frame live telegraph for AI & generic renderer
      if (ctx && typeof ctx.emitTelegraph === 'function') {
        ctx.emitTelegraph({
          id: `${rack.uid}_tel`,
          kind: 'circle',
          x: rack.x,
          z: rack.z,
          radius: rack.shockRadius,
          progress: prog,
          dangerAt: Math.max(0, timeUntilRelease + RACK_DROP_TUNING.fallDurationSec),
          color: rack.flashEmitted ? '#fff4c2' : rack.isFlagship ? '#ffc845' : '#28ff6a',
        });
      }

      // Mandatory final 0.12s white-gold specular DODGE FLASH tell!
      if (!rack.flashEmitted && timeUntilRelease <= RACK_DROP_TUNING.releaseGlintLeadSec) {
        rack.flashEmitted = true;
        emitVfxAndBus(ctx, 'rack:dodge-flash', {
          rackId: rack.uid,
          x: rack.x,
          z: rack.z,
          radius: rack.crushRadius,
          isFlagship: rack.isFlagship,
        });
      }

      // Nothing falls while Jett still has his hand up
      if (timeUntilRelease <= 0 && seq.phase !== 'windup' && seq.phase !== 'hold') {
        releaseRackFromGantry(ctx, rack);
      }
    } else if (rack.state === 'falling') {
      rack.fallProgress = Math.min(1, rack.stateAge / RACK_DROP_TUNING.fallDurationSec);
      // Brisk initial drop + slamming quadratic impact acceleration so monolith reads vividly in mid-frame!
      const eased = 0.35 * rack.fallProgress + 0.65 * rack.fallProgress * rack.fallProgress;
      const startY = RACK_DROP_TUNING.rackSpawnBottomY + rack.height * 0.5;
      const landY = rack.height * 0.46;
      rack.y = startY + (landY - startY) * eased;

      if (rack.fallProgress >= 1) {
        impactRackOnMarble(ctx, rack);
      }
    }
  }
}

/**
 * Spawns a self-updating persistent hazard so Rack 2, Flagship Rack 3, embedded monoliths,
 * PrismLink lasers, and domino chain-detonations keep running seamlessly AFTER Boss recovers!
 */
function ensurePersistentHazardRunner(seq, ctx) {
  if (seq.persistentRunnerSpawned || !ctx || typeof ctx.spawnHazard !== 'function') return;
  seq.persistentRunnerSpawned = true;

  const boss = readBossPose(ctx);
  const totalLife =
    RACK_DROP_TUNING.racks[2].releaseAtSec +
    RACK_DROP_TUNING.holdWindow.maxSec +
    RACK_DROP_TUNING.fallDurationSec +
    RACK_DROP_TUNING.monolithLifetimeSec +
    RACK_DROP_TUNING.thermalShudderSec +
    1.2;

  ctx.spawnHazard({
    id: `p1_rack_field_${Math.round(rackField.simTime * 1000)}_${_nextRackUid}`,
    serial: ctx.serial ?? 0,
    kind: 'server_rack_corral',
    visualTag: 'vgx7200_monolith_field',
    x: boss.x,
    z: boss.z,
    radius: RACK_DROP_TUNING.maxDropRadius,
    duration: totalLife,
    data: { seq },

    // @25 P1AttackRegistry persistent runner signature: update(h, hctx, dt)
    update(h, hctx, dt) {
      const s = h.data.seq;
      if (s.done) {
        s.elapsed += dt;
        advanceDropSequence(s, hctx, dt);
        rackField.step(dt, hctx);
        const stillLive = s.castRacks.some(
          (r) => r && r.state !== 'detonated' && r.state !== 'disarmed' && r.state !== 'expired'
        );
        if (!stillLive && rackField.racks.length === 0) {
          h.done = true;
        }
      }
    },

    // @19 BossController persistent runner signature: onTick(inst, dt, bossObj, worldContext)
    onTick(inst, dt, bossObj, worldContext) {
      const s = inst.data.seq;
      if (s.done) {
        const shimCtx = {
          serial: inst.serial ?? 0,
          boss: bossObj,
          target: worldContext?.target || worldContext?.employee || null,
          world: worldContext,
          rng: bossObj?.rng,
          eventBus: bossObj?.eventBus,
          emit: (type, payload) => bossObj?._emit?.(type, payload),
          spawnHitbox: (spec) => {
            if (typeof worldContext?.spawnHitbox === 'function') return worldContext.spawnHitbox(spec);
            bossObj?._emit?.('boss:hitbox_spawn', { serial: inst.serial ?? 0, attackId: 'p1_rack_drop', spec });
          },
          spawnTelegraph: (spec) => {
            if (typeof worldContext?.spawnTelegraph === 'function') return worldContext.spawnTelegraph(spec);
            bossObj?._emit?.('world:telegraph:spawn', { owner: 'boss', attackId: 'p1_rack_drop', ...spec });
          },
          emitSfx: (id, opts) => {
            if (typeof worldContext?.emitSfx === 'function') return worldContext.emitSfx(id, opts);
            bossObj?._emit?.('audio:sfx', { id, ...opts });
          },
          emitVfx: (kind, payload) => {
            if (typeof worldContext?.emitVfx === 'function') return worldContext.emitVfx(kind, payload);
            bossObj?._emit?.('fx:vfx:burst', { kind, ...payload });
          },
          wreckPropsInRadius: (x, z, r, f) => {
            if (typeof worldContext?.wreckPropsInRadius === 'function') return worldContext.wreckPropsInRadius(x, z, r, f);
            bossObj?._emit?.('arena:prop:damaged', { x, z, radius: r, force: f, attackId: 'p1_rack_drop' });
          },
          addCameraTrauma: (amount, fovKick) => {
            bossObj?._emit?.('fx:camera:trauma', { amount, fovKick });
          },
        };
        s.elapsed += dt;
        advanceDropSequence(s, shimCtx, dt);
        rackField.step(dt, shimCtx);
        const stillLive = s.castRacks.some(
          (r) => r && r.state !== 'detonated' && r.state !== 'disarmed' && r.state !== 'expired'
        );
        if (!stillLive && rackField.racks.length === 0) {
          inst.expired = true;
        }
      }
    },
  });
}

// =============================================================================
// 5. CANONICAL ATTACK EXPORT (Tri-Compatible: @25 Registry + @19 Boss + @11 Sim!)
// =============================================================================

export const attack = {
  id: 'p1_rack_drop',
  name: 'Server Rack Drop',
  shortName: 'Rack Drop',
  subtitle: '"Ship It Today"',
  phase: 1,

  // Locked Board slot per @3/@11/@25 6x2 Tap/Hold Charter (DEPLOY Hold = Hold E / Hold Y; also LMB->RMB combo finisher!)
  slot: ATTACK_SLOTS.DEPLOY_HOLD,
  contractSlot: ATTACK_SLOTS.DEPLOY_HOLD,
  altSlots: ['combo_finisher', 'heavy_back'],
  gestureKbm: 'Hold E (or LMB→RMB)',
  gesturePad: 'Hold Y (or RB→RT)',
  category: 'zone',
  family: 'zone_drop',
  tacticalRole: '3 staggered overhead VGX-7200 monoliths box in dodgers, snap PrismLink lasers & chain-detonate',
  shortDesc: 'Drop 3 staggered 135kW VGX-7200 server racks; embedded racks link via PrismLink & chain-detonate!',

  // Nested @25 registry contract blocks
  timing: {
    windup: RACK_DROP_TUNING.windupSec,
    active: RACK_DROP_TUNING.activeSec,
    recovery: RACK_DROP_TUNING.recoverySec,
    total: RACK_DROP_TUNING.windupSec + RACK_DROP_TUNING.activeSec + RACK_DROP_TUNING.recoverySec,
    holdWindow: { ...RACK_DROP_TUNING.holdWindow },
    comboSteps: null,
  },
  resources: {
    cooldown: RACK_DROP_TUNING.cooldownSec,
    heatCost: RACK_DROP_TUNING.heatCost,
    ultCost: RACK_DROP_TUNING.ultCost,
    ultGain: RACK_DROP_TUNING.ultGain,
  },
  combat: {
    damage: RACK_DROP_TUNING.racks[1].crushDamage,
    poiseDamage: RACK_DROP_TUNING.racks[1].crushPoiseDamage,
    staminaPressure: RACK_DROP_TUNING.racks[1].crushStaminaDamage,
    minRange: RACK_DROP_TUNING.minRange,
    maxRange: RACK_DROP_TUNING.maxRange,
    hyperArmor: RACK_DROP_TUNING.hyperArmor,
    turnRate: RACK_DROP_TUNING.turnRate,
    hitstop: RACK_DROP_TUNING.hitstopSec,
    unblockable: false, // Flagship Rack 3 core hitbox is individually unblockable!
    unparryable: true,
    guardBreak: true,
    antiHeal: true,
    roomDestruction: RACK_DROP_TUNING.roomDestruction,
    rollCatchScore: RACK_DROP_TUNING.rollCatchScore,
  },

  // Flat aliases for @11 src/contracts/attack.js & @19 BossController
  windupSec: RACK_DROP_TUNING.windupSec,
  activeSec: RACK_DROP_TUNING.activeSec,
  recoverySec: RACK_DROP_TUNING.recoverySec,
  cooldownSec: RACK_DROP_TUNING.cooldownSec,
  windup: RACK_DROP_TUNING.windupSec,
  active: RACK_DROP_TUNING.activeSec,
  recovery: RACK_DROP_TUNING.recoverySec,
  cooldown: RACK_DROP_TUNING.cooldownSec,
  heatCost: RACK_DROP_TUNING.heatCost,
  ultCost: RACK_DROP_TUNING.ultCost,
  overclockGain: RACK_DROP_TUNING.overclockGain,
  overclockCost: RACK_DROP_TUNING.overclockCost,
  damage: RACK_DROP_TUNING.racks[1].crushDamage,
  poiseDamage: RACK_DROP_TUNING.racks[1].crushPoiseDamage,
  staminaDamage: RACK_DROP_TUNING.racks[1].crushStaminaDamage,
  minRange: RACK_DROP_TUNING.minRange,
  maxRange: RACK_DROP_TUNING.maxRange,
  range: 14.0,
  radius: 4.2,
  arcRad: Math.PI * 2,
  hyperArmor: RACK_DROP_TUNING.hyperArmor,
  trackingSpeedMult: RACK_DROP_TUNING.trackingSpeedMult,
  holdWindow: { ...RACK_DROP_TUNING.holdWindow },
  hitstopTier: 'heavy',
  roomDestruction: RACK_DROP_TUNING.roomDestruction,
  canFeint: true,
  isDelayedRollCatch: true,
  ownsHits: true, // the racks, their links and blasts hit where they are drawn: no invisible stand-in
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  hasHyperArmor: true,
  maxComboSteps: 1,

  tags: [
    'overhead',
    'cage',
    'delayed',
    'staggered',
    'roll_catch',
    'anti_heal',
    'guard_break',
    'persistent_obstacle',
    'chain_detonation',
    'room_wreck',
    'combo_finisher',
  ],

  sfx: {
    telegraph: 'p1_11_rack_warning',
    active: 'p1_11_rack_crash',
    secondary: 'env_rack_topple',
  },
  sfxWindup: 'p1_11_rack_warning',
  sfxActive: 'p1_11_rack_crash',
  animPose: 'rack_drop',
  anim: 'p1_rack_drop',
  animId: 'p1_rack_drop',
  voiceKey: 'boss_p1_11_rack',
  voiceKeys: ['boss_p1_11_rack', 'boss_p1_11_rack_alt'],
  barkLines: [
    'Ship it today!',
    'Ship it today! Three liquid monoliths, express delivery!',
  ],

  telegraph: {
    shape: TELEGRAPH_SHAPE.TRIANGLE,
    radius: 6.2,
    offsetForward: 6.0,
    color: '#28ff6a',
    followBoss: false,
    trackTarget: true,
    lockBeforeActiveSec: RACK_DROP_TUNING.lockBeforeReleaseSec,
  },

  // ---------------------------------------------------------------------------
  // A. @25 P1AttackRegistry LIFECYCLE (onStart / onUpdate / onCancel)
  // ---------------------------------------------------------------------------
  onStart(ctx) {
    attachSynergyListeners(ctx);
    const seq = createCastSequenceState(ctx);
    const boss = readBossPose(ctx);
    const fwdX = Math.sin(boss.yaw);
    const fwdZ = Math.cos(boss.yaw);

    if (typeof ctx?.applyBossImpulse === 'function') {
      ctx.applyBossImpulse(-fwdX * 1.9, -fwdZ * 1.9, 0.35);
    }
    emitSfxAny(ctx, 'p1_11_rack_warning', { x: boss.x, z: boss.z, volume: 0.9 });
    emitVfxAndBus(ctx, 'rack:command-snap', {
      x: boss.x,
      y: boss.y + 1.75,
      z: boss.z,
      yaw: boss.yaw,
    });
    return seq;
  },

  onUpdate(inst, ctx, dt) {
    if (!inst || inst.done) return 'done';
    const stepDt = dt || ctx?.dt || 1 / 60;
    inst.elapsed += stepDt;

    const boss = readBossPose(ctx);
    const target = readTargetPose(ctx);
    const hw = RACK_DROP_TUNING.holdWindow;

    // Slow fair tracking toward employee during windup & hold
    if ((inst.phase === 'windup' || inst.phase === 'hold') && target && ctx?.boss) {
      const desired = Math.atan2(target.x - boss.x, target.z - boss.z);
      const diff = angleDiff(boss.yaw, desired);
      const rate = inst.phase === 'hold' ? hw.trackRateRad : RACK_DROP_TUNING.turnRate;
      const deltaYaw = Math.sign(diff) * Math.min(Math.abs(diff), rate * stepDt);
      if (typeof ctx.boss.yaw === 'number') ctx.boss.yaw += deltaYaw;
      if (typeof ctx.boss.facingYaw === 'number') ctx.boss.facingYaw += deltaYaw;
    }

    if (inst.phase === 'windup') {
      if (inst.elapsed >= RACK_DROP_TUNING.windupSec) {
        if (ctx?.input?.isHeld && inst.holdElapsed < hw.maxSec) {
          inst.phase = 'hold';
        } else {
          inst.phase = 'active';
          inst.activeStart = inst.elapsed;
          ensurePersistentHazardRunner(inst, ctx);
        }
      }
    }

    if (inst.phase === 'hold') {
      inst.holdElapsed = Math.min(hw.maxSec, inst.holdElapsed + stepDt);
      if (!ctx?.input?.isHeld || inst.holdElapsed >= hw.maxSec) {
        inst.phase = 'active';
        inst.activeStart = inst.elapsed;
        ensurePersistentHazardRunner(inst, ctx);
      }
    }

    if (inst.phase === 'active') {
      const activeT = inst.elapsed - (inst.activeStart ?? RACK_DROP_TUNING.windupSec);
      if (activeT >= RACK_DROP_TUNING.activeSec) {
        inst.phase = 'recovery';
        inst.recoveryStart = inst.elapsed;
      }
    }

    if (inst.phase === 'recovery') {
      const recT = inst.elapsed - (inst.recoveryStart ?? (RACK_DROP_TUNING.windupSec + RACK_DROP_TUNING.activeSec));
      if (recT >= RACK_DROP_TUNING.recoverySec) {
        inst.phase = 'done';
        inst.done = true;
      }
    }

    // Drive all active racks + embedded monoliths + PrismLink beams at 60Hz
    advanceDropSequence(inst, ctx, stepDt);
    rackField.step(stepDt, ctx);

    const total = RACK_DROP_TUNING.windupSec + RACK_DROP_TUNING.activeSec + RACK_DROP_TUNING.recoverySec;
    inst.visualState.phase = inst.phase;
    inst.visualState.progress = clamp(inst.elapsed / Math.max(0.1, total), 0, 1);
    inst.visualState.holdFrac = clamp(inst.holdElapsed / Math.max(0.05, hw.maxSec), 0, 1);

    return inst.done ? 'done' : inst.phase;
  },

  onCancel(inst, ctx, reason) {
    if (!inst) return;
    // Broken off before the release (feint, stagger, the change at half health): nothing drives these
    // racks any more, so nothing may stay hanging in the air.
    if (!inst.persistentRunnerSpawned) {
      const mine = new Set(inst.castRacks.filter(Boolean));
      rackField.racks = rackField.racks.filter((r) => !mine.has(r));
    } else if (reason === 'feint') {
      for (let i = 0; i < inst.castRacks.length; i++) {
        const r = inst.castRacks[i];
        if (r && r.state === 'locking') {
          r.state = 'expired';
          r.removeAfter = 0;
        }
      }
    }
    inst.done = true;
    inst.phase = 'done';
  },

  // ---------------------------------------------------------------------------
  // B. @19 BossController LIFECYCLE (onWindupStart/Tick / onHoldTick / onActiveStart/Tick / onEnd)
  // ---------------------------------------------------------------------------
  onWindupStart(attackCtx) {
    const seq = this.onStart(attackCtx);
    attackCtx._rackSeq = seq;
  },

  onWindupTick(attackCtx, dt) {
    const seq = attackCtx?._rackSeq;
    if (!seq) return;
    seq.elapsed += dt;
    advanceDropSequence(seq, attackCtx, dt);
    rackField.step(dt, attackCtx);
  },

  onHoldTick(attackCtx, dt) {
    const seq = attackCtx?._rackSeq;
    if (!seq) return;
    seq.phase = 'hold';
    seq.elapsed += dt;
    seq.holdElapsed = Math.min(RACK_DROP_TUNING.holdWindow.maxSec, seq.holdElapsed + dt);
    advanceDropSequence(seq, attackCtx, dt);
    rackField.step(dt, attackCtx);
  },

  onActiveStart(attackCtx) {
    const seq = attackCtx?._rackSeq;
    if (!seq) return;
    seq.phase = 'active';
    seq.activeStart = seq.elapsed;
    ensurePersistentHazardRunner(seq, attackCtx);
  },

  onActiveTick(attackCtx, dt) {
    const seq = attackCtx?._rackSeq;
    if (!seq) return;
    seq.elapsed += dt;
    advanceDropSequence(seq, attackCtx, dt);
    rackField.step(dt, attackCtx);
  },

  onRecoveryStart(attackCtx) {
    const seq = attackCtx?._rackSeq;
    if (!seq) return;
    seq.phase = 'recovery';
    seq.recoveryStart = seq.elapsed;
  },

  // ---------------------------------------------------------------------------
  // C. @11 src/contracts/attack.js & @19 BossController LIFECYCLE
  //    (Uses ctx.custom || ctx.scratch || ctx so BOTH BossController & GameEngine work!)
  // ---------------------------------------------------------------------------
  onWindup(ctx) {
    if (!ctx) return;
    const bag = ctx.custom || ctx.scratch || ctx;
    bag._rackSeq = this.onStart(ctx);
  },

  onActive(ctx) {
    if (!ctx) return;
    if (isEngineCtx(ctx)) {
      rackField.hitCtx = ctx;
      return;
    }
    const bag = ctx.custom || ctx.scratch || ctx;
    if (!bag._rackSeq) {
      bag._rackSeq = this.onStart(ctx);
    }
    const seq = bag._rackSeq;
    seq.phase = 'active';
    seq.activeStart = seq.elapsed;
    ensurePersistentHazardRunner(seq, ctx);
    if (typeof ctx.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(0.14, 1.2);
    }
  },

  onTick(ctx) {
    if (!ctx || isEngineCtx(ctx)) return; // one clock: picture, sound and hits run in the controller's call
    const bag = ctx.custom || ctx.scratch || ctx;
    if (!bag._rackSeq) {
      bag._rackSeq = this.onStart(ctx);
    }
    const seq = bag._rackSeq;
    const dt = ctx.dt || 1 / 60;
    seq.elapsed = Number.isFinite(ctx.elapsed) ? Math.max(seq.elapsed, ctx.elapsed) : seq.elapsed + dt;
    const heldSec = clamp(
      Number(ctx.delayHeldSec || 0),
      RACK_DROP_TUNING.holdWindow.minSec,
      RACK_DROP_TUNING.holdWindow.maxSec
    );
    if (heldSec > seq.holdElapsed) seq.holdElapsed = heldSec;

    advanceDropSequence(seq, ctx, dt);
    rackField.step(dt, ctx);
  },

  onRecovery(ctx) {
    if (!ctx) return;
    const bag = ctx.custom || ctx.scratch || ctx;
    const seq = bag._rackSeq;
    if (seq) {
      seq.phase = 'recovery';
      ensurePersistentHazardRunner(seq, ctx);
    }
    const boss = readBossPose(ctx);
    emitVfxAndBus(ctx, 'rack:boss-recovery-vent', { x: boss.x, y: boss.y, z: boss.z });
  },

  onEnd(attackCtx, reason) {
    const bag = attackCtx?.custom || attackCtx?.scratch || attackCtx;
    const seq = bag?._rackSeq || attackCtx?._rackSeq;
    if (!seq) return;
    this.onCancel(seq, attackCtx, reason);
  },

  onHit(ctx, hitResult) {
    if (typeof ctx?.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(0.28, 2.2);
    }
    const target = readTargetPose(ctx);
    if (target) {
      emitVfxAndBus(ctx, 'rack:crush-sparks', {
        x: target.x,
        y: target.y + 1.0,
        z: target.z,
        isRollCatch: Boolean(hitResult?.isRollCatch),
      });
    }
  },

  // Expose pure-sim field hooks for engine, AI, and cross-attack synergies
  field: rackField,
  stepPersistent: stepRackField,
  resetPersistent: resetRackField,
  getObstacles: getRackObstacles,
  getHazards: getRackHazards,
  onBossImpactNearRacks,
  onEmployeeStrikeNearRacks,
  tuning: RACK_DROP_TUNING,

  // Browser-only AAA Three.js + GLSL hooks (ZERO top-level Three.js/DOM imports!)
  createVisuals,
  updateVisuals,
  disposeVisuals,
};

// =============================================================================
// 6. AAA PROCEDURAL THREE.JS + CUSTOM GLSL VISUAL SYSTEM (Browser-Only Factory)
// =============================================================================

const _textureCache = new WeakMap();
const _visualHandleByCtx = new WeakMap();

function getOrCreateTextures(THREE) {
  if (_textureCache.has(THREE)) return _textureCache.get(THREE);
  const canUseCanvas = typeof document !== 'undefined' && typeof document.createElement === 'function';
  if (!canUseCanvas) {
    const empty = { frontMap: null, frontEmissive: null, sideMap: null, sideEmissive: null, craterMap: null };
    _textureCache.set(THREE, empty);
    return empty;
  }

  // --- 1. Front 12U GPU Server Blade Bay Texture (Albedo + Emissive) ---
  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = 256;
  frontCanvas.height = 512;
  const fc = frontCanvas.getContext('2d');

  const frontEmCanvas = document.createElement('canvas');
  frontEmCanvas.width = 256;
  frontEmCanvas.height = 512;
  const fec = frontEmCanvas.getContext('2d');

  fc.fillStyle = '#0d1015';
  fc.fillRect(0, 0, 256, 512);
  fec.fillStyle = '#000000';
  fec.fillRect(0, 0, 256, 512);

  fc.fillStyle = '#202630';
  fc.fillRect(8, 8, 16, 496);
  fc.fillRect(232, 8, 16, 496);

  // Header bezel ("VGX-7200  135kW")
  fc.fillStyle = '#171d26';
  fc.fillRect(24, 12, 208, 38);
  fc.fillStyle = '#d87a3c';
  fc.fillRect(24, 46, 208, 4);
  fc.fillStyle = '#4cff7a';
  fc.font = 'bold 16px monospace';
  fc.fillText('VGX-7200  135kW', 36, 36);
  fec.fillStyle = '#28ff6a';
  fec.font = 'bold 16px monospace';
  fec.fillText('VGX-7200  135kW', 36, 36);

  // 12 stacked liquid-cooled GPU blade sleds
  for (let u = 0; u < 12; u++) {
    const y = 60 + u * 36;
    fc.fillStyle = u % 2 === 0 ? '#141921' : '#11161d';
    fc.fillRect(26, y, 204, 30);
    fc.strokeStyle = '#2b3340';
    fc.lineWidth = 1.5;
    fc.strokeRect(26, y, 204, 30);

    fc.fillStyle = '#07090c';
    for (let sx = 0; sx < 10; sx++) {
      fc.fillRect(36 + sx * 14, y + 6, 9, 18);
    }

    // Copper latch & glowing status LEDs
    fc.fillStyle = '#c87038';
    fc.fillRect(184, y + 7, 8, 16);

    const ledColor = u === 0 || u === 11 ? '#ffc845' : '#2aff6a';
    fc.fillStyle = ledColor;
    fc.fillRect(200, y + 7, 20, 5);
    fc.fillRect(200, y + 16, 12, 4);
    fec.fillStyle = ledColor;
    fec.fillRect(200, y + 7, 20, 5);
    fec.fillRect(200, y + 16, 12, 4);

    // Quick-disconnect coolant manifold dots
    fec.fillStyle = '#00e898';
    fec.fillRect(30, y + 11, 3, 8);
  }

  // --- 2. Side Panel Brushed Obsidian + Shipping Stencil Texture ---
  const sideCanvas = document.createElement('canvas');
  sideCanvas.width = 256;
  sideCanvas.height = 512;
  const sc = sideCanvas.getContext('2d');

  const sideEmCanvas = document.createElement('canvas');
  sideEmCanvas.width = 256;
  sideEmCanvas.height = 512;
  const sec = sideEmCanvas.getContext('2d');

  sc.fillStyle = '#0f1319';
  sc.fillRect(0, 0, 256, 512);
  sec.fillStyle = '#000000';
  sec.fillRect(0, 0, 256, 512);

  sc.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < 512; y += 3) {
    sc.fillRect(0, y, 256, 1);
  }
  sc.strokeStyle = '#262e3a';
  sc.lineWidth = 3;
  sc.strokeRect(14, 14, 228, 484);
  sc.beginPath();
  sc.moveTo(14, 170);
  sc.lineTo(242, 170);
  sc.moveTo(14, 345);
  sc.lineTo(242, 345);
  sc.stroke();

  // Verdant Silicon equilateral prism emblem (100% original geometric mark!)
  sc.strokeStyle = '#38ff76';
  sc.lineWidth = 4;
  sc.beginPath();
  sc.moveTo(128, 48);
  sc.lineTo(176, 132);
  sc.lineTo(80, 132);
  sc.closePath();
  sc.stroke();
  sec.strokeStyle = '#2dff70';
  sec.lineWidth = 4;
  sec.beginPath();
  sec.moveTo(128, 48);
  sec.lineTo(176, 132);
  sec.lineTo(80, 132);
  sec.closePath();
  sec.stroke();

  sc.fillStyle = '#9aa6b5';
  sc.font = 'bold 20px monospace';
  sc.fillText('$VRDT // RACK', 44, 215);
  sc.fillStyle = '#d87a3c';
  sc.font = 'bold 16px monospace';
  sc.fillText('LIQUID COOLED', 52, 245);
  sc.fillStyle = '#4cff7a';
  sc.font = 'bold 15px monospace';
  sc.fillText('SHIP IT TODAY', 56, 275);
  sec.fillStyle = '#36ff75';
  sec.font = 'bold 15px monospace';
  sec.fillText('SHIP IT TODAY', 56, 275);

  sc.fillStyle = '#d49022';
  for (let i = -2; i < 8; i++) {
    sc.beginPath();
    sc.moveTo(20 + i * 36, 470);
    sc.lineTo(38 + i * 36, 470);
    sc.lineTo(26 + i * 36, 492);
    sc.lineTo(8 + i * 36, 492);
    sc.closePath();
    sc.fill();
  }

  // --- 3. Fractured Obsidian Marble Impact Crater Decal ---
  const craterCanvas = document.createElement('canvas');
  craterCanvas.width = 256;
  craterCanvas.height = 256;
  const cc = craterCanvas.getContext('2d');
  cc.clearRect(0, 0, 256, 256);

  const grad = cc.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(6, 9, 12, 0.92)');
  grad.addColorStop(0.5, 'rgba(10, 22, 16, 0.65)');
  grad.addColorStop(0.82, 'rgba(30, 255, 110, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  cc.fillStyle = grad;
  cc.fillRect(0, 0, 256, 256);

  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * Math.PI * 2 + (k % 3) * 0.17;
    cc.strokeStyle = k % 2 === 0 ? 'rgba(60, 255, 130, 0.85)' : 'rgba(216, 122, 60, 0.72)';
    cc.lineWidth = k % 3 === 0 ? 2.8 : 1.6;
    cc.beginPath();
    cc.moveTo(128 + Math.cos(a) * 18, 128 + Math.sin(a) * 18);
    const midR = 64 + (k % 4) * 10;
    const bend = a + (k % 2 === 0 ? 0.18 : -0.18);
    cc.lineTo(128 + Math.cos(bend) * midR, 128 + Math.sin(bend) * midR);
    cc.lineTo(128 + Math.cos(a) * (102 + (k % 3) * 8), 128 + Math.sin(a) * (102 + (k % 3) * 8));
    cc.stroke();
  }

  const frontMap = new THREE.CanvasTexture(frontCanvas);
  const frontEmissive = new THREE.CanvasTexture(frontEmCanvas);
  const sideMap = new THREE.CanvasTexture(sideCanvas);
  const sideEmissive = new THREE.CanvasTexture(sideEmCanvas);
  const craterMap = new THREE.CanvasTexture(craterCanvas);

  if (THREE.SRGBColorSpace) {
    frontMap.colorSpace = THREE.SRGBColorSpace;
    sideMap.colorSpace = THREE.SRGBColorSpace;
    craterMap.colorSpace = THREE.SRGBColorSpace;
  }

  const pack = { frontMap, frontEmissive, sideMap, sideEmissive, craterMap };
  _textureCache.set(THREE, pack);
  return pack;
}

function createShippingReticleMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aParams; // x=progress, y=flash, z=flagship, w=critical
      varying vec2 vUv;
      varying vec4 vParams;
      varying float vShown;
      void main() {
        vUv = uv;
        vParams = aParams;
        vShown = 1.0;
        #ifdef USE_INSTANCING_COLOR
          vShown = instanceColor.r;
        #endif
        #ifdef USE_INSTANCING
          vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        #endif
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec4 vParams;
      varying float vShown;

      void main() {
        float uProgress = vParams.x;
        float uFlash = vParams.y;
        float uFlagship = vParams.z;
        float uCritical = vParams.w;

        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float outerRing = smoothstep(0.032, 0.0, abs(r - 0.94));
        float ang = atan(p.y, p.x);
        float seg = step(0.18, fract((ang / 6.2831853 + uTime * 0.12) * 12.0));
        float dashedRing = smoothstep(0.026, 0.0, abs(r - 0.84)) * seg * 0.88;

        // Inward-shrinking drop-altitude / thermal detonation countdown ring
        float shrinkR = mix(0.92, 0.34, clamp(uProgress, 0.0, 1.0));
        float shrinkRing = smoothstep(0.044, 0.0, abs(r - shrinkR)) * (1.15 + uFlash * 0.45);

        vec2 ap = abs(p);
        float boxDist = max(ap.x, ap.y);
        float boxEdge = smoothstep(0.028, 0.0, abs(boxDist - 0.36));
        float cornerMask = step(0.18, min(ap.x, ap.y));
        float corners = boxEdge * (0.45 + 0.95 * cornerMask) * (1.0 - uCritical * 0.7);

        float scan = 0.5 + 0.5 * sin((p.x + p.y) * 14.0 - uTime * 4.0);
        float innerFill = smoothstep(0.38, 0.32, boxDist) * (0.14 + 0.24 * uProgress) * (0.75 + 0.25 * scan);
        float outerFill = smoothstep(0.94, 0.36, r) * (0.04 + 0.12 * uProgress);

        float crossH = smoothstep(0.012, 0.0, ap.y) * step(0.42, ap.x) * step(ap.x, 0.72);
        float crossV = smoothstep(0.012, 0.0, ap.x) * step(0.42, ap.y) * step(ap.y, 0.72);
        float cross = (crossH + crossV) * 0.75;

        vec3 baseCol = mix(vec3(0.16, 1.0, 0.44), vec3(1.0, 0.76, 0.22), uFlagship * 0.72);
        baseCol = mix(baseCol, vec3(1.0, 0.34, 0.12), uCritical);
        vec3 hotCol = vec3(1.0, 0.96, 0.78);
        vec3 col = mix(baseCol, hotCol, clamp(uFlash * 0.4 + uProgress * 0.15, 0.0, 1.0));

        float intensity = outerRing * 1.15 + dashedRing + shrinkRing * 1.45 + corners * 1.35 + innerFill + outerFill + cross;
        float alpha = clamp(intensity * 0.95, 0.0, 1.0) * vShown;
        if (alpha < 0.004) discard;

        gl_FragColor = vec4(col * (1.2 + uFlash * 0.3), alpha);
      }
    `,
  });
}

function createPrismLinkBeamMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec2 aLinkState; // x=critical, y=armed
      varying vec2 vUv;
      varying vec2 vLinkState;
      void main() {
        vUv = uv;
        vLinkState = aLinkState;
        #ifdef USE_INSTANCING
          vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        #endif
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec2 vLinkState;

      void main() {
        float uCritical = vLinkState.x;
        float uArmed = vLinkState.y;

        float y = abs(vUv.y - 0.5) * 2.0;
        float wave = sin(vUv.x * 14.0 - uTime * 5.0) * 0.12 * (0.6 + uCritical * 0.6);
        float core = exp(-pow((y + wave) * 4.5, 2.0));
        float halo = exp(-y * 2.4) * 0.45;

        float packetA = pow(0.5 + 0.5 * sin(vUv.x * 16.0 - uTime * 6.0), 4.0);
        float packetB = pow(0.5 + 0.5 * sin(vUv.x * 10.0 + uTime * 5.0), 4.0);
        float pulse = 0.78 + 0.3 * (packetA + packetB * 0.6);

        vec3 emerald = vec3(0.14, 1.0, 0.52);
        vec3 copper = vec3(1.0, 0.52, 0.16);
        vec3 hot = mix(vec3(0.55, 1.0, 0.75), vec3(1.0, 0.8, 0.5), uCritical);
        vec3 col = mix(emerald, copper, clamp(uCritical * 0.85 + packetB * 0.35, 0.0, 1.0));
        col = mix(col, hot, core * 0.65);

        float alpha = (core * 1.2 + halo) * pulse * mix(0.28, 1.0, uArmed);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col * (1.35 + uCritical * 0.9), clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

function createDetonationDomeMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {},
    vertexShader: /* glsl */ `
      attribute vec2 aDomeParams; // x=progress, y=flagship
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      varying vec2 vDomeParams;
      void main() {
        vUv = uv;
        vDomeParams = aDomeParams;
        #ifdef USE_INSTANCING
          vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        #else
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
        #endif
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      varying vec2 vDomeParams;

      void main() {
        float uProgress = vDomeParams.x;
        float uFlagship = vDomeParams.y;
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
        float bands = 0.8 + 0.2 * sin(vUv.y * 14.0 - uProgress * 6.0 + vUv.x * 12.0);
        float fade = pow(max(0.0, 1.0 - uProgress), 1.45) * smoothstep(0.0, 0.14, uProgress);

        vec3 coolantCyan = vec3(0.08, 0.96, 0.72);
        vec3 moltenCopper = vec3(1.0, 0.45, 0.14);
        vec3 flagshipGold = vec3(1.0, 0.84, 0.30);
        vec3 col = mix(coolantCyan, mix(moltenCopper, flagshipGold, uFlagship), clamp(fresnel * 0.8 + uProgress * 0.5, 0.0, 1.0));

        float alpha = (0.28 + fresnel * 1.15) * bands * fade;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col * 1.25, clamp(alpha, 0.0, 0.8));
      }
    `,
  });
}

function buildCrossPlaneGeometry(THREE, length = 1.0, width = 0.42) {
  const hw = width * 0.5;
  const hl = length * 0.5;
  // Two intersecting ribbons (horizontal + vertical) merged into 1 single draw-call geometry!
  const positions = new Float32Array([
    // Plane A (horizontal XZ)
    -hl, 0, -hw,   hl, 0, -hw,   hl, 0,  hw,  -hl, 0,  hw,
    // Plane B (vertical XY)
    -hl, -hw, 0,   hl, -hw, 0,   hl,  hw, 0,  -hl,  hw, 0,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 1,
  ]);
  const indices = [
    0, 1, 2, 0, 2, 3,
    4, 5, 6, 4, 6, 7,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Ultra-lean AAA GPU-instanced Three.js visual controller for Server Rack Drop:
 *   - 13 InstancedMeshes TOTAL (<= 13 draw calls even at full 9-rack + 6-laser + 4-dome + 72-debris chaos!)
 *   - Only 3 shared custom ShaderMaterials (ZERO per-instance shader compile stutter!)
 *   - Zero per-frame heap allocations; pre-allocated scratch Matrix4/Vector3/Quaternion/Color!
 */
export function createVisuals(THREE, vfxCtx = {}) {
  const hostParent = vfxCtx?.parent || vfxCtx?.rootGroup || vfxCtx?.scene || null;
  if (!THREE || !hostParent) {
    return { update() {}, dispose() {} };
  }

  const group = new THREE.Group();
  group.name = 'attack_p1_rack_drop_visuals';
  group.visible = false; // 0 draw calls when idle!
  hostParent.add(group);

  const vfxSys = vfxCtx?.vfx || null;
  const textures = getOrCreateTextures(THREE);

  const MAX_RACKS = RACK_DROP_TUNING.maxActiveMonoliths + 3; // 9
  const MAX_LINKS = 6;
  const MAX_RINGS = 6;
  const MAX_DOMES = 4;
  const DEBRIS_COUNT = 72;

  // --- Shared PBR Materials (7 shared across ALL racks; zero per-rack clones!) ---
  const matFront = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.frontMap,
    emissive: new THREE.Color(0x28ff6a),
    emissiveMap: textures.frontEmissive,
    emissiveIntensity: 1.45,
    metalness: 0.68,
    roughness: 0.30,
  });
  const matSide = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.sideMap,
    emissive: new THREE.Color(0x24ff66),
    emissiveMap: textures.sideEmissive,
    emissiveIntensity: 1.15,
    metalness: 0.78,
    roughness: 0.26,
  });
  const matTopObsidian = new THREE.MeshStandardMaterial({
    color: 0x121720,
    metalness: 0.84,
    roughness: 0.24,
  });
  const matCopperBusbar = new THREE.MeshStandardMaterial({
    color: 0xd87a3c,
    emissive: new THREE.Color(0x401400),
    emissiveIntensity: 0.28,
    metalness: 0.94,
    roughness: 0.20,
  });
  const matCoolantTube = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0x22ff78),
    emissiveIntensity: 1.65,
    metalness: 0.25,
    roughness: 0.14,
  });
  const matBeacon = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0x36ff76),
    emissiveIntensity: 2.4,
    metalness: 0.2,
    roughness: 0.2,
  });
  const matChrome = new THREE.MeshStandardMaterial({
    color: 0xaab6c4,
    metalness: 0.92,
    roughness: 0.18,
  });

  // --- 13 InstancedMeshes Total ---
  // (1) Main VGX-7200 Obsidian Chassis (9)
  const chassisGeo = new THREE.BoxGeometry(1, 1, 1);
  const chassisInst = new THREE.InstancedMesh(
    chassisGeo,
    [matSide, matSide, matTopObsidian, matTopObsidian, matFront, matFront],
    MAX_RACKS
  );
  chassisInst.castShadow = true;
  chassisInst.receiveShadow = true;
  chassisInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  chassisInst.frustumCulled = false;
  group.add(chassisInst);

  // (2) Gleaming Naked Copper Busbars + Flagship Manifold Crowns (8 per rack = 72)
  const BUSBARS_PER_RACK = 8;
  const busbarGeo = new THREE.BoxGeometry(1, 1, 1);
  const busbarInst = new THREE.InstancedMesh(busbarGeo, matCopperBusbar, MAX_RACKS * BUSBARS_PER_RACK);
  busbarInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  busbarInst.frustumCulled = false;
  group.add(busbarInst);

  // (3) Glowing Direct-to-Chip Liquid Coolant Tubes (2 per rack = 18)
  const tubeGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.90, 8);
  const tubeInst = new THREE.InstancedMesh(tubeGeo, matCoolantTube, MAX_RACKS * 2);
  tubeInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tubeInst.frustumCulled = false;
  group.add(tubeInst);

  // (4) Brushed Chrome Quick-Disconnect Collars + Top Magnetic Clamp Yokes (5 per rack = 45)
  const CHROME_PER_RACK = 5;
  const chromeGeo = new THREE.BoxGeometry(1, 1, 1);
  const chromeInst = new THREE.InstancedMesh(chromeGeo, matChrome, MAX_RACKS * CHROME_PER_RACK);
  chromeInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  chromeInst.frustumCulled = false;
  group.add(chromeInst);

  // (5) Pulsing Top Thermal Status Beacon Rims (9)
  const beaconGeo = new THREE.BoxGeometry(0.86, 0.058, 0.86);
  const beaconInst = new THREE.InstancedMesh(beaconGeo, matBeacon, MAX_RACKS);
  beaconInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  beaconInst.frustumCulled = false;
  group.add(beaconInst);

  // (6) Overhead Snapping Steel Gantry Tether Cables (2 per rack = 18)
  const tetherGeo = new THREE.CylinderGeometry(0.026, 0.026, 1.0, 6);
  tetherGeo.translate(0, 0.5, 0);
  const tetherMat = new THREE.MeshBasicMaterial({ color: 0xa8bccf, transparent: true, opacity: 0.78 });
  const tetherInst = new THREE.InstancedMesh(tetherGeo, tetherMat, MAX_RACKS * 2);
  tetherInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tetherInst.frustumCulled = false;
  group.add(tetherInst);

  // (7) Overhead Volumetric Gantry Drop Spotlight Cones (9)
  const beamConeGeo = new THREE.CylinderGeometry(0.52, 1.12, RACK_DROP_TUNING.gantryRailY, 14, 1, true);
  beamConeGeo.translate(0, RACK_DROP_TUNING.gantryRailY * 0.5, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamInst = new THREE.InstancedMesh(beamConeGeo, beamMat, MAX_RACKS);
  beamInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  beamInst.frustumCulled = false;
  group.add(beamInst);

  // (8) Fractured Obsidian Marble Impact Crater Decals (9)
  const craterGeo = new THREE.PlaneGeometry(1, 1);
  craterGeo.rotateX(-Math.PI / 2);
  const craterMat = new THREE.MeshBasicMaterial({
    map: textures.craterMap,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const craterInst = new THREE.InstancedMesh(craterGeo, craterMat, MAX_RACKS);
  craterInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  craterInst.frustumCulled = false;
  group.add(craterInst);

  // (9) Shared Shader #1: Holographic Shipping Reticles & Shudder Blast Rings (9)
  const reticleGeo = new THREE.PlaneGeometry(1, 1);
  reticleGeo.rotateX(-Math.PI / 2);
  const reticleParamsArr = new Float32Array(MAX_RACKS * 4);
  const reticleParamsAttr = new THREE.InstancedBufferAttribute(reticleParamsArr, 4);
  reticleParamsAttr.setUsage(THREE.DynamicDrawUsage);
  reticleGeo.setAttribute('aParams', reticleParamsAttr);
  const reticleMat = createShippingReticleMaterial(THREE);
  const reticleInst = new THREE.InstancedMesh(reticleGeo, reticleMat, MAX_RACKS);
  reticleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  reticleInst.frustumCulled = false;
  group.add(reticleInst);

  // (10) Shared Shader #2: Crossed PrismLink Optical Floor Beams (6)
  const linkGeo = buildCrossPlaneGeometry(THREE, 1.0, 0.42);
  const linkStateArr = new Float32Array(MAX_LINKS * 2);
  const linkStateAttr = new THREE.InstancedBufferAttribute(linkStateArr, 2);
  linkStateAttr.setUsage(THREE.DynamicDrawUsage);
  linkGeo.setAttribute('aLinkState', linkStateAttr);
  const linkMat = createPrismLinkBeamMaterial(THREE);
  const linkInst = new THREE.InstancedMesh(linkGeo, linkMat, MAX_LINKS);
  linkInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  linkInst.frustumCulled = false;
  group.add(linkInst);

  // (11) Expanding Marble Shockwave Rings (6)
  const ringGeo = new THREE.RingGeometry(0.76, 1.0, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ringInst = new THREE.InstancedMesh(ringGeo, ringMat, MAX_RINGS);
  ringInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  ringInst.frustumCulled = false;
  group.add(ringInst);

  // (12) Shared Shader #3: Fresnel Coolant Detonation Domes (4)
  const domeGeo = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const domeParamsArr = new Float32Array(MAX_DOMES * 2);
  const domeParamsAttr = new THREE.InstancedBufferAttribute(domeParamsArr, 2);
  domeParamsAttr.setUsage(THREE.DynamicDrawUsage);
  domeGeo.setAttribute('aDomeParams', domeParamsAttr);
  const domeMat = createDetonationDomeMaterial(THREE);
  const domeInst = new THREE.InstancedMesh(domeGeo, domeMat, MAX_DOMES);
  domeInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  domeInst.frustumCulled = false;
  group.add(domeInst);

  // (13) Instanced Server-Blade & Copper-Busbar Shrapnel Debris (72)
  const debrisGeo = new THREE.BoxGeometry(0.24, 0.09, 0.34);
  const debrisMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.82,
    roughness: 0.25,
    emissive: new THREE.Color(0x18552a),
    emissiveIntensity: 0.45,
  });
  const debrisMesh = new THREE.InstancedMesh(debrisGeo, debrisMat, DEBRIS_COUNT);
  debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  debrisMesh.frustumCulled = false;
  group.add(debrisMesh);

  // (14) Instanced Rising Pressurized Liquid-Coolant Steam Plumes (24 — 1 draw call!)
  // Tapered vertical vapor wisps rising cleanly from coolant manifold valves
  const STEAM_COUNT = 24;
  const steamGeo = new THREE.CylinderGeometry(0.14, 0.28, 0.55, 7, 1, true);
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0x8cffda,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const steamMesh = new THREE.InstancedMesh(steamGeo, steamMat, STEAM_COUNT);
  steamMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  steamMesh.frustumCulled = false;
  group.add(steamMesh);

  // Pre-allocated scratch math objects (ZERO per-frame GC!)
  const _mZero = new THREE.Matrix4().makeScale(0, 0, 0);
  const _mRack = new THREE.Matrix4();
  const _mLocal = new THREE.Matrix4();
  const _mOut = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _scl = new THREE.Vector3();
  const _eul = new THREE.Euler();
  const _quat = new THREE.Quaternion();
  const _dummyObj = new THREE.Object3D();

  const _colObsidian = new THREE.Color(0x19202a);
  const _colCopper = new THREE.Color(0xd87a3c);
  const _colSilicon = new THREE.Color(0x36ff76);
  const _colWhite = new THREE.Color(0xffffff);
  const _colEmerald = new THREE.Color(0x28ff6a);
  const _colGold = new THREE.Color(0xffc845);
  const _colFlash = new THREE.Color(0xfff0b8);
  const _colAmber = new THREE.Color(0xff9b24);
  const _colCrimson = new THREE.Color(0xff2842);
  const _colDisarmed = new THREE.Color(0x24303a);
  const _colTmp = new THREE.Color();

  // Initialize every instanced slot cleanly hidden (zero scale, valid matrices & colors)
  function hideAllInstances(inst, count, initColor = _colWhite) {
    for (let i = 0; i < count; i++) {
      inst.setMatrixAt(i, _mZero);
      inst.setColorAt(i, initColor);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }

  hideAllInstances(chassisInst, MAX_RACKS, _colWhite);
  hideAllInstances(busbarInst, MAX_RACKS * BUSBARS_PER_RACK, _colWhite);
  hideAllInstances(tubeInst, MAX_RACKS * 2, _colEmerald);
  hideAllInstances(chromeInst, MAX_RACKS * CHROME_PER_RACK, _colWhite);
  hideAllInstances(beaconInst, MAX_RACKS, _colEmerald);
  hideAllInstances(tetherInst, MAX_RACKS * 2, _colWhite);
  hideAllInstances(beamInst, MAX_RACKS, _colEmerald);
  hideAllInstances(craterInst, MAX_RACKS, _colWhite);
  hideAllInstances(reticleInst, MAX_RACKS, _colWhite);
  hideAllInstances(linkInst, MAX_LINKS, _colWhite);
  hideAllInstances(ringInst, MAX_RINGS, _colEmerald);
  hideAllInstances(domeInst, MAX_DOMES, _colWhite);

  const debrisPool = [];
  for (let i = 0; i < DEBRIS_COUNT; i++) {
    debrisPool.push({
      active: false,
      x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      vrx: 0, vry: 0, vrz: 0,
      scale: 0, age: 0, life: 1,
    });
    debrisMesh.setMatrixAt(i, _mZero);
    debrisMesh.setColorAt(i, i % 3 === 0 ? _colSilicon : i % 3 === 1 ? _colCopper : _colObsidian);
  }
  debrisMesh.instanceMatrix.needsUpdate = true;
  if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;

  const steamPool = [];
  for (let i = 0; i < STEAM_COUNT; i++) {
    steamPool.push({ active: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, scale: 0.5, age: 0, life: 0.9 });
    steamMesh.setMatrixAt(i, _mZero);
    steamMesh.setColorAt(i, _colEmerald);
  }
  steamMesh.instanceMatrix.needsUpdate = true;
  if (steamMesh.instanceColor) steamMesh.instanceColor.needsUpdate = true;

  let _steamCursor = 0;
  let _steamEmitAccum = 0;
  function spawnSteamPuff(x, y, z, count, isHot) {
    for (let k = 0; k < count; k++) {
      const s = steamPool[_steamCursor];
      _steamCursor = (_steamCursor + 1) % STEAM_COUNT;
      const ang = (k / Math.max(1, count)) * Math.PI * 2 + _visTime * 3.7 + x;
      s.active = true;
      s.x = x + Math.cos(ang) * 0.45;
      s.y = y;
      s.z = z + Math.sin(ang) * 0.45;
      s.vx = Math.cos(ang) * (0.4 + (k % 3) * 0.35);
      s.vy = isHot ? 2.4 + (k % 3) * 0.65 : 1.55 + (k % 3) * 0.4;
      s.vz = Math.sin(ang) * (0.4 + (k % 3) * 0.35);
      s.scale = isHot ? 0.95 : 0.65;
      s.age = 0;
      s.life = isHot ? 0.85 : 1.1;
      steamMesh.setColorAt((_steamCursor + STEAM_COUNT - 1) % STEAM_COUNT, isHot ? _colAmber : _colEmerald);
    }
    if (steamMesh.instanceColor) steamMesh.instanceColor.needsUpdate = true;
  }

  // Per-slot transition tracking for 1-shot impact/detonation bursts & VFXSystem flashlights
  const slotTracker = Array.from({ length: MAX_RACKS }, () => ({ uid: null, state: null }));

  // Each rack keeps its own mark, spotlight and size, which swell and fade instead of switching. A rack that leaves the
  // field hands its place in the list to the next one: these follow the rack, not the place.
  const looks = new Map();
  const near = (v, to, up, down) => (to > v ? Math.min(to, v + up) : Math.max(to, v - down));
  function lookOf(rack) {
    let l = looks.get(rack.uid);
    if (!l) looks.set(rack.uid, (l = { mark: 0, flash: 0, critical: 0, beam: 0, size: 0, r: 1, g: 1, b: 1, lit: false, seen: 0 }));
    l.seen = _visTime;
    return l;
  }

  let _debrisCursor = 0;
  function spawnDebrisBurst(x, y, z, count, speedMult, isDetonation) {
    for (let k = 0; k < count; k++) {
      const p = debrisPool[_debrisCursor];
      _debrisCursor = (_debrisCursor + 1) % DEBRIS_COUNT;
      const ang = (k / count) * Math.PI * 2 + Math.sin(k * 7.3 + x) * 0.45;
      const spd = (2.8 + ((k * 17) % 10) * 0.58) * speedMult;
      p.active = true;
      p.x = x + Math.cos(ang) * 0.55;
      p.y = y + 0.35 + ((k * 13) % 7) * 0.25;
      p.z = z + Math.sin(ang) * 0.55;
      p.vx = Math.cos(ang) * spd;
      p.vy = (isDetonation ? 5.8 : 3.6) + ((k * 11) % 8) * 0.72;
      p.vz = Math.sin(ang) * spd;
      p.rx = k * 0.9;
      p.ry = k * 1.4;
      p.rz = k * 0.5;
      p.vrx = (k % 2 === 0 ? 1 : -1) * (6 + (k % 5) * 2.2);
      p.vry = (k % 3 === 0 ? 1 : -1) * (5 + (k % 4) * 2.5);
      p.vrz = (k % 2 === 0 ? -1 : 1) * (4 + (k % 6) * 1.8);
      p.scale = (isDetonation ? 1.15 : 0.75) * (0.65 + ((k * 7) % 5) * 0.16);
      p.age = 0;
      p.life = isDetonation ? 1.15 : 0.78;
    }
  }

  // Static local offsets for rack attachments (zero per-frame allocations!)
  const BUSBAR_LOCAL = [
    [-0.52, 0.0, -0.22, 0.06, 0.88, 0.11],
    [-0.52, 0.0,  0.22, 0.06, 0.88, 0.11],
    [ 0.52, 0.0, -0.22, 0.06, 0.88, 0.11],
    [ 0.52, 0.0,  0.22, 0.06, 0.88, 0.11],
    // Flagship gilded copper manifold crown (indices 4..7)
    [ 0.0,  0.58,  0.36, 1.12, 0.11, 0.16],
    [ 0.0,  0.58, -0.36, 1.12, 0.11, 0.16],
    [-0.54, 0.56,  0.0,  0.14, 0.14, 1.08],
    [ 0.54, 0.56,  0.0,  0.14, 0.14, 1.08],
  ];
  const CHROME_LOCAL = [
    [ 0.0,  0.54, 0.0, 0.76, 0.09, 0.28], // Top gantry magnetic clamp yoke
    [-0.52, -0.32, 0.0, 0.09, 0.06, 0.09], // Quick-disconnect collars
    [-0.52,  0.32, 0.0, 0.09, 0.06, 0.09],
    [ 0.52, -0.32, 0.0, 0.09, 0.06, 0.09],
    [ 0.52,  0.32, 0.0, 0.09, 0.06, 0.09],
  ];

  function composeLocalPart(rackMat, lx, ly, lz, sx, sy, sz) {
    _pos.set(lx, ly, lz);
    _quat.identity();
    _scl.set(sx, sy, sz);
    _mLocal.compose(_pos, _quat, _scl);
    _mOut.multiplyMatrices(rackMat, _mLocal);
    return _mOut;
  }

  let _visTime = 0;

  const handle = {
    group,

    update(dt = 1 / 60) {
      const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 1 / 60;
      _visTime += safeDt;

      const racks = rackField.racks;
      const hasActiveFx =
        racks.length > 0 ||
        rackField.links.length > 0 ||
        rackField.shockwaves.length > 0 ||
        rackField.detonations.length > 0 ||
        debrisPool.some((p) => p.active) ||
        steamPool.some((s) => s.active);

      if (!hasActiveFx) {
        group.visible = false;
        return;
      }
      group.visible = true;

      reticleMat.uniforms.uTime.value = _visTime;
      linkMat.uniforms.uTime.value = _visTime;

      // 1. Update all 9 rack slots across instanced meshes
      for (let i = 0; i < MAX_RACKS; i++) {
        const tr = slotTracker[i];
        const rack = i < racks.length ? racks[i] : null;
        if (!rack) {
          chassisInst.setMatrixAt(i, _mZero);
          beaconInst.setMatrixAt(i, _mZero);
          beamInst.setMatrixAt(i, _mZero);
          craterInst.setMatrixAt(i, _mZero);
          reticleInst.setMatrixAt(i, _mZero);
          for (let b = 0; b < BUSBARS_PER_RACK; b++) busbarInst.setMatrixAt(i * BUSBARS_PER_RACK + b, _mZero);
          for (let c = 0; c < CHROME_PER_RACK; c++) chromeInst.setMatrixAt(i * CHROME_PER_RACK + c, _mZero);
          tubeInst.setMatrixAt(i * 2, _mZero);
          tubeInst.setMatrixAt(i * 2 + 1, _mZero);
          tetherInst.setMatrixAt(i * 2, _mZero);
          tetherInst.setMatrixAt(i * 2 + 1, _mZero);
          tr.uid = null;
          tr.state = null;
          continue;
        }

        // One-shot impact & detonation bursts + optional @16 VFXSystem flashlight/ripple!
        if (tr.uid === rack.uid && tr.state !== rack.state) {
          if (rack.state === 'embedded') {
            spawnDebrisBurst(rack.x, 0.2, rack.z, rack.isFlagship ? 16 : 10, rack.isFlagship ? 1.25 : 0.95, false);
            spawnSteamPuff(rack.x, 0.9, rack.z, rack.isFlagship ? 5 : 3, false);
            if (vfxSys) {
              vfxSys.spawnFlashLight?.({ x: rack.x, y: 1.2, z: rack.z }, rack.isFlagship ? 0xffc845 : 0x28ff6a, rack.isFlagship ? 16 : 10, 0.28);
              vfxSys._triggerRendererRipple?.({ x: rack.x, y: 0.1, z: rack.z }, rack.isFlagship ? 0.95 : 0.65, 1.4);
            }
          } else if (rack.state === 'detonated') {
            spawnDebrisBurst(rack.x, 1.1, rack.z, rack.isFlagship ? 26 : 18, rack.isFlagship ? 1.55 : 1.25, true);
            spawnSteamPuff(rack.x, 1.4, rack.z, 6, true);
            if (vfxSys) {
              vfxSys.spawnFlashLight?.({ x: rack.x, y: 1.6, z: rack.z }, 0xff6b1a, rack.isFlagship ? 22 : 16, 0.42);
              vfxSys._triggerRendererRipple?.({ x: rack.x, y: 0.1, z: rack.z }, rack.isFlagship ? 1.2 : 0.9, 1.3);
            }
          } else if (rack.state === 'disarmed') {
            spawnDebrisBurst(rack.x, 1.0, rack.z, 8, 0.65, false);
            spawnSteamPuff(rack.x, 1.2, rack.z, 3, false);
          }
        }
        tr.uid = rack.uid;
        tr.state = rack.state;

        const look = lookOf(rack);
        const isFallingOrLocking = rack.state === 'locking' || rack.state === 'falling';
        const isEmbedded = rack.state === 'embedded' || rack.state === 'shuddering';

        // Reticle + Overhead Drop Spotlight + Steel Gantry Tethers
        if (isFallingOrLocking) {
          look.wide = rack.shockRadius * 2.0;

          const prog =
            rack.state === 'falling'
              ? 0.85 + rack.fallProgress * 0.15
              : clamp(rack.stateAge / Math.max(0.2, rack.telegraphDuration), 0, 0.85);
          look.prog = prog;
          look.mark = near(look.mark, 1, safeDt * 11, 0);
          look.beam = near(look.beam, 1, safeDt * 9, 0);
          look.flash = near(look.flash, rack.flashEmitted || rack.state === 'falling' ? 1 : 0, safeDt * 9, safeDt * 5);
          look.critical = 0;

          if (rack.state === 'locking') {
            _quat.identity();
            const topY = RACK_DROP_TUNING.rackSpawnBottomY + rack.height;
            const cableLen = Math.max(0.4, RACK_DROP_TUNING.gantryRailY - topY + 1.4);
            const c = Math.cos(rack.yaw);
            const s = Math.sin(rack.yaw);
            for (let side = 0; side < 2; side++) {
              const ox = side === 0 ? -0.32 : 0.32;
              _pos.set(rack.x + ox * c, topY, rack.z - ox * s);
              _scl.set(1, cableLen, 1);
              _mOut.compose(_pos, _quat, _scl);
              tetherInst.setMatrixAt(i * 2 + side, _mOut);
            }
          } else {
            tetherInst.setMatrixAt(i * 2, _mZero);
            tetherInst.setMatrixAt(i * 2 + 1, _mZero);
          }
        } else if (rack.state === 'shuddering') {
          const blastR = rack.isFlagship
            ? RACK_DROP_TUNING.detonateRadiusFlagship
            : RACK_DROP_TUNING.detonateRadiusNormal;
          const p = clamp(rack.shudderTimer / Math.max(0.05, rack.shudderDuration), 0, 1);
          look.wide = blastR * 2.0;
          look.prog = p;
          look.mark = near(look.critical === 1 ? look.mark : 0, 1, safeDt * 9, 0);
          look.critical = 1;
          look.flash = near(look.flash, p > 0.72 ? 1 : 0, safeDt * 7, safeDt * 5);
          look.beam = near(look.beam, 0, 0, safeDt * 5);
          tetherInst.setMatrixAt(i * 2, _mZero);
          tetherInst.setMatrixAt(i * 2 + 1, _mZero);
        } else {
          look.mark = near(look.mark, 0, 0, safeDt * 4.5);
          look.beam = near(look.beam, 0, 0, safeDt * 4.5);
          look.flash = near(look.flash, 0, 0, safeDt * 4);
          tetherInst.setMatrixAt(i * 2, _mZero);
          tetherInst.setMatrixAt(i * 2 + 1, _mZero);
        }
        const lane = Number(String(rack.uid).replace(/\D/g, '')) % MAX_RACKS || 0; // its own height above the floor, whatever its place in the list
        if (look.mark > 0) {
          _pos.set(rack.x, 0.038 + lane * 0.0008, rack.z);
          _quat.identity();
          _scl.set(look.wide, 1, look.wide);
          _mOut.compose(_pos, _quat, _scl);
          reticleInst.setMatrixAt(i, _mOut);
          reticleParamsArr[i * 4 + 0] = look.prog;
          reticleParamsArr[i * 4 + 1] = look.flash;
          reticleParamsArr[i * 4 + 2] = rack.isFlagship ? 1.0 : 0.0;
          reticleParamsArr[i * 4 + 3] = look.critical;
          reticleInst.setColorAt(i, _colTmp.setRGB(look.mark, look.mark, look.mark));
        } else {
          reticleInst.setMatrixAt(i, _mZero);
        }
        if (look.beam > 0) {
          const beamXZ = rack.isFlagship ? 1.35 : 1.0;
          _pos.set(rack.x, 0, rack.z);
          _quat.identity();
          _scl.set(beamXZ, 1, beamXZ);
          _mOut.compose(_pos, _quat, _scl);
          beamInst.setMatrixAt(i, _mOut);
          beamInst.setColorAt(i, _colTmp.copy(rack.isFlagship ? _colGold : _colEmerald).lerp(_colFlash, look.flash * 0.6).multiplyScalar(look.beam));
        } else {
          beamInst.setMatrixAt(i, _mZero);
        }

        // Fractured Obsidian Marble Impact Crater Decal
        if (isEmbedded || rack.state === 'detonated' || rack.state === 'disarmed') {
          const fade = isEmbedded ? 1.0 : clamp(rack.removeAfter / 0.65, 0, 1);
          const craterSize = rack.shockRadius * 1.45 * (0.4 + 0.6 * fade);
          _pos.set(rack.x, 0.022 + lane * 0.0005, rack.z);
          _quat.identity();
          _scl.set(craterSize, 1, craterSize);
          _mOut.compose(_pos, _quat, _scl);
          craterInst.setMatrixAt(i, _mOut);
        } else {
          craterInst.setMatrixAt(i, _mZero);
        }

        // 3D VGX-7200 Liquid Monolith Body + Copper Busbars + Coolant Tubes + Chrome + Beacon
        const gone = rack.state === 'detonated' || rack.state === 'expired';
        look.size = near(look.size, gone ? 0 : 1, safeDt * 8, safeDt * 7);
        if (look.size <= 0.001) {
          chassisInst.setMatrixAt(i, _mZero);
          beaconInst.setMatrixAt(i, _mZero);
          for (let b = 0; b < BUSBARS_PER_RACK; b++) busbarInst.setMatrixAt(i * BUSBARS_PER_RACK + b, _mZero);
          for (let c = 0; c < CHROME_PER_RACK; c++) chromeInst.setMatrixAt(i * CHROME_PER_RACK + c, _mZero);
          tubeInst.setMatrixAt(i * 2, _mZero);
          tubeInst.setMatrixAt(i * 2 + 1, _mZero);
        } else {
          let jx = 0;
          let jz = 0;
          let rotX = 0;
          let rotZ = 0;
          let scaleY = rack.height;
          let posY = rack.y;

          if (rack.state === 'locking') {
            posY = RACK_DROP_TUNING.rackSpawnBottomY + rack.height * 0.5 + Math.sin(_visTime * 8 + i) * 0.04;
          } else if (rack.state === 'embedded') {
            rotX = rack.tiltX;
            rotZ = rack.tiltZ;
          } else if (rack.state === 'shuddering') {
            const p = clamp(rack.shudderTimer / Math.max(0.1, rack.shudderDuration), 0, 1);
            const amp = 0.02 + p * 0.05;
            jx = Math.sin(_visTime * 21 + lane * 3) * amp;
            jz = Math.cos(_visTime * 24 + lane * 5) * amp;
            rotX = rack.tiltX + Math.sin(_visTime * 15) * 0.05 * p;
            rotZ = rack.tiltZ + Math.cos(_visTime * 17) * 0.05 * p;
          } else if (rack.state === 'disarmed') {
            const p = clamp(rack.stateAge / 0.65, 0, 1);
            rotZ = rack.tiltZ + p * 1.25;
            posY = Math.max(0.45, rack.y * (1 - p * 0.65));
            scaleY = rack.height * (1 - p * 0.15);
          }

          _pos.set(rack.x + jx, posY, rack.z + jz);
          _eul.set(rotX, rack.yaw, rotZ);
          _quat.setFromEuler(_eul);
          _scl.set(rack.width * look.size, scaleY * look.size, rack.depth * look.size);
          _mRack.compose(_pos, _quat, _scl);

          chassisInst.setMatrixAt(i, _mRack);

          // Thermal color progression: Emerald -> Amber -> Flashing Crimson!
          const heat = rack.state === 'shuddering' ? 1.0 : rack.thermalHeat;
          if (rack.state === 'disarmed') {
            _colTmp.copy(_colDisarmed);
          } else if (heat < 0.6) {
            _colTmp.copy(_colEmerald).lerp(_colAmber, heat / 0.6);
          } else {
            const crit = (heat - 0.6) / 0.4;
            const strobe = rack.state === 'shuddering' ? 0.5 + 0.5 * Math.sin(_visTime * 10) : 0.4;
            _colTmp.copy(_colAmber).lerp(_colCrimson, crit).lerp(_colFlash, strobe * 0.38);
          }
          if (!look.lit) { look.lit = true; look.r = _colTmp.r; look.g = _colTmp.g; look.b = _colTmp.b; }
          const soft = Math.min(1, safeDt * 9);
          look.r += (_colTmp.r - look.r) * soft; look.g += (_colTmp.g - look.g) * soft; look.b += (_colTmp.b - look.b) * soft;
          _colTmp.setRGB(look.r, look.g, look.b);

          // Top Beacon Rim
          beaconInst.setMatrixAt(i, composeLocalPart(_mRack, 0, 0.515, 0, 1, 1, 1));
          beaconInst.setColorAt(i, _colTmp);

          // Copper Busbars (4 standard + 4 Flagship crown arches)
          const busCount = rack.isFlagship ? 8 : 4;
          for (let b = 0; b < BUSBARS_PER_RACK; b++) {
            if (b < busCount) {
              const o = BUSBAR_LOCAL[b];
              busbarInst.setMatrixAt(i * BUSBARS_PER_RACK + b, composeLocalPart(_mRack, o[0], o[1], o[2], o[3], o[4], o[5]));
            } else {
              busbarInst.setMatrixAt(i * BUSBARS_PER_RACK + b, _mZero);
            }
          }

          // Direct-to-Chip Glowing Liquid Coolant Tubes
          tubeInst.setMatrixAt(i * 2, composeLocalPart(_mRack, -0.52, 0, 0, 1, 1, 1));
          tubeInst.setMatrixAt(i * 2 + 1, composeLocalPart(_mRack, 0.52, 0, 0, 1, 1, 1));
          tubeInst.setColorAt(i * 2, _colTmp);
          tubeInst.setColorAt(i * 2 + 1, _colTmp);

          // Chrome Top Clamp Yoke + Quick-Disconnect Collars
          for (let c = 0; c < CHROME_PER_RACK; c++) {
            const o = CHROME_LOCAL[c];
            chromeInst.setMatrixAt(i * CHROME_PER_RACK + c, composeLocalPart(_mRack, o[0], o[1], o[2], o[3], o[4], o[5]));
          }
        }
      }

      chassisInst.instanceMatrix.needsUpdate = true;
      busbarInst.instanceMatrix.needsUpdate = true;
      tubeInst.instanceMatrix.needsUpdate = true;
      if (tubeInst.instanceColor) tubeInst.instanceColor.needsUpdate = true;
      chromeInst.instanceMatrix.needsUpdate = true;
      beaconInst.instanceMatrix.needsUpdate = true;
      if (beaconInst.instanceColor) beaconInst.instanceColor.needsUpdate = true;
      tetherInst.instanceMatrix.needsUpdate = true;
      beamInst.instanceMatrix.needsUpdate = true;
      if (beamInst.instanceColor) beamInst.instanceColor.needsUpdate = true;
      craterInst.instanceMatrix.needsUpdate = true;
      reticleInst.instanceMatrix.needsUpdate = true;
      if (reticleInst.instanceColor) reticleInst.instanceColor.needsUpdate = true;
      reticleParamsAttr.needsUpdate = true;
      for (const [uid, l] of looks) if (l.seen !== _visTime) looks.delete(uid);

      // 2. PrismLink Optical Floor Beams (1 draw call!)
      const links = rackField.links;
      for (let i = 0; i < MAX_LINKS; i++) {
        const link = i < links.length ? links[i] : null;
        if (!link) {
          linkInst.setMatrixAt(i, _mZero);
          linkStateArr[i * 2 + 1] = -0.38;
          continue;
        }
        const mx = (link.ax + link.bx) * 0.5;
        const mz = (link.az + link.bz) * 0.5;
        const dx = link.bx - link.ax;
        const dz = link.bz - link.az;
        const len = Math.max(0.1, hypot2(dx, dz));
        const yaw = -Math.atan2(dz, dx);

        _pos.set(mx, 0.72, mz);
        _eul.set(0, yaw, 0);
        _quat.setFromEuler(_eul);
        _scl.set(len, 1, 1);
        _mOut.compose(_pos, _quat, _scl);
        linkInst.setMatrixAt(i, _mOut);
        linkStateArr[i * 2 + 0] = near(linkStateArr[i * 2], link.critical ? 1 : 0, safeDt * 5, safeDt * 5);
        linkStateArr[i * 2 + 1] = near(linkStateArr[i * 2 + 1], link.armed ? 1 : 0.35, safeDt * 5, safeDt * 5);
      }
      linkInst.instanceMatrix.needsUpdate = true;
      linkStateAttr.needsUpdate = true;

      // 3. Marble Impact Shockwave Rings (1 draw call!)
      for (let i = 0; i < MAX_RINGS; i++) {
        const sw = i < rackField.shockwaves.length ? rackField.shockwaves[i] : null;
        if (!sw) {
          ringInst.setMatrixAt(i, _mZero);
          continue;
        }
        const p = clamp(sw.age / sw.duration, 0, 1);
        const eased = 1 - Math.pow(1 - p, 2.4);
        const r = Math.max(0.5, sw.maxRadius * eased);
        _pos.set(sw.x, 0.08, sw.z);
        _quat.identity();
        _scl.set(r, 1, r);
        _mOut.compose(_pos, _quat, _scl);
        ringInst.setMatrixAt(i, _mOut);
        _colTmp.copy(sw.isFlagship ? _colGold : _colEmerald).multiplyScalar((1 - p) * Math.min(1, p / 0.12));
        ringInst.setColorAt(i, _colTmp);
      }
      ringInst.instanceMatrix.needsUpdate = true;
      if (ringInst.instanceColor) ringInst.instanceColor.needsUpdate = true;

      // 4. Thermal Coolant Detonation Domes (1 draw call!)
      for (let i = 0; i < MAX_DOMES; i++) {
        const det = i < rackField.detonations.length ? rackField.detonations[i] : null;
        if (!det) {
          domeInst.setMatrixAt(i, _mZero);
          continue;
        }
        const p = clamp(det.age / det.duration, 0, 1);
        const eased = 1 - Math.pow(1 - p, 3.0);
        const r = Math.max(0.4, det.radius * eased);
        _pos.set(det.x, 0, det.z);
        _quat.identity();
        _scl.set(r, r * 0.78, r);
        _mOut.compose(_pos, _quat, _scl);
        domeInst.setMatrixAt(i, _mOut);
        domeParamsArr[i * 2 + 0] = p;
        domeParamsArr[i * 2 + 1] = det.isFlagship ? 1.0 : 0.0;
      }
      domeInst.instanceMatrix.needsUpdate = true;
      domeParamsAttr.needsUpdate = true;

      // 5. Instanced Server-Blade & Copper-Busbar Debris Pool (1 draw call!)
      let anyDirty = false;
      for (let i = 0; i < DEBRIS_COUNT; i++) {
        const p = debrisPool[i];
        if (!p.active) continue;
        anyDirty = true;
        p.age += safeDt;
        if (p.age >= p.life) {
          p.active = false;
          debrisMesh.setMatrixAt(i, _mZero);
          continue;
        }
        p.vy -= 19.5 * safeDt;
        p.x += p.vx * safeDt;
        p.y += p.vy * safeDt;
        p.z += p.vz * safeDt;
        if (p.y < 0.06) {
          p.y = 0.06;
          p.vy = -p.vy * 0.42;
          p.vx *= 0.74;
          p.vz *= 0.74;
        }
        p.rx += p.vrx * safeDt;
        p.ry += p.vry * safeDt;
        p.rz += p.vrz * safeDt;
        const fade = clamp(1 - Math.max(0, (p.age - p.life * 0.65) / (p.life * 0.35)), 0, 1);
        const s = p.scale * fade;
        _dummyObj.position.set(p.x, p.y, p.z);
        _dummyObj.rotation.set(p.rx, p.ry, p.rz);
        _dummyObj.scale.set(s, s, s);
        _dummyObj.updateMatrix();
        debrisMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      if (anyDirty) {
        debrisMesh.instanceMatrix.needsUpdate = true;
      }

      // 6. Continuous Pressurized Liquid-Coolant Steam Venting off Embedded Monoliths (1 draw call!)
      _steamEmitAccum += safeDt;
      if (_steamEmitAccum >= 0.22) {
        _steamEmitAccum = 0;
        for (let i = 0; i < racks.length; i++) {
          const r = racks[i];
          if (r.state === 'embedded' || r.state === 'shuddering') {
            spawnSteamPuff(r.x, r.height * 0.88, r.z, 1, r.state === 'shuddering' || r.thermalHeat > 0.65);
          }
        }
      }
      let steamDirty = false;
      for (let i = 0; i < STEAM_COUNT; i++) {
        const s = steamPool[i];
        if (!s.active) continue;
        steamDirty = true;
        s.age += safeDt;
        if (s.age >= s.life) {
          s.active = false;
          steamMesh.setMatrixAt(i, _mZero);
          continue;
        }
        const p = s.age / s.life;
        s.x += s.vx * safeDt;
        s.y += s.vy * safeDt;
        s.z += s.vz * safeDt;
        const sc = s.scale * (0.45 + p * 1.35) * (1 - p * 0.72);
        _pos.set(s.x, s.y, s.z);
        _quat.identity();
        _scl.set(sc, sc * 0.85, sc);
        _mOut.compose(_pos, _quat, _scl);
        steamMesh.setMatrixAt(i, _mOut);
      }
      if (steamDirty) steamMesh.instanceMatrix.needsUpdate = true;

      // 7. Domino Chain-Detonation Lightning Arcs via @16 VFXSystem!
      if (vfxSys && typeof vfxSys.spawnLightningBolt === 'function') {
        for (let i = 0; i < rackField.chainBolts.length; i++) {
          const b = rackField.chainBolts[i];
          if (!b.spawnedVfx) {
            b.spawnedVfx = true;
            vfxSys.spawnLightningBolt(
              { x: b.ax, y: 1.4, z: b.az },
              { x: b.bx, y: 1.4, z: b.bz },
              { color: 0xff8c24, coreColor: 0xfff3c4, width: 0.34, jitter: 0.75, duration: 0.35 }
            );
          }
        }
      }
    },

    dispose() {
      hostParent.remove(group);
      chassisGeo.dispose();
      busbarGeo.dispose();
      tubeGeo.dispose();
      chromeGeo.dispose();
      beaconGeo.dispose();
      tetherGeo.dispose();
      beamConeGeo.dispose();
      craterGeo.dispose();
      reticleGeo.dispose();
      linkGeo.dispose();
      ringGeo.dispose();
      domeGeo.dispose();
      debrisGeo.dispose();
      steamGeo.dispose();

      matFront.dispose();
      matSide.dispose();
      matTopObsidian.dispose();
      matCopperBusbar.dispose();
      matCoolantTube.dispose();
      matBeacon.dispose();
      matChrome.dispose();
      tetherMat.dispose();
      beamMat.dispose();
      craterMat.dispose();
      reticleMat.dispose();
      linkMat.dispose();
      ringMat.dispose();
      domeMat.dispose();
      debrisMat.dispose();
      steamMat.dispose();
    },
  };

  if (vfxCtx && typeof vfxCtx === 'object') {
    _visualHandleByCtx.set(vfxCtx, handle);
  }
  return handle;
}

export function updateVisuals(THREE, vfxCtx, _state, dt = 1 / 60) {
  if (!THREE || !vfxCtx) return;
  let handle = _visualHandleByCtx.get(vfxCtx);
  if (!handle && (vfxCtx.parent || vfxCtx.rootGroup || vfxCtx.scene)) {
    handle = createVisuals(THREE, vfxCtx);
  }
  if (handle) handle.update(dt);
}

export function disposeVisuals(vfxCtx) {
  if (!vfxCtx) return;
  const handle = _visualHandleByCtx.get(vfxCtx);
  if (handle) {
    handle.dispose();
    _visualHandleByCtx.delete(vfxCtx);
  }
}

export default attack;
