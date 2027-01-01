/**
 * src/arena/arena-layout.js
 * Pure-JS, zero-Three.js, zero-DOM spatial layout, triangular floor grid,
 * landmarks, anchors, physics bounds, and headless destructible prop simulation
 * for The Prism Penthouse.
 *
 * Safe to import in headless Node.js (src/sim/, notes/sim/balance-sim.mjs) AND browser.
 */

export const ARENA_CONSTANTS = Object.freeze({
  ARENA_RADIUS: 18.0,
  ARENA_WALL_RADIUS: 17.6,
  CLEAN_COMBAT_RADIUS: 16.8,
  PERIMETER_OUTER_RADIUS: 24.0,
  FLOOR_RADIUS: 24.5,
  GLASS_WALL_RADIUS: 24.0,
  CEILING_HEIGHT: 14.0,
  FLOOR_Y: 0.0,
  ABYSS_DEPTH: 3.8,

  // Equilateral triangular marble inlay lattice (shared by @66 floor & @47 Thermal Throttling Floor)
  FLOOR_TRI_SIDE: 3.0,
  FLOOR_TRI_HEIGHT: 3.0 * Math.sqrt(3) * 0.5, // ~2.598076211353316m
  FLOOR_TRI_ORIENTATION: 'point-north', // -Z pointing apexes

  // Y-layering (prevents Z-fighting across floor, decals, and telegraphs)
  Y_FLOOR: 0.0,
  Y_INLAY: 0.004,
  Y_SCARS_MIN: 0.009,
  Y_SCARS_MAX: 0.016,
  Y_TELEGRAPH: 0.03,
});

export const {
  ARENA_RADIUS,
  ARENA_WALL_RADIUS,
  CLEAN_COMBAT_RADIUS,
  PERIMETER_OUTER_RADIUS,
  FLOOR_RADIUS,
  GLASS_WALL_RADIUS,
  CEILING_HEIGHT,
  FLOOR_Y,
  FLOOR_TRI_SIDE,
  FLOOR_TRI_HEIGHT,
} = ARENA_CONSTANTS;

/**
 * Canonical landmarks & camera/gameplay anchors across the Prism Penthouse.
 * Forward convention: yaw = 0 faces +Z; yaw = PI faces -Z; yaw = +PI/2 faces +X.
 */
export const ARENA_ANCHORS = Object.freeze({
  center: { pos: [0, 0, 0], yaw: 0 },

  // Combat spawns (locked to notes/ARCHITECTURE.md)
  bossCombatSpawn: { pos: [0, 0, -6.0], yaw: 0, lookAt: [0, 1.4, 8.0] },
  empCombatSpawn: { pos: [0, 0, 8.0], yaw: Math.PI, lookAt: [0, 1.4, -6.0] },

  // North — Zone 01: Executive Desk, Leather Jacket Vault & Curved WorkLink Jumbotron
  execDeskCenter: { pos: [0, 0, -19.0], yaw: 0, lookAt: [0, 1.2, 0] },
  cinematicDeskChair: { pos: [0, 0, -20.1], yaw: 0, lookAt: [0, 1.4, 0] },
  jacketVaultCenter: { pos: [0, 2.2, -22.5], yaw: 0, lookAt: [0, 2.2, 0] },
  jumbotronCenter: { pos: [0, 8.8, -22.0], yaw: 0, lookAt: [0, 4.0, 0] },

  // East — Zone 02: Keynote Kitchen Island & Emerald GPU Oven
  kitchenIslandCenter: { pos: [19.0, 0, 0], yaw: -Math.PI * 0.5, lookAt: [0, 1.2, 0] },
  gpuOvenCore: { pos: [20.4, 1.2, 0], yaw: -Math.PI * 0.5, lookAt: [0, 1.2, 0] },

  // West — Zone 03: Glass Executive Elevator Atrium & Awards Wall
  elevatorInside: { pos: [-20.8, 0, 0], yaw: Math.PI * 0.5, lookAt: [0, 1.5, 0] },
  elevatorDoor: { pos: [-17.5, 0, 0], yaw: Math.PI * 0.5, lookAt: [0, 1.5, 0] },
  elevatorExit: { pos: [-14.2, 0, 0], yaw: Math.PI * 0.5, lookAt: [0, 1.4, -6.0] },

  // South — Zone 04: 30ft Cantilevered Boardroom Stage & Teleprompter
  boardroomTableCenter: { pos: [0, 0, 19.4], yaw: Math.PI, lookAt: [0, 1.2, 0] },
  teleprompterStand: { pos: [0, 1.6, 17.5], yaw: Math.PI, lookAt: [0, 1.5, -19.6] },

  // Overhead — Zone 05: Prism Skylight, Chandelier & Rack Gantry
  skylightCenter: { pos: [0, 14.0, 0], yaw: 0, lookAt: [0, 0, 0] },
  chandelierCenter: { pos: [0, 11.2, 0], yaw: 0, lookAt: [0, 0, 0] },

  // Default behind-boss gameplay camera reference (for @83 opening seamless handoff)
  defaultGameplayCamera: { pos: [0, 4.6, -13.8], lookAt: [0, 1.6, 3.0] },
});

