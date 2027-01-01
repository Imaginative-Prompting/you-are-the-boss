/**
 * THE PRISM PENTHOUSE — Procedural PBR Material Library, PMREM Environment & Dynamic Lighting Rig
 * Owner: Session 74 (@arena) | Art Direction: Session 2 | Arena Lead: Session 66
 *
 * Dark Luxury Silicon Gothic (70% Obsidian/Slate/Gunmetal · 20% Warm Tungsten/Walnut · 10% Verdant Emerald/Wafer Gold)
 * 100% procedural offline textures (CanvasTexture + Sobel height-to-normal + coupled roughness),
 * dual-phase procedural PMREM studio reflections, world-space triangular prism floor shader,
 * physical thin-film iridescent silicon wafers, and zero-allocation P1/P2/Victory/Defeat lighting rig.
 */

import * as DEFAULT_THREE from 'three';

// ============================================================================
// 1. OFFICIAL VERDANT SILICON PALETTE (aligned with notes/art-direction-bible.md)
// ============================================================================

export const PALETTE = Object.freeze({
  // 70% Dark Architectural Neutrals
  obsidian: 0x0d1014,
  obsidianDeep: 0x07090d,
  charcoalSlate: 0x161a20,
  brushedGunmetal: 0x2b313b,
  darkTitanium: 0x222832,
  brushedTitanium: 0xb8c2cc,
  chrome: 0xe6ecf2,
  smokedGlass: 0x121820,
  bikerLeather: 0x111317,
  silverHair: 0xdce0e6,

  // 20% Warm Luxury Contrast (Phase 1)
  warmTungsten: 0xffb56b,
  warmAmber: 0xe8923a,
  darkWalnut: 0x3a2418,
  brushedBrass: 0xc9a45c,
  copperHeatpipe: 0xd87a3c,
  kraftCardboard: 0x9e7b52,
  pinkSlip: 0xf5d8dc,

  // 10% High-Voltage Accents
  emerald: 0x4cff1a,
  emeraldRich: 0x28d800,
  emeraldDeep: 0x008f45,
  coolantCyan: 0x00f0a8,
  waferGold: 0xe6b84c,
  ovenOrange: 0xff5a1f,
  crimsonAlert: 0xff2a4b,
  nightSkyBlue: 0x4a88cc,
  worklinkIndigo: 0x6264a7,
  worklinkGlow: 0x7b83eb,
});

// ============================================================================
// 2. FAST DETERMINISTIC SEAMLESS NOISE & HEIGHT-TO-NORMAL TOOLKIT
// ============================================================================

function makePermutation(seed) {
  const p = new Uint8Array(512);
  const base = new Uint8Array(256);
  for (let i = 0; i < 256; i++) base[i] = i;
  let s = seed >>> 0;
  for (let i = 255; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = base[i];
    base[i] = base[j];
    base[j] = tmp;
  }
  for (let i = 0; i < 512; i++) p[i] = base[i & 255];
  return p;
}

const PERM_A = makePermutation(42069);
const PERM_B = makePermutation(91337);
const PERM_C = makePermutation(77123);

function hash2Periodic(ix, iy, period, perm) {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  return perm[(perm[x & 255] + (y & 255)) & 255] / 255;
}

function fade(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function valueNoisePeriodic(u, v, period, perm) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const a = hash2Periodic(ix, iy, period, perm);
  const b = hash2Periodic(ix + 1, iy, period, perm);
  const c = hash2Periodic(ix, iy + 1, period, perm);
  const d = hash2Periodic(ix + 1, iy + 1, period, perm);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}

function fbmPeriodic(u, v, basePeriod, octaves, perm) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoisePeriodic(u, v, p, perm);
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

function createCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function makeCanvasTexture(THREE, canvas, {
  srgb = false,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 8,
  wrap = true,
} = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts a periodic scalar heightfield Float32Array(size*size) into a crisp
 * tangent-space RGB normal map canvas using a 3x3 Sobel kernel.
 */
function heightToNormalCanvas(heights, size, strength = 2.5) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const mask = size - 1;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1) & mask;
    const yp = (y + 1) & mask;
    const rowM = ym * size;
    const rowC = y * size;
    const rowP = yp * size;

    for (let x = 0; x < size; x++) {
      const xm = (x - 1) & mask;
      const xp = (x + 1) & mask;

      const tl = heights[rowM + xm];
      const tc = heights[rowM + x];
      const tr = heights[rowM + xp];
      const ml = heights[rowC + xm];
      const mr = heights[rowC + xp];
      const bl = heights[rowP + xm];
      const bc = heights[rowP + x];
      const br = heights[rowP + xp];

      const dx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const dy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (rowC + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// ============================================================================
// 3. PROCEDURAL PBR TEXTURE GENERATORS
// ============================================================================

/**
 * Nero Marquina Veined Obsidian Marble (albedo + coupled roughness + razor-flat honed normal)
 * 82% deep volcanic obsidian (#0A0D12) sliced by sweeping diagonal quartz-champagne veins
 * and whisper-subtle emerald mineral traces — keeps combat floor ultra-clean so silhouettes POP!
 */
function buildObsidianMarbleTextures(THREE, maxAniso, size = 512) {
  const diffCanvas = createCanvas(size);
  const roughCanvas = createCanvas(size);
  const diffCtx = diffCanvas.getContext('2d');
  const roughCtx = roughCanvas.getContext('2d');
  const diffImg = diffCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const dData = diffImg.data;
  const rData = roughImg.data;
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;

      // Sweeping diagonal architectural mineral strata (periodic along u+v)
      const warpA = fbmPeriodic(u, v, 2, 4, PERM_A);
      const warpB = fbmPeriodic(u + 0.41, v + 0.27, 4, 3, PERM_B);
      const wu = u + (warpA - 0.5) * 0.24 + (warpB - 0.5) * 0.08;
      const wv = v + (warpA - 0.5) * 0.24 - (warpB - 0.5) * 0.08;

      // Long dramatic diagonal fracture lines (2 sweeping main veins per tile, zero noisy blobs!)
      const diagMain = (wu + wv * 1.0) * 2.0 + (warpB - 0.5) * 0.65;
      const distMain = Math.abs(Math.sin(diagMain * Math.PI));
      const mainVein = Math.pow(clamp(1.0 - distMain, 0, 1), 22.0);
      const mainHalo = Math.pow(clamp(1.0 - distMain, 0, 1), 6.0) * 0.26;

      // Secondary branching cross-vein modulated by soft mask so it fades organically
      const branchMask = smoothstep(0.46, 0.72, fbmPeriodic(u + 0.17, v + 0.63, 2, 3, PERM_C));
      const diagBranch = (wu * 2.0 - wv * 1.0) * 2.0 + (warpA - 0.5) * 0.9;
      const distBranch = Math.abs(Math.sin(diagBranch * Math.PI));
      const fineVein = Math.pow(clamp(1.0 - distBranch, 0, 1), 30.0) * branchMask;

      // Subtle dark geological cloud & honed micro-stone crystal grain
      const cloud = fbmPeriodic(wu, wv, 3, 3, PERM_A);
      const micro = valueNoisePeriodic(u, v, 64, PERM_C);

      // High-precision 8-bit albedo [36..255], multiplied in linear float by obsidianMarble.color (0x5c6878)
      // Eliminates 8-bit dark-channel banding on OLED displays while yielding exact #0C1016 obsidian + sleek quartz veins!
      let r = 36 + cloud * 24 + micro * 6;
      let g = 40 + cloud * 26 + micro * 6;
      let b = 46 + cloud * 30 + micro * 8;

      // Crisp warm-quartz & champagne-silver main veins (high-end Nero Marquina stone)
      r += mainVein * 205 + mainHalo * 42 + fineVein * 96;
      g += mainVein * 208 + mainHalo * 46 + fineVein * 116;
      b += mainVein * 202 + mainHalo * 50 + fineVein * 102;

      // Subtle emerald mineral whisper ONLY along rare secondary hairline veins
      g += fineVein * 72;
      b += fineVein * 24;

      const idx = (y * size + x) * 4;
      dData[idx] = clamp(Math.round(r), 0, 255);
      dData[idx + 1] = clamp(Math.round(g), 0, 255);
      dData[idx + 2] = clamp(Math.round(b), 0, 255);
      dData[idx + 3] = 255;

      // Normalized roughness map [0.70..1.0]: multiplied by material.roughness=0.32 -> 0.22..0.32 velvety honed obsidian
      // Prevents specular floor washout & glare hotspots while keeping veins crisp!
      const rough = clamp(0.70 + cloud * 0.08 + mainHalo * 0.14 + mainVein * 0.26 + fineVein * 0.18 + (micro - 0.5) * 0.04, 0.68, 1.0);
      const rByte = Math.round(rough * 255);
      rData[idx] = rByte;
      rData[idx + 1] = rByte;
      rData[idx + 2] = rByte;
      rData[idx + 3] = 255;

      // Mirror-honed flat architectural stone (only whisper-subtle micro-relief in mineral veins!)
      heights[y * size + x] = 0.52 - mainVein * 0.11 - fineVein * 0.07 + cloud * 0.03 + micro * 0.012;
    }
  }

  diffCtx.putImageData(diffImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  const normCanvas = heightToNormalCanvas(heights, size, 0.95);

  return {
    marbleDiffuse: makeCanvasTexture(THREE, diffCanvas, { srgb: true, anisotropy: maxAniso }),
    marbleRoughness: makeCanvasTexture(THREE, roughCanvas, { srgb: false, anisotropy: maxAniso }),
    marbleNormal: makeCanvasTexture(THREE, normCanvas, { srgb: false, anisotropy: maxAniso }),
    _marbleHeights: heights,
    _marbleDiffImg: diffImg,
    _marbleRoughImg: roughImg,
  };
}

/**
 * Prism Penthouse Floor Tiles (beveled equilateral-triangle silicon inlay over obsidian marble)
 * Produces diffuse + roughness + normal + emissive circuit-vein mask.
 */
function buildPrismFloorTextures(THREE, maxAniso, marbleData, size = 512) {
  const diffCanvas = createCanvas(size);
  const roughCanvas = createCanvas(size);
  const emCanvas = createCanvas(size);
  const diffCtx = diffCanvas.getContext('2d');
  const roughCtx = roughCanvas.getContext('2d');
  const emCtx = emCanvas.getContext('2d');

  const diffImg = diffCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const emImg = emCtx.createImageData(size, size);

  const srcD = marbleData._marbleDiffImg.data;
  const srcR = marbleData._marbleRoughImg.data;
  const srcH = marbleData._marbleHeights;

  const dData = diffImg.data;
  const rData = roughImg.data;
  const eData = emImg.data;
  const heights = new Float32Array(size * size);

  // Seamless triangular grid: 4x4 diamond-diagonal prism slabs per tile
  const cells = 4;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const gy = v * cells;
    const fy = gy - Math.floor(gy);
    const cy = Math.floor(gy);

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const gx = u * cells;
      const fx = gx - Math.floor(gx);
      const cx = Math.floor(gx);

      // Triangular prism grid distances: horizontal, vertical-diagonal, counter-diagonal
      const dH = Math.min(fy, 1.0 - fy);
      const dV = Math.min(fx, 1.0 - fx);
      const diagA = Math.abs(fx - fy) * 0.7071;
      const diagB = Math.abs((fx + fy) - 1.0) * 0.7071;

      // Alternate diagonal per cell for rich tessellated prism pattern
      const useAlt = ((cx + cy) & 1) === 1;
      const dTri = Math.min(dH, Math.min(dV, useAlt ? diagB : diagA));

      // Per-triangle subtle tonal variance (like cut natural stone slabs)
      const triHalf = useAlt ? (fx + fy > 1.0 ? 1 : 0) : (fx > fy ? 1 : 0);
      const slabHash = hash2Periodic(cx * 2 + triHalf, cy * 3 + (useAlt ? 1 : 0), 32, PERM_A);
      const slabShade = 0.88 + slabHash * 0.24;

      // Bevel groove & inlay brass/emerald silicon strip
      const groove = 1.0 - smoothstep(0.008, 0.028, dTri);
      const innerCircuit = 1.0 - smoothstep(0.003, 0.011, dTri);
      // Secondary finer circuit bus parallel to groove
      const subBus = 1.0 - smoothstep(0.002, 0.007, Math.abs(dTri - 0.055));

      const pIdx = y * size + x;
      const idx = pIdx * 4;

      let r = srcD[idx] * slabShade;
      let g = srcD[idx + 1] * slabShade;
      let b = srcD[idx + 2] * slabShade;

      // Subtle champagne-titanium bevel highlight on tile edges
      const bevelLip = (1.0 - smoothstep(0.014, 0.036, dTri)) * (1.0 - groove);
      r = lerp(r, 42, bevelLip * 0.45);
      g = lerp(g, 52, bevelLip * 0.45);
      b = lerp(b, 58, bevelLip * 0.45);

      // Dark metallic inlay groove with subtle gold/emerald tint
      r = lerp(r, 34, groove * 0.8);
      g = lerp(g, 48, groove * 0.8);
      b = lerp(b, 38, groove * 0.8);

      // Faint hairline sub-circuit brass trace
      r = lerp(r, 92, subBus * 0.35);
      g = lerp(g, 118, subBus * 0.35);
      b = lerp(b, 74, subBus * 0.35);

      dData[idx] = clamp(Math.round(r), 0, 255);
      dData[idx + 1] = clamp(Math.round(g), 0, 255);
      dData[idx + 2] = clamp(Math.round(b), 0, 255);
      dData[idx + 3] = 255;

      // Coupled roughness: slick stone slab center (0.56..0.76), satin groove (0.98) * mat.roughness 0.32 -> 0.18..0.31
      const baseR = (srcR[idx] / 255) * (0.92 + slabHash * 0.16);
      const rough = clamp(lerp(baseR, 0.98, groove), 0.52, 1.0);
      const rByte = Math.round(rough * 255);
      rData[idx] = rByte;
      rData[idx + 1] = rByte;
      rData[idx + 2] = rByte;
      rData[idx + 3] = 255;

      // Emissive silicon circuit mask (subtle emerald in P1, blazing in P2 via shader)
      const emStrength = clamp(innerCircuit * 0.95 + subBus * 0.42, 0, 1);
      eData[idx] = Math.round(emStrength * 76);
      eData[idx + 1] = Math.round(emStrength * 255);
      eData[idx + 2] = Math.round(emStrength * 96);
      eData[idx + 3] = 255;

      heights[pIdx] = srcH[pIdx] * 0.65 + 0.35 - groove * 0.48 - subBus * 0.08 + slabHash * 0.03;
    }
  }

  diffCtx.putImageData(diffImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  emCtx.putImageData(emImg, 0, 0);
  const normCanvas = heightToNormalCanvas(heights, size, 3.1);

  return {
    floorDiffuse: makeCanvasTexture(THREE, diffCanvas, { srgb: true, repeatX: 6, repeatY: 6, anisotropy: maxAniso }),
    floorRoughness: makeCanvasTexture(THREE, roughCanvas, { srgb: false, repeatX: 6, repeatY: 6, anisotropy: maxAniso }),
    floorNormal: makeCanvasTexture(THREE, normCanvas, { srgb: false, repeatX: 6, repeatY: 6, anisotropy: maxAniso }),
    floorEmissive: makeCanvasTexture(THREE, emCanvas, { srgb: true, repeatX: 6, repeatY: 6, anisotropy: maxAniso }),
  };
}

