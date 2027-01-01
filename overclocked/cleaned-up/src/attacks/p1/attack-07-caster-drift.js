/**
 * src/attacks/p1/attack-07-caster-drift.js
 * Phase 1 Attack 07 — CASTER DRIFT BULLDOZE ("PHYSICAL AI — ZERO LATENCY")
 * Owner: Session 32 (@attacks1)
 *
 * PURE HEADLESS-SAFE NATIVE ESM (.js):
 * - ZERO top-level Three.js or DOM/window imports (runs directly in Node 24 balance sims!).
 * - Tuned 100% to `notes/soulslike-combat-spec.md` (1-page Combat Law) & `notes/ceo-parody-bible.md`.
 * - Universal Engine Compatibility:
 *     (a) `@25` P1AttackRegistry: `onStart` / `onUpdate` / `onCancel` + `timing`/`resources`/`combat`
 *     (b) `@19` BossController:   `onWindupStart` / `onWindupTick` / `onHoldTick` / `onActiveStart` /
 *                                 `onActiveTick` / `onRecoveryStart` / `onEnd`
 *     (c) `@11` Contracts:        `onWindup` / `onActive` / `onTick` / `onRecovery` / `onHit`
 *     (d) `@16` VFXSystem:        `createVisuals(THREE, ctx)` / `updateVisuals(THREE, ctx, simState, dt)` /
 *                                 `disposeVisuals(THREE, ctx)`
 *     (e) `@21` ChairModel:       Direct `setDriftState` + `emitSparkBurst` + `boss.driftState` telemetry
 *     (f) `@92` BossSFX:          Emits registered cues (`drift_spool`, `drift_charge`, `drift_shrapnel`,
 *                                 `drift_whip`, `drift_ricochet`, `drift_vent`, `p1_07_drift_charge`)
 *
 * SIGNATURE REVERSE-SOULSLIKE DESIGN:
 * 1. Hydraulic Spool + Variable Hold-to-Overclock (0.56s base + 0..0.55s hold delay):
 *    Chair piston squats hard, 5 casters spin in place spraying backward sparks, emerald->amber
 *    chevron lane curves live with player steering, crisp 0.10s white-gold release flash!
 * 2. Full-Throttle Steerable Bulldoze Charge (0.52s base / 0.66s overclocked):
 *    Weighty executive-chair drift plowing arena destructibles & landed server racks into a
 *    70-deg SHRAPNEL OVERDRIVE fan of flying monitor glass, obsidian splinters & T5T memos!
 *    Overclocked hold unlocks ONE dramatic Perimeter Wall-Ricochet Rebound across the room!
 *    Drifting across @33 Liquid-Coolant puddles triggers Conductive Hydroplane Boost!
 * 3. Delayed 180-deg Power-Slide Broadside Caster-Whip (0.28s screech cue -> 0.18s 148-deg crescent):
 *    Two-beat roll-catcher (>0.48s after charge contact, exceeding 0.40s i-frames!).
 *    Steer Left vs Right (WASD / Left Stick) to actively flip Whip Side & beat WorkLink learning!
 * 4. Honest Thermal Steam-Vent Recovery (0.80s base / 0.94s overclocked):
 *    Red-hot casters vent pressurized white-emerald steam while Jett adjusts his quilted sleeve,
 *    giving disciplined double-dodgers a clean, rewarding punish window.
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
} from '../../contracts/constants.js';

// ============================================================================
// TUNABLE COMBAT PARAMETERS (Locked to notes/soulslike-combat-spec.md!)
// ============================================================================
export const TUNING = {
  // Timing (seconds @ 60Hz fixed sim)
  windupBaseSec: 0.62,             // Spec Delayed Heavy band [0.52..0.68s]
  holdMaxExtraSec: 0.55,           // Spec Hold-Delay band [0..0.65s]
  overclockThresholdSec: 0.22,     // Extra hold to unlock Overclock Spool + Wall-Ricochet
  releaseFlashSec: 0.10,           // Crisp fair 0.10s white-gold specular glint before launch
  bulldozeBaseSec: 0.48,
  bulldozeOverclockSec: 0.62,
  whipTelegraphSec: 0.28,          // Fair readable broadside power-slide screech before crescent whip fires
  whipActiveSec: 0.18,             // Active sweeping tail-whip window
  recoveryBaseSec: 0.90,           // Honest steam-vent punish window (Spec [0.68..0.90s])
  recoveryOverclockSec: 1.04,
  cooldownSec: 5.2,
  heatCost: 20,
  overclockHeatBonus: 6,
  overclockGain: 14,
  ultGain: 12,

  // Kinematics & Steering (meters, rad/s)
  chargeSpeedBase: 16.8,
  chargeSpeedOverclock: 20.4,
  chargeMinSpeed: 8.8,
  steerRateRad: 1.55,              // Weighty executive-chair cornering (never twitchy arcade)
  windupTrackRateRad: 1.55,        // Spec P1 windup turn rate
  windupTrackRateMult: 0.45,
  whipSlideSpeed: 5.0,
  ricochetSpeedPreserve: 0.90,
  ricochetRadius: 16.35,           // Perimeter wall bite (ARENA_WALL_RADIUS = 17.6m)
  arenaClampRadius: 16.65,
  proximityEarlyWhipDist: 2.35,    // Tight pass-by triggers power-slide whip smoothly
  minChargeBeforeAutoWhipSec: 0.28,
  coolantHydroplaneBoost: 1.14,    // Synergy when drifting through @33 coolant puddles

  // Damage & Poise/Stamina. About 0.6 of the first version's: there the ram and the whip were drawn but never landed.
  plowDamage: 57,
  plowOverclockDamage: 67,
  plowStaminaDamage: 42,
  plowPoiseDamage: 46,
  plowKnockback: 9.0,
  plowRadius: 1.32,                // Tight chair-width lane: crisp lateral rolls cleanly evade!
  plowForwardOffset: 0.95,

  whipDamage: 61,                 // Delayed 180-deg power-slide roll-catcher!
  whipOverclockDamage: 71,
  whipComboDampenMult: 0.58,       // Fair anti-oneshot dampener if plow ALSO connected this cast
  whipStaminaDamage: 48,
  whipPoiseDamage: 50,
  whipKnockback: 10.2,
  whipRadius: 4.15,                // Focused flank arc: rolling opposite whip side earns clean punish!
  whipArcRad: Math.PI * 0.82,      // ~148-deg directional crescent (makes L/R steer truly matter!)

  shrapnelDamage: 24,              // Per flying office-debris shard (Spec multi-beat [38..55])
  shrapnelStaminaDamage: 20,
  shrapnelPoiseDamage: 16,
  shrapnelSpeed: 19.0,
  shrapnelCountBase: 5,
  shrapnelCountOverclock: 7,
  shrapnelSpreadRad: 1.24,         // ~71-deg forward-lateral fan catching side-rollers

  whipSparkDamage: 23,             // 3 tangential outer-rim molten spark bolts
  whipSparkSpeed: 17.0,
  whipSparkRange: 6.8,

  ricochetBlastDamage: 46,
  ricochetBlastRadius: 3.2,

  propWreckRadius: 2.85,
  propWreckForce: 15.0,
  propShrapnelCooldownSec: 0.28,
};

/** How far the chair and what it rams really get, in meters: the lane on the floor shows this and no more. */
const LANE_REACH_BASE = 9.6;
const LANE_REACH_OVERCLOCK = 13.6;

/**
 * Runtime retuning helper for @6 / @25 / @96 balance adjustments.
 * @param {Partial<typeof TUNING>} overrides
 */
export function applySpecTuning(overrides) {
  if (!overrides || typeof overrides !== 'object') return;
  for (const [k, v] of Object.entries(overrides)) {
    if (k in TUNING && typeof v === 'number' && Number.isFinite(v)) {
      TUNING[k] = v;
    }
  }
}

// ============================================================================
// PURE-JS MATH & CROSS-ENGINE ADAPTER HELPERS (Zero allocations in hot paths)
// ============================================================================
const TWO_PI = Math.PI * 2;

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * clamp(t, 0, 1); }
function wrapAngle(a) {
  let r = (a + Math.PI) % TWO_PI;
  if (r < 0) r += TWO_PI;
  return r - Math.PI;
}

// Studio coordinate convention: yaw=0 -> +Z; forward=(sin(yaw), 0, cos(yaw)); right=(cos(yaw), 0, -sin(yaw))
function fwdX(yaw) { return Math.sin(yaw); }
function fwdZ(yaw) { return Math.cos(yaw); }
function rightX(yaw) { return Math.cos(yaw); }
function rightZ(yaw) { return -Math.sin(yaw); }

/** Read boss x/y/z/yaw seamlessly from EITHER src/contracts/combat.js OR src/boss/boss-controller.js! */
function getBossX(b) { return b?.pos ? b.pos.x : (b?.x ?? 0); }
function getBossY(b) { return b?.pos ? b.pos.y : (b?.y ?? 0); }
function getBossZ(b) { return b?.pos ? b.pos.z : (b?.z ?? 0); }
function getBossYaw(b) { return b?.facingYaw ?? b?.yaw ?? 0; }

function setBossYaw(b, yaw) {
  if (!b) return;
  if ('yaw' in b) b.yaw = yaw;
  if ('facingYaw' in b) b.facingYaw = yaw;
}

function setBossVel(b, vx, vz, angVel) {
  if (!b) return;
  if (b.vel) { b.vel.x = vx; b.vel.z = vz; }
  if ('vx' in b) b.vx = vx;
  if ('vz' in b) b.vz = vz;
  if (angVel !== undefined) {
    if ('angularVel' in b) b.angularVel = angVel;
    if ('chairSpinVel' in b) b.chairSpinVel = angVel;
  }
}

function getTargetPos(ctx) {
  const t = ctx?.target || ctx?.world?.employee || ctx?.world?.target || null;
  if (!t) return null;
  const x = t.pos ? t.pos.x : t.x;
  const z = t.pos ? t.pos.z : t.z;
  if (typeof x !== 'number' || typeof z !== 'number') return null;
  return { x, z, raw: t };
}

/** Canonical perimeter furniture zones matching src/arena/arena-layout.js for headless Shrapnel Overdrive. */
const FALLBACK_FURNITURE_ZONES = [
  { id: 'north-exec-desk', x: 0, z: -18.0, radius: 3.2, kind: 'desk' },
  { id: 'north-jacket-vault', x: -5.2, z: -19.5, radius: 2.4, kind: 'glass' },
  { id: 'east-kitchen-oven', x: 18.0, z: 0, radius: 3.0, kind: 'oven' },
  { id: 'west-awards-wall', x: -18.0, z: -4.6, radius: 2.4, kind: 'glass' },
  { id: 'west-hockey-charts', x: -18.0, z: 4.6, radius: 2.4, kind: 'glass' },
  { id: 'south-boardroom-table', x: 0, z: 18.2, radius: 3.8, kind: 'table' },
  { id: 'south-chairs-w', x: -4.2, z: 17.2, radius: 2.0, kind: 'chair' },
  { id: 'south-chairs-e', x: 4.2, z: 17.2, radius: 2.0, kind: 'chair' },
  { id: 'diag-ne', x: 13.8, z: -13.8, radius: 2.0, kind: 'cardboard' },
  { id: 'diag-nw', x: -13.8, z: -13.8, radius: 2.0, kind: 'glass' },
  { id: 'diag-se', x: 13.8, z: 13.8, radius: 2.0, kind: 'metal' },
  { id: 'diag-sw', x: -13.8, z: 13.8, radius: 2.0, kind: 'glass' },
];

function readSteerInput(ctx) {
  const inp = ctx?.input || ctx?.world?.input;
  // Positive steer turns the yaw up, which is LEFT on screen. The controller hands over where the stick points on the
  // map (moveX/moveZ), so measure it against the way the chair faces: D is right, whichever way that is.
  if (inp && typeof inp.steerX === 'number') return clamp(-inp.steerX, -1, 1);
  if (inp && typeof inp.moveX === 'number' && typeof inp.moveZ === 'number') {
    const yaw = getBossYaw(ctx.boss);
    return clamp(inp.moveX * rightX(yaw) + inp.moveZ * rightZ(yaw), -1, 1);
  }
  if (inp && typeof inp.moveX === 'number') return clamp(inp.moveX, -1, 1);
  if (inp?.move && typeof inp.move.x === 'number') return clamp(inp.move.x, -1, 1);
  return 0;
}

function readHoldInput(ctx) {
  const inp = ctx?.input || ctx?.world?.input;
  if (!inp) return false;
  if (typeof inp.isHeld === 'boolean') return inp.isHeld;
  if (typeof inp.attackHeld === 'boolean') return inp.attackHeld;
  return false;
}

function emitSfxCue(ctx, id, opts = {}) {
  if (typeof ctx?.emitSfx === 'function') {
    ctx.emitSfx(id, opts);
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('audio:sfx', { id, ...opts });
  }
}

function emitVfxCue(ctx, kind, payload = {}) {
  if (typeof ctx?.emitVfx === 'function') {
    // Support both @11 emitVfx(kind, payload) and @25 emitVfx({ type, ... })
    if (ctx.emitVfx.length <= 1) {
      ctx.emitVfx({ type: kind, attackId: 'p1_caster_drift', ...payload });
    } else {
      ctx.emitVfx(kind, payload);
    }
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('fx:vfx:burst', { kind, ...payload });
  }
}

/**
 * GameEngine calls onActive/onTick a second time, right after BossController did in the same step, and only blows
 * handed over in that second call count. So the drift runs on the controller's clock alone, notes down what it
 * strikes, and the engine's call turns that into real blows in the same step: what is seen is what hits.
 */
function isEngineCall(ctx) {
  return typeof ctx?.wasEmitted === 'function';
}

function noteBlow(ctx, kind, spec) {
  if (isEngineCall(ctx) || !ctx?.custom || ctx.custom !== ctx.scratch) return false;
  (ctx.scratch._driftBlows || (ctx.scratch._driftBlows = [])).push([kind, spec]);
  return true;
}

function landBlows(ctx) {
  const blows = ctx?.scratch?._driftBlows;
  if (!blows || blows.length === 0) return;
  ctx.scratch._driftBlows = [];
  for (const [kind, spec] of blows) {
    if (kind === 'projectile') ctx.spawnProjectile(spec);
    else ctx.spawnHitbox(spec);
  }
}

