/**
 * Unified Input System — Keyboard + Mouse & Standard Gamepad (1:1 Parity).
 * Owns: src/core/input.js (Session 13, @engine)
 *
 * Implements Session 3's LOCKED 6x2 TAP/HOLD + FEINT Boss Control Matrix
 * (notes/combat-controls-charter.md) while staying 100% forward/backward compatible
 * with src/contracts/constants.js (ATTACK_SLOTS) and src/contracts/combat.js (InputFrame).
 *
 * Pure-JS module with ZERO Three.js imports and guarded DOM access so headless Node
 * simulations and unit tests can import all pure helpers and even instantiate InputManager.
 */

import {
  ATTACK_SLOTS,
  BOSS_ACTION_STATE,
  COMBAT_TUNING,
  EVENTS,
  GAME_STATE,
  normalizeSlotId,
} from '../contracts/index.js';

// ============================================================================
// 1. CANONICAL 6x2 SLOT MAP & COMPATIBILITY ALIASES
// ============================================================================

export const SLOT_IDS = Object.freeze([
  'slot1',
  'slot2',
  'slot3',
  'slot4',
  'slot5',
  'slot6',
]);

/** Canonical 6x2 Charter slot keys -> Charter canonical enum names */
export const CANONICAL_SLOT_NAMES = Object.freeze({
  slot1_tap: 'STRIKE_TAP',
  slot1_hold: 'STRIKE_HOLD',
  slot2_tap: 'SLAM_TAP',
  slot2_hold: 'SLAM_HOLD',
  slot3_tap: 'KEYNOTE_TAP',
  slot3_hold: 'KEYNOTE_HOLD',
  slot4_tap: 'DEPLOY_TAP',
  slot4_hold: 'DEPLOY_HOLD',
  slot5_tap: 'EXEC_TAP',
  slot5_hold: 'EXEC_HOLD',
  slot6_tap: 'OVERCLOCK_TAP',
  slot6_hold: 'OVERCLOCK_HOLD',
});

/** Fallback mapping from canonical 6x2 names to legacy constants.js ATTACK_SLOTS keys */
const LEGACY_CONTRACT_KEY = Object.freeze({
  STRIKE_TAP: 'LIGHT_TAP',
  STRIKE_HOLD: 'LIGHT_HOLD',
  SLAM_TAP: 'HEAVY_TAP',
  SLAM_HOLD: 'HEAVY_FORWARD',
  KEYNOTE_TAP: 'RANGED_TAP',
  KEYNOTE_HOLD: 'RANGED_HOLD',
  DEPLOY_TAP: 'AREA_HOLD',
  DEPLOY_HOLD: 'HEAVY_HOLD',
  EXEC_TAP: 'GRAB',
  EXEC_HOLD: 'LIGHT_FORWARD',
  OVERCLOCK_TAP: 'AREA_TAP',
  OVERCLOCK_HOLD: 'ULTIMATE',
});

/** Bidirectional lookup to normalize ANY slot name (slotKey, canonical, or legacy) */
export const SLOT_ALIAS_MAP = Object.freeze({
  // Charter slotKey
  slot1_tap: 'STRIKE_TAP',
  slot1_hold: 'STRIKE_HOLD',
  slot2_tap: 'SLAM_TAP',
  slot2_hold: 'SLAM_HOLD',
  slot3_tap: 'KEYNOTE_TAP',
  slot3_hold: 'KEYNOTE_HOLD',
  slot4_tap: 'DEPLOY_TAP',
  slot4_hold: 'DEPLOY_HOLD',
  slot5_tap: 'EXEC_TAP',
  slot5_hold: 'EXEC_HOLD',
  slot6_tap: 'OVERCLOCK_TAP',
  slot6_hold: 'OVERCLOCK_HOLD',
  // Canonical names
  STRIKE_TAP: 'STRIKE_TAP',
  STRIKE_HOLD: 'STRIKE_HOLD',
  SLAM_TAP: 'SLAM_TAP',
  SLAM_HOLD: 'SLAM_HOLD',
  KEYNOTE_TAP: 'KEYNOTE_TAP',
  KEYNOTE_HOLD: 'KEYNOTE_HOLD',
  DEPLOY_TAP: 'DEPLOY_TAP',
  DEPLOY_HOLD: 'DEPLOY_HOLD',
  EXEC_TAP: 'EXEC_TAP',
  EXEC_HOLD: 'EXEC_HOLD',
  OVERCLOCK_TAP: 'OVERCLOCK_TAP',
  OVERCLOCK_HOLD: 'OVERCLOCK_HOLD',
  // Legacy constants.js names
  LIGHT_TAP: 'STRIKE_TAP',
  LIGHT_HOLD: 'STRIKE_HOLD',
  HEAVY_TAP: 'SLAM_TAP',
  HEAVY_FORWARD: 'SLAM_HOLD',
  RANGED_TAP: 'KEYNOTE_TAP',
  RANGED_HOLD: 'KEYNOTE_HOLD',
  AREA_HOLD: 'DEPLOY_TAP',
  HEAVY_HOLD: 'DEPLOY_HOLD',
  GRAB: 'EXEC_TAP',
  LIGHT_FORWARD: 'EXEC_HOLD',
  AREA_TAP: 'OVERCLOCK_TAP',
  ULTIMATE: 'OVERCLOCK_HOLD',
});

/**
 * Normalize any slot identifier ('slot1_tap', 'LIGHT_TAP', 'STRIKE_TAP') to canonical 'STRIKE_TAP'..'OVERCLOCK_HOLD'.
 * @param {string | null | undefined} name
 * @returns {string | null}
 */
export function normalizeSlotName(name) {
  if (!name) return null;
  if (typeof normalizeSlotId === 'function') {
    const fromContract = normalizeSlotId(name);
    if (fromContract) return fromContract;
  }
  return SLOT_ALIAS_MAP[name] || SLOT_ALIAS_MAP[String(name).toUpperCase()] || null;
}

/**
 * Resolve a Charter slotKey ('slot1_tap') to the active ATTACK_SLOTS enum value in src/contracts/constants.js.
 * Works both before and after constants.js adopts STRIKE_TAP..OVERCLOCK_HOLD.
 * @param {string | null} slotKey
 * @returns {string | null}
 */
export function resolveContractAttackSlot(slotKey) {
  if (!slotKey) return null;
  const canonical = CANONICAL_SLOT_NAMES[slotKey] || normalizeSlotName(slotKey);
  if (!canonical) return null;
  if (ATTACK_SLOTS && canonical in ATTACK_SLOTS) {
    return ATTACK_SLOTS[canonical];
  }
  const legacyKey = LEGACY_CONTRACT_KEY[canonical];
  if (ATTACK_SLOTS && legacyKey && legacyKey in ATTACK_SLOTS) {
    return ATTACK_SLOTS[legacyKey];
  }
  return canonical;
}

// ============================================================================
// 2. CANONICAL BINDINGS & UI PROMPT TABLES (CONSUMED BY @24 HUD & @79 MENUS)
// ============================================================================

/** Standard W3C Gamepad button indices (matches Chrome & shot simulated pad) */
export const GP_BUTTON = Object.freeze({
  A: 0,
  B: 1,
  X: 2,
  Y: 3,
  LB: 4,
  RB: 5,
  LT: 6,
  RT: 7,
  BACK: 8,
  START: 9,
  LS: 10,
  RS: 11,
  UP: 12,
  DOWN: 13,
  LEFT: 14,
  RIGHT: 15,
});

/** Complete binding reference for KB+M and Gamepad (single source of truth for HUD & Menus) */
export const BINDING_TABLE = Object.freeze({
  move: Object.freeze({
    id: 'move',
    name: 'Move / Steer Attack',
    kbm: 'WASD',
    kbmAlt: 'Arrows',
    gamepad: 'L-Stick',
    gamepadAlt: null,
    desc: 'Roll chair / glide & steer active attacks live',
  }),
  camera: Object.freeze({
    id: 'camera',
    name: 'Camera Orbit',
    kbm: 'Mouse',
    kbmAlt: null,
    gamepad: 'R-Stick',
    gamepadAlt: null,
    desc: 'Soft orbit around behind-boss lock-on',
  }),
  lockOn: Object.freeze({
    id: 'lockOn',
    name: 'Lock-On Recenter',
    kbm: 'Tab',
    kbmAlt: 'MMB',
    gamepad: 'RS',
    gamepadAlt: null,
    desc: 'Toggle or recenter lock-on camera',
  }),
  slot1: Object.freeze({
    id: 'slot1',
    name: 'STRIKE',
    kbm: 'LMB',
    kbmAlt: 'J',
    gamepad: 'RB',
    gamepadAlt: null,
    tapSlot: 'STRIKE_TAP',
    holdSlot: 'STRIKE_HOLD',
    p1Tap: 'Flat-Org Swivel Combo',
    p1Hold: 'Spinning Chair Cleave',
    p2Tap: '4x Frame-Gen Phantom Combo',
    p2Hold: 'Six-Wing Cooling Maelstrom',
    p1TapDesc: '3-hit combo (hold Hit 2/3 to delay)',
    p1HoldDesc: 'Delayed 360° centrifugal roll-catcher',
    p2TapDesc: '3 delayed AI afterimage slashes',
    p2HoldDesc: 'Suction vortex into 360° thermal blast',
  }),
  slot2: Object.freeze({
    id: 'slot2',
    name: 'SLAM',
    kbm: 'RMB',
    kbmAlt: 'K',
    gamepad: 'RT',
    gamepadAlt: null,
    tapSlot: 'SLAM_TAP',
    holdSlot: 'SLAM_HOLD',
    p1Tap: 'The Oven Pull',
    p1Hold: 'Hockey-Stick Keynote Slam',
    p2Tap: 'Wafer-Halberd Cross-Judgment',
    p2Hold: 'Thermal Throttling Floor',
    p1TapDesc: 'GPU slab slam + thermal shock-ring',
    p1HoldDesc: 'Steerable exponential bar-chart surge',
    p2TapDesc: 'Twin wafer X-cleave + magma fissures',
    p2HoldDesc: 'Shifting superheated triangular floor grid',
  }),
  slot3: Object.freeze({
    id: 'slot3',
    name: 'KEYNOTE',
    kbm: 'Q',
    kbmAlt: null,
    gamepad: 'X',
    gamepadAlt: null,
    tapSlot: 'KEYNOTE_TAP',
    holdSlot: 'KEYNOTE_HOLD',
    p1Tap: 'Silicon Wafer Discus',
    p1Hold: 'Keynote Laser Sweep',
    p2Tap: 'Prism-Core Orbital Sawblades',
    p2Hold: 'Ray-Traced Prism Cataclysm',
    p1TapDesc: 'Curvable golden wafer boomerang',
    p1HoldDesc: 'Anti-heal laser sweep + delayed detonation',
    p2TapDesc: '6 persistent orbiting silicon sawblades',
    p2HoldDesc: 'Rotating crystal arena laser web',
  }),
  slot4: Object.freeze({
    id: 'slot4',
    name: 'DEPLOY',
    kbm: 'E',
    kbmAlt: null,
    gamepad: 'Y',
    gamepadAlt: null,
    tapSlot: 'DEPLOY_TAP',
    holdSlot: 'DEPLOY_HOLD',
    p1Tap: 'Liquid-Coolant Arc & Ignite',
    p1Hold: 'Server Rack Drop',
    p2Tap: 'Rack-Scale Monolith Prison',
    p2Hold: 'Stock-Split Sky-Beam ("$10T")',
    p1TapDesc: 'Conductive coolant puddles + chain spark',
    p1HoldDesc: '3 staggered overhead monolith server racks',
    p2TapDesc: 'Collapsing liquid-cooled pillar cage',
    p2HoldDesc: 'Tracking orbital beam + candlestick pillars',
  }),
  slot5: Object.freeze({
    id: 'slot5',
    name: 'EXEC',
    kbm: 'F',
    kbmAlt: 'Shift',
    gamepad: 'B',
    gamepadAlt: null,
    tapSlot: 'EXEC_TAP',
    holdSlot: 'EXEC_HOLD',
    p1Tap: 'Pink-Slip Grab',
    p1Hold: 'Caster Drift Bulldoze',
    p2Tap: 'Overclock Singularity Grab',
    p2Hold: 'Bandwidth Blink Triple-Pierce',
    p1TapDesc: 'Unblockable command grab → TERMINATED slam',
    p1HoldDesc: 'Steerable chair charge + furniture shrapnel',
    p2TapDesc: 'Blink-behind anti-heal wireframe grab',
    p2HoldDesc: '3 steerable optical-fiber blink slashes',
  }),
  slot6: Object.freeze({
    id: 'slot6',
    name: 'OVERCLOCK',
    kbm: 'R',
    kbmAlt: null,
    gamepad: 'LB',
    gamepadAlt: null,
    tapSlot: 'OVERCLOCK_TAP',
    holdSlot: 'OVERCLOCK_HOLD',
    p1Tap: '"More You Buy" Barrage',
    p1Hold: 'Pneumatic Floor Quake',
    p2Tap: 'Matrix-Core Meteor Rain',
    p2Hold: 'Sovereign Supernova',
    p1TapDesc: 'Homing GPU-crate arena carpet salvo',
    p1HoldDesc: 'P1 Ultimate: 3-ring marble quake',
    p2TapDesc: '3-wave emerald matrix-cube bombardment',
    p2HoldDesc: 'P2 Ultimate: solar burst + spiral beams',
  }),
  organizer1: Object.freeze({
    id: 'organizer1',
    name: 'Mute All',
    kbm: '1',
    kbmAlt: null,
    gamepad: 'D-Left',
    gamepadAlt: null,
    desc: 'WorkLink Organizer Privilege: Mute All',
  }),
  organizer2: Object.freeze({
    id: 'organizer2',
    name: 'Share Slide',
    kbm: '2',
    kbmAlt: null,
    gamepad: 'D-Down',
    gamepadAlt: null,
    desc: 'WorkLink Organizer Privilege: Share Slide',
  }),
  organizer3: Object.freeze({
    id: 'organizer3',
    name: 'Record Call',
    kbm: '3',
    kbmAlt: null,
    gamepad: 'D-Right',
    gamepadAlt: null,
    desc: 'WorkLink Organizer Privilege: Record Meeting',
  }),
  taunt: Object.freeze({
    id: 'taunt',
    name: 'Keynote Taunt',
    kbm: 'T',
    kbmAlt: null,
    gamepad: 'D-Up',
    gamepadAlt: null,
    desc: 'Bait employees & spike WorkLink crowd reaction',
  }),
  feint: Object.freeze({
    id: 'feint',
    name: 'Feint / Cancel',
    kbm: 'Space',
    kbmAlt: 'C',
    gamepad: 'LT',
    gamepadAlt: 'A',
    desc: 'Cancel early windup to bait dodges & break WorkLink AI reads',
  }),
  pause: Object.freeze({
    id: 'pause',
    name: 'Pause / Menu',
    kbm: 'Esc',
    kbmAlt: null,
    gamepad: 'START',
    gamepadAlt: null,
    desc: 'Pause, Controls & Practice Mode',
  }),
  help: Object.freeze({
    id: 'help',
    name: 'Moveset Sheet',
    kbm: 'H',
    kbmAlt: 'F1',
    gamepad: 'BACK',
    gamepadAlt: null,
    desc: 'Toggle quick moveset reference',
  }),
  skip: Object.freeze({
    id: 'skip',
    name: 'Skip Cutscene',
    kbm: 'Hold Space',
    kbmAlt: 'Esc',
    gamepad: 'Hold A',
    gamepadAlt: 'B',
    desc: 'Skip seen cinematic (0.5s hold or quick press Esc/B)',
  }),
  rematch: Object.freeze({
    id: 'rematch',
    name: 'Instant Rematch',
    kbm: 'Space',
    kbmAlt: 'Enter / R',
    gamepad: 'A',
    gamepadAlt: 'X',
    desc: 'Jump straight back into the fight',
  }),
  uiConfirm: Object.freeze({
    id: 'uiConfirm',
    name: 'Select',
    kbm: 'Enter',
    kbmAlt: 'Space',
    gamepad: 'A',
    gamepadAlt: null,
    desc: 'Confirm menu item',
  }),
  uiBack: Object.freeze({
    id: 'uiBack',
    name: 'Back',
    kbm: 'Esc',
    kbmAlt: 'Backspace',
    gamepad: 'B',
    gamepadAlt: null,
    desc: 'Return / close overlay',
  }),
});