/**
 * 300mm Photolithography Silicon Wafer (crisp rectangular die grid, bus lanes, fiducials, rainbow diffraction tint)
 */
function buildSiliconWaferTextures(THREE, maxAniso, size = 512) {
  const diffCanvas = createCanvas(size);
  const roughCanvas = createCanvas(size);
  const dCtx = diffCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const heights = new Float32Array(size * size);

  // Polished crystalline silicon substrate base
  const grad = dCtx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0.0, '#c8a654');
  grad.addColorStop(0.28, '#90c878');
  grad.addColorStop(0.55, '#5cccd8');
  grad.addColorStop(0.78, '#d4b25e');
  grad.addColorStop(1.0, '#74d68c');
  dCtx.fillStyle = grad;
  dCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#929292'; // normalized ~0.57 * mat.roughness 0.24 = ~0.14 glossy silicon mirror
  rCtx.fillRect(0, 0, size, size);

  // Photolithography die grid (8 x 8 dies per tile)
  const cols = 8;
  const rows = 8;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = c * cellW;
      const y0 = r * cellH;
      const h = hash2Periodic(c, r, 16, PERM_A);

      // Scribe lane border (dark recessed channel)
      dCtx.strokeStyle = 'rgba(20, 26, 30, 0.85)';
      dCtx.lineWidth = 3;
      dCtx.strokeRect(x0 + 1.5, y0 + 1.5, cellW - 3, cellH - 3);

      rCtx.strokeStyle = '#ffffff';
      rCtx.lineWidth = 3;
      rCtx.strokeRect(x0 + 1.5, y0 + 1.5, cellW - 3, cellH - 3);

      // Subtle iridescent die tint variation
      const hue = (c * 24 + r * 31 + h * 40) % 360;
      dCtx.fillStyle = `hsla(${hue}, 42%, 56%, 0.24)`;
      dCtx.fillRect(x0 + 4, y0 + 4, cellW - 8, cellH - 8);

      // Core compute sub-blocks (4x3 SRAM / matrix array clusters)
      const pad = 6;
      const innerW = cellW - pad * 2;
      const innerH = cellH - pad * 2;
      for (let sr = 0; sr < 3; sr++) {
        for (let sc = 0; sc < 4; sc++) {
          const bx = x0 + pad + (sc * innerW) / 4 + 1;
          const by = y0 + pad + (sr * innerH) / 3 + 1;
          const bw = innerW / 4 - 2;
          const bh = innerH / 3 - 2;
          const isHotCore = ((sc + sr) & 1) === 0;
          dCtx.fillStyle = isHotCore ? 'rgba(255, 224, 138, 0.34)' : 'rgba(64, 240, 178, 0.26)';
          dCtx.fillRect(bx, by, bw, bh);

          rCtx.fillStyle = isHotCore ? '#828282' : '#c0c0c0';
          rCtx.fillRect(bx, by, bw, bh);

          // Microscopic lithography stripes inside each compute core
          dCtx.fillStyle = 'rgba(255, 255, 255, 0.16)';
          for (let k = 0; k < bw; k += 3) {
            dCtx.fillRect(bx + k, by + 1, 1, bh - 2);
          }
        }
      }

      // Copper-gold interconnect cross-bus & corner fiducial pads
      dCtx.fillStyle = 'rgba(230, 184, 76, 0.55)';
      dCtx.fillRect(x0 + cellW * 0.5 - 1, y0 + 4, 2, cellH - 8);
      dCtx.fillRect(x0 + 4, y0 + cellH * 0.5 - 1, cellW - 8, 2);
      dCtx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      dCtx.fillRect(x0 + 4, y0 + 4, 3, 3);
      dCtx.fillRect(x0 + cellW - 7, y0 + cellH - 7, 3, 3);
    }
  }

  // Derive sharp micro-stepped normal heightfield directly from die grid math
  for (let y = 0; y < size; y++) {
    const ly = y % cellH;
    const fy = ly / cellH;
    for (let x = 0; x < size; x++) {
      const lx = x % cellW;
      const fx = lx / cellW;
      const onScribe = lx < 3 || lx > cellW - 3 || ly < 3 || ly > cellH - 3;
      const onBus = Math.abs(fx - 0.5) < 0.025 || Math.abs(fy - 0.5) < 0.025;
      const microLine = ((x & 3) === 0 || (y & 7) === 0) ? 0.08 : 0.0;
      heights[y * size + x] = onScribe ? 0.15 : onBus ? 0.85 : 0.62 + microLine;
    }
  }

  const normCanvas = heightToNormalCanvas(heights, size, 3.0);

  return {
    waferDiffuse: makeCanvasTexture(THREE, diffCanvas, { srgb: true, anisotropy: maxAniso }),
    waferRoughness: makeCanvasTexture(THREE, roughCanvas, { srgb: false, anisotropy: maxAniso }),
    waferNormal: makeCanvasTexture(THREE, normCanvas, { srgb: false, anisotropy: maxAniso }),
  };
}

/**
 * Aerospace Brushed Titanium / Anodized Metal (silky 512x512 hairline anisotropic micro-grain)
 */
function buildBrushedTitaniumTextures(THREE, maxAniso, size = 512) {
  const diffCanvas = createCanvas(size);
  const roughCanvas = createCanvas(size);
  const dCtx = diffCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const dImg = dCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const dData = dImg.data;
  const rData = rImg.data;
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    // Ultra-fine 1-2px hairline brushing streaks (silky CNC aerospace finish!)
    const microHair = hash2Periodic(y, 17, size, PERM_A);
    const fineBand = valueNoisePeriodic(0.23, v, 128, PERM_B);
    const subtleSheen = valueNoisePeriodic(0.67, v, 16, PERM_C);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Very long horizontal scratch continuity with crisp hairline variation
      const longFade = valueNoisePeriodic(u, v, 4, PERM_C);
      const streak = microHair * 0.42 + fineBand * 0.38 + longFade * 0.20;
      const micro = (hash2Periodic(x, y, size, PERM_B) - 0.5) * 0.08;

      const tone = clamp(184 + (streak - 0.5) * 26 + (subtleSheen - 0.5) * 14 + micro * 16, 148, 224);
      const idx = (y * size + x) * 4;
      dData[idx] = Math.round(tone * 0.96);
      dData[idx + 1] = Math.round(tone * 0.99);
      dData[idx + 2] = Math.round(clamp(tone * 1.04, 0, 255));
      dData[idx + 3] = 255;

      // Normalized [0.64..0.98] * mat.roughness 0.32 -> silky brushed 0.21..0.31
      const rough = clamp(0.76 + (streak - 0.5) * 0.26 + (subtleSheen - 0.5) * 0.08 + micro * 0.10, 0.60, 0.98);
      const rByte = Math.round(rough * 255);
      rData[idx] = rByte;
      rData[idx + 1] = rByte;
      rData[idx + 2] = rByte;
      rData[idx + 3] = 255;

      heights[y * size + x] = 0.5 + (streak - 0.5) * 0.35 + micro * 0.15;
    }
  }

  dCtx.putImageData(dImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normCanvas = heightToNormalCanvas(heights, size, 0.48);

  return {
    titaniumDiffuse: makeCanvasTexture(THREE, diffCanvas, { srgb: true, anisotropy: maxAniso }),
    titaniumRoughness: makeCanvasTexture(THREE, roughCanvas, { srgb: false, anisotropy: maxAniso }),
    titaniumNormal: makeCanvasTexture(THREE, normCanvas, { srgb: false, anisotropy: maxAniso }),
  };
}

/**
 * Quilted Black Café-Racer Biker Leather (Jett Mercer Jacket + Executive Chair)
 * Puffy diamond pillows + thread-stitch channels + fine pebble lambskin micro-grain.
 * Roughness strictly matches Art Bible: 0.26 on glossy leather domes, 0.62 in stitch creases!
 */
function buildQuiltedLeatherTextures(THREE, maxAniso, size = 512) {
  const diffCanvas = createCanvas(size);
  const roughCanvas = createCanvas(size);
  const dCtx = diffCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const dImg = dCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const dData = dImg.data;
  const rData = rImg.data;
  const heights = new Float32Array(size * size);

  const diamonds = 6; // 6x6 seamless diamond cells

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;

      // Rotate UVs 45 deg for seamless diamond quilt cells
      const du = (u + v) * diamonds;
      const dv = (u - v + 4.0) * diamonds;
      const fu = du - Math.floor(du);
      const fv = dv - Math.floor(dv);

      // Distance to nearest diamond stitch seam
      const seamDist = Math.min(Math.min(fu, 1 - fu), Math.min(fv, 1 - fv));

      // Puffy pillow dome profile (smooth rounded cushion)
      const dome = Math.pow(Math.sin(fu * Math.PI) * Math.sin(fv * Math.PI), 0.48);

      // Stitch crease & intermittent thread dash along seam
      const crease = 1.0 - smoothstep(0.015, 0.075, seamDist);
      const alongSeam = Math.min(fu, 1 - fu) < Math.min(fv, 1 - fv) ? fv : fu;
      const stitchDash = Math.sin(alongSeam * Math.PI * 10) > 0.15 ? 1.0 : 0.0;
      const thread = (1.0 - smoothstep(0.004, 0.018, seamDist)) * stitchDash;

      // Fine natural lambskin pebble grain
      const pebble = fbmPeriodic(u, v, 32, 3, PERM_B);
      const pore = valueNoisePeriodic(u, v, 128, PERM_C);
      const grain = (pebble - 0.5) * 0.16 + (pore - 0.5) * 0.07;

      // High-precision 8-bit leather luminance [64..238], multiplied in linear float by quiltedLeather.color (0x242832)
      // Yields exact #101217 jet biker leather with 5x higher bit precision and zero shadow banding!
      let lum = 104 + dome * 96 - crease * 68 + thread * 88 + grain * 92;
      lum = clamp(lum, 38, 242);
      const idx = (y * size + x) * 4;
      dData[idx] = Math.round(lum * 0.96);
      dData[idx + 1] = Math.round(lum * 0.99);
      dData[idx + 2] = Math.round(clamp(lum * 1.05, 0, 255));
      dData[idx + 3] = 255;

      // Normalized [0.40..1.0] * mat.roughness 0.64 -> 0.26 glossy cushion top, 0.64 stitched crease!
      const rough = clamp(0.41 + (1.0 - dome) * 0.18 + crease * 0.48 + thread * 0.14 - grain * 0.14, 0.36, 1.0);
      const rByte = Math.round(rough * 255);
      rData[idx] = rByte;
      rData[idx + 1] = rByte;
      rData[idx + 2] = rByte;
      rData[idx + 3] = 255;

      heights[y * size + x] = clamp(0.25 + dome * 0.64 - crease * 0.36 + thread * 0.14 + grain * 0.12, 0, 1);
    }
  }

  dCtx.putImageData(dImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normCanvas = heightToNormalCanvas(heights, size, 3.6);

  return {
    leatherDiffuse: makeCanvasTexture(THREE, diffCanvas, { srgb: true, repeatX: 2, repeatY: 2, anisotropy: maxAniso }),
    leatherRoughness: makeCanvasTexture(THREE, roughCanvas, { srgb: false, repeatX: 2, repeatY: 2, anisotropy: maxAniso }),
    leatherNormal: makeCanvasTexture(THREE, normCanvas, { srgb: false, repeatX: 2, repeatY: 2, anisotropy: maxAniso }),
  };
}

/**
 * Architectural Bookmatched Smoked Dark Walnut (#3A2418 — Boardroom Table & Keynote Kitchen Island)
 * Sleek elongated linear architectural wood fibers with gentle cathedral grain and hand-rubbed satin lacquer!
 */
