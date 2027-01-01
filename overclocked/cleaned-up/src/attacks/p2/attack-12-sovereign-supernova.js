/**
 * src/attacks/p2/attack-12-sovereign-supernova.js
 * Phase 2 Signature Ultimate — SOVEREIGN SUPERNOVA
 * Owner: Session 50 (@attacks2)
 *
 * Pure Native ES Module (.js) — ZERO top-level Three.js or DOM imports!
 * Runs identically in headless Node 24 60Hz balance simulations (@96) and 1920x1080 WebGL2 browsers.
 * Optional Three.js custom-GLSL visual factory is mounted ONLY in browser via
 * `createVisuals(THREE, ctx)` / `updateVisuals(THREE, ctx, simState, dt)` / `disposeVisuals(THREE, ctx)`.
 *
 * Spec & Studio Integrations:
 *  - notes/soulslike-combat-spec.md (Archetype 6: Arena-Wrecker / Ultimate, 135-175 fair dmg cap)
 *  - notes/combat-controls-charter.md + src/attacks/p2/registry.js (OVERCLOCK_HOLD / slot6_hold / ULTIMATE)
 *  - notes/ceo-parody-bible.md (100% trademark-clean Verdant Silicon satire)
 *  - notes/art-direction-bible.md (Dark Luxury Silicon Gothic, HDR selective bloom, <18 draw calls)
 *  - notes/audio-budget.md + @92 SFX cues (p2_supernova_charge/detonate/ring/beams/vent + canonical IDs)
 *  - src/boss/model-p2.js (@22 hex_halo, wingSpread, fanSpeed 0..8, coreCharge, overheat, anchors/sockets)
 *  - src/render/vfx.js (@16 plugin host ctx.rootGroup, ctx.vfx, supernova/glass_shatter GPU bursts)
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

// =============================================================================
// 1. TUNABLE SPEC CONFIGURATION (Binding to notes/soulslike-combat-spec.md)
// =============================================================================

export const SUPERNOVA_CONFIG = Object.freeze({
  id: 'p2_sovereign_supernova',
  name: 'Sovereign Supernova',
  shortName: 'Supernova',
  subtitle: 'COMPUTE DENSITY: CRITICAL',
  slotKey: 'ult',
  charterSlot: 'slot6_hold',

  // Timing envelope (seconds @ 60Hz) — aligned with Archetype 6 spec!
  windupSec: 1.10,             // 0.00-0.85s Ascent + Gravity Well, 0.85-1.10s Eerie Silence Peak
  silenceStartSec: 0.85,       // 0.25s classic soulslike delayed hang catching early panic-rollers
  releaseGlintSec: 1.00,       // Final 0.10s crisp glint + snap cue read by fair AI & players
  activeSec: 2.70,             // 1.10s -> 3.80s: Core Blast + 3 Rings + 4 Steerable Beams + Glass Storm
  recoverySec: 1.35,           // 3.80s -> 5.15s: Thermal Throttle descent & open punish window

  // Resource & anti-spam gates (Archetype 6: +32 Heat, >=12s CD, strict fair damage cap)
  cooldownSec: 12.5,
  heatCost: 32,
  overclockCost: 45,
  overclockGain: 0,
  hitstopSec: 0.150,
  maxTotalDamagePerCast: 175,  // Strict per-cast ceiling so overlapping hazards never cheaply 1-tap

  // Ascension & hyper-armor windows
  baseHoverY: WORLD.BOSS_P2_HOVER_Y ?? 0.6,
  peakHoverY: 4.55,
  hyperArmorStartSec: 0.36,    // Early 0.36s ascent is poise-interruptible by bold veterans!

  // Stage 1: Updraft gravity well (mild stamina pressure, never inescapable)
  gravityPullRadius: 15.5,
  gravityPullAccel: 2.2,       // m/s^2 inward tug during ascent (0.00-0.85s)
  gravityStaminaDrain: 5.0,    // gentle sprint pressure when fighting updraft

  // Stage 3A: Core Implosion Blast directly beneath Mercer (punishes greedy ankle-huggers)
  coreBlastRadius: 5.2,
  coreBlastDamage: 112,
  coreBlastStaminaDmg: 65,
  coreBlastPoiseDmg: 75,
  coreBlastKnockback: 13.5,
  coreBlastDuration: 0.20,
  coreBlastPropWreckRadius: 12.0,

  // Stage 3B: 3 Staggered Annular Shock-Rings (>= 0.55s gaps exceed 0.40s light-roll i-frames!)
  rings: Object.freeze([
    Object.freeze({
      index: 0,
      spawnActiveSec: 0.02,    // Immediate fast lead wave catches early panic-rollers
      startRadius: 2.0,
      maxRadius: WORLD.ARENA_RADIUS,
      speed: 14.5,
      bandWidth: 1.55,
      damage: 42,
      staminaDamage: 32,
      poiseDamage: 42,
      knockback: 8.5,
      color: '#4cff1a',
    }),
    Object.freeze({
      index: 1,
      spawnActiveSec: 0.57,    // +0.55s delayed slower cadence-breaker
      startRadius: 1.8,
      maxRadius: WORLD.ARENA_RADIUS,
      speed: 10.6,
      bandWidth: 1.70,
      damage: 46,
      staminaDamage: 36,
      poiseDamage: 48,
      knockback: 9.0,
      color: '#ffc845',
    }),
    Object.freeze({
      index: 2,
      spawnActiveSec: 1.14,    // +0.57s rapid double-beat finisher pulse
      startRadius: 2.0,
      maxRadius: WORLD.ARENA_RADIUS,
      speed: 17.2,
      bandWidth: 1.45,
      damage: 39,
      staminaDamage: 30,
      poiseDamage: 38,
      knockback: 7.5,
      color: '#14e8ff',
    }),
  ]),

  // Stage 4A: 4 Boss-Steerable Spiraling Ray-Traced Prism Beams (generous 90-deg wedges!)
  beamCount: 4,
  beamPreviewStartSec: 0.72,   // 0.30s crisp aiming sightlines before beams ignite
  beamActiveStartSec: 1.02,
  beamActiveEndSec: 2.60,
  beamInnerRadius: 2.8,        // Brave inner dead-zone directly beneath Mercer
  beamOuterRadius: WORLD.ARENA_RADIUS,
  beamHalfWidth: 0.52,
  beamBaseAngularVel: 0.92,    // rad/s default clockwise sweep
  beamMaxAngularVel: 1.48,     // Boss moveX steers CW or reverses CCW smoothly!
  beamSteerAccel: 3.4,         // Weighty inertia makes reversals readable & skill-expressive
  beamDamage: 37,
  beamStaminaDamage: 28,
  beamPoiseDamage: 34,
  beamKnockback: 7.0,
  beamHitIcdSec: 0.55,

  // Stage 4B: Zero-G Skylight Glass Storm (3 staggered salvos x 6 telegraphed lances)
  glassSalvoTimesSec: Object.freeze([1.08, 1.58, 2.08]), // 0.50s staggered salvos
  glassShardsPerSalvo: 6,
  glassTelegraphSec: 0.50,     // 0.50s glowing equilateral-triangle floor reticle before plunge
  glassImpactRadius: 1.55,
  glassDamage: 30,
  glassStaminaDamage: 24,
  glassPoiseDamage: 25,
  glassKnockback: 5.5,
  glassObservedVelDelaySec: 0.25, // Fair delayed velocity observation (ZERO input reading!)
  glassTotalVisualShards: 48,

  // WorkLink live chat & combat flavor lines (100% safe Verdant Silicon satire)
  worklinkLines: Object.freeze({
    windup: 'Wait—why are the skylight glass panes floating?!',
    silence: 'He just spiked building draw to 135 megawatts—HOLD YOUR ROLL!',
    detonate: 'IS SUPERNOVA COVERED UNDER SEVERANCE?!',
    recovery: 'Thermal throttle! Six wings are venting—PUSH IN NOW!',
  }),
});

// =============================================================================
// 2. PURE-SIM MATH & DETERMINISTIC STATE HELPERS (ZERO THREE / ZERO DOM)
// =============================================================================

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

function easeInOutQuad(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) * 0.5;
}

function clampToArena(x, z, margin = 1.2) {
  const maxR = Math.max(1.0, (WORLD.ARENA_RADIUS ?? 18.0) - margin);
  const dSq = x * x + z * z;
  if (dSq <= maxR * maxR) return { x, z };
  const s = maxR / Math.sqrt(dSq);
  return { x: x * s, z: z * s };
}

/**
 * Perpendicular distance from point (px, pz) to a beam segment along (dx, dz) from innerR..outerR.
 */
function distancePointToBeamSegment(px, pz, ox, oz, dx, dz, innerR, outerR) {
  const rx = px - ox;
  const rz = pz - oz;
  const proj = rx * dx + rz * dz;
  if (proj < innerR || proj > outerR) return Infinity;
  return Math.abs(rx * dz - rz * dx);
}

// Live per-cast runtime pointer (bridges real GameEngine where simState.boss.activeAttack omits `.custom`)
let _latestSupernovaState = null;

// Per-scene idempotency guard so main.js registering via BOTH VFXManager & P2Registry never double-mounts!
const _visualHandlesByScene = new WeakMap();

/**
 * Initialize or fetch per-cast runtime state stored on ctx.custom / ctx.scratch / activeAttack.custom.
 */
function ensureSupernovaState(ctx) {
  const bag = ctx?.custom || ctx?.scratch || ctx?.boss?.activeAttack?.custom;
  if (!bag) return null;

  if (!bag.supernova) {
    const boss = ctx.boss || { x: 0, y: SUPERNOVA_CONFIG.baseHoverY, z: 0, yaw: 0 };
    const rand = typeof ctx.rand === 'function' ? ctx.rand : () => 0.5;
    const totalVisualShards = SUPERNOVA_CONFIG.glassTotalVisualShards;

    const shardSeeds = [];
    for (let i = 0; i < totalVisualShards; i++) {
      const a = (i / totalVisualShards) * Math.PI * 2 + (rand() - 0.5) * 0.25;
      shardSeeds.push({
        index: i,
        baseAngle: a,
        orbitRadius: 3.4 + (i % 5) * 1.45 + rand() * 0.8,
        orbitHeight: 3.2 + (i % 4) * 1.05 + rand() * 0.7,
        orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.85 + rand() * 0.9),
        spinRate: 1.5 + rand() * 3.0,
        scale: 0.36 + rand() * 0.42,
        assignedSalvo: -1,
        lanceId: -1,
      });
    }

    bag.supernova = {
      castId: Math.floor(rand() * 1e9),
      originX: boss.x || 0,
      originZ: boss.z || 0,
      startY: boss.y ?? SUPERNOVA_CONFIG.baseHoverY,
      elapsed: 0,
      activeElapsed: -1,
      recoveryElapsed: -1,
      stage: 'ASCENT',          // 'ASCENT'|'SILENCE'|'DETONATION'|'BEAMS_STORM'|'THROTTLE'|'DONE'
      hoverY: boss.y ?? SUPERNOVA_CONFIG.baseHoverY,
      coreCharge: 0,            // 0..1.5 (drives @22 setCoreCharge)
      collapseProgress: 0,      // 0..1 during Stage 2 silence pinhole
      detonationFlash: 0,       // decays 1..0 after core blast
      glintFlash: 0,            // crisp 0.10s anamorphic release glint flash
      domeProgress: 0,          // 0..1 expanding implosion dome
      throttleGlow: 0,          // 0..1 molten amber -> cool in recovery
      wingFlare: 0,             // 0..1 drives @22 hex_halo blend
      fanSpeedMult: 1,          // 0..8 drives @22 setFanSpeed
      emissiveBoost: 1,         // 0..4 drives @22 setEmissiveBoost
      isOverclocked: Boolean((boss.heat ?? 0) >= 75 || (boss.overclock ?? 0) >= 75),
      beamReversalFlash: 0,     // visual torque pulse when boss reverses beam spin
      silenceCued: false,
      glintCued: false,
      detonated: false,
      beamPreviewCued: false,
      beamsLiveCued: false,
      recoveryCued: false,

      // Per-cast strict fair damage ceiling (<= 175 total damage!)
      totalDamageDealt: 0,
      hitsLanded: 0,
      beamLastHitTime: [-9, -9, -9, -9],

      // Active expanding annular shock-rings
      spawnedRings: [false, false, false],
      rings: [],

      // 4 boss-steerable spiraling ray-traced prism beams
      beamAngle: (boss.yaw || 0) + Math.PI * 0.25,
      beamAngularVel: SUPERNOVA_CONFIG.beamBaseAngularVel,
      beamPreviewActive: false,
      beamsActive: false,
      beamIntensity: 0,
      beamSteerDir: 0,

      // Skylight Glass Storm salvos & locked lances
      spawnedSalvos: [false, false, false],
      lances: [],
      shardSeeds,
      nextLanceId: 1,

      // Delayed velocity ring buffer (~15 ticks = 0.25s) — strict anti-input-reading compliance!
      targetHistory: [],

      // Fair AI visible hazard telemetry snapshot (@51 ai-brain & @96 balance-sim)
      aiHazards: {
        stage: 'ASCENT',
        originX: boss.x || 0,
        originZ: boss.z || 0,
        coreDangerRadius: SUPERNOVA_CONFIG.coreBlastRadius,
        coreDetonateIn: SUPERNOVA_CONFIG.windupSec,
        rings: [],
        beams: [],
        glassReticles: [],
        isRecoveryOpen: false,
      },
    };
  }
  return bag.supernova;
}

/**
 * Strictly enforce the Archetype 6 per-cast damage ceiling (<= 175 total HP damage)
 * while still preserving stamina pressure & stagger so overlapping waves never cheaply 1-shot.
 */
function allocateFairDamage(st, rawDamage) {
  const remaining = Math.max(0, SUPERNOVA_CONFIG.maxTotalDamagePerCast - st.totalDamageDealt);
  if (remaining <= 0) return 0;
  const mult = st.hitsLanded >= 2 ? 0.72 : 1.0;
  return Math.min(remaining, Math.max(1, Math.round(rawDamage * mult)));
}

// 'id:name' = this attack's own figure draws it. As plain 'supernova_...' every one of them, and every single shard of glass,
// set off another golden explosion 13 m wide, on top of the figure (vfx.js, handleVfxCue).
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

function setHoverY(ctx, y) {
  if (ctx && typeof ctx.setBossHoverY === 'function') {
    ctx.setBossHoverY(y);
  } else if (ctx?.boss) {
    ctx.boss.y = y;
  }
}

function wreckProps(ctx, x, z, radius, force) {
  if (ctx && typeof ctx.impulseProps === 'function') {
    ctx.impulseProps(x, z, radius, force);
  } else if (ctx && typeof ctx.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(x, z, radius, force);
  }
}

/**
 * Spawn one salvo of 6 crystalline skylight glass lances:
 *  - 2 lances lead target's delayed observed velocity (from 0.25s ago — ZERO input reading!)
 *  - 4 lances punctuate outer orbital lanes between the spiraling beams with wide safe pockets!
 */