/**
 * Zone angular & rectangular footprints (for validation and zero-overlap layout).
 */
export const ZONE_BOUNDS = Object.freeze({
  'zone-01-exec-desk': { sector: 'north', zMin: -23.6, zMax: -17.2, xMin: -9.5, xMax: 9.5, yMax: 5.5 },
  'zone-02-kitchen-oven': { sector: 'east', xMin: 17.2, xMax: 23.4, zMin: -8.0, zMax: 8.0, yMax: 4.8 },
  'zone-03-elevator-atrium': { sector: 'west', xMin: -24.5, xMax: -17.5, zMin: -8.0, zMax: 8.0, yMax: 7.5 },
  'zone-04-boardroom-stage': { sector: 'south', zMin: 17.2, zMax: 23.4, xMin: -9.5, xMax: 9.5, yMax: 4.8 },
  'zone-05-ceiling-gantry': { sector: 'ceiling', yMin: 8.8, yMax: 18.5, rMax: 24.5 },
  'zone-06-skyline-vista': { sector: 'exterior', rMin: 27.0, rMax: 450.0 },
  'zone-07-destruction-state': { sector: 'diagonals', rMin: 19.6, rMax: 23.6 },
});

// ---------------------------------------------------------------------------
// EQUILATERAL TRIANGULAR FLOOR LATTICE (Shared by @66 Floor & @47 Thermal Floor)
// ---------------------------------------------------------------------------

/**
 * Computes vertices and centroid of triangle (col, row) on the Prism Penthouse lattice.
 * Orientation: point-North (-Z) for up-triangles (up=true), point-South (+Z) for down-triangles.
 * Vertex (0, 0) is a shared lattice vertex at world origin (0, 0, 0).
 *
 * Grid mapping:
 *   Row r spans z in [r * H, (r + 1) * H]
 *   Half-step xStep = S / 2 = 1.5m
 *   Parity: (col + row) % 2 === 0 -> apex points North (-Z, z = r * H), base at (r + 1) * H
 *           (col + row) % 2 !== 0 -> apex points South (+Z, z = (r + 1) * H), base at r * H
 */
export function getTriangleCell(col, row, side = FLOOR_TRI_SIDE) {
  const h = side * Math.sqrt(3) * 0.5;
  const half = side * 0.5;
  const parity = ((col + row) % 2 + 2) % 2;
  const pointsNorth = parity === 0;
  const cxBase = col * half;
  const zNorth = row * h;
  const zSouth = (row + 1) * h;

  let v0, v1, v2;
  if (pointsNorth) {
    // Counter-clockwise when viewed from +Y (upward normal in Three.js XZ)
    v0 = [cxBase, zNorth];
    v1 = [cxBase - half, zSouth];
    v2 = [cxBase + half, zSouth];
  } else {
    v0 = [cxBase, zSouth];
    v1 = [cxBase + half, zNorth];
    v2 = [cxBase - half, zNorth];
  }

  const cx = (v0[0] + v1[0] + v2[0]) / 3;
  const cz = (v0[1] + v1[1] + v2[1]) / 3;
  const dist = Math.hypot(cx, cz);

  return {
    id: `${col},${row}`,
    col,
    row,
    pointsNorth,
    cx,
    cz,
    dist,
    ring: Math.floor(dist / (side * 0.85)),
    vertices: [v0, v1, v2],
  };
}

let _cachedFloorTriangles = null;
let _cachedTriRadius = -1;

/**
 * Returns all equilateral floor triangles whose centroids lie within maxRadius.
 * Deterministic ordering (sorted by ring, then angle) for instanced rendering & P2 patterns.
 */