/**
 * Get the live device-appropriate prompt glyph for any action/slot ID.
 * @param {string} actionId
 * @param {'kbm' | 'gamepad'} [device='kbm']
 */
export function getPromptForAction(actionId, device = 'kbm') {
  const entry = BINDING_TABLE[actionId];
  if (!entry) {
    return { id: actionId, primary: '', alt: null, label: '', device };
  }
  const isPad = device === 'gamepad';
  const primary = isPad ? entry.gamepad : entry.kbm;
  const alt = isPad ? entry.gamepadAlt : entry.kbmAlt;
  return {
    id: entry.id,
    name: entry.name,
    primary,
    alt,
    label: primary,
    device: isPad ? 'gamepad' : 'kbm',
  };
}

/**
 * Build a live phase-aware 6x2 combat slot guide for @24 Boss HUD & @79 Controls Menu.
 * @param {1 | 2} [phase=1]
 * @param {'kbm' | 'gamepad'} [device='kbm']
 */
export function getBindingGuide(phase = 1, device = 'kbm') {
  const isP2 = phase === 2;
  const isPad = device === 'gamepad';
  return SLOT_IDS.map((slotId) => {
    const b = BINDING_TABLE[slotId];
    return {
      slotId,
      name: b.name,
      glyph: isPad ? b.gamepad : b.kbm,
      altGlyph: isPad ? b.gamepadAlt : b.kbmAlt,
      tapSlot: b.tapSlot,
      holdSlot: b.holdSlot,
      tapContractSlot: resolveContractAttackSlot(`${slotId}_tap`),
      holdContractSlot: resolveContractAttackSlot(`${slotId}_hold`),
      tapName: isP2 ? b.p2Tap : b.p1Tap,
      holdName: isP2 ? b.p2Hold : b.p1Hold,
      tapDesc: isP2 ? b.p2TapDesc : b.p1TapDesc,
      holdDesc: isP2 ? b.p2HoldDesc : b.p1HoldDesc,
    };
  });
}

// ============================================================================
// 3. PURE HEADLESS MATH & GEOMETRY HELPERS (SAFE IN NODE 24)
// ============================================================================

/**
 * Smooth radial deadzone + non-linear response curve for analog sticks.
 * @param {number} x
 * @param {number} y
 * @param {number} [deadzone=0.15]
 * @param {number} [outer=0.95]
 * @param {number} [curve=1.3]
 * @returns {{x: number, y: number, mag: number}}
 */
export function applyRadialDeadzone(x, y, deadzone = 0.15, outer = 0.95, curve = 1.3) {
  const rawMag = Math.hypot(x, y);
  if (rawMag <= deadzone || !Number.isFinite(rawMag)) {
    return { x: 0, y: 0, mag: 0 };
  }
  const span = Math.max(0.05, outer - deadzone);
  const norm = Math.min(1, (rawMag - deadzone) / span);
  const curved = Math.pow(norm, curve);
  const scale = curved / rawMag;
  return {
    x: x * scale,
    y: y * scale,
    mag: curved,
  };
}

/**
 * Convert screen/stick movement (moveX right+, moveY forward+) into world XZ using @14's camera basis.
 * @param {number} moveX
 * @param {number} moveY
 * @param {{forward: {x: number, z: number}, right: {x: number, z: number}} | null} [cameraBasis]
 * @returns {{x: number, z: number, mag: number}}
 */
export function computeCameraRelativeMove(moveX, moveY, cameraBasis = null) {
  const mag = Math.min(1, Math.hypot(moveX, moveY));
  if (mag < 1e-4) return { x: 0, z: 0, mag: 0 };
  let nx = moveX;
  let ny = moveY;
  const rawLen = Math.hypot(moveX, moveY);
  if (rawLen > 1) {
    nx /= rawLen;
    ny /= rawLen;
  }
  if (!cameraBasis || !cameraBasis.forward || !cameraBasis.right) {
    return { x: nx, z: ny, mag };
  }
  const wx = cameraBasis.right.x * nx + cameraBasis.forward.x * ny;
  const wz = cameraBasis.right.z * nx + cameraBasis.forward.z * ny;
  const wLen = Math.hypot(wx, wz);
  if (wLen < 1e-5) return { x: 0, z: 0, mag: 0 };
  return {
    x: (wx / wLen) * mag,
    z: (wz / wLen) * mag,
    mag,
  };
}

/**
 * Compute directional alignment ('forward' | 'back' | 'neutral') relative to boss -> target XZ vector.
 * @param {{x: number, z: number}} worldMove
 * @param {{x: number, z: number} | null} bossPos
 * @param {{x: number, z: number} | null} targetPos
 * @returns {'forward' | 'back' | 'neutral'}
 */
export function computeTargetRelativeDirection(worldMove, bossPos, targetPos) {
  if (!worldMove || !bossPos || !targetPos) return 'neutral';
  const mLen = Math.hypot(worldMove.x, worldMove.z);
  if (mLen < 0.25) return 'neutral';
  const dx = targetPos.x - bossPos.x;
  const dz = targetPos.z - bossPos.z;
  const dLen = Math.hypot(dx, dz);
  if (dLen < 1e-4) return 'neutral';
  const dot = (worldMove.x / mLen) * (dx / dLen) + (worldMove.z / mLen) * (dz / dLen);
  if (dot > 0.45) return 'forward';
  if (dot < -0.45) return 'back';
  return 'neutral';
}

/**
 * Create a clean, zeroed-out InputFrame matching BOTH src/contracts/combat.js and Charter Sec 4.
 * @param {'kbm' | 'gamepad'} [device='kbm']
 */
export function createRichInputFrame(device = 'kbm') {
  return {
    // Canonical src/contracts/combat.js InputFrame fields
    moveX: 0,
    moveY: 0,
    cameraYawDelta: 0,
    cameraPitchDelta: 0,
    attackSlot: null,
    attackIdOverride: null,
    attackHeld: false,
    feintPressed: false,
    lockTogglePressed: false,
    skipPressed: false,
    pausePressed: false,
    device,

    // Charter Sec 4 + BossController + HUD + UI extensions
    moveZ: 0,
    worldMoveX: undefined,
    worldMoveZ: undefined,
    moveMag: 0,
    cameraYaw: undefined,
    aimYaw: 0,
    directSlot: null,
    directAttackId: null,
    slot: null,
    requestedSlot: null,
    slotKey: null,
    slotId: null,
    gesture: null,
    canonicalSlot: null,
    isHeld: false,
    isHolding: false,
    activeHoldSlot: null,
    holdingAction: '',
    holdProgress: 0,
    holdRatio: 0,
    holdDuration: 0,
    holdExcessSec: 0,
    justReleased: false,
    holdReleaseRequested: false,
    releasedSlot: null,
    anticipatingSlot: null,
    chargeProgress: 0,
    feint: false,
    rawButtons: {
      strike: false,
      slam: false,
      keynote: false,
      deploy: false,
      exec: false,
      overclock: false,
    },
    activeDevice: device,
    inputMode: device,
    skipCinematic: false,
    skipHeld: false,
    skipProgress: 0,
    helpTogglePressed: false,
    rematchPressed: false,
    organizerAction: null, // 1 (Mute All) | 2 (Share Slide) | 3 (Record Call)
    tauntPressed: false,   // T / D-Down Keynote Taunt (@8)
    zoomDelta: 0,
    pointerLocked: false,
    gamepadConnected: false,
    gamepadName: null,
    ui: {
      navX: 0,
      navY: 0,
      up: false,
      down: false,
      left: false,
      right: false,
      confirm: false,
      back: false,
      tabPrev: false,
      tabNext: false,
    },
    buffered: null,
  };
}

