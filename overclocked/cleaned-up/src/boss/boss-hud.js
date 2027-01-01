/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * Diegetic Triple-A Reverse-Soulslike Boss HUD (src/boss/boss-hud.js)
 * Owner: Session 24 (@boss)
 *
 * Synced 1:1 with:
 * - src/contracts/constants.js (@11) & notes/combat-controls-charter.md (@3) — Unified 6x2 Tap/Hold + Feint
 * - src/core/input.js (@13) — BINDING_TABLE live KB+M <-> Gamepad glyphs, hold charge, anticipatingSlot
 * - notes/soulslike-combat-spec.md (@6) — 1,000 HP Boss, 50% P2 Threshold, 100/140 Poise, 0-100 Heat
 *   (75-99% Overclocked +12%, 100% 1.2s Thermal Throttle), 1.70s Espresso Flask w/ 0.85s cancel notch
 * - notes/ui-meeting-spec.md (@75) & index.html (@18) — mounts inside #boss-hud-root honoring
 *   --wl-top-inset / --wl-right-inset / --wl-bottom-inset / --wl-left-inset (ZERO overlap!)
 * - Headless-safe (no-op in Node, zero top-level Three.js dependency).
 */

import {
  ATTACK_SLOTS,
  COMBAT_TUNING,
  GAME_STATE,
  normalizeSlotId,
} from '../contracts/constants.js';
import { EVENTS } from '../contracts/events.js';
import { BINDING_TABLE } from '../core/input.js';

const STYLE_ID = 'boss-hud-styles';

/** Practice-mode employee scouting tips aligned with notes/soulslike-combat-spec.md */
const PRACTICE_SCOUT_TIPS = Object.freeze({
  devon: 'Rolls away from everything: hold the button, let go when the roll ends.',
  chloe: 'Hits back three or four times when you miss: spin the chair (hold LMB / RB).',
  marcus: 'Charges straight at you: turn aside, or ram back (hold F / B).',
  priya: 'Runs off to drink: end the coffee break with the laser (hold Q / X).',
  toby: 'Hides behind a big shield: a grab goes through it (tap F / B).',
  elena: 'Comes from the side: coolant on the floor (tap E / Y), or spin the chair.',
  darius: 'Parries a steady rhythm: hold every swing for a different time, or feint.',
  sora: 'Learns the fastest: mute the call (1 / D-pad left), and keep changing attacks.',
  gideon: 'Pretends to drink: wait until the drinking has really begun.',
  maren: 'Employee #001: show one timing twice, then hold longer.',
  quinn: 'Waits for a grab and strikes back: hit from a distance instead.',
  auditor: 'Waits for a grab and strikes back: hit from a distance instead.',
  hank: 'Wipes your traps off the floor: keep away from the buffer, grab through the shield.',
  kyle: 'Little health, rolls through nearly everything: use attacks with several waves.',
});

/** Canonical 6-button groups matching @3/@13 BINDING_TABLE */
export const SLOT_GROUPS = Object.freeze([
  'slot1',
  'slot2',
  'slot3',
  'slot4',
  'slot5',
  'slot6',
]);

/** Default 6+1 bindings mirrored 1:1 from src/core/input.js BINDING_TABLE */
export const DEFAULT_BINDINGS = Object.freeze({
  slot1: {
    id: 'slot1',
    label: 'STRIKE',
    kbm: 'LMB',
    kbmAlt: '1',
    gamepad: 'RB',
    gamepadStyle: 'bumper',
    tapSlot: ATTACK_SLOTS.STRIKE_TAP,
    holdSlot: ATTACK_SLOTS.STRIKE_HOLD,
  },
  slot2: {
    id: 'slot2',
    label: 'SLAM',
    kbm: 'RMB',
    kbmAlt: '2',
    gamepad: 'RT',
    gamepadStyle: 'trigger',
    tapSlot: ATTACK_SLOTS.SLAM_TAP,
    holdSlot: ATTACK_SLOTS.SLAM_HOLD,
  },
  slot3: {
    id: 'slot3',
    label: 'KEYNOTE',
    kbm: 'Q',
    kbmAlt: '3',
    gamepad: 'X',
    gamepadStyle: 'btn-x',
    tapSlot: ATTACK_SLOTS.KEYNOTE_TAP,
    holdSlot: ATTACK_SLOTS.KEYNOTE_HOLD,
  },
  slot4: {
    id: 'slot4',
    label: 'DEPLOY',
    kbm: 'E',
    kbmAlt: '4',
    gamepad: 'Y',
    gamepadStyle: 'btn-y',
    tapSlot: ATTACK_SLOTS.DEPLOY_TAP,
    holdSlot: ATTACK_SLOTS.DEPLOY_HOLD,
  },
  slot5: {
    id: 'slot5',
    label: 'EXEC',
    kbm: 'F',
    kbmAlt: 'Shift',
    gamepad: 'B',
    gamepadStyle: 'btn-b',
    tapSlot: ATTACK_SLOTS.EXEC_TAP,
    holdSlot: ATTACK_SLOTS.EXEC_HOLD,
  },
  slot6: {
    id: 'slot6',
    label: 'OVERCLOCK',
    kbm: 'R',
    kbmAlt: '6',
    gamepad: 'LB',
    gamepadStyle: 'bumper',
    tapSlot: ATTACK_SLOTS.OVERCLOCK_TAP,
    holdSlot: ATTACK_SLOTS.OVERCLOCK_HOLD,
  },
  feint: {
    id: 'feint',
    label: 'FEINT',
    kbm: 'SPACE',
    kbmAlt: 'C',
    gamepad: 'LT',
    gamepadAlt: 'A',
    gamepadStyle: 'trigger',
  },
  move: { id: 'move', label: 'MOVE', kbm: BINDING_TABLE?.move?.kbm || 'WASD', gamepad: BINDING_TABLE?.move?.gamepad || 'L-STICK' },
  lockOn: { id: 'lockOn', label: 'LOCK', kbm: BINDING_TABLE?.lockOn?.kbm || 'TAB', gamepad: BINDING_TABLE?.lockOn?.gamepad || 'RS' },
  pause: { id: 'pause', label: 'PAUSE', kbm: BINDING_TABLE?.pause?.kbm || 'ESC', gamepad: BINDING_TABLE?.pause?.gamepad || 'START' },
  help: { id: 'help', label: 'ALL 12', kbm: BINDING_TABLE?.help?.kbm || 'H', gamepad: BINDING_TABLE?.help?.gamepad || 'BACK' },
  organizer1: { id: 'organizer1', label: 'MUTE ALL', kbm: BINDING_TABLE?.organizer1?.kbm || '1', gamepad: '◀' },
  organizer2: { id: 'organizer2', label: 'SLIDE', kbm: BINDING_TABLE?.organizer2?.kbm || '2', gamepad: '▼' },
  organizer3: { id: 'organizer3', label: '● REC', kbm: BINDING_TABLE?.organizer3?.kbm || '3', gamepad: '▶' },
  taunt: { id: 'taunt', label: 'TAUNT', kbm: BINDING_TABLE?.taunt?.kbm || 'T', gamepad: '▲' },
});

/** Canonical 12 Phase 1 attacks keyed by UPPER_CASE ATTACK_SLOTS */
export const DEFAULT_P1_MOVES = Object.freeze({
  [ATTACK_SLOTS.STRIKE_TAP]: {
    id: 'p1_flat_org_combo',
    slot: ATTACK_SLOTS.STRIKE_TAP,
    name: 'Flat-Org Swivel Combo',
    shortName: 'Flat-Org Combo',
    tip: '3-hit melee · -8° cooling',
    cooldown: 0.9,
    heatCost: -8,
    holdable: true,
    cools: true,
  },
  [ATTACK_SLOTS.STRIKE_HOLD]: {
    id: 'p1_chair_cleave',
    slot: ATTACK_SLOTS.STRIKE_HOLD,
    name: 'Spinning Chair Cleave',
    shortName: 'Chair Cleave',
    tip: 'Delayed 360° roll-catcher',
    cooldown: 3.4,
    heatCost: 14,
    holdable: true,
  },
  [ATTACK_SLOTS.SLAM_TAP]: {
    id: 'p1_oven_pull',
    slot: ATTACK_SLOTS.SLAM_TAP,
    name: 'The Oven Pull',
    shortName: 'Oven Pull',
    tip: 'GPU slab slam + thermal ring',
    cooldown: 4.2,
    heatCost: 16,
    holdable: true,
  },
  [ATTACK_SLOTS.SLAM_HOLD]: {
    id: 'p1_hockey_stick',
    slot: ATTACK_SLOTS.SLAM_HOLD,
    name: 'Hockey-Stick Keynote Slam',
    shortName: 'Hockey-Stick',
    tip: 'Steerable bar-chart surge',
    cooldown: 5.0,
    heatCost: 18,
    holdable: true,
  },
  [ATTACK_SLOTS.KEYNOTE_TAP]: {
    id: 'p1_wafer_discus',
    slot: ATTACK_SLOTS.KEYNOTE_TAP,
    name: 'Silicon Wafer Discus',
    shortName: 'Wafer Discus',
    tip: 'Fast boomerang anti-heal',
    cooldown: 2.8,
    heatCost: 14,
  },
  [ATTACK_SLOTS.KEYNOTE_HOLD]: {
    id: 'p1_laser_sweep',
    slot: ATTACK_SLOTS.KEYNOTE_HOLD,
    name: 'Keynote Laser Sweep',
    shortName: 'Laser Sweep',
    tip: 'Anti-heal beam + pop line',
    cooldown: 5.2,
    heatCost: 18,
  },
  [ATTACK_SLOTS.DEPLOY_TAP]: {
    id: 'p1_coolant_spill',
    slot: ATTACK_SLOTS.DEPLOY_TAP,
    name: 'Liquid-Coolant Arc & Ignite',
    shortName: 'Coolant Arc',
    tip: 'Zone puddle -> spark burst',
    cooldown: 5.5,
    heatCost: 16,
  },
  [ATTACK_SLOTS.DEPLOY_HOLD]: {
    id: 'p1_rack_drop',
    slot: ATTACK_SLOTS.DEPLOY_HOLD,
    name: 'Server Rack Drop',
    shortName: 'Rack Drop',
    tip: '3 staggered overhead racks',
    cooldown: 6.5,
    heatCost: 22,
  },
  [ATTACK_SLOTS.EXEC_TAP]: {
    id: 'p1_pink_slip_grab',
    slot: ATTACK_SLOTS.EXEC_TAP,
    name: 'Pink-Slip Grab',
    shortName: 'Pink-Slip Grab',
    tip: 'Unblockable command grab',
    cooldown: 5.5,
    heatCost: 18,
    holdable: true,
    unblockable: true,
  },
  [ATTACK_SLOTS.EXEC_HOLD]: {
    id: 'p1_caster_drift',
    slot: ATTACK_SLOTS.EXEC_HOLD,
    name: 'Caster Drift Bulldoze',
    shortName: 'Caster Drift',
    tip: 'Steerable charge + shrapnel',
    cooldown: 4.8,
    heatCost: 18,
  },
  [ATTACK_SLOTS.OVERCLOCK_TAP]: {
    id: 'p1_buy_more_barrage',
    slot: ATTACK_SLOTS.OVERCLOCK_TAP,
    name: '"More You Buy" Barrage',
    shortName: 'GPU Barrage',
    tip: 'Multi-zone homing salvo',
    cooldown: 7.5,
    heatCost: 22,
  },
  [ATTACK_SLOTS.OVERCLOCK_HOLD]: {
    id: 'p1_table_quake',
    slot: ATTACK_SLOTS.OVERCLOCK_HOLD,
    name: 'Pneumatic Floor Quake',
    shortName: 'Floor Quake',
    tip: 'P1 Ultimate: 3-ring quake',
    cooldown: 12.0,
    heatCost: 32,
    ultimate: true,
  },
});

/** Canonical 12 Phase 2 attacks keyed by UPPER_CASE ATTACK_SLOTS (100% trademark-clean) */
export const DEFAULT_P2_MOVES = Object.freeze({
  [ATTACK_SLOTS.STRIKE_TAP]: {
    id: 'p2_frame_gen_combo',
    slot: ATTACK_SLOTS.STRIKE_TAP,
    name: '4x Phantom-Frame Combo',
    shortName: 'Phantom Combo',
    tip: '3 delayed echoes · -8° cool',
    cooldown: 0.85,
    heatCost: -8,
    holdable: true,
    cools: true,
  },
  [ATTACK_SLOTS.STRIKE_HOLD]: {
    id: 'p2_fan_maelstrom',
    slot: ATTACK_SLOTS.STRIKE_HOLD,
    name: 'Six-Wing Cooling Maelstrom',
    shortName: 'Fan Maelstrom',
    tip: 'Vortex pull -> 360° blast',
    cooldown: 4.5,
    heatCost: 18,
    holdable: true,
  },
  [ATTACK_SLOTS.SLAM_TAP]: {
    id: 'p2_wafer_judgment',
    slot: ATTACK_SLOTS.SLAM_TAP,
    name: 'Wafer-Halberd Cross-Judgment',
    shortName: 'Cross-Judgment',
    tip: 'Twin X-cleave + fissures',
    cooldown: 4.2,
    heatCost: 18,
    holdable: true,
  },
  [ATTACK_SLOTS.SLAM_HOLD]: {
    id: 'p2_thermal_floor',
    slot: ATTACK_SLOTS.SLAM_HOLD,
    name: 'Thermal Throttling Floor',
    shortName: 'Thermal Floor',
    tip: 'Superheated triangular grid',
    cooldown: 6.5,
    heatCost: 20,
  },
  [ATTACK_SLOTS.KEYNOTE_TAP]: {
    id: 'p2_prism_halos',
    slot: ATTACK_SLOTS.KEYNOTE_TAP,
    name: 'Prism-Core Orbital Sawblades',
    shortName: 'Prism Halos',
    tip: '6 orbiting silicon blades',
    cooldown: 5.5,
    heatCost: 16,
  },
  [ATTACK_SLOTS.KEYNOTE_HOLD]: {
    id: 'p2_prism_cataclysm',
    slot: ATTACK_SLOTS.KEYNOTE_HOLD,
    name: 'Ray-Traced Prism Cataclysm',
    shortName: 'Prism Cataclysm',
    tip: 'Rotating crystal laser web',
    cooldown: 7.5,
    heatCost: 22,
  },
  [ATTACK_SLOTS.DEPLOY_TAP]: {
    id: 'p2_monolith_prison',
    slot: ATTACK_SLOTS.DEPLOY_TAP,
    name: 'Rack-Scale Monolith Prison',
    shortName: 'Monolith Cage',
    tip: 'Collapsing pillar prison',
    cooldown: 6.8,
    heatCost: 20,
  },
  [ATTACK_SLOTS.DEPLOY_HOLD]: {
    id: 'p2_stock_skybeam',
    slot: ATTACK_SLOTS.DEPLOY_HOLD,
    name: 'Stock-Split Sky-Beam ("$10T")',
    shortName: '$10T Sky-Beam',
    tip: 'Tracking orbital pillar beam',
    cooldown: 6.5,
    heatCost: 22,
  },
  [ATTACK_SLOTS.EXEC_TAP]: {
    id: 'p2_reorg_grab',
    slot: ATTACK_SLOTS.EXEC_TAP,
    name: 'Overclock Singularity Grab',
    shortName: 'Singularity Grab',
    tip: 'Blink-behind anti-heal grab',
    cooldown: 6.0,
    heatCost: 18,
    holdable: true,
    unblockable: true,
  },
  [ATTACK_SLOTS.EXEC_HOLD]: {
    id: 'p2_bandwidth_blink',
    slot: ATTACK_SLOTS.EXEC_HOLD,
    name: 'Bandwidth Blink Triple-Pierce',
    shortName: 'Bandwidth Blink',
    tip: '3 steerable blink slashes',
    cooldown: 5.0,
    heatCost: 18,
  },
  [ATTACK_SLOTS.OVERCLOCK_TAP]: {
    id: 'p2_matrix_meteor',
    slot: ATTACK_SLOTS.OVERCLOCK_TAP,
    name: 'Matrix-Core Meteor Rain',
    shortName: 'Matrix Meteors',
    tip: '3-wave emerald cube rain',
    cooldown: 8.0,
    heatCost: 24,
  },
  [ATTACK_SLOTS.OVERCLOCK_HOLD]: {
    id: 'p2_sovereign_supernova',
    slot: ATTACK_SLOTS.OVERCLOCK_HOLD,
    name: 'Sovereign Supernova',
    shortName: 'Supernova',
    tip: 'P2 Ultimate: rings + beams',
    cooldown: 12.0,
    heatCost: 32,
    ultimate: true,
  },
});

const REASON_STYLES = Object.freeze({
  ROLL_CATCH: { label: 'ROLL CAUGHT! +25%', icon: '★', tone: 'gold', big: true },
  CONDITIONED_ROLL_CATCH: { label: 'FOOLED · ROLL CAUGHT!', icon: '★', tone: 'gold', big: true },
  HEAL_INTERCEPT: { label: 'HEAL INTERRUPTED!', icon: '☕', tone: 'orange', big: true },
  GUARD_BREAK: { label: 'GUARD BREAK!', icon: '◈', tone: 'cyan', big: true },
  EXHAUSTED_PUNISH: { label: 'HIT WHILE EXHAUSTED!', icon: '⚡', tone: 'gold', big: true },
  GRABBED: { label: 'TERMINATED!', icon: '✕', tone: 'crimson', big: true },
  COUNTER_HIT: { label: 'COUNTER HIT!', icon: '◆', tone: 'gold', big: true },
  FINISHER: { label: 'SEVERANCE DELIVERED', icon: '★', tone: 'emerald', big: true },
  HIT: { label: 'HIT', icon: '•', tone: 'emerald', big: false },
  DODGED_IFRAMES: { label: 'DODGED', icon: '↺', tone: 'muted', big: false },
  BLOCKED: { label: 'BLOCKED', icon: '⛨', tone: 'steel', big: false },
  PARRIED: { label: 'PARRIED!', icon: '⚔', tone: 'crimson', big: true },
  WHIFFED: { label: 'MISSED', icon: '○', tone: 'muted', big: false },
  FEINT: { label: 'FEINT!', icon: '◈', tone: 'cyan', big: false },
  FEINT_BAIT: { label: 'THEY FELL FOR IT!', icon: '◈', tone: 'cyan', big: true },
  POISE_BREAK: { label: 'YOU ARE STAGGERED!', icon: '⚡', tone: 'crimson', big: true },
  THERMAL_THROTTLE: { label: 'OVERHEATED · 1.2s', icon: '🔥', tone: 'orange', big: true },
  ADAPTED: { label: 'THE CALL LEARNED THIS', icon: '◉', tone: 'indigo', big: false },
});

/** One blow often earns several words: only the most important one shows at the target. */
const WORD_RANK = Object.freeze({
  FINISHER: 9, GRABBED: 8, POISE_BREAK: 8, PARRIED: 8, HEAL_INTERCEPT: 7, GUARD_BREAK: 7,
  ROLL_CATCH: 6, CONDITIONED_ROLL_CATCH: 6, FEINT_BAIT: 5, EXHAUSTED_PUNISH: 5, THERMAL_THROTTLE: 5,
  BLOCKED: 4, DODGED_IFRAMES: 4, COUNTER_HIT: 3, FEINT: 2,
});

const HIDDEN_STATES = new Set([
  GAME_STATE.BOOT,
  GAME_STATE.MENU,
  GAME_STATE.CINEMATIC_OPENING,
  GAME_STATE.CINEMATIC_PHASE2,
  GAME_STATE.CINEMATIC_VICTORY,
  GAME_STATE.CINEMATIC_DEFEAT,
  'MAIN_MENU',
  'TITLE',
  'OPENING',
  'PHASE2_CINEMA',
  'VICTORY',
  'DEFEAT',
  'CINEMATIC',
]);

