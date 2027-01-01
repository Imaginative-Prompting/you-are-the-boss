/**
 * src/attacks/p2/attack-09-thermal-floor.js
 * Phase 2 Attack #09 — THERMAL THROTTLING FLOOR ("TjMax 110°C")
 * Owner: Session 47 (@attacks2)
 *
 * Pure Native ES Module (.js) — ZERO top-level Three.js or DOM imports!
 * Runs identically in headless Node.js balance simulations (@96) AND 1920x1080 WebGL2.
 *
 * Reverse-Soulslike Design (aligned with notes/soulslike-combat-spec.md & @3/@38 Charter):
 *   1. SNAPPED 1:1 TO PRISM PENTHOUSE LATTICE: Uses getFloorTriangles(ARENA_RADIUS)
 *      (side = 3.0m, point-North orientation) from src/arena/arena-layout.js so every
 *      superheating silicon die cell aligns sub-millimeter with @66's obsidian marble inlay.
 *   2. 4-BEAT SHIFTING THERMAL CASCADE:
 *      - Windup (0.56s + Hold-to-Delay up to +0.50s): Mercer ascends (+0.58m), flares all 6
 *        radiator wings into a cathedral X-flare, and drives his Wafer-Halberd & copper
 *        heat-pipes downward. Holding Overclock TDP flips Wave 1 parity & delays plunge to
 *        roll-catch early panic-rollers and break WorkLink learners!
 *      - Beat 0 (Plunge Slam, relT=0.00s): Close-in 3.3m knockback ring punishes ankle-huggers
 *        and fires a luminous emerald circuit scan-ripple across all ~260 floor triangles.
 *      - Wave 1 (Die Parity + Rim Cutoff, relT=0.08s): Half the equilateral lattice + outer
 *        heal-retreat rim (r >= 14.4m) erupts while carving guaranteed fair cool safe cells
 *        near the employee.
 *      - Wave 2 (Parity Inversion + Boss-Steered Coolant Conduit, relT=0.68s, +0.60s gap):
 *        Hot & cool triangles invert with a crisp 0.10s white-gold TjMax lock-in flash
 *        (classic soulslike roll-catch cadence!). Boss WASD / Left-Stick input STEERS a 3.9m
 *        Cryo-Cyan Coolant Conduit safe corridor in real time to herd the employee toward
 *        walls, the East GPU Oven, or your next melee/grab follow-up!
 *      - Wave 3 (Thermal Collapse + Twin Coolant Oases, relT=1.28s, +0.60s gap): Converging
 *        chevron ignites ~68% of the floor leaving TWO elevated-beacon Cryo Coolant Oases —
 *        one risky Inner Oasis near Mercer (baiting aggressive recovery punishes!) and one
 *        Flank Escape Oasis.
 *   3. UNEXPECTED TWISTS:
 *      - THERMAL THROTTLE DEBUFF: Hits burn bonus stamina, stall regen (-40% effective regen
 *        for 2.6s), and boil over mid-sip Espresso Flasks (HEAL INTERCEPT)!
 *      - EAST GPU OVEN SYNERGY: Peripheral thermal waves heat & damage the Keynote Kitchen
 *        GPU Oven and boardroom props!
 *      - EMERGENCY CRYO FLUSH COUNTERPLAY: Breaking Mercer's poise during channeling triggers
 *        onStaggerCancel, flushing un-erupted waves harmlessly into cryo-blue steam!
 *      - PERSISTENT COOLING: Embers cool smoothly through onPersistentTick even if Mercer
 *        chains another Phase 2 attack immediately after recovery!
 *   4. AAA CUSTOM GLSL + INSTANCED VFX (5 Draw Calls, Zero Per-Frame GC):
 *      - Exported via createVisuals(THREE, ctx) / updateVisuals(THREE, ctx, state, dt).
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';
import {
  ARENA_CONSTANTS,
  ARENA_RADIUS,
  FLOOR_TRI_SIDE,
  getFloorTriangles,
  worldToTriangleCell,
} from '../../arena/arena-layout.js';

export const ATTACK_ID = 'p2_thermal_floor';

// Precompute static floor lattice once (pure math, deterministic across browser & Node)
const FLOOR_CELLS = getFloorTriangles(ARENA_RADIUS);
const CELL_COUNT = FLOOR_CELLS.length;
const CELL_INDEX_BY_ID = new Map();
for (let i = 0; i < CELL_COUNT; i++) {
  CELL_INDEX_BY_ID.set(FLOOR_CELLS[i].id, i);
}

// Triangle geometry constants (equilateral side = 3.0m)
const TRI_INRADIUS = FLOOR_TRI_SIDE / (2 * Math.sqrt(3)); // ~0.8660m
const TRI_CIRCUMRADIUS = FLOOR_TRI_SIDE / Math.sqrt(3);   // ~1.7321m
const HURT_CELL_MARGIN = 0.34; // employee radius 0.48m minus 0.14m forgiving soulslike grace
const DEFAULT_HOVER_Y = WORLD?.BOSS_P2_HOVER_Y ?? 0.6;

// Cell state codes for pure sim + shader mapping
export const CELL_STATE = Object.freeze({
  IDLE: 0,
  COOL_SAFE: 1,
  PREHEAT: 2,
  LOCK_FLASH: 3,
  ERUPTING: 4,
  COOLING: 5,
});

// Locked wave schedule relative to plunge (onActive start) — calibrated to soulslike-combat-spec.md!
// Inter-wave gaps = 0.60s (> 0.40s light roll i-frames -> shreds stamina & roll-catches panic rollers!)
export const THERMAL_SCHEDULE = Object.freeze({
  WINDUP_SEC: 0.56,
  MAX_HOLD_DELAY_SEC: 0.50,
  HOLD_FLIP_THRESHOLD: 0.18,
  ACTIVE_SEC: 1.58,
  RECOVERY_SEC: 0.90,
  COOLDOWN_SEC: 8.5,
  HEAT_COST: 22,
  OVERCLOCK_GAIN: 12,

  PLUNGE_RADIUS: 3.3,
  PLUNGE_DAMAGE: 36,
  PLUNGE_STAMINA_DMG: 26,
  PLUNGE_POISE_DMG: 28,
  PLUNGE_KNOCKBACK: 7.5,

  WAVES: Object.freeze([
    {
      index: 0,
      label: 'DIE PARITY + RIM CUTOFF',
      telegraphStart: -0.46, // starts 0.10s into windup -> 0.54s telegraph before eruption
      lockFlashStart: -0.02, // 0.10s crisp white-gold TjMax release glint
      eruptAt: 0.08,
      eruptEnd: 0.30,        // crisp 0.22s molten eruption burst
      coolEnd: 0.62,
      damage: 42,
      staminaDamage: 26,
      poiseDamage: 30,
      knockback: 5.5,
      hitstop: 0.065,
      rimRadius: 14.4,
    },
    {
      index: 1,
      label: 'PARITY INVERSION + CONDUIT',
      telegraphStart: 0.28,  // starts only as Wave 1 finishes erupting -> ZERO premature safe-cell overlap!
      lockFlashStart: 0.60,  // 0.10s crisp white-gold TjMax lock-in flash
      eruptAt: 0.70,         // +0.62s after Wave 1 (exact roll-catch cadence!)
      eruptEnd: 0.92,
      coolEnd: 1.24,
      damage: 45,
      staminaDamage: 28,
      poiseDamage: 32,
      knockback: 6.2,
      hitstop: 0.072,
      conduitHalfWidth: 2.05, // 4.1m wide boss-steerable Cryo Coolant Conduit
    },
    {
      index: 2,
      label: 'THERMAL COLLAPSE + COOLANT OASES',
      telegraphStart: 0.90,  // starts cleanly as Wave 2 finishes erupting!
      lockFlashStart: 1.22,  // 0.10s white-gold lock-in flash
      eruptAt: 1.32,         // +0.62s after Wave 2
      eruptEnd: 1.58,
      coolEnd: 2.55,         // cools gracefully through recovery + persistent ember fade
      damage: 49,
      staminaDamage: 30,
      poiseDamage: 36,
      knockback: 7.4,
      hitstop: 0.085,
      oasisRadius: 2.65,     // 3-4 triangles per distinct Cryo Coolant Oasis
    },
  ]),

  THERMAL_THROTTLE_DURATION: 2.6,
  THERMAL_THROTTLE_STAMINA_BURN: 16,
  THERMAL_THROTTLE_REGEN_STALL: 1.35,
  PERSISTENT_COOL_DURATION: 1.15,
});

// Tracks most recent active thermal floor state for smooth persistent ember decay
// after recovery finishes or if Mercer immediately chains another Phase 2 attack!
let _latestPersistentState = null;

// ---------------------------------------------------------------------------
// PURE MATH HELPERS (Zero Allocations in Hot Loop)
// ---------------------------------------------------------------------------

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function normalize2D(x, z, fallbackX, fallbackZ) {
  const len = Math.hypot(x, z);
  if (len > 1e-4) return [x / len, z / len];
  return [fallbackX, fallbackZ];
}

function distSqPointToCellCenter(px, pz, cell) {
  const dx = px - cell.cx;
  const dz = pz - cell.cz;
  return dx * dx + dz * dz;
}

function pointInTri2D(px, pz, a, b, c) {
  const d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (pz - b[1]);
  const d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (pz - c[1]);
  const d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (pz - a[1]);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

function distToSegmentSq(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const apx = px - ax;
  const apz = pz - az;
  const lenSq = abx * abx + abz * abz || 1e-6;
  const t = clamp((apx * abx + apz * abz) / lenSq, 0, 1);
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}

function distanceToTriangleFootprint(px, pz, cell) {
  const [v0, v1, v2] = cell.vertices;
  if (pointInTri2D(px, pz, v0, v1, v2)) return 0;
  const d0 = distToSegmentSq(px, pz, v0[0], v0[1], v1[0], v1[1]);
  const d1 = distToSegmentSq(px, pz, v1[0], v1[1], v2[0], v2[1]);
  const d2 = distToSegmentSq(px, pz, v2[0], v2[1], v0[0], v0[1]);
  return Math.sqrt(Math.min(d0, d1, d2));
}

// ---------------------------------------------------------------------------
// INSTANCE STATE MANAGEMENT (Pure Sim Bag stored on ctx.scratch / attackState)
// ---------------------------------------------------------------------------

/**
 * While the attack is ACTIVE this file is called twice per step: by the boss controller (it owns the clock) and then by
 * the game engine (its hitboxes are the ones that really hit). Drawing, sound and time belong to the first call only;
 * the second one just looks who stands on a burning cell at that very moment.
 */
function isEngineCall(ctx) {
  return typeof ctx?.wasEmitted === 'function';
}

function getOrInitState(ctx) {
  let bag = ctx.scratch;
  if (!bag || typeof bag !== 'object') {
    bag = {};
  }
  if (bag._thermalState) return bag._thermalState;

  const boss = ctx.boss || { x: 0, y: DEFAULT_HOVER_Y, z: 0, yaw: 0, vx: 0, vz: 0 };
  const target = ctx.target || ctx.aim || null;
  const fwdX = Math.sin(boss.yaw || 0);
  const fwdZ = Math.cos(boss.yaw || 0);

  let aimX = fwdX;
  let aimZ = fwdZ;
  if (target) {
    [aimX, aimZ] = normalize2D(target.x - boss.x, target.z - boss.z, fwdX, fwdZ);
  }

  const state = {
    initialized: true,
    attackId: ATTACK_ID,
    stage: 'WINDUP',
    startTime: ctx.elapsed || 0,
    elapsed: 0,
    plungeTime: THERMAL_SCHEDULE.WINDUP_SEC,
    plungeTriggered: false,
    cancelled: false,
    cancelCryoFlushTimer: 0,
    persistentFadeTimer: 0,
    delayHeldSec: 0,
    overclockFlipped: false,
    wave1ParityNorth: true,

    // Boss plunge origin & live steering direction (for Wave 2 Coolant Conduit)
    plungeX: boss.x,
    plungeZ: boss.z,
    aimDirX: aimX,
    aimDirZ: aimZ,
    steerDirX: aimX,
    steerDirZ: aimZ,

    // Target snapshot at wave telegraph locks (fair zero-input-reading locks!)
    targetSnapX: target ? target.x : boss.x + aimX * 6.0,
    targetSnapZ: target ? target.z : boss.z + aimZ * 6.0,

    // Wave 3 Twin Cryo Coolant Oases
    innerOasisX: 0,
    innerOasisZ: 0,
    flankOasisX: 0,
    flankOasisZ: 0,

    // Scan-wave expansion radius & plunge conduit visibility
    scanRadius: 0,
    plungeBeamAlpha: 0,

    // Per-wave flags (3 waves)
    waveTelegraphed: [false, false, false],
    waveLocked: [false, false, false],
    waveErupted: [false, false, false],
    waveHitSpawned: [false, false, false],
    waveHotMasks: [
      new Uint8Array(CELL_COUNT),
      new Uint8Array(CELL_COUNT),
      new Uint8Array(CELL_COUNT),
    ],
    waveSafeMasks: [
      new Uint8Array(CELL_COUNT),
      new Uint8Array(CELL_COUNT),
      new Uint8Array(CELL_COUNT),
    ],

    // Live per-cell render & sim arrays (ZERO per-frame allocation!)
    // cellHeat: -1.0..0 = Cryo Safe Oasis, 0 = idle, 0.01..0.75 = preheat, 0.75..1.0 = TjMax glint, 1.0..2.0 = erupting
    cellHeat: new Float32Array(CELL_COUNT),
    cellCode: new Uint8Array(CELL_COUNT),
    cellPeakTime: new Float32Array(CELL_COUNT),

    // Active wave index for HUD/AI/VFX inspection (-1 before wave 1)
    activeWaveIndex: -1,
    activeEruptingWave: -1,
    nextDetonateAt: THERMAL_SCHEDULE.WINDUP_SEC + THERMAL_SCHEDULE.WAVES[0].eruptAt,

    // Fair AI safe-pocket telemetry (read by @51 ai-brain.js without input reading!)
    aiSafePockets: [],
    aiHazardSummary: [],

    // Animation & model-p2 pose hints (@22/@23)
    animPose: {
      wingFormation: 'x_flare',
      hoverLift: 0,
      wingFlare: 0,
      wingSpread: 0.9,
      wingFanRpm: 1.0,
      fanSpeed: 2.0,
      halberdPlunge: 0,
      halberdGlow: 1.0,
      halberdColor: 0x4cff1a,
      coreCharge: 0.4,
      overheat: 0.2,
      heatGlow: 0,
      steamVent: 0,
      tjMaxCelsius: 68,
    },

    throttledHits: 0,
    ovenSynergyTriggered: false,
  };

  bag._thermalState = state;
  _latestPersistentState = state;
  if (boss.activeAttack && boss.activeAttack.custom && typeof boss.activeAttack.custom === 'object') {
    boss.activeAttack.custom.thermalState = state;
    boss.activeAttack.custom.animPose = state.animPose;
  }
  return state;
}