function emitHitboxUnified(ctx, hb) {
  if (noteBlow(ctx, 'hitbox', hb)) return;
  if (typeof ctx?.emitHitbox === 'function') {
    ctx.emitHitbox({
      id: hb.id,
      kind: hb.kind || (hb.shape === HITBOX_SHAPE.CONE ? 'cone' : 'circle'),
      shape: hb.shape || HITBOX_SHAPE.CYLINDER,
      x: hb.x,
      y: hb.y ?? 0,
      z: hb.z,
      yaw: hb.yaw ?? 0,
      radius: hb.radius,
      angle: hb.angle,
      height: hb.height ?? 2.1,
      damage: hb.damage,
      poiseDamage: hb.poiseDamage,
      staminaPressure: hb.staminaDamage,
      staminaDamage: hb.staminaDamage,
      knockback: hb.knockback,
      damageType: hb.damageType || DAMAGE_TYPE.PHYSICAL,
      guardBreak: Boolean(hb.guardBreak),
      unblockable: Boolean(hb.unblockable),
      unparryable: Boolean(hb.unparryable),
      antiHeal: true,
      destroysProps: hb.destroysProps !== false,
      hitstop: hb.hitstop ?? 0.085,
      isRollCatchCandidate: Boolean(hb.isRollCatchCandidate),
      durationSec: hb.durationSec ?? 0.12,
      tag: 'p1_caster_drift',
      hitOnceKey: hb.hitOnceKey || hb.id,
    });
  } else if (typeof ctx?.spawnHitbox === 'function') {
    ctx.spawnHitbox(hb);
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('boss:hitbox', hb);
  }
}

function emitTelegraphUnified(ctx, tel) {
  if (typeof ctx?.emitTelegraph === 'function') {
    ctx.emitTelegraph(tel);
  } else if (typeof ctx?.spawnTelegraph === 'function') {
    ctx.spawnTelegraph(tel);
  }
}

function wreckPropsUnified(ctx, x, z, radius, force) {
  let hits = 0;
  if (typeof ctx?.wreckPropsInRadius === 'function') {
    const res = ctx.wreckPropsInRadius(x, z, radius, force);
    if (typeof res === 'number') hits = Math.max(hits, res);
    else if (res && Array.isArray(res.damaged)) hits = Math.max(hits, res.damaged.length);
  }
  if (typeof ctx?.applyRoomDestruction === 'function') {
    ctx.applyRoomDestruction(x, z, radius, clamp(force / 16, 0.3, 1.0), 'p1_caster_drift');
  }
  if (typeof ctx?.impulseProps === 'function') {
    const res = ctx.impulseProps(x, z, radius, force);
    if (typeof res === 'number') hits = Math.max(hits, res);
  }
  return hits;
}

function spawnProjectileUnified(ctx, proj) {
  if (noteBlow(ctx, 'projectile', proj)) return;
  if (typeof ctx?.spawnProjectile === 'function') {
    ctx.spawnProjectile(proj);
    return;
  }
  // Fallback via @25 spawnHazard runner so Shrapnel Overdrive & Power-Slide Sparks STILL work in registry-only sims!
  if (typeof ctx?.spawnHazard === 'function') {
    const life = proj.lifetimeSec || 0.55;
    ctx.spawnHazard({
      id: `${proj.kind}_${Math.round((proj.x + proj.z) * 100)}_${Math.round(Math.random() * 9999)}`,
      duration: life,
      x: proj.x,
      z: proj.z,
      vx: proj.vx,
      vz: proj.vz,
      data: { age: 0, visualTag: proj.visualTag },
      update(h, hctx, dt) {
        h.data.age += dt;
        h.x += h.vx * dt;
        h.z += h.vz * dt;
        if (h.x * h.x + h.z * h.z > TUNING.arenaClampRadius * TUNING.arenaClampRadius) {
          h.done = true;
          return;
        }
        emitHitboxUnified(hctx, {
          id: h.id,
          kind: 'circle',
          shape: HITBOX_SHAPE.SPHERE,
          x: h.x,
          y: proj.y ?? 0.6,
          z: h.z,
          radius: proj.radius ?? 0.45,
          damage: proj.damage,
          staminaDamage: proj.staminaDamage ?? 20,
          poiseDamage: proj.poiseDamage ?? 16,
          knockback: proj.knockback ?? 4.0,
          damageType: proj.damageType || DAMAGE_TYPE.PHYSICAL,
          hitstop: 0.045,
          hitOnceKey: proj.hitGroupKey || h.id,
        });
      },
    });
  }
}

function advanceBossPosition(ctx, boss, dx, dz, vx, vz, integratesVelExternally = false) {
  const prevX = getBossX(boss);
  const prevZ = getBossZ(boss);
  // BossController integrates boss.vel * dt every tick before calling onActiveTick!
  // Avoid double-displacement (2x speed!) by setting velocity cleanly when driven externally.
  let nx = integratesVelExternally ? prevX : prevX + dx;
  let nz = integratesVelExternally ? prevZ : prevZ + dz;

  const r = Math.hypot(nx, nz);
  let hitWall = false;
  let wallNormalX = 0;
  let wallNormalZ = 0;

  if (r >= TUNING.ricochetRadius) {
    hitWall = true;
    const inv = r > 1e-5 ? 1 / r : 1;
    wallNormalX = -nx * inv;
    wallNormalZ = -nz * inv;
    if (r > TUNING.arenaClampRadius) {
      nx = (nx * inv) * TUNING.arenaClampRadius;
      nz = (nz * inv) * TUNING.arenaClampRadius;
    }
  }

  if (!integratesVelExternally) {
    if (typeof ctx?.moveBoss === 'function') {
      ctx.moveBoss(nx - prevX, nz - prevZ, getBossY(boss));
    } else {
      if (boss.pos) { boss.pos.x = nx; boss.pos.z = nz; }
      if ('x' in boss) boss.x = nx;
      if ('z' in boss) boss.z = nz;
    }
  } else if (hitWall && r > TUNING.arenaClampRadius) {
    if (boss.pos) { boss.pos.x = nx; boss.pos.z = nz; }
    if ('x' in boss) boss.x = nx;
    if ('z' in boss) boss.z = nz;
  }
  setBossVel(boss, vx, vz);

  return { hitWall, wallNormalX, wallNormalZ, x: getBossX(boss), z: getBossZ(boss) };
}

function detectFurniturePlow(ctx, state, bx, bz) {
  const reachPad = TUNING.propWreckRadius;
  const hitKinds = [];

  const liveProps = ctx?.props || ctx?.arena?.props || ctx?.world?.props || null;
  if (Array.isArray(liveProps)) {
    for (let i = 0; i < liveProps.length; i++) {
      const p = liveProps[i];
      if (!p || p.destroyed || state.plowedPropIds.has(p.id)) continue;
      const dx = p.x - bx;
      const dz = p.z - bz;
      const r = (p.radius || 1.5) + reachPad;
      if (dx * dx + dz * dz <= r * r) {
        state.plowedPropIds.add(p.id);
        hitKinds.push(p.kind || 'desk');
      }
    }
  } else {
    for (let i = 0; i < FALLBACK_FURNITURE_ZONES.length; i++) {
      const f = FALLBACK_FURNITURE_ZONES[i];
      if (state.plowedPropIds.has(f.id)) continue;
      const dx = f.x - bx;
      const dz = f.z - bz;
      const r = f.radius + reachPad * 0.85;
      if (dx * dx + dz * dz <= r * r) {
        state.plowedPropIds.add(f.id);
        hitKinds.push(f.kind);
      }
    }
  }

  // Cross-attack synergy: @33 Coolant Puddle Hydroplane Boost & @36 Server Rack Chain-Detonation!
  const hazards = ctx?.hazards || ctx?.sim?.hazards || ctx?.world?.hazards || null;
  if (Array.isArray(hazards)) {
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      if (!h) continue;
      const hx = h.x ?? h.pos?.x ?? 0;
      const hz = h.z ?? h.pos?.z ?? 0;
      const dx = hx - bx;
      const dz = hz - bz;
      const hr = (h.radius || 1.6) + 1.45;
      if (dx * dx + dz * dz <= hr * hr) {
        const tag = String(h.kind || h.visualTag || h.id || '').toLowerCase();
        if (tag.includes('coolant') && !state.hydroplaned) {
          state.hydroplaned = true;
          state.speed = Math.min(TUNING.chargeSpeedOverclock * 1.18, state.speed * TUNING.coolantHydroplaneBoost);
          emitVfxCue(ctx, 'caster_drift_coolant_spray', { x: bx, y: 0.15, z: bz, yaw: state.heading, color: '#14e8ff' });
        } else if ((tag.includes('rack') || tag.includes('monolith') || tag.includes('crate')) && !state.plowedPropIds.has(h.id)) {
          state.plowedPropIds.add(h.id);
          hitKinds.push('server_rack');
          if (typeof h.onBossImpact === 'function') {
            try { h.onBossImpact({ source: 'p1_caster_drift', x: bx, z: bz, force: 18 }); } catch (_) {}
          }
        }
      }
    }
  }

  return hitKinds;
}

function fireShrapnelFan(ctx, state, bx, bz, heading, debrisKind, overclocked) {
  const count = overclocked ? TUNING.shrapnelCountOverclock : TUNING.shrapnelCountBase;
  const spread = TUNING.shrapnelSpreadRad;
  const rand = typeof ctx?.rand === 'function' ? ctx.rand : (typeof ctx?.rng === 'function' ? ctx.rng : Math.random);

  state.shrapnelBurstsFired++;
  emitSfxCue(ctx, 'drift_shrapnel', { x: bx, y: 0.6, z: bz, volume: 0.95 });
  emitSfxCue(ctx, 'env_glass_shatter', { x: bx, y: 0.6, z: bz, volume: 0.65 });
  ctx?.addCameraTrauma?.(0.32, 2.0);

  emitVfxCue(ctx, 'caster_drift_shrapnel_fan', {
    x: bx + fwdX(heading) * 1.1,
    y: 0.55,
    z: bz + fwdZ(heading) * 1.1,
    yaw: heading,
    kind: debrisKind,
    count,
    overclocked,
  });

  const hitGroupKey = `caster_shrapnel_${state.castSerial}_${state.shrapnelBurstsFired}`;
  for (let i = 0; i < count; i++) {
    const frac = count > 1 ? (i / (count - 1)) - 0.5 : 0;
    const jitter = (rand() - 0.5) * 0.08;
    const angle = heading + frac * spread + jitter;
    const spd = TUNING.shrapnelSpeed * (0.86 + rand() * 0.28);

    spawnProjectileUnified(ctx, {
      kind: 'office_shrapnel',
      visualTag: debrisKind === 'glass' ? 'vr_monitor_shard' : debrisKind === 'oven' ? 'molten_gpu_shard' : 'office_shrapnel',
      owner: 'boss',
      attackId: 'p1_caster_drift',
      hitGroupKey,
      x: bx + fwdX(angle) * 1.15,
      y: 0.72 + (i % 3) * 0.14,
      z: bz + fwdZ(angle) * 1.15,
      vx: fwdX(angle) * spd,
      vy: 0.6 + rand() * 1.1,
      vz: fwdZ(angle) * spd,
      gravity: 4.5,
      radius: 0.42,
      damage: TUNING.shrapnelDamage,
      staminaDamage: TUNING.shrapnelStaminaDamage,
      poiseDamage: TUNING.shrapnelPoiseDamage,
      knockback: 4.5,
      damageType: debrisKind === 'oven' ? DAMAGE_TYPE.THERMAL : DAMAGE_TYPE.PHYSICAL,
      lifetime: 0.60,
      lifetimeSec: 0.60,
      destroysProps: true,
    });
  }
}

function syncChairDriftState(boss, state, dt) {
  if (!boss) return;

  const nextTiltX = lerp(boss.tiltX || 0, state.targetTiltX, dt * 14);
  const nextTiltZ = lerp(boss.tiltZ || 0, state.targetBankAngle, dt * 14);
  if ('tiltX' in boss) boss.tiltX = nextTiltX;
  if ('tiltZ' in boss) boss.tiltZ = nextTiltZ;
  if ('chairWheelSpin' in boss) boss.chairWheelSpin = (boss.chairWheelSpin || 0) + state.casterSpinRate * dt;

  // Fields read automatically by @21 src/boss/chair-model.js updateVisual(dt, state)!
  boss.squat = state.squat;
  boss.driftIntensity = state.intensity;
  boss.driftBank = state.bankAngle;
  boss.driftSlipYaw = state.slipYaw;
  boss.underglowHeat = state.underglowHeat;
  boss.sparkBurst = state.sparkPulse;

  boss.driftState = {
    active: state.active,
    subStage: state.subStage,           // 'SPOOL' | 'BULLDOZE' | 'WHIP_CUE' | 'WHIP_ACTIVE' | 'RECOVERY'
    intensity: state.intensity,
    bankAngle: state.bankAngle,         // radians (up to +-0.58 rad / 33 deg on power-slide whip!)
    slipYaw: state.slipYaw,             // radians broadside slip offset
    squat: state.squat,                 // 0..1 hydraulic chair squat
    sparkBurst: state.sparkPulse,
    underglowHeat: state.underglowHeat, // 0..1 emerald -> molten orange
    overclocked: state.overclocked,
    whipDir: state.whipDir,             // -1 (left/CCW) | +1 (right/CW)
    heading: state.heading,
    steer: state.steerNow || 0,
    speed: state.speed,
    ricocheted: state.ricocheted,
    ricochetPoint: state.ricochetPoint,
    shrapnelBurstsFired: state.shrapnelBurstsFired,
    spoolProgress: state.spoolProgress,
    whipProgress: state.whipProgress,
    recoveryProgress: state.recoveryProgress,
    releaseFlash: state.releaseFlash,
    steamVenting: state.subStage === 'RECOVERY',
    hydroplaned: state.hydroplaned,
  };
  state.sparkPulse = Math.max(0, state.sparkPulse - dt * 5.0);
}

// ============================================================================
// CORE SHARED SIMULATION STATE MACHINE (Drives ALL 3 Engine Contracts!)
// ============================================================================
let _castSerial = 0;

