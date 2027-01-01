/**
 * Phase 2 Attack Registry — "Mercer, Overclocked Singularity" (6-Winged Silicon Seraph)
 * Owner: Session 38 (Lead: Dept 5 — Phase 2 Attacks, @attacks2)
 *
 * PURE NATIVE ES MODULE (.js) — ZERO top-level Three.js or DOM imports!
 * Runs identically in headless Node 24 balance sims (@96) and 1920x1080 WebGL2 browsers.
 *
 * Responsibilities:
 * 1. Canonical 6x2 Tap/Hold + Feint slot mapping (1:1 muscle-memory mirror of Phase 1 @25).
 * 2. Universal slot alias resolution (handles STRIKE_TAP, slot1_tap, LIGHT_TAP, light_tap, etc.).
 * 3. Fault-tolerant dynamic plugin loader for all 12 bespoke P2 attacks (@39–@50) with full
 *    built-in spec-compliant fallbacks so Phase 2 is playable at all times and 1 bug never crashes.
 * 4. Context polyfill wrapper (wrapAttackContext) guaranteeing all 6 Charter Sec 4 sim hooks
 *    (persistent hazards, live hold/steer, blink/hover, target forces, command grab/flask shatter,
 *    AI telegraph telemetry, prop impulses, pose & broadcast hints) work across every caller.
 * 5. Spec compliance & zero-trademark audit helper against notes/soulslike-combat-spec.md.
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
  normalizeSlotId,
} from '../../contracts/constants.js';
import {
  P2_COMBO_ROUTES,
  RESONANCE_TIERS,
  SINGULARITY_EVENTS,
  SingularityFlowController,
  createSingularityAuraVisuals,
} from './singularity-flow.js';

export {
  P2_COMBO_ROUTES,
  RESONANCE_TIERS,
  SINGULARITY_EVENTS,
  SingularityFlowController,
  createSingularityAuraVisuals,
};

const ARENA_WALL_R = Math.min(17.6, (WORLD?.ARENA_RADIUS ?? 18.0) - 0.4);
const DEFAULT_HOVER_Y = WORLD?.BOSS_P2_HOVER_Y ?? 0.6;

/**
 * Locked Unified 6x2 Canonical Slot Enum (aligned with @1, @3, @11, @13, @25, @38).
 */
export const P2_SLOTS = Object.freeze({
  STRIKE_TAP: ATTACK_SLOTS.STRIKE_TAP,
  STRIKE_HOLD: ATTACK_SLOTS.STRIKE_HOLD,
  SLAM_TAP: ATTACK_SLOTS.SLAM_TAP,
  SLAM_HOLD: ATTACK_SLOTS.SLAM_HOLD,
  KEYNOTE_TAP: ATTACK_SLOTS.KEYNOTE_TAP,
  KEYNOTE_HOLD: ATTACK_SLOTS.KEYNOTE_HOLD,
  DEPLOY_TAP: ATTACK_SLOTS.DEPLOY_TAP,
  DEPLOY_HOLD: ATTACK_SLOTS.DEPLOY_HOLD,
  EXEC_TAP: ATTACK_SLOTS.EXEC_TAP,
  EXEC_HOLD: ATTACK_SLOTS.EXEC_HOLD,
  OVERCLOCK_TAP: ATTACK_SLOTS.OVERCLOCK_TAP,
  OVERCLOCK_HOLD: ATTACK_SLOTS.OVERCLOCK_HOLD,
});

export const P2_SLOT_ORDER = Object.freeze([
  P2_SLOTS.STRIKE_TAP,
  P2_SLOTS.STRIKE_HOLD,
  P2_SLOTS.SLAM_TAP,
  P2_SLOTS.SLAM_HOLD,
  P2_SLOTS.KEYNOTE_TAP,
  P2_SLOTS.KEYNOTE_HOLD,
  P2_SLOTS.DEPLOY_TAP,
  P2_SLOTS.DEPLOY_HOLD,
  P2_SLOTS.EXEC_TAP,
  P2_SLOTS.EXEC_HOLD,
  P2_SLOTS.OVERCLOCK_TAP,
  P2_SLOTS.OVERCLOCK_HOLD,
]);

/**
 * Bidirectional slot alias resolver covering:
 * - Locked 6x2 enum (STRIKE_TAP .. OVERCLOCK_HOLD)
 * - Charter slot keys (slot1_tap .. slot6_hold, slot1:tap .. slot6:hold)
 * - Original src/contracts/constants.js ATTACK_SLOTS (LIGHT_TAP, RANGED_TAP, GRAB, ULTIMATE, etc.)
 * - Draft 5-button charter keys (light_tap, light_fwd, heavy_back, special_tap, etc.)
 */
export const SLOT_ALIAS_TO_CANONICAL = Object.freeze({
  // 1. STRIKE Tap -> P2-01 4x Frame-Gen Phantom Combo
  STRIKE_TAP: P2_SLOTS.STRIKE_TAP,
  strike_tap: P2_SLOTS.STRIKE_TAP,
  slot1_tap: P2_SLOTS.STRIKE_TAP,
  'slot1:tap': P2_SLOTS.STRIKE_TAP,
  LIGHT_TAP: P2_SLOTS.STRIKE_TAP,
  light_tap: P2_SLOTS.STRIKE_TAP,

  // 2. STRIKE Hold -> P2-03 Six-Wing Cooling Maelstrom
  STRIKE_HOLD: P2_SLOTS.STRIKE_HOLD,
  strike_hold: P2_SLOTS.STRIKE_HOLD,
  slot1_hold: P2_SLOTS.STRIKE_HOLD,
  'slot1:hold': P2_SLOTS.STRIKE_HOLD,
  LIGHT_HOLD: P2_SLOTS.STRIKE_HOLD,
  light_hold: P2_SLOTS.STRIKE_HOLD,
  HEAVY_HOLD: P2_SLOTS.STRIKE_HOLD,

  // 3. SLAM Tap -> P2-04 Wafer-Halberd Cross-Judgment
  SLAM_TAP: P2_SLOTS.SLAM_TAP,
  slam_tap: P2_SLOTS.SLAM_TAP,
  slot2_tap: P2_SLOTS.SLAM_TAP,
  'slot2:tap': P2_SLOTS.SLAM_TAP,
  HEAVY_TAP: P2_SLOTS.SLAM_TAP,
  heavy_tap: P2_SLOTS.SLAM_TAP,

  // 4. SLAM Hold -> P2-09 Thermal Throttling Floor
  SLAM_HOLD: P2_SLOTS.SLAM_HOLD,
  slam_hold: P2_SLOTS.SLAM_HOLD,
  slot2_hold: P2_SLOTS.SLAM_HOLD,
  'slot2:hold': P2_SLOTS.SLAM_HOLD,
  HEAVY_FORWARD: P2_SLOTS.SLAM_HOLD,
  special_back: P2_SLOTS.SLAM_HOLD,

  // 5. KEYNOTE Tap -> P2-08 Prism-Core Orbital Sawblades
  KEYNOTE_TAP: P2_SLOTS.KEYNOTE_TAP,
  keynote_tap: P2_SLOTS.KEYNOTE_TAP,
  slot3_tap: P2_SLOTS.KEYNOTE_TAP,
  'slot3:tap': P2_SLOTS.KEYNOTE_TAP,
  RANGED_TAP: P2_SLOTS.KEYNOTE_TAP,
  special_tap: P2_SLOTS.KEYNOTE_TAP,

  // 6. KEYNOTE Hold -> P2-02 Ray-Traced Prism Cataclysm
  KEYNOTE_HOLD: P2_SLOTS.KEYNOTE_HOLD,
  keynote_hold: P2_SLOTS.KEYNOTE_HOLD,
  slot3_hold: P2_SLOTS.KEYNOTE_HOLD,
  'slot3:hold': P2_SLOTS.KEYNOTE_HOLD,
  AREA_HOLD: P2_SLOTS.KEYNOTE_HOLD,
  special_fwd: P2_SLOTS.KEYNOTE_HOLD,

  // 7. DEPLOY Tap -> P2-07 Rack-Scale Monolith Prison
  DEPLOY_TAP: P2_SLOTS.DEPLOY_TAP,
  deploy_tap: P2_SLOTS.DEPLOY_TAP,
  slot4_tap: P2_SLOTS.DEPLOY_TAP,
  'slot4:tap': P2_SLOTS.DEPLOY_TAP,
  heavy_back: P2_SLOTS.DEPLOY_TAP,
  combo_finisher: P2_SLOTS.DEPLOY_TAP,

  // 8. DEPLOY Hold -> P2-11 Stock-Split Sky-Beam ("$10T")
  DEPLOY_HOLD: P2_SLOTS.DEPLOY_HOLD,
  deploy_hold: P2_SLOTS.DEPLOY_HOLD,
  slot4_hold: P2_SLOTS.DEPLOY_HOLD,
  'slot4:hold': P2_SLOTS.DEPLOY_HOLD,
  RANGED_HOLD: P2_SLOTS.DEPLOY_HOLD,
  heavy_fwd: P2_SLOTS.DEPLOY_HOLD,

  // 9. EXEC Tap -> P2-06 Overclock Singularity Grab
  EXEC_TAP: P2_SLOTS.EXEC_TAP,
  exec_tap: P2_SLOTS.EXEC_TAP,
  slot5_tap: P2_SLOTS.EXEC_TAP,
  'slot5:tap': P2_SLOTS.EXEC_TAP,
  GRAB: P2_SLOTS.EXEC_TAP,
  grab: P2_SLOTS.EXEC_TAP,

  // 10. EXEC Hold -> P2-10 Bandwidth Blink Triple-Pierce
  EXEC_HOLD: P2_SLOTS.EXEC_HOLD,
  exec_hold: P2_SLOTS.EXEC_HOLD,
  slot5_hold: P2_SLOTS.EXEC_HOLD,
  'slot5:hold': P2_SLOTS.EXEC_HOLD,
  LIGHT_FORWARD: P2_SLOTS.EXEC_HOLD,
  light_fwd: P2_SLOTS.EXEC_HOLD,

  // 11. OVERCLOCK Tap -> P2-05 Matrix-Core Meteor Rain
  OVERCLOCK_TAP: P2_SLOTS.OVERCLOCK_TAP,
  overclock_tap: P2_SLOTS.OVERCLOCK_TAP,
  slot6_tap: P2_SLOTS.OVERCLOCK_TAP,
  'slot6:tap': P2_SLOTS.OVERCLOCK_TAP,
  AREA_TAP: P2_SLOTS.OVERCLOCK_TAP,
  special_hold: P2_SLOTS.OVERCLOCK_TAP,

  // 12. OVERCLOCK Hold -> P2-12 Sovereign Supernova
  OVERCLOCK_HOLD: P2_SLOTS.OVERCLOCK_HOLD,
  overclock_hold: P2_SLOTS.OVERCLOCK_HOLD,
  slot6_hold: P2_SLOTS.OVERCLOCK_HOLD,
  'slot6:hold': P2_SLOTS.OVERCLOCK_HOLD,
  ULTIMATE: P2_SLOTS.OVERCLOCK_HOLD,
  ult: P2_SLOTS.OVERCLOCK_HOLD,
});

/**
 * Resolve any slot string (canonical 6x2, slot1_tap, constants.js ATTACK_SLOTS, or draft 5-button)
 * into a canonical P2_SLOTS value (or null if unrecognized).
 * @param {string | null | undefined} slot
 * @returns {string | null}
 */
export function resolveP2Slot(slot) {
  if (!slot || typeof slot !== 'string') return null;
  const trimmed = slot.trim();
  if (SLOT_ALIAS_TO_CANONICAL[trimmed]) return SLOT_ALIAS_TO_CANONICAL[trimmed];
  const upper = trimmed.toUpperCase();
  if (SLOT_ALIAS_TO_CANONICAL[upper]) return SLOT_ALIAS_TO_CANONICAL[upper];
  const lower = trimmed.toLowerCase();
  if (SLOT_ALIAS_TO_CANONICAL[lower]) return SLOT_ALIAS_TO_CANONICAL[lower];
  return null;
}

/**
 * Canonical Phase 2 Attack Manifest (all 12 trademark-clean Native ESM modules).
 * Mirrors Phase 1 (@25) 1:1 across all 6 combat buttons x Tap/Hold.
 */
