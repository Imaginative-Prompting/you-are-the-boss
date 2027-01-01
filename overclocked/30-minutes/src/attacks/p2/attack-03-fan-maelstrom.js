/**
 * src/attacks/p2/attack-03-fan-maelstrom.js
 * Phase 2 Attack #03 — SIX-WING COOLING MAELSTROM
 * Owner: Session 41 (@attacks2)
 *
 * Signature Reverse-Soulslike Vortex Control & 2-Beat Thermal Runaway Attack
 * for Mercer, Overclocked Singularity (6-winged liquid-cooled Silicon Seraph).
 *
 * PURE NATIVE ES MODULE (.js):
 * - ZERO top-level `three` or DOM/window imports (100% safe for headless Node 24 balance sims!).
 * - All 3D shaders, instanced debris, and VFX live inside `createVisuals(THREE, ctx)` /
 *   `updateVisuals(THREE, ctx, state, dt)` / `disposeVisuals(THREE, ctx)`, invoked only in browser.
 * - Tuned strictly to `notes/soulslike-combat-spec.md`, `notes/art-direction-bible.md`,
 *   `notes/combat-controls-charter.md`, and `notes/ceo-parody-bible.md`.
 * - 100% Trademark-Clean (Verdant Silicon / VGX-7200 / KeyPulse / WorkLink / 135 kW).
 *
 * MECHANICS SUMMARY:
 * 1. SPOOL TELEGRAPH (0.00s - 0.24s): 6 GPU radiator wings fold forward into a hexagonal
 *    intake shroud; floor intake chevrons & 6 spiral lanes (R=14.0m) warn of imminent pull.
 * 2. CYCLONIC SUCTION + HOLD-TO-OVERCLOCK (0.24s - 0.52s base; HOLD up to +0.62s!):
 *    - Reverse-pitch turbo-fans drag employees (and retreating Espresso Flask healers!)
 *      inward along a Coriolis spiral while shredding sprint/guard stamina against the gale.
 *    - Holding STRIKE past base duration ramps TDP from 100% -> 135 kW OVERCLOCK
 *      (Verdant Emerald -> Copper Amber -> Incandescent White-Gold), increasing pull force
 *      +38%, firing light cyclonic debris-whip ticks, and DELAYING detonation to brutally
 *      roll-catch WorkLink veterans who memorized base timing!
 * 3. COMPRESSION RELEASE GLINT (final 0.10s before active): Hard fan brake + pitch reversal,
 *    wings clamp tight ('cocoon'), sharp contracting gold-white ring & audio snap — fair visual
 *    dodge cue for human-like AI & players!
 * 4. 2-BEAT THERMAL RUNAWAY DETONATION (Beats spaced +0.50s > 0.40s max roll i-frames!):
 *    - Beat A (t = 0.00s): Core Vapor-Chamber Blast (R = 5.8m), heavy guard-break, prop launch,
 *      and Espresso Flask shatter on heal-intercept!
 *    - Beat B (t = +0.50s): Delayed Outer Exhaust Annulus (R = 5.0m..11.8m, height 0.85m jumpable)
 *      + 6 blazing wing-aligned supersonic exhaust lances (60 deg intervals locked to Mercer's yaw).
 *      Punishes outward panic-rolls while rewarding skilled INWARD rolls into the calm cryo-steam eye!
 * 5. THERMAL VENT RECOVERY (0.84s base / 0.96s overclocked): Wings hang splayed hissing white
 *    coolant vapor — clear, fair Soulslike punish window; 6-petal heatsink brand cools on floor.
 * 6. THERMAL DUMP FEINT (onFeint) & POISE STALL (onStaggerCancel): Canceling early puffs a crisp
 *    steam fakeout to bait panic-rolls and poison WorkLink learning; poise-breaks abort hover cleanly.
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

// ============================================================================
// TUNABLE COMBAT CONSTANTS (Synced 1:1 to notes/soulslike-combat-spec.md)
// ============================================================================

export const MAELSTROM_CONFIG = Object.freeze({
  id: 'p2_fan_maelstrom',
  name: 'Six-Wing Cooling Maelstrom',
  shortName: 'Cooling Maelstrom',
  phase: 2,
  slot: ATTACK_SLOTS.LIGHT_HOLD, // Reconciles cleanly with both contracts/attack.js & p2/registry.js (STRIKE_HOLD)
  charterSlot: 'slot1_hold',
  p2Slot: 'STRIKE_HOLD',
  slotAliases: ['STRIKE_HOLD', 'slot1_hold', 'light_hold', ATTACK_SLOTS.LIGHT_HOLD, ATTACK_SLOTS.HEAVY_HOLD],

  // 60Hz Fixed-Timestep Timings (seconds)
  spoolSec: 0.24,                  // Pure visual/audio telegraph before suction begins (14f)
  windupSec: 0.62,                 // Base windup: 0.24s spool + 0.28s suction + 0.10s release glint
  releaseGlintSec: 0.10,           // Final 0.10s sharp compression flash (fair human/AI dodge cue)
  holdMinSec: 0.0,
  holdMaxSec: 0.62,                // Up to +0.62s Margit Overclock Hold delay (spec: 0 - 0.65s)
  activeSec: 0.68,                 // Covers Beat A (0.00-0.18s), 0.50s stagger, Beat B (0.50-0.68s)
  beatBDelaySec: 0.50,             // Strictly > 0.40s max Light Roll i-frames -> catches outward rolls!
  beatADurationSec: 0.18,
  beatBDurationSec: 0.18,
  recoverySec: 0.84,               // Base Thermal Vent opening (spec: 0.68 - 0.90s)
  overclockExtraRecoverySec: 0.12, // Extra vent time at full overclock -> 0.96s fair risk/reward

  // Economy & Anti-Spam
  cooldownSec: 5.2,
  heatCost: 22,
  overclockGain: 14,
  overclockCost: 0,

  // Spatial Geometry (meters, ARENA_RADIUS = 18.0m, wall = 17.6m)
  suctionRadius: 14.0,
  suctionInnerEye: 2.1,            // Stop pulling inside 2.1m so target doesn't clip through Mercer
  pullSpeedMin: 3.6,               // Pull m/s near outer rim (R=14m)
  pullSpeedMax: 7.4,               // Pull m/s near core rim (R=3m)
  pullTangentialRatio: 0.26,       // Coriolis cyclonic swirl component
  pullOverclockMult: 1.38,         // Max pull boost at 100% Overclock Hold
  pullIFrameScale: 0.22,           // Reduced pull during active roll i-frames (fair dodge-out!)
  staminaShredPerSec: 17.0,        // Extra stamina drain when sprinting/blocking against the gale
  staminaShredOverclock: 25.0,

  // Cyclonic Debris Micro-Whip (during extended suction)
  whipIntervalSec: 0.40,
  whipInnerRadius: 3.0,
  whipOuterRadius: 9.2,
  whipDamage: 20,
  whipStaminaDamage: 18,
  whipPoiseDamage: 10,

  // Beat A — Core Vapor-Chamber Blast (R = 0..5.8m)
  beatARadius: 5.8,
  beatADamage: 98,                 // Scales up to ~118 with Overclock Hold (spec: 95-130)
  beatAOverclockMult: 1.20,
  beatAStaminaDamage: 56,          // Guard-breaks turtles (spec: 55)
  beatAPoiseDamage: 55,
  beatAKnockback: 9.8,

  // Beat B — Delayed Outer Exhaust Annulus (R = 5.0..11.8m, height 0.85m jumpable!)
  beatBInnerRadius: 5.0,           // Safe inner cryo-steam eye R < 5.0m rewards inward roll!
  beatBOuterRadius: 11.8,
  beatBHeight: 0.85,               // Jumpable ground thermal shock-ring (spec: jump clears <0.9m)
  beatBDamage: 74,
  beatBStaminaDamage: 38,
  beatBPoiseDamage: 36,
  beatBKnockback: 7.6,

  // 6 Wing-Aligned Supersonic Exhaust Lances (at releaseYaw + k * PI/3)
  jetCount: 6,
  jetLength: 13.2,
  jetWidth: 1.25,
  jetDamage: 66,
  jetStaminaDamage: 34,
  jetPoiseDamage: 32,
  jetKnockback: 8.2,

  // Hover Elevation Choreography (meters above marble floor)
  baseHoverY: WORLD?.BOSS_P2_HOVER_Y ?? 0.6,
  suctionHoverY: 1.15,
  compressHoverY: 1.42,
  blastHoverY: 1.32,

  // Hitstop & Camera Feel
  hitstopCoreSec: 0.085,
  hitstopRollCatchSec: 0.120,
  hitstopGuardBreakSec: 0.115,
  trackingSpeedMult: 0.46,         // Smooth swivel during suction to aim the 6 exhaust lances
});

// Dry corporate satire lines (100% trademark-clean, zero forbidden terms)
const MAELSTROM_QUIPS = Object.freeze([
  'One hundred percent fan curve. Thermal ceiling is a mindset.',
  'Mandatory return to center.',
  'One hundred thirty-five kilowatts — feel the airflow!',
  'Intake first. Restructuring second.',
]);

// Idempotent per-scene handle cache (prevents duplicate 7-DC mounts if both VFXManager & P2Registry mount)
const _sceneVisualHandles = new WeakMap();

// Persistent fallback scratch for engines (e.g. GameEngine/BossController snapshots) that pass fresh ctx objects per tick
const _fallbackScratch = { _maelstrom: null };

// ============================================================================
// PURE SIMULATION HELPERS (ZERO THREE.JS / ZERO DOM)
// ============================================================================

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function getScratch(ctx) {
  if (ctx && ctx.boss && ctx.boss.activeAttack && ctx.boss.activeAttack.custom) {
    return ctx.boss.activeAttack.custom;
  }
  if (ctx && ctx.custom && typeof ctx.custom === 'object' && ctx.custom._maelstrom) {
    return ctx.custom;
  }
  if (ctx && ctx.scratch && typeof ctx.scratch === 'object' && ctx.scratch._maelstrom) {
    return ctx.scratch;
  }
  return _fallbackScratch;
}

function resetFallbackScratch(ctx) {
  const bag = getScratch(ctx);
  if (bag === _fallbackScratch) {
    _fallbackScratch._maelstrom = null;
  } else if (bag && bag._maelstrom) {
    bag._maelstrom = null;
  }
}

function ensureState(ctx) {
  const bag = getScratch(ctx);
  if (!bag._maelstrom) {
    bag._maelstrom = {
      subStage: 'SPOOL',          // 'SPOOL' | 'SUCTION' | 'COMPRESS' | 'BEAT_A' | 'BEAT_B' | 'VENT' | 'CANCELLED'
      overclockNorm: 0,           // 0..1 from Hold-Delay
      suctionTime: 0,
      whipTimer: 0,
      whipCount: 0,
      glintFired: false,
      suctionSfxFired: false,
      overclockSfxFired: false,
      beatAFired: false,
      beatBFired: false,
      ventSfxFired: false,
      lockedYaw: ctx?.boss?.yaw ?? 0,
      originX: ctx?.boss?.x ?? 0,
      originY: ctx?.boss?.y ?? MAELSTROM_CONFIG.baseHoverY,
      originZ: ctx?.boss?.z ?? 0,
      harvestedDebris: 0,
      targetPulledDist: 0,
      activeElapsed: 0,
      recoveryElapsed: 0,
      // Pose hints consumed by @22 model-p2.js & @23 boss-anim.js
      poseHint: {
        id: 'maelstrom_spool',
        wingFormation: 'maelstrom', // 'maelstrom' | 'cocoon' | 'x_flare' | 'normal'
        wingFormationBlend: 0.4,
        wingSpread: 0.55,
        wingFold: 0.4,
        fanSpeed: 2.2,
        wingFanRpmNorm: 0.35,
        coreCharge: 0.25,
        overheat: 0.15,
        heatGlow: 0.15,
        hoverOffsetY: 0.25,
        steamVent: 0.0,
      },
      // Fair visible-cue telemetry for @51 human-like AI & WorkLink call-learning
      aiCue: {
        attackId: MAELSTROM_CONFIG.id,
        kind: 'vortex_aoe',
        centerX: ctx?.boss?.x ?? 0,
        centerZ: ctx?.boss?.z ?? 0,
        suctionRadius: MAELSTROM_CONFIG.suctionRadius,
        coreBlastRadius: MAELSTROM_CONFIG.beatARadius,
        outerRingInner: MAELSTROM_CONFIG.beatBInnerRadius,
        outerRingOuter: MAELSTROM_CONFIG.beatBOuterRadius,
        outerRingJumpable: true,
        innerSafeEyeRadius: MAELSTROM_CONFIG.beatBInnerRadius - 0.3,
        isReleaseGlint: false,
        overclockNorm: 0,
        detonationEtaSec: MAELSTROM_CONFIG.windupSec,
        beatBEtaSec: MAELSTROM_CONFIG.windupSec + MAELSTROM_CONFIG.beatBDelaySec,
        recommendedCounter: 'roll_inward_on_glint',
      },
    };
  }
  return bag._maelstrom;
}

function pushPoseHint(ctx, st) {
  if (ctx && typeof ctx.setPoseHint === 'function') {
    ctx.setPoseHint(st.poseHint);
  } else if (ctx && ctx.boss) {
    ctx.boss.poseHint = st.poseHint;
  }
}

function safeEmitVfx(ctx, kind, payload) {
  if (ctx && typeof ctx.emitVfx === 'function') {
    ctx.emitVfx(kind, payload);
  }
}

function safeEmitSfx(ctx, id, opts) {
  if (ctx && typeof ctx.emitSfx === 'function') {
    ctx.emitSfx(id, opts);
  }
}

function safeSpawnTelegraph(ctx, spec) {
  if (ctx && typeof ctx.spawnTelegraph === 'function') {
    return ctx.spawnTelegraph(spec);
  }
  return null;
}

function safeSpawnHitbox(ctx, spec) {
  if (ctx && typeof ctx.spawnHitbox === 'function') {
    ctx.spawnHitbox(spec);
  }
}

function safeImpulseProps(ctx, x, z, radius, force) {
  if (ctx && typeof ctx.impulseProps === 'function') {
    ctx.impulseProps(x, z, radius, force);
  } else if (ctx && typeof ctx.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(x, z, radius, force);
  }
}

function safeSetHoverY(ctx, y) {
  if (ctx && typeof ctx.setBossHoverY === 'function') {
    ctx.setBossHoverY(y);
  } else if (ctx && ctx.boss) {
    ctx.boss.y = clamp(y, 0, 8.0);
  }
}

/**
 * Applies fair, smooth cyclonic intake suction to the target employee during Stage 2.
 * Respects roll i-frames, arena wall clamping, and never teleports or input-reads.
 */