// ---------------------------------------------------------------------------
// TRIANGULAR WAVE PATTERN GENERATORS (Deterministic, Fair & Mind-Game Rich)
// ---------------------------------------------------------------------------

/**
 * Wave 1: DIE PARITY + RIM CONTAINMENT
 * Ignites one parity of equilateral triangles (pointsNorth === wave1ParityNorth)
 * PLUS outer perimeter rim (dist >= 14.4m) to shut down edge-kiting & back-row heals.
 * Fairness rule: guarantees at least 2-3 adjacent cool safe cells near target!
 */
function buildWave1Mask(state, target) {
  const hot = state.waveHotMasks[0];
  const safe = state.waveSafeMasks[0];
  hot.fill(0);
  safe.fill(0);

  const tx = target ? target.x : state.targetSnapX;
  const tz = target ? target.z : state.targetSnapZ;
  const targetCell = worldToTriangleCell(tx, tz);
  const rimR = THERMAL_SCHEDULE.WAVES[0].rimRadius;

  for (let i = 0; i < CELL_COUNT; i++) {
    const c = FLOOR_CELLS[i];
    const isParityHot = c.pointsNorth === state.wave1ParityNorth;
    const isOuterRim = c.dist >= rimR;
    if (isParityHot || isOuterRim) {
      hot[i] = 1;
    } else {
      safe[i] = 1;
    }
  }

  // Fairness carving: guarantee escape inward even if target was pushed near outer rim
  let carvedSafe = 0;
  for (let i = 0; i < CELL_COUNT; i++) {
    const c = FLOOR_CELLS[i];
    if (c.pointsNorth !== state.wave1ParityNorth) {
      const dSq = distSqPointToCellCenter(tx, tz, c);
      if (dSq <= 3.6 * 3.6 && c.dist < ARENA_RADIUS - 1.2) {
        hot[i] = 0;
        safe[i] = 1;
        carvedSafe++;
        if (carvedSafe >= 3) break;
      }
    }
  }

  if (targetCell && CELL_INDEX_BY_ID.has(targetCell.id)) {
    const tIdx = CELL_INDEX_BY_ID.get(targetCell.id);
    if (targetCell.dist < rimR && targetCell.pointsNorth !== state.wave1ParityNorth) {
      hot[tIdx] = 0;
      safe[tIdx] = 1;
    }
  }
}

/**
 * Wave 2: PARITY INVERSION + BOSS-STEERED COOLANT CONDUIT
 * Flips hot/cool parity from Wave 1 (roll-catching early panic-rollers!), while carving
 * a live 3.9m-wide Cryo-Cyan "Coolant Conduit" safe lane steered by Boss movement/aim!
 */
function buildWave2Mask(state, boss) {
  const hot = state.waveHotMasks[1];
  const safe = state.waveSafeMasks[1];
  hot.fill(0);
  safe.fill(0);

  const bx = boss ? boss.x : state.plungeX;
  const bz = boss ? boss.z : state.plungeZ;
  const sx = state.steerDirX;
  const sz = state.steerDirZ;
  const halfW = THERMAL_SCHEDULE.WAVES[1].conduitHalfWidth;
  const invertParity = !state.wave1ParityNorth;

  for (let i = 0; i < CELL_COUNT; i++) {
    const c = FLOOR_CELLS[i];
    const rx = c.cx - bx;
    const rz = c.cz - bz;
    const along = rx * sx + rz * sz;
    const perp = Math.abs(-rx * sz + rz * sx);

    // Boss-steerable Cryo Coolant Conduit stretching forward from Boss (1.5m..15.8m)
    const inConduit = along >= 1.5 && along <= 15.8 && perp <= halfW;
    if (inConduit) {
      hot[i] = 0;
      safe[i] = 1;
      continue;
    }

    const isInvertedHot = c.pointsNorth === invertParity;
    const isPressureBand = c.dist >= 11.2 && c.dist <= 13.8 && (c.row & 1) === 0;
    if (isInvertedHot || isPressureBand) {
      hot[i] = 1;
    } else {
      safe[i] = 1;
    }
  }
}

/**
 * Wave 3: THERMAL THROTTLE COLLAPSE + TWIN CRYO COOLANT OASES
 * Ignites ~68% of the triangular die lattice in a converging chevron collapse,
 * leaving TWO glowing Cryo-Coolant Oases with vertical holographic prism beacons:
 *   1. Inner Risk Oasis (~4.4m ahead/flank of Mercer -> tempts aggressive punish!)
 *   2. Flank Escape Oasis (~5.0m perpendicular -> fair safe haven for veterans!)
 */
function buildWave3Mask(state, boss, target) {
  const hot = state.waveHotMasks[2];
  const safe = state.waveSafeMasks[2];
  hot.fill(0);
  safe.fill(0);

  const bx = boss ? boss.x : state.plungeX;
  const bz = boss ? boss.z : state.plungeZ;
  const tx = target ? target.x : state.targetSnapX;
  const tz = target ? target.z : state.targetSnapZ;

  const [dirX, dirZ] = normalize2D(tx - bx, tz - bz, state.steerDirX, state.steerDirZ);
  const leftX = -dirZ;
  const leftZ = dirX;
  const probeLX = tx + leftX * 5.2;
  const probeLZ = tz + leftZ * 5.2;
  const probeRX = tx - leftX * 5.2;
  const probeRZ = tz - leftZ * 5.2;
  const pickLeft = (probeLX * probeLX + probeLZ * probeLZ) <= (probeRX * probeRX + probeRZ * probeRZ);
  const flankX = pickLeft ? leftX : -leftX;
  const flankZ = pickLeft ? leftZ : -leftZ;

  // Oasis 1: Inner Risk Oasis tight in front of Mercer (slightly opposite flank -> clean separation!)
  let inX = bx + dirX * 3.8 - flankX * 1.4;
  let inZ = bz + dirZ * 3.8 - flankZ * 1.4;
  const inLen = Math.hypot(inX, inZ);
  if (inLen > ARENA_RADIUS - 3.4) {
    inX = (inX / inLen) * (ARENA_RADIUS - 3.4);
    inZ = (inZ / inLen) * (ARENA_RADIUS - 3.4);
  }

  // Oasis 2: Flank Escape Oasis cleanly separated (>= 7.0m away) reachable via 1-2 rolls from target
  let flX = tx + flankX * 5.8 + dirX * 0.8;
  let flZ = tz + flankZ * 5.8 + dirZ * 0.8;
  // Enforce minimum 6.8m separation between the two Cryo Oases so they NEVER merge visually
  const sepX = flX - inX;
  const sepZ = flZ - inZ;
  const sepDist = Math.hypot(sepX, sepZ);
  if (sepDist < 6.8 && sepDist > 1e-4) {
    flX = inX + (sepX / sepDist) * 6.8;
    flZ = inZ + (sepZ / sepDist) * 6.8;
  }
  const flLen = Math.hypot(flX, flZ);
  if (flLen > ARENA_RADIUS - 3.4) {
    flX = (flX / flLen) * (ARENA_RADIUS - 3.4);
    flZ = (flZ / flLen) * (ARENA_RADIUS - 3.4);
  }

  state.innerOasisX = inX;
  state.innerOasisZ = inZ;
  state.flankOasisX = flX;
  state.flankOasisZ = flZ;

  const oasisR = THERMAL_SCHEDULE.WAVES[2].oasisRadius;
  const oasisRSq = oasisR * oasisR;

  for (let i = 0; i < CELL_COUNT; i++) {
    const c = FLOOR_CELLS[i];
    const dInSq = distSqPointToCellCenter(inX, inZ, c);
    const dFlSq = distSqPointToCellCenter(flX, flZ, c);

    // Safe Cryo Coolant Oases + clean triangular rear-flank relief pocket behind Mercer!
    const rx = c.cx - bx;
    const rz = c.cz - bz;
    const behindDot = rx * dirX + rz * dirZ;
    const behindDistSq = rx * rx + rz * rz;
    const inRearFlankRelief = behindDot < -2.6 && behindDistSq >= 9.0 && behindDistSq <= 32.0 && !c.pointsNorth;

    if (dInSq <= oasisRSq || dFlSq <= oasisRSq || inRearFlankRelief) {
      hot[i] = 0;
      safe[i] = 1;
    } else {
      // Crisp radial hex-star relief petals on outer mid-ring (geometric Prism Silicon aesthetic!)
      const ang = Math.atan2(c.cz, c.cx);
      const hexSpoke = Math.abs(Math.sin(ang * 3.0)) < 0.14;
      const inMidStar = hexSpoke && c.dist >= 9.6 && c.dist <= 13.0 && c.pointsNorth === state.wave1ParityNorth;
      if (inMidStar) {
        hot[i] = 0;
        safe[i] = 1;
      } else {
        hot[i] = 1;
      }
    }
  }
}

/**
 * Rebuilds fair AI safe-pocket & hazard telemetry for the currently telegraphing/active wave.
 * Human-like AI (@51 ai-brain.js) reads ONLY visible floor cues — zero input reading!
 */
function refreshAiTelemetry(state, waveIdx, target) {
  const hot = state.waveHotMasks[waveIdx];
  const safe = state.waveSafeMasks[waveIdx];
  const tx = target ? target.x : state.targetSnapX;
  const tz = target ? target.z : state.targetSnapZ;

  const safeCandidates = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    if (!safe[i]) continue;
    const c = FLOOR_CELLS[i];
    if (c.dist > ARENA_RADIUS - 1.8) continue;
    const dSq = distSqPointToCellCenter(tx, tz, c);
    safeCandidates.push({ x: c.cx, z: c.cz, distSq: dSq, id: c.id });
  }
  safeCandidates.sort((a, b) => a.distSq - b.distSq);
  state.aiSafePockets = safeCandidates.slice(0, 6).map((s) => ({
    x: s.x,
    z: s.z,
    radius: TRI_INRADIUS,
    id: s.id,
  }));

  if (waveIdx === 2) {
    state.aiSafePockets.unshift(
      { x: state.flankOasisX, z: state.flankOasisZ, radius: THERMAL_SCHEDULE.WAVES[2].oasisRadius, id: 'flank_oasis' },
      { x: state.innerOasisX, z: state.innerOasisZ, radius: THERMAL_SCHEDULE.WAVES[2].oasisRadius, id: 'inner_oasis', riskyPunishPocket: true }
    );
  }

  const hotCandidates = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    if (!hot[i]) continue;
    const c = FLOOR_CELLS[i];
    const dSq = distSqPointToCellCenter(tx, tz, c);
    if (dSq <= 9.5 * 9.5) {
      hotCandidates.push({ cell: c, distSq: dSq });
    }
  }
  hotCandidates.sort((a, b) => a.distSq - b.distSq);
  state.aiHazardSummary = hotCandidates.slice(0, 8).map((h) => ({
    id: h.cell.id,
    x: h.cell.cx,
    z: h.cell.cz,
    radius: 1.48,
    pointsNorth: h.cell.pointsNorth,
    waveIndex: waveIdx,
    eruptAt: state.plungeTime + THERMAL_SCHEDULE.WAVES[waveIdx].eruptAt,
  }));
}

/**
 * Emits fair ground telegraphs, AI perception cues (with safeZones!), and hazard entries.
 */