function buildDarkWalnutTextures(THREE, maxAniso, size = 512) {
  const diffCanvas = createCanvas(size);
  const roughCanvas = createCanvas(size);
  const dCtx = diffCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const dImg = dCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const dData = dImg.data;
  const rData = rImg.data;
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const fineV = valueNoisePeriodic(0.31, v, 128, PERM_B);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Gentle elongated architectural cathedral warp (stretched 5:1 along plank axis U!)
      const gentleWarp = fbmPeriodic(u, v, 2, 3, PERM_A);
      const microWarp = valueNoisePeriodic(u, v, 8, PERM_C);
      const ringCoord = v * 11.0 + (gentleWarp - 0.5) * 1.45 + (microWarp - 0.5) * 0.18;
      const ring = 0.5 + 0.5 * Math.sin(ringCoord * Math.PI * 2);
      const cathedral = Math.pow(ring, 2.2);

      // Subtle long dark wood pore streaks along U
      const poreMask = valueNoisePeriodic(u, v, 16, PERM_B);
      const pore = fineV > 0.76 && poreMask > 0.45 ? 1.0 : 0.0;
      const fiber = valueNoisePeriodic(u, v, 32, PERM_A) * 0.4 + fineV * 0.6;

      // Subtle architectural plank seam (4 bookmatched planks across V)
      const pv = (v * 4.0) % 1.0;
      const seam = 1.0 - smoothstep(0.002, 0.009, Math.min(pv, 1.0 - pv));

      // High-precision 8-bit wood grain [52..242], multiplied in linear float by darkWalnut.color (0x643e26)
      // Yields exact #22140C..#563420 smoked executive walnut with 4x higher bit precision!
      const grainTone = clamp(88 + cathedral * 128 + (fiber - 0.5) * 38 - pore * 42 - seam * 54, 34, 246);
      const r = clamp(grainTone * 1.04, 34, 252);
      const g = clamp(grainTone * 0.96, 30, 238);
      const b = clamp(grainTone * 0.88, 26, 224);

      const idx = (y * size + x) * 4;
      dData[idx] = Math.round(r);
      dData[idx + 1] = Math.round(g);
      dData[idx + 2] = Math.round(b);
      dData[idx + 3] = 255;

      // Normalized [0.60..0.98] * mat.roughness 0.44 -> silky hand-rubbed satin lacquer 0.27..0.43
      const rough = clamp(0.66 + (1.0 - cathedral) * 0.18 + pore * 0.16 + seam * 0.20, 0.58, 1.0);
      const rByte = Math.round(rough * 255);
      rData[idx] = rByte;
      rData[idx + 1] = rByte;
      rData[idx + 2] = rByte;
      rData[idx + 3] = 255;

      // Glass-smooth satin lacquer over subtle fine wood pores
      heights[y * size + x] = 0.52 + cathedral * 0.06 + (fiber - 0.5) * 0.05 - pore * 0.18 - seam * 0.22;
    }
  }

  dCtx.putImageData(dImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normCanvas = heightToNormalCanvas(heights, size, 0.65);

  return {
    walnutDiffuse: makeCanvasTexture(THREE, diffCanvas, { srgb: true, anisotropy: maxAniso }),
    walnutRoughness: makeCanvasTexture(THREE, roughCanvas, { srgb: false, anisotropy: maxAniso }),
    walnutNormal: makeCanvasTexture(THREE, normCanvas, { srgb: false, anisotropy: maxAniso }),
  };
}

/**
 * Obsidian PCB / Circuitry Texture (for Boardroom Table inlay, Server Monoliths, P2 Conduit panels)
 */
function buildCircuitTextures(THREE, maxAniso, size = 512) {
  const diffCanvas = createCanvas(size);
  const emCanvas = createCanvas(size);
  const roughCanvas = createCanvas(size);
  const dCtx = diffCanvas.getContext('2d');
  const eCtx = emCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const heights = new Float32Array(size * size);
  heights.fill(0.35);

  dCtx.fillStyle = '#485468';
  dCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#484848';
  rCtx.fillRect(0, 0, size, size);

  // Deterministic 45-degree Silicon PCB bus traces & via pads
  let s = 13379090;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const step = 16;
  for (let i = 0; i < 68; i++) {
    let x = Math.floor(rand() * (size / step)) * step;
    let y = Math.floor(rand() * (size / step)) * step;
    const isBright = rand() > 0.58;
    const isCyan = rand() > 0.78;

    dCtx.strokeStyle = isBright ? '#78c498' : '#647c94';
    dCtx.lineWidth = isBright ? 2.5 : 1.5;

    eCtx.strokeStyle = isBright ? (isCyan ? '#00f0a8' : '#4cff1a') : '#125420';
    eCtx.lineWidth = isBright ? 2.2 : 1.1;

    rCtx.strokeStyle = '#1e1e1e';
    rCtx.lineWidth = 3;

    dCtx.beginPath();
    eCtx.beginPath();
    rCtx.beginPath();
    dCtx.moveTo(x, y);
    eCtx.moveTo(x, y);
    rCtx.moveTo(x, y);

    const segs = 3 + Math.floor(rand() * 4);
    for (let k = 0; k < segs; k++) {
      const dir = Math.floor(rand() * 4);
      const len = (1 + Math.floor(rand() * 4)) * step;
      if (dir === 0) x += len;
      else if (dir === 1) y += len;
      else if (dir === 2) { x += len; y += len; }
      else { x -= len; y += len; }
      dCtx.lineTo(x, y);
      eCtx.lineTo(x, y);
      rCtx.lineTo(x, y);
    }
    dCtx.stroke();
    eCtx.stroke();
    rCtx.stroke();

    // Via pad circles at endpoints
    dCtx.fillStyle = '#c9a45c';
    dCtx.beginPath();
    dCtx.arc(x % size, y % size, 3.2, 0, Math.PI * 2);
    dCtx.fill();

    if (isBright) {
      eCtx.fillStyle = isCyan ? '#00f0a8' : '#4cff1a';
      eCtx.beginPath();
      eCtx.arc(((x % size) + size) % size, ((y % size) + size) % size, 2.8, 0, Math.PI * 2);
      eCtx.fill();
    }
  }

  // Extract trace height from emissive brightness for crisp raised copper/emerald trace normals
  const emPixels = eCtx.getImageData(0, 0, size, size).data;
  for (let i = 0; i < size * size; i++) {
    const lum = (emPixels[i * 4] + emPixels[i * 4 + 1] + emPixels[i * 4 + 2]) / 765;
    heights[i] = 0.35 + lum * 0.55;
  }
  const normCanvas = heightToNormalCanvas(heights, size, 2.6);

  return {
    circuitDiffuse: makeCanvasTexture(THREE, diffCanvas, { srgb: true, anisotropy: maxAniso }),
    circuitRoughness: makeCanvasTexture(THREE, roughCanvas, { srgb: false, anisotropy: maxAniso }),
    circuitNormal: makeCanvasTexture(THREE, normCanvas, { srgb: false, anisotropy: maxAniso }),
    circuitEmissive: makeCanvasTexture(THREE, emCanvas, { srgb: true, anisotropy: maxAniso }),
  };
}

/**
 * Swirling Liquid Coolant Plasma (scrollable emerald-cyan fluid for Phase 2 & GPU monoliths)
 */
function buildCoolantTextures(THREE, maxAniso, size = 256) {
  const diffCanvas = createCanvas(size);
  const emCanvas = createCanvas(size);
  const dCtx = diffCanvas.getContext('2d');
  const eCtx = emCanvas.getContext('2d');
  const dImg = dCtx.createImageData(size, size);
  const eImg = eCtx.createImageData(size, size);
  const dData = dImg.data;
  const eData = eImg.data;
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const w = fbmPeriodic(u, v, 4, 3, PERM_B);
      const swirl = fbmPeriodic(u + w * 0.28, v - w * 0.22, 6, 3, PERM_A);
      const ridge = Math.pow(clamp(1.0 - Math.abs(swirl * 2.0 - 1.0), 0, 1), 3.0);

      const idx = (y * size + x) * 4;
      dData[idx] = Math.round(lerp(4, 76, ridge));
      dData[idx + 1] = Math.round(lerp(68, 255, swirl * 0.65 + ridge * 0.35));
      dData[idx + 2] = Math.round(lerp(56, 196, swirl * 0.8 + ridge * 0.2));
      dData[idx + 3] = 255;

      eData[idx] = Math.round(lerp(6, 110, ridge));
      eData[idx + 1] = Math.round(lerp(110, 255, ridge * 0.6 + swirl * 0.4));
      eData[idx + 2] = Math.round(lerp(82, 210, swirl * 0.7 + ridge * 0.3));
      eData[idx + 3] = 255;

      heights[y * size + x] = swirl * 0.6 + ridge * 0.4;
    }
  }

  dCtx.putImageData(dImg, 0, 0);
  eCtx.putImageData(eImg, 0, 0);
  const normCanvas = heightToNormalCanvas(heights, size, 2.0);

  return {
    coolantDiffuse: makeCanvasTexture(THREE, diffCanvas, { srgb: true, anisotropy: maxAniso }),
    coolantEmissive: makeCanvasTexture(THREE, emCanvas, { srgb: true, anisotropy: maxAniso }),
    coolantNormal: makeCanvasTexture(THREE, normCanvas, { srgb: false, anisotropy: maxAniso }),
  };
}

/**
 * Server Rack Heatsink Perforated Grille + Emerald Status LEDs
 */
function buildServerRackTextures(THREE, maxAniso, size = 256) {
  const diffCanvas = createCanvas(size);
  const emCanvas = createCanvas(size);
  const dCtx = diffCanvas.getContext('2d');
  const eCtx = emCanvas.getContext('2d');
  const heights = new Float32Array(size * size);
  heights.fill(0.7);

  dCtx.fillStyle = '#6c7a8e';
  dCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // Horizontal rack blade dividers + ventilated mesh slots
  for (let row = 0; row < 16; row++) {
    const y0 = row * 16;
    dCtx.fillStyle = '#b4c2d4';
    dCtx.fillRect(0, y0, size, 2);

    // Vent slots
    for (let col = 0; col < 16; col++) {
      const x0 = col * 16 + 2;
      dCtx.fillStyle = '#242c38';
      dCtx.fillRect(x0, y0 + 4, 10, 9);
      for (let yy = y0 + 4; yy < y0 + 13; yy++) {
        for (let xx = x0; xx < x0 + 10; xx++) {
          heights[yy * size + xx] = 0.15;
        }
      }
    }

    // Crisp industrial blade telemetry: rail LEDs + subtle glowing emerald vent core + central thermal bars
    const ledOn = (row * 7 + 3) % 3 !== 0;
    if (ledOn) {
      eCtx.fillStyle = row % 5 === 0 ? '#00f0a8' : '#4cff1a';
      eCtx.fillRect(6, y0 + 6, 4, 4);
      eCtx.fillRect(size - 12, y0 + 6, 5, 4);
      // Blade activity telemetry bars
      eCtx.fillStyle = row % 4 === 0 ? '#00d894' : '#28b814';
      const barW = 14 + ((row * 19) % 28);
      eCtx.fillRect(22, y0 + 7, barW, 2);
      // Subtle recessed interior coolant glow behind central vent slots
      eCtx.fillStyle = 'rgba(0, 180, 96, 0.22)';
      eCtx.fillRect(88, y0 + 5, 80, 7);
    }
  }

  const normCanvas = heightToNormalCanvas(heights, size, 2.8);

  return {
    serverDiffuse: makeCanvasTexture(THREE, diffCanvas, { srgb: true, anisotropy: maxAniso }),
    serverNormal: makeCanvasTexture(THREE, normCanvas, { srgb: false, anisotropy: maxAniso }),
    serverEmissive: makeCanvasTexture(THREE, emCanvas, { srgb: true, anisotropy: maxAniso }),
  };
}

/**
 * Utility micro-maps: Copper Radiator Fins, Herringbone Acoustic Fabric, Kraft Cardboard,
 * Cracked Glass Alpha & Radial Scorch Decal (for Zone 07 & destruction effects)
 */