export function getFloorTriangles(maxRadius = ARENA_RADIUS) {
  if (_cachedFloorTriangles && _cachedTriRadius === maxRadius) {
    return _cachedFloorTriangles;
  }
  const s = FLOOR_TRI_SIDE;
  const h = FLOOR_TRI_HEIGHT;
  const maxRow = Math.ceil(maxRadius / h) + 1;
  const maxCol = Math.ceil(maxRadius / (s * 0.5)) + 2;
  const cells = [];

  for (let row = -maxRow; row <= maxRow; row++) {
    for (let col = -maxCol; col <= maxCol; col++) {
      const cell = getTriangleCell(col, row, s);
      if (cell.dist <= maxRadius) {
        cells.push(cell);
      }
    }
  }

  cells.sort((a, b) => a.dist - b.dist || Math.atan2(a.cz, a.cx) - Math.atan2(b.cz, b.cx));
  _cachedFloorTriangles = cells;
  _cachedTriRadius = maxRadius;
  return cells;
}

/**
 * Maps a world (x, z) point to its containing triangular floor cell (col, row).
 */
export function worldToTriangleCell(x, z, side = FLOOR_TRI_SIDE) {
  const h = side * Math.sqrt(3) * 0.5;
  const half = side * 0.5;
  const row = Math.floor(z / h);
  const localZ = (z - row * h) / h; // 0 (north edge) -> 1 (south edge)
  const roughCol = Math.floor(x / half);
  // Check roughCol and roughCol + 1 using point-in-triangle / barycentric check
  const candidates = [roughCol, roughCol + 1, roughCol - 1];
  for (let i = 0; i < candidates.length; i++) {
    const col = candidates[i];
    const cell = getTriangleCell(col, row, side);
    if (pointInTriangle2D(x, z, cell.vertices[0], cell.vertices[1], cell.vertices[2])) {
      return cell;
    }
  }
  // Fallback nearest by localZ slope
  const fallbackCol = Math.round(x / half);
  return getTriangleCell(fallbackCol, row, side);
}