function applyCyclonicSuction(ctx, st, dt) {
  const boss = ctx.boss;
  const target = ctx.target;
  if (!boss || !target || target.hp <= 0 || target.actionState === 'DEAD') return;

  const dx = boss.x - target.x;
  const dz = boss.z - target.z;
  const distSq = dx * dx + dz * dz;
  const maxR = MAELSTROM_CONFIG.suctionRadius;
  if (distSq > maxR * maxR || distSq < 0.0001) return;

  const dist = Math.sqrt(distSq);
  if (dist <= MAELSTROM_CONFIG.suctionInnerEye) return;

  // Unit vector pointing inward toward Mercer & clockwise tangential Coriolis swirl
  const invD = 1 / dist;
  const inX = dx * invD;
  const inZ = dz * invD;
  const tanX = -inZ;
  const tanZ = inX;

  // Distance falloff: strongest at mid-close range, noticeable even at 13.5m to punish healers
  const proximity = 1 - clamp(
    (dist - MAELSTROM_CONFIG.suctionInnerEye) / (maxR - MAELSTROM_CONFIG.suctionInnerEye),
    0,
    1
  );
  const overclockBoost = lerp(1.0, MAELSTROM_CONFIG.pullOverclockMult, st.overclockNorm);
  let pullSpeed =
    lerp(MAELSTROM_CONFIG.pullSpeedMin, MAELSTROM_CONFIG.pullSpeedMax, Math.pow(proximity, 0.72)) *
    overclockBoost;

  // Fair Soulslike roll counterplay: active roll i-frames resist 78% of wind drag!
  let extraStaminaDrain = 0;
  if (target.isInvulnerable) {
    pullSpeed *= MAELSTROM_CONFIG.pullIFrameScale;
  } else if (target.isBlocking) {
    // Bracing behind a greatshield resists 40% of pull at the cost of heavy stamina drain!
    pullSpeed *= 0.60;
    extraStaminaDrain = lerp(18, 28, st.overclockNorm);
  }

  // Extra stamina shred when sprinting/fighting outward against the Category-5 intake gale
  const radialOutVel = -(target.vx || 0) * inX - (target.vz || 0) * inZ;
  if (!target.isInvulnerable && radialOutVel > 1.2) {
    extraStaminaDrain = Math.max(
      extraStaminaDrain,
      lerp(MAELSTROM_CONFIG.staminaShredPerSec, MAELSTROM_CONFIG.staminaShredOverclock, st.overclockNorm)
    );
  }

  // Healers caught in suction are dragged slightly faster (1.18x) because they can't sprint!
  if (target.isHealing || target.actionState === 'HEALING') {
    pullSpeed *= 1.18;
  }

  const tangSpeed = pullSpeed * MAELSTROM_CONFIG.pullTangentialRatio;
  const moveX = (inX * pullSpeed + tanX * tangSpeed) * dt;
  const moveZ = (inZ * pullSpeed + tanZ * tangSpeed) * dt;

  // Apply gentle inward displacement clamped cleanly inside ARENA_WALL_RADIUS (17.6m)
  let nx = target.x + moveX;
  let nz = target.z + moveZ;
  const wallR = Math.min(17.6, (WORLD?.ARENA_RADIUS ?? 18.0) - 0.45);
  const r2 = nx * nx + nz * nz;
  if (r2 > wallR * wallR) {
    const sc = wallR / Math.sqrt(r2);
    nx *= sc;
    nz *= sc;
  }

  // Prevent pulling target past inner eye into boss body
  const ndx = boss.x - nx;
  const ndz = boss.z - nz;
  const nd = Math.hypot(ndx, ndz);
  if (nd < MAELSTROM_CONFIG.suctionInnerEye && nd > 0.0001) {
    const pushOut = (MAELSTROM_CONFIG.suctionInnerEye - nd) / nd;
    nx -= ndx * pushOut;
    nz -= ndz * pushOut;
  }

  target.x = nx;
  target.z = nz;
  st.targetPulledDist += Math.hypot(moveX, moveZ);

  // Also nudge velocity / stamina via Charter Sec 4 hook when available
  if (typeof ctx.applyTargetForce === 'function') {
    ctx.applyTargetForce(inX * pullSpeed * 0.35, inZ * pullSpeed * 0.35, extraStaminaDrain);
  } else if (extraStaminaDrain > 0 && typeof target.stamina === 'number') {
    target.stamina = Math.max(0, target.stamina - extraStaminaDrain * dt);
  }

  if (extraStaminaDrain > 0 && typeof target.staminaRegenDelay === 'number') {
    target.staminaRegenDelay = Math.max(target.staminaRegenDelay, 0.42);
  }
}

/**
 * Spawns Beat A: Core Vapor-Chamber 360-degree Thermal Runaway Detonation.
 */
function fireBeatA(ctx, st) {
  if (st.beatAFired) return;
  st.beatAFired = true;
  st.subStage = 'BEAT_A';

  const boss = ctx.boss;
  st.originX = boss?.x ?? st.originX;
  st.originY = boss?.y ?? MAELSTROM_CONFIG.blastHoverY;
  st.originZ = boss?.z ?? st.originZ;
  st.lockedYaw = boss?.yaw ?? st.lockedYaw;

  const overclockDmgMult = lerp(1.0, MAELSTROM_CONFIG.beatAOverclockMult, st.overclockNorm);
  const coreDamage = Math.round(MAELSTROM_CONFIG.beatADamage * overclockDmgMult);
  const coreRadius = MAELSTROM_CONFIG.beatARadius + st.overclockNorm * 0.55;

  // Claim declarative hitbox index 0 so GameEngine's post-onActive auto-spawn loop NEVER double-hits Beat A!
  const spawnedSet = ctx?.boss?.activeAttack?.spawnedHitboxIdx;
  const alreadyAutoSpawned0 = spawnedSet ? spawnedSet.has(0) : false;
  if (spawnedSet && typeof spawnedSet.add === 'function') spawnedSet.add(0);

  if (!alreadyAutoSpawned0) {
    safeSpawnHitbox(ctx, {
      shape: HITBOX_SHAPE.CYLINDER,
      x: st.originX,
      y: 0,
      z: st.originZ,
      yaw: st.lockedYaw,
      radius: coreRadius,
      height: 3.4,
      offsetForward: 0,
      offsetRight: 0,
      damage: coreDamage,
      staminaDamage: Math.round(MAELSTROM_CONFIG.beatAStaminaDamage * (1 + st.overclockNorm * 0.15)),
      poiseDamage: Math.round(MAELSTROM_CONFIG.beatAPoiseDamage * (1 + st.overclockNorm * 0.2)),
      knockback: MAELSTROM_CONFIG.beatAKnockback * (1 + st.overclockNorm * 0.18),
      damageType: DAMAGE_TYPE.THERMAL,
      unblockable: false,
      isGrab: false,
      destroysProps: true,
      durationSec: MAELSTROM_CONFIG.beatADurationSec,
      tag: 'maelstrom_core_blast',
    });
  } else if (st.overclockNorm >= 0.55) {
    // Declarative engine spawned base core; emit crisp Overclock thermal surge bonus!
    safeSpawnHitbox(ctx, {
      shape: HITBOX_SHAPE.RING,
      x: st.originX,
      y: 0,
      z: st.originZ,
      yaw: st.lockedYaw,
      innerRadius: 0.0,
      radius: coreRadius,
      height: 2.8,
      damage: Math.round(MAELSTROM_CONFIG.beatADamage * (overclockDmgMult - 1.0)),
      staminaDamage: 14,
      poiseDamage: 16,
      knockback: 3.0,
      damageType: DAMAGE_TYPE.THERMAL,
      destroysProps: true,
      durationSec: 0.12,
      tag: 'maelstrom_overclock_bonus',
    });
  }

  // Blast penthouse props violently outward in a 9.5-12m thermal shockwave!
  safeImpulseProps(ctx, st.originX, st.originZ, 9.5 + st.overclockNorm * 2.5, 16.0 + st.overclockNorm * 8.0);
  safeSetHoverY(ctx, MAELSTROM_CONFIG.blastHoverY);

  // Announce Beat B's delayed (+0.50s) Outer Exhaust Ring + 6 Jet Lanes telegraph clearly!
  const beatBSpec = {
    shape: TELEGRAPH_SHAPE.RING,
    x: st.originX,
    z: st.originZ,
    yaw: st.lockedYaw,
    innerRadius: MAELSTROM_CONFIG.beatBInnerRadius,
    radius: MAELSTROM_CONFIG.beatBOuterRadius,
    duration: MAELSTROM_CONFIG.beatBDelaySec,
    impactIn: MAELSTROM_CONFIG.beatBDelaySec,
    color: st.overclockNorm > 0.45 ? '#ff6b1a' : '#4cff1a',
    followBoss: false,
    isDelayed: true,
    safeZones: [{ kind: 'inner_eye', x: st.originX, z: st.originZ, radius: MAELSTROM_CONFIG.beatBInnerRadius - 0.3 }],
  };
  if (typeof ctx.publishAiTelegraph === 'function') {
    ctx.publishAiTelegraph(beatBSpec);
  } else {
    safeSpawnTelegraph(ctx, beatBSpec);
  }

  // Update pose + AI cue
  st.poseHint.id = 'maelstrom_blast_core';
  st.poseHint.wingFormation = 'x_flare';
  st.poseHint.wingFormationBlend = 1.0;
  st.poseHint.wingSpread = 1.55;
  st.poseHint.wingFold = -1.0;
  st.poseHint.fanSpeed = 7.8;
  st.poseHint.wingFanRpmNorm = -1.45;
  st.poseHint.coreCharge = 1.45;
  st.poseHint.overheat = 1.35;
  st.poseHint.heatGlow = 1.0;
  st.poseHint.hoverOffsetY = 0.72;
  pushPoseHint(ctx, st);

  st.aiCue.isReleaseGlint = false;
  st.aiCue.detonationEtaSec = 0;
  st.aiCue.beatBEtaSec = MAELSTROM_CONFIG.beatBDelaySec;

  // Audio, Camera Punch, Broadcast Jumbotron Shot & Shared VFX Cue
  safeEmitSfx(ctx, 'p2_03_maelstrom_blast', {
    x: st.originX,
    y: st.originY,
    z: st.originZ,
    volume: 1.0,
    pitch: lerp(1.0, 0.88, st.overclockNorm),
  });
  if (typeof ctx.addCameraTrauma === 'function') {
    ctx.addCameraTrauma(0.55 + st.overclockNorm * 0.25, 5.5 + st.overclockNorm * 3.0);
  }
  if (typeof ctx.requestBroadcastShot === 'function') {
    ctx.requestBroadcastShot('maelstrom_detonation_wide', {
      x: st.originX,
      z: st.originZ,
      overclock: st.overclockNorm,
    });
  }
  // Canonical VFXManager cue (`case 'maelstrom_blast'` in src/render/vfx.js!)
  safeEmitVfx(ctx, 'maelstrom_blast', {
    pos: { x: st.originX, y: 0.2, z: st.originZ },
    x: st.originX,
    y: st.originY,
    z: st.originZ,
    yaw: st.lockedYaw,
    scale: 1.0 + st.overclockNorm * 0.2,
    color: st.overclockNorm > 0.45 ? 0xff6b1a : 0x4cff1a,
    meta: { radius: coreRadius, dome: true, duration: 0.52, overclock: st.overclockNorm },
  });
}

