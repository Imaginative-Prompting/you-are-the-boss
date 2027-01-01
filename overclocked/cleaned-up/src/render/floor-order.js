/**
 * ONE ORDER FOR EVERYTHING THAT LIES ON THE FLOOR.
 *
 * The floor is y = 0 and never rises. Whatever lies flat on it (warning areas, rims, scorch marks, puddles, rings that run
 * outward) is drawn first, from the bottom up, in the order below, and only then everything that stands or flies.
 * Two marks on top of each other used to be sorted by their distance to the camera or by who wrote depth first, so they
 * changed places from one picture to the next. Now the order never depends on the camera, and no mark hides another one.
 *
 *   floorMark(mesh, FLOOR.RIM)      says what kind of mark a mesh is. Untagged ones are recognized by themselves:
 *                                   anything see-through that lies flat within 13 cm above the floor.
 *   mesh.position.y = floorY(FLOOR.RIM)      the height that belongs to the kind
 */
import * as THREE from 'three';

export const FLOOR = Object.freeze({
  BASE: 0, //   what belongs to the floor itself: inlaid lines, reflection
  SHADOW: 1, // soft contact shadows
  SCORCH: 2, // burn marks, cracks, tracks, puddles, dust: what stays lying there
  GLOW: 3, //   light that an attack throws on the floor
  FILL: 4, //   the area of a warning
  RIM: 5, //    its edge, arrows, ticks, crosshairs, text
  WAVE: 6, //   rings and waves that run outward
});

const HEIGHT = [0.01, 0.015, 0.022, 0.03, 0.038, 0.046, 0.054];
/** Height above the floor that belongs to a kind of mark. */
export const floorY = (kind) => HEIGHT[kind] ?? HEIGHT[FLOOR.FILL];

const FIRST = -70; // below every renderOrder in use
const STEP = 10;
const REACH = 0.13; // a flat thing higher than this floats and isn't a mark any more

/** Nothing on the floor writes depth, and all of it has the same small push towards the camera. */
function settle(material) {
  if (Array.isArray(material)) return void material.forEach(settle);
  if (!material || material._onFloor) return;
  material._onFloor = true;
  if (!material.transparent) return; // solid plates keep their depth
  material.depthWrite = false;
  material.polygonOffset = true;
  material.polygonOffsetFactor = -1;
  material.polygonOffsetUnits = -1;
}

/** Tag a mesh (or everything in a group) as a mark of this kind. Returns it. */
export function floorMark(object, kind = FLOOR.FILL) {
  object?.traverse?.((o) => {
    if (!o.material) return;
    o._floorKind = kind;
    o._floorOwn = undefined;
    o.renderOrder = FIRST + kind * STEP;
    settle(o.material);
  });
  return object;
}

/** Local axis (0 x, 1 y, 2 z) in which a geometry has no thickness, or -1. */
function thinAxis(g) {
  if (g._thin !== undefined) return g._thin;
  if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox;
  const s = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z];
  const big = Math.max(s[0], s[1], s[2]);
  let axis = 0;
  if (s[1] < s[axis]) axis = 1;
  if (s[2] < s[axis]) axis = 2;
  g._thinAt = [(b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (b.max.z + b.min.z) / 2];
  return (g._thin = big > 0 && s[axis] <= Math.min(0.03, big * 0.02) ? axis : -1);
}

/** An untagged mark: what covers lies below what glows, so nothing ever hides a warning. The rest goes by its old renderOrder. */
function guess(material, order) {
  const m = Array.isArray(material) ? material[0] : material;
  if (m.blending === THREE.NormalBlending) return order === 1 ? FLOOR.SHADOW : FLOOR.SCORCH;
  if (order === 0) return FLOOR.FILL;
  return order <= 2 ? FLOOR.BASE : order <= 4 ? FLOOR.GLOW : FLOOR.RIM;
}

/** Height in meters if this object lies flat on the floor right now, otherwise NaN. */
export function lyingAt(o, g = o.geometry) {
  if (!o.isMesh || !g || !g.attributes?.position) return NaN;
  const axis = thinAxis(g);
  if (axis < 0) return NaN;
  const w = o.matrixWorld.elements;
  const c = g._thinAt;
  let ax = w[1 + axis * 4];
  let len = Math.hypot(w[axis * 4], ax, w[2 + axis * 4]);
  let y = w[13] + w[1] * c[0] + w[5] * c[1] + w[9] * c[2];
  if (o.isInstancedMesh) {
    const m = o.instanceMatrix.array; // the first one that is there speaks for all of them (empty places have no size or lie far below)
    const end = o.count * 16;
    const gone = (i) => m[i + 13] < -1 || Math.abs(m[i + axis * 4]) + Math.abs(m[i + axis * 4 + 1]) + Math.abs(m[i + axis * 4 + 2]) < 1e-4;
    let i = o._floorLive || 0;
    if (i >= end || gone(i)) for (i = 0; i < end && gone(i); ) i += 16;
    o._floorEmpty = i >= end;
    if (o._floorEmpty) return NaN;
    o._floorLive = i;
    const vx = m[i + axis * 4], vy = m[i + axis * 4 + 1], vz = m[i + axis * 4 + 2];
    ax = w[1] * vx + w[5] * vy + w[9] * vz;
    len = Math.hypot(w[0] * vx + w[4] * vy + w[8] * vz, ax, w[2] * vx + w[6] * vy + w[10] * vz);
    y = w[13] + w[1] * m[i + 12] + w[5] * m[i + 13] + w[9] * m[i + 14];
  }
  if (!(len > 1e-6) || Math.abs(ax) < len * 0.985) return NaN;
  return y > -0.05 && y < REACH ? y : NaN;
}

/** The order of see-through things, for WebGLRenderer.setTransparentSort: floor first and always the same, the rest from far to near. */
export function floorFirst(webgl) {
  const now = webgl.info.render;
  const rank = (it) => {
    const o = it.object;
    if (o._floorAt === now.frame) return o._floorRank;
    o._floorAt = now.frame;
    if (o.isInstancedMesh) {
      // A pool stays what it is: once on the floor, always on the floor; otherwise it's looked at again every eighth time
      if (o._floorOwn !== undefined) return (o._floorRank = o._floorOwn);
      if (o._floorSkip > 0 && o._floorKind === undefined) {
        o._floorSkip--;
        return (o._floorRank = 1e6 + it.renderOrder);
      }
    }
    const y = o._floorKind === undefined ? lyingAt(o, it.geometry) : o._floorOwn === undefined ? o.matrixWorld.elements[13] : 0;
    if (y !== y) {
      o._floorSkip = o._floorEmpty ? 0 : 7; // an empty pool is looked at every time, so that its first piece is right at once
      return (o._floorRank = 1e6 + it.renderOrder); // stands or flies
    }
    // A mark gets its place once and keeps it, also when its pieces move
    if (o._floorOwn === undefined) {
      settle(it.material);
      o._floorOwn = (o._floorKind ?? guess(it.material, it.renderOrder)) * 1000 + Math.round(Math.max(0, Math.min(y, REACH)) * 1000);
    }
    return (o._floorRank = o._floorOwn);
  };
  return (a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
    if (ra !== rb) return ra - rb;
    if (ra >= 1e5 && a.z !== b.z) return b.z - a.z;
    return a.id - b.id;
  };
}
