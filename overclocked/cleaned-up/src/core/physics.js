/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Core Physics Engine (src/core/physics.js)
 * Owner: Session 15 (@engine)
 *
 * Pure 60Hz headless-safe ES Module (ZERO DOM, ZERO WebGL, ZERO Three.js imports).
 * Runs identically in browser 1920x1080 gameplay AND Node.js 24 automated balance sims.
 *
 * Subsystems:
 * 1. Deterministic Mulberry32 PRNG & right-handed Y-up (+Z forward) math helpers.
 * 2. Continuous swept Hitbox-vs-Hurtbox intersection across 9 shapes:
 *    SPHERE, CYLINDER/PILLAR, CONE/ARC/SECTOR, RING/ANNULUS, BOX/OBB,
 *    CAPSULE/SEGMENT/LINE/BEAM/RAY, TRIANGLE/POLY2D (accepts [x,z] tuples or {x,z}).
 * 3. Soulslike Hit Resolution with canonical HIT_OUTCOME tagging:
 *    DODGED_IFRAMES, GRABBED, PARRIED, GUARD_BREAK, BLOCKED,
 *    HEAL_INTERCEPT, ROLL_CATCH, EXHAUSTED_PUNISH, HIT, plus near-miss GRAZE.
 * 4. Phase 1 Executive Rolly Chair momentum/caster-swivel/drift-spark physics (NO dodge!).
 * 5. Phase 2 Silicon Seraph hover-spring & aerodynamic bank-glide physics + safe blink.
 * 6. Employee fast soulslike locomotion, roll curve, airborne launch, i-frame body separation.
 * 7. Command Grab socket controller (Pink-Slip Grab & Overclock Singularity Grab).
 * 8. Arena perimeter clamping (17.6m wall), solid/temporary obstacles, wall-splat events,
 *    world raycasts, and multi-bounce reflective prism beam tracing.
 * 9. Spatial force fields (Cooling Maelstrom suction) & floor surface zones (coolant/thermal).
 * 10. Destructible Prism Penthouse props (incl. East GPU Oven burst) + zero-GC pooled
 *     3D rigid-body debris with Phase 2 anti-gravity lift & InstancedMesh Float32Array sync.
 *
 * World Convention (locked to notes/ARCHITECTURE.md & src/contracts/constants.js):
 * - 1 unit = 1 meter, +Y up, floor y = 0, ceiling y = 14.0m, arena wall R = 17.6m.
 * - Yaw = 0 faces +Z: forward = (sin(yaw), 0, cos(yaw)), right = (cos(yaw), 0, -sin(yaw)).
 */

import {
  WORLD,
  COMBAT_TUNING,
  HIT_OUTCOME,
  DAMAGE_TYPE,
  EMP_ACTION_STATE,
  EVENTS,
} from '../contracts/index.js';

// ---------------------------------------------------------------------------
// Deterministic Seeded PRNG (Mulberry32)
// ---------------------------------------------------------------------------

/**
 * Create a deterministic PRNG returning floats in [0, 1).
 * @param {number} [seed=0x76726474]
 * @returns {() => number}
 */
export function createRng(seed = 0x76726474) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Math & Angle Helpers (Studio Locked: +Z forward, right = (cos, 0, -sin))
// ---------------------------------------------------------------------------

const TWO_PI = Math.PI * 2;
const EPS = 1e-6;

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function wrapAngle(a) {
  let r = (a + Math.PI) % TWO_PI;
  if (r < 0) r += TWO_PI;
  return r - Math.PI;
}

export function shortestAngleDelta(from, to) {
  return wrapAngle(to - from);
}

export function damp(current, target, lambda, dt) {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function dampAngle(current, target, lambda, dt) {
  const delta = shortestAngleDelta(current, target);
  return wrapAngle(current + delta * (1 - Math.exp(-lambda * dt)));
}

export function forwardFromYaw(yaw) {
  return { x: Math.sin(yaw), z: Math.cos(yaw) };
}

export function rightFromYaw(yaw) {
  // Local object +X under Three.js rotateY(yaw) (notes/ARCHITECTURE.md Sec 3)
  return { x: Math.cos(yaw), z: -Math.sin(yaw) };
}

export function screenRightFromYaw(yaw) {
  // Camera screen-right when facing +Z from behind: forward x up = (-cos(yaw), 0, sin(yaw))
  return { x: -Math.cos(yaw), z: Math.sin(yaw) };
}

export function yawFromDir(dx, dz) {
  return Math.atan2(dx, dz);
}

// ---------------------------------------------------------------------------
// Entity Schema Adapters (Supports BOTH flat BossState/EmployeeState AND {pos,vel})
// ---------------------------------------------------------------------------

function readEntityYaw(e) {
  return e.yaw ?? e.facingYaw ?? 0;
}

function writeEntityYaw(e, yaw) {
  if ('yaw' in e || !('facingYaw' in e)) e.yaw = yaw;
  if ('facingYaw' in e) e.facingYaw = yaw;
}

function readEntityPos(e) {
  if (e.pos) {
    return { x: e.pos.x ?? 0, y: e.pos.y ?? 0, z: e.pos.z ?? 0 };
  }
  return { x: e.x ?? 0, y: e.y ?? 0, z: e.z ?? 0 };
}

function writeEntityPos(e, x, y, z) {
  if (e.pos) {
    e.pos.x = x;
    e.pos.y = y;
    e.pos.z = z;
  }
  if ('x' in e || !e.pos) e.x = x;
  if ('y' in e || !e.pos) e.y = y;
  if ('z' in e || !e.pos) e.z = z;
}

function readEntityVel(e) {
  if (e.vel) {
    return { x: e.vel.x ?? 0, y: e.vel.y ?? 0, z: e.vel.z ?? 0 };
  }
  return { x: e.vx ?? 0, y: e.vy ?? 0, z: e.vz ?? 0 };
}

function writeEntityVel(e, vx, vy, vz) {
  if (e.vel) {
    e.vel.x = vx;
    e.vel.y = vy;
    e.vel.z = vz;
  }
  if ('vx' in e || !e.vel) e.vx = vx;
  if ('vy' in e || !e.vel) e.vy = vy;
  if ('vz' in e || !e.vel) e.vz = vz;
}

function getEntityTeam(e) {
  if (e.team) return e.team;
  if (e.phase === 1 || e.phase === 2 || e.id === 'boss' || e.id === 'mercer') return 'boss';
  return 'employee';
}

function isEntityDead(e) {
  return Boolean(
    e.dead ||
    e.actionState === 'DEAD' ||
    e.state === 'DEFEATED' ||
    (typeof e.hp === 'number' && e.hp <= 0)
  );
}

// ---------------------------------------------------------------------------
// Canonical Spec-Synced Tuning Constants (notes/soulslike-combat-spec.md)
// ---------------------------------------------------------------------------

export const DEFAULT_ARENA_CONFIG = Object.freeze({
  radius: WORLD.ARENA_WALL_RADIUS,         // 17.6m hard clamp
  floorRadius: WORLD.ARENA_RADIUS,         // 18.0m combat circle
  outerRadius: WORLD.PERIMETER_OUTER_RADIUS, // 24.0m glass perimeter
  ceilingHeight: WORLD.CEILING_HEIGHT,     // 14.0m P1 skylight
  gravity: 28.0,
  wallSplatSpeedThreshold: 11.0,
  wallBounceRestitution: 0.28,
});

export const DEFAULT_CHAIR_CONFIG = Object.freeze({
  mass: 145.0,
  radius: WORLD.BOSS_P1_RADIUS,            // 0.95m
  height: WORLD.BOSS_P1_HEIGHT,            // 1.85m
  maxSpeed: 5.4,                           // Spec: Fwd 5.4 m/s
  backSpeed: 3.2,                          // Spec: Back 3.2 m/s
  accel: 14.0,                             // Spec: 14 m/s^2
  pushKickImpulse: 1.05,                   // Tactile foot-push start burst
  rollingDrag: 5.2,                        // Spec: 5.2/s coast drag
  lateralGrip: 7.2,                        // Grip when aligned with casters
  driftLateralGrip: 1.55,                  // Controlled powerslide during drift/spin
  driftSpeedThreshold: 3.0,
  driftYawRateThreshold: 2.3,
  sparkSlipThreshold: 2.2,                 // Charter: sparks on lateral slip > 2.2 m/s
  maxTurnRate: 4.5,                        // Spec: Neutral 4.5 rad/s (windup 1.6, active 0.35)
  chairBaseFollowRate: 5.8,                // 5-caster wheelbase trails torso swivel
  casterWheelRadius: 0.055,
  leanRollScale: 0.044,
  leanPitchScale: 0.034,
  maxLeanRad: 0.19,                        // ~11 deg executive lean
  driftBreakPropSpeed: 6.2,
  knockbackResistance: 0.72,
});

export const DEFAULT_SERAPH_CONFIG = Object.freeze({
  mass: 190.0,
  radius: WORLD.BOSS_P2_RADIUS,            // 1.15m
  height: WORLD.BOSS_P2_HEIGHT,            // 2.8m
  hoverHeight: WORLD.BOSS_P2_HOVER_Y,      // 0.45m baseline combat hover (+ override up to 1.8m)
  hoverBobAmp: 0.12,
  hoverBobFreq: 2.2,
  hoverSpringK: 28.0,
  hoverDamping: 7.8,
  maxSpeed: 7.2,                           // Spec: Hover 7.2 m/s all dirs
  accel: 20.0,                             // Spec: 20 m/s^2
  airDrag: 4.6,                            // Spec: 4.6/s drag
  maxTurnRate: 6.0,                        // Spec: Neutral 6.0 rad/s (windup 2.6, active 0.80)
  bankRollScale: 0.055,
  bankPitchScale: 0.04,
  maxBankRad: 0.32,
  knockbackResistance: 0.85,
});

export const DEFAULT_EMPLOYEE_CONFIG = Object.freeze({
  mass: 72.0,
  radius: WORLD.EMPLOYEE_RADIUS,           // 0.48m
  height: WORLD.EMPLOYEE_HEIGHT,           // 1.75m
  iFrameRadiusScale: 0.65,                 // Classic soulslike roll clearance around boss body
  walkSpeed: 6.0,                          // Spec: Jog 6.0 m/s
  sprintSpeed: 8.5,                        // Spec: Sprint 8.5 m/s
  rollSpeed: 11.8,                         // ~4.6m over 0.40s roll
  backstepSpeed: 8.6,
  jumpSpeed: 8.2,                          // Clears <0.9m floor waves (~0.45s air time)
  groundAccel: 54.0,
  groundDecel: 46.0,
  airAccel: 13.0,
  knockbackDrag: 4.8,
  turnRate: 14.0,                          // Spec: 14 rad/s neutral
  guardArcCos: 0.25,                       // ~75 deg frontal block half-angle
  parryArcCos: 0.15,                       // ~81 deg frontal parry half-angle
  grazeMargin: 0.85,
  rollCatchMultiplier: 1.25,               // Spec: 1.25x roll-catch damage
  rollCatchExtraHitstop: 0.04,             // Spec: +40ms hitstop on roll-catch
  guardBreakMultiplier: 1.5,               // Spec: 1.5x guard-break bonus
  guardBreakStunSec: 1.5,                  // Spec: 1.5s kneel
});

// ---------------------------------------------------------------------------
// Low-Level Geometry & Continuous Swept Intersection Primitives
// ---------------------------------------------------------------------------

export function closestPointOnSegment2D(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  const t = lenSq > EPS ? clamp(((px - ax) * abx + (pz - az) * abz) / lenSq, 0, 1) : 0;
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  return { x: cx, z: cz, t, distSq: dx * dx + dz * dz };
}

export function closestPointOnSegment3D(px, py, pz, ax, ay, az, bx, by, bz) {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const lenSq = abx * abx + aby * aby + abz * abz;
  const t = lenSq > EPS
    ? clamp(((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / lenSq, 0, 1)
    : 0;
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  return { x: cx, y: cy, z: cz, t, distSq: dx * dx + dy * dy + dz * dz };
}

/** Exact squared distance & closest points between two 3D segments P1-Q1 and P2-Q2. */
export function segmentSegmentDistSq3D(
  p1x, p1y, p1z, q1x, q1y, q1z,
  p2x, p2y, p2z, q2x, q2y, q2z
) {
  const d1x = q1x - p1x, d1y = q1y - p1y, d1z = q1z - p1z;
  const d2x = q2x - p2x, d2y = q2y - p2y, d2z = q2z - p2z;
  const rx = p1x - p2x, ry = p1y - p2y, rz = p1z - p2z;
  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;

  let s = 0;
  let t = 0;
  if (a <= EPS && e <= EPS) {
    s = 0; t = 0;
  } else if (a <= EPS) {
    s = 0; t = clamp(f / e, 0, 1);
  } else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= EPS) {
      t = 0; s = clamp(-c / a, 0, 1);
    } else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z;
      const denom = a * e - b * b;
      s = denom !== 0 ? clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0; s = clamp(-c / a, 0, 1);
      } else if (t > 1) {
        t = 1; s = clamp((b - c) / a, 0, 1);
      }
    }
  }

  const c1x = p1x + d1x * s, c1y = p1y + d1y * s, c1z = p1z + d1z * s;
  const c2x = p2x + d2x * t, c2y = p2y + d2y * t, c2z = p2z + d2z * t;
  const dx = c2x - c1x, dy = c2y - c1y, dz = c2z - c1z;
  return {
    distSq: dx * dx + dy * dy + dz * dz,
    s,
    t,
    c1: { x: c1x, y: c1y, z: c1z },
    c2: { x: c2x, y: c2y, z: c2z },
  };
}

/** Continuous 2D swept circle vs circle test (A0->A1 vs B0->B1). */
export function sweptCircleVsCircle2D(ax0, az0, ax1, az1, ra, bx0, bz0, bx1, bz1, rb) {
  const rSum = ra + rb;
  const sx = ax0 - bx0;
  const sz = az0 - bz0;
  const c = sx * sx + sz * sz - rSum * rSum;
  if (c <= 0) {
    const d = Math.hypot(sx, sz) || 1;
    const nx = sx / d, nz = sz / d;
    return { hit: true, toi: 0, point: { x: bx0 + nx * rb, z: bz0 + nz * rb }, normal: { x: nx, z: nz } };
  }
  const vx = (ax1 - ax0) - (bx1 - bx0);
  const vz = (az1 - az0) - (bz1 - bz0);
  const a = vx * vx + vz * vz;
  if (a < EPS) return { hit: false, toi: 1, point: null, normal: null };
  const b = sx * vx + sz * vz;
  if (b >= 0) return { hit: false, toi: 1, point: null, normal: null };
  const disc = b * b - a * c;
  if (disc < 0) return { hit: false, toi: 1, point: null, normal: null };
  const toi = (-b - Math.sqrt(disc)) / a;
  if (toi < 0 || toi > 1) return { hit: false, toi: 1, point: null, normal: null };
  const ax = ax0 + (ax1 - ax0) * toi, az = az0 + (az1 - az0) * toi;
  const bx = bx0 + (bx1 - bx0) * toi, bz = bz0 + (bz1 - bz0) * toi;
  const nx0 = ax - bx, nz0 = az - bz;
  const d = Math.hypot(nx0, nz0) || 1;
  const nx = nx0 / d, nz = nz0 / d;
  return { hit: true, toi, point: { x: bx + nx * rb, z: bz + nz * rb }, normal: { x: nx, z: nz } };
}

function polyX(pt) {
  return Array.isArray(pt) ? pt[0] : pt.x;
}

function polyZ(pt) {
  return Array.isArray(pt) ? pt[1] : pt.z;
}