export const P2_ATTACK_MANIFEST = Object.freeze([
  {
    num: 1,
    id: 'p2_frame_gen_combo',
    slot: P2_SLOTS.STRIKE_TAP,
    charterSlot: 'slot1_tap',
    legacySlot: 'LIGHT_TAP',
    buttonGroup: 'STRIKE',
    gesture: 'TAP',
    kbm: 'LMB (1)',
    gamepad: 'RB',
    file: './attack-01-frame-gen-combo.js',
    name: '4x Frame-Gen Phantom Combo',
    shortName: 'Frame-Gen Combo',
    owner: 39,
    archetype: 'fast_combo',
    role: '3-hit wafer-halberd chain; 3 AI phantom afterimages replay every slash +0.35s delayed',
  },
  {
    num: 3,
    id: 'p2_fan_maelstrom',
    slot: P2_SLOTS.STRIKE_HOLD,
    charterSlot: 'slot1_hold',
    legacySlot: 'LIGHT_HOLD',
    buttonGroup: 'STRIKE',
    gesture: 'HOLD',
    kbm: 'Hold LMB',
    gamepad: 'Hold RB',
    file: './attack-03-fan-maelstrom.js',
    name: 'Six-Wing Cooling Maelstrom',
    shortName: 'Cooling Maelstrom',
    owner: 41,
    archetype: 'delayed_heavy',
    role: 'Hurricane suction pulls healers inward -> release-delayed 360 thermal blast',
  },
  {
    num: 4,
    id: 'p2_wafer_judgment',
    slot: P2_SLOTS.SLAM_TAP,
    charterSlot: 'slot2_tap',
    legacySlot: 'HEAVY_TAP',
    buttonGroup: 'SLAM',
    gesture: 'TAP',
    kbm: 'RMB (2)',
    gamepad: 'RT',
    file: './attack-04-wafer-judgment.js',
    name: 'Wafer-Halberd Cross-Judgment',
    shortName: 'Cross-Judgment',
    owner: 42,
    archetype: 'delayed_heavy',
    role: 'Staggered twin 300mm wafer X-cleave + delayed volcanic fissure eruptions',
  },
  {
    num: 9,
    id: 'p2_thermal_floor',
    slot: P2_SLOTS.SLAM_HOLD,
    charterSlot: 'slot2_hold',
    legacySlot: 'HEAVY_FORWARD',
    buttonGroup: 'SLAM',
    gesture: 'HOLD',
    kbm: 'Hold RMB',
    gamepad: 'Hold RT',
    file: './attack-09-thermal-floor.js',
    name: 'Thermal Throttling Floor',
    shortName: 'Thermal Floor',
    owner: 47,
    archetype: 'multi_beat',
    role: '3-wave shifting triangular floor grid superheats with steerable coolant safe lane',
  },
  {
    num: 8,
    id: 'p2_prism_halos',
    slot: P2_SLOTS.KEYNOTE_TAP,
    charterSlot: 'slot3_tap',
    legacySlot: 'RANGED_TAP',
    buttonGroup: 'KEYNOTE',
    gesture: 'TAP',
    kbm: 'Q (3)',
    gamepad: 'X',
    file: './attack-08-prism-halos.js',
    name: 'Prism-Core Orbital Sawblades',
    shortName: 'Orbital Sawblades',
    owner: 46,
    archetype: 'multi_beat',
    role: '6 persistent expanding silicon sawblade rings orbit while you fight + recast salvo',
  },
  {
    num: 2,
    id: 'p2_prism_cataclysm',
    slot: P2_SLOTS.KEYNOTE_HOLD,
    charterSlot: 'slot3_hold',
    legacySlot: 'AREA_HOLD',
    buttonGroup: 'KEYNOTE',
    gesture: 'HOLD',
    kbm: 'Hold Q',
    gamepad: 'Hold X',
    file: './attack-02-prism-cataclysm.js',
    name: 'Ray-Traced Prism Cataclysm',
    shortName: 'Prism Cataclysm',
    owner: 40,
    archetype: 'multi_beat',
    role: 'Central beam bounces between 5 floating crystals into a steerable arena laser web',
  },
  {
    num: 7,
    id: 'p2_monolith_prison',
    slot: P2_SLOTS.DEPLOY_TAP,
    charterSlot: 'slot4_tap',
    legacySlot: 'heavy_back',
    buttonGroup: 'DEPLOY',
    gesture: 'TAP',
    kbm: 'E (4)',
    gamepad: 'Y',
    file: './attack-07-monolith-prison.js',
    name: 'Rack-Scale Monolith Prison',
    shortName: 'Monolith Prison',
    owner: 45,
    archetype: 'delayed_heavy',
    role: '8 liquid-cooled VGX-7200 monoliths erupt around target, cage exits, implode + steam wave',
  },
  {
    num: 11,
    id: 'p2_stock_skybeam',
    slot: P2_SLOTS.DEPLOY_HOLD,
    charterSlot: 'slot4_hold',
    legacySlot: 'RANGED_HOLD',
    buttonGroup: 'DEPLOY',
    gesture: 'HOLD',
    kbm: 'Hold E',
    gamepad: 'Hold Y',
    file: './attack-11-stock-skybeam.js',
    name: 'Stock-Split Sky-Beam ("$10T")',
    shortName: '$10T Sky-Beam',
    owner: 49,
    archetype: 'sniper',
    role: 'Tracking anti-heal orbital beam spawning delayed exploding emerald candlestick pillars',
  },
  {
    num: 6,
    id: 'p2_reorg_grab',
    slot: P2_SLOTS.EXEC_TAP,
    charterSlot: 'slot5_tap',
    legacySlot: 'GRAB',
    buttonGroup: 'EXEC',
    gesture: 'TAP',
    kbm: 'F / Shift (5)',
    gamepad: 'B',
    file: './attack-06-reorg-grab.js',
    name: 'Overclock Singularity Grab',
    shortName: 'Singularity Grab',
    owner: 44,
    archetype: 'grab',
    role: 'Unblockable blink-behind anti-heal command grab -> wireframe cage suspension slam',
  },
  {
    num: 10,
    id: 'p2_bandwidth_blink',
    slot: P2_SLOTS.EXEC_HOLD,
    charterSlot: 'slot5_hold',
    legacySlot: 'LIGHT_FORWARD',
    buttonGroup: 'EXEC',
    gesture: 'HOLD',
    kbm: 'Hold F / Shift',
    gamepad: 'Hold B',
    file: './attack-10-bandwidth-blink.js',
    name: 'Bandwidth Blink Triple-Pierce',
    shortName: 'Bandwidth Blink',
    owner: 48,
    archetype: 'multi_beat',
    role: '3 steerable PrismLink teleport slashes leaving synchronized detonating lightning conduits',
  },
  {
    num: 5,
    id: 'p2_matrix_meteor',
    slot: P2_SLOTS.OVERCLOCK_TAP,
    charterSlot: 'slot6_tap',
    legacySlot: 'AREA_TAP',
    buttonGroup: 'OVERCLOCK',
    gesture: 'TAP',
    kbm: 'R (6)',
    gamepad: 'LB',
    file: './attack-05-matrix-meteor.js',
    name: 'Matrix-Core Meteor Rain',
    shortName: 'Matrix Meteors',
    owner: 43,
    archetype: 'multi_beat',
    role: '3-wave systolic emerald matrix-cube barrage + embedded resonant accumulator detonation',
  },
  {
    num: 12,
    id: 'p2_sovereign_supernova',
    slot: P2_SLOTS.OVERCLOCK_HOLD,
    charterSlot: 'slot6_hold',
    legacySlot: 'ULTIMATE',
    buttonGroup: 'OVERCLOCK',
    gesture: 'HOLD',
    kbm: 'Hold R',
    gamepad: 'Hold LB',
    file: './attack-12-sovereign-supernova.js',
    name: 'Sovereign Supernova',
    shortName: 'Supernova',
    owner: 50,
    archetype: 'ultimate',
    role: 'P2 Ultimate: hovering solar core -> concentric shock-rings + spiral beams + glass storm',
  },
]);

const MANIFEST_BY_ID = new Map(P2_ATTACK_MANIFEST.map((m) => [m.id, m]));
const MANIFEST_BY_SLOT = new Map(P2_ATTACK_MANIFEST.map((m) => [m.slot, m]));

/**
 * HUD / Controls display table (consumed by @24 boss-hud.js & @79 menus.js).
 * @param {'kbm' | 'gamepad'} [device='kbm']
 */
export function getP2HudLayout(device = 'kbm') {
  const isPad = device === 'gamepad';
  const groups = ['STRIKE', 'SLAM', 'KEYNOTE', 'DEPLOY', 'EXEC', 'OVERCLOCK'];
  return groups.map((group, idx) => {
    const tap = P2_ATTACK_MANIFEST.find((m) => m.buttonGroup === group && m.gesture === 'TAP');
    const hold = P2_ATTACK_MANIFEST.find((m) => m.buttonGroup === group && m.gesture === 'HOLD');
    return {
      index: idx + 1,
      group,
      button: isPad ? tap.gamepad : tap.kbm,
      tap: {
        id: tap.id,
        slot: tap.slot,
        charterSlot: tap.charterSlot,
        name: tap.name,
        shortName: tap.shortName,
        role: tap.role,
      },
      hold: {
        id: hold.id,
        slot: hold.slot,
        charterSlot: hold.charterSlot,
        name: hold.name,
        shortName: hold.shortName,
        role: hold.role,
      },
    };
  });
}

// ---------------------------------------------------------------------------
// Charter Section 4 AttackContext Polyfill Adapter
// ---------------------------------------------------------------------------

function clampToArena(x, z, margin = 0.0) {
  const maxR = Math.max(1.0, ARENA_WALL_R - margin);
  const r = Math.hypot(x, z);
  if (r <= maxR || r < 1e-6) return { x, z };
  const s = maxR / r;
  return { x: x * s, z: z * s };
}

/**
 * Enrich any raw AttackContext from game-engine.js / boss-controller.js / balance-sim.mjs
 * with every Charter Section 4 Phase-2 helper so bespoke P2 modules NEVER crash on missing helpers.
 * Zero allocations of Three.js / DOM objects.
 *
 * @param {any} rawCtx
 * @param {any} [attackDef]
 */