/**
 * Spawns Beat B (+0.50s): Delayed Superheated Outer Exhaust Annulus (R = 5.0..11.8m, jumpable!)
 * PLUS 6 blazing supersonic exhaust lances aligned along Mercer's 6 Seraph wing axes.
 *
 * Catches outward panic-rolls cleanly while keeping R < 5.0m a fair inward-roll safe eye!
 */
function fireBeatB(ctx, st) {
  if (st.beatBFired) return;
  st.beatBFired = true;
  st.subStage = 'BEAT_B';

  // Claim declarative hitbox index 1 so GameEngine NEVER double-spawns Beat B!
  const spawnedSet = ctx?.boss?.activeAttack?.spawnedHitboxIdx;
  const alreadyAutoSpawned1 = spawnedSet ? spawnedSet.has(1) : false;
  if (spawnedSet && typeof spawnedSet.add === 'function') spawnedSet.add(1);
  const overclockBonus = lerp(1.0, 1.15, st.overclockNorm);

  // Outer superheated exhaust annulus (leaves inner eye R < 5.0m safe!)
  if (!alreadyAutoSpawned1) {
    safeSpawnHitbox(ctx, {
      shape: HITBOX_SHAPE.RING,
      x: st.originX,
      y: 0,
      z: st.originZ,
      yaw: st.lockedYaw,
      innerRadius: MAELSTROM_CONFIG.beatBInnerRadius,
      radius: MAELSTROM_CONFIG.beatBOuterRadius,
      height: MAELSTROM_CONFIG.beatBHeight,
      offsetForward: 0,
      offsetRight: 0,
      damage: Math.round(MAELSTROM_CONFIG.beatBDamage * overclockBonus),
      staminaDamage: MAELSTROM_CONFIG.beatBStaminaDamage,
      poiseDamage: MAELSTROM_CONFIG.beatBPoiseDamage,
      knockback: MAELSTROM_CONFIG.beatBKnockback,
      damageType: DAMAGE_TYPE.THERMAL,
      unblockable: false,
      isGrab: false,
      destroysProps: true,
      durationSec: MAELSTROM_CONFIG.beatBDurationSec,
      tag: 'maelstrom_outer_exhaust',
    });
  }

  // 6 Wing-Aligned Supersonic Exhaust Lances extending beyond the outer ring (R = 5.2..13.2m)
  // Rewards Mercer steering yaw during intake suction to line up a wing exhaust jet on a healer!
  const jetStart = 5.2;
  const jetSpan = MAELSTROM_CONFIG.jetLength - jetStart;
  const jetCenterDist = jetStart + jetSpan * 0.5;
  for (let k = 0; k < MAELSTROM_CONFIG.jetCount; k++) {
    const angle = st.lockedYaw + (k * Math.PI) / 3;
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    safeSpawnHitbox(ctx, {
      shape: HITBOX_SHAPE.BOX,
      x: st.originX + sinA * jetCenterDist,
      y: 0.4,
      z: st.originZ + cosA * jetCenterDist,
      yaw: angle,
      length: jetSpan,
      width: MAELSTROM_CONFIG.jetWidth,
      height: 1.8,
      offsetForward: 0,
      offsetRight: 0,
      damage: Math.round(MAELSTROM_CONFIG.jetDamage * overclockBonus),
      staminaDamage: MAELSTROM_CONFIG.jetStaminaDamage,
      poiseDamage: MAELSTROM_CONFIG.jetPoiseDamage,
      knockback: MAELSTROM_CONFIG.jetKnockback,
      damageType: DAMAGE_TYPE.THERMAL,
      unblockable: false,
      isGrab: false,
      destroysProps: true,
      durationSec: 0.14,
      tag: `maelstrom_jet_${k}`,
    });
  }

  // Outer perimeter prop blast (wrecks desk monitors, glass cases, chairs up to 13m!)
  safeImpulseProps(ctx, st.originX, st.originZ, 13.0, 12.0);

  st.poseHint.id = 'maelstrom_blast_outer';
  st.poseHint.wingFormation = 'x_flare';
  st.poseHint.wingSpread = 1.42;
  st.poseHint.wingFold = -0.92;
  st.poseHint.fanSpeed = 5.6;
  st.poseHint.wingFanRpmNorm = -1.1;
  st.poseHint.overheat = 1.1;
  st.poseHint.heatGlow = 0.85;
  pushPoseHint(ctx, st);
  st.aiCue.beatBEtaSec = 0;

  safeEmitSfx(ctx, 'boss_hit_heavy', {
    x: st.originX,
    y: st.originY,
    z: st.originZ,
    volume: 0.85,
    pitch: 0.82,
  });
  if (typeof ctx.addCameraTrauma === 'function') {
    ctx.addCameraTrauma(0.38, 3.0);
  }
  safeEmitVfx(ctx, 'thermal_ring', {
    pos: { x: st.originX, y: 0.12, z: st.originZ },
    x: st.originX,
    y: st.originY,
    z: st.originZ,
    yaw: st.lockedYaw,
    scale: 1.45,
    color: 0xff6b1a,
    meta: { radius: MAELSTROM_CONFIG.beatBOuterRadius, duration: 0.55, overclock: st.overclockNorm },
  });
}

// ============================================================================
// CANONICAL ATTACK DEFINITION EXPORT (PURE SIM + OPTIONAL THREE.JS VFX FACTORY)
// ============================================================================