function emitWaveTelegraphsAndHazards(ctx, state, waveIdx) {
  const wave = THERMAL_SCHEDULE.WAVES[waveIdx];
  const telegraphDur = Math.max(0.25, wave.eruptAt - wave.telegraphStart);

  // Publish consolidated fair AI telegraph with explicit safe pockets (@38 Charter Sec 4 hook!)
  if (typeof ctx.publishAiTelegraph === 'function') {
    ctx.publishAiTelegraph({
      shape: TELEGRAPH_SHAPE.TRIANGLE,
      x: state.targetSnapX,
      z: state.targetSnapZ,
      radius: 8.0,
      impactIn: telegraphDur,
      duration: telegraphDur,
      color: waveIdx === 2 ? '#ff3b14' : '#ff8c1a',
      isDelayed: waveIdx >= 1 || state.overclockFlipped,
      safeZones: state.aiSafePockets,
    });
  }

  // Spawn up to 6 nearest triangular floor telegraphs & fair AI hazard entries around target
  const nearest = state.aiHazardSummary;
  const maxEmit = Math.min(6, nearest.length);
  for (let i = 0; i < maxEmit; i++) {
    const h = nearest[i];
    if (typeof ctx.spawnTelegraph === 'function') {
      ctx.spawnTelegraph({
        shape: TELEGRAPH_SHAPE.TRIANGLE,
        x: h.x,
        z: h.z,
        yaw: h.pointsNorth ? 0 : Math.PI,
        radius: TRI_CIRCUMRADIUS * 0.96,
        duration: telegraphDur,
        color: waveIdx === 2 ? '#ff3b14' : '#ff8c1a',
        followBoss: false,
        lockBeforeActiveSec: 0.10,
      });
    }
    if (typeof ctx.spawnHazard === 'function') {
      ctx.spawnHazard({
        id: `${ATTACK_ID}_w${waveIdx}_${h.id}`,
        owner: 'boss',
        kind: 'thermal_triangle',
        x: h.x,
        z: h.z,
        vx: 0,
        vz: 0,
        radius: 1.48,
        duration: Math.max(0.3, wave.eruptEnd - wave.telegraphStart),
        // Pure AI-perception hazard marker — exact equilateral-triangle damage is applied by
        // our surgical spawnHitbox in onTick so game-engine.js never double-hits with a circle!
        detonateAt: null,
        detonateDamage: 0,
        tickDamage: 0,
        damage: 0,
        active: false,
        visualTag: 'p2_thermal_cell',
      });
    }
  }

  if (typeof ctx.emitVfx === 'function') {
    ctx.emitVfx('p2_thermal_floor:wave_telegraph', {
      attackId: ATTACK_ID,
      waveIndex: waveIdx,
      label: wave.label,
      duration: telegraphDur,
      plungeX: state.plungeX,
      plungeZ: state.plungeZ,
      steerDirX: state.steerDirX,
      steerDirZ: state.steerDirZ,
      innerOasis: waveIdx === 2 ? { x: state.innerOasisX, z: state.innerOasisZ } : null,
      flankOasis: waveIdx === 2 ? { x: state.flankOasisX, z: state.flankOasisZ } : null,
    });
  }

  if (typeof ctx.emitSfx === 'function') {
    ctx.emitSfx('p2_thermal_preheat', {
      pos: { x: state.plungeX, y: 0.2, z: state.plungeZ },
      pitch: 0.94 + waveIdx * 0.11,
      volume: 0.85,
    });
  }
}

function findOverlappingHotCell(state, waveIdx, px, pz) {
  const hot = state.waveHotMasks[waveIdx];
  const primary = worldToTriangleCell(px, pz);
  if (primary && CELL_INDEX_BY_ID.has(primary.id)) {
    const idx = CELL_INDEX_BY_ID.get(primary.id);
    if (hot[idx]) {
      return primary;
    }
  }

  const maxCheckSq = (TRI_CIRCUMRADIUS + HURT_CELL_MARGIN) ** 2;
  let bestCell = null;
  let bestDist = HURT_CELL_MARGIN;
  for (let i = 0; i < CELL_COUNT; i++) {
    if (!hot[i]) continue;
    const c = FLOOR_CELLS[i];
    if (distSqPointToCellCenter(px, pz, c) > maxCheckSq) continue;
    const d = distanceToTriangleFootprint(px, pz, c);
    if (d < bestDist) {
      bestDist = d;
      bestCell = c;
    }
  }
  return bestCell;
}

/**
 * Updates per-cell heat values (Float32Array) for both sim inspection and GLSL shader!
 *   cellHeat in [-1.0, -0.05] : Frosted Cryo-Cyan Safe Oasis / Safe Conduit
 *   cellHeat == 0.0           : Dormant obsidian
 *   cellHeat in (0.0, 0.75]   : Pre-heat emerald -> amber -> crimson fill
 *   cellHeat in (0.75, 1.0]   : Sharp white-gold TjMax 110°C lock-in release flash!
 *   cellHeat in (1.0, 2.0]    : Active molten plasma geyser eruption!
 */