export function wrapAttackContext(rawCtx, attackDef = null) {
  if (!rawCtx || typeof rawCtx !== 'object') return rawCtx;
  if (rawCtx.__p2Wrapped) return rawCtx;

  const boss = rawCtx.boss || null;
  const target = rawCtx.target || null;
  const scratch = rawCtx.scratch || rawCtx.custom || (boss?.activeAttack?.custom) || {};

  const inputSource = rawCtx.input || {};
  const input = {
    isHeld: Boolean(inputSource.isHeld ?? rawCtx.attackHeld ?? false),
    holdDuration: Number(inputSource.holdDuration ?? rawCtx.delayHeldSec ?? 0),
    justReleased: Boolean(inputSource.justReleased ?? false),
    moveX: Number(inputSource.moveX ?? rawCtx.moveX ?? 0),
    moveZ: Number(inputSource.moveZ ?? rawCtx.moveZ ?? inputSource.moveY ?? rawCtx.moveY ?? 0),
    aimYaw: Number(inputSource.aimYaw ?? boss?.yaw ?? 0),
    steerX: Number(inputSource.steerX ?? 0), // what the player means with A/D (right = +1) and W/S (forward = +1)
    steerY: Number(inputSource.steerY ?? 0),
  };

  const emitVfx = typeof rawCtx.emitVfx === 'function'
    ? rawCtx.emitVfx.bind(rawCtx)
    : () => {};

  const emitSfx = typeof rawCtx.emitSfx === 'function'
    ? rawCtx.emitSfx.bind(rawCtx)
    : () => {};

  const spawnHitbox = typeof rawCtx.spawnHitbox === 'function'
    ? rawCtx.spawnHitbox.bind(rawCtx)
    : () => {};

  const spawnProjectile = typeof rawCtx.spawnProjectile === 'function'
    ? rawCtx.spawnProjectile.bind(rawCtx)
    : () => '';

  const rawSpawnHazard = typeof rawCtx.spawnHazard === 'function'
    ? rawCtx.spawnHazard.bind(rawCtx)
    : () => '';

  const spawnHazard = (spec) => {
    if (!spec || typeof spec !== 'object') return rawSpawnHazard(spec);
    const hasCustomTick = typeof spec.tick === 'function' || typeof spec.onTick === 'function';
    const detonateAt =
      spec.detonateAt !== undefined
        ? spec.detonateAt
        : spec.detonateDelay !== undefined
          ? spec.detonateDelay
          : spec.detonateDelaySec !== undefined
            ? spec.detonateDelaySec
            : null;
    const detonateDamage =
      spec.detonateDamage !== undefined
        ? spec.detonateDamage
        : (!hasCustomTick && detonateAt != null && Number(spec.damage || 0) > 0)
          ? Number(spec.damage)
          : 0;

    const bridged = {
      ...spec,
      duration: Number(spec.duration ?? spec.durationSec ?? 4.0),
      detonateAt,
      detonateDamage,
    };

    // Bridge onTick -> tick for engines (like GameEngine._tickHazards) that only invoke h.tick(h, engine, dt)!
    // Always pass (h, dt, boss, wrappedAttackCtx) so @39/@43/@46 persistent hazards fire real hitboxes!
    if (typeof spec.onTick === 'function' && typeof spec.tick !== 'function') {
      const origOnTick = spec.onTick;
      bridged.tick = (h, engineOrCtx, dt) => {
        const stepDt = typeof engineOrCtx === 'number' ? engineOrCtx : Number(dt ?? (1 / 60));
        let worldCtx = rawCtx;
        if (engineOrCtx && typeof engineOrCtx._createAttackContext === 'function') {
          try {
            worldCtx = wrapAttackContext(engineOrCtx._createAttackContext({}), attackDef);
          } catch {
            worldCtx = rawCtx;
          }
        } else if (engineOrCtx && typeof engineOrCtx.spawnHitbox === 'function') {
          worldCtx = wrapAttackContext(engineOrCtx, attackDef);
        }
        const bossObj = worldCtx?.boss || engineOrCtx?.boss || boss;
        return origOnTick.call(h, h, stepDt, bossObj, worldCtx);
      };
    }
    return rawSpawnHazard(bridged);
  };

  const spawnTelegraph = typeof rawCtx.spawnTelegraph === 'function'
    ? rawCtx.spawnTelegraph.bind(rawCtx)
    : () => '';

  const addCameraTrauma = typeof rawCtx.addCameraTrauma === 'function'
    ? rawCtx.addCameraTrauma.bind(rawCtx)
    : () => {};

  const applyBossImpulse = typeof rawCtx.applyBossImpulse === 'function'
    ? rawCtx.applyBossImpulse.bind(rawCtx)
    : (vx, vz, spin = 0) => {
        if (!boss) return;
        boss.vx = (boss.vx || 0) + Number(vx || 0);
        boss.vz = (boss.vz || 0) + Number(vz || 0);
        if (spin) boss.angularVel = (boss.angularVel || 0) + Number(spin);
      };

  const impulseProps = typeof rawCtx.impulseProps === 'function'
    ? rawCtx.impulseProps.bind(rawCtx)
    : typeof rawCtx.wreckPropsInRadius === 'function'
      ? rawCtx.wreckPropsInRadius.bind(rawCtx)
      : () => {};

  const moveBoss = typeof rawCtx.moveBoss === 'function'
    ? rawCtx.moveBoss.bind(rawCtx)
    : (dx, dz, hoverY) => {
        if (!boss) return;
        const clamped = clampToArena((boss.x || 0) + Number(dx || 0), (boss.z || 0) + Number(dz || 0));
        boss.x = clamped.x;
        boss.z = clamped.z;
        if (typeof hoverY === 'number' && Number.isFinite(hoverY)) {
          boss.y = Math.max(0, Math.min(8.5, hoverY));
        }
      };

  const blinkBoss = typeof rawCtx.blinkBoss === 'function'
    ? rawCtx.blinkBoss.bind(rawCtx)
    : (x, z, yaw, hoverY) => {
        if (!boss) return;
        const clamped = clampToArena(Number(x || 0), Number(z || 0), 0.2);
        const fromX = boss.x || 0;
        const fromZ = boss.z || 0;
        boss.x = clamped.x;
        boss.z = clamped.z;
        boss.vx = 0;
        boss.vz = 0;
        if (typeof yaw === 'number' && Number.isFinite(yaw)) boss.yaw = yaw;
        if (typeof hoverY === 'number' && Number.isFinite(hoverY)) {
          boss.y = Math.max(0, Math.min(8.5, hoverY));
        }
        emitVfx('p2_blink', {
          from: { x: fromX, y: boss.y || DEFAULT_HOVER_Y, z: fromZ },
          to: { x: boss.x, y: boss.y || DEFAULT_HOVER_Y, z: boss.z },
          yaw: boss.yaw,
        });
      };

  const setBossHoverY = typeof rawCtx.setBossHoverY === 'function'
    ? rawCtx.setBossHoverY.bind(rawCtx)
    : (y) => {
        if (!boss || typeof y !== 'number' || !Number.isFinite(y)) return;
        boss.y = Math.max(0, Math.min(8.5, y));
      };

  const applyTargetForce = typeof rawCtx.applyTargetForce === 'function'
    ? rawCtx.applyTargetForce.bind(rawCtx)
    : (fx, fz, staminaDrainPerSec = 0) => {
        if (!target || target.actionState === 'DEAD') return;
        const dt = Number(rawCtx.dt ?? 1 / 60);
        // Dodge i-frames resist pull cleanly for fair soulslike counterplay
        const resist = target.isInvulnerable ? 0.2 : 1.0;
        target.vx = (target.vx || 0) + Number(fx || 0) * dt * resist;
        target.vz = (target.vz || 0) + Number(fz || 0) * dt * resist;
        if (staminaDrainPerSec > 0 && !target.isInvulnerable) {
          target.stamina = Math.max(0, (target.stamina || 0) - staminaDrainPerSec * dt);
        }
      };

  const tryGrabTarget = typeof rawCtx.tryGrabTarget === 'function'
    ? rawCtx.tryGrabTarget.bind(rawCtx)
    : (spec = {}) => {
        spawnHitbox({
          shape: spec.shape || HITBOX_SHAPE.SPHERE,
          radius: Number(spec.radius ?? 2.3),
          offsetForward: Number(spec.offsetForward ?? 1.4),
          offsetRight: Number(spec.offsetRight ?? 0),
          x: spec.x,
          y: spec.y,
          z: spec.z,
          damage: Number(spec.damage ?? 130),
          staminaDamage: 100,
          poiseDamage: Number(spec.poiseDamage ?? 95),
          knockback: Number(spec.knockback ?? 7.5),
          damageType: DAMAGE_TYPE.GRAB,
          unblockable: true,
          isGrab: true,
          durationSec: Number(spec.durationSec ?? 0.28),
        });
        return false;
      };

  const shatterTargetFlask = typeof rawCtx.shatterTargetFlask === 'function'
    ? rawCtx.shatterTargetFlask.bind(rawCtx)
    : (antiHealSec = 4.0) => {
        if (!target) return false;
        const wasHealing = Boolean(target.isHealing || target.actionState === 'HEALING');
        if (wasHealing) {
          target.isHealing = false;
          target.healProgress = 0;
        }
        target.aiMemory = target.aiMemory || {};
        target.aiMemory.antiHealTimer = Math.max(
          Number(target.aiMemory.antiHealTimer || 0),
          Number(antiHealSec || 0)
        );
        if (wasHealing) {
          emitVfx('flask_shatter', { x: target.x, y: (target.y || 0) + 1.2, z: target.z });
          emitSfx('p2_flask_shatter', { x: target.x, z: target.z });
        }
        return wasHealing;
      };

  const applyTargetDebuff = typeof rawCtx.applyTargetDebuff === 'function'
    ? rawCtx.applyTargetDebuff.bind(rawCtx)
    : (type, duration = 2.5, mult = 0.6) => {
        if (!target || !type) return;
        target.aiMemory = target.aiMemory || {};
        target.aiMemory.debuffs = target.aiMemory.debuffs || {};
        target.aiMemory.debuffs[type] = {
          remaining: Math.max(Number(target.aiMemory.debuffs[type]?.remaining || 0), Number(duration)),
          mult: Number(mult),
        };
      };

  const setPoseHint = typeof rawCtx.setPoseHint === 'function'
    ? rawCtx.setPoseHint.bind(rawCtx)
    : (pose) => {
        if (!boss) return;
        boss.poseHint = pose;
      };

  const requestBroadcastShot = typeof rawCtx.requestBroadcastShot === 'function'
    ? rawCtx.requestBroadcastShot.bind(rawCtx)
    : (shotType, meta = {}) => {
        emitVfx('broadcast_shot_hint', { shotType, attackId: attackDef?.id, ...meta });
      };

  const publishAiTelegraph = typeof rawCtx.publishAiTelegraph === 'function'
    ? rawCtx.publishAiTelegraph.bind(rawCtx)
    : (zone) => {
        // Always route visible telegraph descriptors into spawnTelegraph when duration exists
        if (zone && typeof zone === 'object') {
          spawnTelegraph({
            shape: zone.shape || TELEGRAPH_SHAPE.CIRCLE,
            x: zone.x ?? boss?.x ?? 0,
            z: zone.z ?? boss?.z ?? 0,
            yaw: zone.yaw ?? boss?.yaw ?? 0,
            radius: zone.radius ?? 3.0,
            innerRadius: zone.innerRadius ?? 0,
            length: zone.length ?? 8.0,
            width: zone.width ?? 2.0,
            angle: zone.angle ?? Math.PI * 0.5,
            duration: Math.max(0.1, Number(zone.impactIn ?? zone.duration ?? 0.5)),
            color: zone.color || '#00ffaa',
            isDelayed: Boolean(zone.isDelayed),
            safeZones: zone.safeZones || null,
          });
        }
      };

  return Object.assign(Object.create(rawCtx), {
    __p2Wrapped: true,
    boss,
    target,
    scratch,
    custom: scratch,
    input,
    emitVfx,
    emitSfx,
    spawnHitbox,
    spawnProjectile,
    spawnHazard,
    spawnPersistentHazard: spawnHazard,
    spawnTelegraph,
    publishAiTelegraph,
    addCameraTrauma,
    applyBossImpulse,
    wreckPropsInRadius: impulseProps,
    impulseProps,
    moveBoss,
    blinkBoss,
    setBossHoverY,
    applyTargetForce,
    tryGrabTarget,
    shatterTargetFlask,
    applyTargetDebuff,
    setPoseHint,
    requestBroadcastShot,
  });
}

function wrapSafeHook(fn, attackId, hookName, errorBucket, selfRef = null) {
  if (typeof fn !== 'function') return null;
  return function wrappedAttackHook(rawCtx, ...rest) {
    try {
      const ctx = wrapAttackContext(rawCtx, selfRef?.current || { id: attackId });
      const targetThis = this && this !== globalThis ? this : (selfRef?.current || undefined);
      return fn.call(targetThis, ctx, ...rest);
    } catch (err) {
      const msg = `[P2:${attackId}.${hookName}] ${err?.message || String(err)}`;
      if (errorBucket && !errorBucket.some((e) => e.message === msg)) {
        errorBucket.push({ source: attackId, hook: hookName, message: msg, error: err });
        if (errorBucket.length > 60) errorBucket.shift();
      }
      if (typeof console !== 'undefined' && console.warn) {
        console.warn(msg, err);
      }
      return undefined;
    }
  };
}

// ---------------------------------------------------------------------------
// Normalization & Spec Compliance Preservation
// ---------------------------------------------------------------------------

/**
 * Normalize a Phase 2 AttackDefinition WITHOUT stripping bespoke fields (GLSL/Three.js
 * visual hooks, persistent hazard ticks, holdWindow, heatCost, WorkLink metadata, poseHint).
 * Also reconciles any slot alias to the canonical locked 6x2 P2_SLOTS enum.
 *
 * @param {any} rawDef
 * @param {any} [manifestEntry]
 * @param {Array<any>} [errorBucket]
 */
export function normalizeP2Attack(rawDef, manifestEntry = null, errorBucket = null) {
  if (!rawDef || typeof rawDef !== 'object') {
    throw new Error('Invalid P2 AttackDefinition: expected object');
  }

  const id = String(rawDef.id || manifestEntry?.id || '');
  if (!id) throw new Error('Invalid P2 AttackDefinition: missing id');

  const manifest = manifestEntry || MANIFEST_BY_ID.get(id) || null;
  const resolvedSlot =
    manifest?.slot ||
    resolveP2Slot(rawDef.slot) ||
    resolveP2Slot(rawDef.charterSlot) ||
    P2_SLOTS.STRIKE_TAP;

  const isGrab = Boolean(rawDef.isGrab || resolvedSlot === P2_SLOTS.EXEC_TAP);
  const isUltimate = Boolean(
    rawDef.isUltimate ||
    resolvedSlot === P2_SLOTS.OVERCLOCK_HOLD ||
    rawDef.category === 'ultimate'
  );
  const isUnblockable = Boolean(rawDef.isUnblockable || isGrab);

  const windupSec = Math.max(0.24, Number(rawDef.windupSec ?? (isUltimate ? 0.98 : 0.56)));
  const activeSec = Math.max(0.08, Number(rawDef.activeSec ?? 0.22));
  const recoverySec = Math.max(0.32, Number(rawDef.recoverySec ?? (isGrab ? 1.18 : 0.72)));

  const normalizedHitboxes = Array.isArray(rawDef.hitboxes)
    ? rawDef.hitboxes.map((hb) => ({
        ...hb,
        shape: hb.shape || HITBOX_SHAPE.CONE,
        radius: Number(hb.radius ?? 4.8),
        innerRadius: Number(hb.innerRadius ?? 0),
        length: Number(hb.length ?? 6.0),
        width: Number(hb.width ?? 2.4),
        height: Number(hb.height ?? 2.6),
        angle: Number(hb.angle ?? Math.PI * 0.65),
        offsetForward: Number(hb.offsetForward ?? 1.6),
        offsetRight: Number(hb.offsetRight ?? 0),
        damage: Math.max(1, Number(hb.damage ?? 68)),
        staminaDamage: Math.max(0, Number(hb.staminaDamage ?? 26)),
        poiseDamage: Math.max(0, Number(hb.poiseDamage ?? 36)),
        knockback: Number(hb.knockback ?? 6.5),
        damageType: hb.damageType || (isGrab ? DAMAGE_TYPE.GRAB : DAMAGE_TYPE.SILICON_ENERGY),
        unblockable: Boolean(hb.unblockable || isUnblockable),
        isGrab: Boolean(hb.isGrab || isGrab),
        destroysProps: hb.destroysProps !== false,
        hitDelaySec: Math.max(0, Number(hb.hitDelaySec ?? 0)),
        durationSec: Math.max(0.06, Number(hb.durationSec ?? activeSec)),
      }))
    : [];

  const rawCreateVisuals = typeof rawDef.createVisuals === 'function' ? rawDef.createVisuals : null;
  const visualInstanceCache = rawCreateVisuals ? new WeakMap() : null;
  const idempotentCreateVisuals = rawCreateVisuals
    ? function createVisualsIdempotent(THREE, renderCtx, atk) {
        const sceneKey = renderCtx?.worldScene || renderCtx?.scene || null;
        if (sceneKey && typeof sceneKey === 'object' && visualInstanceCache.has(sceneKey)) {
          return visualInstanceCache.get(sceneKey);
        }
        const handle = rawCreateVisuals.call(this, THREE, renderCtx, atk);
        if (sceneKey && typeof sceneKey === 'object' && handle) {
          visualInstanceCache.set(sceneKey, handle);
        }
        return handle;
      }
    : null;

  const holdMaxSec = Math.max(
    0,
    Number(
      rawDef.holdMaxSec ??
      rawDef.holdWindow?.maxSec ??
      rawDef.holdWindow?.max ??
      (resolvedSlot.endsWith('_HOLD') && !isUltimate ? 0.55 : 0)
    )
  );

  // Preserve ALL bespoke fields via spread first, then apply canonical overrides!
  const selfRef = { current: null };
  const normalized = {
    ...rawDef,
    id,
    name: String(rawDef.name || manifest?.name || id),
    shortName: String(rawDef.shortName || manifest?.shortName || rawDef.name || id),
    phase: 2,
    slot: resolvedSlot,
    charterSlot: manifest?.charterSlot || rawDef.charterSlot || resolvedSlot,
    legacySlot: manifest?.legacySlot || rawDef.legacySlot || resolvedSlot,
    buttonGroup: manifest?.buttonGroup || rawDef.buttonGroup || 'STRIKE',
    gesture: manifest?.gesture || rawDef.gesture || 'TAP',
    kbm: manifest?.kbm || rawDef.kbm || '',
    gamepad: manifest?.gamepad || rawDef.gamepad || '',
    category: rawDef.category || (isUltimate ? 'ultimate' : isGrab ? 'grab' : 'area'),
    shortDesc: String(rawDef.shortDesc || manifest?.role || ''),
    windupSec,
    holdMaxSec,
    activeSec,
    recoverySec,
    cooldownSec: Math.max(0, Number(rawDef.cooldownSec ?? (isUltimate ? 12.0 : 2.5))),
    heatCost: Number(rawDef.heatCost ?? (isUltimate ? 32 : 16)),
    overclockGain: Number(rawDef.overclockGain ?? (isUltimate ? 0 : 12)),
    overclockCost: Math.max(0, Number(rawDef.overclockCost ?? (isUltimate ? 45 : 0))),
    minRange: Number(rawDef.minRange ?? 0),
    maxRange: Number(rawDef.maxRange ?? 12.0),
    trackingSpeedMult: Number(rawDef.trackingSpeedMult ?? 0.52),
    hyperArmor: Number(rawDef.hyperArmor ?? (rawDef.hasHyperArmor ? 0.75 : 0.5)),
    hasHyperArmor: rawDef.hasHyperArmor !== false,
    canFeint: rawDef.canFeint !== false && !isUltimate,
    isDelayedRollCatch: Boolean(rawDef.isDelayedRollCatch || rawDef.holdWindow || holdMaxSec > 0),
    isAntiHeal: Boolean(rawDef.isAntiHeal),
    isGrab,
    isUltimate,
    isUnblockable,
    maxComboSteps: Math.max(1, Number(rawDef.maxComboSteps ?? 1)),
    holdWindow: rawDef.holdWindow || (holdMaxSec > 0 ? { minSec: 0, maxSec: holdMaxSec, trackRateRad: 1.8, bonusDamageMult: 1.2 } : null),
    worklinkTags: Array.isArray(rawDef.worklinkTags)
      ? [...rawDef.worklinkTags]
      : Array.isArray(rawDef.tags)
        ? [...rawDef.tags]
        : [rawDef.category || 'p2_seraph'],
    tags: Array.isArray(rawDef.tags)
      ? [...rawDef.tags]
      : Array.isArray(rawDef.worklinkTags)
        ? [...rawDef.worklinkTags]
        : [rawDef.category || 'p2_seraph'],
    telegraph: rawDef.telegraph || {
      shape: TELEGRAPH_SHAPE.CONE,
      radius: Number(rawDef.maxRange ?? 6.0),
      angle: Math.PI * 0.65,
      color: isGrab ? '#ff2a4b' : rawDef.holdWindow ? '#e6b84c' : '#4cff1a',
      followBoss: true,
      lockBeforeActiveSec: 0.14,
    },
    hitboxes: normalizedHitboxes,
    animId: rawDef.animId || id,
    poseHint: rawDef.poseHint || null,
    voiceKey: rawDef.voiceKey || null,
    sfxWindup: rawDef.sfxWindup || `${id}_windup`,
    sfxActive: rawDef.sfxActive || `${id}_active`,
    sfxImpact: rawDef.sfxImpact || `${id}_impact`,
    renderHint: rawDef.renderHint || null,
    // Fault-isolated pure-sim lifecycle hooks with Charter Sec 4 context polyfill & bound `this`
    onWindup: wrapSafeHook(rawDef.onWindup, id, 'onWindup', errorBucket, selfRef),
    onWindupStart: wrapSafeHook(rawDef.onWindupStart, id, 'onWindupStart', errorBucket, selfRef),
    onWindupTick: wrapSafeHook(rawDef.onWindupTick, id, 'onWindupTick', errorBucket, selfRef),
    onTick: wrapSafeHook(rawDef.onTick, id, 'onTick', errorBucket, selfRef),
    onActive: wrapSafeHook(rawDef.onActive, id, 'onActive', errorBucket, selfRef),
    onActiveStart: wrapSafeHook(rawDef.onActiveStart, id, 'onActiveStart', errorBucket, selfRef),
    onActiveTick: wrapSafeHook(rawDef.onActiveTick, id, 'onActiveTick', errorBucket, selfRef),
    onRecovery: wrapSafeHook(rawDef.onRecovery, id, 'onRecovery', errorBucket, selfRef),
    onRecoveryStart: wrapSafeHook(rawDef.onRecoveryStart, id, 'onRecoveryStart', errorBucket, selfRef),
    onHit: wrapSafeHook(rawDef.onHit, id, 'onHit', errorBucket, selfRef),
    onFeint: wrapSafeHook(rawDef.onFeint, id, 'onFeint', errorBucket, selfRef),
    onPersistentTick: wrapSafeHook(rawDef.onPersistentTick, id, 'onPersistentTick', errorBucket, selfRef),
    onHazardTick: wrapSafeHook(rawDef.onHazardTick, id, 'onHazardTick', errorBucket, selfRef),
    onStaggerCancel: wrapSafeHook(rawDef.onStaggerCancel, id, 'onStaggerCancel', errorBucket, selfRef),
    onRecast: wrapSafeHook(rawDef.onRecast, id, 'onRecast', errorBucket, selfRef),
    // Optional browser-only Three.js VFX hooks (idempotent per scene; never called in Node headless sims!)
    createVisuals: idempotentCreateVisuals,
    updateVisuals: typeof rawDef.updateVisuals === 'function' ? rawDef.updateVisuals : null,
    disposeVisuals: typeof rawDef.disposeVisuals === 'function' ? rawDef.disposeVisuals : null,
    createVfx: typeof rawDef.createVfx === 'function' ? rawDef.createVfx : null,
    __isFallback: Boolean(rawDef.__isFallback),
  };
  selfRef.current = normalized;

  return normalized;
}

