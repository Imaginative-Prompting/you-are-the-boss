// src/boss/skin-normals.js
// The penthouse is lit almost straight from above. On the egg-shaped head every normal below the eyes points down, so the
// lower face got a third of the light that the upright neck gets, and came out dark brown between a pale neck and pale
// hands. These normals keep the face's shape from left to right and flatten it from top to bottom, so face, neck and
// hands catch the same light, whichever way he turns. Costs nothing while drawing.

function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * @param {THREE.BufferGeometry} geo  head geometry with normals
 * @param {{ crown: number, hairline: number, down?: number, up?: number, tilt?: number }} o  heights (in the geometry's own
 *   units) between which the effect fades out toward the top of the head; how much of a downward / upward tilt stays; and a
 *   tilt added everywhere
 */
export function levelSkinNormals(geo, { hairline, crown, down = 0.08, up = 0.4, tilt = 0 }) {
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const keep = smooth(hairline, crown, pos.getY(i));
    let x = nor.getX(i);
    let y = nor.getY(i);
    let z = nor.getZ(i);
    // Straight under the chin and on top of the nose there is no sideways direction to fall back on: take the outward one
    const flat = Math.hypot(x, z);
    if (flat < 0.35) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const l = Math.hypot(px, pz) || 1;
      const k = (0.35 - flat) * (1 - keep);
      x += (px / l) * k;
      z += (pz / l) * k;
    }
    const scale = y < 0 ? down : up;
    y = y * (scale + (1 - scale) * keep) + tilt * (1 - keep);
    const len = Math.hypot(x, y, z) || 1;
    nor.setXYZ(i, x / len, y / len, z / len);
  }
  nor.needsUpdate = true;
  return geo;
}
