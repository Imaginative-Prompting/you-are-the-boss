// Keycaps of a beige 90s keyboard, from one metre to three. Geometry + legends are made once and shared. (S23)
import * as THREE from 'three';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function outline(hw, hd, r, n, m) {           // rounded rectangle, corners n steps, straight edges m steps
  const p = [], c = [[1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI], [1, -1, Math.PI * 1.5]];
  for (let k = 0; k < 4; k++) {
    const [sx, sz, a0] = c[k], cx = sx * (hw - r), cz = sz * (hd - r);
    for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
    const [tx, tz, a1] = c[(k + 1) % 4], l = p[p.length - 1], q = [tx * (hw - r) + Math.cos(a1) * r, tz * (hd - r) + Math.sin(a1) * r];
    for (let i = 1; i < m; i++) p.push([l[0] + (q[0] - l[0]) * i / m, l[1] + (q[1] - l[1]) * i / m]);
  }
  return p;
}
// w × d footprint, h high. Groups: 0 sides, 1 top (uv 0..1, text upright seen from +z), 2 inside + stem
export function capGeometry(w, d, h, { q = 1, solid = false } = {}) {
  const n = q > .6 ? 6 : 2, m = q > .6 ? 7 : 2, r0 = Math.min(w, d) * .11, slope = Math.min(w, d) * .13, dish = h * .1;
  const thw = w / 2 - slope - r0 * .55, thd = d / 2 - slope - r0 * .55;
  const pos = [], nor = [], uv = [], col = [], idx = [], groups = [];
  const ring = (inset, y, top) => outline(Math.max(.002, w / 2 - inset), Math.max(.002, d / 2 - inset), clamp(r0 * (top ? 1.25 : 1) - inset * .12, .002, Math.min(w, d) / 2 - inset), n, m).map(([x, z]) => {
    const k = clamp((y / h - .8) / .2, 0, 1), X = clamp(x / thw, -1, 1);
    return [x, y - dish * k * (1 - X * X), z];
  });
  const strip = (prof, mat, tint) => {
    const rings = prof.map(p => ring(...p)), N = rings[0].length, base = pos.length / 3, start = idx.length;
    for (const R of rings) for (const p of R) { pos.push(...p); nor.push(0, 0, 0); uv.push(p[0] / (2 * thw) + .5, .5 - p[2] / (2 * thd)); col.push(...tint); }
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < N; j++) {
      const a = base + i * N + j, b = base + (i + 1) * N + j, a2 = base + i * N + (j + 1) % N, b2 = base + (i + 1) * N + (j + 1) % N;
      idx.push(a, b, a2, a2, b, b2);
    }
    groups.push([start, idx.length - start, mat]);
  };
  const e = slope, f = r0 * .55, side = [[0, 0], [h * .004, h * .03]];
  for (let i = 1; i <= (q > .6 ? 4 : 1); i++) side.push([e * .92 * i / (q > .6 ? 4 : 1), h * (.03 + .81 * i / (q > .6 ? 4 : 1))]);
  const F = q > .6 ? 5 : 2; for (let i = 1; i <= F; i++) { const a = i / F * Math.PI / 2; side.push([e * .92 + (f + e * .08) * (1 - Math.cos(a)), h * .84 + h * .16 * Math.sin(a)]); }
  if (!solid) strip([[w * .06, 0], [0, 0], ...side.slice(1)].map(p => p), 0, [1, 1, 1]); else strip(side, 0, [1, 1, 1]);
  const mn = Math.min(w, d) / 2 - (e + f), T = q > .6 ? 7 : 2, top = [];
  for (let i = 0; i <= T; i++) top.push([e + f + mn * .995 * i / T, h, true]);
  strip(top, 1, [1, 1, 1]);
  if (!solid) {
    strip([[Math.min(w, d) * .495, h * .7], [w * .16, h * .7], [w * .06, 0]], 2, [.42, .39, .3]);
    // the cross the switch grips: clicky blue
    const box = (bw, bh, bd, y) => { const g = new THREE.BoxGeometry(bw, bh, bd), b0 = pos.length / 3, s = idx.length; const P = g.attributes.position; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i) + y, P.getZ(i)); nor.push(0, 0, 0); uv.push(0, 0); col.push(.1, .42, 1); } for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + b0); groups.push([s, idx.length - s, 2]); g.dispose(); };
    box(w * .3, h * .62, d * .1, h * .36); box(w * .1, h * .62, d * .3, h * .36);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  let i = 0; while (i < groups.length) { let [s, c, mt] = groups[i++]; while (i < groups.length && groups[i][2] === mt) c += groups[i++][1]; g.addGroup(s, c, mt); }
  g.computeBoundingSphere(); return g;
}

