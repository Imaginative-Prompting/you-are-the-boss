// src/boss/model-p1.js
// Phase 1 Boss 3D Procedural Model — Jett Mercer (Founder & CEO, Verdant Silicon)
// Native ES Module (.js). 1 unit = 1m, Y-up, facing +Z locally.
// Local origin (0, 0, 0) = seated hip/seat cushion contact surface (aligns with @21 chair seatMount at Y=0, floor at Y=-0.52m).
// V2: Normalized dark PBR albedos (true black biker leather even without CanvasTexture), shortened authoritative neck,
// sleek tailored café-racer silhouette, refined executive face + fuller swept silver-white hair, <=34 draw calls!

import * as DefaultTHREE from 'three';
import { levelSkinNormals } from './skin-normals.js';

export const P1_METRICS = Object.freeze({
  SEAT_HEIGHT: 0.52,
  SEATED_CROWN_Y: 1.19,
  TOTAL_SEATED_HEIGHT: 1.71,
  SHOULDER_WIDTH: 0.54,
  PELVIS_Y: 0.088,
});

// ---------------------------------------------------------------------------
// Deterministic PRNG & Math Helpers (pure, zero external dependencies)
// ---------------------------------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function gaussian(dx, dy, dz, sx, sy, sz) {
  const nx = dx / sx;
  const ny = dy / sy;
  const nz = dz / sz;
  return Math.exp(-0.5 * (nx * nx + ny * ny + nz * nz));
}

function mergeGeometries(THREE, geometries) {
  const valid = geometries.filter(Boolean);
  if (valid.length === 0) return new THREE.BufferGeometry();

  let totalVerts = 0;
  const prepared = valid.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    totalVerts += g.attributes.position.count;
    return g;
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let vOffset = 0;
  for (const g of prepared) {
    positions.set(g.attributes.position.array, vOffset * 3);
    normals.set(g.attributes.normal.array, vOffset * 3);
    uvs.set(g.attributes.uv.array, vOffset * 2);
    vOffset += g.attributes.position.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.computeBoundingSphere();
  merged.computeBoundingBox();
  return merged;
}

// ---------------------------------------------------------------------------
// Procedural Canvas PBR Texture Generators
// NOTE: Albedo detail maps are normalized around ~0.85..1.0 so material.color
// carries the TRUE dark obsidian / warm skin / silver hair hue everywhere!
// ---------------------------------------------------------------------------
function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function heightToNormalCanvas(heights, size, strength) {
  const canvas = makeCanvas(size, size);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) & (size - 1);
    const yp = (y + 1) & (size - 1);
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) & (size - 1);
      const xp = (x + 1) & (size - 1);

      const tl = heights[ym * size + xm];
      const t = heights[ym * size + x];
      const tr = heights[ym * size + xp];
      const l = heights[y * size + xm];
      const r = heights[y * size + xp];
      const bl = heights[yp * size + xm];
      const b = heights[yp * size + x];
      const br = heights[yp * size + xp];

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// Tileable café-racer pebbled leather + diamond-quilted moto stitch PBR maps
function buildLeatherTextureSet(THREE, { quilted = false, seed = 101 } = {}) {
  const size = 512;
  const canvasAlbedo = makeCanvas(size, size);
  if (!canvasAlbedo) {
    return { map: null, normalMap: null, roughnessMap: null, emissiveMap: null };
  }

  const rand = mulberry32(seed);
  const cells = 24;
  const cellPtsX = new Float32Array(cells * cells);
  const cellPtsY = new Float32Array(cells * cells);
  for (let i = 0; i < cells * cells; i++) {
    cellPtsX[i] = rand();
    cellPtsY[i] = rand();
  }

  const fineCells = 48;
  const fineX = new Float32Array(fineCells * fineCells);
  const fineY = new Float32Array(fineCells * fineCells);
  for (let i = 0; i < fineCells * fineCells; i++) {
    fineX[i] = rand();
    fineY[i] = rand();
  }

  const heights = new Float32Array(size * size);
  const canvasRough = makeCanvas(size, size);
  const canvasEmissive = makeCanvas(size, size);

  const ctxA = canvasAlbedo.getContext('2d');
  const ctxR = canvasRough.getContext('2d');
  const ctxE = canvasEmissive.getContext('2d');

  const imgA = ctxA.createImageData(size, size);
  const imgR = ctxR.createImageData(size, size);
  const imgE = ctxE.createImageData(size, size);

  const dA = imgA.data;
  const dR = imgR.data;
  const dE = imgE.data;

  const diamonds = 6;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;

      const gx = u * cells;
      const gy = v * cells;
      const ix = Math.floor(gx);
      const iy = Math.floor(gy);
      let d1 = 99;
      let d2 = 99;
      for (let oy = -1; oy <= 1; oy++) {
        const ny = (iy + oy + cells) % cells;
        for (let ox = -1; ox <= 1; ox++) {
          const nx = (ix + ox + cells) % cells;
          const ci = ny * cells + nx;
          const dx = ix + ox + cellPtsX[ci] - gx;
          const dy = iy + oy + cellPtsY[ci] - gy;
          const dist = dx * dx + dy * dy;
          if (dist < d1) {
            d2 = d1;
            d1 = dist;
          } else if (dist < d2) {
            d2 = dist;
          }
        }
      }
      const pebble = smoothstep(0.0, 0.24, Math.sqrt(d2) - Math.sqrt(d1));

      const fgx = u * fineCells;
      const fgy = v * fineCells;
      const fix = Math.floor(fgx);
      const fiy = Math.floor(fgy);
      const fci = (fiy % fineCells) * fineCells + (fix % fineCells);
      const fdx = fix + fineX[fci] - fgx;
      const fdy = fiy + fineY[fci] - fgy;
      const micro = 1.0 - clamp(Math.sqrt(fdx * fdx + fdy * fdy) * 1.4, 0, 1);

      let h = 0.42 + pebble * 0.16 + micro * 0.06;
      // Normalized detail multiplier (multiplied by dark charcoal material.color!)
      let lum = 188 + pebble * 48 + micro * 16;
      let rough = 0.28 - pebble * 0.06 + (1 - micro) * 0.05;
      let er = 0;
      let eg = 0;
      let eb = 0;

      if (quilted) {
        const du = (u + v) * diamonds;
        const dv = (u - v + 4.0) * diamonds;
        const fu = du - Math.floor(du);
        const fv = dv - Math.floor(dv);
        const edgeU = Math.min(fu, 1.0 - fu);
        const edgeV = Math.min(fv, 1.0 - fv);
        const minEdge = Math.min(edgeU, edgeV);

        const puffU = Math.sin(fu * Math.PI);
        const puffV = Math.sin(fv * Math.PI);
        const pillow = Math.pow(puffU * puffV, 0.46);
        const groove = smoothstep(0.0, 0.068, minEdge);
        const alongSeam = edgeU < edgeV ? fv : fu;
        const stitchDash = Math.sin(alongSeam * Math.PI * 16.0);
        const isStitch = minEdge < 0.024 && stitchDash > 0.15;

        h = 0.10 + pillow * 0.64 * groove + pebble * 0.11 * groove + (isStitch ? 0.14 : 0.0);
        rough = 0.22 + (1.0 - pillow) * 0.14 + (1.0 - groove) * 0.40;
        lum = 110 + 135 * pillow * groove + (isStitch ? 45 : 0);

        if (minEdge < 0.050) {
          const traceGlow = 1.0 - minEdge / 0.050;
          const pulseNode = edgeU < 0.052 && edgeV < 0.052 ? 1.45 : 0.85;
          const intensity = clamp(traceGlow * pulseNode, 0, 1);
          er = Math.round(76 * intensity);
          eg = Math.round(255 * intensity);
          eb = Math.round(48 * intensity);
        }
      } else {
        const seamDist = Math.abs(((u * 4.0) % 1.0) - 0.5);
        if (seamDist < 0.014) {
          const g = seamDist / 0.014;
          h -= (1 - g) * 0.22;
          rough += (1 - g) * 0.26;
          lum *= 0.65 + 0.35 * g;
          const glow = 1.0 - g;
          er = Math.round(52 * glow);
          eg = Math.round(235 * glow);
          eb = Math.round(85 * glow);
        }
      }

      const idx = y * size + x;
      heights[idx] = h;

      const p = idx * 4;
      const lv = clamp(Math.round(lum), 0, 255);
      dA[p] = lv;
      dA[p + 1] = lv;
      dA[p + 2] = clamp(Math.round(lv * 1.03), 0, 255);
      dA[p + 3] = 255;

      const rv = clamp(Math.round(rough * 255), 0, 255);
      dR[p] = rv;
      dR[p + 1] = rv;
      dR[p + 2] = rv;
      dR[p + 3] = 255;

      dE[p] = er;
      dE[p + 1] = eg;
      dE[p + 2] = eb;
      dE[p + 3] = 255;
    }
  }

  ctxA.putImageData(imgA, 0, 0);
  ctxR.putImageData(imgR, 0, 0);
  ctxE.putImageData(imgE, 0, 0);

  const canvasNormal = heightToNormalCanvas(heights, size, quilted ? 3.4 : 1.8);

  const map = new THREE.CanvasTexture(canvasAlbedo);
  const normalMap = new THREE.CanvasTexture(canvasNormal);
  const roughnessMap = new THREE.CanvasTexture(canvasRough);
  const emissiveMap = new THREE.CanvasTexture(canvasEmissive);

  map.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  for (const tex of [map, normalMap, roughnessMap, emissiveMap]) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
  }

  return { map, normalMap, roughnessMap, emissiveMap };
}

function buildSkinTextureSet(THREE) {
  const size = 512;
  const canvasA = makeCanvas(size, size);
  if (!canvasA) return { map: null, normalMap: null, roughnessMap: null };

  const canvasR = makeCanvas(size, size);
  const ctxA = canvasA.getContext('2d');
  const ctxR = canvasR.getContext('2d');

  // Normalized soft studio modulation around warm ivory-white (multiplied by skinMat.color 0xD8A686!)
  ctxA.fillStyle = '#F7F3EF';
  ctxA.fillRect(0, 0, size, size);

  const drawRadial = (cx, cy, r, rgba0, rgba1) => {
    const g = ctxA.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, rgba0);
    g.addColorStop(1, rgba1);
    ctxA.fillStyle = g;
    ctxA.fillRect(0, 0, size, size);
  };

  // Gentle cheek blush & studio highlight — subtle and natural, zero harsh bands!
  drawRadial(size * 0.42, size * 0.54, size * 0.08, 'rgba(235, 190, 175, 0.20)', 'rgba(235, 190, 175, 0)');
  drawRadial(size * 0.58, size * 0.54, size * 0.08, 'rgba(235, 190, 175, 0.20)', 'rgba(235, 190, 175, 0)');
  drawRadial(size * 0.50, size * 0.44, size * 0.11, 'rgba(255, 250, 245, 0.25)', 'rgba(255, 250, 245, 0)');
  drawRadial(size * 0.43, size * 0.48, size * 0.04, 'rgba(180, 155, 145, 0.18)', 'rgba(180, 155, 145, 0)');
  drawRadial(size * 0.57, size * 0.48, size * 0.04, 'rgba(180, 155, 145, 0.18)', 'rgba(180, 155, 145, 0)');
  drawRadial(size * 0.50, size * 0.72, size * 0.16, 'rgba(205, 190, 182, 0.16)', 'rgba(205, 190, 182, 0)');

  const rand = mulberry32(404);
  const heights = new Float32Array(size * size);
  const imgR = ctxR.createImageData(size, size);
  const dR = imgR.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const pore = (rand() - 0.5) * 0.11;
      heights[y * size + x] = 0.5 + pore;

      const tZone = Math.exp(-Math.pow((u - 0.5) / 0.09, 2)) * Math.exp(-Math.pow((v - 0.46) / 0.14, 2));
      const rough = clamp(0.55 - tZone * 0.12 + pore * 0.18, 0.36, 0.70);
      const rv = Math.round(rough * 255);
      const p = (y * size + x) * 4;
      dR[p] = rv;
      dR[p + 1] = rv;
      dR[p + 2] = rv;
      dR[p + 3] = 255;
    }
  }
  ctxR.putImageData(imgR, 0, 0);
  const canvasN = heightToNormalCanvas(heights, size, 0.45);

  const map = new THREE.CanvasTexture(canvasA);
  const normalMap = new THREE.CanvasTexture(canvasN);
  const roughnessMap = new THREE.CanvasTexture(canvasR);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, normalMap, roughnessMap]) {
    t.anisotropy = 4;
    t.needsUpdate = true;
  }
  return { map, normalMap, roughnessMap };
}