// ============================================================================
// 4. DUAL-RUMBLE HAPTIC PRESETS
// ============================================================================

export const RUMBLE_PRESETS = Object.freeze({
  lightHit: Object.freeze({ strong: 0.25, weak: 0.45, durationMs: 75 }),
  heavyHit: Object.freeze({ strong: 0.72, weak: 0.55, durationMs: 145 }),
  rollCatch: Object.freeze({ strong: 0.85, weak: 0.80, durationMs: 165 }),
  grab: Object.freeze({ strong: 0.90, weak: 0.60, durationMs: 210 }),
  guardBreak: Object.freeze({ strong: 0.88, weak: 0.75, durationMs: 180 }),
  healIntercept: Object.freeze({ strong: 0.80, weak: 0.90, durationMs: 170 }),
  chairDrift: Object.freeze({ strong: 0.18, weak: 0.35, durationMs: 90 }),
  feint: Object.freeze({ strong: 0.12, weak: 0.30, durationMs: 55 }),
  bossDamaged: Object.freeze({ strong: 0.45, weak: 0.35, durationMs: 110 }),
  thermalThrottle: Object.freeze({ strong: 0.55, weak: 0.70, durationMs: 240 }),
  phase2Shatter: Object.freeze({ strong: 1.0, weak: 1.0, durationMs: 420 }),
  killBlow: Object.freeze({ strong: 1.0, weak: 0.90, durationMs: 320 }),
});

// ============================================================================
// 5. INTERNAL CONSTANTS & KEY MAPS
// ============================================================================

const UI_STATES = new Set([
  GAME_STATE.BOOT,
  GAME_STATE.MENU,
  GAME_STATE.PAUSED,
  GAME_STATE.CINEMATIC_VICTORY,
  GAME_STATE.CINEMATIC_DEFEAT,
  'PRACTICE_SETUP',
  'VICTORY',
  'DEFEAT',
]);

const CINEMATIC_STATES = new Set([
  GAME_STATE.CINEMATIC_OPENING,
  GAME_STATE.EMPLOYEE_ENTRANCE,
  GAME_STATE.CINEMATIC_PHASE2,
  GAME_STATE.EMPLOYEE_FINISHER,
  GAME_STATE.CINEMATIC_VICTORY,
  GAME_STATE.CINEMATIC_DEFEAT,
  'OPENING',
  'ENTRANCE',
  'PHASE2_CINEMA',
  'FINISHER',
  'VICTORY',
  'DEFEAT',
]);

const COMBAT_STATES = new Set([
  GAME_STATE.FIGHTING,
  'FIGHT',
  'FIGHTING',
  'PRACTICE_FIGHT',
]);

const BUSY_BOSS_STATES = new Set([
  BOSS_ACTION_STATE.WINDUP,
  BOSS_ACTION_STATE.ACTIVE,
  BOSS_ACTION_STATE.RECOVERY,
  BOSS_ACTION_STATE.GRAB_HOLD,
  BOSS_ACTION_STATE.STAGGERED,
  BOSS_ACTION_STATE.TRANSFORMING,
  BOSS_ACTION_STATE.DEAD,
]);

/** Keyboard codes whose default browser action should be suppressed during gameplay */
const PREVENT_DEFAULT_CODES = new Set([
  'Space',
  'Tab',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'F1',
]);

/**
 * KeyCode -> Slot ID mapping (Charter 2.1 — ZERO collision with 1/2/3 Organizer Privileges, T Taunt, F3 X-Ray, F9 Photo Mode).
 * Primary KB+M: LMB (J), RMB (K), Q, E, F|Shift, R.
 */
const KEY_TO_SLOT = Object.freeze({
  KeyJ: 'slot1',
  KeyK: 'slot2',
  KeyQ: 'slot3',
  KeyE: 'slot4',
  KeyF: 'slot5',
  ShiftLeft: 'slot5',
  ShiftRight: 'slot5',
  KeyR: 'slot6',
});

/** Mouse button index -> Slot ID */
const MOUSE_TO_SLOT = Object.freeze({
  0: 'slot1', // LMB -> STRIKE
  2: 'slot2', // RMB -> SLAM
});

/** Gamepad button index -> Slot ID (Charter 2.1: RB, RT, X, Y, B, LB) */
const GP_TO_SLOT = Object.freeze({
  [GP_BUTTON.RB]: 'slot1',
  [GP_BUTTON.RT]: 'slot2',
  [GP_BUTTON.X]: 'slot3',
  [GP_BUTTON.Y]: 'slot4',
  [GP_BUTTON.B]: 'slot5',
  [GP_BUTTON.LB]: 'slot6',
});

const INTERACTIVE_UI_SELECTOR =
  'button, a, input, select, textarea, label, [role="button"], [data-ui-interactive], [data-testid]';

const BASE_MOUSE_RAD_PER_PX = 0.0024;
const BASE_GAMEPAD_LOOK_RAD_PER_SEC = 2.6;
const KEYBIND_STORAGE_KEY = 'clean.overclocked_keybinds_v1';

const DEFAULT_SETTINGS = Object.freeze({
  mouseSensitivity: 1.0,     // 0.3..2.0 multiplier (matches menus.js!) OR <0.05 raw rad/px
  gamepadLookSensitivity: 1.0, // multiplier on BASE_GAMEPAD_LOOK_RAD_PER_SEC (or >0.5 raw if >5)
  invertY: false,
  vibrationEnabled: true,
  controlPromptMode: 'auto', // 'auto' | 'kbm' | 'gamepad' (matches menus.js!)
  deadzone: 0.15,
  tapHoldThresholdSec: null, // null -> reads live COMBAT_TUNING.holdThresholdSec (fallback 0.26s)
  inputBufferSec: null,      // null -> reads live COMBAT_TUNING.inputBufferSec (fallback 0.22s)
  skipHoldSec: 0.5,
  autoPointerLock: true,
});

// ============================================================================
// 6. INPUT MANAGER CLASS
// ============================================================================

export class InputManager {
  /**
   * @param {Object} [opts]
   * @param {HTMLCanvasElement | null} [opts.canvas]
   * @param {import('../contracts/events.js').EventBus | null} [opts.eventBus]
   * @param {Window | null} [opts.targetWindow]
   * @param {Document | null} [opts.targetDocument]
   * @param {Partial<typeof DEFAULT_SETTINGS>} [opts.settings]
   */
  constructor(opts = {}) {
    this._win = opts.targetWindow ?? (typeof window !== 'undefined' ? window : null);
    this._doc = opts.targetDocument ?? (typeof document !== 'undefined' ? document : null);
    this._canvas = opts.canvas ?? null;
    this._eventBus = opts.eventBus ?? null;

    this._settings = { ...DEFAULT_SETTINGS, ...(opts.settings || {}) };

    // Mutable runtime key-to-slot map (supports live custom keybind remapping + localStorage persistence)
    this._keyToSlot = { ...KEY_TO_SLOT };
    this._loadSavedKeybinds();

    // Live device mode ('kbm' | 'gamepad')
    /** @type {'kbm' | 'gamepad'} */
    this._activeDevice =
      this._settings.controlPromptMode === 'gamepad' ? 'gamepad' : 'kbm';
    /** @type {Set<(device: 'kbm' | 'gamepad') => void>} */
    this._deviceListeners = new Set();
    /** @type {Set<(ev: any) => void>} */
    this._uiListeners = new Set();

    // Lifecycle & scene context
    this._attached = false;
    this._suspended = false;
    this._sceneState = opts.sceneState || GAME_STATE.MENU;
    /** @type {Array<() => void>} */
    this._busUnsubs = [];
    this._combatCtx = {
      inLightCombo: false,
      isBossCharging: false,
      bossActionState: BOSS_ACTION_STATE.IDLE,
      bossYaw: 0,
      cameraBasis: null,
      canSkipCinematic: true,
    };

    // Keyboard & Mouse state (with SOCD last-input-priority timestamps!)
    /** @type {Set<string>} */
    this._keysDown = new Set();
    /** @type {Map<string, number>} */
    this._keyPressOrder = new Map();
    this._pressOrderSeq = 0;
    /** @type {Set<number>} */
    this._mouseDown = new Set();
    this._mouseDeltaX = 0;
    this._mouseDeltaY = 0;
    this._wheelDelta = 0;
    this._mouseMoveSwitchAccum = 0;
    this._pointerLocked = false;
    this._lastMouseDragActive = false;
    this._lastMouseClientX = 0;
    this._lastMouseClientY = 0;

    // Gamepad raw state (ALWAYS polled unconditionally via navigator.getGamepads!)
    this._gpConnected = false;
    this._gpIndex = -1;
    this._gpName = null;
    this._gpButtonsPrev = new Array(16).fill(false);
    this._gpButtonsCurr = new Array(16).fill(false);
    this._gpTriggerLatched = { lt: false, rt: false };
    this._gpWasInCombat = false;
    this._gpBackHeld = false;
    this._gpLeftStick = { x: 0, y: 0, mag: 0 };
    this._gpRightStick = { x: 0, y: 0, mag: 0 };

    // Per-slot unified Tap / Hold state machine (combines KB, Mouse & Gamepad cleanly!)
    /** @type {Record<string, {
     *   down: boolean,
     *   kbDown: boolean,
     *   mouseDown: boolean,
     *   gpDown: boolean,
     *   startedInCombat: boolean,
     *   holdSec: number,
     *   holdFired: boolean,
     *   comboImmediateFired: boolean
     * }>} */
    this._slots = {};
    for (const id of SLOT_IDS) {
      this._slots[id] = {
        down: false,
        kbDown: false,
        mouseDown: false,
        gpDown: false,
        startedInCombat: false,
        holdSec: 0,
        holdFired: false,
        comboImmediateFired: false,
      };
    }

    // Track most-recently-active held slot for live Margit hold-delay telemetry
    /** @type {string | null} */
    this._activeHoldSlot = null;
    this._lastReleasedSlot = null;
    this._lastReleasedHoldSec = 0;

    // Attack input buffer (220ms default)
    /** @type {{
     *   slotKey: string,
     *   slotId: string,
     *   gesture: 'tap' | 'hold',
     *   canonicalSlot: string,
     *   attackSlot: string,
     *   attackIdOverride: string | null,
     *   ageSec: number,
     *   ttlSec: number,
     *   consumed: boolean
     * } | null} */
    this._buffer = null;

    // Edge-triggered pending latches (cleared cleanly when consumed by a sim tick)
    this._edges = {
      feintPressed: false,
      lockTogglePressed: false,
      pausePressed: false,
      helpTogglePressed: false,
      skipPressed: false,
      rematchPressed: false,
      organizerAction: null,
      tauntPressed: false,
      justReleased: false,
      releasedSlot: null,
      releasedHoldSec: 0,
      uiConfirm: false,
      uiBack: false,
      uiTabPrev: false,
      uiTabNext: false,
      uiNavX: 0,
      uiNavY: 0,
    };

    // Hold-to-skip cinematic progress (0.5s hold Space / A)
    this._skipHeld = false;
    this._skipHoldSec = 0;
    this._skipFiredForHold = false;

    // UI navigation repeat timer (smooth menu browsing on stick / D-Pad / keys)
    this._uiRepeatDirX = 0;
    this._uiRepeatDirY = 0;
    this._uiRepeatTimer = 0;
    this._uiRepeatInitial = true;

    // Synthetic override for QA / Headless Node / Practice Demos
    this._syntheticOverride = null;

    // Clock & poll tracking
    this._polledThisStep = false;
    this._lastFrame = createRichInputFrame('kbm');

    // Bound DOM handlers
    this._bound = {
      onKeyDown: (e) => this._handleKeyDown(e),
      onKeyUp: (e) => this._handleKeyUp(e),
      onMouseDown: (e) => this._handleMouseDown(e),
      onMouseUp: (e) => this._handleMouseUp(e),
      onMouseMove: (e) => this._handleMouseMove(e),
      onWheel: (e) => this._handleWheel(e),
      onContextMenu: (e) => this._handleContextMenu(e),
      onPointerLockChange: () => this._handlePointerLockChange(),
      onBlur: () => this._handleBlur(),
      onVisibilityChange: () => {
        if (this._doc?.hidden) this._handleBlur();
      },
      onGamepadDisconnected: (e) => {
        if (e?.gamepad?.index === this._gpIndex) {
          this._resetGamepadState();
        }
      },
    };

    if (this._canvas || (this._win && opts.autoAttach !== false)) {
      this.attach(this._canvas);
    }
  }

