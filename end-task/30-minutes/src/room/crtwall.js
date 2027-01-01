// A wall of old monitors on a steel rack: 3 x 4 CRTs, all of them running something nobody closed.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kit, screens, crtFace, solid } from './furn.js';
export function crtWall(G, id, x, z, yaw, seed = 0) {
  const k = kit(), F = [], W = 3, Hn = 4, sx = .78, sy = .68; let n = seed;
  for (let r = 0; r < Hn; r++) for (let c = 0; c < W; c++) { const px = (c - (W - 1) / 2) * sx, py = .2 + r * sy, j = ((n * 37) % 11 - 5) * .012; k.box('beige', .7, .58, .14, px, py + .3, .16, { bev: .045, ry: j }); k.box('beige', .56, .48, .46, px, py + .3, -.1, { bev: .09, ry: j }); k.box('black', .575, .445, .03, px, py + .325, .225, { bev: .012, ry: j }); k.cyl('black', .014, .014, .02, px + .26, py + .055, .235, { rx: Math.PI / 2, s: 8 }); const f = crtFace((n * 7 + r) % 16, .53, .4); f.rotateY(j); f.translate(px, py + .325, .238); F.push(f); n++; }
  for (let r = 0; r <= Hn; r++) k.box('black', W * sx + .16, .035, .62, 0, .17 + r * sy, -.02, { bev: .008 }); for (const s of [-1, 1]) for (const d of [-.3, .26]) k.box('black', .05, Hn * sy + .3, .05, s * (W * sx / 2 + .06), (Hn * sy + .3) / 2, d, { bev: .01 });
  const g = k.done(); const m = new THREE.Mesh(mergeGeometries(F), screens()); m.name = 'screens'; g.add(m); g.name = id; g.position.set(x, 0, z); g.rotation.y = yaw; return g;
}