function spawnGlassSalvo(ctx, st, salvoIdx) {
  const cfg = SUPERNOVA_CONFIG;
  const rand = typeof ctx.rand === 'function' ? ctx.rand : () => 0.5;
  const now = st.activeElapsed;
  const impactTime = now + cfg.glassTelegraphSec;

  const delayedSample = st.targetHistory.length > 0
    ? st.targetHistory[0]
    : ctx.target
      ? { x: ctx.target.x, z: ctx.target.z, vx: 0, vz: 0 }
      : { x: st.originX, z: st.originZ + 6.5, vx: 0, vz: 0 };

  const plannedPoints = [];

  // Lance 0 & 1: Delayed observed-velocity lead & flank pair (cleanly dodgeable!)
  // Anti-Heal synergy: if target was observed sipping an Espresso Flask, Lance 0 zeroes in on their heal spot!
  const isTargetHealing = Boolean(ctx.target?.isHealing || ctx.target?.actionState === 'HEALING');
  const leadScale = isTargetHealing ? 0.08 : 0.34;
  const leadX = delayedSample.x + clamp(delayedSample.vx, -8, 8) * leadScale;
  const leadZ = delayedSample.z + clamp(delayedSample.vz, -8, 8) * leadScale;
  plannedPoints.push(clampToArena(leadX, leadZ, 1.8));

  const perpAngle = Math.atan2(delayedSample.vz || 1, delayedSample.vx || 0) + (salvoIdx % 2 === 0 ? 1.15 : -1.15);
  plannedPoints.push(
    clampToArena(
      delayedSample.x + Math.cos(perpAngle) * 3.8,
      delayedSample.z + Math.sin(perpAngle) * 3.8,
      1.8
    )
  );

  // Lances 2..5: 4 staggered prism wedges placed ahead of the 4 spiraling beams,
  // enforcing >= 3.2m inter-lance spacing so readable safe corridors ALWAYS exist!
  const baseBeamAngle = st.beamAngle + st.beamAngularVel * (cfg.glassTelegraphSec * 0.65);
  const ringBand = salvoIdx === 0 ? 6.8 : salvoIdx === 1 ? 10.6 : 8.6;
  for (let b = 0; b < 4; b++) {
    const wedgeAngle = baseBeamAngle + b * (Math.PI * 0.5) + 0.42 + (rand() - 0.5) * 0.22;
    const dist = ringBand + (b % 2 === 0 ? -1.4 : 2.1) + (rand() - 0.5) * 1.1;
    const pt = clampToArena(
      st.originX + Math.sin(wedgeAngle) * dist,
      st.originZ + Math.cos(wedgeAngle) * dist,
      1.8
    );

    let tooClose = false;
    for (const prev of plannedPoints) {
      const dx = pt.x - prev.x;
      const dz = pt.z - prev.z;
      if (dx * dx + dz * dz < 3.2 * 3.2) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) {
      const altAngle = wedgeAngle + 0.45;
      plannedPoints.push(
        clampToArena(
          st.originX + Math.sin(altAngle) * (dist + 2.2),
          st.originZ + Math.cos(altAngle) * (dist + 2.2),
          1.8
        )
      );
    } else {
      plannedPoints.push(pt);
    }
  }

  for (let i = 0; i < plannedPoints.length; i++) {
    const pt = plannedPoints[i];
    const lanceId = st.nextLanceId++;
    const shardIndex = (salvoIdx * cfg.glassShardsPerSalvo + i) % st.shardSeeds.length;
    st.shardSeeds[shardIndex].assignedSalvo = salvoIdx;
    st.shardSeeds[shardIndex].lanceId = lanceId;

    const lance = {
      id: lanceId,
      salvoIdx,
      shardIndex,
      x: pt.x,
      z: pt.z,
      spawnTime: now,
      impactTime,
      radius: cfg.glassImpactRadius,
      impacted: false,
      impactFlash: 0,
    };
    st.lances.push(lance);

    const teleSpec = {
      shape: TELEGRAPH_SHAPE.TRIANGLE,
      x: pt.x,
      z: pt.z,
      yaw: st.beamAngle + i * 0.7,
      radius: cfg.glassImpactRadius,
      duration: cfg.glassTelegraphSec,
      impactIn: cfg.glassTelegraphSec,
      color: '#14e8ff',
      followBoss: false,
    };
    if (typeof ctx.publishAiTelegraph === 'function') {
      ctx.publishAiTelegraph(teleSpec);
    } else if (typeof ctx.spawnTelegraph === 'function') {
      ctx.spawnTelegraph(teleSpec);
    }
  }

  safeEmitVfx(ctx, 'p2_sovereign_supernova:glass_salvo', {
    salvoIdx,
    count: plannedPoints.length,
    points: plannedPoints,
    telegraphSec: cfg.glassTelegraphSec,
  });
}

/**
 * Rebuild fair AI-visible hazard telemetry snapshot (@51 ai-brain & @96 balance-sim).
 */
function updateAiHazardsSnapshot(st) {
  const cfg = SUPERNOVA_CONFIG;
  const h = st.aiHazards;
  h.stage = st.stage;
  h.originX = st.originX;
  h.originZ = st.originZ;
  h.coreDangerRadius = cfg.coreBlastRadius;
  h.coreDetonateIn = st.detonated ? 0 : Math.max(0, cfg.windupSec - st.elapsed);
  h.isRecoveryOpen = st.stage === 'THROTTLE';

  h.rings.length = 0;
  for (const r of st.rings) {
    if (!r.expired) {
      h.rings.push({
        index: r.index,
        x: r.x,
        z: r.z,
        radius: r.radius,
        innerRadius: Math.max(0, r.radius - r.bandWidth * 0.5),
        outerRadius: r.radius + r.bandWidth * 0.5,
        speed: r.speed,
        bandWidth: r.bandWidth,
      });
    }
  }

  h.beams.length = 0;
  if (st.beamPreviewActive || st.beamsActive) {
    for (let i = 0; i < cfg.beamCount; i++) {
      h.beams.push({
        index: i,
        originX: st.originX,
        originZ: st.originZ,
        angle: st.beamAngle + i * ((Math.PI * 2) / cfg.beamCount),
        angularVel: st.beamAngularVel,
        innerRadius: cfg.beamInnerRadius,
        outerRadius: cfg.beamOuterRadius,
        halfWidth: cfg.beamHalfWidth,
        live: st.beamsActive,
        igniteIn: st.beamsActive ? 0 : Math.max(0, cfg.beamActiveStartSec - st.activeElapsed),
      });
    }
  }

  h.glassReticles.length = 0;
  for (const l of st.lances) {
    if (!l.impacted) {
      h.glassReticles.push({
        id: l.id,
        x: l.x,
        z: l.z,
        radius: l.radius,
        impactIn: Math.max(0, l.impactTime - st.activeElapsed),
      });
    }
  }
}

/**
 * Public pure-sim query for @51 AI & @96 balance sims to inspect currently visible hazards.
 */
export function querySupernovaHazards(attackState) {
  const st =
    attackState?.custom?.supernova ||
    attackState?.boss?.activeAttack?.custom?.supernova ||
    attackState?.activeAttack?.custom?.supernova ||
    attackState?.supernova ||
    null;
  return st ? st.aiHazards : null;
}

/**
 * Pure geometric danger check at floor coordinate (x, z) with optional lookAheadSec.
 */
export function isPointInSupernovaHazard(attackState, x, z, lookAheadSec = 0) {
  const h = querySupernovaHazards(attackState);
  if (!h || h.isRecoveryOpen) return false;

  const dx0 = x - h.originX;
  const dz0 = z - h.originZ;
  const distCenter = Math.hypot(dx0, dz0);

  if (h.coreDetonateIn > 0 && h.coreDetonateIn <= lookAheadSec + 0.25 && distCenter <= h.coreDangerRadius) {
    return true;
  }

  for (const r of h.rings) {
    const projectedR = r.radius + r.speed * lookAheadSec;
    if (Math.abs(distCenter - projectedR) <= r.bandWidth * 0.55) return true;
  }

  for (const b of h.beams) {
    if (!b.live && b.igniteIn > lookAheadSec + 0.2) continue;
    const a = b.angle + b.angularVel * lookAheadSec;
    const d = distancePointToBeamSegment(
      x,
      z,
      b.originX,
      b.originZ,
      Math.sin(a),
      Math.cos(a),
      b.innerRadius,
      b.outerRadius
    );
    if (d <= b.halfWidth + 0.35) return true;
  }

  for (const g of h.glassReticles) {
    if (g.impactIn <= lookAheadSec + 0.35) {
      const gx = x - g.x;
      const gz = z - g.z;
      if (gx * gx + gz * gz <= (g.radius + 0.3) * (g.radius + 0.3)) return true;
    }
  }

  return false;
}

// =============================================================================
// 3. PURE-SIM ATTACK DEFINITION (src/contracts/attack.js & p2/registry.js COMPLIANT)
// =============================================================================

function cancelSupernova(ctx) {
  setHoverY(ctx, SUPERNOVA_CONFIG.baseHoverY);
  if (typeof ctx?.setPoseHint === 'function') {
    ctx.setPoseHint('normal', 0);
  }
  const st = ctx?.custom?.supernova || ctx?.scratch?.supernova || ctx?.boss?.activeAttack?.custom?.supernova;
  if (st) {
    st.stage = 'DONE';
    st.beamsActive = false;
    st.beamPreviewActive = false;
    st.beamIntensity = 0;
    st.wingFlare = 0;
    st.throttleGlow = 0;
    updateAiHazardsSnapshot(st);
  }
}

/**
 * While ACTIVE, this file is called twice per step: by the boss controller (it owns time, picture and sound) and then by
 * the game engine (its hitboxes are the ones that really hit). The engine call only lands the hits, on exactly the rings,
 * beams and shards that are drawn at that moment.
 */
function isEngineCall(ctx) {
  return typeof ctx?.wasEmitted === 'function';
}

function countHit(st, target, dmg) {
  if (target.isInvulnerable || dmg <= 0) return;
  st.totalDamageDealt = Math.min(SUPERNOVA_CONFIG.maxTotalDamagePerCast, st.totalDamageDealt + dmg);
  st.hitsLanded += 1;
}

function landSupernovaHits(ctx, st) {
  const cfg = SUPERNOVA_CONFIG;
  const target = ctx.target;
  if (!target || !st.detonated || typeof ctx.spawnHitbox !== 'function') return;
  const empR = WORLD.EMPLOYEE_RADIUS ?? 0.48;

  // Where the target was a moment ago: the glass shards aim at that, never at the live input
  st.targetHistory.push({ t: st.elapsed, x: target.x, z: target.z, vx: target.vx || 0, vz: target.vz || 0 });
  const keep = Math.max(1, Math.round(cfg.glassObservedVelDelaySec * 60));
  while (st.targetHistory.length > keep) st.targetHistory.shift();

  for (const ring of st.rings) {
    if (ring.expired || ring.hitApplied) continue;
    const innerR = Math.max(0.2, ring.radius - ring.bandWidth * 0.5);
    const outerR = ring.radius + ring.bandWidth * 0.5;
    const dist = Math.hypot(target.x - ring.x, target.z - ring.z);
    if (dist + empR < innerR || dist - empR > outerR) continue;
    const dmg = allocateFairDamage(st, ring.damage);
    ctx.spawnHitbox({
      shape: HITBOX_SHAPE.RING,
      x: ring.x,
      y: 0,
      z: ring.z,
      innerRadius: innerR,
      radius: outerR,
      height: 1.6,
      damage: dmg,
      staminaDamage: ring.staminaDamage,
      poiseDamage: ring.poiseDamage,
      knockback: ring.knockback,
      damageType: DAMAGE_TYPE.SHOCKWAVE,
      unblockable: false,
      destroysProps: true,
      durationSec: 1.5 / 60,
    });
    ring.hitApplied = true;
    countHit(st, target, dmg);
  }

  if (st.beamsActive) {
    for (let b = 0; b < cfg.beamCount; b++) {
      if (st.activeElapsed - st.beamLastHitTime[b] < cfg.beamHitIcdSec) continue;
      const angle = st.beamAngle + b * ((Math.PI * 2) / cfg.beamCount);
      const perpDist = distancePointToBeamSegment(
        target.x, target.z, st.originX, st.originZ,
        Math.sin(angle), Math.cos(angle), cfg.beamInnerRadius, cfg.beamOuterRadius
      );
      if (perpDist > cfg.beamHalfWidth + empR) continue;
      const dmg = allocateFairDamage(st, cfg.beamDamage);
      ctx.spawnHitbox({
        shape: HITBOX_SHAPE.BEAM,
        x: st.originX,
        y: 0,
        z: st.originZ,
        yaw: angle,
        innerRadius: cfg.beamInnerRadius,
        length: cfg.beamOuterRadius,
        width: cfg.beamHalfWidth * 2.0,
        height: 2.2,
        damage: dmg,
        staminaDamage: cfg.beamStaminaDamage,
        poiseDamage: cfg.beamPoiseDamage,
        knockback: cfg.beamKnockback,
        damageType: DAMAGE_TYPE.SILICON_ENERGY,
        unblockable: false,
        destroysProps: true,
        durationSec: 1.5 / 60,
      });
      st.beamLastHitTime[b] = st.activeElapsed;
      countHit(st, target, dmg);
    }
  }

  for (const lance of st.lances) {
    if (!lance.impacted || lance.hitPlaced) continue;
    lance.hitPlaced = true;
    const dmg = allocateFairDamage(st, cfg.glassDamage);
    ctx.spawnHitbox({
      shape: HITBOX_SHAPE.CYLINDER,
      x: lance.x,
      y: 0,
      z: lance.z,
      radius: lance.radius,
      height: 3.0,
      damage: dmg,
      staminaDamage: cfg.glassStaminaDamage,
      poiseDamage: cfg.glassPoiseDamage,
      knockback: cfg.glassKnockback,
      damageType: DAMAGE_TYPE.PHYSICAL,
      unblockable: false,
      destroysProps: true,
      durationSec: 0.10,
    });
    if (Math.hypot(target.x - lance.x, target.z - lance.z) <= lance.radius + empR) countHit(st, target, dmg);
  }
}

