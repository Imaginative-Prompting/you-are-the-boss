/**
 * Phase 2 Attack #10 — BANDWIDTH BLINK: TRIPLE-PIERCE
 * Slot: EXEC_HOLD (Hold F / Shift / Hold B; aliases: slot5_hold, LIGHT_FORWARD)
 * Brand Satire: Verdant Silicon "PrismLink 1.8 TB/s — Full-Duplex Severance"
 *
 * PURE NATIVE ESM (.js) — ZERO top-level Three.js or DOM imports!
 * Runs identically in Node 24 headless balance sims (@96) and 1920x1080 WebGL2 browsers.
 *
 * Calibrated strictly to notes/soulslike-combat-spec.md (Archetype 3: Multi-Beat / Stamina Shred)
 * and notes/ceo-parody-bible.md (100% trademark-clean).
 *
 * Signature AAA Mechanics:
 * 1. 3-STAGE OPTICAL-FIBER BLINK PIERCE (P0 -> P1 -> P2 -> P3):
 *    - Fair 0.14s white-gold laser Lock-In Flash before every blink (ZERO input reading!).
 *    - Player Hold-Delay (Margit timing) shifts BOTH Blink 1 release AND the Blink 2/3
 *      syncopated rhythm (snappier Blink 2 + delayed Blink 3) to break WorkLink veterans!
 *    - Player lateral movement input (WASD / Left Stick) steers flank angles in real time
 *      to box fleeing employees inside an Optical Triangle!
 *    - Slices destructible Penthouse furniture & monitors along every blink corridor!
 * 2. SYNCHRONIZED PACKET FLUSH + "TRIANGULATION SATURATION" GEOMETRIC REWARD:
 *    - 0.40s after Blink 3, all 3 optical conduits detonate simultaneously in violent
 *      copper-gold & emerald branching lightning ribbons.
 *    - Exact 2D computational geometry checks if P0..P3 formed a valid enclosed triangle
 *      or crossing loop (P0P1 x P2P3). If so, triggers BANDWIDTH SATURATION RESONANCE:
 *      converging vertex plasma arcs + triangular prism light-curtain + WorkLink jumbotron cut!
 * 3. ANTI-HEAL FLASK SHATTER & FAIR SOULSLIKE COUNTERPLAY:
 *    - Intercepting a drinking employee shatters their Espresso Flask mid-sip (+4s anti-heal).
 *    - Staggering Mercer before Packet Flush short-circuits all un-popped conduits ("PACKET LOSS!").
 *    - Honest 0.94s Thermal Sync wing-vent recovery (zero hyper-armor) rewards clean dodges.
 * 4. DUAL-HOST BESPOKE GLSL / THREE.JS VFX FACTORY:
 *    - Seamless with both VFXManager (@16) and P2Registry (@38), <=15 draw calls, zero GC!
 */

import {
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

// ============================================================================
// TUNING TABLE (100% Calibrated to notes/soulslike-combat-spec.md @6)
// ============================================================================

export const BANDWIDTH_BLINK_TUNING = Object.freeze({
  // Arena bounds (WORLD.ARENA_RADIUS = 18.0m, wall = 17.6m)
  arenaSafeRadius: Math.min(16.4, (WORLD?.ARENA_RADIUS ?? 18.0) - 1.6),

  // Phase timings (seconds @ 60Hz) — Archetype 3: Multi-Beat / Stamina Shred
  windupSec: 0.48,              // Spec [0.45..0.60s] Carrier Lock-On before Blink 1
  activeSec: 1.72,              // 3 optical blinks + conduit charge + Synchronized Packet Flush
  recoverySec: 0.94,            // Spec [0.78..1.00s] Honest Thermal Sync wing-vent punish window
  cooldownSec: 4.2,             // Anti-spam cooldown
  heatCost: 20,                 // Exact spec Heat = 20
  overclockGain: 14,

  // Blink travel kinematics
  minBlinkDist: 6.8,
  maxBlinkDist: 14.8,
  blink1Overshoot: 4.2,
  blink2Overshoot: 3.4,
  blink3Overshoot: 3.8,
  hoverHeight: 1.35,

  // Fair Lock-In telegraph freeze windows (stops tracking before release — ZERO input reading!)
  lockBeforeBlink1Sec: 0.14,
  lockBeforeBlink2Sec: 0.13,
  lockBeforeBlink3Sec: 0.14,

  // Sub-timeline inside activeSec (every beat gap >= 0.48s > 0.40s Light roll i-frames!)
  tapTimeline: Object.freeze({
    b1Start: 0.00, b1End: 0.13,
    b2Start: 0.50, b2End: 0.63,     // +0.50s beat gap (roll-catches panic rolls!)
    b3Start: 1.02, b3End: 1.15,     // +0.52s beat gap
    detonateStart: 1.50, detonateEnd: 1.70, // +0.48s beat gap (0.35s charge after B3 arrival)
  }),
  heldTimeline: Object.freeze({
    // Margit Hold-Delay >= 0.14s: Blink 1 delayed -> Blink 2 snaps quicker (+0.43s) ->
    // Blink 3 hangs longer (+0.60s) to shatter WorkLink-learned roll muscle memory!
    b1Start: 0.00, b1End: 0.13,
    b2Start: 0.43, b2End: 0.56,
    b3Start: 1.03, b3End: 1.16,
    detonateStart: 1.51, detonateEnd: 1.71,
  }),

  // The blinks used to fly off in a random direction (no aim during windup), so only every second cast hit anything.
  // Now they really go through the opponent: each cut is lighter, so a whole cast is worth as much as before.
  blink1: Object.freeze({ width: 2.3, damage: 24, staminaDamage: 15, poiseDamage: 15, knockback: 4.4, hitstop: 0.055 }),
  blink2: Object.freeze({ width: 2.5, damage: 27, staminaDamage: 16, poiseDamage: 17, knockback: 5.0, hitstop: 0.065 }),
  blink3: Object.freeze({ width: 2.8, damage: 31, staminaDamage: 21, poiseDamage: 23, knockback: 7.8, hitstop: 0.085 }),
  conduitFlush: Object.freeze({ width: 2.9, damage: 31, staminaDamage: 20, poiseDamage: 22, knockback: 6.5, hitstop: 0.095 }),
  saturationSurge: Object.freeze({ minRadius: 2.8, maxRadius: 5.2, damage: 27, staminaDamage: 18, poiseDamage: 27, knockback: 9.0, hitstop: 0.115 }),

  // Triangulation Saturation geometry thresholds & fair multi-hit damage cap
  minTriangleArea: 10.0,        // m^2
  maxTriangleArea: 230.0,       // m^2
  crossNodeRadius: 3.4,         // m around P0P1 x P2P3 crossing
  multiHitScale: Object.freeze([1.0, 0.85, 0.68, 0.55, 0.42]),
  maxTotalCastDamage: 165,      // Hard cap so even eating every blink + saturation is thrilling, never 1-tap cheese
});

// ============================================================================
// PURE 2D GEOMETRY SOLVERS (Deterministic, zero allocations where hot)
// ============================================================================

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function hypot2(x, z) {
  return Math.sqrt(x * x + z * z);
}

function yawFromVec(dx, dz, fallback = 0) {
  if (dx * dx + dz * dz < 1e-8) return fallback;
  return Math.atan2(dx, dz); // Studio convention: yaw 0 = +Z, forward = (sin(yaw), 0, cos(yaw))
}

function wrapAngle(a) {
  let r = a;
  r = Number.isFinite(r) ? r - Math.PI * 2 * Math.round(r / (Math.PI * 2)) : 0;
  return r;
}

/**
 * Analytically clamp blink ray (ox,oz)->(tx,tz) inside circular arena of radius maxR.
 */
function clampPointToArena(ox, oz, tx, tz, maxR) {
  const r2 = tx * tx + tz * tz;
  if (r2 <= maxR * maxR) return { x: tx, z: tz };
  const dx = tx - ox;
  const dz = tz - oz;
  const a = dx * dx + dz * dz;
  if (a < 1e-6) {
    const len = Math.sqrt(r2) || 1;
    return { x: (tx / len) * maxR, z: (tz / len) * maxR };
  }
  const b = 2 * (ox * dx + oz * dz);
  const c = ox * ox + oz * oz - maxR * maxR;
  const disc = b * b - 4 * a * c;
  if (disc < 0) {
    const len = Math.sqrt(r2) || 1;
    return { x: (tx / len) * maxR, z: (tz / len) * maxR };
  }
  const t = clamp((-b + Math.sqrt(disc)) / (2 * a), 0, 1);
  return { x: ox + dx * t, z: oz + dz * t };
}

function triangleArea2D(a, b, c) {
  return 0.5 * Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z));
}

function pointInTriangle2D(p, a, b, c) {
  const d1 = (p.x - b.x) * (a.z - b.z) - (a.x - b.x) * (p.z - b.z);
  const d2 = (p.x - c.x) * (b.z - c.z) - (b.x - c.x) * (p.z - c.z);
  const d3 = (p.x - a.x) * (c.z - a.z) - (c.x - a.x) * (p.z - a.z);
  const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
  const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
  return !(hasNeg && hasPos);
}

/**
 * Exact 2D segment-segment intersection between (a,b) and (c,d).
 */
export function segmentIntersect2D(a, b, c, d) {
  const rX = b.x - a.x;
  const rZ = b.z - a.z;
  const sX = d.x - c.x;
  const sZ = d.z - c.z;
  const denom = rX * sZ - rZ * sX;
  if (Math.abs(denom) < 1e-6) return null;
  const qpX = c.x - a.x;
  const qpZ = c.z - a.z;
  const t = (qpX * sZ - qpZ * sX) / denom;
  const u = (qpX * rZ - qpZ * rX) / denom;
  if (t >= 0.05 && t <= 0.95 && u >= 0.05 && u <= 0.95) {
    return { x: a.x + t * rX, z: a.z + t * rZ, t, u };
  }
  return null;
}

function analyzeTriangle2D(a, b, c) {
  const area = triangleArea2D(a, b, c);
  const ab = hypot2(b.x - a.x, b.z - a.z);
  const bc = hypot2(c.x - b.x, c.z - b.z);
  const ca = hypot2(a.x - c.x, a.z - c.z);
  const perim = ab + bc + ca;
  if (perim < 1e-4) return null;
  return {
    vertices: [a, b, c],
    area,
    inradius: (2 * area) / perim,
    center: {
      x: (bc * a.x + ca * b.x + ab * c.x) / perim,
      z: (bc * a.z + ca * b.z + ab * c.z) / perim,
    },
  };
}

/**
 * Evaluate whether nodes [P0, P1, P2, P3] form a valid enclosed Optical Triangle
 * or Cross-Node Intersection for Bandwidth Saturation Resonance!
 */
export function computeTriangulation(nodes, targetPos = null) {
  if (!nodes || nodes.length < 4) return null;
  const [p0, p1, p2, p3] = nodes;
  const cross = segmentIntersect2D(p0, p1, p2, p3);
  const triA = analyzeTriangle2D(p0, p1, p2);
  const triB = analyzeTriangle2D(p1, p2, p3);
  const triC = cross ? analyzeTriangle2D(cross, p1, p2) : null;

  const candidates = [triC, triB, triA].filter(
    (t) =>
      t &&
      t.area >= BANDWIDTH_BLINK_TUNING.minTriangleArea &&
      t.area <= BANDWIDTH_BLINK_TUNING.maxTriangleArea &&
      t.inradius >= 1.35
  );

  let best = null;
  if (targetPos && candidates.length > 0) {
    best = candidates.find((t) => pointInTriangle2D(targetPos, t.vertices[0], t.vertices[1], t.vertices[2])) || null;
  }
  if (!best && candidates.length > 0) {
    best = candidates.reduce((acc, cur) => (cur.inradius > acc.inradius ? cur : acc), candidates[0]);
  }

  if (!best && !cross) return null;

  const center =
    cross &&
    (!best || (targetPos && hypot2(targetPos.x - cross.x, targetPos.z - cross.z) < BANDWIDTH_BLINK_TUNING.crossNodeRadius))
      ? { x: cross.x, z: cross.z }
      : (best ? best.center : { x: cross.x, z: cross.z });

  const radius = best
    ? clamp(best.inradius * 1.18, BANDWIDTH_BLINK_TUNING.saturationSurge.minRadius, BANDWIDTH_BLINK_TUNING.saturationSurge.maxRadius)
    : BANDWIDTH_BLINK_TUNING.crossNodeRadius;

  const targetTrapped = Boolean(
    targetPos &&
      ((best && pointInTriangle2D(targetPos, best.vertices[0], best.vertices[1], best.vertices[2])) ||
        (cross && hypot2(targetPos.x - cross.x, targetPos.z - cross.z) <= BANDWIDTH_BLINK_TUNING.crossNodeRadius))
  );

  return {
    valid: true,
    hasCross: Boolean(cross),
    crossPoint: cross ? { x: cross.x, z: cross.z } : null,
    triangle: best,
    center,
    radius,
    targetTrapped,
  };
}

function planBlinkEndpoint(origin, target, bossYaw, flankAngleRad, overshoot, minDist, maxDist) {
  let baseYaw = bossYaw;
  let distToTarget = 8.5;
  if (target) {
    const dx = target.x - origin.x;
    const dz = target.z - origin.z;
    const d = hypot2(dx, dz);
    if (d > 0.25) {
      baseYaw = Math.atan2(dx, dz);
      distToTarget = d;
    }
  }
  const travelYaw = wrapAngle(baseYaw + flankAngleRad);
  const rawDist = clamp(distToTarget + overshoot, minDist, maxDist);
  const rawX = origin.x + Math.sin(travelYaw) * rawDist;
  const rawZ = origin.z + Math.cos(travelYaw) * rawDist;
  const clamped = clampPointToArena(origin.x, origin.z, rawX, rawZ, BANDWIDTH_BLINK_TUNING.arenaSafeRadius);

  const actualDist = hypot2(clamped.x - origin.x, clamped.z - origin.z);
  if (actualDist < 3.8) {
    const toCenterYaw = Math.atan2(-origin.x, -origin.z);
    const altYaw = wrapAngle(toCenterYaw + flankAngleRad * 0.65);
    const altX = origin.x + Math.sin(altYaw) * minDist;
    const altZ = origin.z + Math.cos(altYaw) * minDist;
    const altClamped = clampPointToArena(origin.x, origin.z, altX, altZ, BANDWIDTH_BLINK_TUNING.arenaSafeRadius);
    return {
      x: altClamped.x,
      z: altClamped.z,
      yaw: yawFromVec(altClamped.x - origin.x, altClamped.z - origin.z, altYaw),
      length: hypot2(altClamped.x - origin.x, altClamped.z - origin.z),
    };
  }

  return {
    x: clamped.x,
    z: clamped.z,
    yaw: yawFromVec(clamped.x - origin.x, clamped.z - origin.z, travelYaw),
    length: actualDist,
  };
}

function readBossPos(boss) {
  if (!boss) return { x: 0, y: 0.6, z: 0 };
  return {
    x: Number(boss.pos?.x ?? boss.x ?? 0),
    y: Number(boss.pos?.y ?? boss.y ?? 0.6),
    z: Number(boss.pos?.z ?? boss.z ?? 0),
  };
}

function readBossYaw(boss) {
  if (!boss) return 0;
  return Number(boss.facingYaw ?? boss.yaw ?? 0);
}

function setBossYaw(boss, yaw) {
  if (!boss || !Number.isFinite(yaw)) return;
  if ('yaw' in boss) boss.yaw = yaw;
  if ('facingYaw' in boss) boss.facingYaw = yaw;
}