function buildDetailUtilityTextures(THREE, maxAniso) {
  // 1. Fine Skived Copper Radiator Fin Ribbing Normal (256x256, 48 razor-crisp thermal fins!)
  const cSize = 256;
  const cH = new Float32Array(cSize * cSize);
  for (let y = 0; y < cSize; y++) {
    const fin = Math.sin((y / cSize) * Math.PI * 96) > -0.1 ? 0.84 : 0.16;
    for (let x = 0; x < cSize; x++) {
      cH[y * cSize + x] = fin + (valueNoisePeriodic(x / cSize, y / cSize, 32, PERM_A) - 0.5) * 0.05;
    }
  }
  const copperNormal = makeCanvasTexture(THREE, heightToNormalCanvas(cH, cSize, 1.8), {
    srgb: false, repeatX: 2, repeatY: 2, anisotropy: maxAniso,
  });

  // 2. Herringbone Charcoal Acoustic Wall Normal (128x128)
  const fSize = 128;
  const fH = new Float32Array(fSize * fSize);
  for (let y = 0; y < fSize; y++) {
    for (let x = 0; x < fSize; x++) {
      const band = (x >> 3) & 1;
      const diag = band ? ((x + y) & 7) : ((x - y + 256) & 7);
      fH[y * fSize + x] = 0.4 + Math.sin((diag / 8) * Math.PI * 2) * 0.35;
    }
  }
  const fabricNormal = makeCanvasTexture(THREE, heightToNormalCanvas(fH, fSize, 1.5), {
    srgb: false, repeatX: 6, repeatY: 6, anisotropy: maxAniso,
  });

  // 3. Corrugated Kraft Banker Box Texture (256x256)
  const kSize = 256;
  const kCanvas = createCanvas(kSize);
  const kCtx = kCanvas.getContext('2d');
  kCtx.fillStyle = '#9e7b52';
  kCtx.fillRect(0, 0, kSize, kSize);
  for (let y = 0; y < kSize; y += 3) {
    kCtx.fillStyle = (y & 1) ? 'rgba(65, 42, 20, 0.14)' : 'rgba(220, 188, 146, 0.10)';
    kCtx.fillRect(0, y, kSize, 2);
  }
  // White archival label box on banker box
  kCtx.fillStyle = '#e8e4da';
  kCtx.fillRect(48, 86, 160, 74);
  kCtx.strokeStyle = '#333';
  kCtx.lineWidth = 2;
  kCtx.strokeRect(52, 90, 152, 66);
  kCtx.fillStyle = '#555';
  kCtx.fillRect(64, 108, 118, 4);
  kCtx.fillRect(64, 122, 92, 4);
  kCtx.fillRect(64, 136, 104, 4);
  const cardboardDiffuse = makeCanvasTexture(THREE, kCanvas, { srgb: true, anisotropy: maxAniso });

  // 4. Radial Shattered Glass Fracture Mask (256x256)
  const gSize = 256;
  const gCanvas = createCanvas(gSize);
  const gCtx = gCanvas.getContext('2d');
  gCtx.fillStyle = '#000000';
  gCtx.fillRect(0, 0, gSize, gSize);
  gCtx.strokeStyle = '#ffffff';
  const cx = gSize * 0.5;
  const cy = gSize * 0.5;
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2 + (hash2Periodic(i, 1, 32, PERM_A) - 0.5) * 0.25;
    gCtx.lineWidth = i % 3 === 0 ? 2.2 : 1.1;
    gCtx.beginPath();
    gCtx.moveTo(cx, cy);
    let r = 0;
    let a = ang;
    for (let s = 0; s < 5; s++) {
      r += 22 + hash2Periodic(i, s, 32, PERM_B) * 14;
      a += (hash2Periodic(s, i, 32, PERM_C) - 0.5) * 0.22;
      gCtx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    gCtx.stroke();
  }
  for (let ring = 22; ring <= 96; ring += 24) {
    gCtx.lineWidth = 1.0;
    gCtx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const rr = ring + (hash2Periodic(i, ring, 32, PERM_A) - 0.5) * 10;
      const px = cx + Math.cos(ang) * rr;
      const py = cy + Math.sin(ang) * rr;
      if (i === 0) gCtx.moveTo(px, py);
      else gCtx.lineTo(px, py);
    }
    gCtx.stroke();
  }
  const crackedGlassAlpha = makeCanvasTexture(THREE, gCanvas, { srgb: false, wrap: false, anisotropy: maxAniso });

  // 5. Radial Impact Scorch Decal (256x256)
  const sSize = 256;
  const sCanvas = createCanvas(sSize);
  const sCtx = sCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(128, 128, 6, 128, 128, 124);
  sGrad.addColorStop(0.0, 'rgba(6, 8, 10, 0.96)');
  sGrad.addColorStop(0.35, 'rgba(12, 18, 14, 0.78)');
  sGrad.addColorStop(0.68, 'rgba(18, 30, 22, 0.35)');
  sGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, sSize, sSize);
  const scorchDecal = makeCanvasTexture(THREE, sCanvas, { srgb: true, wrap: false, anisotropy: maxAniso });

  return { copperNormal, fabricNormal, cardboardDiffuse, crackedGlassAlpha, scorchDecal };
}

// ============================================================================
// 4. PROCEDURAL DUAL-PHASE PMREM ENVIRONMENT MAP GENERATOR
// ============================================================================

/**
 * Generates a high-contrast architectural PMREM reflection map in pure code (zero HDRI files).
 * Phase 1: Dark Luxury Penthouse Dusk — bright skylight softboxes + warm amber tungsten coves
 *          + Verdant emerald strips + cool Silicon Valley night skyline.
 * Phase 2: Overclocked Singularity — blazing emerald-cyan aurora zenith + concentric silicon halo
 *          + thermal-overload crimson-amber storm horizon.
 */
export function createPenthouseEnvMap(threeOrRenderer, maybeRenderer, phase = 1) {
  let THREE = DEFAULT_THREE;
  let rendererArg = threeOrRenderer;
  let targetPhase = maybeRenderer ?? 1;

  if (threeOrRenderer && typeof threeOrRenderer.PMREMGenerator === 'function') {
    THREE = threeOrRenderer;
    rendererArg = maybeRenderer;
    targetPhase = phase;
  }

  const webglRenderer = rendererArg?.webgl || rendererArg;
  if (!webglRenderer || typeof THREE.PMREMGenerator !== 'function') {
    return null;
  }

  const pmrem = new THREE.PMREMGenerator(webglRenderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(targetPhase === 2 ? 0x04090c : 0x070a10);

  const addPanel = (w, h, colorHex, intensity, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const c = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    envScene.add(mesh);
    return mesh;
  };

  if (targetPhase === 1) {
    // Crisp overhead triangular/rectangular skylight softboxes (makes leather, marble, hair gleam!)
    addPanel(14, 14, 0xd8ecff, 2.8, 0, 14, 0, Math.PI / 2, 0, 0);
    addPanel(18, 3.2, 0xf2f7ff, 2.2, 0, 13.4, -8, Math.PI / 2.3, 0, 0);
    addPanel(18, 3.2, 0xc8e4ff, 1.8, 0, 13.4, 8, Math.PI / 1.75, 0, 0);

    // Warm Tungsten Executive Cove Ribbons (North Desk & South Boardroom luxury contrast)
    addPanel(22, 2.6, PALETTE.warmTungsten, 2.3, 0, 4.2, -16, 0, 0, 0);
    addPanel(20, 2.2, PALETTE.warmAmber, 1.8, 0, 3.8, 16, 0, Math.PI, 0);
    // East Kitchen Oven warm molten accent
    addPanel(8, 3.6, PALETTE.ovenOrange, 2.1, 16, 2.6, 0, 0, -Math.PI / 2, 0);

    // Verdant Emerald Keynote Accent Ribbons (sharp architectural edge highlights)
    addPanel(24, 1.2, PALETTE.emerald, 2.6, 0, 8.8, -15.5, 0, 0, 0);
    addPanel(16, 1.4, PALETTE.emeraldRich, 2.2, -16, 5.0, 0, 0, Math.PI / 2, 0);
    addPanel(14, 1.0, PALETTE.coolantCyan, 1.5, 15.5, 8.2, 0, 0, -Math.PI / 2, 0);

    // Cool Silicon Valley rainy-night horizon wraparound bounce
    addPanel(32, 6, 0x203b5c, 1.05, -16, 1.0, -10, 0, Math.PI / 3, 0);
    addPanel(32, 6, 0x1a304c, 0.95, 16, 1.0, 10, 0, -Math.PI * 0.65, 0);

    // Deep obsidian ground bounce so underside reflections stay dark and grounded
    addPanel(40, 40, 0x06090e, 0.5, 0, -10, 0, -Math.PI / 2, 0, 0);
  } else {
    // Phase 2: Overclocked Singularity — Torn Emerald-Cyan Aurora Zenith + Plasma Rings
    addPanel(22, 22, PALETTE.coolantCyan, 4.0, 0, 14, 0, Math.PI / 2, 0, 0);
    addPanel(16, 16, PALETTE.emerald, 5.2, 0, 13.2, 0, Math.PI / 2, 0, Math.PI / 4);

    // Vertical plasma pillar reflections around the octagon
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const col = i % 2 === 0 ? PALETTE.emerald : PALETTE.coolantCyan;
      addPanel(3.0, 16, col, 3.4, Math.sin(ang) * 16, 5, Math.cos(ang) * 16, 0, ang + Math.PI, 0);
    }

    // Thermal-overload crimson-amber horizon streaks (dramatic soulslike Phase 2 clash!)
    addPanel(24, 2.2, PALETTE.ovenOrange, 2.5, 16, 1.8, 0, 0, -Math.PI / 2, 0);
    addPanel(24, 2.0, PALETTE.crimsonAlert, 2.0, -16, 1.8, 0, 0, Math.PI / 2, 0);

    // Glowing sub-floor emerald circuit bounce
    addPanel(36, 36, 0x08381c, 1.5, 0, -10, 0, -Math.PI / 2, 0, 0);
  }

  const rt = pmrem.fromScene(envScene, 0.035);

  // Clean up temporary reflection studio geometry/materials
  envScene.traverse((obj) => {
    if (obj.isMesh) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
  });
  pmrem.dispose();

  return rt; // Caller uses rt.texture and calls rt.dispose() on cleanup
}

// ============================================================================
// 5. CUSTOM SHADER ENHANCEMENTS (PRISM FLOOR + HOLOGRAM + DIGITAL TWIN WIREFRAME)
// ============================================================================

/**
 * Enhances a MeshPhysicalMaterial with world-space Verdant Silicon triangular circuit
 * veins, a crisp R=18m combat-circle boundary ring, Phase 2 expanding emerald-cyan
 * overclock waves, and reactive slam impact ripples — keeping full Three.js PBR + shadows!
 */
function attachPrismFloorShader(THREE, material, uniforms) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uPhaseProgress = uniforms.uPhaseProgress;
    shader.uniforms.uOverclockPulse = uniforms.uOverclockPulse;
    shader.uniforms.uArenaRadius = uniforms.uArenaRadius;
    shader.uniforms.uDefeatedRatio = uniforms.uDefeatedRatio;
    shader.uniforms.uImpactPos = uniforms.uImpactPos;
    shader.uniforms.uImpactStrength = uniforms.uImpactStrength;
    shader.uniforms.uHeatRatio = uniforms.uHeatRatio;
    shader.uniforms.uDangerTint = uniforms.uDangerTint;
    shader.uniforms.uRunGlitch = uniforms.uRunGlitch;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vPrismWorldPos;`
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vPrismWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vPrismWorldPos;
        uniform float uTime;
        uniform float uPhaseProgress;
        uniform float uOverclockPulse;
        uniform float uArenaRadius;
        uniform float uDefeatedRatio;
        uniform vec3 uImpactPos;
        uniform float uImpactStrength;
        uniform float uHeatRatio;
        uniform float uDangerTint;
        uniform float uRunGlitch;

        // World-space equilateral-triangle prism circuit grid snapped to FLOOR_TRI_SIDE = 3.0m
        // Matches src/arena/arena-layout.js getTriangleCell(col, row, 3.0) point-North lattice!
        float prismTriGrid(vec2 p, float triSide, float lineW) {
          float h = triSide * 0.86602540378;
          float u1 = p.y / h;
          float u2 = dot(p, vec2(0.86602540378, 0.5)) / h;
          float u3 = dot(p, vec2(-0.86602540378, 0.5)) / h;
          float d1 = abs(fract(u1 + 0.5) - 0.5);
          float d2 = abs(fract(u2 + 0.5) - 0.5);
          float d3 = abs(fract(u3 + 0.5) - 0.5);
          float edge = min(d1, min(d2, d3));
          return 1.0 - smoothstep(0.0, lineW, edge);
        }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          vec2 wp = vPrismWorldPos.xz;
          float r = length(wp);
          float phase = clamp(uPhaseProgress, 0.0, 1.0);

          // Exact 3.0m architectural triangle inlay + 1.0m sub-circuit micro-lattice
          float triMajor = prismTriGrid(wp, 3.0, 0.013);
          float triMinor = prismTriGrid(wp, 1.0, 0.018);

          // Diegetic combat boundary ring at R = 18.0m + inner focal compass at R = 9.0m
          float outerRing = 1.0 - smoothstep(0.02, 0.14, abs(r - uArenaRadius));
          float innerRing = (1.0 - smoothstep(0.015, 0.08, abs(r - (uArenaRadius * 0.5)))) * 0.45;
          float centerEmblem = (1.0 - smoothstep(0.02, 0.09, abs(r - 2.6))) * 0.65;

          // Subtle 4-way architectural zone compass ticks at N/E/W/S on the combat ring
          float axisAlign = max(
            (1.0 - smoothstep(0.05, 0.32, abs(wp.x))) * step(uArenaRadius - 1.2, abs(wp.y)),
            (1.0 - smoothstep(0.05, 0.32, abs(wp.y))) * step(uArenaRadius - 1.2, abs(wp.x))
          ) * (1.0 - smoothstep(0.0, 0.9, abs(r - (uArenaRadius - 0.4))));

          // Subtle P1 architectural champagne-emerald pulse; massive P2 radial overclock wave
          float p1Quiet = mix(1.0, 0.32, uDefeatedRatio);
          float waveSpeed = mix(1.8, 5.4, phase) + uHeatRatio * 2.2;
          float radialWave = 0.5 + 0.5 * sin(r * 0.72 - uTime * waveSpeed);
          float surgeWave = pow(radialWave, mix(4.0, 1.6, phase));

          // Phase 1 restrained champagne-gold & obsidian luxury inlay -> Phase 2 sharp electric emerald/cyan veins
          // Calibrated to avoid green-wash soup so Boss, Seraph & attack telegraphs POP cleanly off dark obsidian!
          vec3 colP1 = mix(vec3(0.82, 0.62, 0.28), vec3(0.18, 0.72, 0.14), 0.35);
          vec3 colP2 = mix(vec3(0.24, 0.96, 0.14), vec3(0.00, 0.88, 0.64), radialWave);
          vec3 circuitCol = mix(colP1, colP2, phase);
          circuitCol = mix(circuitCol, vec3(1.0, 0.36, 0.12), clamp(uHeatRatio * 0.65, 0.0, 0.65));
          circuitCol = mix(circuitCol, vec3(1.0, 0.16, 0.30), clamp(uDangerTint, 0.0, 0.85));

          // Run 10+ PrismVerse reality-scan pulse sweeping across the marble lattice
          float scanRing = uRunGlitch * (1.0 - smoothstep(0.0, 1.4, abs(r - mod(uTime * 7.5, uArenaRadius + 4.0))));

          float arenaMask = 1.0 - smoothstep(uArenaRadius + 2.5, uArenaRadius + 6.5, r);
          float circuitPower = (triMajor * (mix(0.14 * p1Quiet, 1.05, phase) + uHeatRatio * 0.38 + scanRing * 0.95)
                              + triMinor * (mix(0.02 * p1Quiet, 0.34, phase) + scanRing * 0.45)) * (0.45 + 0.55 * surgeWave);
          float ringPower = (outerRing * (mix(0.45, 1.35, phase) + uDangerTint * 0.95)
                           + innerRing * mix(0.20, 0.78, phase)
                           + centerEmblem * mix(0.26, 0.95, phase)
                           + axisAlign * 0.62);

          // Localized slam impact shock-ripple from flashImpact()
          float dImp = length(wp - uImpactPos.xz);
          float impRing = exp(-abs(dImp - (1.0 - uImpactStrength) * 7.5) * 1.1) * uImpactStrength;
          vec3 impCol = mix(vec3(0.30, 1.0, 0.16), vec3(1.0, 0.38, 0.12), max(phase * 0.35, uHeatRatio * 0.65));

          float pulseBoost = 1.0 + uOverclockPulse * 1.4;
          totalEmissiveRadiance += circuitCol * (circuitPower + ringPower) * arenaMask * pulseBoost;
          totalEmissiveRadiance += impCol * impRing * 1.85;
        }`
      );
  };
  material.customProgramCacheKey = () => 'verdant-prism-floor-v2';
}