// ---------------------------------------------------------------------------
// Spec-Compliant Built-In Fallback Definitions (12/12 P2 Attacks)
// Tuned directly to notes/soulslike-combat-spec.md (Employee HP 280-440 -> 3-5 clean hits KO)
// Automatically hot-replaced by each owner's bespoke src/attacks/p2/attack-XX-*.js when present!
// ---------------------------------------------------------------------------

function yawForward(yaw) {
  return { x: Math.sin(yaw || 0), z: Math.cos(yaw || 0) };
}

function yawToTarget(boss, target) {
  if (!boss || !target) return boss?.yaw || 0;
  return Math.atan2(target.x - boss.x, target.z - boss.z);
}

/** @returns {Array<any>} */
export function createFallbackP2Attacks() {
  return [
    // 01: 4x Frame-Gen Phantom Combo (@39) — STRIKE_TAP (fast 3-hit chain + delayed AI phantoms)
    {
      id: 'p2_frame_gen_combo',
      name: '4x Frame-Gen Phantom Combo',
      phase: 2,
      slot: P2_SLOTS.STRIKE_TAP,
      category: 'combo',
      shortDesc: '3-hit wafer-halberd combo; 3 delayed AI phantom afterimages replay every slash.',
      windupSec: 0.36,
      activeSec: 0.14,
      recoverySec: 0.44,
      cooldownSec: 0.35,
      heatCost: -8, // light melee cools thermal throttle!
      overclockGain: 10,
      minRange: 0,
      maxRange: 5.4,
      maxComboSteps: 3,
      trackingSpeedMult: 0.65,
      hasHyperArmor: true,
      hyperArmor: 0.5,
      isDelayedRollCatch: true,
      holdWindow: { minSec: 0, maxSec: 0.38, trackRateRad: 2.2, bonusDamageMult: 1.15 },
      worklinkTags: ['melee', 'combo', 'delayed_echo', 'phantom_frame'],
      telegraph: {
        shape: TELEGRAPH_SHAPE.ARC,
        radius: 5.2,
        angle: Math.PI * 0.95,
        color: '#4cff1a',
        followBoss: true,
        lockBeforeActiveSec: 0.1,
      },
      hitboxes: [
        {
          shape: HITBOX_SHAPE.CONE,
          radius: 5.0,
          angle: Math.PI * 0.92,
          offsetForward: 0.8,
          damage: 64,
          staminaDamage: 22,
          poiseDamage: 30,
          knockback: 4.5,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          hitDelaySec: 0,
          durationSec: 0.12,
        },
        // Delayed AI-generated phantom echo (+0.52s exceeds 0.40s roll i-frames -> catches panic rolls!)
        {
          shape: HITBOX_SHAPE.CONE,
          radius: 5.6,
          angle: Math.PI * 1.05,
          offsetForward: 1.1,
          damage: 34,
          staminaDamage: 16,
          poiseDamage: 18,
          knockback: 3.5,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          hitDelaySec: 0.52,
          durationSec: 0.12,
        },
      ],
      onActive(ctx) {
        const fwd = yawForward(ctx.boss?.yaw);
        ctx.applyBossImpulse(fwd.x * 5.2, fwd.z * 5.2, 0);
        ctx.emitVfx('p2_frame_gen_echoes', {
          x: ctx.boss?.x || 0,
          y: ctx.boss?.y || DEFAULT_HOVER_Y,
          z: ctx.boss?.z || 0,
          yaw: ctx.boss?.yaw || 0,
          comboStep: ctx.comboStep || 0,
          count: 3,
        });
      },
      __isFallback: true,
    },

    // 02: Ray-Traced Prism Cataclysm (@40) — KEYNOTE_HOLD (bouncing crystal laser web)
    {
      id: 'p2_prism_cataclysm',
      name: 'Ray-Traced Prism Cataclysm',
      phase: 2,
      slot: P2_SLOTS.KEYNOTE_HOLD,
      category: 'area',
      shortDesc: 'Central emerald laser bounces between 5 floating prisms into a steerable web.',
      windupSec: 0.78,
      activeSec: 0.95,
      recoverySec: 0.82,
      cooldownSec: 7.0,
      heatCost: 22,
      overclockGain: 14,
      minRange: 4.0,
      maxRange: 17.0,
      trackingSpeedMult: 0.35,
      isAntiHeal: true,
      worklinkTags: ['beam', 'area', 'multi_beat', 'steerable'],
      telegraph: {
        shape: TELEGRAPH_SHAPE.LINE,
        length: 16.5,
        width: 1.5,
        color: '#4cff1a',
        followBoss: true,
        lockBeforeActiveSec: 0.2,
      },
      hitboxes: [
        {
          shape: HITBOX_SHAPE.BEAM,
          length: 16.5,
          width: 1.5,
          offsetForward: 8.2,
          damage: 52,
          staminaDamage: 28,
          poiseDamage: 32,
          knockback: 6.0,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          hitDelaySec: 0,
          durationSec: 0.35,
        },
        {
          shape: HITBOX_SHAPE.RING,
          innerRadius: 5.5,
          radius: 13.5,
          damage: 46,
          staminaDamage: 24,
          poiseDamage: 28,
          knockback: 5.5,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          hitDelaySec: 0.56,
          durationSec: 0.25,
        },
      ],
      onActive(ctx) {
        ctx.addCameraTrauma(0.32, 3);
        ctx.impulseProps(ctx.boss?.x || 0, ctx.boss?.z || 0, 14.0, 9.0);
        ctx.emitVfx('p2_prism_web', { x: ctx.boss?.x || 0, z: ctx.boss?.z || 0, yaw: ctx.boss?.yaw || 0 });
      },
      __isFallback: true,
    },

    // 03: Six-Wing Cooling Maelstrom (@41) — STRIKE_HOLD (vortex pull -> delayed 360 blast)
    {
      id: 'p2_fan_maelstrom',
      name: 'Six-Wing Cooling Maelstrom',
      phase: 2,
      slot: P2_SLOTS.STRIKE_HOLD,
      category: 'delayed',
      shortDesc: 'Hurricane wing-fan suction pulls target inward -> delayed 360 thermal blast.',
      windupSec: 0.64,
      activeSec: 0.42,
      recoverySec: 0.84,
      cooldownSec: 5.5,
      heatCost: 18,
      overclockGain: 14,
      minRange: 0,
      maxRange: 12.0,
      trackingSpeedMult: 0.5,
      isDelayedRollCatch: true,
      holdWindow: { minSec: 0, maxSec: 0.55, trackRateRad: 1.8, bonusDamageMult: 1.25 },
      worklinkTags: ['aoe', 'suction', 'delayed', 'roll_catch'],
      telegraph: {
        shape: TELEGRAPH_SHAPE.CIRCLE,
        radius: 6.4,
        color: '#e6b84c',
        followBoss: true,
        lockBeforeActiveSec: 0.14,
      },
      hitboxes: [
        {
          shape: HITBOX_SHAPE.CYLINDER,
          radius: 6.0,
          height: 3.0,
          offsetForward: 0,
          damage: 102,
          staminaDamage: 52,
          poiseDamage: 55,
          knockback: 11.0,
          damageType: DAMAGE_TYPE.THERMAL,
          hitDelaySec: 0,
          durationSec: 0.16,
        },
        {
          shape: HITBOX_SHAPE.RING,
          innerRadius: 5.2,
          radius: 11.4,
          damage: 58,
          staminaDamage: 28,
          poiseDamage: 34,
          knockback: 8.5,
          damageType: DAMAGE_TYPE.THERMAL,
          hitDelaySec: 0.48,
          durationSec: 0.16,
        },
      ],
      onTick(ctx) {
        if (!ctx.boss || !ctx.target) return;
        const stage = ctx.boss.activeAttack?.stage;
        if (stage === 'WINDUP') {
          const dx = ctx.boss.x - ctx.target.x;
          const dz = ctx.boss.z - ctx.target.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 1.8 && dist < 13.5) {
            const pull = 12.5 * (1 - dist / 15.0);
            ctx.applyTargetForce((dx / dist) * pull, (dz / dist) * pull, 10.0);
          }
        }
      },
      onActive(ctx) {
        ctx.addCameraTrauma(0.45, 5);
        ctx.impulseProps(ctx.boss?.x || 0, ctx.boss?.z || 0, 11.5, 14.0);
      },
      __isFallback: true,
    },

    // 04: Wafer-Halberd Cross-Judgment (@42) — SLAM_TAP (twin X-cleave + delayed fissures)
    {
      id: 'p2_wafer_judgment',
      name: 'Wafer-Halberd Cross-Judgment',
      phase: 2,
      slot: P2_SLOTS.SLAM_TAP,
      category: 'delayed',
      shortDesc: 'Twin 300mm wafer X-cleave with staggered roll-catch + delayed magma fissures.',
      windupSec: 0.62,
      activeSec: 0.65,
      recoverySec: 0.85,
      cooldownSec: 3.5,
      heatCost: 14,
      overclockGain: 14,
      minRange: 0,
      maxRange: 9.5,
      trackingSpeedMult: 0.48,
      isDelayedRollCatch: true,
      holdWindow: { minSec: 0, maxSec: 0.5, trackRateRad: 1.6, bonusDamageMult: 1.25 },
      worklinkTags: ['heavy', 'guard_break', 'delayed', 'fissure'],
      telegraph: {
        shape: TELEGRAPH_SHAPE.CONE,
        radius: 7.4,
        angle: Math.PI * 0.72,
        color: '#e6b84c',
        followBoss: true,
        lockBeforeActiveSec: 0.14,
      },
      hitboxes: [
        {
          shape: HITBOX_SHAPE.CONE,
          radius: 7.2,
          angle: Math.PI * 0.7,
          offsetForward: 1.2,
          damage: 98,
          staminaDamage: 56,
          poiseDamage: 58,
          knockback: 7.0,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          hitDelaySec: 0,
          durationSec: 0.16,
        },
        {
          shape: HITBOX_SHAPE.BOX,
          length: 14.5,
          width: 2.6,
          offsetForward: 7.2,
          damage: 66,
          staminaDamage: 32,
          poiseDamage: 40,
          knockback: 8.0,
          damageType: DAMAGE_TYPE.THERMAL,
          hitDelaySec: 0.54,
          durationSec: 0.2,
        },
      ],
      onActive(ctx) {
        ctx.addCameraTrauma(0.38, 4);
        ctx.impulseProps(ctx.boss?.x || 0, ctx.boss?.z || 0, 9.0, 11.0);
      },
      __isFallback: true,
    },

    // 05: Matrix-Core Meteor Rain (@43) — OVERCLOCK_TAP (3-wave arena cube barrage)
    {
      id: 'p2_matrix_meteor',
      name: 'Matrix-Core Meteor Rain',
      phase: 2,
      slot: P2_SLOTS.OVERCLOCK_TAP,
      category: 'barrage',
      shortDesc: '3-wave systolic emerald matrix-cube barrage blanketing outer & mid lanes.',
      windupSec: 0.55,
      activeSec: 1.1,
      recoverySec: 0.85,
      cooldownSec: 7.5,
      heatCost: 22,
      overclockGain: 12,
      minRange: 4.5,
      maxRange: 17.5,
      trackingSpeedMult: 0.4,
      isAntiHeal: true,
      worklinkTags: ['barrage', 'stamina_shred', 'multi_beat', 'zoning'],
      telegraph: {
        shape: TELEGRAPH_SHAPE.RING,
        innerRadius: 3.6,
        radius: 14.5,
        color: '#4cff1a',
        followBoss: false,
        trackTarget: true,
        lockBeforeActiveSec: 0.22,
      },
      hitboxes: [
        {
          shape: HITBOX_SHAPE.CYLINDER,
          radius: 3.4,
          offsetForward: 7.5,
          damage: 48,
          staminaDamage: 24,
          poiseDamage: 28,
          knockback: 5.5,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          hitDelaySec: 0,
          durationSec: 0.14,
        },
        {
          shape: HITBOX_SHAPE.RING,
          innerRadius: 4.0,
          radius: 12.0,
          damage: 46,
          staminaDamage: 24,
          poiseDamage: 28,
          knockback: 6.0,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          hitDelaySec: 0.52,
          durationSec: 0.14,
        },
        {
          shape: HITBOX_SHAPE.CYLINDER,
          radius: 4.6,
          offsetForward: 9.0,
          damage: 54,
          staminaDamage: 28,
          poiseDamage: 36,
          knockback: 8.0,
          damageType: DAMAGE_TYPE.THERMAL,
          hitDelaySec: 1.04,
          durationSec: 0.16,
        },
      ],
      onActive(ctx) {
        const tx = ctx.target?.x ?? 0;
        const tz = ctx.target?.z ?? 0;
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + (ctx.rand?.() || 0) * 0.4;
          const r = 3.2 + (i % 3) * 2.6;
          const pt = clampToArena(tx + Math.cos(ang) * r, tz + Math.sin(ang) * r, 1.5);
          ctx.spawnHazard({
            kind: 'matrix_meteor_cube',
            x: pt.x,
            z: pt.z,
            radius: 2.3,
            delaySec: 0.42 + (i % 3) * 0.48,
            duration: 1.6,
            damage: 44,
            staminaDamage: 24,
          });
        }
        ctx.addCameraTrauma(0.35, 3);
      },
      __isFallback: true,
    },

    // 06: Overclock Singularity Grab (@44) — EXEC_TAP (unblockable blink-behind anti-heal grab)
    {
      id: 'p2_reorg_grab',
      name: 'Overclock Singularity Grab',
      phase: 2,
      slot: P2_SLOTS.EXEC_TAP,
      category: 'grab',
      shortDesc: 'Unblockable blink-behind grab -> wireframe cage slam & espresso flask shatter.',
      windupSec: 0.64,
      activeSec: 0.30,
      recoverySec: 1.22, // harsh soulslike whiff punishment!
      cooldownSec: 6.0,
      heatCost: 18,
      overclockGain: 18,
      minRange: 0,
      maxRange: 12.5,
      trackingSpeedMult: 0.7,
      isGrab: true,
      isUnblockable: true,
      isAntiHeal: true,
      isDelayedRollCatch: true,
      holdWindow: { minSec: 0, maxSec: 0.35, trackRateRad: 2.4, bonusDamageMult: 1.15 },
      worklinkTags: ['grab', 'unblockable', 'anti_heal', 'blink'],
      telegraph: {
        shape: TELEGRAPH_SHAPE.CIRCLE,
        radius: 2.6,
        color: '#ff2a4b',
        trackTarget: true,
        lockBeforeActiveSec: 0.16,
      },
      hitboxes: [
        {
          shape: HITBOX_SHAPE.SPHERE,
          radius: 2.4,
          offsetForward: 1.5,
          damage: 132,
          staminaDamage: 100,
          poiseDamage: 90,
          knockback: 9.0,
          damageType: DAMAGE_TYPE.GRAB,
          unblockable: true,
          isGrab: true,
          hitDelaySec: 0,
          durationSec: 0.30,
        },
      ],
      onActive(ctx) {
        if (ctx.boss && ctx.target) {
          const behindX = ctx.target.x - Math.sin(ctx.target.yaw || 0) * 1.9;
          const behindZ = ctx.target.z - Math.cos(ctx.target.yaw || 0) * 1.9;
          const faceYaw = Math.atan2(ctx.target.x - behindX, ctx.target.z - behindZ);
          ctx.blinkBoss(behindX, behindZ, faceYaw, DEFAULT_HOVER_Y);
        }
      },
      onHit(ctx) {
        ctx.shatterTargetFlask(4.0);
        ctx.addCameraTrauma(0.55, 6);
        ctx.impulseProps(ctx.target?.x || 0, ctx.target?.z || 0, 5.5, 14.0);
        ctx.requestBroadcastShot('grab_closeup');
      },
      __isFallback: true,
    },

    // 07: Rack-Scale Monolith Prison (@45) — DEPLOY_TAP (erupting collapsing pillar ring)
    {
      id: 'p2_monolith_prison',
      name: 'Rack-Scale Monolith Prison',
      phase: 2,
      slot: P2_SLOTS.DEPLOY_TAP,
      category: 'area',
      shortDesc: '8 VGX-7200 monoliths erupt in a ring around target, pressurize, then implode.',
      windupSec: 0.72,
      activeSec: 0.85,
      recoverySec: 0.86,
      cooldownSec: 7.5,
      heatCost: 20,
      overclockGain: 14,
      minRange: 2.5,
      maxRange: 15.0,
      trackingSpeedMult: 0.45,
      isDelayedRollCatch: true,
      holdWindow: { minSec: 0, maxSec: 0.5, trackRateRad: 1.4, bonusDamageMult: 1.2 },
      worklinkTags: ['cage', 'area', 'delayed', 'guard_break'],
      telegraph: {
        shape: TELEGRAPH_SHAPE.RING,
        innerRadius: 3.8,
        radius: 5.8,
        color: '#e6b84c',
        trackTarget: true,
        lockBeforeActiveSec: 0.28,
      },
      hitboxes: [
        {
          shape: HITBOX_SHAPE.RING,
          innerRadius: 3.9,
          radius: 6.0,
          offsetForward: 5.0,
          damage: 52,
          staminaDamage: 30,
          poiseDamage: 35,
          knockback: -4.0,
          damageType: DAMAGE_TYPE.PHYSICAL,
          hitDelaySec: 0,
          durationSec: 0.16,
        },
        {
          shape: HITBOX_SHAPE.CYLINDER,
          radius: 4.9,
          offsetForward: 5.0,
          damage: 112,
          staminaDamage: 56,
          poiseDamage: 65,
          knockback: 9.0,
          damageType: DAMAGE_TYPE.SHOCKWAVE,
          hitDelaySec: 0.58,
          durationSec: 0.18,
        },
      ],
      onActive(ctx) {
        const cx = ctx.target?.x ?? 0;
        const cz = ctx.target?.z ?? 0;
        ctx.spawnHazard({
          kind: 'monolith_prison_collapse',
          x: cx,
          z: cz,
          radius: 5.2,
          delaySec: 0.62,
          duration: 1.2,
          damage: 98,
          staminaDamage: 50,
        });
        ctx.addCameraTrauma(0.42, 4);
        ctx.impulseProps(cx, cz, 7.5, 12.0);
      },
      __isFallback: true,
    },

    // 08: Prism-Core Orbital Sawblades (@46) — KEYNOTE_TAP (persistent orbiting silicon halos)
    {
      id: 'p2_prism_halos',
      name: 'Prism-Core Orbital Sawblades',
      phase: 2,
      slot: P2_SLOTS.KEYNOTE_TAP,
      category: 'barrage',
      shortDesc: '6 persistent silicon sawblades orbit Mercer while you keep fighting.',
      windupSec: 0.62,
      activeSec: 0.22,
      recoverySec: 0.44,
      cooldownSec: 10.5,
      heatCost: 20,
      overclockGain: 10,
      minRange: 2.0,
      maxRange: 13.0,
      trackingSpeedMult: 0.6,
      worklinkTags: ['orbital', 'persistent', 'stamina_shred', 'zoning'],
      telegraph: {
        shape: TELEGRAPH_SHAPE.RING,
        innerRadius: 3.2,
        radius: 5.4,
        color: '#4cff1a',
        followBoss: true,
        lockBeforeActiveSec: 0.12,
      },
      hitboxes: [
        {
          shape: HITBOX_SHAPE.RING,
          innerRadius: 3.0,
          radius: 5.6,
          damage: 42,
          staminaDamage: 22,
          poiseDamage: 22,
          knockback: 4.5,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          hitDelaySec: 0,
          durationSec: 0.2,
        },
      ],
      onActive(ctx) {
        ctx.spawnHazard({
          kind: 'prism_orbital_halos',
          ownerFollow: true,
          x: ctx.boss?.x || 0,
          z: ctx.boss?.z || 0,
          innerRadius: 3.4,
          radius: 6.4,
          duration: 8.5,
          damage: 38,
          staminaDamage: 20,
          tickIntervalSec: 0.55,
        });
        ctx.emitVfx('p2_prism_halos_forge', { x: ctx.boss?.x || 0, z: ctx.boss?.z || 0 });
      },
      __isFallback: true,
    },

    // 09: Thermal Throttling Floor (@47) — SLAM_HOLD (shifting triangular floor superheat waves)
    {
      id: 'p2_thermal_floor',
      name: 'Thermal Throttling Floor',
      phase: 2,
      slot: P2_SLOTS.SLAM_HOLD,
      category: 'area',
      shortDesc: 'Triangular marble die-grid superheats in 3 alternating waves + Thermal Throttle debuff.',
      windupSec: 0.62,
      activeSec: 0.40,
      recoverySec: 0.85,
      cooldownSec: 8.0,
      heatCost: 22,
      overclockGain: 14,
      minRange: 0,
      maxRange: 16.5,
      trackingSpeedMult: 0.4,
      worklinkTags: ['floor_hazard', 'multi_beat', 'debuff', 'area'],
      telegraph: {
        shape: TELEGRAPH_SHAPE.TRIANGLE,
        radius: 14.0,
        color: '#ff5a1f',
        followBoss: false,
        lockBeforeActiveSec: 0.18,
      },
      hitboxes: [
        {
          shape: HITBOX_SHAPE.CYLINDER,
          radius: 3.4,
          damage: 54,
          staminaDamage: 26,
          poiseDamage: 30,
          knockback: 6.0,
          damageType: DAMAGE_TYPE.THERMAL,
          hitDelaySec: 0,
          durationSec: 0.16,
        },
        {
          shape: HITBOX_SHAPE.RING,
          innerRadius: 4.2,
          radius: 13.5,
          damage: 58,
          staminaDamage: 28,
          poiseDamage: 32,
          knockback: 5.0,
          damageType: DAMAGE_TYPE.THERMAL,
          hitDelaySec: 0.56,
          durationSec: 0.22,
        },
      ],
      onHit(ctx) {
        ctx.applyTargetDebuff('thermal_throttle', 2.5, 0.6);
      },
      onActive(ctx) {
        ctx.addCameraTrauma(0.35, 3);
        ctx.emitVfx('p2_thermal_grid', { x: ctx.boss?.x || 0, z: ctx.boss?.z || 0 });
      },
      __isFallback: true,
    },

    // 10: Bandwidth Blink Triple-Pierce (@48) — EXEC_HOLD (3 steerable blink slashes + lightning trails)
    {
      id: 'p2_bandwidth_blink',
      name: 'Bandwidth Blink Triple-Pierce',
      phase: 2,
      slot: P2_SLOTS.EXEC_HOLD,
      category: 'multi_beat',
      shortDesc: '3 optical-fiber teleport slashes + synchronized delayed lightning conduit detonation.',
      windupSec: 0.48,
      activeSec: 0.95,
      recoverySec: 0.78,
      cooldownSec: 6.5,
      heatCost: 20,
      overclockGain: 15,
      minRange: 3.0,
      maxRange: 16.5,
      trackingSpeedMult: 0.7,
      isDelayedRollCatch: true,
      isAntiHeal: true,
      holdWindow: { minSec: 0, maxSec: 0.28, trackRateRad: 2.5, bonusDamageMult: 1.15 },
      worklinkTags: ['blink', 'gap_closer', 'multi_beat', 'anti_heal'],
      telegraph: {
        shape: TELEGRAPH_SHAPE.LINE,
        length: 13.0,
        width: 1.8,
        color: '#4cff1a',
        followBoss: true,
        lockBeforeActiveSec: 0.15,
      },
      hitboxes: [
        {
          shape: HITBOX_SHAPE.BEAM,
          length: 11.5,
          width: 1.8,
          offsetForward: 5.7,
          damage: 46,
          staminaDamage: 24,
          poiseDamage: 26,
          knockback: 4.5,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          hitDelaySec: 0,
          durationSec: 0.14,
        },
        {
          shape: HITBOX_SHAPE.BEAM,
          length: 10.5,
          width: 2.0,
          offsetForward: 5.2,
          damage: 50,
          staminaDamage: 26,
          poiseDamage: 30,
          knockback: 6.0,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          hitDelaySec: 0.50,
          durationSec: 0.14,
        },
      ],
      onActive(ctx) {
        if (ctx.boss && ctx.target) {
          const yaw = yawToTarget(ctx.boss, ctx.target);
          const fwd = yawForward(yaw);
          const dist = Math.min(10.5, Math.hypot(ctx.target.x - ctx.boss.x, ctx.target.z - ctx.boss.z) + 2.2);
          ctx.blinkBoss(ctx.boss.x + fwd.x * dist, ctx.boss.z + fwd.z * dist, yaw + Math.PI, DEFAULT_HOVER_Y);
          ctx.impulseProps(ctx.boss.x, ctx.boss.z, 4.5, 9.0);
        }
      },
      __isFallback: true,
    },

    // 11: Stock-Split Sky-Beam ("$10T") (@49) — DEPLOY_HOLD (tracking orbital beam + candlesticks)
    {
      id: 'p2_stock_skybeam',
      name: 'Stock-Split Sky-Beam ("$10T")',
      phase: 2,
      slot: P2_SLOTS.DEPLOY_HOLD,
      category: 'ranged',
      shortDesc: 'Tracking anti-heal orbital sky-beam planting exploding green candlestick pillars.',
      windupSec: 0.56,
      activeSec: 0.90,
      recoverySec: 0.88,
      cooldownSec: 7.0,
      heatCost: 18,
      overclockGain: 14,
      minRange: 5.0,
      maxRange: 22.0,
      trackingSpeedMult: 0.65,
      isAntiHeal: true,
      isDelayedRollCatch: true,
      holdWindow: { minSec: 0, maxSec: 0.65, trackRateRad: 2.2, bonusDamageMult: 1.25 },
      worklinkTags: ['sniper', 'anti_heal', 'delayed', 'beam'],
      telegraph: {
        shape: TELEGRAPH_SHAPE.CIRCLE,
        radius: 2.8,
        color: '#4cff1a',
        trackTarget: true,
        lockBeforeActiveSec: 0.24,
      },
      hitboxes: [
        {
          shape: HITBOX_SHAPE.CYLINDER,
          radius: 2.6,
          height: 14.0,
          offsetForward: 8.5,
          damage: 88,
          staminaDamage: 34,
          poiseDamage: 42,
          knockback: 7.0,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          hitDelaySec: 0,
          durationSec: 0.30,
        },
        {
          shape: HITBOX_SHAPE.CYLINDER,
          radius: 3.4,
          height: 10.0,
          offsetForward: 9.5,
          damage: 58,
          staminaDamage: 28,
          poiseDamage: 34,
          knockback: 8.0,
          damageType: DAMAGE_TYPE.THERMAL,
          hitDelaySec: 0.58,
          durationSec: 0.20,
        },
      ],
      onHit(ctx) {
        ctx.shatterTargetFlask(3.0);
      },
      onActive(ctx) {
        const tx = ctx.target?.x ?? 0;
        const tz = ctx.target?.z ?? 0;
        ctx.spawnHazard({
          kind: 'stock_candlestick_pillar',
          x: tx,
          z: tz,
          radius: 2.8,
          delaySec: 0.62,
          duration: 1.4,
          damage: 62,
          staminaDamage: 30,
        });
        ctx.addCameraTrauma(0.36, 4);
      },
      __isFallback: true,
    },

    // 12: Sovereign Supernova (@50) — OVERCLOCK_HOLD (P2 signature ultimate)
    {
      id: 'p2_sovereign_supernova',
      name: 'Sovereign Supernova',
      phase: 2,
      slot: P2_SLOTS.OVERCLOCK_HOLD,
      category: 'ultimate',
      shortDesc: 'P2 Ultimate: hovering solar core -> concentric shock-rings + spiral beams + glass storm.',
      windupSec: 1.05,
      activeSec: 1.15,
      recoverySec: 1.32, // clear high-stakes Thermal Throttle punish opening!
      cooldownSec: 12.5,
      heatCost: 32,
      overclockGain: 0,
      overclockCost: 45,
      minRange: 0,
      maxRange: 18.0,
      trackingSpeedMult: 0.25,
      hasHyperArmor: true,
      hyperArmor: 1.0,
      canFeint: false,
      isUltimate: true,
      worklinkTags: ['ultimate', 'arena_wrecker', 'multi_ring', 'spiral_beam'],
      telegraph: {
        shape: TELEGRAPH_SHAPE.CIRCLE,
        radius: 12.5,
        color: '#e6b84c',
        followBoss: true,
        lockBeforeActiveSec: 0.25,
      },
      hitboxes: [
        {
          shape: HITBOX_SHAPE.CYLINDER,
          radius: 6.2,
          height: 5.0,
          damage: 145,
          staminaDamage: 65,
          poiseDamage: 80,
          knockback: 14.0,
          damageType: DAMAGE_TYPE.THERMAL,
          hitDelaySec: 0,
          durationSec: 0.18,
        },
        {
          shape: HITBOX_SHAPE.RING,
          innerRadius: 5.8,
          radius: 12.2,
          damage: 88,
          staminaDamage: 42,
          poiseDamage: 50,
          knockback: 11.0,
          damageType: DAMAGE_TYPE.SHOCKWAVE,
          hitDelaySec: 0.55,
          durationSec: 0.18,
        },
        {
          shape: HITBOX_SHAPE.RING,
          innerRadius: 11.4,
          radius: 17.5,
          damage: 78,
          staminaDamage: 38,
          poiseDamage: 45,
          knockback: 10.0,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          hitDelaySec: 1.08,
          durationSec: 0.18,
        },
      ],
      onWindup(ctx) {
        ctx.setBossHoverY(2.6);
        ctx.requestBroadcastShot('ultimate_wide');
      },
      onActive(ctx) {
        ctx.addCameraTrauma(0.75, 8);
        ctx.impulseProps(ctx.boss?.x || 0, ctx.boss?.z || 0, 18.0, 22.0);
        ctx.emitVfx('p2_sovereign_supernova_burst', {
          x: ctx.boss?.x || 0,
          y: ctx.boss?.y || 2.6,
          z: ctx.boss?.z || 0,
        });
      },
      onRecovery(ctx) {
        ctx.setBossHoverY(DEFAULT_HOVER_Y);
      },
      __isFallback: true,
    },
  ];
}