/** 2D point-in-polygon test on XZ plane (supports [{x,z}] or [[x,z]] tuples from arena-layout.js). */
export function pointInPolygon2D(px, pz, points) {
  if (!points || points.length < 3) return false;
  let inside = false;
  const n = points.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = polyX(points[i]), zi = polyZ(points[i]);
    const xj = polyX(points[j]), zj = polyZ(points[j]);
    if (((zi > pz) !== (zj > pz)) && (px < ((xj - xi) * (pz - zi)) / (zj - zi + EPS) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

export function circleVsPolygon2D(cx, cz, radius, points) {
  if (!points || points.length < 3) {
    return { hit: false, dist: Infinity, closestPoint: { x: cx, z: cz } };
  }
  if (pointInPolygon2D(cx, cz, points)) {
    return { hit: true, dist: 0, closestPoint: { x: cx, z: cz } };
  }
  let minDistSq = Infinity;
  let bestX = cx, bestZ = cz;
  const n = points.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const res = closestPointOnSegment2D(
      cx, cz,
      polyX(points[j]), polyZ(points[j]),
      polyX(points[i]), polyZ(points[i])
    );
    if (res.distSq < minDistSq) {
      minDistSq = res.distSq;
      bestX = res.x;
      bestZ = res.z;
    }
  }
  const dist = Math.sqrt(minDistSq);
  return { hit: dist <= radius, dist: Math.max(0, dist - radius), closestPoint: { x: bestX, z: bestZ } };
}

/** Extract an entity's vertical capsule hurtbox (works on both flat and {pos} entity schemas). */
export function getEntityHurtbox(entity) {
  const pos = readEntityPos(entity);
  const team = getEntityTeam(entity);
  const defaultR = team === 'boss'
    ? (entity.phase === 2 ? WORLD.BOSS_P2_RADIUS : WORLD.BOSS_P1_RADIUS)
    : WORLD.EMPLOYEE_RADIUS;
  const defaultH = team === 'boss'
    ? (entity.phase === 2 ? WORLD.BOSS_P2_HEIGHT : WORLD.BOSS_P1_HEIGHT)
    : WORLD.EMPLOYEE_HEIGHT;
  const r = entity.hurtRadius ?? entity.radius ?? defaultR;
  const h = entity.height ?? defaultH;
  const prevX = entity.prevPos ? entity.prevPos.x : pos.x;
  const prevZ = entity.prevPos ? entity.prevPos.z : pos.z;
  return {
    x: pos.x,
    z: pos.z,
    prevX,
    prevZ,
    yBottom: pos.y,
    yTop: pos.y + h,
    radius: r,
    centerY: pos.y + h * 0.5,
  };
}

/**
 * Unified swept Hitbox vs Entity Hurtbox intersection test.
 * Case-insensitive shape normalization supports ALL contract HITBOX_SHAPE.* & attack custom shapes:
 *   'sphere', 'capsule'|'segment'|'line'|'beam'|'ray', 'cylinder'|'pillar'|'circle',
 *   'ring'|'annulus', 'cone'|'arc'|'sector', 'box'|'obb'|'rect', 'poly2d'|'triangle'.
 */
export function intersectHitboxVsHurtbox(hb, hurtbox, grazeMargin = DEFAULT_EMPLOYEE_CONFIG.grazeMargin) {
  const shape = String(hb.shape || 'sphere').toLowerCase();
  const hx = hurtbox.x;
  const hz = hurtbox.z;
  const hr = hurtbox.radius;
  const hyMin = hurtbox.yBottom;
  const hyMax = hurtbox.yTop;
  const hcy = hurtbox.centerY;

  const capLowY = Math.min(hyMax, hyMin + Math.min(hr, (hyMax - hyMin) * 0.5));
  const capHighY = Math.max(capLowY, hyMax - Math.min(hr, (hyMax - hyMin) * 0.5));

  const makeResult = (surfaceDist, px, py, pz, nx, ny, nz) => {
    const len = Math.hypot(nx, ny, nz);
    const hit = surfaceDist <= 0;
    const grazeDist = Math.max(0, surfaceDist);
    return {
      hit,
      grazed: !hit && grazeDist <= grazeMargin,
      grazeDist,
      distance: grazeDist,
      penetration: hit ? -surfaceDist : 0,
      point: { x: px, y: py, z: pz },
      normal: {
        x: len > EPS ? nx / len : 0,
        y: len > EPS ? ny / len : 1,
        z: len > EPS ? nz / len : 0,
      },
    };
  };

  if (shape === 'sphere') {
    const x1 = hb.x ?? hb.pos?.x ?? 0;
    const y1 = hb.y ?? hb.pos?.y ?? 1.0;
    const z1 = hb.z ?? hb.pos?.z ?? 0;
    const x0 = hb.prevX ?? x1;
    const y0 = hb.prevY ?? y1;
    const z0 = hb.prevZ ?? z1;
    const r = hb.radius ?? 1.0;

    const res = segmentSegmentDistSq3D(x0, y0, z0, x1, y1, z1, hx, capLowY, hz, hx, capHighY, hz);
    const surfaceDist = Math.sqrt(res.distSq) - (r + hr);
    return makeResult(
      surfaceDist,
      (res.c1.x + res.c2.x) * 0.5,
      (res.c1.y + res.c2.y) * 0.5,
      (res.c1.z + res.c2.z) * 0.5,
      (res.c2.x - res.c1.x) || (hx - x1),
      res.c2.y - res.c1.y,
      (res.c2.z - res.c1.z) || (hz - z1)
    );
  }

  if (shape === 'capsule' || shape === 'segment' || shape === 'beam' || shape === 'ray' || shape === 'line') {
    let ax, ay, az, bx, by, bz;
    if (hb.ax !== undefined || hb.x1 !== undefined || hb.a) {
      ax = hb.ax ?? hb.x1 ?? hb.a?.x ?? hb.x ?? 0;
      ay = hb.ay ?? hb.y1 ?? hb.a?.y ?? hb.y ?? 1.0;
      az = hb.az ?? hb.z1 ?? hb.a?.z ?? hb.z ?? 0;
      bx = hb.bx ?? hb.x2 ?? hb.b?.x ?? ax;
      by = hb.by ?? hb.y2 ?? hb.b?.y ?? ay;
      bz = hb.bz ?? hb.z2 ?? hb.b?.z ?? az;
    } else {
      ax = hb.x ?? hb.origin?.x ?? hb.pos?.x ?? 0;
      ay = hb.y ?? hb.origin?.y ?? hb.pos?.y ?? 1.1;
      az = hb.z ?? hb.origin?.z ?? hb.pos?.z ?? 0;
      const yaw = hb.yaw ?? 0;
      const dx = hb.dx ?? hb.dir?.x ?? Math.sin(yaw);
      const dy = hb.dy ?? hb.dir?.y ?? 0;
      const dz = hb.dz ?? hb.dir?.z ?? Math.cos(yaw);
      const len = hb.length ?? 18.0;
      const dNorm = Math.hypot(dx, dy, dz) || 1;
      bx = ax + (dx / dNorm) * len;
      by = ay + (dy / dNorm) * len;
      bz = az + (dz / dNorm) * len;
    }
    const r = hb.radius ?? (hb.width ? hb.width * 0.5 : 0.55);
    const res = segmentSegmentDistSq3D(ax, ay, az, bx, by, bz, hx, capLowY, hz, hx, capHighY, hz);
    const surfaceDist = Math.sqrt(res.distSq) - (r + hr);
    return makeResult(
      surfaceDist,
      (res.c1.x + res.c2.x) * 0.5,
      (res.c1.y + res.c2.y) * 0.5,
      (res.c1.z + res.c2.z) * 0.5,
      res.c2.x - res.c1.x,
      res.c2.y - res.c1.y,
      res.c2.z - res.c1.z
    );
  }

  if (shape === 'cylinder' || shape === 'pillar' || shape === 'circle') {
    const cx = hb.x ?? hb.pos?.x ?? 0;
    const cz = hb.z ?? hb.pos?.z ?? 0;
    const yMin = hb.yMin ?? hb.y ?? 0;
    const yMax = hb.yMax ?? (yMin + (hb.height ?? 3.5));
    const r = hb.radius ?? 1.5;

    const prevX = hb.prevX ?? cx;
    const prevZ = hb.prevZ ?? cz;
    const seg = closestPointOnSegment2D(hx, hz, prevX, prevZ, cx, cz);
    const horizDist = Math.sqrt(seg.distSq) - (r + hr);
    const vertDist = hyMax < yMin ? (yMin - hyMax) : hyMin > yMax ? (hyMin - yMax) : 0;
    const surfaceDist = (horizDist > 0 && vertDist > 0)
      ? Math.hypot(horizDist, vertDist)
      : Math.max(horizDist, vertDist);
    return makeResult(surfaceDist, hx, clamp(hcy, yMin, yMax), hz, hx - seg.x, 0, hz - seg.z);
  }

  if (shape === 'ring' || shape === 'annulus') {
    const cx = hb.x ?? hb.pos?.x ?? 0;
    const cz = hb.z ?? hb.pos?.z ?? 0;
    const innerR = Math.max(0, hb.innerRadius ?? 0);
    const outerR = Math.max(innerR, hb.outerRadius ?? hb.radius ?? 4.0);
    const yMin = hb.yMin ?? 0;
    const yMax = hb.yMax ?? (hb.height ?? 0.9); // Default <0.9m so soulslike jump clears floor waves!

    const dx = hx - cx;
    const dz = hz - cz;
    const radialDist = Math.hypot(dx, dz);

    let bandDist = 0;
    if (radialDist + hr < innerR) {
      bandDist = innerR - (radialDist + hr);
    } else if (radialDist - hr > outerR) {
      bandDist = (radialDist - hr) - outerR;
    } else {
      bandDist = -Math.min((radialDist + hr) - innerR, outerR - (radialDist - hr));
    }

    // Continuous radial expansion check so fast expanding rings never skip over an entity
    if (bandDist > 0 && hb.prevOuterRadius !== undefined && hb.prevInnerRadius !== undefined) {
      const minBand = Math.min(hb.prevInnerRadius, innerR);
      const maxBand = Math.max(hb.prevOuterRadius, outerR);
      if (radialDist + hr >= minBand && radialDist - hr <= maxBand) {
        bandDist = -0.05;
      }
    }

    const vertDist = hyMax < yMin ? (yMin - hyMax) : hyMin > yMax ? (hyMin - yMax) : 0;
    const surfaceDist = (bandDist > 0 && vertDist > 0)
      ? Math.hypot(bandDist, vertDist)
      : Math.max(bandDist, vertDist);
    const nx = radialDist > EPS ? dx / radialDist : 1;
    const nz = radialDist > EPS ? dz / radialDist : 0;
    return makeResult(
      surfaceDist,
      cx + nx * clamp(radialDist, innerR, outerR),
      clamp(hcy, yMin, yMax),
      cz + nz * clamp(radialDist, innerR, outerR),
      nx, 0.15, nz
    );
  }

  if (shape === 'arc' || shape === 'sector' || shape === 'cone') {
    const cx = hb.x ?? hb.pos?.x ?? 0;
    const cz = hb.z ?? hb.pos?.z ?? 0;
    const innerR = Math.max(0, hb.innerRadius ?? 0);
    const outerR = Math.max(innerR, hb.outerRadius ?? hb.radius ?? 4.5);
    const yMin = hb.yMin ?? 0;
    const yMax = hb.yMax ?? (hb.height ?? 2.5);
    const yaw = hb.yaw ?? 0;
    // Support BOTH halfAngle and contract HitboxSpec.angle (full cone angle in radians)
    const rawHalf = hb.halfAngle !== undefined
      ? hb.halfAngle
      : (hb.angle !== undefined ? hb.angle * 0.5 : Math.PI * 0.35);
    const halfAngle = clamp(rawHalf, 0.01, Math.PI);

    const dx = hx - cx;
    const dz = hz - cz;
    const radialDist = Math.hypot(dx, dz);
    const vertDist = hyMax < yMin ? (yMin - hyMax) : hyMin > yMax ? (hyMin - yMax) : 0;

    let radDist = 0;
    if (radialDist + hr < innerR) radDist = innerR - (radialDist + hr);
    else if (radialDist - hr > outerR) radDist = (radialDist - hr) - outerR;
    else radDist = -Math.min((radialDist + hr) - innerR, outerR - (radialDist - hr));

    let angExcess = 0;
    if (halfAngle < Math.PI - 0.001 && radialDist > EPS) {
      const targetAngle = Math.atan2(dx, dz);
      const radiusAngularSlack = radialDist > hr ? Math.asin(clamp(hr / radialDist, 0, 1)) : Math.PI;

      if (hb.prevYaw !== undefined && Math.abs(shortestAngleDelta(hb.prevYaw, yaw)) > 0.02) {
        const sweepDelta = shortestAngleDelta(hb.prevYaw, yaw);
        const midYaw = wrapAngle(hb.prevYaw + sweepDelta * 0.5);
        const expandedHalf = Math.min(Math.PI, halfAngle + Math.abs(sweepDelta) * 0.5);
        const delta = Math.abs(shortestAngleDelta(midYaw, targetAngle));
        angExcess = Math.max(0, delta - (expandedHalf + radiusAngularSlack));
      } else {
        const delta = Math.abs(shortestAngleDelta(yaw, targetAngle));
        angExcess = Math.max(0, delta - (halfAngle + radiusAngularSlack));
      }
    }

    const arcLinearDist = angExcess > 0 ? Math.sin(Math.min(angExcess, Math.PI * 0.5)) * radialDist : 0;
    const horizDist = angExcess > 0 ? Math.max(arcLinearDist, Math.max(0, radDist)) : radDist;
    const surfaceDist = (horizDist > 0 && vertDist > 0)
      ? Math.hypot(horizDist, vertDist)
      : Math.max(horizDist, vertDist);
    const nx = radialDist > EPS ? dx / radialDist : Math.sin(yaw);
    const nz = radialDist > EPS ? dz / radialDist : Math.cos(yaw);
    return makeResult(surfaceDist, hx - nx * hr * 0.5, clamp(hcy, yMin, yMax), hz - nz * hr * 0.5, nx, 0.1, nz);
  }

  if (shape === 'obb' || shape === 'box' || shape === 'rect') {
    const cx = hb.x ?? hb.pos?.x ?? 0;
    const hyExt = hb.hy ?? hb.halfExtents?.y ?? (hb.height ? hb.height * 0.5 : 1.25);
    const cy = hb.y ?? hb.pos?.y ?? hyExt;
    const cz = hb.z ?? hb.pos?.z ?? 0;
    const hxExt = hb.hx ?? hb.halfExtents?.x ?? (hb.width ? hb.width * 0.5 : 1.1);
    const hzExt = hb.hz ?? hb.halfExtents?.z ?? (hb.depth ? hb.depth * 0.5 : hb.length ? hb.length * 0.5 : 1.5);
    const yaw = hb.yaw ?? 0;

    // Studio lock: forward = (sinY, cosY), right = (cosY, -sinY)
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const rx = hx - cx;
    const rz = hz - cz;
    const localX = rx * cosY - rz * sinY;
    const localZ = rx * sinY + rz * cosY;

    const clampedX = clamp(localX, -hxExt, hxExt);
    const clampedZ = clamp(localZ, -hzExt, hzExt);
    const dxL = localX - clampedX;
    const dzL = localZ - clampedZ;
    const horizOut = Math.hypot(dxL, dzL);

    const yMin = hb.yMin ?? (cy - hyExt);
    const yMax = hb.yMax ?? (cy + hyExt);
    const vertDist = hyMax < yMin ? (yMin - hyMax) : hyMin > yMax ? (hyMin - yMax) : 0;

    let horizDist;
    if (horizOut > 0) {
      horizDist = horizOut - hr;
    } else {
      horizDist = -Math.min(hxExt - Math.abs(localX) + hr, hzExt - Math.abs(localZ) + hr);
    }

    const surfaceDist = (horizDist > 0 && vertDist > 0)
      ? Math.hypot(horizDist, vertDist)
      : Math.max(horizDist, vertDist);

    const wx = cx + clampedX * cosY + clampedZ * sinY;
    const wz = cz - clampedX * sinY + clampedZ * cosY;
    let nx = hx - wx;
    let nz = hz - wz;
    if (Math.hypot(nx, nz) < EPS) {
      if (hxExt - Math.abs(localX) < hzExt - Math.abs(localZ)) {
        const sgn = localX >= 0 ? 1 : -1;
        nx = sgn * cosY;
        nz = -sgn * sinY;
      } else {
        const sgn = localZ >= 0 ? 1 : -1;
        nx = sgn * sinY;
        nz = sgn * cosY;
      }
    }
    return makeResult(surfaceDist, wx, clamp(hcy, yMin, yMax), wz, nx, 0, nz);
  }

  if (shape === 'poly2d' || shape === 'triangle') {
    const pts = hb.points || hb.vertices || [];
    const yMin = hb.yMin ?? 0;
    const yMax = hb.yMax ?? (hb.height ?? 2.2);
    const polyRes = circleVsPolygon2D(hx, hz, hr, pts);
    const vertDist = hyMax < yMin ? (yMin - hyMax) : hyMin > yMax ? (hyMin - yMax) : 0;
    const horizDist = polyRes.hit ? -0.1 : polyRes.dist;
    const surfaceDist = (horizDist > 0 && vertDist > 0)
      ? Math.hypot(horizDist, vertDist)
      : Math.max(horizDist, vertDist);
    return makeResult(
      surfaceDist,
      polyRes.closestPoint.x,
      clamp(hcy, yMin, yMax),
      polyRes.closestPoint.z,
      hx - polyRes.closestPoint.x,
      0.5,
      hz - polyRes.closestPoint.z
    );
  }

  return makeResult(Infinity, hx, hcy, hz, 0, 1, 0);
}

// ---------------------------------------------------------------------------
// Raycasting & Reflective Beam Tracing (Laser Sweep / Prism Cataclysm / Camera)
// ---------------------------------------------------------------------------

export function raycastCylinder(ox, oy, oz, dx, dy, dz, maxDist, cx, cz, r, yMin = -1e6, yMax = 1e6) {
  const mx = ox - cx;
  const mz = oz - cz;
  const a = dx * dx + dz * dz;
  if (a < EPS) return null;
  const b = mx * dx + mz * dz;
  const c = mx * mx + mz * mz - r * r;
  const disc = b * b - a * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  let t = (-b - sqrtD) / a;
  if (t < 0) t = (-b + sqrtD) / a;
  if (t < 0 || t > maxDist) return null;
  const py = oy + dy * t;
  if (py < yMin || py > yMax) return null;
  const px = ox + dx * t;
  const pz = oz + dz * t;
  return {
    hit: true,
    t,
    point: { x: px, y: py, z: pz },
    normal: { x: (px - cx) / (r || 1), y: 0, z: (pz - cz) / (r || 1) },
  };
}

export function raycastOBB(ox, oy, oz, dx, dy, dz, maxDist, cx, cy, cz, hx, hy, hz, yaw = 0) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const rx = ox - cx, ry = oy - cy, rz = oz - cz;
  const lox = rx * cosY - rz * sinY;
  const loz = rx * sinY + rz * cosY;
  const ldx = dx * cosY - dz * sinY;
  const ldz = dx * sinY + dz * cosY;

  let tMin = 0;
  let tMax = maxDist;
  let hitAxis = -1;
  let hitSign = 1;

  const axes = [
    [lox, ldx, hx, 0],
    [ry, dy, hy, 1],
    [loz, ldz, hz, 2],
  ];

  for (let i = 0; i < 3; i++) {
    const [o, d, h, axisIdx] = axes[i];
    if (Math.abs(d) < EPS) {
      if (o < -h || o > h) return null;
    } else {
      const invD = 1 / d;
      let t1 = (-h - o) * invD;
      let t2 = (h - o) * invD;
      let sgn = -1;
      if (t1 > t2) {
        const tmp = t1; t1 = t2; t2 = tmp; sgn = 1;
      }
      if (t1 > tMin) {
        tMin = t1; hitAxis = axisIdx; hitSign = sgn;
      }
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) return null;
    }
  }

  if (tMin < 0 || tMin > maxDist) return null;
  let lnx = 0, lny = 0, lnz = 0;
  if (hitAxis === 0) lnx = hitSign;
  else if (hitAxis === 1) lny = hitSign;
  else if (hitAxis === 2) lnz = hitSign;
  else { lnx = -ldx; lny = -dy; lnz = -ldz; }

  const wnx = lnx * cosY + lnz * sinY;
  const wnz = -lnx * sinY + lnz * cosY;
  const nLen = Math.hypot(wnx, lny, wnz) || 1;
  return {
    hit: true,
    t: tMin,
    point: { x: ox + dx * tMin, y: oy + dy * tMin, z: oz + dz * tMin },
    normal: { x: wnx / nLen, y: lny / nLen, z: wnz / nLen },
  };
}

export function raycastArenaCircle(
  ox, oy, oz, dx, dy, dz, maxDist,
  arenaRadius = WORLD.ARENA_RADIUS,
  ceilingHeight = WORLD.CEILING_HEIGHT
) {
  let bestT = maxDist;
  let bestNormal = null;
  let hitType = null;

  if (dy < -EPS && oy > 0) {
    const tFloor = -oy / dy;
    if (tFloor >= 0 && tFloor < bestT) {
      bestT = tFloor;
      bestNormal = { x: 0, y: 1, z: 0 };
      hitType = 'floor';
    }
  }
  if (dy > EPS && oy < ceilingHeight) {
    const tCeil = (ceilingHeight - oy) / dy;
    if (tCeil >= 0 && tCeil < bestT) {
      bestT = tCeil;
      bestNormal = { x: 0, y: -1, z: 0 };
      hitType = 'ceiling';
    }
  }
  const a = dx * dx + dz * dz;
  if (a > EPS) {
    const b = ox * dx + oz * dz;
    const c = ox * ox + oz * oz - arenaRadius * arenaRadius;
    const disc = b * b - a * c;
    if (disc >= 0) {
      const tWall = (-b + Math.sqrt(disc)) / a;
      if (tWall >= 0 && tWall < bestT) {
        bestT = tWall;
        const wx = ox + dx * tWall;
        const wz = oz + dz * tWall;
        const d = Math.hypot(wx, wz) || 1;
        bestNormal = { x: -wx / d, y: 0, z: -wz / d };
        hitType = 'wall';
      }
    }
  }

  if (!bestNormal) return null;
  return {
    hit: true,
    t: bestT,
    hitType,
    point: { x: ox + dx * bestT, y: oy + dy * bestT, z: oz + dz * bestT },
    normal: bestNormal,
  };
}