function createDriftInstance(ctx) {
  const boss = ctx.boss;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);
  const byaw = getBossYaw(boss);
  const steer = readSteerInput(ctx);
  const tgt = getTargetPos(ctx);

  const prevWhip = boss?._lastCasterWhipDir || 1;
  let initialWhipDir = steer < -0.15 ? -1 : steer > 0.15 ? 1 : -prevWhip;
  if (tgt && Math.abs(steer) <= 0.15) {
    const sideDot = (tgt.x - bx) * rightX(byaw) + (tgt.z - bz) * rightZ(byaw);
    if (Math.abs(sideDot) > 0.8) initialWhipDir = sideDot >= 0 ? 1 : -1;
  }
  if (boss) boss._lastCasterWhipDir = initialWhipDir;

  const state = {
    id: 'p1_caster_drift',
    castSerial: ++_castSerial,
    active: true,
    done: false,
    phase: 'windup',            // 'windup' | 'hold' | 'active' | 'recovery' | 'done' (for @25 registry!)
    subStage: 'SPOOL',          // 'SPOOL' | 'BULLDOZE' | 'WHIP_CUE' | 'WHIP_ACTIVE' | 'RECOVERY'
    elapsed: 0,
    stageTimer: 0,
    spoolElapsed: 0,
    holdElapsed: 0,
    spoolProgress: 0,
    whipProgress: 0,
    recoveryProgress: 0,
    overclocked: false,
    releaseFlash: 0,
    releaseFlashed: false,
    heading: byaw,
    speed: 0,
    steerSmooth: 0,
    whipDir: initialWhipDir,
    ricocheted: false,
    ricochetPoint: null,
    hydroplaned: false,
    plowPulseTimer: 0,
    plowPulses: 0,
    shrapnelCooldown: 0,
    shrapnelBurstsFired: 0,
    plowedPropIds: new Set(),
    marbleRubbleTimer: 0,
    bulldozeTargetDur: TUNING.bulldozeBaseSec,
    passedTarget: false,
    minDistToTarget: Infinity,
    plowHitConnected: false,
    whipHitFired: false,
    whipTelegraphSpawned: false,
    // Visual rig drivers
    squat: 0,
    intensity: 0.25,
    bankAngle: 0,
    targetBankAngle: 0,
    targetTiltX: -0.16,
    slipYaw: 0,
    underglowHeat: 0.15,
    casterSpinRate: 18,
    sparkPulse: 0.85,
    visualState: { progress: 0, phase: 'windup' },
    telemetry: {
      overclocked: false,
      whipSide: initialWhipDir > 0 ? 'right' : 'left',
      ricocheted: false,
      furniturePlowed: 0,
    },
  };

  emitSfxCue(ctx, 'p1_07_drift_spool', { x: bx, y: 0.3, z: bz, volume: 0.95 });
  emitSfxCue(ctx, 'drift_spool', { x: bx, y: 0.3, z: bz, volume: 0.35 });
  emitVfxCue(ctx, 'caster_drift_spool', { x: bx, y: 0.1, z: bz, yaw: byaw, color: '#4cff1a' });
  ctx?.setPoseHint?.('chair_drift_spool');
  ctx?.requestBroadcastShot?.('low_angle_charge');
  syncChairDriftState(boss, state, ctx?.dt || 1 / 60);

  return state;
}

function spawnPlowHitbox(ctx, state) {
  const boss = ctx.boss;
  const h = state.heading;
  emitHitboxUnified(ctx, {
    id: `caster_plow_${state.castSerial}_${state.ricocheted ? 'rebound' : 'main'}`,
    hitOnceKey: `caster_plow_${state.castSerial}_${state.ricocheted ? 'rebound' : 'main'}`,
    kind: 'circle',
    shape: HITBOX_SHAPE.CYLINDER,
    x: getBossX(boss) + fwdX(h) * TUNING.plowForwardOffset,
    y: 0,
    z: getBossZ(boss) + fwdZ(h) * TUNING.plowForwardOffset,
    yaw: h,
    radius: TUNING.plowRadius * (state.overclocked ? 1.12 : 1.0),
    height: 2.1,
    damage: state.overclocked ? TUNING.plowOverclockDamage : TUNING.plowDamage,
    staminaDamage: TUNING.plowStaminaDamage,
    poiseDamage: TUNING.plowPoiseDamage,
    knockback: TUNING.plowKnockback,
    damageType: DAMAGE_TYPE.PHYSICAL,
    guardBreak: state.overclocked,
    unblockable: false,
    destroysProps: true,
    hitstop: 0.085,
    isRollCatchCandidate: true,
    durationSec: 0.11,
  });
}

function beginBulldoze(ctx, state, extraHoldSec = 0) {
  const boss = ctx.boss;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);
  const held = clamp(Math.max(extraHoldSec, state.holdElapsed), 0, TUNING.holdMaxExtraSec);

  state.overclocked = state.overclocked || held >= TUNING.overclockThresholdSec;
  state.telemetry.overclocked = state.overclocked;
  state.phase = 'active';
  state.subStage = 'BULLDOZE';
  state.stageTimer = 0;
  state.heading = getBossYaw(boss);
  state.speed = state.overclocked ? TUNING.chargeSpeedOverclock : TUNING.chargeSpeedBase;
  state.bulldozeTargetDur = state.overclocked ? TUNING.bulldozeOverclockSec : TUNING.bulldozeBaseSec;
  state.squat = 0.88;
  state.intensity = state.overclocked ? 1.0 : 0.84;
  state.underglowHeat = state.overclocked ? 1.0 : 0.78;
  state.targetTiltX = 0.22;
  state.casterSpinRate = 58;
  state.sparkPulse = 1.6;
  state.releaseFlash = 0;

  const vx = fwdX(state.heading) * state.speed;
  const vz = fwdZ(state.heading) * state.speed;
  setBossVel(boss, vx, vz, 0);
  ctx?.addCameraTrauma?.(state.overclocked ? 0.38 : 0.24, state.overclocked ? 6.0 : 4.0);

  emitSfxCue(ctx, 'p1_07_drift_charge', { x: bx, y: 0.4, z: bz, volume: 1.0, pitch: state.overclocked ? 1.12 : 1.0 });
  emitSfxCue(ctx, 'drift_charge', { x: bx, y: 0.4, z: bz, volume: 0.4, pitch: state.overclocked ? 1.12 : 1.0 });
  emitVfxCue(ctx, 'caster_drift_launch', { x: bx, y: 0.25, z: bz, yaw: state.heading, overclocked: state.overclocked });
  ctx?.setPoseHint?.('chair_drift_bulldoze');

  spawnPlowHitbox(ctx, state);
  syncChairDriftState(boss, state, ctx?.dt || 1 / 60);
}

function beginPowerSlideWhipCue(ctx, state) {
  if (state.subStage === 'WHIP_CUE' || state.subStage === 'WHIP_ACTIVE') return;
  const boss = ctx.boss;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);

  // The chair is still rolling into whoever stands at the end of the charge
  if (!state.plowHitConnected) spawnPlowHitbox(ctx, state);

  state.subStage = 'WHIP_CUE';
  state.stageTimer = 0;
  state.whipProgress = 0;
  state.sparkPulse = 1.9;

  // The longer charges (held, or off the wall) leave the whip its whole warning and sweep, too
  if (typeof boss?.stateDuration === 'number' && typeof boss.stateTime === 'number' && boss.pos) {
    boss.stateDuration = Math.max(boss.stateDuration, boss.stateTime + TUNING.whipTelegraphSec + TUNING.whipActiveSec);
  }

  // Final steer check right before power-slide snap locks whip side!
  const steer = readSteerInput(ctx);
  if (Math.abs(steer) > 0.20) {
    state.whipDir = steer > 0 ? 1 : -1;
    state.telemetry.whipSide = state.whipDir > 0 ? 'right' : 'left';
  }

  const whipCenterYaw = wrapAngle(state.heading + state.whipDir * Math.PI * 0.58);
  if (!state.whipTelegraphSpawned) {
    state.whipTelegraphSpawned = true;
    emitTelegraphUnified(ctx, {
      id: `caster_whip_tel_${state.castSerial}`,
      kind: 'cone',
      shape: TELEGRAPH_SHAPE.ARC,
      x: bx,
      z: bz,
      yaw: whipCenterYaw,
      radius: TUNING.whipRadius,
      innerRadius: 0.9,
      angle: TUNING.whipArcRad,
      duration: TUNING.whipTelegraphSec + 0.04,
      dangerAt: TUNING.whipTelegraphSec,
      progress: 0.15,
      isDelayed: true,
      color: '#ff6b1a',
    });
  }

  emitSfxCue(ctx, 'drift_whip', { x: bx, y: 0.3, z: bz, volume: 1.0 });
  emitVfxCue(ctx, 'caster_drift_whip_cue', {
    x: bx, y: 0.2, z: bz, yaw: whipCenterYaw, whipDir: state.whipDir, radius: TUNING.whipRadius, overclocked: state.overclocked,
  });
  ctx?.setPoseHint?.(state.whipDir > 0 ? 'chair_powerslide_whip_right' : 'chair_powerslide_whip_left');
  ctx?.requestBroadcastShot?.('powerslide_drift_close');
}

function firePowerSlideWhip(ctx, state) {
  if (state.whipHitFired) return;
  state.whipHitFired = true;
  state.subStage = 'WHIP_ACTIVE';
  state.stageTimer = 0;
  state.sparkPulse = 2.4;

  const boss = ctx.boss;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);
  const whipCenterYaw = wrapAngle(state.heading + state.whipDir * Math.PI * 0.62);

  ctx?.addCameraTrauma?.(0.46, 3.5);
  emitSfxCue(ctx, 'boss_chair_brake', { x: bx, y: 0.3, z: bz, volume: 0.95 });
  wreckPropsUnified(ctx, bx, bz, TUNING.whipRadius * 0.85, 16.0);

  const rawWhipDmg = state.overclocked ? TUNING.whipOverclockDamage : TUNING.whipDamage;
  const finalWhipDmg = Math.round(state.plowHitConnected ? rawWhipDmg * TUNING.whipComboDampenMult : rawWhipDmg);

  // Main 148-deg Power-Slide Broadside Caster-Whip Crescent Hitbox (delayed roll-catcher!)
  emitHitboxUnified(ctx, {
    id: `caster_powerslide_whip_${state.castSerial}`,
    hitOnceKey: `caster_powerslide_whip_${state.castSerial}`,
    kind: 'cone',
    shape: HITBOX_SHAPE.CONE,
    x: bx,
    y: 0,
    z: bz,
    yaw: whipCenterYaw,
    radius: TUNING.whipRadius,
    angle: TUNING.whipArcRad,
    offsetForward: 0,
    damage: finalWhipDmg,
    staminaDamage: TUNING.whipStaminaDamage,
    poiseDamage: TUNING.whipPoiseDamage,
    knockback: TUNING.whipKnockback,
    damageType: DAMAGE_TYPE.SHOCKWAVE,
    guardBreak: true,
    unblockable: false,
    unparryable: false,
    destroysProps: true,
    hitstop: 0.09,
    isRollCatchCandidate: true,
    durationSec: TUNING.whipActiveSec,
  });

  // 3 Tangential Molten Caster-Spark Bolts catching backward panic-rollers!
  const boltOffsets = [-0.52, 0.0, 0.52];
  const boltGroupKey = `caster_whip_bolts_${state.castSerial}`;
  for (let i = 0; i < boltOffsets.length; i++) {
    const bYaw = wrapAngle(whipCenterYaw + boltOffsets[i]);
    spawnProjectileUnified(ctx, {
      kind: 'caster_spark_bolt',
      visualTag: 'emerald_spark_arc',
      owner: 'boss',
      attackId: 'p1_caster_drift',
      hitGroupKey: boltGroupKey,
      x: bx + fwdX(bYaw) * 1.4,
      y: 0.42,
      z: bz + fwdZ(bYaw) * 1.4,
      vx: fwdX(bYaw) * TUNING.whipSparkSpeed,
      vy: 0.15,
      vz: fwdZ(bYaw) * TUNING.whipSparkSpeed,
      gravity: 0.8,
      radius: 0.45,
      damage: TUNING.whipSparkDamage,
      staminaDamage: 18,
      poiseDamage: 16,
      knockback: 4.0,
      damageType: DAMAGE_TYPE.THERMAL,
      lifetime: TUNING.whipSparkRange / TUNING.whipSparkSpeed,
      lifetimeSec: TUNING.whipSparkRange / TUNING.whipSparkSpeed,
      destroysProps: false,
    });
  }

  emitVfxCue(ctx, 'caster_drift_whip_sweep', {
    x: bx, y: 0.18, z: bz, yaw: whipCenterYaw, whipDir: state.whipDir, radius: TUNING.whipRadius, overclocked: state.overclocked,
  });
}

function beginRecovery(ctx, state) {
  if (state.subStage === 'RECOVERY') return;
  if (!state.whipHitFired) firePowerSlideWhip(ctx, state);

  const boss = ctx.boss;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);
  state.phase = 'recovery';
  state.subStage = 'RECOVERY';
  state.stageTimer = 0;
  state.recoveryProgress = 0;

  if (boss?.activeAttack) {
    boss.activeAttack.recoverySec = state.overclocked ? TUNING.recoveryOverclockSec : TUNING.recoveryBaseSec;
  }

  emitSfxCue(ctx, 'drift_vent', { x: bx, y: 0.4, z: bz, volume: 0.85 });
  emitVfxCue(ctx, 'caster_drift_steam_vent', { x: bx, y: 0.35, z: bz, yaw: getBossYaw(boss), overclocked: state.overclocked });
  ctx?.setPoseHint?.('chair_drift_steam_recovery');
}

/**
 * Step the Caster Drift state machine by `dt` seconds.
 * @param {any} state
 * @param {any} ctx
 * @param {number} dt
 * @param {{ autonomousTransitions?: boolean }} [opts]
 */