// ---------------------------------------------------------------------------
// Spec Compliance Auditor (trademark hygiene enforced offline by notes/qa/ship-audit.mjs)
// ---------------------------------------------------------------------------

/**
 * Audit all registered Phase 2 attacks against notes/soulslike-combat-spec.md.
 * @param {ReturnType<typeof createP2AttackRegistrySync>} registry
 */
export function auditP2Compliance(registry) {
  const issues = [];
  const warnings = [];
  const list = registry.list();

  // 1. Verify all 12 canonical slots are uniquely populated
  for (const slot of P2_SLOT_ORDER) {
    const atk = registry.getBySlot(2, slot);
    if (!atk) {
      issues.push(`Missing canonical P2 slot: ${slot}`);
    }
  }

  for (const atk of list) {
    // 2. Contract lifecycle check (must have declarative hitboxes OR sim lifecycle hooks)
    const hasHooks = Boolean(atk.onWindup || atk.onTick || atk.onActive);
    const hasHitboxes = Array.isArray(atk.hitboxes) && atk.hitboxes.length > 0;
    if (!hasHooks && !hasHitboxes) {
      issues.push(`[${atk.id}] Missing both declarative hitboxes and onWindup/onTick/onActive hooks!`);
    }
    if (atk.__simBridgedFallback) {
      warnings.push(`[${atk.id}] Bespoke module lacks src/contracts/attack.js sim hooks; bridging fallback sim temporarily.`);
    }

    // 3. Fair Soulslike timing guardrails (notes/soulslike-combat-spec.md)
    if (atk.windupSec < 0.28) {
      warnings.push(`[${atk.id}] Windup ${atk.windupSec}s < 0.28s (too fast for fair human reaction)`);
    }
    if (atk.recoverySec < 0.35) {
      warnings.push(`[${atk.id}] Recovery ${atk.recoverySec}s < 0.35s (insufficient punish opening)`);
    }
    if (atk.isGrab && atk.recoverySec < 0.95) {
      warnings.push(`[${atk.id}] Command grab recovery ${atk.recoverySec}s < 0.95s (spec: 1.15-1.35s whiff risk)`);
    }
    if (atk.isUltimate && (atk.cooldownSec < 10 || atk.heatCost < 25)) {
      warnings.push(`[${atk.id}] Ultimate cooldown/heat below anti-spam spec (CD=${atk.cooldownSec}s, heat=${atk.heatCost})`);
    }

    // 4. Damage scale check (Employee HP 240-440 -> single hit shouldn't 1-shot 300 HP!)
    for (const hb of atk.hitboxes || []) {
      if (hb.damage > 200) {
        issues.push(`[${atk.id}] Hitbox damage ${hb.damage} exceeds 200 cap (breaks 3-5 hit KO spec)`);
      }
    }
  }

  return {
    ok: issues.length === 0,
    totalLoaded: list.length,
    bespokeCount: list.filter((a) => !a.__isFallback).length,
    fallbackCount: list.filter((a) => a.__isFallback).length,
    loadErrors: [...registry.loadErrors],
    issues,
    warnings,
  };
}