/**
 * Multi-bounce reflective ray tracer for P2-02 Ray-Traced Prism Cataclysm & P1-10 Keynote Laser Sweep.
 */
export function traceBouncingBeam(origin, dir, opts = {}) {
  const maxDist = opts.maxDist ?? 60;
  const maxBounces = opts.maxBounces ?? 4;
  const arenaRadius = opts.arenaRadius ?? WORLD.ARENA_RADIUS;
  const ceilingHeight = opts.ceilingHeight ?? WORLD.CEILING_HEIGHT;
  const crystals = opts.crystals || [];
  const bounceWalls = opts.bounceWalls !== false;

  const segments = [];
  let ox = origin.x, oy = origin.y, oz = origin.z;
  const dLen = Math.hypot(dir.x, dir.y, dir.z) || 1;
  let dx = dir.x / dLen, dy = dir.y / dLen, dz = dir.z / dLen;
  let remaining = maxDist;

  for (let b = 0; b <= maxBounces && remaining > 0.1; b++) {
    let best = null;
    let bestCrystalId = null;

    for (let i = 0; i < crystals.length; i++) {
      const cr = crystals[i];
      const hit = raycastCylinder(
        ox, oy, oz, dx, dy, dz, remaining,
        cr.x, cr.z, cr.radius ?? 0.65,
        cr.yMin ?? 0, cr.yMax ?? 5.0
      );
      if (hit && hit.t > 0.05 && (!best || hit.t < best.t)) {
        best = { ...hit, hitType: 'crystal' };
        bestCrystalId = cr.id ?? `crystal_${i}`;
      }
    }

    const wallHit = raycastArenaCircle(ox, oy, oz, dx, dy, dz, remaining, arenaRadius, ceilingHeight);
    if (wallHit && (!best || wallHit.t < best.t)) {
      best = wallHit;
      bestCrystalId = null;
    }

    if (!best) {
      segments.push({
        a: { x: ox, y: oy, z: oz },
        b: { x: ox + dx * remaining, y: oy + dy * remaining, z: oz + dz * remaining },
        normal: { x: -dx, y: -dy, z: -dz },
        hitType: 'maxDist',
      });
      break;
    }

    segments.push({
      a: { x: ox, y: oy, z: oz },
      b: best.point,
      normal: best.normal,
      hitType: best.hitType,
      crystalId: bestCrystalId,
    });

    remaining -= best.t;
    if (best.hitType !== 'crystal' && !bounceWalls) break;

    const dot = dx * best.normal.x + dy * best.normal.y + dz * best.normal.z;
    dx -= 2 * dot * best.normal.x;
    dy -= 2 * dot * best.normal.y;
    dz -= 2 * dot * best.normal.z;
    const rLen = Math.hypot(dx, dy, dz) || 1;
    dx /= rLen; dy /= rLen; dz /= rLen;

    ox = best.point.x + best.normal.x * 0.04;
    oy = best.point.y + best.normal.y * 0.04;
    oz = best.point.z + best.normal.z * 0.04;
  }

  return segments;
}

// ---------------------------------------------------------------------------
// Phase 1 Executive Rolly Chair Physics (NO dash, NO dodge — pure heavy weight!)
// ---------------------------------------------------------------------------

/**
 * Step Jett Mercer's Phase 1 Executive Rolly Chair physics.
 * Works directly on BossState (flat x/z/vx/vz/yaw/tiltX/tiltZ/chairWheelSpin) OR {pos,vel} objects!
 */
export function stepChairPhysics(boss, moveInput, dt, world = null, cfg = DEFAULT_CHAIR_CONFIG) {
  const pos = readEntityPos(boss);
  const vel = readEntityVel(boss);
  boss.prevPos = { x: pos.x, y: pos.y, z: pos.z };

  let yaw = readEntityYaw(boss);
  if (boss.chairYaw === undefined) boss.chairYaw = yaw;
  if (boss.angularVel === undefined) boss.angularVel = 0;
  if (boss.chairTiltRoll === undefined) boss.chairTiltRoll = boss.tiltZ ?? 0;
  if (boss.chairTiltPitch === undefined) boss.chairTiltPitch = boss.tiltX ?? 0;
  if (boss.casterSpinAngle === undefined) boss.casterSpinAngle = boss.chairWheelSpin ?? 0;
  if (boss.sparkIntensity === undefined) boss.sparkIntensity = 0;
  if (boss.drifting === undefined) boss.drifting = false;

  const motion = moveInput?.attackMotion || null;
  const moveScale = motion?.moveScale ?? 1.0;
  const turnRateScale = motion?.turnRateScale ?? 1.0;
  const forceDrift = Boolean(motion?.forceDrift);
  const spinTorque = motion?.spinTorque ?? 0;
  const spinTargetRate = motion?.spinTargetRate ?? null;

  const surface = world ? world.getSurfaceAt(pos.x, pos.z) : null;
  const frictionMult = surface?.frictionMult ?? 1.0;

  if (motion?.impulse) {
    vel.x += motion.impulse.x ?? 0;
    vel.y += motion.impulse.y ?? 0;
    vel.z += motion.impulse.z ?? 0;
  }

  let inX = moveInput?.moveX ?? 0;
  let inZ = moveInput?.moveZ ?? 0;
  const inMag = Math.hypot(inX, inZ);
  if (inMag > 1) {
    inX /= inMag;
    inZ /= inMag;
  }

  // 1. Yaw steering & angular spin physics
  const prevYaw = yaw;
  if (spinTargetRate !== null) {
    boss.angularVel = damp(boss.angularVel, spinTargetRate, 14.0, dt);
    yaw = wrapAngle(yaw + boss.angularVel * dt);
  } else {
    let desiredYaw = null;
    if (moveInput?.aimYaw !== undefined && moveInput.aimYaw !== null) {
      desiredYaw = moveInput.aimYaw;
    } else if (moveInput?.targetPos) {
      const tdx = moveInput.targetPos.x - pos.x;
      const tdz = moveInput.targetPos.z - pos.z;
      if (tdx * tdx + tdz * tdz > 0.04) desiredYaw = Math.atan2(tdx, tdz);
    } else if (inMag > 0.15) {
      desiredYaw = Math.atan2(inX, inZ);
    }

    if (desiredYaw !== null) {
      const maxRate = cfg.maxTurnRate * turnRateScale;
      const delta = shortestAngleDelta(yaw, desiredYaw);
      const stepYaw = clamp(delta, -maxRate * dt, maxRate * dt);
      yaw = wrapAngle(yaw + stepYaw);
      boss.angularVel = damp(boss.angularVel, (dt > EPS ? stepYaw / dt : 0) + spinTorque * dt, 12.0, dt);
    } else {
      boss.angularVel = damp(boss.angularVel, 0, 8.0 * frictionMult, dt);
      yaw = wrapAngle(yaw + boss.angularVel * dt);
    }
    if (spinTorque !== 0) {
      boss.angularVel += spinTorque * dt;
      yaw = wrapAngle(yaw + spinTorque * dt * dt * 0.5);
    }
  }
  writeEntityYaw(boss, yaw);

  // Caster undercarriage follows velocity or torso swivel with tactile executive lag
  if (spinTargetRate !== null) {
    boss.chairYaw = dampAngle(boss.chairYaw, yaw, 18.0, dt);
  } else {
    boss.chairYaw = dampAngle(boss.chairYaw, yaw, cfg.chairBaseFollowRate * frictionMult, dt);
  }

  // 2. Heavy office-chair linear propulsion + foot-push kick + caster drift
  const prevVx = vel.x;
  const prevVz = vel.z;
  const prevSpeed = Math.hypot(vel.x, vel.z);

  const fwdX = Math.sin(boss.chairYaw);
  const fwdZ = Math.cos(boss.chairYaw);
  const rightX = Math.cos(boss.chairYaw);
  const rightZ = -Math.sin(boss.chairYaw);

  const fwdSpeed = vel.x * fwdX + vel.z * fwdZ;
  const latSpeed = vel.x * rightX + vel.z * rightZ;
  const yawRateAbs = Math.abs(shortestAngleDelta(prevYaw, yaw) / Math.max(dt, EPS));
  const slipMag = Math.abs(latSpeed);
  const slipRatio = prevSpeed > 0.5 ? slipMag / prevSpeed : 0;

  const isDrifting = forceDrift ||
    slipMag >= cfg.sparkSlipThreshold ||
    (prevSpeed > cfg.driftSpeedThreshold && (yawRateAbs > cfg.driftYawRateThreshold || slipRatio > 0.4)) ||
    ((surface?.type === 'coolant' || surface?.type === 'wax') && prevSpeed > 1.8);
  boss.drifting = isDrifting;

  if (motion?.lockVelocity) {
    vel.x = motion.lockVelocity.x;
    vel.z = motion.lockVelocity.z;
  } else {
    // Spec: Forward 5.4 m/s, Backpedal 3.2 m/s (prevents passive keep-away cheese!)
    const facingFwdX = Math.sin(yaw);
    const facingFwdZ = Math.cos(yaw);
    const moveAlign = inMag > 0.01 ? (inX * facingFwdX + inZ * facingFwdZ) / inMag : 1;
    const baseCap = moveAlign < -0.25 ? cfg.backSpeed : lerp(cfg.backSpeed, cfg.maxSpeed, clamp((moveAlign + 0.25) / 1.25, 0, 1));
    const targetMax = baseCap * Math.max(0, moveScale);

    if (inMag > 0.05 && moveScale > 0) {
      // Tactile foot-push kick when accelerating from rest or sharply reversing
      const dotVel = prevSpeed > 0.15 ? (vel.x * inX + vel.z * inZ) / (prevSpeed * inMag) : 0;
      if ((prevSpeed < 0.55 || dotVel < -0.55) && moveScale >= 0.6) {
        vel.x += inX * cfg.pushKickImpulse * moveScale;
        vel.z += inZ * cfg.pushKickImpulse * moveScale;
      }

      const proj = (vel.x * inX + vel.z * inZ) / inMag;
      if (proj < targetMax) {
        vel.x += inX * cfg.accel * moveScale * dt;
        vel.z += inZ * cfg.accel * moveScale * dt;
      } else {
        vel.x += inX * cfg.accel * 0.32 * moveScale * dt;
        vel.z += inZ * cfg.accel * 0.32 * moveScale * dt;
      }
    }

    // Authentic caster wheel drag: lower drag while actively rolling, higher coast drag when releasing stick
    const nFwd = vel.x * fwdX + vel.z * fwdZ;
    const nLat = vel.x * rightX + vel.z * rightZ;
    const baseDrag = motion?.dragOverride ?? (inMag > 0.08 ? cfg.rollingDrag * 0.45 : cfg.rollingDrag);
    const dragCoeff = baseDrag * frictionMult;
    const latGrip = (isDrifting ? cfg.driftLateralGrip : cfg.lateralGrip) * frictionMult;

    const dampedFwd = nFwd * Math.exp(-dragCoeff * dt);
    const dampedLat = nLat * Math.exp(-latGrip * dt);
    vel.x = fwdX * dampedFwd + rightX * dampedLat;
    vel.z = fwdZ * dampedFwd + rightZ * dampedLat;

    if (!forceDrift && !motion?.allowOverspeed) {
      const curSpd = Math.hypot(vel.x, vel.z);
      const cap = Math.max(targetMax, 0.1);
      if (inMag > 0.05 && curSpd > cap) {
        const dampedSpd = damp(curSpd, cap, 7.0 * frictionMult, dt);
        const s = dampedSpd / curSpd;
        vel.x *= s;
        vel.z *= s;
      }
    }
  }

  // Gravity & marble floor lock
  if (pos.y > 0 || vel.y > 0) {
    vel.y -= (world?.arena?.gravity ?? DEFAULT_ARENA_CONFIG.gravity) * dt;
  }
  pos.x += vel.x * dt;
  pos.y += vel.y * dt;
  pos.z += vel.z * dt;
  if (pos.y < 0) {
    pos.y = 0;
    vel.y = 0;
  }

  // 3. Telemetry outputs for @21 (chair-model), @23 (boss-anim), @16 (caster sparks)
  const ax = (vel.x - prevVx) / Math.max(dt, EPS);
  const az = (vel.z - prevVz) / Math.max(dt, EPS);
  const localAx = ax * rightX + az * rightZ;
  const localAz = ax * fwdX + az * fwdZ;

  const targetRoll = clamp(-localAx * cfg.leanRollScale - boss.angularVel * fwdSpeed * 0.014, -cfg.maxLeanRad, cfg.maxLeanRad);
  const targetPitch = clamp(-localAz * cfg.leanPitchScale, -cfg.maxLeanRad * 0.85, cfg.maxLeanRad * 0.85);
  boss.chairTiltRoll = damp(boss.chairTiltRoll, targetRoll, 11.0, dt);
  boss.chairTiltPitch = damp(boss.chairTiltPitch, targetPitch, 11.0, dt);
  boss.tiltX = boss.chairTiltPitch;
  boss.tiltZ = boss.chairTiltRoll;

  const postSpeed = Math.hypot(vel.x, vel.z);
  boss.casterSpinAngle = (boss.casterSpinAngle + (postSpeed / cfg.casterWheelRadius) * dt) % (TWO_PI * 100);
  boss.chairWheelSpin = boss.casterSpinAngle;
  boss.casterSlip = slipMag;

  const rawSparks = isDrifting
    ? clamp((Math.max(postSpeed, slipMag * 1.4) - 2.0) / 6.0 + Math.abs(boss.angularVel) * 0.12, 0.2, 1.0)
    : clamp((Math.abs(boss.angularVel) - 4.0) / 8.0, 0, 0.7);
  boss.sparkIntensity = damp(boss.sparkIntensity, rawSparks, 14.0, dt);

  writeEntityPos(boss, pos.x, pos.y, pos.z);
  writeEntityVel(boss, vel.x, vel.y, vel.z);

  return {
    speed: postSpeed,
    isDrifting,
    casterSlip: slipMag,
    sparkIntensity: boss.sparkIntensity,
    tiltRoll: boss.chairTiltRoll,
    tiltPitch: boss.chairTiltPitch,
    surface,
  };
}

// ---------------------------------------------------------------------------
// Phase 2 Silicon Seraph Levitation & Electromagnetic Glide Physics
// ---------------------------------------------------------------------------

export function stepSeraphPhysics(boss, moveInput, dt, world = null, cfg = DEFAULT_SERAPH_CONFIG) {
  const pos = readEntityPos(boss);
  const vel = readEntityVel(boss);
  boss.prevPos = { x: pos.x, y: pos.y, z: pos.z };

  let yaw = readEntityYaw(boss);
  if (boss.angularVel === undefined) boss.angularVel = 0;
  if (boss.seraphClock === undefined) boss.seraphClock = 0;
  if (boss.bankRoll === undefined) boss.bankRoll = boss.tiltZ ?? 0;
  if (boss.bankPitch === undefined) boss.bankPitch = boss.tiltX ?? 0;
  boss.seraphClock += dt;
  boss.drifting = false;
  boss.sparkIntensity = 0;

  const motion = moveInput?.attackMotion || null;
  const moveScale = motion?.moveScale ?? 1.0;
  const turnRateScale = motion?.turnRateScale ?? 1.0;

  if (motion?.impulse) {
    vel.x += motion.impulse.x ?? 0;
    vel.y += motion.impulse.y ?? 0;
    vel.z += motion.impulse.z ?? 0;
  }

  let inX = moveInput?.moveX ?? 0;
  let inZ = moveInput?.moveZ ?? 0;
  const inMag = Math.hypot(inX, inZ);
  if (inMag > 1) {
    inX /= inMag;
    inZ /= inMag;
  }

  const prevYaw = yaw;
  let desiredYaw = null;
  if (moveInput?.aimYaw !== undefined && moveInput.aimYaw !== null) {
    desiredYaw = moveInput.aimYaw;
  } else if (moveInput?.targetPos) {
    const tdx = moveInput.targetPos.x - pos.x;
    const tdz = moveInput.targetPos.z - pos.z;
    if (tdx * tdx + tdz * tdz > 0.04) desiredYaw = Math.atan2(tdx, tdz);
  } else if (inMag > 0.1) {
    desiredYaw = Math.atan2(inX, inZ);
  }

  if (motion?.spinTargetRate !== undefined && motion.spinTargetRate !== null) {
    boss.angularVel = damp(boss.angularVel, motion.spinTargetRate, 18.0, dt);
    yaw = wrapAngle(yaw + boss.angularVel * dt);
  } else if (desiredYaw !== null) {
    const maxStep = cfg.maxTurnRate * turnRateScale * dt;
    const delta = shortestAngleDelta(yaw, desiredYaw);
    const stepYaw = clamp(delta, -maxStep, maxStep);
    yaw = wrapAngle(yaw + stepYaw);
    boss.angularVel = dt > EPS ? stepYaw / dt : 0;
  } else {
    boss.angularVel = damp(boss.angularVel, 0, 12.0, dt);
  }
  writeEntityYaw(boss, yaw);

  const prevVx = vel.x;
  const prevVz = vel.z;

  if (motion?.lockVelocity) {
    vel.x = motion.lockVelocity.x;
    vel.z = motion.lockVelocity.z;
    if (motion.lockVelocity.y !== undefined) vel.y = motion.lockVelocity.y;
  } else {
    const targetMax = cfg.maxSpeed * Math.max(0, moveScale);
    if (inMag > 0.01 && moveScale > 0) {
      const proj = (vel.x * inX + vel.z * inZ) / inMag;
      if (proj < targetMax) {
        vel.x += inX * cfg.accel * moveScale * dt;
        vel.z += inZ * cfg.accel * moveScale * dt;
      }
    }
    const drag = motion?.dragOverride ?? (inMag > 0.08 ? cfg.airDrag * 0.45 : cfg.airDrag);
    const decay = Math.exp(-drag * dt);
    vel.x *= decay;
    vel.z *= decay;

    if (!motion?.allowOverspeed) {
      const curSpd = Math.hypot(vel.x, vel.z);
      const cap = Math.max(cfg.maxSpeed, targetMax);
      if (curSpd > cap) {
        const nextSpd = damp(curSpd, cap, 8.0, dt);
        const s = nextSpd / curSpd;
        vel.x *= s;
        vel.z *= s;
      }
    }
  }

  // Hover spring vertical altitude
  const desiredHover = (motion?.hoverHeightOverride ?? cfg.hoverHeight) +
    Math.sin(boss.seraphClock * cfg.hoverBobFreq) * cfg.hoverBobAmp;
  const heightErr = desiredHover - pos.y;
  vel.y += (heightErr * cfg.hoverSpringK - vel.y * cfg.hoverDamping) * dt;

  pos.x += vel.x * dt;
  pos.y += vel.y * dt;
  pos.z += vel.z * dt;
  const ceil = (world?.arena?.ceilingHeight ?? DEFAULT_ARENA_CONFIG.ceilingHeight) - cfg.height;
  pos.y = clamp(pos.y, 0.2, Math.max(1.0, ceil));

  const fwdX = Math.sin(yaw), fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
  const ax = (vel.x - prevVx) / Math.max(dt, EPS);
  const az = (vel.z - prevVz) / Math.max(dt, EPS);
  const latVel = vel.x * rightX + vel.z * rightZ;
  const fwdVel = vel.x * fwdX + vel.z * fwdZ;

  const targetBankRoll = clamp(-(latVel * 0.042 + (ax * rightX + az * rightZ) * 0.015), -cfg.maxBankRad, cfg.maxBankRad);
  const targetBankPitch = clamp(fwdVel * 0.032 + (ax * fwdX + az * fwdZ) * 0.01, -cfg.maxBankRad * 0.8, cfg.maxBankRad * 0.8);
  boss.bankRoll = damp(boss.bankRoll, targetBankRoll, 10.0, dt);
  boss.bankPitch = damp(boss.bankPitch, targetBankPitch, 10.0, dt);
  boss.chairTiltRoll = boss.bankRoll;
  boss.chairTiltPitch = boss.bankPitch;
  boss.tiltX = boss.bankPitch;
  boss.tiltZ = boss.bankRoll;
  boss.chairYaw = yaw;

  writeEntityPos(boss, pos.x, pos.y, pos.z);
  writeEntityVel(boss, vel.x, vel.y, vel.z);

  return {
    speed: Math.hypot(vel.x, vel.z),
    hoverHeight: pos.y,
    bankRoll: boss.bankRoll,
    bankPitch: boss.bankPitch,
    yawDelta: shortestAngleDelta(prevYaw, yaw),
  };
}