export const attack = {
  id: MAELSTROM_CONFIG.id,
  name: MAELSTROM_CONFIG.name,
  shortName: MAELSTROM_CONFIG.shortName,
  phase: MAELSTROM_CONFIG.phase,
  slot: MAELSTROM_CONFIG.slot,
  charterSlot: MAELSTROM_CONFIG.charterSlot,
  p2Slot: MAELSTROM_CONFIG.p2Slot,
  slotAliases: MAELSTROM_CONFIG.slotAliases,
  category: 'delayed',
  shortDesc: 'Reverse 6 turbo-fans to pull targets into a 2-beat 135 kW thermal blast (hold to overclock & roll-catch)',

  // Frame data (seconds, 60Hz exact — compliant with notes/soulslike-combat-spec.md)
  windupSec: MAELSTROM_CONFIG.windupSec,
  activeSec: MAELSTROM_CONFIG.activeSec,
  recoverySec: MAELSTROM_CONFIG.recoverySec,
  cooldownSec: MAELSTROM_CONFIG.cooldownSec,
  heatCost: MAELSTROM_CONFIG.heatCost,
  overclockGain: MAELSTROM_CONFIG.overclockGain,
  overclockCost: MAELSTROM_CONFIG.overclockCost,

  // Hold-to-Delay ("Margit Timing" Overclock Mixup — top-level holdMaxSec read by GameEngine!)
  holdMaxSec: MAELSTROM_CONFIG.holdMaxSec,
  holdWindow: {
    minSec: MAELSTROM_CONFIG.holdMinSec,
    maxSec: MAELSTROM_CONFIG.holdMaxSec,
    trackRateRad: 1.85,
    bonusDamageMult: MAELSTROM_CONFIG.beatAOverclockMult,
  },

  // AI / WorkLink Call-Learning & Combat Metadata
  minRange: 0.0,
  maxRange: MAELSTROM_CONFIG.suctionRadius,
  trackingSpeedMult: MAELSTROM_CONFIG.trackingSpeedMult,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  hasHyperArmor: true,
  hyperArmor: 0.72, // Solid hyperarmor during suction/blast, breakable by heavy counters!
  maxComboSteps: 1,
  hitstopSec: MAELSTROM_CONFIG.hitstopCoreSec,

  // WorkLink AI learning hints (fair public cue descriptors, zero input reading)
  worklinkTags: ['vortex_pull', 'hold_delayable', 'two_beat_aoe', 'anti_heal', 'inward_roll_safe_eye'],
  tags: ['aoe', 'suction', 'delayed', 'roll_catch', 'anti_heal'],
  quips: MAELSTROM_QUIPS,

  // Default declarative ground telegraph (rendered automatically on windup)
  telegraph: {
    shape: TELEGRAPH_SHAPE.CIRCLE,
    radius: MAELSTROM_CONFIG.suctionRadius,
    innerRadius: MAELSTROM_CONFIG.beatARadius,
    offsetForward: 0,
    offsetRight: 0,
    followBoss: true,
    lockBeforeActiveSec: MAELSTROM_CONFIG.releaseGlintSec,
    color: '#e6b84c', // Amber-Gold per 3-Stage Telegraph Grammar (holdable/delayed!)
  },

  // Declarative 2-beat hitbox metadata (Beat A core + Beat B delayed outer ring)
  // NOTE: onActive/onTick check spawnedHitboxIdx to guarantee ZERO double-hitting!
  hitboxes: [
    {
      shape: HITBOX_SHAPE.CYLINDER,
      radius: MAELSTROM_CONFIG.beatARadius,
      innerRadius: 0,
      height: 3.4,
      offsetForward: 0,
      offsetRight: 0,
      damage: MAELSTROM_CONFIG.beatADamage,
      staminaDamage: MAELSTROM_CONFIG.beatAStaminaDamage,
      poiseDamage: MAELSTROM_CONFIG.beatAPoiseDamage,
      knockback: MAELSTROM_CONFIG.beatAKnockback,
      damageType: DAMAGE_TYPE.THERMAL,
      unblockable: false,
      isGrab: false,
      destroysProps: true,
      hitDelaySec: 0.0,
      durationSec: MAELSTROM_CONFIG.beatADurationSec,
    },
    {
      shape: HITBOX_SHAPE.RING,
      innerRadius: MAELSTROM_CONFIG.beatBInnerRadius,
      radius: MAELSTROM_CONFIG.beatBOuterRadius,
      height: MAELSTROM_CONFIG.beatBHeight,
      offsetForward: 0,
      offsetRight: 0,
      damage: MAELSTROM_CONFIG.beatBDamage,
      staminaDamage: MAELSTROM_CONFIG.beatBStaminaDamage,
      poiseDamage: MAELSTROM_CONFIG.beatBPoiseDamage,
      knockback: MAELSTROM_CONFIG.beatBKnockback,
      damageType: DAMAGE_TYPE.THERMAL,
      unblockable: false,
      isGrab: false,
      destroysProps: true,
      hitDelaySec: MAELSTROM_CONFIG.beatBDelaySec,
      durationSec: MAELSTROM_CONFIG.beatBDurationSec,
    },
  ],

  // Animation, Audio & Voice Keys (synced to notes/audio-budget.md)
  animId: 'p2_fan_maelstrom',
  voiceKey: 'boss_p2_atk_03',
  sfxWindup: 'p2_03_maelstrom_suck',
  sfxActive: 'p2_03_maelstrom_blast',
  sfxImpact: 'boss_hit_heavy',

  // --------------------------------------------------------------------------
  // PURE 60Hz SIMULATION LIFECYCLE HOOKS
  // --------------------------------------------------------------------------

  onWindup(ctx) {
    resetFallbackScratch(ctx);
    const st = ensureState(ctx);
    const boss = ctx.boss;

    st.subStage = 'SPOOL';
    st.originX = boss?.x ?? 0;
    st.originY = boss?.y ?? MAELSTROM_CONFIG.baseHoverY;
    st.originZ = boss?.z ?? 0;
    st.lockedYaw = boss?.yaw ?? 0;

    // Slight executive upward float & crisp braking impulse to anchor the turbine stance
    if (typeof ctx.applyBossImpulse === 'function') {
      ctx.applyBossImpulse(0, 0, 0.65);
    }

    pushPoseHint(ctx, st);

    // Inner danger core telegraph (shows exact R = 5.8m Beat A killzone clearly!)
    const coreTelegraph = {
      shape: TELEGRAPH_SHAPE.CIRCLE,
      x: st.originX,
      z: st.originZ,
      yaw: st.lockedYaw,
      radius: MAELSTROM_CONFIG.beatARadius,
      duration: MAELSTROM_CONFIG.windupSec,
      impactIn: MAELSTROM_CONFIG.windupSec,
      color: '#ff9a2e',
      followBoss: true,
      lockBeforeActiveSec: MAELSTROM_CONFIG.releaseGlintSec,
      isDelayed: true,
    };
    if (typeof ctx.publishAiTelegraph === 'function') {
      ctx.publishAiTelegraph(coreTelegraph);
    } else {
      safeSpawnTelegraph(ctx, coreTelegraph);
    }

    if (typeof ctx.requestBroadcastShot === 'function') {
      ctx.requestBroadcastShot('vortex_intake_closeup', { x: st.originX, z: st.originZ });
    }

    safeEmitSfx(ctx, 'boss_telegraph_heavy', {
      x: st.originX,
      y: st.originY,
      z: st.originZ,
      volume: 0.72,
      pitch: 1.15,
    });
  },

  onTick(ctx) {
    const st = ensureState(ctx);
    const boss = ctx.boss;
    const atkState = boss?.activeAttack;
    const stage = atkState?.stage || 'WINDUP';
    const dt = ctx.dt || (1 / 60);
    const elapsed = ctx.elapsed ?? atkState?.elapsed ?? 0;
    const delayHeld = Math.max(
      0,
      ctx.delayHeldSec ?? atkState?.delayHeldSec ?? ctx.input?.holdDuration ?? 0
    );

    st.overclockNorm = clamp(delayHeld / MAELSTROM_CONFIG.holdMaxSec, 0, 1);

    if (boss) {
      st.originX = boss.x;
      st.originY = boss.y ?? MAELSTROM_CONFIG.baseHoverY;
      st.originZ = boss.z;
    }

    // Keep AI public cue updated every tick (strictly public visual data, zero input reading)
    st.aiCue.centerX = st.originX;
    st.aiCue.centerZ = st.originZ;
    st.aiCue.overclockNorm = st.overclockNorm;

    if (stage === 'WINDUP' || stage === 'WINDUP_HOLD') {
      const effectiveWindup = (atkState?.windupSec ?? MAELSTROM_CONFIG.windupSec) + delayHeld;
      const timeToActive = Math.max(0, effectiveWindup - elapsed);
      st.aiCue.detonationEtaSec = timeToActive;
      st.aiCue.beatBEtaSec = timeToActive + MAELSTROM_CONFIG.beatBDelaySec;

      if (elapsed < MAELSTROM_CONFIG.spoolSec) {
        // STAGE 1: SPOOL-UP TELEGRAPH
        st.subStage = 'SPOOL';
        const t = clamp(elapsed / MAELSTROM_CONFIG.spoolSec, 0, 1);
        safeSetHoverY(ctx, lerp(MAELSTROM_CONFIG.baseHoverY, MAELSTROM_CONFIG.suctionHoverY, t));
        st.poseHint.id = 'maelstrom_spool';
        st.poseHint.wingFormation = 'maelstrom';
        st.poseHint.wingFormationBlend = lerp(0.25, 0.9, t);
        st.poseHint.wingSpread = lerp(0.6, 0.95, t);
        st.poseHint.wingFold = lerp(0.1, 0.92, t);
        st.poseHint.fanSpeed = lerp(1.8, 5.2, t);
        st.poseHint.wingFanRpmNorm = lerp(0.25, 0.95, t);
        st.poseHint.coreCharge = lerp(0.2, 0.65, t);
        st.poseHint.overheat = lerp(0.1, 0.35, t);
        st.poseHint.heatGlow = lerp(0.1, 0.35, t);
        st.poseHint.hoverOffsetY = lerp(0.0, 0.55, t);
        st.aiCue.isReleaseGlint = false;
        pushPoseHint(ctx, st);
      } else if (timeToActive > MAELSTROM_CONFIG.releaseGlintSec) {
        // STAGE 2: CYCLONIC SUCTION + VARIABLE OVERCLOCK HOLD
        st.subStage = 'SUCTION';
        st.suctionTime += dt;
        st.lockedYaw = boss?.yaw ?? st.lockedYaw;

        safeSetHoverY(
          ctx,
          lerp(MAELSTROM_CONFIG.suctionHoverY, MAELSTROM_CONFIG.compressHoverY, st.overclockNorm * 0.7)
        );

        if (!st.suctionSfxFired) {
          st.suctionSfxFired = true;
          safeEmitSfx(ctx, 'p2_03_maelstrom_suck', {
            x: st.originX,
            y: st.originY,
            z: st.originZ,
            volume: 0.95,
            pitch: 1.0,
          });
        }

        if (!st.overclockSfxFired && st.overclockNorm >= 0.35) {
          st.overclockSfxFired = true;
          safeEmitSfx(ctx, 'p2_overclock_whine', {
            x: st.originX,
            y: st.originY,
            z: st.originZ,
            volume: 0.85,
            pitch: 1.05,
          });
        }

        // Apply fair radial + Coriolis hurricane suction & sprint/guard stamina shred
        applyCyclonicSuction(ctx, st, dt);

        // Periodic light cyclonic debris whip during sustained suction
        st.whipTimer += dt;
        if (st.whipTimer >= MAELSTROM_CONFIG.whipIntervalSec && st.whipCount < 2) {
          st.whipTimer -= MAELSTROM_CONFIG.whipIntervalSec;
          st.whipCount += 1;
          safeSpawnHitbox(ctx, {
            shape: HITBOX_SHAPE.RING,
            x: st.originX,
            y: 0.2,
            z: st.originZ,
            yaw: st.lockedYaw,
            innerRadius: MAELSTROM_CONFIG.whipInnerRadius,
            radius: MAELSTROM_CONFIG.whipOuterRadius,
            height: 2.1,
            damage: MAELSTROM_CONFIG.whipDamage,
            staminaDamage: MAELSTROM_CONFIG.whipStaminaDamage,
            poiseDamage: MAELSTROM_CONFIG.whipPoiseDamage,
            knockback: -2.6, // Gentle inward debris tug!
            damageType: DAMAGE_TYPE.PHYSICAL,
            unblockable: false,
            isGrab: false,
            destroysProps: true,
            durationSec: 0.08,
            tag: 'maelstrom_debris_whip',
          });
          // Gently rattle/harvest outer penthouse clutter into the cyclone
          safeImpulseProps(ctx, st.originX, st.originZ, 11.5, 2.2);
          st.harvestedDebris += 1;
        }

        // Subtle continuous camera tension micro-rumble during hurricane pull
        if (typeof ctx.addCameraTrauma === 'function' && (Math.floor(st.suctionTime * 60) % 6 === 0)) {
          ctx.addCameraTrauma(0.04 + st.overclockNorm * 0.05, -0.8 - st.overclockNorm * 1.4);
        }

        st.poseHint.id = st.overclockNorm > 0.35 ? 'maelstrom_overclock' : 'maelstrom_suction';
        st.poseHint.wingFormation = 'maelstrom';
        st.poseHint.wingFormationBlend = 1.0;
        st.poseHint.wingSpread = lerp(0.95, 1.15, st.overclockNorm);
        st.poseHint.wingFold = 0.95;
        st.poseHint.fanSpeed = lerp(5.5, 8.0, st.overclockNorm);
        st.poseHint.wingFanRpmNorm = lerp(1.0, 1.55, st.overclockNorm);
        st.poseHint.coreCharge = lerp(0.7, 1.35, st.overclockNorm);
        st.poseHint.overheat = lerp(0.42, 1.25, st.overclockNorm);
        st.poseHint.heatGlow = lerp(0.42, 0.95, st.overclockNorm);
        st.poseHint.hoverOffsetY = lerp(0.55, 0.82, st.overclockNorm);
        st.aiCue.isReleaseGlint = false;
        pushPoseHint(ctx, st);
      } else {
        // STAGE 3: COMPRESSION RELEASE GLINT (final 0.10s — hard brake & fair dodge cue!)
        st.subStage = 'COMPRESS';
        st.aiCue.isReleaseGlint = true;
        safeSetHoverY(ctx, MAELSTROM_CONFIG.compressHoverY);

        st.poseHint.id = 'maelstrom_compress';
        st.poseHint.wingFormation = 'cocoon';
        st.poseHint.wingFormationBlend = 1.0;
        st.poseHint.wingSpread = 0.25;
        st.poseHint.wingFold = 1.0;
        st.poseHint.fanSpeed = 0.2;
        st.poseHint.wingFanRpmNorm = 0.0;
        st.poseHint.coreCharge = 1.5;
        st.poseHint.overheat = 1.4;
        st.poseHint.heatGlow = 1.0;
        st.poseHint.hoverOffsetY = 0.82;
        pushPoseHint(ctx, st);

        if (!st.glintFired) {
          st.glintFired = true;
          st.lockedYaw = boss?.yaw ?? st.lockedYaw; // Lock facing for fair dodge!
          safeEmitSfx(ctx, 'boss_chair_brake', {
            x: st.originX,
            y: st.originY,
            z: st.originZ,
            volume: 0.82,
            pitch: 1.45,
          });
        }
      }
      return;
    }

    if (stage === 'ACTIVE') {
      st.activeElapsed += dt;
      if (!st.beatAFired) {
        fireBeatA(ctx, st);
      }
      if (!st.beatBFired && st.activeElapsed >= MAELSTROM_CONFIG.beatBDelaySec) {
        fireBeatB(ctx, st);
      }
      st.aiCue.beatBEtaSec = Math.max(0, MAELSTROM_CONFIG.beatBDelaySec - st.activeElapsed);
      st.poseHint.wingFanRpmNorm = lerp(st.poseHint.wingFanRpmNorm, -0.35, dt * 3.5);
      st.poseHint.fanSpeed = lerp(st.poseHint.fanSpeed, 3.0, dt * 3.5);
      pushPoseHint(ctx, st);
      return;
    }

    if (stage === 'RECOVERY') {
      // STAGE 5: THERMAL VENT RECOVERY (clear punish opening with hissing coolant steam!)
      st.subStage = 'VENT';
      st.recoveryElapsed += dt;
      const recTotal = atkState?.recoverySec ?? MAELSTROM_CONFIG.recoverySec;
      const recNorm = clamp(st.recoveryElapsed / Math.max(0.01, recTotal), 0, 1);

      safeSetHoverY(ctx, lerp(MAELSTROM_CONFIG.blastHoverY, MAELSTROM_CONFIG.baseHoverY, recNorm));
      st.poseHint.id = 'maelstrom_vent';
      st.poseHint.wingFormation = 'normal';
      st.poseHint.wingFormationBlend = recNorm;
      st.poseHint.wingSpread = lerp(1.3, 0.72, recNorm);
      st.poseHint.wingFold = lerp(-0.85, -0.25, recNorm);
      st.poseHint.fanSpeed = lerp(2.2, 0.85, recNorm);
      st.poseHint.wingFanRpmNorm = lerp(-0.25, 0.12, recNorm);
      st.poseHint.coreCharge = lerp(0.8, 0.15, recNorm);
      st.poseHint.overheat = lerp(0.85, 0.1, recNorm);
      st.poseHint.heatGlow = lerp(0.75, 0.08, recNorm);
      st.poseHint.hoverOffsetY = lerp(0.5, 0.0, recNorm);
      st.poseHint.steamVent = Math.sin(recNorm * Math.PI);
      pushPoseHint(ctx, st);

      st.aiCue.isReleaseGlint = false;
      st.aiCue.detonationEtaSec = 99;
      st.aiCue.beatBEtaSec = 99;
    }
  },

  onActive(ctx) {
    // If engine jumped straight to onActive without onWindup (e.g. BossController/GameEngine bridge), reset cleanly!
    const existing = getScratch(ctx)?._maelstrom;
    if (existing && existing.beatAFired) {
      resetFallbackScratch(ctx);
    }
    const st = ensureState(ctx);
    st.activeElapsed = 0;
    // If windup suction couldn't run (engine ticks plugins on ACTIVE only), apply crisp vortex yank right before Beat A!
    if (st.suctionTime === 0) {
      if (typeof ctx.pullTargetInward === 'function') {
        ctx.pullTargetInward(14.0);
      } else {
        applyCyclonicSuction(ctx, st, 0.25);
      }
    }
    fireBeatA(ctx, st);
  },

  onRecovery(ctx) {
    const st = ensureState(ctx);
    st.subStage = 'VENT';
    st.recoveryElapsed = 0;

    // Fair balance trade-off: pushing full Overclock Hold extends recovery by +0.12s (0.84 -> 0.96s)
    if (ctx?.boss?.activeAttack && st.overclockNorm > 0.15) {
      ctx.boss.activeAttack.recoverySec =
        MAELSTROM_CONFIG.recoverySec + st.overclockNorm * MAELSTROM_CONFIG.overclockExtraRecoverySec;
    }

    if (!st.ventSfxFired) {
      st.ventSfxFired = true;
      safeEmitSfx(ctx, 'p2_09_thermal_vent', {
        x: st.originX,
        y: st.originY,
        z: st.originZ,
        volume: 0.78,
        pitch: 1.05,
      });
    }
  },

  onFeint(ctx) {
    // Signature "Thermal Dump Pump-Fake": cancels intake early with sharp turbine brake & steam hiss!
    const st = ensureState(ctx);
    st.subStage = 'CANCELLED';
    safeSetHoverY(ctx, MAELSTROM_CONFIG.baseHoverY);
    st.poseHint.id = 'maelstrom_feint';
    st.poseHint.wingFormation = 'normal';
    st.poseHint.fanSpeed = 0.5;
    st.poseHint.steamVent = 0.75;
    pushPoseHint(ctx, st);

    safeEmitSfx(ctx, 'boss_chair_brake', {
      x: st.originX,
      y: st.originY,
      z: st.originZ,
      volume: 0.78,
      pitch: 1.35,
    });
    safeEmitVfx(ctx, 'shockwave', {
      pos: { x: st.originX, y: 0.14, z: st.originZ },
      scale: 0.55,
      color: 0x00f0a8,
      meta: { radius: 3.4, duration: 0.25 },
    });
  },

  onStaggerCancel(ctx) {
    // Poise-broken mid-suction: hard turbine stall back down to floor level!
    const st = ensureState(ctx);
    st.subStage = 'CANCELLED';
    safeSetHoverY(ctx, MAELSTROM_CONFIG.baseHoverY);
    st.poseHint.wingFormation = 'normal';
    st.poseHint.fanSpeed = 0.0;
    st.poseHint.overheat = 0.2;
    pushPoseHint(ctx, st);
  },

  onHit(ctx, hitResult) {
    const st = ensureState(ctx);
    const isRollCatch = Boolean(hitResult?.isRollCatch);
    const isGuardBreak = Boolean(hitResult?.guardBroken || hitResult?.reason === 'GUARD_BREAK');
    const isHealIntercept = Boolean(
      hitResult?.healInterrupted ||
      hitResult?.reason === 'HEAL_INTERCEPT' ||
      ctx?.target?.isHealing ||
      ctx?.target?.actionState === 'HEALING'
    );

    // If the thermal blast intercepts an Espresso Flask healer pulled in by suction, SHATTER the flask!
    if (isHealIntercept && typeof ctx.shatterTargetFlask === 'function') {
      ctx.shatterTargetFlask(3.5);
    }

    if (isRollCatch || isGuardBreak || isHealIntercept) {
      safeEmitSfx(ctx, isGuardBreak ? 'boss_guard_break' : 'boss_hitstop_crunch', {
        x: st.originX,
        y: st.originY,
        z: st.originZ,
        volume: 1.0,
      });
      if (typeof ctx.addCameraTrauma === 'function') {
        ctx.addCameraTrauma(0.65, 6.0);
      }
    }

    // Bonus Overclock meter when punishing a panic-roll or flask-heal pulled in by the vortex!
    if (ctx?.boss && typeof ctx.boss.overclock === 'number' && (isRollCatch || isHealIntercept)) {
      ctx.boss.overclock = Math.min(100, ctx.boss.overclock + 8);
    }

    safeEmitVfx(ctx, isRollCatch ? 'roll_catch' : 'heavy_hit', {
      pos: {
        x: hitResult?.pos?.x ?? ctx?.target?.x ?? st.originX,
        y: 1.15,
        z: hitResult?.pos?.z ?? ctx?.target?.z ?? st.originZ,
      },
      scale: isRollCatch ? 1.35 : 1.1,
      color: st.overclockNorm > 0.45 ? 0xff7a18 : 0x4cff1a,
    });
  },

  // --------------------------------------------------------------------------
  // AAA THREE.JS PROCEDURAL VFX & CUSTOM GLSL SHADERS (BROWSER-ONLY FACTORY)
  // Zero top-level `three` imports! Receives `THREE` dynamically at runtime.
  // Compatible with BOTH VFXManager.registerPluginVisuals AND P2Registry.createVisualControllers!
  // Total Active Cost: 7 draw calls, 0 per-frame heap allocations!
  // --------------------------------------------------------------------------

  createVisuals(THREE, ctx = {}) {
    // Idempotent per-scene guard: prevents duplicate 7-DC mounts if both VFXManager & P2Registry mount visuals!
    const sceneKey = ctx?.scene || ctx?.rootGroup || null;
    if (sceneKey && _sceneVisualHandles.has(sceneKey)) {
      const existing = _sceneVisualHandles.get(sceneKey);
      if (ctx && typeof ctx === 'object') ctx._maelstromHandle = existing;
      return existing;
    }

    const root = new THREE.Group();
    root.name = 'VFX_SixWingCoolingMaelstrom';
    root.visible = false;

    const parent = ctx?.rootGroup || ctx?.scene || ctx?.vfxRoot || null;
    if (parent && typeof parent.add === 'function') {
      parent.add(root);
    }

    const vfxMgr = ctx?.vfx || null;
    const sceneRef = ctx?.scene || null;

    // Pre-allocated scratch math objects (ZERO per-frame GC!)
    const dummy = new THREE.Object3D();
    const tmpVec = new THREE.Vector3();
    const tmpVec2 = new THREE.Vector3();
    const tmpColor = new THREE.Color();
    const cEmerald = new THREE.Color(0x4cff1a);
    const cCyan = new THREE.Color(0x00f0a8);
    const cCopper = new THREE.Color(0xff7a18);
    const cGoldWhite = new THREE.Color(0xfff3c4);
    const cMemoPaper = new THREE.Color(0xedf4ef);
    const cSteam = new THREE.Color(0xd8f8ff);
    const cCryoSynergy = new THREE.Color(0x4de8ff);

    const GLSL_COMMON = /* glsl */ `
      float mHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float mNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mHash(i), mHash(i + vec2(1.0, 0.0)), u.x),
          mix(mHash(i + vec2(0.0, 1.0)), mHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float mFbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 r = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * mNoise(p);
          p = r * p * 2.04 + vec2(13.7, 29.3);
          a *= 0.5;
        }
        return v;
      }
    `;

    // ------------------------------------------------------------------------
    // LAYER 1: 6-ARM LOGARITHMIC SPIRAL CYCLONE SKIRT (1 draw call)
    // ------------------------------------------------------------------------
    const funnelGeo = (() => {
      const radialSegs = 64;
      const heightSegs = 18;
      const positions = [];
      const uvs = [];
      const indices = [];
      for (let iy = 0; iy <= heightSegs; iy++) {
        const v = iy / heightSegs;
        // Sightline-optimized hyperboloid: wide 12.6m intake rim curving cleanly to 2.35m open crown
        // framing Mercer's 5.2m Seraph wingspan while keeping behind-boss camera view razor clear!
        const radius = 2.35 + Math.pow(1.0 - v, 1.82) * 10.25;
        const y = 0.08 + Math.pow(v, 0.82) * 3.15;
        for (let ix = 0; ix <= radialSegs; ix++) {
          const u = ix / radialSegs;
          const theta = u * Math.PI * 2;
          positions.push(Math.sin(theta) * radius, y, Math.cos(theta) * radius);
          uvs.push(u, v);
        }
      }
      const stride = radialSegs + 1;
      for (let iy = 0; iy < heightSegs; iy++) {
        for (let ix = 0; ix < radialSegs; ix++) {
          const a = iy * stride + ix;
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
    })();

    const funnelMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uOverclock: { value: 0 },
        uSpinSpeed: { value: 3.5 },
        uSnap: { value: 0 },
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
        uniform float uOverclock;
        uniform float uSpinSpeed;
        uniform float uSnap;
        varying vec2 vUv;
        ${GLSL_COMMON}
        void main() {
          float angle = vUv.x * 6.2831853;
          float spiralCoord = angle * 6.0 + vUv.y * 14.0 - uTime * uSpinSpeed * 2.2;
          float ribbons = pow(0.5 + 0.5 * sin(spiralCoord), 3.0);
          float microStreaks = mFbm(vec2(vUv.x * 18.0 - uTime * 2.5, vUv.y * 10.0 - uTime * 6.5));
          float gust = smoothstep(0.32, 0.85, microStreaks);

          float edgeFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
          float coreHot = smoothstep(0.55, 0.96, vUv.y);

          vec3 baseCol = mix(vec3(0.10, 0.95, 0.45), vec3(0.0, 0.94, 0.66), 0.35);
          vec3 overCol = mix(vec3(1.0, 0.44, 0.10), vec3(1.0, 0.94, 0.72), coreHot);
          vec3 col = mix(baseCol, overCol, clamp(uOverclock * 1.15, 0.0, 1.0));
          col = mix(col, vec3(1.0, 0.97, 0.82), uSnap * 0.85 + coreHot * 0.35);

          float intensity = (ribbons * 0.85 + gust * 0.55) * (1.0 + uOverclock * 0.55 + uSnap * 1.1);
          float alpha = clamp(intensity * edgeFade * uOpacity * 0.50, 0.0, 0.85);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col * (1.05 + uOverclock * 0.42 + uSnap * 0.95), alpha);
        }
      `,
    });
    const funnelMesh = new THREE.Mesh(funnelGeo, funnelMat);
    funnelMesh.frustumCulled = false;
    funnelMesh.renderOrder = 14;
    root.add(funnelMesh);

    // ------------------------------------------------------------------------
    // LAYER 2: 6 WING-MOUNT HOLOGRAPHIC TURBO-FAN INTAKE SHROUDS (1 draw call)
    // Snaps live onto @22 model-p2.js wingRoot0..5 sockets when present!
    // ------------------------------------------------------------------------
    const fanGeo = new THREE.PlaneGeometry(1.55, 1.55);
    const fanMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uOverclock: { value: 0 },
        uSpinPhase: { value: 0 },
        uSnap: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform float uOverclock;
        uniform float uSpinPhase;
        uniform float uSnap;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float a = atan(p.y, p.x);

          float outerRing = smoothstep(0.84, 0.91, r) * (1.0 - smoothstep(0.95, 1.0, r));
          float innerHub = 1.0 - smoothstep(0.20, 0.27, r);
          float bladeAngle = a * 9.0 + r * 3.8 - uSpinPhase;
          float blades = smoothstep(0.15, 0.85, sin(bladeAngle)) * smoothstep(0.24, 0.34, r) * (1.0 - smoothstep(0.84, 0.90, r));
          float intakeBlur = smoothstep(0.26, 0.86, r) * (1.0 - smoothstep(0.84, 0.92, r)) * 0.28;

          vec3 col = mix(vec3(0.22, 1.0, 0.42), vec3(1.0, 0.48, 0.12), uOverclock);
          col = mix(col, vec3(1.0, 0.96, 0.82), outerRing * 0.45 + innerHub * 0.6 + uSnap * 0.9);
          float shape = outerRing * 1.4 + innerHub * 0.9 + blades * 0.85 + intakeBlur;
          float alpha = clamp(shape * uOpacity, 0.0, 1.0);
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col * (1.6 + uOverclock * 0.9 + uSnap * 1.8), alpha);
        }
      `,
    });
    const fanInstanced = new THREE.InstancedMesh(fanGeo, fanMat, 6);
    fanInstanced.frustumCulled = false;
    fanInstanced.renderOrder = 16;
    root.add(fanInstanced);

    // Calibrated directly to @22 model-p2.js 5.20m span x 3.72m height 6-wing Seraph silhouette!
    const wingBaseOffsets = [
      { side: -1, x: -1.75, y: 2.55, z: -0.32, pitch: 0.22 },
      { side: 1, x: 1.75, y: 2.55, z: -0.32, pitch: 0.22 },
      { side: -1, x: -2.28, y: 1.92, z: -0.22, pitch: 0.0 },
      { side: 1, x: 2.28, y: 1.92, z: -0.22, pitch: 0.0 },
      { side: -1, x: -1.62, y: 1.22, z: -0.30, pitch: -0.20 },
      { side: 1, x: 1.62, y: 1.22, z: -0.30, pitch: -0.20 },
    ];

    // ------------------------------------------------------------------------
    // LAYER 3: 144 INSTANCED SWIRLING LAYOFF MEMOS, GLASS & SPARKS (1 draw call)
    // ------------------------------------------------------------------------
    const DEBRIS_COUNT = 144;
    const debrisGeo = new THREE.BoxGeometry(0.24, 0.014, 0.32);
    const debrisMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    const debrisInstanced = new THREE.InstancedMesh(debrisGeo, debrisMat, DEBRIS_COUNT);
    debrisInstanced.frustumCulled = false;
    debrisInstanced.renderOrder = 15;
    root.add(debrisInstanced);

    const debrisPool = new Array(DEBRIS_COUNT);
    for (let i = 0; i < DEBRIS_COUNT; i++) {
      const golden = i * 2.3999632;
      const isPaper = i % 3 === 0;
      const isCopper = i % 3 === 1;
      const initR = 3.2 + ((i * 37) % 100) / 100 * 10.6;
      const initY = 0.12 + ((i * 53) % 100) / 100 * 2.8;
      debrisPool[i] = {
        kind: isPaper ? 0 : isCopper ? 1 : 2,
        angle: golden,
        radius: initR,
        y: initY,
        angSpeed: 2.6 + ((i * 19) % 100) / 100 * 3.8,
        pullSpeed: 3.8 + ((i * 29) % 100) / 100 * 4.5,
        rx: (i * 1.1) % 6.28,
        ry: (i * 2.3) % 6.28,
        rz: (i * 0.7) % 6.28,
        scale: isPaper ? 0.95 + (i % 5) * 0.14 : 0.45 + (i % 4) * 0.18,
        x: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
      };
      debrisInstanced.setColorAt(i, isPaper ? cMemoPaper : isCopper ? cCopper : cEmerald);
    }
    if (debrisInstanced.instanceColor) debrisInstanced.instanceColor.needsUpdate = true;

    // ------------------------------------------------------------------------
    // LAYER 4: DIEGETIC FLOOR TELEGRAPH + 6-PETAL HEATSINK SCORCH (1 draw call)
    // ------------------------------------------------------------------------
    const floorSize = MAELSTROM_CONFIG.suctionRadius * 2.08;
    const floorGeo = new THREE.PlaneGeometry(floorSize, floorSize);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uStage: { value: 0 },
        uProgress: { value: 0 },
        uOverclock: { value: 0 },
        uSnap: { value: 0 },
        uBeatA: { value: 0 },
        uBeatB: { value: 0 },
        uCoolAge: { value: 0 },
        uYaw: { value: 0 },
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
        uniform float uStage;
        uniform float uProgress;
        uniform float uOverclock;
        uniform float uSnap;
        uniform float uBeatA;
        uniform float uBeatB;
        uniform float uCoolAge;
        uniform float uYaw;
        varying vec2 vUv;
        ${GLSL_COMMON}

        void main() {
          vec2 p = (vUv * 2.0 - 1.0);
          float r = length(p);
          if (r > 1.0) discard;

          float angle = atan(p.x, p.y) - uYaw;
          float coreR = 0.40;
          float innerR = 0.34;
          float outerR = 0.82;
          float rimR = 0.96;

          vec3 col = vec3(0.0);
          float alpha = 0.0;

          vec3 cEm = vec3(0.24, 1.0, 0.22);
          vec3 cCy = vec3(0.0, 0.94, 0.68);
          vec3 cAm = vec3(1.0, 0.45, 0.12);
          vec3 cWh = vec3(1.0, 0.96, 0.82);

          if (uStage < 1.5) {
            float outerBorder = smoothstep(rimR - 0.025, rimR, r) * (1.0 - smoothstep(rimR + 0.01, rimR + 0.03, r));
            float coreBorder = smoothstep(0.022, 0.0, abs(r - coreR));
            float sector6 = pow(0.5 + 0.5 * cos(angle * 6.0), 4.0);
            float inwardWave = fract(r * 5.0 + uTime * (2.6 + uOverclock * 2.0));
            float chevrons = smoothstep(0.0, 0.14, inwardWave) * (1.0 - smoothstep(0.14, 0.36, inwardWave)) * sector6 * smoothstep(0.14, 0.35, r) * (1.0 - smoothstep(rimR - 0.04, rimR, r));
            float fillR = mix(0.05, coreR, clamp(uProgress, 0.0, 1.0));
            float coreFill = (1.0 - smoothstep(fillR - 0.02, fillR + 0.01, r)) * 0.26;
            float snapR = mix(coreR * 1.15, 0.08, uSnap);
            float snapRing = smoothstep(0.035, 0.0, abs(r - snapR)) * uSnap * 2.2;

            vec3 tint = mix(mix(cEm, cCy, 0.25), cAm, uOverclock);
            col = tint * (outerBorder * 1.3 + chevrons * 1.35 + coreFill * 1.1);
            col += mix(cAm, cWh, uOverclock * 0.6 + uSnap * 0.9) * (coreBorder * 1.5 + snapRing * 2.4);
            alpha = clamp((outerBorder * 0.9 + chevrons * 0.85 + coreBorder * 0.95 + coreFill + snapRing) * uOpacity, 0.0, 1.0);
          } else {
            float coreWaveR = mix(0.06, coreR * 1.08, uBeatA);
            float coreFlash = smoothstep(0.11, 0.0, abs(r - coreWaveR)) * (1.0 - uBeatA) * 2.6;
            float coreDisc = (1.0 - smoothstep(coreR * 0.85, coreR, r)) * pow(1.0 - uBeatA, 1.8) * 1.4;

            float ringZone = smoothstep(innerR - 0.015, innerR + 0.015, r) * (1.0 - smoothstep(outerR - 0.02, outerR + 0.02, r));
            float ringFront = mix(innerR, outerR, uBeatB);
            float ringWave = smoothstep(0.085, 0.0, abs(r - ringFront)) * ringZone * (1.0 - uBeatB * 0.85) * 2.4;
            float ringRim = (smoothstep(0.018, 0.0, abs(r - innerR)) + smoothstep(0.02, 0.0, abs(r - outerR))) * (1.0 - smoothstep(0.65, 1.0, uBeatB));

            float jetMask = pow(0.5 + 0.5 * cos(angle * 6.0), 14.0) * smoothstep(innerR * 0.95, innerR + 0.08, r) * (1.0 - smoothstep(0.88, 0.95, r));
            float jetPulse = jetMask * sin(clamp(uBeatB, 0.0, 1.0) * 3.14159) * 2.6;

            // Persistent Cooling 6-Petal GPU Heatsink Scorch Brand seared into obsidian marble!
            float petal = pow(0.5 + 0.5 * cos(angle * 6.0), 3.0);
            float finLines = smoothstep(0.35, 0.75, sin(r * 58.0));
            float heatsinkShape = petal * finLines * smoothstep(0.10, 0.20, r) * (1.0 - smoothstep(0.42, 0.58, r));
            float crackN = mFbm(p * 8.5 + vec2(2.3, 4.7));
            float veins = smoothstep(0.52, 0.82, crackN) * (1.0 - smoothstep(0.15, 0.62, r));
            float coolHeat = exp(-uCoolAge * 0.42);
            vec3 brandCol = mix(cEm * 0.8, cAm * 2.1, clamp(coolHeat * 1.2, 0.0, 1.0));
            float brandIntensity = (heatsinkShape * 0.95 + veins * 0.6) * coolHeat;

            vec3 blastCol = mix(cEm, cAm, 0.45 + uOverclock * 0.55);
            col += mix(blastCol, cWh, 0.55) * (coreFlash + coreDisc);
            col += mix(cAm, cWh, 0.35) * (ringWave + ringRim * 0.9 + jetPulse);
            col += brandCol * brandIntensity;

            float totalA = (coreFlash * 0.85 + coreDisc * 0.7 + ringWave * 0.85 + ringRim * 0.6 + jetPulse * 0.85 + brandIntensity * 0.9);
            alpha = clamp(totalA * uOpacity, 0.0, 1.0);
          }

          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = 0.035;
    floorMesh.frustumCulled = false;
    floorMesh.renderOrder = 7;
    root.add(floorMesh);

    // ------------------------------------------------------------------------
    // LAYER 5: VAPOR-CHAMBER THERMAL BLAST DOME (1 draw call)
    // ------------------------------------------------------------------------
    const domeGeo = new THREE.SphereGeometry(1.0, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const domeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uOverclock: { value: 0 },
        uOpacity: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormV;
        varying vec3 vViewD;
        varying vec3 vPos;
        void main() {
          vPos = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormV = normalize(normalMatrix * normal);
          vViewD = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uProgress;
        uniform float uOverclock;
        uniform float uOpacity;
        varying vec3 vNormV;
        varying vec3 vViewD;
        varying vec3 vPos;
        ${GLSL_COMMON}
        void main() {
          float fres = pow(1.0 - abs(dot(normalize(vNormV), normalize(vViewD))), 2.1);
          float turb = mFbm(vPos.xz * 4.5 + vec2(0.0, vPos.y * 5.0 - uTime * 6.0));
          float bands = smoothstep(0.65, 0.92, sin(vPos.y * 22.0 - uTime * 16.0));
          float fade = pow(1.0 - clamp(uProgress, 0.0, 1.0), 1.35);

          vec3 cCore = mix(vec3(0.20, 0.98, 0.42), vec3(1.0, 0.42, 0.08), 0.45 + uOverclock * 0.55);
          vec3 col = mix(cCore, vec3(1.0, 0.94, 0.78), fres * 0.72 + bands * 0.35);
          col *= (1.35 + fres * 1.45);

          float alpha = clamp((fres * 0.88 + turb * 0.30 + bands * 0.22) * fade * uOpacity * 0.85, 0.0, 0.88);
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const domeMesh = new THREE.Mesh(domeGeo, domeMat);
    domeMesh.visible = false;
    domeMesh.frustumCulled = false;
    domeMesh.renderOrder = 17;
    root.add(domeMesh);

    // ------------------------------------------------------------------------
    // LAYER 6: 6 WING-ALIGNED SUPERSONIC EXHAUST JET CONES (1 merged draw call)
    // ------------------------------------------------------------------------
    const jetsGeo = (() => {
      const segs = 12;
      const startR = 2.2;
      const endR = MAELSTROM_CONFIG.jetLength;
      const rStart = 0.26;
      const rEnd = 0.88;
      const positions = [];
      const uvs = [];
      const indices = [];
      let vertBase = 0;

      for (let k = 0; k < 6; k++) {
        const yaw = (k * Math.PI) / 3;
        const dirX = Math.sin(yaw);
        const dirZ = Math.cos(yaw);
        const rightX = Math.cos(yaw);
        const rightZ = -Math.sin(yaw);

        for (let ring = 0; ring <= 1; ring++) {
          const dist = ring === 0 ? startR : endR;
          const rad = ring === 0 ? rStart : rEnd;
          const cy = ring === 0 ? 1.15 : 0.65;
          for (let i = 0; i <= segs; i++) {
            const u = i / segs;
            const phi = u * Math.PI * 2;
            const c = Math.cos(phi) * rad;
            const s = Math.sin(phi) * rad;
            positions.push(
              dirX * dist + rightX * c,
              cy + s * 0.72,
              dirZ * dist + rightZ * c
            );
            uvs.push(u, ring);
          }
        }

        const stride = segs + 1;
        for (let i = 0; i < segs; i++) {
          const a = vertBase + i;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
        vertBase += stride * 2;
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    })();

    const jetsMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uOverclock: { value: 0 },
        uOpacity: { value: 0 },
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
        uniform float uOverclock;
        uniform float uOpacity;
        varying vec2 vUv;
        ${GLSL_COMMON}
        void main() {
          // Sharp supersonic Mach-diamond shock nodes racing outward along each 135 kW exhaust plume!
          float diamonds = pow(0.5 + 0.5 * sin(vUv.y * 28.0 - uTime * 36.0), 4.0);
          float coreBeam = pow(0.5 + 0.5 * sin(vUv.x * 6.2831853 * 2.0), 1.4);
          float streak = mFbm(vec2(vUv.x * 8.0, vUv.y * 10.0 - uTime * 22.0));
          float lenMask = smoothstep(0.0, 0.05, vUv.y) * (1.0 - smoothstep(0.76, 1.0, vUv.y));
          float headReveal = 1.0 - smoothstep(uProgress * 1.65 - 0.14, uProgress * 1.65 + 0.04, vUv.y);
          float fade = sin(clamp(uProgress, 0.0, 1.0) * 3.14159);

          vec3 outer = mix(vec3(0.18, 0.96, 0.38), vec3(1.0, 0.42, 0.06), 0.56 + uOverclock * 0.44);
          vec3 col = mix(outer, vec3(1.0, 0.94, 0.76), clamp(diamonds * 0.78 + (1.0 - vUv.y) * 0.36, 0.0, 1.0));
          col *= (1.42 + diamonds * 1.15 + coreBeam * 0.32);

          float alpha = clamp((0.46 + diamonds * 0.72 + streak * 0.36) * lenMask * headReveal * fade * uOpacity * 0.88, 0.0, 0.92);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const jetsMesh = new THREE.Mesh(jetsGeo, jetsMat);
    jetsMesh.visible = false;
    jetsMesh.frustumCulled = false;
    jetsMesh.renderOrder = 18;
    root.add(jetsMesh);

    // ------------------------------------------------------------------------
    // LAYER 7: 36 VOLUMETRIC CRYO-COOLANT STEAM VENT PLUMES (1 draw call)
    // Custom GLSL soft-edge turbulent vapor shader (zero hard geometric edges!)
    // ------------------------------------------------------------------------
    const STEAM_COUNT = 36;
    const steamGeo = new THREE.SphereGeometry(0.46, 12, 10);
    const steamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColor: { value: cSteam.clone() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormV;
        varying vec3 vViewD;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vNormV = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          vViewD = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColor;
        varying vec3 vNormV;
        varying vec3 vViewD;
        varying vec3 vLocalPos;
        ${GLSL_COMMON}
        void main() {
          // Soft center-weighted volumetric puff falloff (ndotv^2.2 dissolves sphere silhouettes!)
          float ndotv = clamp(abs(dot(normalize(vNormV), normalize(vViewD))), 0.0, 1.0);
          float softCore = pow(ndotv, 2.2);
          float wisp1 = mFbm(vLocalPos.xy * 3.8 + vec2(uTime * 1.4, -uTime * 2.6));
          float wisp2 = mNoise(vLocalPos.yz * 5.2 - vec2(uTime * 2.1, uTime * 1.3));
          float cloud = smoothstep(0.24, 0.86, wisp1 * 0.72 + wisp2 * 0.42);
          vec3 col = mix(uColor, vec3(0.96, 1.0, 1.0), softCore * 0.55);
          float alpha = clamp(softCore * cloud * uOpacity * 0.88, 0.0, 0.48);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col * (0.95 + softCore * 0.45), alpha);
        }
      `,
    });
    const steamInstanced = new THREE.InstancedMesh(steamGeo, steamMat, STEAM_COUNT);
    steamInstanced.visible = false;
    steamInstanced.frustumCulled = false;
    steamInstanced.renderOrder = 16;
    root.add(steamInstanced);

    const steamPool = new Array(STEAM_COUNT);
    for (let i = 0; i < STEAM_COUNT; i++) {
      steamPool[i] = {
        wingIdx: i % 6,
        phase: i / STEAM_COUNT,
        speed: 0.85 + (i % 5) * 0.22,
        spread: ((i % 7) - 3) * 0.18,
      };
    }

    // ------------------------------------------------------------------------
    // LAYER 8: DYNAMIC HDR COMBAT LIGHT (toggled off when idle)
    // ------------------------------------------------------------------------
    const coreLight = new THREE.PointLight(0x4cff1a, 0, 22, 1.6);
    coreLight.position.set(0, 2.0, 0);
    root.add(coreLight);

    // Persistent visual timeline (keeps 6-petal heatsink brand cooling smoothly!)
    const vis = {
      active: false,
      time: 0,
      spinPhase: 0,
      blastTriggered: false,
      beatBTriggered: false,
      beatATimer: 0,
      beatBTimer: 0,
      coolTimer: 0,
      coolingActive: false,
      particleTimer: 0,
      lastOriginX: 0,
      lastOriginY: MAELSTROM_CONFIG.baseHoverY,
      lastOriginZ: 0,
      lastYaw: 0,
      lastOverclock: 0,
      cachedBossGroup: null,
    };

    function getBossSeraphModel(state) {
      const direct = state?.bossModel || ctx?.bossModel || null;
      if (direct) return direct;
      if (!vis.cachedBossGroup && sceneRef && typeof sceneRef.getObjectByName === 'function') {
        vis.cachedBossGroup = sceneRef.getObjectByName('BossP2_OverclockedSingularity') || null;
      }
      return vis.cachedBossGroup?.userData?.model || vis.cachedBossGroup || null;
    }

    function driveBossSeraphModel(model, poseHint) {
      if (!model || !poseHint) return;
      if (typeof model.setWingFormation === 'function' && poseHint.wingFormation) {
        model.setWingFormation(poseHint.wingFormation, poseHint.wingFormationBlend ?? 1.0);
      }
      if (typeof model.setWingSpread === 'function' && poseHint.wingSpread !== undefined) {
        model.setWingSpread(poseHint.wingSpread);
      }
      if (typeof model.setFanSpeed === 'function' && poseHint.fanSpeed !== undefined) {
        model.setFanSpeed(poseHint.fanSpeed);
      }
      if (typeof model.setOverheat === 'function' && poseHint.overheat !== undefined) {
        model.setOverheat(poseHint.overheat);
      }
      if (typeof model.setCoreCharge === 'function' && poseHint.coreCharge !== undefined) {
        model.setCoreCharge(poseHint.coreCharge);
      }
    }

    function readWingWorldLocalPos(model, i, ox, oy, oz, yaw, isCompress, outVec) {
      const rootSock = model?.sockets?.[`wingRoot${i}`] || model?.anchors?.[`wingRoot${i}`];
      const tipSock = model?.sockets?.[`wingTip${i}`] || model?.anchors?.[`wingTip${i}`];
      if (rootSock && typeof rootSock.getWorldPosition === 'function') {
        rootSock.getWorldPosition(outVec);
        // Anchor dead-center over each GPU wing's physical axial turbo-fan hub (mid-span)!
        if (tipSock && typeof tipSock.getWorldPosition === 'function') {
          tipSock.getWorldPosition(tmpVec2);
          outVec.lerp(tmpVec2, isCompress ? 0.34 : 0.52);
        }
        // Convert world pos into root-local coords (root sits at (ox, 0, oz))
        outVec.x -= ox;
        outVec.z -= oz;
        return;
      }
      const w = wingBaseOffsets[i];
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      const lx = w.x * (isCompress ? 0.58 : 1.0);
      const lz = w.z + (isCompress ? 0.62 : 0.22);
      outVec.set(lx * cosY + lz * sinY, oy + w.y, -lx * sinY + lz * cosY);
    }

    function resetForNewCast(ox, oy, oz, yaw) {
      vis.active = true;
      vis.blastTriggered = false;
      vis.beatBTriggered = false;
      vis.beatATimer = 0;
      vis.beatBTimer = 0;
      vis.coolTimer = 0;
      vis.coolingActive = false;
      vis.lastOriginX = ox;
      vis.lastOriginY = oy;
      vis.lastOriginZ = oz;
      vis.lastYaw = yaw;
      vis.lastOverclock = 0;

      for (let i = 0; i < DEBRIS_COUNT; i++) {
        const d = debrisPool[i];
        d.angle = i * 2.3999632;
        d.radius = 3.5 + ((i * 37) % 100) / 100 * 10.2;
        d.y = 0.15 + ((i * 53) % 100) / 100 * 2.7;
        d.vx = d.vy = d.vz = 0;
      }
    }

    const handle = {
      group: root,

      update(argA, argB) {
        let state = argA;
        let dt = argB;
        if (typeof argA === 'number') {
          dt = argA;
          state = argB;
        }
        const safeDt = clamp(Number.isFinite(dt) && dt > 0 ? dt : (1 / 60), 0.001, 0.05);
        vis.time += safeDt;

        const boss = state?.boss || state;
        const atk = boss?.activeAttack || state?.activeAttack || null;
        const isMyAttack = Boolean(atk && atk.attackId === MAELSTROM_CONFIG.id);
        const st = isMyAttack ? (atk?.custom?._maelstrom || _fallbackScratch._maelstrom) : null;
        const bossModel = getBossSeraphModel(state);

        // Immediately clear persistent P2 heatsink floor brand if boss resets to Phase 1 for next employee!
        if (boss && boss.phase === 1 && !isMyAttack) {
          vis.coolingActive = false;
          vis.active = false;
          root.visible = false;
          coreLight.intensity = 0;
          return;
        }

        if (!isMyAttack && !vis.coolingActive) {
          root.visible = false;
          coreLight.intensity = 0;
          return;
        }

        root.visible = true;

        if (isMyAttack) {
          const ox = st?.originX ?? boss?.x ?? 0;
          const oy = st?.originY ?? boss?.y ?? MAELSTROM_CONFIG.baseHoverY;
          const oz = st?.originZ ?? boss?.z ?? 0;
          const yaw = st?.lockedYaw ?? boss?.yaw ?? 0;
          const stage = atk.stage || 'WINDUP';

          if (!vis.active || ((stage === 'WINDUP' || stage === 'WINDUP_HOLD') && (atk.elapsed ?? 0) < 0.05 && vis.blastTriggered)) {
            resetForNewCast(ox, oy, oz, yaw);
          }

          vis.lastOriginX = ox;
          vis.lastOriginY = oy;
          vis.lastOriginZ = oz;
          vis.lastYaw = yaw;
          vis.lastOverclock = st?.overclockNorm ?? clamp((atk.delayHeldSec ?? 0) / MAELSTROM_CONFIG.holdMaxSec, 0, 1);

          // Drive @22's real 6-wing Seraph model directly when available!
          if (st?.poseHint) {
            driveBossSeraphModel(bossModel, st.poseHint);
          }

          root.position.set(ox, 0, oz);
          const subStage = st?.subStage || (stage === 'WINDUP' || stage === 'WINDUP_HOLD' ? 'SUCTION' : stage === 'ACTIVE' ? 'BEAT_A' : 'VENT');
          const oc = vis.lastOverclock;

          const inWindup = stage === 'WINDUP' || stage === 'WINDUP_HOLD';
          const isCompress = subStage === 'COMPRESS';
          const windupFrac = clamp((atk.elapsed ?? 0) / Math.max(0.1, (atk.windupSec ?? 0.62) + (atk.delayHeldSec ?? 0)), 0, 1);

          if (inWindup) {
            funnelMesh.visible = true;
            const pinch = isCompress ? 0.34 : 1.0 - oc * 0.14;
            funnelMesh.scale.set(pinch, isCompress ? 0.72 : 1.0 + oc * 0.16, pinch);
            funnelMat.uniforms.uTime.value = vis.time;
            funnelMat.uniforms.uOpacity.value = isCompress ? 1.0 : clamp((atk.elapsed ?? 0) / 0.18, 0, 1);
            funnelMat.uniforms.uOverclock.value = oc;
            funnelMat.uniforms.uSpinSpeed.value = lerp(3.4, 7.2, oc);
            funnelMat.uniforms.uSnap.value = isCompress ? 1.0 : 0.0;

            const rpm = isCompress ? 1.5 : lerp(18.0, 44.0, oc);
            vis.spinPhase += rpm * safeDt;

            fanInstanced.visible = true;
            fanMat.uniforms.uTime.value = vis.time;
            fanMat.uniforms.uOpacity.value = clamp((atk.elapsed ?? 0) / 0.14, 0, 1);
            fanMat.uniforms.uOverclock.value = oc;
            fanMat.uniforms.uSpinPhase.value = vis.spinPhase;
            fanMat.uniforms.uSnap.value = isCompress ? 1.0 : 0.0;

            const foldAngle = isCompress ? 0.85 : lerp(0.25, 0.62, windupFrac);
            for (let i = 0; i < 6; i++) {
              const w = wingBaseOffsets[i];
              readWingWorldLocalPos(bossModel, i, ox, oy, oz, yaw, isCompress, tmpVec);
              dummy.position.copy(tmpVec);
              dummy.rotation.set(w.pitch, yaw + w.side * foldAngle, 0);
              const s = isCompress ? 0.82 : 1.0 + oc * 0.22;
              dummy.scale.set(s, s, s);
              dummy.updateMatrix();
              fanInstanced.setMatrixAt(i, dummy.matrix);
            }
            fanInstanced.instanceMatrix.needsUpdate = true;

            // Swirling inward layoff memos, glass shards & sparks
            debrisInstanced.visible = true;
            debrisMat.opacity = 0.92;
            const pullBoost = lerp(1.0, 1.65, oc);
            for (let i = 0; i < DEBRIS_COUNT; i++) {
              const d = debrisPool[i];
              d.angle += d.angSpeed * pullBoost * safeDt;
              if (isCompress) {
                d.radius = Math.max(1.3, d.radius - 14.0 * safeDt);
              } else {
                d.radius -= d.pullSpeed * pullBoost * safeDt;
                d.y = lerp(d.y, oy + 1.45, safeDt * 1.1);
                if (d.radius < 1.65) {
                  d.radius = 12.2 + (i % 7) * 0.32;
                  d.y = 0.14 + (i % 11) * 0.24;
                }
              }
              d.x = Math.sin(d.angle) * d.radius;
              d.z = Math.cos(d.angle) * d.radius;
              d.rx += 4.2 * safeDt;
              d.ry += 6.1 * safeDt;
              dummy.position.set(d.x, d.y, d.z);
              dummy.rotation.set(d.rx, d.ry, d.rz);
              dummy.scale.set(d.scale, d.scale, d.scale);
              dummy.updateMatrix();
              debrisInstanced.setMatrixAt(i, dummy.matrix);

              if (d.kind === 2) {
                tmpColor.copy(cEmerald).lerp(cCopper, oc);
                debrisInstanced.setColorAt(i, tmpColor);
              }
            }
            debrisInstanced.instanceMatrix.needsUpdate = true;
            if (debrisInstanced.instanceColor) debrisInstanced.instanceColor.needsUpdate = true;

            // Bonus GPU intake spark arcs via shared VFXManager when running in full browser
            vis.particleTimer += safeDt;
            if (vfxMgr?.particles?.spawnGlow && vis.particleTimer >= 0.04) {
              vis.particleTimer = 0;
              const a = vis.time * 7.3;
              const sr = 6.5 + Math.sin(vis.time * 4.1) * 3.5;
              const px = ox + Math.sin(a) * sr;
              const pz = oz + Math.cos(a) * sr;
              vfxMgr.particles.spawnGlow({
                x: px,
                y: 0.35 + (vis.time % 1.2),
                z: pz,
                vx: (ox - px) * 1.8,
                vy: 1.5,
                vz: (oz - pz) * 1.8,
                color: oc > 0.45 ? 0xff7a18 : 0x4cff1a,
                colorEnd: 0x00f0a8,
                size: 0.22,
                sizeEnd: 0.04,
                life: 0.36,
                gravity: 0,
                intensity: 2.4,
              });
            }

            floorMat.uniforms.uTime.value = vis.time;
            floorMat.uniforms.uOpacity.value = clamp((atk.elapsed ?? 0) / 0.16, 0, 1);
            floorMat.uniforms.uStage.value = isCompress ? 1.0 : 0.0;
            floorMat.uniforms.uProgress.value = windupFrac;
            floorMat.uniforms.uOverclock.value = oc;
            floorMat.uniforms.uSnap.value = isCompress ? 1.0 : 0.0;
            floorMat.uniforms.uYaw.value = yaw;

            domeMesh.visible = false;
            jetsMesh.visible = false;
            steamInstanced.visible = false;

            tmpColor.copy(cEmerald).lerp(cCopper, oc);
            if (isCompress) tmpColor.lerp(cGoldWhite, 0.75);
            coreLight.color.copy(tmpColor);
            coreLight.position.set(0, oy + 1.8, 0);
            coreLight.intensity = isCompress ? 14.0 : lerp(3.5, 9.5, oc);
            return;
          }

          // Trigger Beat A detonation burst!
          if (!vis.blastTriggered && (stage === 'ACTIVE' || stage === 'RECOVERY')) {
            vis.blastTriggered = true;
            vis.beatATimer = 0;
            vis.coolTimer = 0;
            vis.coolingActive = true;

            if (vfxMgr && typeof vfxMgr.pulseScreen === 'function') {
              vfxMgr.pulseScreen(oc > 0.45 ? 0xff7a18 : 0x4cff1a, 0.24 + oc * 0.12, 0.55 + oc * 0.25);
            }

            for (let i = 0; i < DEBRIS_COUNT; i++) {
              const d = debrisPool[i];
              const a = d.angle;
              const speed = 16.0 + (i % 13) * 1.45;
              d.x = Math.sin(a) * Math.min(d.radius, 3.6);
              d.z = Math.cos(a) * Math.min(d.radius, 3.6);
              d.vx = Math.sin(a) * speed;
              d.vy = 2.8 + (i % 9) * 0.85;
              d.vz = Math.cos(a) * speed;
            }
          }

          if (!vis.beatBTriggered && (st?.beatBFired || vis.beatATimer >= MAELSTROM_CONFIG.beatBDelaySec)) {
            vis.beatBTriggered = true;
            vis.beatBTimer = 0;
            if (vfxMgr && typeof vfxMgr.pulseScreen === 'function') {
              vfxMgr.pulseScreen(0xff7a18, 0.16, 0.35);
            }
          }

          // Update recovery cryo-steam plumes venting straight from Mercer's 6 Seraph exhaust vents!
          // Celebrates the CENTRIFUGAL HEAT VENT synergy (boss.heat >= 65) with radiant frost-cyan super-vent!
          if (stage === 'RECOVERY') {
            steamInstanced.visible = true;
            const cryoSuperVent = (boss?.heat ?? 0) >= 65;
            steamMat.uniforms.uTime.value = vis.time;
            steamMat.uniforms.uColor.value.copy(cryoSuperVent ? cCryoSynergy : cSteam);
            const steamEnv = st?.poseHint?.steamVent ?? 0.65;
            steamMat.uniforms.uOpacity.value = clamp(steamEnv * (cryoSuperVent ? 0.68 : 0.48), 0, 0.72);
            const sinY = Math.sin(yaw);
            const cosY = Math.cos(yaw);
            const speedBoost = cryoSuperVent ? 1.45 : 1.0;
            const scaleBoost = cryoSuperVent ? 1.32 : 1.0;
            for (let i = 0; i < STEAM_COUNT; i++) {
              const sp = steamPool[i];
              sp.phase = (sp.phase + sp.speed * speedBoost * safeDt) % 1.0;
              const w = wingBaseOffsets[sp.wingIdx];
              const exhaustSock = bossModel?.sockets?.[`exhaust${sp.wingIdx}`] || bossModel?.anchors?.[`exhaust${sp.wingIdx}`];
              const outDist = 0.35 + sp.phase * 2.9 * scaleBoost;
              if (exhaustSock && typeof exhaustSock.getWorldPosition === 'function') {
                exhaustSock.getWorldPosition(tmpVec);
                const wx = (tmpVec.x - ox) + (w.side * outDist * cosY + sp.spread * outDist * sinY);
                const wz = (tmpVec.z - oz) + (-w.side * outDist * sinY + sp.spread * outDist * cosY);
                dummy.position.set(wx, tmpVec.y + sp.phase * 1.95 * scaleBoost, wz);
              } else {
                const lx = w.x + w.side * outDist;
                const lz = w.z + sp.spread * outDist;
                dummy.position.set(lx * cosY + lz * sinY, oy + w.y + sp.phase * 1.95 * scaleBoost, -lx * sinY + lz * cosY);
              }
              // Taper gently in at nozzle and billow gracefully upward as mist fades
              const puffScale = (0.30 + sp.phase * 1.12) * Math.sin(clamp(sp.phase, 0.05, 0.98) * Math.PI) * scaleBoost;
              dummy.scale.set(puffScale * 1.2, puffScale * 0.85, puffScale * 1.2);
              dummy.rotation.set(sp.phase * 2.0, sp.phase * 3.0, 0);
              dummy.updateMatrix();
              steamInstanced.setMatrixAt(i, dummy.matrix);
            }
            steamInstanced.instanceMatrix.needsUpdate = true;
          } else {
            steamInstanced.visible = false;
          }
        } else {
          root.position.set(vis.lastOriginX, 0, vis.lastOriginZ);
          steamInstanced.visible = false;
        }

        // Advance post-detonation visuals (Beat A Dome, Beat B 6 Jets, Flying Memos, Cooling Brand)
        funnelMesh.visible = false;
        fanInstanced.visible = false;

        vis.beatATimer += safeDt;
        vis.coolTimer += safeDt;

        const domeNorm = clamp(vis.beatATimer / 0.36, 0, 1);
        if (domeNorm < 1.0) {
          domeMesh.visible = true;
          const domeR = lerp(
            0.7,
            MAELSTROM_CONFIG.beatARadius + vis.lastOverclock * 0.65,
            1.0 - Math.pow(1.0 - domeNorm, 2.6)
          );
          domeMesh.scale.set(domeR, domeR * 0.78, domeR);
          domeMesh.position.y = 0.05;
          domeMat.uniforms.uTime.value = vis.time;
          domeMat.uniforms.uProgress.value = domeNorm;
          domeMat.uniforms.uOverclock.value = vis.lastOverclock;
          domeMat.uniforms.uOpacity.value = 1.0;
        } else {
          domeMesh.visible = false;
        }

        let beatBNorm = 0;
        if (vis.beatBTriggered) {
          vis.beatBTimer += safeDt;
          beatBNorm = clamp(vis.beatBTimer / 0.44, 0, 1);
          if (beatBNorm < 1.0) {
            jetsMesh.visible = true;
            jetsMesh.rotation.y = vis.lastYaw;
            jetsMat.uniforms.uTime.value = vis.time;
            jetsMat.uniforms.uProgress.value = beatBNorm;
            jetsMat.uniforms.uOverclock.value = vis.lastOverclock;
            jetsMat.uniforms.uOpacity.value = 1.0;
          } else {
            jetsMesh.visible = false;
          }
        } else {
          jetsMesh.visible = false;
        }

        const debrisFade = 1.0 - clamp((vis.beatATimer - 0.45) / 0.90, 0, 1);
        if (debrisFade > 0.01) {
          debrisInstanced.visible = true;
          debrisMat.opacity = debrisFade * 0.92;
          for (let i = 0; i < DEBRIS_COUNT; i++) {
            const d = debrisPool[i];
            d.vy -= 14.5 * safeDt;
            d.vx *= 1.0 - 1.4 * safeDt;
            d.vz *= 1.0 - 1.4 * safeDt;
            d.x += d.vx * safeDt;
            d.y += d.vy * safeDt;
            d.z += d.vz * safeDt;
            if (d.y < 0.04) {
              d.y = 0.04;
              d.vy = Math.abs(d.vy) * 0.35;
              d.vx *= 0.65;
              d.vz *= 0.65;
            }
            d.rx += 7.5 * safeDt;
            d.ry += 9.2 * safeDt;
            dummy.position.set(d.x, d.y, d.z);
            dummy.rotation.set(d.rx, d.ry, d.rz);
            dummy.scale.set(d.scale, d.scale, d.scale);
            dummy.updateMatrix();
            debrisInstanced.setMatrixAt(i, dummy.matrix);
          }
          debrisInstanced.instanceMatrix.needsUpdate = true;
        } else {
          debrisInstanced.visible = false;
        }

        const brandFade = 1.0 - clamp((vis.coolTimer - 4.5) / 2.0, 0, 1);
        floorMat.uniforms.uTime.value = vis.time;
        floorMat.uniforms.uStage.value = vis.beatBTriggered ? 3.0 : 2.0;
        floorMat.uniforms.uOverclock.value = vis.lastOverclock;
        floorMat.uniforms.uBeatA.value = clamp(vis.beatATimer / 0.38, 0, 1);
        floorMat.uniforms.uBeatB.value = vis.beatBTriggered ? clamp(vis.beatBTimer / 0.48, 0, 1) : 0.0;
        floorMat.uniforms.uCoolAge.value = vis.coolTimer;
        floorMat.uniforms.uYaw.value = vis.lastYaw;
        floorMat.uniforms.uOpacity.value = brandFade;

        const lightA = Math.pow(1.0 - clamp(vis.beatATimer / 0.45, 0, 1), 2.0) * 20.0;
        const lightB = vis.beatBTriggered ? Math.pow(1.0 - clamp(vis.beatBTimer / 0.45, 0, 1), 2.0) * 14.0 : 0;
        const ventGlow = steamInstanced.visible ? 2.4 : 0;
        coreLight.intensity = lightA + lightB + ventGlow;
        if (lightA + lightB > 1.0) {
          coreLight.color.copy(cCopper).lerp(cGoldWhite, clamp((lightA + lightB) / 24.0, 0, 0.8));
        } else {
          coreLight.color.copy(cCyan);
        }

        if (!isMyAttack && vis.coolTimer >= 6.5) {
          vis.coolingActive = false;
          vis.active = false;
          root.visible = false;
          coreLight.intensity = 0;
        }
      },

      dispose() {
        if (sceneKey && _sceneVisualHandles.get(sceneKey) === handle) {
          _sceneVisualHandles.delete(sceneKey);
        }
        if (root.parent) root.parent.remove(root);
        funnelGeo.dispose();
        funnelMat.dispose();
        fanGeo.dispose();
        fanMat.dispose();
        debrisGeo.dispose();
        debrisMat.dispose();
        floorGeo.dispose();
        floorMat.dispose();
        domeGeo.dispose();
        domeMat.dispose();
        jetsGeo.dispose();
        jetsMat.dispose();
        steamGeo.dispose();
        steamMat.dispose();
      },
    };

    // Store handle on ctx & per-scene map so both VFXManager and P2Registry share ONE crisp 7-DC instance!
    if (ctx && typeof ctx === 'object') {
      ctx._maelstromHandle = handle;
    }
    if (sceneKey) {
      _sceneVisualHandles.set(sceneKey, handle);
    }
    return handle;
  },

  /**
   * Compatible with BOTH VFXManager (`updateVisuals(THREE, ctx, simState, dt)`)
   * AND P2Registry (`ctrl.update(simState, dt)` or `updateVisuals(THREE, handle, state, dt)`).
   */
  updateVisuals(_THREE, ctxOrHandle, argA, argB) {
    const handle = ctxOrHandle?._maelstromHandle || ctxOrHandle;
    if (handle && typeof handle.update === 'function') {
      handle.update(argA, argB);
    }
  },

  disposeVisuals(_THREE, ctxOrHandle) {
    const handle = ctxOrHandle?._maelstromHandle || ctxOrHandle;
    if (handle && typeof handle.dispose === 'function') {
      handle.dispose();
    }
    if (ctxOrHandle && ctxOrHandle._maelstromHandle) {
      delete ctxOrHandle._maelstromHandle;
    }
  },
};

export const createVisuals = attack.createVisuals;
export const updateVisuals = attack.updateVisuals;
export const disposeVisuals = attack.disposeVisuals;
export default attack;