  // --------------------------------------------------------------------------
  // PUBLIC GETTERS & SUBSCRIPTIONS
  // --------------------------------------------------------------------------

  get activeDevice() {
    return this._activeDevice;
  }

  get device() {
    return this._activeDevice;
  }

  get isGamepadConnected() {
    return this._gpConnected;
  }

  get isPointerLocked() {
    return this._pointerLocked;
  }

  /** @param {(device: 'kbm' | 'gamepad') => void} fn */
  onDeviceChange(fn) {
    if (typeof fn !== 'function') return () => {};
    this._deviceListeners.add(fn);
    return () => this._deviceListeners.delete(fn);
  }

  /** @param {(ev: {type: string, dir?: string, device: 'kbm'|'gamepad'}) => void} fn */
  onUiAction(fn) {
    if (typeof fn !== 'function') return () => {};
    this._uiListeners.add(fn);
    return () => this._uiListeners.delete(fn);
  }

  getPrompt(actionId, device = this._activeDevice) {
    return getPromptForAction(actionId, device);
  }

  getAllPrompts(device = this._activeDevice) {
    const out = {};
    for (const key of Object.keys(BINDING_TABLE)) {
      out[key] = getPromptForAction(key, device);
    }
    return out;
  }

  getBindingGuide(phase = 1, device = this._activeDevice) {
    return getBindingGuide(phase, device);
  }

  getSettings() {
    return { ...this._settings };
  }

  /** @param {Partial<typeof DEFAULT_SETTINGS>} partial */
  setSettings(partial) {
    if (!partial || typeof partial !== 'object') return;
    Object.assign(this._settings, partial);
    if (partial.controlPromptMode === 'kbm' || partial.controlPromptMode === 'gamepad') {
      this._setDevice(partial.controlPromptMode, true);
    }
  }

  /** Rebind a keyboard code (e.g. 'KeyZ') to one of 'slot1'..'slot6' and persist safely. */
  rebindSlotKey(slotId, keyCode) {
    if (!SLOT_IDS.includes(slotId) || !keyCode || typeof keyCode !== 'string') return false;
    // Remove previous binding of this code to avoid collisions
    delete this._keyToSlot[keyCode];
    this._keyToSlot[keyCode] = slotId;
    this._saveKeybinds();
    this._eventBus?.emit?.('input:keybindsChanged', { keybinds: this.getKeybinds() });
    return true;
  }