// ---------------------------------------------------------------------------
// Employee Fast Soulslike Hero Kinematics
// ---------------------------------------------------------------------------

export function stepEmployeePhysics(emp, moveInput, dt, world = null, cfg = DEFAULT_EMPLOYEE_CONFIG) {
  const pos = readEntityPos(emp);
  const vel = readEntityVel(emp);
  emp.prevPos = { x: pos.x, y: pos.y, z: pos.z };

  let yaw = readEntityYaw(emp);
  if (emp.grounded === undefined) emp.grounded = pos.y <= 0.01;

  if (emp.grabbed || emp.actionState === EMP_ACTION_STATE.GRABBED) {
    return { speed: 0, grounded: false, grabbed: true };
  }

  const surface = world ? world.getSurfaceAt(pos.x, pos.z) : null;
  const frictionMult = surface?.frictionMult ?? 1.0;

  if (moveInput?.impulse) {
    vel.x += moveInput.impulse.x ?? 0;
    vel.y += moveInput.impulse.y ?? 0;
    vel.z += moveInput.impulse.z ?? 0;
    if ((moveInput.impulse.y ?? 0) > 0.5) emp.grounded = false;
  }

  if (moveInput?.jump && emp.grounded) {
    vel.y = moveInput.jumpSpeed ?? cfg.jumpSpeed;
    emp.grounded = false;
  }

  const isStaggered = Boolean(
    emp.staggered ||
    emp.knockdown ||
    (emp.stunTimer ?? 0) > 0 ||
    emp.actionState === EMP_ACTION_STATE.HITSTUN ||
    emp.actionState === EMP_ACTION_STATE.GUARD_BROKEN
  );
  if ((emp.stunTimer ?? 0) > 0) {
    emp.stunTimer = Math.max(0, emp.stunTimer - dt);
  }
  const isRolling = Boolean(emp.rolling || moveInput?.rolling || emp.actionState === EMP_ACTION_STATE.DODGE_ROLL);
  const speedScale = emp.speedScale ?? 1.0;

  if (isStaggered) {
    const drag = (emp.grounded ? cfg.knockbackDrag : 0.35) * frictionMult;
    const dec = Math.exp(-drag * dt);
    vel.x *= dec;
    vel.z *= dec;
  } else if (isRolling && (moveInput?.rollDir || emp.dodgeDirX !== undefined)) {
    const progress = clamp(moveInput?.rollProgress ?? 0.3, 0, 1);
    const curve = progress < 0.65 ? 1.0 : lerp(1.0, 0.30, (progress - 0.65) / 0.35);
    const rollSpd = (moveInput?.rollSpeed ?? cfg.rollSpeed) * speedScale * curve;
    const rx = moveInput?.rollDir?.x ?? emp.dodgeDirX ?? Math.sin(yaw);
    const rz = moveInput?.rollDir?.z ?? emp.dodgeDirZ ?? Math.cos(yaw);
    const rLen = Math.hypot(rx, rz) || 1;
    vel.x = (rx / rLen) * rollSpd;
    vel.z = (rz / rLen) * rollSpd;
    yaw = dampAngle(yaw, Math.atan2(vel.x, vel.z), 24.0, dt);
  } else if (moveInput?.lockVelocity) {
    vel.x = moveInput.lockVelocity.x;
    vel.z = moveInput.lockVelocity.z;
  } else {
    let inX = moveInput?.moveX ?? 0;
    let inZ = moveInput?.moveZ ?? 0;
    const inMag = Math.hypot(inX, inZ);
    if (inMag > 1) {
      inX /= inMag;
      inZ /= inMag;
    }
    const baseSpd = (moveInput?.sprint ? cfg.sprintSpeed : cfg.walkSpeed) * speedScale * (moveInput?.moveScale ?? 1.0);
    const targetVx = inX * baseSpd;
    const targetVz = inZ * baseSpd;
    const rate = emp.grounded
      ? ((inMag > 0.05 ? cfg.groundAccel : cfg.groundDecel) * frictionMult)
      : cfg.airAccel;

    const dvx = targetVx - vel.x;
    const dvz = targetVz - vel.z;
    const dMag = Math.hypot(dvx, dvz);
    const maxStep = rate * dt;
    if (dMag <= maxStep) {
      vel.x = targetVx;
      vel.z = targetVz;
    } else if (dMag > EPS) {
      vel.x += (dvx / dMag) * maxStep;
      vel.z += (dvz / dMag) * maxStep;
    }

    let desiredYaw = null;
    if (moveInput?.aimYaw !== undefined && moveInput.aimYaw !== null) {
      desiredYaw = moveInput.aimYaw;
    } else if (moveInput?.targetPos) {
      const tdx = moveInput.targetPos.x - pos.x;
      const tdz = moveInput.targetPos.z - pos.z;
      if (tdx * tdx + tdz * tdz > 0.04) desiredYaw = Math.atan2(tdx, tdz);
    } else if (inMag > 0.1) {
      desiredYaw = Math.atan2(inX, inZ);
    }
    if (desiredYaw !== null) {
      yaw = dampAngle(yaw, desiredYaw, cfg.turnRate, dt);
    }
  }

  writeEntityYaw(emp, yaw);

  const g = world?.arena?.gravity ?? DEFAULT_ARENA_CONFIG.gravity;
  if (!emp.grounded || pos.y > 0 || vel.y > 0) {
    vel.y -= g * dt;
  }
  pos.x += vel.x * dt;
  pos.y += vel.y * dt;
  pos.z += vel.z * dt;

  let landedImpact = 0;
  if (pos.y <= 0) {
    if (!emp.grounded && vel.y < -3.0) landedImpact = -vel.y;
    pos.y = 0;
    vel.y = 0;
    emp.grounded = true;
  } else {
    emp.grounded = false;
  }

  writeEntityPos(emp, pos.x, pos.y, pos.z);
  writeEntityVel(emp, vel.x, vel.y, vel.z);

  return {
    speed: Math.hypot(vel.x, vel.z),
    grounded: emp.grounded,
    landedImpact,
    surface,
  };
}

// ---------------------------------------------------------------------------
// Entity-to-Entity Separation (With Soulslike I-Frame Roll Forgiveness)
// ---------------------------------------------------------------------------

export function resolveEntitySeparation(a, b) {
  if (!a || !b) return false;
  if (a.grabbed || b.grabbed || a.passThrough || b.passThrough) return false;
  if (a.actionState === EMP_ACTION_STATE.GRABBED || b.actionState === EMP_ACTION_STATE.GRABBED) return false;

  const pa = readEntityPos(a);
  const pb = readEntityPos(b);
  const ha = a.height ?? (getEntityTeam(a) === 'boss' ? WORLD.BOSS_P1_HEIGHT : WORLD.EMPLOYEE_HEIGHT);
  const hb = b.height ?? (getEntityTeam(b) === 'boss' ? WORLD.BOSS_P1_HEIGHT : WORLD.EMPLOYEE_HEIGHT);
  if (pa.y > pb.y + hb || pb.y > pa.y + ha) return false;

  const raBase = a.bodyRadius ?? a.radius ?? (getEntityTeam(a) === 'boss' ? WORLD.BOSS_P1_RADIUS : WORLD.EMPLOYEE_RADIUS);
  const rbBase = b.bodyRadius ?? b.radius ?? (getEntityTeam(b) === 'boss' ? WORLD.BOSS_P1_RADIUS : WORLD.EMPLOYEE_RADIUS);
  const aInv = Boolean(a.isInvulnerable || a.iFrameActive || (a.invulnTimer ?? 0) > 0);
  const bInv = Boolean(b.isInvulnerable || b.iFrameActive || (b.invulnTimer ?? 0) > 0);
  const ra = aInv ? raBase * DEFAULT_EMPLOYEE_CONFIG.iFrameRadiusScale : raBase;
  const rb = bInv ? rbBase * DEFAULT_EMPLOYEE_CONFIG.iFrameRadiusScale : rbBase;

  const minDist = ra + rb;
  let dx = pb.x - pa.x;
  let dz = pb.z - pa.z;
  const distSq = dx * dx + dz * dz;
  if (distSq >= minDist * minDist) return false;

  let dist = Math.sqrt(distSq);
  if (dist < EPS) {
    const y = readEntityYaw(a) + 0.5;
    dx = Math.sin(y);
    dz = Math.cos(y);
    dist = 1;
  }

  const nx = dx / dist;
  const nz = dz / dist;
  const overlap = minDist - dist;

  const invMassA = a.immovable ? 0 : 1 / (a.mass ?? (getEntityTeam(a) === 'boss' ? 145 : 72));
  const invMassB = b.immovable ? 0 : 1 / (b.mass ?? (getEntityTeam(b) === 'boss' ? 145 : 72));
  const totalInv = invMassA + invMassB;
  if (totalInv <= EPS) return false;

  const ratioA = invMassA / totalInv;
  const ratioB = invMassB / totalInv;

  pa.x -= nx * overlap * ratioA;
  pa.z -= nz * overlap * ratioA;
  pb.x += nx * overlap * ratioB;
  pb.z += nz * overlap * ratioB;
  writeEntityPos(a, pa.x, pa.y, pa.z);
  writeEntityPos(b, pb.x, pb.y, pb.z);

  const va = readEntityVel(a);
  const vb = readEntityVel(b);
  const relVn = (vb.x - va.x) * nx + (vb.z - va.z) * nz;
  if (relVn < 0) {
    va.x += nx * relVn * ratioA;
    va.z += nz * relVn * ratioA;
    vb.x -= nx * relVn * ratioB;
    vb.z -= nz * relVn * ratioB;
    writeEntityVel(a, va.x, va.y, va.z);
    writeEntityVel(b, vb.x, vb.y, vb.z);
  }
  return true;
}

// ---------------------------------------------------------------------------
// Zero-GC 3D Rigid Debris Quaternion & Matrix4 Helper
// ---------------------------------------------------------------------------

function integrateQuaternion(d, dt) {
  const halfDt = 0.5 * dt;
  const wx = d.avx * halfDt, wy = d.avy * halfDt, wz = d.avz * halfDt;
  const qx = d.qx, qy = d.qy, qz = d.qz, qw = d.qw;
  const nx = qx + (wx * qw + wy * qz - wz * qy);
  const ny = qy + (wy * qw + wz * qx - wx * qz);
  const nz = qz + (wz * qw + wx * qy - wy * qx);
  const nw = qw + (-wx * qx - wy * qy - wz * qz);
  const invLen = 1 / (Math.hypot(nx, ny, nz, nw) || 1);
  d.qx = nx * invLen;
  d.qy = ny * invLen;
  d.qz = nz * invLen;
  d.qw = nw * invLen;
}

/** Write TRS column-major 4x4 matrix directly into a Float32Array (Three.js InstancedMesh compatible). */
export function writeDebrisMatrix4(d, out, offset) {
  const x = d.qx, y = d.qy, z = d.qz, w = d.qw;
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  const sx = d.sx, sy = d.sy, sz = d.sz;

  out[offset + 0] = (1 - (yy + zz)) * sx;
  out[offset + 1] = (xy + wz) * sx;
  out[offset + 2] = (xz - wy) * sx;
  out[offset + 3] = 0;
  out[offset + 4] = (xy - wz) * sy;
  out[offset + 5] = (1 - (xx + zz)) * sy;
  out[offset + 6] = (yz + wx) * sy;
  out[offset + 7] = 0;
  out[offset + 8] = (xz + wy) * sz;
  out[offset + 9] = (yz - wx) * sz;
  out[offset + 10] = (1 - (xx + yy)) * sz;
  out[offset + 11] = 0;
  out[offset + 12] = d.x;
  out[offset + 13] = d.y;
  out[offset + 14] = d.z;
  out[offset + 15] = 1;
}

// ---------------------------------------------------------------------------
// PhysicsWorld: Authoritative 60Hz Physics & Combat Resolution Container
// ---------------------------------------------------------------------------

export class PhysicsWorld {
  constructor(options = {}) {
    this.rng = createRng(options.seed ?? 0x76726474);
    this.arena = {
      radius: options.arenaRadius ?? DEFAULT_ARENA_CONFIG.radius,          // 17.6m hard clamp
      floorRadius: options.floorRadius ?? DEFAULT_ARENA_CONFIG.floorRadius, // 18.0m
      ceilingHeight: options.ceilingHeight ?? DEFAULT_ARENA_CONFIG.ceilingHeight,
      gravity: options.gravity ?? DEFAULT_ARENA_CONFIG.gravity,
      wallSplatSpeedThreshold: options.wallSplatSpeedThreshold ?? DEFAULT_ARENA_CONFIG.wallSplatSpeedThreshold,
      wallBounceRestitution: options.wallBounceRestitution ?? DEFAULT_ARENA_CONFIG.wallBounceRestitution,
    };

    this.onEvent = typeof options.onEvent === 'function' ? options.onEvent : null;
    this.eventBus = options.eventBus ?? null;
    this.enableDebris = options.enableDebris !== false;
    this.debrisGravity = options.debrisGravity ?? this.arena.gravity;

    this._nextId = 1;
    this.time = 0;

    this.obstacles = new Map();
    this.props = new Map();
    this.hitboxes = [];
    this.projectiles = [];
    this.forceFields = [];
    this.surfaceZones = [];
    this.activeGrab = null;

    // Pre-allocated zero-GC 3D rigid debris pool
    this.maxDebris = options.maxDebris ?? 240;
    this.debrisPool = new Array(this.maxDebris);
    this._debrisCursor = 0;
    this._activeDebrisCount = 0;
    for (let i = 0; i < this.maxDebris; i++) {
      this.debrisPool[i] = {
        slot: i,
        active: false,
        sleeping: false,
        sleepTimer: 0,
        age: 0,
        maxAge: 26,
        material: 'obsidian',
        shape: 'box',
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        qx: 0, qy: 0, qz: 0, qw: 1,
        avx: 0, avy: 0, avz: 0,
        sx: 0.25, sy: 0.18, sz: 0.25,
        halfRadius: 0.12,
        restitution: 0.35,
        friction: 0.65,
        colorHex: 0x1a1e24,
        propId: null,
      };
    }

    this._events = [];
  }

  /** Optionally bind the studio EventBus so prop/wall/grab/projectile events mirror automatically. */
  bindEventBus(bus) {
    this.eventBus = bus || null;
  }

  setSeed(seed) {
    this.rng = createRng(seed);
  }