function stepDriftState(state, ctx, dt, opts = {}) {
  const boss = ctx.boss;
  if (!state || !boss || state.done) return 'done';

  const auto = opts.autonomousTransitions !== false;
  const externalVelIntegration = Boolean(opts.externalVelIntegration);
  const steer = readSteerInput(ctx);
  let tgt = getTargetPos(ctx);
  state.elapsed += dt;

  // ------------------------------------------------------------------
  // 1. SPOOL / WINDUP & OPTIONAL HOLD-TO-OVERCLOCK
  // ------------------------------------------------------------------
  if (state.subStage === 'SPOOL') {
    state.spoolElapsed += dt;
    const isHolding = state.phase === 'hold' || (auto && state.spoolElapsed >= TUNING.windupBaseSec && readHoldInput(ctx));
    const heldExtra = Math.max(ctx?.delayHeldSec || 0, state.holdElapsed);

    // Fair tracking during first 72% of base windup (or slower tracking during hold-delay)
    if (tgt && (state.spoolElapsed < TUNING.windupBaseSec * 0.72 || isHolding)) {
      const desired = Math.atan2(tgt.x - getBossX(boss), tgt.z - getBossZ(boss));
      const err = wrapAngle(desired - getBossYaw(boss));
      const rate = isHolding ? TUNING.windupTrackRateRad * 0.7 : TUNING.windupTrackRateRad;
      setBossYaw(boss, wrapAngle(getBossYaw(boss) + Math.sign(err) * Math.min(Math.abs(err), rate * dt)));
    }

    if (Math.abs(steer) > 0.22) {
      state.whipDir = steer > 0 ? 1 : -1;
      state.telemetry.whipSide = state.whipDir > 0 ? 'right' : 'left';
    }

    const totalWindup = TUNING.windupBaseSec + heldExtra;
    const timeRemaining = Math.max(0, totalWindup - state.spoolElapsed);
    state.spoolProgress = clamp(state.spoolElapsed / Math.max(0.1, totalWindup), 0, 1);

    // Chair squats down & casters rev up!
    state.squat = lerp(0.12, 1.0, Math.min(1, state.spoolProgress * 1.25));
    state.underglowHeat = lerp(0.18, 1.0, state.spoolProgress);
    state.casterSpinRate = lerp(16, 62, state.spoolProgress);
    state.intensity = lerp(0.25, 0.9, state.spoolProgress);
    state.heading = getBossYaw(boss);
    state.targetBankAngle = steer * 0.14;
    state.bankAngle = lerp(state.bankAngle, state.targetBankAngle, dt * 10);
    state.slipYaw = steer * 0.12;
    state.steerNow = steer;

    // Emit live floor lane telegraph for fair AI visual reaction (ZERO input reading!)
    emitTelegraphUnified(ctx, {
      id: `caster_lane_${state.castSerial}`,
      kind: 'line',
      shape: TELEGRAPH_SHAPE.LINE,
      x: getBossX(boss),
      z: getBossZ(boss),
      yaw: state.heading,
      length: state.overclocked ? LANE_REACH_OVERCLOCK : LANE_REACH_BASE,
      width: 3.1,
      progress: state.spoolProgress,
      dangerAt: Math.max(0.05, timeRemaining),
      isDelayed: state.overclocked || isHolding,
      color: state.overclocked ? '#ffc845' : '#4cff1a',
    });

    // Overclock lock-in cue!
    if (heldExtra >= TUNING.overclockThresholdSec && !state.overclocked) {
      state.overclocked = true;
      state.telemetry.overclocked = true;
      state.sparkPulse = 1.5;
      emitVfxCue(ctx, 'caster_drift_overclock_lock', {
        x: getBossX(boss), y: 0.3, z: getBossZ(boss), yaw: state.heading, color: '#ffc845',
      });
      emitSfxCue(ctx, 'boss_telegraph_heavy', { x: getBossX(boss), y: 0.4, z: getBossZ(boss), volume: 0.85, pitch: 1.22 });
    }

    // Crisp 0.10s White-Gold Release Flash!
    if (timeRemaining <= TUNING.releaseFlashSec && !state.releaseFlashed) {
      state.releaseFlashed = true;
      state.releaseFlash = 1.0;
      state.sparkPulse = 1.5;
      emitSfxCue(ctx, 'boss_telegraph_heavy', { x: getBossX(boss), y: 0.5, z: getBossZ(boss), volume: 0.9 });
      emitVfxCue(ctx, 'telegraph_release_flash', {
        x: getBossX(boss), y: 0.65, z: getBossZ(boss), yaw: state.heading, color: '#fff3c4', scale: 1.6,
      });
    } else if (state.releaseFlashed) {
      state.releaseFlash = Math.max(0, state.releaseFlash - dt * 8.0);
    }

    if (auto) {
      if (state.spoolElapsed >= TUNING.windupBaseSec) {
        if (readHoldInput(ctx) && state.holdElapsed < TUNING.holdMaxExtraSec) {
          state.phase = 'hold';
          state.holdElapsed += dt;
        } else {
          beginBulldoze(ctx, state, state.holdElapsed);
        }
      }
    }

    syncChairDriftState(boss, state, dt);
    state.visualState.phase = state.phase;
    return state.phase;
  }

  // ------------------------------------------------------------------
  // 2A. FULL-THROTTLE STEERABLE BULLDOZE CHARGE
  // ------------------------------------------------------------------
  if (state.subStage === 'BULLDOZE') {
    if (!tgt && ctx?.aim) tgt = ctx.aim;
    state.stageTimer += dt;
    state.shrapnelCooldown = Math.max(0, state.shrapnelCooldown - dt);

    let desiredSteer = steer;
    if (Math.abs(desiredSteer) > 0.18) {
      state.whipDir = desiredSteer > 0 ? 1 : -1;
      state.telemetry.whipSide = state.whipDir > 0 ? 'right' : 'left';
    } else if (tgt) {
      const toT = Math.atan2(tgt.x - getBossX(boss), tgt.z - getBossZ(boss));
      desiredSteer = clamp(wrapAngle(toT - state.heading) * 0.35, -0.26, 0.26);
    }

    state.steerSmooth = lerp(state.steerSmooth, desiredSteer, dt * 9.0);
    state.heading = wrapAngle(state.heading + state.steerSmooth * TUNING.steerRateRad * dt);
    setBossYaw(boss, state.heading);
    setBossVel(boss, fwdX(state.heading) * state.speed, fwdZ(state.heading) * state.speed, state.steerSmooth * TUNING.steerRateRad);

    const frac = clamp(state.stageTimer / state.bulldozeTargetDur, 0, 1);
    const baseTop = state.overclocked ? TUNING.chargeSpeedOverclock : TUNING.chargeSpeedBase;
    state.speed = lerp(state.speed, lerp(baseTop, TUNING.chargeMinSpeed, frac * frac * 0.65), dt * 6.5);

    const vx = fwdX(state.heading) * state.speed;
    const vz = fwdZ(state.heading) * state.speed;
    const moveRes = advanceBossPosition(ctx, boss, vx * dt, vz * dt, vx, vz, externalVelIntegration);

    state.targetBankAngle = -state.steerSmooth * 0.42;
    state.bankAngle = lerp(state.bankAngle, state.targetBankAngle, dt * 12);
    state.slipYaw = lerp(state.slipYaw, -state.steerSmooth * 0.34, dt * 10);
    state.casterSpinRate = state.speed * 3.4;
    state.intensity = 1.0;

    // Emit 2 crisp well-spaced bulldoze beats (never 6 overlapping multi-hits!)
    state.plowPulseTimer += dt;
    if (!state.plowHitConnected && state.plowPulseTimer >= 0.16 && state.plowPulses < 3) {
      state.plowPulseTimer = 0;
      state.plowPulses++;
      spawnPlowHitbox(ctx, state);
    }

    // Wreck furniture & unleash SHRAPNEL OVERDRIVE!
    const px = moveRes.x + fwdX(state.heading) * 1.25;
    const pz = moveRes.z + fwdZ(state.heading) * 1.25;
    // Each report throws 24 shards and 8 puffs of dark smoke: once per 0.15 s, not in every step, or they bury Jett.
    state.wreckTimer = (state.wreckTimer ?? 1) + dt;
    const wreckedNow = state.wreckTimer >= 0.15 ? wreckPropsUnified(ctx, px, pz, TUNING.propWreckRadius, TUNING.propWreckForce) : 0;
    if (state.wreckTimer >= 0.15) state.wreckTimer = 0;
    const plowedKinds = detectFurniturePlow(ctx, state, px, pz);
    if ((wreckedNow > 0 || plowedKinds.length > 0) && state.shrapnelCooldown <= 0) {
      state.shrapnelCooldown = TUNING.propShrapnelCooldownSec;
      state.telemetry.furniturePlowed += Math.max(1, wreckedNow + plowedKinds.length);
      fireShrapnelFan(ctx, state, moveRes.x, moveRes.z, state.heading, plowedKinds[0] || 'desk', state.overclocked);
    }

    // Persistent floor skid scars
    state.marbleRubbleTimer += dt;
    if (state.marbleRubbleTimer >= 0.12) {
      state.marbleRubbleTimer = 0;
      emitVfxCue(ctx, 'caster_skid_decal', {
        x: moveRes.x, y: 0.012, z: moveRes.z, yaw: state.heading, scale: 1.5, color: state.overclocked ? '#ffc845' : '#4cff1a',
      });
    }

    // PERIMETER WALL-RICOCHET REBOUND (Overclock Signature Twist!)
    if (moveRes.hitWall) {
      if (state.overclocked && !state.ricocheted && state.stageTimer < state.bulldozeTargetDur * 0.85) {
        state.ricocheted = true;
        state.telemetry.ricocheted = true;
        state.ricochetPoint = { x: moveRes.x, z: moveRes.z, nx: moveRes.wallNormalX, nz: moveRes.wallNormalZ };

        const curFx = fwdX(state.heading);
        const curFz = fwdZ(state.heading);
        const dotN = curFx * moveRes.wallNormalX + curFz * moveRes.wallNormalZ;
        let reflectYaw = Math.atan2(curFx - 2 * dotN * moveRes.wallNormalX, curFz - 2 * dotN * moveRes.wallNormalZ);
        if (tgt) {
          const toT = Math.atan2(tgt.x - moveRes.x, tgt.z - moveRes.z);
          reflectYaw = wrapAngle(reflectYaw + clamp(wrapAngle(toT - reflectYaw), -0.45, 0.45));
        }

        state.heading = reflectYaw;
        setBossYaw(boss, reflectYaw);
        state.speed = Math.max(TUNING.chargeSpeedBase, state.speed * TUNING.ricochetSpeedPreserve);
        state.bulldozeTargetDur = Math.min(TUNING.bulldozeOverclockSec + 0.24, state.stageTimer + 0.28);
        state.sparkPulse = 2.4;
        state.bankAngle = -state.whipDir * 0.52;

        emitSfxCue(ctx, 'drift_ricochet', { x: moveRes.x, y: 0.8, z: moveRes.z, volume: 1.0 });
        ctx?.addCameraTrauma?.(0.55, 5.5);
        wreckPropsUnified(ctx, moveRes.x, moveRes.z, 3.8, 20.0);
        emitVfxCue(ctx, 'caster_drift_wall_ricochet', {
          x: moveRes.x, y: 0.7, z: moveRes.z, nx: moveRes.wallNormalX, nz: moveRes.wallNormalZ, yaw: reflectYaw,
        });

        emitHitboxUnified(ctx, {
          id: `caster_ricochet_${state.castSerial}`,
          hitOnceKey: `caster_ricochet_${state.castSerial}`,
          kind: 'circle',
          shape: HITBOX_SHAPE.CYLINDER,
          x: moveRes.x,
          y: 0,
          z: moveRes.z,
          radius: TUNING.ricochetBlastRadius,
          height: 2.2,
          damage: TUNING.ricochetBlastDamage,
          staminaDamage: 36,
          poiseDamage: 42,
          knockback: 8.5,
          damageType: DAMAGE_TYPE.SHOCKWAVE,
          destroysProps: true,
          hitstop: 0.085,
          durationSec: 0.12,
        });
        fireShrapnelFan(ctx, state, moveRes.x, moveRes.z, reflectYaw, 'glass', true);
      } else {
        beginPowerSlideWhipCue(ctx, state);
        syncChairDriftState(boss, state, dt);
        return state.phase;
      }
    }

    // Smart Power-Slide Whip transition if passing target closely after minimum charge
    if (tgt) {
      const dist = Math.hypot(tgt.x - moveRes.x, tgt.z - moveRes.z);
      if (dist < state.minDistToTarget) {
        state.minDistToTarget = dist;
      } else if (
        state.minDistToTarget <= TUNING.proximityEarlyWhipDist &&
        dist > state.minDistToTarget + 0.55 &&
        state.stageTimer >= TUNING.minChargeBeforeAutoWhipSec
      ) {
        state.passedTarget = true;
      }
    }

    if (state.stageTimer >= state.bulldozeTargetDur || state.passedTarget) {
      beginPowerSlideWhipCue(ctx, state);
    }

    syncChairDriftState(boss, state, dt);
    state.visualState.phase = state.phase;
    return state.phase;
  }

  // ------------------------------------------------------------------
  // 2B. POWER-SLIDE 180-DEG BROADSIDE WHIP TELEGRAPH (0.28s SCREECH CUE!)
  // ------------------------------------------------------------------
  if (state.subStage === 'WHIP_CUE') {
    state.stageTimer += dt;
    state.whipProgress = clamp(state.stageTimer / TUNING.whipTelegraphSec, 0, 1);

    state.speed = lerp(state.speed, TUNING.whipSlideSpeed, dt * 8.0);
    const vx = fwdX(state.heading) * state.speed;
    const vz = fwdZ(state.heading) * state.speed;
    advanceBossPosition(ctx, boss, vx * dt, vz * dt, vx, vz, externalVelIntegration);

    // Dramatic 33-deg power-slide bank onto outer caster edge!
    state.targetBankAngle = state.whipDir * 0.58;
    state.bankAngle = lerp(state.bankAngle, state.targetBankAngle, dt * 16);
    state.slipYaw = lerp(state.slipYaw, state.whipDir * 1.48, dt * 15);
    state.targetTiltX = -0.10;
    state.squat = 0.95;
    state.underglowHeat = 1.0;
    state.casterSpinRate = 48;
    state.sparkPulse = Math.max(state.sparkPulse, 0.95);

    setBossYaw(boss, wrapAngle(state.heading + state.whipDir * state.whipProgress * 0.85));
    setBossVel(boss, vx, vz, state.whipDir * 4.5);

    if (state.stageTimer >= TUNING.whipTelegraphSec) {
      firePowerSlideWhip(ctx, state);
    }

    syncChairDriftState(boss, state, dt);
    return state.phase;
  }

  // ------------------------------------------------------------------
  // 2C. POWER-SLIDE 180-DEG BROADSIDE WHIP ACTIVE SWEEP (0.18s)
  // ------------------------------------------------------------------
  if (state.subStage === 'WHIP_ACTIVE') {
    state.stageTimer += dt;
    const t = clamp(state.stageTimer / TUNING.whipActiveSec, 0, 1);
    state.whipProgress = 1.0;

    state.speed = lerp(state.speed, 0.6, dt * 12.0);
    const vx = fwdX(state.heading) * state.speed;
    const vz = fwdZ(state.heading) * state.speed;
    advanceBossPosition(ctx, boss, vx * dt, vz * dt, vx, vz, externalVelIntegration);

    setBossYaw(boss, wrapAngle(state.heading + state.whipDir * lerp(0.85, Math.PI, t)));
    setBossVel(boss, vx, vz, state.whipDir * lerp(11.0, 1.5, t));
    state.bankAngle = lerp(state.whipDir * 0.58, state.whipDir * 0.18, t);
    state.slipYaw = lerp(state.whipDir * 1.48, 0.25 * state.whipDir, t);
    state.casterSpinRate = lerp(45, 8, t);

    if (auto && state.stageTimer >= TUNING.whipActiveSec) {
      beginRecovery(ctx, state);
    }

    syncChairDriftState(boss, state, dt);
    return state.phase;
  }

  // ------------------------------------------------------------------
  // 3. HONEST THERMAL STEAM-VENT RECOVERY (Fair Punish Window!)
  // ------------------------------------------------------------------
  if (state.subStage === 'RECOVERY') {
    state.stageTimer += dt;
    const recDur = state.overclocked ? TUNING.recoveryOverclockSec : TUNING.recoveryBaseSec;
    state.recoveryProgress = clamp(state.stageTimer / recDur, 0, 1);

    state.speed = lerp(state.speed, 0, dt * 10);
    setBossVel(boss, 0, 0, 0);

    state.squat = lerp(0.85, 0.0, Math.min(1, state.recoveryProgress * 1.6));
    state.bankAngle = lerp(state.bankAngle, 0, dt * 8);
    state.targetBankAngle = 0;
    state.targetTiltX = lerp(-0.08, 0.04, state.recoveryProgress);
    state.slipYaw = lerp(state.slipYaw, 0, dt * 7);
    state.underglowHeat = lerp(1.0, 0.0, state.recoveryProgress);
    state.intensity = lerp(0.6, 0.0, state.recoveryProgress);
    state.casterSpinRate = lerp(8, 0, state.recoveryProgress);

    if (state.recoveryProgress >= 0.99) {
      state.active = false;
      state.done = true;
      state.phase = 'done';
    }

    syncChairDriftState(boss, state, dt);
    state.visualState.phase = state.phase;
    return state.phase;
  }

  return state.phase;
}