function setBossVelocity(boss, vx, vz) {
  if (!boss) return;
  if (boss.vel) {
    boss.vel.x = vx;
    boss.vel.z = vz;
  }
  if ('vx' in boss) boss.vx = vx;
  if ('vz' in boss) boss.vz = vz;
}

function dampBossVelocity(boss, factor) {
  if (!boss) return;
  if (boss.vel) {
    boss.vel.x *= factor;
    boss.vel.z *= factor;
  }
  if ('vx' in boss) boss.vx *= factor;
  if ('vz' in boss) boss.vz *= factor;
}

function moveBossAbsolute(ctx, x, z, yaw, hoverY) {
  const boss = ctx.boss;
  if (!boss) return;
  const clamped = clampPointToArena(readBossPos(boss).x, readBossPos(boss).z, x, z, BANDWIDTH_BLINK_TUNING.arenaSafeRadius);
  if (typeof ctx.blinkBoss === 'function') {
    ctx.blinkBoss(clamped.x, clamped.z, yaw, hoverY);
  } else if (typeof ctx.moveBoss === 'function') {
    const cur = readBossPos(boss);
    ctx.moveBoss(clamped.x - cur.x, clamped.z - cur.z, hoverY);
    setBossYaw(boss, yaw);
  } else {
    if (boss.pos) {
      boss.pos.x = clamped.x;
      boss.pos.z = clamped.z;
      if (typeof hoverY === 'number') boss.pos.y = hoverY;
    }
    boss.x = clamped.x;
    boss.z = clamped.z;
    if (typeof hoverY === 'number') boss.y = hoverY;
    setBossYaw(boss, yaw);
  }
}

/** Where to aim: the opponent. The boss controller only knows his position (ctx.aim), the game engine all of him. */
function aimPoint(ctx) {
  return ctx.target || ctx.aim || null;
}

/** A/D or the left stick as the player sees it: right = +1. (ctx.input.moveX is a map direction, not left/right.) */
function readLateralSteer(ctx, bossYaw) {
  const steerX = Number(ctx.input?.steerX || 0);
  if (Math.abs(steerX) > 0.15) {
    return clamp(steerX, -1, 1);
  }
  // Right-handed Y-up: forward = (sin(y), 0, cos(y)), up = (0, 1, 0) => right = forward x up = (-cos(y), 0, +sin(y))
  const rightX = -Math.cos(bossYaw);
  const rightZ = Math.sin(bossYaw);
  const vx = ctx.boss?.vel?.x ?? ctx.boss?.vx ?? 0;
  const vz = ctx.boss?.vel?.z ?? ctx.boss?.vz ?? 0;
  const latVel = vx * rightX + vz * rightZ;
  if (Math.abs(latVel) > 0.8) {
    return clamp(latVel / 5.0, -1, 1);
  }
  return 0;
}

function wreckPropsAlongSegment(ctx, a, b, radius = 2.4, force = 13.5) {
  const wreckFn = ctx.impulseProps || ctx.wreckPropsInRadius;
  if (typeof wreckFn !== 'function') return;
  const dist = hypot2(b.x - a.x, b.z - a.z);
  const steps = Math.max(2, Math.min(6, Math.ceil(dist / 3.0)));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    wreckFn(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, radius, force);
  }
}

function computeDampedDamage(st, baseDmg) {
  const scale = BANDWIDTH_BLINK_TUNING.multiHitScale[Math.min(st.hitsLanded, BANDWIDTH_BLINK_TUNING.multiHitScale.length - 1)];
  const remainingCap = Math.max(12, BANDWIDTH_BLINK_TUNING.maxTotalCastDamage - st.totalDamageDealt);
  return Math.min(remainingCap, Math.round(baseDmg * scale));
}

function emitSegmentHitbox(ctx, st, a, b, spec, hitGroup) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.max(1.0, hypot2(dx, dz));
  const yaw = yawFromVec(dx, dz, readBossYaw(ctx.boss));

  // IMPORTANT: src/core/physics.js defines 'beam' starting at (x, z) extending +length along yaw!
  ctx.spawnHitbox({
    shape: HITBOX_SHAPE.BEAM,
    x: a.x,
    y: 0.95,
    z: a.z,
    ax: a.x,
    ay: 0.95,
    az: a.z,
    bx: b.x,
    by: 0.95,
    bz: b.z,
    startX: a.x,
    startZ: a.z,
    endX: b.x,
    endZ: b.z,
    yaw,
    length: len,
    range: len,
    width: spec.width,
    radius: spec.width * 0.5,
    height: 2.6,
    offsetForward: 0,
    offsetRight: 0,
    damage: computeDampedDamage(st, spec.damage),
    staminaDamage: spec.staminaDamage,
    poiseDamage: spec.poiseDamage,
    knockback: spec.knockback,
    damageType: DAMAGE_TYPE.SILICON_ENERGY,
    unblockable: false,
    isGrab: false,
    destroysProps: true,
    hitDelaySec: 0,
    durationSec: spec.durationSec ?? 0.14,
    hitGroup,
    antiHealBonus: true,
  });
}

function emitLineTelegraph(ctx, a, b, width, duration, color, isDelayed = false) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.max(1.0, hypot2(dx, dz));
  const yaw = yawFromVec(dx, dz, ctx.boss.yaw);
  const midX = (a.x + b.x) * 0.5;
  const midZ = (a.z + b.z) * 0.5;

  const payload = {
    shape: TELEGRAPH_SHAPE.LINE,
    x: midX,
    z: midZ,
    startX: a.x,
    startZ: a.z,
    endX: b.x,
    endZ: b.z,
    yaw,
    length: len,
    width,
    duration,
    impactIn: duration,
    color,
    followBoss: false,
    lockBeforeActiveSec: 0.12,
    isDelayed,
  };

  if (typeof ctx.publishAiTelegraph === 'function') {
    ctx.publishAiTelegraph(payload);
  } else if (typeof ctx.spawnTelegraph === 'function') {
    ctx.spawnTelegraph(payload);
  }
}

function applySeraphPoseHint(ctx, poseTag, seraphPose) {
  if (ctx && ctx.boss) {
    ctx.boss.seraphPose = seraphPose;
  }
  if (ctx && typeof ctx.setPoseHint === 'function') {
    ctx.setPoseHint(poseTag);
  } else if (ctx && ctx.boss) {
    ctx.boss.poseHint = poseTag;
  }
}

// ============================================================================
// PER-CAST INSTANCE STATE (Stored cleanly in ctx.boss.activeAttack.custom / ctx.scratch)
// ============================================================================

// Module-level weak reference to most recent live cast state so browser VFX mirrors
// (when simState is a plain snapshot without bossController.attackContext) stay 100% synced!
let _lastLiveState = null;

function getCustomState(ctx) {
  if (ctx && typeof ctx === 'object' && !ctx.scratch && ctx.custom) {
    // Bridge BossController.attackContext.custom -> .scratch for GameEngine._buildPluginAttackContext!
    ctx.scratch = ctx.custom;
  }
  const bag =
    (ctx && ctx.boss && ctx.boss.activeAttack && ctx.boss.activeAttack.custom) ||
    (ctx && ctx.custom) ||
    (ctx && ctx.scratch) ||
    (ctx ? (ctx.custom = {}) : {});
  if (!bag.__bandwidthBlink) {
    bag.__bandwidthBlink = {
      subStage: 'windup_1',     // windup_1 | blink_1 | pivot_1 | blink_2 | pivot_2 | blink_3 | charge_detonate | detonate | recovery | shorted
      activeElapsed: 0,
      timeline: BANDWIDTH_BLINK_TUNING.tapTimeline,
      isHeldCadence: false,
      flankSign: 1,
      nodes: [],                // [{x, z, yaw, arrivedAt}] — up to 4: P0, P1, P2, P3
      plannedNext: null,        // {x, z, yaw, length}
      sightlineLocked: false,
      conduits: [],             // [{a, b, progress, charge, detonated, fade, blinkIndex}]
      afterimages: [],          // [{x, y, z, yaw, alpha, dissolve, blinkIndex}]
      triangulation: null,      // computeTriangulation() result
      blinksStarted: [false, false, false],
      blinksFinished: [false, false, false],
      geHitboxEmitted: [false, false, false],
      geDetonateEmitted: false,
      pivotsTelegraphed: [false, false],
      conduitTelegraphSent: false,
      detonated: false,
      shortCircuited: false,
      hitsLanded: 0,
      totalDamageDealt: 0,
      saturationTriggered: false,
      baseHoverY: WORLD?.BOSS_P2_HOVER_Y ?? 0.6,
      pose: {
        hoverY: BANDWIDTH_BLINK_TUNING.hoverHeight,
        wingFormation: 'cocoon',
        wingSpread: 0.35,
        fanSpeed: 3.0,
        halberdGlow: 1.5,
        halberdGlowColor: 0x00ff88,
        twinHalberd: true,
        coreCharge: 0.6,
        overheat: 0.0,
        telegraph: 0.4,
        telegraphColor: 0x00f0a8,
        dissolveAlpha: 1.0,
        emissiveBoost: 1.2,
      },
    };
  }
  return bag.__bandwidthBlink;
}

/**
 * Emit real GameEngine hitboxes (when invoked via GameEngine._buildPluginAttackContext,
 * identified by typeof ctx.wasEmitted === 'function') without double-stepping BossController state.
 */
function syncGameEngineHitboxes(ctx, st) {
  if (!st || st.shortCircuited) return;

  // Emit each blink's swept BEAM hitbox into GameEngine.activeHitboxes once per blink!
  for (let i = 0; i < 3; i++) {
    if (st.blinksStarted[i] && !st.geHitboxEmitted[i]) {
      const fromNode = st.nodes[i];
      const toNode = st.nodes[i + 1];
      if (fromNode && toNode) {
        st.geHitboxEmitted[i] = true;
        const spec = i === 0
          ? BANDWIDTH_BLINK_TUNING.blink1
          : (i === 1 ? BANDWIDTH_BLINK_TUNING.blink2 : BANDWIDTH_BLINK_TUNING.blink3);
        emitSegmentHitbox(ctx, st, fromNode, toNode, { ...spec, durationSec: i === 2 ? 0.15 : 0.13 }, `p2_blink_${i + 1}`);
      }
    }
  }

  // Emit Synchronized Packet Flush (all 3 conduits + Triangulation Saturation) once!
  if (st.detonated && !st.geDetonateEmitted) {
    st.geDetonateEmitted = true;
    for (let i = 0; i < st.conduits.length; i++) {
      const seg = st.conduits[i];
      const dx = seg.b.x - seg.a.x;
      const dz = seg.b.z - seg.a.z;
      const len = hypot2(dx, dz);
      let a = seg.a;
      let b = seg.b;
      if (len > 1.5) {
        const inset = 0.34 / len;
        a = { x: seg.a.x + dx * inset, z: seg.a.z + dz * inset };
        b = { x: seg.b.x - dx * inset, z: seg.b.z - dz * inset };
      }
      emitSegmentHitbox(ctx, st, a, b, { ...BANDWIDTH_BLINK_TUNING.conduitFlush, durationSec: 0.18 }, 'p2_bandwidth_packet_flush');
    }
    const tri = st.triangulation;
    if (tri && tri.valid) {
      ctx.spawnHitbox({
        shape: HITBOX_SHAPE.CYLINDER,
        x: tri.center.x,
        y: 0.0,
        z: tri.center.z,
        yaw: readBossYaw(ctx.boss),
        radius: tri.radius,
        height: 3.4,
        offsetForward: 0,
        offsetRight: 0,
        damage: computeDampedDamage(st, BANDWIDTH_BLINK_TUNING.saturationSurge.damage),
        staminaDamage: BANDWIDTH_BLINK_TUNING.saturationSurge.staminaDamage,
        poiseDamage: BANDWIDTH_BLINK_TUNING.saturationSurge.poiseDamage,
        knockback: BANDWIDTH_BLINK_TUNING.saturationSurge.knockback,
        damageType: DAMAGE_TYPE.SILICON_ENERGY,
        unblockable: false,
        isGrab: false,
        destroysProps: true,
        hitDelaySec: 0,
        durationSec: 0.20,
        hitGroup: 'p2_bandwidth_saturation',
        isTriangulationSaturation: true,
      });
    }
  }
}

function updateConduitCharges(st, chargeVal, detonateFlag = false, fadeVal = 1.0) {
  for (let i = 0; i < st.conduits.length; i++) {
    st.conduits[i].charge = chargeVal;
    st.conduits[i].detonated = detonateFlag;
    st.conduits[i].fade = fadeVal;
  }
}

// ============================================================================
// CORE ATTACK DEFINITION (Contract-compliant + P2 Registry + Spec Compliant)
// ============================================================================