  _emit(ev) {
    ev.time = this.time;
    this._events.push(ev);
    if (this.onEvent) this.onEvent(ev);
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      if (ev.type === 'propDamaged') {
        this.eventBus.emit(EVENTS.PROP_DAMAGED, {
          propId: ev.propId, zoneId: ev.zoneId, hp: ev.hp, maxHp: ev.maxHp, pos: ev.hitPoint,
        });
      } else if (ev.type === 'propDestroyed') {
        this.eventBus.emit(EVENTS.PROP_DESTROYED, {
          propId: ev.propId, zoneId: ev.zoneId, pos: ev.pos,
          impulse: ev.impactSpeed, interactiveTrigger: ev.interactiveEffect || ev.hazardOnDestroy?.kind || null,
        });
        if (ev.interactiveEffect || ev.hazardOnDestroy) {
          this.eventBus.emit(EVENTS.ARENA_INTERACTIVE, {
            kind: ev.interactiveEffect || ev.hazardOnDestroy?.kind,
            zoneId: ev.zoneId,
            pos: ev.pos,
            propId: ev.propId,
            hazard: ev.hazardOnDestroy || null,
          });
        }
      } else if (ev.type === 'wallImpact') {
        this.eventBus.emit('physics:wall_splat', ev);
        if (ev.splatDamage > 0) {
          this.eventBus.emit(EVENTS.CAMERA_TRAUMA, { amount: 0.35, dir: ev.normal, fovKick: 2.0 });
        }
      } else if (ev.type === 'projectileHit') {
        this.eventBus.emit(EVENTS.PROJECTILE_HIT, {
          id: ev.projectileId, kind: ev.attackId, pos: ev.pos, target: ev.targetId || ev.hitType,
        });
      }
    }
  }

  drainEvents() {
    if (this._events.length === 0) return [];
    const out = this._events;
    this._events = [];
    return out;
  }

  resetCombatState({ clearDebris = false, resetProps = false, clearSurfaces = true } = {}) {
    this.hitboxes.length = 0;
    this.projectiles.length = 0;
    this.forceFields.length = 0;
    if (clearSurfaces) this.surfaceZones.length = 0;
    if (this.activeGrab) {
      if (this.activeGrab.target) this.activeGrab.target.grabbed = false;
      this.activeGrab = null;
    }
    this.debrisGravity = this.arena.gravity;
    if (clearDebris) this.clearDebris();
    if (resetProps) {
      for (const prop of this.props.values()) {
        prop.hp = prop.maxHp;
        prop.destroyed = false;
      }
    }
    this._events.length = 0;
  }

  // -------------------------------------------------------------------------
  // Arena Obstacles, Clamping, Wall-Splat & Raycasts
  // -------------------------------------------------------------------------

  registerObstacle(def) {
    const id = def.id ?? `obs_${this._nextId++}`;
    const obs = {
      id,
      shape: String(def.shape || 'cylinder').toLowerCase(),
      x: def.x ?? def.pos?.x ?? 0,
      y: def.y ?? def.pos?.y ?? 0,
      z: def.z ?? def.pos?.z ?? 0,
      radius: def.radius ?? 1.2,
      hx: def.hx ?? def.halfExtents?.x ?? (def.width ? def.width * 0.5 : 1.5),
      hy: def.hy ?? def.halfExtents?.y ?? (def.height ? def.height * 0.5 : 1.2),
      hz: def.hz ?? def.halfExtents?.z ?? (def.depth ? def.depth * 0.5 : 1.0),
      height: def.height ?? 3.0,
      yaw: def.yaw ?? 0,
      blocksMovement: def.blocksMovement !== false,
      blocksProjectiles: def.blocksProjectiles !== false,
      blocksCamera: def.blocksCamera !== false,
      ttl: def.ttl ?? Infinity,
      age: 0,
      tag: def.tag ?? null,
    };
    this.obstacles.set(id, obs);
    return obs;
  }

  removeObstacle(id) {
    return this.obstacles.delete(id);
  }

  /**
   * Synchronize a tagged set of dynamic solid obstacles (e.g., Server Rack Drop monoliths
   * or Phase 2 Monolith Prison pillars) cleanly each frame without leaking stale pillars.
   */
  syncDynamicObstacles(list, tag = 'dynamic') {
    const keepIds = new Set();
    if (Array.isArray(list)) {
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (!item || item.destroyed) continue;
        const id = item.id ?? `${tag}_${i}`;
        keepIds.add(id);
        const existing = this.obstacles.get(id);
        if (existing) {
          existing.x = item.x ?? item.pos?.x ?? existing.x;
          existing.y = item.y ?? item.pos?.y ?? existing.y;
          existing.z = item.z ?? item.pos?.z ?? existing.z;
          existing.radius = item.radius ?? existing.radius;
          existing.yaw = item.yaw ?? existing.yaw;
        } else {
          this.registerObstacle({ ...item, id, tag });
        }
      }
    }
    for (const [id, obs] of this.obstacles.entries()) {
      if (obs.tag === tag && !keepIds.has(id)) {
        this.obstacles.delete(id);
      }
    }
  }

  /**
   * Create a ready-to-spread worldContext hooks bundle for BossController.update(dt, input, ctx)
   * uniting BossController (@19) + all 24 attacks (@25-@50) directly with PhysicsWorld!
   */
  createBossWorldHooks({ boss, employee, onGrabSuccess, onTargetStaminaDrain } = {}) {
    return {
      physics: this,
      target: employee || null,
      targetPos: employee ? readEntityPos(employee) : null,
      targetVel: employee ? readEntityVel(employee) : null,
      targetId: employee?.id ?? null,
      targetState: employee?.actionState ?? employee?.state ?? null,

      spawnHitbox: (spec) => this.spawnHitbox({
        ownerId: boss?.id ?? 'boss',
        team: 'boss',
        ...spec,
      }),

      spawnProjectile: (spec) => {
        const p = this.spawnProjectile({
          ownerId: boss?.id ?? 'boss',
          team: 'boss',
          ...spec,
        });
        return p.id;
      },

      applyTargetForce: (fx, fz, staminaDrainPerSec = 0) => {
        if (!employee || isEntityDead(employee) || employee.grabbed) return;
        const resist = (employee.isInvulnerable || employee.iFrameActive || employee.rolling) ? 0.35 : 1.0;
        const vel = readEntityVel(employee);
        const dt = 1 / 60;
        writeEntityVel(employee, vel.x + fx * resist * dt, vel.y, vel.z + fz * resist * dt);
        if (staminaDrainPerSec > 0 && typeof onTargetStaminaDrain === 'function') {
          onTargetStaminaDrain(staminaDrainPerSec * dt);
        }
        if (this.enableDebris && Math.hypot(fx, fz) > 4) {
          const bPos = boss ? readEntityPos(boss) : { x: 0, y: 0, z: 0 };
          this.pulseDebris(bPos, 11, { radialVel: -1.5, liftVel: 0.9, swirlVel: 2.2 });
        }
      },

      tryGrabTarget: (spec = {}) => {
        if (!boss || !employee || isEntityDead(employee) || employee.grabbed) return false;
        const bPos = readEntityPos(boss);
        const bYaw = readEntityYaw(boss);
        const grabHb = {
          id: `grab_try_${this._nextId++}`,
          attackId: spec.attackId ?? boss.currentAttack?.id ?? 'boss_grab',
          ownerId: boss.id ?? 'boss',
          team: 'boss',
          shape: spec.shape ?? 'cone',
          x: spec.x ?? bPos.x,
          y: spec.y ?? bPos.y,
          z: spec.z ?? bPos.z,
          yaw: spec.yaw ?? bYaw,
          radius: spec.range ?? spec.radius ?? 4.2,
          angle: spec.angle ?? 1.35,
          isGrab: true,
          unblockable: true,
          parryable: false,
          damage: spec.slamDamage ?? spec.damage ?? 132,
          grabDuration: spec.holdSec ?? 1.15,
          hitTimestamps: new Map(),
          evadedEntities: new Set(),
          grazedEntities: new Set(),
        };
        const ev = this._resolveHitboxVsEntity(grabHb, employee, boss);
        const connected = Boolean(ev && ev.type === 'grabbed');
        if (connected && typeof onGrabSuccess === 'function') {
          onGrabSuccess(ev);
        }
        return connected;
      },

      impulseProps: (x, z, radius, force = 12) => {
        this.damagePropsInRadius(x, z, radius, Math.max(25, force * 3.5), {
          attackerId: boss?.id ?? 'boss',
          team: 'boss',
          impactSpeed: force,
        });
        this.pulseDebris({ x, y: 0, z }, Math.max(4, radius * 1.4), {
          radialVel: force * 0.6,
          liftVel: force * 0.42,
          swirlVel: 1.5,
        });
      },

      wreckPropsInRadius: (x, z, radius, force = 14) => {
        this.damagePropsInRadius(x, z, radius, 999, {
          attackerId: boss?.id ?? 'boss',
          team: 'boss',
          impactSpeed: force,
          spawnShrapnel: true,
        });
        this.pulseDebris({ x, y: 0, z }, Math.max(5, radius * 1.6), {
          radialVel: force * 0.75,
          liftVel: force * 0.55,
          swirlVel: 2.5,
        });
      },
    };
  }

  /**
   * Bulk-load destructible prop descriptors from src/arena/arena-layout.js (INITIAL_DESTRUCTIBLES)
   * or src/contracts/arena.js (createDefaultArenaProps / arenaRegistry.collectAllProps).
   */
  loadArenaProps(propList) {
    if (!Array.isArray(propList)) return 0;
    let added = 0;
    for (let i = 0; i < propList.length; i++) {
      this.registerDestructibleProp(propList[i]);
      added++;
    }
    return added;
  }

  clampEntityToArena(entity) {
    const pos = readEntityPos(entity);
    const vel = readEntityVel(entity);
    const team = getEntityTeam(entity);
    const r = entity.bodyRadius ?? entity.radius ?? (team === 'boss' ? WORLD.BOSS_P1_RADIUS : WORLD.EMPLOYEE_RADIUS);
    const h = entity.height ?? (team === 'boss' ? WORLD.BOSS_P1_HEIGHT : WORLD.EMPLOYEE_HEIGHT);
    const events = [];

    const checkBlocker = (obs) => {
      if (!obs.blocksMovement || obs.destroyed) return;
      const obsYMin = obs.y ?? 0;
      const obsYMax = obsYMin + (obs.height ?? (obs.hy ? obs.hy * 2 : 3.0));
      if (pos.y > obsYMax || pos.y + h < obsYMin) return;

      if (obs.shape === 'obb' || obs.shape === 'box') {
        const cosY = Math.cos(obs.yaw ?? 0);
        const sinY = Math.sin(obs.yaw ?? 0);
        const rx = pos.x - obs.x, rz = pos.z - obs.z;
        const lx = rx * cosY - rz * sinY;
        const lz = rx * sinY + rz * cosY;
        const cx = clamp(lx, -obs.hx, obs.hx);
        const cz = clamp(lz, -obs.hz, obs.hz);
        const dxL = lx - cx, dzL = lz - cz;
        const distSq = dxL * dxL + dzL * dzL;
        if (distSq < r * r) {
          let nxL, nzL, push;
          if (distSq > EPS) {
            const dist = Math.sqrt(distSq);
            nxL = dxL / dist; nzL = dzL / dist; push = r - dist;
          } else {
            const remX = obs.hx - Math.abs(lx);
            const remZ = obs.hz - Math.abs(lz);
            if (remX < remZ) {
              nxL = lx >= 0 ? 1 : -1; nzL = 0; push = remX + r;
            } else {
              nxL = 0; nzL = lz >= 0 ? 1 : -1; push = remZ + r;
            }
          }
          const wnx = nxL * cosY + nzL * sinY;
          const wnz = -nxL * sinY + nzL * cosY;
          pos.x += wnx * push;
          pos.z += wnz * push;
          const vn = vel.x * wnx + vel.z * wnz;
          if (vn < 0) {
            const impactSpd = -vn;
            const bounce = impactSpd >= this.arena.wallSplatSpeedThreshold ? this.arena.wallBounceRestitution : 0;
            vel.x -= (1 + bounce) * vn * wnx;
            vel.z -= (1 + bounce) * vn * wnz;
            if (impactSpd >= this.arena.wallSplatSpeedThreshold) {
              const ev = {
                type: 'wallImpact',
                entityId: entity.id ?? team,
                speed: impactSpd,
                point: { x: pos.x - wnx * r, y: pos.y + h * 0.5, z: pos.z - wnz * r },
                normal: { x: wnx, y: 0, z: wnz },
                obstacleId: obs.id,
              };
              this._emit(ev);
              events.push(ev);
            }
          }
        }
      } else {
        const dx = pos.x - obs.x, dz = pos.z - obs.z;
        const minD = (obs.radius ?? 1.0) + r;
        const distSq = dx * dx + dz * dz;
        if (distSq < minD * minD) {
          const dist = Math.sqrt(distSq) || 0.0001;
          const nx = dx / dist, nz = dz / dist;
          const push = minD - dist;
          pos.x += nx * push;
          pos.z += nz * push;
          const vn = vel.x * nx + vel.z * nz;
          if (vn < 0) {
            const impactSpd = -vn;
            const bounce = impactSpd >= this.arena.wallSplatSpeedThreshold ? this.arena.wallBounceRestitution : 0;
            vel.x -= (1 + bounce) * vn * nx;
            vel.z -= (1 + bounce) * vn * nz;
            if (impactSpd >= this.arena.wallSplatSpeedThreshold) {
              const ev = {
                type: 'wallImpact',
                entityId: entity.id ?? team,
                speed: impactSpd,
                point: { x: obs.x + nx * (obs.radius ?? 1.0), y: pos.y + h * 0.5, z: obs.z + nz * (obs.radius ?? 1.0) },
                normal: { x: nx, y: 0, z: nz },
                obstacleId: obs.id,
              };
              this._emit(ev);
              events.push(ev);
            }
          }
        }
      }
    };

    for (const obs of this.obstacles.values()) checkBlocker(obs);
    for (const prop of this.props.values()) {
      if (!prop.destroyed && prop.blocksMovement) {
        if (team === 'boss' && prop.crushableByChair) {
          const spd = Math.hypot(vel.x, vel.z);
          if (spd >= (prop.crushSpeed ?? DEFAULT_CHAIR_CONFIG.driftBreakPropSpeed)) {
            const pr = prop.shape === 'obb' ? Math.max(prop.hx, prop.hz) : prop.radius;
            const dSq = (pos.x - prop.x) ** 2 + (pos.z - prop.z) ** 2;
            if (dSq < (pr + r + 0.35) ** 2) {
              this.damageProp(prop.id, prop.maxHp + 10, {
                attackerId: entity.id ?? 'boss',
                team: 'boss',
                impactDir: { x: vel.x / (spd || 1), y: 0.25, z: vel.z / (spd || 1) },
                impactSpeed: spd,
                spawnShrapnel: Boolean(entity.drifting || prop.spawnShrapnelOnBreak),
                shrapnelDamage: prop.shrapnelDamage ?? 42,
              });
              continue;
            }
          }
        }
        checkBlocker(prop);
      }
    }

    // Outer circular arena wall clamp (17.6m)
    const maxR = Math.max(1.0, this.arena.radius - r);
    const distSq = pos.x * pos.x + pos.z * pos.z;
    if (distSq > maxR * maxR) {
      const dist = Math.sqrt(distSq);
      const nx = -pos.x / dist;
      const nz = -pos.z / dist;
      pos.x = (pos.x / dist) * maxR;
      pos.z = (pos.z / dist) * maxR;
      const vn = vel.x * nx + vel.z * nz;
      if (vn < 0) {
        const impactSpd = -vn;
        const bounce = impactSpd >= this.arena.wallSplatSpeedThreshold ? this.arena.wallBounceRestitution : 0;
        vel.x -= (1 + bounce) * vn * nx;
        vel.z -= (1 + bounce) * vn * nz;
        if (impactSpd >= this.arena.wallSplatSpeedThreshold) {
          const splatDamage = team === 'employee'
            ? Math.round(clamp((impactSpd - this.arena.wallSplatSpeedThreshold + 3.5) * 4.2, 22, 58))
            : 0;
          const ev = {
            type: 'wallImpact',
            entityId: entity.id ?? team,
            team,
            speed: impactSpd,
            splatDamage,
            splatStunSec: team === 'employee' ? 0.75 : 0,
            point: { x: pos.x - nx * r, y: pos.y + h * 0.5, z: pos.z - nz * r },
            normal: { x: nx, y: 0, z: nz },
            obstacleId: 'arena_wall',
          };
          this._emit(ev);
          events.push(ev);
        }
      }
    }

    if (pos.y + h > this.arena.ceilingHeight) {
      pos.y = Math.max(0, this.arena.ceilingHeight - h);
      if (vel.y > 0) vel.y = 0;
    }

    writeEntityPos(entity, pos.x, pos.y, pos.z);
    writeEntityVel(entity, vel.x, vel.y, vel.z);
    return events;
  }

  teleportEntity(entity, targetX, targetZ, opts = {}) {
    const pos = readEntityPos(entity);
    entity.prevPos = { x: pos.x, y: pos.y, z: pos.z };
    const nextY = opts.targetY !== undefined ? opts.targetY : pos.y;
    writeEntityPos(entity, targetX, nextY, targetZ);
    if (opts.faceTarget) {
      const dx = opts.faceTarget.x - targetX;
      const dz = opts.faceTarget.z - targetZ;
      if (dx * dx + dz * dz > 0.01) writeEntityYaw(entity, Math.atan2(dx, dz));
    } else if (opts.yaw !== undefined) {
      writeEntityYaw(entity, opts.yaw);
    }
    if (opts.zeroVelocity) writeEntityVel(entity, 0, 0, 0);
    this.clampEntityToArena(entity);
    return readEntityPos(entity);
  }

  raycast(origin, dir, maxDist = 45, opts = {}) {
    const ox = origin.x, oy = origin.y, oz = origin.z;
    const len = Math.hypot(dir.x, dir.y, dir.z) || 1;
    const dx = dir.x / len, dy = dir.y / len, dz = dir.z / len;
    const checkArena = opts.includeArena !== false;
    const checkObstacles = opts.includeObstacles !== false;
    const checkProps = opts.includeProps !== false;
    const cameraOnly = Boolean(opts.cameraOnly);

    let best = null;
    if (checkArena) {
      const aHit = raycastArenaCircle(ox, oy, oz, dx, dy, dz, maxDist, this.arena.floorRadius, this.arena.ceilingHeight);
      if (aHit) best = { ...aHit, id: 'arena_' + aHit.hitType };
    }

    const testSolid = (obj, kind) => {
      if (obj.destroyed) return;
      if (cameraOnly && !obj.blocksCamera) return;
      if (!cameraOnly && obj.blocksProjectiles === false) return;
      const limit = best ? best.t : maxDist;
      let hit = null;
      if (obj.shape === 'obb' || obj.shape === 'box') {
        const cy = (obj.y ?? 0) + (obj.hy ?? 1.0);
        hit = raycastOBB(ox, oy, oz, dx, dy, dz, limit, obj.x, cy, obj.z, obj.hx, obj.hy, obj.hz, obj.yaw ?? 0);
      } else {
        const yMin = obj.y ?? 0;
        const yMax = yMin + (obj.height ?? 3.0);
        hit = raycastCylinder(ox, oy, oz, dx, dy, dz, limit, obj.x, obj.z, obj.radius ?? 1.0, yMin, yMax);
      }
      if (hit && (!best || hit.t < best.t)) {
        best = { ...hit, hitType: kind, id: obj.id, object: obj };
      }
    };

    if (checkObstacles) {
      for (const obs of this.obstacles.values()) testSolid(obs, 'obstacle');
    }
    if (checkProps) {
      for (const prop of this.props.values()) testSolid(prop, 'prop');
    }
    return best;
  }

  // -------------------------------------------------------------------------
  // Destructible Arena Props & Zero-GC Pooled 3D Rigid Debris
  // -------------------------------------------------------------------------

  registerDestructibleProp(def) {
    const id = def.id ?? `prop_${this._nextId++}`;
    const maxHp = def.maxHp ?? def.hp ?? 80;
    const kind = def.kind ?? def.material ?? 'obsidian';
    const material = def.material ?? (
      kind === 'glass_case' || kind === 'monitor' || kind === 'glass' ? 'glass' :
      kind === 'oven' || kind === 'server_rack' || kind === 'metal' ? 'metal' :
      kind === 'cardboard' ? 'cardboard' : 'obsidian'
    );
    const prop = {
      id,
      zoneId: def.zoneId ?? 'arena',
      kind,
      material,
      colorHex: def.colorHex ?? (material === 'glass' ? 0x66ffbb : material === 'metal' ? 0x3a434e : 0x1b222a),
      shape: String(def.shape || 'cylinder').toLowerCase(),
      x: def.x ?? def.pos?.x ?? 0,
      y: def.y ?? def.pos?.y ?? 0,
      z: def.z ?? def.pos?.z ?? 0,
      radius: def.radius ?? 1.0,
      hx: def.hx ?? def.halfExtents?.x ?? 1.0,
      hy: def.hy ?? def.halfExtents?.y ?? 0.8,
      hz: def.hz ?? def.halfExtents?.z ?? 1.0,
      height: def.height ?? (def.hy ? def.hy * 2 : 1.6),
      yaw: def.yaw ?? 0,
      hp: maxHp,
      maxHp,
      destroyed: false,
      blocksMovement: def.blocksMovement !== false,
      blocksProjectiles: def.blocksProjectiles !== false,
      blocksCamera: def.blocksCamera ?? false,
      crushableByChair: def.crushableByChair !== false,
      crushSpeed: def.crushSpeed ?? DEFAULT_CHAIR_CONFIG.driftBreakPropSpeed,
      debrisCount: def.debrisCount ?? 10,
      debrisScale: def.debrisScale ?? 1.0,
      spawnShrapnelOnBreak: Boolean(def.spawnShrapnelOnBreak),
      shrapnelDamage: def.shrapnelDamage ?? 42,
      interactiveEffect: def.interactiveEffect ?? null,
      hazardOnDestroy: def.hazardOnDestroy ?? null,
      onBreak: typeof def.onBreak === 'function' ? def.onBreak : null,
      meta: def.meta ?? null,
    };
    this.props.set(id, prop);
    return prop;
  }

  removeDestructibleProp(id) {
    return this.props.delete(id);
  }

  damageProp(propId, amount, info = {}) {
    const prop = this.props.get(propId);
    if (!prop || prop.destroyed) return false;

    prop.hp = Math.max(0, prop.hp - amount);
    if (prop.hp > 0) {
      this._emit({
        type: 'propDamaged',
        propId: prop.id,
        zoneId: prop.zoneId,
        hp: prop.hp,
        maxHp: prop.maxHp,
        hitPoint: info.hitPoint ?? { x: prop.x, y: prop.y + prop.height * 0.5, z: prop.z },
        attackerId: info.attackerId ?? null,
      });
      return false;
    }

    prop.destroyed = true;
    const impactDir = info.impactDir ?? { x: 0, y: 0.6, z: 0 };
    const impactSpeed = info.impactSpeed ?? 9.5;
    const origin = { x: prop.x, y: prop.y + prop.height * 0.45, z: prop.z };

    const debrisSpawned = this.spawnDebrisBurst({
      origin,
      count: prop.debrisCount,
      material: prop.material,
      colorHex: prop.colorHex,
      scale: prop.debrisScale,
      baseVel: {
        x: impactDir.x * impactSpeed * 0.55,
        y: Math.max(3.5, (impactDir.y ?? 0.4) * impactSpeed * 0.6),
        z: impactDir.z * impactSpeed * 0.55,
      },
      spreadSpeed: Math.max(4.5, impactSpeed * 0.65),
      propId: prop.id,
    });

    let shrapnelSpawned = 0;
    if (info.spawnShrapnel || prop.spawnShrapnelOnBreak) {
      const hLen = Math.hypot(impactDir.x, impactDir.z);
      if (hLen > 0.1) {
        const dirX = impactDir.x / hLen;
        const dirZ = impactDir.z / hLen;
        const shrapSpeed = clamp(impactSpeed * 1.45, 11, 20);
        this.spawnProjectile({
          attackId: 'prop_shrapnel',
          ownerId: info.attackerId ?? 'boss',
          team: info.team ?? 'boss',
          x: origin.x,
          y: Math.max(0.8, origin.y),
          z: origin.z,
          vx: dirX * shrapSpeed,
          vy: 2.2,
          vz: dirZ * shrapSpeed,
          radius: 0.65,
          gravity: 11.0,
          duration: 1.15,
          damage: info.shrapnelDamage ?? prop.shrapnelDamage,
          poiseDamage: 24,
          staminaDamage: 25,
          knockback: 7.5,
          isShrapnel: true,
          tags: ['shrapnel', prop.material],
        });
        shrapnelSpawned = 1;
      }
    }

    // Interactive prop detonation (e.g., East GPU Oven Thermal Detonation!)
    if (prop.hazardOnDestroy) {
      const hz = prop.hazardOnDestroy;
      this.spawnHitbox({
        attackId: 'env_' + (hz.kind || 'thermal_burst'),
        ownerId: 'environment',
        team: 'neutral', // Hits whichever combatant is caught in the oven blast!
        shape: 'cylinder',
        x: hz.x ?? prop.x,
        z: hz.z ?? prop.z,
        radius: hz.radius ?? 5.5,
        yMin: 0,
        yMax: 3.0,
        damage: hz.damageToEmployee ?? 55,
        poiseDamage: hz.poiseDamage ?? 40,
        staminaDamage: 40,
        knockback: hz.knockback ?? 11.0,
        damageType: DAMAGE_TYPE.THERMAL,
        duration: 0.14,
        hitsProps: false,
        tags: ['environmental', hz.kind || 'thermal_burst'],
      });
    }

    if (prop.onBreak) {
      try { prop.onBreak(prop, info); } catch (_err) {}
    }

    this._emit({
      type: 'propDestroyed',
      propId: prop.id,
      zoneId: prop.zoneId,
      kind: prop.kind,
      material: prop.material,
      pos: origin,
      impactDir,
      impactSpeed,
      attackerId: info.attackerId ?? null,
      debrisSpawned,
      shrapnelSpawned,
      interactiveEffect: prop.interactiveEffect,
      hazardOnDestroy: prop.hazardOnDestroy,
      meta: prop.meta,
    });
    return true;
  }

  /**
   * Area impulse damage against destructible props (supports AttackContext.impulseProps / wreckPropsInRadius).
   */
  damagePropsInRadius(x, z, radius, damage = 60, info = {}) {
    let broken = 0;
    for (const prop of this.props.values()) {
      if (prop.destroyed) continue;
      const pr = prop.shape === 'obb' ? Math.max(prop.hx, prop.hz) : prop.radius;
      const dx = prop.x - x;
      const dz = prop.z - z;
      const reach = radius + pr;
      if (dx * dx + dz * dz <= reach * reach) {
        const d = Math.hypot(dx, dz) || 1;
        const didBreak = this.damageProp(prop.id, damage, {
          ...info,
          impactDir: { x: dx / d, y: 0.45, z: dz / d },
          impactSpeed: info.impactSpeed ?? Math.max(8, radius * 1.4),
        });
        if (didBreak) broken++;
      }
    }
    return broken;
  }

  applyHitboxToProps(hb) {
    if (hb.hitsProps === false || hb.destroysProps === false) return 0;
    let broken = 0;
    const propDmg = hb.propDamage ?? Math.max(30, (hb.damage ?? 40) * 1.1);
    const hbX = hb.x ?? hb.pos?.x ?? hb.ax ?? hb.x1 ?? 0;
    const hbZ = hb.z ?? hb.pos?.z ?? hb.az ?? hb.z1 ?? 0;

    for (const prop of this.props.values()) {
      if (prop.destroyed) continue;
      if (hb._hitProps && hb._hitProps.has(prop.id)) continue;

      const propHurtbox = {
        x: prop.x,
        z: prop.z,
        prevX: prop.x,
        prevZ: prop.z,
        yBottom: prop.y,
        yTop: prop.y + prop.height,
        radius: prop.shape === 'obb' ? Math.max(prop.hx, prop.hz) : prop.radius,
        centerY: prop.y + prop.height * 0.5,
      };
      const res = intersectHitboxVsHurtbox(hb, propHurtbox, 0);
      if (res.hit) {
        if (!hb._hitProps) hb._hitProps = new Set();
        hb._hitProps.add(prop.id);
        const dx = prop.x - hbX;
        const dz = prop.z - hbZ;
        const d = Math.hypot(dx, dz) || 1;
        const didBreak = this.damageProp(prop.id, propDmg, {
          attackerId: hb.ownerId ?? 'boss',
          team: hb.team ?? 'boss',
          hitPoint: res.point,
          impactDir: { x: dx / d, y: 0.45, z: dz / d },
          impactSpeed: Math.max(8, hb.knockback ?? 10),
          spawnShrapnel: Boolean(hb.spawnShrapnel),
        });
        if (didBreak) broken++;
      }
    }
    return broken;
  }

  spawnDebrisBurst(opts) {
    if (!this.enableDebris) return 0;
    const origin = opts.origin ?? { x: 0, y: 1, z: 0 };
    const count = clamp(opts.count ?? 8, 1, 48);
    const scale = opts.scale ?? 1.0;
    const baseVel = opts.baseVel ?? { x: 0, y: 4, z: 0 };
    const spread = opts.spreadSpeed ?? 6.5;
    const material = opts.material ?? 'obsidian';
    const colorHex = opts.colorHex ?? 0x1e252e;
    const maxAge = opts.maxAge ?? 26.0;

    for (let i = 0; i < count; i++) {
      const piece = this._acquireDebrisSlot();
      const angle = this.rng() * TWO_PI;
      const elev = 0.25 + this.rng() * 0.85;
      const spd = (0.35 + this.rng() * 0.65) * spread;
      const jitter = 0.35 * scale;

      piece.active = true;
      piece.sleeping = false;
      piece.sleepTimer = 0;
      piece.age = 0;
      piece.maxAge = maxAge * (0.8 + this.rng() * 0.4);
      piece.material = material;
      piece.colorHex = colorHex;
      piece.propId = opts.propId ?? null;
      piece.shape = material === 'glass' || material === 'silicon' ? 'shard' : 'box';

      piece.x = origin.x + (this.rng() - 0.5) * jitter * 2;
      piece.y = Math.max(0.15, origin.y + (this.rng() - 0.5) * jitter);
      piece.z = origin.z + (this.rng() - 0.5) * jitter * 2;

      piece.vx = baseVel.x + Math.cos(angle) * spd;
      piece.vy = baseVel.y + elev * spd;
      piece.vz = baseVel.z + Math.sin(angle) * spd;

      const u1 = this.rng(), u2 = this.rng() * TWO_PI, u3 = this.rng() * TWO_PI;
      const s1 = Math.sqrt(1 - u1), s2 = Math.sqrt(u1);
      piece.qx = s1 * Math.sin(u2);
      piece.qy = s1 * Math.cos(u2);
      piece.qz = s2 * Math.sin(u3);
      piece.qw = s2 * Math.cos(u3);

      const spin = 5.5 + this.rng() * 9.5;
      piece.avx = (this.rng() - 0.5) * spin * 2;
      piece.avy = (this.rng() - 0.5) * spin * 2;
      piece.avz = (this.rng() - 0.5) * spin * 2;

      const sBase = (0.14 + this.rng() * 0.24) * scale;
      if (material === 'jacket') {
        piece.shape = 'jacket';
        piece.sx = (0.58 + this.rng() * 0.14) * scale;
        piece.sy = (0.68 + this.rng() * 0.12) * scale;
        piece.sz = (0.26 + this.rng() * 0.08) * scale;
        piece.restitution = 0.12;
        piece.friction = 0.78;
        piece.halfRadius = 0.14 * scale;
      } else if (piece.shape === 'shard') {
        piece.sx = sBase * 1.45;
        piece.sy = sBase * 0.18;
        piece.sz = sBase * 0.9;
        piece.restitution = 0.22;
        piece.friction = 0.55;
        piece.halfRadius = Math.max(0.06, Math.min(piece.sx, piece.sy, piece.sz) * 0.5);
      } else {
        piece.sx = sBase * (0.7 + this.rng() * 0.8);
        piece.sy = sBase * (0.5 + this.rng() * 0.7);
        piece.sz = sBase * (0.7 + this.rng() * 0.8);
        piece.restitution = material === 'metal' ? 0.42 : 0.30;
        piece.friction = 0.68;
        piece.halfRadius = Math.max(0.06, Math.min(piece.sx, piece.sy, piece.sz) * 0.5);
      }
    }
    return count;
  }

  _acquireDebrisSlot() {
    for (let k = 0; k < this.maxDebris; k++) {
      const idx = (this._debrisCursor + k) % this.maxDebris;
      if (!this.debrisPool[idx].active) {
        this._debrisCursor = (idx + 1) % this.maxDebris;
        return this.debrisPool[idx];
      }
    }
    let oldest = this.debrisPool[0];
    let bestScore = -1;
    for (let i = 0; i < this.maxDebris; i++) {
      const d = this.debrisPool[i];
      const score = d.age + (d.sleeping ? 100 : 0);
      if (score > bestScore) {
        bestScore = score;
        oldest = d;
      }
    }
    return oldest;
  }

  /** Lift, blast, or electromagnetically swirl shattered rubble (e.g., Phase 2 Ascension!). */
  pulseDebris(origin, radius, { radialVel = 8, liftVel = 6, swirlVel = 0 } = {}) {
    if (!this.enableDebris) return 0;
    const rSq = radius * radius;
    let affected = 0;
    for (let i = 0; i < this.maxDebris; i++) {
      const d = this.debrisPool[i];
      if (!d.active) continue;
      const dx = d.x - origin.x;
      const dz = d.z - origin.z;
      const distSq = dx * dx + dz * dz;
      if (distSq > rSq) continue;
      const dist = Math.sqrt(distSq) || 0.1;
      const falloff = 1 - dist / radius;
      const nx = dx / dist, nz = dz / dist;
      d.sleeping = false;
      d.sleepTimer = 0;
      d.vx += (nx * radialVel - nz * swirlVel) * falloff;
      d.vz += (nz * radialVel + nx * swirlVel) * falloff;
      d.vy += liftVel * (0.4 + 0.6 * falloff);
      d.avx += (this.rng() - 0.5) * 10 * falloff;
      d.avy += (this.rng() - 0.5) * 10 * falloff;
      d.avz += (this.rng() - 0.5) * 10 * falloff;
      affected++;
    }
    return affected;
  }

  setDebrisGravity(g) {
    this.debrisGravity = g;
    if (g < this.arena.gravity * 0.5) {
      for (let i = 0; i < this.maxDebris; i++) {
        if (this.debrisPool[i].active) {
          this.debrisPool[i].sleeping = false;
          this.debrisPool[i].sleepTimer = 0;
        }
      }
    }
  }

  clearDebris() {
    for (let i = 0; i < this.maxDebris; i++) {
      this.debrisPool[i].active = false;
      this.debrisPool[i].sleeping = false;
    }
    this._activeDebrisCount = 0;
  }

  stepDebris(dt) {
    if (!this.enableDebris) return;
    const g = this.debrisGravity;
    const maxR = this.arena.floorRadius - 0.25;
    const ceil = this.arena.ceilingHeight - 0.3;
    let activeCount = 0;

    for (let i = 0; i < this.maxDebris; i++) {
      const d = this.debrisPool[i];
      if (!d.active) continue;
      d.age += dt;
      if (d.age >= d.maxAge) {
        d.active = false;
        continue;
      }
      activeCount++;
      if (d.sleeping) continue;

      if (d.material === 'jacket') {
        // Lightweight aerodynamic flutter for flying biker leather jackets!
        d.vy -= g * 0.42 * dt;
        const airDrag = Math.exp(-1.95 * dt);
        d.vx *= airDrag;
        d.vz *= airDrag;
        d.vy = Math.max(d.vy, -4.2);
        if (d.y > d.halfRadius + 0.05) {
          const flutter = Math.sin(d.age * 9.5 + d.slot * 1.7);
          d.vx += flutter * 1.4 * dt;
          d.vz += Math.cos(d.age * 7.8 + d.slot * 2.3) * 1.4 * dt;
          d.avx += flutter * 4.5 * dt;
        }
      } else {
        d.vy -= g * dt;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;

      if (d.y < d.halfRadius) {
        d.y = d.halfRadius;
        if (d.vy < -1.2) {
          d.vy = -d.vy * d.restitution;
          d.vx *= d.friction;
          d.vz *= d.friction;
          d.avx *= 0.72; d.avy *= 0.72; d.avz *= 0.72;
        } else {
          d.vy = 0;
          const slide = Math.exp(-9.5 * dt);
          d.vx *= slide; d.vz *= slide;
          d.avx *= slide; d.avy *= slide; d.avz *= slide;
        }
      } else if (d.y > ceil) {
        d.y = ceil;
        if (d.vy > 0) d.vy = -d.vy * 0.3;
      }

      const rSq = d.x * d.x + d.z * d.z;
      if (rSq > maxR * maxR) {
        const dist = Math.sqrt(rSq);
        const nx = -d.x / dist, nz = -d.z / dist;
        d.x = (d.x / dist) * maxR;
        d.z = (d.z / dist) * maxR;
        const vn = d.vx * nx + d.vz * nz;
        if (vn < 0) {
          d.vx -= (1 + d.restitution) * vn * nx;
          d.vz -= (1 + d.restitution) * vn * nz;
        }
      }

      integrateQuaternion(d, dt);

      if (g > 1.0 && d.y <= d.halfRadius + 0.01) {
        const linSq = d.vx * d.vx + d.vy * d.vy + d.vz * d.vz;
        const angSq = d.avx * d.avx + d.avy * d.avy + d.avz * d.avz;
        if (linSq < 0.025 && angSq < 0.06) {
          d.sleepTimer += dt;
          if (d.sleepTimer > 0.35) {
            d.vx = d.vy = d.vz = 0;
            d.avx = d.avy = d.avz = 0;
            d.sleeping = true;
          }
        } else {
          d.sleepTimer = 0;
        }
      }
    }
    this._activeDebrisCount = activeCount;
  }

  getActiveDebrisCount() {
    return this._activeDebrisCount;
  }

  writeDebrisMatrices(outArray, materialFilter = null, maxCount = Infinity) {
    let count = 0;
    const limit = Math.min(maxCount, Math.floor(outArray.length / 16));
    for (let i = 0; i < this.maxDebris && count < limit; i++) {
      const d = this.debrisPool[i];
      if (!d.active) continue;
      if (materialFilter && d.material !== materialFilter) continue;
      writeDebrisMatrix4(d, outArray, count * 16);
      count++;
    }
    return count;
  }

  /**
   * Write active debris matrices matching a custom predicate (zero-GC multi-material batching).
   * @param {Float32Array} outArray
   * @param {(piece: object) => boolean} predicate
   * @param {number} [maxCount=Infinity]
   */
  writeDebrisMatricesByFilter(outArray, predicate, maxCount = Infinity) {
    let count = 0;
    const limit = Math.min(maxCount, Math.floor(outArray.length / 16));
    for (let i = 0; i < this.maxDebris && count < limit; i++) {
      const d = this.debrisPool[i];
      if (!d.active) continue;
      if (predicate && !predicate(d)) continue;
      writeDebrisMatrix4(d, outArray, count * 16);
      count++;
    }
    return count;
  }

  // -------------------------------------------------------------------------
  // Spatial Force Fields & Floor Surface Zones
  // -------------------------------------------------------------------------

  addForceField(def) {
    const id = def.id ?? `ff_${this._nextId++}`;
    const ff = {
      id,
      type: def.type || 'radial',
      x: def.x ?? def.pos?.x ?? 0,
      y: def.y ?? def.pos?.y ?? 0,
      z: def.z ?? def.pos?.z ?? 0,
      radius: def.radius ?? 10.0,
      strength: def.strength ?? -18.0,
      swirlStrength: def.swirlStrength ?? 0,
      dirX: def.dirX ?? 0,
      dirZ: def.dirZ ?? 0,
      affectTeam: def.affectTeam ?? 'employee',
      duration: def.duration ?? 2.0,
      age: 0,
      affectDebris: def.affectDebris !== false,
    };
    this.forceFields.push(ff);
    return ff;
  }

  removeForceField(id) {
    const idx = this.forceFields.findIndex((f) => f.id === id);
    if (idx >= 0) this.forceFields.splice(idx, 1);
  }

  addSurfaceZone(def) {
    const id = def.id ?? `surf_${this._nextId++}`;
    const zone = {
      id,
      type: def.type || 'coolant',
      shape: String(def.shape || 'circle').toLowerCase(),
      x: def.x ?? def.pos?.x ?? 0,
      z: def.z ?? def.pos?.z ?? 0,
      radius: def.radius ?? 3.5,
      hx: def.hx ?? 2.0,
      hz: def.hz ?? 2.0,
      yaw: def.yaw ?? 0,
      points: def.points ?? def.vertices ?? null,
      frictionMult: def.frictionMult ?? (def.type === 'coolant' ? 0.34 : 1.0),
      damagePerSec: def.damagePerSec ?? 0,
      electrified: Boolean(def.electrified),
      duration: def.duration ?? 8.0,
      age: 0,
      ownerId: def.ownerId ?? 'boss',
      meta: def.meta ?? null,
    };
    this.surfaceZones.push(zone);
    return zone;
  }

  removeSurfaceZone(id) {
    const idx = this.surfaceZones.findIndex((z) => z.id === id);
    if (idx >= 0) this.surfaceZones.splice(idx, 1);
  }

  getSurfaceAt(x, z) {
    for (let i = this.surfaceZones.length - 1; i >= 0; i--) {
      const s = this.surfaceZones[i];
      if ((s.shape === 'poly2d' || s.shape === 'triangle') && s.points) {
        if (pointInPolygon2D(x, z, s.points)) return s;
      } else if (s.shape === 'obb' || s.shape === 'box') {
        const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
        const rx = x - s.x, rz = z - s.z;
        const lx = rx * c - rz * sn;
        const lz = rx * sn + rz * c;
        if (Math.abs(lx) <= s.hx && Math.abs(lz) <= s.hz) return s;
      } else {
        const dx = x - s.x, dz = z - s.z;
        if (dx * dx + dz * dz <= s.radius * s.radius) return s;
      }
    }
    return null;
  }

  stepForceFields(entities, dt) {
    for (let i = this.forceFields.length - 1; i >= 0; i--) {
      const ff = this.forceFields[i];
      ff.age += dt;
      if (ff.age >= ff.duration) {
        this.forceFields.splice(i, 1);
        continue;
      }
      const rSq = ff.radius * ff.radius;
      for (let j = 0; j < entities.length; j++) {
        const e = entities[j];
        if (!e || isEntityDead(e) || e.grabbed) continue;
        const team = getEntityTeam(e);
        if (ff.affectTeam !== 'all' && team !== ff.affectTeam) continue;
        const resist = (e.isInvulnerable || e.iFrameActive || e.rolling) ? 0.35 : 1.0;

        const pos = readEntityPos(e);
        const vel = readEntityVel(e);
        const dx = pos.x - ff.x;
        const dz = pos.z - ff.z;
        const distSq = dx * dx + dz * dz;
        if (distSq > rSq || distSq < 0.04) continue;

        const dist = Math.sqrt(distSq);
        const falloff = 1 - (dist / ff.radius) * 0.65;
        const nx = dx / dist, nz = dz / dist;
        if (ff.type === 'linear') {
          vel.x += ff.dirX * ff.strength * falloff * resist * dt;
          vel.z += ff.dirZ * ff.strength * falloff * resist * dt;
        } else {
          vel.x += (nx * ff.strength - nz * ff.swirlStrength) * falloff * resist * dt;
          vel.z += (nz * ff.strength + nx * ff.swirlStrength) * falloff * resist * dt;
        }
        writeEntityVel(e, vel.x, vel.y, vel.z);
      }

      if (ff.affectDebris && this.enableDebris) {
        for (let k = 0; k < this.maxDebris; k++) {
          const d = this.debrisPool[k];
          if (!d.active) continue;
          const dx = d.x - ff.x, dz = d.z - ff.z;
          const distSq = dx * dx + dz * dz;
          if (distSq > rSq || distSq < 0.04) continue;
          const dist = Math.sqrt(distSq);
          const nx = dx / dist, nz = dz / dist;
          d.sleeping = false;
          d.vx += (nx * ff.strength - nz * ff.swirlStrength) * 0.45 * dt;
          d.vz += (nz * ff.strength + nx * ff.swirlStrength) * 0.45 * dt;
          if (Math.abs(ff.strength) > 8) d.vy += 4.0 * dt;
        }
      }
    }

    for (let i = this.surfaceZones.length - 1; i >= 0; i--) {
      this.surfaceZones[i].age += dt;
      if (this.surfaceZones[i].age >= this.surfaceZones[i].duration) this.surfaceZones.splice(i, 1);
    }

    for (const [id, obs] of this.obstacles.entries()) {
      if (Number.isFinite(obs.ttl)) {
        obs.age += dt;
        if (obs.age >= obs.ttl) this.obstacles.delete(id);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Command Grab State Machine (Pink-Slip Grab & Overclock Singularity Grab)
  // -------------------------------------------------------------------------

  attachGrab(attacker, target, opts = {}) {
    if (this.activeGrab && this.activeGrab.target) {
      this.activeGrab.target.grabbed = false;
    }
    target.grabbed = true;
    writeEntityVel(target, 0, 0, 0);

    this.activeGrab = {
      attacker,
      target,
      attackId: opts.attackId ?? 'grab',
      localOffset: {
        x: opts.localOffset?.x ?? 0,
        y: opts.localOffset?.y ?? 1.15,
        z: opts.localOffset?.z ?? 1.45,
      },
      faceAttacker: opts.faceAttacker !== false,
      age: 0,
      maxDuration: opts.maxDuration ?? 2.2,
    };
    this._syncGrabTransform();
    return this.activeGrab;
  }

  setGrabSocketOffset(x, y, z) {
    if (!this.activeGrab) return;
    this.activeGrab.localOffset.x = x;
    this.activeGrab.localOffset.y = y;
    this.activeGrab.localOffset.z = z;
    this._syncGrabTransform();
  }

  _syncGrabTransform() {
    if (!this.activeGrab) return;
    const { attacker, target, localOffset, faceAttacker } = this.activeGrab;
    const aPos = readEntityPos(attacker);
    const yaw = readEntityYaw(attacker);
    const fwdX = Math.sin(yaw), fwdZ = Math.cos(yaw);
    const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);

    const tx = aPos.x + fwdX * localOffset.z + rightX * localOffset.x;
    const ty = Math.max(0, aPos.y + localOffset.y);
    const tz = aPos.z + fwdZ * localOffset.z + rightZ * localOffset.x;
    writeEntityPos(target, tx, ty, tz);
    if (faceAttacker) writeEntityYaw(target, wrapAngle(yaw + Math.PI));
  }

  releaseGrab(opts = {}) {
    if (!this.activeGrab) return null;
    const grab = this.activeGrab;
    const { attacker, target, attackId } = grab;
    this.activeGrab = null;
    target.grabbed = false;

    let lvx, lvy, lvz;
    if (opts.launchVel) {
      lvx = opts.launchVel.x ?? 0;
      lvy = opts.launchVel.y ?? 0;
      lvz = opts.launchVel.z ?? 0;
    } else {
      const yaw = readEntityYaw(attacker);
      const spd = opts.throwSpeed ?? 15.0;
      lvx = Math.sin(yaw) * spd;
      lvy = opts.liftSpeed ?? 5.2;
      lvz = Math.cos(yaw) * spd;
    }
    writeEntityVel(target, lvx, lvy, lvz);
    if (lvy > 0.5) target.grounded = false;
    const stunDuration = opts.stunSec !== undefined ? opts.stunSec : 0.9;
    if (stunDuration > 0) {
      target.stunTimer = Math.max(target.stunTimer ?? 0, stunDuration);
    }

    this._emit({
      type: 'grabReleased',
      attackerId: attacker.id ?? 'boss',
      targetId: target.id ?? 'employee',
      attackId,
      launchVel: { x: lvx, y: lvy, z: lvz },
    });
    return grab;
  }

  stepGrab(dt) {
    if (!this.activeGrab) return;
    this.activeGrab.age += dt;
    this._syncGrabTransform();
    if (this.activeGrab.age >= this.activeGrab.maxDuration) {
      this.releaseGrab({ throwSpeed: 10, liftSpeed: 3.5 });
    }
  }

  // -------------------------------------------------------------------------
  // Active Swept Hitboxes & Moving Projectiles
  // -------------------------------------------------------------------------

  /**
   * Spawn a tracked swept hitbox (supports contract HitboxSpec + custom shapes + hitDelaySec!).
   */
  spawnHitbox(def) {
    const id = def.id ?? `hb_${this._nextId++}`;
    const yaw = def.yaw ?? 0;
    const fwdX = Math.sin(yaw), fwdZ = Math.cos(yaw);
    const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
    const offF = def.offsetForward ?? 0;
    const offR = def.offsetRight ?? 0;
    const baseX = (def.x ?? def.pos?.x ?? 0) + fwdX * offF + rightX * offR;
    const baseY = def.y ?? def.pos?.y ?? 1.0;
    const baseZ = (def.z ?? def.pos?.z ?? 0) + fwdZ * offF + rightZ * offR;
    const shape = String(def.shape ?? 'sphere').toLowerCase();

    const parryable = def.unparryable !== undefined
      ? !def.unparryable
      : (def.parryable ?? (!def.isGrab && shape !== 'ring' && shape !== 'beam'));

    const hb = {
      id,
      attackId: def.attackId ?? 'attack',
      ownerId: def.ownerId ?? 'boss',
      team: def.team ?? 'boss',
      shape,
      x: baseX,
      y: baseY,
      z: baseZ,
      prevX: baseX,
      prevY: baseY,
      prevZ: baseZ,
      ax: def.ax ?? def.x1 ?? def.a?.x,
      ay: def.ay ?? def.y1 ?? def.a?.y,
      az: def.az ?? def.z1 ?? def.a?.z,
      bx: def.bx ?? def.x2 ?? def.b?.x,
      by: def.by ?? def.y2 ?? def.b?.y,
      bz: def.bz ?? def.z2 ?? def.b?.z,
      dx: def.dx ?? def.dir?.x,
      dy: def.dy ?? def.dir?.y,
      dz: def.dz ?? def.dir?.z,
      length: def.length ?? 16,
      width: def.width,
      height: def.height,
      depth: def.depth,
      radius: def.radius ?? 1.2,
      innerRadius: def.innerRadius ?? 0,
      outerRadius: def.outerRadius ?? def.radius ?? 3.0,
      prevInnerRadius: def.innerRadius ?? 0,
      prevOuterRadius: def.outerRadius ?? def.radius ?? 3.0,
      expandSpeed: def.expandSpeed ?? 0,
      ringThickness: def.ringThickness ?? 1.4,
      yaw,
      prevYaw: yaw,
      angle: def.angle,
      halfAngle: def.halfAngle,
      hx: def.hx ?? def.halfExtents?.x,
      hy: def.hy ?? def.halfExtents?.y,
      hz: def.hz ?? def.halfExtents?.z,
      yMin: def.yMin,
      yMax: def.yMax,
      points: def.points ?? def.vertices ?? null,

      // Combat payload (aligned with src/contracts/attack.js & notes/soulslike-combat-spec.md)
      damage: def.damage ?? 65,
      damageType: def.damageType ?? DAMAGE_TYPE.PHYSICAL,
      poiseDamage: def.poiseDamage ?? 28,
      staminaDamage: def.staminaDamage ?? def.guardStaminaDmg ?? 30,
      chipMultiplier: def.chipMultiplier ?? 0.14,
      knockback: def.knockback ?? 7.5,
      knockbackUp: def.knockbackUp ?? 1.6,
      knockbackDir: def.knockbackDir ?? null,
      hitstopSec: def.hitstopSec ?? COMBAT_TUNING.hitstopLightSec,
      isGrab: Boolean(def.isGrab),
      isDelayedRollCatch: Boolean(def.isDelayedRollCatch),
      grabOffset: def.grabOffset ?? null,
      grabDuration: def.grabDuration ?? 1.5,
      unblockable: Boolean(def.unblockable || def.isGrab),
      parryable,
      ignoresIFrames: Boolean(def.ignoresIFrames),
      hitsGrabbed: Boolean(def.hitsGrabbed),
      hitsProps: def.hitsProps !== false && def.destroysProps !== false,
      propDamage: def.propDamage,
      spawnShrapnel: Boolean(def.spawnShrapnel),
      isShrapnel: Boolean(def.isShrapnel),
      tags: def.tags ?? [],

      // Lifecycle (supports hitDelaySec for staggered multi-beat hits!)
      hitDelaySec: Math.max(0, def.hitDelaySec ?? 0),
      duration: def.duration ?? def.durationSec ?? 0.22,
      age: 0,
      multiHitInterval: def.multiHitInterval ?? Infinity,
      hitTimestamps: new Map(),
      evadedEntities: new Set(),
      grazedEntities: new Set(),
      _hitProps: null,
      followEntity: def.followEntity ?? null,
      followOffset: def.followOffset ?? null,
      onUpdate: typeof def.onUpdate === 'function' ? def.onUpdate : null,
      active: true,
    };

    this.hitboxes.push(hb);
    return hb;
  }

  removeHitbox(id) {
    const idx = this.hitboxes.findIndex((h) => h.id === id);
    if (idx >= 0) this.hitboxes.splice(idx, 1);
  }

  clearHitboxesByOwner(ownerId) {
    for (let i = this.hitboxes.length - 1; i >= 0; i--) {
      if (this.hitboxes[i].ownerId === ownerId) this.hitboxes.splice(i, 1);
    }
  }

  /**
   * Spawn a physical combat projectile (Wafer Discus boomerang, "More You Buy" homing GPU crates,
   * Server Rack overhead drops, Matrix-Core Meteors, Flying Furniture Shrapnel).
   */
  spawnProjectile(def) {
    const id = def.id ?? `proj_${this._nextId++}`;
    const proj = {
      id,
      attackId: def.attackId ?? 'projectile',
      ownerId: def.ownerId ?? 'boss',
      team: def.team ?? 'boss',
      x: def.x ?? def.pos?.x ?? 0,
      y: def.y ?? def.pos?.y ?? 1.2,
      z: def.z ?? def.pos?.z ?? 0,
      prevX: def.x ?? def.pos?.x ?? 0,
      prevY: def.y ?? def.pos?.y ?? 1.2,
      prevZ: def.z ?? def.pos?.z ?? 0,
      vx: def.vx ?? def.vel?.x ?? 0,
      vy: def.vy ?? def.vel?.y ?? 0,
      vz: def.vz ?? def.vel?.z ?? 0,
      radius: def.radius ?? 0.55,
      gravity: def.gravity ?? 0,
      drag: def.drag ?? 0,

      homingTarget: def.homingTarget ?? null,
      homingTurnRate: def.homingTurnRate ?? 0,
      homingDelay: def.homingDelay ?? 0,
      boomerangOwner: def.boomerangOwner ?? null,
      boomerangReturnTime: def.boomerangReturnTime ?? Infinity,
      boomerangAccel: def.boomerangAccel ?? 28.0,
      _returning: false,

      damage: def.damage ?? 55,
      damageType: def.damageType ?? DAMAGE_TYPE.SILICON_ENERGY,
      poiseDamage: def.poiseDamage ?? 22,
      staminaDamage: def.staminaDamage ?? def.guardStaminaDmg ?? 26,
      knockback: def.knockback ?? 6.5,
      knockbackUp: def.knockbackUp ?? 1.4,
      hitstopSec: def.hitstopSec ?? COMBAT_TUNING.hitstopLightSec,
      unblockable: Boolean(def.unblockable),
      parryable: def.parryable ?? false,
      piercing: Boolean(def.piercing),
      destroyOnFloor: def.destroyOnFloor !== false,
      destroyOnWall: def.destroyOnWall !== false,
      destroyOnProp: def.destroyOnProp !== false,
      isShrapnel: Boolean(def.isShrapnel),
      tags: def.tags ?? [],

      duration: def.duration ?? def.durationSec ?? 4.0,
      age: 0,
      hitTimestamps: new Map(),
      evadedEntities: new Set(),
      grazedEntities: new Set(),
      onImpact: typeof def.onImpact === 'function' ? def.onImpact : null,
      meta: def.meta ?? null,
      active: true,
    };
    this.projectiles.push(proj);
    return proj;
  }

  testInstantHitbox(hbDef, entities) {
    const hb = {
      id: hbDef.id ?? `inst_${this._nextId++}`,
      attackId: hbDef.attackId ?? 'instant',
      ownerId: hbDef.ownerId ?? 'boss',
      team: hbDef.team ?? 'boss',
      shape: String(hbDef.shape ?? 'sphere').toLowerCase(),
      ...hbDef,
      hitTimestamps: new Map(),
      evadedEntities: new Set(),
      grazedEntities: new Set(),
    };
    const results = [];
    this.applyHitboxToProps(hb);
    for (let i = 0; i < entities.length; i++) {
      const ev = this._resolveHitboxVsEntity(hb, entities[i]);
      if (ev) results.push(ev);
    }
    return results;
  }

  // -------------------------------------------------------------------------
  // Soulslike Combat Hit Resolution Pipeline (Full HIT_OUTCOME Tagging)
  // -------------------------------------------------------------------------

  _resolveHitboxVsEntity(hb, target, attackerEntity = null) {
    if (!target || isEntityDead(target)) return null;
    if (hb.ownerId && target.id && hb.ownerId === target.id) return null;
    const targetTeam = getEntityTeam(target);
    if (hb.team && hb.team !== 'neutral' && hb.team === targetTeam) return null;
    if ((target.grabbed || target.actionState === EMP_ACTION_STATE.GRABBED) && !hb.hitsGrabbed) return null;

    const targetId = target.id ?? targetTeam;
    const lastHitTime = hb.hitTimestamps.get(targetId);
    if (lastHitTime !== undefined) {
      if (!Number.isFinite(hb.multiHitInterval) || (this.time - lastHitTime) < hb.multiHitInterval) {
        return null;
      }
    }

    const hurtbox = getEntityHurtbox(target);
    const col = intersectHitboxVsHurtbox(hb, hurtbox, target.grazeMargin ?? DEFAULT_EMPLOYEE_CONFIG.grazeMargin);

    if (!col.hit) {
      if (col.grazed && !hb.grazedEntities.has(targetId) && !hb.evadedEntities.has(targetId)) {
        hb.grazedEntities.add(targetId);
        const ev = {
          type: 'graze',
          outcome: HIT_OUTCOME.WHIFFED,
          attackerId: hb.ownerId,
          targetId,
          hitboxId: hb.id,
          attackId: hb.attackId,
          grazeDist: col.grazeDist,
          point: col.point,
        };
        this._emit(ev);
        return ev;
      }
      return null;
    }

    // 1. I-Frame Evasion (Dodge Roll / Blink) -> DODGED_IFRAMES
    const inIFrames = Boolean(target.isInvulnerable || target.iFrameActive || (target.invulnTimer ?? 0) > 0);
    if (inIFrames && !hb.ignoresIFrames) {
      if (!hb.evadedEntities.has(targetId)) {
        hb.evadedEntities.add(targetId);
        const ev = {
          type: 'evaded',
          outcome: HIT_OUTCOME.DODGED_IFRAMES,
          attackerId: hb.ownerId,
          targetId,
          hitboxId: hb.id,
          attackId: hb.attackId,
          hitPoint: col.point,
          perfectDodge: (target.iFrameElapsed ?? 0) < 0.08,
        };
        this._emit(ev);
        return ev;
      }
      return null;
    }

    hb.hitTimestamps.set(targetId, this.time);

    // Directional arc check from target toward incoming strike (for Parry & Guard)
    const tPos = readEntityPos(target);
    const tYaw = readEntityYaw(target);
    const tFwdX = Math.sin(tYaw), tFwdZ = Math.cos(tYaw);
    const toAtkX = -col.normal.x, toAtkZ = -col.normal.z;
    const toAtkLen = Math.hypot(toAtkX, toAtkZ);
    const guardDot = toAtkLen > EPS ? (tFwdX * toAtkX + tFwdZ * toAtkZ) / toAtkLen : 1;

    // 2. Command Grab (bypasses block/guard!) -> GRABBED
    if (hb.isGrab) {
      if (attackerEntity) {
        this.attachGrab(attackerEntity, target, {
          attackId: hb.attackId,
          localOffset: hb.grabOffset,
          maxDuration: hb.grabDuration,
        });
      }
      const ev = {
        type: 'grabbed',
        outcome: HIT_OUTCOME.GRABBED,
        attackerId: hb.ownerId,
        targetId,
        hitboxId: hb.id,
        attackId: hb.attackId,
        damage: hb.damage ?? 130,
        hitPoint: col.point,
        hitNormal: col.normal,
        hitstopSec: Math.max(hb.hitstopSec ?? 0.115, 0.115),
      };
      this._emit(ev);
      return ev;
    }

    // 3. Active Parry Window -> PARRIED
    const isParrying = Boolean(
      target.isParrying ||
      target.parryActive ||
      target.actionState === EMP_ACTION_STATE.PARRY_WINDOW
    );
    if (isParrying && hb.parryable && guardDot >= DEFAULT_EMPLOYEE_CONFIG.parryArcCos) {
      const ev = {
        type: 'parried',
        outcome: HIT_OUTCOME.PARRIED,
        attackerId: hb.ownerId,
        targetId,
        hitboxId: hb.id,
        attackId: hb.attackId,
        hitPoint: col.point,
        hitNormal: col.normal,
        poisePenalty: (hb.poiseDamage ?? 28) * 1.4,
        hitstopSec: 0.095,
      };
      this._emit(ev);
      return ev;
    }

    // 4. Frontal Guard / Block -> BLOCKED or GUARD_BREAK
    const isGuarding = Boolean(
      target.isBlocking ||
      target.guarding ||
      target.actionState === EMP_ACTION_STATE.BLOCKING
    );
    if (isGuarding && !hb.unblockable && guardDot >= (target.guardArcCos ?? DEFAULT_EMPLOYEE_CONFIG.guardArcCos)) {
      const guardStamMult = target.guardStability ?? 1.0;
      const stamLoss = (hb.staminaDamage ?? 30) / Math.max(0.25, guardStamMult);
      const chipDamage = (hb.damage ?? 60) * (target.guardChipMult ?? hb.chipMultiplier ?? 0.14);

      const tVel = readEntityVel(target);
      const kbMag = (hb.knockback ?? 6) * 0.42 * (1 - (target.knockbackResistance ?? 0));
      writeEntityVel(target, tVel.x + col.normal.x * kbMag, tVel.y, tVel.z + col.normal.z * kbMag);

      const willBreak = typeof target.stamina === 'number' && (target.stamina - stamLoss) <= 0;
      const ev = {
        type: willBreak ? 'guardBroken' : 'blocked',
        outcome: willBreak ? HIT_OUTCOME.GUARD_BREAK : HIT_OUTCOME.BLOCKED,
        attackerId: hb.ownerId,
        targetId,
        hitboxId: hb.id,
        attackId: hb.attackId,
        chipDamage,
        damage: willBreak ? Math.round((hb.damage ?? 60) * DEFAULT_EMPLOYEE_CONFIG.guardBreakMultiplier) : chipDamage,
        staminaDamage: stamLoss,
        stunSec: willBreak ? DEFAULT_EMPLOYEE_CONFIG.guardBreakStunSec : 0.14,
        hitPoint: col.point,
        hitNormal: col.normal,
        guardAngle: Math.acos(clamp(guardDot, -1, 1)),
        hitstopSec: willBreak ? 0.115 : 0.045,
      };
      this._emit(ev);
      return ev;
    }

    // 5. Clean Direct Hit — Classify exact Soulslike Outcome Tag!
    const isHealIntercept = Boolean(
      (target.isHealing || target.actionState === EMP_ACTION_STATE.HEALING) &&
      (target.healProgress ?? 0) < 0.5 // Spec: < 0.85s of 1.70s Espresso Flask cancels heal!
    );
    const isRollCatch = Boolean(
      target.rollVulnActive ||
      (target.actionState === EMP_ACTION_STATE.DODGE_ROLL && !inIFrames) ||
      (hb.isDelayedRollCatch && target.rolling && !inIFrames)
    );
    const isExhaustedPunish = Boolean(
      target.isExhausted ||
      target.actionState === EMP_ACTION_STATE.EXHAUSTED ||
      (typeof target.stamina === 'number' && target.stamina <= 0)
    );

    let outcome = HIT_OUTCOME.HIT;
    let dmgMult = 1.0;
    let extraHitstop = 0;
    if (isHealIntercept) {
      outcome = HIT_OUTCOME.HEAL_INTERCEPT;
      extraHitstop = 0.045;
    } else if (isRollCatch) {
      outcome = HIT_OUTCOME.ROLL_CATCH;
      dmgMult = DEFAULT_EMPLOYEE_CONFIG.rollCatchMultiplier;
      extraHitstop = DEFAULT_EMPLOYEE_CONFIG.rollCatchExtraHitstop;
    } else if (isExhaustedPunish) {
      outcome = HIT_OUTCOME.EXHAUSTED_PUNISH;
      dmgMult = 1.15;
      extraHitstop = 0.025;
    }

    let kbX = col.normal.x;
    let kbZ = col.normal.z;
    if (hb.knockbackDir) {
      const l = Math.hypot(hb.knockbackDir.x ?? 0, hb.knockbackDir.z ?? 0) || 1;
      kbX = (hb.knockbackDir.x ?? 0) / l;
      kbZ = (hb.knockbackDir.z ?? 0) / l;
    } else if (Math.hypot(kbX, kbZ) < 0.05) {
      const originX = hb.x ?? hb.pos?.x ?? tPos.x;
      const originZ = hb.z ?? hb.pos?.z ?? tPos.z;
      const dx = tPos.x - originX;
      const dz = tPos.z - originZ;
      const d = Math.hypot(dx, dz) || 1;
      kbX = dx / d;
      kbZ = dz / d;
    }

    const kbResist = target.knockbackResistance ?? (targetTeam === 'boss' ? DEFAULT_CHAIR_CONFIG.knockbackResistance : 0);
    const kbFactor = clamp(1 - kbResist, 0, 1);
    const kbHoriz = (hb.knockback ?? 7.5) * kbFactor;
    const kbUp = (hb.knockbackUp ?? 1.5) * kbFactor;

    const tVel = readEntityVel(target);
    const nextVy = (kbUp > 0.35 && targetTeam !== 'boss') ? Math.max(tVel.y, kbUp) : tVel.y;
    if (kbUp > 0.35 && targetTeam !== 'boss') target.grounded = false;
    writeEntityVel(target, tVel.x + kbX * kbHoriz, nextVy, tVel.z + kbZ * kbHoriz);

    const finalDamage = Math.round((hb.damage ?? 60) * dmgMult);
    const ev = {
      type: 'hit',
      outcome,
      attackerId: hb.ownerId,
      targetId,
      hitboxId: hb.id,
      attackId: hb.attackId,
      damage: finalDamage,
      damageType: hb.damageType ?? DAMAGE_TYPE.PHYSICAL,
      poiseDamage: Math.round((hb.poiseDamage ?? 28) * (isHealIntercept ? 1.5 : dmgMult)),
      staminaDamage: hb.staminaDamage ?? 24,
      isRollCatch,
      isHealIntercept,
      isExhaustedPunish,
      knockback: { x: kbX * kbHoriz, y: kbUp, z: kbZ * kbHoriz },
      hitPoint: col.point,
      hitNormal: col.normal,
      hitstopSec: (hb.hitstopSec ?? COMBAT_TUNING.hitstopLightSec) + extraHitstop,
      isShrapnel: Boolean(hb.isShrapnel),
      tags: hb.tags ?? [],
    };
    this._emit(ev);
    return ev;
  }

  // -------------------------------------------------------------------------
  // Main 60Hz Fixed-Timestep Update
  // -------------------------------------------------------------------------

  step(dt, context = {}) {
    if (dt <= 0) return [];
    const safeDt = Math.min(dt, 0.05);
    this.time += safeDt;

    const entities = [];
    const byId = new Map();
    const pushEnt = (e) => {
      if (!e) return;
      if (!entities.includes(e)) entities.push(e);
      if (e.id) byId.set(e.id, e);
    };
    pushEnt(context.boss);
    pushEnt(context.employee);
    if (Array.isArray(context.entities)) {
      for (let i = 0; i < context.entities.length; i++) pushEnt(context.entities[i]);
    }

    // 1. Spatial force fields & zone timers
    this.stepForceFields(entities, safeDt);

    // 2. Active command grab socket tracking
    this.stepGrab(safeDt);

    // 3. Entity-vs-entity separation (with i-frame roll forgiveness)
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        resolveEntitySeparation(entities[i], entities[j]);
      }
    }

    // 4. Arena bounds, obstacle push-out, chair bulldoze & wall-splat checks
    for (let i = 0; i < entities.length; i++) {
      if (!entities[i].grabbed && entities[i].actionState !== EMP_ACTION_STATE.GRABBED) {
        this.clampEntityToArena(entities[i]);
      }
    }

    // 5. Update & resolve active swept hitboxes
    for (let i = this.hitboxes.length - 1; i >= 0; i--) {
      const hb = this.hitboxes[i];
      hb.age += safeDt;
      if (!hb.active || hb.age > hb.hitDelaySec + hb.duration) {
        this.hitboxes.splice(i, 1);
        continue;
      }

      hb.prevX = hb.x;
      hb.prevY = hb.y;
      hb.prevZ = hb.z;
      hb.prevYaw = hb.yaw;
      hb.prevInnerRadius = hb.innerRadius;
      hb.prevOuterRadius = hb.outerRadius;

      if (hb.followEntity) {
        const fPos = readEntityPos(hb.followEntity);
        const fYaw = readEntityYaw(hb.followEntity);
        const off = hb.followOffset;
        if (off) {
          const fwdX = Math.sin(fYaw), fwdZ = Math.cos(fYaw);
          const rX = Math.cos(fYaw), rZ = -Math.sin(fYaw);
          hb.x = fPos.x + fwdX * (off.z ?? 0) + rX * (off.x ?? 0);
          hb.y = fPos.y + (off.y ?? 1.0);
          hb.z = fPos.z + fwdZ * (off.z ?? 0) + rZ * (off.x ?? 0);
        } else {
          hb.x = fPos.x;
          hb.y = fPos.y + 1.0;
          hb.z = fPos.z;
        }
        hb.yaw = fYaw + (off?.yawOffset ?? 0);
      }

      // Skip collision until hitDelaySec elapses (multi-beat staggered bursts)
      if (hb.age < hb.hitDelaySec) continue;

      if (hb.shape === 'ring' && hb.expandSpeed !== 0) {
        hb.outerRadius += hb.expandSpeed * safeDt;
        hb.innerRadius = Math.max(0, hb.outerRadius - hb.ringThickness);
      }

      if (hb.onUpdate) {
        try { hb.onUpdate(hb, safeDt); } catch (_err) {}
      }

      this.applyHitboxToProps(hb);

      const attackerEnt = byId.get(hb.ownerId) ?? (hb.team === 'boss' ? context.boss : context.employee) ?? null;
      for (let j = 0; j < entities.length; j++) {
        this._resolveHitboxVsEntity(hb, entities[j], attackerEnt);
      }
    }

    // 6. Update & resolve moving projectiles (boomerangs, homing crates, falling racks, meteors, shrapnel)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age += safeDt;
      if (!p.active || p.age >= p.duration) {
        this.projectiles.splice(i, 1);
        continue;
      }

      p.prevX = p.x;
      p.prevY = p.y;
      p.prevZ = p.z;

      if (p.homingTarget && p.homingTurnRate > 0 && p.age >= p.homingDelay && !p._returning) {
        const tPos = readEntityPos(p.homingTarget);
        const targetY = tPos.y + ((p.homingTarget.height ?? WORLD.EMPLOYEE_HEIGHT) * 0.5);
        const dx = tPos.x - p.x, dy = targetY - p.y, dz = tPos.z - p.z;
        const speed = Math.hypot(p.vx, p.vy, p.vz) || 1;
        const tDist = Math.hypot(dx, dy, dz) || 1;
        const blend = clamp(p.homingTurnRate * safeDt, 0, 1);
        const nx = lerp(p.vx / speed, dx / tDist, blend);
        const ny = lerp(p.vy / speed, dy / tDist, blend);
        const nz = lerp(p.vz / speed, dz / tDist, blend);
        const nLen = Math.hypot(nx, ny, nz) || 1;
        p.vx = (nx / nLen) * speed;
        p.vy = (ny / nLen) * speed;
        p.vz = (nz / nLen) * speed;
      }

      if (p.boomerangOwner && p.age >= p.boomerangReturnTime) {
        p._returning = true;
        const oPos = readEntityPos(p.boomerangOwner);
        const dx = oPos.x - p.x, dy = (oPos.y + 1.2) - p.y, dz = oPos.z - p.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 1.35) {
          p.active = false;
          this.projectiles.splice(i, 1);
          continue;
        }
        p.vx += (dx / dist) * p.boomerangAccel * safeDt;
        p.vy += (dy / dist) * p.boomerangAccel * safeDt;
        p.vz += (dz / dist) * p.boomerangAccel * safeDt;
      }

      if (p.gravity !== 0) p.vy -= p.gravity * safeDt;
      if (p.drag > 0) {
        const dec = Math.exp(-p.drag * safeDt);
        p.vx *= dec; p.vy *= dec; p.vz *= dec;
      }

      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.z += p.vz * safeDt;

      const projHb = {
        id: p.id,
        attackId: p.attackId,
        ownerId: p.ownerId,
        team: p.team,
        shape: 'sphere',
        x: p.x, y: p.y, z: p.z,
        prevX: p.prevX, prevY: p.prevY, prevZ: p.prevZ,
        radius: p.radius,
        damage: p.damage,
        damageType: p.damageType,
        poiseDamage: p.poiseDamage,
        staminaDamage: p.staminaDamage,
        knockback: p.knockback,
        knockbackUp: p.knockbackUp,
        hitstopSec: p.hitstopSec,
        unblockable: p.unblockable,
        parryable: p.parryable,
        isShrapnel: p.isShrapnel,
        tags: p.tags,
        multiHitInterval: p._returning ? 0.35 : Infinity,
        hitTimestamps: p.hitTimestamps,
        evadedEntities: p.evadedEntities,
        grazedEntities: p.grazedEntities,
      };

      let impacted = false;
      for (let j = 0; j < entities.length; j++) {
        const ev = this._resolveHitboxVsEntity(projHb, entities[j]);
        if (ev && (ev.type === 'hit' || ev.type === 'blocked' || ev.type === 'guardBroken' || ev.type === 'parried')) {
          this._emit({
            type: 'projectileHit',
            projectileId: p.id,
            attackId: p.attackId,
            hitType: 'entity',
            pos: ev.hitPoint,
            normal: ev.hitNormal,
            targetId: ev.targetId,
          });
          if (p.onImpact) {
            try { p.onImpact(p, 'entity', ev.hitPoint, ev.hitNormal, entities[j]); } catch (_e) {}
          }
          if (!p.piercing) {
            impacted = true;
            break;
          }
        }
      }

      if (!impacted && p.destroyOnProp) {
        const broke = this.applyHitboxToProps(projHb);
        if (broke > 0) {
          this._emit({
            type: 'projectileHit',
            projectileId: p.id,
            attackId: p.attackId,
            hitType: 'prop',
            pos: { x: p.x, y: p.y, z: p.z },
            normal: { x: 0, y: 1, z: 0 },
          });
          if (p.onImpact) {
            try { p.onImpact(p, 'prop', { x: p.x, y: p.y, z: p.z }, { x: 0, y: 1, z: 0 }); } catch (_e) {}
          }
          if (!p.piercing) impacted = true;
        }
      }

      if (!impacted && p.destroyOnFloor && p.y <= p.radius * 0.5) {
        const impactPos = { x: p.x, y: 0, z: p.z };
        this._emit({
          type: 'projectileHit',
          projectileId: p.id,
          attackId: p.attackId,
          hitType: 'floor',
          pos: impactPos,
          normal: { x: 0, y: 1, z: 0 },
        });
        if (p.onImpact) {
          try { p.onImpact(p, 'floor', impactPos, { x: 0, y: 1, z: 0 }); } catch (_e) {}
        }
        impacted = true;
      }

      if (!impacted && p.destroyOnWall) {
        const dSq = p.x * p.x + p.z * p.z;
        const limit = this.arena.floorRadius - p.radius * 0.5;
        if (dSq >= limit * limit) {
          const d = Math.sqrt(dSq) || 1;
          const normal = { x: -p.x / d, y: 0, z: -p.z / d };
          const impactPos = { x: (p.x / d) * this.arena.floorRadius, y: p.y, z: (p.z / d) * this.arena.floorRadius };
          this._emit({
            type: 'projectileHit',
            projectileId: p.id,
            attackId: p.attackId,
            hitType: 'wall',
            pos: impactPos,
            normal,
          });
          if (p.onImpact) {
            try { p.onImpact(p, 'wall', impactPos, normal); } catch (_e) {}
          }
          impacted = true;
        }
      }

      if (impacted) {
        p.active = false;
        this.projectiles.splice(i, 1);
      }
    }

    // 7. Step pooled 3D rigid debris
    this.stepDebris(safeDt);

    return this.drainEvents();
  }
}

export function createPhysicsWorld(options = {}) {
  return new PhysicsWorld(options);
}

export default PhysicsWorld;