function getOrCreateBagState(ctx) {
  const bag = ctx?.scratch || ctx?.boss?.activeAttack?.custom || ctx;
  if (bag && bag._casterDrift) return bag._casterDrift;
  return null;
}

function storeBagState(ctx, state) {
  const bag = ctx?.scratch || ctx?.boss?.activeAttack?.custom || ctx;
  if (bag) bag._casterDrift = state;
}

// ============================================================================
// EXPORTED ATTACK DEFINITION (100% Universal Across All Studio Consumers!)
// ============================================================================
export const attack = {
  id: 'p1_caster_drift',
  name: 'Caster Drift Bulldoze',
  shortName: 'Caster Drift',
  subtitle: 'PHYSICAL AI — ZERO LATENCY',
  phase: 1,

  // Slot bindings matching BOTH src/contracts/constants.js AND @3/@25 6x2 Control Matrix
  slot: ATTACK_SLOTS.EXEC_HOLD,
  controlSlot: 'slot5',
  gesture: 'hold',
  gestureKbm: 'Hold F / Shift (or 5)',
  gesturePad: 'Hold B',
  category: 'mobility',
  archetype: 'delayed_heavy',
  tacticalRole: 'Steerable furniture-wrecking chair bulldoze + Wall-Ricochet + delayed 180-deg power-slide whip',
  shortDesc: 'Hold to overclock casters -> steerable bulldoze + shrapnel fan -> delayed 180-deg power-slide whip (steer L/R!)',

  // Flat fields (for @11 contracts, @25 registry & @7 spec-auditor.mjs!)
  windupSec: TUNING.windupBaseSec,
  holdMaxSec: TUNING.holdMaxExtraSec,
  activeSec: TUNING.bulldozeBaseSec + TUNING.whipTelegraphSec + TUNING.whipActiveSec,
  recoverySec: TUNING.recoveryBaseSec,
  cooldownSec: TUNING.cooldownSec,
  windup: TUNING.windupBaseSec,
  active: TUNING.bulldozeBaseSec + TUNING.whipTelegraphSec + TUNING.whipActiveSec,
  recovery: TUNING.recoveryBaseSec,
  cooldown: TUNING.cooldownSec,
  damage: TUNING.plowDamage,
  poiseDamage: TUNING.plowPoiseDamage,
  staminaDamage: TUNING.plowStaminaDamage,
  staminaPressure: TUNING.plowStaminaDamage,
  heatCost: TUNING.heatCost,
  overclockGain: TUNING.overclockGain,
  overclockCost: 0,
  ultGain: TUNING.ultGain,
  ultCost: 0,
  minRange: 0.0,
  maxRange: 17.5,
  trackingSpeedMult: TUNING.windupTrackRateMult,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  hasHyperArmor: true,
  hyperArmor: 0.80,
  maxComboSteps: 1,

  holdWindow: {
    minSec: 0.0,
    maxSec: TUNING.holdMaxExtraSec,
    trackRateRad: TUNING.windupTrackRateRad * 0.7,
    bonusDamageMult: 1.18,
  },

  // Structured blocks for @25 P1AttackRegistry & @7 spec-auditor.mjs
  timing: {
    windup: TUNING.windupBaseSec,
    active: TUNING.bulldozeBaseSec + TUNING.whipTelegraphSec + TUNING.whipActiveSec,
    recovery: TUNING.recoveryBaseSec,
    total: TUNING.windupBaseSec + TUNING.bulldozeBaseSec + TUNING.whipTelegraphSec + TUNING.whipActiveSec + TUNING.recoveryBaseSec,
    holdWindow: {
      minSec: 0.0,
      maxSec: TUNING.holdMaxExtraSec,
      trackRateRad: TUNING.windupTrackRateRad * 0.7,
      bonusDamageMult: 1.18,
    },
  },
  resources: {
    cooldown: TUNING.cooldownSec,
    heatCost: TUNING.heatCost,
    ultCost: 0,
    ultGain: TUNING.ultGain,
  },
  combat: {
    damage: TUNING.plowDamage,
    whipDamage: TUNING.whipDamage,
    poiseDamage: TUNING.plowPoiseDamage,
    staminaPressure: TUNING.plowStaminaDamage,
    minRange: 0.0,
    maxRange: 17.5,
    hyperArmor: 0.80,
    turnRate: TUNING.windupTrackRateRad,
    hitstop: 0.085,
    unblockable: false,
    unparryable: false,
    guardBreak: true,
    antiHeal: true,
    roomDestruction: 0.94,
    rollCatchScore: 0.92,
  },

  tags: [
    'charge',
    'mobility',
    'gap_closer',
    'delayed',
    'roll_catch',
    'steerable_whip_lr',
    'anti_heal',
    'room_wreck',
    'shrapnel_cone',
    'wall_ricochet',
    'hank_trigger',
  ],
  worklinkTags: [
    'gap_closer',
    'delayed_whip',
    'steerable_whip_lr',
    'anti_heal',
    'room_wrecker',
    'shrapnel_cone',
    'wall_ricochet',
  ],

  telegraph: {
    shape: TELEGRAPH_SHAPE.LINE,
    width: 3.1,
    length: 14.0,
    offsetForward: 7.0,
    followBoss: true,
    lockBeforeActiveSec: TUNING.releaseFlashSec,
    color: '#4cff1a',
  },

  // Dynamic hitboxes emitted cleanly per beat (prevents double-spawning)
  hitboxes: [],

  // Animation, Voice & Audio (@23, @90, @92)
  animId: 'p1_caster_drift',
  animPose: 'p1_caster_drift',
  voiceKey: 'boss_p1_07_drift',
  voiceKeys: ['boss_p1_07_drift', 'boss_p1_07_drift_alt'],
  barks: [
    'Physical AI, coming through!',
    'Physical AI! At executive caster speed!',
    'Clear the floor.',
    'Zero latency.',
  ],
  sfxWindup: 'p1_07_drift_spool',
  sfxActive: 'p1_07_drift_charge',
  sfx: {
    telegraph: 'p1_07_drift_spool',
    active: 'p1_07_drift_charge',
    secondary: 'drift_whip',
    shrapnel: 'drift_shrapnel',
    ricochet: 'drift_ricochet',
    recovery: 'drift_vent',
  },

  // --------------------------------------------------------------------------
  // INTERFACE A: @25 P1AttackRegistry (`onStart` / `onUpdate` / `onCancel`)
  // --------------------------------------------------------------------------
  onStart(ctx) {
    const inst = createDriftInstance(ctx);
    storeBagState(ctx, inst);
    return inst;
  },

  onUpdate(inst, ctx, dt) {
    if (!inst || inst.done) return 'done';
    return stepDriftState(inst, ctx, dt || 1 / 60, { autonomousTransitions: true });
  },

  onCancel(inst, ctx) {
    if (inst) {
      inst.active = false;
      inst.done = true;
      inst.phase = 'done';
    }
    if (ctx?.boss?.driftState) {
      ctx.boss.driftState.active = false;
      ctx.boss.driftState.steamVenting = false;
    }
  },

  // --------------------------------------------------------------------------
  // INTERFACE B: @11 Contracts (`onWindup` / `onActive` / `onTick` / `onRecovery` / `onHit`)
  // --------------------------------------------------------------------------
  onWindup(ctx) {
    const inst = createDriftInstance(ctx);
    storeBagState(ctx, inst);
  },

  onActive(ctx) {
    if (isEngineCall(ctx)) { landBlows(ctx); return; }
    let inst = getOrCreateBagState(ctx);
    if (!inst) {
      inst = createDriftInstance(ctx);
      storeBagState(ctx, inst);
    }
    beginBulldoze(ctx, inst, ctx?.delayHeldSec || 0);
  },

  onTick(ctx) {
    if (isEngineCall(ctx)) { landBlows(ctx); return; }
    const inst = getOrCreateBagState(ctx);
    if (!inst) return;
    // Detect BossController (which integrates boss.pos += boss.vel * dt before invoking onTick!)
    const externalVelIntegration = Boolean(ctx?.boss?.pos && ctx?.boss?.vel);
    stepDriftState(inst, ctx, ctx?.dt || 1 / 60, { autonomousTransitions: false, externalVelIntegration });
  },

  onRecovery(ctx) {
    const inst = getOrCreateBagState(ctx);
    if (!inst) return;
    beginRecovery(ctx, inst);
  },

  onHit(ctx, hitResult) {
    const boss = ctx.boss;
    const inst = getOrCreateBagState(ctx);
    if (!boss) return;

    if (inst) {
      if (inst.subStage === 'BULLDOZE') inst.plowHitConnected = true;
      inst.sparkPulse = 2.0;
    }

    const isRollCatch = Boolean(hitResult?.isRollCatch || hitResult?.reason === 'ROLL_CATCH');
    const isWhipHit = inst?.subStage === 'WHIP_ACTIVE';
    const hx = hitResult?.pos?.x ?? getBossX(boss);
    const hz = hitResult?.pos?.z ?? getBossZ(boss);

    ctx?.addCameraTrauma?.(isRollCatch || isWhipHit ? 0.58 : 0.42, isWhipHit ? 4.5 : 3.0);
    emitSfxCue(ctx, isWhipHit ? 'boss_hitstop_crunch' : 'boss_hit_heavy', { x: hx, y: 0.9, z: hz, volume: 1.0 });
    emitVfxCue(ctx, isWhipHit ? 'caster_drift_whip_impact' : 'caster_drift_plow_impact', {
      x: hx, y: 0.95, z: hz, yaw: getBossYaw(boss), isRollCatch, overclocked: Boolean(inst?.overclocked),
    });
  },

  // --------------------------------------------------------------------------
  // INTERFACE C: @19 BossController (`onWindupStart` / `onWindupTick` / `onHoldTick` /
  //              `onActiveStart` / `onActiveTick` / `onRecoveryStart` / `onEnd`)
  // --------------------------------------------------------------------------
  onWindupStart(ctx) {
    const inst = createDriftInstance(ctx);
    ctx._casterDrift = inst;
  },

  onWindupTick(ctx, dt) {
    const inst = ctx._casterDrift;
    if (inst) stepDriftState(inst, ctx, dt || 1 / 60, { autonomousTransitions: false });
  },

  onHoldTick(ctx, dt) {
    const inst = ctx._casterDrift;
    if (!inst) return;
    inst.phase = 'hold';
    inst.holdElapsed += dt || 1 / 60;
    stepDriftState(inst, ctx, dt || 1 / 60, { autonomousTransitions: false });
  },

  onActiveStart(ctx) {
    const inst = ctx._casterDrift || createDriftInstance(ctx);
    ctx._casterDrift = inst;
    beginBulldoze(ctx, inst, ctx?.boss?.holdDelayElapsed || inst.holdElapsed || 0);
  },

  onActiveTick(ctx, dt) {
    const inst = ctx._casterDrift;
    if (inst) stepDriftState(inst, ctx, dt || 1 / 60, { autonomousTransitions: false, externalVelIntegration: true });
  },

  onRecoveryStart(ctx) {
    const inst = ctx._casterDrift;
    if (inst) beginRecovery(ctx, inst);
  },

  onEnd(ctx) {
    const inst = ctx._casterDrift;
    if (inst) {
      inst.active = false;
      inst.done = true;
      inst.phase = 'done';
    }
    if (ctx?.boss?.driftState) {
      ctx.boss.driftState.active = false;
      ctx.boss.driftState.steamVenting = false;
    }
  },
};

// ============================================================================
// TRIPLE-A THREE.JS VISUALS & CUSTOM GLSL SHADERS (Browser-Only Factory!)
// ============================================================================
// ZERO top-level Three.js imports!
// Directly wired to src/render/vfx.js (`createVisuals`, `updateVisuals`, `disposeVisuals`).
// Budget: 7 draw calls total, ~4,100 triangles, ZERO per-frame allocations!

/**
 * Build bespoke triple-A procedural Three.js visuals for Caster Drift Bulldoze:
 *  1. Animated Curved Floor Drift Corridor Telegraph (emerald->amber scrolling chevrons + snap glint)
 *  2. Volumetric Mach-Cone Aerodynamic Drift Slipstream Shell around chair during high-speed bulldoze
 *  3. Power-Slide 148-deg Broadside Crescent Telegraph & Incandescent Plasma Spark Sweep
 *  4. Persistent Twin Molten Caster Gouge Ribbons carved into the obsidian marble floor
 *  5. 96 Instanced High-Velocity Metallic Caster Spark Streaks (with floor bounce!)
 *  6. 48 Instanced Multi-Colored Office Shrapnel Shards (emerald monitor glass, obsidian, chrome, T5T memos)
 *  7. 24 Instanced Pressurized Thermal Steam-Vent Plumes (crystal-clear recovery tell!)
 *
 * @param {typeof import('three')} THREE
 * @param {{ rootGroup?: any, scene?: any, chairModel?: any, vfx?: any }} [ctx]
 */