function updateCellHeatField(state, relT) {
  const heat = state.cellHeat;
  const code = state.cellCode;
  heat.fill(0);
  code.fill(CELL_STATE.IDLE);

  // If emergency cryo-flushed via stagger cancel, show rapid cooling cryo-blue pulse
  if (state.cancelled) {
    const flush = clamp(state.cancelCryoFlushTimer / 0.55, 0, 1);
    if (flush > 0.01) {
      for (let i = 0; i < CELL_COUNT; i++) {
        heat[i] = -0.65 * flush;
        code[i] = CELL_STATE.COOL_SAFE;
      }
    }
    return;
  }

  const scanR = state.scanRadius;

  for (let w = 0; w < 3; w++) {
    const wave = THERMAL_SCHEDULE.WAVES[w];
    if (relT < wave.telegraphStart || relT > wave.coolEnd) continue;

    const hot = state.waveHotMasks[w];
    const safe = state.waveSafeMasks[w];

    if (relT < wave.lockFlashStart) {
      const span = Math.max(0.05, wave.lockFlashStart - wave.telegraphStart);
      const u = clamp((relT - wave.telegraphStart) / span, 0, 1);
      const eased = u * u * (3 - 2 * u);
      const hVal = 0.08 + eased * 0.64;

      for (let i = 0; i < CELL_COUNT; i++) {
        if (hot[i]) {
          const c = FLOOR_CELLS[i];
          const radialFade = w === 0 && scanR > 0 ? clamp((scanR - c.dist + 5.0) / 5.0, 0.25, 1.0) : 1.0;
          const v = hVal * radialFade;
          if (v > heat[i]) {
            heat[i] = v;
            code[i] = CELL_STATE.PREHEAT;
          }
        } else if (safe[i] && heat[i] <= 0) {
          const cryoStrength = w === 2 ? -0.96 : (w === 1 ? -0.74 : -0.48);
          heat[i] = Math.min(heat[i], cryoStrength * (0.35 + 0.65 * eased));
          code[i] = CELL_STATE.COOL_SAFE;
        }
      }
    } else if (relT < wave.eruptAt) {
      // Sharp 0.10s white-gold TjMax Lock-In release glint!
      const span = Math.max(0.02, wave.eruptAt - wave.lockFlashStart);
      const u = clamp((relT - wave.lockFlashStart) / span, 0, 1);
      const hVal = 0.76 + u * 0.23;

      for (let i = 0; i < CELL_COUNT; i++) {
        if (hot[i]) {
          if (hVal > heat[i]) {
            heat[i] = hVal;
            code[i] = CELL_STATE.LOCK_FLASH;
          }
        } else if (safe[i] && heat[i] <= 0) {
          heat[i] = w === 2 ? -1.0 : -0.80;
          code[i] = CELL_STATE.COOL_SAFE;
        }
      }
    } else if (relT < wave.eruptEnd) {
      // Active molten plasma eruption!
      const span = Math.max(0.05, wave.eruptEnd - wave.eruptAt);
      const u = clamp((relT - wave.eruptAt) / span, 0, 1);
      const punch = u < 0.22 ? (u / 0.22) : Math.pow(1 - (u - 0.22) / 0.78, 0.65);
      const hVal = 1.05 + punch * 0.95;

      for (let i = 0; i < CELL_COUNT; i++) {
        if (hot[i]) {
          if (hVal > heat[i]) {
            heat[i] = hVal;
            code[i] = CELL_STATE.ERUPTING;
            state.cellPeakTime[i] = relT;
          }
        } else if (safe[i] && heat[i] <= 0) {
          heat[i] = w === 2 ? -0.95 : -0.62;
          code[i] = CELL_STATE.COOL_SAFE;
        }
      }
    } else {
      // Thermal soak / glowing charred ember fade
      const span = Math.max(0.1, wave.coolEnd - wave.eruptEnd);
      const u = clamp((relT - wave.eruptEnd) / span, 0, 1);
      const ember = (1 - u) * (1 - u) * 0.38;

      for (let i = 0; i < CELL_COUNT; i++) {
        if (hot[i] && ember > heat[i]) {
          heat[i] = ember;
          code[i] = CELL_STATE.COOLING;
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// PUBLIC PURE-SIM QUERY HELPERS (For @51 AI Brain, @96 Balance Sim, QA Tests)
// ---------------------------------------------------------------------------

export function getThermalGridSnapshot(scratchOrCustom) {
  const st =
    scratchOrCustom?._thermalState ||
    scratchOrCustom?.thermalState ||
    scratchOrCustom ||
    _latestPersistentState;
  if (!st || !st.initialized) return null;
  return {
    attackId: ATTACK_ID,
    stage: st.stage,
    cancelled: st.cancelled,
    activeWaveIndex: st.activeWaveIndex,
    activeEruptingWave: st.activeEruptingWave,
    nextDetonateAt: st.nextDetonateAt,
    tjMaxCelsius: st.animPose.tjMaxCelsius,
    cellCount: CELL_COUNT,
    safePockets: st.aiSafePockets,
    hazards: st.aiHazardSummary,
    innerOasis: { x: st.innerOasisX, z: st.innerOasisZ },
    flankOasis: { x: st.flankOasisX, z: st.flankOasisZ },
    steerDir: { x: st.steerDirX, z: st.steerDirZ },
    overclockFlipped: st.overclockFlipped,
  };
}

export function queryThermalCellAt(scratchOrCustom, x, z) {
  const st =
    scratchOrCustom?._thermalState ||
    scratchOrCustom?.thermalState ||
    scratchOrCustom ||
    _latestPersistentState;
  const cell = worldToTriangleCell(x, z);
  if (!st || !st.initialized || !cell || !CELL_INDEX_BY_ID.has(cell.id)) {
    return { cell, stateCode: CELL_STATE.IDLE, heat: 0, isDanger: false, isPreheating: false, isSafeOasis: false };
  }
  const idx = CELL_INDEX_BY_ID.get(cell.id);
  const heat = st.cellHeat[idx];
  const stateCode = st.cellCode[idx];
  return {
    cell,
    stateCode,
    heat,
    isDanger: stateCode === CELL_STATE.ERUPTING || stateCode === CELL_STATE.LOCK_FLASH,
    isPreheating: stateCode === CELL_STATE.PREHEAT,
    isSafeOasis: stateCode === CELL_STATE.COOL_SAFE,
  };
}

export function getSafeTriangleCentroids(scratchOrCustom, refX = 0, refZ = 0, limit = 4) {
  const st =
    scratchOrCustom?._thermalState ||
    scratchOrCustom?.thermalState ||
    scratchOrCustom ||
    _latestPersistentState;
  if (!st || !st.initialized) return [];
  const res = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    if (st.cellCode[i] !== CELL_STATE.COOL_SAFE) continue;
    const c = FLOOR_CELLS[i];
    res.push({ x: c.cx, z: c.cz, distSq: distSqPointToCellCenter(refX, refZ, c), id: c.id });
  }
  res.sort((a, b) => a.distSq - b.distSq);
  return res.slice(0, limit);
}

function spawnPlungeHitbox(ctx, state) {
  const holdBonus = state.delayHeldSec >= THERMAL_SCHEDULE.HOLD_FLIP_THRESHOLD ? 1.15 : 1.0;
  if (typeof ctx.spawnHitbox === 'function') {
    ctx.spawnHitbox({
      shape: HITBOX_SHAPE.CYLINDER,
      x: state.plungeX,
      y: 0,
      z: state.plungeZ,
      radius: THERMAL_SCHEDULE.PLUNGE_RADIUS,
      height: 2.2,
      damage: Math.round(THERMAL_SCHEDULE.PLUNGE_DAMAGE * holdBonus),
      staminaDamage: THERMAL_SCHEDULE.PLUNGE_STAMINA_DMG,
      poiseDamage: THERMAL_SCHEDULE.PLUNGE_POISE_DMG,
      knockback: THERMAL_SCHEDULE.PLUNGE_KNOCKBACK,
      damageType: DAMAGE_TYPE.THERMAL,
      unblockable: false,
      destroysProps: true,
      durationSec: 0.16,
    });
  }
}

/** Which hot cell burns the opponent right now? One hit per wave, at the moment the floor is drawn erupting. */
function spawnWaveHitboxes(ctx, state, relT) {
  const target = ctx.target;
  if (!target || typeof ctx.spawnHitbox !== 'function') return;
  for (let w = 0; w < 3; w++) {
    const wave = THERMAL_SCHEDULE.WAVES[w];
    if (relT < wave.eruptAt || relT > wave.eruptEnd || state.waveHitSpawned[w]) continue;
    const hitCell = findOverlappingHotCell(state, w, target.x, target.z);
    if (!hitCell) continue;
    state.waveHitSpawned[w] = true;
    const holdMult = state.overclockFlipped && w === 0 ? 1.12 : 1.0;
    ctx.spawnHitbox({
      shape: HITBOX_SHAPE.CYLINDER,
      x: hitCell.cx,
      y: 0,
      z: hitCell.cz,
      radius: 1.56,
      height: 4.2, // tall plasma geyser column — must navigate cool cells or i-frame roll!
      damage: Math.round(wave.damage * holdMult),
      staminaDamage: wave.staminaDamage,
      poiseDamage: wave.poiseDamage,
      knockback: wave.knockback,
      damageType: DAMAGE_TYPE.THERMAL,
      unblockable: false,
      destroysProps: true,
      durationSec: 0.09,
    });
  }
}

// ---------------------------------------------------------------------------
// CANONICAL ATTACK DEFINITION (Aligned with @3/@11/@38 & soulslike-combat-spec.md)
// ---------------------------------------------------------------------------

export const attack = {
  id: ATTACK_ID,
  name: 'Thermal Throttling Floor',
  shortName: 'Thermal Floor',
  subtitle: 'TjMax 110°C — Silicon Die Cascade',
  phase: 2,
  slot: ATTACK_SLOTS.SLAM_HOLD,
  charterSlot: 'slot2_hold',
  legacySlot: 'HEAVY_FORWARD',
  category: 'area',
  shortDesc: 'Superheats the Penthouse triangular floor grid in 3 shifting waves; move to steer the safe Coolant Conduit.',

  // Frame-data calibrated directly to notes/soulslike-combat-spec.md (Archetype #3 Multi-Beat / Zoning)
  windupSec: THERMAL_SCHEDULE.WINDUP_SEC,
  activeSec: THERMAL_SCHEDULE.ACTIVE_SEC,
  recoverySec: THERMAL_SCHEDULE.RECOVERY_SEC,
  cooldownSec: THERMAL_SCHEDULE.COOLDOWN_SEC,
  heatCost: THERMAL_SCHEDULE.HEAT_COST,
  overclockGain: THERMAL_SCHEDULE.OVERCLOCK_GAIN,
  overclockCost: 0,
  damage: 58, // Representative single-wave peak damage (dynamic exact-triangle hitboxes)

  // Hold-to-Delay ("OVERCLOCK TDP BOOST"): holding shifts Wave 1 parity & delays plunge to roll-catch!
  holdMaxSec: THERMAL_SCHEDULE.MAX_HOLD_DELAY_SEC,
  holdWindow: {
    minSec: 0.0,
    maxSec: THERMAL_SCHEDULE.MAX_HOLD_DELAY_SEC,
    trackRateRad: 1.5,
    bonusDamageMult: 1.15,
  },

  minRange: 2.5,
  maxRange: 17.5,
  trackingSpeedMult: 0.48,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  hasHyperArmor: true,
  hyperArmor: 0.75,
  maxComboSteps: 1,

  // WorkLink live call-learning & AI counter tags
  worklinkTags: ['area_denial', 'multi_wave', 'roll_catch', 'thermal_grid', 'anti_heal', 'steerable'],
  tags: ['area_denial', 'multi_wave', 'roll_catch', 'thermal_grid', 'anti_heal', 'steerable'],
  worklinkCounterHint: 'Watch for the white TjMax lock-in flash — dash into the inner Cryo Oasis when his radiator wings vent!',

  // Default windup telegraph (close plunge zone around Mercer; individual wave triangles spawn dynamically!)
  telegraph: {
    shape: TELEGRAPH_SHAPE.CIRCLE,
    radius: THERMAL_SCHEDULE.PLUNGE_RADIUS,
    color: '#ff6b1a',
    followBoss: true,
    lockBeforeActiveSec: 0.10,
  },

  // Dynamic exact-triangle hitboxes are spawned via onActive/onTick so cool tiles are 100% fair!
  hitboxes: [],

  // Exact primary animation clip key in @23 src/boss/boss-anim.js!
  animId: 'p2_thermal_floor',
  voiceKey: 'jett_p2_thermal_floor',
  sfxWindup: 'p2_thermal_preheat',
  sfxActive: 'p2_thermal_plunge',
  sfxImpact: 'p2_thermal_erupt',
  sfxRecovery: 'p2_thermal_vent',

  // -------------------------------------------------------------------------
  // PURE 60Hz SIMULATION HOOKS (Zero DOM / Zero Three.js!)
  // -------------------------------------------------------------------------

  onWindup(ctx) {
    const state = getOrInitState(ctx);
    const boss = ctx.boss;
    const target = ctx.target || ctx.aim || null;

    state.stage = 'WINDUP';
    state.cancelled = false;
    state.cancelCryoFlushTimer = 0;
    state.persistentFadeTimer = 0;
    state.startTime = ctx.elapsed || 0;
    state.plungeTime = THERMAL_SCHEDULE.WINDUP_SEC;
    state.plungeX = boss ? boss.x : 0;
    state.plungeZ = boss ? boss.z : 0;
    state.wave1ParityNorth = true;

    if (target) {
      state.targetSnapX = target.x;
      state.targetSnapZ = target.z;
    }

    buildWave1Mask(state, target);
    refreshAiTelemetry(state, 0, target);
    state.activeWaveIndex = 0;

    if (typeof ctx.setPoseHint === 'function') {
      ctx.setPoseHint({ ...state.animPose, wingFormation: 'x_flare', wingSpread: 1.05, fanSpeed: 3.4 });
    }
    if (typeof ctx.requestBroadcastShot === 'function') {
      ctx.requestBroadcastShot('thermal_floor_wide', {
        plungeX: state.plungeX,
        plungeZ: state.plungeZ,
      });
    }
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx('p2_thermal_preheat', {
        pos: { x: state.plungeX, y: 1.5, z: state.plungeZ },
        volume: 0.82,
        pitch: 0.90,
      });
    }
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('p2_thermal_windup', {
        attackId: ATTACK_ID,
        x: state.plungeX,
        z: state.plungeZ,
        radius: THERMAL_SCHEDULE.PLUNGE_RADIUS,
      });
    }
  },

  onActive(ctx) {
    const state = getOrInitState(ctx);
    if (state.cancelled) return;
    const boss = ctx.boss;
    if (isEngineCall(ctx) && state.plungeTriggered) {
      spawnPlungeHitbox(ctx, state);
      return;
    }

    state.stage = 'ACTIVE';
    state.plungeTime = ctx.elapsed || THERMAL_SCHEDULE.WINDUP_SEC;
    state.plungeTriggered = true;
    state.plungeX = boss ? boss.x : state.plungeX;
    state.plungeZ = boss ? boss.z : state.plungeZ;
    state.scanRadius = 2.0;
    state.plungeBeamAlpha = 1.0;

    if (typeof ctx.setBossHoverY === 'function') {
      ctx.setBossHoverY(0.28);
    }

    // BEAT 0: Immediate close-range Heat-Bus Plunge shockwave ring (anti ankle-hugger!)
    spawnPlungeHitbox(ctx, state);

    const wreck = ctx.impulseProps || ctx.wreckPropsInRadius;
    if (typeof wreck === 'function') {
      wreck(state.plungeX, state.plungeZ, 4.4, 12);
    }
    if (typeof ctx.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(0.38, 2.5);
    }
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx('p2_thermal_plunge', {
        pos: { x: state.plungeX, y: 0.1, z: state.plungeZ },
        volume: 1.0,
      });
      ctx.emitSfx('p2_09_thermal_floor', {
        pos: { x: state.plungeX, y: 0.1, z: state.plungeZ },
        volume: 0.88,
      });
    }
    if (typeof ctx.emitVfx === 'function') {
      // Trigger @16's built-in thermal_ring shockwave + scorch decal + dynamic flash light!
      ctx.emitVfx('thermal_ring', {
        pos: { x: state.plungeX, y: 0.04, z: state.plungeZ },
        scale: 1.0,
        color: state.overclockFlipped ? 0xff4514 : 0xff6b1a,
        meta: { radius: 5.2, duration: 0.45, dome: true },
      });
      ctx.emitVfx('p2_thermal_plunge_burst', {
        attackId: ATTACK_ID,
        x: state.plungeX,
        z: state.plungeZ,
        radius: THERMAL_SCHEDULE.PLUNGE_RADIUS,
        overclockFlipped: state.overclockFlipped,
      });
    }
  },

  onTick(ctx) {
    const state = getOrInitState(ctx);
    if (isEngineCall(ctx)) {
      if (!state.cancelled) spawnWaveHitboxes(ctx, state, state.elapsed - state.plungeTime);
      return;
    }
    if (state.cancelled) {
      state.cancelCryoFlushTimer = Math.max(0, state.cancelCryoFlushTimer - (ctx.dt || 1 / 60));
      updateCellHeatField(state, 0);
      return;
    }

    const boss = ctx.boss;
    const target = ctx.target || ctx.aim || null;
    const dt = ctx.dt || 1 / 60;
    const elapsed = ctx.elapsed || 0;
    state.elapsed = elapsed;

    // Track hold-to-delay during windup ("Overclock TDP Boost") from BOTH delayHeldSec and ctx.input.holdDuration
    if (!state.plungeTriggered) {
      const rawHold = Math.max(
        Number(ctx.delayHeldSec || 0),
        Number(ctx.input?.holdDuration || 0)
      );
      const held = clamp(rawHold, 0, THERMAL_SCHEDULE.MAX_HOLD_DELAY_SEC);
      state.delayHeldSec = held;
      state.plungeTime = THERMAL_SCHEDULE.WINDUP_SEC + held;

      // Crossing hold threshold flips Wave 1 parity as a clever roll-catch mixup!
      if (held >= THERMAL_SCHEDULE.HOLD_FLIP_THRESHOLD && !state.overclockFlipped) {
        state.overclockFlipped = true;
        state.wave1ParityNorth = false;
        buildWave1Mask(state, target);
        refreshAiTelemetry(state, 0, target);
      }

      if (boss && state.plungeTime - elapsed > 0.10) {
        state.plungeX = boss.x;
        state.plungeZ = boss.z;
      }

      if (!state.waveTelegraphed[0] && elapsed >= 0.10) {
        state.waveTelegraphed[0] = true;
        emitWaveTelegraphsAndHazards(ctx, state, 0);
      }
    }

    const relT = elapsed - state.plungeTime;

    // Live Boss Directional Steering for Wave 2 Cryo Coolant Conduit!
    // BossController already transforms WASD/Left-Stick into world-space XZ in ctx.input.moveX/moveZ!
    if (relT < THERMAL_SCHEDULE.WAVES[1].lockFlashStart) {
      const inX = Number(ctx.input?.moveX || 0);
      const inZ = Number(ctx.input?.moveZ || 0);
      const inMagSq = inX * inX + inZ * inZ;
      if (inMagSq > 0.08) {
        const [txN, tzN] = normalize2D(inX, inZ, state.steerDirX, state.steerDirZ);
        const blend = clamp(dt * 8.5, 0, 1);
        [state.steerDirX, state.steerDirZ] = normalize2D(
          state.steerDirX + (txN - state.steerDirX) * blend,
          state.steerDirZ + (tzN - state.steerDirZ) * blend,
          txN,
          tzN
        );
      } else if (boss) {
        const speedSq = (boss.vx || 0) * (boss.vx || 0) + (boss.vz || 0) * (boss.vz || 0);
        if (speedSq > 0.35) {
          const [vxN, vzN] = normalize2D(boss.vx, boss.vz, state.steerDirX, state.steerDirZ);
          const blend = clamp(dt * 6.5, 0, 1);
          [state.steerDirX, state.steerDirZ] = normalize2D(
            state.steerDirX + (vxN - state.steerDirX) * blend,
            state.steerDirZ + (vzN - state.steerDirZ) * blend,
            vxN,
            vzN
          );
        } else {
          const yawX = Math.sin(boss.yaw || 0);
          const yawZ = Math.cos(boss.yaw || 0);
          const blend = clamp(dt * 3.0, 0, 1);
          [state.steerDirX, state.steerDirZ] = normalize2D(
            state.steerDirX + (yawX - state.steerDirX) * blend,
            state.steerDirZ + (yawZ - state.steerDirZ) * blend,
            yawX,
            yawZ
          );
        }
      }
    }

    // Expand emerald floor circuit scan-wave outward from plunge origin
    if (state.plungeTriggered) {
      state.scanRadius = Math.min(ARENA_RADIUS + 4.0, state.scanRadius + 38.0 * dt);
      state.plungeBeamAlpha = Math.max(0, state.plungeBeamAlpha - dt * 2.4);
    } else {
      state.scanRadius = clamp((elapsed / Math.max(0.1, state.plungeTime)) * 10.0, 0, 10.0);
      state.plungeBeamAlpha = clamp(elapsed / Math.max(0.1, state.plungeTime), 0, 0.88);
    }

    // Advance the 3 Shifting Triangular Waves
    state.activeEruptingWave = -1;
    const wreck = ctx.impulseProps || ctx.wreckPropsInRadius;
    for (let w = 0; w < 3; w++) {
      const wave = THERMAL_SCHEDULE.WAVES[w];

      // 1. Trigger wave pattern build & telegraph when window opens
      if (w > 0 && !state.waveTelegraphed[w] && relT >= wave.telegraphStart) {
        state.waveTelegraphed[w] = true;
        state.activeWaveIndex = w;
        if (target) {
          state.targetSnapX = target.x;
          state.targetSnapZ = target.z;
        }
        if (w === 1) {
          buildWave2Mask(state, boss);
        } else if (w === 2) {
          buildWave3Mask(state, boss, target);
        }
        refreshAiTelemetry(state, w, target);
        emitWaveTelegraphsAndHazards(ctx, state, w);
        state.nextDetonateAt = state.plungeTime + wave.eruptAt;
      }

      // 2. Crisp 0.10s TjMax Lock-In Flash cue (fair visual & audio dodge trigger!)
      if (!state.waveLocked[w] && relT >= wave.lockFlashStart) {
        state.waveLocked[w] = true;
        if (typeof ctx.emitVfx === 'function') {
          ctx.emitVfx('p2_thermal_lock_flash', {
            attackId: ATTACK_ID,
            waveIndex: w,
            x: state.plungeX,
            z: state.plungeZ,
          });
        }
      }

      // 3. Wave Eruption Ignition!
      if (!state.waveErupted[w] && relT >= wave.eruptAt) {
        state.waveErupted[w] = true;
        state.activeWaveIndex = w;

        if (typeof ctx.addCameraTrauma === 'function') {
          ctx.addCameraTrauma(w === 2 ? 0.52 : 0.34, w === 2 ? 3.5 : 1.8);
        }
        if (typeof ctx.emitSfx === 'function') {
          ctx.emitSfx('p2_thermal_erupt', {
            pos: target ? { x: target.x, y: 0.3, z: target.z } : { x: 0, y: 0.3, z: 0 },
            pitch: 0.96 + w * 0.08,
            volume: w === 2 ? 1.0 : 0.88,
          });
        }
        if (typeof ctx.emitVfx === 'function') {
          // Trigger @16's dynamic orange flash light + floor scorch decal on wave detonation!
          ctx.emitVfx('thermal_ring', {
            pos: target ? { x: target.x, y: 0.04, z: target.z } : { x: 0, y: 0.04, z: 0 },
            scale: w === 2 ? 1.35 : 0.9,
            color: w === 2 ? 0xff3b14 : 0xff6b1a,
            meta: { radius: w === 2 ? 8.5 : 5.5, duration: 0.42 },
          });
          ctx.emitVfx('p2_thermal_floor:wave_erupt', { // with a colon: only for this attack's own figure. Without a place it set off an explosion in the middle of the room
            attackId: ATTACK_ID,
            waveIndex: w,
            label: wave.label,
            innerOasis: w === 2 ? { x: state.innerOasisX, z: state.innerOasisZ } : null,
            flankOasis: w === 2 ? { x: state.flankOasisX, z: state.flankOasisZ } : null,
          });
        }

        // Wreck destructible props on perimeter hot zones & check East GPU Oven synergy!
        if (typeof wreck === 'function') {
          if (w === 0 || w === 2) {
            wreck(18.0, 0, 4.5, 14); // East Keynote Kitchen & GPU Oven!
            wreck(0, 18.0, 4.5, 11); // South Boardroom chairs/table
            if (!state.ovenSynergyTriggered && w === 2) {
              state.ovenSynergyTriggered = true;
            }
          }
          if (w === 1) {
            wreck(
              state.plungeX + state.steerDirX * 12.0,
              state.plungeZ + state.steerDirZ * 12.0,
              4.2,
              10
            );
          }
        }
      }

      // 4. Surgical Equilateral-Triangle Hitbox Check during active eruption window!
      if (relT >= wave.eruptAt && relT <= wave.eruptEnd) {
        state.activeEruptingWave = w;
      }
    }

    // Update live per-cell heat field (used by shader + pure-sim queries)
    updateCellHeatField(state, relT);

    // Update P2 Silicon Seraph procedural pose & hover elevation (@22/@23)
    const pose = state.animPose;
    if (state.stage === 'WINDUP') {
      const u = clamp(elapsed / Math.max(0.1, state.plungeTime), 0, 1);
      pose.wingFormation = 'x_flare';
      pose.hoverLift = 0.58 * Math.sin(u * Math.PI * 0.5);
      pose.wingFlare = clamp(u * 1.15, 0, 1);
      pose.wingSpread = 0.90 + u * 0.45;
      pose.wingFanRpm = 1.6 + u * 3.0;
      pose.fanSpeed = 2.0 + u * 4.5;
      pose.halberdPlunge = u > 0.78 ? (u - 0.78) / 0.22 : 0;
      pose.halberdGlow = 1.2 + u * 2.1;
      pose.halberdColor = state.overclockFlipped ? 0xff6b1a : 0x4cff1a;
      pose.coreCharge = 0.4 + u * 1.0;
      pose.overheat = 0.35 + u * 0.95 + (state.overclockFlipped ? 0.2 : 0);
      pose.heatGlow = pose.overheat;
      pose.steamVent = 0;
      pose.tjMaxCelsius = Math.round(74 + u * 31 + (state.overclockFlipped ? 5 : 0));
      if (typeof ctx.setBossHoverY === 'function') {
        ctx.setBossHoverY(DEFAULT_HOVER_Y + pose.hoverLift);
      }
    } else if (state.stage === 'ACTIVE') {
      const u = clamp(relT / THERMAL_SCHEDULE.ACTIVE_SEC, 0, 1);
      pose.wingFormation = relT < 0.32 ? 'x_flare' : 'hex_halo';
      pose.hoverLift = relT < 0.22 ? -0.32 : 0.36 + 0.10 * Math.sin(relT * 6.0);
      pose.wingFlare = 0.92;
      pose.wingSpread = 1.25 - u * 0.2;
      pose.wingFanRpm = 4.6 - u * 1.5;
      pose.fanSpeed = 6.8 - u * 2.2;
      pose.halberdPlunge = relT < 0.30 ? 1.0 - relT / 0.30 : 0;
      pose.halberdGlow = state.activeEruptingWave >= 0 ? 3.2 : 1.9;
      pose.halberdColor = 0xff6b1a;
      pose.coreCharge = 1.25;
      pose.overheat = state.activeEruptingWave >= 0 ? 1.45 : 1.05;
      pose.heatGlow = pose.overheat;
      pose.steamVent = u > 0.82 ? (u - 0.82) / 0.18 : 0;
      pose.tjMaxCelsius = state.activeEruptingWave >= 0 ? 110 : 102;
      if (typeof ctx.setBossHoverY === 'function') {
        ctx.setBossHoverY(Math.max(0.26, DEFAULT_HOVER_Y + pose.hoverLift));
      }
    } else {
      const recElapsed = Math.max(0, relT - THERMAL_SCHEDULE.ACTIVE_SEC);
      const u = clamp(recElapsed / THERMAL_SCHEDULE.RECOVERY_SEC, 0, 1);
      pose.wingFormation = 'shield';
      pose.hoverLift = 0.12 * (1 - u);
      pose.wingFlare = 1.0 - u * 0.45;
      pose.wingSpread = 1.15 - u * 0.35;
      pose.wingFanRpm = 0.45 + u * 0.55;
      pose.fanSpeed = 0.8 + u * 1.0;
      pose.halberdPlunge = 0;
      pose.halberdGlow = 0.8 * (1 - u);
      pose.coreCharge = 0.4 * (1 - u);
      pose.overheat = Math.max(0, 0.85 * (1 - u));
      pose.heatGlow = pose.overheat;
      pose.steamVent = Math.sin(clamp(u * 1.15, 0, 1) * Math.PI);
      pose.tjMaxCelsius = Math.round(108 - u * 38);
      if (typeof ctx.setBossHoverY === 'function') {
        ctx.setBossHoverY(DEFAULT_HOVER_Y + pose.hoverLift);
      }
    }

    if (typeof ctx.setPoseHint === 'function') {
      ctx.setPoseHint(pose);
    }
  },

  onRecovery(ctx) {
    const state = getOrInitState(ctx);
    state.stage = 'RECOVERY';
    state.animPose.steamVent = 1.0;
    state.animPose.wingFormation = 'shield';

    if (typeof ctx.setPoseHint === 'function') {
      ctx.setPoseHint(state.animPose);
    }
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx('p2_thermal_vent', {
        pos: ctx.boss ? { x: ctx.boss.x, y: 1.6, z: ctx.boss.z } : { x: 0, y: 1.6, z: 0 },
        volume: 0.84,
      });
    }
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('p2_thermal_vent_steam', {
        attackId: ATTACK_ID,
        x: ctx.boss ? ctx.boss.x : state.plungeX,
        y: ctx.boss ? (ctx.boss.y || DEFAULT_HOVER_Y) + 1.2 : 1.8,
        z: ctx.boss ? ctx.boss.z : state.plungeZ,
        duration: THERMAL_SCHEDULE.RECOVERY_SEC,
      });
    }
  },

  /**
   * Persistent background cooling tick: smoothly fades charred floor embers & any
   * emergency cryo-flush even if Mercer exits recovery or chains another Phase 2 attack!
   */
  onPersistentTick(ctx, dt = 1 / 60) {
    const st = _latestPersistentState;
    if (!st || !st.initialized) return;
    // Skip if currently being stepped directly by active onTick
    if (ctx.boss?.activeAttack?.attackId === ATTACK_ID) return;

    const safeDt = Math.min(Math.max(dt || 1 / 60, 0.001), 0.05);
    if (st.cancelled) {
      if (st.cancelCryoFlushTimer > 0) {
        st.cancelCryoFlushTimer = Math.max(0, st.cancelCryoFlushTimer - safeDt);
        updateCellHeatField(st, 0);
      }
      return;
    }

    st.elapsed += safeDt;
    const relT = st.elapsed - st.plungeTime;
    const wave3CoolEnd = THERMAL_SCHEDULE.WAVES[2].coolEnd;
    if (relT <= wave3CoolEnd + 0.1) {
      updateCellHeatField(st, relT);
    } else if (st.persistentFadeTimer < THERMAL_SCHEDULE.PERSISTENT_COOL_DURATION) {
      st.persistentFadeTimer += safeDt;
      const decay = Math.max(0, 1 - safeDt * 3.5);
      for (let i = 0; i < CELL_COUNT; i++) {
        st.cellHeat[i] *= decay;
        if (Math.abs(st.cellHeat[i]) < 0.008) {
          st.cellHeat[i] = 0;
          st.cellCode[i] = CELL_STATE.IDLE;
        }
      }
    }
  },

  /**
   * Windup Feint Cancel: flickers the initial emerald silicon circuit pulse off cleanly
   * to bait panic-rollers & WorkLink VOD learners!
   */
  onFeint(ctx) {
    const state = getOrInitState(ctx);
    state.cancelled = true;
    state.cancelCryoFlushTimer = 0.22;
    state.plungeBeamAlpha = 0;
    if (typeof ctx.setBossHoverY === 'function') {
      ctx.setBossHoverY(DEFAULT_HOVER_Y);
    }
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('p2_thermal_feint_flicker', {
        attackId: ATTACK_ID,
        x: state.plungeX,
        z: state.plungeZ,
      });
    }
  },

  /**
   * Fair Soulslike Counterplay: breaking Mercer's poise during windup/waves triggers
   * an EMERGENCY CRYO FLUSH that extinguishes un-erupted thermal waves into harmless blue mist!
   */
  onStaggerCancel(ctx) {
    const state = getOrInitState(ctx);
    state.cancelled = true;
    state.cancelCryoFlushTimer = 0.55;
    state.plungeBeamAlpha = 0;
    state.activeEruptingWave = -1;
    if (typeof ctx.setBossHoverY === 'function') {
      ctx.setBossHoverY(DEFAULT_HOVER_Y);
    }
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx('p2_thermal_vent', {
        pos: { x: state.plungeX, y: 1.0, z: state.plungeZ },
        volume: 0.95,
        pitch: 1.18,
      });
    }
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('p2_thermal_emergency_flush', {
        attackId: ATTACK_ID,
        x: state.plungeX,
        z: state.plungeZ,
        label: 'EMERGENCY CRYO FLUSH — THERMAL SHUTDOWN!',
      });
    }
  },

  onHit(ctx, hitResult) {
    const state = getOrInitState(ctx);
    const target = ctx.target;
    state.throttledHits++;

    // Signature Unexpected Twist: THERMAL THROTTLING DEBUFF + ESPRESSO BOIL-OVER!
    if (typeof ctx.applyTargetDebuff === 'function') {
      ctx.applyTargetDebuff('thermal_throttle', THERMAL_SCHEDULE.THERMAL_THROTTLE_DURATION, 0.6);
    }
    let boiledFlask = false;
    if (typeof ctx.shatterTargetFlask === 'function' && (target?.isHealing || target?.actionState === 'HEALING')) {
      boiledFlask = Boolean(ctx.shatterTargetFlask(2.2));
    }

    if (target) {
      if (typeof target.stamina === 'number') {
        target.stamina = Math.max(0, target.stamina - THERMAL_SCHEDULE.THERMAL_THROTTLE_STAMINA_BURN);
      }
      if (typeof target.staminaRegenDelay === 'number') {
        target.staminaRegenDelay = Math.max(
          target.staminaRegenDelay,
          THERMAL_SCHEDULE.THERMAL_THROTTLE_REGEN_STALL
        );
      }
      if (!target.aiMemory) target.aiMemory = {};
      target.aiMemory.thermalThrottledUntil = (ctx.elapsed || 0) + THERMAL_SCHEDULE.THERMAL_THROTTLE_DURATION;
      target.aiMemory.thermalThrottleStacks = (target.aiMemory.thermalThrottleStacks || 0) + 1;
    }

    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('p2_thermal_throttled_hit', {
        attackId: ATTACK_ID,
        x: target ? target.x : 0,
        y: 1.0,
        z: target ? target.z : 0,
        isRollCatch: Boolean(hitResult?.isRollCatch),
        boiledFlask,
        label: boiledFlask
          ? 'ESPRESSO BOILED OVER — THERMAL THROTTLED!'
          : 'THERMAL THROTTLED — STAMINA REGEN -40%',
      });
    }
  },

  // -------------------------------------------------------------------------
  // OPTIONAL BROWSER-ONLY AAA 3D VISUALS (Receives THREE — NEVER imports it!)
  // -------------------------------------------------------------------------
  createVisuals(THREE, ctx) {
    return createThermalFloorVisuals(THREE, ctx);
  },

  updateVisuals(THREE, visuals, stateOrCtx, dt) {
    if (visuals && typeof visuals.update === 'function') {
      visuals.update(stateOrCtx, dt);
    }
  },

  disposeVisuals(visuals) {
    if (visuals && typeof visuals.dispose === 'function') {
      visuals.dispose();
    }
  },
};