// ---------------------------------------------------------------------------
// Registry Implementation (Sync + Async Dynamic Plugin Loader)
// ---------------------------------------------------------------------------

/**
 * Create a synchronous Phase 2 Attack Registry pre-populated with all 12 spec-compliant fallbacks.
 * Ready on frame 0 before dynamic imports finish!
 */
export function createP2AttackRegistrySync() {
  /** @type {Map<string, any>} */
  const byId = new Map();
  /** @type {Map<string, any>} */
  const bySlot = new Map();
  /** @type {Array<{source: string, hook?: string, message?: string, error: unknown}>} */
  const loadErrors = [];
  /** @type {Set<string>} */
  const bespokeIds = new Set();

  const registry = {
    phase: 2,
    slots: P2_SLOTS,
    manifest: P2_ATTACK_MANIFEST,
    loadErrors,

    /**
     * Register or hot-upgrade a Phase 2 attack definition.
     * @param {any} rawDef
     * @param {string} [source='inline']
     * @param {any} [manifestEntry=null]
     */
    register(rawDef, source = 'inline', manifestEntry = null) {
      try {
        const norm = normalizeP2Attack(rawDef, manifestEntry, loadErrors);
        // Also populate gestureKbm/gesturePad aliases matching P1 registry & @24/@79 HUD
        if (manifestEntry) {
          norm.gestureKbm = norm.gestureKbm || manifestEntry.kbm;
          norm.gesturePad = norm.gesturePad || manifestEntry.gamepad;
        }
        byId.set(norm.id, norm);
        if (norm.rawId && norm.rawId !== norm.id) {
          byId.set(norm.rawId, norm);
        }
        bySlot.set(norm.slot, norm);
        if (!norm.__isFallback) {
          bespokeIds.add(norm.id);
        }
        return norm;
      } catch (err) {
        loadErrors.push({ source, message: err?.message || String(err), error: err });
        if (typeof console !== 'undefined' && console.warn) {
          console.warn(`[P2Registry] Skipped invalid P2 attack (${source}):`, err);
        }
        return null;
      }
    },

    /**
     * Dynamically import and hot-register an owner's bespoke P2 attack module.
     * @param {string} modulePath
     * @param {any} [manifestEntry=null]
     */
    async registerModule(modulePath, manifestEntry = null) {
      try {
        const mod = await import(modulePath);
        const raw =
          mod.default ||
          mod.attack ||
          mod.ATTACK ||
          mod.definition ||
          Object.values(mod).find((v) => v && typeof v === 'object' && v.id);
        if (!raw) {
          loadErrors.push({ source: modulePath, message: 'No exported attack definition', error: null });
          return null;
        }

        // Preserve fallback sim hooks/hitboxes ONLY if bespoke file hasn't implemented
        // src/contracts/attack.js lifecycle hooks yet (prevents 0-damage silent regressions!).
        const existingFallback = manifestEntry ? bySlot.get(manifestEntry.slot) : null;
        const rawHasSimHooks = Boolean(
          typeof raw.onWindup === 'function' ||
          typeof raw.onTick === 'function' ||
          typeof raw.onActive === 'function'
        );
        const rawHasHitboxes = Array.isArray(raw.hitboxes) && raw.hitboxes.length > 0;
        const needsSimBridge = !rawHasSimHooks && !rawHasHitboxes && Boolean(existingFallback);

        const canonicalId = manifestEntry ? manifestEntry.id : raw.id;
        const merged = needsSimBridge
          ? {
              ...existingFallback,
              ...raw,
              id: canonicalId,
              rawId: raw.id || canonicalId,
              slot: manifestEntry ? manifestEntry.slot : raw.slot,
              phase: 2,
              windupSec: raw.windupSec ?? raw.timing?.windup ?? existingFallback.windupSec,
              activeSec: raw.activeSec ?? raw.timing?.active ?? existingFallback.activeSec,
              recoverySec: raw.recoverySec ?? raw.timing?.recovery ?? existingFallback.recoverySec,
              cooldownSec: raw.cooldownSec ?? raw.resources?.cooldownSec ?? existingFallback.cooldownSec,
              heatCost: raw.heatCost ?? raw.resources?.heatCost ?? existingFallback.heatCost,
              hitboxes: existingFallback.hitboxes,
              onWindup: existingFallback.onWindup,
              onTick: existingFallback.onTick,
              onActive: existingFallback.onActive,
              onRecovery: existingFallback.onRecovery,
              onHit: existingFallback.onHit,
              __isFallback: false,
              __simBridgedFallback: true,
            }
          : {
              ...raw,
              id: canonicalId,
              rawId: raw.id || canonicalId,
              slot: manifestEntry ? manifestEntry.slot : raw.slot,
              phase: 2,
              __isFallback: false,
              __simBridgedFallback: false,
            };

        return this.register(merged, modulePath, manifestEntry);
      } catch (err) {
        const msg = err?.message || String(err);
        const isMissing =
          msg.includes('Failed to fetch') ||
          msg.includes('ERR_MODULE_NOT_FOUND') ||
          msg.includes('Cannot find module') ||
          msg.includes('404');
        // Missing files during active parallel dev keep fallback silently; real syntax/runtime errors are recorded!
        if (!isMissing) {
          loadErrors.push({ source: modulePath, message: msg, error: err });
          if (typeof console !== 'undefined' && console.warn) {
            console.warn(`[P2Registry] Error loading "${modulePath}" (keeping fallback):`, err);
          }
        }
        return null;
      }
    },

    getById(id) {
      return byId.get(id) || null;
    },

    /**
     * Lookup by slot — supports BOTH `(phase, slot)` (src/contracts/attack.js signature)
     * AND single-argument `(slot)`! Accepts ANY canonical or legacy slot alias!
     */
    getBySlot(phaseOrSlot, maybeSlot) {
      const rawSlot = maybeSlot !== undefined ? maybeSlot : phaseOrSlot;
      if (maybeSlot !== undefined && Number(phaseOrSlot) !== 2) return null;
      const canonical = normalizeSlotId(rawSlot) || resolveP2Slot(rawSlot);
      if (!canonical) return null;
      return bySlot.get(canonical) || null;
    },

    /**
     * Resolve an input frame or (buttonGroup, gesture) pair directly to a P2 attack.
     * @param {string | {attackSlot?: string, slotKey?: string, attackIdOverride?: string}} input
     */
    resolveInput(input) {
      if (!input) return null;
      if (typeof input === 'string') {
        return this.getById(input) || this.getBySlot(2, input);
      }
      if (input.attackIdOverride) {
        const direct = this.getById(input.attackIdOverride);
        if (direct) return direct;
      }
      const key = input.attackSlot || input.slotKey || input.slot;
      return key ? this.getBySlot(2, key) : null;
    },

    list(filterPhase = 2) {
      if (filterPhase && Number(filterPhase) !== 2) return [];
      return P2_SLOT_ORDER.map((slot) => bySlot.get(slot)).filter(Boolean);
    },

    size() {
      return bySlot.size;
    },

    getLoadedBespokeIds() {
      return Array.from(bespokeIds);
    },

    getFallbackIds() {
      return this.list().filter((a) => a.__isFallback).map((a) => a.id);
    },

    getHudLayout(device = 'kbm') {
      return getP2HudLayout(device);
    },

    /**
     * Headless-safe metadata export for @96 balance simulator & @51 WorkLink AI learning.
     */
    getSimMetadata() {
      return this.list().map((a) => ({
        id: a.id,
        name: a.name,
        slot: a.slot,
        charterSlot: a.charterSlot,
        category: a.category,
        windupSec: a.windupSec,
        activeSec: a.activeSec,
        recoverySec: a.recoverySec,
        cooldownSec: a.cooldownSec,
        heatCost: a.heatCost,
        overclockCost: a.overclockCost,
        minRange: a.minRange,
        maxRange: a.maxRange,
        holdWindow: a.holdWindow,
        isGrab: a.isGrab,
        isUnblockable: a.isUnblockable,
        isAntiHeal: a.isAntiHeal,
        isDelayedRollCatch: a.isDelayedRollCatch,
        isUltimate: a.isUltimate,
        worklinkTags: a.worklinkTags,
        maxHitDamage: (a.hitboxes || []).reduce((m, h) => Math.max(m, h.damage || 0), 0),
        totalHitDamage: (a.hitboxes || []).reduce((s, h) => s + (h.damage || 0), 0),
        staminaPressure: (a.hitboxes || []).reduce((s, h) => s + (h.staminaDamage || 0), 0),
        isBespoke: !a.__isFallback,
      }));
    },

    /**
     * Tick all persistent P2 attack hooks (orbital sawblades, lingering phantoms, floor waves).
     * Iterates canonical 12-slot list so aliased IDs never double-tick!
     */
    tickPersistent(rawCtx, dt) {
      const ctx = wrapAttackContext(rawCtx);
      for (const atk of this.list()) {
        if (typeof atk.onPersistentTick === 'function') {
          atk.onPersistentTick(ctx, dt);
        }
      }
    },

    /**
     * Instantiate optional Three.js visual controllers in the browser (never called in Node).
     * Fault-isolated per attack so 1 shader bug never breaks rendering.
     */
    createVisualControllers(THREE, renderCtx) {
      const visuals = new Map();
      if (!THREE || !renderCtx) return visuals;
      for (const atk of this.list()) {
        const factory = atk.createVisuals || atk.createVfx;
        if (typeof factory !== 'function') continue;
        try {
          const ctrl = factory(THREE, renderCtx, atk);
          if (ctrl) visuals.set(atk.id, { attack: atk, controller: ctrl });
        } catch (err) {
          loadErrors.push({
            source: atk.id,
            hook: 'createVisuals',
            message: err?.message || String(err),
            error: err,
          });
          if (typeof console !== 'undefined' && console.warn) {
            console.warn(`[P2Registry] createVisuals failed for ${atk.id}:`, err);
          }
        }
      }
      return visuals;
    },

    /**
     * Create a complete draw-call-budgeted, auto-culling, fault-isolated Three.js visual host
     * for all 12 Phase 2 attacks + automatic Silicon Seraph (@22) reactive wing/fan/halberd driving!
     */
    createVisualHost(THREE, renderCtx) {
      return createP2VisualHost(THREE, renderCtx, this);
    },

    /**
     * Mirror of P1 registry's mountAllVisuals(vfxManager, opts) so src/main.js (@5) and
     * src/render/vfx.js (@16) can register all 12 Phase 2 custom GLSL shaders in 1 call!
     */
    mountAllVisuals(vfxManager, opts = {}) {
      if (!vfxManager) return 0;
      if (typeof vfxManager.registerAttackRegistry === 'function') {
        vfxManager.registerAttackRegistry(this, opts);
        return this.size();
      }
      if (typeof vfxManager.registerPluginVisuals === 'function') {
        let count = 0;
        for (const atk of this.list()) {
          vfxManager.registerPluginVisuals(atk.id, atk, opts);
          count++;
        }
        return count;
      }
      return 0;
    },

    /** Built-in Singularity Flow controller (combo-branch cancels + anti-spam Resonance). */
    flow: new SingularityFlowController(),

    audit() {
      return auditP2Compliance(this);
    },
  };

  // Seed all 12 canonical P2 slots immediately with spec-compliant fallbacks
  for (const fb of createFallbackP2Attacks()) {
    const entry = MANIFEST_BY_ID.get(fb.id) || null;
    registry.register(fb, `fallback:${fb.id}`, entry);
  }

  return registry;
}