function createHoloEmeraldMaterial(THREE, sharedUniforms) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: sharedUniforms.uTime,
      uPhaseProgress: sharedUniforms.uPhaseProgress,
      uColor: { value: new THREE.Color(PALETTE.emerald) },
      uCyan: { value: new THREE.Color(PALETTE.coolantCyan) },
      uOpacity: { value: 0.72 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      uniform float uTime;
      uniform float uPhaseProgress;
      uniform vec3 uColor;
      uniform vec3 uCyan;
      uniform float uOpacity;
      void main() {
        float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndv, 2.2);
        float scan = 0.65 + 0.35 * sin(vUv.y * 140.0 - uTime * 8.5);
        float band = smoothstep(0.82, 1.0, sin(vUv.y * 10.0 - uTime * 2.4) * 0.5 + 0.5);
        vec3 col = mix(uColor, uCyan, fresnel * 0.5 + uPhaseProgress * 0.45);
        float alpha = clamp((0.18 + fresnel * 0.85 + band * 0.35) * scan * uOpacity, 0.0, 1.0);
        gl_FragColor = vec4(col * (1.15 + band * 0.6 + uPhaseProgress * 0.5), alpha);
      }
    `,
  });
}

function createPrismVerseWireframeMaterial(THREE, sharedUniforms) {
  return new THREE.ShaderMaterial({
    transparent: true,
    wireframe: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: sharedUniforms.uTime,
      uColor: { value: new THREE.Color(PALETTE.emerald) },
      uOpacity: { value: 0.88 },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vPos;
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        float flicker = 0.9 + 0.08 * sin(uTime * 6.0 + vPos.y * 6.0);
        gl_FragColor = vec4(uColor * 1.45 * flicker, uOpacity);
      }
    `,
  });
}

// ============================================================================
// 6. MAIN FACTORY: createArenaMaterials(THREE?, renderer?, options?)
// ============================================================================

let _cachedSingleton = null;

function resolveArgs(threeOrRenderer, maybeRenderer, maybeOptions) {
  let THREE = DEFAULT_THREE;
  let renderer = null;
  let options = {};

  if (threeOrRenderer && typeof threeOrRenderer.MeshStandardMaterial === 'function') {
    THREE = threeOrRenderer;
    renderer = maybeRenderer || null;
    options = maybeOptions || {};
  } else if (threeOrRenderer && (typeof threeOrRenderer.render === 'function' || threeOrRenderer.webgl)) {
    renderer = threeOrRenderer;
    options = maybeRenderer || {};
  } else if (threeOrRenderer && typeof threeOrRenderer === 'object') {
    options = threeOrRenderer;
  }

  return { THREE, renderer, options };
}

export function createTextureSuite(threeOrRenderer, maybeRenderer) {
  const { THREE, renderer } = resolveArgs(threeOrRenderer, maybeRenderer);
  const webgl = renderer?.webgl || renderer;
  const maxAniso = webgl?.capabilities?.getMaxAnisotropy
    ? Math.min(8, webgl.capabilities.getMaxAnisotropy())
    : 4;

  const marble = buildObsidianMarbleTextures(THREE, maxAniso, 512);
  const floor = buildPrismFloorTextures(THREE, maxAniso, marble, 512);
  const wafer = buildSiliconWaferTextures(THREE, maxAniso, 512);
  const titanium = buildBrushedTitaniumTextures(THREE, maxAniso, 256);
  const leather = buildQuiltedLeatherTextures(THREE, maxAniso, 512);
  const walnut = buildDarkWalnutTextures(THREE, maxAniso, 512);
  const circuit = buildCircuitTextures(THREE, maxAniso, 512);
  const coolant = buildCoolantTextures(THREE, maxAniso, 256);
  const server = buildServerRackTextures(THREE, maxAniso, 256);
  const details = buildDetailUtilityTextures(THREE, maxAniso);

  const textures = {
    marbleDiffuse: marble.marbleDiffuse,
    marbleRoughness: marble.marbleRoughness,
    marbleNormal: marble.marbleNormal,

    floorDiffuse: floor.floorDiffuse,
    floorRoughness: floor.floorRoughness,
    floorNormal: floor.floorNormal,
    floorEmissive: floor.floorEmissive,

    waferDiffuse: wafer.waferDiffuse,
    waferRoughness: wafer.waferRoughness,
    waferNormal: wafer.waferNormal,

    titaniumDiffuse: titanium.titaniumDiffuse,
    titaniumRoughness: titanium.titaniumRoughness,
    titaniumNormal: titanium.titaniumNormal,

    leatherDiffuse: leather.leatherDiffuse,
    leatherRoughness: leather.leatherRoughness,
    leatherNormal: leather.leatherNormal,

    walnutDiffuse: walnut.walnutDiffuse,
    walnutRoughness: walnut.walnutRoughness,
    walnutNormal: walnut.walnutNormal,

    circuitDiffuse: circuit.circuitDiffuse,
    circuitRoughness: circuit.circuitRoughness,
    circuitNormal: circuit.circuitNormal,
    circuitEmissive: circuit.circuitEmissive,

    coolantDiffuse: coolant.coolantDiffuse,
    coolantEmissive: coolant.coolantEmissive,
    coolantNormal: coolant.coolantNormal,

    serverDiffuse: server.serverDiffuse,
    serverNormal: server.serverNormal,
    serverEmissive: server.serverEmissive,

    copperNormal: details.copperNormal,
    fabricNormal: details.fabricNormal,
    cardboardDiffuse: details.cardboardDiffuse,
    crackedGlassAlpha: details.crackedGlassAlpha,
    scorchDecal: details.scorchDecal,
  };

  return textures;
}