// ===========================================================================
// AAA CUSTOM GLSL + INSTANCED THREE.JS VISUALS (5 DRAW CALLS, ZERO GC!)
// Headless-safe factory: receives THREE as argument; zero top-level Three deps!
// ===========================================================================

const DIE_LATTICE_VERT = /* glsl */ `
attribute float aHeat;
attribute float aGlow;
attribute float aPhase;

varying float vGlow;
varying vec2 vLocalPos;
varying vec2 vBary;
varying vec3 vWorldPos;
varying float vHeat;
varying float vPhase;

void main() {
  vLocalPos = position.xz;
  vBary = uv;
  vHeat = aHeat;
  vGlow = aGlow;
  vPhase = aPhase;

  // Subtle physical thermal heave when erupting so tiles feel violently energized!
  vec3 pos = position;
  float eruptLift = max(0.0, aGlow - 0.45) * 0.1;
  pos.y += eruptLift;

  vec4 worldPosition = instanceMatrix * vec4(pos, 1.0);
  vWorldPos = worldPosition.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

const DIE_LATTICE_FRAG = /* glsl */ `
uniform float uTime;
uniform vec2 uPlungeOrigin;
uniform float uScanRadius;
uniform float uGlobalAlpha;

varying vec2 vLocalPos;
varying vec2 vBary;
varying vec3 vWorldPos;
varying float vHeat;
varying float vGlow;
varying float vPhase;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// Silicon lithography circuit trace grid in world XZ
float siliconTraces(vec2 wp, float t) {
  vec2 g = wp * 2.2;
  vec2 cell = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash21(cell);
  float lx = smoothstep(0.06, 0.015, abs(f.x));
  float lz = smoothstep(0.06, 0.015, abs(f.y));
  float diag = smoothstep(0.055, 0.015, abs((f.x - f.y) * 0.7071));
  float trace = h < 0.35 ? max(lx, lz) : (h < 0.72 ? diag : lx);
  float pad = smoothstep(0.14, 0.07, length(f)) * step(0.68, h);
  float pulse = 0.78 + 0.22 * sin(t * 4.0 + h * 24.0 + wp.x * 0.8 - wp.y * 0.6);
  return (trace * 0.55 + pad * 1.1) * pulse;
}