export const attack = {
  id: 'p2_bandwidth_blink',
  name: 'Bandwidth Blink Triple-Pierce',
  shortName: 'Bandwidth Blink',
  subtitle: 'PRISMLINK 1.8 TB/s // FULL-DUPLEX SEVERANCE',
  phase: 2,
  slot: 'EXEC_HOLD',
  charterSlot: 'slot5_hold',
  legacySlot: 'LIGHT_FORWARD',
  slotAliases: ['EXEC_HOLD', 'slot5_hold', 'LIGHT_FORWARD', 'light_fwd'],
  category: 'combo',
  shortDesc: '3 steerable PrismLink teleport slashes carving a charged lightning triangle; hold to shift cadence.',

  // Core frame timings & canonical metadata (seconds @ 60Hz — aligned to notes/soulslike-combat-spec.md)
  windupSec: BANDWIDTH_BLINK_TUNING.windupSec,
  activeSec: BANDWIDTH_BLINK_TUNING.activeSec,
  recoverySec: BANDWIDTH_BLINK_TUNING.recoverySec,
  cooldownSec: BANDWIDTH_BLINK_TUNING.cooldownSec,
  heatCost: BANDWIDTH_BLINK_TUNING.heatCost,
  damage: BANDWIDTH_BLINK_TUNING.blink3.damage,
  poiseDamage: BANDWIDTH_BLINK_TUNING.blink3.poiseDamage,
  staminaDamage: BANDWIDTH_BLINK_TUNING.blink3.staminaDamage,
  overclockGain: BANDWIDTH_BLINK_TUNING.overclockGain,
  overclockCost: 0,

  // Hold-to-Delay (Margit timing) — top-level holdMaxSec mirrors holdWindow for GameEngine!
  holdMaxSec: 0.42,
  holdWindow: {
    minSec: 0.0,
    maxSec: 0.42,
    trackRateRad: 2.4,
    bonusDamageMult: 1.12,
  },

  // AI / WorkLink Call-Learning & Tactical Tags
  minRange: 3.0,
  maxRange: 15.0,
  trackingSpeedMult: 0.62,
  hyperArmor: 0.72,
  hasHyperArmor: true,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  maxComboSteps: 1,
  tags: [
    'gap-closer',
    'teleport',
    'multi-hit',
    'delayed-hazard',
    'anti-heal',
    'roll-catch',
    'optical-fiber',
    'triangulation',
  ],
  worklinkTags: [
    'gap_closer',
    'blink',
    'multi_beat',
    'delayed_detonation',
    'anti_heal',
    'triangulation_trap',
  ],

  // Declarative default telegraph for Blink 1
  telegraph: {
    shape: TELEGRAPH_SHAPE.LINE,
    length: 13.0,
    width: BANDWIDTH_BLINK_TUNING.blink1.width,
    offsetForward: 6.5,
    followBoss: true,
    lockBeforeActiveSec: BANDWIDTH_BLINK_TUNING.lockBeforeBlink1Sec,
    color: '#00f0a8',
  },

  // Dynamic per-blink & Packet Flush hitboxes emitted cleanly via onTick
  hitboxes: [],

  // Animation, Voice & Audio IDs (aligned with @23 boss-anim.js, @90 voice, & @92 sfx-boss-manifest.js)
  animId: 'p2_bandwidth_blink',
  voiceKey: 'boss_p2_10_blink',
  voiceKeys: ['boss_p2_10_blink', 'boss_p2_10_blink_alt'],
  sfxWindup: 'boss_telegraph_light',
  sfxActive: 'p2_10_bandwidth_blink',
  sfxDetonate: 'p2_10_bandwidth_detonate',
  sfxRecovery: 'p2_09_thermal_vent',
  sfxImpact: 'boss_hit_heavy',

  worklinkMeta: {
    visualFamily: 'optical_blink_pierce',
    counterHint: 'Roll perpendicular to the white-gold lock flash, then step clear of the 3 glowing cables before Packet Flush!',
    chatCallouts: [
      'Watch the 3rd blink — he is drawing a PrismLink triangle around you!',
      'Wait for the gold laser lock flash before rolling, then get outside the cables!',
      'He held the blink cadence — do NOT panic-roll when the wings fold!',
      'Break his poise before Packet Flush to drop the optical link!',
    ],
  },

  // --------------------------------------------------------------------------
  // LIFECYCLE HOOK 1: WINDUP (Carrier Lock-On)
  // --------------------------------------------------------------------------
  onWindup(ctx) {
    if (!ctx || !ctx.boss) return;
    const st = getCustomState(ctx);
    const boss = ctx.boss;
    const bPos = readBossPos(boss);
    const bYaw = readBossYaw(boss);

    st.subStage = 'windup_1';
    st.activeElapsed = 0;
    st.sightlineLocked = false;
    st.shortCircuited = false;
    st.detonated = false;
    st.conduitTelegraphSent = false;
    st.blinksStarted = [false, false, false];
    st.blinksFinished = [false, false, false];
    st.geHitboxEmitted = [false, false, false];
    st.geDetonateEmitted = false;
    st.pivotsTelegraphed = [false, false];
    st.hitsLanded = 0;
    st.totalDamageDealt = 0;
    st.saturationTriggered = false;
    st.baseHoverY = bPos.y || WORLD?.BOSS_P2_HOVER_Y || 0.6;
    _lastLiveState = st;

    const steer = readLateralSteer(ctx, bYaw);
    if (Math.abs(steer) > 0.2) {
      // +yaw is CCW (left), so steering right (steer > 0) uses negative yaw offset (-1)
      st.flankSign = steer >= 0 ? -1 : 1;
    } else {
      st.flankSign = (typeof ctx.rand === 'function' ? ctx.rand() : 0.5) >= 0.5 ? 1 : -1;
    }

    const p0 = { x: bPos.x, z: bPos.z, yaw: bYaw, arrivedAt: 0 };
    st.nodes = [p0];
    st.conduits = [];
    st.afterimages = [];
    st.triangulation = null;

    const flankRad = st.flankSign * (Math.abs(steer) > 0.2 ? 0.42 * Math.abs(steer) : 0.22);
    st.plannedNext = planBlinkEndpoint(
      p0,
      aimPoint(ctx),
      bYaw,
      flankRad,
      BANDWIDTH_BLINK_TUNING.blink1Overshoot,
      BANDWIDTH_BLINK_TUNING.minBlinkDist,
      BANDWIDTH_BLINK_TUNING.maxBlinkDist
    );

    Object.assign(st.pose, {
      hoverY: BANDWIDTH_BLINK_TUNING.hoverHeight,
      wingFormation: 'cocoon',
      wingSpread: 0.30,
      fanSpeed: 3.4,
      halberdGlow: 1.8,
      halberdGlowColor: 0x00f0a8,
      twinHalberd: true,
      coreCharge: 0.7,
      overheat: 0.0,
      telegraph: 0.65,
      telegraphColor: 0x00f0a8,
      dissolveAlpha: 1.0,
      emissiveBoost: 1.4,
    });
    applySeraphPoseHint(ctx, 'p2_bandwidth_blink_lance', st.pose);

    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx('boss_telegraph_light', { pos: { x: bPos.x, y: bPos.y, z: bPos.z }, pitch: 1.28 });
    }
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('p2_bandwidth_lock', {
        blinkIndex: 0,
        from: p0,
        to: st.plannedNext,
        locked: false,
      });
    }
  },

  // --------------------------------------------------------------------------
  // LIFECYCLE HOOK 2: ACTIVE START (Commit Cadence & Launch Blink 1)
  // --------------------------------------------------------------------------
  onActive(ctx) {
    if (!ctx || !ctx.boss) return;
    const isGameEngineCtx = typeof ctx.wasEmitted === 'function';
    const st = isGameEngineCtx
      ? (ctx.scratch?.__bandwidthBlink || _lastLiveState || getCustomState(ctx))
      : getCustomState(ctx);
    _lastLiveState = st;

    if (isGameEngineCtx) {
      // BossController already ran beginBlink(0); mirror real BEAM hitbox into GameEngine!
      if (!st.blinksStarted[0]) {
        beginBlink(ctx, st, 0);
        st.geHitboxEmitted[0] = true;
      } else {
        syncGameEngineHitboxes(ctx, st);
      }
      return;
    }

    st.activeElapsed = 0;
    const holdDur = Number(ctx.input?.holdDuration ?? ctx.delayHeldSec ?? 0);
    st.isHeldCadence = holdDur >= 0.14;
    st.timeline = st.isHeldCadence
      ? BANDWIDTH_BLINK_TUNING.heldTimeline
      : BANDWIDTH_BLINK_TUNING.tapTimeline;

    beginBlink(ctx, st, 0);
  },

  // --------------------------------------------------------------------------
  // LIFECYCLE HOOK 3: 60Hz FIXED SIMULATION TICK (Pure deterministic JS!)
  // --------------------------------------------------------------------------
  onTick(ctx) {
    if (!ctx || !ctx.boss) return;
    const isGameEngineCtx = typeof ctx.wasEmitted === 'function';
    if (isGameEngineCtx) {
      const stGe = ctx.scratch?.__bandwidthBlink || _lastLiveState;
      if (stGe) syncGameEngineHitboxes(ctx, stGe);
      return;
    }

    const st = getCustomState(ctx);
    _lastLiveState = st;
    if (st.shortCircuited) return;

    const boss = ctx.boss;
    const bPos = readBossPos(boss);
    const bYaw = readBossYaw(boss);
    const activeAtk = boss.activeAttack;
    const stage =
      (activeAtk && activeAtk.stage) ||
      (boss && (boss.state || boss.actionState)) ||
      ctx.stage ||
      (ctx.elapsed < BANDWIDTH_BLINK_TUNING.windupSec ? 'WINDUP' : 'ACTIVE');

    // ---------------- WINDUP STAGE (Carrier Lock-On + Margit Hold-Delay) ----------------
    if (stage === 'WINDUP' || stage === 'WINDUP_HOLD') {
      const holdDur = Number(ctx.input?.holdDuration ?? ctx.delayHeldSec ?? 0);
      const totalWindup = (activeAtk ? activeAtk.windupSec : BANDWIDTH_BLINK_TUNING.windupSec) + holdDur;
      const timeRemaining = Math.max(0, totalWindup - (ctx.elapsed || 0));
      const isHeld = holdDur >= 0.14 || stage === 'WINDUP_HOLD';

      const targetY = BANDWIDTH_BLINK_TUNING.hoverHeight;
      const nextY = bPos.y + (targetY - bPos.y) * Math.min(1, (ctx.dt || 1 / 60) * 10);
      if (typeof ctx.setBossHoverY === 'function') ctx.setBossHoverY(nextY);
      else boss.y = nextY;

      dampBossVelocity(boss, 0.84);
      boss.tiltX = -0.24;

      if (st.nodes.length === 0) {
        st.nodes.push({ x: bPos.x, z: bPos.z, yaw: bYaw, arrivedAt: 0 });
      } else {
        st.nodes[0].x = bPos.x;
        st.nodes[0].z = bPos.z;
      }

      // Fair tracking: smoothly tracks target UNTIL lockBeforeBlink1Sec, then HARD-LOCKS!
      if (timeRemaining > BANDWIDTH_BLINK_TUNING.lockBeforeBlink1Sec) {
        const steer = readLateralSteer(ctx, bYaw);
        if (Math.abs(steer) > 0.25) st.flankSign = steer >= 0 ? -1 : 1;
        const flankRad = st.flankSign * (Math.abs(steer) > 0.2 ? 0.44 * Math.abs(steer) : 0.22);
        st.plannedNext = planBlinkEndpoint(
          st.nodes[0],
          aimPoint(ctx),
          bYaw,
          flankRad,
          BANDWIDTH_BLINK_TUNING.blink1Overshoot,
          BANDWIDTH_BLINK_TUNING.minBlinkDist,
          BANDWIDTH_BLINK_TUNING.maxBlinkDist
        );
        setBossYaw(boss, st.plannedNext.yaw);
      } else if (!st.sightlineLocked) {
        st.sightlineLocked = true;
        emitLineTelegraph(
          ctx,
          st.nodes[0],
          st.plannedNext,
          BANDWIDTH_BLINK_TUNING.blink1.width,
          Math.max(0.12, timeRemaining + 0.03),
          isHeld ? '#ffc845' : '#fff0b5',
          isHeld
        );
        if (typeof ctx.emitVfx === 'function') {
          ctx.emitVfx('p2_bandwidth_lock', {
            blinkIndex: 0,
            from: st.nodes[0],
            to: st.plannedNext,
            locked: true,
            isHeldDelay: isHeld,
          });
        }
        if (typeof ctx.emitSfx === 'function') {
          ctx.emitSfx('boss_telegraph_light', { pos: { x: bPos.x, y: bPos.y, z: bPos.z }, pitch: 1.65, volume: 0.72 });
        }
      }

      Object.assign(st.pose, {
        hoverY: nextY,
        wingFormation: 'cocoon',
        wingSpread: clamp(0.32 - ((ctx.elapsed || 0) / Math.max(0.2, totalWindup)) * 0.14, 0.16, 0.38),
        fanSpeed: 3.2 + Math.min(3.0, holdDur * 5.0),
        halberdGlow: st.sightlineLocked ? 3.2 : (isHeld ? 2.6 : 1.9),
        halberdGlowColor: st.sightlineLocked ? 0xfff0b5 : (isHeld ? 0xffc845 : 0x00f0a8),
        twinHalberd: true,
        coreCharge: st.sightlineLocked ? 1.35 : 0.85,
        overheat: isHeld ? 0.35 : 0.0,
        telegraph: st.sightlineLocked ? 1.4 : 0.75,
        telegraphColor: st.sightlineLocked ? 0xfff0b5 : (isHeld ? 0xffc845 : 0x00f0a8),
        dissolveAlpha: 1.0,
        emissiveBoost: st.sightlineLocked ? 2.6 : 1.5,
      });
      applySeraphPoseHint(ctx, st.sightlineLocked ? 'p2_bandwidth_blink_locked' : 'p2_bandwidth_blink_lance', st.pose);
      return;
    }

    // ---------------- ACTIVE STAGE (3 Optical Blinks + Synchronized Packet Flush) ----------------
    if (stage === 'ACTIVE') {
      st.activeElapsed += ctx.dt || 1 / 60;
      const t = st.activeElapsed;
      const tl = st.timeline;

      // 1. BLINK 1 TRAVEL (P0 -> P1)
      if (t >= tl.b1Start && t < tl.b1End) {
        if (!st.blinksStarted[0]) beginBlink(ctx, st, 0);
        stepBlinkTravel(ctx, st, 0, (t - tl.b1Start) / (tl.b1End - tl.b1Start));
        return;
      }
      if (t >= tl.b1End && !st.blinksFinished[0]) {
        finishBlink(ctx, st, 0);
      }

      // 2. PIVOT 1 (P1 -> plan P2 across opposite flank!)
      if (t >= tl.b1End && t < tl.b2Start) {
        stepPivot(ctx, st, 1, t - tl.b1End, tl.b2Start - tl.b1End, BANDWIDTH_BLINK_TUNING.lockBeforeBlink2Sec);
        updateConduitCharges(st, clamp(0.28 + ((t - tl.b1End) / (tl.detonateStart - tl.b1End)) * 0.26, 0, 1));
        return;
      }

      // 3. BLINK 2 TRAVEL (P1 -> P2)
      if (t >= tl.b2Start && t < tl.b2End) {
        if (!st.blinksStarted[1]) beginBlink(ctx, st, 1);
        stepBlinkTravel(ctx, st, 1, (t - tl.b2Start) / (tl.b2End - tl.b2Start));
        return;
      }
      if (t >= tl.b2End && !st.blinksFinished[1]) {
        finishBlink(ctx, st, 1);
      }

      // 4. PIVOT 2 (P2 -> plan P3 closing Optical Triangle / Cross-Mesh!)
      if (t >= tl.b2End && t < tl.b3Start) {
        stepPivot(ctx, st, 2, t - tl.b2End, tl.b3Start - tl.b2End, BANDWIDTH_BLINK_TUNING.lockBeforeBlink3Sec);
        updateConduitCharges(st, clamp(0.48 + ((t - tl.b2End) / (tl.detonateStart - tl.b2End)) * 0.25, 0, 1));
        return;
      }

      // 5. BLINK 3 TRAVEL (P2 -> P3)
      if (t >= tl.b3Start && t < tl.b3End) {
        if (!st.blinksStarted[2]) beginBlink(ctx, st, 2);
        stepBlinkTravel(ctx, st, 2, (t - tl.b3Start) / (tl.b3End - tl.b3Start));
        return;
      }
      if (t >= tl.b3End && !st.blinksFinished[2]) {
        finishBlink(ctx, st, 2);
      }

      // 6. CONDUIT OVERCHARGE BEAT (0.35s fair escape window before Packet Flush!)
      if (t >= tl.b3End && t < tl.detonateStart) {
        st.subStage = 'charge_detonate';
        const frac = clamp((t - tl.b3End) / Math.max(0.05, tl.detonateStart - tl.b3End), 0, 1);
        updateConduitCharges(st, 0.72 + frac * 0.28, false, 1.0);

        dampBossVelocity(boss, 0.80);
        boss.tiltX *= 0.85;
        boss.tiltZ *= 0.85;

        Object.assign(st.pose, {
          hoverY: bPos.y,
          wingFormation: 'hex_halo',
          wingSpread: 1.0 + frac * 0.45,
          fanSpeed: 5.5 + frac * 2.5,
          halberdGlow: 2.8 + frac * 0.7,
          halberdGlowColor: 0xffc845,
          twinHalberd: true,
          coreCharge: 1.1 + frac * 0.4,
          overheat: 0.3 + frac * 0.5,
          telegraph: 1.2 + frac * 0.3,
          telegraphColor: 0xffc845,
          dissolveAlpha: 1.0,
          emissiveBoost: 2.5 + frac * 1.4,
        });
        applySeraphPoseHint(ctx, 'p2_bandwidth_blink_charge', st.pose);

        if (!st.conduitTelegraphSent) {
          st.conduitTelegraphSent = true;
          const chargeDur = tl.detonateStart - tl.b3End;
          for (let i = 0; i < st.conduits.length; i++) {
            emitLineTelegraph(
              ctx,
              st.conduits[i].a,
              st.conduits[i].b,
              BANDWIDTH_BLINK_TUNING.conduitFlush.width,
              chargeDur,
              '#ffae38',
              true
            );
          }
          st.triangulation = computeTriangulation(st.nodes, aimPoint(ctx));
          if (st.triangulation && st.triangulation.valid) {
            const triPayload = {
              shape: TELEGRAPH_SHAPE.TRIANGLE,
              x: st.triangulation.center.x,
              z: st.triangulation.center.z,
              yaw: bYaw,
              radius: st.triangulation.radius,
              duration: chargeDur,
              impactIn: chargeDur,
              color: '#4cff1a',
              followBoss: false,
              isDelayed: true,
            };
            if (typeof ctx.publishAiTelegraph === 'function') ctx.publishAiTelegraph(triPayload);
            else if (typeof ctx.spawnTelegraph === 'function') ctx.spawnTelegraph(triPayload);
          }
          if (typeof ctx.emitSfx === 'function') {
            ctx.emitSfx('boss_telegraph_heavy', { pos: { x: bPos.x, y: bPos.y, z: bPos.z }, pitch: 1.45, volume: 0.78 });
          }
        }
        return;
      }

      // 7. SYNCHRONIZED PACKET FLUSH (All 3 trails + Triangulation Saturation erupt!)
      if (t >= tl.detonateStart) {
        st.subStage = 'detonate';
        const detFrac = clamp((t - tl.detonateStart) / Math.max(0.05, tl.detonateEnd - tl.detonateStart), 0, 1);
        updateConduitCharges(st, 1.0, true, 1.0 - detFrac * 0.35);

        for (let i = 0; i < st.afterimages.length; i++) {
          st.afterimages[i].dissolve = Math.min(1, detFrac * 1.45);
          st.afterimages[i].alpha = Math.max(0, 1 - detFrac * 1.35);
        }

        if (!st.detonated) {
          triggerSynchronizedPacketFlush(ctx, st);
        }

        Object.assign(st.pose, {
          wingFormation: 'x_flare',
          wingSpread: 1.55,
          fanSpeed: 7.5 * (1 - detFrac * 0.4),
          halberdGlow: 3.5 * (1 - detFrac * 0.5),
          halberdGlowColor: 0xfff0b5,
          twinHalberd: true,
          coreCharge: 1.5 * (1 - detFrac * 0.5),
          overheat: 0.9,
          telegraph: 0.0,
          dissolveAlpha: 1.0,
          emissiveBoost: 3.8 * (1 - detFrac * 0.45),
        });
        applySeraphPoseHint(ctx, 'p2_bandwidth_blink_flush', st.pose);
      }
      return;
    }

    // ---------------- RECOVERY STAGE (Thermal Sync / Port Flush — Honest Punish Window!) ----------------
    if (stage === 'RECOVERY') {
      st.subStage = 'recovery';
      const recElapsed = (activeAtk && activeAtk.stageElapsed) ?? ctx.stageElapsed ?? boss.stateTime ?? 0;
      const recFrac = clamp(recElapsed / Math.max(0.1, BANDWIDTH_BLINK_TUNING.recoverySec), 0, 1);

      const nextY = bPos.y + (st.baseHoverY - bPos.y) * Math.min(1, (ctx.dt || 1 / 60) * 5.5);
      if (typeof ctx.setBossHoverY === 'function') ctx.setBossHoverY(nextY);
      else boss.y = nextY;

      dampBossVelocity(boss, 0.85);
      boss.tiltX *= 0.85;
      boss.tiltZ *= 0.85;

      Object.assign(st.pose, {
        hoverY: nextY,
        wingFormation: 'normal',
        wingSpread: 1.42 - recFrac * 0.42, // Wide open venting radiator fins (unmistakable punish tell!)
        fanSpeed: Math.max(0.8, 3.2 * (1 - recFrac)),
        halberdGlow: Math.max(0.4, 1.4 * (1 - recFrac)),
        halberdGlowColor: 0x00ff88,
        twinHalberd: recFrac < 0.35,
        coreCharge: Math.max(0.0, 0.5 * (1 - recFrac)),
        overheat: Math.max(0.0, 1.25 * (1 - recFrac)),
        telegraph: 0.0,
        dissolveAlpha: 1.0,
        emissiveBoost: Math.max(0.2, 1.2 * (1 - recFrac)),
      });
      applySeraphPoseHint(ctx, 'p2_bandwidth_blink_vent', st.pose);

      const emberFade = clamp(1 - recElapsed / 0.55, 0, 1);
      updateConduitCharges(st, emberFade * 0.5, false, emberFade);
      for (let i = 0; i < st.afterimages.length; i++) {
        st.afterimages[i].alpha = 0;
      }
    }
  },

  // --------------------------------------------------------------------------
  // LIFECYCLE HOOK 4: RECOVERY START
  // --------------------------------------------------------------------------
  onRecovery(ctx) {
    if (!ctx || !ctx.boss) return;
    const st = getCustomState(ctx);
    if (st.shortCircuited) return;
    st.subStage = 'recovery';
    if (!st.detonated && st.conduits.length > 0) {
      triggerSynchronizedPacketFlush(ctx, st);
    }
    const bPos = readBossPos(ctx.boss);
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx('p2_09_thermal_vent', { pos: bPos, pitch: 1.15, volume: 0.62 });
    }
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('p2_thermal_vent', {
        pos: bPos,
        yaw: readBossYaw(ctx.boss),
        intensity: st.saturationTriggered ? 1.0 : 0.72,
      });
    }
  },

  // --------------------------------------------------------------------------
  // LIFECYCLE HOOK 5: ON HIT (Anti-Heal Flask Shatter + Multi-Hit Cap Tracking!)
  // --------------------------------------------------------------------------
  onHit(ctx, hitResult) {
    const st = getCustomState(ctx);
    st.hitsLanded += 1;
    const dealt = Number(hitResult?.damage ?? 45);
    st.totalDamageDealt += Math.max(0, dealt);

    // ANTI-HEAL INTERCEPT: Shatter Espresso Flask mid-sip (+4s anti-heal static!)
    const wasHealing = Boolean(ctx.target && (ctx.target.isHealing || ctx.target.actionState === 'HEALING'));
    if (wasHealing && typeof ctx.shatterTargetFlask === 'function') {
      ctx.shatterTargetFlask(4.0);
    }

    if (typeof ctx.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(wasHealing ? 0.44 : 0.24, wasHealing ? 4.5 : 2.2);
    }
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx(st.detonated ? 'boss_hit_heavy' : 'boss_hit_light', {
        pos: ctx.target ? { x: ctx.target.x, y: 1.1, z: ctx.target.z } : { x: ctx.boss.x, y: 1.1, z: ctx.boss.z },
        pitch: 1.0 + st.hitsLanded * 0.08,
      });
    }
    if (typeof ctx.emitVfx === 'function' && ctx.target) {
      ctx.emitVfx('p2_bandwidth_impact', {
        pos: { x: ctx.target.x, y: 1.15, z: ctx.target.z },
        isHealIntercept: wasHealing,
        hitNumber: st.hitsLanded,
        isRollCatch: Boolean(hitResult && hitResult.isRollCatch),
      });
    }
  },

  // --------------------------------------------------------------------------
  // LIFECYCLE HOOK 6: WINDUP FEINT (Optical Decoy Bait for WorkLink Learners!)
  // --------------------------------------------------------------------------
  onFeint(ctx) {
    const st = getCustomState(ctx);
    st.subStage = 'shorted';
    updateConduitCharges(st, 0, false, 0);
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('p2_bandwidth_feint', {
        pos: { x: ctx.boss.x, y: ctx.boss.y, z: ctx.boss.z },
        yaw: ctx.boss.yaw,
        to: st.plannedNext,
      });
    }
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx('boss_telegraph_light', { pos: { x: ctx.boss.x, y: ctx.boss.y, z: ctx.boss.z }, pitch: 0.72, volume: 0.55 });
    }
  },

  // --------------------------------------------------------------------------
  // LIFECYCLE HOOK 7: STAGGER CANCEL (Poise Break Short-Circuits Un-Popped Trails!)
  // --------------------------------------------------------------------------
  onStaggerCancel(ctx) {
    const st = getCustomState(ctx);
    if (st.detonated) return;
    st.shortCircuited = true;
    st.subStage = 'shorted';
    updateConduitCharges(st, 0, false, 0);
    for (let i = 0; i < st.afterimages.length; i++) {
      st.afterimages[i].alpha = 0;
    }
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('p2_bandwidth_packet_loss', {
        pos: { x: ctx.boss.x, y: ctx.boss.y, z: ctx.boss.z },
        calloutText: 'PRISMLINK DROPPED — PACKET LOSS!',
      });
    }
  },

  // --------------------------------------------------------------------------
  // BESPOKE THREE.JS + CUSTOM GLSL VISUAL FACTORY (DUAL-HOST SAFE!)
  // Works identically with VFXManager (@16: ctx.rootGroup + ctx) AND P2Registry (@38: returned ctrl)!
  // --------------------------------------------------------------------------
  createVisuals(THREE, renderCtx) {
    return createBandwidthBlinkVisuals(THREE, renderCtx);
  },

  updateVisuals(THREE, ctxOrVis, simState, dt, explicitVis) {
    updateBandwidthBlinkVisuals(THREE, ctxOrVis, simState, dt, explicitVis);
  },

  disposeVisuals(arg1, arg2) {
    disposeBandwidthBlinkVisuals(arg1, arg2);
  },
};