function buildHairTextureSet(THREE) {
  const size = 256;
  const canvasA = makeCanvas(size, size);
  if (!canvasA) return { map: null, normalMap: null, roughnessMap: null };
  const canvasR = makeCanvas(size, size);
  const ctxA = canvasA.getContext('2d');
  const ctxR = canvasR.getContext('2d');

  // Normalized bright strand luminance (multiplied by hairMat.color 0xDDE3EC!)
  const grad = ctxA.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0.0, '#9DA4B0');
  grad.addColorStop(0.24, '#D6DCE6');
  grad.addColorStop(0.55, '#EEF2F8');
  grad.addColorStop(0.85, '#FFFFFF');
  grad.addColorStop(1.0, '#DCE2EC');
  ctxA.fillStyle = grad;
  ctxA.fillRect(0, 0, size, size);

  const rand = mulberry32(777);
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const w = 0.8 + rand() * 2.2;
    const bright = rand();
    if (bright > 0.60) {
      ctxA.fillStyle = `rgba(255, 255, 255, ${(0.22 + rand() * 0.34).toFixed(2)})`;
    } else if (bright < 0.22) {
      ctxA.fillStyle = `rgba(110, 118, 130, ${(0.18 + rand() * 0.22).toFixed(2)})`;
    } else {
      ctxA.fillStyle = `rgba(215, 222, 232, ${(0.14 + rand() * 0.20).toFixed(2)})`;
    }
    ctxA.fillRect(x, 0, w, size);
  }

  const heights = new Float32Array(size * size);
  const imgR = ctxR.createImageData(size, size);
  const dR = imgR.data;
  for (let x = 0; x < size; x++) {
    const strandWave =
      Math.sin((x / size) * Math.PI * 52) * 0.35 +
      Math.sin((x / size) * Math.PI * 118 + 1.3) * 0.2 +
      (rand() - 0.5) * 0.15;
    for (let y = 0; y < size; y++) {
      const h = 0.5 + strandWave * 0.35;
      heights[y * size + x] = h;
      const rv = clamp(Math.round((0.36 + (0.5 - h) * 0.22) * 255), 40, 220);
      const p = (y * size + x) * 4;
      dR[p] = rv;
      dR[p + 1] = rv;
      dR[p + 2] = rv;
      dR[p + 3] = 255;
    }
  }
  ctxR.putImageData(imgR, 0, 0);
  const canvasN = heightToNormalCanvas(heights, size, 1.5);

  const map = new THREE.CanvasTexture(canvasA);
  const normalMap = new THREE.CanvasTexture(canvasN);
  const roughnessMap = new THREE.CanvasTexture(canvasR);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, normalMap, roughnessMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
  }
  return { map, normalMap, roughnessMap };
}

function buildTwillTextureSet(THREE) {
  const size = 256;
  const canvasA = makeCanvas(size, size);
  if (!canvasA) return { map: null, normalMap: null };
  const ctxA = canvasA.getContext('2d');
  const imgA = ctxA.createImageData(size, size);
  const dA = imgA.data;
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const diag = ((x + y) % 8) / 8;
      const ridge = Math.sin(diag * Math.PI * 2) * 0.5 + 0.5;
      const weft = Math.sin((x / 2) * Math.PI) * 0.15;
      heights[y * size + x] = 0.45 + ridge * 0.25 + weft * 0.1;
      // Normalized detail multiplier (multiplied by dark trousersMat.color 0x14171D!)
      const lum = Math.round(205 + ridge * 45);
      const p = (y * size + x) * 4;
      dA[p] = lum;
      dA[p + 1] = lum;
      dA[p + 2] = Math.min(255, lum + 4);
      dA[p + 3] = 255;
    }
  }
  ctxA.putImageData(imgA, 0, 0);
  const canvasN = heightToNormalCanvas(heights, size, 1.1);

  const map = new THREE.CanvasTexture(canvasA);
  const normalMap = new THREE.CanvasTexture(canvasN);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, normalMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 4);
    t.needsUpdate = true;
  }
  return { map, normalMap };
}

function buildBrushedMetalTexture(THREE) {
  const size = 128;
  const canvas = makeCanvas(size, size);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(909);
  ctx.fillStyle = '#484848';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const lum = Math.round(48 + rand() * 44);
    ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
    ctx.fillRect(0, y, size, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildEyeTexture(THREE) {
  const size = 128;
  const canvas = makeCanvas(size, size);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ECECE8';
  ctx.fillRect(0, 0, size, size);
  // The map runs 360 degrees around the eyeball but only 180 from top to bottom: painted half as wide, the iris comes out
  // round on the eye (a circle here turned into a dark band across it)
  const irisR = size * 0.20;
  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);
  ctx.scale(0.5, 1);
  const disc = (x, y, r, fill) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const gIris = ctx.createRadialGradient(0, 0, irisR * 0.25, 0, 0, irisR);
  gIris.addColorStop(0, '#1D1410');
  gIris.addColorStop(0.55, '#3E2A1E');
  gIris.addColorStop(0.85, '#251812');
  gIris.addColorStop(1.0, '#120C0A');
  disc(0, 0, irisR, gIris);
  disc(0, 0, size * 0.09, '#070709');
  disc(-size * 0.06, -size * 0.06, size * 0.036, 'rgba(235, 255, 240, 0.92)');
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildWatchFaceTexture(THREE) {
  const size = 128;
  const canvas = makeCanvas(size, size);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#060A08';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(76, 255, 26, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 16; i < size; i += 24) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  ctx.strokeStyle = '#4CFF1A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(12, 102);
  ctx.lineTo(44, 96);
  ctx.lineTo(74, 78);
  ctx.lineTo(96, 46);
  ctx.lineTo(116, 16);
  ctx.stroke();

  ctx.fillStyle = '#E8FFF0';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('$VRDT', 12, 30);
  ctx.fillStyle = '#4CFF1A';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('+4.2%', 12, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Anatomical Procedural Sculpted Geometry Builders (V2 Refined!)
// ---------------------------------------------------------------------------

// Clean, handsome, commanding executive head sculpt with integrated masculine chin & jawline
function createSculptedHeadGeometry(THREE) {
  const geo = new THREE.SphereGeometry(1, 44, 34);
  geo.rotateY(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const rx = 0.086;
    const ry = 0.116;
    const rz = 0.096;
    let px = x * rx;
    let py = y * ry;
    let pz = z * rz;

    // 1. Cranium fullness at back, flat refined temples
    if (py > 0.01 && pz < 0) {
      pz -= 0.008 * smoothstep(0.01, 0.07, py) * smoothstep(0, -0.06, pz);
      px *= 1.0 + 0.04 * smoothstep(0.0, 0.06, py);
    }
    const temple = gaussian(Math.abs(px) - 0.076, py - 0.030, pz - 0.025, 0.018, 0.032, 0.035);
    px *= 1.0 - 0.07 * temple;

    // 2. Refined masculine jawline & crisp chin (integrated cleanly so face has ZERO separate-ball chin seam!)
    if (py < 0) {
      const lowerT = smoothstep(0, -0.114, py);
      px *= 1.0 - 0.28 * lowerT;
      pz *= 1.0 - 0.08 * lowerT;
      // Subtle masculine jaw angle
      const jawCorner = gaussian(Math.abs(px) - 0.056, py + 0.055, pz + 0.002, 0.020, 0.022, 0.026);
      px += Math.sign(px) * 0.0065 * jawCorner;
      // Clean defined chin projection
      const chin = gaussian(px, py + 0.090, pz - 0.068, 0.024, 0.018, 0.028);
      pz += 0.012 * chin;
      py -= 0.004 * chin;
    }

    // 3. Defined executive cheekbones
    const cheek = gaussian(Math.abs(px) - 0.054, py + 0.006, pz - 0.062, 0.022, 0.018, 0.026);
    px += Math.sign(px) * 0.0065 * cheek;
    pz += 0.0055 * cheek;

    // 4. Clean brow ridge
    const brow = gaussian(px, py - 0.034, pz - 0.082, 0.052, 0.012, 0.022);
    pz += 0.0065 * brow;

    // 5. Recessed eye sockets (corneas sit crisp & proud inside)
    const socket = gaussian(Math.abs(px) - 0.034, py - 0.012, pz - 0.082, 0.020, 0.015, 0.028);
    pz -= 0.019 * socket;

    // 6. Refined nose bridge + subtle straight nose tip
    const noseBridge = gaussian(px, py - 0.005, pz - 0.088, 0.010, 0.022, 0.025);
    const noseTip = gaussian(px, py + 0.021, pz - 0.090, 0.011, 0.011, 0.024);
    const nostril = gaussian(Math.abs(px) - 0.013, py + 0.025, pz - 0.086, 0.008, 0.007, 0.018);
    pz += 0.010 * noseBridge + 0.017 * noseTip + 0.005 * nostril;
    py -= 0.002 * noseTip;

    // 7. Subtle sculpted upper lip + gentle natural executive smile contour
    const mouthRecess = gaussian(px, py + 0.056, pz - 0.084, 0.023, 0.007, 0.022);
    pz -= 0.005 * mouthRecess;
    const upperLipBump = gaussian(px, py + 0.047, pz - 0.086, 0.022, 0.006, 0.020);
    pz += 0.0045 * upperLipBump;

    pos.setXYZ(i, px, py, pz);
  }

  geo.computeVertexNormals();
  return geo;
}

function createEarGeometry(THREE, side = 1) {
  const geo = new THREE.SphereGeometry(1, 14, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    let px = x * 0.0105;
    let py = y * 0.028;
    let pz = z * 0.0165;

    px += side * smoothstep(0.0, -0.015, pz) * 0.0055;
    if (py < -0.012) pz *= 0.72;
    const hollow = gaussian(px - side * 0.006, py, pz - 0.002, 0.008, 0.014, 0.009);
    px -= side * 0.0045 * hollow;

    pos.setXYZ(i, px, py, pz);
  }
  geo.computeVertexNormals();
  return geo;
}

// Fuller, naturally rounded, effortlessly swept-back silver-white executive hair (1 single draw call!)
function createLayeredHairGeometry(THREE) {
  const parts = [];

  // 1. Lush rounded base hair dome hugging cranium smoothly (NO flat-top box shelf!)
  const cap = new THREE.SphereGeometry(1, 36, 26, 0, Math.PI * 2, 0, Math.PI * 0.68);
  cap.rotateY(-Math.PI / 2);
  const cpos = cap.attributes.position;
  for (let i = 0; i < cpos.count; i++) {
    const x = cpos.getX(i);
    const y = cpos.getY(i);
    const z = cpos.getZ(i);

    let px = x * 0.095;
    let py = y * 0.126;
    let pz = z * 0.110;

    // Smoothly rounded executive crown dome (gently tapers upper side corners so zero boxy look!)
    if (py > 0.015) {
      const sideTaper = smoothstep(0.035, 0.115, py);
      px *= 1.0 - 0.09 * sideTaper;
      const dome = Math.cos(clamp(Math.abs(px) / 0.096, 0, 1) * Math.PI * 0.5);
      const lift = smoothstep(0.02, 0.115, py) * dome;
      py += 0.020 * lift;
      pz -= 0.013 * lift;
    }
    // Rich tapered rear crown & nape (hero behind-boss silhouette!)
    if (pz < -0.015) {
      const backMask = smoothstep(-0.015, -0.095, pz);
      py -= 0.050 * backMask * smoothstep(0.05, -0.045, py);
      px *= 1.0 - 0.05 * backMask * smoothstep(0.04, -0.05, py);
    }
    // Curved executive hairline: below it the cap dives under the skin, so forehead, temples and cheeks are free and only
    // short sideburns stay in front of the ears
    const around = Math.atan2(Math.abs(px), pz); // 0 = straight ahead, PI = back of the head
    const line =
      0.060 + 0.014 * smoothstep(0.12, 0.55, around) - 0.098 * smoothstep(0.66, 1.25, around) - 0.10 * smoothstep(1.70, 2.50, around);
    const bare = smoothstep(line + 0.004, line - 0.012, py);
    px *= 1.0 - 0.17 * bare;
    pz *= 1.0 - 0.17 * bare;

    cpos.setXYZ(i, px, py + 0.006, pz - 0.004);
  }
  cap.computeVertexNormals();
  parts.push(cap);

  function addHairLock(points, baseRadius, tipRadius, flattenY = 0.48) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const segs = 10;
    const radSegs = 6;
    const tube = new THREE.TubeGeometry(curve, segs, 1.0, radSegs, false);
    const pos = tube.attributes.position;
    const frames = curve.computeFrenetFrames(segs, false);

    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const center = curve.getPointAt(t);
      const N = frames.normals[s];
      const B = frames.binormals[s];
      const env = Math.sin(Math.pow(t, 0.65) * Math.PI * 0.94);
      const r = baseRadius * (1 - t) + tipRadius * t;
      const radius = Math.max(0.0018, r * (0.30 + 0.70 * env));

      for (let k = 0; k <= radSegs; k++) {
        const idx = s * (radSegs + 1) + k;
        const angle = (k / radSegs) * Math.PI * 2;
        const cosA = Math.cos(angle) * radius;
        const sinA = Math.sin(angle) * radius * flattenY;
        pos.setXYZ(
          idx,
          center.x + N.x * cosA + B.x * sinA,
          center.y + N.y * cosA + B.y * sinA,
          center.z + N.z * cosA + B.z * sinA
        );
      }
    }
    tube.computeVertexNormals();
    parts.push(tube);
  }

  const rand = mulberry32(2026);

  // Swept-back rounded executive crown waves (organic side-part taper, zero boxy side corners!)
  for (let i = 0; i < 16; i++) {
    const frac = i / 15;
    const x0 = -0.066 + frac * 0.132;
    const archDome = Math.sqrt(Math.max(0.04, 1.0 - Math.pow(x0 / 0.078, 2)));
    const sway = x0 < -0.024 ? -0.012 : 0.022;
    const topY = 0.096 + 0.048 * archDome + (rand() - 0.5) * 0.005;
    const frontY = 0.074 + 0.028 * archDome;
    const zFront = 0.066 * archDome + 0.010;

    addHairLock(
      [
        [x0, frontY, zFront],
        [x0 * 0.94 + sway * 0.35, topY, zFront * 0.28],
        [x0 * 0.92 + sway * 0.75, topY - 0.005, -0.038],
        [x0 * 0.88 + sway * 0.85, 0.086 * archDome + 0.016, -0.098],
        [x0 * 0.78 + sway * 0.55, 0.020, -0.108],
      ],
      0.016 + rand() * 0.005,
      0.004,
      0.45
    );
  }

  // Soft tousled swept-side front crest locks (breaks silhouette organically without spiky box look!)
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const x0 = -0.044 + t * 0.095;
    const arch = Math.cos(x0 * 14);
    addHairLock(
      [
        [x0, 0.088 + arch * 0.014, 0.072],
        [x0 + 0.015, 0.114 + arch * 0.016, 0.076],
        [x0 + 0.030, 0.128 + arch * 0.014, 0.038],
        [x0 + 0.034, 0.124 + arch * 0.010, -0.020],
      ],
      0.013,
      0.004,
      0.45
    );
  }

  // Smooth side sweeps wrapping temples cleanly back behind ears
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const yBase = 0.024 + i * 0.014;
      const zStart = 0.044 - i * 0.004;
      addHairLock(
        [
          [side * 0.084, yBase, zStart],
          [side * 0.095, yBase + 0.006, 0.0],
          [side * 0.090, yBase + 0.000, -0.058],
          [side * 0.068, yBase - 0.016, -0.096],
        ],
        0.013,
        0.004,
        0.45
      );
    }
  }

  // Rear nape tapered layers (crisp silver silhouette from behind-boss gameplay camera!)
  for (let i = 0; i < 8; i++) {
    const frac = i / 7;
    const x0 = -0.062 + frac * 0.124;
    addHairLock(
      [
        [x0, 0.068, -0.098],
        [x0 * 0.95, 0.022, -0.107],
        [x0 * 0.85, -0.024, -0.100],
        [x0 * 0.74, -0.056, -0.084],
      ],
      0.014,
      0.004,
      0.45
    );
  }

  return mergeGeometries(THREE, parts);
}