// ---------------------------------------------------------------------------
// Phase 2 Silicon Seraph (@22) Reactive Wing / Fan / Halberd Pose Presets
// ---------------------------------------------------------------------------

/**
 * Per-attack visual choreography presets mapped cleanly onto @22's src/boss/model-p2.js API:
 * setWingFormation('normal'|'cocoon'|'x_flare'|'hex_halo'|'maelstrom'|'shield'),
 * setWingSpread, setFanSpeed, setHalberdGlow, setTwinHalberd, setCoreCharge, setOverheat, setTelegraph.
 */
export const P2_SERAPH_POSE_PRESETS = Object.freeze({
  p2_frame_gen_combo: {
    WINDUP: { formation: 'x_flare', spread: 1.15, fan: 3.5, halberdGlow: 2.4, halberdHex: 0x4cff1a, twin: false, core: 0.6, overheat: 0.2, telegraph: 0.7, telegraphHex: 0x4cff1a },
    ACTIVE: { formation: 'x_flare', spread: 1.35, fan: 5.5, halberdGlow: 3.5, halberdHex: 0x00ffaa, twin: false, core: 0.9, overheat: 0.3, telegraph: 0.0 },
    RECOVERY: { formation: 'normal', spread: 0.95, fan: 2.0, halberdGlow: 1.1, halberdHex: 0xe6b84c, twin: false, core: 0.35, overheat: 0.25, telegraph: 0.0 },
  },
  p2_prism_cataclysm: {
    WINDUP: { formation: 'hex_halo', spread: 1.35, fan: 4.5, halberdGlow: 2.0, halberdHex: 0x4cff1a, twin: false, core: 1.2, overheat: 0.35, telegraph: 1.0, telegraphHex: 0x4cff1a },
    ACTIVE: { formation: 'hex_halo', spread: 1.5, fan: 6.5, halberdGlow: 2.8, halberdHex: 0x38f8c4, twin: false, core: 1.45, overheat: 0.55, telegraph: 0.0 },
    RECOVERY: { formation: 'normal', spread: 0.85, fan: 2.2, halberdGlow: 0.8, halberdHex: 0x4cff1a, twin: false, core: 0.3, overheat: 0.9, telegraph: 0.0 },
  },
  p2_fan_maelstrom: {
    WINDUP: { formation: 'maelstrom', spread: 1.25, fan: 7.5, halberdGlow: 1.6, halberdHex: 0xe6b84c, twin: false, core: 1.1, overheat: 0.5, telegraph: 1.1, telegraphHex: 0xe6b84c },
    ACTIVE: { formation: 'x_flare', spread: 1.6, fan: 8.0, halberdGlow: 3.2, halberdHex: 0xff5a1f, twin: false, core: 1.5, overheat: 1.2, telegraph: 0.0 },
    RECOVERY: { formation: 'normal', spread: 0.78, fan: 1.2, halberdGlow: 0.6, halberdHex: 0xff5a1f, twin: false, core: 0.2, overheat: 1.35, telegraph: 0.0 },
  },
  p2_wafer_judgment: {
    WINDUP: { formation: 'x_flare', spread: 1.4, fan: 4.8, halberdGlow: 3.0, halberdHex: 0xe6b84c, twin: true, core: 1.0, overheat: 0.4, telegraph: 1.2, telegraphHex: 0xe6b84c },
    ACTIVE: { formation: 'x_flare', spread: 1.55, fan: 6.2, halberdGlow: 3.5, halberdHex: 0xffc844, twin: true, core: 1.3, overheat: 0.75, telegraph: 0.0 },
    RECOVERY: { formation: 'normal', spread: 0.88, fan: 2.0, halberdGlow: 1.0, halberdHex: 0xe6b84c, twin: false, core: 0.3, overheat: 0.95, telegraph: 0.0 },
  },
  p2_matrix_meteor: {
    WINDUP: { formation: 'hex_halo', spread: 1.4, fan: 5.2, halberdGlow: 2.2, halberdHex: 0x4cff1a, twin: false, core: 1.15, overheat: 0.4, telegraph: 0.9, telegraphHex: 0x4cff1a },
    ACTIVE: { formation: 'hex_halo', spread: 1.55, fan: 6.8, halberdGlow: 2.9, halberdHex: 0x4cff1a, twin: false, core: 1.35, overheat: 0.65, telegraph: 0.0 },
    RECOVERY: { formation: 'normal', spread: 0.92, fan: 2.4, halberdGlow: 0.9, halberdHex: 0x4cff1a, twin: false, core: 0.35, overheat: 0.7, telegraph: 0.0 },
  },
  p2_reorg_grab: {
    WINDUP: { formation: 'cocoon', spread: 0.55, fan: 5.0, halberdGlow: 1.4, halberdHex: 0xff2a4b, twin: false, core: 1.2, overheat: 0.5, telegraph: 1.5, telegraphHex: 0xff2a4b },
    ACTIVE: { formation: 'x_flare', spread: 1.45, fan: 7.2, halberdGlow: 3.0, halberdHex: 0xff2a4b, twin: false, core: 1.4, overheat: 0.85, telegraph: 0.4, telegraphHex: 0xff2a4b },
    RECOVERY: { formation: 'normal', spread: 0.75, fan: 1.6, halberdGlow: 0.5, halberdHex: 0xff2a4b, twin: false, core: 0.15, overheat: 1.1, telegraph: 0.0 },
  },
  p2_monolith_prison: {
    WINDUP: { formation: 'shield', spread: 1.1, fan: 4.4, halberdGlow: 2.2, halberdHex: 0xe6b84c, twin: false, core: 1.0, overheat: 0.4, telegraph: 1.0, telegraphHex: 0xe6b84c },
    ACTIVE: { formation: 'hex_halo', spread: 1.5, fan: 6.4, halberdGlow: 3.1, halberdHex: 0x4cff1a, twin: false, core: 1.3, overheat: 0.75, telegraph: 0.0 },
    RECOVERY: { formation: 'normal', spread: 0.85, fan: 1.8, halberdGlow: 0.8, halberdHex: 0x4cff1a, twin: false, core: 0.25, overheat: 0.95, telegraph: 0.0 },
  },
  p2_prism_halos: {
    WINDUP: { formation: 'hex_halo', spread: 1.35, fan: 5.5, halberdGlow: 2.5, halberdHex: 0xe6b84c, twin: false, core: 1.05, overheat: 0.3, telegraph: 0.9, telegraphHex: 0x4cff1a },
    ACTIVE: { formation: 'hex_halo', spread: 1.45, fan: 6.0, halberdGlow: 2.4, halberdHex: 0x00ffaa, twin: false, core: 1.0, overheat: 0.4, telegraph: 0.0 },
    RECOVERY: { formation: 'normal', spread: 1.0, fan: 3.0, halberdGlow: 1.2, halberdHex: 0x00ffaa, twin: false, core: 0.45, overheat: 0.3, telegraph: 0.0 },
  },
  p2_thermal_floor: {
    WINDUP: { formation: 'x_flare', spread: 1.45, fan: 5.5, halberdGlow: 2.8, halberdHex: 0xff5a1f, twin: false, core: 1.2, overheat: 0.8, telegraph: 1.15, telegraphHex: 0xff5a1f },
    ACTIVE: { formation: 'x_flare', spread: 1.55, fan: 7.0, halberdGlow: 3.4, halberdHex: 0xff5a1f, twin: false, core: 1.4, overheat: 1.25, telegraph: 0.0 },
    RECOVERY: { formation: 'normal', spread: 0.8, fan: 1.4, halberdGlow: 0.6, halberdHex: 0xff5a1f, twin: false, core: 0.2, overheat: 1.4, telegraph: 0.0 },
  },
  p2_bandwidth_blink: {
    WINDUP: { formation: 'cocoon', spread: 0.65, fan: 6.2, halberdGlow: 2.6, halberdHex: 0x38f8c4, twin: false, core: 1.15, overheat: 0.35, telegraph: 1.0, telegraphHex: 0x38f8c4 },
    ACTIVE: { formation: 'x_flare', spread: 1.35, fan: 7.8, halberdGlow: 3.5, halberdHex: 0x4cff1a, twin: false, core: 1.4, overheat: 0.65, telegraph: 0.0 },
    RECOVERY: { formation: 'normal', spread: 0.88, fan: 2.2, halberdGlow: 0.9, halberdHex: 0x38f8c4, twin: false, core: 0.3, overheat: 0.8, telegraph: 0.0 },
  },
  p2_stock_skybeam: {
    WINDUP: { formation: 'hex_halo', spread: 1.35, fan: 5.0, halberdGlow: 2.8, halberdHex: 0x4cff1a, twin: false, core: 1.25, overheat: 0.45, telegraph: 1.1, telegraphHex: 0x4cff1a },
    ACTIVE: { formation: 'hex_halo', spread: 1.55, fan: 7.0, halberdGlow: 3.5, halberdHex: 0xe6b84c, twin: false, core: 1.45, overheat: 0.85, telegraph: 0.0 },
    RECOVERY: { formation: 'normal', spread: 0.82, fan: 1.5, halberdGlow: 0.7, halberdHex: 0x4cff1a, twin: false, core: 0.2, overheat: 1.15, telegraph: 0.0 },
  },
  p2_sovereign_supernova: {
    WINDUP: { formation: 'hex_halo', spread: 1.6, fan: 8.0, halberdGlow: 3.5, halberdHex: 0xe6b84c, twin: true, core: 1.5, overheat: 1.0, telegraph: 1.5, telegraphHex: 0xe6b84c },
    ACTIVE: { formation: 'x_flare', spread: 1.6, fan: 8.0, halberdGlow: 3.5, halberdHex: 0x4cff1a, twin: true, core: 1.5, overheat: 1.45, telegraph: 0.0 },
    RECOVERY: { formation: 'normal', spread: 0.68, fan: 0.8, halberdGlow: 0.4, halberdHex: 0xff5a1f, twin: false, core: 0.1, overheat: 1.5, telegraph: 0.0 },
  },
});