// ============================================================================
// INTERNAL BLINK & PACKET FLUSH SIM HELPERS
// ============================================================================

function beginBlink(ctx, st, idx) {
  const boss = ctx.boss;
  const bPos = readBossPos(boss);
  const bYaw = readBossYaw(boss);
  st.blinksStarted[idx] = true;
  st.subStage = idx === 0 ? 'blink_1' : (idx === 1 ? 'blink_2' : 'blink_3');

  const fromNode = st.nodes[idx] || { x: bPos.x, z: bPos.z, yaw: bYaw };
  const dest = st.plannedNext || planBlinkEndpoint(
    fromNode,
    aimPoint(ctx),
    bYaw,
    0,
    4.0,
    BANDWIDTH_BLINK_TUNING.minBlinkDist,
    BANDWIDTH_BLINK_TUNING.maxBlinkDist
  );

  const toNode = { x: dest.x, z: dest.z, yaw: dest.yaw, arrivedAt: st.activeElapsed };
  st.nodes[idx + 1] = toNode;
  setBossYaw(boss, dest.yaw);

  // Hardlight Seraph Afterimage left frozen at departure node
  st.afterimages.push({
    x: fromNode.x,
    y: BANDWIDTH_BLINK_TUNING.hoverHeight,
    z: fromNode.z,
    yaw: dest.yaw,
    alpha: 0.94,
    dissolve: 0.0,
    blinkIndex: idx,
  });

  // Optical-Fiber Conduit tethered between P_idx and P_{idx+1}
  st.conduits.push({
    a: { x: fromNode.x, z: fromNode.z },
    b: { x: toNode.x, z: toNode.z },
    progress: 0,
    charge: 0.25 + idx * 0.16,
    detonated: false,
    fade: 1.0,
    blinkIndex: idx,
  });

  // Swept optical-fiber slash hitbox along P_idx -> P_{idx+1}
  const spec = idx === 0
    ? BANDWIDTH_BLINK_TUNING.blink1
    : (idx === 1 ? BANDWIDTH_BLINK_TUNING.blink2 : BANDWIDTH_BLINK_TUNING.blink3);
  emitSegmentHitbox(ctx, st, fromNode, toNode, { ...spec, durationSec: idx === 2 ? 0.15 : 0.13 }, `p2_blink_${idx + 1}`);

  // Slice arena furniture/monitors along the optical corridor!
  wreckPropsAlongSegment(ctx, fromNode, toNode, 2.2 + idx * 0.2, 12.0 + idx * 2.5);

  if (typeof ctx.emitSfx === 'function') {
    ctx.emitSfx('p2_10_bandwidth_blink', {
      pos: { x: fromNode.x, y: BANDWIDTH_BLINK_TUNING.hoverHeight, z: fromNode.z },
      pitch: 0.96 + idx * 0.14,
      volume: 0.92,
    });
  }
  if (typeof ctx.addCameraTrauma === 'function') {
    ctx.addCameraTrauma(0.18 + idx * 0.07, 2.5 + idx * 1.2);
  }
  if (typeof ctx.emitVfx === 'function') {
    ctx.emitVfx('p2_bandwidth_blink_dash', {
      blinkIndex: idx,
      from: fromNode,
      to: toNode,
      yaw: dest.yaw,
    });
  }
}

function stepBlinkTravel(ctx, st, idx, rawProgress) {
  const boss = ctx.boss;
  const fromNode = st.nodes[idx];
  const toNode = st.nodes[idx + 1];
  if (!fromNode || !toNode) return;

  const u = clamp(rawProgress, 0, 1);
  const eased = 1 - Math.pow(1 - u, 2.4);
  const prev = readBossPos(boss);

  const nextX = fromNode.x + (toNode.x - fromNode.x) * eased;
  const nextZ = fromNode.z + (toNode.z - fromNode.z) * eased;
  const nextY = BANDWIDTH_BLINK_TUNING.hoverHeight + Math.sin(u * Math.PI) * 0.28;

  moveBossAbsolute(ctx, nextX, nextZ, toNode.yaw, nextY);
  const dtSafe = Math.max(ctx.dt || 1 / 60, 1e-4);
  setBossVelocity(boss, (nextX - prev.x) / dtSafe, (nextZ - prev.z) / dtSafe);
  boss.tiltX = -0.38;
  boss.tiltZ = (idx % 2 === 0 ? 1 : -1) * 0.24 * st.flankSign;

  Object.assign(st.pose, {
    hoverY: nextY,
    wingFormation: 'cocoon',
    wingSpread: 0.18,
    fanSpeed: 7.8,
    halberdGlow: 3.4,
    halberdGlowColor: idx === 2 ? 0xffc845 : 0x14e8ff,
    twinHalberd: true,
    coreCharge: 1.4,
    overheat: 0.25 + idx * 0.15,
    telegraph: 0.0,
    dissolveAlpha: u < 0.78 ? 0.14 : clamp((u - 0.78) / 0.22, 0.14, 1.0),
    emissiveBoost: 3.2,
  });
  applySeraphPoseHint(ctx, 'p2_bandwidth_blink_streak', st.pose);

  if (st.conduits[idx]) {
    st.conduits[idx].progress = eased;
  }
}

function finishBlink(ctx, st, idx) {
  const boss = ctx.boss;
  st.blinksFinished[idx] = true;
  const toNode = st.nodes[idx + 1];
  if (toNode) {
    moveBossAbsolute(ctx, toNode.x, toNode.z, toNode.yaw, BANDWIDTH_BLINK_TUNING.hoverHeight);
    setBossVelocity(boss, 0, 0);
  }
  if (st.conduits[idx]) {
    st.conduits[idx].progress = 1.0;
  }
  st.sightlineLocked = false;
  st.pose.dissolveAlpha = 1.0;

  // On Blink 3 arrival, spin dramatically to face the enclosed triangle centroid!
  if (idx === 2) {
    const tri = computeTriangulation(st.nodes, aimPoint(ctx));
    st.triangulation = tri;
    const lookPt = tri ? tri.center : aimPoint(ctx);
    const cur = readBossPos(boss);
    if (lookPt) {
      setBossYaw(boss, yawFromVec(lookPt.x - cur.x, lookPt.z - cur.z, readBossYaw(boss)));
    }
  }
}