const FLASK_SVG = `<svg viewBox="0 0 20 24" class="bh-flask-svg" aria-hidden="true">
  <path class="bh-flask-lid" d="M6 2h8v2.5H6zM4.5 4.8h11v2H4.5z"/>
  <path class="bh-flask-body" d="M5.5 7.5h9l-1.1 13.5a1.6 1.6 0 0 1-1.6 1.5H8.2a1.6 1.6 0 0 1-1.6-1.5L5.5 7.5z"/>
  <path class="bh-flask-band" d="M5.9 11.5h8.2l-.3 4.2H6.2z"/>
</svg>`;

const WING_CREST_SVG = `<svg viewBox="0 0 42 22" class="bh-wing-svg" aria-hidden="true">
  <path d="M40 11 L24 3 L28 9 L12 5 L18 11 L2 11 L18 13 L12 19 L28 14 L24 20 Z" fill="currentColor"/>
</svg>`;

const RETICLE_SVG = `<svg viewBox="0 0 64 64" class="bh-reticle-svg" aria-hidden="true">
  <circle class="bh-ret-ring-bg" cx="32" cy="32" r="24"/>
  <circle class="bh-ret-hold-arc" cx="32" cy="32" r="24" stroke-dasharray="150.8" stroke-dashoffset="150.8"/>
  <polygon class="bh-ret-diamond" points="32,12 52,32 32,52 12,32"/>
  <circle class="bh-ret-core" cx="32" cy="32" r="3"/>
  <path class="bh-ret-brackets" d="M10 20 L10 10 L20 10 M44 10 L54 10 L54 20 M54 44 L54 54 L44 54 M20 54 L10 54 L10 44"/>
</svg>`;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function fmtInt(n) {
  return Math.max(0, Math.round(Number(n) || 0)).toLocaleString('en-US');
}

function sanitizeKey(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Project a 3D world point (x, y, z) into stage pixel coordinates using Three.js camera matrices
 * with ZERO top-level Three.js imports.
 */
function projectWorldToScreen(wx, wy, wz, camera, stageRect) {
  if (!camera || !camera.matrixWorldInverse || !camera.projectionMatrix) return null;
  const v = camera.matrixWorldInverse.elements;
  const p = camera.projectionMatrix.elements;
  if (!v || !p || v.length < 16 || p.length < 16) return null;

  const vx = v[0] * wx + v[4] * wy + v[8] * wz + v[12];
  const vy = v[1] * wx + v[5] * wy + v[9] * wz + v[13];
  const vz = v[2] * wx + v[6] * wy + v[10] * wz + v[14];
  const vw = v[3] * wx + v[7] * wy + v[11] * wz + v[15];

  const cx = p[0] * vx + p[4] * vy + p[8] * vz + p[12] * vw;
  const cy = p[1] * vx + p[5] * vy + p[9] * vz + p[13] * vw;
  const cz = p[2] * vx + p[6] * vy + p[10] * vz + p[14] * vw;
  const cw = p[3] * vx + p[7] * vy + p[11] * vz + p[15] * vw;

  if (cw <= 0.001) return null;
  const ndcX = cx / cw;
  const ndcY = cy / cw;
  const ndcZ = cz / cw;
  if (ndcZ < -1 || ndcZ > 1.05) return null;

  const fullW = typeof window !== 'undefined' ? window.innerWidth : 1920;
  const fullH = typeof window !== 'undefined' ? window.innerHeight : 1080;
  const screenX = (ndcX * 0.5 + 0.5) * fullW;
  const screenY = (-ndcY * 0.5 + 0.5) * fullH;

  // Convert full-window pixel coords into inset-stage local coords
  const localX = screenX - (stageRect.left || 0);
  const localY = screenY - (stageRect.top || 0);

  return {
    x: localX,
    y: localY,
    inBounds: localX >= -40 && localX <= stageRect.width + 40 && localY >= -40 && localY <= stageRect.height + 40,
    depth: cw,
  };
}

function injectStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
/* ============================================================================
   OVERCLOCKED: THE LAST ALL-HANDS — DIEGETIC BOSS HUD (Dark Luxury Silicon Gothic)
   ============================================================================ */
.bh-stage {
  position: fixed;
  top: var(--wl-top-inset, 0px);
  right: var(--wl-right-inset, 0px);
  bottom: var(--wl-bottom-inset, 0px);
  left: var(--wl-left-inset, 0px);
  pointer-events: none;
  font-family: var(--font-brand, 'Space Grotesk', 'Inter', system-ui, sans-serif);
  color: #ECEFF4;
  user-select: none;
  overflow: hidden;
  transition: opacity 0.32s cubic-bezier(0.22, 1, 0.36, 1), transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
.bh-stage[data-visible="false"] {
  opacity: 0;
  transform: scale(1.012);
}
.bh-stage * {
  box-sizing: border-box;
}

/* --- Subtle Screen-Edge Vignette Feedback --- */
.bh-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.14s ease-out;
  will-change: opacity;
}
.bh-vignette-damage {
  background: radial-gradient(ellipse at center, transparent 58%, rgba(255, 42, 75, 0.42) 100%);
}
.bh-vignette-overclock {
  background: radial-gradient(ellipse at center, transparent 62%, rgba(76, 255, 26, 0.22) 92%, rgba(0, 240, 168, 0.3) 100%);
}
.bh-vignette-throttle {
  background: radial-gradient(ellipse at center, transparent 55%, rgba(255, 90, 31, 0.38) 100%);
}
.bh-vignette-flash {
  background: radial-gradient(ellipse at center, rgba(76, 255, 26, 0.25) 0%, rgba(230, 184, 76, 0.16) 55%, transparent 100%);
}

/* ============================================================================
   TOP-CENTER: CHALLENGER (EMPLOYEE) TACTICAL BAR
   ============================================================================ */
.bh-emp-wrap {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  width: clamp(390px, 34vw, 510px);
  display: flex;
  flex-direction: column;
  gap: 5px;
  transition: opacity 0.26s ease, transform 0.26s ease;
}
.bh-emp-wrap[data-active="false"] {
  opacity: 0;
  transform: translate(-50%, -10px);
}
.bh-emp-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  padding: 0 4px;
}
.bh-emp-id {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}
.bh-emp-name {
  font-family: var(--font-soul, 'Cinzel', Georgia, serif);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.11em;
  color: #F6F8FB;
  text-transform: uppercase;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.92), 0 0 18px rgba(0, 0, 0, 0.7);
  white-space: nowrap;
}
.bh-emp-role {
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #B4C0CE;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.95);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-emp-tag {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 2px 6px;
  border-radius: 2px;
  text-transform: uppercase;
  background: rgba(230, 184, 76, 0.18);
  border: 1px solid rgba(230, 184, 76, 0.65);
  color: #F8D87C;
  display: none;
  white-space: nowrap;
}
.bh-emp-tag.show { display: inline-flex; align-items: center; }
.bh-emp-tag.secret {
  background: rgba(255, 42, 75, 0.2);
  border-color: rgba(255, 90, 115, 0.75);
  color: #FF8AA0;
}