function pointInTriangle2D(px, pz, a, b, c) {
  const d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (pz - b[1]);
  const d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (pz - c[1]);
  const d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (pz - a[1]);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

// ---------------------------------------------------------------------------
// PHYSICS BOUNDS & WALL CLAMPING (Pure Sim)
// ---------------------------------------------------------------------------

/**
 * Clamps an entity (boss, employee, projectile) inside the clean combat circle.
 * Returns { x, z, hitWall, nx, nz, penetration }.
 */
export function clampToArena(x, z, entityRadius = 0.6, wallRadius = ARENA_WALL_RADIUS) {
  const maxR = Math.max(0.5, wallRadius - entityRadius);
  const distSq = x * x + z * z;
  if (distSq <= maxR * maxR) {
    return { x, z, hitWall: false, nx: 0, nz: 0, penetration: 0 };
  }
  const dist = Math.sqrt(distSq) || 1e-6;
  const nx = -x / dist; // inward normal
  const nz = -z / dist;
  return {
    x: (x / dist) * maxR,
    z: (z / dist) * maxR,
    hitWall: true,
    nx,
    nz,
    penetration: dist - maxR,
  };
}

export function isInsideCombatArena(x, z, margin = 0) {
  const r = ARENA_WALL_RADIUS - margin;
  return x * x + z * z <= r * r;
}

// ---------------------------------------------------------------------------
// PURE-SIM DESTRUCTIBLE PROPS & INTERACTIVE ENVIRONMENTAL HAZARDS
// ---------------------------------------------------------------------------

/**
 * Canonical destructible prop definitions around the penthouse perimeter.
 * Headless sim & 3D zones share these exact IDs and positions so wreck telemetry,
 * Hank's Building Ops secret trigger, and the East GPU Oven thermal explosion
 * behave identically in Node balance sims and the browser!
 */
export const INITIAL_DESTRUCTIBLES = Object.freeze([
  // Zone 01 (North): Executive Desk & Leather Jacket Vault
  { id: 'north-exec-desk', zoneId: 'zone-01-exec-desk', x: 0, z: -18.5, radius: 2.8, maxHp: 180, kind: 'desk', blocksMovement: false },
  { id: 'north-ticker-monitors', zoneId: 'zone-01-exec-desk', x: 0, z: -18.9, radius: 2.2, maxHp: 90, kind: 'glass', blocksMovement: false },
  { id: 'north-jacket-vault-left', zoneId: 'zone-01-exec-desk', x: -5.2, z: -20.2, radius: 2.0, maxHp: 80, kind: 'glass', blocksMovement: false },
  { id: 'north-jacket-vault-center', zoneId: 'zone-01-exec-desk', x: 0, z: -21.2, radius: 2.2, maxHp: 80, kind: 'glass', blocksMovement: false },
  { id: 'north-jacket-vault-right', zoneId: 'zone-01-exec-desk', x: 5.2, z: -20.2, radius: 2.0, maxHp: 80, kind: 'glass', blocksMovement: false },

  // Zone 02 (East): Keynote Kitchen Island & Interactive GPU Oven!
  { id: 'east-kitchen-island', zoneId: 'zone-02-kitchen-oven', x: 18.2, z: 0, radius: 2.4, maxHp: 140, kind: 'marble', blocksMovement: false },
  {
    id: 'east-gpu-oven',
    zoneId: 'zone-02-kitchen-oven',
    x: 19.6,
    z: 0,
    radius: 2.4,
    maxHp: 110,
    kind: 'oven',
    blocksMovement: false,
    hazardOnDestroy: {
      kind: 'thermal_burst',
      x: 17.4,
      z: 0,
      radius: 5.8,
      damageToEmployee: 78,
      damageToBoss: 55,
      poiseDamage: 45,
      knockback: 11.0,
      label: 'GPU OVEN THERMAL DETONATION',
    },
  },
  { id: 'east-espresso-station', zoneId: 'zone-02-kitchen-oven', x: 18.4, z: -4.2, radius: 1.5, maxHp: 60, kind: 'glass', blocksMovement: false },
  { id: 'east-spatula-rack', zoneId: 'zone-02-kitchen-oven', x: 18.4, z: 4.2, radius: 1.5, maxHp: 60, kind: 'metal', blocksMovement: false },

  // Zone 03 (West): Glass Elevator Atrium & Awards Wall
  {
    id: 'west-awards-pedestals',
    zoneId: 'zone-03-elevator-atrium',
    x: -18.4,
    z: -4.6,
    radius: 2.1,
    maxHp: 85,
    kind: 'glass',
    blocksMovement: false,
    hazardOnDestroy: {
      kind: 'market_correction',
      x: -16.2,
      z: -3.5,
      radius: 5.2,
      damageToEmployee: 42,
      damageToBoss: 0,
      poiseDamage: 35,
      knockback: 7.5,
      label: 'WAFER TROPHY REFRACTION BURST',
    },
  },
  { id: 'west-hockey-charts', zoneId: 'zone-03-elevator-atrium', x: -18.4, z: 4.6, radius: 2.1, maxHp: 85, kind: 'glass', blocksMovement: false },

  // Zone 04 (South): 30ft Cantilevered Boardroom Stage & Chairs
  {
    id: 'south-boardroom-table',
    zoneId: 'zone-04-boardroom-stage',
    x: 0,
    z: 18.8,
    radius: 3.6,
    maxHp: 200,
    kind: 'table',
    blocksMovement: false,
    hazardOnDestroy: {
      kind: 'boardroom_chair_barrage',
      x: 0,
      z: 16.4,
      radius: 5.5,
      damageToEmployee: 52,
      damageToBoss: 20,
      poiseDamage: 32,
      knockback: 9.5,
      label: 'EXECUTIVE CHAIR SHRAPNEL WAVE',
    },
  },
  { id: 'south-teleprompter', zoneId: 'zone-04-boardroom-stage', x: 0, z: 17.5, radius: 1.4, maxHp: 55, kind: 'glass', blocksMovement: false },
  { id: 'south-chairs-west', zoneId: 'zone-04-boardroom-stage', x: -4.2, z: 17.4, radius: 1.8, maxHp: 45, kind: 'chair', blocksMovement: false },
  { id: 'south-chairs-east', zoneId: 'zone-04-boardroom-stage', x: 4.2, z: 17.4, radius: 1.8, maxHp: 45, kind: 'chair', blocksMovement: false },

  // Zone 07 (Diagonal Alcoves): Outer Glass Balustrades & Easter-Egg Displays
  { id: 'diag-ne-qa-boxes', zoneId: 'zone-07-destruction-state', x: 13.8, z: -13.8, radius: 1.8, maxHp: 50, kind: 'cardboard', blocksMovement: false },
  { id: 'diag-nw-compliance-archive', zoneId: 'zone-07-destruction-state', x: -13.8, z: -13.8, radius: 1.8, maxHp: 75, kind: 'glass', blocksMovement: false },
  { id: 'diag-se-ops-alcove', zoneId: 'zone-07-destruction-state', x: 13.8, z: 13.8, radius: 1.8, maxHp: 65, kind: 'metal', blocksMovement: false },
  { id: 'diag-sw-org-trophy', zoneId: 'zone-07-destruction-state', x: -13.8, z: 13.8, radius: 1.8, maxHp: 75, kind: 'glass', blocksMovement: false },
]);

/**
 * Creates a pure-sim arena destruction state object for headless & browser simulation.
 */
export function createArenaSimState(runNumber = 1) {
  return {
    runNumber,
    phase: 1,
    defeatedCount: 0,
    totalProps: INITIAL_DESTRUCTIBLES.length,
    propsDestroyed: 0,
    glassBroken: 0,
    scarsCount: 0,
    destructionRatio: 0,
    ovenDetonated: false,
    allJacketsShattered: false,
    props: INITIAL_DESTRUCTIBLES.map((p) => ({
      ...p,
      hp: p.maxHp,
      destroyed: false,
    })),
  };
}

/**
 * Applies area impact damage to perimeter destructibles in pure sim.
 * Returns { damaged: [...], destroyed: [...], triggeredHazards: [...] }.
 */
export function damageDestructiblesInRadius(arenaSim, x, z, radius, damage, power = 1.0) {
  const damaged = [];
  const destroyed = [];
  const triggeredHazards = [];
  if (!arenaSim || !arenaSim.props || damage <= 0) {
    return { damaged, destroyed, triggeredHazards };
  }

  for (let i = 0; i < arenaSim.props.length; i++) {
    const p = arenaSim.props[i];
    if (p.destroyed) continue;
    const dx = p.x - x;
    const dz = p.z - z;
    const reach = radius + p.radius;
    if (dx * dx + dz * dz <= reach * reach) {
      p.hp = Math.max(0, p.hp - damage * power);
      damaged.push(p);
      if (p.hp <= 0) {
        p.destroyed = true;
        arenaSim.propsDestroyed++;
        if (p.kind === 'glass') arenaSim.glassBroken++;
        if (p.id === 'east-gpu-oven') arenaSim.ovenDetonated = true;
        destroyed.push(p);
        if (p.hazardOnDestroy) {
          triggeredHazards.push({ ...p.hazardOnDestroy, sourcePropId: p.id });
        }
      }
    }
  }

  // Secret North Vault trigger: all 3 jacket vault bays shattered -> Prototype Jacket #13!
  if (!arenaSim.allJacketsShattered) {
    const vL = arenaSim.props.find((p) => p.id === 'north-jacket-vault-left');
    const vC = arenaSim.props.find((p) => p.id === 'north-jacket-vault-center');
    const vR = arenaSim.props.find((p) => p.id === 'north-jacket-vault-right');
    if (vL?.destroyed && vC?.destroyed && vR?.destroyed) {
      arenaSim.allJacketsShattered = true;
      triggeredHazards.push({
        kind: 'secret_jacket_13',
        x: 0,
        z: -17.5,
        radius: 6.0,
        damageToEmployee: 0,
        damageToBoss: 0,
        overclockGain: 35,
        heatReset: true,
        label: 'PROTOTYPE JACKET #13 UNLOCKED',
        sourcePropId: 'north-jacket-vault-center',
      });
    }
  }

  arenaSim.destructionRatio = arenaSim.totalProps > 0
    ? Math.min(1, arenaSim.propsDestroyed / arenaSim.totalProps)
    : 0;

  return { damaged, destroyed, triggeredHazards };
}

export function getArenaDestructionStats(arenaSim) {
  if (!arenaSim) {
    return { destructionRatio: 0, propsDestroyed: 0, totalProps: INITIAL_DESTRUCTIBLES.length, glassBroken: 0, scarsCount: 0 };
  }
  return {
    destructionRatio: arenaSim.destructionRatio,
    propsDestroyed: arenaSim.propsDestroyed,
    totalProps: arenaSim.totalProps,
    glassBroken: arenaSim.glassBroken,
    scarsCount: arenaSim.scarsCount,
    ovenDetonated: arenaSim.ovenDetonated,
  };
}

export default {
  ARENA_CONSTANTS,
  ARENA_RADIUS,
  ARENA_WALL_RADIUS,
  CLEAN_COMBAT_RADIUS,
  PERIMETER_OUTER_RADIUS,
  FLOOR_RADIUS,
  GLASS_WALL_RADIUS,
  CEILING_HEIGHT,
  FLOOR_Y,
  FLOOR_TRI_SIDE,
  FLOOR_TRI_HEIGHT,
  ARENA_ANCHORS,
  ZONE_BOUNDS,
  INITIAL_DESTRUCTIBLES,
  getTriangleCell,
  getFloorTriangles,
  worldToTriangleCell,
  clampToArena,
  isInsideCombatArena,
  createArenaSimState,
  damageDestructiblesInRadius,
  getArenaDestructionStats,
};