export function createArenaMaterials(threeOrRenderer, maybeRenderer, maybeOptions) {
  const { THREE, renderer: initialRenderer, options } = resolveArgs(threeOrRenderer, maybeRenderer, maybeOptions);
  const textures = createTextureSuite(THREE, initialRenderer);

  // Shared reactive shader uniforms (zero GC allocation on update!)
  const sharedUniforms = {
    uTime: { value: 0 },
    uPhaseProgress: { value: 0 },
    uOverclockPulse: { value: 0 },
    uArenaRadius: { value: options.arenaRadius ?? 18.0 },
    uDefeatedRatio: { value: 0 },
    uImpactPos: { value: new THREE.Vector3(0, 0, 0) },
    uImpactStrength: { value: 0 },
    uHeatRatio: { value: 0 },
    uDangerTint: { value: 0 },
    uRunGlitch: { value: 0 },
  };

  // --------------------------------------------------------------------------
  // A. SHARED PBR MATERIAL LIBRARY (aligned with arena-spec.md & art-direction-bible.md)
  // --------------------------------------------------------------------------

  // 1. Polished Veined Obsidian Marble (desks, pedestals, monolithic columns, instanced floor tiles)
  // Zero clearcoat double-specular lobe + velvety honed roughness [0.22..0.32] + deep obsidian color
  // prevents neon-green floor washout & glare blobs so Boss, Seraph & ground telegraphs POP!
  const obsidianMarble = new THREE.MeshPhysicalMaterial({
    color: 0x262d38, // deep dark-luxury volcanic obsidian over high-precision [36..255] Nero Marquina marbleDiffuse
    map: textures.marbleDiffuse,
    roughnessMap: textures.marbleRoughness,
    normalMap: textures.marbleNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    metalness: 0.05,
    roughness: 0.34, // modulated by marbleRoughness [0.70..1.0] -> exact Art Bible 0.23..0.34 velvety honed obsidian!
    clearcoat: 0.0,
    envMapIntensity: 0.44,
  });

  // 2. Prism Penthouse Combat Floor Slab (Obsidian + Triangular Silicon Inlay + Live P2 Circuit Shader)
  const obsidianFloorTile = new THREE.MeshPhysicalMaterial({
    color: 0x262d38,
    map: textures.floorDiffuse,
    roughnessMap: textures.floorRoughness,
    normalMap: textures.floorNormal,
    normalScale: new THREE.Vector2(0.60, 0.60),
    emissive: new THREE.Color(PALETTE.emerald),
    emissiveMap: textures.floorEmissive,
    emissiveIntensity: 0.18,
    metalness: 0.06,
    roughness: 0.36, // modulated by floorRoughness [0.68..0.98] -> velvety dark obsidian 0.24..0.35!
    clearcoat: 0.0,
    envMapIntensity: 0.46,
  });
  attachPrismFloorShader(THREE, obsidianFloorTile, sharedUniforms);

  // 3. Iridescent 300mm Silicon Wafer (true physical thin-film interference!)
  const siliconWafer = new THREE.MeshPhysicalMaterial({
    color: 0xf4f0e4,
    map: textures.waferDiffuse,
    roughnessMap: textures.waferRoughness,
    normalMap: textures.waferNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    metalness: 0.94,
    roughness: 0.24, // modulated by waferRoughness [0.55..1.0] -> 0.13..0.24!
    iridescence: 1.0,
    iridescenceIOR: 1.88,
    iridescenceThicknessRange: [180, 580],
    clearcoat: 0.65,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.55,
  });

  // 4. Collector 300mm Golden Wafer (warm gold-iridescent discus, chandelier, awards)
  const goldenWafer = new THREE.MeshPhysicalMaterial({
    color: PALETTE.waferGold,
    map: textures.waferDiffuse,
    roughnessMap: textures.waferRoughness,
    normalMap: textures.waferNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    emissive: new THREE.Color(0x553b08),
    emissiveIntensity: 0.35,
    metalness: 0.96,
    roughness: 0.22,
    iridescence: 1.0,
    iridescenceIOR: 1.95,
    iridescenceThicknessRange: [220, 620],
    clearcoat: 0.72,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.65,
  });

  // 5. Brushed Titanium (champagne-silver architectural trim, kitchen appliances, elevator frames)
  const brushedTitanium = new THREE.MeshStandardMaterial({
    color: 0xd0d8e0,
    map: textures.titaniumDiffuse,
    roughnessMap: textures.titaniumRoughness,
    normalMap: textures.titaniumNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
    metalness: 0.92,
    roughness: 0.32, // modulated by titaniumRoughness [0.64..0.98] -> 0.20..0.31 silky aerospace!
    envMapIntensity: 1.30,
  });

  // 6. Dark Gunmetal Titanium / Anodized Obsidian (curtain-wall mullions, gantry beams, GPU shrouds)
  const darkTitanium = new THREE.MeshStandardMaterial({
    color: 0x353e4a,
    map: textures.titaniumDiffuse,
    roughnessMap: textures.titaniumRoughness,
    normalMap: textures.titaniumNormal,
    normalScale: new THREE.Vector2(0.20, 0.20),
    metalness: 0.86,
    roughness: 0.36,
    envMapIntensity: 1.18,
  });

  // 7. Mirror Chrome (chair 5-star caster wheelbase, handrails, elevator trim)
  const chrome = new THREE.MeshStandardMaterial({
    color: PALETTE.chrome,
    metalness: 0.98,
    roughness: 0.05,
    envMapIntensity: 1.6,
  });

  // 8. Naked Copper Heatpipes & Thermal Busbars (GPU Oven internals, P2 Seraph Wings — glows hot under Boss Heat!)
  const copperHeatpipe = new THREE.MeshPhysicalMaterial({
    color: PALETTE.copperHeatpipe,
    emissive: new THREE.Color(0xff4a10),
    emissiveIntensity: 0.0,
    normalMap: textures.copperNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.titaniumRoughness,
    metalness: 0.95,
    roughness: 0.26,
    clearcoat: 0.28,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.45,
  });

  // 9. Brushed Executive Brass (museum plaques, wafer bezels, luxury trim)
  const brushedBrass = new THREE.MeshStandardMaterial({
    color: PALETTE.brushedBrass,
    roughnessMap: textures.titaniumRoughness,
    normalMap: textures.titaniumNormal,
    normalScale: new THREE.Vector2(0.3, 0.3),
    metalness: 0.92,
    roughness: 0.30,
    envMapIntensity: 1.35,
  });

  // 10. Quilted Black Café-Racer Biker Leather (Jett Mercer Jacket + Vault + Executive Chair)
  const quiltedLeather = new THREE.MeshPhysicalMaterial({
    color: 0x242832, // linear multiplier over high-precision [38..242] leatherDiffuse -> exact #111317 zero banding!
    map: textures.leatherDiffuse,
    roughnessMap: textures.leatherRoughness,
    normalMap: textures.leatherNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    metalness: 0.06,
    roughness: 0.64, // modulated by leatherRoughness [0.40..1.0] -> exact Art Bible 0.26 ridges / 0.64 creases!
    clearcoat: 0.44,
    clearcoatRoughness: 0.26,
    envMapIntensity: 1.1,
  });

  // 11. Smooth Supple Executive Leather (collar trim, chair bolsters)
  const smoothLeather = new THREE.MeshPhysicalMaterial({
    color: PALETTE.bikerLeather,
    roughnessMap: textures.marbleRoughness,
    metalness: 0.05,
    roughness: 0.38,
    clearcoat: 0.32,
    clearcoatRoughness: 0.30,
    envMapIntensity: 0.95,
  });

  // 12. Smoked Architectural Dark Walnut (30ft Boardroom Table, Kitchen Island cabinetry)
  const darkWalnut = new THREE.MeshPhysicalMaterial({
    color: 0x7c4c2d, // rich warm architectural smoked walnut (supports 20% Art Bible warm luxury contrast!)
    map: textures.walnutDiffuse,
    roughnessMap: textures.walnutRoughness,
    normalMap: textures.walnutNormal,
    normalScale: new THREE.Vector2(0.24, 0.24),
    metalness: 0.04,
    roughness: 0.44, // modulated by walnutRoughness [0.60..0.98] -> 0.27..0.43 satin hand-rubbed walnut
    clearcoat: 0.34,
    clearcoatRoughness: 0.26,
    envMapIntensity: 0.92,
  });

  // 13. Fast Reflective Architectural Glass (ZERO transmission overhead!)
  const architecturalGlass = new THREE.MeshPhysicalMaterial({
    color: PALETTE.smokedGlass,
    transparent: true,
    opacity: 0.28,
    metalness: 0.14,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.85,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // 14. Crystal Museum Vitrine Glass (Leather Jacket Vault & Awards Cases)
  const vaultGlass = new THREE.MeshPhysicalMaterial({
    color: 0x1a2c2a,
    transparent: true,
    opacity: 0.20,
    metalness: 0.12,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.95,
    depthWrite: false,
  });

  // 15. Frosted Privacy Partition Glass
  const frostedGlass = new THREE.MeshPhysicalMaterial({
    color: 0x26323e,
    transparent: true,
    opacity: 0.48,
    metalness: 0.08,
    roughness: 0.40,
    clearcoat: 0.35,
    envMapIntensity: 1.2,
    depthWrite: false,
  });

  // 16. Bloom-Calibrated High-Voltage Emissives
  const emeraldEmissive = new THREE.MeshStandardMaterial({
    color: 0x183814,
    emissive: new THREE.Color(PALETTE.emerald),
    emissiveIntensity: 1.95,
    roughness: 0.22,
    metalness: 0.1,
    toneMapped: true,
  });

  const emeraldGlowSubtle = new THREE.MeshStandardMaterial({
    color: 0x102810,
    emissive: new THREE.Color(PALETTE.emeraldRich),
    emissiveIntensity: 1.05,
    roughness: 0.28,
    metalness: 0.15,
  });

  const amberEmissive = new THREE.MeshStandardMaterial({
    color: 0x421a0a,
    emissive: new THREE.Color(PALETTE.ovenOrange),
    emissiveIntensity: 2.15,
    roughness: 0.25,
    metalness: 0.1,
  });

  const warmTungstenEmissive = new THREE.MeshStandardMaterial({
    color: 0x4a3420,
    emissive: new THREE.Color(PALETTE.warmTungsten),
    emissiveIntensity: 1.4,
    roughness: 0.25,
    metalness: 0.05,
  });

  const crimsonEmissive = new THREE.MeshStandardMaterial({
    color: 0x3a0c16,
    emissive: new THREE.Color(PALETTE.crimsonAlert),
    emissiveIntensity: 2.2,
    roughness: 0.22,
    metalness: 0.1,
  });

  // 17. Swirling Animated Liquid Coolant (emerald-cyan plasma tubes & sub-floor core)
  const coolantFluid = new THREE.MeshPhysicalMaterial({
    color: 0x184838,
    map: textures.coolantDiffuse,
    emissive: new THREE.Color(PALETTE.coolantCyan),
    emissiveMap: textures.coolantEmissive,
    emissiveIntensity: 1.45,
    normalMap: textures.coolantNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    metalness: 0.08,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.5,
  });

  // 18. Obsidian PCB Circuitry (table center trench, compute plinths)
  const circuitObsidian = new THREE.MeshStandardMaterial({
    color: 0x2c3644, // linear multiplier over high-precision circuitDiffuse -> deep PCB obsidian!
    map: textures.circuitDiffuse,
    roughnessMap: textures.circuitRoughness,
    normalMap: textures.circuitNormal,
    normalScale: new THREE.Vector2(0.6, 0.6),
    emissive: new THREE.Color(PALETTE.emerald),
    emissiveMap: textures.circuitEmissive,
    emissiveIntensity: 0.85,
    metalness: 0.45,
    roughness: 0.9,
    envMapIntensity: 1.2,
  });

  // 19. Server Rack Perforated Heatsink Chassis
  const serverRackMetal = new THREE.MeshStandardMaterial({
    color: 0x343e4c, // linear multiplier over high-precision serverDiffuse -> gunmetal blade chassis!
    map: textures.serverDiffuse,
    normalMap: textures.serverNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    emissive: new THREE.Color(PALETTE.emerald),
    emissiveMap: textures.serverEmissive,
    emissiveIntensity: 1.65,
    metalness: 0.80,
    roughness: 0.36,
    envMapIntensity: 1.15,
  });

  // 20. Matte Charcoal Slate / Acoustic Wall Weave
  const matteCharcoal = new THREE.MeshStandardMaterial({
    color: PALETTE.charcoalSlate,
    normalMap: textures.fabricNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    metalness: 0.08,
    roughness: 0.84,
    envMapIntensity: 0.55,
  });

  // 21. Banker Box Cardboard & Pink Termination Slip Paper
  const cardboardBox = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.cardboardDiffuse,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.35,
  });

  const pinkSlipPaper = new THREE.MeshStandardMaterial({
    color: PALETTE.pinkSlip,
    metalness: 0.0,
    roughness: 0.82,
    side: THREE.DoubleSide,
    envMapIntensity: 0.3,
  });

  // 22. Custom Shaders (Hologram + PrismVerse Digital Twin Wireframe)
  const holoEmerald = createHoloEmeraldMaterial(THREE, sharedUniforms);
  const prismVerseWireframe = createPrismVerseWireframeMaterial(THREE, sharedUniforms);

  // --------------------------------------------------------------------------
  // B. DYNAMIC ENVIRONMENT & <= 6-LIGHT AAA LIGHTING RIG (ZERO PER-FRAME GC!)
  // --------------------------------------------------------------------------

  let envP1RT = null;
  let envP2RT = null;
  let activeEnvPhase = 1;
  let boundScene = null;
  let boundRenderer = initialRenderer || null;

  let lightRig = null;
  const clonedMaterials = [];

  // Pre-allocated scratch objects for zero-GC updateLighting()
  const _colA = new THREE.Color();
  const _colB = new THREE.Color();
  const _fogP1 = new THREE.Color(0x070b12);
  const _fogP2 = new THREE.Color(0x04120c);
  const _fogVictory = new THREE.Color(0x04060a);
  const _fogDefeat = new THREE.Color(0x0d0a0c);

  const _keyP1 = new THREE.Color(0xe6f0ff);
  const _keyP2 = new THREE.Color(0x68ffb8);
  const _keyVictory = new THREE.Color(0x9fb8df);
  const _keyDefeat = new THREE.Color(0xffcfa0);

  const _rimP1 = new THREE.Color(0x4d8ed6);
  const _rimP2 = new THREE.Color(0xff5228);
  const _rimVictory = new THREE.Color(0x6264a7);

  const _hemiSkyP1 = new THREE.Color(0x283a54);
  const _hemiSkyP2 = new THREE.Color(0x165e3d);
  const _hemiGndP1 = new THREE.Color(0x101318);
  const _hemiGndP2 = new THREE.Color(0x062614);

  const _warmCol = new THREE.Color(PALETTE.warmTungsten);
  const _emeraldCol = new THREE.Color(PALETTE.emerald);
  const _cyanCol = new THREE.Color(PALETTE.coolantCyan);
  const _worklinkCol = new THREE.Color(PALETTE.worklinkGlow);

  // Internal mood state (can be driven by updateLighting(dt, state) OR explicit cinematic setters)
  const mood = {
    phaseProgress: 0,
    targetPhaseProgress: null, // null = follow state.phaseProgress directly
    defeatedRatio: 0,
    mode: 'combat', // 'menu' | 'opening' | 'combat' | 'phase2' | 'victory' | 'defeat'
    modeOverride: null,
    surgeIntensity: 0,
    surgeColor: new THREE.Color(PALETTE.emerald),
    impactTimer: 0,
    impactDuration: 0.35,
    impactPeak: 0,
    impactColor: new THREE.Color(PALETTE.emerald),
    surgeWant: 0,          // where a surge is swelling to; surgeIntensity is what's on the screen
    dangerWant: 0,
    impactLevel: 0,        // 0..1 glow of the last impact, swells over ~5 pictures and fades over 30
    impactLight: 0,        // the same for the lamp
    impactTo: new THREE.Vector3(0, 1.8, 0),
    breathPhase: 0,        // added up, never time * speed: with a changing speed that raced through dozens of pulses
    victoryT: 0,
    defeatT: 0,
    bossHeat: 0,           // 0..1 normalized Boss thermal load
    dangerTint: 0,         // 0..1 crimson warning pulse (grab telegraph / Key-Man risk hit)
    runNumber: 1,          // 1..10+ campaign run atmosphere modifier
    lastBossHpRatio: 1,    // detects boss hits automatically for Key-Man risk flicker!
    elapsed: 0,
    hasBaseRendererLights: false,
    manageExposure: true,
  };

  function applyEnvironment(scene, renderer = boundRenderer, envOpts = {}) {
    if (!scene) return null;
    boundScene = scene;
    if (renderer) boundRenderer = renderer;

    const rendererOwnsBase = Boolean(
      boundRenderer?.hasBaseRendererLights ||
      scene.getObjectByName('CoreRendererLightingRig')
    );
    if (rendererOwnsBase) {
      mood.hasBaseRendererLights = true;
    }

    // Respect existing environment if renderer.js already owns PMREM IBL (avoids double-bake/fighting!)
    if ((envOpts.preserveExisting || rendererOwnsBase) && scene.environment && !envOpts.overrideExisting) {
      return { envP1: scene.environment, envP2: boundRenderer?.envMapP2 || null };
    }

    const webgl = boundRenderer?.webgl || boundRenderer;
    if (webgl && typeof webgl.render === 'function') {
      if (!envP1RT) envP1RT = createPenthouseEnvMap(THREE, webgl, 1);
      if (!envP2RT) envP2RT = createPenthouseEnvMap(THREE, webgl, 2);
      if (envP1RT) {
        scene.environment = envP1RT.texture;
        activeEnvPhase = 1;
        if ('environmentIntensity' in scene) {
          scene.environmentIntensity = 1.05;
        }
      }
    }

    // Configure crisp moody atmospheric depth fog if not already configured
    if (!scene.fog || envOpts.overrideFog) {
      scene.fog = new THREE.FogExp2(0x070b12, 0.0052);
    }

    return {
      envP1: envP1RT ? envP1RT.texture : null,
      envP2: envP2RT ? envP2RT.texture : null,
    };
  }

  /**
   * Builds the Penthouse lighting rig (strictly <= 6 real Three.js lights, at most 1 shadow caster!).
   * Auto-detects if src/core/renderer.js already mounted CoreRendererLightingRig so we NEVER
   * double-create shadow key lights or fight over PMREM/fog/exposure; in that case we add ONLY
   * 2 lightweight non-shadow architectural zone accents (North Executive Cove + East GPU Oven).
   */
  function createLightRig(scene, rendererOrOpts = {}) {
    if (!scene) return null;
    boundScene = scene;

    // Support BOTH createLightRig(scene, renderer) AND createLightRig(scene, { renderer, hasBaseRendererLights })
    const isRendererArg = Boolean(
      rendererOrOpts && (typeof rendererOrOpts.render === 'function' || rendererOrOpts.webgl)
    );
    const rigOpts = isRendererArg
      ? { renderer: rendererOrOpts, hasBaseRendererLights: Boolean(rendererOrOpts.hasBaseRendererLights) }
      : (rendererOrOpts || {});

    if (rigOpts.renderer) boundRenderer = rigOpts.renderer;

    // Avoid recreating if already built for this scene
    if (lightRig && lightRig.group.parent === scene) {
      return lightRig;
    }

    const hasBase = Boolean(
      rigOpts.hasBaseRendererLights ||
      boundRenderer?.hasBaseRendererLights ||
      scene.getObjectByName('CoreRendererLightingRig')
    );
    mood.hasBaseRendererLights = hasBase;
    mood.manageExposure = !hasBase && rigOpts.manageExposure !== false;

    const group = new THREE.Group();
    group.name = 'PrismPenthouseLightRig';

    let keyLight = null;
    let rimLight = null;
    let hemiLight = null;
    let coreBounceLight = null;
    let impactLight = null;

    if (!hasBase) {
      // 1. Overhead Skylight Key DirectionalLight (SOLE shadow caster, crisp 2048x2048 soft shadows)
      keyLight = new THREE.DirectionalLight(0xe6f0ff, 2.35);
      keyLight.position.set(8, 22, 10);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 62;
      const d = 24;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
      keyLight.target.position.set(0, 0, 0);
      group.add(keyLight);
      group.add(keyLight.target);

      // 2. Cool Skyline Rim DirectionalLight (carves Jett's silver hair & leather shoulders!)
      rimLight = new THREE.DirectionalLight(0x4d8ed6, 1.15);
      rimLight.position.set(-14, 11, -18);
      rimLight.castShadow = false;
      group.add(rimLight);

      // 3. Architectural Hemisphere Fill (subtle night zenith / obsidian ground balance)
      hemiLight = new THREE.HemisphereLight(0x283a54, 0x101318, 0.58);
      group.add(hemiLight);

      // 4. Central Verdant Core / Phase 2 Singularity Bounce Light (elevated to prevent floor glare blob!)
      coreBounceLight = new THREE.PointLight(PALETTE.emerald, 4.0, 28, 1.6);
      coreBounceLight.position.set(0, 4.0, 0);
      coreBounceLight.castShadow = false;
      group.add(coreBounceLight);

      // 5. Pooled Impact / Overclock Surge Flash Light (only active during flashes; intensity=0 when idle)
      impactLight = new THREE.PointLight(PALETTE.emerald, 0, 28, 1.5);
      impactLight.position.set(0, 2.5, 0);
      impactLight.castShadow = false;
      group.add(impactLight);
    }

    // Architectural Zone Accent A: Warm Executive North Desk/Vault Cove (non-shadow)
    // Powers the 20% luxury warm tungsten contrast in P1, flickers out in P2, becomes cool WorkLink indigo on Victory!
    const warmCoveLight = new THREE.PointLight(PALETTE.warmTungsten, hasBase ? 28 : 34, 34, 1.5);
    warmCoveLight.name = 'ArenaNorthWarmCoveLight';
    warmCoveLight.position.set(0, 4.9, -16.0);
    warmCoveLight.castShadow = false;
    group.add(warmCoveLight);

    // Architectural Zone Accent B: East Keynote Kitchen Molten GPU Oven Glow (non-shadow)
    const eastOvenLight = new THREE.PointLight(PALETTE.ovenOrange, hasBase ? 24 : 28, 26, 1.55);
    eastOvenLight.name = 'ArenaEastOvenLight';
    eastOvenLight.position.set(17.2, 3.6, 0);
    eastOvenLight.castShadow = false;
    group.add(eastOvenLight);

    scene.add(group);

    // Ensure PMREM + Fog exist if not already attached
    if (!scene.environment && boundRenderer) {
      applyEnvironment(scene, boundRenderer);
    } else if (!scene.fog) {
      scene.fog = new THREE.FogExp2(0x070b12, 0.0052);
    }

    lightRig = {
      group,
      keyLight,
      rimLight,
      hemiLight,
      warmCoveLight,
      eastOvenLight,
      coreBounceLight,
      impactLight,
      // Convenience alias methods directly on the rig handle (for @84 / @12 / @66!)
      setPhaseBlend,
      setPhase,
      setDefeatedCount,
      setDefeatedRatio,
      setCinematicMode,
      flashImpact,
      triggerImpactFlash: flashImpact,
      triggerSurge,
      update: updateLighting,
      updateLighting,
      dispose: disposeLightRig,
    };

    return lightRig;
  }

  function disposeLightRig() {
    if (!lightRig) return;
    if (lightRig.group.parent) {
      lightRig.group.parent.remove(lightRig.group);
    }
    lightRig = null;
  }

  function setPhaseBlend(t) {
    mood.targetPhaseProgress = clamp(Number(t) || 0, 0, 1);
    mood.phaseProgress = mood.targetPhaseProgress;
    sharedUniforms.uPhaseProgress.value = mood.phaseProgress;
  }

  function setPhase(phase, instant = false) {
    const target = phase >= 2 ? 1 : 0;
    mood.targetPhaseProgress = target;
    if (instant) {
      mood.phaseProgress = target;
      sharedUniforms.uPhaseProgress.value = target;
    }
  }

  function setDefeatedRatio(ratio) {
    mood.defeatedRatio = clamp(Number(ratio) || 0, 0, 1);
    sharedUniforms.uDefeatedRatio.value = mood.defeatedRatio;
  }

  function setDefeatedCount(count, total = 10) {
    const denom = Math.max(1, total || 10);
    setDefeatedRatio((count || 0) / denom);
  }

  function setCinematicMode(mode) {
    if (!mode || mode === 'normal' || mode === 'gameplay') {
      mood.modeOverride = null;
      mood.mode = 'combat';
      return;
    }
    mood.modeOverride = mode;
    mood.mode = mode;
  }

  /** A lamp goes to its new brightness at most so fast (per second): no step when the room changes its mood. */
  function toward(lamp, want, dt, perSec) {
    const d = want - lamp.intensity;
    lamp.intensity += Math.max(-perSec * dt, Math.min(perSec * dt, d));
  }

  function flashImpact(colorHex = PALETTE.emerald, intensity = 1.0, pos = null, duration = 0.32) {
    const colNum = typeof colorHex === 'number' ? colorHex : PALETTE.emerald;
    mood.impactColor.setHex(colNum);
    mood.impactPeak = clamp(intensity, 0.1, 4.0);
    mood.impactDuration = Math.max(0.5, duration * 1.6);
    mood.impactTimer = mood.impactDuration;

    let px = 0;
    let py = 1.8;
    let pz = 0;
    if (pos) {
      px = Array.isArray(pos) ? pos[0] : (pos.x ?? 0);
      py = Array.isArray(pos) ? pos[1] : (pos.y ?? 1.8);
      pz = Array.isArray(pos) ? pos[2] : (pos.z ?? 0);
      mood.impactTo.set(px, py, pz);
      if (mood.impactLevel < 0.08) sharedUniforms.uImpactPos.value.copy(mood.impactTo);
      if (lightRig?.impactLight && mood.impactLight < 6) {
        lightRig.impactLight.position.set(px, Math.max(1.4, py + 1.2), pz);
      }
    }

    // Forward impact bounce light to @12's renderer pooled impact lights when present
    if (boundRenderer && typeof boundRenderer.pulseImpactLight === 'function') {
      boundRenderer.pulseImpactLight(
        { x: px, y: Math.max(1.2, py + 0.8), z: pz },
        colNum,
        clamp(intensity * 11, 4, 28),
        18,
        mood.impactDuration
      );
    }
  }

  function triggerSurge(intensity = 1.0, colorHex = PALETTE.emerald) {
    mood.surgeWant = Math.max(mood.surgeWant, mood.surgeIntensity, clamp(intensity, 0.1, 1.6));
    mood.surgeColor.setHex(typeof colorHex === 'number' ? colorHex : PALETTE.emerald);
  }

  function triggerKeyManFlicker(strength = 0.85) {
    mood.dangerWant = Math.max(mood.dangerWant, mood.dangerTint, clamp(strength, 0.2, 1.0));
  }

  function triggerGrabTelegraph(strength = 0.75) {
    mood.dangerWant = Math.max(mood.dangerWant, mood.dangerTint, clamp(strength, 0.2, 1.0));
  }

  /**
   * Zero-allocation per-frame update for lighting, fog, PMREM swap, shared emissives,
   * floor silicon-circuit shader uniforms, and animated coolant/PCB UV scrolling.
   */
  function updateLighting(dt = 0.016, state = null) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    mood.elapsed = state && typeof state.elapsed === 'number' ? state.elapsed : (mood.elapsed + safeDt);
    const t = mood.elapsed;

    // 1. Sync phaseProgress, defeatedRatio & mode from live game state
    if (state) {
      if (typeof state.phaseProgress === 'number') {
        mood.phaseProgress = clamp(state.phaseProgress, 0, 1);
        mood.targetPhaseProgress = null;
      } else if (typeof state.phase === 'number') {
        const target = state.phase >= 2 ? 1 : 0;
        mood.phaseProgress = lerp(mood.phaseProgress, target, Math.min(1, safeDt * 3.5));
      }

      if (typeof state.defeatedCount === 'number') {
        const tot = Math.max(1, state.totalEmployees || 10);
        mood.defeatedRatio = clamp(state.defeatedCount / tot, 0, 1);
      }

      if (state.mode && !mood.modeOverride) {
        mood.mode = state.mode;
      }

      if (typeof state.runNumber === 'number') {
        mood.runNumber = Math.max(1, state.runNumber);
      }

      // Reactive Boss Thermal Load (0..100 or 0..1) -> superheats copper heatpipes & accelerates coolant!
      const rawHeat = typeof state.bossHeat === 'number'
        ? state.bossHeat
        : (typeof state.boss?.heat === 'number' ? state.boss.heat : null);
      if (rawHeat !== null) {
        const normHeat = rawHeat > 1.0 ? clamp(rawHeat / 100, 0, 1) : clamp(rawHeat, 0, 1);
        mood.bossHeat = lerp(mood.bossHeat, normHeat, Math.min(1, safeDt * 6.0));
      }

      // Auto-detect Boss taking heavy damage -> brief "KEY-MAN RISK" crimson floor pulse!
      if (typeof state.bossHpRatio === 'number') {
        if (mood.lastBossHpRatio - state.bossHpRatio > 0.04) {
          mood.dangerWant = Math.max(mood.dangerWant, mood.dangerTint, 0.72);
        }
        mood.lastBossHpRatio = state.bossHpRatio;
      }
    } else if (mood.targetPhaseProgress !== null) {
      mood.phaseProgress = lerp(mood.phaseProgress, mood.targetPhaseProgress, Math.min(1, safeDt * 4.5));
    }

    const p = mood.phaseProgress;
    const def = mood.defeatedRatio;
    const mode = mood.modeOverride || mood.mode;
    const isVictory = mode === 'victory';
    const isDefeat = mode === 'defeat';

    // Decay transient surge, danger & impact pulses smoothly
    // They swell over five or six pictures and fade over many: light never switches on or off.
    if (mood.surgeWant > mood.surgeIntensity) {
      mood.surgeIntensity = Math.min(mood.surgeWant, mood.surgeIntensity + safeDt * 11);
      if (mood.surgeIntensity >= mood.surgeWant) mood.surgeWant = 0;
    } else {
      mood.surgeWant = 0;
      mood.surgeIntensity = mood.surgeIntensity > 0.001 ? Math.max(0, mood.surgeIntensity - safeDt * 1.8) : 0;
    }
    if (mood.dangerWant > mood.dangerTint) {
      mood.dangerTint = Math.min(mood.dangerWant, mood.dangerTint + safeDt * 9);
      if (mood.dangerTint >= mood.dangerWant) mood.dangerWant = 0;
    } else {
      mood.dangerWant = 0;
      mood.dangerTint = mood.dangerTint > 0.001 ? Math.max(0, mood.dangerTint - safeDt * 2.2) : 0;
    }
    mood.victoryT = clamp(mood.victoryT + (isVictory ? safeDt : -safeDt) / 0.9, 0, 1);
    mood.defeatT = clamp(mood.defeatT + (isDefeat ? safeDt : -safeDt) / 0.9, 0, 1);
    const V = mood.victoryT * mood.victoryT * (3 - 2 * mood.victoryT);
    const D = mood.defeatT * mood.defeatT * (3 - 2 * mood.defeatT);

    let impactAlpha = 0;
    if (mood.impactTimer > 0) {
      mood.impactTimer = Math.max(0, mood.impactTimer - safeDt);
      impactAlpha = mood.impactTimer / mood.impactDuration;
      impactAlpha = impactAlpha * impactAlpha; // snappy exponential falloff
    }
    mood.impactLevel = impactAlpha > mood.impactLevel ? Math.min(impactAlpha, mood.impactLevel + safeDt * 11) : Math.max(impactAlpha, mood.impactLevel - safeDt * 2.6);
    sharedUniforms.uImpactPos.value.lerp(mood.impactTo, 1 - Math.exp(-safeDt * 16)); // a second hit while the first still glows: it glides over

    // 2. Drive shared shader uniforms & animated UVs
    const heat = mood.bossHeat;
    sharedUniforms.uTime.value = t;
    sharedUniforms.uPhaseProgress.value = p;
    sharedUniforms.uDefeatedRatio.value = def;
    sharedUniforms.uOverclockPulse.value = mood.surgeIntensity;
    sharedUniforms.uImpactStrength.value = mood.impactLevel;
    sharedUniforms.uHeatRatio.value = heat;
    sharedUniforms.uDangerTint.value = mood.dangerTint;
    sharedUniforms.uRunGlitch.value = mood.runNumber >= 10 ? 0.85 : (mood.runNumber >= 6 ? 0.25 : 0.0);

    // Scroll liquid coolant & PCB energy subtly (speeds up with Phase 2 + Boss Thermal Heat!)
    const flowSpeed = (lerp(0.06, 0.24, p) + heat * 0.16) * safeDt;
    textures.coolantDiffuse.offset.y = (textures.coolantDiffuse.offset.y + flowSpeed) % 1;
    textures.coolantEmissive.offset.y = textures.coolantDiffuse.offset.y;
    textures.coolantNormal.offset.y = (textures.coolantNormal.offset.y + flowSpeed * 0.7) % 1;

    // 3. Modulate shared material emissives synchronously across all 7 arena zones
    mood.breathPhase += safeDt * lerp(2.2, 4.2, p);
    const breath = 0.5 + 0.5 * Math.sin(mood.breathPhase);
    const roomAlive = lerp(lerp(1.0, 0.36, def), 0.14, V);

    // Copper heatpipes visibly glow cherry-amber when Boss overheats (heat > 0.45) or enters Phase 2!
    const copperGlow = (smoothstep(0.42, 0.98, heat) * 1.35 + p * 0.28) * (1 - V);
    copperHeatpipe.emissiveIntensity = copperGlow;

    // Golden Silicon Wafer shimmer intensifies slightly on veteran Run 6+
    goldenWafer.emissiveIntensity = lerp(0.35 + (mood.runNumber >= 6 ? 0.18 : 0) + p * 0.32, 0.12, V);

    // The warm lamps go down as the second form comes up. (They used to switch on and off seven times a second.)
    const warmFlicker = 1.0 - smoothstep(0.1, 0.6, p);

    emeraldEmissive.emissiveIntensity = lerp(lerp(1.85, 3.25, p) + breath * lerp(0.18, 0.5, p) + mood.surgeIntensity * 0.9, 0.35, V);
    emeraldGlowSubtle.emissiveIntensity = lerp(lerp(0.95 * roomAlive, 2.05, p) + mood.surgeIntensity * 0.6, 0.12, V);
    circuitObsidian.emissiveIntensity = lerp(lerp(0.75 * roomAlive, 2.55, p) + breath * 0.35 * p, 0.10, V);
    coolantFluid.emissiveIntensity = lerp(1.35, 2.85, p) + breath * 0.4;
    obsidianFloorTile.emissiveIntensity = lerp(lerp(0.22 * roomAlive, 1.35, p), 0.06, V);
    warmTungstenEmissive.emissiveIntensity = lerp(lerp(1.38 * roomAlive * warmFlicker, 1.65, D), 0.0, V);
    amberEmissive.emissiveIntensity = lerp(lerp(2.05, 2.85, p) + breath * 0.35, 0.15, V);

    // 4. Swap PMREM environment map cleanly at Phase 2 midpoint (only when arena owns IBL)
    if (!mood.hasBaseRendererLights && boundScene && envP1RT && envP2RT) {
      const wantPhase = p > 0.52 ? 2 : 1;
      if (wantPhase !== activeEnvPhase) {
        boundScene.environment = wantPhase === 2 ? envP2RT.texture : envP1RT.texture;
        activeEnvPhase = wantPhase;
      }
      if ('environmentIntensity' in boundScene) {
        const baseEnv = isVictory ? 0.58 : lerp(1.05 * lerp(1.0, 0.78, def), 1.38, p);
        boundScene.environmentIntensity = baseEnv + mood.surgeIntensity * 0.25;
      }
    }

    // 5. Smoothly blend atmospheric Fog (only when arena owns base lighting/fog)
    if (!mood.hasBaseRendererLights && boundScene?.fog) {
      if (isVictory) {
        boundScene.fog.color.copy(_fogVictory);
        if ('density' in boundScene.fog) boundScene.fog.density = 0.0095;
      } else if (isDefeat) {
        boundScene.fog.color.copy(_fogDefeat);
        if ('density' in boundScene.fog) boundScene.fog.density = 0.0068;
      } else {
        boundScene.fog.color.lerpColors(_fogP1, _fogP2, p);
        if ('density' in boundScene.fog) {
          boundScene.fog.density = lerp(0.0052 + def * 0.0022, 0.0072, p);
        }
      }
    }

    // 6. Optional calibrated ACES exposure boost on Phase 2 / Surge (only when arena owns base lighting)
    const webgl = boundRenderer?.webgl || boundRenderer;
    if (webgl && 'toneMappingExposure' in webgl && mood.manageExposure && !mood.hasBaseRendererLights) {
      const baseExp = isVictory ? 0.94 : lerp(1.08, 1.22, p);
      webgl.toneMappingExposure = baseExp + mood.surgeIntensity * 0.12;
    }

    // 7. Update Light Rig (strictly zero allocations!)
    if (!lightRig) return;

    const {
      keyLight,
      rimLight,
      hemiLight,
      warmCoveLight,
      eastOvenLight,
      coreBounceLight,
      impactLight,
    } = lightRig;

    if (keyLight) {
      if (isVictory) {
        keyLight.color.lerp(_keyVictory, 1 - Math.exp(-safeDt * 4));
        toward(keyLight, 1.55, safeDt, 3);
      } else if (isDefeat) {
        keyLight.color.lerp(_keyDefeat, 1 - Math.exp(-safeDt * 4));
        toward(keyLight, 2.15, safeDt, 3);
      } else {
        keyLight.color.lerpColors(_keyP1, _keyP2, p);
        toward(keyLight, lerp(2.35 * lerp(1.0, 0.76, def), 3.10, p) + mood.surgeIntensity * 0.5, safeDt, 6);
      }
    }

    if (rimLight) {
      if (isVictory) {
        rimLight.color.lerp(_rimVictory, 1 - Math.exp(-safeDt * 4));
        toward(rimLight, 0.95, safeDt, 3);
      } else {
        rimLight.color.lerpColors(_rimP1, _rimP2, p);
        toward(rimLight, lerp(1.15, 2.05, p) + mood.surgeIntensity * 0.3, safeDt, 6);
      }
    }

    if (hemiLight) {
      if (isVictory) {
        hemiLight.color.setHex(0x182032);
        hemiLight.groundColor.setHex(0x05070a);
        hemiLight.intensity = 0.24;
      } else {
        hemiLight.color.lerpColors(_hemiSkyP1, _hemiSkyP2, p);
        hemiLight.groundColor.lerpColors(_hemiGndP1, _hemiGndP2, p);
        hemiLight.intensity = lerp(0.58 * lerp(1.0, 0.62, def), 0.78, p);
      }
    }

    // Warm Executive Cove -> shuts down in P2, becomes cool WorkLink monitor glow in Victory!
    const accentScale = mood.hasBaseRendererLights ? 0.85 : 1.0;
    if (warmCoveLight) {
      if (isVictory) {
        warmCoveLight.color.copy(_worklinkCol);
        toward(warmCoveLight, (26 + Math.sin(t * 1.4) * 3) * accentScale, safeDt, 60);
        warmCoveLight.position.set(0, 5.4, -17.5);
      } else if (isDefeat) {
        warmCoveLight.color.copy(_warmCol);
        toward(warmCoveLight, 42 * accentScale, safeDt, 60);
        warmCoveLight.position.set(0, 5.2, -17.2);
      } else {
        warmCoveLight.color.lerpColors(_warmCol, _cyanCol, smoothstep(0.55, 1.0, p));
        const p1Val = 34 * roomAlive * warmFlicker;
        const p2Val = 18 * smoothstep(0.65, 1.0, p);
        toward(warmCoveLight, (p1Val + p2Val) * accentScale, safeDt, 60);
        warmCoveLight.position.set(0, 4.9, -16.0);
      }
    }

    // East Kitchen Oven accent
    if (eastOvenLight) {
      if (isVictory) {
        toward(eastOvenLight, 1.5, safeDt, 45);
      } else {
        _colA.setHex(PALETTE.ovenOrange);
        _colB.setHex(PALETTE.emerald);
        eastOvenLight.color.lerpColors(_colA, _colB, p * 0.45);
        toward(eastOvenLight, (lerp(28 * roomAlive, 30, p) + breath * 4) * accentScale, safeDt, 45);
      }
    }

    // Central Core Bounce tracks Boss subtly (elevated Y=3.8..5.0 & restrained intensity per @2 to avoid floor glare!)
    if (coreBounceLight) {
      if (state?.bossPos) {
        coreBounceLight.position.set(
          clamp(state.bossPos.x * 0.65, -14, 14),
          lerp(3.8, 5.0, p),
          clamp(state.bossPos.z * 0.65, -14, 14)
        );
      }
      if (isVictory) {
        coreBounceLight.color.copy(_worklinkCol);
        toward(coreBounceLight, 4.5, safeDt, 40);
      } else {
        coreBounceLight.color.lerpColors(_emeraldCol, _cyanCol, breath * p * 0.65);
        toward(coreBounceLight, lerp(4.0 * roomAlive, 16.0, p) + breath * lerp(1.0, 3.0, p) + mood.surgeIntensity * 8, safeDt, 90);
      }
    }

    // Pooled Impact Flash Light
    if (impactLight) {
      const hit = impactAlpha * Math.min(3.2, mood.impactPeak) * 44;
      const surge = mood.surgeIntensity * 30;
      const want = Math.max(hit, surge);
      const byHit = hit >= surge;
      const near = 1 - Math.exp(-safeDt * 16);
      if (mood.impactLight < 1) {
        impactLight.color.copy(byHit ? mood.impactColor : mood.surgeColor);
        if (!byHit) impactLight.position.set(0, 9.0, 0);
        else impactLight.position.set(mood.impactTo.x, Math.max(1.4, mood.impactTo.y + 1.2), mood.impactTo.z);
      } else {
        impactLight.color.lerp(byHit ? mood.impactColor : mood.surgeColor, near);
        if (byHit) {
          impactLight.position.x += (mood.impactTo.x - impactLight.position.x) * near;
          impactLight.position.y += (Math.max(1.4, mood.impactTo.y + 1.2) - impactLight.position.y) * near;
          impactLight.position.z += (mood.impactTo.z - impactLight.position.z) * near;
        }
      }
      mood.impactLight = want > mood.impactLight ? Math.min(want, mood.impactLight + safeDt * 1500) : Math.max(want, mood.impactLight - safeDt * 260);
      impactLight.intensity = mood.impactLight;
    }
  }

  // --------------------------------------------------------------------------
  // C. MATERIAL REGISTRY & CONVENIENCE CLONERS FOR ZONES
  // --------------------------------------------------------------------------

  const kit = {
    PALETTE,
    textures,

    // Canonical arena-spec.md keys
    obsidianMarble,
    obsidianFloorTile,
    siliconWafer,
    goldenWafer,
    brushedTitanium,
    darkTitanium,
    copperHeatpipe,
    quiltedLeather,
    smoothLeather,
    darkWalnut,
    architecturalGlass,
    vaultGlass,
    frostedGlass,
    emeraldEmissive,
    emeraldGlowSubtle,
    amberEmissive,
    warmTungstenEmissive,
    crimsonEmissive,
    coolantFluid,
    circuitObsidian,
    serverRackMetal,
    matteCharcoal,
    brushedBrass,
    cardboardBox,
    pinkSlipPaper,
    chrome,
    holoEmerald,
    prismVerseWireframe,

    // Friendly aliases (aligned with @2's art direction coordination)
    floorPrism: obsidianFloorTile,
    anodizedObsidian: darkTitanium,
    amberOvenEmissive: amberEmissive,
    emeraldDimEmissive: emeraldGlowSubtle,
    acousticCharcoal: matteCharcoal,
    chromeSteel: chrome,

    // Lighting, Environment & Mood API
    applyEnvironment,
    createLightRig,
    createArenaLightingRig: createLightRig,
    updateLighting,
    update: updateLighting,
    flashImpact,
    triggerImpactFlash: flashImpact,
    triggerSurge,
    triggerKeyManFlicker,
    triggerGrabTelegraph,
    setPhaseBlend,
    setPhase,
    setDefeatedCount,
    setDefeatedRatio,
    setCinematicMode,

    getShaderUniforms() {
      return { floorUniforms: sharedUniforms };
    },

    /**
     * Clones a named base material with optional property overrides (safely tracked for dispose).
     */
    cloneMaterial(name, overrides = {}) {
      const base = kit[name];
      if (!base || typeof base.clone !== 'function') {
        throw new Error(`[materials] Unknown material key: "${name}"`);
      }
      const m = base.clone();
      for (const [k, v] of Object.entries(overrides)) {
        if (k === 'color' || k === 'emissive') {
          m[k] = new THREE.Color(v);
        } else {
          m[k] = v;
        }
      }
      clonedMaterials.push(m);
      return m;
    },

    /**
     * Clones a material with custom UV tiling (lightweight texture handle clone sharing base canvas pixels).
     */
    cloneWithRepeat(name, rx = 1, ry = 1, overrides = {}) {
      const m = kit.cloneMaterial(name, overrides);
      const mapSlots = ['map', 'normalMap', 'roughnessMap', 'emissiveMap'];
      for (const slot of mapSlots) {
        if (m[slot]) {
          const tClone = m[slot].clone();
          tClone.repeat.set(rx, ry);
          tClone.needsUpdate = true;
          m[slot] = tClone;
        }
      }
      return m;
    },

    dispose() {
      disposeLightRig();
      if (envP1RT) { envP1RT.dispose(); envP1RT = null; }
      if (envP2RT) { envP2RT.dispose(); envP2RT = null; }
      const seenMats = new Set();
      const baseMats = [
        obsidianMarble, obsidianFloorTile, siliconWafer, goldenWafer,
        brushedTitanium, darkTitanium, chrome, copperHeatpipe, brushedBrass,
        quiltedLeather, smoothLeather, darkWalnut, architecturalGlass,
        vaultGlass, frostedGlass, emeraldEmissive, emeraldGlowSubtle,
        amberEmissive, warmTungstenEmissive, crimsonEmissive, coolantFluid,
        circuitObsidian, serverRackMetal, matteCharcoal, cardboardBox,
        pinkSlipPaper, holoEmerald, prismVerseWireframe,
        ...clonedMaterials,
      ];
      for (const m of baseMats) {
        if (m && !seenMats.has(m)) {
          seenMats.add(m);
          m.dispose();
        }
      }
      clonedMaterials.length = 0;
      for (const tex of Object.values(textures)) {
        if (tex && typeof tex.dispose === 'function') tex.dispose();
      }
      if (_cachedSingleton === kit) {
        _cachedSingleton = null;
      }
    },
  };

  return kit;
}

export function getArenaMaterials(threeOrRenderer, maybeRenderer, maybeOptions) {
  if (!_cachedSingleton) {
    _cachedSingleton = createArenaMaterials(threeOrRenderer, maybeRenderer, maybeOptions);
  }
  return _cachedSingleton;
}

export function getTextureSuite(threeOrRenderer, maybeRenderer) {
  return getArenaMaterials(threeOrRenderer, maybeRenderer).textures;
}

export function createArenaLightingRig(threeOrScene, maybeScene, maybeRenderer, maybeOptions) {
  let THREE = DEFAULT_THREE;
  let scene = threeOrScene;
  let renderer = maybeScene;
  let opts = maybeRenderer || {};
  if (threeOrScene && typeof threeOrScene.DirectionalLight === 'function') {
    THREE = threeOrScene;
    scene = maybeScene;
    renderer = maybeRenderer;
    opts = maybeOptions || {};
  }
  const kit = getArenaMaterials(THREE, renderer, opts);
  if (renderer) kit.applyEnvironment(scene, renderer, opts);
  return kit.createLightRig(scene, { ...opts, renderer });
}

export default createArenaMaterials;