void main() {
  if (uGlobalAlpha <= 0.002) discard;

  // Barycentric coords encoded in uv.x, uv.y, and (1 - uv.x - uv.y)
  float b0 = vBary.x;
  float b1 = vBary.y;
  float b2 = max(0.0, 1.0 - b0 - b1);
  float edgeDist = min(b0, min(b1, b2)); // 0 at edge, 0.333 at centroid

  // Crisp glowing triangular perimeter frame + double lithography micro-bevel
  float outerRim = smoothstep(0.054, 0.008, edgeDist);
  float innerBevel = smoothstep(0.098, 0.074, edgeDist) * smoothstep(0.050, 0.074, edgeDist);
  float centerNorm = clamp(edgeDist * 3.0, 0.0, 1.0); // 0 at edge -> 1 at center

  // Radial emerald circuit scanline ripple expanding from plunge point
  float distFromPlunge = length(vWorldPos.xz - uPlungeOrigin);
  float scanBand = exp(-pow((distFromPlunge - uScanRadius) * 0.85, 2.0)) * clamp(uScanRadius / 2.5, 0.0, 1.0);
  float traces = siliconTraces(vWorldPos.xz, uTime);

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  if (vHeat < -0.02) {
    // === CRYO-SAPPHIRE COOLANT SAFE OASIS / CONDUIT (pops fiercely against P2 emerald!) ===
    float cryo = clamp(-vHeat, 0.0, 1.0);
    float frostNoise = noise2(vWorldPos.xz * 3.5 + vec2(uTime * 0.35, -uTime * 0.25));
    float hexRing = smoothstep(0.036, 0.0, abs(centerNorm - (0.55 + 0.12 * sin(uTime * 3.4 + vPhase * 6.28))));
    vec3 cryoObsidian = vec3(0.015, 0.09, 0.20);
    vec3 cryoSapphire = vec3(0.04, 0.42, 0.85);
    vec3 cryoIceRim = vec3(0.35, 1.35, 2.05); // crisp HDR electric-ice rim!

    col = mix(cryoObsidian, cryoSapphire, 0.40 + frostNoise * 0.45);
    col += cryoIceRim * (outerRim * 1.15 + hexRing * 0.65 + traces * 0.28);
    alpha = cryo * clamp(0.68 + outerRim * 0.28 + hexRing * 0.16, 0.0, 0.94);
  } else if (vHeat > 0.004) {
    // === HOT SILICON DIE CELL: HIGH-CONTRAST MOLTEN MAGMA AGAINST EMERALD PENTHOUSE! ===
    float n = noise2(vWorldPos.xz * 2.8 - vec2(0.0, uTime * 1.4));

    // STAGE 1: PRE-HEAT TELEGRAPH — Dark Scorched Core + Blazing Amber -> Molten Crimson Fill!
    float u = clamp(vHeat / 0.75, 0.0, 1.0);
    float fillEdge = 1.0 - u;
    float insideFill = smoothstep(fillEdge - 0.08, fillEdge + 0.05, 1.0 - centerNorm);
    float sweepFront = exp(-pow((centerNorm - fillEdge) * 9.0, 2.0));

    vec3 charBase = vec3(0.14, 0.03, 0.01);
    vec3 cAmber = vec3(1.45, 0.52, 0.04);
    vec3 cCrimson = vec3(1.75, 0.14, 0.03);
    vec3 hotTone = mix(cAmber, cCrimson, smoothstep(0.25, 0.95, u));

    col = mix(charBase, hotTone, insideFill * 0.78 + traces * 0.35);
    col += mix(cAmber, vec3(1.7, 0.95, 0.24), u) * (outerRim * 1.05 + sweepFront * 0.8 + innerBevel * 0.45);
    col *= (0.92 + 0.16 * n);
    alpha = clamp(0.58 + u * 0.34 + outerRim * 0.24, 0.0, 0.94) * smoothstep(0.0, 0.09, vHeat);

    // STAGES 2 + 3: lock-in and eruption, driven by vGlow (0 .. 0.45 lock-in, .. 1 eruption), so every
    // change of look swells and fades instead of switching. Rich lava contrast, never flat white.
    float g = clamp(vGlow, 0.0, 1.0);
    vec3 deepLava = vec3(0.72, 0.07, 0.01);
    vec3 plasmaOrange = vec3(1.45, 0.38, 0.04);
    vec3 goldCore = vec3(1.70, 1.02, 0.24);
    vec3 lava = mix(deepLava, plasmaOrange, clamp(g * 0.95 + n * 0.30, 0.0, 1.0));
    lava = mix(lava, goldCore, smoothstep(0.14, 0.88, centerNorm) * g * 0.62 + outerRim * 0.48);
    lava += vec3(1.35, 0.32, 0.04) * traces * 0.45;
    // Preserve dark geometric micro-bevel seam for crisp silicon-die silhouette!
    lava *= (1.0 - innerBevel * 0.38);
    float hotMix = smoothstep(0.0, 0.42, g);
    col = mix(col, lava, hotMix);
    alpha = mix(alpha, 0.84 + 0.12 * g, hotMix);
  }

  // Layer the expanding emerald-gold plunge scanline wave across dormant & active cells
  if (scanBand > 0.04) {
    vec3 scanCol = vec3(1.65, 0.92, 0.22) * (outerRim * 1.25 + traces * 0.75 + 0.22);
    col += scanCol * scanBand * 0.90;
    alpha = max(alpha, scanBand * (0.35 + outerRim * 0.55));
  }

  alpha *= uGlobalAlpha;
  if (alpha <= 0.008) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

const GEYSER_VERT = /* glsl */ `
attribute float aIntensity;
attribute float aSeed;

varying vec2 vUv;
varying float vIntensity;
varying float vSeed;
varying vec3 vNormalV;
varying vec3 vViewPos;

void main() {
  vUv = uv;
  vIntensity = aIntensity;
  vSeed = aSeed;
  vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vViewPos = -mvPos.xyz;
  vNormalV = normalize(normalMatrix * mat3(instanceMatrix) * normal);
  gl_Position = projectionMatrix * mvPos;
}
`;

const GEYSER_FRAG = /* glsl */ `
uniform float uTime;

varying vec2 vUv;
varying float vIntensity;
varying float vSeed;
varying vec3 vNormalV;
varying vec3 vViewPos;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  if (vIntensity <= 0.01) discard;

  float h = vUv.y;
  float verticalMask = smoothstep(0.0, 0.14, h) * pow(max(0.0, 1.0 - h), 1.65);
  // Soft silhouette fade so columns look like wispy rising plasma jets, never solid cones!
  float ndotv = abs(dot(normalize(vNormalV), normalize(vViewPos)));
  float softEdge = smoothstep(0.08, 0.62, ndotv);

  // Rising molten plasma helix ribbons & circuit pulses
  float scrollY = h * 5.5 - uTime * 8.5 + vSeed * 11.0;
  float streak = sin(vUv.x * 18.8495 + sin(scrollY) * 1.9) * 0.5 + 0.5;
  float filament = pow(streak, 1.85);
  float circuitBars = smoothstep(0.86, 0.99, sin(h * 24.0 - uTime * 9.0 + vSeed * 9.0));
  float flicker = 0.93 + 0.07 * sin(uTime * 6.0 + vSeed * 40.0);

  vec3 goldBase = vec3(1.65, 0.95, 0.22);
  vec3 moltenCrimson = vec3(1.45, 0.22, 0.03);
  vec3 amberTip = vec3(1.10, 0.38, 0.05);

  vec3 col = mix(goldBase, moltenCrimson, smoothstep(0.06, 0.55, h));
  col = mix(col, amberTip, smoothstep(0.55, 0.96, h));
  col += vec3(1.85, 1.35, 0.55) * (circuitBars * 0.45 + filament * 0.45);
  col *= flicker * vIntensity;

  float alpha = verticalMask * softEdge * (0.14 + 0.42 * filament + circuitBars * 0.15) * clamp(vIntensity, 0.0, 1.0);
  if (alpha <= 0.01) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

const PARTICLE_VERT = /* glsl */ `
varying vec3 vNormalV;
varying vec3 vViewPos;
varying vec3 vColor;

void main() {
  #ifdef USE_INSTANCING_COLOR
    vColor = instanceColor;
  #else
    vColor = vec3(1.0);
  #endif
  vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vViewPos = -mvPos.xyz;
  vNormalV = normalize(normalMatrix * mat3(instanceMatrix) * normal);
  gl_Position = projectionMatrix * mvPos;
}
`;

const PARTICLE_FRAG = /* glsl */ `
varying vec3 vNormalV;
varying vec3 vViewPos;
varying vec3 vColor;

void main() {
  float ndotv = abs(dot(normalize(vNormalV), normalize(vViewPos)));
  // Soft volumetric glow falloff so steam puffs & sparks NEVER look like sharp polygons!
  float puff = pow(clamp(ndotv, 0.0, 1.0), 1.85);
  float alpha = puff * 0.52;
  if (alpha <= 0.01) discard;
  gl_FragColor = vec4(vColor * (0.75 + 0.55 * puff), alpha);
}
`;

const PLUNGE_RING_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const PLUNGE_RING_FRAG = /* glsl */ `
uniform float uTime;
uniform float uProgress;
uniform float uAlpha;
uniform float uOverclock;

varying vec2 vUv;

void main() {
  if (uAlpha <= 0.005) discard;
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;

  float ang = atan(p.y, p.x);
  float spokes = smoothstep(0.65, 1.0, abs(cos(ang * 3.0 + uTime * 2.5)));
  float outerRing = exp(-pow((r - 0.90) * 14.0, 2.0));
  float innerPulse = exp(-pow((r - fract(uProgress * 1.6)) * 10.0, 2.0));
  float coreGlow = smoothstep(0.45, 0.0, r);

  vec3 emerald = vec3(0.22, 1.68, 0.74);
  vec3 amber = vec3(1.90, 0.72, 0.14);
  vec3 gold = vec3(2.3, 1.90, 0.95);
  vec3 tint = mix(emerald, amber, uOverclock);

  vec3 col = tint * (outerRing * 1.55 + innerPulse * 0.92 + spokes * 0.38 * (1.0 - r));
  col += gold * coreGlow * 0.85;
  float alpha = clamp((outerRing * 0.85 + innerPulse * 0.55 + coreGlow * 0.5) * uAlpha, 0.0, 0.95);
  gl_FragColor = vec4(col, alpha);
}
`;

const OASIS_BEACON_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const OASIS_BEACON_FRAG = /* glsl */ `
uniform float uTime;
uniform float uAlpha;
uniform float uKind; // 0 = Flank Cryo Oasis, 1 = Inner Risk Oasis (mint-emerald edge)

varying vec2 vUv;

void main() {
  if (uAlpha <= 0.01) discard;
  float h = vUv.y;
  float baseRim = exp(-pow(h * 6.5, 2.0));
  float scan = smoothstep(0.75, 1.0, sin(h * 18.0 - uTime * 6.0));
  float fade = pow(max(0.0, 1.0 - h), 1.45);
  vec3 cryo = vec3(0.18, 1.35, 1.65);
  vec3 mint = vec3(0.22, 1.55, 0.95);
  vec3 col = mix(cryo, mint, uKind * 0.55 + scan * 0.25);
  float alpha = (baseRim * 0.85 + fade * 0.34 + scan * fade * 0.28) * uAlpha;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.9));
}
`;

function buildEquilateralTriangleGeometry(THREE, sideLength) {
  const s = sideLength;
  const h = s * Math.sqrt(3) * 0.5;
  const zApex = -(2 * h) / 3;
  const zBase = h / 3;
  const half = s * 0.5;

  const positions = new Float32Array([
    0, 0, zApex,
    -half, 0, zBase,
    half, 0, zBase,
  ]);
  const normals = new Float32Array([
    0, 1, 0,
    0, 1, 0,
    0, 1, 0,
  ]);
  const uvs = new Float32Array([
    1, 0,
    0, 1,
    0, 0,
  ]);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.computeBoundingSphere();
  return geom;
}

// Per-scene WeakMap guard so double-calls from registry + VFXManager never double-mount draw calls!
const _visualsByScene = new WeakMap();

/**
 * Creates the 5-draw-call AAA Three.js visual ensemble for Thermal Throttling Floor.
 * Strictly zero top-level Three.js imports — caller passes THREE at runtime in browser!
 */
export function createThermalFloorVisuals(THREE, ctx = {}) {
  if (ctx?.scene && _visualsByScene.has(ctx.scene)) {
    return _visualsByScene.get(ctx.scene);
  }
  const group = new THREE.Group();
  group.name = 'p2-thermal-floor-visuals';
  group.visible = false;

  const yOverlay = ARENA_CONSTANTS.Y_TELEGRAPH + 0.002; // 0.032m (strictly above inlay & scars!)

  // -------------------------------------------------------------------------
  // DRAW CALL 1: InstancedMesh Equilateral Silicon Die Lattice (~260 tiles)
  // -------------------------------------------------------------------------
  const triGeom = buildEquilateralTriangleGeometry(THREE, FLOOR_TRI_SIDE - 0.06);
  const heatAttr = new THREE.InstancedBufferAttribute(new Float32Array(CELL_COUNT), 1);
  heatAttr.setUsage(THREE.DynamicDrawUsage);
  const phaseArr = new Float32Array(CELL_COUNT);
  for (let i = 0; i < CELL_COUNT; i++) {
    phaseArr[i] = (i * 0.6180339887) % 1;
  }
  const phaseAttr = new THREE.InstancedBufferAttribute(phaseArr, 1);
  triGeom.setAttribute('aHeat', heatAttr);
  const glowAttr = new THREE.InstancedBufferAttribute(new Float32Array(CELL_COUNT), 1);
  glowAttr.setUsage(THREE.DynamicDrawUsage);
  triGeom.setAttribute('aGlow', glowAttr);
  // What is drawn follows the simulated heat within a few pictures and fades over many: nothing switches.
  const shownHeat = heatAttr.array;
  const shownGlow = glowAttr.array;
  triGeom.setAttribute('aPhase', phaseAttr);

  const latticeMat = new THREE.ShaderMaterial({
    vertexShader: DIE_LATTICE_VERT,
    fragmentShader: DIE_LATTICE_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uPlungeOrigin: { value: new THREE.Vector2(0, 0) },
      uScanRadius: { value: 0 },
      uGlobalAlpha: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const latticeMesh = new THREE.InstancedMesh(triGeom, latticeMat, CELL_COUNT);
  latticeMesh.frustumCulled = false;
  latticeMesh.renderOrder = 4;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < CELL_COUNT; i++) {
    const c = FLOOR_CELLS[i];
    dummy.position.set(c.cx, yOverlay, c.cz);
    dummy.rotation.set(0, c.pointsNorth ? 0 : Math.PI, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    latticeMesh.setMatrixAt(i, dummy.matrix);
  }
  latticeMesh.instanceMatrix.needsUpdate = true;
  group.add(latticeMesh);

  // -------------------------------------------------------------------------
  // DRAW CALL 2: InstancedMesh Triangular Plasma Geyser Columns (pool of 96)
  // -------------------------------------------------------------------------
  const MAX_GEYSERS = 96;
  const geyserGeom = new THREE.CylinderGeometry(0.42, 1.05, 1.0, 3, 1, true);
  geyserGeom.translate(0, 0.5, 0);
  const geyserIntensityArr = new Float32Array(MAX_GEYSERS);
  const geyserSeedArr = new Float32Array(MAX_GEYSERS);
  for (let i = 0; i < MAX_GEYSERS; i++) {
    geyserSeedArr[i] = (i * 0.37123) % 1;
  }
  const geyserIntensityAttr = new THREE.InstancedBufferAttribute(geyserIntensityArr, 1);
  geyserIntensityAttr.setUsage(THREE.DynamicDrawUsage);
  const geyserSeedAttr = new THREE.InstancedBufferAttribute(geyserSeedArr, 1);
  geyserGeom.setAttribute('aIntensity', geyserIntensityAttr);
  geyserGeom.setAttribute('aSeed', geyserSeedAttr);

  const geyserMat = new THREE.ShaderMaterial({
    vertexShader: GEYSER_VERT,
    fragmentShader: GEYSER_FRAG,
    uniforms: { uTime: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const geyserMesh = new THREE.InstancedMesh(geyserGeom, geyserMat, MAX_GEYSERS);
  geyserMesh.frustumCulled = false;
  geyserMesh.renderOrder = 6;
  group.add(geyserMesh);

  // -------------------------------------------------------------------------
  // DRAW CALL 3: InstancedMesh Volumetric Sparks, Cryo-Mist & Recovery Steam (160)
  // -------------------------------------------------------------------------
  const MAX_PARTICLES = 160;
  const sparkGeom = new THREE.IcosahedronGeometry(0.16, 1);
  const sparkMat = new THREE.ShaderMaterial({
    vertexShader: PARTICLE_VERT,
    fragmentShader: PARTICLE_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparkMesh = new THREE.InstancedMesh(sparkGeom, sparkMat, MAX_PARTICLES);
  sparkMesh.frustumCulled = false;
  sparkMesh.renderOrder = 7;

  const pActive = new Uint8Array(MAX_PARTICLES);
  const pLife = new Float32Array(MAX_PARTICLES);
  const pMaxLife = new Float32Array(MAX_PARTICLES);
  const pPos = new Float32Array(MAX_PARTICLES * 3);
  const pVel = new Float32Array(MAX_PARTICLES * 3);
  const pScale = new Float32Array(MAX_PARTICLES);
  const pKind = new Uint8Array(MAX_PARTICLES); // 0=ember, 1=cryo-mist, 2=wing-steam
  let pCursor = 0;

  const colEmber = new THREE.Color(1.65, 0.52, 0.08);
  const colCryo = new THREE.Color(0.22, 1.15, 1.55);
  const colSteam = new THREE.Color(0.55, 0.88, 1.05);
  const tmpColor = new THREE.Color();
  const tmpVentPos = new THREE.Vector3();

  dummy.scale.set(0, 0, 0);
  dummy.updateMatrix();
  for (let i = 0; i < MAX_GEYSERS; i++) geyserMesh.setMatrixAt(i, dummy.matrix);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    sparkMesh.setMatrixAt(i, dummy.matrix);
    sparkMesh.setColorAt(i, colEmber);
  }
  geyserMesh.instanceMatrix.needsUpdate = true;
  sparkMesh.instanceMatrix.needsUpdate = true;
  if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
  group.add(sparkMesh);

  // -------------------------------------------------------------------------
  // DRAW CALL 4: Central Heat-Bus Injection Ring & Vertical Conduit Lance
  // -------------------------------------------------------------------------
  const ringGeom = new THREE.PlaneGeometry(
    THERMAL_SCHEDULE.PLUNGE_RADIUS * 2.25,
    THERMAL_SCHEDULE.PLUNGE_RADIUS * 2.25
  );
  ringGeom.rotateX(-Math.PI * 0.5);
  const ringMat = new THREE.ShaderMaterial({
    vertexShader: PLUNGE_RING_VERT,
    fragmentShader: PLUNGE_RING_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uAlpha: { value: 0 },
      uOverclock: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const plungeRing = new THREE.Mesh(ringGeom, ringMat);
  plungeRing.position.y = yOverlay + 0.008;
  plungeRing.renderOrder = 5;
  group.add(plungeRing);

  const lanceGeom = new THREE.CylinderGeometry(0.10, 0.34, 3.8, 6, 1, true);
  lanceGeom.translate(0, 1.9, 0);
  const lanceMat = new THREE.MeshBasicMaterial({
    color: 0x66ffaa,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const plungeLance = new THREE.Mesh(lanceGeom, lanceMat);
  plungeLance.renderOrder = 6;
  group.add(plungeLance);

  // -------------------------------------------------------------------------
  // DRAW CALL 5: Elevated Cryo Coolant Oasis Prism Beacons (Inner + Flank!)
  // Ensures 0.1s safe-zone readability even from low behind-boss camera angles!
  // -------------------------------------------------------------------------
  const oasisBeaconGeom = new THREE.CylinderGeometry(
    THERMAL_SCHEDULE.WAVES[2].oasisRadius * 0.92,
    THERMAL_SCHEDULE.WAVES[2].oasisRadius * 0.96,
    1.15,
    6,
    1,
    true
  );
  oasisBeaconGeom.translate(0, 0.575, 0);

  const innerOasisMat = new THREE.ShaderMaterial({
    vertexShader: OASIS_BEACON_VERT,
    fragmentShader: OASIS_BEACON_FRAG,
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 }, uKind: { value: 1.0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const flankOasisMat = new THREE.ShaderMaterial({
    vertexShader: OASIS_BEACON_VERT,
    fragmentShader: OASIS_BEACON_FRAG,
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 }, uKind: { value: 0.0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const innerOasisBeacon = new THREE.Mesh(oasisBeaconGeom, innerOasisMat);
  innerOasisBeacon.visible = false;
  innerOasisBeacon.renderOrder = 6;
  group.add(innerOasisBeacon);

  const flankOasisBeacon = new THREE.Mesh(oasisBeaconGeom, flankOasisMat);
  flankOasisBeacon.visible = false;
  flankOasisBeacon.renderOrder = 6;
  group.add(flankOasisBeacon);

  if (ctx.scene && typeof ctx.scene.add === 'function') {
    ctx.scene.add(group);
  }

  let vSeed = 0x47a91;
  function vRand() {
    vSeed = (vSeed * 1664525 + 1013904223) >>> 0;
    return vSeed / 4294967296;
  }

  function spawnParticle(x, y, z, vx, vy, vz, life, scale, kind) {
    const i = pCursor;
    pCursor = (pCursor + 1) % MAX_PARTICLES;
    pActive[i] = 1;
    pLife[i] = life;
    pMaxLife[i] = life;
    pPos[i * 3] = x;
    pPos[i * 3 + 1] = y;
    pPos[i * 3 + 2] = z;
    pVel[i * 3] = vx;
    pVel[i * 3 + 1] = vy;
    pVel[i * 3 + 2] = vz;
    pScale[i] = scale;
    pKind[i] = kind;
  }

  let clockTime = 0;
  let globalFade = 0;
  let idleFor = 0;
  let lastBeat = 0;

  const controller = {
    group,
    latticeMesh,
    geyserMesh,
    sparkMesh,
    plungeRing,
    plungeLance,
    innerOasisBeacon,
    flankOasisBeacon,

    /**
     * Updates all 5 draw calls in-place from pure-sim ThermalState (zero per-frame GC!).
     * Supports BOTH `(stateOrBoss, dt)` AND `(dt, stateOrBoss)` calling conventions!
     * Also drives @22 Silicon Seraph reactive wing/overheat/exhaust hooks if bossModel is supplied!
     */
    update(arg1, arg2 = 1 / 60) {
      let stateOrBoss = arg1;
      let dt = arg2;
      if (typeof arg1 === 'number') {
        dt = arg1;
        stateOrBoss = arg2;
      }
      const safeDt = Math.min(Math.max(Number(dt) || 1 / 60, 0.001), 0.05);
      clockTime += safeDt;

      const st =
        stateOrBoss?._thermalState ||
        stateOrBoss?.thermalState ||
        stateOrBoss?.activeAttack?.custom?.thermalState ||
        stateOrBoss?.boss?.activeAttack?.custom?.thermalState ||
        (stateOrBoss?.cellHeat ? stateOrBoss : _latestPersistentState);

      const isActiveCast = Boolean(
        st &&
        st.initialized &&
        (stateOrBoss?.activeAttack?.attackId === ATTACK_ID ||
          stateOrBoss?.boss?.activeAttack?.attackId === ATTACK_ID ||
          stateOrBoss?.cellHeat)
      );

      // Broken off (a stagger), nobody counts the floor's heat down any more: it kept glowing until the next cast.
      // When its clock stands still, what is drawn fades by itself.
      const beat = st ? st.elapsed * 1000 + (st.cancelCryoFlushTimer || 0) : 0;
      idleFor = isActiveCast || beat !== lastBeat ? 0 : idleFor + safeDt;
      lastBeat = beat;
      const frozen = idleFor > 0.2;

      // Check if persistent embers are still glowing even after Mercer chained away
      let hasGlowingCells = false;
      if (st && st.cellHeat) {
        for (let i = 0; i < CELL_COUNT; i += 4) {
          if ((!frozen && Math.abs(st.cellHeat[i]) > 0.015) || Math.abs(shownHeat[i]) > 0.02) {
            hasGlowingCells = true;
            break;
          }
        }
      }

      if (isActiveCast || hasGlowingCells) {
        globalFade = Math.min(1, globalFade + safeDt * 7.5);
      } else {
        globalFade = Math.max(0, globalFade - safeDt * 2.8);
      }

      if (globalFade <= 0.003) {
        group.visible = false;
        innerOasisBeacon.visible = false;
        flankOasisBeacon.visible = false;
        return;
      }
      group.visible = true;

      // Optional live reactive hookup to @22's 6-Wing Silicon Seraph 3D model!
      const bossModel = ctx.bossModel || stateOrBoss?.bossModel || ctx.seraphModel || null;
      if (isActiveCast && st?.animPose && bossModel) {
        const pose = st.animPose;
        if (typeof bossModel.setWingFormation === 'function') bossModel.setWingFormation(pose.wingFormation, 0.65);
        if (typeof bossModel.setWingSpread === 'function') bossModel.setWingSpread(pose.wingSpread);
        if (typeof bossModel.setFanSpeed === 'function') bossModel.setFanSpeed(pose.fanSpeed);
        if (typeof bossModel.setHalberdGlow === 'function') bossModel.setHalberdGlow(pose.halberdGlow, pose.halberdColor);
        if (typeof bossModel.setOverheat === 'function') bossModel.setOverheat(pose.overheat);
        if (typeof bossModel.setCoreCharge === 'function') bossModel.setCoreCharge(pose.coreCharge);
      }

      // 1. Sync per-triangle heat buffer into GPU attribute
      latticeMat.uniforms.uTime.value = clockTime;
      latticeMat.uniforms.uGlobalAlpha.value = globalFade;

      if (st && st.cellHeat) {
        latticeMat.uniforms.uPlungeOrigin.value.set(st.plungeX, st.plungeZ);
        latticeMat.uniforms.uScanRadius.value = st.scanRadius;
        const src = st.cellHeat;
        const code = st.cellCode;
        const rise = 1 - Math.exp(-safeDt * 20);
        const fall = 1 - Math.exp(-safeDt * 7.5);
        for (let i = 0; i < CELL_COUNT; i++) {
          const h = frozen ? 0 : src[i];
          let heatTo = h > 0.75 ? 0.75 : h;
          // Emergency flush: only the cells that were lit cool down blue, not the whole floor at once
          if (st.cancelled && h < 0) heatTo = Math.abs(shownHeat[i]) > 0.03 ? h * 0.7 : 0;
          const glowTo = frozen
            ? 0
            : code[i] === CELL_STATE.LOCK_FLASH
              ? 0.45 * clamp((h - 0.76) / 0.22, 0, 1)
              : code[i] === CELL_STATE.ERUPTING
                ? 0.45 + 0.55 * clamp((h - 1.05) / 0.95, 0, 1)
                : 0;
          const hv = shownHeat[i];
          const gv = shownGlow[i];
          const heatNext = hv + (heatTo - hv) * (Math.abs(heatTo) > Math.abs(hv) ? rise : fall);
          shownHeat[i] = heatTo === 0 && Math.abs(heatNext) < 0.003 ? 0 : heatNext;
          shownGlow[i] = gv + (glowTo - gv) * (glowTo > gv ? rise : fall);
        }
        heatAttr.needsUpdate = true;
        glowAttr.needsUpdate = true;
      }

      // 2. Sync Plunge Ring & Vertical Copper-Emerald Conduit Lance
      if (st) {
        plungeRing.position.set(st.plungeX, yOverlay + 0.008, st.plungeZ);
        ringMat.uniforms.uTime.value = clockTime;
        ringMat.uniforms.uProgress.value = st.elapsed;
        ringMat.uniforms.uAlpha.value = st.plungeBeamAlpha * globalFade;
        ringMat.uniforms.uOverclock.value = st.overclockFlipped ? 1.0 : 0.0;

        plungeLance.position.set(st.plungeX, yOverlay, st.plungeZ);
        const lanceScale = 0.65 + st.plungeBeamAlpha * 0.75;
        plungeLance.scale.set(lanceScale, 0.8 + st.plungeBeamAlpha * 0.5, lanceScale);
        lanceMat.opacity = st.plungeBeamAlpha * 0.78 * globalFade;
        lanceMat.color.setHex(st.overclockFlipped ? 0xff922b : 0x3cff8e);

        // 3. Elevated Wave-3 Cryo Coolant Oasis Holographic Prism Beacons
        const relT = st.elapsed - st.plungeTime;
        const w3 = THERMAL_SCHEDULE.WAVES[2];
        const showOases = !st.cancelled && st.waveTelegraphed[2] && relT >= w3.telegraphStart && relT <= w3.eruptEnd + 0.25;
        if (showOases) {
          const oasisAlpha =
            relT < w3.eruptEnd
              ? clamp((relT - w3.telegraphStart) / 0.22, 0, 1) * globalFade
              : clamp(1 - (relT - w3.eruptEnd) / 0.25, 0, 1) * globalFade;
          innerOasisBeacon.visible = oasisAlpha > 0.01;
          flankOasisBeacon.visible = oasisAlpha > 0.01;
          innerOasisBeacon.position.set(st.innerOasisX, yOverlay, st.innerOasisZ);
          flankOasisBeacon.position.set(st.flankOasisX, yOverlay, st.flankOasisZ);
          innerOasisBeacon.rotation.y = clockTime * 0.7;
          flankOasisBeacon.rotation.y = -clockTime * 0.7;
          innerOasisMat.uniforms.uTime.value = clockTime;
          innerOasisMat.uniforms.uAlpha.value = oasisAlpha;
          flankOasisMat.uniforms.uTime.value = clockTime;
          flankOasisMat.uniforms.uAlpha.value = oasisAlpha;
        } else {
          innerOasisBeacon.visible = false;
          flankOasisBeacon.visible = false;
        }
      }

      // 4. Populate Plasma Geyser Columns on erupting triangles
      geyserMat.uniforms.uTime.value = clockTime;
      let geyserIdx = 0;
      if (st && st.cellHeat) {
        const heat = st.cellHeat;
        let eruptCount = 0;
        for (let i = 0; i < CELL_COUNT; i++) {
          if (heat[i] > 1.02) eruptCount++;
        }
        const stride = eruptCount > MAX_GEYSERS ? eruptCount / MAX_GEYSERS : 1;
        let accum = 0;
        for (let i = 0; i < CELL_COUNT && geyserIdx < MAX_GEYSERS; i++) {
          const hVal = heat[i];
          if (hVal <= 1.02) continue;
          accum += 1;
          if (accum < stride * (geyserIdx + 1) - 0.001 && stride > 1) continue;

          const c = FLOOR_CELLS[i];
          const erupt = clamp(hVal - 1.0, 0, 1);
          const colHeight = 0.35 + erupt * 2.35;
          const colWidth = 0.76 + erupt * 0.28;
          dummy.position.set(c.cx, yOverlay, c.cz);
          dummy.rotation.set(0, (c.pointsNorth ? 0 : Math.PI) + clockTime * 0.9 + i * 0.17, 0);
          dummy.scale.set(colWidth, colHeight, colWidth);
          dummy.updateMatrix();
          geyserMesh.setMatrixAt(geyserIdx, dummy.matrix);
          geyserIntensityArr[geyserIdx] = erupt * globalFade;
          geyserIdx++;
        }
      }
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      for (let i = geyserIdx; i < MAX_GEYSERS; i++) {
        geyserMesh.setMatrixAt(i, dummy.matrix);
        geyserIntensityArr[i] = 0;
      }
      geyserMesh.instanceMatrix.needsUpdate = true;
      geyserIntensityAttr.needsUpdate = true;

      // 5. Emit & step rising thermal embers, cryo oasis mist, and recovery wing steam!
      if (st && st.cellHeat && (isActiveCast || hasGlowingCells)) {
        const heat = st.cellHeat;
        for (let s = 0; s < 8; s++) {
          const idx = Math.floor(vRand() * CELL_COUNT);
          const hVal = heat[idx];
          const c = FLOOR_CELLS[idx];
          if (hVal > 0.55) {
            spawnParticle(
              c.cx + (vRand() - 0.5) * 1.6,
              0.08,
              c.cz + (vRand() - 0.5) * 1.6,
              (vRand() - 0.5) * 1.2,
              2.6 + vRand() * (hVal > 1.0 ? 5.4 : 2.2),
              (vRand() - 0.5) * 1.2,
              0.45 + vRand() * 0.45,
              hVal > 1.0 ? 1.4 : 0.88,
              0
            );
          } else if (hVal < -0.35) {
            spawnParticle(
              c.cx + (vRand() - 0.5) * 1.5,
              0.12,
              c.cz + (vRand() - 0.5) * 1.5,
              (vRand() - 0.5) * 0.5,
              0.6 + vRand() * 0.9,
              (vRand() - 0.5) * 0.5,
              0.65 + vRand() * 0.45,
              1.15,
              1
            );
          }
        }

        // White cryo-steam jets directly from @22's 6 wing exhaust vents (or fallback radial ring)!
        if (isActiveCast && st.animPose && st.animPose.steamVent > 0.15) {
          const vents = bossModel?.anchors?.exhaustVents;
          if (Array.isArray(vents) && vents.length > 0) {
            for (let v = 0; v < Math.min(3, vents.length); v++) {
              const ventObj = vents[Math.floor(vRand() * vents.length)];
              if (ventObj && typeof ventObj.getWorldPosition === 'function') {
                ventObj.getWorldPosition(tmpVentPos);
                spawnParticle(
                  tmpVentPos.x,
                  tmpVentPos.y,
                  tmpVentPos.z,
                  (vRand() - 0.5) * 3.0,
                  1.5 + vRand() * 1.8,
                  (vRand() - 0.5) * 3.0,
                  0.44 + vRand() * 0.28,
                  1.95,
                  2
                );
              }
            }
          } else {
            const bossRef = stateOrBoss?.boss || stateOrBoss;
            const bx = typeof bossRef?.x === 'number' ? bossRef.x : st.plungeX;
            const bz = typeof bossRef?.z === 'number' ? bossRef.z : st.plungeZ;
            const by = (typeof bossRef?.y === 'number' ? bossRef.y : DEFAULT_HOVER_Y) + 1.45;
            for (let k = 0; k < 3; k++) {
              const ang = vRand() * Math.PI * 2;
              const spd = 2.2 + vRand() * 2.5;
              spawnParticle(
                bx + Math.cos(ang) * 0.9,
                by + (vRand() - 0.5) * 0.5,
                bz + Math.sin(ang) * 0.9,
                Math.cos(ang) * spd,
                1.4 + vRand() * 1.8,
                Math.sin(ang) * spd,
                0.42 + vRand() * 0.3,
                1.9,
                2
              );
            }
          }
        }
      }

      for (let i = 0; i < MAX_PARTICLES; i++) {
        if (!pActive[i]) continue;
        pLife[i] -= safeDt;
        if (pLife[i] <= 0) {
          pActive[i] = 0;
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          sparkMesh.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const i3 = i * 3;
        pPos[i3] += pVel[i3] * safeDt;
        pPos[i3 + 1] += pVel[i3 + 1] * safeDt;
        pPos[i3 + 2] += pVel[i3 + 2] * safeDt;
        pVel[i3] *= 0.96;
        pVel[i3 + 2] *= 0.96;

        const lifeRatio = clamp(pLife[i] / pMaxLife[i], 0, 1);
        const sc = pScale[i] * Math.sin(lifeRatio * Math.PI) * globalFade;
        dummy.position.set(pPos[i3], pPos[i3 + 1], pPos[i3 + 2]);
        dummy.rotation.set(clockTime * 3.0 + i, clockTime * 2.2 + i, 0);
        dummy.scale.set(sc, sc * (pKind[i] === 0 ? 1.85 : 1.0), sc);
        dummy.updateMatrix();
        sparkMesh.setMatrixAt(i, dummy.matrix);

        const kind = pKind[i];
        tmpColor.copy(kind === 0 ? colEmber : kind === 1 ? colCryo : colSteam);
        sparkMesh.setColorAt(i, tmpColor);
      }
      sparkMesh.instanceMatrix.needsUpdate = true;
      if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
    },

    dispose() {
      if (ctx?.scene && _visualsByScene.get(ctx.scene) === controller) {
        _visualsByScene.delete(ctx.scene);
      }
      if (group.parent) group.parent.remove(group);
      triGeom.dispose();
      latticeMat.dispose();
      geyserGeom.dispose();
      geyserMat.dispose();
      sparkGeom.dispose();
      sparkMat.dispose();
      ringGeom.dispose();
      ringMat.dispose();
      lanceGeom.dispose();
      lanceMat.dispose();
      oasisBeaconGeom.dispose();
      innerOasisMat.dispose();
      flankOasisMat.dispose();
    },
  };

  if (ctx?.scene) {
    _visualsByScene.set(ctx.scene, controller);
  }
  return controller;
}

export const ATTACK = attack;
export default attack;