function stepPivot(ctx, st, pivotIdx, pivotElapsed, pivotDur, lockBeforeSec) {
  const boss = ctx.boss;
  const bPos = readBossPos(boss);
  const bYaw = readBossYaw(boss);
  st.subStage = pivotIdx === 1 ? 'pivot_1' : 'pivot_2';
  const fromNode = st.nodes[pivotIdx];
  if (!fromNode) return;

  const remaining = Math.max(0, pivotDur - pivotElapsed);
  dampBossVelocity(boss, 0.75);
  const nextY = bPos.y + (BANDWIDTH_BLINK_TUNING.hoverHeight - bPos.y) * Math.min(1, (ctx.dt || 1 / 60) * 10);
  if (typeof ctx.setBossHoverY === 'function') ctx.setBossHoverY(nextY);
  else boss.y = nextY;
  boss.tiltX = -0.15;
  boss.tiltZ *= 0.8;

  // Fair tracking until lockBeforeSec before next blink fires!
  if (remaining > lockBeforeSec || !st.plannedNext) {
    const steer = readLateralSteer(ctx, bYaw);
    const aim = aimPoint(ctx);
    let flankAngle = 0;

    if (pivotIdx === 1) {
      const side = Math.abs(steer) > 0.25 ? (steer >= 0 ? -1 : 1) : -st.flankSign;
      flankAngle = side * (0.34 + Math.abs(steer) * 0.22);
      st.plannedNext = planBlinkEndpoint(
        fromNode,
        aim,
        bYaw,
        flankAngle,
        BANDWIDTH_BLINK_TUNING.blink2Overshoot,
        BANDWIDTH_BLINK_TUNING.minBlinkDist,
        BANDWIDTH_BLINK_TUNING.maxBlinkDist
      );
    } else {
      const p0 = st.nodes[0];
      if (aim && p0) {
        const toTargetYaw = yawFromVec(aim.x - fromNode.x, aim.z - fromNode.z, bYaw);
        const toP0Yaw = yawFromVec(p0.x - fromNode.x, p0.z - fromNode.z, toTargetYaw);
        const diff = wrapAngle(toP0Yaw - toTargetYaw);
        flankAngle = clamp(diff * 0.24 - steer * 0.34, -0.46, 0.46);
      } else {
        flankAngle = st.flankSign * 0.28;
      }
      st.plannedNext = planBlinkEndpoint(
        fromNode,
        aim,
        bYaw,
        flankAngle,
        BANDWIDTH_BLINK_TUNING.blink3Overshoot,
        BANDWIDTH_BLINK_TUNING.minBlinkDist + 1.0,
        BANDWIDTH_BLINK_TUNING.maxBlinkDist
      );
    }
    setBossYaw(boss, st.plannedNext.yaw);
  } else if (!st.sightlineLocked) {
    st.sightlineLocked = true;
    if (!st.pivotsTelegraphed[pivotIdx - 1]) {
      st.pivotsTelegraphed[pivotIdx - 1] = true;
      const w = pivotIdx === 1 ? BANDWIDTH_BLINK_TUNING.blink2.width : BANDWIDTH_BLINK_TUNING.blink3.width;
      emitLineTelegraph(
        ctx,
        fromNode,
        st.plannedNext,
        w,
        Math.max(0.12, remaining + 0.04),
        pivotIdx === 2 ? '#ffc845' : '#14e8ff',
        st.isHeldCadence
      );
    }
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('p2_bandwidth_lock', {
        blinkIndex: pivotIdx,
        from: fromNode,
        to: st.plannedNext,
        locked: true,
      });
    }
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx('boss_telegraph_light', {
        pos: { x: bPos.x, y: bPos.y, z: bPos.z },
        pitch: 1.48 + pivotIdx * 0.16,
        volume: 0.74,
      });
    }
  }

  Object.assign(st.pose, {
    hoverY: nextY,
    wingFormation: pivotIdx === 2 ? 'x_flare' : 'cocoon',
    wingSpread: pivotIdx === 2 ? 0.85 : 0.42,
    fanSpeed: 4.5 + pivotIdx * 1.1,
    halberdGlow: st.sightlineLocked ? 3.3 : 2.2,
    halberdGlowColor: st.sightlineLocked ? 0xfff0b5 : (pivotIdx === 2 ? 0xffc845 : 0x14e8ff),
    twinHalberd: true,
    coreCharge: 0.9 + pivotIdx * 0.2,
    overheat: 0.2 + pivotIdx * 0.15,
    telegraph: st.sightlineLocked ? 1.45 : 0.65,
    telegraphColor: st.sightlineLocked ? 0xfff0b5 : 0x14e8ff,
    dissolveAlpha: 1.0,
    emissiveBoost: st.sightlineLocked ? 2.8 : 1.7,
  });
  applySeraphPoseHint(ctx, pivotIdx === 2 ? 'p2_bandwidth_blink_converge' : 'p2_bandwidth_blink_flank', st.pose);
}

function triggerSynchronizedPacketFlush(ctx, st) {
  st.detonated = true;
  const boss = ctx.boss;
  const bPos = readBossPos(boss);
  const bYaw = readBossYaw(boss);

  // 1. Simultaneously detonate ALL 3 Optical-Fiber Conduits!
  for (let i = 0; i < st.conduits.length; i++) {
    const seg = st.conduits[i];
    const dx = seg.b.x - seg.a.x;
    const dz = seg.b.z - seg.a.z;
    const len = hypot2(dx, dz);
    let a = seg.a;
    let b = seg.b;
    if (len > 1.5) {
      const inset = 0.34 / len;
      a = { x: seg.a.x + dx * inset, z: seg.a.z + dz * inset };
      b = { x: seg.b.x - dx * inset, z: seg.b.z - dz * inset };
    }
    emitSegmentHitbox(
      ctx,
      st,
      a,
      b,
      { ...BANDWIDTH_BLINK_TUNING.conduitFlush, durationSec: 0.18 },
      'p2_bandwidth_packet_flush'
    );
    wreckPropsAlongSegment(ctx, seg.a, seg.b, 2.6, 16.0);
  }

  // 2. Evaluate Triangulation Saturation Resonance!
  const tri = computeTriangulation(st.nodes, aimPoint(ctx));
  st.triangulation = tri;

  if (tri && tri.valid) {
    st.saturationTriggered = true;
    ctx.spawnHitbox({
      shape: HITBOX_SHAPE.CYLINDER,
      x: tri.center.x,
      y: 0.0,
      z: tri.center.z,
      yaw: bYaw,
      radius: tri.radius,
      height: 3.4,
      offsetForward: 0,
      offsetRight: 0,
      damage: computeDampedDamage(st, BANDWIDTH_BLINK_TUNING.saturationSurge.damage),
      staminaDamage: BANDWIDTH_BLINK_TUNING.saturationSurge.staminaDamage,
      poiseDamage: BANDWIDTH_BLINK_TUNING.saturationSurge.poiseDamage,
      knockback: BANDWIDTH_BLINK_TUNING.saturationSurge.knockback,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      unblockable: false,
      isGrab: false,
      destroysProps: true,
      hitDelaySec: 0,
      durationSec: 0.20,
      hitGroup: 'p2_bandwidth_saturation',
      isTriangulationSaturation: true,
    });

    const wreckFn = ctx.impulseProps || ctx.wreckPropsInRadius;
    if (typeof wreckFn === 'function') {
      wreckFn(tri.center.x, tri.center.z, tri.radius + 1.6, 22.0);
    }

    // Request dramatic overhead Jumbotron broadcast shot of the glowing PrismLink triangle!
    if (typeof ctx.requestBroadcastShot === 'function') {
      ctx.requestBroadcastShot('dramatic_overhead', 1.1);
    }
  }

  // 3. Camera punch, dedicated bespoke Packet Flush detonation SFX, and VFX event!
  if (typeof ctx.addCameraTrauma === 'function') {
    ctx.addCameraTrauma(st.saturationTriggered ? 0.56 : 0.38, st.saturationTriggered ? 5.5 : 3.2);
  }
  if (typeof ctx.emitSfx === 'function') {
    ctx.emitSfx('p2_10_bandwidth_detonate', {
      pos: tri ? { x: tri.center.x, y: 1.0, z: tri.center.z } : { x: bPos.x, y: 1.0, z: bPos.z },
      pitch: st.saturationTriggered ? 1.14 : 1.0,
      volume: 1.0,
    });
  }
  if (typeof ctx.emitVfx === 'function') {
    ctx.emitVfx('p2_bandwidth_packet_flush', {
      conduits: st.conduits.map((c) => ({ a: c.a, b: c.b })),
      nodes: st.nodes,
      triangulation: tri,
      saturationTriggered: st.saturationTriggered,
      calloutText: st.saturationTriggered ? 'PRISMLINK SATURATION // 1.8 TB/s LOOP CLOSED!' : null,
    });
  }
}

// ============================================================================
// BESPOKE AAA THREE.JS + CUSTOM GLSL SHADER VISUAL SYSTEM
// Zero top-level Three.js imports! Works under VFXManager (@16), P2Registry (@38), & @3 Verifier.
// Ultra-lean budget: ONLY 13 Meshes (3 InstancedMeshes), 6 ShaderMaterials, ZERO per-frame GC!
// ============================================================================

const LIGHTNING_SEGMENTS = 18;
const PRIMARY_BOLT_COUNT = 3;
const BRANCH_BOLT_COUNT = 6;
const BRANCH_SEGMENTS = 7;
const CONVERGE_BOLT_COUNT = 3;
const CONVERGE_SEGMENTS = 10;
const SPARK_SHARD_COUNT = 72;

// Total vertices & indices for ONE single merged dynamic lightning BufferGeometry (1 draw call for all 12 bolts!)
const TOTAL_BOLT_SEGMENTS =
  PRIMARY_BOLT_COUNT * LIGHTNING_SEGMENTS +
  BRANCH_BOLT_COUNT * BRANCH_SEGMENTS +
  CONVERGE_BOLT_COUNT * CONVERGE_SEGMENTS;
const TOTAL_BOLT_VERTS =
  PRIMARY_BOLT_COUNT * (LIGHTNING_SEGMENTS + 1) * 2 +
  BRANCH_BOLT_COUNT * (BRANCH_SEGMENTS + 1) * 2 +
  CONVERGE_BOLT_COUNT * (CONVERGE_SEGMENTS + 1) * 2;

/**
 * Merge multiple BufferGeometries with baked local transforms into ONE clean geometry.
 * Lets all 3 Hardlight 6-Winged Seraph Afterimages render in 1 single InstancedMesh draw call!
 */
function buildMergedSeraphSilhouetteGeometry(THREE) {
  const parts = [];
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const euler = new THREE.Euler();

  function addPart(geo, px, py, pz, rx, ry, rz, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    euler.set(rx, ry, rz);
    quat.setFromEuler(euler);
    pos.set(px, py, pz);
    scl.set(sx, sy, sz);
    mat4.compose(pos, quat, scl);
    g.applyMatrix4(mat4);
    if (!g.attributes.normal) g.computeVertexNormals();
    parts.push(g);
  }

  const bodyGeo = new THREE.ConeGeometry(0.42, 1.75, 6);
  const wingGeo = new THREE.BoxGeometry(1.75, 0.16, 0.48);
  const haloGeo = new THREE.TorusGeometry(0.52, 0.045, 6, 16);

  // Lunging torso + 3 pairs of swept delta-lance Seraph wings + wafer halo
  addPart(bodyGeo, 0, 0, 0, Math.PI * 0.18, 0, 0);
  for (let w = 0; w < 3; w++) {
    const yOff = 0.45 - w * 0.28;
    const span = 1.0 - w * 0.14;
    addPart(wingGeo, -0.92 * span, yOff, -0.35 - w * 0.1, 0.12, 0.42, -0.22 - w * 0.1, span, 1, 1);
    addPart(wingGeo, 0.92 * span, yOff, -0.35 - w * 0.1, 0.12, -0.42, 0.22 + w * 0.1, span, 1, 1);
  }
  addPart(haloGeo, 0, 0.85, -0.15, 0, 0, 0);

  let totalVerts = 0;
  for (const g of parts) totalVerts += g.attributes.position.count;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let offset = 0;
  for (const g of parts) {
    const pArr = g.attributes.position.array;
    const nArr = g.attributes.normal.array;
    positions.set(pArr, offset * 3);
    normals.set(nArr, offset * 3);
    offset += g.attributes.position.count;
    g.dispose();
  }
  bodyGeo.dispose();
  wingGeo.dispose();
  haloGeo.dispose();

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return merged;
}

// Per-parent WeakMap idempotency guard: if both VFXManager and P2Registry call createVisuals
// on the same scene/rootGroup, reuse the single 11-mesh controller without doubling draw calls!
const _visualsByParent = new WeakMap();