export const attack = {
  id: SUPERNOVA_CONFIG.id,
  name: SUPERNOVA_CONFIG.name,
  shortName: SUPERNOVA_CONFIG.shortName,
  phase: 2,
  slot: ATTACK_SLOTS.OVERCLOCK_HOLD || ATTACK_SLOTS.ULTIMATE || 'OVERCLOCK_HOLD',
  charterSlot: SUPERNOVA_CONFIG.charterSlot,
  slotKey: SUPERNOVA_CONFIG.slotKey,
  category: 'ultimate',
  shortDesc: 'Ascend & detonate a Silicon Singularity: concentric shock-rings, steerable ray-beams & skylight glass storm.',

  // Frame-data & resource costs (aligned 1:1 with notes/soulslike-combat-spec.md)
  windupSec: SUPERNOVA_CONFIG.windupSec,
  activeSec: SUPERNOVA_CONFIG.activeSec,
  recoverySec: SUPERNOVA_CONFIG.recoverySec,
  cooldownSec: SUPERNOVA_CONFIG.cooldownSec,
  heatCost: SUPERNOVA_CONFIG.heatCost,
  overclockCost: SUPERNOVA_CONFIG.overclockCost,
  overclockGain: SUPERNOVA_CONFIG.overclockGain,
  hitstopSec: SUPERNOVA_CONFIG.hitstopSec,

  // Range & combat behavior metadata
  minRange: 0.0,
  maxRange: WORLD.ARENA_RADIUS,
  trackingSpeedMult: 0.25,
  canFeint: false,               // Ultimate commits once launched!
  isUltimate: true,
  isDelayedRollCatch: true,      // 0.25s silence peak + 0.55s staggered shock-rings
  isAntiHeal: true,              // Arena-wide rings & glass lances punish back-row heals
  isGrab: false,
  isUnblockable: true,           // Core implosion shatters passive guard turtles
  unparryable: true,
  hasHyperArmor: true,
  hyperArmor: 1.0,
  hyperArmorMult: 0.0,
  maxComboSteps: 1,

  tags: ['ultimate', 'arena_wrecker', 'multi_ring', 'spiral_beam', 'glass_storm', 'anti_heal', 'steerable'],
  worklinkTags: ['ultimate', 'arena_wrecker', 'multi_ring', 'spiral_beam', 'glass_storm'],

  // WorkLink AI learnability & counterplay metadata (read by @51 & @77)
  aiTags: {
    archetype: 'arena_ultimate',
    hasSilenceDelay: true,
    silenceDelaySec: SUPERNOVA_CONFIG.windupSec - SUPERNOVA_CONFIG.silenceStartSec,
    multiWaveGapSec: 0.55,
    steerableBeams: true,
    innerBeamDeadzone: SUPERNOVA_CONFIG.beamInnerRadius,
    recoveryPunishSec: SUPERNOVA_CONFIG.recoverySec,
    earlyInterruptSec: SUPERNOVA_CONFIG.hyperArmorStartSec,
    worklinkLines: SUPERNOVA_CONFIG.worklinkLines,
  },

  // Primary declarative telegraph (rendered immediately on windup start)
  telegraph: {
    shape: TELEGRAPH_SHAPE.CIRCLE,
    radius: SUPERNOVA_CONFIG.coreBlastRadius,
    color: '#ffc845',
    followBoss: true,
    lockBeforeActiveSec: 0.25,
  },

  // Primary declarative hitbox: Core Implosion Blast at active start (t = 1.10s).
  // Dynamic annular shock-rings, steerable ray-beams, and glass lances spawn in onTick!
  hitboxes: [
    {
      shape: HITBOX_SHAPE.CYLINDER,
      radius: SUPERNOVA_CONFIG.coreBlastRadius,
      height: 5.5,
      offsetForward: 0,
      offsetRight: 0,
      damage: SUPERNOVA_CONFIG.coreBlastDamage,
      staminaDamage: SUPERNOVA_CONFIG.coreBlastStaminaDmg,
      poiseDamage: SUPERNOVA_CONFIG.coreBlastPoiseDmg,
      knockback: SUPERNOVA_CONFIG.coreBlastKnockback,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      unblockable: true,
      unparryable: true,
      isGrab: false,
      destroysProps: true,
      hitDelaySec: 0.0,
      durationSec: SUPERNOVA_CONFIG.coreBlastDuration,
    },
  ],

  // Animation, audio & voice cues (@22, @23, @90, @92)
  animId: 'p2_sovereign_supernova',
  poseHint: 'hex_halo',
  voiceKey: 'boss_p2_atk_12',
  sfxWindup: 'p2_supernova_charge',
  sfxActive: 'p2_supernova_detonate',
  sfxImpact: 'p2_12_supernova_blast',
  sfxCatalog: {
    charge: 'p2_supernova_charge',
    chargeCanonical: 'p2_12_supernova_charge',
    detonate: 'p2_supernova_detonate',
    detonateCanonical: 'p2_12_supernova_blast',
    ring: 'p2_supernova_ring',
    beams: 'p2_supernova_beams',
    vent: 'p2_supernova_vent',
  },

  // ---------------------------------------------------------------------------
  // LIFECYCLE HOOK 1: WINDUP START (Ascension, Mandala Telegraph, Glass Harvest)
  // ---------------------------------------------------------------------------
  onWindup(ctx) {
    const st = ensureSupernovaState(ctx);
    if (!st) return;

    const cfg = SUPERNOVA_CONFIG;
    st.originX = ctx.boss?.x || 0;
    st.originZ = ctx.boss?.z || 0;
    st.startY = ctx.boss?.y ?? cfg.baseHoverY;
    st.elapsed = 0;
    st.stage = 'ASCENT';

    if (typeof ctx.applyBossImpulse === 'function' && ctx.boss) {
      ctx.applyBossImpulse(-(ctx.boss.vx || 0) * 0.75, -(ctx.boss.vz || 0) * 0.75, 0);
    }

    if (typeof ctx.setPoseHint === 'function') {
      ctx.setPoseHint('hex_halo', 1.0);
    }
    if (typeof ctx.requestBroadcastShot === 'function') {
      ctx.requestBroadcastShot('ultimate_wide', { duration: 4.2, beat: 'ascend' });
    }

    const arenaTele = {
      shape: TELEGRAPH_SHAPE.RING,
      x: st.originX,
      z: st.originZ,
      innerRadius: cfg.coreBlastRadius,
      radius: WORLD.ARENA_RADIUS,
      duration: cfg.windupSec,
      impactIn: cfg.windupSec,
      color: '#4cff1a',
      followBoss: false,
    };
    if (typeof ctx.publishAiTelegraph === 'function') {
      ctx.publishAiTelegraph(arenaTele);
    } else if (typeof ctx.spawnTelegraph === 'function') {
      ctx.spawnTelegraph(arenaTele);
    }

    safeEmitSfx(ctx, 'p2_supernova_charge', { x: st.originX, y: cfg.peakHoverY, z: st.originZ, volume: 1.0 });
    safeEmitVfx(ctx, 'p2_sovereign_supernova:ascend', {
      pos: { x: st.originX, y: st.hoverY, z: st.originZ },
      x: st.originX,
      y: st.hoverY,
      z: st.originZ,
      windupSec: cfg.windupSec,
      coreRadius: cfg.coreBlastRadius,
      worklinkChat: cfg.worklinkLines.windup,
      cameraHint: 'supernova_low_angle_hero',
    });

    if (typeof ctx.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(0.24, 6.0);
    }

    _latestSupernovaState = st;
    updateAiHazardsSnapshot(st);
  },

  // ---------------------------------------------------------------------------
  // LIFECYCLE HOOK 2: ACTIVE START (Singularity Detonation!)
  // ---------------------------------------------------------------------------
  onActive(ctx) {
    const st = ensureSupernovaState(ctx);
    if (!st) return;

    const cfg = SUPERNOVA_CONFIG;
    if (isEngineCall(ctx) && st.detonated) {
      // The core blast itself is the declared hitbox below; here it only counts toward the per-cast damage ceiling
      if (ctx.target && Math.hypot(ctx.target.x - st.originX, ctx.target.z - st.originZ) <= cfg.coreBlastRadius + (WORLD.EMPLOYEE_RADIUS ?? 0.48)) {
        countHit(st, ctx.target, cfg.coreBlastDamage);
      }
      return;
    }
    st.detonated = true;
    st.activeElapsed = 0;
    st.stage = 'DETONATION';
    st.detonationFlash = 1.0;
    st.domeProgress = 0.01;
    st.collapseProgress = 0;
    st.emissiveBoost = 4.0;
    _latestSupernovaState = st;

    st.originX = ctx.boss?.x || st.originX;
    st.originZ = ctx.boss?.z || st.originZ;

    // Shatter nearby penthouse furniture & skylight glass radially outward
    wreckProps(ctx, st.originX, st.originZ, cfg.coreBlastPropWreckRadius, 24.0);

    // Massive soulslike camera impact + FOV burst + WorkLink jumbotron reaction
    if (typeof ctx.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(0.95, 9.5);
    }
    if (typeof ctx.requestBroadcastShot === 'function') {
      ctx.requestBroadcastShot('ultimate_detonate', { duration: 2.6, beat: 'detonate' });
    }

    // Account for declarative Core Implosion hit inside per-cast fair damage ceiling
    if (ctx.target && !ctx.target.isInvulnerable) {
      const d = Math.hypot(ctx.target.x - st.originX, ctx.target.z - st.originZ);
      if (d <= cfg.coreBlastRadius + (WORLD.EMPLOYEE_RADIUS ?? 0.48)) {
        st.totalDamageDealt = Math.min(cfg.maxTotalDamagePerCast, st.totalDamageDealt + cfg.coreBlastDamage);
        st.hitsLanded += 1;
      }
    }

    safeEmitSfx(ctx, 'p2_supernova_detonate', { x: st.originX, y: st.hoverY, z: st.originZ, volume: 1.0 });
    // Trigger @16 vfx.js native 'supernova' HDR explosion + bespoke event
    safeEmitVfx(ctx, 'supernova', {
      pos: { x: st.originX, y: Math.max(1.2, st.hoverY * 0.5), z: st.originZ },
      meta: { radius: 14.5 },
      color: 0xffc845,
      scale: 1.15,
    });
    safeEmitVfx(ctx, 'supernova_detonate', {
      pos: { x: st.originX, y: st.hoverY, z: st.originZ },
      x: st.originX,
      y: st.hoverY,
      z: st.originZ,
      radius: cfg.coreBlastRadius,
      hitstopSec: cfg.hitstopSec,
      worklinkChat: cfg.worklinkLines.detonate,
    });

    updateAiHazardsSnapshot(st);
  },

  // ---------------------------------------------------------------------------
  // LIFECYCLE HOOK 3: RECOVERY START (Thermal Throttle Descent & Punish Window)
  // ---------------------------------------------------------------------------
  onRecovery(ctx) {
    const st = ensureSupernovaState(ctx);
    if (!st) return;

    const cfg = SUPERNOVA_CONFIG;
    if (st.recoveryCued) return; // the descent has already begun: never start it a second time
    st.stage = 'THROTTLE';
    st.recoveryElapsed = 0;
    st.recoveryCued = true;
    st.beamsActive = false;
    st.beamPreviewActive = false;
    st.beamIntensity = 0;
    st.throttleGlow = 1.0;
    st.emissiveBoost = 1.6;
    st.fanSpeedMult = 0.35;

    if (typeof ctx.setPoseHint === 'function') {
      ctx.setPoseHint('normal', 0.25);
    }
    if (typeof ctx.requestBroadcastShot === 'function') {
      ctx.requestBroadcastShot('combat_return', { duration: 1.0, beat: 'recovery' });
    }

    safeEmitSfx(ctx, 'p2_supernova_vent', { x: ctx.boss?.x || 0, y: 1.5, z: ctx.boss?.z || 0, volume: 0.95 });
    safeEmitVfx(ctx, 'p2_12_steam_vent', {
      pos: { x: ctx.boss?.x || 0, y: ctx.boss?.y || 1.2, z: ctx.boss?.z || 0 },
      recoverySec: cfg.recoverySec,
      worklinkChat: cfg.worklinkLines.recovery,
    });

    _latestSupernovaState = st;
    updateAiHazardsSnapshot(st);
  },

  // ---------------------------------------------------------------------------
  // LIFECYCLE HOOK 4: 60Hz SIMULATION TICK (Ascent, Silence, Rings, Beams, Glass)
  // ---------------------------------------------------------------------------
  onTick(ctx) {
    const st = ensureSupernovaState(ctx);
    if (!st) return;

    const cfg = SUPERNOVA_CONFIG;
    if (isEngineCall(ctx)) {
      landSupernovaHits(ctx, st);
      return;
    }
    const dt = ctx.dt > 0 ? ctx.dt : 1 / 60;
    const boss = ctx.boss;
    const target = ctx.target || null;
    const aim = target || ctx.aim || null;
    _latestSupernovaState = st;

    // Monotonic elapsed: works identically whether caller keeps continuous elapsed (standalone/tests)
    // OR resets ctx.elapsed to 0 on stage change (real src/sim/game-engine.js)!
    if (!st.detonated) {
      st.elapsed = typeof ctx.elapsed === 'number' && ctx.elapsed >= st.elapsed ? ctx.elapsed : st.elapsed + dt;
    } else {
      st.elapsed += dt;
    }

    const effectiveWindup = cfg.windupSec + Math.min(0.28, Number(ctx.delayHeldSec || 0));

    // =========================================================================
    // STAGE 1 + 2: WINDUP (Ascent 0..0.85s -> Eerie Silence Collapse 0.85..1.10s)
    // =========================================================================
    if (!st.detonated && st.elapsed < effectiveWindup) {
      if (boss) {
        boss.vx = (boss.vx || 0) * 0.86;
        boss.vz = (boss.vz || 0) * 0.86;
        st.originX = boss.x;
        st.originZ = boss.z;
      }

      const ascentFrac = clamp(st.elapsed / cfg.silenceStartSec, 0, 1);
      st.hoverY = st.startY + (cfg.peakHoverY - st.startY) * easeOutCubic(ascentFrac);
      setHoverY(ctx, st.hoverY);

      st.wingFlare = easeOutCubic(clamp(st.elapsed / 0.52, 0, 1));
      st.coreCharge = ascentFrac * 1.35;
      st.fanSpeedMult = 1.2 + ascentFrac * 6.4; // @22 setFanSpeed range 0..8!
      st.emissiveBoost = 1.0 + ascentFrac * 2.2;

      if (st.elapsed < cfg.silenceStartSec) {
        st.stage = 'ASCENT';
        // Gentle radial updraft gravity pull toward Mercer during ascent
        if (target && !target.isInvulnerable) {
          const dx = st.originX - target.x;
          const dz = st.originZ - target.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 2.2 && dist < cfg.gravityPullRadius) {
            const falloff = 1.0 - (dist / cfg.gravityPullRadius) * 0.65;
            const fx = (dx / dist) * cfg.gravityPullAccel * falloff;
            const fz = (dz / dist) * cfg.gravityPullAccel * falloff;
            if (typeof ctx.applyTargetForce === 'function') {
              ctx.applyTargetForce(fx, fz, cfg.gravityStaminaDrain * falloff);
            } else {
              target.vx = (target.vx || 0) + fx * dt;
              target.vz = (target.vz || 0) + fz * dt;
            }
          }
        }
      } else {
        // STAGE 2: EERIE SILENCE PEAK & SINGULARITY PINHOLE COLLAPSE!
        st.stage = 'SILENCE';
        const silDur = Math.max(0.05, effectiveWindup - cfg.silenceStartSec);
        st.collapseProgress = clamp((st.elapsed - cfg.silenceStartSec) / silDur, 0, 1);
        st.fanSpeedMult = 7.6 * (1.0 - st.collapseProgress * 0.88); // Eerie sudden fan hush!
        st.coreCharge = 1.35 + st.collapseProgress * 0.15;
        st.emissiveBoost = 3.2 + st.collapseProgress * 0.8;

        if (!st.silenceCued) {
          st.silenceCued = true;
          safeEmitVfx(ctx, 'p2_sovereign_supernova:silence', {
            pos: { x: st.originX, y: st.hoverY, z: st.originZ },
            duration: silDur,
            worklinkChat: cfg.worklinkLines.silence,
          });
        }

        // Final 0.10s crisp release glint & snap cue (what fair AI & players read!)
        if (!st.glintCued && effectiveWindup - st.elapsed <= 0.105) {
          st.glintCued = true;
          st.glintFlash = 1.0;
          safeEmitVfx(ctx, 'supernova_release_glint', {
            pos: { x: st.originX, y: st.hoverY, z: st.originZ },
          });
        }
      }

      updateAiHazardsSnapshot(st);
      return;
    }

    // =========================================================================
    // STAGE 3 + 4: ACTIVE (Core Blast -> 3 Shock-Rings -> 4 Beams + Glass Storm)
    // =========================================================================
    if (st.stage !== 'THROTTLE' && st.stage !== 'DONE') {
      if (!st.detonated) {
        attack.onActive(ctx);
        st.activeElapsed = 0;
      } else {
        // Advance activeElapsed directly by dt (immune to GameEngine resetting ctx.elapsed=0 at ACTIVE!)
        st.activeElapsed = st.activeElapsed < 0 ? 0 : st.activeElapsed + dt;
      }
      st.detonationFlash = Math.max(0, st.detonationFlash - dt * 2.4);
      st.glintFlash = Math.max(0, st.glintFlash - dt * 2.8);
      st.beamReversalFlash = Math.max(0, st.beamReversalFlash - dt * 3.2);
      if (st.domeProgress > 0 && st.domeProgress < 1) {
        st.domeProgress = Math.min(1, st.domeProgress + dt * 1.9);
      }

      // Celestial hover bob at peak altitude
      st.hoverY = cfg.peakHoverY + Math.sin(st.activeElapsed * 5.2) * 0.16;
      setHoverY(ctx, st.hoverY);
      if (boss) {
        boss.vx = (boss.vx || 0) * 0.88;
        boss.vz = (boss.vz || 0) * 0.88;
        st.originX = boss.x;
        st.originZ = boss.z;
      }
      st.wingFlare = 1.0;
      st.coreCharge = 1.15 + st.detonationFlash * 0.35;
      st.fanSpeedMult = 7.2;
      st.emissiveBoost = Math.min(4.0, 2.5 + st.detonationFlash * 1.5);

      // -----------------------------------------------------------------------
      // 1) 3 STAGGERED ANNULAR SHOCK-RINGS (0.55s+ apart — true roll-catch cadence!)
      // -----------------------------------------------------------------------
      for (let i = 0; i < cfg.rings.length; i++) {
        const spec = cfg.rings[i];
        if (!st.spawnedRings[i] && st.activeElapsed >= spec.spawnActiveSec) {
          st.spawnedRings[i] = true;
          const ring = {
            index: i,
            x: st.originX,
            z: st.originZ,
            radius: spec.startRadius,
            maxRadius: spec.maxRadius,
            speed: spec.speed * (st.isOverclocked ? 1.08 : 1.0),
            bandWidth: spec.bandWidth,
            damage: spec.damage,
            staminaDamage: spec.staminaDamage,
            poiseDamage: spec.poiseDamage,
            knockback: spec.knockback,
            color: spec.color,
            hitApplied: false,
            expired: false,
            alpha: 1.0,
          };
          st.rings.push(ring);

          safeEmitSfx(ctx, 'p2_supernova_ring', {
            x: st.originX,
            y: 0.5,
            z: st.originZ,
            pitch: 0.92 + i * 0.14,
            volume: 0.9,
          });
          safeEmitVfx(ctx, 'p2_sovereign_supernova:ring_spawn', {
            pos: { x: ring.x, y: 0.1, z: ring.z },
            index: i,
            speed: ring.speed,
            color: ring.color,
          });
          if (typeof ctx.addCameraTrauma === 'function') {
            ctx.addCameraTrauma(0.32, 2.5);
          }
        }
      }

      for (const ring of st.rings) {
        if (ring.expired) continue;
        ring.radius += ring.speed * dt;
        ring.alpha = ring.radius > ring.maxRadius - 2.2
          ? clamp((ring.maxRadius - ring.radius) / 2.2, 0, 1)
          : 1.0;

        // Shatter perimeter props as the first shock-ring hits the outer office corners!
        if (ring.index === 0 && ring.radius >= 14.8 && ring.radius < 14.8 + ring.speed * dt * 1.5) {
          wreckProps(ctx, ring.x, ring.z, WORLD.ARENA_RADIUS + 2.0, 16.0);
        }

        if (ring.radius >= ring.maxRadius) {
          ring.expired = true;
        }
      }

      // -----------------------------------------------------------------------
      // 2) 4 BOSS-STEERABLE SPIRALING RAY-TRACED PRISM BEAMS
      // -----------------------------------------------------------------------
      if (st.activeElapsed >= cfg.beamPreviewStartSec && st.activeElapsed < cfg.beamActiveEndSec) {
        st.stage = 'BEAMS_STORM';
        if (!st.beamPreviewCued) {
          st.beamPreviewCued = true;
          st.beamPreviewActive = true;
          // Orient beams cleanly so target starts inside a readable safe wedge (fair!)
          if (aim) {
            const toTarget = Math.atan2(aim.x - st.originX, aim.z - st.originZ);
            st.beamAngle = toTarget + Math.PI * 0.25;
          }
          safeEmitVfx(ctx, 'p2_sovereign_supernova:beams_preview', {
            pos: { x: st.originX, y: st.hoverY, z: st.originZ },
            beamAngle: st.beamAngle,
          });
        }

        // Boss steering intent (Left Stick / A-D reverses or accelerates beam sweep!)
        let steerInput = 0;
        // D sweeps the beam in front of Jett to the right, A to the left (turning right makes a yaw smaller)
        const steerX = Number(ctx.input?.steerX || 0);
        if (Math.abs(steerX) > 0.08) {
          steerInput = clamp(-steerX, -1, 1);
        } else if (boss && Math.abs(boss.angularVel || 0) > 0.15) {
          steerInput = clamp(boss.angularVel / 3.0, -1, 1);
        }
        st.beamSteerDir = steerInput;

        const desiredAngVel = Math.abs(steerInput) > 0.08
          ? steerInput * cfg.beamMaxAngularVel
          : (st.beamAngularVel >= 0 ? cfg.beamBaseAngularVel : -cfg.beamBaseAngularVel);
        // Detect deliberate spin reversal by Boss player -> tactile visual torque flash!
        if (Math.abs(steerInput) > 0.35 && Math.sign(steerInput) !== Math.sign(st.beamAngularVel)) {
          st.beamReversalFlash = Math.min(1.0, st.beamReversalFlash + dt * 4.5);
        }
        const dv = clamp(desiredAngVel - st.beamAngularVel, -cfg.beamSteerAccel * dt, cfg.beamSteerAccel * dt);
        st.beamAngularVel += dv;

        const isLive = st.activeElapsed >= cfg.beamActiveStartSec;
        st.beamsActive = isLive;

        if (isLive) {
          if (!st.beamsLiveCued) {
            st.beamsLiveCued = true;
            safeEmitSfx(ctx, 'p2_supernova_beams', { x: st.originX, y: st.hoverY, z: st.originZ, volume: 0.95 });
            safeEmitVfx(ctx, 'p2_sovereign_supernova:beams_ignite', {
              pos: { x: st.originX, y: st.hoverY, z: st.originZ },
              beamAngle: st.beamAngle,
            });
            if (typeof ctx.addCameraTrauma === 'function') {
              ctx.addCameraTrauma(0.38, 3.5);
            }
          }

          st.beamAngle += st.beamAngularVel * dt;
          if (boss) boss.yaw = st.beamAngle;

          const fadeIn = clamp((st.activeElapsed - cfg.beamActiveStartSec) / 0.12, 0, 1);
          const fadeOut = clamp((cfg.beamActiveEndSec - st.activeElapsed) / 0.18, 0, 1);
          st.beamIntensity = Math.min(fadeIn, fadeOut);
        } else {
          st.beamAngle += st.beamAngularVel * 0.25 * dt;
          st.beamIntensity = 0.22;
        }
      } else if (st.activeElapsed >= cfg.beamActiveEndSec) {
        st.beamsActive = false;
        st.beamPreviewActive = false;
        st.beamIntensity = Math.max(0, st.beamIntensity - dt * 6.0);
      }

      // -----------------------------------------------------------------------
      // 3) ZERO-G SKYLIGHT GLASS STORM (3 staggered salvos x 6 telegraphed lances)
      // -----------------------------------------------------------------------
      for (let s = 0; s < cfg.glassSalvoTimesSec.length; s++) {
        if (!st.spawnedSalvos[s] && st.activeElapsed >= cfg.glassSalvoTimesSec[s]) {
          st.spawnedSalvos[s] = true;
          spawnGlassSalvo(ctx, st, s);
        }
      }

      for (const lance of st.lances) {
        if (!lance.impacted && st.activeElapsed >= lance.impactTime) {
          lance.impacted = true;
          lance.impactFlash = 1.0;

          wreckProps(ctx, lance.x, lance.z, lance.radius + 1.2, 9.0);

          // Emit @16 native 'glass_shatter' debris burst + bespoke tag
          safeEmitVfx(ctx, 'glass_shatter', {
            pos: { x: lance.x, y: 0.35, z: lance.z },
            scale: 0.9,
          });
          safeEmitVfx(ctx, 'p2_sovereign_supernova:glass_impact', {
            pos: { x: lance.x, y: 0.25, z: lance.z },
            x: lance.x,
            z: lance.z,
            radius: lance.radius,
            salvoIdx: lance.salvoIdx,
          });
          if (lance.id % cfg.glassShardsPerSalvo === 1) {
            safeEmitSfx(ctx, 'env_glass_shatter', { x: lance.x, y: 0.4, z: lance.z, volume: 0.72 });
          }
        } else if (lance.impacted && lance.impactFlash > 0) {
          lance.impactFlash = Math.max(0, lance.impactFlash - dt * 3.0);
        }
      }

      if (st.activeElapsed >= cfg.activeSec && !st.recoveryCued) {
        attack.onRecovery(ctx);
      }

      updateAiHazardsSnapshot(st);
      return;
    }

    // =========================================================================
    // STAGE 5: THERMAL THROTTLE DESCENT & OPEN PUNISH WINDOW (1.35s)
    // =========================================================================
    st.recoveryElapsed = st.recoveryElapsed < 0 ? 0 : st.recoveryElapsed + dt;
    const descFrac = clamp(st.recoveryElapsed / 0.36, 0, 1);
    st.hoverY = cfg.peakHoverY + (cfg.baseHoverY - cfg.peakHoverY) * easeInOutQuad(descFrac);
    setHoverY(ctx, st.hoverY);

    const coolFrac = clamp(st.recoveryElapsed / cfg.recoverySec, 0, 1);
    st.throttleGlow = Math.max(0, 1.0 - coolFrac);
    st.wingFlare = Math.max(0, 1.0 - descFrac * 0.85);
    st.coreCharge = Math.max(0, 1.0 - coolFrac * 1.4);
    st.fanSpeedMult = 0.35 + coolFrac * 0.65;
    st.emissiveBoost = 1.0 + st.throttleGlow * 0.65;

    for (const ring of st.rings) {
      if (!ring.expired) {
        ring.radius += ring.speed * dt;
        ring.alpha = Math.max(0, ring.alpha - dt * 3.5);
        if (ring.alpha <= 0 || ring.radius >= ring.maxRadius) ring.expired = true;
      }
    }
    for (const lance of st.lances) {
      if (lance.impactFlash > 0) lance.impactFlash = Math.max(0, lance.impactFlash - dt * 3.5);
    }

    if (st.recoveryElapsed >= cfg.recoverySec) {
      st.stage = 'DONE';
      setHoverY(ctx, cfg.baseHoverY);
    }

    updateAiHazardsSnapshot(st);
  },

  // ---------------------------------------------------------------------------
  // LIFECYCLE HOOK 5: ON HIT & STAGGER CLEANUP
  // ---------------------------------------------------------------------------
  onHit(ctx, hitResult) {
    const st = ensureSupernovaState(ctx);
    if (!st) return;

    if (hitResult?.isRollCatch) {
      safeEmitVfx(ctx, 'roll_catch', {
        pos: { x: ctx.target?.x ?? st.originX, y: 1.2, z: ctx.target?.z ?? st.originZ },
      });
    }
    if (typeof ctx.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(0.28, 2.0);
    }
  },

  onCancel: cancelSupernova,
  onStaggerCancel: cancelSupernova,

  // Attached visual & hazard query hooks (also exported at top level below!)
  createVisuals,
  updateVisuals,
  disposeVisuals,
  queryHazards: querySupernovaHazards,
  isPointInHazard: isPointInSupernovaHazard,
};