export function createVisuals(THREE, ctx = {}) {
  const parent = ctx.rootGroup || ctx.scene || null;
  const root = new THREE.Group();
  root.name = 'vfx_p1_caster_drift';
  if (parent) parent.add(root);

  // Pre-allocated scratch math (ZERO per-frame GC!)
  const _mat4 = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3();
  const _euler = new THREE.Euler();
  const _up = new THREE.Vector3(0, 1, 0);
  const _fwdZ = new THREE.Vector3(0, 0, 1);
  const _dir = new THREE.Vector3();

  // --------------------------------------------------------------------------
  // 1. LIVE CURVED FLOOR DRIFT CORRIDOR TELEGRAPH (Custom GLSL)
  // --------------------------------------------------------------------------
  const laneGeo = new THREE.PlaneGeometry(3.4, 17.5, 1, 24);
  laneGeo.rotateX(-Math.PI / 2);
  laneGeo.translate(0, 0.032, 8.75);

  const laneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
      uOverclock: { value: 0 },
      uSnap: { value: 0 },
      uCurve: { value: 0 },
      uColorBase: { value: new THREE.Color(0x4cff1a) },
      uColorHot: { value: new THREE.Color(0xffb830) },
      uColorSnap: { value: new THREE.Color(0xfff5d0) },
    },
    vertexShader: /* glsl */ `
      uniform float uCurve;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float zNorm = clamp(p.z / 17.5, 0.0, 1.0);
        p.x += uCurve * zNorm * zNorm * 4.2;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform float uOpacity;
      uniform float uOverclock;
      uniform float uSnap;
      uniform vec3 uColorBase;
      uniform vec3 uColorHot;
      uniform vec3 uColorSnap;
      varying vec2 vUv;

      void main() {
        float x = vUv.x * 2.0 - 1.0;
        float y = vUv.y;

        float outerRail = smoothstep(0.08, 0.0, abs(abs(x) - 0.92));
        float tireL = smoothstep(0.11, 0.0, abs(x + 0.36));
        float tireR = smoothstep(0.11, 0.0, abs(x - 0.36));
        float rails = max(outerRail * 1.25, max(tireL, tireR) * 0.68);

        float chevCoord = fract(y * 8.5 - uTime * 1.7 - abs(x) * 0.62);
        float chev = smoothstep(0.0, 0.14, chevCoord) * (1.0 - smoothstep(0.14, 0.34, chevCoord));

        float fill = 1.0 - smoothstep(uProgress - 0.05, uProgress + 0.03, y);
        float leadEdge = smoothstep(0.055, 0.0, abs(y - uProgress));
        float endFade = smoothstep(0.0, 0.06, y) * smoothstep(1.0, 0.80, y);

        vec3 baseCol = mix(uColorBase, uColorHot, clamp(uOverclock * 0.72 + leadEdge * 0.5, 0.0, 1.0));
        vec3 col = mix(baseCol, uColorSnap, clamp(uSnap * 0.35 + leadEdge * 0.5, 0.0, 1.0));

        float energy = (0.14 + chev * 0.55 + fill * 0.25 + rails * 1.15 + leadEdge * 1.5 + uSnap * 0.4);
        col *= (1.25 + uOverclock * 0.4 + uSnap * 0.5);

        float alpha = clamp(energy * endFade * uOpacity, 0.0, 1.0);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const laneMesh = new THREE.Mesh(laneGeo, laneMat);
  laneMesh.visible = false;
  laneMesh.frustumCulled = false;
  root.add(laneMesh);

  // --------------------------------------------------------------------------
  // 2. SCULPTED AERODYNAMIC V-WEDGE MACH-PLOW SHELL (Strictly Y >= 0.08m!
  //    Wraps low around casters & armrests, leaving Jett's quilted leather back
  //    & silver hair 100% crisp and unobstructed from Behind-Boss Camera!)
  // --------------------------------------------------------------------------
  function createMachPlowGeometry() {
    const segU = 18; // sweeping horseshoe from left flank (-105 deg) -> nose (0) -> right flank (+105 deg)
    const segV = 8;  // bottom skirt (y=0.08m) -> upper cowl lip (y=1.35m)
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 = floor skirt, 1 = swept back upper rim
      const y = 0.08 + Math.pow(v, 0.88) * 1.18;
      // Sleek tapered bullet-nose cowl curving forward at low Y and sweeping back above armrests
      const zNose = 2.05 - v * 0.72;
      const zTail = -0.35 - v * 0.65;
      const halfW = 1.28 * (1.0 - v * 0.22);

      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const theta = (u - 0.5) * Math.PI * 1.18; // -106 deg .. +106 deg
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        const x = sinT * halfW * (0.78 + 0.22 * (1 - v));
        const z = cosT > 0
          ? lerp(0.2, zNose, Math.pow(cosT, 0.75))
          : lerp(0.2, zTail, -cosT);
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }
    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }

  const coneGeo = createMachPlowGeometry();

  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uOverclock: { value: 0 },
      uColorA: { value: new THREE.Color(0x4cff1a) },
      uColorB: { value: new THREE.Color(0xffbe3b) },
      uColorHot: { value: new THREE.Color(0xe8fff2) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uOverclock;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uColorHot;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewV;

      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewV))), 1.5);
        float noseFocus = 1.0 - smoothstep(0.0, 0.5, abs(vUv.x - 0.5));
        float streak = smoothstep(0.2, 1.0, sin(abs(vUv.x - 0.5) * 32.0 - uTime * 9.0) * 0.5 + 0.5);
        float rib = smoothstep(0.3, 1.0, sin(vUv.y * 22.0 - uTime * 7.0) * 0.5 + 0.5);
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x) * smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float lowerRim = smoothstep(0.28, 0.04, vUv.y);

        vec3 baseCol = mix(uColorA, uColorB, uOverclock * 0.75);
        vec3 col = mix(baseCol, uColorHot, clamp(fresnel * 0.75 + noseFocus * 0.55 + lowerRim * 0.45, 0.0, 1.0));
        col *= (1.45 + fresnel * 1.9 + uOverclock * 0.65);

        float alpha = clamp((fresnel * 0.8 + 0.12 + streak * 0.28 + rib * 0.14 + lowerRim * 0.55) * edgeFade * uOpacity, 0.0, 0.88);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const slipstreamMesh = new THREE.Mesh(coneGeo, coneMat);
  slipstreamMesh.visible = false;
  slipstreamMesh.frustumCulled = false;
  root.add(slipstreamMesh);

  // --------------------------------------------------------------------------
  // 3. SCULPTED 3D RISING POWER-SLIDE 148-DEG CRESCENT SPARK WAVE (Custom GLSL!)
  //    True curved 3D blade geometry (inner r=0.95m -> outer r=4.15m flaring up
  //    from floor Y=0.04m to Y=0.72m outer plasma wave lip!)
  // --------------------------------------------------------------------------
  function createPowerSlideCrescentGeometry() {
    const segAng = 28;
    const segRad = 6;
    const halfArc = TUNING.whipArcRad * 0.5;
    const rInner = 0.95;
    const rOuter = TUNING.whipRadius;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let ir = 0; ir <= segRad; ir++) {
      const rv = ir / segRad; // 0 = inner, 1 = outer razor edge
      const r = lerp(rInner, rOuter, rv);
      // Graceful rising curved plasma wave lip toward outer edge (visible from low gameplay cam!)
      const yBase = 0.04 + Math.pow(rv, 1.7) * 0.68;

      for (let ia = 0; ia <= segAng; ia++) {
        const au = ia / segAng; // 0..1 across crescent arc
        const ang = (au - 0.5) * 2.0 * halfArc;
        // Taper height cleanly at arc tips
        const tipTaper = Math.sin(au * Math.PI);
        const y = 0.04 + (yBase - 0.04) * (0.25 + 0.75 * tipTaper);
        const x = Math.sin(ang) * r;
        const z = Math.cos(ang) * r;
        positions.push(x, y, z);
        uvs.push(au, rv);
      }
    }
    const stride = segAng + 1;
    for (let ir = 0; ir < segRad; ir++) {
      for (let ia = 0; ia < segAng; ia++) {
        const a = ir * stride + ia;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }

  const whipGeo = createPowerSlideCrescentGeometry();

  const whipMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
      uWhipDir: { value: 1.0 },
      uColorCore: { value: new THREE.Color(0xfff4c8) },
      uColorEdge: { value: new THREE.Color(0xff5a1f) },
      uColorEmerald: { value: new THREE.Color(0x4cff1a) },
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
      uniform float uProgress;
      uniform float uOpacity;
      uniform float uWhipDir;
      uniform vec3 uColorCore;
      uniform vec3 uColorEdge;
      uniform vec3 uColorEmerald;
      varying vec2 vUv;

      void main() {
        // vUv.x = 0..1 along crescent arc; vUv.y = 0 (inner) -> 1 (outer razor edge)
        float sweepCoord = uWhipDir > 0.0 ? vUv.x : (1.0 - vUv.x);
        float r = vUv.y;
        float arcEnds = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);

        float isActive = smoothstep(0.95, 1.05, uProgress);
        float slashT = clamp(uProgress - 1.0, 0.0, 1.0);

        float cueRim = smoothstep(0.84, 0.96, r) * (1.0 - smoothstep(0.98, 1.0, r));
        float cueFill = (1.0 - smoothstep(uProgress * 0.95, uProgress * 0.95 + 0.05, r)) * 0.38;
        float cueStreak = smoothstep(0.2, 1.0, sin(vUv.x * 26.0 - uTime * 9.0 * uWhipDir)) * 0.24;

        float frontDist = sweepCoord - slashT * 1.12;
        float bladeMask = smoothstep(-0.55, 0.0, frontDist) * (1.0 - smoothstep(0.0, 0.08, frontDist));
        float radialBlade = smoothstep(0.08, 0.65, r) * (1.0 - smoothstep(0.95, 1.0, r));
        float outerHotRim = smoothstep(0.74, 0.96, r) * bladeMask;
        float sparkRibs = 0.8 + 0.2 * sin(r * 20.0 - uTime * 9.0 + vUv.x * 16.0);

        float cueIntensity = (cueRim * 1.7 + cueFill + cueStreak) * (1.0 - isActive);
        float activeIntensity = (bladeMask * radialBlade * sparkRibs * 1.9 + outerHotRim * 2.4) * isActive * (1.0 - slashT * 0.68);

        vec3 cueCol = mix(uColorEmerald, uColorEdge, clamp(uProgress * 0.85 + cueRim * 0.5, 0.0, 1.0));
        vec3 slashCol = mix(uColorEdge, uColorCore, clamp(outerHotRim * 1.2 + (1.0 - abs(frontDist) * 2.0) * 0.6, 0.0, 1.0));
        vec3 col = mix(cueCol, slashCol, isActive) * (1.5 + isActive * 0.7);

        float alpha = clamp((cueIntensity + activeIntensity) * arcEnds * uOpacity, 0.0, 1.0);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const whipMesh = new THREE.Mesh(whipGeo, whipMat);
  whipMesh.position.y = 0.0;
  whipMesh.visible = false;
  whipMesh.frustumCulled = false;
  root.add(whipMesh);

  // --------------------------------------------------------------------------
  // 4. PERSISTENT TWIN MOLTEN CASTER GOUGE RIBBONS (Cooling Marble Scars!)
  // --------------------------------------------------------------------------
  const MAX_TRACK_SEGMENTS = 90;
  const TRACK_HALF_WIDTH = 0.20;
  const CASTER_TRACK_SPACING = 0.42;

  // Shared molten track ShaderMaterial across BOTH caster ribbons (saves 1 GPU shader compile!)
  const sharedTrackMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    uniforms: {
      uTime: { value: 0 },
      uLifetime: { value: 7.5 },
      uColorHot: { value: new THREE.Color(0x9dffb0) },
      uColorMid: { value: new THREE.Color(0x36ff20) },
      uColorEmber: { value: new THREE.Color(0xff5e1a) },
    },
    vertexShader: /* glsl */ `
      attribute float aBirth;
      varying vec2 vUv;
      varying float vAge;
      uniform float uTime;
      void main() {
        vUv = uv;
        vAge = max(0.0, uTime - aBirth);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uLifetime;
      uniform vec3 uColorHot;
      uniform vec3 uColorMid;
      uniform vec3 uColorEmber;
      varying vec2 vUv;
      varying float vAge;

      void main() {
        if (vAge >= uLifetime) discard;
        float across = abs(vUv.x * 2.0 - 1.0);
        float core = 1.0 - smoothstep(0.15, 0.95, across);
        float lifeFade = 1.0 - smoothstep(uLifetime * 0.65, uLifetime, vAge);

        float hotGlow = exp(-vAge * 1.45);
        float emberGlow = exp(-vAge * 0.55);
        vec3 darkScar = vec3(0.03, 0.04, 0.045);
        vec3 col = mix(darkScar, uColorEmber * 1.6, emberGlow * 0.65);
        col = mix(col, uColorMid * 2.2, hotGlow * 0.85);
        col = mix(col, uColorHot * 3.0, pow(hotGlow, 2.2) * core);

        float alpha = core * lifeFade * (0.58 + hotGlow * 0.42);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
      }
    `,
  });

  function createCasterTrackRibbon() {
    const positions = new Float32Array(MAX_TRACK_SEGMENTS * 2 * 3);
    const uvs = new Float32Array(MAX_TRACK_SEGMENTS * 2 * 2);
    const birthTimes = new Float32Array(MAX_TRACK_SEGMENTS * 2);
    const indices = [];
    for (let i = 0; i < MAX_TRACK_SEGMENTS - 1; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('aBirth', new THREE.BufferAttribute(birthTimes, 1));
    geo.setIndex(indices);
    geo.setDrawRange(0, 0);

    const mesh = new THREE.Mesh(geo, sharedTrackMat);
    mesh.visible = false;
    mesh.frustumCulled = false;
    root.add(mesh);
    return { geo, mat: sharedTrackMat, mesh, positions, uvs, birthTimes, count: 0, lastX: 0, lastZ: 0, hasLast: false };
  }

  const leftTrack = createCasterTrackRibbon();
  const rightTrack = createCasterTrackRibbon();

  function pushTrackPoint(track, x, z, rx, rz, nowSec) {
    if (track.hasLast) {
      const distSq = (x - track.lastX) ** 2 + (z - track.lastZ) ** 2;
      if (distSq < 0.09) return;
      if (distSq > 9.0) track.count = 0;
    }
    if (track.count >= MAX_TRACK_SEGMENTS) {
      track.positions.copyWithin(0, 6);
      track.uvs.copyWithin(0, 4);
      track.birthTimes.copyWithin(0, 2);
      track.count = MAX_TRACK_SEGMENTS - 1;
    }

    const idx = track.count;
    const pOff = idx * 6;
    const uOff = idx * 4;
    const bOff = idx * 2;
    const hw = TRACK_HALF_WIDTH;

    track.positions[pOff + 0] = x - rx * hw;
    track.positions[pOff + 1] = 0.013;
    track.positions[pOff + 2] = z - rz * hw;
    track.positions[pOff + 3] = x + rx * hw;
    track.positions[pOff + 4] = 0.013;
    track.positions[pOff + 5] = z + rz * hw;

    track.uvs[uOff + 0] = 0;
    track.uvs[uOff + 1] = idx * 0.25;
    track.uvs[uOff + 2] = 1;
    track.uvs[uOff + 3] = idx * 0.25;

    track.birthTimes[bOff + 0] = nowSec;
    track.birthTimes[bOff + 1] = nowSec;

    track.count++;
    track.lastX = x;
    track.lastZ = z;
    track.hasLast = true;

    track.geo.attributes.position.needsUpdate = true;
    track.geo.attributes.uv.needsUpdate = true;
    track.geo.attributes.aBirth.needsUpdate = true;
    track.geo.setDrawRange(0, Math.max(0, (track.count - 1) * 6));
    track.mesh.visible = track.count > 1;
  }

  // --------------------------------------------------------------------------
  // 5. POOLED INSTANCED METALLIC CASTER SPARK FOUNTAIN (96 Streaks!)
  // --------------------------------------------------------------------------
  const MAX_SPARKS = 96;
  const sparkGeo = new THREE.BoxGeometry(0.034, 0.034, 0.44);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparkInst = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
  sparkInst.visible = false;
  sparkInst.frustumCulled = false;
  sparkInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(sparkInst);

  const sparks = Array.from({ length: MAX_SPARKS }, () => ({
    alive: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.4, scale: 1,
  }));
  let sparkCursor = 0;
  const _colEmeraldSpark = new THREE.Color(0x6aff3b);
  const _colGoldSpark = new THREE.Color(0xffbe3b);
  const _colWhiteSpark = new THREE.Color(0xfff7dc);
  const _colCyanSpark = new THREE.Color(0x14e8ff);

  function spawnSpark(x, y, z, vx, vy, vz, life, color) {
    const idx = sparkCursor;
    sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
    const s = sparks[idx];
    s.alive = true;
    s.x = x; s.y = y; s.z = z;
    s.vx = vx; s.vy = vy; s.vz = vz;
    s.age = 0;
    s.life = life;
    s.scale = 0.72 + Math.random() * 0.78;
    sparkInst.setColorAt(idx, color);
    if (sparkInst.instanceColor) sparkInst.instanceColor.needsUpdate = true;
  }

  // --------------------------------------------------------------------------
  // 6. POOLED INSTANCED MULTI-MATERIAL OFFICE SHRAPNEL (48 Shards & T5T Memos!)
  // --------------------------------------------------------------------------
  const MAX_SHRAPNEL = 48;
  const shrapnelGeo = new THREE.OctahedronGeometry(0.24, 0);
  shrapnelGeo.scale(1.35, 0.22, 0.85);
  const shrapnelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x104a24,
    emissiveIntensity: 0.65,
    roughness: 0.20,
    metalness: 0.65,
  });
  const shrapnelInst = new THREE.InstancedMesh(shrapnelGeo, shrapnelMat, MAX_SHRAPNEL);
  shrapnelInst.visible = false;
  shrapnelInst.frustumCulled = false;
  shrapnelInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(shrapnelInst);

  const SHRAPNEL_PALETTE = [
    new THREE.Color(0x28ff66), // Shattered $VRDT emerald OLED glass
    new THREE.Color(0x1a2028), // Obsidian marble splinter
    new THREE.Color(0xc8d4dc), // Brushed titanium / chrome caster ring
    new THREE.Color(0xf2efe8), // Flying T5T quarterly memo sheet
    new THREE.Color(0xff9c38), // Molten thermal oven fragment
  ];

  const shrapnelPool = Array.from({ length: MAX_SHRAPNEL }, () => ({
    alive: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0,
    rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0, age: 0, life: 1.2, scale: 1,
  }));
  let shrapnelCursor = 0;

  function spawnShrapnelBurst(cx, cy, cz, heading, count, overclocked) {
    for (let i = 0; i < count; i++) {
      const idx = shrapnelCursor;
      shrapnelCursor = (shrapnelCursor + 1) % MAX_SHRAPNEL;
      const p = shrapnelPool[idx];
      const ang = heading + (Math.random() - 0.5) * 1.45;
      const spd = (10.0 + Math.random() * 12.5) * (overclocked ? 1.2 : 1.0);
      p.alive = true;
      p.x = cx + (Math.random() - 0.5) * 1.1;
      p.y = cy + Math.random() * 0.6;
      p.z = cz + (Math.random() - 0.5) * 1.1;
      p.vx = fwdX(ang) * spd;
      p.vy = 3.2 + Math.random() * 5.2;
      p.vz = fwdZ(ang) * spd;
      p.rx = Math.random() * TWO_PI;
      p.ry = Math.random() * TWO_PI;
      p.rz = Math.random() * TWO_PI;
      p.vrx = (Math.random() - 0.5) * 16;
      p.vry = (Math.random() - 0.5) * 16;
      p.vrz = (Math.random() - 0.5) * 16;
      p.age = 0;
      p.life = 0.95 + Math.random() * 0.7;
      p.scale = 0.65 + Math.random() * 0.95;
      shrapnelInst.setColorAt(idx, SHRAPNEL_PALETTE[idx % SHRAPNEL_PALETTE.length]);
    }
    if (shrapnelInst.instanceColor) shrapnelInst.instanceColor.needsUpdate = true;
  }

  // --------------------------------------------------------------------------
  // 7. PRESSURIZED THERMAL STEAM-VENT PLUMES (Honest Recovery Tell!)
  // --------------------------------------------------------------------------
  const MAX_STEAM = 24;
  const steamGeo = new THREE.IcosahedronGeometry(0.28, 1);
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xd8fff0,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const steamInst = new THREE.InstancedMesh(steamGeo, steamMat, MAX_STEAM);
  steamInst.visible = false;
  steamInst.frustumCulled = false;
  steamInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(steamInst);

  const steamPool = Array.from({ length: MAX_STEAM }, () => ({
    alive: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.7, scale: 1,
  }));
  let steamCursor = 0;

  function spawnSteamPuff(x, y, z) {
    const p = steamPool[steamCursor];
    steamCursor = (steamCursor + 1) % MAX_STEAM;
    const ang = Math.random() * TWO_PI;
    const spd = 1.4 + Math.random() * 1.8;
    p.alive = true;
    p.x = x + Math.cos(ang) * 0.35;
    p.y = y;
    p.z = z + Math.sin(ang) * 0.35;
    p.vx = Math.cos(ang) * spd;
    p.vy = 1.1 + Math.random() * 1.4;
    p.vz = Math.sin(ang) * spd;
    p.age = 0;
    p.life = 0.55 + Math.random() * 0.35;
    p.scale = 0.45;
  }

  // Hide all pooled instances cleanly on init
  _mat4.makeScale(0, 0, 0);
  for (let i = 0; i < MAX_SPARKS; i++) sparkInst.setMatrixAt(i, _mat4);
  for (let i = 0; i < MAX_SHRAPNEL; i++) shrapnelInst.setMatrixAt(i, _mat4);
  for (let i = 0; i < MAX_STEAM; i++) steamInst.setMatrixAt(i, _mat4);
  sparkInst.instanceMatrix.needsUpdate = true;
  shrapnelInst.instanceMatrix.needsUpdate = true;
  steamInst.instanceMatrix.needsUpdate = true;

  // --------------------------------------------------------------------------
  // 8. PERIMETER WALL-RICOCHET GLASS SPIDERWEB + SHOCK-RING MESH (Custom GLSL!)
  // --------------------------------------------------------------------------
  const wallGeo = new THREE.PlaneGeometry(5.6, 5.6);
  const wallMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAge: { value: 10.0 },
      uDuration: { value: 0.95 },
      uColorCore: { value: new THREE.Color(0xfff6d2) },
      uColorRing: { value: new THREE.Color(0xffb830) },
      uColorGlass: { value: new THREE.Color(0x4cff1a) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uAge;
      uniform float uDuration;
      uniform vec3 uColorCore;
      uniform vec3 uColorRing;
      uniform vec3 uColorGlass;
      varying vec2 vUv;

      void main() {
        if (uAge >= uDuration) discard;
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float t = clamp(uAge / uDuration, 0.0, 1.0);
        float ang = atan(p.y, p.x);

        // Expanding perimeter shockwave ring
        float ringR = mix(0.12, 0.94, 1.0 - pow(1.0 - t, 2.5));
        float ring = smoothstep(0.11, 0.0, abs(r - ringR)) * (1.0 - t * 0.75);

        // Radial shattered glass spiderweb spokes + concentric stress rings
        float spokes = smoothstep(0.055, 0.0, abs(sin(ang * 7.0 + r * 1.4))) * smoothstep(0.95, 0.12, r);
        float webRings = smoothstep(0.035, 0.0, abs(fract(r * 4.5) - 0.5)) * smoothstep(0.88, 0.15, r);
        float web = max(spokes, webRings * 0.7) * (1.0 - smoothstep(0.35, 1.0, t));

        // Central molten impact core flash
        float swell = smoothstep(0.0, 0.08, t);
        float core = smoothstep(0.38, 0.0, r) * exp(-t * 5.0);

        vec3 col = uColorGlass * web * 1.7 + uColorRing * ring * 2.4 + uColorCore * core * 1.8;
        float alpha = clamp((web * 0.75 + ring * 1.15 + core * 1.2) * (1.0 - t), 0.0, 1.0) * swell;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const wallImpactMesh = new THREE.Mesh(wallGeo, wallMat);
  wallImpactMesh.visible = false;
  wallImpactMesh.frustumCulled = false;
  root.add(wallImpactMesh);

  let wallImpactAge = 10.0;
  function triggerWallImpact(x, y, z, nx, nz) {
    wallImpactAge = 0;
    wallImpactMesh.visible = true;
    wallImpactMesh.position.set(x + nx * 0.08, y, z + nz * 0.08);
    wallImpactMesh.rotation.set(0, Math.atan2(nx, nz), 0);
    wallMat.uniforms.uAge.value = 0;
  }

  let elapsed = 0;
  let lastShrapnelCount = 0;
  let lastRicocheted = false;
  let steamTimer = 0;

  const instance = {
    group: root,

    /** Direct VFX EventBus hook called by src/render/vfx.js handleVfxCue()! */
    handleVfxEvent(rawKind, payload = {}) {
      const k = String(rawKind || '').toLowerCase();
      const px = payload.x ?? payload.pos?.x ?? 0;
      const py = payload.y ?? payload.pos?.y ?? 0.65;
      const pz = payload.z ?? payload.pos?.z ?? 0;
      const yaw = payload.yaw ?? 0;

      if (k === 'caster_drift_shrapnel_fan') {
        spawnShrapnelBurst(px, py, pz, yaw, payload.overclocked ? 18 : 12, Boolean(payload.overclocked));
      } else if (k === 'caster_drift_wall_ricochet') {
        triggerWallImpact(px, Math.max(0.95, py), pz, payload.nx ?? 0, payload.nz ?? 1);
        spawnShrapnelBurst(px, 0.9, pz, yaw, 14, true);
      } else if (k.includes('busbar_railgun')) {
        // SYNERGY 2: BUSBAR RAILGUN (Server Rack + Caster Drift) — incandescent copper-gold railgun burst!
        spawnShrapnelBurst(px, 1.0, pz, yaw, 24, true);
        for (let i = 0; i < 36; i++) {
          const ang = yaw + (Math.random() - 0.5) * 0.95;
          const spd = 12 + Math.random() * 18;
          spawnSpark(px, 0.85, pz, fwdX(ang) * spd, 1.2 + Math.random() * 4.5, fwdZ(ang) * spd, 0.42, i % 2 === 0 ? _colGoldSpark : _colEmeraldSpark);
        }
      } else if (k === 'caster_drift_plow_impact' || k === 'caster_drift_whip_impact') {
        const cnt = k.includes('whip') ? 22 : 14;
        for (let i = 0; i < cnt; i++) {
          const ang = Math.random() * TWO_PI;
          const spd = 5 + Math.random() * 11;
          spawnSpark(px, py, pz, Math.cos(ang) * spd, 2.0 + Math.random() * 5.0, Math.sin(ang) * spd, 0.36, payload.isRollCatch ? _colGoldSpark : _colWhiteSpark);
        }
      }
    },

    update(dt, state = {}) {
      elapsed += dt;
      laneMat.uniforms.uTime.value = elapsed;
      coneMat.uniforms.uTime.value = elapsed;
      whipMat.uniforms.uTime.value = elapsed;
      leftTrack.mat.uniforms.uTime.value = elapsed;
      rightTrack.mat.uniforms.uTime.value = elapsed;
      wallMat.uniforms.uTime.value = elapsed;
      if (wallImpactAge < 1.2) {
        wallImpactAge += dt;
        wallMat.uniforms.uAge.value = wallImpactAge;
        wallImpactMesh.visible = wallImpactAge < wallMat.uniforms.uDuration.value;
      }

      const boss = state?.boss || state;
      const ds = boss?.driftState || null;
      const chairModel = state?.chairModel || ctx.chairModel;

      // Drive @21 Chair Rig directly if available!
      if (chairModel && typeof chairModel.setDriftState === 'function') {
        if (ds && ds.active) {
          chairModel.setDriftState({
            active: true,
            intensity: ds.intensity,
            bankAngle: ds.bankAngle,
            slipYaw: ds.slipYaw,
            squat: ds.squat,
            sparkBurst: ds.sparkBurst,
            underglowHeat: ds.underglowHeat,
          });
        } else {
          chairModel.setDriftState({
            active: false, intensity: 0, bankAngle: 0, slipYaw: 0, squat: 0, sparkBurst: 0, underglowHeat: 0,
          });
        }
      }

      if (ds && ds.active && boss) {
        const bx = getBossX(boss);
        const bz = getBossZ(boss);
        const heading = ds.heading ?? getBossYaw(boss);
        const fx = fwdX(heading);
        const fz = fwdZ(heading);
        const rx = rightX(heading);
        const rz = rightZ(heading);

        // 1. Live Floor Drift Corridor Telegraph (SPOOL)
        if (ds.subStage === 'SPOOL') {
          laneMesh.visible = true;
          laneMesh.position.set(bx, 0, bz);
          laneMesh.rotation.set(0, heading, 0);
          laneMat.uniforms.uProgress.value = ds.spoolProgress;
          laneMat.uniforms.uOpacity.value = Math.min(0.88, laneMat.uniforms.uOpacity.value + dt * 9);
          laneMat.uniforms.uOverclock.value += ((ds.overclocked ? 1 : 0) - laneMat.uniforms.uOverclock.value) * Math.min(1, dt * 9);
          laneMat.uniforms.uSnap.value += clamp((ds.releaseFlash || 0) - laneMat.uniforms.uSnap.value, -dt * 5, dt * 9);
          // As long as the chair really gets, and bent the way the player steers
          const reach = (ds.overclocked ? LANE_REACH_OVERCLOCK : LANE_REACH_BASE) / 17.5;
          laneMesh.scale.z = laneMat.uniforms.uProgress.value > 0.08 ? lerp(laneMesh.scale.z, reach, dt * 12) : reach;
          laneMat.uniforms.uCurve.value = lerp(laneMat.uniforms.uCurve.value, (ds.steer || 0) * (ds.overclocked ? 1.05 : 0.65), dt * 12);

          const spoolSparks = ds.overclocked ? 4 : 2;
          for (let i = 0; i < spoolSparks; i++) {
            const side = (Math.random() - 0.5) * 0.9;
            spawnSpark(
              bx - fx * 0.35 + rx * side, 0.08, bz - fz * 0.35 + rz * side,
              -fx * (6 + Math.random() * 6) + rx * (Math.random() - 0.5) * 3.5,
              1.6 + Math.random() * 2.8,
              -fz * (6 + Math.random() * 6) + rz * (Math.random() - 0.5) * 3.5,
              0.24 + Math.random() * 0.18,
              ds.overclocked ? _colGoldSpark : _colEmeraldSpark
            );
          }
        } else {
          laneMat.uniforms.uOpacity.value = Math.max(0, laneMat.uniforms.uOpacity.value - dt * 3.6);
          laneMesh.visible = laneMat.uniforms.uOpacity.value > 0.01;
        }

        // 2. Volumetric Mach-Cone Slipstream Shell (BULLDOZE!)
        if (ds.subStage === 'BULLDOZE') {
          slipstreamMesh.visible = true;
          slipstreamMesh.position.set(bx, 0, bz);
          slipstreamMesh.rotation.set(0, heading, ds.bankAngle * 0.5);
          coneMat.uniforms.uOpacity.value = lerp(coneMat.uniforms.uOpacity.value, 0.85, dt * 14);
          coneMat.uniforms.uOverclock.value += ((ds.overclocked ? 1 : 0) - coneMat.uniforms.uOverclock.value) * Math.min(1, dt * 9);
        } else {
          coneMat.uniforms.uOpacity.value = Math.max(0, coneMat.uniforms.uOpacity.value - dt * 3.6);
          slipstreamMesh.visible = coneMat.uniforms.uOpacity.value > 0.01;
        }

        // 3. Twin Molten Caster Gouge Ribbons + Rooster-Tail Sparks
        if (ds.subStage === 'BULLDOZE' || ds.subStage === 'WHIP_CUE' || ds.subStage === 'WHIP_ACTIVE') {
          const trackYaw = heading + (ds.slipYaw || 0) * 0.45;
          const trx = rightX(trackYaw);
          const trz = rightZ(trackYaw);
          pushTrackPoint(leftTrack, bx - trx * CASTER_TRACK_SPACING, bz - trz * CASTER_TRACK_SPACING, trx, trz, elapsed);
          pushTrackPoint(rightTrack, bx + trx * CASTER_TRACK_SPACING, bz + trz * CASTER_TRACK_SPACING, trx, trz, elapsed);

          const burstCount = ds.subStage === 'BULLDOZE' ? 3 : 6;
          for (let i = 0; i < burstCount; i++) {
            const isSideSkid = ds.subStage !== 'BULLDOZE';
            const outDir = isSideSkid ? ds.whipDir : (i % 2 === 0 ? 1 : -1);
            const sx = bx + rx * outDir * 0.48;
            const sz = bz + rz * outDir * 0.48;
            const svx = (-fx * 6.5 + rx * outDir * (isSideSkid ? 10.5 : 3.2)) + (Math.random() - 0.5) * 2.5;
            const svz = (-fz * 6.5 + rz * outDir * (isSideSkid ? 10.5 : 3.2)) + (Math.random() - 0.5) * 2.5;
            const col = ds.hydroplaned && i === 0
              ? _colCyanSpark
              : (isSideSkid ? _colWhiteSpark : (ds.overclocked ? _colGoldSpark : _colEmeraldSpark));
            spawnSpark(sx, 0.09, sz, svx, 1.8 + Math.random() * 3.8, svz, 0.26 + Math.random() * 0.24, col);
          }
        } else {
          leftTrack.hasLast = false;
          rightTrack.hasLast = false;
        }

        // 4. Shrapnel Overdrive 3D Debris Burst
        if (ds.shrapnelBurstsFired > lastShrapnelCount) {
          lastShrapnelCount = ds.shrapnelBurstsFired;
          spawnShrapnelBurst(bx + fx * 1.1, 0.7, bz + fz * 1.1, heading, ds.overclocked ? 18 : 12, ds.overclocked);
        } else if (ds.shrapnelBurstsFired === 0) {
          lastShrapnelCount = 0;
        }

        // 5. Perimeter Wall-Ricochet Spark Explosion & Glass Spiderweb Flash!
        if (ds.ricocheted && !lastRicocheted && ds.ricochetPoint) {
          lastRicocheted = true;
          const rp = ds.ricochetPoint;
          triggerWallImpact(rp.x, 1.35, rp.z, rp.nx, rp.nz);
          if (chairModel && typeof chairModel.emitSparkBurst === 'function') {
            chairModel.emitSparkBurst(36, 1.8, _dir.set(rp.nx, 0.4, rp.nz));
          }
          if (ctx.vfx && typeof ctx.vfx.spawnShockwave === 'function') {
            ctx.vfx.spawnShockwave({ pos: { x: rp.x, y: 0.2, z: rp.z }, radius: 4.0, color: 0xffc845 });
          }
          for (let i = 0; i < 28; i++) {
            const ang = Math.atan2(rp.nx, rp.nz) + (Math.random() - 0.5) * 1.8;
            const spd = 7 + Math.random() * 14;
            spawnSpark(rp.x, 0.55, rp.z, fwdX(ang) * spd, 2.5 + Math.random() * 6.0, fwdZ(ang) * spd, 0.45, _colWhiteSpark);
          }
          spawnShrapnelBurst(rp.x, 0.85, rp.z, Math.atan2(rp.nx, rp.nz), 14, true);
        } else if (!ds.ricocheted) {
          lastRicocheted = false;
        }

        // 6. Power-Slide 148-deg Broadside Crescent Telegraph & Plasma Sweep!
        if (ds.subStage === 'WHIP_CUE' || ds.subStage === 'WHIP_ACTIVE') {
          whipMesh.visible = true;
          whipMesh.position.set(bx, 0.04, bz);
          const whipCenterYaw = wrapAngle(heading + ds.whipDir * Math.PI * 0.60);
          whipMesh.rotation.set(0, whipCenterYaw, 0);
          whipMat.uniforms.uWhipDir.value = ds.whipDir;
          if (ds.subStage === 'WHIP_CUE') {
            whipMat.uniforms.uProgress.value = ds.whipProgress;
            whipMat.uniforms.uOpacity.value = Math.min(0.85, whipMat.uniforms.uOpacity.value + dt * 9);
          } else {
            whipMat.uniforms.uProgress.value = Math.min(2.0, whipMat.uniforms.uProgress.value + dt * 5.2);
            whipMat.uniforms.uOpacity.value = Math.min(1, whipMat.uniforms.uOpacity.value + dt * 9);
          }
        } else {
          whipMat.uniforms.uOpacity.value = Math.max(0, whipMat.uniforms.uOpacity.value - dt * 3.6);
          whipMesh.visible = whipMat.uniforms.uOpacity.value > 0.01;
        }

        // 7. Pressurized Thermal Steam Plumes during Honest Recovery
        if (ds.steamVenting) {
          steamTimer += dt;
          if (steamTimer >= 0.045) {
            steamTimer = 0;
            spawnSteamPuff(bx, 0.25, bz);
          }
        }
      } else {
        laneMat.uniforms.uOpacity.value = Math.max(0, laneMat.uniforms.uOpacity.value - dt * 3.6);
        laneMesh.visible = laneMat.uniforms.uOpacity.value > 0.01;
        coneMat.uniforms.uOpacity.value = Math.max(0, coneMat.uniforms.uOpacity.value - dt * 3.6);
        slipstreamMesh.visible = coneMat.uniforms.uOpacity.value > 0.01;
        whipMat.uniforms.uOpacity.value = Math.max(0, whipMat.uniforms.uOpacity.value - dt * 3.6);
        whipMesh.visible = whipMat.uniforms.uOpacity.value > 0.01;
        leftTrack.hasLast = false;
        rightTrack.hasLast = false;
        lastShrapnelCount = 0;
        lastRicocheted = false;
      }

      // Auto-hide cooled-out molten tracks so idle draw calls = 0!
      if (leftTrack.count > 1 && elapsed - leftTrack.birthTimes[(leftTrack.count - 1) * 2] > 7.6) {
        leftTrack.count = 0; leftTrack.geo.setDrawRange(0, 0); leftTrack.mesh.visible = false;
      }
      if (rightTrack.count > 1 && elapsed - rightTrack.birthTimes[(rightTrack.count - 1) * 2] > 7.6) {
        rightTrack.count = 0; rightTrack.geo.setDrawRange(0, 0); rightTrack.mesh.visible = false;
      }

      // Tick Pooled Sparks (0 draw calls when idle!)
      let sparksDirty = false;
      let anySparkAlive = false;
      for (let i = 0; i < MAX_SPARKS; i++) {
        const s = sparks[i];
        if (!s.alive) continue;
        sparksDirty = true;
        s.age += dt;
        if (s.age >= s.life) {
          s.alive = false;
          _mat4.makeScale(0, 0, 0);
          sparkInst.setMatrixAt(i, _mat4);
          continue;
        }
        anySparkAlive = true;
        s.vy -= 12.5 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        if (s.y < 0.03) {
          s.y = 0.03;
          s.vy = Math.abs(s.vy) * 0.42;
          s.vx *= 0.78;
          s.vz *= 0.78;
        }
        const fade = 1.0 - s.age / s.life;
        _pos.set(s.x, s.y, s.z);
        _dir.set(s.vx, s.vy, s.vz);
        const speed = _dir.length();
        if (speed > 0.01) {
          _dir.multiplyScalar(1 / speed);
          // Align spark streak's long +Z axis directly with true velocity vector!
          _quat.setFromUnitVectors(_fwdZ, _dir);
        }
        _scale.set(s.scale * fade, s.scale * fade, s.scale * (0.6 + speed * 0.09) * fade);
        _mat4.compose(_pos, _quat, _scale);
        sparkInst.setMatrixAt(i, _mat4);
      }
      if (sparksDirty) sparkInst.instanceMatrix.needsUpdate = true;
      sparkInst.visible = anySparkAlive;

      // Tick Pooled Shrapnel Shards (0 draw calls when idle!)
      let shrapDirty = false;
      let anyShrapAlive = false;
      for (let i = 0; i < MAX_SHRAPNEL; i++) {
        const p = shrapnelPool[i];
        if (!p.alive) continue;
        shrapDirty = true;
        p.age += dt;
        if (p.age >= p.life) {
          p.alive = false;
          _mat4.makeScale(0, 0, 0);
          shrapnelInst.setMatrixAt(i, _mat4);
          continue;
        }
        anyShrapAlive = true;
        p.vy -= 14.0 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        p.rz += p.vrz * dt;
        if (p.y < 0.06) {
          p.y = 0.06;
          p.vy = Math.abs(p.vy) * 0.38;
          p.vx *= 0.72;
          p.vz *= 0.72;
          p.vrx *= 0.65;
          p.vrz *= 0.65;
        }
        const fade = 1.0 - Math.max(0, (p.age - p.life * 0.7) / (p.life * 0.3));
        _pos.set(p.x, p.y, p.z);
        _euler.set(p.rx, p.ry, p.rz);
        _quat.setFromEuler(_euler);
        _scale.setScalar(p.scale * fade);
        _mat4.compose(_pos, _quat, _scale);
        shrapnelInst.setMatrixAt(i, _mat4);
      }
      if (shrapDirty) shrapnelInst.instanceMatrix.needsUpdate = true;
      shrapnelInst.visible = anyShrapAlive;

      // Tick Pooled Steam Plumes (0 draw calls when idle!)
      let steamDirty = false;
      let anySteamAlive = false;
      for (let i = 0; i < MAX_STEAM; i++) {
        const p = steamPool[i];
        if (!p.alive) continue;
        steamDirty = true;
        p.age += dt;
        if (p.age >= p.life) {
          p.alive = false;
          _mat4.makeScale(0, 0, 0);
          steamInst.setMatrixAt(i, _mat4);
          continue;
        }
        anySteamAlive = true;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vx *= 0.94;
        p.vz *= 0.94;
        const t = p.age / p.life;
        const sz = lerp(0.35, 1.45, t) * (1.0 - t * 0.75);
        _pos.set(p.x, p.y, p.z);
        _quat.identity();
        _scale.setScalar(Math.max(0.001, sz));
        _mat4.compose(_pos, _quat, _scale);
        steamInst.setMatrixAt(i, _mat4);
      }
      if (steamDirty) steamInst.instanceMatrix.needsUpdate = true;
      steamInst.visible = anySteamAlive;
    },

    reset() {
      leftTrack.count = 0; leftTrack.hasLast = false; leftTrack.geo.setDrawRange(0, 0); leftTrack.mesh.visible = false;
      rightTrack.count = 0; rightTrack.hasLast = false; rightTrack.geo.setDrawRange(0, 0); rightTrack.mesh.visible = false;
      laneMesh.visible = false;
      slipstreamMesh.visible = false;
      whipMesh.visible = false;
      wallImpactMesh.visible = false;
      sparkInst.visible = false;
      shrapnelInst.visible = false;
      steamInst.visible = false;
      wallImpactAge = 10.0;
      lastShrapnelCount = 0;
      lastRicocheted = false;
    },

    dispose() {
      if (root.parent) root.parent.remove(root);
      laneGeo.dispose(); laneMat.dispose();
      coneGeo.dispose(); coneMat.dispose();
      whipGeo.dispose(); whipMat.dispose();
      wallGeo.dispose(); wallMat.dispose();
      leftTrack.geo.dispose();
      rightTrack.geo.dispose();
      sharedTrackMat.dispose();
      sparkGeo.dispose(); sparkMat.dispose();
      shrapnelGeo.dispose(); shrapnelMat.dispose();
      steamGeo.dispose(); steamMat.dispose();
    },
  };

  if (ctx) ctx._casterDriftVisuals = instance;
  return instance;
}

/** Called every render frame by src/render/vfx.js (`VFXSystem.update`)! */
export function updateVisuals(THREE, ctx, simState, dt) {
  if (!ctx) return;
  if (!ctx._casterDriftVisuals) createVisuals(THREE, ctx);
  ctx._casterDriftVisuals.update(dt || 1 / 60, simState);
}

/** Called on cleanup by src/render/vfx.js (`VFXSystem.unregisterPluginVisuals`)! */
export function disposeVisuals(_THREE, ctx) {
  if (ctx?._casterDriftVisuals) {
    ctx._casterDriftVisuals.dispose();
    ctx._casterDriftVisuals = null;
  }
}

attack.createVisuals = createVisuals;
attack.updateVisuals = updateVisuals;
attack.disposeVisuals = disposeVisuals;
attack.TUNING = TUNING;
attack.applySpecTuning = applySpecTuning;

export default attack;