function createBandwidthBlinkVisuals(THREE, renderCtx = {}) {
  const safeCtx = renderCtx && typeof renderCtx === 'object' ? renderCtx : {};
  const parentObj = safeCtx.rootGroup || safeCtx.scene || null;
  if (parentObj && _visualsByParent.has(parentObj)) {
    const existing = _visualsByParent.get(parentObj);
    if (safeCtx.vfx && !existing.vfxManager) existing.vfxManager = safeCtx.vfx;
    safeCtx.__bandwidthBlinkVis = existing;
    return existing;
  }

  const root = new THREE.Group();
  root.name = 'vfx_p2_bandwidth_blink';
  root.visible = false;

  // Scratch math objects (ZERO per-frame GC!)
  const tmpV1 = new THREE.Vector3();
  const tmpUp = new THREE.Vector3(0, 1, 0);
  const tmpQuat = new THREE.Quaternion();
  const tmpMat = new THREE.Matrix4();
  const tmpScale = new THREE.Vector3();

  // --------------------------------------------------------------------------
  // 1. DIEGETIC OPTICAL SIGHTLINE + FLOOR LASER RAIL (Custom GLSL — 2 Meshes, 1 Shader)
  // --------------------------------------------------------------------------
  const sightlineMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    uniforms: {
      uTime: { value: 0 },
      uLocked: { value: 0 },
      uHeld: { value: 0 },
      uOpacity: { value: 0 },
      uLength: { value: 10 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uLocked;
      uniform float uHeld;
      uniform float uOpacity;
      uniform float uLength;
      varying vec2 vUv;

      void main() {
        float x = abs(vUv.x * 2.0 - 1.0);
        float core = smoothstep(0.18, 0.0, x);
        float rails = smoothstep(0.08, 0.0, abs(x - 0.88));
        float chevCoord = fract(vUv.y * max(3.0, uLength * 0.75) - uTime * 2.4 - x * 0.6);
        float chev = smoothstep(0.0, 0.12, chevCoord) * (1.0 - smoothstep(0.12, 0.34, chevCoord)) * (1.0 - smoothstep(0.75, 0.96, x));
        float endFade = smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.94, vUv.y);

        vec3 emerald = vec3(0.12, 1.9, 0.74);
        vec3 copper = vec3(2.2, 1.28, 0.28);
        vec3 lockWhite = vec3(2.3, 1.85, 0.95);

        vec3 baseCol = mix(emerald, copper, uHeld * 0.85);
        vec3 col = mix(baseCol, lockWhite, clamp(uLocked * 0.88 + core * 0.42, 0.0, 1.0));
        float strobe = 0.95 + 0.05 * sin(uTime * 9.0);

        float energy = (core * 1.38 + rails * 1.08 + chev * 0.74) * strobe;
        float alpha = clamp(energy * endFade * uOpacity, 0.0, 1.0);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col * (1.0 + uLocked * 0.65), alpha);
      }
    `,
  });
  const sightlineGeo = new THREE.PlaneGeometry(1, 1);
  sightlineGeo.rotateX(-Math.PI / 2);
  const sightlineFloor = new THREE.Mesh(sightlineGeo, sightlineMat);
  sightlineFloor.name = 'bw_sightline_floor';
  sightlineFloor.frustumCulled = false;
  root.add(sightlineFloor);

  const carrierGeo = new THREE.CylinderGeometry(0.036, 0.036, 1, 6, 1, true);
  carrierGeo.rotateX(Math.PI / 2);
  const carrierMat = new THREE.MeshBasicMaterial({
    color: 0x6bffc4,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const carrierBeam = new THREE.Mesh(carrierGeo, carrierMat);
  carrierBeam.name = 'bw_carrier_beam';
  carrierBeam.frustumCulled = false;
  root.add(carrierBeam);

  // --------------------------------------------------------------------------
  // 2. MID-BLINK OPTICAL COMET SPEAR (1 Mesh, 1 Shader)
  // --------------------------------------------------------------------------
  const cometGeo = new THREE.ConeGeometry(0.68, 4.4, 8, 1, true);
  cometGeo.rotateX(Math.PI / 2);
  const cometMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uGoldBias: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uGoldBias;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        float ndotv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float core = pow(ndotv, 1.8);
        float streaks = 0.65 + 0.35 * sin(vUv.x * 24.0 + uTime * 9.0) * sin(vUv.y * 18.0 - uTime * 11.0);
        float tailFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        vec3 cyanEmerald = vec3(0.18, 2.35, 1.85);
        vec3 goldWhite = vec3(2.2, 1.65, 0.75);
        vec3 col = mix(cyanEmerald, goldWhite, clamp(core * 0.8 + uGoldBias * 0.65, 0.0, 1.0));
        float alpha = clamp((core + 0.35) * tailFade * streaks * uOpacity, 0.0, 1.0);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col * 1.45, alpha);
      }
    `,
  });
  const cometMesh = new THREE.Mesh(cometGeo, cometMat);
  cometMesh.name = 'bw_optical_comet';
  cometMesh.visible = false;
  cometMesh.frustumCulled = false;
  root.add(cometMesh);

  // --------------------------------------------------------------------------
  // 3. 3 BRAIDED OPTICAL-FIBER CONDUITS (1 InstancedMesh + 1 SHARED ShaderMaterial!)
  //    + MERGED 3-QUAD FLOOR SCORCH RAILS (1 Mesh!)
  // --------------------------------------------------------------------------
  const conduitGeo = new THREE.CylinderGeometry(0.115, 0.115, 1, 10, 1, true);
  conduitGeo.rotateX(Math.PI / 2);
  const sharedConduitMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uCharge: { value: 0 },
      uDetonate: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uCharge;
      uniform float uDetonate;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float swell = 1.0 + uCharge * 1.2 + uDetonate * 3.0;
        pos.xy *= swell;
        float vib = (uCharge * uCharge * 0.085 + uDetonate * 0.17) * sin(uv.y * 36.0 - uTime * 12.0);
        pos.x += vib;
        pos.y += vib * 0.7 * cos(uv.y * 22.0 + uTime * 10.0);

        vec4 worldPos = vec4(pos, 1.0);
        #ifdef USE_INSTANCING
          worldPos = instanceMatrix * worldPos;
        #endif
        vec4 mv = modelViewMatrix * worldPos;
        mat3 nMat = normalMatrix;
        #ifdef USE_INSTANCING
          nMat = mat3(modelViewMatrix * instanceMatrix);
        #endif
        vNormalV = normalize(nMat * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uCharge;
      uniform float uDetonate;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;

      void main() {
        float ndotv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float core = pow(ndotv, 2.2);
        float rim = pow(1.0 - ndotv, 1.4);

        float p1 = smoothstep(0.75, 0.98, sin(vUv.y * 24.0 - uTime * 10.0 + vUv.x * 6.28318 * 2.0));
        float p2 = smoothstep(0.79, 0.99, sin(vUv.y * 34.0 + uTime * 12.0 - vUv.x * 6.28318 * 3.0));
        float packet = max(p1, p2);

        vec3 emerald = vec3(0.08, 1.95, 0.78);
        vec3 cyan = vec3(0.15, 1.7, 2.3);
        vec3 copperGold = vec3(2.45, 1.4, 0.34);
        vec3 plasmaWhite = vec3(3.3, 3.05, 2.45);

        vec3 fiberCol = mix(emerald, cyan, 0.35 + 0.35 * sin(uTime * 6.0));
        fiberCol = mix(fiberCol, copperGold, clamp(uCharge * 0.85, 0.0, 1.0));
        vec3 col = mix(fiberCol, plasmaWhite, clamp(core * 0.75 + packet * 0.65 + uDetonate * 0.85, 0.0, 1.0));

        float endFade = smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.96, vUv.y);
        float intensity = (0.65 + uCharge * 1.2 + uDetonate * 2.2) * (core * 1.15 + rim * 0.45 + packet * 0.95);
        float alpha = clamp((core + rim * 0.65 + packet * 0.72) * endFade * uOpacity, 0.0, 1.0);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col * intensity, alpha);
      }
    `,
  });
  const conduitInst = new THREE.InstancedMesh(conduitGeo, sharedConduitMat, 3);
  conduitInst.name = 'bw_conduits_inst';
  conduitInst.count = 0;
  conduitInst.frustumCulled = false;
  root.add(conduitInst);

  // Merged 3-quad floor scorch rail mesh (1 draw call!)
  const railPositions = new Float32Array(3 * 6 * 3);
  const railGeo = new THREE.BufferGeometry();
  railGeo.setAttribute('position', new THREE.BufferAttribute(railPositions, 3));
  const railMat = new THREE.MeshBasicMaterial({
    color: 0x1aff88,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const floorRailsMesh = new THREE.Mesh(railGeo, railMat);
  floorRailsMesh.name = 'bw_floor_rails';
  floorRailsMesh.visible = false;
  floorRailsMesh.frustumCulled = false;
  root.add(floorRailsMesh);

  // --------------------------------------------------------------------------
  // 4. ALL 12 JAGGED 3D LIGHTNING RIBBONS MERGED INTO 1 SINGLE MESH (1 draw call!)
  // --------------------------------------------------------------------------
  const boltPositions = new Float32Array(TOTAL_BOLT_VERTS * 3);
  const boltIndices = new Uint16Array(TOTAL_BOLT_SEGMENTS * 6);
  const boltSlots = [];
  let vertCursor = 0;
  let idxCursor = 0;

  function allocBoltSlot(segCount) {
    const startVert = vertCursor;
    for (let s = 0; s < segCount; s++) {
      const i0 = startVert + s * 2;
      boltIndices[idxCursor++] = i0;
      boltIndices[idxCursor++] = i0 + 1;
      boltIndices[idxCursor++] = i0 + 2;
      boltIndices[idxCursor++] = i0 + 1;
      boltIndices[idxCursor++] = i0 + 3;
      boltIndices[idxCursor++] = i0 + 2;
    }
    vertCursor += (segCount + 1) * 2;
    const slot = { startVert, segCount };
    boltSlots.push(slot);
    return slot;
  }

  const primaryBolts = [];
  for (let i = 0; i < PRIMARY_BOLT_COUNT; i++) primaryBolts.push(allocBoltSlot(LIGHTNING_SEGMENTS));
  const branchBolts = [];
  for (let i = 0; i < BRANCH_BOLT_COUNT; i++) branchBolts.push(allocBoltSlot(BRANCH_SEGMENTS));
  const convergeBolts = [];
  for (let i = 0; i < CONVERGE_BOLT_COUNT; i++) convergeBolts.push(allocBoltSlot(CONVERGE_SEGMENTS));

  const boltGeo = new THREE.BufferGeometry();
  boltGeo.setAttribute('position', new THREE.BufferAttribute(boltPositions, 3));
  boltGeo.setIndex(new THREE.BufferAttribute(boltIndices, 1));
  const boltMat = new THREE.MeshBasicMaterial({
    color: 0xffdf8a,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lightningMesh = new THREE.Mesh(boltGeo, boltMat);
  lightningMesh.name = 'bw_lightning_merged';
  lightningMesh.visible = false;
  lightningMesh.frustumCulled = false;
  root.add(lightningMesh);

  // --------------------------------------------------------------------------
  // 5. 4 FLOATING HEXAGONAL PRISM RELAY PYLONS (1 InstancedMesh = 1 draw call!)
  // --------------------------------------------------------------------------
  const pylonGeo = new THREE.OctahedronGeometry(0.42, 0);
  pylonGeo.scale(0.65, 1.9, 0.65);
  const pylonMat = new THREE.MeshStandardMaterial({
    color: 0x162228,
    emissive: 0x1eff88,
    emissiveIntensity: 2.4,
    metalness: 0.85,
    roughness: 0.2,
    transparent: true,
    opacity: 0.92,
  });
  const pylonInst = new THREE.InstancedMesh(pylonGeo, pylonMat, 4);
  pylonInst.name = 'bw_relay_pylons';
  pylonInst.count = 0;
  pylonInst.frustumCulled = false;
  root.add(pylonInst);

  // --------------------------------------------------------------------------
  // 6. 3 HARDLIGHT SERAPH AFTERIMAGES (1 SINGLE InstancedMesh + 1 ShaderMaterial!)
  // --------------------------------------------------------------------------
  const ghostGeo = buildMergedSeraphSilhouetteGeometry(THREE);
  const ghostMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.85 },
      uDissolve: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uDissolve;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec3 p = position;
        p.y += uDissolve * (0.7 + 0.5 * sin(position.x * 8.0 + position.z * 8.0));
        p.xz *= (1.0 + uDissolve * 0.28);
        vec4 worldPos = vec4(p, 1.0);
        #ifdef USE_INSTANCING
          worldPos = instanceMatrix * worldPos;
        #endif
        vec4 mv = modelViewMatrix * worldPos;
        mat3 nMat = normalMatrix;
        #ifdef USE_INSTANCING
          nMat = mat3(modelViewMatrix * instanceMatrix);
        #endif
        vNormalV = normalize(nMat * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uDissolve;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }

      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.75);
        float scan = 0.55 + 0.45 * sin(vLocalPos.y * 42.0 - uTime * 8.0);
        float cell = hash21(floor(vLocalPos.xy * 10.0));
        if (cell < uDissolve * 1.05) discard;

        vec3 emerald = vec3(0.15, 2.05, 0.85);
        vec3 cyan = vec3(0.25, 2.15, 2.65);
        vec3 col = mix(emerald, cyan, fresnel) * (1.15 + fresnel * 2.05) * scan;
        float alpha = clamp((0.22 + fresnel * 0.88) * uOpacity * (1.0 - uDissolve * 0.8), 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const afterimageInst = new THREE.InstancedMesh(ghostGeo, ghostMat, 3);
  afterimageInst.name = 'bw_seraph_afterimages';
  afterimageInst.count = 0;
  afterimageInst.frustumCulled = false;
  root.add(afterimageInst);

  // --------------------------------------------------------------------------
  // 7. TRIANGULATION SATURATION FLOOR PRISM FIELD + RISING VERTICAL PRISM CURTAIN (2 Meshes, 2 Shaders)
  // --------------------------------------------------------------------------
  const triPositions = new Float32Array(9);
  const triUvs = new Float32Array([0, 0, 1, 0, 0.5, 1]);
  const triGeo = new THREE.BufferGeometry();
  triGeo.setAttribute('position', new THREE.BufferAttribute(triPositions, 3));
  triGeo.setAttribute('uv', new THREE.BufferAttribute(triUvs, 2));
  const triMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: {
      uTime: { value: 0 },
      uCharge: { value: 0 },
      uSurge: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uCharge;
      uniform float uSurge;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float triLattice(vec2 p) {
        vec2 g = p * 1.15;
        float l1 = smoothstep(0.06, 0.0, abs(fract(g.x) - 0.5));
        float l2 = smoothstep(0.06, 0.0, abs(fract(g.x * 0.5 + g.y * 0.866) - 0.5));
        float l3 = smoothstep(0.06, 0.0, abs(fract(-g.x * 0.5 + g.y * 0.866) - 0.5));
        return max(l1, max(l2, l3));
      }

      void main() {
        float b1 = vUv.y;
        float b2 = vUv.x - 0.5 * vUv.y;
        float b3 = 1.0 - b1 - b2;
        float minEdge = min(b1, min(b2, b3));
        float border = smoothstep(0.09, 0.0, minEdge);

        float lattice = triLattice(vWorldPos.xz);
        float ripple = 0.5 + 0.5 * sin(length(vWorldPos.xz) * 2.8 - uTime * 8.0);

        vec3 emerald = vec3(0.18, 2.25, 0.74);
        vec3 copperGold = vec3(2.65, 1.55, 0.35);
        vec3 whiteHot = vec3(3.4, 3.2, 2.5);

        vec3 col = mix(emerald, copperGold, clamp(border * 0.75 + uCharge * 0.45, 0.0, 1.0));
        col = mix(col, whiteHot, clamp(uSurge * (0.55 + lattice * 0.45), 0.0, 1.0));

        float fill = (0.14 + lattice * 0.58 * ripple + border * 1.5) * (0.55 + uCharge * 0.75 + uSurge * 1.85);
        float alpha = clamp(fill * uOpacity, 0.0, 0.95);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const triFieldMesh = new THREE.Mesh(triGeo, triMat);
  triFieldMesh.name = 'bw_tri_field';
  triFieldMesh.visible = false;
  triFieldMesh.frustumCulled = false;
  root.add(triFieldMesh);

  const curtainPositions = new Float32Array(3 * 6 * 3);
  const curtainUvs = new Float32Array([
    0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1,
  ]);
  const curtainGeo = new THREE.BufferGeometry();
  curtainGeo.setAttribute('position', new THREE.BufferAttribute(curtainPositions, 3));
  curtainGeo.setAttribute('uv', new THREE.BufferAttribute(curtainUvs, 2));
  const curtainMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uSurge: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uSurge;
      varying vec2 vUv;
      void main() {
        float hFade = pow(1.0 - clamp(vUv.y, 0.0, 1.0), 1.65);
        float baseGlow = smoothstep(0.24, 0.0, vUv.y);
        float dataBars = smoothstep(0.65, 0.96, sin(vUv.x * 38.0 + uTime * 5.0) * sin(vUv.y * 12.0 - uTime * 8.0));
        vec3 col = mix(vec3(0.14, 2.1, 0.85), vec3(2.8, 1.9, 0.65), clamp(uSurge * 0.75 + baseGlow * 0.5, 0.0, 1.0));
        float alpha = clamp((hFade * 0.45 + baseGlow * 0.85 + dataBars * 0.55 * hFade) * uOpacity, 0.0, 0.92);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col * (1.2 + uSurge * 0.55), alpha);
      }
    `,
  });
  const curtainMesh = new THREE.Mesh(curtainGeo, curtainMat);
  curtainMesh.name = 'bw_prism_curtain';
  curtainMesh.visible = false;
  curtainMesh.frustumCulled = false;
  root.add(curtainMesh);

  // --------------------------------------------------------------------------
  // 8. POOLED HEX-SHARD BURST (1 InstancedMesh) + 2 DYNAMIC SPECULAR POINT LIGHTS
  // --------------------------------------------------------------------------
  const shardGeo = new THREE.OctahedronGeometry(0.14, 0);
  shardGeo.scale(0.55, 1.9, 0.55);
  const shardMat = new THREE.MeshBasicMaterial({
    color: 0x72ffbe,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, SPARK_SHARD_COUNT);
  shardInst.name = 'bw_hex_shards';
  shardInst.count = 0;
  shardInst.frustumCulled = false;
  root.add(shardInst);

  const shards = Array.from({ length: SPARK_SHARD_COUNT }, () => ({
    active: false,
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    age: 0, life: 0.45,
    scale: 1,
    rot: 0,
  }));

  const streakLight = new THREE.PointLight(0x28ff99, 0, 16, 1.6);
  const surgeLight = new THREE.PointLight(0xffc24d, 0, 24, 1.4);
  root.add(streakLight);
  root.add(surgeLight);

  if (parentObj && typeof parentObj.add === 'function') {
    parentObj.add(root);
  }

  const vis = {
    root,
    group: root,
    _parentObj: parentObj,
    vfxManager: safeCtx.vfx || null,
    sightlineFloor,
    sightlineMat,
    carrierBeam,
    carrierMat,
    cometMesh,
    cometMat,
    conduitInst,
    sharedConduitMat,
    floorRailsMesh,
    railPositions,
    railGeo,
    railMat,
    lightningMesh,
    boltPositions,
    boltGeo,
    boltMat,
    primaryBolts,
    branchBolts,
    convergeBolts,
    pylonInst,
    pylonMat,
    afterimageInst,
    ghostMat,
    triFieldMesh,
    triPositions,
    triGeo,
    triMat,
    curtainMesh,
    curtainPositions,
    curtainGeo,
    curtainMat,
    shardInst,
    shardMat,
    shards,
    streakLight,
    surgeLight,
    time: 0,
    boltStrobeAcc: 0,
    boltSeed: 1,
    lastDetonated: false,
    lastBlinksCount: 0,
    tmpV1, tmpUp, tmpQuat, tmpMat, tmpScale,
    // Supports BOTH ctrl.update(dt, state) AND ctrl.update(state, dt)!
    update(a, b) {
      const dt = typeof a === 'number' ? a : (typeof b === 'number' ? b : 1 / 60);
      const simState = typeof a === 'number' ? b : a;
      updateBandwidthBlinkVisuals(THREE, vis, simState, dt);
    },
    dispose() {
      disposeBandwidthBlinkVisuals(vis);
    },
  };

  if (parentObj) {
    _visualsByParent.set(parentObj, vis);
  }
  if (renderCtx && typeof renderCtx === 'object') {
    renderCtx.__bandwidthBlinkVis = vis;
  }
  return vis;
}