// =============================================================================
// 4. BROWSER-ONLY AAA PROCEDURAL GLSL & INSTANCED THREE.JS VISUALS (~16 DRAWS)
//    Zero top-level Three.js imports: receives `THREE` dynamically at runtime!
//    Compatible with src/render/vfx.js (`registerPluginVisuals`) AND standalone callers!
// =============================================================================

const SHADER_CORE_VERT = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  uniform float uTime;
  uniform float uCollapse;
  uniform float uBurst;

  void main() {
    vLocalPos = position;
    float wave = sin(position.x * 7.0 + uTime * 6.5) *
                 cos(position.y * 7.0 - uTime * 5.2) *
                 sin(position.z * 7.0 + uTime * 4.8);
    float disp = wave * (0.08 + uBurst * 0.22) * (1.0 - uCollapse * 0.85);
    vec3 displaced = position + normal * disp;
    vec4 wp = modelMatrix * vec4(displaced, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SHADER_CORE_FRAG = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  uniform float uTime;
  uniform float uCharge;
  uniform float uCollapse;
  uniform float uBurst;
  uniform float uThrottle;
  uniform float uOpacity;

  void main() {
    float ndotv = clamp(abs(dot(normalize(vNormalW), normalize(vViewDir))), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.2);

    float bands = 0.5 + 0.5 * sin(vLocalPos.y * 16.0 - uTime * 7.0 + sin(vLocalPos.x * 12.0 + uTime * 4.0));
    float hexSpark = 0.5 + 0.5 * sin(atan(vLocalPos.z, vLocalPos.x) * 6.0 + uTime * 5.0);

    vec3 emerald = vec3(0.22, 1.0, 0.35);
    vec3 hotMint = vec3(0.86, 1.0, 0.94);
    vec3 waferGold = vec3(1.0, 0.78, 0.26);
    vec3 throttleAmber = vec3(1.0, 0.36, 0.08);
    vec3 voidDark = vec3(0.02, 0.07, 0.05);

    vec3 col = mix(emerald, waferGold, fresnel * 0.75 + bands * 0.25);
    col = mix(col, hotMint, smoothstep(0.45, 0.95, ndotv) * (0.45 + uCharge * 0.40));
    col += waferGold * hexSpark * fresnel * 0.65;

    // Stage 2 Silence Collapse: center turns eerie dark singularity pinhole with blazing white-gold rim!
    vec3 collapseCol = mix(voidDark, hotMint * 2.5, smoothstep(0.45, 0.96, fresnel));
    col = mix(col, collapseCol, uCollapse);

    // Detonation blinding white-gold surge
    col = mix(col, mix(waferGold, hotMint, 0.4) * 1.9, uBurst * 0.85);

    // Stage 5 Thermal Throttle molten-amber cooling shift
    col = mix(col, mix(throttleAmber, waferGold, fresnel), uThrottle * 0.88);

    float hdr = (1.3 + uCharge * 0.6 + uBurst * 0.9 + uCollapse * 0.8) * (1.0 - uThrottle * 0.35);
    gl_FragColor = vec4(col * hdr, clamp(uOpacity * (0.72 + fresnel * 0.28), 0.0, 1.0));
  }
`;

const SHADER_SKY_PILLAR_VERT = /* glsl */ `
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
`;

const SHADER_SKY_PILLAR_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalV;
  varying vec3 vViewDir;
  uniform float uTime;
  uniform float uAlpha;
  uniform float uCollapse;

  void main() {
    float ndotv = clamp(abs(dot(normalize(vNormalV), normalize(vViewDir))), 0.0, 1.0);
    float shaft = pow(ndotv, 1.6);
    float stream = 0.6 + 0.4 * sin(vUv.x * 36.0 + uTime * 3.5) * sin(vUv.y * 18.0 + uTime * 7.0);
    float vertFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
    vec3 emerald = vec3(0.20, 1.0, 0.42);
    vec3 gold = vec3(1.0, 0.82, 0.32);
    vec3 hot = vec3(0.95, 1.0, 0.97);
    vec3 col = mix(emerald, gold, uCollapse * 0.65 + (1.0 - ndotv) * 0.35);
    // A shaft of green and gold light you can see the room through; at the old strength bloom burned it to a white wall.
    col = mix(col, hot, pow(ndotv, 3.0) * (0.12 + uCollapse * 0.35));
    float alpha = clamp(shaft * stream * vertFade * uAlpha * 0.62, 0.0, 0.6);
    gl_FragColor = vec4(col * (1.05 + uCollapse * 0.9), alpha);
  }
`;

const SHADER_DOME_VERT = /* glsl */ `
  varying vec3 vNormalV;
  varying vec3 vViewDir;
  varying float vY;
  void main() {
    vY = position.y;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormalV = normalize(normalMatrix * normal);
    vViewDir = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const SHADER_DOME_FRAG = /* glsl */ `
  varying vec3 vNormalV;
  varying vec3 vViewDir;
  varying float vY;
  uniform float uAlpha;
  uniform float uProgress;

  void main() {
    float ndotv = clamp(abs(dot(normalize(vNormalV), normalize(vViewDir))), 0.0, 1.0);
    float rim = pow(1.0 - ndotv, 2.4);
    float groundBand = smoothstep(0.25, 0.0, vY);
    vec3 gold = vec3(1.0, 0.80, 0.28);
    vec3 emerald = vec3(0.24, 1.0, 0.44);
    vec3 white = vec3(0.96, 1.0, 0.97);
    vec3 col = mix(emerald, gold, rim);
    col = mix(col, white, (1.0 - uProgress) * 0.3 + groundBand * 0.12);
    float alpha = clamp((rim * 0.95 + groundBand * 0.4) * uAlpha * 0.55, 0.0, 0.6);
    gl_FragColor = vec4(col * 1.5, alpha);
  }
`;

const SHADER_MANDALA_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHADER_MANDALA_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uCharge;
  uniform float uCollapse;
  uniform float uBeamAngle;
  uniform float uBeamPreview;
  uniform float uBeamLive;
  uniform float uThrottle;
  uniform float uOpacity;
  uniform float uArenaRadius;
  uniform float uCoreRadius;

  float sdEquilateralTri(vec2 p, float r) {
    const float k = 1.7320508;
    p.x = abs(p.x) - r;
    p.y = p.y + r / k;
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y);
  }

  void main() {
    vec2 p = (vUv - 0.5) * 42.0;
    float r = length(p);
    if (r > uArenaRadius + 1.0) discard;

    // World yaw=0 faces +Z, PlaneGeometry rotated -PI/2 around X maps -vUv.y -> +Z!
    float ang = atan(p.x, -p.y);

    float outerRing = smoothstep(0.28, 0.0, abs(r - uArenaRadius));
    float midRing = smoothstep(0.18, 0.0, abs(r - 11.2));
    float coreEdge = smoothstep(0.24, 0.0, abs(r - uCoreRadius));
    float coreFill = smoothstep(uCoreRadius + 0.15, uCoreRadius - 0.35, r) * (0.20 + 0.25 * clamp(uCharge, 0.0, 1.0));

    float chargeRadius = mix(uArenaRadius, uCoreRadius, clamp(uCharge, 0.0, 1.0));
    float chargeWave = smoothstep(0.45, 0.0, abs(r - chargeRadius)) * (1.0 - uThrottle);

    // Rotating twin equilateral Verdant Prism hexagram triangles
    float c1 = cos(uTime * 0.45);
    float s1 = sin(uTime * 0.45);
    vec2 pRot1 = mat2(c1, -s1, s1, c1) * p;
    vec2 pRot2 = mat2(c1, s1, -s1, c1) * vec2(p.x, -p.y);
    float tri1 = smoothstep(0.16, 0.0, abs(sdEquilateralTri(pRot1, 9.8)));
    float tri2 = smoothstep(0.16, 0.0, abs(sdEquilateralTri(pRot2, 9.8)));
    float triInner = smoothstep(0.14, 0.0, abs(sdEquilateralTri(pRot2, uCoreRadius * 0.88)));

    // Equilateral triangular silicon-die lattice across the obsidian penthouse floor
    vec2 gridP = p * 0.35;
    float g1 = abs(fract(gridP.x) - 0.5);
    float g2 = abs(fract(gridP.x * 0.5 + gridP.y * 0.866025) - 0.5);
    float g3 = abs(fract(gridP.x * 0.5 - gridP.y * 0.866025) - 0.5);
    float triGrid = smoothstep(0.035, 0.0, min(g1, min(g2, g3))) * smoothstep(uArenaRadius, 2.0, r) * 0.32;

    // 4 real-time rotating beam aiming sightlines + incandescent floor tracks
    float beamLines = 0.0;
    float beamScorch = 0.0;
    if (uBeamPreview > 0.01 || uBeamLive > 0.01) {
      float relAng = mod(ang - uBeamAngle + 3.14159265 * 4.0, 1.5707963);
      float angDist = min(relAng, 1.5707963 - relAng);
      float arcDist = angDist * r;
      float radialMask = smoothstep(2.4, 3.0, r) * smoothstep(uArenaRadius + 0.2, uArenaRadius - 0.6, r);
      float dash = 0.55 + 0.45 * sin(r * 4.5 - uTime * 9.0);
      beamLines = smoothstep(0.28, 0.02, arcDist) * radialMask * dash * uBeamPreview;
      beamScorch = smoothstep(0.72, 0.04, arcDist) * radialMask * uBeamLive;
    }

    vec3 emerald = vec3(0.24, 1.0, 0.38);
    vec3 waferGold = vec3(1.0, 0.78, 0.25);
    vec3 dangerCrimson = vec3(1.0, 0.22, 0.32);
    vec3 hotWhite = vec3(0.92, 1.0, 0.96);
    vec3 amberCool = vec3(1.0, 0.42, 0.12);

    vec3 col = emerald * (outerRing * 0.95 + midRing * 0.55 + triGrid + (tri1 + tri2) * 0.75);
    col += waferGold * (chargeWave * 1.6 + triInner * 0.95);
    col += mix(waferGold, dangerCrimson, 0.45 + 0.45 * uCollapse) * (coreEdge * 1.7 + coreFill);
    col += mix(emerald, hotWhite, 0.25) * beamLines * 1.2;
    col += mix(waferGold, hotWhite, 0.25) * beamScorch * 1.3;

    col *= (1.0 + uCollapse * (0.5 + 0.1 * sin(uTime * 9.0)));
    col = mix(col, amberCool * 0.65, uThrottle * 0.75);

    float alpha = clamp(
      (outerRing * 0.75 + midRing * 0.45 + coreEdge * 0.95 + coreFill + chargeWave * 0.9 +
       (tri1 + tri2 + triInner) * 0.65 + triGrid + beamLines * 0.85 + beamScorch * 0.95) * uOpacity,
      0.0,
      0.95
    );
    gl_FragColor = vec4(col * 0.85, alpha * 0.62);
  }
`;

const SHADER_RING_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHADER_RING_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uAlpha;
  uniform vec3 uColor;

  void main() {
    float heightFade = pow(1.0 - vUv.y, 1.65);
    float floorCrest = smoothstep(0.18, 0.0, vUv.y);
    float streak = 0.6 + 0.4 * sin(vUv.x * 96.0 + uTime * 6.0) * sin(vUv.y * 12.0 - uTime * 9.0);
    vec3 hotCore = vec3(0.94, 1.0, 0.95);
    vec3 col = mix(uColor, hotCore, floorCrest * 0.45 + streak * 0.12);
    float alpha = clamp((heightFade * (0.55 + 0.45 * streak) + floorCrest * 0.75) * uAlpha * 0.6, 0.0, 0.7);
    gl_FragColor = vec4(col * 1.35, alpha);
  }
`;

const SHADER_BEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalV;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalV = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SHADER_BEAM_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalV;
  varying vec3 vViewDir;
  uniform float uTime;
  uniform float uIntensity;
  uniform float uPreview;

  void main() {
    float edge = clamp(abs(dot(normalize(vNormalV), normalize(vViewDir))), 0.0, 1.0);
    float core = pow(edge, 1.45);
    float scan = 0.72 + 0.28 * sin(vUv.y * 42.0 - uTime * 10.0);
    float endFade = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.92, vUv.y);

    vec3 emerald = vec3(0.18, 1.0, 0.42);
    vec3 waferGold = vec3(1.0, 0.82, 0.30);
    vec3 blindingWhite = vec3(0.95, 1.0, 0.97);

    vec3 col = mix(emerald, waferGold, (1.0 - edge) * 0.55);
    col = mix(col, blindingWhite, 0.4 * pow(core, 3.0) * (1.0 - uPreview * 0.7));

    float hdr = mix(1.4, 1.1, uPreview);
    float alpha = clamp(core * scan * endFade * uIntensity * 0.72, 0.0, 0.8);
    gl_FragColor = vec4(col * hdr, alpha);
  }
`;

function createGlassShardGeometry(THREE) {
  const geom = new THREE.ConeGeometry(0.32, 1.55, 3, 1);
  geom.rotateX(Math.PI * 0.5); // Apex along +Z for crisp lookAt targeting!
  return geom;
}

/**
 * Create the complete pooled Three.js custom-GLSL visual rig for Sovereign Supernova.
 * Stores handle on `ctx.visualHandle` (required by src/render/vfx.js registerPluginVisuals!)
 * AND returns the handle for standalone callers.
 * Zero per-frame heap allocations; ~16 total draw calls at peak spectacle!
 */
export function createVisuals(THREE, ctx = {}) {
  if (!THREE) return null;

  // Idempotent per-scene guard: prevents double-mounting draw calls if both VFXManager & P2Registry mount us!
  const sceneKey = ctx?.scene || ctx?.rootGroup || null;
  if (sceneKey && _visualHandlesByScene.has(sceneKey)) {
    const existing = _visualHandlesByScene.get(sceneKey);
    if (existing && !existing.disposed) {
      if (ctx && typeof ctx === 'object') ctx.visualHandle = existing;
      return existing;
    }
  }

  const cfg = SUPERNOVA_CONFIG;
  const root = new THREE.Group();
  root.name = 'SovereignSupernovaVFX';
  root.visible = false;

  // Pre-allocated scratch math objects (ZERO per-frame GC!)
  const _mat4 = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _pos2 = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3();
  const _euler = new THREE.Euler();
  const _up = new THREE.Vector3(0, 1, 0);
  const _lookMat = new THREE.Matrix4();

  // ---------------------------------------------------------------------------
  // 1. SOLAR SILICON SINGULARITY CORE + HEX WAFER HALO + POINT LIGHT (3 draws)
  // ---------------------------------------------------------------------------
  const coreGroup = new THREE.Group();
  root.add(coreGroup);

  const coreUniforms = {
    uTime: { value: 0 },
    uCharge: { value: 0 },
    uCollapse: { value: 0 },
    uBurst: { value: 0 },
    uThrottle: { value: 0 },
    uOpacity: { value: 1 },
  };
  const coreMat = new THREE.ShaderMaterial({
    vertexShader: SHADER_CORE_VERT,
    fragmentShader: SHADER_CORE_FRAG,
    uniforms: coreUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 3), coreMat);
  coreGroup.add(coreMesh);

  const haloRingUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0.85 },
    uColor: { value: new THREE.Color(0xffc845) },
  };
  const haloRingMat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      void main() {
        float pulse = 0.72 + 0.28 * sin(vUv.x * 24.0 + uTime * 7.0);
        float edge = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
        vec3 col = mix(uColor, vec3(0.92, 1.0, 0.94), pulse * 0.45);
        gl_FragColor = vec4(col * 1.65, clamp(edge * pulse * uOpacity, 0.0, 1.0));
      }
    `,
    uniforms: haloRingUniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const haloRingMesh = new THREE.Mesh(new THREE.RingGeometry(1.52, 1.88, 6), haloRingMat);
  coreGroup.add(haloRingMesh);

  const haloOuterUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0.65 },
    uColor: { value: new THREE.Color(0x4cff1a) },
  };
  const haloOuterMat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      void main() {
        float dash = 0.55 + 0.45 * sin(vUv.x * 36.0 - uTime * 9.0);
        vec3 col = mix(uColor, vec3(0.85, 1.0, 0.95), dash * 0.35);
        gl_FragColor = vec4(col * 1.5, clamp(dash * uOpacity, 0.0, 1.0));
      }
    `,
    uniforms: haloOuterUniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const haloOuterMesh = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.52, 6), haloOuterMat);
  coreGroup.add(haloOuterMesh);

  const coreLight = new THREE.PointLight(0x4cff1a, 0, 38, 1.35);
  coreGroup.add(coreLight);

  // ---------------------------------------------------------------------------
  // 2. CATHEDRAL SKY-PILLAR ASCENSION SHAFT + CORE IMPLOSION DOME (2 draws)
  // ---------------------------------------------------------------------------
  const pillarGeom = new THREE.CylinderGeometry(1.4, 2.3, 18.0, 28, 1, true);
  pillarGeom.translate(0, 9.0, 0);
  const pillarUniforms = {
    uTime: { value: 0 },
    uAlpha: { value: 0 },
    uCollapse: { value: 0 },
  };
  const pillarMat = new THREE.ShaderMaterial({
    vertexShader: SHADER_SKY_PILLAR_VERT,
    fragmentShader: SHADER_SKY_PILLAR_FRAG,
    uniforms: pillarUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const pillarMesh = new THREE.Mesh(pillarGeom, pillarMat);
  pillarMesh.visible = false;
  root.add(pillarMesh);

  const domeGeom = new THREE.SphereGeometry(1.0, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const domeUniforms = {
    uAlpha: { value: 0 },
    uProgress: { value: 0 },
  };
  const domeMat = new THREE.ShaderMaterial({
    vertexShader: SHADER_DOME_VERT,
    fragmentShader: SHADER_DOME_FRAG,
    uniforms: domeUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const domeMesh = new THREE.Mesh(domeGeom, domeMat);
  domeMesh.visible = false;
  root.add(domeMesh);

  // ---------------------------------------------------------------------------
  // 3. PENTHOUSE FLOOR TRIANGULAR PRISM MANDALA (1 draw call!)
  // ---------------------------------------------------------------------------
  const mandalaUniforms = {
    uTime: { value: 0 },
    uCharge: { value: 0 },
    uCollapse: { value: 0 },
    uBeamAngle: { value: 0 },
    uBeamPreview: { value: 0 },
    uBeamLive: { value: 0 },
    uThrottle: { value: 0 },
    uOpacity: { value: 0 },
    uArenaRadius: { value: WORLD.ARENA_RADIUS },
    uCoreRadius: { value: cfg.coreBlastRadius },
  };
  const mandalaMat = new THREE.ShaderMaterial({
    vertexShader: SHADER_MANDALA_VERT,
    fragmentShader: SHADER_MANDALA_FRAG,
    uniforms: mandalaUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mandalaMesh = new THREE.Mesh(new THREE.PlaneGeometry(42, 42, 1, 1), mandalaMat);
  mandalaMesh.rotation.x = -Math.PI * 0.5;
  mandalaMesh.position.y = 0.045;
  root.add(mandalaMesh);

  // ---------------------------------------------------------------------------
  // 4. 3 CONCENTRIC SHOCK-RING ENERGY WALLS (3 draw calls)
  // ---------------------------------------------------------------------------
  const ringGeom = new THREE.CylinderGeometry(1.0, 1.04, 2.1, 64, 1, true);
  ringGeom.translate(0, 1.05, 0);
  const ringEntries = cfg.rings.map((spec) => {
    const uniforms = {
      uTime: { value: 0 },
      uAlpha: { value: 0 },
      uColor: { value: new THREE.Color(spec.color) },
    };
    const mat = new THREE.ShaderMaterial({
      vertexShader: SHADER_RING_VERT,
      fragmentShader: SHADER_RING_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(ringGeom, mat);
    mesh.visible = false;
    root.add(mesh);
    return { mesh, mat, uniforms };
  });

  // ---------------------------------------------------------------------------
  // 5. 4 VOLUMETRIC RAY-TRACED PRISM BEAMS + FLOOR BURN FLARES + SCORCH TRAILS (6 draws)
  // ---------------------------------------------------------------------------
  const beamGeom = new THREE.CylinderGeometry(0.42, 0.68, 1.0, 12, 1, true);
  beamGeom.translate(0, 0.5, 0);
  beamGeom.rotateX(Math.PI * 0.5);

  const beamUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 0 },
    uPreview: { value: 1 },
  };
  const beamMat = new THREE.ShaderMaterial({
    vertexShader: SHADER_BEAM_VERT,
    fragmentShader: SHADER_BEAM_FRAG,
    uniforms: beamUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const beamMeshes = [];
  for (let b = 0; b < cfg.beamCount; b++) {
    const mesh = new THREE.Mesh(beamGeom, beamMat);
    mesh.visible = false;
    root.add(mesh);
    beamMeshes.push(mesh);
  }

  const flareGeom = new THREE.RingGeometry(0.15, 1.25, 16);
  flareGeom.rotateX(-Math.PI * 0.5);
  const flareMat = new THREE.MeshBasicMaterial({
    color: 0xd8fff0,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamFlareInst = new THREE.InstancedMesh(flareGeom, flareMat, cfg.beamCount * 3);
  beamFlareInst.visible = false;
  beamFlareInst.frustumCulled = false;
  root.add(beamFlareInst);

  // Molten incandescent floor scorch trail stamps left behind as Boss steers beams! (1 draw!)
  const scorchCap = 48;
  const scorchGeom = new THREE.PlaneGeometry(0.62, 2.4);
  scorchGeom.rotateX(-Math.PI * 0.5);
  const scorchMat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float dist = length(vec2(c.x * 1.15, c.y * 0.92));
        float glow = smoothstep(1.0, 0.08, dist);
        float core = smoothstep(0.45, 0.0, abs(c.x)) * smoothstep(1.0, 0.25, abs(c.y));
        vec3 col = mix(vec3(0.22, 1.0, 0.42), vec3(1.0, 0.92, 0.55), core);
        gl_FragColor = vec4(col * 1.5, glow * 0.72);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const scorchInst = new THREE.InstancedMesh(scorchGeom, scorchMat, scorchCap);
  scorchInst.visible = false;
  scorchInst.frustumCulled = false;
  root.add(scorchInst);
  const scorchRing = [];
  for (let i = 0; i < scorchCap; i++) {
    scorchRing.push({ x: 0, z: 0, yaw: 0, life: 0, maxLife: 1.1 });
  }

  // ---------------------------------------------------------------------------
  // 6. ZERO-G SKYLIGHT GLASS STORM + EQUILATERAL RETICLES + THERMAL STEAM (3 draws)
  // ---------------------------------------------------------------------------
  const shardGeom = createGlassShardGeometry(THREE);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0xb8ffe8,
    emissive: 0x14e8ff,
    emissiveIntensity: 1.45,
    metalness: 0.25,
    roughness: 0.08,
    transparent: true,
    opacity: 0.92,
    flatShading: true,
  });
  const shardInst = new THREE.InstancedMesh(shardGeom, shardMat, cfg.glassTotalVisualShards);
  shardInst.visible = false;
  shardInst.frustumCulled = false;
  root.add(shardInst);

  const reticleGeom = new THREE.RingGeometry(0.74, 1.0, 3);
  reticleGeom.rotateX(-Math.PI * 0.5);
  const reticleMat = new THREE.MeshBasicMaterial({
    color: 0x14e8ff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const maxLances = cfg.glassSalvoTimesSec.length * cfg.glassShardsPerSalvo;
  const reticleInst = new THREE.InstancedMesh(reticleGeom, reticleMat, maxLances);
  reticleInst.visible = false;
  reticleInst.frustumCulled = false;
  root.add(reticleInst);

  const steamCount = 36;
  const steamGeom = new THREE.IcosahedronGeometry(0.24, 1);
  const steamMat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalV), normalize(vViewDir))), 0.0, 1.0);
        float wisp = pow(ndotv, 1.85);
        vec3 col = mix(vec3(0.45, 0.92, 1.0), vec3(0.92, 0.99, 1.0), ndotv);
        gl_FragColor = vec4(col * 1.15, wisp * 0.42);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const steamInst = new THREE.InstancedMesh(steamGeom, steamMat, steamCount);
  steamInst.visible = false;
  steamInst.frustumCulled = false;
  root.add(steamInst);

  // ---------------------------------------------------------------------------
  // 7. POSTER-GRADE CINEMATIC ACCENTS (+4 InstancedMesh/Mesh draw calls total!)
  //    (A) 6 Radial Hex-Crown Sunburst Spokes behind Mercer's wings
  //    (B) Blinding Anamorphic Release-Glint Flare Blade across Solar Core
  //    (C) 42 Rising Ionized Gravity Embers (freeze dead in Stage 2 Silence!)
  //    (D) 54 Prismatic Crystal Impact Splinters bursting off Glass Storm impacts
  // ---------------------------------------------------------------------------
  const spokeCount = 6;
  const spokeGeom = new THREE.ConeGeometry(0.18, 5.8, 4, 1);
  spokeGeom.translate(0, 2.9, 0);
  const spokeMat = new THREE.MeshBasicMaterial({
    color: 0xffd25a,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const spokeInst = new THREE.InstancedMesh(spokeGeom, spokeMat, spokeCount);
  spokeInst.visible = false;
  spokeInst.frustumCulled = false;
  coreGroup.add(spokeInst);

  const glintGeom = new THREE.PlaneGeometry(16.0, 2.4);
  const glintUniforms = {
    uPower: { value: 0 },
    uTime: { value: 0 },
  };
  const glintMat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uPower;
      uniform float uTime;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0; // -1..1
        // Razor tapered anamorphic horizontal lens-flare blade + diamond starburst center!
        float horizBlade = exp(-abs(p.y) * 14.0) * pow(max(0.0, 1.0 - abs(p.x)), 2.2);
        float vertSpike = exp(-abs(p.x) * 18.0) * pow(max(0.0, 1.0 - abs(p.y)), 1.6);
        float coreStar = exp(-length(vec2(p.x * 4.5, p.y * 2.2)) * 3.2);
        float shimmer = 0.94 + 0.06 * sin(uTime * 9.0 + p.x * 12.0);
        vec3 col = mix(vec3(0.28, 1.0, 0.52), vec3(1.0, 0.88, 0.42), abs(p.x));
        col = mix(col, vec3(0.98, 1.0, 0.99), clamp(coreStar * 0.8 + horizBlade * 0.5, 0.0, 0.7));
        float a = clamp((horizBlade * 1.15 + vertSpike * 0.85 + coreStar * 1.25) * shimmer * uPower, 0.0, 1.0);
        if (a < 0.01) discard;
        gl_FragColor = vec4(col * 1.7, a);
      }
    `,
    uniforms: glintUniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glintMesh = new THREE.Mesh(glintGeom, glintMat);
  glintMesh.visible = false;
  coreGroup.add(glintMesh);

  const emberCount = 42;
  const emberGeom = new THREE.OctahedronGeometry(0.12, 0);
  const emberMat = new THREE.MeshBasicMaterial({
    color: 0x7eff96,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const emberInst = new THREE.InstancedMesh(emberGeom, emberMat, emberCount);
  emberInst.visible = false;
  emberInst.frustumCulled = false;
  root.add(emberInst);
  const emberSeeds = [];
  for (let i = 0; i < emberCount; i++) {
    const a = (i / emberCount) * Math.PI * 2 + (i % 7) * 0.19;
    emberSeeds.push({
      angle: a,
      radius: 1.8 + (i % 9) * 1.65,
      speed: 0.55 + (i % 5) * 0.22,
      phase: (i * 0.37) % 1.0,
      size: 0.65 + (i % 4) * 0.35,
    });
  }

  const splinterCount = 54;
  const splinterGeom = new THREE.TetrahedronGeometry(0.22, 0);
  const splinterMat = new THREE.MeshBasicMaterial({
    color: 0x9ef8ff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const splinterInst = new THREE.InstancedMesh(splinterGeom, splinterMat, splinterCount);
  splinterInst.visible = false;
  splinterInst.frustumCulled = false;
  root.add(splinterInst);

  // Mount onto vfx.js rootGroup if present, otherwise scene!
  const parent = ctx?.rootGroup || ctx?.scene;
  if (parent && typeof parent.add === 'function') {
    parent.add(root);
  }

  const handle = {
    root,
    coreGroup,
    coreMesh,
    coreMat,
    coreUniforms,
    haloRingMesh,
    haloRingMat,
    haloRingUniforms,
    haloOuterMesh,
    haloOuterMat,
    haloOuterUniforms,
    coreLight,
    pillarMesh,
    pillarGeom,
    pillarMat,
    pillarUniforms,
    domeMesh,
    domeGeom,
    domeMat,
    domeUniforms,
    mandalaMesh,
    mandalaMat,
    mandalaUniforms,
    ringEntries,
    ringGeom,
    beamMeshes,
    beamGeom,
    beamMat,
    beamUniforms,
    beamFlareInst,
    flareGeom,
    flareMat,
    scorchInst,
    scorchGeom,
    scorchMat,
    scorchRing,
    scorchCursor: 0,
    scorchTimer: 0,
    shardInst,
    shardGeom,
    shardMat,
    reticleInst,
    reticleGeom,
    reticleMat,
    steamInst,
    steamGeom,
    steamMat,
    steamCount,
    spokeInst,
    spokeGeom,
    spokeMat,
    spokeCount,
    glintMesh,
    glintGeom,
    glintMat,
    glintUniforms,
    emberInst,
    emberGeom,
    emberMat,
    emberCount,
    emberSeeds,
    splinterInst,
    splinterGeom,
    splinterMat,
    splinterCount,
    cachedBossP2Group: null,
    sceneKey,
    proxyState: null,
    lastDetonatedCastId: -1,
    clock: 0,
    scratch: { _mat4, _pos, _pos2, _quat, _scale, _euler, _up, _lookMat },
    disposed: false,
  };

  // Dual-signature controller helpers for P2Registry.createVisualControllers compatibility!
  handle.update = (argA, argB) => {
    const isNumFirst = typeof argA === 'number';
    const stepDt = isNumFirst ? argA : (typeof argB === 'number' ? argB : 1 / 60);
    const simObj = isNumFirst ? argB : argA;
    updateVisuals(THREE, { ...ctx, visualHandle: handle }, simObj, stepDt);
  };
  handle.dispose = () => disposeVisuals(THREE, { visualHandle: handle });

  if (sceneKey) {
    _visualHandlesByScene.set(sceneKey, handle);
  }

  // Store handle on ctx so src/render/vfx.js (`plugin.createVisuals(THREE, ctx)`) retains it!
  if (ctx && typeof ctx === 'object') {
    ctx.visualHandle = handle;
  }

  return handle;
}

/**
 * Sync the Three.js visual rig every frame to pure-sim Sovereign Supernova state.
 * Dual-mode: reads explicit `custom.supernova` when present, OR seamlessly bridges real
 * `GameEngine` / `main.js` `simState.boss.activeAttack` (which omits `.custom`) so all
 * 5 stages (Ascent, Silence Glint, Detonation Rings, Beams + Glass Storm, Thermal Vent)
 * always render at 100% fidelity!
 */
export function updateVisuals(THREE, ctx, simState, dt = 1 / 60) {
  const handle = ctx?.visualHandle || ctx?.handle || (ctx?.root ? ctx : null);
  if (!handle || !handle.root || handle.disposed) return;

  const cfg = SUPERNOVA_CONFIG;
  const step = Math.max(0.001, dt);

  // Locate supernova state from either explicit custom bag, live module bridge, or GameEngine activeAttack stage
  let st = null;
  const bossObj = simState?.boss || ctx?.boss || null;
  const activeAtk = bossObj?.activeAttack || simState?.activeAttack || null;
  const activeId = activeAtk?.attackId || activeAtk?.id || null;
  const isSupernovaActive = activeId === cfg.id;

  if (activeAtk?.custom?.supernova && (!activeId || isSupernovaActive)) {
    st = activeAtk.custom.supernova;
  } else if (simState?.custom?.supernova) {
    st = simState.custom.supernova;
  } else if (simState?.supernova) {
    st = simState.supernova;
  } else if (isSupernovaActive) {
    // Real GameEngine / main.js path where activeAttack omits `.custom`!
    const stageStr = String(activeAtk.stage || bossObj?.actionState || '').toUpperCase();
    const stageTime = Math.max(0, Number(activeAtk.elapsed ?? 0));
    if (_latestSupernovaState && _latestSupernovaState.stage !== 'DONE') {
      st = _latestSupernovaState;
      st.originX = bossObj?.x ?? st.originX;
      st.originZ = bossObj?.z ?? st.originZ;
      // Smoothly drive Windup & Recovery visuals even when GameEngine only invokes onTick during ACTIVE!
      if (stageStr.includes('WINDUP')) {
        st.elapsed = stageTime;
        const ascentFrac = clamp(stageTime / cfg.silenceStartSec, 0, 1);
        st.hoverY = cfg.baseHoverY + (cfg.peakHoverY - cfg.baseHoverY) * easeOutCubic(ascentFrac);
        st.wingFlare = easeOutCubic(clamp(stageTime / 0.52, 0, 1));
        st.coreCharge = ascentFrac * 1.35;
        st.fanSpeedMult = 1.2 + ascentFrac * 6.4;
        st.emissiveBoost = 1.0 + ascentFrac * 2.2;
        if (stageTime < cfg.silenceStartSec) {
          st.stage = 'ASCENT';
          st.collapseProgress = 0;
        } else {
          st.stage = 'SILENCE';
          const silDur = Math.max(0.05, cfg.windupSec - cfg.silenceStartSec);
          st.collapseProgress = clamp((stageTime - cfg.silenceStartSec) / silDur, 0, 1);
          st.fanSpeedMult = 7.6 * (1.0 - st.collapseProgress * 0.88);
          if (cfg.windupSec - stageTime <= 0.12) st.glintFlash = 1.0;
        }
      } else if (stageStr.includes('RECOVERY')) {
        st.stage = 'THROTTLE';
        st.recoveryElapsed = stageTime;
        const descFrac = clamp(stageTime / 0.36, 0, 1);
        const coolFrac = clamp(stageTime / cfg.recoverySec, 0, 1);
        st.hoverY = cfg.peakHoverY + (cfg.baseHoverY - cfg.peakHoverY) * easeInOutQuad(descFrac);
        st.throttleGlow = Math.max(0, 1.0 - coolFrac);
        st.wingFlare = Math.max(0, 1.0 - descFrac * 0.85);
        st.coreCharge = Math.max(0, 1.0 - coolFrac * 1.4);
        st.beamsActive = false;
        st.beamPreviewActive = false;
        st.beamIntensity = 0;
      }
    } else {
      // Lightweight visual proxy if a fallback controller skipped onWindup/onActive
      if (!handle.proxyState) {
        const tmpBag = {};
        ensureSupernovaState({ boss: bossObj || { x: 0, y: cfg.baseHoverY, z: 0, yaw: 0 }, custom: tmpBag, rand: () => 0.42 });
        handle.proxyState = tmpBag.supernova;
      }
      st = handle.proxyState;
      st.originX = bossObj?.x ?? 0;
      st.originZ = bossObj?.z ?? 0;
      if (stageStr.includes('WINDUP')) {
        st.stage = stageTime >= cfg.silenceStartSec ? 'SILENCE' : 'ASCENT';
        st.elapsed = stageTime;
        st.coreCharge = clamp(stageTime / cfg.silenceStartSec, 0, 1) * 1.35;
        st.collapseProgress = stageTime >= cfg.silenceStartSec ? clamp((stageTime - cfg.silenceStartSec) / 0.25, 0, 1) : 0;
        st.glintFlash = cfg.windupSec - stageTime <= 0.12 ? 1.0 : 0;
        st.wingFlare = easeOutCubic(clamp(stageTime / 0.52, 0, 1));
        st.hoverY = cfg.baseHoverY + (cfg.peakHoverY - cfg.baseHoverY) * easeOutCubic(clamp(stageTime / cfg.silenceStartSec, 0, 1));
        st.throttleGlow = 0;
      } else if (stageStr.includes('ACTIVE')) {
        st.stage = 'BEAMS_STORM';
        st.detonated = true;
        st.activeElapsed = stageTime;
        st.detonationFlash = Math.max(0, 1.0 - stageTime * 2.4);
        st.domeProgress = clamp(stageTime * 1.9, 0.01, 1);
        st.hoverY = cfg.peakHoverY + Math.sin(stageTime * 5.2) * 0.16;
        st.wingFlare = 1.0;
        st.beamsActive = stageTime >= 0.45;
        st.beamPreviewActive = true;
        st.beamAngle += cfg.beamBaseAngularVel * step;
        st.beamIntensity = st.beamsActive ? 1.0 : 0.25;
        st.throttleGlow = 0;
      } else if (stageStr.includes('RECOVERY')) {
        st.stage = 'THROTTLE';
        const coolFrac = clamp(stageTime / cfg.recoverySec, 0, 1);
        st.throttleGlow = Math.max(0, 1.0 - coolFrac);
        st.hoverY = cfg.peakHoverY + (cfg.baseHoverY - cfg.peakHoverY) * easeInOutQuad(clamp(stageTime / 0.36, 0, 1));
        st.beamsActive = false;
        st.beamPreviewActive = false;
        st.beamIntensity = 0;
      } else {
        st = null;
      }
    }
  }

  // Auto-discover @22's BossP2_OverclockedSingularity in ctx.scene if bossModel wasn't explicitly injected!
  let bossModel = ctx?.bossModel || simState?.bossModel || null;
  if (!bossModel && ctx?.scene) {
    if (!handle.cachedBossP2Group || !handle.cachedBossP2Group.parent) {
      handle.cachedBossP2Group = ctx.scene.getObjectByName?.('BossP2_OverclockedSingularity') || null;
    }
    bossModel = handle.cachedBossP2Group;
  }

  if (!st || st.stage === 'DONE') {
    if (handle.root.visible) {
      handle.root.visible = false;
      handle.coreLight.intensity = 0;
      handle.pillarMesh.visible = false;
      handle.domeMesh.visible = false;
      handle.scorchInst.visible = false;
      handle.spokeInst.visible = false;
      handle.glintMesh.visible = false;
      handle.emberInst.visible = false;
      handle.splinterInst.visible = false;
      if (bossModel && typeof bossModel.setWingFormation === 'function') {
        bossModel.setWingFormation('normal', 0);
      }
      if (bossModel && typeof bossModel.setOverheat === 'function') {
        bossModel.setOverheat(0);
      }
    }
    return;
  }

  const { _mat4, _pos, _pos2, _quat, _scale, _euler, _up, _lookMat } = handle.scratch;
  handle.root.visible = true;
  handle.clock += step;
  const t = handle.clock;

  // What you see swells and dies over several pictures; the fight's own numbers (st) still switch at once.
  if (handle.softCast !== st.castId || !handle.soft) {
    handle.softCast = st.castId;
    handle.soft = { det: 0, glint: 0, rev: 0, collapse: 0, charge: 0, throttle: 0, boost: 0, flare: 0, beam: 0, core: 0.2, mandala: 0, pinch: 0.7, pillar: 0, preview: 1, aim: 0, thick: 0.18 };
  }
  const soft = handle.soft;
  const toward = (k, target, up, down) => (soft[k] = target > soft[k] ? Math.min(target, soft[k] + step * up) : Math.max(target, soft[k] - step * down));
  st = Object.create(st, {
    detonationFlash: { value: toward('det', st.detonationFlash || 0, 11, 2.4) },
    glintFlash: { value: toward('glint', st.glintFlash || 0, 9, 3.2) },
    beamReversalFlash: { value: toward('rev', st.beamReversalFlash || 0, 5, 3.2) },
    collapseProgress: { value: toward('collapse', st.collapseProgress || 0, 9, 9) },
    coreCharge: { value: toward('charge', st.coreCharge || 0, 8, 6) },
    emissiveBoost: { value: toward('boost', st.emissiveBoost || 0, 22, 14) },
    wingFlare: { value: toward('flare', st.wingFlare || 0, 8, 6) },
    beamIntensity: { value: toward('beam', st.beamIntensity || 0, 9, 6) },
  });

  // Stamp one-shot persistent marble scorch crater via @16 vfx.js on detonation!
  if (st.detonated && handle.lastDetonatedCastId !== st.castId) {
    handle.lastDetonatedCastId = st.castId;
    if (ctx?.vfx && typeof ctx.vfx.spawnDecal === 'function') {
      ctx.vfx.spawnDecal({
        pos: { x: st.originX, y: 0.02, z: st.originZ },
        type: 'scorch',
        radius: cfg.coreBlastRadius * 1.15,
        duration: 45,
        color: 0x4cff1a,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 0. SYNC WITH @22 P2 SILICON SERAPH MODEL (hex_halo, wingTips, exhaustVents)
  // ---------------------------------------------------------------------------
  let anchorX = st.originX;
  let anchorY = st.hoverY + 1.55;
  let anchorZ = st.originZ;
  const anchors = bossModel?.anchors || bossModel?.sockets || null;

  if (bossModel) {
    if (typeof bossModel.setWingFormation === 'function') {
      bossModel.setWingFormation('hex_halo', st.wingFlare);
    }
    if (typeof bossModel.setWingSpread === 'function') {
      bossModel.setWingSpread(clamp(0.85 + st.wingFlare * 0.65, 0, 1.6));
    }
    if (typeof bossModel.setCoreCharge === 'function') {
      bossModel.setCoreCharge(clamp(st.coreCharge, 0, 1.5));
    }
    if (typeof bossModel.setEmissiveBoost === 'function') {
      bossModel.setEmissiveBoost(clamp(st.emissiveBoost, 0, 4.0));
    }
    if (typeof bossModel.setFanSpeed === 'function') {
      bossModel.setFanSpeed(clamp(st.fanSpeedMult, 0, 8.0));
    }
    if (typeof bossModel.setOverheat === 'function') {
      bossModel.setOverheat(clamp(st.throttleGlow * 1.45, 0, 1.5));
    }
    if (typeof bossModel.setTelegraph === 'function') {
      const tel = st.stage === 'SILENCE' ? 1.5 : st.stage === 'ASCENT' ? st.coreCharge * 0.9 : 0;
      bossModel.setTelegraph(tel, st.stage === 'SILENCE' ? 0xffc845 : 0x4cff1a);
    }
    const coreSocket = anchors?.haloCenter || anchors?.chestCore || bossModel.getObjectByName?.('haloCenter');
    if (coreSocket && typeof coreSocket.getWorldPosition === 'function') {
      coreSocket.getWorldPosition(_pos);
      anchorX = _pos.x;
      anchorY = _pos.y;
      anchorZ = _pos.z;
    }
  }

  // ---------------------------------------------------------------------------
  // 1. SOLAR SINGULARITY CORE + HEXAGONAL WAFER HALO + POINT LIGHT
  //    Elevated cleanly above Mercer's silver hair & halo crown so his silhouette pops!
  // ---------------------------------------------------------------------------
  const coreY = anchorY + 1.25;
  handle.coreGroup.position.set(anchorX, coreY, anchorZ);

  let coreScale = 0.22 + clamp(st.coreCharge, 0, 1) * 0.58;
  if (st.stage === 'SILENCE') {
    coreScale = 0.82 * (1.0 - st.collapseProgress * 0.82);
  } else if (st.stage === 'DETONATION' || st.stage === 'BEAMS_STORM') {
    coreScale = 0.68 + st.detonationFlash * 0.88 + Math.sin(t * 9.0) * 0.03;
  } else if (st.stage === 'THROTTLE') {
    coreScale = 0.52 * st.throttleGlow;
  }
  coreScale = toward('core', coreScale, 11, 6);
  handle.coreMesh.scale.setScalar(Math.max(0.05, coreScale));
  handle.coreMesh.rotation.set(t * 0.9, t * 1.4, t * 0.5);

  handle.coreUniforms.uTime.value = t;
  handle.coreUniforms.uCharge.value = st.coreCharge;
  handle.coreUniforms.uCollapse.value = st.collapseProgress;
  handle.coreUniforms.uBurst.value = st.detonationFlash;
  handle.coreUniforms.uThrottle.value = toward('throttle', st.throttleGlow, 9, 4);
  handle.coreUniforms.uOpacity.value = st.stage === 'THROTTLE' ? st.throttleGlow : 1.0;

  const bossYaw = simState?.boss?.yaw ?? ctx?.boss?.yaw ?? st.beamAngle;
  const haloScale = (0.55 + st.wingFlare * 1.15) * (1.0 - st.collapseProgress * 0.55 + st.detonationFlash * 0.72);
  const haloAlpha = clamp((0.35 + clamp(st.coreCharge, 0, 1) * 0.55) * (1.0 - soft.throttle * 0.8), 0, 0.95);
  handle.haloRingMesh.scale.setScalar(Math.max(0.1, haloScale));
  handle.haloRingMesh.rotation.set(0, bossYaw, t * (st.stage === 'SILENCE' ? 0.2 : 1.6));
  handle.haloRingUniforms.uTime.value = t;
  handle.haloRingUniforms.uOpacity.value = haloAlpha;

  handle.haloOuterMesh.scale.setScalar(Math.max(0.1, haloScale * 1.2));
  handle.haloOuterMesh.rotation.set(0, bossYaw, -t * 1.1);
  handle.haloOuterUniforms.uTime.value = t;
  handle.haloOuterUniforms.uOpacity.value = haloAlpha * 0.72;

  if (st.stage === 'THROTTLE') {
    handle.coreLight.color.setHex(0xff6b1a);
    handle.coreLight.intensity = 10.0 * st.throttleGlow;
  } else if (st.detonationFlash > 0.1 || st.beamReversalFlash > 0.25) {
    handle.coreLight.color.setHex(0xfff3c4);
    handle.coreLight.intensity = 18.0 + st.detonationFlash * 28.0 + st.beamReversalFlash * 10.0;
  } else {
    handle.coreLight.color.setHex(st.stage === 'SILENCE' || st.isOverclocked ? 0xffc845 : 0x4cff1a);
    handle.coreLight.intensity = 4.0 + clamp(st.coreCharge, 0, 1.4) * 12.0;
  }

  // 6 Radial Hex-Crown Sunburst Spokes radiating from Solar Core behind Mercer's 6 wings
  const showSpokes = st.stage !== 'THROTTLE' || st.throttleGlow > 0.15;
  handle.spokeInst.visible = showSpokes;
  if (showSpokes) {
    const spokeLen = st.stage === 'SILENCE'
      ? Math.max(0.25, 1.1 - st.collapseProgress * 0.85)
      : (0.45 + st.wingFlare * 0.95 + st.detonationFlash * 1.9 + st.beamReversalFlash * 0.5) *
        (st.stage === 'THROTTLE' ? st.throttleGlow : 1.0);
    const spokeSpin = st.stage === 'SILENCE' ? 0 : t * 0.65;
    handle.spokeHot = handle.spokeHot || handle.spokeMat.color.clone().setHex(0xffe892);
    handle.spokeMat.color.setHex(0xffc845).lerp(handle.spokeHot, st.isOverclocked ? 1 : clamp(st.detonationFlash * 1.6, 0, 1));
    handle.spokeMat.opacity = clamp(0.35 + st.wingFlare * 0.45 + st.detonationFlash * 0.3, 0, 0.95) *
      (st.stage === 'THROTTLE' ? st.throttleGlow : 1.0);
    for (let s = 0; s < handle.spokeCount; s++) {
      const sa = spokeSpin + (s / handle.spokeCount) * Math.PI * 2;
      _pos.set(0, 0, 0);
      _euler.set(0, bossYaw, sa);
      _quat.setFromEuler(_euler);
      _scale.set(0.85 + st.detonationFlash * 0.8, Math.max(0.05, spokeLen), 0.85);
      _mat4.compose(_pos, _quat, _scale);
      handle.spokeInst.setMatrixAt(s, _mat4);
    }
    handle.spokeInst.instanceMatrix.needsUpdate = true;
  }

  // Blinding Anamorphic Horizontal Release-Glint Flare Blade (0.10s i-frame tell + detonation!)
  const glintPower = Math.max(st.glintFlash || 0, st.detonationFlash, (st.beamReversalFlash || 0) * 0.65);
  handle.glintMesh.visible = glintPower > 0.03;
  if (handle.glintMesh.visible) {
    handle.glintMesh.rotation.set(0, bossYaw, 0);
    handle.glintMesh.scale.set(0.75 + glintPower * 1.1, 0.75 + glintPower * 0.85, 1);
    handle.glintUniforms.uPower.value = clamp(glintPower, 0, 1.2);
    handle.glintUniforms.uTime.value = t;
  }

  // ---------------------------------------------------------------------------
  // 2. CATHEDRAL SKY-PILLAR ASCENSION SHAFT + CORE IMPLOSION DOME
  // ---------------------------------------------------------------------------
  const showPillar = st.stage === 'ASCENT' || st.stage === 'SILENCE' || st.detonationFlash > 0.02 || (st.detonated && (st.activeElapsed || 0) < 0.4);
  handle.pillarMesh.visible = showPillar;
  if (showPillar) {
    handle.pillarMesh.position.set(st.originX, 0.02, st.originZ);
    // Pinches dramatically into a razor sky-filament during Stage 2 Silence Peak!
    const pinch = st.stage === 'SILENCE'
      ? Math.max(0.14, 1.0 - st.collapseProgress * 0.86)
      : st.detonated
        ? 1.0 + clamp((st.activeElapsed || 0) * 2.4, 0, 1) * 1.8
        : 0.7 + clamp(st.coreCharge, 0, 1) * 0.45;
    const pinchShown = toward('pinch', pinch, 12, 12);
    handle.pillarMesh.scale.set(pinchShown, 1.0, pinchShown);
    handle.pillarUniforms.uTime.value = t;
    handle.pillarUniforms.uCollapse.value = st.collapseProgress;
    handle.pillarUniforms.uAlpha.value = toward('pillar', st.detonated
      ? st.detonationFlash * 0.62
      : clamp(0.18 + clamp(st.coreCharge, 0, 1) * 0.38, 0, 0.58), 5, 2.4);
  }

  const showDome = st.domeProgress > 0 && st.domeProgress < 0.99;
  handle.domeMesh.visible = showDome;
  if (showDome) {
    const domeR = 0.8 + easeOutCubic(st.domeProgress) * (cfg.coreBlastRadius * 1.65);
    handle.domeMesh.position.set(st.originX, 0.02, st.originZ);
    handle.domeMesh.scale.set(domeR, domeR * 0.82, domeR);
    handle.domeUniforms.uProgress.value = st.domeProgress;
    handle.domeUniforms.uAlpha.value = Math.pow(1.0 - st.domeProgress, 1.45);
  }

  // ---------------------------------------------------------------------------
  // 3. PENTHOUSE FLOOR TRIANGULAR PRISM MANDALA
  // ---------------------------------------------------------------------------
  handle.mandalaMesh.position.set(st.originX, 0.045, st.originZ);
  handle.mandalaUniforms.uTime.value = t;
  handle.mandalaUniforms.uCharge.value = st.coreCharge;
  handle.mandalaUniforms.uCollapse.value = st.collapseProgress;
  handle.mandalaUniforms.uBeamAngle.value = st.beamAngle;
  handle.mandalaUniforms.uBeamPreview.value = toward('aim', st.beamPreviewActive ? 1.0 : 0.0, 8, 5);
  handle.mandalaUniforms.uBeamLive.value = st.beamsActive ? st.beamIntensity : 0.0;
  handle.mandalaUniforms.uThrottle.value = soft.throttle;
  handle.mandalaUniforms.uOpacity.value = toward('mandala', st.stage === 'THROTTLE'
    ? st.throttleGlow * 0.7
    : clamp(0.35 + clamp(st.coreCharge, 0, 1) * 0.65, 0, 1.0), 5, 3.5);

  // ---------------------------------------------------------------------------
  // 4. 3 CONCENTRIC ANNULAR SHOCK-RINGS
  // ---------------------------------------------------------------------------
  for (let i = 0; i < handle.ringEntries.length; i++) {
    const entry = handle.ringEntries[i];
    const ring = st.rings[i];
    if (!ring || ring.expired || ring.alpha <= 0.01) {
      entry.mesh.visible = false;
      continue;
    }
    entry.mesh.visible = true;
    entry.mesh.position.set(ring.x, 0.03, ring.z);
    entry.mesh.scale.set(ring.radius, 0.85 + ring.alpha * 0.55, ring.radius);
    entry.uniforms.uTime.value = t;
    entry.uniforms.uAlpha.value = ring.alpha;
  }

  // ---------------------------------------------------------------------------
  // 5. 4 VOLUMETRIC SPIRALING RAY-TRACED PRISM BEAMS + BURN FLARES + SCORCH WAKE
  // ---------------------------------------------------------------------------
  const showBeams = (st.beamPreviewActive || st.beamsActive) && st.beamIntensity > 0.01;
  handle.beamUniforms.uTime.value = t;
  handle.beamUniforms.uIntensity.value = st.beamIntensity;
  handle.beamUniforms.uPreview.value = toward('preview', st.beamsActive ? 0.0 : 1.0, 9, 9);
  handle.beamFlareInst.visible = showBeams && st.beamsActive;

  let flareIdx = 0;
  const wingTips = anchors?.wingTips;
  if (st.beamsActive) {
    handle.scorchTimer += step;
  }
  const stampScorchThisFrame = st.beamsActive && handle.scorchTimer >= 0.085;
  if (stampScorchThisFrame) handle.scorchTimer = 0;

  for (let b = 0; b < cfg.beamCount; b++) {
    const mesh = handle.beamMeshes[b];
    if (!showBeams) {
      mesh.visible = false;
      continue;
    }
    mesh.visible = true;
    const angle = st.beamAngle + b * ((Math.PI * 2) / cfg.beamCount);
    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);

    // Symmetrical 4-way cathedral starburst radiating directly from Mercer's elevated Solar Core!
    const startX = anchorX + dirX * 0.95;
    const startY = Math.max(1.8, coreY - 0.15);
    const startZ = anchorZ + dirZ * 0.95;

    const endX = st.originX + dirX * cfg.beamOuterRadius;
    const endY = 0.22;
    const endZ = st.originZ + dirZ * cfg.beamOuterRadius;

    _pos.set(startX, startY, startZ);
    _pos2.set(endX, endY, endZ);
    const len = _pos.distanceTo(_pos2);

    mesh.position.copy(_pos);
    mesh.lookAt(_pos2);
    const thick = st.beamsActive ? (0.18 + (0.7 + Math.sin(t * 9.0 + b) * 0.05) * (1 - soft.preview)) : 0.18;
    mesh.scale.set(thick, thick, len);

    if (st.beamsActive) {
      for (let k = 0; k < 3; k++) {
        const distAlong = cfg.beamInnerRadius + 2.5 + k * 5.2;
        _pos.set(st.originX + dirX * distAlong, 0.07, st.originZ + dirZ * distAlong);
        _euler.set(0, t * 4.5 + b + k, 0);
        _quat.setFromEuler(_euler);
        const s = (0.85 + 0.15 * Math.sin(t * 9.0 + k * 2.1 + b)) * st.beamIntensity;
        _scale.set(s, 1, s);
        _mat4.compose(_pos, _quat, _scale);
        handle.beamFlareInst.setMatrixAt(flareIdx++, _mat4);
      }

      if (stampScorchThisFrame) {
        // Stamp glowing laser scar arcs at mid-radius so Boss steering paints visible scorch wakes!
        for (let band = 0; band < 2; band++) {
          const distStamp = band === 0 ? 6.8 : 13.4;
          const slot = handle.scorchRing[handle.scorchCursor];
          handle.scorchCursor = (handle.scorchCursor + 1) % handle.scorchRing.length;
          slot.x = st.originX + dirX * distStamp;
          slot.z = st.originZ + dirZ * distStamp;
          slot.yaw = angle;
          slot.life = slot.maxLife;
        }
      }
    }
  }
  if (handle.beamFlareInst.visible) {
    handle.beamFlareInst.instanceMatrix.needsUpdate = true;
  }

  // Update glowing molten beam scorch wake stamps
  let activeScorches = 0;
  for (let i = 0; i < handle.scorchRing.length; i++) {
    const sc = handle.scorchRing[i];
    if (sc.life > 0) {
      sc.life = Math.max(0, sc.life - step);
      const frac = sc.life / sc.maxLife;
      activeScorches++;
      _pos.set(sc.x, 0.055, sc.z);
      _euler.set(0, sc.yaw, 0);
      _quat.setFromEuler(_euler);
      _scale.set((0.6 + frac * 0.7) * clamp(frac * 5.0, 0.001, 1), 1, (1.0 + frac * 1.1) * clamp(frac * 5.0, 0.001, 1));
      _mat4.compose(_pos, _quat, _scale);
    } else {
      _pos.set(0, -50, 0);
      _quat.identity();
      _scale.setScalar(0.0001);
      _mat4.compose(_pos, _quat, _scale);
    }
    handle.scorchInst.setMatrixAt(i, _mat4);
  }
  handle.scorchInst.visible = activeScorches > 0;
  if (activeScorches > 0) {
    handle.scorchInst.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------
  // 6A. ZERO-G SKYLIGHT GLASS STORM (48 Instanced Prismatic Shards)
  // ---------------------------------------------------------------------------
  const showShards = st.stage !== 'THROTTLE' || st.throttleGlow > 0.2;
  handle.shardInst.visible = showShards;

  if (showShards) {
    const lanceByShard = new Map();
    for (const l of st.lances) {
      lanceByShard.set(l.shardIndex, l);
    }

    const liftFrac = easeOutCubic(clamp(st.elapsed / 0.80, 0, 1));
    const isFrozen = st.stage === 'SILENCE';
    const orbitClock = isFrozen ? cfg.silenceStartSec : st.elapsed;

    for (let i = 0; i < st.shardSeeds.length; i++) {
      const seed = st.shardSeeds[i];
      const lance = lanceByShard.get(i);

      if (lance) {
        if (!lance.impacted) {
          const totalWait = Math.max(0.01, lance.impactTime - lance.spawnTime);
          const u = clamp((st.activeElapsed - lance.spawnTime) / totalWait, 0, 1);
          const plungeU = clamp((u - 0.72) / 0.28, 0, 1);
          const startH = seed.orbitHeight + 3.6;
          const curY = startH * (1.0 - plungeU * plungeU);
          _pos.set(lance.x, Math.max(0.45, curY), lance.z);
          // Point razor crystal tip straight down (-Y) without vertical lookAt gimbal singularity!
          _euler.set(Math.PI * 0.5, seed.baseAngle + t * 2.5, 0);
          _quat.setFromEuler(_euler);
          const sc = seed.scale * (1.35 + plungeU * 0.55);
          _scale.set(sc, sc, sc * (1.2 + plungeU * 1.4));
          _mat4.compose(_pos, _quat, _scale);
        } else {
          const burst = 1.0 - lance.impactFlash;
          const sc = Math.max(0.001, seed.scale * lance.impactFlash * 0.85);
          _pos.set(
            lance.x + Math.cos(seed.baseAngle) * burst * 2.2,
            0.15 + Math.sin(lance.impactFlash * Math.PI) * 1.1,
            lance.z + Math.sin(seed.baseAngle) * burst * 2.2
          );
          _euler.set(t * 9 + i, t * 7, i);
          _quat.setFromEuler(_euler);
          _scale.setScalar(sc);
          _mat4.compose(_pos, _quat, _scale);
        }
      } else {
        const a = seed.baseAngle + orbitClock * seed.orbitSpeed;
        const rad = seed.orbitRadius * (1.0 - st.collapseProgress * 0.25) + st.detonationFlash * 3.0;
        const y = 0.2 + (seed.orbitHeight * liftFrac) * (st.stage === 'THROTTLE' ? st.throttleGlow : 1.0);
        _pos.set(st.originX + Math.sin(a) * rad, Math.max(0.1, y), st.originZ + Math.cos(a) * rad);
        _euler.set(orbitClock * seed.spinRate, a, orbitClock * 0.8);
        _quat.setFromEuler(_euler);
        const fade = st.stage === 'THROTTLE' ? st.throttleGlow : liftFrac;
        _scale.setScalar(Math.max(0.001, seed.scale * fade));
        _mat4.compose(_pos, _quat, _scale);
      }

      handle.shardInst.setMatrixAt(i, _mat4);
    }
    handle.shardInst.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------
  // 6B. EQUILATERAL TRIANGULAR FLOOR LOCK-ON RETICLES FOR GLASS LANCES
  // ---------------------------------------------------------------------------
  let activeReticles = 0;
  for (let i = 0; i < handle.reticleInst.count; i++) {
    const lance = st.lances[i];
    if (lance && (!lance.impacted || lance.impactFlash > 0.05)) {
      activeReticles++;
      const totalWait = Math.max(0.01, lance.impactTime - lance.spawnTime);
      const u = clamp((st.activeElapsed - lance.spawnTime) / totalWait, 0, 1);
      const pulse = lance.impacted
        ? lance.radius * (1.0 + (1.0 - lance.impactFlash) * 0.65) * clamp((lance.impactFlash - 0.05) * 5.0, 0.001, 1)
        : lance.radius * (1.28 - u * 0.32);
      _pos.set(lance.x, 0.075, lance.z);
      _euler.set(0, t * 3.5 + i * 1.1, 0);
      _quat.setFromEuler(_euler);
      _scale.set(pulse, 1, pulse);
      _mat4.compose(_pos, _quat, _scale);
    } else {
      _pos.set(0, -50, 0);
      _quat.identity();
      _scale.setScalar(0.0001);
      _mat4.compose(_pos, _quat, _scale);
    }
    handle.reticleInst.setMatrixAt(i, _mat4);
  }
  handle.reticleInst.visible = activeReticles > 0;
  if (activeReticles > 0) {
    handle.reticleInst.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------
  // 6C. STAGE 5 THERMAL THROTTLE PRESSURIZED COOLANT STEAM PLUMES
  // ---------------------------------------------------------------------------
  const showSteam = st.stage === 'THROTTLE' && st.throttleGlow > 0.02;
  handle.steamInst.visible = showSteam;
  if (showSteam) {
    const exhaustVents = anchors?.exhaustVents;
    for (let i = 0; i < handle.steamCount; i++) {
      const wingIdx = i % 6;
      const phase = ((t * 1.9 + (i / handle.steamCount)) % 1.0);
      const wingAngle = bossYaw + ((wingIdx - 2.5) * 0.55) + (wingIdx < 3 ? -1.1 : 1.1);

      let vx = st.originX + Math.sin(wingAngle) * 1.1;
      let vy = st.hoverY + 1.1;
      let vz = st.originZ + Math.cos(wingAngle) * 1.1;
      const ventObj = Array.isArray(exhaustVents) && exhaustVents[wingIdx];
      if (ventObj && typeof ventObj.getWorldPosition === 'function') {
        ventObj.getWorldPosition(_pos);
        vx = _pos.x;
        vy = _pos.y;
        vz = _pos.z;
      }

      _pos.set(
        vx + Math.sin(wingAngle) * phase * 2.2,
        vy + phase * 3.2,
        vz + Math.cos(wingAngle) * phase * 2.2
      );
      _euler.set(t + i, t * 0.7, i);
      _quat.setFromEuler(_euler);
      const puffScale = Math.sin(phase * Math.PI) * (0.65 + phase * 1.1) * st.throttleGlow;
      _scale.setScalar(Math.max(0.001, puffScale));
      _mat4.compose(_pos, _quat, _scale);
      handle.steamInst.setMatrixAt(i, _mat4);
    }
    handle.steamInst.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------
  // 7A. RISING IONIZED UPDRAFT EMBERS (Freeze dead in Stage 2 Silence, blast out on Detonate!)
  // ---------------------------------------------------------------------------
  const showEmbers = st.stage !== 'THROTTLE' || st.throttleGlow > 0.15;
  handle.emberInst.visible = showEmbers;
  if (showEmbers) {
    const frozen = st.stage === 'SILENCE';
    const emberClock = frozen ? cfg.silenceStartSec : st.elapsed;
    const radialBlast = st.detonated ? clamp(st.activeElapsed * 5.5, 0, 9.0) : 0;
    const fade = st.stage === 'THROTTLE' ? st.throttleGlow : 1.0;
    for (let i = 0; i < handle.emberCount; i++) {
      const es = handle.emberSeeds[i];
      const prog = (es.phase + emberClock * es.speed) % 1.0;
      const pullIn = st.detonated ? 1.0 : (1.0 - prog * 0.45);
      const r = es.radius * pullIn + radialBlast;
      const a = es.angle + emberClock * 0.55;
      const y = 0.25 + prog * (cfg.peakHoverY + 2.8);
      _pos.set(st.originX + Math.sin(a) * r, y, st.originZ + Math.cos(a) * r);
      _euler.set(emberClock * 4 + i, a, emberClock * 3);
      _quat.setFromEuler(_euler);
      const sc = es.size * Math.sin(prog * Math.PI) * fade * (frozen ? 1.35 : 1.0);
      _scale.setScalar(Math.max(0.001, sc));
      _mat4.compose(_pos, _quat, _scale);
      handle.emberInst.setMatrixAt(i, _mat4);
    }
    handle.emberInst.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------
  // 7B. PRISMATIC CRYSTAL IMPACT SPLINTERS (3 glittering parabolic arcs per Glass Lance impact!)
  // ---------------------------------------------------------------------------
  let activeSplinters = 0;
  for (let i = 0; i < handle.splinterCount; i++) {
    const lanceIdx = Math.floor(i / 3);
    const subIdx = i % 3;
    const lance = st.lances[lanceIdx];
    if (lance && lance.impacted && lance.impactFlash > 0.04) {
      activeSplinters++;
      const age = 1.0 - lance.impactFlash;
      const ang = lance.id * 1.9 + subIdx * ((Math.PI * 2) / 3);
      const hDist = age * (2.4 + subIdx * 0.75);
      const hY = Math.max(0.08, Math.sin(age * Math.PI) * (2.1 + subIdx * 0.45));
      _pos.set(lance.x + Math.cos(ang) * hDist, hY, lance.z + Math.sin(ang) * hDist);
      _euler.set(t * 12 + i, ang, t * 9 + subIdx);
      _quat.setFromEuler(_euler);
      _scale.setScalar(Math.max(0.001, lance.impactFlash * 1.15));
      _mat4.compose(_pos, _quat, _scale);
    } else {
      _pos.set(0, -50, 0);
      _quat.identity();
      _scale.setScalar(0.0001);
      _mat4.compose(_pos, _quat, _scale);
    }
    handle.splinterInst.setMatrixAt(i, _mat4);
  }
  handle.splinterInst.visible = activeSplinters > 0;
  if (activeSplinters > 0) {
    handle.splinterInst.instanceMatrix.needsUpdate = true;
  }
}

/**
 * Dispose all GPU geometries and ShaderMaterials cleanly on teardown.
 * Supports both `disposeVisuals(THREE, ctx)` (from src/render/vfx.js) and `disposeVisuals(handle)`.
 */
export function disposeVisuals(arg1, arg2) {
  const handle = arg2?.visualHandle || (arg1?.root ? arg1 : null);
  if (!handle || handle.disposed) return;
  handle.disposed = true;
  if (handle.root?.parent) {
    handle.root.parent.remove(handle.root);
  }
  const disposables = [
    handle.coreMesh?.geometry,
    handle.coreMat,
    handle.haloRingMesh?.geometry,
    handle.haloRingMat,
    handle.haloOuterMesh?.geometry,
    handle.haloOuterMat,
    handle.pillarGeom,
    handle.pillarMat,
    handle.domeGeom,
    handle.domeMat,
    handle.mandalaMesh?.geometry,
    handle.mandalaMat,
    handle.ringGeom,
    handle.beamGeom,
    handle.beamMat,
    handle.flareGeom,
    handle.flareMat,
    handle.scorchGeom,
    handle.scorchMat,
    handle.shardGeom,
    handle.shardMat,
    handle.reticleGeom,
    handle.reticleMat,
    handle.steamGeom,
    handle.steamMat,
    handle.spokeGeom,
    handle.spokeMat,
    handle.glintGeom,
    handle.glintMat,
    handle.emberGeom,
    handle.emberMat,
    handle.splinterGeom,
    handle.splinterMat,
  ];
  for (const r of handle.ringEntries || []) {
    disposables.push(r.mat);
  }
  for (const d of disposables) {
    if (d && typeof d.dispose === 'function') d.dispose();
  }
  if (handle.sceneKey && _visualHandlesByScene.get(handle.sceneKey) === handle) {
    _visualHandlesByScene.delete(handle.sceneKey);
  }
  if (arg2 && typeof arg2 === 'object') {
    arg2.visualHandle = null;
  }
}

export default attack;