// Dedicated sleek fitted lower-torso jacket (ZERO waist flare, ZERO pinch seam!)
function createLowerJacketGeometry(THREE) {
  const radSegs = 36;
  const hSegs = 12;
  const yMin = -0.02;
  const yMax = 0.268;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= hSegs; iy++) {
    const ty = iy / hSegs;
    const y = yMin + ty * (yMax - yMin);
    // Clean tailored straight-to-slight-V silhouette joining smoothly into chest base (rx=0.192, rz=0.132)
    const rx = 0.176 + 0.016 * ty;
    const rz = 0.125 + 0.007 * ty;

    for (let ix = 0; ix <= radSegs; ix++) {
      const u = ix / radSegs;
      const angle = u * Math.PI * 2;
      const sinA = Math.sin(angle);
      const cosA = Math.cos(angle);
      let px = sinA * rx;
      let pz = cosA * rz;

      // Subtle central spine dip on rear
      if (cosA < 0) {
        pz += Math.exp(-Math.pow(sinA / 0.18, 2)) * 0.008;
      }
      // Sleek café-racer narrow front zip opening (only ~2.4cm half-width at waist, cleanly showing black crewneck!)
      if (cosA > 0.78) {
        const openHalf = 0.020 + 0.014 * ty;
        if (Math.abs(px) < openHalf) {
          px = Math.sign(px || (ix < radSegs / 2 ? 1 : -1)) * openHalf;
          pz += 0.005;
        }
      }

      positions.push(px, y, pz);
      uvs.push(u * 2.0, ty * 0.9);
    }
  }

  for (let iy = 0; iy < hSegs; iy++) {
    const ty = (iy + 0.5) / hSegs;
    for (let ix = 0; ix < radSegs; ix++) {
      const u = (ix + 0.5) / radSegs;
      const angle = u * Math.PI * 2;
      const sinA = Math.sin(angle);
      const cosA = Math.cos(angle);
      if (cosA > 0.88) {
        const openAngle = 0.11 + 0.08 * ty;
        if (Math.abs(sinA) < openAngle) continue;
      }
      const a = iy * (radSegs + 1) + ix;
      const b = a + 1;
      const c = a + (radSegs + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Tailored café-racer upper chest & sloped trapezius shoulders (commanding boss width, zero boxiness!)
function createUpperJacketGeometry(THREE, { radiusScale = 1.0, yMin = -0.015, yMax = 0.365, backYokeOnly = false } = {}) {
  const radSegs = 40;
  const hSegs = 22;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= hSegs; iy++) {
    const ty = iy / hSegs;
    const y = yMin + ty * (yMax - yMin);

    // Commanding athletic V-taper from waist (0.192) -> broad tailored shoulders (0.262) -> sculpted trapezius neck collar (0.116)!
    const chestExpand = smoothstep(0.0, 0.78, ty);
    const trapSlope = smoothstep(0.76, 1.0, ty);
    const rx = (0.192 + 0.070 * chestExpand - 0.146 * trapSlope * trapSlope) * radiusScale;
    const rz = (0.132 + 0.020 * Math.sin(ty * Math.PI * 0.88) - 0.040 * trapSlope) * radiusScale;

    for (let ix = 0; ix <= radSegs; ix++) {
      const u = ix / radSegs;
      const angle = u * Math.PI * 2;
      const sinA = Math.sin(angle);
      const cosA = Math.cos(angle);

      let px = sinA * rx;
      let pz = cosA * rz;

      if (cosA > 0) {
        // Subtle tailored chest structure
        pz += Math.pow(cosA, 1.5) * Math.sin(ty * Math.PI) * 0.014;
      } else {
        // Center back spine valley & sculpted shoulder-blade contour
        pz += Math.exp(-Math.pow(sinA / 0.16, 2)) * 0.010 * smoothstep(0.05, 0.82, ty);
        pz -= Math.exp(-Math.pow((Math.abs(sinA) - 0.45) / 0.28, 2)) * smoothstep(0.35, 0.85, ty) * 0.011;
      }

      // Crisp narrow tailored café-racer zip opening (3.4cm -> 5.8cm V-notch at crewneck)
      if (cosA > 0.75) {
        const vHalf = 0.032 + 0.036 * smoothstep(0.15, 0.92, ty);
        if (Math.abs(px) < vHalf) {
          px = Math.sign(px || (ix < radSegs / 2 ? 1 : -1)) * vHalf;
          pz += 0.006;
        }
      }

      positions.push(px, y, pz);
      uvs.push(u * 2.2, ty * 1.4);
    }
  }

  for (let iy = 0; iy < hSegs; iy++) {
    const ty = (iy + 0.5) / hSegs;
    for (let ix = 0; ix < radSegs; ix++) {
      const u = (ix + 0.5) / radSegs;
      const angle = u * Math.PI * 2;
      const sinA = Math.sin(angle);
      const cosA = Math.cos(angle);

      if (cosA > 0.86) {
        const vAngle = 0.18 + 0.20 * smoothstep(0.12, 0.92, ty);
        if (Math.abs(sinA) < vAngle) continue;
      }

      if (backYokeOnly) {
        const isBackOrShoulder = cosA < 0.35;
        const chevronMinTy = 0.48 - 0.20 * Math.max(0, -cosA) * Math.exp(-Math.pow(sinA / 0.56, 2));
        if (!isBackOrShoulder || ty < chevronMinTy || ty > 0.98) continue;
      }

      const a = iy * (radSegs + 1) + ix;
      const b = a + 1;
      const c = a + (radSegs + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createLimbGeometry(THREE, length, topR, midR, botR, axis = 'y', sign = -1) {
  const segs = 16;
  const hSegs = 10;
  const profile = [];
  for (let i = 0; i <= hSegs; i++) {
    const t = i / hSegs;
    const r = (1 - t) * (1 - t) * topR + 2 * (1 - t) * t * midR + t * t * botR;
    profile.push(new THREE.Vector2(Math.max(0.004, r), t * length));
  }
  const geo = new THREE.LatheGeometry(profile, segs);
  if (axis === 'y' && sign < 0) {
    geo.rotateX(Math.PI);
  } else if (axis === 'z' && sign > 0) {
    geo.rotateX(Math.PI / 2);
  }
  geo.computeVertexNormals();
  return geo;
}

function createFootwearGeometry(THREE) {
  const parts = [];

  const upper = new THREE.CapsuleGeometry(0.047, 0.145, 8, 14);
  upper.rotateX(Math.PI / 2);
  upper.scale(1.06, 0.80, 1.08);
  upper.translate(0, -0.070, 0.068);
  parts.push(upper);

  const ankle = new THREE.CylinderGeometry(0.047, 0.053, 0.092, 14);
  ankle.translate(0, -0.034, 0.002);
  parts.push(ankle);

  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.051, -0.054);
  soleShape.quadraticCurveTo(-0.056, 0.06, -0.045, 0.162);
  soleShape.quadraticCurveTo(0, 0.212, 0.045, 0.162);
  soleShape.quadraticCurveTo(0.056, 0.06, 0.051, -0.054);
  soleShape.quadraticCurveTo(0, -0.072, -0.051, -0.054);

  const sole = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  sole.rotateX(Math.PI / 2);
  sole.translate(0, -0.114, 0.01);
  parts.push(sole);

  return mergeGeometries(THREE, parts);
}

// ---------------------------------------------------------------------------
// Main Factory: createBossP1Model(THREE, options)
// ---------------------------------------------------------------------------
export function createBossP1Model(THREEArg = DefaultTHREE, options = {}) {
  const THREE = THREEArg || DefaultTHREE;
  const castShadow = options.castShadow !== undefined ? options.castShadow : true;
  const receiveShadow = options.receiveShadow !== undefined ? options.receiveShadow : true;

  // 1. Procedural PBR Textures (detail-normalized so material.color stays TRUE dark/skin/silver!)
  const leatherMainTex = buildLeatherTextureSet(THREE, { quilted: false, seed: 101 });
  const leatherQuiltTex = buildLeatherTextureSet(THREE, { quilted: true, seed: 202 });
  const skinTex = buildSkinTextureSet(THREE);
  const hairTex = buildHairTextureSet(THREE);
  const twillTex = buildTwillTextureSet(THREE);
  const brushedMetalTex = buildBrushedMetalTexture(THREE);
  const eyeTex = buildEyeTexture(THREE);
  const watchTex = buildWatchFaceTexture(THREE);

  const allTextures = [
    leatherMainTex.map,
    leatherMainTex.normalMap,
    leatherMainTex.roughnessMap,
    leatherMainTex.emissiveMap,
    leatherQuiltTex.map,
    leatherQuiltTex.normalMap,
    leatherQuiltTex.roughnessMap,
    leatherQuiltTex.emissiveMap,
    skinTex.map,
    skinTex.normalMap,
    skinTex.roughnessMap,
    hairTex.map,
    hairTex.normalMap,
    hairTex.roughnessMap,
    twillTex.map,
    twillTex.normalMap,
    brushedMetalTex,
    eyeTex,
    watchTex,
  ].filter(Boolean);

  // 2. Shared AAA PBR Materials — Deep glossy black Italian café-racer leather (zero green wash, zero normal fireflies!)
  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: 0x111318,
    map: leatherMainTex.map,
    normalMap: leatherMainTex.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: leatherMainTex.roughnessMap,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.38,
    clearcoatRoughness: 0.28,
    sheen: 0.06,
    sheenColor: new THREE.Color(0x90a4bc),
    sheenRoughness: 0.55,
    emissive: new THREE.Color(0x4cff1a),
    emissiveMap: leatherMainTex.emissiveMap,
    emissiveIntensity: 0.0,
    side: THREE.DoubleSide,
  });

  const quiltedLeatherMat = new THREE.MeshPhysicalMaterial({
    color: 0x151820,
    map: leatherQuiltTex.map,
    normalMap: leatherQuiltTex.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: leatherQuiltTex.roughnessMap,
    roughness: 0.30,
    metalness: 0.10,
    clearcoat: 0.46,
    clearcoatRoughness: 0.24,
    sheen: 0.08,
    sheenColor: new THREE.Color(0x9cb4cf),
    sheenRoughness: 0.48,
    emissive: new THREE.Color(0x4cff1a),
    emissiveMap: leatherQuiltTex.emissiveMap,
    emissiveIntensity: 0.0,
  });

  const crewneckMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    roughness: 0.88,
    metalness: 0.02,
  });

  const trousersMat = new THREE.MeshStandardMaterial({
    color: 0x15181f,
    map: twillTex.map,
    normalMap: twillTex.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.70,
    metalness: 0.04,
  });

  const footwearMat = new THREE.MeshPhysicalMaterial({
    color: 0x12141a,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.26,
    clearcoatRoughness: 0.30,
  });

  // One skin for face, neck, eyelids and hands
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8a686,
    map: skinTex.map,
    normalMap: skinTex.normalMap,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: skinTex.roughnessMap,
    roughness: 1.0, // the map carries the real value, about 0.55
    metalness: 0.0,
    sheen: 0.15,
    sheenColor: new THREE.Color(0xffd7be),
    sheenRoughness: 0.65,
  });
  const handSkinMat = skinMat;
  // With the lights behind him his skin would drop to a dark brown nobody means: a soft fill in his own skin color
  const skinFill = new THREE.Color(0xd8a686).multiplyScalar(0.10);
  skinMat.emissive.copy(skinFill);

  const lipMat = new THREE.MeshStandardMaterial({
    color: 0xb67e70,
    roughness: 0.50,
    metalness: 0.0,
  });

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: 0xdde3ec,
    map: hairTex.map,
    normalMap: hairTex.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: hairTex.roughnessMap,
    roughness: 0.38,
    metalness: 0.06,
    sheen: 0.68,
    sheenColor: new THREE.Color(0xf6f9ff),
    sheenRoughness: 0.30,
  });

  const browMat = new THREE.MeshStandardMaterial({
    color: 0x5c636e,
    roughness: 0.72,
    metalness: 0.05,
  });

  const hardwareMat = new THREE.MeshStandardMaterial({
    color: 0xd0d8e0,
    roughnessMap: brushedMetalTex,
    roughness: 0.24,
    metalness: 0.92,
  });

  const emeraldAccentMat = new THREE.MeshStandardMaterial({
    color: 0x4cff1a,
    emissive: new THREE.Color(0x4cff1a),
    emissiveIntensity: 1.45,
    roughness: 0.18,
    metalness: 0.25,
  });

  const glassesLensMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf8f2,
    roughness: 0.04,
    metalness: 0.08,
    transparent: true,
    opacity: 0.16,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    emissive: new THREE.Color(0x28d800),
    emissiveIntensity: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const glassesGlintMat = new THREE.MeshBasicMaterial({
    color: 0xd8ffea,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: eyeTex ? 0xffffff : 0x261a14,
    map: eyeTex,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const teethMat = new THREE.MeshStandardMaterial({
    color: 0xedeae2,
    roughness: 0.26,
    metalness: 0.04,
  });

  const mouthMat = new THREE.MeshStandardMaterial({
    color: 0x2c0f0c,
    roughness: 0.88,
    metalness: 0.0,
  });

  const watchScreenMat = new THREE.MeshStandardMaterial({
    color: 0x102814,
    map: watchTex,
    emissive: new THREE.Color(0x4cff1a),
    emissiveMap: watchTex,
    emissiveIntensity: 1.15,
    roughness: 0.12,
    metalness: 0.2,
  });

  const allMaterials = [
    leatherMat,
    quiltedLeatherMat,
    crewneckMat,
    trousersMat,
    footwearMat,
    skinMat,
    lipMat,
    hairMat,
    browMat,
    hardwareMat,
    emeraldAccentMat,
    glassesLensMat,
    glassesGlintMat,
    eyeMat,
    teethMat,
    mouthMat,
    watchScreenMat,
  ];

  function makeMesh(geo, mat, name = '') {
    const m = new THREE.Mesh(geo, mat);
    if (name) m.name = name;
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    return m;
  }

  // -------------------------------------------------------------------------
  // 3. Hierarchical Skeletal Rig Assembly (Ultra-Lean <=34 Draw Calls!)
  // -------------------------------------------------------------------------
  const root = new THREE.Group();
  root.name = 'BossP1_JettMercer';

  // PELVIS / HIPS (bottom rests on Y=0 chair cushion; Z=+0.042 clears backrest!)
  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, P1_METRICS.PELVIS_Y, 0.042);
  root.add(pelvis);

  const pelvisGeo = new THREE.SphereGeometry(0.166, 20, 14);
  pelvisGeo.scale(1.16, 0.56, 0.90);
  pelvisGeo.translate(0, -0.005, -0.01);
  pelvis.add(makeMesh(pelvisGeo, trousersMat, 'pelvisMesh'));

  const beltBand = new THREE.CylinderGeometry(0.178, 0.180, 0.036, 24);
  beltBand.scale(1.03, 1, 0.76);
  beltBand.translate(0, 0.074, -0.005);
  pelvis.add(makeMesh(beltBand, leatherMat, 'belt'));

  // SPINE / LOWER TORSO (Sleek fitted café-racer lower jacket, ZERO hip flare!)
  const spine = new THREE.Group();
  spine.name = 'spine';
  spine.position.set(0, 0.108, -0.012);
  pelvis.add(spine);

  spine.add(makeMesh(createLowerJacketGeometry(THREE), leatherMat, 'lowerJacket'));

  // Merged waist hardware: belt buckle + twin chrome side-adjuster buckles + lower zip pockets -> 1 DC
  const waistHardwareParts = [];
  const beltBuckleGeo = new THREE.BoxGeometry(0.052, 0.038, 0.012);
  beltBuckleGeo.translate(0, -0.028, 0.138);
  waistHardwareParts.push(beltBuckleGeo);
  for (const side of [-1, 1]) {
    const buckleSide = new THREE.BoxGeometry(0.018, 0.026, 0.024);
    buckleSide.translate(side * 0.180, 0.026, -0.042);
    waistHardwareParts.push(buckleSide);

    const pocketZip = new THREE.BoxGeometry(0.008, 0.115, 0.009);
    pocketZip.rotateZ(side * 0.20);
    pocketZip.translate(side * 0.116, 0.115, 0.120);
    waistHardwareParts.push(pocketZip);
  }
  spine.add(makeMesh(mergeGeometries(THREE, waistHardwareParts), hardwareMat, 'waistHardware'));

  // CHEST / UPPER TORSO (Hero Café-Racer Biker Jacket — Sleek Behind & Front!)
  const chest = new THREE.Group();
  chest.name = 'chest';
  chest.position.set(0, 0.252, 0.0);
  spine.add(chest);

  // Full-length inner matte-black crewneck T-shirt + ribbed collar -> 1 DC
  const crewParts = [];
  const fullCrewGeo = new THREE.CylinderGeometry(0.106, 0.172, 0.60, 20);
  fullCrewGeo.scale(1.14, 1, 0.74);
  fullCrewGeo.translate(0, 0.062, 0.004);
  crewParts.push(fullCrewGeo);
  const crewRibGeo = new THREE.TorusGeometry(0.086, 0.011, 8, 20);
  crewRibGeo.rotateX(Math.PI / 2 + 0.16);
  crewRibGeo.translate(0, 0.334, 0.020);
  crewParts.push(crewRibGeo);
  chest.add(makeMesh(mergeGeometries(THREE, crewParts), crewneckMat, 'crewneckTee'));

  // Merge upper leather jacket + back action-gusset piping + 3D chevron welt ribs + popped snap-tab collar -> 1 DC!
  const upperLeatherParts = [];
  upperLeatherParts.push(
    createUpperJacketGeometry(THREE, {
      radiusScale: 1.0,
      yMin: -0.018,
      yMax: 0.365,
      backYokeOnly: false,
    })
  );
  for (const side of [-1, 1]) {
    const seamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.180, 0.320, -0.095),
      new THREE.Vector3(side * 0.150, 0.200, -0.132),
      new THREE.Vector3(side * 0.122, 0.055, -0.128),
      new THREE.Vector3(side * 0.108, -0.030, -0.118),
    ]);
    upperLeatherParts.push(new THREE.TubeGeometry(seamCurve, 10, 0.0065, 6, false));

    // Raised 3D chevron leather welt seam tracing the quilted back yoke border (behind-boss hero detail!)
    const yokeWeltCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.230, 0.250, -0.060),
      new THREE.Vector3(side * 0.145, 0.185, -0.138),
      new THREE.Vector3(0, 0.115, -0.136),
    ]);
    upperLeatherParts.push(new THREE.TubeGeometry(yokeWeltCurve, 8, 0.0062, 6, false));

    // Sleek tailored front café-racer collar/placket trim along open V
    const trimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.074, 0.336, 0.100),
      new THREE.Vector3(side * 0.058, 0.195, 0.135),
      new THREE.Vector3(side * 0.036, 0.010, 0.134),
    ]);
    upperLeatherParts.push(new THREE.TubeGeometry(trimCurve, 8, 0.009, 6, false));
  }
  const spinePipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.345, -0.102),
    new THREE.Vector3(0, 0.200, -0.128),
    new THREE.Vector3(0, 0.010, -0.122),
  ]);
  upperLeatherParts.push(new THREE.TubeGeometry(spinePipeCurve, 8, 0.0058, 6, false));

  // Crisp popped erect café-racer moto snap-tab collar hugging the shortened neck!
  const collarY = 0.354;
  const collarArc = new THREE.CylinderGeometry(0.098, 0.115, 0.076, 24, 1, true, Math.PI * 0.22, Math.PI * 1.56);
  collarArc.translate(0, collarY, 0.002);
  upperLeatherParts.push(collarArc);

  const collarRimGeo = new THREE.TorusGeometry(0.098, 0.009, 8, 22, Math.PI * 1.56);
  collarRimGeo.rotateX(Math.PI / 2);
  collarRimGeo.rotateY(-Math.PI * 0.78);
  collarRimGeo.translate(0, collarY + 0.036, 0.002);
  upperLeatherParts.push(collarRimGeo);

  const snapTabGeo = new THREE.BoxGeometry(0.040, 0.022, 0.011);
  snapTabGeo.rotateY(0.54);
  snapTabGeo.translate(0.064, collarY + 0.004, 0.086);
  upperLeatherParts.push(snapTabGeo);

  chest.add(makeMesh(mergeGeometries(THREE, upperLeatherParts), leatherMat, 'upperJacket'));

  // HERO BEHIND-BOSS DETAIL: Raised Diamond-Quilted Upper Back & Shoulder Chevron Yoke -> 1 DC!
  const backYokeGeo = createUpperJacketGeometry(THREE, {
    radiusScale: 1.035,
    yMin: -0.01,
    yMax: 0.366,
    backYokeOnly: true,
  });
  chest.add(makeMesh(backYokeGeo, quiltedLeatherMat, 'quiltedBackYoke'));

  // Lightweight anchor groups for @23 optional lapel/collar refs (zero extra draw calls!)
  const collar = new THREE.Group();
  collar.name = 'collar';
  collar.position.set(0, collarY, 0.002);
  chest.add(collar);

  const lapelL = new THREE.Group();
  lapelL.name = 'lapelL';
  lapelL.position.set(0.058, 0.28, 0.118);
  const lapelR = new THREE.Group();
  lapelR.name = 'lapelR';
  lapelR.position.set(-0.058, 0.28, 0.118);
  chest.add(lapelL, lapelR);

  // Merged chest hardware: front zippers, chest zip pockets, collar snap stud, rear nape clasp, lavalier mic -> 1 DC!
  const chestHardwareParts = [];
  for (const side of [-1, 1]) {
    const zipTrack = new THREE.BoxGeometry(0.009, 0.335, 0.008);
    zipTrack.rotateZ(-side * 0.10);
    zipTrack.translate(side * 0.054, 0.168, 0.138);
    chestHardwareParts.push(zipTrack);

    const chestZip = new THREE.BoxGeometry(0.072, 0.0085, 0.008);
    chestZip.rotateZ(-side * 0.14);
    chestZip.rotateY(side * 0.28);
    chestZip.translate(side * 0.130, 0.246, 0.128);
    chestHardwareParts.push(chestZip);

    const pull = new THREE.BoxGeometry(0.0065, 0.020, 0.005);
    pull.translate(side * 0.162, 0.234, 0.122);
    chestHardwareParts.push(pull);
  }
  const mainPull = new THREE.BoxGeometry(0.011, 0.028, 0.007);
  mainPull.translate(0.032, 0.008, 0.145);
  chestHardwareParts.push(mainPull);

  const snapStudGeo = new THREE.CylinderGeometry(0.0074, 0.0074, 0.008, 10);
  snapStudGeo.rotateX(Math.PI / 2);
  snapStudGeo.translate(0.068, collarY + 0.004, 0.093);
  chestHardwareParts.push(snapStudGeo);

  // Sleek brushed-titanium rear collar clasp below Verdant prism pin (behind-boss accent!)
  const rearClaspGeo = new THREE.BoxGeometry(0.036, 0.009, 0.008);
  rearClaspGeo.translate(0, collarY - 0.014, -0.114);
  chestHardwareParts.push(rearClaspGeo);

  const lavMicGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.017, 8);
  lavMicGeo.rotateZ(0.24);
  lavMicGeo.translate(-0.034, 0.304, 0.116);
  chestHardwareParts.push(lavMicGeo);

  const zipperMesh = makeMesh(mergeGeometries(THREE, chestHardwareParts), hardwareMat, 'jacketZippers');
  chest.add(zipperMesh);

  // Merged emerald accents: lavalier LED + rear collar Verdant equilateral prism micro-pin -> 1 DC!
  const emeraldAccentParts = [];
  const lavLedGeo = new THREE.SphereGeometry(0.0032, 8, 8);
  lavLedGeo.translate(-0.034, 0.304, 0.123);
  emeraldAccentParts.push(lavLedGeo);
  const prismPinGeo = new THREE.ConeGeometry(0.015, 0.008, 3);
  prismPinGeo.rotateX(-Math.PI / 2);
  prismPinGeo.translate(0, collarY + 0.010, -0.112);
  emeraldAccentParts.push(prismPinGeo);
  const emeraldAccentsMesh = makeMesh(mergeGeometries(THREE, emeraldAccentParts), emeraldAccentMat, 'verdantAccents');
  emeraldAccentsMesh.castShadow = false;
  chest.add(emeraldAccentsMesh);

  const ovenPropSocket = new THREE.Group();
  ovenPropSocket.name = 'ovenPropSocket';
  ovenPropSocket.position.set(0, 0.15, 0.48);
  chest.add(ovenPropSocket);

  const chestCoreSocket = new THREE.Group();
  chestCoreSocket.name = 'chestCore';
  chestCoreSocket.position.set(0, 0.20, 0.02);
  chest.add(chestCoreSocket);

  // -------------------------------------------------------------------------
  // NECK & HEAD (Shortened Authoritative Neck nestled into Popped Moto Collar!)
  // -------------------------------------------------------------------------
  const neck = new THREE.Group();
  neck.name = 'neck';
  neck.position.set(0, 0.342, 0.010);
  chest.add(neck);

  const neckGeo = new THREE.CylinderGeometry(0.056, 0.068, 0.095, 16);
  neckGeo.scale(1.04, 1.0, 1.06);
  neckGeo.translate(0, 0.038, -0.004);
  levelSkinNormals(neckGeo, { hairline: 1, crown: 2, tilt: -0.10 }); // a little shade under the chin
  neck.add(makeMesh(neckGeo, handSkinMat, 'neckMesh'));

  const head = new THREE.Group();
  head.name = 'head';
  head.position.set(0, 0.058, 0.010);
  neck.add(head);

  const headCenterOffsetY = 0.118;

  // Merge sculpted head + sculpted ears into ONE seamless skin draw call!
  const headBaseGeo = levelSkinNormals(createSculptedHeadGeometry(THREE), { hairline: 0.055, crown: 0.105, down: 0.17, up: 0.5, tilt: 0.04 });
  headBaseGeo.translate(0, headCenterOffsetY, 0);
  const earLGeo = createEarGeometry(THREE, 1);
  earLGeo.translate(0.084, headCenterOffsetY - 0.004, -0.006);
  const earRGeo = createEarGeometry(THREE, -1);
  earRGeo.translate(-0.084, headCenterOffsetY - 0.004, -0.006);
  head.add(makeMesh(mergeGeometries(THREE, [headBaseGeo, earLGeo, earRGeo]), skinMat, 'headMesh'));

  // Subtle refined natural lip line (sleek executive smile, zero thick capsule bar!)
  const upperLipGeo = new THREE.CapsuleGeometry(0.0028, 0.024, 5, 8);
  upperLipGeo.rotateZ(Math.PI / 2);
  upperLipGeo.scale(1.0, 0.72, 0.75);
  upperLipGeo.translate(0, headCenterOffsetY - 0.048, 0.089);
  head.add(makeMesh(upperLipGeo, lipMat, 'upperLip'));

  // Compact articulated JAW (flush with integrated chin when closed, opens cleanly for WorkLink lip-sync!)
  const jaw = new THREE.Group();
  jaw.name = 'jaw';
  jaw.position.set(0, headCenterOffsetY - 0.042, 0.024);
  head.add(jaw);

  const lowerLipGeo = new THREE.CapsuleGeometry(0.0030, 0.021, 5, 8);
  lowerLipGeo.rotateZ(Math.PI / 2);
  lowerLipGeo.scale(1.0, 0.75, 0.78);
  lowerLipGeo.translate(0, -0.011, 0.064);
  jaw.add(makeMesh(lowerLipGeo, lipMat, 'lowerLip'));

  // Subtle teeth revealed only on wide shout/speech (zero DC when closed!)
  const upperTeeth = makeMesh(new THREE.BoxGeometry(0.024, 0.0055, 0.006), teethMat, 'upperTeeth');
  upperTeeth.position.set(0, headCenterOffsetY - 0.051, 0.085);
  upperTeeth.castShadow = false;
  upperTeeth.visible = false;
  head.add(upperTeeth);

  // The open mouth between the lips: without it the lower lip slid down over closed skin whenever he spoke
  const mouth = makeMesh(new THREE.SphereGeometry(1, 16, 10), mouthMat, 'openMouth');
  mouth.castShadow = false;
  mouth.visible = false;
  head.add(mouth);

  // EYES (merged L+R into 1 draw call; individual empty anchors kept for rig compatibility!)
  const eyeL = new THREE.Group();
  eyeL.name = 'eyeL';
  eyeL.position.set(0.033, headCenterOffsetY + 0.012, 0.084);
  const eyeR = new THREE.Group();
  eyeR.name = 'eyeR';
  eyeR.position.set(-0.033, headCenterOffsetY + 0.012, 0.084);
  head.add(eyeL, eyeR);

  const eyeGeoL = new THREE.SphereGeometry(0.0125, 14, 10);
  eyeGeoL.rotateY(-Math.PI / 2);
  eyeGeoL.translate(0.033, headCenterOffsetY + 0.012, 0.084);
  const eyeGeoR = new THREE.SphereGeometry(0.0125, 14, 10);
  eyeGeoR.rotateY(-Math.PI / 2);
  eyeGeoR.translate(-0.033, headCenterOffsetY + 0.012, 0.084);
  const eyesMesh = makeMesh(mergeGeometries(THREE, [eyeGeoL, eyeGeoR]), eyeMat, 'eyesMesh');
  eyesMesh.castShadow = false;
  head.add(eyesMesh);

  // Articulated upper eyelids (shared blink pivot -> 1 draw call!)
  const eyelidPivot = new THREE.Group();
  eyelidPivot.name = 'eyelids';
  eyelidPivot.position.set(0, headCenterOffsetY + 0.012, 0.084);
  eyelidPivot.rotation.x = -0.58;
  const lidLGeo = new THREE.SphereGeometry(0.0142, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.54);
  lidLGeo.translate(0.033, 0, 0);
  const lidRGeo = new THREE.SphereGeometry(0.0142, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.54);
  lidRGeo.translate(-0.033, 0, 0);
  const lidsMesh = makeMesh(mergeGeometries(THREE, [lidLGeo, lidRGeo]), handSkinMat, 'eyelidsMesh');
  lidsMesh.castShadow = false;
  eyelidPivot.add(lidsMesh);
  head.add(eyelidPivot);

  // Separate expressive salt-and-pepper eyebrows (allows smug asymmetric raised brow!)
  function createBrow(side) {
    const g = new THREE.Group();
    g.name = side > 0 ? 'leftBrow' : 'rightBrow';
    g.position.set(side * 0.034, headCenterOffsetY + 0.033, 0.097);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.016, -0.002, 0.004),
      new THREE.Vector3(0, 0.0035, 0.005),
      new THREE.Vector3(side * 0.018, -0.001, -0.004),
    ]);
    const mesh = makeMesh(new THREE.TubeGeometry(curve, 7, 0.0038, 6, false), browMat);
    mesh.castShadow = false;
    g.add(mesh);
    return g;
  }
  const leftBrow = createBrow(1);
  const rightBrow = createBrow(-1);
  head.add(leftBrow, rightBrow);

  // SIGNATURE FULL SWEPT SILVER-WHITE EXECUTIVE HAIR (1 merged draw call!)
  const hair = new THREE.Group();
  hair.name = 'hair';
  hair.position.set(0, headCenterOffsetY, 0);
  hair.add(makeMesh(createLayeredHairGeometry(THREE), hairMat, 'silverHairMesh'));
  head.add(hair);

  // SIGNATURE RIMLESS RECTANGULAR GLASSES (+12% bolder rectangular silhouette, flush on nose bridge!)
  const glasses = new THREE.Group();
  glasses.name = 'glasses';
  glasses.position.set(0, headCenterOffsetY + 0.011, 0.112);
  head.add(glasses);

  const lensShape = new THREE.Shape();
  const lw = 0.0268;
  const lh = 0.0148;
  const lr = 0.0046;
  lensShape.moveTo(-lw + lr, -lh);
  lensShape.lineTo(lw - lr, -lh);
  lensShape.quadraticCurveTo(lw, -lh, lw, -lh + lr);
  lensShape.lineTo(lw, lh - lr);
  lensShape.quadraticCurveTo(lw, lh, lw - lr, lh);
  lensShape.lineTo(-lw + lr, lh);
  lensShape.quadraticCurveTo(-lw, lh, -lw, lh - lr);
  lensShape.lineTo(-lw, -lh + lr);
  lensShape.quadraticCurveTo(-lw, -lh, -lw + lr, -lh);

  const lensGeoL = new THREE.ExtrudeGeometry(lensShape, {
    depth: 0.0020,
    bevelEnabled: true,
    bevelThickness: 0.0005,
    bevelSize: 0.0005,
    bevelSegments: 2,
  });
  lensGeoL.rotateY(0.08);
  lensGeoL.translate(0.036, 0, 0);

  const lensGeoR = new THREE.ExtrudeGeometry(lensShape, {
    depth: 0.0020,
    bevelEnabled: true,
    bevelThickness: 0.0005,
    bevelSize: 0.0005,
    bevelSegments: 2,
  });
  lensGeoR.rotateY(-0.08);
  lensGeoR.translate(-0.036, 0, 0);

  const lensesMesh = makeMesh(mergeGeometries(THREE, [lensGeoL, lensGeoR]), glassesLensMat, 'glassesLenses');
  lensesMesh.castShadow = false;
  glasses.add(lensesMesh);

  // Brushed titanium bridge + nose pads + crisp top-rim micro-bar + curved temple arms!
  const frameParts = [];
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.010, 0.003, 0.000),
    new THREE.Vector3(0, 0.006, 0.0025),
    new THREE.Vector3(0.010, 0.003, 0.000),
  ]);
  frameParts.push(new THREE.TubeGeometry(bridgeCurve, 8, 0.0019, 6, false));

  for (const side of [-1, 1]) {
    const padCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.010, 0.002, 0.000),
      new THREE.Vector3(side * 0.009, -0.004, -0.008),
    ]);
    frameParts.push(new THREE.TubeGeometry(padCurve, 4, 0.0012, 5, false));

    const topBar = new THREE.BoxGeometry(0.052, 0.0025, 0.0028);
    topBar.rotateY(side * 0.08);
    topBar.translate(side * 0.036, lh + 0.0005, 0.0008);
    frameParts.push(topBar);

    const lug = new THREE.BoxGeometry(0.011, 0.0038, 0.0038);
    lug.translate(side * 0.066, 0.003, -0.003);
    frameParts.push(lug);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.069, 0.003, -0.004),
      new THREE.Vector3(side * 0.085, 0.002, -0.055),
      new THREE.Vector3(side * 0.088, 0.000, -0.112),
      new THREE.Vector3(side * 0.085, -0.019, -0.130),
    ]);
    frameParts.push(new THREE.TubeGeometry(armCurve, 10, 0.0019, 6, false));
  }
  const glassesFrameMesh = makeMesh(mergeGeometries(THREE, frameParts), hardwareMat, 'glassesFrame');
  glassesFrameMesh.castShadow = false;
  glasses.add(glassesFrameMesh);

  // Combined Anime-Soulslike Diagonal Specular Glint mesh (hidden when idle -> 0 DC when inactive!)
  const glintGeoL = new THREE.PlaneGeometry(0.012, 0.032);
  glintGeoL.rotateZ(-0.45);
  glintGeoL.translate(0.033, 0, 0.0042);
  const glintGeoR = new THREE.PlaneGeometry(0.012, 0.032);
  glintGeoR.rotateZ(-0.45);
  glintGeoR.translate(-0.033, 0, 0.0042);
  const glassesGlints = new THREE.Mesh(mergeGeometries(THREE, [glintGeoL, glintGeoR]), glassesGlintMat);
  glassesGlints.name = 'glassesGlints';
  glassesGlints.visible = false;
  glasses.add(glassesGlints);

  const glassesCenterSocket = new THREE.Group();
  glassesCenterSocket.name = 'glassesCenter';
  glassesCenterSocket.position.set(0, 0, 0.01);
  glasses.add(glassesCenterSocket);

  const headTopSocket = new THREE.Group();
  headTopSocket.name = 'headTop';
  headTopSocket.position.set(0, headCenterOffsetY + 0.16, 0);
  head.add(headTopSocket);

  // -------------------------------------------------------------------------
  // ARMS — SLEEK TAILORED CAFÉ-RACER SHOULDERS, QUILTED UPPER SLEEVES & HANDS
  // -------------------------------------------------------------------------
  function buildArm(side) {
    const isLeft = side > 0;
    const tag = isLeft ? 'L' : 'R';

    const shoulder = new THREE.Group();
    shoulder.name = `shoulder${tag}`;
    // Tucked smoothly into sculpted chest/trapezius curve (broad tailored silhouette, zero football pads!)
    shoulder.position.set(side * 0.228, 0.296, 0.0);
    chest.add(shoulder);

    const upperArm = new THREE.Group();
    upperArm.name = `upperArm${tag}`;
    upperArm.position.set(side * 0.022, -0.010, 0);
    shoulder.add(upperArm);

    // Merged flush tailored deltoid shoulder + diamond-quilted upper moto sleeve + elbow -> 1 DC per arm!
    const upperParts = [];
    const deltoidCap = new THREE.SphereGeometry(0.064, 14, 12);
    deltoidCap.scale(0.88, 0.62, 0.90);
    deltoidCap.translate(-side * 0.012, -0.014, 0);
    upperParts.push(deltoidCap);
    upperParts.push(createLimbGeometry(THREE, 0.285, 0.062, 0.058, 0.051, 'y', -1));
    const elbowGeo = new THREE.SphereGeometry(0.052, 12, 10);
    elbowGeo.translate(0, -0.285, 0);
    upperParts.push(elbowGeo);
    upperArm.add(makeMesh(mergeGeometries(THREE, upperParts), quiltedLeatherMat, `upperSleeve${tag}`));

    const forearm = new THREE.Group();
    forearm.name = `forearm${tag}`;
    forearm.position.set(0, -0.285, 0);
    upperArm.add(forearm);

    // Merged smooth leather forearm + biker cuff -> 1 DC per arm
    const foreParts = [];
    foreParts.push(createLimbGeometry(THREE, 0.258, 0.052, 0.047, 0.039, 'y', -1));
    const cuffBand = new THREE.CylinderGeometry(0.042, 0.040, 0.034, 14);
    cuffBand.translate(0, -0.240, 0);
    foreParts.push(cuffBand);
    forearm.add(makeMesh(mergeGeometries(THREE, foreParts), leatherMat, `foreSleeve${tag}`));

    // Cuff hardware (+ sleek titanium smartwatch bezel/strap on Left wrist merged into 1 hardware DC!)
    const foreHardwareParts = [];
    const cuffZip = new THREE.BoxGeometry(0.0075, 0.074, 0.008);
    cuffZip.translate(side * 0.038, -0.208, -0.014);
    foreHardwareParts.push(cuffZip);

    let watchScreen = null;
    if (isLeft) {
      const strap = new THREE.TorusGeometry(0.040, 0.0055, 7, 16);
      strap.rotateX(Math.PI / 2);
      strap.translate(0.009, -0.250, 0.015);
      foreHardwareParts.push(strap);

      const bezel = new THREE.BoxGeometry(0.030, 0.036, 0.010);
      bezel.rotateY(0.72);
      bezel.translate(0.036, -0.250, 0.036);
      foreHardwareParts.push(bezel);

      watchScreen = makeMesh(new THREE.PlaneGeometry(0.024, 0.029), watchScreenMat, 'watchScreen');
      watchScreen.position.set(0.0405, -0.250, 0.0405);
      watchScreen.rotation.y = 0.72;
      watchScreen.castShadow = false;
      forearm.add(watchScreen);
    }
    forearm.add(makeMesh(mergeGeometries(THREE, foreHardwareParts), hardwareMat, `foreHardware${tag}`));

    // ARTICULATED EXECUTIVE HAND (merged palm+thumb = 1 DC; right hand also has independent index for keynote pointing!)
    const hand = new THREE.Group();
    hand.name = `hand${tag}`;
    hand.position.set(0, -0.260, 0);
    forearm.add(hand);

    const palmParts = [];
    const palmGeo = new THREE.BoxGeometry(0.030, 0.078, 0.068);
    palmGeo.translate(0, -0.040, 0.004);
    palmParts.push(palmGeo);

    const thumbGeo = new THREE.CapsuleGeometry(0.009, 0.036, 5, 8);
    thumbGeo.rotateX(0.45);
    thumbGeo.rotateZ(-side * 0.25);
    thumbGeo.translate(-side * 0.014, -0.052, 0.040);
    palmParts.push(thumbGeo);
    hand.add(makeMesh(mergeGeometries(THREE, palmParts), handSkinMat, `palm${tag}`));

    const indexPivot = new THREE.Group();
    indexPivot.name = `indexFinger${tag}`;
    indexPivot.position.set(0, -0.076, 0.024);

    const fingersPivot = new THREE.Group();
    fingersPivot.name = `fingers${tag}`;
    fingersPivot.position.set(0, -0.076, -0.008);

    if (!isLeft) {
      // Right hand: independent index finger for iconic accusing keynote / "You're Fired" point!
      const indexGeo = new THREE.CapsuleGeometry(0.0074, 0.044, 5, 8);
      indexGeo.translate(0, -0.026, 0);
      indexPivot.add(makeMesh(indexGeo, handSkinMat, 'indexRMesh'));
      hand.add(indexPivot);

      const fingerParts = [];
      for (const f of [
        { z: 0.013, len: 0.048, r: 0.0074 },
        { z: -0.004, len: 0.044, r: 0.0071 },
        { z: -0.020, len: 0.036, r: 0.0065 },
      ]) {
        const fg = new THREE.CapsuleGeometry(f.r, f.len, 5, 8);
        fg.translate(0, -f.len * 0.5 - 0.005, f.z);
        fingerParts.push(fg);
      }
      fingersPivot.add(makeMesh(mergeGeometries(THREE, fingerParts), handSkinMat, 'fingersRMesh'));
      hand.add(fingersPivot);
    } else {
      // Left hand: all 4 fingers merged in fingersPivot -> saves 1 DC while curling smoothly for fist/grip/open!
      hand.add(indexPivot);
      const fingerParts = [];
      for (const f of [
        { z: 0.030, len: 0.044, r: 0.0074 },
        { z: 0.013, len: 0.048, r: 0.0074 },
        { z: -0.004, len: 0.044, r: 0.0071 },
        { z: -0.020, len: 0.036, r: 0.0065 },
      ]) {
        const fg = new THREE.CapsuleGeometry(f.r, f.len, 5, 8);
        fg.translate(0, -f.len * 0.5 - 0.005, f.z);
        fingerParts.push(fg);
      }
      fingersPivot.add(makeMesh(mergeGeometries(THREE, fingerParts), handSkinMat, 'fingersLMesh'));
      hand.add(fingersPivot);
    }

    const weaponSocket = new THREE.Group();
    weaponSocket.name = `weaponSocket${tag}`;
    weaponSocket.position.set(-side * 0.020, -0.064, 0.020);
    hand.add(weaponSocket);

    return { shoulder, upperArm, forearm, hand, indexPivot, fingersPivot, weaponSocket, watchScreen };
  }

  const armBuildL = buildArm(1);
  const armBuildR = buildArm(-1);

  // Natural confident billionaire resting pose (relaxed elbows + pronated palms resting cleanly over armrests!)
  const REST_POSE = {
    upperArmL: [-0.20, 0.0, 0.16],
    forearmL: [-1.14, -0.12, -0.10],
    upperArmR: [-0.20, 0.0, -0.16],
    forearmR: [-1.14, 0.12, 0.10],
    handL: [0.06, 0.0, -0.52],
    handR: [0.06, 0.0, 0.52],
  };
  armBuildL.upperArm.rotation.set(...REST_POSE.upperArmL);
  armBuildL.forearm.rotation.set(...REST_POSE.forearmL);
  armBuildL.hand.rotation.set(...REST_POSE.handL);
  armBuildR.upperArm.rotation.set(...REST_POSE.upperArmR);
  armBuildR.forearm.rotation.set(...REST_POSE.forearmR);
  armBuildR.hand.rotation.set(...REST_POSE.handR);

  // -------------------------------------------------------------------------
  // LEGS & FOOTWEAR (Seated default resting on Y=0 cushion, soles kissing marble!)
  // -------------------------------------------------------------------------
  function buildLeg(side) {
    const tag = side > 0 ? 'L' : 'R';

    const thigh = new THREE.Group();
    thigh.name = `thigh${tag}`;
    thigh.position.set(side * 0.106, -0.010, 0.040);
    pelvis.add(thigh);

    const thighParts = [];
    const thighGeo = createLimbGeometry(THREE, 0.435, 0.092, 0.082, 0.066, 'z', 1);
    thighGeo.scale(1.0, 0.88, 1.0);
    thighGeo.rotateY(side * 0.07);
    thighParts.push(thighGeo);
    const kneeGeo = new THREE.SphereGeometry(0.064, 12, 10);
    kneeGeo.translate(side * 0.032, -0.005, 0.435);
    thighParts.push(kneeGeo);
    thigh.add(makeMesh(mergeGeometries(THREE, thighParts), trousersMat, `thighMesh${tag}`));

    const shin = new THREE.Group();
    shin.name = `shin${tag}`;
    shin.position.set(side * 0.032, -0.010, 0.435);
    thigh.add(shin);

    const shinGeo = createLimbGeometry(THREE, 0.438, 0.064, 0.056, 0.047, 'y', -1);
    shinGeo.rotateX(-0.08);
    shin.add(makeMesh(shinGeo, trousersMat, `shinMesh${tag}`));

    const foot = new THREE.Group();
    foot.name = `foot${tag}`;
    foot.position.set(0, -0.438, 0.036);
    shin.add(foot);

    const shoeGeo = createFootwearGeometry(THREE);
    shoeGeo.rotateY(side * 0.08);
    foot.add(makeMesh(shoeGeo, footwearMat, `shoe${tag}`));

    return { thigh, shin, foot };
  }

  const legBuildL = buildLeg(1);
  const legBuildR = buildLeg(-1);

  // -------------------------------------------------------------------------
  // 4. Unified Rig Maps (.joints [@23] + .parts [@19] + .sockets)
  // -------------------------------------------------------------------------
  const joints = {
    root,
    pelvis,
    hips: pelvis,
    spine,
    torso: spine,
    chest,
    neck,
    head,
    jaw,
    glasses,
    glassesGlintL: glassesGlints,
    glassesGlintR: glassesGlints,
    hair,
    collar,
    lapelL,
    lapelR,
    zipper: zipperMesh,
    leftBrow,
    rightBrow,
    eyelidL: eyelidPivot,
    eyelidR: eyelidPivot,
    eyeL,
    eyeR,
    shoulderL: armBuildL.shoulder,
    shoulderR: armBuildR.shoulder,
    upperArmL: armBuildL.upperArm,
    upperArmR: armBuildR.upperArm,
    armL: armBuildL.upperArm,
    armR: armBuildR.upperArm,
    forearmL: armBuildL.forearm,
    forearmR: armBuildR.forearm,
    handL: armBuildL.hand,
    handR: armBuildR.hand,
    thighL: legBuildL.thigh,
    thighR: legBuildR.thigh,
    legL: legBuildL.thigh,
    legR: legBuildR.thigh,
    shinL: legBuildL.shin,
    shinR: legBuildR.shin,
    footL: legBuildL.foot,
    footR: legBuildR.foot,
    weaponSocketL: armBuildL.weaponSocket,
    weaponSocketR: armBuildR.weaponSocket,
    weaponMountL: armBuildL.weaponSocket,
    weaponMountR: armBuildR.weaponSocket,
    ovenPropSocket,
  };

  const parts = {
    root,
    hips: pelvis,
    pelvis,
    torso: spine,
    spine,
    chest,
    neck,
    head,
    jaw,
    glasses,
    hair,
    collar,
    lapelL,
    lapelR,
    shoulderL: armBuildL.shoulder,
    shoulderR: armBuildR.shoulder,
    armL: armBuildL.upperArm,
    upperArmL: armBuildL.upperArm,
    forearmL: armBuildL.forearm,
    handL: armBuildL.hand,
    armR: armBuildR.upperArm,
    upperArmR: armBuildR.upperArm,
    forearmR: armBuildR.forearm,
    handR: armBuildR.hand,
    legL: legBuildL.thigh,
    thighL: legBuildL.thigh,
    shinL: legBuildL.shin,
    footL: legBuildL.foot,
    legR: legBuildR.thigh,
    thighR: legBuildR.thigh,
    shinR: legBuildR.shin,
    footR: legBuildR.foot,
    weaponMountL: armBuildL.weaponSocket,
    weaponMountR: armBuildR.weaponSocket,
    ovenPropSocket,
  };

  const sockets = {
    weaponSocketL: armBuildL.weaponSocket,
    weaponSocketR: armBuildR.weaponSocket,
    weaponMountL: armBuildL.weaponSocket,
    weaponMountR: armBuildR.weaponSocket,
    ovenPropSocket,
    glassesCenter: glassesCenterSocket,
    chestCore: chestCoreSocket,
    headTop: headTopSocket,
  };

  // -------------------------------------------------------------------------
  // 5. Reactive Visual State, Expressions, Lip-Sync, Overheat & Glint Hooks
  // -------------------------------------------------------------------------
  const animState = {
    time: 0,
    expression: 'keynote',
    lipSyncTarget: 0,
    lipSyncCurrent: 0,
    overheat: 0,
    damageFlash: 0,
    poiseBroken: false,
    transformProgress: 0,
    slumped: 0,
    blinkTimer: 2.4,
    blinkDuration: 0,
    glintTimer: 0,
    glintDuration: 0.42,
    glintIntensity: 0,
    glassesBaseZ: 0,
  };

  const EXPRESSIONS = {
    keynote: { browLY: 0.002, browRY: 0.001, browLZ: 0.04, browRZ: -0.04, lid: -0.58, jawBias: 0.01 },
    smug: { browLY: 0.006, browRY: -0.002, browLZ: 0.14, browRZ: 0.08, lid: -0.42, jawBias: 0.01 },
    focused: { browLY: -0.004, browRY: -0.004, browLZ: -0.22, browRZ: 0.22, lid: -0.34, jawBias: 0.0 },
    angry: { browLY: -0.007, browRY: -0.007, browLZ: -0.34, browRZ: 0.34, lid: -0.28, jawBias: 0.10 },
    overclock: { browLY: -0.006, browRY: -0.006, browLZ: -0.30, browRZ: 0.30, lid: -0.72, jawBias: 0.14 },
    shock: { browLY: 0.009, browRY: 0.009, browLZ: 0.16, browRZ: -0.16, lid: -0.82, jawBias: 0.22 },
    slumped: { browLY: -0.003, browRY: -0.005, browLZ: 0.18, browRZ: -0.14, lid: -0.14, jawBias: 0.12 },
  };

  const baseBrowY = headCenterOffsetY + 0.033;

  function applyFacialRig() {
    const preset = EXPRESSIONS[animState.expression] || EXPRESSIONS.keynote;
    leftBrow.position.y = baseBrowY + preset.browLY;
    rightBrow.position.y = baseBrowY + preset.browRY;
    leftBrow.rotation.z = preset.browLZ;
    rightBrow.rotation.z = preset.browRZ;

    const blinkClose = animState.blinkDuration > 0 ? Math.sin(animState.blinkDuration * Math.PI) * 0.72 : 0;
    eyelidPivot.rotation.x = Math.min(0.18, preset.lid + blinkClose);

    const jawOpen = clamp(preset.jawBias + animState.lipSyncCurrent * 0.30, 0, 0.42);
    jaw.rotation.x = jawOpen;
    upperTeeth.visible = jawOpen > 0.14;
    mouth.visible = jawOpen > 0.05;
    if (mouth.visible) {
      const top = -0.0475;
      const low = -0.043 - 0.011 * Math.cos(jawOpen) - 0.064 * Math.sin(jawOpen);
      mouth.position.set(0, headCenterOffsetY + (top + low) * 0.5, 0.0826 - 0.012 * jawOpen);
      mouth.rotation.x = jawOpen * 1.25;
      mouth.scale.set(0.0146 - 0.004 * jawOpen, (top - low) * 0.5, 0.0040);
    }
  }

  function setExpression(name = 'keynote') {
    animState.expression = EXPRESSIONS[name] ? name : 'keynote';
    applyFacialRig();
  }

  function setLipSync(energy = 0) {
    animState.lipSyncTarget = clamp(Number(energy) || 0, 0, 1);
  }

  function setHandPose(side = 'both', pose = 'open') {
    const targets = [];
    if (side === 'L' || side === 'left' || side === 'both') targets.push({ build: armBuildL, s: 1 });
    if (side === 'R' || side === 'right' || side === 'both') targets.push({ build: armBuildR, s: -1 });

    for (const { build, s } of targets) {
      if (pose === 'fist') {
        build.indexPivot.rotation.z = -s * 1.45;
        build.fingersPivot.rotation.z = -s * 1.55;
      } else if (pose === 'point') {
        build.indexPivot.rotation.z = 0.0;
        build.fingersPivot.rotation.z = -s * 1.45;
      } else if (pose === 'grip') {
        build.indexPivot.rotation.z = -s * 1.05;
        build.fingersPivot.rotation.z = -s * 1.15;
      } else {
        build.indexPivot.rotation.z = -s * 0.14;
        build.fingersPivot.rotation.z = -s * 0.22;
      }
    }
  }

  function applySurfaceEmissives() {
    const pulse = 0.88 + 0.1 * Math.sin(animState.time * 3.5);
    const heat = clamp(Math.max(animState.overheat, animState.transformProgress), 0, 1);
    const tProg = animState.transformProgress;
    const dmg = animState.damageFlash;
    const heatGlow = heat > 0.02 ? Math.pow(heat, 1.35) * (1.8 + tProg * 2.4) * pulse : 0.0;
    // Preserve permanent shiny KeyPulse '25 vault upgrade glow applied by market-hud.js!
    const vaultBaseGlow = leatherMat.metalness >= 0.4 ? 0.25 : 0.0;

    if (dmg > 0.02) {
      leatherMat.emissive.setHex(0xff9a52);
      leatherMat.emissiveIntensity = Math.max(heatGlow, vaultBaseGlow, dmg * 0.95);
      quiltedLeatherMat.emissive.setHex(0xffb46e);
      quiltedLeatherMat.emissiveIntensity = Math.max(heatGlow * 1.25, vaultBaseGlow, dmg * 1.05);
      skinMat.emissive.setHex(0xff7248).multiplyScalar(dmg * 0.42).add(skinFill);
    } else {
      const emeraldHex = tProg > 0.55 ? 0x00f0a8 : 0x4cff1a;
      leatherMat.emissive.setHex(emeraldHex);
      leatherMat.emissiveIntensity = Math.max(vaultBaseGlow, heatGlow * 0.85);
      quiltedLeatherMat.emissive.setHex(emeraldHex);
      quiltedLeatherMat.emissiveIntensity = Math.max(vaultBaseGlow, heatGlow * 1.25);
      skinMat.emissive.copy(skinFill);
    }

    glassesLensMat.emissive.setHex(tProg > 0.5 ? 0x00f0a8 : 0x4cff1a);
    glassesLensMat.emissiveIntensity = 0.05 + heat * 0.95 + tProg * 2.1;
    glassesLensMat.opacity = clamp(0.16 + heat * 0.24 + tProg * 0.48, 0.14, 0.88);

    watchScreenMat.emissiveIntensity = 0.95 + 0.35 * Math.sin(animState.time * 3.0) + heat * 0.8;
    emeraldAccentMat.emissiveIntensity = 1.3 + heat * 1.6 + tProg * 2.0;
  }

  function setOverheat(level = 0) {
    animState.overheat = clamp(Number(level) || 0, 0, 1);
    applySurfaceEmissives();
  }

  function setDamageFlash(intensity = 0) {
    animState.damageFlash = clamp(Number(intensity) || 0, 0, 1);
    applySurfaceEmissives();
  }

  function setPoiseBreak(broken = false) {
    animState.poiseBroken = Boolean(broken);
    if (animState.poiseBroken) {
      animState.glassesBaseZ = 0.15;
      glasses.position.y = headCenterOffsetY + 0.006;
      setExpression('shock');
    } else {
      animState.glassesBaseZ = 0;
      glasses.position.y = headCenterOffsetY + 0.011;
      if (animState.expression === 'shock') setExpression('focused');
    }
    glasses.rotation.z = animState.glassesBaseZ;
  }

  function setTransformProgress(progress = 0) {
    animState.transformProgress = clamp(Number(progress) || 0, 0, 1);
    if (animState.transformProgress > 0.25) {
      setExpression('overclock');
      triggerGlassesGlint(0.95, 0x4cff1a);
    }
    applySurfaceEmissives();
  }

  function setSlumped(amount = 0) {
    const t = clamp(Number(amount) || 0, 0, 1);
    animState.slumped = t;
    if (t > 0.01) {
      spine.rotation.x = t * 0.42;
      chest.rotation.x = t * 0.28;
      chest.rotation.z = t * 0.18;
      neck.rotation.x = t * 0.34;
      head.rotation.z = -t * 0.26;
      glasses.rotation.z = t * 0.22;
      glasses.position.y = headCenterOffsetY + 0.011 - t * 0.011;
      armBuildL.upperArm.rotation.set(0.12 * t, 0, 0.26);
      armBuildL.forearm.rotation.set(-0.28, 0, 0);
      armBuildR.upperArm.rotation.set(0.18 * t, 0, -0.30);
      armBuildR.forearm.rotation.set(-0.22, 0, 0);
      setExpression('slumped');
      setHandPose('both', 'open');
    } else {
      spine.rotation.set(0, 0, 0);
      chest.rotation.set(0, 0, 0);
      neck.rotation.set(0, 0, 0);
      head.rotation.set(0, 0, 0);
      glasses.rotation.z = animState.glassesBaseZ;
      glasses.position.y = headCenterOffsetY + 0.011;
      armBuildL.upperArm.rotation.set(...REST_POSE.upperArmL);
      armBuildL.forearm.rotation.set(...REST_POSE.forearmL);
      armBuildR.upperArm.rotation.set(...REST_POSE.upperArmR);
      armBuildR.forearm.rotation.set(...REST_POSE.forearmR);
      setExpression('keynote');
    }
  }

  function triggerGlassesGlint(intensity = 1.0, hexColor = 0xe4fff0) {
    animState.glintTimer = animState.glintDuration;
    animState.glintIntensity = clamp(Number(intensity) || 1.0, 0, 1.5);
    glassesGlintMat.color.setHex(hexColor);
    glassesGlints.visible = true;
  }

  function getSocketWorldPos(name, outVec3) {
    const target = outVec3 || new THREE.Vector3();
    const node = sockets[name] || joints[name];
    if (!node) return target.set(0, 0, 0);
    root.updateMatrixWorld(true);
    return node.getWorldPosition(target);
  }

  function updateVisual(dt = 0.016, state = null) {
    const safeDt = clamp(Number(dt) || 0, 0, 0.1);
    animState.time += safeDt;

    if (state && typeof state === 'object') {
      if (state.overheat !== undefined) animState.overheat = clamp(state.overheat, 0, 1);
      else if (state.heat !== undefined) animState.overheat = clamp(state.heat / (state.maxHeat || 100), 0, 1);

      if (state.damageFlash !== undefined) animState.damageFlash = clamp(state.damageFlash, 0, 1);
      if (state.poiseBroken !== undefined && Boolean(state.poiseBroken) !== animState.poiseBroken) {
        setPoiseBreak(Boolean(state.poiseBroken));
      }
      if (state.speechEnergy !== undefined) setLipSync(state.speechEnergy);
      else if (state.lipSync !== undefined) setLipSync(state.lipSync);

      if (state.expression && state.expression !== animState.expression) {
        setExpression(state.expression);
      }
      if (state.transformProgress !== undefined) {
        animState.transformProgress = clamp(state.transformProgress, 0, 1);
      }
      if (state.triggerGlint) {
        triggerGlassesGlint(1.0, state.glintColor || 0x4cff1a);
      }
    } else if (animState.damageFlash > 0) {
      animState.damageFlash = Math.max(0, animState.damageFlash - safeDt * 5.2);
    }

    animState.lipSyncCurrent += (animState.lipSyncTarget - animState.lipSyncCurrent) * Math.min(1, safeDt * 22);

    if (animState.blinkDuration > 0) {
      animState.blinkDuration = Math.max(0, animState.blinkDuration - safeDt * 7.5);
    } else {
      animState.blinkTimer -= safeDt;
      if (animState.blinkTimer <= 0) {
        animState.blinkDuration = 1.0;
        animState.blinkTimer = 2.8 + (Math.sin(animState.time * 13.7) * 0.5 + 0.5) * 3.0;
      }
    }

    const breath = Math.sin(animState.time * 2.1);
    chest.scale.set(1 + breath * 0.005, 1 + breath * 0.007, 1 + breath * 0.009);

    if (animState.glintTimer > 0) {
      animState.glintTimer = Math.max(0, animState.glintTimer - safeDt);
      const u = 1.0 - animState.glintTimer / animState.glintDuration;
      const sweep = -0.020 + u * 0.040;
      const alpha = Math.sin(u * Math.PI) * animState.glintIntensity * 0.92;
      glassesGlintMat.opacity = clamp(alpha, 0, 1);
      glassesGlints.position.x = sweep;
      glassesGlints.visible = alpha > 0.01;
    } else if (glassesGlints.visible) {
      glassesGlintMat.opacity = 0;
      glassesGlints.visible = false;
    }

    const targetGlassZ = animState.slumped > 0.01 ? animState.slumped * 0.22 : animState.glassesBaseZ;
    glasses.rotation.z += (targetGlassZ - glasses.rotation.z) * Math.min(1, safeDt * 12);

    applyFacialRig();
    applySurfaceEmissives();
  }

  // Vault Jacket Variant selector ("KeyPulse '22 Matte" / "'24 Glossy Scale" / "'26 Thermal-Weave")
  function setJacketVariant(variant = 'classic') {
    if (variant === 'matte' || variant === 'keypulse22') {
      leatherMat.color.setHex(0x16181e);
      leatherMat.clearcoat = 0.22;
      leatherMat.roughness = 0.44;
      quiltedLeatherMat.color.setHex(0x1c1f27);
      quiltedLeatherMat.clearcoat = 0.28;
    } else if (variant === 'thermal' || variant === 'keypulse26') {
      leatherMat.color.setHex(0x181f1d);
      leatherMat.clearcoat = 0.72;
      leatherMat.roughness = 0.22;
      quiltedLeatherMat.color.setHex(0x1d2925);
      quiltedLeatherMat.clearcoat = 0.80;
    } else {
      // Classic Glossy Keynote Calfskin/Scale
      leatherMat.color.setHex(0x1a1d24);
      leatherMat.clearcoat = 0.56;
      leatherMat.roughness = 0.28;
      quiltedLeatherMat.color.setHex(0x222630);
      quiltedLeatherMat.clearcoat = 0.68;
    }
  }

  function dispose() {
    root.traverse((obj) => {
      if (obj.isMesh && obj.geometry) {
        obj.geometry.dispose();
      }
    });
    for (const m of allMaterials) m.dispose();
    for (const t of allTextures) t.dispose();
  }

  setHandPose('both', 'open');
  applyFacialRig();

  return {
    group: root,
    parts,
    joints,
    sockets,
    restPose: REST_POSE,
    metrics: P1_METRICS,
    materials: {
      leather: leatherMat,
      quiltedLeather: quiltedLeatherMat,
      crewneck: crewneckMat,
      trousers: trousersMat,
      footwear: footwearMat,
      skin: skinMat,
      hair: hairMat,
      hardware: hardwareMat,
      glassesLens: glassesLensMat,
      emeraldAccent: emeraldAccentMat,
    },
    textures: allTextures,
    updateVisual,
    setExpression,
    setLipSync,
    setHandPose,
    setOverheat,
    setDamageFlash,
    setPoiseBreak,
    setTransformProgress,
    setSlumped,
    applyDefeatSlump: setSlumped,
    setJacketVariant,
    triggerGlassesGlint,
    getSocketWorldPos,
    dispose,
  };
}

export const createJettMercerModel = createBossP1Model;
export default createBossP1Model;