  resetKeybinds() {
    this._keyToSlot = { ...KEY_TO_SLOT };
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(KEYBIND_STORAGE_KEY);
    } catch { /* ignore */ }
    this._eventBus?.emit?.('input:keybindsChanged', { keybinds: this.getKeybinds() });
  }

  getKeybinds() {
    return { ...this._keyToSlot };
  }

  _loadSavedKeybinds() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(KEYBIND_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [code, slotId] of Object.entries(parsed)) {
          if (SLOT_IDS.includes(slotId)) this._keyToSlot[code] = slotId;
        }
      }
    } catch { /* ignore */ }
  }

  _saveKeybinds() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(KEYBIND_STORAGE_KEY, JSON.stringify(this._keyToSlot));
    } catch { /* ignore */ }
  }

  /** @param {HTMLCanvasElement | null} canvas */
  setCanvas(canvas) {
    if (this._canvas === canvas) return;
    const wasAttached = this._attached;
    if (wasAttached) this.detach();
    this._canvas = canvas;
    if (wasAttached) this.attach(canvas);
  }

  /** @param {import('../contracts/events.js').EventBus | null} bus */
  setEventBus(bus) {
    this._unbindEventBus();
    this._eventBus = bus;
    if (bus && typeof bus.on === 'function') {
      this.bindEventBus(bus);
    }
  }

  /**
   * Auto-bridge combat EventBus signals to Dual-Rumble controller haptics (safe no-op on KB+M/headless).
   * @param {import('../contracts/events.js').EventBus} bus
   */
  bindEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return;
    this._unbindEventBus();
    this._eventBus = bus;
    const sub = (ev, fn) => {
      if (!ev) return;
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._busUnsubs.push(off);
    };
    sub(EVENTS.EMP_HIT, (p) => {
      if (p?.isRollCatch || p?.reason === 'ROLL_CATCH') this.rumblePreset('rollCatch');
      else if (p?.reason === 'HEAL_INTERCEPT') this.rumblePreset('healIntercept');
      else if (p?.reason === 'GUARD_BREAK') this.rumblePreset('guardBreak');
      else if ((p?.damage ?? 0) >= 90) this.rumblePreset('heavyHit');
      else this.rumblePreset('lightHit');
    });
    sub(EVENTS.EMP_DEAD, () => this.rumblePreset('killBlow'));
    sub(EVENTS.BOSS_GRAB_CONNECT, () => this.rumblePreset('grab'));
    sub(EVENTS.BOSS_GRAB_SLAM, () => this.rumblePreset('heavyHit'));
    sub(EVENTS.BOSS_HIT, () => this.rumblePreset('bossDamaged'));
    sub(EVENTS.BOSS_STAGGERED, () => this.rumblePreset('thermalThrottle'));
    sub(EVENTS.BOSS_ATTACK_FEINT, () => this.rumblePreset('feint'));
    sub(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, () => this.rumblePreset('phase2Shatter'));
    sub(EVENTS.STATE_CHANGED, (p) => {
      if (p?.next) this.setSceneState(p.next);
    });
  }

  _unbindEventBus() {
    for (const off of this._busUnsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._busUnsubs.length = 0;
  }

  /** Temporarily suspend gameplay input capture (e.g., while F9 Photo Mode is active) */
  setSuspended(suspended) {
    this._suspended = Boolean(suspended);
    if (this._suspended) {
      this._clearCombatSlotStarts();
      this.clearBuffer();
    }
  }

  _isSuspended() {
    if (this._suspended) return true;
    if (this._doc?.documentElement?.dataset?.photoMode === 'active') return true;
    return false;
  }

  /**
   * Update active game state. Automatically releases pointer lock on Menu/Pause/End screens
   * and clears stale combat holds so UI clicks never accidentally fire attacks on frame 1!
   * @param {string} sceneState
   */
  setSceneState(sceneState) {
    if (!sceneState || sceneState === this._sceneState) return;
    const prev = this._sceneState;
    // The mouse belongs to the game only while a fight runs: in a scene, a result or a menu it is free and to be seen, and it is taken again when the fight goes on.
    const held = COMBAT_STATES.has(this._sceneState), hold = COMBAT_STATES.has(sceneState);
    if (held && !hold && this._pointerLocked) { this._lockAgain = true; this.exitPointerLock(); }
    else if (!held && hold && this._lockAgain && sceneState !== GAME_STATE.PAUSED) { this._lockAgain = false; this.requestPointerLock(); }
    this._sceneState = sceneState;

    const enteringUI = UI_STATES.has(sceneState);
    const enteringCombat = COMBAT_STATES.has(sceneState) && !COMBAT_STATES.has(prev);

    if (enteringUI) {
      this.exitPointerLock();
      this.clearBuffer();
      this._clearCombatSlotStarts();
    }

    if (enteringCombat) {
      // Prevent a click/press made on a Menu or Rematch button from firing an attack on release
      this.clearBuffer();
      this._clearCombatSlotStarts();
      this._skipHeld = false;
      this._skipHoldSec = 0;
      this._skipFiredForHold = false;
    }
  }

  /** @param {Partial<typeof this._combatCtx>} ctx */
  setCombatContext(ctx) {
    if (!ctx || typeof ctx !== 'object') return;
    if (ctx.sceneState) this.setSceneState(ctx.sceneState);
    Object.assign(this._combatCtx, ctx);
  }

  // --------------------------------------------------------------------------
  // LIFECYCLE (DOM ATTACH / DETACH / POINTER LOCK)
  // --------------------------------------------------------------------------

  /** @param {HTMLCanvasElement | null} [canvas] */
  attach(canvas = this._canvas) {
    if (canvas) this._canvas = canvas;
    if (this._attached || !this._win || !this._doc) return;
    this._attached = true;

    const w = this._win;
    const d = this._doc;
    w.addEventListener('keydown', this._bound.onKeyDown, { passive: false });
    w.addEventListener('keyup', this._bound.onKeyUp, { passive: true });
    w.addEventListener('mousedown', this._bound.onMouseDown, { passive: true });
    w.addEventListener('mouseup', this._bound.onMouseUp, { passive: true });
    w.addEventListener('mousemove', this._bound.onMouseMove, { passive: true });
    w.addEventListener('wheel', this._bound.onWheel, { passive: true });
    w.addEventListener('contextmenu', this._bound.onContextMenu, { passive: false });
    w.addEventListener('blur', this._bound.onBlur);
    w.addEventListener('gamepaddisconnected', this._bound.onGamepadDisconnected);
    d.addEventListener('pointerlockchange', this._bound.onPointerLockChange);
    d.addEventListener('visibilitychange', this._bound.onVisibilityChange);

    this._pointerLocked = Boolean(d.pointerLockElement && (!this._canvas || d.pointerLockElement === this._canvas));
    if (d.documentElement && d.documentElement.dataset) {
      d.documentElement.dataset.inputMode = this._activeDevice;
    }
    if (this._eventBus && this._busUnsubs.length === 0) {
      this.bindEventBus(this._eventBus);
    }
  }

  detach() {
    if (!this._attached || !this._win || !this._doc) return;
    this._attached = false;

    const w = this._win;
    const d = this._doc;
    w.removeEventListener('keydown', this._bound.onKeyDown);
    w.removeEventListener('keyup', this._bound.onKeyUp);
    w.removeEventListener('mousedown', this._bound.onMouseDown);
    w.removeEventListener('mouseup', this._bound.onMouseUp);
    w.removeEventListener('mousemove', this._bound.onMouseMove);
    w.removeEventListener('wheel', this._bound.onWheel);
    w.removeEventListener('contextmenu', this._bound.onContextMenu);
    w.removeEventListener('blur', this._bound.onBlur);
    w.removeEventListener('gamepaddisconnected', this._bound.onGamepadDisconnected);
    d.removeEventListener('pointerlockchange', this._bound.onPointerLockChange);
    d.removeEventListener('visibilitychange', this._bound.onVisibilityChange);

    this._handleBlur();
  }

  dispose() {
    this._unbindEventBus();
    this.exitPointerLock();
    this.detach();
    this._deviceListeners.clear();
    this._uiListeners.clear();
  }

  requestPointerLock() {
    if (!this._canvas || !this._doc) return;
    if (this._doc.pointerLockElement === this._canvas) return;
    if (typeof this._canvas.requestPointerLock !== 'function') return;
    try {
      const res = this._canvas.requestPointerLock();
      if (res && typeof res.catch === 'function') {
        res.catch(() => {});
      }
    } catch {
      // Ignore in headless/unfocused environments
    }
  }

  exitPointerLock() {
    if (!this._doc || !this._doc.pointerLockElement) return;
    if (typeof this._doc.exitPointerLock !== 'function') return;
    try {
      this._doc.exitPointerLock();
    } catch {
      // Ignore
    }
  }

  // --------------------------------------------------------------------------
  // BUFFER MANAGEMENT
  // --------------------------------------------------------------------------

  peekBufferedAttack() {
    if (!this._buffer || this._buffer.consumed) return null;
    return { ...this._buffer };
  }

  consumeBufferedAttack() {
    if (!this._buffer || this._buffer.consumed) return null;
    this._buffer.consumed = true;
    return { ...this._buffer };
  }

  clearBuffer() {
    this._buffer = null;
  }

  /**
   * Inject synthetic input for headless tests, Practice demos, or QA scripts.
   * Pass null to resume live hardware input.
   * @param {Partial<ReturnType<typeof createRichInputFrame>> | null} partial
   */
  injectSyntheticInput(partial) {
    this._syntheticOverride = partial ? { ...partial } : null;
  }

  // --------------------------------------------------------------------------
  // HAPTICS (DUAL-RUMBLE)
  // --------------------------------------------------------------------------

  /**
   * Trigger dual-rumble vibration on active gamepad (safe no-op if unsupported/KB+M).
   * @param {number} strongMagnitude 0..1 low-frequency heavy rumble
   * @param {number} weakMagnitude 0..1 high-frequency crisp buzz
   * @param {number} durationMs milliseconds
   */
  rumble(strongMagnitude = 0.5, weakMagnitude = 0.5, durationMs = 120) {
    if (!this._settings.vibrationEnabled || this._activeDevice !== 'gamepad') return;
    if (!this._gpConnected || this._gpIndex < 0) return;
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || typeof nav.getGamepads !== 'function') return;
    try {
      const gp = nav.getGamepads()?.[this._gpIndex];
      const act = gp?.vibrationActuator;
      if (!act || typeof act.playEffect !== 'function') return;
      const p = act.playEffect('dual-rumble', {
        startDelay: 0,
        duration: Math.max(20, Math.min(1000, durationMs)),
        weakMagnitude: Math.max(0, Math.min(1, weakMagnitude)),
        strongMagnitude: Math.max(0, Math.min(1, strongMagnitude)),
      });
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Safe no-op in headless or unsupported browsers
    }
  }

  /** @param {keyof typeof RUMBLE_PRESETS} presetName */
  rumblePreset(presetName) {
    const p = RUMBLE_PRESETS[presetName];
    if (p) this.rumble(p.strong, p.weak, p.durationMs);
  }

  // --------------------------------------------------------------------------
  // PER-FRAME DEVICE POLLING (UNCONDITIONAL GAMEPAD POLLING!)
  // --------------------------------------------------------------------------

  /**
   * Poll all live input devices, advance hold/buffer/skip/UI-repeat timers.
   * Call once per rAF frame (or let sample() call it automatically).
   * @param {number} [dt=1/60]
   */
  poll(dt = 1 / 60) {
    const safeDt = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 1 / 60));
    this._polledThisStep = true;

    // 1. ALWAYS poll navigator.getGamepads() unconditionally every frame (@99 requirement!)
    this._pollGamepads(safeDt);

    // 2. Age buffered attack command
    if (this._buffer && !this._buffer.consumed) {
      this._buffer.ageSec += safeDt;
      if (this._buffer.ageSec > this._buffer.ttlSec) {
        this._buffer = null;
      }
    }

    // 3. Advance Tap-vs-Hold state machine across all 6 combat slots
    this._updateSlots(safeDt);

    // 4. Advance hold-to-skip cinematic progress
    this._updateSkipHold(safeDt);

    // 5. Advance UI directional navigation repeat (when in Menu / Pause / End screens)
    this._updateUiNavigation(safeDt);
  }

  /**
   * Standard engine tick alias: polls devices and returns a clean InputFrame.
   * @param {number} [dt=1/60]
   * @param {any} [ctx=null]
   */
  update(dt = 1 / 60, ctx = null) {
    return this.sample(dt, ctx);
  }

  /**
   * Produce a clean InputFrame for the current 60Hz sim tick (or UI frame) and consume edge latches.
   * Safe when called 0, 1, or multiple catch-up ticks per rAF!
   *
   * @param {number} [dt=1/60]
   * @param {Object} [ctx]
   * @param {string} [ctx.sceneState]
   * @param {string} [ctx.bossActionState]
   * @param {boolean} [ctx.bossBusy]
   * @param {boolean} [ctx.inLightCombo]
   * @param {boolean} [ctx.isBossCharging]
   * @param {number} [ctx.bossYaw]
   * @param {{forward: {x:number, z:number}, right: {x:number, z:number}, yaw?: number} | null} [ctx.cameraBasis]
   * @param {boolean} [ctx.canSkipCinematic]
   * @param {boolean} [ctx.autoConsumeBuffer=true]
   */
  sample(dt = 1 / 60, ctx = null) {
    if (ctx) {
      if (ctx.sceneState) this.setSceneState(ctx.sceneState);
      if (ctx.bossActionState !== undefined) this._combatCtx.bossActionState = ctx.bossActionState;
      if (ctx.inLightCombo !== undefined) this._combatCtx.inLightCombo = Boolean(ctx.inLightCombo);
      if (ctx.isBossCharging !== undefined) this._combatCtx.isBossCharging = Boolean(ctx.isBossCharging);
      if (ctx.bossYaw !== undefined) this._combatCtx.bossYaw = ctx.bossYaw;
      if (ctx.cameraBasis !== undefined) this._combatCtx.cameraBasis = ctx.cameraBasis;
      if (ctx.canSkipCinematic !== undefined) this._combatCtx.canSkipCinematic = Boolean(ctx.canSkipCinematic);
    }

    if (!this._polledThisStep) {
      this.poll(dt);
    }
    this._polledThisStep = false;

    const frame = createRichInputFrame(this._activeDevice);
    const suspended = this._isSuspended();
    const inCombat = !suspended && COMBAT_STATES.has(this._sceneState);
    const isBusy =
      ctx?.bossBusy !== undefined
        ? Boolean(ctx.bossBusy)
        : BUSY_BOSS_STATES.has(this._combatCtx.bossActionState);

    // 1. Movement vector (WASD SOCD + Left Stick radial deadzone)
    const kbMove = this._computeKeyboardMove();
    const gpMove = this._gpLeftStick;
    let moveX = 0;
    let moveY = 0;
    if (gpMove.mag > 0.001 && (this._activeDevice === 'gamepad' || (kbMove.x === 0 && kbMove.y === 0))) {
      moveX = gpMove.x;
      moveY = gpMove.y;
    } else {
      moveX = kbMove.x;
      moveY = kbMove.y;
    }

    const moveMag = Math.min(1, Math.hypot(moveX, moveY));
    if (moveMag > 1) {
      moveX /= moveMag;
      moveY /= moveMag;
    }

    const hasBasis = Boolean(this._combatCtx.cameraBasis?.forward && this._combatCtx.cameraBasis?.right);
    const worldMove = computeCameraRelativeMove(moveX, moveY, this._combatCtx.cameraBasis);
    frame.moveX = inCombat ? moveX : 0;
    frame.moveY = inCombat ? moveY : 0;
    frame.moveZ = inCombat ? moveY : 0;
    frame.worldMoveX = hasBasis ? (inCombat ? worldMove.x : 0) : undefined;
    frame.worldMoveZ = hasBasis ? (inCombat ? worldMove.z : 0) : undefined;
    frame.moveMag = inCombat ? moveMag : 0;
    frame.cameraYaw = typeof this._combatCtx.cameraBasis?.yaw === 'number'
      ? this._combatCtx.cameraBasis.yaw
      : undefined;
    frame.aimYaw =
      frame.moveMag > 0.15
        ? Math.atan2(worldMove.x, worldMove.z)
        : (this._combatCtx.bossYaw ?? 0);

    // 2. Camera look delta (Mouse pointer-lock + Right Stick; trackpad-safe! Supports both 0.3..2.0x multiplier & raw rad/px)
    const invSign = this._settings.invertY ? -1 : 1;
    const rawMouseSetting = Number(this._settings.mouseSensitivity ?? 1.0);
    const mouseRadPerPx = rawMouseSetting > 0.05 ? BASE_MOUSE_RAD_PER_PX * rawMouseSetting : rawMouseSetting;
    const lookMult = rawMouseSetting > 0.05 ? rawMouseSetting : 1.0;
    const rawGpSetting = Number(this._settings.gamepadLookSensitivity ?? 1.0);
    const gpRadPerSec = rawGpSetting <= 3.0 ? BASE_GAMEPAD_LOOK_RAD_PER_SEC * rawGpSetting * lookMult : rawGpSetting;

    const mouseYaw = -this._mouseDeltaX * mouseRadPerPx;
    const mousePitch = -this._mouseDeltaY * mouseRadPerPx * invSign;
    const gpYaw = -this._gpRightStick.x * gpRadPerSec * dt;
    const gpPitch = this._gpRightStick.y * gpRadPerSec * dt * invSign;

    frame.cameraYawDelta = inCombat ? mouseYaw + gpYaw : 0;
    frame.cameraPitchDelta = inCombat ? mousePitch + gpPitch : 0;
    frame.zoomDelta = inCombat ? this._wheelDelta : 0;
    this._mouseDeltaX = 0;
    this._mouseDeltaY = 0;
    this._wheelDelta = 0;

    // 3. Buffered attack slot resolution (smart auto-consume when boss can act!)
    const autoConsume = ctx?.autoConsumeBuffer !== false;
    if (inCombat && this._buffer && !this._buffer.consumed) {
      frame.buffered = {
        slot: this._buffer.attackSlot,
        canonicalSlot: this._buffer.canonicalSlot,
        slotKey: this._buffer.slotKey,
        slotId: this._buffer.slotId,
        gesture: this._buffer.gesture,
        ageSec: this._buffer.ageSec,
        ttlSec: this._buffer.ttlSec,
      };
      // Always expose buffered attack on frame; auto-consume once boss is free (or in bare mode)
      frame.attackSlot = this._buffer.attackSlot;
      frame.directSlot = this._buffer.attackSlot;
      frame.slot = this._buffer.attackSlot;
      frame.requestedSlot = this._buffer.attackSlot;
      frame.canonicalSlot = this._buffer.canonicalSlot;
      frame.slotKey = this._buffer.slotKey;
      frame.slotId = this._buffer.slotId;
      frame.gesture = this._buffer.gesture;
      frame.attackIdOverride = this._buffer.attackIdOverride;
      frame.directAttackId = this._buffer.attackIdOverride;

      if (autoConsume && !isBusy) {
        this._buffer.consumed = true;
      }
    }

    // 4. Live Hold-to-Delay & Anticipation telemetry (Charter Sec 4.2 + @24 HUD Charge Ring + @11 GameEngine!)
    const holdThreshold = this._getHoldThresholdSec();
    const holdSlotId = this._activeHoldSlot;
    if (inCombat && holdSlotId && this._slots[holdSlotId]?.down && this._slots[holdSlotId]?.startedInCombat) {
      const s = this._slots[holdSlotId];
      frame.activeHoldSlot = holdSlotId;
      frame.holdDuration = s.holdSec;
      frame.holdExcessSec = Math.max(0, s.holdSec - holdThreshold);
      frame.attackHeld = s.holdFired || s.comboImmediateFired || this._combatCtx.isBossCharging;
      frame.isHeld = frame.attackHeld;
      frame.isHolding = frame.attackHeld;
      if (!s.holdFired && !s.comboImmediateFired) {
        frame.anticipatingSlot = holdSlotId;
        frame.chargeProgress = Math.max(0, Math.min(1, s.holdSec / holdThreshold));
      } else {
        frame.chargeProgress = 1;
      }
      frame.holdingAction = frame.anticipatingSlot || holdSlotId;
      frame.holdProgress = frame.chargeProgress;
      frame.holdRatio = frame.chargeProgress;
    }

    // Raw slot held states for channeled attacks / HUD press highlights
    if (inCombat) {
      frame.rawButtons.strike = this._slots.slot1.down && this._slots.slot1.startedInCombat;
      frame.rawButtons.slam = this._slots.slot2.down && this._slots.slot2.startedInCombat;
      frame.rawButtons.keynote = this._slots.slot3.down && this._slots.slot3.startedInCombat;
      frame.rawButtons.deploy = this._slots.slot4.down && this._slots.slot4.startedInCombat;
      frame.rawButtons.exec = this._slots.slot5.down && this._slots.slot5.startedInCombat;
      frame.rawButtons.overclock = this._slots.slot6.down && this._slots.slot6.startedInCombat;
      frame.feint =
        this._keysDown.has('Space') ||
        this._keysDown.has('KeyC') ||
        Boolean(this._gpButtonsCurr[GP_BUTTON.LT]) ||
        Boolean(this._gpButtonsCurr[GP_BUTTON.A]);
    }

    if (this._edges.justReleased) {
      frame.justReleased = true;
      frame.holdReleaseRequested = true;
      frame.releasedSlot = this._edges.releasedSlot;
      if (frame.holdDuration === 0) {
        frame.holdDuration = this._edges.releasedHoldSec;
        frame.holdExcessSec = Math.max(0, this._edges.releasedHoldSec - holdThreshold);
      }
    }

    // 5. Edge-triggered actions
    frame.feintPressed = inCombat ? this._edges.feintPressed : false;
    if (frame.feintPressed) {
      // Cleanly cancel any pending attack buffer or sub-threshold slot anticipation so Feint never leaks a stale swing!
      this.clearBuffer();
      for (const id of SLOT_IDS) {
        const s = this._slots[id];
        if (s.down && s.startedInCombat && !s.holdFired) {
          s.startedInCombat = false;
        }
      }
      frame.attackSlot = null;
      frame.directSlot = null;
      frame.slot = null;
      frame.requestedSlot = null;
      frame.canonicalSlot = null;
      frame.slotKey = null;
    }
    frame.lockTogglePressed = inCombat ? this._edges.lockTogglePressed : false;
    frame.pausePressed = this._edges.pausePressed;
    frame.helpTogglePressed = this._edges.helpTogglePressed;
    frame.organizerAction = inCombat ? this._edges.organizerAction : null;
    frame.tauntPressed = inCombat ? this._edges.tauntPressed : false;
    frame.skipPressed = CINEMATIC_STATES.has(this._sceneState) ? this._edges.skipPressed : false;
    frame.skipCinematic = frame.skipPressed;
    frame.skipHeld = CINEMATIC_STATES.has(this._sceneState) ? this._skipHeld : false;
    frame.skipProgress = CINEMATIC_STATES.has(this._sceneState)
      ? Math.max(0, Math.min(1, this._skipHoldSec / this._settings.skipHoldSec))
      : 0;
    frame.rematchPressed = this._edges.rematchPressed;

    // 6. UI Navigation snapshot
    frame.ui.navX = this._edges.uiNavX;
    frame.ui.navY = this._edges.uiNavY;
    frame.ui.left = this._edges.uiNavX < 0;
    frame.ui.right = this._edges.uiNavX > 0;
    frame.ui.up = this._edges.uiNavY < 0;
    frame.ui.down = this._edges.uiNavY > 0;
    frame.ui.confirm = this._edges.uiConfirm;
    frame.ui.back = this._edges.uiBack;
    frame.ui.tabPrev = this._edges.uiTabPrev;
    frame.ui.tabNext = this._edges.uiTabNext;

    // 7. Hardware metadata
    frame.pointerLocked = this._pointerLocked;
    frame.gamepadConnected = this._gpConnected;
    frame.gamepadName = this._gpName;

    // 8. Clear consumed edge latches
    this._clearEdges();

    // 9. Apply synthetic override if QA/test injected one
    if (this._syntheticOverride) {
      Object.assign(frame, this._syntheticOverride);
      if (this._syntheticOverride.attackSlot && !this._syntheticOverride.canonicalSlot) {
        frame.canonicalSlot = normalizeSlotName(this._syntheticOverride.attackSlot);
      }
    }

    this._lastFrame = frame;
    return frame;
  }

  /** Read-only last sampled InputFrame */
  getLastFrame() {
    return this._lastFrame;
  }

  /** Read-only debug snapshot for window.__QA__ / @99 automated verification */
  getDebugSnapshot() {
    const slotsDown = {};
    for (const id of SLOT_IDS) {
      if (this._slots[id].down) {
        slotsDown[id] = Number(this._slots[id].holdSec.toFixed(3));
      }
    }
    return {
      activeDevice: this._activeDevice,
      sceneState: this._sceneState,
      pointerLocked: this._pointerLocked,
      gamepadConnected: this._gpConnected,
      gamepadName: this._gpName,
      slotsDown,
      activeHoldSlot: this._activeHoldSlot,
      buffered: this._buffer && !this._buffer.consumed
        ? {
            slotKey: this._buffer.slotKey,
            canonicalSlot: this._buffer.canonicalSlot,
            attackSlot: this._buffer.attackSlot,
            ageSec: Number(this._buffer.ageSec.toFixed(3)),
          }
        : null,
      skipProgress: Number(
        Math.max(0, Math.min(1, this._skipHoldSec / this._settings.skipHoldSec)).toFixed(2)
      ),
    };
  }

  // --------------------------------------------------------------------------
  // INTERNAL: TIMING THRESHOLDS & DEVICE SWITCHING
  // --------------------------------------------------------------------------

  _getHoldThresholdSec() {
    if (typeof this._settings.tapHoldThresholdSec === 'number') {
      return this._settings.tapHoldThresholdSec;
    }
    return Number(COMBAT_TUNING?.holdThresholdSec ?? 0.26);
  }

  _getBufferTtlSec() {
    if (typeof this._settings.inputBufferSec === 'number') {
      return this._settings.inputBufferSec;
    }
    return Number(COMBAT_TUNING?.inputBufferSec ?? 0.22);
  }

  /** @param {'kbm' | 'gamepad'} next @param {boolean} [force=false] */
  _setDevice(next, force = false) {
    if (!force && (this._settings.controlPromptMode === 'kbm' || this._settings.controlPromptMode === 'gamepad')) {
      next = this._settings.controlPromptMode;
    }
    if (next === this._activeDevice) return;
    this._activeDevice = next;
    if (this._doc?.documentElement?.dataset) {
      this._doc.documentElement.dataset.inputMode = next;
    }
    for (const fn of this._deviceListeners) {
      try {
        fn(next);
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[InputManager] device listener error:', err);
        }
      }
    }
    if (this._eventBus && typeof this._eventBus.emit === 'function') {
      const payload = { device: next, inputMode: next, mode: next };
      this._eventBus.emit('input:deviceChanged', payload);
      this._eventBus.emit('input:deviceChange', payload);
    }
  }

  /** @param {{type: string, dir?: string}} ev */
  _emitUiAction(ev) {
    const payload = { ...ev, device: this._activeDevice };
    for (const fn of this._uiListeners) {
      try {
        fn(payload);
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[InputManager] ui listener error:', err);
        }
      }
    }
    if (this._eventBus && typeof this._eventBus.emit === 'function') {
      this._eventBus.emit('input:ui', payload);
    }
  }

  _clearEdges() {
    this._edges.feintPressed = false;
    this._edges.lockTogglePressed = false;
    this._edges.pausePressed = false;
    this._edges.helpTogglePressed = false;
    this._edges.skipPressed = false;
    this._edges.rematchPressed = false;
    this._edges.organizerAction = null;
    this._edges.tauntPressed = false;
    this._edges.justReleased = false;
    this._edges.releasedSlot = null;
    this._edges.releasedHoldSec = 0;
    this._edges.uiConfirm = false;
    this._edges.uiBack = false;
    this._edges.uiTabPrev = false;
    this._edges.uiTabNext = false;
    this._edges.uiNavX = 0;
    this._edges.uiNavY = 0;
  }

  _clearCombatSlotStarts() {
    for (const id of SLOT_IDS) {
      this._slots[id].startedInCombat = false;
      this._slots[id].holdSec = 0;
      this._slots[id].holdFired = false;
      this._slots[id].comboImmediateFired = false;
    }
    this._activeHoldSlot = null;
  }

  /**
   * Queue a resolved Tap or Hold slot command into the 220ms input buffer.
   * @param {string} slotId 'slot1'..'slot6'
   * @param {'tap' | 'hold'} gesture
   */
  _queueAttack(slotId, gesture) {
    const slotKey = `${slotId}_${gesture}`;
    const canonicalSlot = CANONICAL_SLOT_NAMES[slotKey];
    const attackSlot = resolveContractAttackSlot(slotKey);
    if (!canonicalSlot || !attackSlot) return;

    this._buffer = {
      slotKey,
      slotId,
      gesture,
      canonicalSlot,
      attackSlot,
      attackIdOverride: null,
      ageSec: 0,
      ttlSec: this._getBufferTtlSec(),
      consumed: false,
    };
  }

  // --------------------------------------------------------------------------
  // INTERNAL: SLOT TAP/HOLD STATE MACHINE
  // --------------------------------------------------------------------------

  /**
   * Sync a slot's aggregate pressed boolean from its 3 sources (kb, mouse, gamepad).
   * @param {string} slotId
   */
  _syncSlotState(slotId) {
    const s = this._slots[slotId];
    const wasDown = s.down;
    const nowDown = s.kbDown || s.mouseDown || s.gpDown;
    s.down = nowDown;

    const inCombat = COMBAT_STATES.has(this._sceneState);

    if (!wasDown && nowDown) {
      // Newly pressed!
      s.startedInCombat = inCombat;
      s.holdSec = 0;
      s.holdFired = false;
      s.comboImmediateFired = false;

      if (inCombat) {
        this._activeHoldSlot = slotId;
        // Mid-combo optimization: if already in a slot1 (STRIKE) combo chain,
        // fire next combo step immediately on press (0ms release wait) AND allow holding Hit 2/3 for Margit delay!
        if (slotId === 'slot1' && this._combatCtx.inLightCombo) {
          s.comboImmediateFired = true;
          this._queueAttack('slot1', 'tap');
        }
      }
    } else if (wasDown && !nowDown) {
      // Released!
      const heldDuration = s.holdSec;
      const wasCombatPress = s.startedInCombat;
      const alreadyFiredHold = s.holdFired;
      const alreadyFiredCombo = s.comboImmediateFired;

      s.startedInCombat = false;
      s.holdSec = 0;
      s.holdFired = false;
      s.comboImmediateFired = false;

      if (inCombat && wasCombatPress) {
        // Record release event so Margit Hold-to-Delay attacks fire right when player lets go!
        this._edges.justReleased = true;
        this._edges.releasedSlot = slotId;
        this._edges.releasedHoldSec = heldDuration;
        this._lastReleasedSlot = slotId;
        this._lastReleasedHoldSec = heldDuration;

        // If released before Tap/Hold threshold (and not already committed as combo chain), fire TAP!
        if (!alreadyFiredHold && !alreadyFiredCombo) {
          this._queueAttack(slotId, 'tap');
        }
      }

      if (this._activeHoldSlot === slotId) {
        // Pick any other currently-held combat slot as fallback active hold, or null
        this._activeHoldSlot =
          SLOT_IDS.find((other) => other !== slotId && this._slots[other].down && this._slots[other].startedInCombat) ||
          null;
      }
    }
  }

  _updateSlots(dt) {
    const inCombat = COMBAT_STATES.has(this._sceneState);
    if (!inCombat) return;

    const threshold = this._getHoldThresholdSec();
    for (const id of SLOT_IDS) {
      const s = this._slots[id];
      if (!s.down || !s.startedInCombat) continue;

      // Handle case where mousedown/keydown occurred between ticks right before sample(..., { inLightCombo: true })
      if (
        id === 'slot1' &&
        this._combatCtx.inLightCombo &&
        !s.comboImmediateFired &&
        !s.holdFired &&
        s.holdSec < 0.05
      ) {
        s.comboImmediateFired = true;
        this._queueAttack('slot1', 'tap');
      }

      s.holdSec += dt;
      if (!s.holdFired && !s.comboImmediateFired && s.holdSec >= threshold) {
        // Crossed Tap -> Hold threshold! Immediately trigger Hold variant and remain in Margit delay until release!
        s.holdFired = true;
        this._queueAttack(id, 'hold');
      }
    }
  }

  _updateSkipHold(dt) {
    if (!CINEMATIC_STATES.has(this._sceneState)) {
      this._skipHeld = false;
      this._skipHoldSec = 0;
      this._skipFiredForHold = false;
      return;
    }

    const kbSkipDown = this._keysDown.has('Space');
    const gpSkipDown = Boolean(this._gpButtonsCurr[GP_BUTTON.A]);
    const isDown = kbSkipDown || gpSkipDown;
    this._skipHeld = isDown;

    if (!isDown) {
      this._skipHoldSec = 0;
      this._skipFiredForHold = false;
      return;
    }

    if (this._combatCtx.canSkipCinematic === false) {
      return;
    }

    this._skipHoldSec += dt;
    if (!this._skipFiredForHold && this._skipHoldSec >= this._settings.skipHoldSec) {
      this._skipFiredForHold = true;
      this._edges.skipPressed = true;
    }
  }

  // --------------------------------------------------------------------------
  // INTERNAL: KEYBOARD SOCD MOVEMENT
  // --------------------------------------------------------------------------

  _computeKeyboardMove() {
    const rightDown = this._keysDown.has('KeyD');
    const leftDown = this._keysDown.has('KeyA');
    const fwdDown = this._keysDown.has('KeyW');
    const backDown = this._keysDown.has('KeyS');

    let x = 0;
    if (rightDown && leftDown) {
      // SOCD Last-Input-Priority: snappy chair reversal!
      x = (this._keyPressOrder.get('KeyD') || 0) > (this._keyPressOrder.get('KeyA') || 0) ? 1 : -1;
    } else if (rightDown) {
      x = 1;
    } else if (leftDown) {
      x = -1;
    }

    let y = 0;
    if (fwdDown && backDown) {
      y = (this._keyPressOrder.get('KeyW') || 0) > (this._keyPressOrder.get('KeyS') || 0) ? 1 : -1;
    } else if (fwdDown) {
      y = 1;
    } else if (backDown) {
      y = -1;
    }

    if (x !== 0 && y !== 0) {
      const inv = Math.SQRT1_2;
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  // --------------------------------------------------------------------------
  // INTERNAL: UNCONDITIONAL GAMEPAD POLLING
  // --------------------------------------------------------------------------

  _pollGamepads(_dt) {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || typeof nav.getGamepads !== 'function') {
      if (this._gpConnected) this._resetGamepadState();
      return;
    }

    let pads;
    try {
      pads = nav.getGamepads();
    } catch {
      if (this._gpConnected) this._resetGamepadState();
      return;
    }

    // Find active connected gamepad (prefer currently tracked index, else first connected pad)
    let gp = null;
    if (pads && this._gpIndex >= 0 && pads[this._gpIndex]?.connected) {
      gp = pads[this._gpIndex];
    }
    if (!gp && pads) {
      for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected) {
          gp = pads[i];
          break;
        }
      }
    }

    if (!gp) {
      // Cleanly reset ALL held gamepad inputs on disconnect/unplug (@99 requirement!)
      if (this._gpConnected) {
        this._resetGamepadState();
      }
      return;
    }

    this._gpConnected = true;
    this._gpIndex = gp.index;
    this._gpName = gp.id || 'Standard Gamepad';

    // Read axes with radial deadzone
    const ax0 = gp.axes?.[0] ?? 0;
    const ax1 = gp.axes?.[1] ?? 0;
    const ax2 = gp.axes?.[2] ?? 0;
    const ax3 = gp.axes?.[3] ?? 0;

    // Standard Gamepad Y axis: -1 is UP (forward), +1 is DOWN (backward) -> invert Y for moveY (+1 forward)
    this._gpLeftStick = applyRadialDeadzone(ax0, -ax1, this._settings.deadzone, 0.95, 1.3);
    this._gpRightStick = applyRadialDeadzone(ax2, ax3, this._settings.deadzone, 0.95, 1.55);

    let anyPadActivity = this._gpLeftStick.mag > 0.16 || this._gpRightStick.mag > 0.16;

    // Read buttons (0..15) with analog Schmitt trigger hysteresis for LT (6) and RT (7)
    const buttons = gp.buttons || [];
    for (let i = 0; i < 16; i++) {
      this._gpButtonsPrev[i] = this._gpButtonsCurr[i];
      const b = buttons[i];
      if (!b) {
        this._gpButtonsCurr[i] = false;
        continue;
      }

      let pressed = false;
      if (i === GP_BUTTON.LT) {
        const val = typeof b.value === 'number' ? b.value : 0;
        if (this._gpTriggerLatched.lt) {
          pressed = Boolean(b.pressed) || val > 0.16;
        } else {
          pressed = Boolean(b.pressed) || val >= 0.30;
        }
        this._gpTriggerLatched.lt = pressed;
      } else if (i === GP_BUTTON.RT) {
        const val = typeof b.value === 'number' ? b.value : 0;
        if (this._gpTriggerLatched.rt) {
          pressed = Boolean(b.pressed) || val > 0.16;
        } else {
          pressed = Boolean(b.pressed) || val >= 0.30;
        }
        this._gpTriggerLatched.rt = pressed;
      } else {
        pressed = Boolean(b.pressed) || (typeof b.value === 'number' && b.value > 0.5);
      }

      this._gpButtonsCurr[i] = pressed;
      if (pressed) anyPadActivity = true;
    }

    if (anyPadActivity) {
      this._setDevice('gamepad');
    }

    const inCombat = COMBAT_STATES.has(this._sceneState) && !this._isSuspended();
    const inUI = UI_STATES.has(this._sceneState);
    const inCinematic = CINEMATIC_STATES.has(this._sceneState);

    // The press that closed a menu, skipped a scene or left Photo Mode must be let go before it counts in the fight
    const fightJustOpened = inCombat && !this._gpWasInCombat;
    this._gpWasInCombat = inCombat;
    if (!inCombat || fightJustOpened) this._gpBackHeld = true;
    if (!this._gpButtonsCurr[GP_BUTTON.B]) this._gpBackHeld = false;

    // Sync the 6 combat slots from Gamepad buttons (RB, RT, X, Y, B, LB)
    for (const [btnIdxStr, slotId] of Object.entries(GP_TO_SLOT)) {
      const btnIdx = Number(btnIdxStr);
      // Only feed B -> slot5 in combat so B acts cleanly as Back/Skip in Menus & Cinematics
      const activeForCombat = btnIdx === GP_BUTTON.B ? inCombat && !this._gpBackHeld : true;
      const isDown = activeForCombat && this._gpButtonsCurr[btnIdx];
      if (this._slots[slotId].gpDown !== isDown) {
        this._slots[slotId].gpDown = isDown;
        this._syncSlotState(slotId);
      }
    }

    // Edge-triggered Gamepad actions
    const justDown = (idx) => this._gpButtonsCurr[idx] && !this._gpButtonsPrev[idx];

    // Feint / Cancel: LT (primary) or A (alt) during combat
    if (inCombat && !fightJustOpened && (justDown(GP_BUTTON.LT) || justDown(GP_BUTTON.A))) {
      this._edges.feintPressed = true;
    }

    // Lock-on recenter: RS (R3)
    if (inCombat && justDown(GP_BUTTON.RS)) {
      this._edges.lockTogglePressed = true;
    }

    // Combat D-Pad: Organizer Privileges (Left=1 Mute All, Down=2 Share Slide, Right=3 Record) & Taunt (Up=T)
    if (inCombat && !fightJustOpened) {
      if (justDown(GP_BUTTON.LEFT)) {
        this._edges.organizerAction = 1;
        this._eventBus?.emit?.('input:organizer', { action: 1, key: 'mute_all', device: 'gamepad' });
      } else if (justDown(GP_BUTTON.DOWN)) {
        this._edges.organizerAction = 2;
        this._eventBus?.emit?.('input:organizer', { action: 2, key: 'share_slide', device: 'gamepad' });
      } else if (justDown(GP_BUTTON.RIGHT)) {
        this._edges.organizerAction = 3;
        this._eventBus?.emit?.('input:organizer', { action: 3, key: 'record_call', device: 'gamepad' });
      }
      if (justDown(GP_BUTTON.UP)) {
        this._edges.tauntPressed = true;
        this._eventBus?.emit?.('input:taunt', { device: 'gamepad' });
      }
    }

    // Pause / Menu: START (in cinematics, route START to quick-skip instead of popping Pause!)
    if (justDown(GP_BUTTON.START)) {
      if (inCinematic) {
        if (this._combatCtx.canSkipCinematic !== false) {
          this._edges.skipPressed = true;
        }
      } else {
        this._edges.pausePressed = true;
        this._emitUiAction({ type: 'pause' });
      }
    }

    // Controls / Moveset Sheet: BACK
    if (justDown(GP_BUTTON.BACK)) {
      this._edges.helpTogglePressed = true;
      this._emitUiAction({ type: 'help' });
    }

    // Cinematic quick-skip: B button (if seen/skippable)
    if (inCinematic && justDown(GP_BUTTON.B) && this._combatCtx.canSkipCinematic !== false) {
      this._edges.skipPressed = true;
    }

    // UI Confirm / Back / Tabs / Rematch
    if (inUI) {
      if (justDown(GP_BUTTON.A)) {
        this._edges.uiConfirm = true;
        this._edges.rematchPressed = true;
        this._emitUiAction({ type: 'confirm' });
      }
      if (justDown(GP_BUTTON.X) && (this._sceneState === GAME_STATE.CINEMATIC_DEFEAT || this._sceneState === GAME_STATE.CINEMATIC_VICTORY || this._sceneState === 'DEFEAT' || this._sceneState === 'VICTORY')) {
        this._edges.rematchPressed = true;
        this._emitUiAction({ type: 'rematch' });
      }
      if (justDown(GP_BUTTON.B)) {
        this._edges.uiBack = true;
        this._emitUiAction({ type: 'back' });
      }
      if (justDown(GP_BUTTON.LB)) {
        this._edges.uiTabPrev = true;
        this._emitUiAction({ type: 'tabPrev' });
      }
      if (justDown(GP_BUTTON.RB)) {
        this._edges.uiTabNext = true;
        this._emitUiAction({ type: 'tabNext' });
      }
    }
  }

  _resetGamepadState() {
    this._gpConnected = false;
    this._gpIndex = -1;
    this._gpName = null;
    this._gpButtonsPrev.fill(false);
    this._gpButtonsCurr.fill(false);
    this._gpTriggerLatched.lt = false;
    this._gpTriggerLatched.rt = false;
    this._gpLeftStick = { x: 0, y: 0, mag: 0 };
    this._gpRightStick = { x: 0, y: 0, mag: 0 };

    for (const id of SLOT_IDS) {
      if (this._slots[id].gpDown) {
        this._slots[id].gpDown = false;
        this._syncSlotState(id);
      }
    }
  }

  // --------------------------------------------------------------------------
  // INTERNAL: UI DIRECTIONAL NAVIGATION WITH SMOOTH KEY/STICK REPEAT
  // --------------------------------------------------------------------------

  _updateUiNavigation(dt) {
    if (!UI_STATES.has(this._sceneState)) {
      this._uiRepeatDirX = 0;
      this._uiRepeatDirY = 0;
      this._uiRepeatTimer = 0;
      this._uiRepeatInitial = true;
      return;
    }

    // Aggregate D-Pad, Left Stick, Arrow Keys & WASD for UI nav
    let dirX = 0;
    let dirY = 0; // -1 up, +1 down

    if (this._gpButtonsCurr[GP_BUTTON.LEFT] || this._keysDown.has('ArrowLeft') || this._keysDown.has('KeyA')) dirX -= 1;
    if (this._gpButtonsCurr[GP_BUTTON.RIGHT] || this._keysDown.has('ArrowRight') || this._keysDown.has('KeyD')) dirX += 1;
    if (this._gpButtonsCurr[GP_BUTTON.UP] || this._keysDown.has('ArrowUp') || this._keysDown.has('KeyW')) dirY -= 1;
    if (this._gpButtonsCurr[GP_BUTTON.DOWN] || this._keysDown.has('ArrowDown') || this._keysDown.has('KeyS')) dirY += 1;

    if (dirX === 0 && Math.abs(this._gpLeftStick.x) > 0.52) {
      dirX = this._gpLeftStick.x > 0 ? 1 : -1;
    }
    if (dirY === 0 && Math.abs(this._gpLeftStick.y) > 0.52) {
      // Remember _gpLeftStick.y is +1 forward/UP -> UI navY is -1 UP, +1 DOWN
      dirY = this._gpLeftStick.y > 0 ? -1 : 1;
    }

    if (dirX === 0 && dirY === 0) {
      this._uiRepeatDirX = 0;
      this._uiRepeatDirY = 0;
      this._uiRepeatTimer = 0;
      this._uiRepeatInitial = true;
      return;
    }

    if (dirX !== this._uiRepeatDirX || dirY !== this._uiRepeatDirY) {
      this._uiRepeatDirX = dirX;
      this._uiRepeatDirY = dirY;
      this._uiRepeatTimer = 0;
      this._uiRepeatInitial = true;
      this._fireUiNav(dirX, dirY);
      return;
    }

    this._uiRepeatTimer += dt;
    const delay = this._uiRepeatInitial ? 0.36 : 0.11;
    if (this._uiRepeatTimer >= delay) {
      this._uiRepeatTimer -= delay;
      this._uiRepeatInitial = false;
      this._fireUiNav(dirX, dirY);
    }
  }

  _fireUiNav(dirX, dirY) {
    this._edges.uiNavX = dirX;
    this._edges.uiNavY = dirY;
    if (dirY < 0) this._emitUiAction({ type: 'nav', dir: 'up' });
    else if (dirY > 0) this._emitUiAction({ type: 'nav', dir: 'down' });
    if (dirX < 0) this._emitUiAction({ type: 'nav', dir: 'left' });
    else if (dirX > 0) this._emitUiAction({ type: 'nav', dir: 'right' });
  }

  // --------------------------------------------------------------------------
  // INTERNAL: DOM EVENT HANDLERS
  // --------------------------------------------------------------------------

  _isTextInputFocused() {
    const el = this._doc?.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
  }

  _isInteractiveUiTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    if (target === this._canvas) return false;
    return Boolean(target.closest(INTERACTIVE_UI_SELECTOR));
  }

  _handleKeyDown(e) {
    if (this._isTextInputFocused()) return;
    const code = e.code;
    this._setDevice('kbm');

    // Prevent scroll/focus steal on Tab, Space, Arrows, F1
    if (PREVENT_DEFAULT_CODES.has(code)) {
      if (COMBAT_STATES.has(this._sceneState) || CINEMATIC_STATES.has(this._sceneState) || code === 'Tab' || code === 'F1') {
        e.preventDefault();
      }
    }

    const isRepeat = e.repeat || this._keysDown.has(code);
    this._keysDown.add(code);
    if (!isRepeat) {
      this._keyPressOrder.set(code, ++this._pressOrderSeq);
    }

    const inCombat = COMBAT_STATES.has(this._sceneState);
    const inUI = UI_STATES.has(this._sceneState);
    const inCinematic = CINEMATIC_STATES.has(this._sceneState);

    // 6 combat slots via KB (LMB/J, RMB/K, Q, E, F|Shift, R + any custom remaps)
    const slotId = this._keyToSlot[code];
    if (slotId) {
      if (inCombat) {
        if (!this._slots[slotId].kbDown) {
          this._slots[slotId].kbDown = true;
          this._syncSlotState(slotId);
        }
      }
    }

    if (isRepeat) return;

    // Pause / Back / Quick-Skip
    if (code === 'Escape') {
      if (inCinematic && this._combatCtx.canSkipCinematic !== false) {
        this._edges.skipPressed = true;
      } else if (inUI && this._sceneState !== GAME_STATE.PAUSED) {
        this._edges.uiBack = true;
        this._emitUiAction({ type: 'back' });
      } else {
        this._edges.pausePressed = true;
        this._emitUiAction({ type: 'pause' });
      }
      return;
    }

    // Feint / Cancel: Space (primary) or C (alt) in combat
    if (inCombat && (code === 'Space' || code === 'KeyC')) {
      this._edges.feintPressed = true;
    }

    // Lock-On Recenter: Tab
    if (inCombat && code === 'Tab') {
      this._edges.lockTogglePressed = true;
    }

    // Organizer Privileges (1/2/3 — @7) & Keynote Taunt (T — @8)
    if (inCombat) {
      if (code.startsWith('Digit')) {
        const orgIdx = Number(code.slice(5));
        if (orgIdx === 1) {
          this._edges.organizerAction = 1;
          this._eventBus?.emit?.('input:organizer', { action: 1, key: 'mute_all', device: 'kbm' });
        } else if (orgIdx === 2) {
          this._edges.organizerAction = 2;
          this._eventBus?.emit?.('input:organizer', { action: 2, key: 'share_slide', device: 'kbm' });
        } else if (orgIdx === 3) {
          this._edges.organizerAction = 3;
          this._eventBus?.emit?.('input:organizer', { action: 3, key: 'record_call', device: 'kbm' });
        }
      } else if (code === 'KeyT') {
        this._edges.tauntPressed = true;
        this._eventBus?.emit?.('input:taunt', { device: 'kbm' });
      }
    }

    // Controls / Moveset Reference overlay: H or F1
    if (code === 'KeyH' || code === 'F1') {
      this._edges.helpTogglePressed = true;
      this._emitUiAction({ type: 'help' });
    }

    // UI Confirm / Back / Tabs / Rematch
    if (inUI) {
      if (code === 'Enter' || code === 'Space') {
        this._edges.uiConfirm = true;
        this._edges.rematchPressed = true;
        this._emitUiAction({ type: 'confirm' });
      } else if (code === 'KeyR' && (this._sceneState === GAME_STATE.CINEMATIC_DEFEAT || this._sceneState === GAME_STATE.CINEMATIC_VICTORY || this._sceneState === 'DEFEAT' || this._sceneState === 'VICTORY')) {
        this._edges.rematchPressed = true;
        this._emitUiAction({ type: 'rematch' });
      } else if (code === 'Backspace') {
        this._edges.uiBack = true;
        this._emitUiAction({ type: 'back' });
      } else if (code === 'KeyQ') {
        this._edges.uiTabPrev = true;
        this._emitUiAction({ type: 'tabPrev' });
      } else if (code === 'KeyE') {
        this._edges.uiTabNext = true;
        this._emitUiAction({ type: 'tabNext' });
      }
    }
  }

  _handleKeyUp(e) {
    const code = e.code;
    this._keysDown.delete(code);

    const slotId = this._keyToSlot[code];
    if (slotId) {
      // Check if ANY other key bound to this same slotId is still held
      let stillHeldByOtherKey = false;
      for (const [k, s] of Object.entries(this._keyToSlot)) {
        if (s === slotId && this._keysDown.has(k)) {
          stillHeldByOtherKey = true;
          break;
        }
      }
      if (this._slots[slotId].kbDown !== stillHeldByOtherKey) {
        this._slots[slotId].kbDown = stillHeldByOtherKey;
        this._syncSlotState(slotId);
      }
    }
  }

  _handleMouseDown(e) {
    this._setDevice('kbm');
    const inCombat = COMBAT_STATES.has(this._sceneState);

    // NEVER intercept clicks meant for UI buttons / WorkLink controls / Menus!
    if (this._isInteractiveUiTarget(e.target)) {
      return;
    }

    this._mouseDown.add(e.button);

    // Optional pointer lock on canvas click during active combat (never blocks trackpad!)
    if (inCombat && this._settings.autoPointerLock && !this._pointerLocked) {
      if (!this._canvas || e.target === this._canvas) {
        this.requestPointerLock();
      }
    }

    // MMB -> Lock-on recenter (or drag orbit fallback when unlocked)
    if (inCombat && e.button === 1) {
      this._edges.lockTogglePressed = true;
      this._lastMouseDragActive = true;
      this._lastMouseClientX = e.clientX;
      this._lastMouseClientY = e.clientY;
      return;
    }

    const slotId = MOUSE_TO_SLOT[e.button];
    if (slotId && inCombat) {
      if (!this._slots[slotId].mouseDown) {
        this._slots[slotId].mouseDown = true;
        this._syncSlotState(slotId);
      }
    }
  }

  _handleMouseUp(e) {
    this._mouseDown.delete(e.button);
    if (e.button === 1) {
      this._lastMouseDragActive = false;
    }
    const slotId = MOUSE_TO_SLOT[e.button];
    if (slotId && this._slots[slotId].mouseDown) {
      this._slots[slotId].mouseDown = false;
      this._syncSlotState(slotId);
    }
  }

  _handleMouseMove(e) {
    const dx = Number.isFinite(e.movementX) ? e.movementX : 0;
    const dy = Number.isFinite(e.movementY) ? e.movementY : 0;

    // Require >6px accumulated mouse travel before flipping gamepad -> kbm (prevents desk jitter!)
    if (this._activeDevice === 'gamepad') {
      this._mouseMoveSwitchAccum += Math.hypot(dx, dy);
      if (this._mouseMoveSwitchAccum >= 6) {
        this._mouseMoveSwitchAccum = 0;
        this._setDevice('kbm');
      }
    } else {
      this._mouseMoveSwitchAccum = 0;
    }

    if (!COMBAT_STATES.has(this._sceneState)) return;

    if (this._pointerLocked) {
      // Clamp browser pointer-lock spike anomalies (>240px in a single event)
      if (Math.abs(dx) <= 240 && Math.abs(dy) <= 240) {
        this._mouseDeltaX += dx;
        this._mouseDeltaY += dy;
      }
    } else if (this._lastMouseDragActive) {
      const ddx = e.clientX - this._lastMouseClientX;
      const ddy = e.clientY - this._lastMouseClientY;
      this._lastMouseClientX = e.clientX;
      this._lastMouseClientY = e.clientY;
      if (Math.abs(ddx) <= 240 && Math.abs(ddy) <= 240) {
        this._mouseDeltaX += ddx;
        this._mouseDeltaY += ddy;
      }
    }
  }

  _handleWheel(e) {
    if (!COMBAT_STATES.has(this._sceneState)) return;
    if (this._isInteractiveUiTarget(e.target)) return;
    const dy = Number.isFinite(e.deltaY) ? Math.sign(e.deltaY) : 0;
    this._wheelDelta += dy;
  }

  _handleContextMenu(e) {
    // Always prevent browser context menu on canvas or during active combat so RMB SLAM feels native!
    if (e.target === this._canvas || COMBAT_STATES.has(this._sceneState)) {
      e.preventDefault();
    }
  }

  _handlePointerLockChange() {
    if (!this._doc) return;
    const locked = Boolean(
      this._doc.pointerLockElement && (!this._canvas || this._doc.pointerLockElement === this._canvas)
    );
    this._pointerLocked = locked;
    if (this._eventBus && typeof this._eventBus.emit === 'function') {
      this._eventBus.emit('input:pointerLockChanged', { locked });
    }
  }

  _handleBlur() {
    this._keysDown.clear();
    this._mouseDown.clear();
    this._mouseDeltaX = 0;
    this._mouseDeltaY = 0;
    this._wheelDelta = 0;
    this._lastMouseDragActive = false;
    this._skipHeld = false;
    this._skipHoldSec = 0;
    this._skipFiredForHold = false;

    for (const id of SLOT_IDS) {
      const s = this._slots[id];
      s.kbDown = false;
      s.mouseDown = false;
      s.gpDown = false;
      s.down = false;
      s.startedInCombat = false;
      s.holdSec = 0;
      s.holdFired = false;
      s.comboImmediateFired = false;
    }
    this._activeHoldSlot = null;
    this.clearBuffer();
  }
}

/** Convenience factory matching studio conventions */
export function createInputManager(opts = {}) {
  return new InputManager(opts);
}

export default InputManager;