/**
 * Apply reactive Silicon Seraph wing/fan/halberd/core animations to @22's model-p2.js.
 * Safe no-op when model or methods aren't present (headless-safe!).
 */
export function applyP2SeraphPose(bossModelP2, bossState) {
  if (!bossModelP2 || !bossState || bossState.phase !== 2) return;
  const active = bossState.activeAttack;
  const heatNorm = Math.max(0, Math.min(1, Number(bossState.heat ?? bossState.overclock ?? 0) / 100));

  if (!active || !active.attackId) {
    bossModelP2.setWingFormation?.('normal', 0.12);
    bossModelP2.setWingSpread?.(1.0 + heatNorm * 0.18);
    bossModelP2.setFanSpeed?.(1.8 + heatNorm * 3.2);
    bossModelP2.setHalberdGlow?.(0.9 + heatNorm * 1.0, 0x4cff1a);
    bossModelP2.setTwinHalberd?.(false, 0.15);
    bossModelP2.setCoreCharge?.(0.3 + heatNorm * 0.5);
    bossModelP2.setOverheat?.(heatNorm > 0.75 ? (heatNorm - 0.75) * 4.0 : 0.0);
    bossModelP2.setTelegraph?.(0, 0x4cff1a);
    return;
  }

  const presetGroup = P2_SERAPH_POSE_PRESETS[active.attackId];
  const stage = active.stage || 'WINDUP';
  const preset = presetGroup?.[stage] || presetGroup?.ACTIVE;
  if (!preset) return;

  bossModelP2.setWingFormation?.(preset.formation, 0.22);
  bossModelP2.setWingSpread?.(preset.spread);
  bossModelP2.setFanSpeed?.(preset.fan);
  bossModelP2.setHalberdGlow?.(preset.halberdGlow, preset.halberdHex ?? 0x4cff1a);
  bossModelP2.setTwinHalberd?.(Boolean(preset.twin), 0.25);
  bossModelP2.setCoreCharge?.(preset.core);
  bossModelP2.setOverheat?.(Math.max(preset.overheat, heatNorm > 0.8 ? 1.0 : 0));
  bossModelP2.setTelegraph?.(preset.telegraph ?? 0, preset.telegraphHex ?? 0x4cff1a);
}

/**
 * Unified, auto-culling, draw-call-budgeted Three.js Visual Host for all 12 Phase 2 attacks.
 * Bridges EVERY calling convention cleanly:
 *   - ctrl.update(dt, simState)
 *   - attack.updateVisuals(THREE, ctrlOrCtx, simState, dt)
 *   - ctrl.handleEvent(ev)
 * Also hides idle attack roots (0 GPU draw calls when not firing!) and auto-drives @22 Seraph poses!
 *
 * @param {any} THREE
 * @param {{ scene: any, bossModel?: any, arena?: any, vfx?: any }} renderCtx
 * @param {ReturnType<typeof createP2AttackRegistrySync>} registry
 */
export function createP2VisualHost(THREE, renderCtx, registry) {
  const hostRoot = new THREE.Group();
  hostRoot.name = 'p2-attacks-visual-host';
  if (renderCtx?.scene && typeof renderCtx.scene.add === 'function') {
    renderCtx.scene.add(hostRoot);
  }

  /** @type {Map<string, { attack: any, ctrl: any, ctx: any, group: any, activeUntil: number, errorCount: number }>} */
  const entries = new Map();
  let simClock = 0;

  for (const atk of registry.list()) {
    const factory = atk.createVisuals || atk.createVfx;
    if (typeof factory !== 'function') continue;

    const subGroup = new THREE.Group();
    subGroup.name = `p2-vfx-${atk.id}`;
    subGroup.visible = false;
    hostRoot.add(subGroup);

    const ctx = {
      ...renderCtx,
      THREE,
      scene: subGroup, // isolate each attack's meshes inside its auto-culled subGroup!
      worldScene: renderCtx?.scene || hostRoot,
      rootGroup: subGroup,
    };

    try {
      const ctrl = factory(THREE, ctx, atk) || null;
      const obj = ctrl?.root || ctrl?.group || ctrl?.mesh || (ctrl?.isObject3D ? ctrl : null);
      if (obj && !obj.parent) {
        subGroup.add(obj);
      }
      entries.set(atk.id, { attack: atk, ctrl, ctx, group: subGroup, activeUntil: -1, errorCount: 0 });
    } catch (err) {
      registry.loadErrors.push({
        source: atk.id,
        hook: 'createP2VisualHost',
        message: err?.message || String(err),
        error: err,
      });
      hostRoot.remove(subGroup);
    }
  }

  const singularityAura = createSingularityAuraVisuals(THREE, { rootGroup: hostRoot });

  const PERSISTENT_LINGER_SEC = {
    p2_frame_gen_combo: 1.6,
    p2_prism_cataclysm: 1.5,
    p2_wafer_judgment: 3.5,
    p2_matrix_meteor: 5.5,
    p2_monolith_prison: 4.0,
    p2_prism_halos: 10.0,
    p2_thermal_floor: 4.5,
    p2_bandwidth_blink: 2.2,
    p2_stock_skybeam: 3.8,
    p2_sovereign_supernova: 3.0,
  };

  return {
    root: hostRoot,
    entries,
    singularityAura,

    /** Notify attack visual controllers of discrete sim/VFX events. */
    handleEvent(ev) {
      if (!ev) return;
      if (ev.type === SINGULARITY_EVENTS.ROUTE_TRIGGERED) {
        singularityAura.triggerFlash(ev.color || '#e6b84c', 0.6);
      } else if (ev.type === SINGULARITY_EVENTS.SPAM_COLLAPSE) {
        singularityAura.triggerFlash('#ff3344', 0.45);
      }
      for (const rec of entries.values()) {
        if (typeof rec.ctrl?.handleEvent === 'function') {
          try {
            rec.ctrl.handleEvent(ev);
          } catch {
            rec.errorCount++;
          }
        }
      }
    },

    /** Per-frame update: drives @22 Seraph poses + Singularity Aura + active/persistent attack visuals with auto-culling! */
    update(dt, simState) {
      const step = Math.min(0.05, Math.max(0, Number(dt || 0)));
      simClock += step;

      const boss = simState?.boss || null;
      const isP2 = boss?.phase === 2;
      hostRoot.visible = isP2;
      if (!isP2) return;

      if (renderCtx?.bossModel) {
        applyP2SeraphPose(renderCtx.bossModel, boss);
      }
      if (registry?.flow) {
        registry.flow.tick(step);
        singularityAura.update(step, simState, registry.flow.getSnapshot());
      }

      const activeId = boss?.activeAttack?.attackId || null;

      for (const [id, rec] of entries.entries()) {
        if (rec.errorCount >= 5) {
          rec.group.visible = false;
          continue;
        }
        const isCurrent = activeId === id;
        if (isCurrent) {
          rec.activeUntil = simClock + (PERSISTENT_LINGER_SEC[id] ?? 1.2);
        }
        const shouldShow = isCurrent || simClock <= rec.activeUntil;
        rec.group.visible = shouldShow;
        if (!shouldShow) continue;

        try {
          if (typeof rec.ctrl?.update === 'function') {
            rec.ctrl.update(step, simState);
          } else if (typeof rec.attack.updateVisuals === 'function') {
            rec.attack.updateVisuals(THREE, rec.ctrl || rec.ctx, simState, step);
          }
        } catch (err) {
          rec.errorCount++;
          if (rec.errorCount === 1) {
            registry.loadErrors.push({
              source: id,
              hook: 'visualHost.update',
              message: err?.message || String(err),
              error: err,
            });
          }
        }
      }
    },

    getStats() {
      let visibleGroups = 0;
      let totalErrors = 0;
      for (const rec of entries.values()) {
        if (rec.group.visible) visibleGroups++;
        totalErrors += rec.errorCount;
      }
      return {
        registered: entries.size,
        visibleGroups,
        totalErrors,
      };
    },

    dispose() {
      try {
        singularityAura.dispose();
      } catch {
        // ignore dispose error
      }
      for (const rec of entries.values()) {
        try {
          if (typeof rec.ctrl?.dispose === 'function') rec.ctrl.dispose();
          else if (typeof rec.attack.disposeVisuals === 'function') rec.attack.disposeVisuals(THREE, rec.ctrl || rec.ctx);
        } catch {
          // ignore dispose error
        }
      }
      entries.clear();
      if (hostRoot.parent) hostRoot.parent.remove(hostRoot);
    },
  };
}

/**
 * Load all 12 bespoke Phase 2 attack plugins in parallel into a fault-tolerant registry.
 * Safe in BOTH Node 24 headless sims AND browser Native ESM!
 *
 * @param {{ targetRegistry?: any }} [opts]
 */
export async function loadP2AttackRegistry(opts = {}) {
  const registry = createP2AttackRegistrySync();

  await Promise.all(
    P2_ATTACK_MANIFEST.map((entry) => registry.registerModule(entry.file, entry))
  );

  // Optionally mirror every normalized P2 attack into a parent AttackRegistry (e.g. gameEngine.attacksP2)
  if (opts?.targetRegistry && typeof opts.targetRegistry.register === 'function') {
    for (const atk of registry.list()) {
      opts.targetRegistry.register(atk, `p2_registry:${atk.id}`);
    }
  }

  return registry;
}

/**
 * Populate an existing shared AttackRegistry instance with all P2 attacks.
 * Convenient helper for src/main.js (@5) and src/sim/game-engine.js (@11).
 */
export async function registerP2AttacksInto(targetRegistry) {
  return loadP2AttackRegistry({ targetRegistry });
}

export default {
  phase: 2,
  P2_SLOTS,
  P2_SLOT_ORDER,
  P2_ATTACK_MANIFEST,
  P2_SERAPH_POSE_PRESETS,
  P2_COMBO_ROUTES,
  RESONANCE_TIERS,
  SINGULARITY_EVENTS,
  SLOT_ALIAS_TO_CANONICAL,
  resolveP2Slot,
  wrapAttackContext,
  normalizeP2Attack,
  getP2HudLayout,
  auditP2Compliance,
  applyP2SeraphPose,
  createP2VisualHost,
  SingularityFlowController,
  createSingularityAuraVisuals,
  createP2AttackRegistrySync,
  loadP2AttackRegistry,
  registerP2AttacksInto,
};