const BEIGE = '#d9d0b6';
// legend = [[text, x, y, size(px of 512), align]]; ink + cap colour. Returns {map, glow}: glow = only the letters, for the telegraph
export function legendTextures(lines, { cap = BEIGE, ink = '#2a2620', w = 512, h = 512 } = {}) {
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const [c, x] = mk(), [c2, y] = mk();
  x.fillStyle = cap; x.fillRect(0, 0, w, h);
  const v = x.createRadialGradient(w * .5, h * .56, w * .1, w * .5, h * .5, w * .74); v.addColorStop(0, 'rgba(255,255,255,.13)'); v.addColorStop(.6, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,40,10,.28)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
  // twenty-five years of fingers: a polished patch, fine scratches
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${i % 3 ? '70,55,25' : '255,250,230'},${.015 + Math.random() * .035})`; const s = 1 + Math.random() * 3; x.fillRect(Math.random() * w, Math.random() * h, s * (1 + Math.random() * 14), s * .6); }
  y.fillStyle = '#000'; y.fillRect(0, 0, w, h);
  for (const [t, px, py, s, al = 'left', wt = 700] of lines) for (const k of [x, y]) { k.font = `${wt} ${s}px "Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif`; k.textAlign = al; k.textBaseline = 'alphabetic'; k.fillStyle = k === x ? ink : '#fff'; k.fillText(t, px, py); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const glow = new THREE.CanvasTexture(c2); glow.anisotropy = 8; return { map, glow };
}
let shared;
export function capMaterials() {
  return shared ||= {
    side: new THREE.MeshStandardMaterial({ color: 0xcfc5a8, roughness: .46, metalness: 0 }),
    inner: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, vertexColors: true }),
    red: new THREE.MeshStandardMaterial({ color: 0xb3150d, roughness: .36, emissive: 0xff2010, emissiveIntensity: .25 }),
  };
}
// one big key: mesh with materials [side, top, inner]; mesh.userData.top = its own top material (glow = emissiveIntensity)
export function makeKey(geo, lines, opt = {}) {
  const M = capMaterials(), t = legendTextures(lines, opt);
  const top = new THREE.MeshStandardMaterial({ map: t.map, roughness: .42, emissive: 0xffa030, emissiveMap: t.glow, emissiveIntensity: 0 });
  const m = new THREE.Mesh(geo, [opt.red ? M.red : M.side, top, M.inner]); m.castShadow = m.receiveShadow = true; m.userData.top = top; return m;
}
export const LETTERS = [...'QWERTYUIOPASDFGHJKLZXCVBNM', '?', '!', 'Esc', 'F1', 'Tab', 'Fn'];   // 8 × 4 atlas
export function letterAtlas() {
  const S = 128, c = document.createElement('canvas'); c.width = S * 8; c.height = S * 4; const x = c.getContext('2d');
  LETTERS.forEach((t, i) => {
    const X = i % 8 * S, Y = (i >> 3) * S, mod = t.length > 1;
    x.fillStyle = mod ? '#b3aa92' : BEIGE; x.fillRect(X, Y, S, S); x.fillStyle = '#2a2620'; x.font = `700 ${mod ? 44 : 74}px "Helvetica Neue", Helvetica, Arial, sans-serif`; x.textAlign = 'left'; x.fillText(t, X + 20, Y + (mod ? 62 : 82));
  });
  const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; return m;
}