/** Towards the new value over a few pictures, never in one step. */
const softTo = (u, target) => { u.value += (target - u.value) * 0.22; };

function boltNoise(idx, seed) {
  // Between two shapes, not from one to the next: the arcs writhe instead of flashing thirty times a second.
  const s0 = Math.floor(seed);
  const f = seed - s0;
  const u = f * f * (3 - 2 * f);
  const h = (k) => { const n = Math.sin(idx * 127.1 + k * 311.7) * 43758.5453; return (n - Math.floor(n)) * 2 - 1; };
  return h(s0) * (1 - u) + h(s0 + 1) * u;
}

function writeBoltSlot(positions, slot, ax, ay, az, bx, by, bz, jitterAmp, ribbonWidth, seed) {
  const segs = slot.segCount;
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const len = Math.sqrt(dx * dx + dz * dz) || 1;
  const px = -dz / len;
  const pz = dx / len;

  for (let s = 0; s <= segs; s++) {
    const t = s / segs;
    const envelope = Math.sin(t * Math.PI);
    const jSide = boltNoise(s * 3 + 1, seed) * jitterAmp * envelope;
    const jUp = boltNoise(s * 3 + 2, seed + 17) * jitterAmp * 0.55 * envelope;

    const cx = ax + dx * t + px * jSide;
    const cy = Math.max(0.06, ay + dy * t + jUp);
    const cz = az + dz * t + pz * jSide;

    const halfW = ribbonWidth * (0.45 + 0.55 * envelope);
    const vIdx = (slot.startVert + s * 2) * 3;
    positions[vIdx + 0] = cx + px * halfW * 0.55;
    positions[vIdx + 1] = cy + halfW * 0.85;
    positions[vIdx + 2] = cz + pz * halfW * 0.55;

    positions[vIdx + 3] = cx - px * halfW * 0.55;
    positions[vIdx + 4] = Math.max(0.04, cy - halfW * 0.85);
    positions[vIdx + 5] = cz - pz * halfW * 0.55;
  }
}

function zeroBoltSlot(positions, slot) {
  const start = slot.startVert * 3;
  const end = (slot.startVert + (slot.segCount + 1) * 2) * 3;
  positions.fill(0, start, end);
}

function writeFloorRailQuad(buf, quadIdx, ax, az, bx, bz, halfWidth) {
  const o = quadIdx * 18;
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.sqrt(dx * dx + dz * dz) || 1;
  const px = (-dz / len) * halfWidth;
  const pz = (dx / len) * halfWidth;
  const y = 0.036;
  // tri 1
  buf[o + 0] = ax - px; buf[o + 1] = y; buf[o + 2] = az - pz;
  buf[o + 3] = ax + px; buf[o + 4] = y; buf[o + 5] = az + pz;
  buf[o + 6] = bx + px; buf[o + 7] = y; buf[o + 8] = bz + pz;
  // tri 2
  buf[o + 9] = ax - px; buf[o + 10] = y; buf[o + 11] = az - pz;
  buf[o + 12] = bx + px; buf[o + 13] = y; buf[o + 14] = bz + pz;
  buf[o + 15] = bx - px; buf[o + 16] = y; buf[o + 17] = bz - pz;
}

function writeCurtainQuad(buf, quadIdx, a, b, height) {
  const o = quadIdx * 18;
  buf[o + 0] = a.x; buf[o + 1] = 0.05; buf[o + 2] = a.z;
  buf[o + 3] = b.x; buf[o + 4] = 0.05; buf[o + 5] = b.z;
  buf[o + 6] = b.x; buf[o + 7] = height; buf[o + 8] = b.z;
  buf[o + 9] = a.x; buf[o + 10] = 0.05; buf[o + 11] = a.z;
  buf[o + 12] = b.x; buf[o + 13] = height; buf[o + 14] = b.z;
  buf[o + 15] = a.x; buf[o + 16] = height; buf[o + 17] = a.z;
}

function spawnShardBurst(visuals, cx, cy, cz, count, speed, upward) {
  let spawned = 0;
  for (let i = 0; i < visuals.shards.length && spawned < count; i++) {
    const s = visuals.shards[i];
    if (s.active) continue;
    const a = (spawned / Math.max(1, count)) * Math.PI * 2 + visuals.time * 3.1;
    const spd = speed * (0.55 + 0.65 * Math.abs(Math.sin(i * 12.9898 + visuals.time)));
    s.active = true;
    s.x = cx + Math.cos(a) * 0.25;
    s.y = cy;
    s.z = cz + Math.sin(a) * 0.25;
    s.vx = Math.cos(a) * spd;
    s.vy = upward * (0.6 + 0.8 * Math.abs(Math.cos(i * 7.23)));
    s.vz = Math.sin(a) * spd;
    s.age = 0;
    s.life = 0.36 + 0.28 * Math.abs(Math.sin(i * 4.7));
    s.scale = 0.75 + 0.85 * Math.abs(Math.cos(i * 9.1));
    s.rot = a;
    spawned++;
  }
}