/* Espresso Flasks */
.bh-flasks {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  background: rgba(13, 16, 20, 0.7);
  border: 1px solid rgba(255, 181, 107, 0.25);
  border-radius: 3px;
}
.bh-flask-pip {
  width: 15px;
  height: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s ease, opacity 0.2s ease;
}
.bh-flask-svg { width: 100%; height: 100%; }
.bh-flask-lid { fill: #98A4B3; }
.bh-flask-body { fill: #FFB56B; stroke: rgba(255, 224, 185, 0.6); stroke-width: 0.7; }
.bh-flask-band { fill: #E8923A; }
.bh-flask-pip.empty { opacity: 0.25; }
.bh-flask-pip.empty .bh-flask-body { fill: #2B313B; stroke: #566070; }
.bh-flask-pip.empty .bh-flask-band { fill: #1D222A; }
.bh-flask-pip.drinking {
  transform: scale(1.3);
  filter: drop-shadow(0 0 8px #FF9D2E);
  animation: bhPulseFast 1.1s ease-in-out infinite alternate;
}

.bh-flask-group { display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.bh-mini-label {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #C9D5E2;
  text-shadow: 0 1px 4px #000, 0 0 8px rgba(0, 0, 0, 0.9);
  white-space: nowrap;
}
.bh-stam-label {
  position: absolute;
  left: 14px;
  bottom: 3px;
  font-size: 8px;
  line-height: 9px;
  letter-spacing: 0.12em;
  color: #F4FFF6;
  text-shadow: 0 0 3px #000, 0 0 3px #000, 0 1px 2px #000;
  pointer-events: none;
}

/* Employee Bars Frame */
.bh-emp-bars {
  background: rgba(13, 16, 20, 0.8);
  border: 1px solid rgba(180, 196, 214, 0.22);
  padding: 5px 6px;
  clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 8px 100%, 0 50%);
  box-shadow: 0 6px 22px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
  gap: 4px;
  position: relative;
}
.bh-emp-bars { transition: border-color 0.45s ease-out; }
.bh-emp-bars.hit-flash { border-color: rgba(255, 255, 255, 0.62); transition-duration: 0.09s; }
.bh-bar-track {
  position: relative;
  width: 100%;
  background: rgba(8, 10, 14, 0.92);
  overflow: hidden;
}
.bh-emp-hp-track {
  height: 11px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.bh-bar-trail {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  background: linear-gradient(90deg, #D89E32, #F9DC82);
  will-change: transform;
}
.bh-emp-hp-fill {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  background: linear-gradient(90deg, #9F1B35 0%, #DF2B4B 60%, #FF5876 100%);
  box-shadow: inset 0 1px 0 rgba(255, 210, 220, 0.35);
  will-change: transform;
}
.bh-emp-hp-readout {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-variant-numeric: tabular-nums;
  font-size: 9.5px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.93);
  text-shadow: 0 1px 3px #000;
  display: flex;
  align-items: center;
  gap: 6px;
}
.bh-burst-dmg {
  color: #FFE08A;
  font-weight: 800;
  opacity: 0;
  transition: opacity 0.25s ease;
}
.bh-burst-dmg.show { opacity: 1; }

/* Employee Stamina Track */
.bh-emp-stam-track {
  height: 9px;
  border: 1px solid rgba(76, 255, 26, 0.16);
}
.bh-emp-stam-trail {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  background: rgba(255, 255, 255, 0.35);
  will-change: transform;
}
.bh-emp-stam-fill {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  background: linear-gradient(90deg, #10B981 0%, #34D399 55%, #86EFAC 100%);
  will-change: transform;
  transition: background 0.15s ease;
}
.bh-emp-stam-track.low .bh-emp-stam-fill {
  background: linear-gradient(90deg, #DC2626 0%, #FF5A1F 60%, #FFB56B 100%);
}
.bh-emp-stam-track.exhausted {
  border-color: #FF5A1F;
  box-shadow: 0 0 10px rgba(255, 90, 31, 0.65);
  animation: bhPulseFast 1.1s ease-in-out infinite alternate;
}

/* Employee Tactical Alert & WorkLink Adaptation Row */
.bh-emp-subrow {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 6px;
  min-height: 22px;
}
.bh-emp-alert {
  display: none;
  align-items: center;
  gap: 7px;
  padding: 2px 10px;
  border-radius: 2px;
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.65);
}
.bh-emp-alert.show { display: inline-flex; }
.bh-emp-alert.exhausted {
  background: rgba(255, 72, 24, 0.26);
  border: 1px solid #FF6A3D;
  color: #FFD2B8;
  animation: bhPulseFast 1.1s ease-in-out infinite alternate;
}
.bh-emp-alert.healing {
  background: rgba(232, 146, 58, 0.3);
  border: 1px solid #FFB56B;
  color: #FFF0D1;
  animation: bhPulseFast 1.1s ease-in-out infinite alternate;
}
.bh-emp-alert.guard-broken {
  background: rgba(0, 240, 168, 0.22);
  border: 1px solid #00F0A8;
  color: #D2FFF0;
}
.bh-emp-alert.guarding {
  background: rgba(110, 155, 210, 0.22);
  border: 1px solid rgba(140, 185, 235, 0.65);
  color: #D2E7FF;
  font-size: 10px;
}
/* 1.70s Espresso Heal Bar with 0.85s (50%) Interrupt Deadline Notch! */
.bh-heal-bar-mini {
  position: relative;
  width: 68px;
  height: 6px;
  background: rgba(0, 0, 0, 0.68);
  border: 1px solid rgba(255, 210, 140, 0.45);
  border-radius: 2px;
  overflow: hidden;
}
.bh-heal-bar-mini::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 2px;
  background: #FF2A4B;
  box-shadow: 0 0 4px #FF2A4B;
  z-index: 3;
}
.bh-heal-bar-mini-fill {
  height: 100%;
  width: 100%;
  transform-origin: left center;
  background: linear-gradient(90deg, #FFB56B, #FFF0A8);
}

.bh-adapted-list {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.bh-adapted-chip {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.05em;
  padding: 2px 7px;
  border-radius: 2px;
  background: rgba(91, 95, 199, 0.3);
  border: 1px solid rgba(123, 131, 235, 0.72);
  color: #DCE0FF;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
}

/* ============================================================================
   BOTTOM-CENTER: MONUMENTAL SOULSLIKE BOSS BAR (JETT MERCER / SINGULARITY)
   ============================================================================ */
.bh-boss-wrap {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  width: clamp(455px, 37vw, 680px);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.bh-boss-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  padding: 0 6px;
}
.bh-boss-title-group {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
}
.bh-boss-name {
  font-family: var(--font-soul, 'Cinzel', Georgia, serif);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.11em;
  color: #F4F7FA;
  text-transform: uppercase;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.95), 0 0 18px rgba(76, 255, 26, 0.18);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.4s ease, text-shadow 0.4s ease;
}
.bh-stage[data-phase="2"] .bh-boss-name {
  font-size: 14.5px;
  letter-spacing: 0.08em;
  color: #E7FFDF;
  text-shadow: 0 2px 14px rgba(0, 0, 0, 0.95), 0 0 20px rgba(76, 255, 26, 0.55), 0 0 36px rgba(230, 184, 76, 0.35);
}
.bh-boss-subtitle {
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #95A6B8;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.95);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 1;
}
.bh-stage[data-phase="2"] .bh-boss-subtitle { color: #8AFCA0; }

/* Active Attack Telegraph & Hold-Delay Pill */
.bh-attack-pill {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 2px 9px;
  background: rgba(13, 16, 20, 0.82);
  border: 1px solid rgba(76, 255, 26, 0.24);
  border-radius: 2px;
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #B8C7D6;
  max-width: 245px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-attack-pill[data-stage="windup"] { border-color: rgba(255, 181, 107, 0.75); color: #FFE0B8; }
.bh-attack-pill[data-stage="hold"] {
  border-color: #E6B84C;
  background: rgba(230, 184, 76, 0.2);
  color: #FFF2BE;
  box-shadow: 0 0 12px rgba(230, 184, 76, 0.35);
}
.bh-attack-pill[data-stage="active"] {
  border-color: #4CFF1A;
  background: rgba(76, 255, 26, 0.22);
  color: #E3FFDA;
  box-shadow: 0 0 12px rgba(76, 255, 26, 0.42);
}
.bh-attack-pill[data-stage="feint"] {
  border-color: #00F0A8;
  background: rgba(0, 240, 168, 0.22);
  color: #D4FFF2;
}
.bh-attack-pill[data-stage="recovery"] { border-color: rgba(150, 166, 185, 0.35); color: #8D9CAE; }
.bh-attack-pill[data-stage="stagger"] {
  border-color: #FF2A4B;
  background: rgba(255, 42, 75, 0.25);
  color: #FFC6D0;
}
.bh-attack-pill-bar {
  width: 42px;
  height: 4px;
  background: rgba(255, 255, 255, 0.14);
  border-radius: 1px;
  overflow: hidden;
  display: none;
}
.bh-attack-pill[data-stage="windup"] .bh-attack-pill-bar,
.bh-attack-pill[data-stage="hold"] .bh-attack-pill-bar,
.bh-attack-pill[data-stage="active"] .bh-attack-pill-bar { display: block; }
.bh-attack-pill-fill {
  height: 100%;
  width: 100%;
  transform-origin: left center;
  background: #4CFF1A;
}
.bh-attack-pill[data-stage="hold"] .bh-attack-pill-fill { background: #E6B84C; }
.bh-attack-pill[data-stage="windup"] .bh-attack-pill-fill { background: #FFB56B; }

/* Boss HP Frame + Wing Brackets */
.bh-boss-hp-shell {
  position: relative;
  display: flex;
  align-items: center;
}
.bh-wing-bracket {
  width: 32px;
  height: 18px;
  color: transparent;
  opacity: 0;
  transform: scaleX(0.3);
  transition: opacity 0.55s ease, transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), color 0.55s ease;
  flex: 0 0 auto;
}
.bh-wing-bracket.right { transform: scaleX(-0.3); }
.bh-stage[data-phase="2"] .bh-wing-bracket {
  opacity: 1;
  color: #4CFF1A;
  transform: scaleX(1);
  filter: drop-shadow(0 0 8px rgba(76, 255, 26, 0.65));
}
.bh-stage[data-phase="2"] .bh-wing-bracket.right { transform: scaleX(-1); }

.bh-boss-hp-frame {
  position: relative;
  flex: 1;
  height: 22px;
  padding: 3px;
  background: linear-gradient(180deg, rgba(24, 29, 36, 0.94) 0%, rgba(11, 14, 18, 0.96) 100%);
  border: 1px solid rgba(190, 206, 224, 0.28);
  box-shadow: 0 6px 26px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0 50%);
  transition: border-color 0.35s ease, box-shadow 0.35s ease;
}
.bh-stage[data-phase="2"] .bh-boss-hp-frame {
  border-color: rgba(76, 255, 26, 0.68);
  box-shadow: 0 6px 28px rgba(0, 0, 0, 0.8), 0 0 22px rgba(76, 255, 26, 0.28), inset 0 0 12px rgba(0, 240, 168, 0.16);
}
.bh-boss-hp-frame.hit-shake { animation: bhBarShake 0.18s linear; }

.bh-boss-hp-track {
  position: relative;
  width: 100%;
  height: 100%;
  background: #080B0F;
  overflow: hidden;
}
.bh-boss-hp-track::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: repeating-linear-gradient(
    -60deg,
    rgba(255, 255, 255, 0.045) 0px,
    rgba(255, 255, 255, 0.045) 1px,
    transparent 1px,
    transparent 9px
  );
  pointer-events: none;
  z-index: 3;
}
.bh-boss-hp-fill {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  background: linear-gradient(90deg, #0D5E2A 0%, #1CA344 50%, #4CFF1A 100%);
  box-shadow: inset 0 1px 0 rgba(220, 255, 210, 0.45);
  will-change: transform;
  z-index: 2;
}
.bh-stage[data-phase="2"] .bh-boss-hp-fill {
  background: linear-gradient(90deg, #00A87A 0%, #28E850 45%, #4CFF1A 78%, #F4D06F 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 230, 0.65), 0 0 14px rgba(76, 255, 26, 0.55);
}
.bh-boss-hp-frame.low-hp .bh-boss-hp-fill {
  background: linear-gradient(90deg, #7A1426 0%, #CC2642 60%, #FF5A36 100%);
}
.bh-boss-hp-trail { z-index: 1; }

/* 50% OVERCLOCK THRESHOLD NOTCH */
.bh-threshold-marker {
  position: absolute;
  left: 50%;
  top: -5px;
  bottom: -5px;
  width: 2px;
  transform: translateX(-50%);
  background: linear-gradient(180deg, #F6D87E 0%, #4CFF1A 50%, #F6D87E 100%);
  box-shadow: 0 0 8px rgba(76, 255, 26, 0.75);
  z-index: 6;
  transition: opacity 0.35s ease, transform 0.35s ease;
}
.bh-threshold-diamond {
  position: absolute;
  top: -4px;
  left: 50%;
  width: 9px;
  height: 9px;
  transform: translateX(-50%) rotate(45deg);
  background: #0D1014;
  border: 1.5px solid #E6B84C;
  box-shadow: 0 0 8px rgba(230, 184, 76, 0.85);
}
.bh-threshold-label {
  position: absolute;
  top: -17px;
  left: 50%;
  transform: translateX(-50%);
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 8.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #E6B84C;
  text-shadow: 0 1px 4px #000;
  white-space: nowrap;
  opacity: 0.85;
}
.bh-threshold-marker.near { animation: bhThresholdCrackle 1.3s ease-in-out infinite alternate; }
.bh-threshold-marker.near .bh-threshold-label { color: #4CFF1A; opacity: 1; }
.bh-threshold-marker.shattered { opacity: 0; transform: translateX(-50%) scale(2.4); }
.bh-threshold-burst {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid #4CFF1A;
  transform: translate(-50%, -50%) scale(0.2);
  opacity: 0;
  z-index: 8;
}
.bh-threshold-burst.pop { animation: bhShatterBurst 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

.bh-boss-hp-readout {
  position: absolute;
  inset: 0 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-variant-numeric: tabular-nums;
  font-size: 10.5px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.95);
  text-shadow: 0 1px 4px #000;
  z-index: 5;
}
.bh-immortal-chip {
  display: none;
  align-items: center;
  gap: 4px;
  padding: 0 6px;
  border-radius: 2px;
  background: rgba(76, 255, 26, 0.22);
  border: 1px solid rgba(76, 255, 26, 0.7);
  color: #D7FFCE;
  font-size: 9.5px;
  letter-spacing: 0.08em;
}
.bh-immortal-chip.show { display: inline-flex; }

/* Sub-Telemetry Row: Thermal Heat (w/ 75% Overclock Tick) | Feint Status | Poise */
.bh-boss-subbars {
  display: grid;
  grid-template-columns: 1fr 128px 1fr;
  align-items: center;
  gap: 8px;
  padding: 0 8px;
}
.bh-subbar-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.bh-subbar-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-variant-numeric: tabular-nums;
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #9FB0C2;
  text-shadow: 0 1px 4px #000;
}
.bh-subbar-track {
  height: 6px;
  background: rgba(9, 12, 16, 0.92);
  border: 1px solid rgba(180, 198, 218, 0.2);
  position: relative;
  overflow: hidden;
}
/* 75% Overclock Zone Tick on Thermal Bar */
.bh-heat-track::after {
  content: '';
  position: absolute;
  left: 75%;
  top: 0;
  bottom: 0;
  width: 1.5px;
  background: rgba(230, 184, 76, 0.85);
  z-index: 3;
}
.bh-heat-fill {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  background: linear-gradient(90deg, #1698B8 0%, #00E89D 55%, #4CFF1A 78%, #FF8A1F 100%);
  will-change: transform;
}
.bh-subbar-group.overclocked .bh-subbar-meta { color: #4CFF1A; }
.bh-subbar-group.overclocked .bh-subbar-track {
  border-color: rgba(76, 255, 26, 0.85);
  box-shadow: 0 0 10px rgba(76, 255, 26, 0.45);
}
.bh-subbar-group.throttled .bh-subbar-meta {
  color: #FF6B3D;
  animation: bhPulseFast 1.1s ease-in-out infinite alternate;
}
.bh-subbar-group.throttled .bh-heat-fill {
  background: linear-gradient(90deg, #C81E2B, #FF5A1F, #FFB56B);
}
.bh-subbar-group.throttled .bh-subbar-track {
  border-color: #FF5A1F;
  box-shadow: 0 0 12px rgba(255, 90, 31, 0.65);
}

/* Center Live Feint Cancel Pill */
.bh-feint-pill {
  position: relative;
  height: 22px;
  background: rgba(10, 14, 18, 0.88);
  border: 1px solid rgba(180, 198, 218, 0.24);
  border-radius: 2px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: border-color 0.14s ease, box-shadow 0.14s ease;
}
.bh-feint-cd-fill {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  transform: scaleX(0);
  background: rgba(0, 0, 0, 0.62);
}
.bh-feint-text {
  position: relative;
  z-index: 2;
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #B4C2D2;
  text-shadow: 0 1px 3px #000;
  white-space: nowrap;
}
.bh-feint-pill.can-feint {
  border-color: #00F0A8;
  background: rgba(0, 240, 168, 0.18);
  box-shadow: 0 0 14px rgba(0, 240, 168, 0.45);
  animation: bhPulseFast 1.1s ease-in-out infinite alternate;
}
.bh-feint-pill.can-feint .bh-feint-text { color: #E4FFF6; }
.bh-feint-pill.on-cd { opacity: 0.55; }

/* Poise Subbar */
.bh-poise-fill {
  position: absolute;
  inset: 0;
  transform-origin: right center;
  background: linear-gradient(270deg, #94A3B8 0%, #CBD5E1 50%, #7DD3FC 100%);
  will-change: transform;
}
.bh-subbar-group.poise-low .bh-poise-fill { background: linear-gradient(270deg, #EA580C, #FBBF24); }
.bh-subbar-group.poise-broken .bh-subbar-meta {
  color: #FF4D6D;
  animation: bhPulseFast 1.1s ease-in-out infinite alternate;
}
.bh-subbar-group.poise-broken .bh-subbar-track { border-color: #FF2A4B; }

/* ============================================================================
   BOTTOM-LEFT: LOCKED 6x2 TAP/HOLD + FEINT COMMAND MATRIX (2x3 COMPACT CARDS)
   ============================================================================ */
.bh-controls-wrap {
  position: absolute;
  bottom: 16px;
  left: 16px;
  width: clamp(296px, 21.5vw, 384px);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* Expandable 12-Move Reference Drawer ([H] / [BACK]) */
.bh-movelist-drawer {
  background: rgba(11, 14, 19, 0.964);
  border: 1px solid rgba(76, 255, 26, 0.38);
  border-radius: 4px;
  padding: 8px 10px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.78);
  display: none;
  flex-direction: column;
  gap: 5px;
}
.bh-movelist-drawer.open { display: flex; }
.bh-drawer-title {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.09em;
  color: #4CFF1A;
  text-transform: uppercase;
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
  padding-bottom: 4px;
}
.bh-drawer-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 3px;
}
.bh-drawer-row {
  display: grid;
  grid-template-columns: 82px 1fr;
  align-items: center;
  gap: 6px;
  font-size: 10.5px;
  line-height: 1.25;
}
.bh-drawer-gesture {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9.5px;
  color: #E6B84C;
  font-weight: 700;
}
.bh-drawer-name { color: #ECEFF4; font-weight: 600; }
.bh-drawer-tip { color: #8E9EAE; font-size: 9.5px; margin-left: 5px; }

/* Compact 6-Pill Tactical Console */
.bh-dock {
  background: rgba(11, 14, 19, 0.901);
  border: 1px solid rgba(180, 198, 220, 0.2);
  border-left: 2px solid #28D800;
  border-radius: 3px;
  padding: 7px 8px;
  box-shadow: 0 8px 26px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.bh-stage[data-phase="2"] .bh-dock {
  border-left-color: #4CFF1A;
  border-color: rgba(76, 255, 26, 0.34);
}
.bh-dock-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.bh-dock-phase {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #8CF57A;
  text-transform: uppercase;
  display: flex;
  align-items: center;
  gap: 6px;
}
.bh-dock-hint-chip {
  padding: 1px 5px;
  border-radius: 2px;
  background: rgba(230, 184, 76, 0.14);
  border: 1px solid rgba(230, 184, 76, 0.35);
  color: #F4D88B;
  font-size: 8.5px;
  letter-spacing: 0.06em;
}
.bh-input-badge {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.07em;
  padding: 2px 6px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #D5E0EC;
  text-transform: uppercase;
}
.bh-stage[data-input-mode="gamepad"] .bh-input-badge {
  background: rgba(76, 255, 26, 0.14);
  border-color: rgba(76, 255, 26, 0.45);
  color: #B8FFA8;
}

/* 2x3 Grid of 6 Tap/Hold Action Pills */
.bh-slots-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}
.bh-slot-card {
  position: relative;
  display: grid;
  grid-template-columns: 38px 1fr;
  align-items: center;
  gap: 6px;
  padding: 4px 6px;
  border-radius: 3px;
  background: rgba(22, 27, 34, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.08);
  overflow: hidden;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.bh-slot-card.active-tap,
.bh-slot-card.active-hold {
  border-color: #4CFF1A;
  background: rgba(76, 255, 26, 0.16);
  box-shadow: inset 0 0 12px rgba(76, 255, 26, 0.22);
}
.bh-slot-card.charging {
  border-color: #E6B84C;
  background: rgba(230, 184, 76, 0.16);
}
.bh-slot-card.on-cd { opacity: 0.62; }

.bh-slot-cd-fill {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  transform: scaleX(0);
  background: rgba(6, 9, 13, 0.66);
  pointer-events: none;
  z-index: 1;
}
.bh-slot-hold-bar {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 2.5px;
  width: 100%;
  transform-origin: left center;
  transform: scaleX(0);
  background: linear-gradient(90deg, #E6B84C 0%, #4CFF1A 100%);
  pointer-events: none;
  z-index: 4;
}

/* Glyph + Radial Charge Ring */
.bh-glyph-wrap {
  position: relative;
  z-index: 2;
  width: 36px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.bh-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 22px;
  padding: 0 5px;
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.04em;
  border-radius: 3px;
  background: linear-gradient(180deg, #2D3542 0%, #171C24 100%);
  border: 1px solid rgba(210, 224, 240, 0.36);
  border-bottom-width: 2px;
  color: #F4F8FC;
  text-shadow: 0 1px 2px #000;
}
.bh-stage[data-input-mode="gamepad"] .bh-glyph { border-radius: 999px; }
.bh-stage[data-input-mode="gamepad"] .bh-glyph[data-gp="bumper"] {
  border-radius: 6px 6px 3px 3px;
  border-color: #93C5FD;
  color: #E0F2FE;
}
.bh-stage[data-input-mode="gamepad"] .bh-glyph[data-gp="trigger"] {
  border-radius: 4px 4px 9px 9px;
  border-color: #FCD34D;
  color: #FEF3C7;
}
.bh-stage[data-input-mode="gamepad"] .bh-glyph[data-gp="btn-x"] {
  background: radial-gradient(circle at 35% 30%, #2B7FFF, #143D85);
  border-color: #93C5FD;
}
.bh-stage[data-input-mode="gamepad"] .bh-glyph[data-gp="btn-y"] {
  background: radial-gradient(circle at 35% 30%, #D99B16, #7A5208);
  border-color: #FDE68A;
}
.bh-stage[data-input-mode="gamepad"] .bh-glyph[data-gp="btn-b"] {
  background: radial-gradient(circle at 35% 30%, #E02B48, #7E1326);
  border-color: #FDA4AF;
}

.bh-slot-moves {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.bh-mv-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
  line-height: 1.2;
}
.bh-mv-tap {
  font-size: 11px;
  font-weight: 700;
  color: #F2F6FA;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-mv-hold {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9px;
  font-weight: 600;
  color: #D8B768;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bh-slot-card.charging .bh-mv-hold,
.bh-slot-card.active-hold .bh-mv-hold {
  color: #FFF0B3;
  font-weight: 800;
}
.bh-mv-cd {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-variant-numeric: tabular-nums;
  font-size: 9px;
  font-weight: 700;
  color: #9CB0C4;
  flex: 0 0 auto;
}
.bh-adapted-dot {
  display: none;
  font-size: 8.5px;
  padding: 0 3px;
  border-radius: 2px;
  background: rgba(123, 131, 235, 0.32);
  border: 1px solid rgba(123, 131, 235, 0.78);
  color: #E0E4FF;
  flex: 0 0 auto;
}
.bh-adapted-dot.show { display: inline-block; }

.bh-dock-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding-top: 3px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9px;
  color: #93A4B6;
}
.bh-dock-footer b { color: #E4EEF8; font-weight: 700; }

/* ============================================================================
   TOP-RIGHT (SAFE VIEWPORT): RUN / PRACTICE BADGE + COMBAT REASON FEED
   ============================================================================ */
.bh-telemetry-wrap {
  position: absolute;
  top: 12px;
  right: 14px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  max-width: 480px;
}
.bh-meta-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 6px;
}
.bh-meta-pill {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-variant-numeric: tabular-nums;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 3px 8px;
  border-radius: 2px;
  background: rgba(13, 16, 20, 0.901);
  border: 1px solid rgba(180, 196, 214, 0.22);
  color: #CEDAE6;
  text-transform: uppercase;
  white-space: nowrap;
}
.bh-meta-pill strong { color: #4CFF1A; }
.bh-practice-badge {
  display: none;
  align-items: center;
  gap: 5px;
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  padding: 3px 9px;
  border-radius: 2px;
  background: rgba(76, 255, 26, 0.16);
  border: 1px solid #4CFF1A;
  color: #DCFFD3;
  box-shadow: 0 0 14px rgba(76, 255, 26, 0.28);
  text-transform: uppercase;
  white-space: nowrap;
}
.bh-practice-badge.show { display: inline-flex; }

.bh-reason-feed {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  margin-top: 2px;
}
.bh-reason-item {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  padding: 3px 8px;
  border-radius: 2px;
  background: rgba(11, 14, 19, 0.86);
  border-right: 2.5px solid #4CFF1A;
  color: #EDF3F9;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55);
  animation: bhSlideInRight 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  transition: opacity 0.35s ease, transform 0.35s ease;
  white-space: nowrap;
}
.bh-reason-item.fading { opacity: 0; transform: translateX(12px); }
.bh-reason-item[data-tone="gold"] { border-right-color: #E6B84C; color: #FFF0BE; }
.bh-reason-item[data-tone="orange"] { border-right-color: #FF5A1F; color: #FFD8C4; }
.bh-reason-item[data-tone="cyan"] { border-right-color: #00F0A8; color: #C9FFF0; }
.bh-reason-item[data-tone="crimson"] { border-right-color: #FF2A4B; color: #FFD0D8; }
.bh-reason-item[data-tone="steel"] { border-right-color: #7FB2E5; color: #D7EBFF; }
.bh-reason-item[data-tone="indigo"] { border-right-color: #7B83EB; color: #DCE0FF; }
.bh-reason-item[data-tone="muted"] { border-right-color: #6B7888; color: #AEB9C7; }

/* ============================================================================
   3D-PROJECTED WORLD TARGET LAYER (LOCK-ON RETICLE, OVERHEAD STAMINA, POPUPS)
   ============================================================================ */
.bh-world-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
.bh-reticle {
  position: absolute;
  top: 0;
  left: 0;
  width: 58px;
  height: 58px;
  margin-left: -29px;
  margin-top: -29px;
  opacity: 0;
  will-change: transform, opacity;
  transition: opacity 0.16s ease;
}
.bh-reticle.visible { opacity: 0.92; }
.bh-reticle-svg { width: 100%; height: 100%; overflow: visible; }
.bh-ret-ring-bg { fill: none; stroke: rgba(255, 255, 255, 0.14); stroke-width: 1.5; }
.bh-ret-hold-arc {
  fill: none;
  stroke: #E6B84C;
  stroke-width: 3;
  stroke-linecap: round;
  transform: rotate(-90deg);
  transform-origin: 32px 32px;
}
.bh-ret-diamond {
  fill: none;
  stroke: rgba(76, 255, 26, 0.72);
  stroke-width: 1.4;
  transition: stroke 0.15s ease;
}
.bh-ret-core { fill: #4CFF1A; }
.bh-ret-brackets { fill: none; stroke: rgba(255, 255, 255, 0.38); stroke-width: 1.4; }
.bh-reticle.open-window .bh-ret-diamond { stroke: #FF6A3D; stroke-width: 2.2; }
.bh-reticle.open-window .bh-ret-core { fill: #FF6A3D; }
.bh-reticle.open-window .bh-ret-brackets { stroke: #FFB56B; stroke-width: 2; }
.bh-ret-core, .bh-ret-brackets { transition: fill 0.15s ease, stroke 0.15s ease; }

/* Overhead Micro Stamina + Heal Strip */
.bh-overhead {
  position: absolute;
  top: 0;
  left: 0;
  width: 88px;
  margin-left: -44px;
  margin-top: -22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  opacity: 0;
  will-change: transform, opacity;
  transition: opacity 0.16s ease;
}
.bh-overhead.visible { opacity: 1; }
.bh-overhead-tag {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.08em;
  padding: 1px 5px;
  border-radius: 2px;
  background: rgba(13, 16, 20, 0.9);
  border: 1px solid #FF6A3D;
  color: #FFD9C2;
  display: none;
  white-space: nowrap;
}
.bh-overhead-tag.show { display: block; }
.bh-overhead-tag.healing { border-color: #FFB56B; color: #FFF1CC; }
.bh-overhead-stam {
  width: 68px;
  height: 4px;
  background: rgba(8, 10, 14, 0.86);
  border: 1px solid rgba(255, 255, 255, 0.22);
  overflow: hidden;
}
.bh-overhead-stam-fill {
  height: 100%;
  width: 100%;
  transform-origin: left center;
  background: #4CFF1A;
}
.bh-overhead.exhausted .bh-overhead-stam-fill { background: #FF5A1F; }

/* Pooled Floating Combat Popups */
.bh-float-pop {
  position: absolute;
  top: 0;
  left: 0;
  transform: translate3d(-9999px, -9999px, 0);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  opacity: 0;
  will-change: transform, opacity;
}
.bh-float-dmg {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-variant-numeric: tabular-nums;
  font-size: 20px;
  font-weight: 800;
  color: #FFFFFF;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.95), 0 0 12px rgba(76, 255, 26, 0.4);
  line-height: 1;
}
.bh-float-pop.big .bh-float-dmg {
  font-size: 26px;
  color: #FFF0B3;
  text-shadow: 0 2px 10px #000, 0 0 18px rgba(230, 184, 76, 0.75);
}
.bh-float-tag {
  font-family: var(--font-brand, 'Space Grotesk', sans-serif);
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 1px 6px;
  border-radius: 2px;
  background: rgba(11, 14, 19, 0.86);
  color: #D7E3F0;
  border: 1px solid rgba(255, 255, 255, 0.18);
  white-space: nowrap;
  margin-top: 2px;
}
.bh-float-pop[data-tone="gold"] .bh-float-tag { color: #FFF0B3; border-color: #E6B84C; }
.bh-float-pop[data-tone="orange"] .bh-float-tag { color: #FFD7BA; border-color: #FF5A1F; }
.bh-float-pop[data-tone="cyan"] .bh-float-tag { color: #C8FFF0; border-color: #00F0A8; }
.bh-float-pop[data-tone="crimson"] .bh-float-tag { color: #FFC8D2; border-color: #FF2A4B; }
.bh-float-pop[data-tone="steel"] .bh-float-tag { color: #CFE8FF; border-color: #7FB2E5; }
.bh-float-pop[data-tone="muted"] .bh-float-tag { color: #B4C0CE; border-color: rgba(180, 192, 206, 0.35); }

/* ============================================================================
   SYNERGY BANNER, COACH/SCOUT TIP, ORGANIZER RAIL & $VRDT SHOWMANSHIP GRADE
   ============================================================================ */
.bh-synergy-banner {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 3px 14px;
  border-radius: 2px;
  background: linear-gradient(90deg, rgba(11, 16, 22, 0.94), rgba(24, 34, 24, 0.96), rgba(11, 16, 22, 0.94));
  border: 1px solid #E6B84C;
  box-shadow: 0 0 18px rgba(230, 184, 76, 0.4), inset 0 0 10px rgba(76, 255, 26, 0.16);
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.09em;
  color: #FFF2BE;
  text-transform: uppercase;
  opacity: 0;
  transform: translate(-50%, 8px) scale(0.96);
  pointer-events: none;
  transition: opacity 0.24s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  white-space: nowrap;
  z-index: 6;
}
.bh-synergy-banner.show {
  opacity: 1;
  transform: translate(-50%, 0) scale(1);
}
.bh-synergy-badge {
  color: #4CFF1A;
  font-weight: 800;
}

/* Coach Tip / Practice Scouting Pill above Moveset Dock */
.bh-coach-tip {
  display: none;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 3px;
  background: rgba(13, 18, 25, 0.86);
  border: 1px solid rgba(230, 184, 76, 0.48);
  border-left: 2.5px solid #E6B84C;
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9.5px;
  font-weight: 600;
  line-height: 1.3;
  color: #F4E6B8;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.55);
}
.bh-coach-tip.show { display: flex; }

/* Slim WorkLink Organizer Privileges + Taunt Rail (1/2/3/T | D-Pad) */
.bh-org-rail {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
}
.bh-org-pill {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 22px;
  padding: 0 5px;
  border-radius: 2px;
  background: rgba(13, 16, 22, 0.78);
  border: 1px solid rgba(123, 131, 235, 0.32);
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #CBD5E4;
  overflow: hidden;
  white-space: nowrap;
}
.bh-org-pill b {
  color: #A7B0FF;
  font-weight: 800;
}
.bh-org-cd {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  transform: scaleX(0);
  background: rgba(6, 9, 13, 0.72);
  pointer-events: none;
}
.bh-org-pill span { position: relative; z-index: 2; }
.bh-org-pill.active {
  border-color: #4CFF1A;
  background: rgba(76, 255, 26, 0.18);
  color: #E3FFDA;
  box-shadow: 0 0 10px rgba(76, 255, 26, 0.32);
}
.bh-org-pill.recording {
  border-color: #FF2A4B;
  background: rgba(255, 42, 75, 0.24);
  color: #FFD2DA;
  box-shadow: 0 0 12px rgba(255, 42, 75, 0.45);
  animation: bhPulseFast 1.1s ease-in-out infinite alternate;
}
.bh-org-pill.on-cd { opacity: 0.52; }

/* $VRDT Valuation & Corporate Showmanship Grade Row */
.bh-market-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.bh-grade-pill {
  display: none;
  align-items: center;
  gap: 6px;
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.07em;
  padding: 3px 8px;
  border-radius: 2px;
  background: rgba(11, 14, 20, 0.928);
  border: 1px solid rgba(76, 255, 26, 0.45);
  color: #E8FFDF;
  text-transform: uppercase;
  transition: transform 0.2s ease, border-color 0.2s ease;
}
.bh-grade-pill.show { display: inline-flex; }
.bh-grade-pill.pop { transform: scale(1.1); }
.bh-vrdt-val {
  color: #8AFCA0;
  font-weight: 700;
}
.bh-rec-beacon {
  display: none;
  align-items: center;
  gap: 4px;
  padding: 3px 7px;
  border-radius: 2px;
  background: rgba(196, 49, 75, 0.28);
  border: 1px solid #FF2A4B;
  color: #FFD6DC;
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  white-space: nowrap;
  animation: bhPulseFast 1.1s ease-in-out infinite alternate;
}
.bh-rec-beacon.show { display: inline-flex; }

/* Margit Hold-to-Delay Roll-Catch Sweet-Spot Meter */
.bh-rc-meter {
  position: absolute;
  bottom: calc(100% + 4px);
  left: 50%;
  width: 246px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  opacity: 0;
  transform: translate(-50%, 4px);
  pointer-events: none;
  transition: opacity 0.14s ease, transform 0.14s ease;
  z-index: 5;
}
.bh-rc-meter.show { opacity: 1; transform: translate(-50%, 0); }
.bh-rc-label {
  font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.09em;
  color: #F4D88B;
  text-shadow: 0 1px 4px #000;
  text-transform: uppercase;
}
.bh-rc-meter.window-live .bh-rc-label {
  color: #4CFF1A;
  text-shadow: 0 0 10px rgba(76, 255, 26, 0.85), 0 1px 4px #000;
}
.bh-rc-rail {
  position: relative;
  width: 100%;
  height: 6px;
  background: rgba(9, 12, 16, 0.9);
  border: 1px solid rgba(230, 184, 76, 0.48);
  border-radius: 2px;
  overflow: hidden;
}
.bh-rc-sweet {
  position: absolute;
  left: 38%;
  width: 46%;
  top: 0;
  bottom: 0;
  background: linear-gradient(90deg, rgba(230, 184, 76, 0.35), rgba(76, 255, 26, 0.45), rgba(230, 184, 76, 0.35));
  border-left: 1px solid #E6B84C;
  border-right: 1px solid #E6B84C;
}
.bh-rc-meter.window-live .bh-rc-sweet {
  background: linear-gradient(90deg, rgba(76, 255, 26, 0.72), rgba(244, 216, 139, 0.85), rgba(76, 255, 26, 0.72));
  box-shadow: 0 0 12px #4CFF1A;
}
.bh-rc-needle {
  position: absolute;
  top: -1px;
  bottom: -1px;
  left: 0%;
  width: 3px;
  background: #FFFFFF;
  box-shadow: 0 0 8px #FFFFFF;
  will-change: left;
}

/* Silicon Headcount Die-Chip Pips */
.bh-hc-pips {
  display: inline-flex;
  align-items: center;
  gap: 2.5px;
  margin-left: 4px;
}
.bh-hc-pip {
  width: 5px;
  height: 7px;
  border-radius: 1px;
  background: rgba(76, 255, 26, 0.78);
  box-shadow: 0 0 4px rgba(76, 255, 26, 0.45);
}
.bh-hc-pip.active {
  background: #FFFFFF;
  box-shadow: 0 0 6px #FFFFFF;
  animation: bhPulseFast 1.1s ease-in-out infinite alternate;
}
.bh-hc-pip.down {
  background: rgba(255, 255, 255, 0.14);
  box-shadow: none;
}
.bh-hc-pip.anomaly {
  background: #FF2A4B;
  box-shadow: 0 0 7px #FF2A4B;
}

/* Additional Employee Tactical Alerts (Parry & Heal-Retreat) */
.bh-emp-alert.parry {
  background: rgba(255, 42, 75, 0.25);
  border: 1px solid #FF6A80;
  color: #FFD6DD;
  animation: bhPulseFast 1.1s ease-in-out infinite alternate;
}
.bh-emp-alert.retreat {
  background: rgba(230, 184, 76, 0.22);
  border: 1px solid #E6B84C;
  color: #FFF0BE;
}

/* Phase 2 Living Plasma Sheen & Rotating Hex Reticle */
.bh-stage[data-phase="2"] .bh-boss-hp-fill::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(105deg, transparent 35%, rgba(255, 255, 255, 0.36) 50%, transparent 65%);
  animation: bhPlasmaSweep 2.6s linear infinite;
}
.bh-stage[data-phase="2"] .bh-ret-diamond {
  stroke: #E6B84C;
  transform-origin: 32px 32px;
  animation: bhRetSpin 8s linear infinite;
}

/* Responsive Compact Mode for 1280x720 / 1440x900 Laptops (ZERO overlap!) */
@media (max-width: 1520px) {
  .bh-dock { padding: 5px 6px; gap: 4px; }
  .bh-slot-card { grid-template-columns: 32px 1fr; gap: 4px; padding: 3px 5px; }
  .bh-glyph { min-width: 28px; height: 20px; font-size: 9px; padding: 0 3px; }
  .bh-mv-tap { font-size: 10px; }
  .bh-mv-hold { font-size: 8.5px; }
  .bh-boss-name { font-size: 15px; }
  /* The second form's long name fits beside the clock speed in a laptop window */
  [data-phase="2"] .bh-boss-name { font-size: 12px; letter-spacing: 0.02em; }
  [data-phase="2"] .bh-boss-subtitle { display: none; }
  .bh-boss-subtitle { display: none; }
  .bh-wing-bracket { width: 22px; }
  .bh-org-pill { font-size: 8.5px; height: 20px; }
}

/* Keyframes */
@keyframes bhPlasmaSweep {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(180%); }
}
@keyframes bhRetSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
@keyframes bhPulseFast {
  from { opacity: 0.84; }
  to { opacity: 1; }
}
@keyframes bhThresholdCrackle {
  from { box-shadow: 0 0 8px rgba(76, 255, 26, 0.55); }
  to { box-shadow: 0 0 16px rgba(76, 255, 26, 0.9); }
}
@keyframes bhShatterBurst {
  0% { opacity: 1; transform: translate(-50%, -50%) scale(0.3); border-width: 4px; }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(8.5); border-width: 1px; }
}
@keyframes bhBarShake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  50% { transform: translateX(4px); }
  75% { transform: translateX(-2px); }
}
@keyframes bhSlideInRight {
  from { opacity: 0; transform: translateX(14px); }
  to { opacity: 1; transform: translateX(0); }
}
`;
  document.head.appendChild(style);
}

export class BossHUD {
  constructor(options = {}) {
    this.headless = typeof document === 'undefined';
    this.options = options;

    this.visible = true;
    this.manualVisible = null;
    this._cinematicActive = false;
    this.phase = 1;
    this.inputMode = 'kbm';
    this.drawerOpen = false;
    this.shatteredThreshold = false;

    this.bindings = {};
    for (const [k, v] of Object.entries(DEFAULT_BINDINGS)) {
      this.bindings[k] = { ...v };
    }
    this.movesByPhase = {
      1: { ...DEFAULT_P1_MOVES },
      2: { ...DEFAULT_P2_MOVES },
    };

    // Delayed soulslike damage trails
    this.bossHpRatio = 1;
    this.bossTrailRatio = 1;
    this.bossTrailDelay = 0;
    this.lastBossHp = null;

    this.empHpRatio = 1;
    this.empTrailRatio = 1;
    this.empTrailDelay = 0;
    this.lastEmpHp = null;
    this.lastEmpId = null;
    this.empBurstAccum = 0;
    this.empBurstTimer = 0;

    this.empStamRatio = 1;
    this.empStamTrail = 1;
    this._healTimer = 0;
    this._isHealing = false;

    // Feedback timers
    this.damageFlash = 0;
    this.celebrationFlash = 0;
    this.reticlePopTimer = 0;
    this.feintFlashTimer = 0;
    this.synergyTimer = 0;
    this.coachTipTimer = 0;
    this.coachTipText = '';
    this.varietyStreak = 0;
    this.marketState = { capT: 4.2, deltaPct: 0, grade: '', gradeColor: '#4CFF1A', active: false };
    this.organizerState = {
      mute: { active: false, remainingSec: 0, cooldownSec: 0 },
      slide: { active: false, remainingSec: 0, cooldownSec: 0 },
      record: { active: false },
      tauntFlash: 0,
    };
    this.reticlePos = { x: 0, y: 0, initialized: false };

    this._cache = Object.create(null);
    this._adaptedSet = new Set();
    this._reasonEntries = [];
    this._floatPool = [];
    this._eventUnsubscribers = [];
    this._passiveListeners = [];
    this._lastGamepadBack = false;

    if (this.headless) return;

    injectStyles();
    this._mount(options.rootEl || options.container || document.getElementById('boss-hud-root'));
    this._attachPassiveInputDetection();

    if (options.bindingTable) {
      this.setBindingTable(options.bindingTable);
    }
    if (options.eventBus) {
      this.bindEventBus(options.eventBus);
    }
    if (options.insets) {
      this.setViewportInsets(options.insets);
    }
    this.setInputMode(options.inputMode || 'kbm', false);
  }

  _mount(mountHost) {
    let host = mountHost;
    if (!host) {
      host = document.createElement('div');
      host.id = 'boss-hud-root';
      document.body.appendChild(host);
    }
    this.host = host;

    // Clear any prior mounted stage inside #boss-hud-root without destroying index.html's mount node
    const prev = host.querySelector('.bh-stage');
    if (prev) prev.remove();

    const stage = document.createElement('div');
    stage.className = 'bh-stage';
    stage.setAttribute('data-testid', 'boss-hud');
    stage.setAttribute('data-phase', '1');
    stage.setAttribute('data-input-mode', 'kbm');
    stage.setAttribute('data-visible', 'true');

    stage.innerHTML = `
      <!-- Screen-Edge Diegetic Vignettes -->
      <div class="bh-vignette bh-vignette-damage" data-ref="vigDamage"></div>
      <div class="bh-vignette bh-vignette-overclock" data-ref="vigOverclock"></div>
      <div class="bh-vignette bh-vignette-throttle" data-ref="vigThrottle"></div>
      <div class="bh-vignette bh-vignette-flash" data-ref="vigFlash"></div>

      <!-- 3D-Projected Target Reticle, Overhead Stamina & Pooled Popups -->
      <div class="bh-world-layer" data-testid="boss-world-overlay" data-ref="worldLayer">
        <div class="bh-reticle" data-ref="reticle">${RETICLE_SVG}</div>
        <div class="bh-overhead" data-ref="overhead">
          <div class="bh-overhead-tag" data-ref="overheadTag"></div>
          <div class="bh-overhead-stam"><div class="bh-overhead-stam-fill" data-ref="overheadStamFill"></div></div>
        </div>
      </div>

      <!-- TOP-CENTER: CHALLENGER (EMPLOYEE) TACTICAL BAR -->
      <section class="bh-emp-wrap" data-testid="employee-hud" data-active="true" data-ref="empWrap">
        <div class="bh-emp-header">
          <div class="bh-emp-id">
            <span class="bh-emp-name" data-testid="employee-name" data-ref="empName">DEVON</span>
            <span class="bh-emp-role" data-ref="empRole">SUMMER INTERN · 2 WKS</span>
            <span class="bh-emp-tag" data-ref="empTag"></span>
          </div>
          <div class="bh-flask-group"><span class="bh-mini-label">HEALS</span><div class="bh-flasks" data-testid="employee-flasks" data-ref="empFlasks" title="Espresso Flasks"></div></div>
        </div>

        <div class="bh-emp-bars" data-ref="empBars">
          <div class="bh-bar-track bh-emp-hp-track" data-testid="employee-hp-bar">
            <div class="bh-bar-trail" data-ref="empHpTrail"></div>
            <div class="bh-emp-hp-fill" data-ref="empHpFill"></div>
            <div class="bh-emp-hp-readout">
              <span class="bh-burst-dmg" data-ref="empBurstDmg"></span>
              <span data-ref="empHpText">280 / 280</span>
            </div>
          </div>
          <div class="bh-bar-track bh-emp-stam-track" data-testid="employee-stamina-bar" data-ref="empStamTrack">
            <div class="bh-emp-stam-trail" data-ref="empStamTrail"></div>
            <div class="bh-emp-stam-fill" data-ref="empStamFill"></div>
          </div>
          <span class="bh-mini-label bh-stam-label">STAMINA</span>
        </div>

        <div class="bh-emp-subrow">
          <div class="bh-emp-alert" data-testid="employee-status-alert" data-ref="empAlert">
            <span data-ref="empAlertText"></span>
            <div class="bh-heal-bar-mini" data-ref="empHealMini" style="display:none" title="Hit before red notch (0.85s) to cancel heal!">
              <div class="bh-heal-bar-mini-fill" data-ref="empHealMiniFill"></div>
            </div>
          </div>
          <div class="bh-adapted-list" data-testid="employee-adapted-tags" data-ref="empAdapted"></div>
        </div>
      </section>

      <!-- TOP-RIGHT (SAFE VIEWPORT): RUN / PRACTICE TELEMETRY, $VRDT GRADE & COMBAT REASON FEED -->
      <aside class="bh-telemetry-wrap" data-testid="boss-telemetry">
        <div class="bh-meta-row">
          <div class="bh-rec-beacon" data-testid="rec-beacon" data-ref="recBeacon">● REC · +30% ULT</div>
          <div class="bh-practice-badge" data-testid="practice-badge" data-ref="practiceBadge">PRACTICE · YOU CAN'T DIE</div>
          <div class="bh-meta-pill" data-ref="runPill">RUN <strong>#1</strong></div>
          <div class="bh-meta-pill" data-ref="headcountPill">STAFF LEFT <strong>10/10</strong><span class="bh-hc-pips" data-testid="headcount-pips" data-ref="hcPips"></span></div>
        </div>
        <div class="bh-market-row">
          <div class="bh-grade-pill" data-testid="market-grade-pill" data-ref="gradePill">
            <span class="bh-vrdt-val" data-ref="vrdtVal">$VRDT $4.20T</span>
            <span data-ref="gradeLabel">EXCEEDS</span>
          </div>
        </div>
        <div class="bh-reason-feed" data-testid="combat-reason-feed" data-ref="reasonFeed"></div>
      </aside>

      <!-- BOTTOM-LEFT: LOCKED 6x2 TAP/HOLD COMMAND MATRIX + ORGANIZER RAIL + 12-MOVE DRAWER -->
      <aside class="bh-controls-wrap" data-testid="controls-dock">
        <div class="bh-movelist-drawer" data-testid="movelist-drawer" data-ref="drawer">
          <div class="bh-drawer-title">
            <span data-ref="drawerTitle">PHASE I · 12-ATTACK ARSENAL</span>
            <span data-ref="drawerHint">[H] CLOSE</span>
          </div>
          <div class="bh-drawer-grid" data-ref="drawerGrid"></div>
        </div>

        <div class="bh-coach-tip" data-testid="coach-tip" data-ref="coachTip"></div>

        <div class="bh-org-rail" data-testid="organizer-rail" data-ref="orgRail">
          <div class="bh-org-pill" data-ref="orgMute"><div class="bh-org-cd" data-ref="orgMuteCd"></div><span data-ref="orgMuteTxt"><b>1</b> MUTE</span></div>
          <div class="bh-org-pill" data-ref="orgSlide"><div class="bh-org-cd" data-ref="orgSlideCd"></div><span data-ref="orgSlideTxt"><b>2</b> SLIDE</span></div>
          <div class="bh-org-pill" data-ref="orgRec"><span data-ref="orgRecTxt"><b>3</b> ● REC</span></div>
          <div class="bh-org-pill" data-ref="orgTaunt"><span data-ref="orgTauntTxt"><b>T</b> TAUNT</span></div>
        </div>

        <div class="bh-dock">
          <div class="bh-dock-top">
            <div class="bh-dock-phase">
              <span data-ref="dockPhaseLabel">YOUR ATTACKS</span>
              <span class="bh-dock-hint-chip">TAP OR HOLD EACH KEY</span>
            </div>
            <span class="bh-input-badge" data-testid="input-mode-indicator" data-ref="inputBadge">KB+M</span>
          </div>
          <div class="bh-slots-grid" data-ref="slotsGrid">
            ${SLOT_GROUPS.map(
              (groupKey) => `
              <div class="bh-slot-card" data-slot-group="${groupKey}" data-testid="hud-${groupKey}">
                <div class="bh-slot-cd-fill" data-cd-fill="${groupKey}"></div>
                <div class="bh-slot-hold-bar" data-hold-fill="${groupKey}"></div>
                <div class="bh-glyph-wrap">
                  <span class="bh-glyph" data-glyph="${groupKey}"></span>
                </div>
                <div class="bh-slot-moves">
                  <div class="bh-mv-line">
                    <span class="bh-mv-tap" data-tap-name="${groupKey}"></span>
                    <span class="bh-adapted-dot" data-adapted="${groupKey}" title="They have learned this attack">◉</span>
                    <span class="bh-mv-cd" data-cd-text="${groupKey}"></span>
                  </div>
                  <div class="bh-mv-line">
                    <span class="bh-mv-hold" data-hold-name="${groupKey}"></span>
                  </div>
                </div>
              </div>`
            ).join('')}
          </div>
          <div class="bh-dock-footer" data-ref="dockFooter"></div>
        </div>
      </aside>

      <!-- BOTTOM-CENTER: MONUMENTAL SOULSLIKE BOSS BAR (YOU!) -->
      <section class="bh-boss-wrap" data-testid="boss-hp-container">
        <div class="bh-synergy-banner" data-testid="synergy-banner" data-ref="synergyBanner">
          <span data-ref="synergyName">⚡ SYNERGY</span>
          <span class="bh-synergy-badge" data-ref="synergyBadge"></span>
        </div>
        <div class="bh-rc-meter" data-testid="roll-catch-meter" data-ref="rcMeter">
          <span class="bh-rc-label" data-ref="rcLabel">HOLDING THE SWING...</span>
          <div class="bh-rc-rail">
            <div class="bh-rc-sweet"></div>
            <div class="bh-rc-needle" data-ref="rcNeedle"></div>
          </div>
        </div>
        <div class="bh-boss-header">
          <div class="bh-boss-title-group">
            <span class="bh-boss-name" data-testid="boss-name" data-ref="bossName">JETT MERCER</span>
            <span class="bh-boss-subtitle" data-ref="bossSubtitle">FOUNDER &amp; CEO · VERDANT SILICON</span>
          </div>
          <div class="bh-attack-pill" data-stage="idle" data-testid="boss-attack-state" data-ref="attackPill">
            <span data-ref="attackPillText">3.80 GHz · READY</span>
            <div class="bh-attack-pill-bar"><div class="bh-attack-pill-fill" data-ref="attackPillFill"></div></div>
          </div>
        </div>

        <div class="bh-boss-hp-shell">
          <div class="bh-wing-bracket left">${WING_CREST_SVG}</div>
          <div class="bh-boss-hp-frame" data-ref="bossHpFrame">
            <div class="bh-boss-hp-track" data-testid="boss-hp-bar">
              <div class="bh-bar-trail bh-boss-hp-trail" data-ref="bossHpTrail"></div>
              <div class="bh-boss-hp-fill" data-ref="bossHpFill"></div>
              <div class="bh-boss-hp-readout">
                <span class="bh-immortal-chip" data-ref="immortalChip">∞ CAN'T DIE</span>
                <span data-ref="bossHpText">1,000 / 1,000</span>
              </div>
            </div>
            <div class="bh-threshold-marker" data-testid="boss-phase-threshold" data-ref="thresholdMarker">
              <div class="bh-threshold-diamond"></div>
              <div class="bh-threshold-label" data-ref="thresholdLabel">2ND FORM</div>
            </div>
            <div class="bh-threshold-burst" data-ref="thresholdBurst"></div>
          </div>
          <div class="bh-wing-bracket right">${WING_CREST_SVG}</div>
        </div>

        <div class="bh-boss-subbars">
          <div class="bh-subbar-group" data-testid="boss-heat-bar" data-ref="heatGroup">
            <div class="bh-subbar-meta">
              <span data-ref="heatLabel">HEAT</span>
              <span data-ref="heatVal">0%</span>
            </div>
            <div class="bh-subbar-track bh-heat-track">
              <div class="bh-heat-fill" data-ref="heatFill"></div>
            </div>
          </div>

          <div class="bh-feint-pill" data-testid="boss-feint-indicator" data-ref="feintPill">
            <div class="bh-feint-cd-fill" data-ref="feintCdFill"></div>
            <span class="bh-feint-text" data-ref="feintText">FEINT [SPACE]</span>
          </div>

          <div class="bh-subbar-group" data-testid="boss-poise-bar" data-ref="poiseGroup">
            <div class="bh-subbar-meta">
              <span data-ref="poiseVal">100%</span>
              <span data-ref="poiseLabel">BALANCE</span>
            </div>
            <div class="bh-subbar-track">
              <div class="bh-poise-fill" data-ref="poiseFill"></div>
            </div>
          </div>
        </div>
      </section>
    `;

    host.appendChild(stage);
    this.root = stage;

    this.refs = {};
    for (const el of stage.querySelectorAll('[data-ref]')) {
      this.refs[el.getAttribute('data-ref')] = el;
    }

    this.slotEls = {};
    for (const groupKey of SLOT_GROUPS) {
      this.slotEls[groupKey] = {
        card: stage.querySelector(`[data-slot-group="${groupKey}"]`),
        cdFill: stage.querySelector(`[data-cd-fill="${groupKey}"]`),
        holdFill: stage.querySelector(`[data-hold-fill="${groupKey}"]`),
        glyph: stage.querySelector(`[data-glyph="${groupKey}"]`),
        tapName: stage.querySelector(`[data-tap-name="${groupKey}"]`),
        holdName: stage.querySelector(`[data-hold-name="${groupKey}"]`),
        adapted: stage.querySelector(`[data-adapted="${groupKey}"]`),
        cdText: stage.querySelector(`[data-cd-text="${groupKey}"]`),
      };
    }

    this.refs.retHoldArc = this.refs.reticle?.querySelector?.('.bh-ret-hold-arc') || stage.querySelector('.bh-ret-hold-arc') || null;

    // Pre-allocate 16 pooled floating world popups (zero per-frame allocations)
    for (let i = 0; i < 16; i++) {
      const el = document.createElement('div');
      el.className = 'bh-float-pop';
      el.innerHTML = `<span class="bh-float-dmg"></span><span class="bh-float-tag"></span>`;
      this.refs.worldLayer.appendChild(el);
      this._floatPool.push({
        el,
        dmgEl: el.querySelector('.bh-float-dmg'),
        tagEl: el.querySelector('.bh-float-tag'),
        active: false,
        life: 0,
        maxLife: 1.1,
        x: 0,
        y: 0,
        vx: 0,
        vy: -55,
      });
    }

    this._renderGlyphs();
    this._renderSlotLabels();
    this._renderDrawer();
    this._renderFlasks(1, 1, false);
  }

  _attachPassiveInputDetection() {
    if (typeof window === 'undefined') return;
    const onKey = (e) => {
      this.setInputMode('kbm', false);
      if ((e.code === 'KeyH' || e.code === 'F1') && !e.repeat) {
        if (e.code === 'F1') e.preventDefault();
      }
    };
    const onMouseDown = () => this.setInputMode('kbm', false);
    window.addEventListener('keydown', onKey, { passive: false });
    window.addEventListener('mousedown', onMouseDown, { passive: true });
    this._passiveListeners.push(
      () => window.removeEventListener('keydown', onKey),
      () => window.removeEventListener('mousedown', onMouseDown)
    );
  }

  _pollPassiveGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    let pads;
    try {
      pads = navigator.getGamepads();
    } catch {
      return;
    }
    if (!pads) return;
    let anyActive = false;
    let backPressed = false;
    for (let i = 0; i < pads.length; i++) {
      const gp = pads[i];
      if (!gp) continue;
      if (gp.buttons) {
        for (let b = 0; b < gp.buttons.length; b++) {
          const btn = gp.buttons[b];
          if (btn && (btn.pressed || btn.value > 0.25)) {
            anyActive = true;
            if (b === 8) backPressed = true;
            break;
          }
        }
      }
      if (!anyActive && gp.axes) {
        for (let a = 0; a < gp.axes.length; a++) {
          if (Math.abs(gp.axes[a]) > 0.22) {
            anyActive = true;
            break;
          }
        }
      }
      if (anyActive) break;
    }
    if (anyActive) {
      this.setInputMode('gamepad', false);
    }
    this._lastGamepadBack = backPressed;
  }

  /* ==========================================================================
     PUBLIC CONFIGURATION & INTEGRATION API
     ========================================================================== */

  setViewportInsets(insets = {}) {
    if (this.headless || !this.root) return;
    if (insets.top != null) this.root.style.setProperty('--wl-top-inset', `${insets.top}px`);
    if (insets.right != null) this.root.style.setProperty('--wl-right-inset', `${insets.right}px`);
    if (insets.bottom != null) this.root.style.setProperty('--wl-bottom-inset', `${insets.bottom}px`);
    if (insets.left != null) this.root.style.setProperty('--wl-left-inset', `${insets.left}px`);
  }

  setVisible(visible) {
    this.manualVisible = visible === null ? null : Boolean(visible);
    this._applyVisible((this.manualVisible !== null ? this.manualVisible : this.visible) && !this._cinematicActive);
  }

  _applyVisible(val) {
    if (this.headless || !this.root) return;
    const effective = Boolean(val) && !this._cinematicActive;
    const str = effective ? 'true' : 'false';
    if (this._cache.visible !== str) {
      this._cache.visible = str;
      this.root.setAttribute('data-visible', str);
    }
  }

  toggleMoveList(force) {
    this.drawerOpen = typeof force === 'boolean' ? force : !this.drawerOpen;
    if (!this.headless && this.refs?.drawer) {
      this.refs.drawer.classList.toggle('open', this.drawerOpen);
    }
  }

  setInputMode(mode, explicit = true) {
    const normalized = String(mode || '').toLowerCase().includes('pad') || mode === 'controller' ? 'gamepad' : 'kbm';
    if (typeof document !== 'undefined' && document.documentElement.dataset.inputMode !== normalized) {
      document.documentElement.dataset.inputMode = normalized;
    }
    if (this.inputMode === normalized) return;
    this.inputMode = normalized;
    if (this.headless || !this.root) return;
    this.root.setAttribute('data-input-mode', normalized);
    this._renderGlyphs();
    this._renderDrawer();
  }

  /**
   * Sync bindings directly from @13's InputManager (BINDING_TABLE or getBindingGuide())
   */
  setBindingTable(table) {
    if (!table || typeof table !== 'object') return;
    const compactPad = (g) => {
      const s = String(g || '');
      if (/^d-?left$/i.test(s)) return '◀';
      if (/^d-?down$/i.test(s)) return '▼';
      if (/^d-?right$/i.test(s)) return '▶';
      if (/^d-?up$/i.test(s)) return '▲';
      return s;
    };
    for (const key of Object.keys(DEFAULT_BINDINGS)) {
      const src = table[key];
      if (!src) continue;
      this.bindings[key] = {
        ...DEFAULT_BINDINGS[key],
        label: src.name || src.label || DEFAULT_BINDINGS[key].label,
        kbm: src.kbm || src.kbmLabel || DEFAULT_BINDINGS[key].kbm,
        kbmAlt: src.kbmAlt ?? DEFAULT_BINDINGS[key].kbmAlt,
        gamepad: compactPad(src.gamepad || src.gamepadLabel || DEFAULT_BINDINGS[key].gamepad),
      };
    }
    if (!this.headless) {
      this._renderGlyphs();
      this._renderDrawer();
    }
  }

  /**
   * Ingest live attack definitions from @25 (P1) or @38 (P2) registries (auto-normalizes slot IDs!)
   */
  setAttacks(phase, attacks) {
    const p = phase === 2 ? 2 : 1;
    const base = p === 2 ? { ...DEFAULT_P2_MOVES } : { ...DEFAULT_P1_MOVES };
    const list = Array.isArray(attacks) ? attacks : attacks && typeof attacks === 'object' ? Object.values(attacks) : [];
    for (const atk of list) {
      if (!atk) continue;
      const canonicalSlot = normalizeSlotId(atk.slot || atk.slotKey);
      if (canonicalSlot && base[canonicalSlot]) {
        base[canonicalSlot] = {
          ...base[canonicalSlot],
          id: atk.id || base[canonicalSlot].id,
          name: atk.displayName || atk.name || base[canonicalSlot].name,
          shortName: atk.shortName || atk.displayName || atk.name || base[canonicalSlot].shortName,
          tip: atk.tacticalRole || atk.tip || base[canonicalSlot].tip,
          cooldown: atk.cooldown ?? base[canonicalSlot].cooldown,
          heatCost: atk.heatCost ?? base[canonicalSlot].heatCost,
          holdable: Boolean(atk.holdWindow || atk.holdable || base[canonicalSlot].holdable),
          unblockable: Boolean(atk.unblockable || base[canonicalSlot].unblockable),
        };
      }
    }
    this.movesByPhase[p] = base;
    if (!this.headless && this.phase === p) {
      this._renderSlotLabels();
      this._renderDrawer();
    }
  }

  /**
   * Trigger dramatic 50% threshold shatter & Phase 2 Silicon Seraph chrome morph
   */
  triggerPhase2Transition() {
    this.phase = 2;
    this.shatteredThreshold = true;
    this.celebrationFlash = 1.0;
    if (this.headless || !this.root) return;

    this.root.setAttribute('data-phase', '2');
    this.refs.bossName.textContent = 'MERCER, OVERCLOCKED SINGULARITY';
    this.refs.bossSubtitle.textContent = 'SILICON SERAPH';
    this.refs.dockPhaseLabel.textContent = 'NEW ATTACKS';
    this.refs.thresholdMarker.classList.add('shattered');
    this.refs.thresholdBurst.classList.remove('pop');
    void this.refs.thresholdBurst.offsetWidth;
    this.refs.thresholdBurst.classList.add('pop');

    this._renderSlotLabels();
    this._renderDrawer();
  }

  resetForNewFight(phase = 1) {
    this.phase = phase === 2 ? 2 : 1;
    this.shatteredThreshold = this.phase === 2;
    this.bossHpRatio = 1;
    this.bossTrailRatio = 1;
    this.bossTrailDelay = 0;
    this.lastBossHp = null;
    this.empHpRatio = 1;
    this.empTrailRatio = 1;
    this.empTrailDelay = 0;
    this.lastEmpHp = null;
    this.empBurstAccum = 0;
    this.empBurstTimer = 0;
    this.damageFlash = 0;
    this._healTimer = 0;
    this._isHealing = false;

    if (this.headless || !this.root) return;
    this.root.setAttribute('data-phase', String(this.phase));
    if (this.phase === 2) {
      this.refs.bossName.textContent = 'MERCER, OVERCLOCKED SINGULARITY';
      this.refs.bossSubtitle.textContent = 'SILICON SERAPH';
      this.refs.dockPhaseLabel.textContent = 'NEW ATTACKS';
      this.refs.thresholdMarker.classList.add('shattered');
    } else {
      this.refs.bossName.textContent = 'JETT MERCER';
      this.refs.bossSubtitle.textContent = 'FOUNDER & CEO · VERDANT SILICON';
      this.refs.dockPhaseLabel.textContent = 'YOUR ATTACKS';
      this.refs.thresholdMarker.classList.remove('shattered', 'near');
    }
    this._renderSlotLabels();
    this._renderDrawer();
  }

  /**
   * Subscribe cleanly to @11's canonical EventBus (src/contracts/events.js) + aliases
   */
  bindEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return;
    const sub = (ev, fn) => {
      if (!ev) return;
      const unsub = bus.on(ev, fn);
      if (typeof unsub === 'function') this._eventUnsubscribers.push(unsub);
      else if (typeof bus.off === 'function') this._eventUnsubscribers.push(() => bus.off(ev, fn));
    };

    // Canonical EVENTS from src/contracts/events.js
    sub(EVENTS.EMP_HIT, (d) => {
      let reason = d?.reason || 'HIT';
      if (!d?.reason) {
        if (d?.isRollCatch) reason = 'ROLL_CATCH';
        else if (d?.isCounter) reason = 'COUNTER_HIT';
      }
      this.pushCombatEvent({
        reason,
        damage: d?.damage,
        attackName: this._resolveAttackName(d?.attackId, this.phase),
        worldPos: d?.pos,
      });
    });
    sub(EVENTS.EMP_DODGE, (d) => {
      if (d?.dodgedAttack || d?.reason === 'DODGED_IFRAMES' || d?.nearMiss) {
        this.pushCombatEvent({ reason: 'DODGED_IFRAMES', worldPos: d?.pos });
      }
    });
    sub(EVENTS.EMP_BLOCK, (d) => {
      this.pushCombatEvent({ reason: d?.guardBroken ? 'GUARD_BREAK' : 'BLOCKED', worldPos: d?.pos });
    });
    sub(EVENTS.EMP_PARRY, (d) => this.pushCombatEvent({ reason: 'PARRIED', worldPos: d?.pos }));
    // Out of stamina: the tag over their head and the line under their bars say it, so no third word at the target
    sub(EVENTS.EMP_HEAL_START, () => {
      this._isHealing = true;
      this._healTimer = 0;
    });
    sub(EVENTS.EMP_HEAL_COMPLETE, () => {
      this._isHealing = false;
      this._healTimer = 0;
    });
    sub(EVENTS.EMP_HEAL_INTERRUPTED, (d) => {
      this._isHealing = false;
      this._healTimer = 0;
      this.pushCombatEvent({ reason: 'HEAL_INTERCEPT', damage: d?.damage, worldPos: d?.pos });
    });
    sub(EVENTS.EMP_DEAD, (d) => {
      this.celebrationFlash = 0.85;
      this.pushCombatEvent({ reason: 'FINISHER', worldPos: d?.pos });
    });

    sub(EVENTS.BOSS_ATTACK_FEINT, () => {
      this.feintFlashTimer = 0.5;
      this.pushCombatEvent({ reason: 'FEINT' });
    });
    sub(EVENTS.BOSS_GRAB_SLAM, (d) => {
      this.pushCombatEvent({ reason: 'GRABBED', damage: d?.damage, worldPos: d?.employee?.pos || d?.pos });
    });
    sub(EVENTS.BOSS_HIT, (d) => {
      this.damageFlash = Math.min(1, this.damageFlash + 0.7);
      if (d?.poiseBroken) this.pushCombatEvent({ reason: 'POISE_BREAK' });
    });
    sub(EVENTS.BOSS_STAGGERED, () => this.pushCombatEvent({ reason: 'POISE_BREAK' }));
    sub(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, () => this.triggerPhase2Transition());
    sub(EVENTS.CINEMATIC_START, () => {
      this._cinematicActive = true;
      this._applyVisible(false);
    });
    const endCinema = () => {
      this._cinematicActive = false;
      this._applyVisible(this.manualVisible !== null ? this.manualVisible : this.visible);
    };
    sub(EVENTS.CINEMATIC_END, endCinema);
    sub(EVENTS.CINEMATIC_SKIP, endCinema);
    sub('cinematic:ended', endCinema);
    sub(EVENTS.WAVE_STARTED, () => this.resetForNewFight(1));
    sub(EVENTS.WORKLINK_LEARNING_UPDATE, (d) => {
      const mv = this._resolveAttackName(d?.observedAttackId, this.phase) || d?.observedAttackId || 'PATTERN';
      if (d?.count >= (COMBAT_TUNING?.learningAdaptThreshold ?? 3)) {
        this.pushCombatEvent({ reason: 'ADAPTED', label: `THE CALL LEARNED: ${String(mv).toUpperCase()}` });
      }
    });

    // Aliases & Extended AAA Studio Systems (@3 Feel, @6 Synergies, @7 Organizer, @8 Keynote, @9 Market)
    sub('combat:hit', (d) => this.pushCombatEvent({ ...d, reason: d?.reason || 'HIT' }));
    sub('combat:miss', (d) => this.pushCombatEvent({ ...d, reason: d?.reason || 'WHIFFED' }));
    sub('boss:thermal_throttle', () => this.pushCombatEvent({ reason: 'THERMAL_THROTTLE' }));
    sub('input:deviceChange', (d) => {
      this.setInputMode(typeof d === 'string' ? d : d?.device || d?.mode || 'kbm', true);
    });
    sub('input:deviceChanged', (d) => {
      this.setInputMode(typeof d === 'string' ? d : d?.device || d?.mode || 'kbm', true);
    });

    // @3 Combat Feel Director authoritative callouts & variety bonuses
    sub('combat:feel:callout', (d) => {
      if (!d) return;
      if (d.isTip) {
        // The word stands at the target: it says why the blow missed. The advice to it is given under his bars.
        if (!REASON_STYLES[d.code]) {
          this.showCoachTip(d.sublabel ? `${d.label}: ${d.sublabel}` : d.label, 4.5);
          return;
        }
      }
      const code = d.code === 'BOSS_STAGGER' ? 'POISE_BREAK' : d.code || 'HIT';
      this.pushCombatEvent({
        reason: code,
        label: REASON_STYLES[code] && code !== 'HIT' ? undefined : d.label,
        damage: d.damage,
        worldPos: d.pos,
        big: !d.isTip && (d.priority ?? 0) >= 2,
      });
    });
    sub('combat:feel:variety', (d) => {
      // The callout of the same moment says it at the target already
      this.varietyStreak = Number(d?.streak ?? 0);
    });
    sub('combat:feel:feint_bait', () => {
      this.feintFlashTimer = 0.65;
      this.pushCombatEvent({ reason: 'FEINT_BAIT' });
    });

    // @6 Cross-Attack Synergy Engine
    sub('synergy:triggered', (d) => {
      if (!d) return;
      this.showSynergyBanner(
        d.isNewDiscovery ? `★ NEW SYNERGY: ${d.name || d.id}` : `⚡ SYNERGY: ${d.name || d.id}`,
        d.badge || (d.bonusDamage ? `+${fmtInt(d.bonusDamage)} DMG` : ''),
        d.color
      );
      this.pushCombatEvent({
        reason: 'COUNTER_HIT',
        label: d.name || 'SYNERGY!',
        damage: d.bonusDamage,
        tone: 'gold',
        big: true,
        worldPos: d.pos,
      });
    });

    // @7 WorkLink Organizer Privileges + @8 Keynote Taunt
    sub('organizer:state:updated', (snap) => this._applyOrganizerSnapshot(snap));
    sub('organizer:mute:start', () => {
      this.organizerState.mute.active = true;
      this.pushCombatEvent({ reason: 'ADAPTED', label: '🔇 CALL MUTED · THEY LEARN NOTHING', tone: 'cyan' });
    });
    sub('organizer:mute:override', () => {
      this.organizerState.mute.active = false;
      this.pushCombatEvent({ reason: 'PARRIED', label: '🔊 ADMIN UNMUTED THE CALL!', tone: 'crimson' });
    });
    sub('organizer:mute:end', () => { this.organizerState.mute.active = false; });
    sub('organizer:slide:start', (d) => {
      this.organizerState.slide.active = true;
      this.pushCombatEvent({ reason: 'COUNTER_HIT', label: `📊 SLIDE: ${d?.slide?.title || 'KEYPULSE BENCHMARK'}`, tone: 'gold' });
    });
    sub('organizer:slide:end', () => { this.organizerState.slide.active = false; });
    sub('organizer:record:toggled', (d) => {
      this.organizerState.record.active = Boolean(d?.recording ?? d?.active);
      this.pushCombatEvent({
        reason: this.organizerState.record.active ? 'THERMAL_THROTTLE' : 'FEINT',
        label: this.organizerState.record.active ? '● RECORDING · THE CALL LEARNS FASTER' : '● RECORDING STOPPED',
        tone: this.organizerState.record.active ? 'crimson' : 'muted',
      });
    });
    sub('keynote:taunt', () => {
      this.organizerState.tauntFlash = 1.2;
      this.pushCombatEvent({ reason: 'FEINT', label: '👍 KEYNOTE TAUNT · PROVOKED!', tone: 'gold' });
    });
    sub('input:taunt', () => { this.organizerState.tauntFlash = 1.0; });

    // @9 $VRDT Market Valuation & Corporate Showmanship Rating
    sub('market:update', (snap) => {
      if (!snap) return;
      this.marketState.active = true;
      if (typeof snap.marketCapT === 'number') this.marketState.capT = snap.marketCapT;
      if (typeof snap.deltaPct === 'number') this.marketState.deltaPct = snap.deltaPct;
      if (snap.ratingTier?.label) {
        this.marketState.grade = snap.ratingTier.label;
        this.marketState.gradeColor = snap.ratingTier.color || '#4CFF1A';
      }
    });
    sub('market:rating_up', (d) => {
      if (!d) return;
      this.marketState.active = true;
      this.marketState.grade = d.label || this.marketState.grade;
      this.marketState.gradeColor = d.color || '#4CFF1A';
      if (this.refs?.gradePill) {
        this.refs.gradePill.classList.add('pop');
        setTimeout(() => this.refs?.gradePill?.classList.remove('pop'), 260);
      }
    });
  }

  showSynergyBanner(title, badge = '', color = '#E6B84C') {
    if (this.headless || !this.refs?.synergyBanner) return;
    this.synergyTimer = 2.6;
    this.refs.synergyName.textContent = title;
    this.refs.synergyBadge.textContent = badge;
    this.refs.synergyBanner.style.borderColor = color || '#E6B84C';
    this.refs.synergyBanner.classList.add('show');
    this.celebrationFlash = Math.max(this.celebrationFlash, 0.55);
  }

  showCoachTip(text, durationSec = 4.2) {
    if (this.headless || !text) return;
    this.coachTipText = String(text);
    this.coachTipTimer = Math.max(1.5, Number(durationSec) || 4.2);
  }

  _applyOrganizerSnapshot(snap) {
    if (!snap || typeof snap !== 'object') return;
    if (snap.mute) {
      this.organizerState.mute.active = Boolean(snap.mute.active);
      this.organizerState.mute.remainingSec = Number(snap.mute.remainingSec || 0);
      this.organizerState.mute.cooldownSec = Number(snap.mute.cooldownSec || 0);
    }
    if (snap.slide) {
      this.organizerState.slide.active = Boolean(snap.slide.active);
      this.organizerState.slide.remainingSec = Number(snap.slide.remainingSec || 0);
      this.organizerState.slide.cooldownSec = Number(snap.slide.cooldownSec || 0);
    }
    if (snap.record) {
      this.organizerState.record.active = Boolean(snap.record.active);
    }
  }

  /**
   * Push a combat hit/miss/reason event -> top-right reason stack & 3D world floating popup!
   */
  pushCombatEvent(evt = {}) {
    if (this.headless || !this.root) return;
    const rawReason = String(evt.reason || evt.type || 'HIT').toUpperCase().replace(/[\s-]+/g, '_');
    const style = REASON_STYLES[rawReason] || REASON_STYLES.HIT;
    const dmg = Number(evt.damage ?? evt.amount ?? 0);
    let label = evt.label || style.label;
    const tone = evt.tone || style.tone;
    const isBig = Boolean(evt.big ?? style.big);
    if (rawReason === 'BLOCKED' && !evt.label) {
      label = `BLOCKED · GRAB [${this.inputMode === 'gamepad' ? this.bindings.slot5.gamepad : this.bindings.slot5.kbm}]`;
    }
    // The same word for the same blow counts once, however many systems report it
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const evKey = rawReason === 'HIT' ? `HIT|${label}|${Math.round(dmg)}` : rawReason;
    if (!this._recentWords) this._recentWords = new Map();
    const lastAt = this._recentWords.get(evKey);
    if (lastAt !== undefined && nowMs - lastAt < (rawReason === 'HIT' ? 140 : 320)) return;
    this._recentWords.set(evKey, nowMs);
    if (this._recentWords.size > 24) this._recentWords.delete(this._recentWords.keys().next().value);
    // What happens to Jett himself is said over Jett, not over the employee
    const aboutBoss = rawReason === 'POISE_BREAK' || (rawReason === 'THERMAL_THROTTLE' && !evt.label);

    if (rawReason !== 'HIT' || evt.attackName || dmg >= 85) {
      const moveSuffix = evt.attackName ? ` · ${evt.attackName}` : '';
      const dmgSuffix = dmg > 0 ? ` (-${fmtInt(dmg)})` : '';
      const text = `${style.icon} ${label}${moveSuffix}${dmgSuffix}`;

      const item = document.createElement('div');
      item.className = 'bh-reason-item';
      item.setAttribute('data-tone', tone);
      item.textContent = text;
      this.refs.reasonFeed.prepend(item);

      this._reasonEntries.unshift({ el: item, life: 3.1 });
      while (this._reasonEntries.length > 3) {
        const dropped = this._reasonEntries.pop();
        dropped?.el?.remove();
      }
    }

    if (dmg > 0 || (rawReason !== 'WHIFFED' && rawReason !== 'ADAPTED')) {
      let sx = evt.screenX;
      let sy = evt.screenY;
      if (aboutBoss && sx == null) {
        const r = this._getStageRect();
        sx = r.width * 0.5;
        sy = r.height * 0.6;
      }
      if (sx == null || sy == null) {
        if (evt.worldPos && this._lastCamera) {
          const proj = projectWorldToScreen(
            evt.worldPos.x ?? 0,
            (evt.worldPos.y ?? 1.1) + 0.45,
            evt.worldPos.z ?? 0,
            this._lastCamera,
            this._getStageRect()
          );
          if (proj) {
            sx = proj.x;
            sy = proj.y;
          }
        }
        if (sx == null || sy == null) {
          if (this.reticlePos.initialized) {
            sx = this.reticlePos.x;
            sy = this.reticlePos.y - 26;
          } else {
            const r = this._getStageRect();
            sx = r.width * 0.5;
            sy = r.height * 0.42;
          }
        }
      }
      this._spawnFloatPopup(sx, sy, dmg, rawReason === 'HIT' ? '' : label, tone, isBig, WORD_RANK[rawReason] ?? 1, aboutBoss ? 'boss' : 'target');
    }

    if (dmg > 0 && rawReason !== 'BLOCKED') {
      this.reticlePopTimer = 0.22;
      if (isBig) this.celebrationFlash = Math.max(this.celebrationFlash, 0.45);
    }
  }

  _spawnFloatPopup(x, y, dmg, tag, tone, big, rank = 1, where = 'target') {
    // Words of the same half second belong to the same blow: the most important one stays, the numbers all do
    if (!this._lastWord) this._lastWord = { target: null, boss: null };
    const word = this._lastWord[where];
    if (tag && word && word.slot.active && word.slot.word === word.id && word.slot.life < 0.5) {
      if (rank <= word.rank) {
        tag = '';
      } else {
        word.slot.tagEl.style.display = 'none';
        if (word.slot.dmgEl.style.display === 'none') this._dropFloatPopup(word.slot);
      }
    }
    if (!tag && !(dmg > 0)) return;

    const slot = this._floatPool.find((p) => !p.active) || this._floatPool[0];
    if (!slot) return;
    // The newest stands at the target, what is still up makes room above it
    const row = 38;
    let above = y;
    const near = this._floatPool.filter((p) => p.active && p !== slot && p.where === where && Math.abs(p.x - x) < 170).sort((a, b) => b.y - a.y);
    for (const p of near) {
      if (p.y > above - row) p.y = above - row;
      above = p.y;
      if (above < y - row * 3.5) this._dropFloatPopup(p);
    }
    this._floatSide = this._floatSide === 1 ? -1 : 1;
    const side = this._floatSide;
    slot.where = where;
    slot.word = tag ? (this._wordId = (this._wordId || 0) + 1) : 0;
    if (tag) this._lastWord[where] = { slot, id: slot.word, rank };
    slot.active = true;
    slot.life = 0;
    slot.maxLife = big ? 1.25 : 0.92;
    slot.x = x + side * 12;
    slot.y = y;
    slot.vx = side * 10;
    slot.vy = big ? -74 : -52;

    slot.el.className = big ? 'bh-float-pop big' : 'bh-float-pop';
    slot.el.setAttribute('data-tone', tone || 'emerald');
    slot.dmgEl.textContent = dmg > 0 ? fmtInt(dmg) : '';
    slot.dmgEl.style.display = dmg > 0 ? 'block' : 'none';
    slot.tagEl.textContent = tag || '';
    slot.tagEl.style.display = tag ? 'block' : 'none';
    // Starts unseen: the next update lets it grow in (it stood there at full size for one picture and then vanished)
    slot.el.style.opacity = '0';
    slot.el.style.transform = `translate3d(${slot.x.toFixed(1)}px, ${slot.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(0.8)`;
  }

  _dropFloatPopup(slot) {
    slot.active = false;
    slot.el.style.opacity = '0';
    slot.el.style.transform = 'translate3d(-9999px, -9999px, 0)';
  }

  /* ==========================================================================
     MAIN PER-FRAME UPDATE (60Hz-safe, dirty-checked, zero GC)
     Accepts: update(dt, state, camera) OR update(state, camera)
     ========================================================================== */
  update(dtOrState, maybeState, maybeCamera) {
    if (this.headless || !this.root) return;

    let dt = 1 / 60;
    let state = null;
    let camera = null;

    if (typeof dtOrState === 'number') {
      dt = clamp(dtOrState, 0, 0.1);
      state = maybeState || {};
      camera = maybeCamera || state.camera || state.gameplayCamera || null;
    } else if (typeof maybeState === 'number') {
      // Supports update(simState, dt, camera) convention used by src/main.js!
      state = dtOrState || {};
      dt = clamp(maybeState, 0, 0.1);
      camera = maybeCamera || state.camera || state.gameplayCamera || null;
    } else {
      state = dtOrState || {};
      dt = clamp(state.dt ?? 1 / 60, 0, 0.1);
      camera = maybeState || state.camera || state.gameplayCamera || null;
    }

    this._lastCamera = camera;

    // 1. Visibility based on GAME_STATE / sceneState & active cinematic letterbox
    const sceneState = String(state.gameState || state.sceneState || state.screen || state.state || GAME_STATE.FIGHTING).toUpperCase();
    if (typeof state.cinematic?.playing === 'boolean') {
      this._cinematicActive = state.cinematic.playing;
    } else if (sceneState === 'FIGHTING' || sceneState === 'FIGHT') {
      this._cinematicActive = false;
    }
    const isEntranceCinema = sceneState === 'ENTRANCE' || sceneState === 'EMPLOYEE_ENTRANCE';
    const baseVisible = this.manualVisible !== null ? this.manualVisible : !HIDDEN_STATES.has(sceneState);
    this._applyVisible(baseVisible && !this._cinematicActive && !isEntranceCinema);

    // 2. Live input mode sync (explicit from InputManager or passive gamepad poll)
    const explicitMode = state.inputMode || state.inputDevice || state.input?.device || state.input?.activeDevice || state.input?.mode;
    if (explicitMode) {
      this.setInputMode(explicitMode, true);
    } else {
      this._pollPassiveGamepad();
    }

    // 3. Process queued combat events if supplied directly
    const evts = state.combatEvents || state.events;
    if (Array.isArray(evts) && evts.length > 0) {
      for (let i = 0; i < evts.length; i++) {
        this.pushCombatEvent(evts[i]);
      }
    }

    const boss = state.boss || {};
    const emp = state.employee || state.challenger || state.target || null;

    this._updateBossPanel(dt, boss, state);
    this._updateEmployeePanel(dt, emp, state);
    this._updateControlsDock(boss, state.input || state);
    this._updateTelemetryPanel(dt, state);
    this._updateWorldLayer(dt, boss, emp, state.input || state, camera);
    this._updateVignettes(dt, boss);
  }

  _updateBossPanel(dt, boss, state) {
    const phase = boss.phase === 2 || state.phase === 2 || boss.isPhase2 ? 2 : 1;
    if (phase === 2 && this.phase !== 2) {
      this.triggerPhase2Transition();
    } else if (phase === 1 && this.phase === 2) {
      this.resetForNewFight(1);
    }

    const maxHp = Math.max(1, Number(boss.maxHp ?? boss.maxHealth ?? COMBAT_TUNING.bossMaxHp ?? 1000));
    const hp = clamp(Number(boss.hp ?? boss.health ?? maxHp), 0, maxHp);
    const hpRatio = hp / maxHp;
    const invincible = Boolean(
      boss.invincible ||
      state.practice ||
      state.isPractice ||
      state.runConfig?.practice ||
      state.runConfig?.invincible ||
      state.mode === 'PRACTICE'
    );

    if (this.lastBossHp !== null && hp < this.lastBossHp - 0.5) {
      const dmgFrac = (this.lastBossHp - hp) / maxHp;
      this.bossTrailDelay = 0.36;
      this.damageFlash = Math.min(1, this.damageFlash + clamp(dmgFrac * 3.2, 0.25, 0.85));
      this.refs.bossHpFrame.classList.remove('hit-shake');
      void this.refs.bossHpFrame.offsetWidth;
      this.refs.bossHpFrame.classList.add('hit-shake');
    }
    this.lastBossHp = hp;

    this.bossHpRatio = hpRatio;
    if (this.bossTrailRatio < hpRatio) {
      this.bossTrailRatio = hpRatio;
    } else if (this.bossTrailDelay > 0) {
      this.bossTrailDelay -= dt;
    } else {
      this.bossTrailRatio = Math.max(hpRatio, this.bossTrailRatio - dt * 0.42);
    }

    this.refs.bossHpFill.style.transform = `scaleX(${hpRatio.toFixed(4)})`;
    this.refs.bossHpTrail.style.transform = `scaleX(${this.bossTrailRatio.toFixed(4)})`;

    this._setText('bossHpText', `${fmtInt(hp)} / ${fmtInt(maxHp)}`);
    this.refs.immortalChip.classList.toggle('show', invincible);
    this.refs.bossHpFrame.classList.toggle('low-hp', !invincible && hpRatio < 0.24);

    if (phase === 1) {
      const near = hpRatio <= 0.66 && hpRatio > 0.5;
      this.refs.thresholdMarker.classList.toggle('near', near);
      this._setText('thresholdLabel', near ? 'OVERCLOCK AT HALF' : '2ND FORM');
    }

    // Thermal Heat (0..100; 75-99% OVERCLOCKED +12%; 100% 1.2s THERMAL THROTTLE)
    const maxHeat = Math.max(1, Number(boss.maxHeat ?? COMBAT_TUNING.bossHeatMax ?? 100));
    const heat = clamp(Number(boss.heat ?? boss.overclock ?? boss.thermal ?? 0), 0, maxHeat);
    const heatRatio = heat / maxHeat;
    const throttled = Boolean(
      boss.thermalThrottled ||
      boss.throttled ||
      String(boss.actionState || boss.state || '').toUpperCase() === 'THERMAL_THROTTLE' ||
      heatRatio >= 0.995
    );
    const overclocked = !throttled && heatRatio >= 0.75;

    this.refs.heatFill.style.transform = `scaleX(${heatRatio.toFixed(4)})`;
    this.refs.heatGroup.classList.toggle('overclocked', overclocked);
    this.refs.heatGroup.classList.toggle('throttled', throttled);

    const ghz = phase === 2 ? (7.4 + heatRatio * 2.59).toFixed(2) : (3.6 + heatRatio * 2.2).toFixed(2);
    this._setText(
      'heatLabel',
      throttled ? '🔥 OVERHEATED' : overclocked ? '⚡ OVERCLOCKED · 12% FASTER' : 'HEAT'
    );
    this._setText('heatVal', overclocked ? `${Math.round(heatRatio * 100)}% · FULL = OVERHEAT` : `${Math.round(heatRatio * 100)}%`);

    // Center Feint Cancel Indicator (shines bright cyan when in <60% cancelable windup!)
    const activeAtk = boss.activeAttack || null;
    const rawStage = String(activeAtk?.stage || boss.attackPhase || boss.actionState || boss.state || '').toUpperCase();
    const windupSec = Number(activeAtk?.windupSec || boss.windupSec || 0.6);
    const stageElapsed = Number(activeAtk?.stageElapsed ?? boss.stageElapsed ?? 0);
    const phaseProg = clamp(
      Number(boss.attackPhaseProgress ?? (windupSec > 0 ? stageElapsed / windupSec : 0)),
      0,
      1
    );
    const feintCd = Math.max(0, Number(boss.feintCooldown ?? 0));
    const feintCdMax = phase === 2 ? COMBAT_TUNING.bossP2FeintCooldown ?? 0.9 : COMBAT_TUNING.bossP1FeintCooldown ?? 1.2;
    const inWindup = rawStage === 'WINDUP' || rawStage === 'WINDUP_HOLD';
    const canFeint = inWindup && phaseProg < 0.6 && feintCd <= 0.01;
    const feintKey = this.inputMode === 'gamepad' ? this.bindings.feint.gamepad : this.bindings.feint.kbm;

    if (this.feintFlashTimer > 0) this.feintFlashTimer -= dt;
    this.refs.feintPill.classList.toggle('can-feint', canFeint || this.feintFlashTimer > 0);
    this.refs.feintPill.classList.toggle('on-cd', feintCd > 0.05);
    this.refs.feintCdFill.style.transform = `scaleX(${clamp(feintCd / Math.max(0.2, feintCdMax), 0, 1).toFixed(3)})`;
    this._setText(
      'feintText',
      this.feintFlashTimer > 0
        ? '◈ FEINTED!'
        : canFeint
          ? `◈ FEINT [${feintKey}]`
          : feintCd > 0.05
            ? `FEINT ${feintCd.toFixed(1)}s`
            : `FEINT [${feintKey}]`
    );

    // Poise / Hyper-Armor (100 P1 / 140 P2)
    const maxPoise = Math.max(1, Number(boss.maxPoise ?? (phase === 2 ? COMBAT_TUNING.bossP2Poise : COMBAT_TUNING.bossP1Poise)));
    const poise = clamp(Number(boss.poise ?? maxPoise), 0, maxPoise);
    const poiseRatio = poise / maxPoise;
    const poiseBroken = Boolean(boss.poiseBroken || rawStage === 'STAGGERED' || poise <= 0.5);
    this.refs.poiseFill.style.transform = `scaleX(${poiseRatio.toFixed(4)})`;
    this.refs.poiseGroup.classList.toggle('poise-low', !poiseBroken && poiseRatio < 0.32);
    this.refs.poiseGroup.classList.toggle('poise-broken', poiseBroken);
    this._setText('poiseLabel', poiseBroken ? 'STAGGERED!' : 'BALANCE');
    this._setText('poiseVal', `${Math.round(poiseRatio * 100)}%`);

    // Live Attack Phase & Margit Hold-Delay Telemetry Pill
    const atkId = activeAtk?.attackId || boss.currentAttack || boss.attackId;
    const atkName = this._resolveAttackName(atkId, phase);
    const holdProg = clamp(
      Number(boss.holdProgress ?? (activeAtk?.delayHeldSec ? activeAtk.delayHeldSec / 0.65 : 0)),
      0,
      1
    );

    let stage = 'idle';
    let pillText = `${ghz} GHz · ${phase === 2 ? 'SERAPH READY' : 'CHAIR READY'}`;
    let fillVal = 0;

    if (poiseBroken) {
      stage = 'stagger';
      pillText = 'STAGGERED · HOLD ON';
    } else if (throttled) {
      stage = 'stagger';
      pillText = 'OVERHEATED · COOLING';
    } else if (this.feintFlashTimer > 0 || rawStage.includes('FEINT')) {
      stage = 'feint';
      pillText = 'FEINT · SWING CANCELLED';
    } else if (rawStage === 'WINDUP_HOLD' || holdProg > 0.05) {
      stage = 'hold';
      pillText = `${atkName || 'HOLDING'} · LET GO TO STRIKE`;
      fillVal = holdProg > 0 ? holdProg : phaseProg;
    } else if (rawStage === 'WINDUP') {
      stage = 'windup';
      pillText = `${atkName || 'ATTACK'} · WINDUP`;
      fillVal = phaseProg;
    } else if (rawStage === 'ACTIVE' || rawStage === 'GRAB_HOLD') {
      stage = 'active';
      pillText = `${atkName || 'ATTACK'} · ACTIVE!`;
      fillVal = Math.max(0.3, phaseProg);
    } else if (rawStage === 'RECOVERY') {
      stage = 'recovery';
      pillText = `${atkName || 'ATTACK'} · RECOVERY`;
      fillVal = phaseProg;
    } else if (atkName) {
      stage = 'active';
      pillText = atkName;
      fillVal = 1;
    }

    if (this._cache.attackStage !== stage) {
      this._cache.attackStage = stage;
      this.refs.attackPill.setAttribute('data-stage', stage);
    }
    this._setText('attackPillText', pillText);
    if (stage === 'windup' || stage === 'hold' || stage === 'active') {
      this.refs.attackPillFill.style.transform = `scaleX(${clamp(fillVal, 0, 1).toFixed(3)})`;
    }

    // Margit Hold-to-Delay Roll-Catch Sweet-Spot Meter! (yields briefly while Synergy banner is up)
    const emp = state.employee || state.challenger || state.target || null;
    const empStateNow = String(emp?.actionState || emp?.state || '').toUpperCase();
    const isHoldingDelay = stage === 'hold' && holdProg > 0.04 && this.synergyTimer <= 0;
    this.refs.rcMeter.classList.toggle('show', isHoldingDelay);
    if (isHoldingDelay) {
      const inSweet = holdProg >= 0.36 && holdProg <= 0.86;
      const empRolling = empStateNow === 'DODGE_ROLL' || Boolean(emp?.isRolling);
      const rcHot = inSweet || empRolling;
      this.refs.rcMeter.classList.toggle('window-live', rcHot);
      this.refs.rcNeedle.style.left = `${(clamp(holdProg, 0, 1) * 100).toFixed(1)}%`;
      this._setText(
        'rcLabel',
        empRolling ? '★ THEY ROLLED — LET GO NOW!' : inSweet ? '★ GOOD MOMENT — LET GO!' : 'HOLDING THE SWING...'
      );
    }
  }

  _updateEmployeePanel(dt, emp, state) {
    const active = Boolean(emp && (emp.name || emp.maxHp > 0 || emp.hp > 0));
    const activeStr = active ? 'true' : 'false';
    if (this._cache.empActive !== activeStr) {
      this._cache.empActive = activeStr;
      this.refs.empWrap.setAttribute('data-active', activeStr);
    }
    if (!active) return;

    const empId = emp.id || emp.name || 'emp';
    if (this.lastEmpId !== empId) {
      this.lastEmpId = empId;
      this.empHpRatio = 1;
      this.empTrailRatio = 1;
      this.empTrailDelay = 0;
      this.lastEmpHp = null;
      this.empBurstAccum = 0;
      this.empBurstTimer = 0;
      this._healTimer = 0;
      this._isHealing = false;
      this.reticlePos.initialized = false;
    }

    const name = String(emp.name || 'CHALLENGER').toUpperCase();
    const isSecret = Boolean(emp.isSecret || emp.secret);
    const specialTag = isSecret
      ? 'SECRET'
      : emp.badge || (emp.order === 10 || emp.index === 10 || /maren/i.test(name) ? 'EMPLOYEE #001' : '');
    const roleParts = [];
    if (emp.role || emp.title) roleParts.push(emp.role || emp.title);
    // A badge needs the room beside the heals: then the years are left out, so that nothing is cut off
    if (emp.tenure && !specialTag) roleParts.push(emp.tenure);
    this._setText('empName', name);
    this._setText('empRole', roleParts.join(' · ').toUpperCase());

    if (this._cache.empTag !== specialTag) {
      this._cache.empTag = specialTag;
      this.refs.empTag.textContent = specialTag;
      this.refs.empTag.classList.toggle('show', Boolean(specialTag));
      this.refs.empTag.classList.toggle('secret', isSecret);
    }

    const maxHp = Math.max(1, Number(emp.maxHp ?? emp.maxHealth ?? 280));
    const hp = clamp(Number(emp.hp ?? emp.health ?? maxHp), 0, maxHp);
    const hpRatio = hp / maxHp;

    if (this.lastEmpHp !== null && hp < this.lastEmpHp - 0.5) {
      const delta = this.lastEmpHp - hp;
      this.empTrailDelay = 0.34;
      this.empBurstAccum += delta;
      this.empBurstTimer = 1.45;
      this.refs.empBars.classList.add('hit-flash');
      setTimeout(() => this.refs?.empBars?.classList.remove('hit-flash'), 90);
    }
    this.lastEmpHp = hp;

    if (this.empBurstTimer > 0) {
      this.empBurstTimer -= dt;
      if (this.empBurstTimer <= 0) this.empBurstAccum = 0;
    }
    this.refs.empBurstDmg.classList.toggle('show', this.empBurstAccum >= 1);
    if (this.empBurstAccum >= 1) {
      this._setText('empBurstDmg', `-${fmtInt(this.empBurstAccum)}`);
    }

    this.empHpRatio = hpRatio;
    if (this.empTrailRatio < hpRatio) {
      this.empTrailRatio = hpRatio;
    } else if (this.empTrailDelay > 0) {
      this.empTrailDelay -= dt;
    } else {
      this.empTrailRatio = Math.max(hpRatio, this.empTrailRatio - dt * 0.5);
    }

    this.refs.empHpFill.style.transform = `scaleX(${hpRatio.toFixed(4)})`;
    this.refs.empHpTrail.style.transform = `scaleX(${this.empTrailRatio.toFixed(4)})`;
    this._setText('empHpText', `${fmtInt(hp)} / ${fmtInt(maxHp)}`);

    // Stamina Bar + EXHAUSTED / HEALING / GUARD-BROKEN Alerts
    const maxStam = Math.max(1, Number(emp.maxStamina ?? COMBAT_TUNING.empBaseMaxStamina ?? 100));
    const stam = clamp(Number(emp.stamina ?? maxStam), 0, maxStam);
    const stamRatio = stam / maxStam;
    const empState = String(emp.actionState || emp.state || '').toUpperCase();
    const exhausted = Boolean(emp.exhausted || emp.staminaExhausted || empState === 'EXHAUSTED' || stamRatio <= 0.03);
    const lowStam = !exhausted && stamRatio < 0.24;
    const guardBroken = Boolean(emp.guardBroken || empState === 'GUARD_BROKEN' || empState === 'STAGGERED');
    const healing = Boolean(emp.healing || emp.isHealing || empState === 'HEALING' || this._isHealing);
    const healRetreat = !healing && empState === 'HEAL_RETREAT';
    const parrying = empState === 'PARRY_WINDOW' || Boolean(emp.parrying);
    const guarding = Boolean(emp.blocking || emp.guarding || empState === 'BLOCKING');

    if (healing) {
      this._healTimer += dt;
    } else {
      this._healTimer = 0;
    }

    this.empStamRatio = stamRatio;
    this.empStamTrail = stamRatio < this.empStamTrail ? lerp(this.empStamTrail, stamRatio, Math.min(1, dt * 4.5)) : stamRatio;
    this.refs.empStamFill.style.transform = `scaleX(${stamRatio.toFixed(4)})`;
    this.refs.empStamTrail.style.transform = `scaleX(${this.empStamTrail.toFixed(4)})`;
    this.refs.empStamTrack.classList.toggle('low', lowStam || exhausted);
    this.refs.empStamTrack.classList.toggle('exhausted', exhausted);

    // Espresso Flasks
    const maxFlasks = Math.max(0, Math.min(6, Math.round(Number(emp.maxFlasks ?? emp.maxHeals ?? 3))));
    const flasks = clamp(Math.round(Number(emp.flasks ?? emp.heals ?? maxFlasks)), 0, maxFlasks);
    this._renderFlasks(flasks, maxFlasks, healing);

    let alertKind = '';
    let alertText = '';
    if (healing) {
      alertKind = 'healing';
      const healProg = clamp(
        Number(emp.healProgress ?? emp.flaskProgress ?? this._healTimer / (COMBAT_TUNING.empHealDuration ?? 1.7)),
        0,
        1
      );
      alertText = healProg < 0.5 ? '☕ DRINKING — INTERRUPT NOW!' : '☕ ESPRESSO RECOVERING';
      this.refs.empHealMiniFill.style.transform = `scaleX(${healProg.toFixed(3)})`;
    } else if (guardBroken) {
      alertKind = 'guard-broken';
      alertText = '◈ GUARD BROKEN — HIT NOW!';
    } else if (exhausted) {
      alertKind = 'exhausted';
      alertText = '⚡ OUT OF STAMINA — HIT NOW!';
    } else if (parrying) {
      alertKind = 'parry';
      const parryGrab = this.inputMode === 'gamepad' ? this.bindings.slot5.gamepad : this.bindings.slot5.kbm;
      alertText = `⚔ READY TO PARRY — WAIT OR GRAB [${parryGrab}]!`;
    } else if (healRetreat) {
      alertKind = 'retreat';
      const rangeGlyph = this.inputMode === 'gamepad' ? this.bindings.slot3.gamepad : this.bindings.slot3.kbm;
      alertText = `☕ RUNNING TO HEAL — SHOOT [${rangeGlyph}]!`;
    } else if (guarding) {
      const grabGlyph = this.inputMode === 'gamepad' ? this.bindings.slot5.gamepad : this.bindings.slot5.kbm;
      alertKind = 'guarding';
      alertText = `⛨ BLOCKING — GRAB [${grabGlyph}]!`;
    }

    // It stays for a moment: blocking on and off several times a second made the panel blink
    this._alertAge = (this._alertAge || 0) + dt;
    if (alertKind) this._alertGone = 0;
    else this._alertGone = (this._alertGone || 0) + dt;
    const shownKind = this._cache.alertKind || '';
    const urgent = alertKind === 'healing' || alertKind === 'guard-broken' || alertKind === 'exhausted';
    const wait = shownKind && shownKind !== alertKind && !(urgent && shownKind !== 'healing') && (alertKind ? this._alertAge < 0.45 : this._alertGone < 0.35);
    if (!wait && (this._cache.alertKind !== alertKind || this._cache.alertText !== alertText)) {
      if (shownKind !== alertKind) this._alertAge = 0;
      this._cache.alertKind = alertKind;
      this._cache.alertText = alertText;
      this.refs.empAlert.className = alertKind ? `bh-emp-alert show ${alertKind}` : 'bh-emp-alert';
      this.refs.empAlertText.textContent = alertText;
      this.refs.empHealMini.style.display = alertKind === 'healing' ? 'block' : 'none';
    }

    // WorkLink Call-Adapted Attacks list (supports @11 GameEngine state.learning.counterBonusByAttack + @51 worklinkLearning!)
    const adaptedRaw =
      emp.adaptedAttacks ||
      emp.learnedMoves ||
      state.worklink?.learningSnapshot?.adaptedAttacks ||
      state.worklink?.adaptedMoves ||
      state.learning?.counterBonusByAttack ||
      [];
    const adaptedIds = Array.isArray(adaptedRaw)
      ? adaptedRaw
      : adaptedRaw && typeof adaptedRaw === 'object'
        ? Object.keys(adaptedRaw).filter((k) => Number(adaptedRaw[k]) >= 0.12)
        : [];
    this._adaptedSet = new Set(adaptedIds.map(sanitizeKey));

    const adaptedKey = adaptedIds.slice(0, 3).join('|');
    if (this._cache.adaptedKey !== adaptedKey) {
      this._cache.adaptedKey = adaptedKey;
      if (adaptedIds.length === 0) {
        this.refs.empAdapted.innerHTML = '';
      } else {
        this.refs.empAdapted.innerHTML = adaptedIds
          .slice(0, 3)
          .map((id) => {
            const nice = this._resolveAttackName(id, this.phase) || String(id).replace(/^(?:p[12]|attack)[-_]\d*[-_]?/i, '').replace(/[-_]/g, ' ');
            return `<span class="bh-adapted-chip">◉ KNOWS: ${nice.toUpperCase()}</span>`;
          })
          .join('');
      }
    }
  }

  _updateControlsDock(boss, input) {
    const moves = this.movesByPhase[this.phase] || DEFAULT_P1_MOVES;
    const cooldowns = boss.attackCooldowns || boss.cooldowns || {};
    const activeAtk = boss.activeAttack || null;
    const activeSlot = normalizeSlotId(activeAtk?.slot || boss.activeSlot);
    const activeId = sanitizeKey(activeAtk?.attackId || boss.currentAttack || boss.attackId || '');

    // Live hold-charge progress directly from @13 InputManager (chargeProgress + anticipatingSlot)
    const chargeProg = clamp(Number(input?.chargeProgress ?? boss.holdProgress ?? 0), 0, 1);
    const anticipatingSlot = normalizeSlotId(input?.anticipatingSlot || input?.holdingSlot);

    for (const groupKey of SLOT_GROUPS) {
      const els = this.slotEls[groupKey];
      const bind = this.bindings[groupKey];
      if (!els || !bind) continue;

      const tapMv = moves[bind.tapSlot];
      const holdMv = moves[bind.holdSlot];
      if (!tapMv || !holdMv) continue;

      const cdTap = Math.max(0, Number(cooldowns[tapMv.id] ?? cooldowns[bind.tapSlot] ?? 0));
      const cdHold = Math.max(0, Number(cooldowns[holdMv.id] ?? cooldowns[bind.holdSlot] ?? 0));
      const cdRem = Math.max(cdTap, cdHold);
      const cdMax = Math.max(0.5, cdTap >= cdHold ? tapMv.cooldown || 3 : holdMv.cooldown || 5);
      const cdFrac = clamp(cdRem / cdMax, 0, 1);

      els.cdFill.style.transform = `scaleX(${cdFrac.toFixed(3)})`;
      const cdStr = cdRem > 0.05 ? `${cdRem.toFixed(1)}s` : '';
      const cdKey = `cd_${groupKey}`;
      if (this._cache[cdKey] !== cdStr) {
        this._cache[cdKey] = cdStr;
        els.cdText.textContent = cdStr;
      }

      const isTapActive = activeSlot === bind.tapSlot || (activeId && activeId === sanitizeKey(tapMv.id));
      const isHoldActive = activeSlot === bind.holdSlot || (activeId && activeId === sanitizeKey(holdMv.id));
      const isCharging =
        chargeProg > 0.04 &&
        (anticipatingSlot === bind.tapSlot ||
          anticipatingSlot === bind.holdSlot ||
          input?.holdingGroup === groupKey);

      els.card.classList.toggle('active-tap', Boolean(isTapActive));
      els.card.classList.toggle('active-hold', Boolean(isHoldActive));
      els.card.classList.toggle('charging', Boolean(isCharging));
      els.card.classList.toggle('on-cd', cdTap > 0.05 && cdHold > 0.05);
      els.holdFill.style.transform = `scaleX(${isCharging ? chargeProg.toFixed(3) : '0'})`;

      const adapted =
        this._adaptedSet.has(sanitizeKey(tapMv.id)) ||
        this._adaptedSet.has(sanitizeKey(holdMv.id)) ||
        this._adaptedSet.has(sanitizeKey(bind.tapSlot)) ||
        this._adaptedSet.has(sanitizeKey(bind.holdSlot));
      els.adapted.classList.toggle('show', Boolean(adapted));
    }
  }

  _updateTelemetryPanel(dt, state) {
    const isPractice = Boolean(
      state.practice ||
      state.isPractice ||
      state.runConfig?.practice ||
      state.mode === 'PRACTICE' ||
      state.boss?.invincible
    );
    this.refs.practiceBadge.classList.toggle('show', isPractice);

    const runNum = Math.max(
      1,
      Math.round(Number(state.runCount ?? state.runNumber ?? state.runConfig?.runNumber ?? state.sim?.runConfig?.runNumber ?? state.progression?.runCount ?? 1))
    );
    const runHtml = `RUN <strong>#${runNum}</strong>`;
    if (this._cache.runHtml !== runHtml) {
      this._cache.runHtml = runHtml;
      this.refs.runPill.innerHTML = runHtml;
    }

    const total = Math.max(
      1,
      Math.min(13, Math.round(Number(state.worklink?.totalCount ?? state.totalWaves ?? state.totalEmployees ?? 10)))
    );
    const computedAlive =
      state.worklink?.aliveCount ??
      state.remainingEmployees ??
      state.headcountLeft ??
      (Array.isArray(state.defeatedIds) ? Math.max(0, total - state.defeatedIds.length) : total);
    const alive = Math.max(0, Math.round(Number(computedAlive)));
    const isSecretNow = Boolean(state.employee?.isSecret || state.employee?.secret);
    const hcKey = `${alive}/${total}/${isSecretNow ? 1 : 0}`;
    if (this._cache.hcKey !== hcKey) {
      this._cache.hcKey = hcKey;
      const defeated = Math.max(0, total - alive);
      let pips = '';
      for (let i = 0; i < total; i++) {
        const cls = i < defeated ? 'down' : i === defeated ? 'active' : '';
        pips += `<span class="bh-hc-pip ${cls}"></span>`;
      }
      if (isSecretNow) pips += `<span class="bh-hc-pip anomaly"></span>`;
      this.refs.headcountPill.innerHTML = `STAFF LEFT <strong>${alive}/${total}</strong><span class="bh-hc-pips" data-testid="headcount-pips">${pips}</span>`;
    }

    // Optional live snapshots passed directly in state (in addition to EventBus)
    if (state.organizer) this._applyOrganizerSnapshot(state.organizer);
    if (state.market) {
      this.marketState.active = true;
      if (typeof state.market.marketCapT === 'number') this.marketState.capT = state.market.marketCapT;
      if (state.market.ratingTier?.label) {
        this.marketState.grade = state.market.ratingTier.label;
        this.marketState.gradeColor = state.market.ratingTier.color || '#4CFF1A';
      }
    }

    // Update ● REC beacon & WorkLink Organizer Privileges + Taunt mini-rail
    const recOn = Boolean(this.organizerState.record.active);
    this.refs.recBeacon.classList.toggle('show', recOn);
    this._updateOrganizerRail(dt);

    // Update $VRDT Valuation & Corporate Showmanship Grade Pill
    const showGrade = this.marketState.active || this.varietyStreak >= 2;
    this.refs.gradePill.classList.toggle('show', showGrade);
    if (showGrade) {
      const capStr = `$VRDT $${Number(this.marketState.capT || 4.2).toFixed(2)}T`;
      const gradeStr = this.varietyStreak >= 3
        ? `${this.marketState.grade || 'MIXUP'} · ×${this.varietyStreak}`
        : (this.marketState.grade || 'ON GUIDANCE');
      this._setText('vrdtVal', capStr);
      this._setText('gradeLabel', gradeStr);
      if (this._cache.gradeColor !== this.marketState.gradeColor) {
        this._cache.gradeColor = this.marketState.gradeColor;
        this.refs.gradePill.style.borderColor = this.marketState.gradeColor;
      }
    }

    // Decay Synergy Banner
    if (this.synergyTimer > 0) {
      this.synergyTimer -= dt;
      if (this.synergyTimer <= 0) {
        this.refs.synergyBanner.classList.remove('show');
      }
    }

    // Coach Tip OR Practice Mode Scouting Tip
    let tipToShow = '';
    if (this.coachTipTimer > 0) {
      this.coachTipTimer -= dt;
      tipToShow = this.coachTipText;
    } else if (isPractice && state.employee) {
      const rawKey = String(state.employee.id || state.employee.name || '').toLowerCase();
      for (const [k, tip] of Object.entries(PRACTICE_SCOUT_TIPS)) {
        if (rawKey.includes(k)) {
          tipToShow = tip;
          break;
        }
      }
    }
    if (this._cache.coachTip !== tipToShow) {
      this._cache.coachTip = tipToShow;
      this.refs.coachTip.textContent = tipToShow;
      this.refs.coachTip.classList.toggle('show', Boolean(tipToShow));
    }

    for (let i = this._reasonEntries.length - 1; i >= 0; i--) {
      const entry = this._reasonEntries[i];
      entry.life -= dt;
      if (entry.life <= 0.45 && !entry.fading) {
        entry.fading = true;
        entry.el.classList.add('fading');
      }
      if (entry.life <= 0) {
        entry.el.remove();
        this._reasonEntries.splice(i, 1);
      }
    }
  }

  _updateOrganizerRail(dt) {
    const isPad = this.inputMode === 'gamepad';
    const k1 = isPad ? this.bindings.organizer1.gamepad : this.bindings.organizer1.kbm;
    const k2 = isPad ? this.bindings.organizer2.gamepad : this.bindings.organizer2.kbm;
    const k3 = isPad ? this.bindings.organizer3.gamepad : this.bindings.organizer3.kbm;
    const kt = isPad ? this.bindings.taunt.gamepad : this.bindings.taunt.kbm;

    const mute = this.organizerState.mute;
    const slide = this.organizerState.slide;
    const rec = this.organizerState.record;
    if (this.organizerState.tauntFlash > 0) this.organizerState.tauntFlash = Math.max(0, this.organizerState.tauntFlash - dt);

    const muteHtml = mute.active
      ? `<b>${k1}</b> MUTED ${mute.remainingSec > 0 ? mute.remainingSec.toFixed(0) + 's' : ''}`
      : mute.cooldownSec > 0.1
        ? `<b>${k1}</b> ${mute.cooldownSec.toFixed(0)}s`
        : `<b>${k1}</b> MUTE`;
    const slideHtml = slide.active
      ? `<b>${k2}</b> SLIDE ${slide.remainingSec > 0 ? slide.remainingSec.toFixed(0) + 's' : ''}`
      : slide.cooldownSec > 0.1
        ? `<b>${k2}</b> ${slide.cooldownSec.toFixed(0)}s`
        : `<b>${k2}</b> SLIDE`;
    const recHtml = rec.active ? `<b>${k3}</b> ● LIVE` : `<b>${k3}</b> ● REC`;
    const tauntHtml = this.organizerState.tauntFlash > 0 ? `<b>${kt}</b> FLEX!` : `<b>${kt}</b> TAUNT`;

    if (this._cache.orgMuteHtml !== muteHtml) {
      this._cache.orgMuteHtml = muteHtml;
      this.refs.orgMuteTxt.innerHTML = muteHtml;
    }
    if (this._cache.orgSlideHtml !== slideHtml) {
      this._cache.orgSlideHtml = slideHtml;
      this.refs.orgSlideTxt.innerHTML = slideHtml;
    }
    if (this._cache.orgRecHtml !== recHtml) {
      this._cache.orgRecHtml = recHtml;
      this.refs.orgRecTxt.innerHTML = recHtml;
    }
    if (this._cache.orgTauntHtml !== tauntHtml) {
      this._cache.orgTauntHtml = tauntHtml;
      this.refs.orgTauntTxt.innerHTML = tauntHtml;
    }

    this.refs.orgMute.classList.toggle('active', mute.active);
    this.refs.orgMute.classList.toggle('on-cd', !mute.active && mute.cooldownSec > 0.1);
    this.refs.orgMuteCd.style.transform = `scaleX(${clamp(mute.cooldownSec / 26, 0, 1).toFixed(3)})`;

    this.refs.orgSlide.classList.toggle('active', slide.active);
    this.refs.orgSlide.classList.toggle('on-cd', !slide.active && slide.cooldownSec > 0.1);
    this.refs.orgSlideCd.style.transform = `scaleX(${clamp(slide.cooldownSec / 22, 0, 1).toFixed(3)})`;

    this.refs.orgRec.classList.toggle('recording', rec.active);
    this.refs.orgTaunt.classList.toggle('active', this.organizerState.tauntFlash > 0);
  }

  _updateWorldLayer(dt, boss, emp, input, camera) {
    const rect = this._getStageRect();

    let showReticle = false;
    if (emp && camera && (emp.hp == null || emp.hp > 0)) {
      const ex = emp.x ?? emp.pos?.x ?? emp.position?.x;
      const ey = emp.y ?? emp.pos?.y ?? emp.position?.y ?? 0;
      const ez = emp.z ?? emp.pos?.z ?? emp.position?.z;

      if (typeof ex === 'number' && typeof ez === 'number') {
        const torsoProj = projectWorldToScreen(ex, ey + 1.05, ez, camera, rect);
        const headProj = projectWorldToScreen(ex, ey + 2.08, ez, camera, rect);

        if (torsoProj && torsoProj.inBounds) {
          showReticle = true;
          if (!this.reticlePos.initialized || !this._reticleShown) {
            this.reticlePos.x = torsoProj.x;
            this.reticlePos.y = torsoProj.y;
            this.reticlePos.initialized = true;
          } else {
            const smooth = Math.min(1, dt * 22);
            this.reticlePos.x = lerp(this.reticlePos.x, torsoProj.x, smooth);
            this.reticlePos.y = lerp(this.reticlePos.y, torsoProj.y, smooth);
          }

          if (this.reticlePopTimer > 0) this.reticlePopTimer -= dt;
          const popScale = this.reticlePopTimer > 0 ? 1 + this.reticlePopTimer * 0.9 : 1;
          this.refs.reticle.style.transform = `translate3d(${this.reticlePos.x.toFixed(1)}px, ${this.reticlePos.y.toFixed(1)}px, 0) scale(${popScale.toFixed(3)})`;

          const empState = String(emp.actionState || emp.state || '').toUpperCase();
          const isOpen = Boolean(
            emp.exhausted ||
              emp.staminaExhausted ||
              emp.healing ||
              emp.isHealing ||
              emp.guardBroken ||
              empState === 'EXHAUSTED' ||
              empState === 'HEALING' ||
              empState === 'GUARD_BROKEN' ||
              this._isHealing
          );
          this.refs.reticle.classList.toggle('open-window', isOpen);
          this.refs.reticle.classList.toggle('hit-pop', this.reticlePopTimer > 0);

          // Live Hold-Charge / Margit Delay Arc around Lock-On Reticle!
          const activeAtk = boss.activeAttack || null;
          const holdProg = clamp(
            Math.max(
              Number(input?.chargeProgress ?? 0),
              Number(boss.holdProgress ?? (activeAtk?.delayHeldSec ? activeAtk.delayHeldSec / 0.65 : 0))
            ),
            0,
            1
          );
          const dashOffset = 150.8 * (1 - holdProg);
          if (this.refs.retHoldArc) {
            this.refs.retHoldArc.style.strokeDashoffset = dashOffset.toFixed(1);
            this.refs.retHoldArc.style.stroke = holdProg > 0.72 ? '#4CFF1A' : '#E6B84C';
          }
        }

        if (headProj && headProj.inBounds) {
          this.refs.overhead.classList.add('visible');
          this.refs.overhead.style.transform = `translate3d(${headProj.x.toFixed(1)}px, ${headProj.y.toFixed(1)}px, 0)`;
          this.refs.overheadStamFill.style.transform = `scaleX(${this.empStamRatio.toFixed(3)})`;

          const empState = String(emp.actionState || emp.state || '').toUpperCase();
          const healing = Boolean(emp.healing || emp.isHealing || empState === 'HEALING' || this._isHealing);
          const exhausted = Boolean(emp.exhausted || emp.staminaExhausted || empState === 'EXHAUSTED' || this.empStamRatio <= 0.04);
          const parrying = empState === 'PARRY_WINDOW' || Boolean(emp.parrying);
          this.refs.overhead.classList.toggle('exhausted', exhausted);

          const ohText = healing ? '☕ HEALING!' : parrying ? '⚔ PARRY!' : exhausted ? '⚡ EXHAUSTED' : '';
          if (this._cache.ohText !== ohText) {
            this._cache.ohText = ohText;
            this.refs.overheadTag.textContent = ohText;
            this.refs.overheadTag.classList.toggle('show', Boolean(ohText));
            this.refs.overheadTag.classList.toggle('healing', healing);
          }
        } else {
          this.refs.overhead.classList.remove('visible');
        }
      }
    }

    this.refs.reticle.classList.toggle('visible', showReticle);
    this._reticleShown = showReticle;
    if (!showReticle) this.refs.overhead.classList.remove('visible');

    for (let i = 0; i < this._floatPool.length; i++) {
      const p = this._floatPool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.el.style.opacity = '0';
        p.el.style.transform = 'translate3d(-9999px, -9999px, 0)';
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy *= Math.pow(0.18, dt);

      const t = p.life / p.maxLife;
      const alpha = t < 0.14 ? t / 0.14 : t > 0.68 ? 1 - (t - 0.68) / 0.32 : 1;
      const scale = t < 0.12 ? 0.8 + (t / 0.12) * 0.32 : t < 0.3 ? 1.12 - ((t - 0.12) / 0.18) * 0.12 : 1.0;
      p.el.style.opacity = clamp(alpha, 0, 1).toFixed(3);
      p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
    }
  }

  _updateVignettes(dt, boss) {
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 1.6);
    if (this.celebrationFlash > 0) this.celebrationFlash = Math.max(0, this.celebrationFlash - dt * 1.3);

    const lowHpPulse =
      !boss.invincible && this.bossHpRatio < 0.22
        ? 0.24 + Math.sin(performance.now() * 0.0028) * 0.05
        : 0;
    // Light over the whole picture swells and fades, it never switches on: about seven pictures up, many down
    const swell = (shown, want, rise) => (want > shown ? Math.min(want, shown + dt * rise) : want);
    this._vigDamage = swell(this._vigDamage || 0, clamp(Math.max(this.damageFlash * 0.7, lowHpPulse), 0, 0.7), 4.5);
    this.refs.vigDamage.style.opacity = this._vigDamage.toFixed(3);

    const heatRatio = clamp(Number(boss.heat ?? boss.overclock ?? 0) / Math.max(1, Number(boss.maxHeat ?? 100)), 0, 1);
    const throttled = Boolean(boss.thermalThrottled || boss.throttled || heatRatio >= 0.995);
    const overclockAura = throttled ? 0 : this.phase === 2 ? 0.3 + heatRatio * 0.28 : heatRatio >= 0.75 ? (heatRatio - 0.7) * 1.4 : 0;
    this.refs.vigOverclock.style.opacity = clamp(overclockAura, 0, 0.65).toFixed(3);
    this.refs.vigThrottle.style.opacity = throttled ? '0.68' : '0';
    this._vigFlash = swell(this._vigFlash || 0, clamp(this.celebrationFlash * 0.45, 0, 0.45), 3);
    this.refs.vigFlash.style.opacity = this._vigFlash.toFixed(3);
  }

  /* ==========================================================================
     INTERNAL RENDER HELPERS
     ========================================================================== */

  _renderGlyphs() {
    if (this.headless || !this.refs) return;
    const isPad = this.inputMode === 'gamepad';
    this.refs.inputBadge.textContent = isPad ? 'GAMEPAD' : 'KB+M';

    for (const groupKey of SLOT_GROUPS) {
      const els = this.slotEls[groupKey];
      const b = this.bindings[groupKey];
      if (!els || !b) continue;
      els.glyph.textContent = isPad ? b.gamepad : b.kbm;
      els.glyph.setAttribute('data-gp', b.gamepadStyle || '');
    }

    const moveG = isPad ? this.bindings.move.gamepad : this.bindings.move.kbm;
    const feintG = isPad ? this.bindings.feint.gamepad : this.bindings.feint.kbm;
    const lockG = isPad ? this.bindings.lockOn.gamepad : this.bindings.lockOn.kbm;
    const helpG = isPad ? this.bindings.help.gamepad : this.bindings.help.kbm;
    this.refs.dockFooter.innerHTML = `<span><b>${moveG}</b> Roll</span><span><b>${feintG}</b> Feint</span><span><b>${lockG}</b> Lock</span><span><b>${helpG}</b> Help</span><span><b>${isPad ? 'START' : 'P'}</b> Pause</span>`;
    this.refs.drawerHint.textContent = `[${helpG}] CLOSE`;
    this._updateOrganizerRail(0);
  }

  _renderSlotLabels() {
    if (this.headless || !this.slotEls) return;
    const moves = this.movesByPhase[this.phase] || DEFAULT_P1_MOVES;
    for (const groupKey of SLOT_GROUPS) {
      const els = this.slotEls[groupKey];
      const b = this.bindings[groupKey];
      if (!els || !b) continue;
      const tapMv = moves[b.tapSlot];
      const holdMv = moves[b.holdSlot];
      if (tapMv) {
        const coolBadge = tapMv.cools ? ' ❄' : '';
        els.tapName.textContent = `${tapMv.shortName}${coolBadge}`;
      }
      if (holdMv) {
        els.holdName.textContent = `Hold: ${holdMv.shortName}`;
      }
    }
  }

  _renderDrawer() {
    if (this.headless || !this.refs?.drawerGrid) return;
    const moves = this.movesByPhase[this.phase] || DEFAULT_P1_MOVES;
    const isPad = this.inputMode === 'gamepad';

    this.refs.drawerTitle.textContent =
      this.phase === 2 ? 'PHASE II · SILICON SERAPH ARSENAL (12)' : 'PHASE I · EXECUTIVE CHAIR ARSENAL (12)';

    const rows = [];
    for (const groupKey of SLOT_GROUPS) {
      const b = this.bindings[groupKey];
      const glyph = isPad ? b.gamepad : b.kbm;
      const tapMv = moves[b.tapSlot];
      const holdMv = moves[b.holdSlot];
      if (tapMv) rows.push([`${glyph} Tap`, tapMv]);
      if (holdMv) rows.push([`${glyph} Hold`, holdMv]);
    }

    this.refs.drawerGrid.innerHTML = rows
      .map(
        ([gesture, mv]) => `
        <div class="bh-drawer-row">
          <span class="bh-drawer-gesture">${gesture}</span>
          <span><span class="bh-drawer-name">${mv.shortName}</span><span class="bh-drawer-tip">${mv.tip}</span></span>
        </div>`
      )
      .join('');
  }

  _renderFlasks(current, max, drinking) {
    const key = `${current}/${max}/${drinking ? 1 : 0}`;
    if (this._cache.flasksKey === key) return;
    this._cache.flasksKey = key;

    let html = '';
    for (let i = 0; i < max; i++) {
      const isFull = i < current;
      const isDrinking = drinking && i === Math.max(0, current - 1);
      const cls = isDrinking ? 'bh-flask-pip drinking' : isFull ? 'bh-flask-pip' : 'bh-flask-pip empty';
      html += `<span class="${cls}">${FLASK_SVG}</span>`;
    }
    this.refs.empFlasks.innerHTML = html;
  }

  _resolveAttackName(idOrSlot, phase) {
    if (!idOrSlot) return '';
    const normSlot = normalizeSlotId(idOrSlot);
    const pool = this.movesByPhase[phase] || DEFAULT_P1_MOVES;
    if (normSlot && pool[normSlot]) return pool[normSlot].shortName || pool[normSlot].name;

    const key = sanitizeKey(idOrSlot);
    for (const mv of Object.values(pool)) {
      if (sanitizeKey(mv.id) === key || sanitizeKey(mv.slot) === key || sanitizeKey(mv.name) === key) {
        return mv.shortName || mv.name;
      }
    }
    const other = this.movesByPhase[phase === 2 ? 1 : 2] || DEFAULT_P2_MOVES;
    if (normSlot && other[normSlot]) return other[normSlot].shortName || other[normSlot].name;
    for (const mv of Object.values(other)) {
      if (sanitizeKey(mv.id) === key || sanitizeKey(mv.slot) === key) {
        return mv.shortName || mv.name;
      }
    }
    return String(idOrSlot)
      .replace(/^(?:p[12]|attack)[-_]\d*[-_]?/i, '')
      .replace(/[-_]/g, ' ')
      .toUpperCase();
  }

  _setText(refName, text) {
    const key = `txt_${refName}`;
    if (this._cache[key] === text) return;
    this._cache[key] = text;
    if (this.refs[refName]) this.refs[refName].textContent = text;
  }

  _getStageRect() {
    // Measuring forces the browser to lay out the page: twice a second is enough, not every picture
    const now = performance.now();
    if (this._stageRect && now - this._stageRectAt < 500) return this._stageRect;
    if (this.root) {
      const r = this.root.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        this._stageRect = r;
        this._stageRectAt = now;
        return r;
      }
    }
    return {
      left: 0,
      top: 0,
      width: typeof window !== 'undefined' ? window.innerWidth : 1920,
      height: typeof window !== 'undefined' ? window.innerHeight : 1080,
    };
  }

  destroy() {
    this.dispose();
  }

  dispose() {
    for (const unsub of this._eventUnsubscribers) {
      try { unsub(); } catch {}
    }
    this._eventUnsubscribers.length = 0;

    for (const unsub of this._passiveListeners) {
      try { unsub(); } catch {}
    }
    this._passiveListeners.length = 0;

    if (this.root) {
      if (typeof this.root.remove === 'function') this.root.remove();
      else if (this.root.parentNode && typeof this.root.parentNode.removeChild === 'function') {
        this.root.parentNode.removeChild(this.root);
      }
    }
    this.root = null;
  }
}

export function createBossHUD(options = {}) {
  return new BossHUD(options);
}

export default BossHUD;