function updateBandwidthBlinkVisuals(THREE, ctxOrVis, simState, dt = 1 / 60, explicitVis = null) {
  const safeDt = typeof dt === 'number' && Number.isFinite(dt) && dt >= 0 ? dt : 1 / 60;
  let visuals =
    (explicitVis && explicitVis.root ? explicitVis : null) ||
    (ctxOrVis && ctxOrVis.__bandwidthBlinkVis) ||
    (ctxOrVis && ctxOrVis.root ? ctxOrVis : null);

  if (!visuals && THREE && ctxOrVis && typeof ctxOrVis === 'object') {
    visuals = createBandwidthBlinkVisuals(THREE, ctxOrVis);
  }
  if (!visuals || !visuals.root) return;

  const boss = simState && simState.boss ? simState.boss : null;
  const activeAtk = boss && boss.activeAttack ? boss.activeAttack : null;
  const activeId = (activeAtk && (activeAtk.attackId || activeAtk.id)) || (boss && boss.currentAttackId) || (simState && simState.bossAttackId) || null;
  const st =
    (activeAtk && activeAtk.attackId === 'p2_bandwidth_blink' && activeAtk.custom && activeAtk.custom.__bandwidthBlink) ||
    (simState && simState.bossController && simState.bossController.attackContext && simState.bossController.attackContext.custom && simState.bossController.attackContext.custom.__bandwidthBlink) ||
    (simState && simState.custom && simState.custom.__bandwidthBlink) ||
    (simState && simState.__bandwidthBlink) ||
    (activeId === 'p2_bandwidth_blink' ? _lastLiveState : null);

  if (!st || !boss) {
    visuals.root.visible = false;
    visuals.streakLight.intensity = 0;
    visuals.surgeLight.intensity = 0;
    visuals.lastDetonated = false;
    visuals.lastBlinksCount = 0;
    return;
  }

  const vfx = visuals.vfxManager || (ctxOrVis && ctxOrVis.vfx) || null;
  const bossModel = (ctxOrVis && ctxOrVis.bossModel) || (simState && simState.bossModel) || null;

  // Drive @22 Silicon Seraph reactive wing/fan/halberd/core hooks directly when available!
  if (bossModel && st.pose) {
    try {
      if (typeof bossModel.setWingFormation === 'function') bossModel.setWingFormation(st.pose.wingFormation || 'normal', 1.0);
      if (typeof bossModel.setWingSpread === 'function') bossModel.setWingSpread(st.pose.wingSpread ?? 1.0);
      if (typeof bossModel.setFanSpeed === 'function') bossModel.setFanSpeed(st.pose.fanSpeed ?? 1.0);
      if (typeof bossModel.setHalberdGlow === 'function') bossModel.setHalberdGlow(st.pose.halberdGlow ?? 1.0, st.pose.halberdGlowColor);
      if (typeof bossModel.setTwinHalberd === 'function') bossModel.setTwinHalberd(Boolean(st.pose.twinHalberd), 1.0);
      if (typeof bossModel.setCoreCharge === 'function') bossModel.setCoreCharge(st.pose.coreCharge ?? 0);
      if (typeof bossModel.setOverheat === 'function') bossModel.setOverheat(st.pose.overheat ?? 0);
      if (typeof bossModel.setEmissiveBoost === 'function') bossModel.setEmissiveBoost(st.pose.emissiveBoost ?? 1.0);
      if (typeof bossModel.setTelegraph === 'function') bossModel.setTelegraph(st.pose.telegraph ?? 0, st.pose.telegraphColor);
    } catch {
      /* isolate model hook differences cleanly */
    }
  }

  visuals.root.visible = true;
  visuals.time += safeDt;
  const refreshBolts = true;
  visuals.boltSeed += safeDt * 5;

  // Edge-triggered bursts & @16 VFXManager synergy
  if (st.conduits.length > visuals.lastBlinksCount) {
    const newest = st.conduits[st.conduits.length - 1];
    spawnShardBurst(visuals, newest.a.x, 1.15, newest.a.z, 14, 6.8, 4.2);
    if (vfx) {
      if (typeof vfx.spawnShockwave === 'function') {
        vfx.spawnShockwave({
          pos: { x: newest.a.x, y: 0.12, z: newest.a.z },
          endRadius: 3.4,
          duration: 0.30,
          color: 0x14e8ff,
          coreColor: 0xfff3c4,
          thickness: 0.22,
        });
      }
      if (typeof vfx.spawnDecal === 'function') {
        vfx.spawnDecal({ pos: newest.a, type: 'scorch', radius: 1.5, duration: 14, color: 0x1aff7a });
      }
    }
    visuals.lastBlinksCount = st.conduits.length;
  }

  if (st.detonated && !visuals.lastDetonated) {
    visuals.lastDetonated = true;
    const center = st.triangulation && st.triangulation.valid ? st.triangulation.center : { x: boss.x || 0, z: boss.z || 0 };
    spawnShardBurst(visuals, center.x, 0.85, center.z, 40, 12.0, 8.0);
    if (vfx) {
      if (typeof vfx.spawnShockwave === 'function') {
        vfx.spawnShockwave({
          pos: { x: center.x, y: 0.12, z: center.z },
          endRadius: st.saturationTriggered ? 9.5 : 6.0,
          duration: 0.45,
          color: 0xffc845,
          coreColor: 0xffffff,
          thickness: 0.24,
        });
        if (st.saturationTriggered && st.triangulation) {
          vfx.spawnShockwave({
            pos: { x: center.x, y: 0.8, z: center.z },
            dome: true,
            startRadius: 0.6,
            endRadius: Math.max(4.5, st.triangulation.radius * 1.25),
            duration: 0.48,
            color: 0x1aff7a,
            coreColor: 0xffc845,
          });
        }
      }
      if (typeof vfx.spawnDecal === 'function') {
        vfx.spawnDecal({
          pos: center,
          type: 'scorch',
          radius: st.saturationTriggered ? 4.2 : 2.6,
          duration: 28,
          color: st.saturationTriggered ? 0xffc845 : 0x1aff7a,
        });
      }
    }
  }

  // The discharge swells over five pictures and dies over twenty, for everything that glows here.
  visuals.surge = clamp((visuals.surge ?? 0) + (st.subStage === 'detonate' ? safeDt * 11 : -safeDt * 3), 0, 1);
  const surge = visuals.surge;
  const glow = visuals.glowColor || (visuals.glowColor = visuals.railMat.color.clone());

  // 1. Optical Sightline & Carrier Filament
  const showSightline = (st.subStage === 'windup_1' || st.subStage === 'pivot_1' || st.subStage === 'pivot_2') && st.plannedNext;
  if (showSightline) {
    const fromIdx = st.subStage === 'windup_1' ? 0 : (st.subStage === 'pivot_1' ? 1 : 2);
    const from = st.nodes[fromIdx] || { x: boss.x || 0, z: boss.z || 0 };
    const to = st.plannedNext;
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const len = Math.max(0.5, hypot2(dx, dz));
    const yaw = yawFromVec(dx, dz, boss.yaw || 0);
    const midX = (from.x + to.x) * 0.5;
    const midZ = (from.z + to.z) * 0.5;

    visuals.sightlineFloor.visible = true;
    visuals.sightlineFloor.position.set(midX, 0.045, midZ);
    visuals.sightlineFloor.rotation.set(0, yaw + Math.PI, 0);
    visuals.sightlineFloor.scale.set(2.4, 1, len);
    visuals.sightlineMat.uniforms.uTime.value = visuals.time;
    visuals.lockShown = (visuals.lockShown ?? 0) + ((st.sightlineLocked ? 1 : 0) - (visuals.lockShown ?? 0)) * 0.2; // swells over a few pictures
    visuals.sightlineMat.uniforms.uLocked.value = visuals.lockShown;
    visuals.sightlineMat.uniforms.uHeld.value += ((((activeAtk && activeAtk.delayHeldSec) || 0) >= 0.14 ? 1.0 : 0.0) - visuals.sightlineMat.uniforms.uHeld.value) * 0.2;
    visuals.sightlineMat.uniforms.uOpacity.value = 0.90;
    visuals.sightlineMat.uniforms.uLength.value = len;

    // Anchor carrier laser height to @22 Silicon Seraph chestCore world socket if mounted!
    let beamY = BANDWIDTH_BLINK_TUNING.hoverHeight;
    const chestAnchor = bossModel && (bossModel.anchors?.chestCore || bossModel.sockets?.chestCore);
    if (chestAnchor && typeof chestAnchor.getWorldPosition === 'function') {
      chestAnchor.getWorldPosition(visuals.tmpV1);
      if (Number.isFinite(visuals.tmpV1.y) && visuals.tmpV1.y > 0.2) {
        beamY = visuals.tmpV1.y;
      }
    }

    visuals.carrierBeam.visible = true;
    visuals.carrierBeam.position.set(midX, beamY, midZ);
    visuals.carrierBeam.rotation.set(0, yaw, 0);
    visuals.carrierBeam.scale.set(1.0 + visuals.lockShown * 1.5, 1.0 + visuals.lockShown * 1.5, len);
    visuals.carrierMat.opacity = 0.58 + visuals.lockShown * 0.32;
    visuals.carrierMat.color.setHex(0x3cffaa).lerp(visuals.lockColor || (visuals.lockColor = visuals.carrierMat.color.clone().setHex(0xffe08a)), visuals.lockShown);
  } else {
    visuals.sightlineFloor.visible = false;
    visuals.carrierBeam.visible = false;
  }

  // 2. Mid-Blink Optical Comet Spear
  const isBlinking = st.subStage === 'blink_1' || st.subStage === 'blink_2' || st.subStage === 'blink_3';
  if (isBlinking) {
    visuals.cometMesh.visible = true;
    visuals.cometMesh.position.set(boss.x || 0, (boss.y || 1.2) + 0.15, boss.z || 0);
    visuals.cometMesh.rotation.set(0, boss.yaw || 0, 0);
    visuals.cometMat.uniforms.uTime.value = visuals.time;
    visuals.cometMat.uniforms.uOpacity.value = 0.96;
    visuals.cometMat.uniforms.uGoldBias.value = st.subStage === 'blink_3' ? 0.9 : 0.25;
  } else {
    visuals.cometMesh.visible = false;
  }

  // 3. Instanced Optical Conduits (1 draw call!) + Merged Floor Rails (1 draw call!) + Merged Lightning (1 draw call!)
  let activeConduits = 0;
  let maxCharge = 0;
  let anyDetonated = false;
  let maxFade = 0;
  let anyBoltVisible = false;
  visuals.railPositions.fill(0);

  for (let i = 0; i < PRIMARY_BOLT_COUNT; i++) {
    const seg = st.conduits[i];
    if (!seg || seg.fade <= 0.01) {
      zeroBoltSlot(visuals.boltPositions, visuals.primaryBolts[i]);
      continue;
    }

    const curEndX = seg.a.x + (seg.b.x - seg.a.x) * seg.progress;
    const curEndZ = seg.a.z + (seg.b.z - seg.a.z) * seg.progress;
    const dx = curEndX - seg.a.x;
    const dz = curEndZ - seg.a.z;
    const len = Math.max(0.2, hypot2(dx, dz));
    const yaw = yawFromVec(dx, dz, 0);
    const midX = (seg.a.x + curEndX) * 0.5;
    const midZ = (seg.a.z + curEndZ) * 0.5;

    visuals.tmpV1.set(midX, 0.84, midZ);
    visuals.tmpQuat.setFromAxisAngle(visuals.tmpUp, yaw);
    visuals.tmpScale.set(1, 1, len);
    visuals.tmpMat.compose(visuals.tmpV1, visuals.tmpQuat, visuals.tmpScale);
    visuals.conduitInst.setMatrixAt(activeConduits++, visuals.tmpMat);

    const railHalfW = seg.detonated ? 0.92 : 0.34 + seg.charge * 0.28;
    writeFloorRailQuad(visuals.railPositions, i, seg.a.x, seg.a.z, curEndX, curEndZ, railHalfW);

    if (seg.charge > maxCharge) maxCharge = seg.charge;
    if (seg.detonated) anyDetonated = true;
    if (seg.fade > maxFade) maxFade = seg.fade;

    if (seg.charge >= 0.52 || seg.detonated) {
      anyBoltVisible = true;
      if (refreshBolts || seg.detonated) {
        const amp = seg.detonated ? 0.96 : 0.30 * seg.charge;
        const width = seg.detonated ? 0.36 : 0.12;
        writeBoltSlot(
          visuals.boltPositions,
          visuals.primaryBolts[i],
          seg.a.x, 0.86, seg.a.z,
          curEndX, 0.86, curEndZ,
          amp, width, visuals.boltSeed + i * 29
        );
      }
    } else {
      zeroBoltSlot(visuals.boltPositions, visuals.primaryBolts[i]);
    }
  }

  visuals.conduitInst.count = activeConduits;
  if (activeConduits > 0) {
    visuals.conduitInst.instanceMatrix.needsUpdate = true;
    visuals.sharedConduitMat.uniforms.uTime.value = visuals.time;
    softTo(visuals.sharedConduitMat.uniforms.uCharge, maxCharge);
    softTo(visuals.sharedConduitMat.uniforms.uDetonate, anyDetonated ? surge : 0.0);
    softTo(visuals.sharedConduitMat.uniforms.uOpacity, maxFade);

    visuals.floorRailsMesh.visible = true;
    visuals.railGeo.attributes.position.needsUpdate = true;
    visuals.railMat.color.setHex(0x1aff88).lerp(glow.setHex(0xffae38), clamp((maxCharge - 0.45) * 3, 0, 1)).lerp(glow.setHex(0xffd26a), anyDetonated ? surge : 0);
    visuals.railMat.opacity = maxFade * (0.36 + maxCharge * 0.25 + (anyDetonated ? surge * 0.21 : 0));
  } else {
    visuals.floorRailsMesh.visible = false;
  }

  // Grounding branch lightning & Triangulation converging plasma arcs (inside SAME merged mesh!)
  for (let b = 0; b < BRANCH_BOLT_COUNT; b++) {
    const seg = st.conduits[b % Math.max(1, st.conduits.length)];
    if (st.subStage === 'detonate' && seg) {
      anyBoltVisible = true;
      if (refreshBolts) {
        const u = 0.2 + ((b * 0.31) % 0.65);
        const sx = seg.a.x + (seg.b.x - seg.a.x) * u;
        const sz = seg.a.z + (seg.b.z - seg.a.z) * u;
        const ox = sx + boltNoise(b * 5, visuals.boltSeed) * 2.2;
        const oz = sz + boltNoise(b * 5 + 1, visuals.boltSeed) * 2.2;
        writeBoltSlot(visuals.boltPositions, visuals.branchBolts[b], sx, 0.96, sz, ox, 0.04, oz, 0.44, 0.19, visuals.boltSeed + b * 43);
      }
    } else {
      zeroBoltSlot(visuals.boltPositions, visuals.branchBolts[b]);
    }
  }

  const tri = st.triangulation;
  for (let c = 0; c < CONVERGE_BOLT_COUNT; c++) {
    if (st.subStage === 'detonate' && tri && tri.valid && tri.triangle) {
      anyBoltVisible = true;
      if (refreshBolts) {
        const v = tri.triangle.vertices[c];
        writeBoltSlot(
          visuals.boltPositions,
          visuals.convergeBolts[c],
          v.x, 1.15, v.z,
          tri.center.x, 1.35, tri.center.z,
          0.65, 0.28, visuals.boltSeed + c * 71
        );
      }
    } else {
      zeroBoltSlot(visuals.boltPositions, visuals.convergeBolts[c]);
    }
  }

  visuals.lightningMesh.visible = anyBoltVisible;
  if (anyBoltVisible) {
    visuals.boltGeo.attributes.position.needsUpdate = true;
    visuals.boltMat.color.setHex(0x56ffba).lerp(glow.setHex(0xffe28a), surge);
    visuals.boltMat.opacity = 0.62 + surge * 0.28;
  }

  // 4. 4 Floating Prism Relay Pylons (1 InstancedMesh)
  const pylonFade = st.conduits.length > 0 ? st.conduits[0].fade : 1.0;
  const pylonCount = Math.min(4, st.nodes.length);
  if (pylonCount > 0 && pylonFade > 0.02) {
    visuals.pylonInst.count = pylonCount;
    visuals.pylonSpin = (visuals.pylonSpin ?? 0) + safeDt * (3.4 + surge * 6); // adds up, so a new speed never jumps the angle
    const scaleBoost = (1.0 + surge * 0.5) * pylonFade;
    for (let i = 0; i < pylonCount; i++) {
      const n = st.nodes[i];
      visuals.tmpV1.set(n.x, 1.08 + Math.sin(visuals.time * 5.0 + i * 1.4) * 0.16, n.z);
      visuals.tmpQuat.setFromAxisAngle(visuals.tmpUp, visuals.pylonSpin + i * 1.1);
      visuals.tmpScale.set(scaleBoost, scaleBoost, scaleBoost);
      visuals.tmpMat.compose(visuals.tmpV1, visuals.tmpQuat, visuals.tmpScale);
      visuals.pylonInst.setMatrixAt(i, visuals.tmpMat);
    }
    visuals.pylonInst.instanceMatrix.needsUpdate = true;
    visuals.pylonMat.emissive.setHex(0x1eff88).lerp(glow.setHex(0xffc845), surge);
    visuals.pylonMat.emissiveIntensity = 2.2 + surge * 1.0;
    visuals.pylonMat.opacity += (pylonFade * 0.92 - visuals.pylonMat.opacity) * 0.22;
  } else {
    visuals.pylonInst.count = 0;
  }

  // 5. 3 Hardlight Seraph Afterimages (1 InstancedMesh!)
  let ghostCount = 0;
  let avgAlpha = 0;
  let avgDissolve = 0;
  for (let i = 0; i < 3; i++) {
    const data = st.afterimages[i];
    if (!data || data.alpha <= 0.01) continue;
    visuals.tmpV1.set(data.x, data.y, data.z);
    visuals.tmpQuat.setFromAxisAngle(visuals.tmpUp, data.yaw);
    visuals.tmpScale.set(1, 1, 1);
    visuals.tmpMat.compose(visuals.tmpV1, visuals.tmpQuat, visuals.tmpScale);
    visuals.afterimageInst.setMatrixAt(ghostCount++, visuals.tmpMat);
    avgAlpha += data.alpha;
    avgDissolve += data.dissolve;
  }
  visuals.afterimageInst.count = ghostCount;
  if (ghostCount > 0) {
    visuals.afterimageInst.instanceMatrix.needsUpdate = true;
    visuals.ghostMat.uniforms.uTime.value = visuals.time;
    visuals.ghostMat.uniforms.uOpacity.value = avgAlpha / ghostCount;
    visuals.ghostMat.uniforms.uDissolve.value = avgDissolve / ghostCount;
  }

  // 6. Triangulation Saturation Floor Prism Field + Rising Vertical Prism Curtain
  const showTri =
    tri &&
    tri.valid &&
    tri.triangle &&
    pylonFade > 0.02 &&
    (st.subStage === 'charge_detonate' || st.subStage === 'detonate' || st.subStage === 'recovery');

  if (showTri) {
    const verts = tri.triangle.vertices;
    visuals.triFieldMesh.visible = true;
    visuals.triPositions[0] = verts[0].x; visuals.triPositions[1] = 0.055; visuals.triPositions[2] = verts[0].z;
    visuals.triPositions[3] = verts[1].x; visuals.triPositions[4] = 0.055; visuals.triPositions[5] = verts[1].z;
    visuals.triPositions[6] = verts[2].x; visuals.triPositions[7] = 0.055; visuals.triPositions[8] = verts[2].z;
    visuals.triGeo.attributes.position.needsUpdate = true;
    visuals.triMat.uniforms.uTime.value = visuals.time;
    visuals.triMat.uniforms.uCharge.value = 0.85 + surge * 0.15;
    visuals.triMat.uniforms.uSurge.value = surge;
    softTo(visuals.triMat.uniforms.uOpacity, pylonFade * (0.64 + surge * 0.22));

    visuals.curtainShown = (visuals.curtainShown ?? 1.5) + ((st.subStage === 'detonate' ? 3.2 : (st.subStage === 'charge_detonate' ? 1.5 : 2.1 * pylonFade)) - (visuals.curtainShown ?? 1.5)) * 0.2;
    const curtainH = visuals.curtainShown;
    visuals.curtainMesh.visible = true;
    writeCurtainQuad(visuals.curtainPositions, 0, verts[0], verts[1], curtainH);
    writeCurtainQuad(visuals.curtainPositions, 1, verts[1], verts[2], curtainH);
    writeCurtainQuad(visuals.curtainPositions, 2, verts[2], verts[0], curtainH);
    visuals.curtainGeo.attributes.position.needsUpdate = true;
    visuals.curtainMat.uniforms.uTime.value = visuals.time;
    visuals.curtainMat.uniforms.uSurge.value = surge;
    softTo(visuals.curtainMat.uniforms.uOpacity, pylonFade * (0.42 + surge * 0.34));
  } else {
    visuals.triFieldMesh.visible = false;
    visuals.curtainMesh.visible = false;
  }

  // 7. Pooled Hex-Shards (1 InstancedMesh)
  let activeShards = 0;
  for (let i = 0; i < visuals.shards.length; i++) {
    const s = visuals.shards[i];
    if (!s.active) continue;
    s.age += safeDt;
    if (s.age >= s.life) {
      s.active = false;
      continue;
    }
    s.vy -= 14.0 * safeDt;
    s.x += s.vx * safeDt;
    s.y = Math.max(0.05, s.y + s.vy * safeDt);
    s.z += s.vz * safeDt;
    s.rot += 9.0 * safeDt;
    const shrink = (1 - s.age / s.life) * s.scale;
    visuals.tmpV1.set(s.x, s.y, s.z);
    visuals.tmpQuat.setFromAxisAngle(visuals.tmpUp, s.rot);
    visuals.tmpScale.set(shrink, shrink, shrink);
    visuals.tmpMat.compose(visuals.tmpV1, visuals.tmpQuat, visuals.tmpScale);
    visuals.shardInst.setMatrixAt(activeShards++, visuals.tmpMat);
  }
  visuals.shardInst.count = activeShards;
  if (activeShards > 0) {
    visuals.shardInst.instanceMatrix.needsUpdate = true;
    visuals.shardMat.color.setHex(0x55ffb8).lerp(glow.setHex(0xffd76a), surge);
  }

  // 8. Dynamic Specular Point Lights
  visuals.streakLight.position.set(boss.x || 0, 1.5, boss.z || 0);
  visuals.streakLight.intensity = isBlinking ? 7.2 : (st.sightlineLocked ? 3.8 : 1.6 * pylonFade);

  if (st.subStage === 'detonate') {
    const center = tri && tri.valid ? tri.center : { x: boss.x || 0, z: boss.z || 0 };
    visuals.surgeLight.position.set(center.x, 1.9, center.z);
    visuals.surgeLight.intensity = st.saturationTriggered ? 13.0 : 8.0;
  } else {
    visuals.surgeLight.intensity = Math.max(0, visuals.surgeLight.intensity - safeDt * 28.0);
  }
}

function disposeBandwidthBlinkVisuals(arg1, arg2) {
  const visuals =
    (arg2 && arg2.__bandwidthBlinkVis) ||
    (arg1 && arg1.__bandwidthBlinkVis) ||
    (arg1 && arg1.root ? arg1 : null);
  if (!visuals) return;
  if (visuals.root && visuals.root.parent) {
    visuals.root.parent.remove(visuals.root);
  }
  const seenGeo = new Set();
  const seenMat = new Set();
  visuals.root.traverse((obj) => {
    if (obj.geometry && !seenGeo.has(obj.geometry)) {
      seenGeo.add(obj.geometry);
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && !seenMat.has(m)) {
          seenMat.add(m);
          m.dispose();
        }
      }
    }
  });
  if (visuals._parentObj && _visualsByParent.get(visuals._parentObj) === visuals) {
    _visualsByParent.delete(visuals._parentObj);
  }
  if (arg2 && arg2.__bandwidthBlinkVis === visuals) delete arg2.__bandwidthBlinkVis;
  if (arg1 && arg1.__bandwidthBlinkVis === visuals) delete arg1.__bandwidthBlinkVis;
}

export default attack;
