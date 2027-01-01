/**
 * src/boss/model-p2.js
 * Phase 2 Boss 3D Model: "MERCER, OVERCLOCKED SINGULARITY"
 * Six-winged liquid-cooled Silicon Seraph + 300mm Golden Wafer-Halberd.
 *
 * AAA Visual & Performance Architecture:
 * - Native ES Module (.js), zero external textures/addons, 1u = 1m, Y-up, faces +Z, ground Y = 0.
 * - Hovering silhouette height ~3.32m (wafer crown apex), 6-wing span ~4.85m (swept slightly back
 *   to keep the behind-boss gameplay camera sightline wide open toward the opponent).
 * - Visual continuity with P1 Jett Mercer (@20): matching vertex-sculpted executive face,
 *   40-lock swept silver-white hair, rimless rectangular glasses w/ anime specular glint,
 *   and diamond-quilted black café-racer biker leather jacket (band collar + chrome snap tab).
 * - Exact Art Direction Palette (@2 / @6): Verdant Emerald #4CFF1A, Liquid-Coolant Cyan #00F0A8,
 *   Iridescent Wafer Gold #E6B84C, Naked Copper Busbars #D87A3C, Obsidian #0D1014.
 * - Ultra-lean Draw-Call Budget (~44 active draw calls, ~34k tris):
 *   4-quadrant procedural PBR Hard-Surface Trim Sheet (Obsidian / Brushed Titanium / Copper
 *   Busbars / Verdant Emerald LEDs) with independent thermal copper & LED emissive uniforms,
 *   per-bone merged geometry, instanced 8 turbo-fan rotors, instanced 6 ray-trace plume clusters,
 *   and instanced orbiting Matrix-Prism silicon die-shards.
 * - Full API & Rig Compatibility for @19, @23, @38-@50, @84, @87.
 */

import * as DEFAULT_THREE from 'three';
import { levelSkinNormals } from './skin-normals.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const gaussian = (dx, dy, dz, sx, sy, sz) => {
  const nx = dx / sx;
  const ny = dy / sy;
  const nz = dz / sz;
  return Math.exp(-0.5 * (nx * nx + ny * ny + nz * nz));
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Self-Contained BufferGeometry Remap & Merger (zero addon import dependency)
// ---------------------------------------------------------------------------
const TRIM_QUAD = Object.freeze({
  OBSIDIAN: [0.02, 0.02, 0.46, 0.46, 0.12, 0.145, 0.185],
  TITANIUM: [0.52, 0.02, 0.46, 0.46, 0.56, 0.62, 0.68],
  COPPER:   [0.02, 0.52, 0.46, 0.46, 0.85, 0.48, 0.24],
  LED:      [0.52, 0.52, 0.46, 0.46, 0.30, 1.00, 0.10],
});

function remapUV(geo, quad) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const count = g.attributes.position.count;
  let uv = g.attributes.uv;
  if (!uv) {
    uv = new DEFAULT_THREE.BufferAttribute(new Float32Array(count * 2), 2);
    g.setAttribute('uv', uv);
  }
  const [ox, oy, sx, sy, cr, cg, cb] = quad;
  for (let i = 0; i < count; i++) {
    const u = ((uv.getX(i) % 1) + 1) % 1;
    const v = ((uv.getY(i) % 1) + 1) % 1;
    uv.setXY(i, ox + u * sx, oy + v * sy);
  }
  uv.needsUpdate = true;
  if (cr !== undefined) {
    const cols = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      cols[i * 3] = cr;
      cols[i * 3 + 1] = cg;
      cols[i * 3 + 2] = cb;
    }
    g.setAttribute('color', new DEFAULT_THREE.BufferAttribute(cols, 3));
  }
  return g;
}

function bakeGeo(THREE, geo, matrix, quad = null) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (matrix) g.applyMatrix4(matrix);
  if (!g.attributes.normal) g.computeVertexNormals();
  const count = g.attributes.position.count;
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (quad) remapUV(g, quad);
  return g;
}

function mergeGeometries(THREE, geometries) {
  const valid = geometries.filter((g) => g && g.attributes && g.attributes.position);
  if (valid.length === 0) return new THREE.BufferGeometry();

  let totalVerts = 0;
  let hasColor = false;
  const prepared = valid.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    if (g.attributes.color) hasColor = true;
    totalVerts += count;
    return g;
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = hasColor ? new Float32Array(totalVerts * 3) : null;

  let offset = 0;
  for (const g of prepared) {
    const count = g.attributes.position.count;
    positions.set(g.attributes.position.array, offset * 3);
    normals.set(g.attributes.normal.array, offset * 3);
    uvs.set(g.attributes.uv.array, offset * 2);
    if (colors) {
      if (g.attributes.color) {
        colors.set(g.attributes.color.array, offset * 3);
      } else {
        colors.fill(1, offset * 3, (offset + count) * 3);
      }
    }
    offset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) {
    merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  merged.computeBoundingSphere();
  merged.computeBoundingBox();
  return merged;
}

/** Tiny builder for accumulating trim-sheet parts onto a single rigid bone mesh */
function createTrimBuilder(THREE) {
  const parts = [];
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const scl = new THREE.Vector3();

  return {
    add(geo, quad, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
      pos.set(p[0], p[1], p[2]);
      euler.set(r[0], r[1], r[2]);
      quat.setFromEuler(euler);
      scl.set(s[0], s[1], s[2]);
      mat4.compose(pos, quat, scl);
      parts.push(bakeGeo(THREE, geo, mat4, quad));
      geo.dispose();
    },
    addRaw(geo, quad) {
      parts.push(bakeGeo(THREE, geo, null, quad));
      geo.dispose();
    },
    build(material, name = 'trimMesh', castShadow = true) {
      const m = new THREE.Mesh(mergeGeometries(THREE, parts), material);
      m.name = name;
      m.castShadow = castShadow;
      m.receiveShadow = true;
      return m;
    },
  };
}

// ---------------------------------------------------------------------------
// Procedural PBR Texture Cache (100% pure Canvas2D, cached per THREE runtime)
// ---------------------------------------------------------------------------
const _texCache = new WeakMap();

function getProceduralTextures(THREE) {
  if (_texCache.has(THREE)) return _texCache.get(THREE);

  const makeCanvas = (w, h) => {
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    if (typeof OffscreenCanvas !== 'undefined') {
      return new OffscreenCanvas(w, h);
    }
    return null;
  };

  const wrapTex = (canvas, rx = 1, ry = 1, isColor = true, repeat = true) => {
    if (!canvas) return null;
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.repeat.set(rx, ry);
    tex.anisotropy = 4;
    if (isColor && 'SRGBColorSpace' in THREE) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  };

  // -------------------------------------------------------------------------
  // 1. AAA 4-Quadrant Hard-Surface Trim Sheet (1024x1024)
  //    BL (0..0.5, 0..0.5): Anodized Obsidian Carbon Armor
  //    BR (0.5..1, 0..0.5): Machined Brushed Titanium / Skived Heatsink Fins
  //    TL (0..0.5, 0.5..1): Naked Reddish-Gold Copper Busbars (emissive R mask)
  //    TR (0.5..1, 0.5..1): High-Voltage Verdant Emerald LED (emissive G mask)
  //    NOTE: Canvas Y=0 is top (UV v=1), Canvas Y=1024 is bottom (UV v=0)!
  // -------------------------------------------------------------------------
  const TS = 1024;
  const H = TS / 2;
  const trimDiffC = makeCanvas(TS, TS);
  const trimRoughC = makeCanvas(TS, TS);
  const trimMetalC = makeCanvas(TS, TS);
  const trimBumpC = makeCanvas(TS, TS);
  const trimEmissC = makeCanvas(TS, TS);

  if (trimDiffC && trimRoughC && trimMetalC && trimBumpC && trimEmissC) {
    const dc = trimDiffC.getContext('2d');
    const rc = trimRoughC.getContext('2d');
    const mc = trimMetalC.getContext('2d');
    const bc = trimBumpC.getContext('2d');
    const ec = trimEmissC.getContext('2d');
    const rnd = mulberry32(7717);

    // Base dark gunmetal fill first so texture average reads obsidian-gunmetal in any previewer
    dc.fillStyle = '#181e28';
    dc.fillRect(0, 0, TS, TS);
    ec.fillStyle = '#000000';
    ec.fillRect(0, 0, TS, TS);

    // --- Quadrant UV (0..0.5, 0..0.5) => Canvas (0..H, H..TS): OBSIDIAN CARBON ---
    dc.fillStyle = '#141820';
    dc.fillRect(0, H, H, H);
    rc.fillStyle = '#565656'; // ~0.34 roughness
    rc.fillRect(0, H, H, H);
    mc.fillStyle = '#dbdbdb'; // ~0.86 metalness
    mc.fillRect(0, H, H, H);
    bc.fillStyle = '#808080';
    bc.fillRect(0, H, H, H);

    for (let y = H; y < TS; y += 2) {
      const v = Math.floor(17 + rnd() * 12);
      dc.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
      dc.fillRect(0, y, H, 1.6);
      const rv = Math.floor(68 + rnd() * 36);
      rc.fillStyle = `rgb(${rv},${rv},${rv})`;
      rc.fillRect(0, y, H, 1.6);
    }
    // Carbon micro-diagonal weave & crisp GPU shroud panel bevels
    dc.strokeStyle = '#090c10';
    dc.lineWidth = 3;
    bc.strokeStyle = '#282828';
    bc.lineWidth = 4;
    for (let i = 16; i < H; i += 128) {
      dc.strokeRect(i, H + 16, 112, H - 32);
      bc.strokeRect(i, H + 16, 112, H - 32);
    }

    // --- Quadrant UV (0.5..1, 0..0.5) => Canvas (H..TS, H..TS): BRUSHED TITANIUM / FINS ---
    dc.fillStyle = '#8a97a8';
    dc.fillRect(H, H, H, H);
    rc.fillStyle = '#3c3c3c'; // ~0.23 crisp satin metal
    rc.fillRect(H, H, H, H);
    mc.fillStyle = '#f2f2f2'; // ~0.95 metalness
    mc.fillRect(H, H, H, H);
    bc.fillStyle = '#828282';
    bc.fillRect(H, H, H, H);

    for (let y = H; y < TS; y += 2) {
      const v = Math.floor(124 + rnd() * 34);
      dc.fillStyle = `rgb(${v},${v + 6},${v + 14})`;
      dc.fillRect(H, y, H, 1.5);
      const bv = Math.floor(116 + rnd() * 28);
      bc.fillStyle = `rgb(${bv},${bv},${bv})`;
      bc.fillRect(H, y, H, 1.5);
    }
    // Machined chamfer ribs
    dc.strokeStyle = '#5c6673';
    dc.lineWidth = 2;
    for (let x = H + 32; x < TS; x += 64) {
      dc.beginPath();
      dc.moveTo(x, H);
      dc.lineTo(x, TS);
      dc.stroke();
    }

    // --- Quadrant UV (0..0.5, 0.5..1) => Canvas (0..H, 0..H): NAKED COPPER BUSBARS ---
    dc.fillStyle = '#d87a3c';
    dc.fillRect(0, 0, H, H);
    rc.fillStyle = '#404040'; // ~0.25 gleaming copper
    rc.fillRect(0, 0, H, H);
    mc.fillStyle = '#ededed'; // ~0.93 metalness
    mc.fillRect(0, 0, H, H);
    bc.fillStyle = '#868686';
    bc.fillRect(0, 0, H, H);
    // Thermal emissive mask strictly in RED channel (uCopperEmissive!)
    ec.fillStyle = '#ff0000';
    ec.fillRect(0, 0, H, H);

    for (let y = 0; y < H; y += 2) {
      const v = rnd() * 24 - 12;
      dc.fillStyle = `rgb(${clamp(216 + v, 0, 255) | 0},${clamp(122 + v * 0.7, 0, 255) | 0},${clamp(60 + v * 0.4, 0, 255) | 0})`;
      dc.fillRect(0, y, H, 1.5);
    }
    // Subtle dark ribbed busbar grooves
    dc.fillStyle = 'rgba(70, 25, 8, 0.35)';
    ec.fillStyle = '#990000';
    for (let y = 24; y < H; y += 64) {
      dc.fillRect(0, y, H, 6);
      ec.fillRect(0, y, H, 6);
      bc.fillStyle = '#454545';
      bc.fillRect(0, y, H, 6);
    }

    // --- Quadrant UV (0.5..1, 0.5..1) => Canvas (H..TS, 0..H): VERDANT EMERALD LED ---
    dc.fillStyle = '#38e818';
    dc.fillRect(H, 0, H, H);
    rc.fillStyle = '#282828';
    rc.fillRect(H, 0, H, H);
    mc.fillStyle = '#333333';
    mc.fillRect(H, 0, H, H);
    bc.fillStyle = '#989898';
    bc.fillRect(H, 0, H, H);
    // High-voltage LED emissive mask strictly in GREEN channel (uLedEmissive!)
    ec.fillStyle = '#00ff00';
    ec.fillRect(H, 0, H, H);
    // Subtle segmented micro-LED diffuser grid
    ec.fillStyle = '#00cc00';
    for (let x = H; x < TS; x += 32) {
      ec.fillRect(x, 0, 3, H);
    }
  }

  // -------------------------------------------------------------------------
  // 2. Quilted Café-Racer Biker Leather (matching @20 P1 aesthetic!)
  // -------------------------------------------------------------------------
  const LS = 512;
  const leatherDiffC = makeCanvas(LS, LS);
  const leatherBumpC = makeCanvas(LS, LS);
  const leatherRoughC = makeCanvas(LS, LS);
  if (leatherDiffC && leatherBumpC && leatherRoughC) {
    const dc = leatherDiffC.getContext('2d');
    const bc = leatherBumpC.getContext('2d');
    const rc = leatherRoughC.getContext('2d');
    const rand = mulberry32(1337);

    dc.fillStyle = '#111317';
    dc.fillRect(0, 0, LS, LS);
    bc.fillStyle = '#c4c4c4';
    bc.fillRect(0, 0, LS, LS);
    rc.fillStyle = '#4a4a4a';
    rc.fillRect(0, 0, LS, LS);

    for (let i = 0; i < 4800; i++) {
      const x = rand() * LS;
      const y = rand() * LS;
      const r = 1 + rand() * 2.2;
      const lum = Math.floor(13 + rand() * 14);
      dc.fillStyle = `rgb(${lum},${lum + 1},${lum + 3})`;
      dc.fillRect(x, y, r, r);
      const bLum = Math.floor(170 + rand() * 52);
      bc.fillStyle = `rgb(${bLum},${bLum},${bLum})`;
      bc.fillRect(x, y, r, r);
    }

    const step = 64;
    for (let y = -step; y <= LS + step; y += step) {
      for (let x = -step; x <= LS + step; x += step) {
        const cx = x + step * 0.5;
        const cy = y + step * 0.5;
        const grad = bc.createRadialGradient(cx, cy, 3, cx, cy, step * 0.45);
        grad.addColorStop(0, 'rgba(255,255,255,0.72)');
        grad.addColorStop(0.75, 'rgba(180,180,180,0.28)');
        grad.addColorStop(1, 'rgba(40,40,40,0.0)');
        bc.fillStyle = grad;
        bc.beginPath();
        bc.arc(cx, cy, step * 0.45, 0, Math.PI * 2);
        bc.fill();

        const rGrad = rc.createRadialGradient(cx, cy, 2, cx, cy, step * 0.44);
        rGrad.addColorStop(0, 'rgba(38,38,38,0.88)');
        rGrad.addColorStop(1, 'rgba(118,118,118,0.0)');
        rc.fillStyle = rGrad;
        rc.beginPath();
        rc.arc(cx, cy, step * 0.44, 0, Math.PI * 2);
        rc.fill();
      }
    }

    const drawQuilt = (ctx, color, width, dash = []) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      for (let i = -LS; i <= LS * 2; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + LS, LS);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i - LS, LS);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawQuilt(bc, '#1b1b1b', 5.2);
    drawQuilt(rc, '#d2d2d2', 6);
    drawQuilt(dc, '#07080a', 4);
    drawQuilt(dc, '#2a3038', 1.5, [6, 5]);
    drawQuilt(bc, '#f4f4f4', 1.4, [6, 5]);
  }

  // -------------------------------------------------------------------------
  // 3. 300mm Golden Iridescent Silicon Wafer Die-Grid (1024x1024)
  // -------------------------------------------------------------------------
  const WS = 1024;
  const waferDiffC = makeCanvas(WS, WS);
  const waferBumpC = makeCanvas(WS, WS);
  const waferEmissC = makeCanvas(WS, WS);
  if (waferDiffC && waferBumpC && waferEmissC) {
    const dc = waferDiffC.getContext('2d');
    const bc = waferBumpC.getContext('2d');
    const ec = waferEmissC.getContext('2d');
    const half = WS * 0.5;

    const bgGrad = dc.createLinearGradient(0, 0, WS, WS);
    bgGrad.addColorStop(0.0, '#c89732');
    bgGrad.addColorStop(0.28, '#f0cc68');
    bgGrad.addColorStop(0.52, '#e6b84c');
    bgGrad.addColorStop(0.76, '#64df7c');
    bgGrad.addColorStop(1.0, '#38d0e8');
    dc.fillStyle = bgGrad;
    dc.fillRect(0, 0, WS, WS);

    bc.fillStyle = '#909090';
    bc.fillRect(0, 0, WS, WS);
    ec.fillStyle = '#000000';
    ec.fillRect(0, 0, WS, WS);

    const dieW = 58;
    const dieH = 74;
    const street = 6;
    for (let y = 16; y < WS - 16; y += dieH + street) {
      for (let x = 16; x < WS - 16; x += dieW + street) {
        const cx = x + dieW * 0.5 - half;
        const cy = y + dieH * 0.5 - half;
        if (Math.hypot(cx, cy) > half - 20) continue;

        const hueShift = ((x * 0.37 + y * 0.53) % 100) / 100;
        dc.fillStyle =
          hueShift < 0.38 ? '#e6b84c' :
          hueShift < 0.65 ? '#c69836' :
          hueShift < 0.84 ? '#6ed888' : '#74c8e0';
        dc.fillRect(x, y, dieW, dieH);

        // Die scribe border & Matrix-Core / SRAM lithography sub-blocks
        dc.strokeStyle = '#5a4114';
        dc.lineWidth = 1.5;
        dc.strokeRect(x + 1, y + 1, dieW - 2, dieH - 2);

        dc.fillStyle = 'rgba(255, 245, 195, 0.32)';
        for (let sy = 0; sy < 4; sy++) {
          for (let sx = 0; sx < 3; sx++) {
            dc.fillRect(x + 5 + sx * 17, y + 6 + sy * 16, 13, 12);
          }
        }

        bc.fillStyle = '#dadada';
        bc.fillRect(x + 2, y + 2, dieW - 4, dieH - 4);
        bc.strokeStyle = '#2d2d2d';
        bc.lineWidth = 3;
        bc.strokeRect(x, y, dieW, dieH);

        if (((x / (dieW + street)) | 0) % 2 === 0 || ((y / (dieH + street)) | 0) % 2 === 0) {
          ec.strokeStyle = 'rgba(76, 255, 26, 0.55)';
          ec.lineWidth = 1.6;
          ec.strokeRect(x - 2, y - 2, dieW + 4, dieH + 4);
        }
        if (hueShift > 0.78) {
          ec.fillStyle = 'rgba(0, 240, 168, 0.28)';
          ec.fillRect(x + 8, y + 10, dieW - 16, dieH - 20);
        }
      }
    }

    dc.strokeStyle = '#ffe599';
    dc.lineWidth = 18;
    dc.beginPath();
    dc.arc(half, half, half - 14, 0, Math.PI * 2);
    dc.stroke();

    ec.strokeStyle = '#4cff1a';
    ec.lineWidth = 6;
    ec.beginPath();
    ec.arc(half, half, half - 22, 0, Math.PI * 2);
    ec.stroke();
  }

  // -------------------------------------------------------------------------
  // 4. Swept Silver-White Hair & Subtle Executive Skin Maps
  // -------------------------------------------------------------------------
  const HS = 256;
  const hairDiffC = makeCanvas(HS, HS);
  const hairBumpC = makeCanvas(HS, HS);
  if (hairDiffC && hairBumpC) {
    const dc = hairDiffC.getContext('2d');
    const bc = hairBumpC.getContext('2d');
    const grad = dc.createLinearGradient(0, 0, 0, HS);
    grad.addColorStop(0, '#9fa8b5');
    grad.addColorStop(0.25, '#dce2ea');
    grad.addColorStop(0.75, '#eef3f9');
    grad.addColorStop(1, '#cdd8e4');
    dc.fillStyle = grad;
    dc.fillRect(0, 0, HS, HS);
    bc.fillStyle = '#808080';
    bc.fillRect(0, 0, HS, HS);
    for (let x = 0; x < HS; x += 2) {
      const shade = 198 + ((x * 37) % 55);
      dc.fillStyle = `rgba(${shade},${shade + 3},${Math.min(255, shade + 7)},0.58)`;
      dc.fillRect(x, 0, 1.4, HS);
      const bShade = 84 + ((x * 53) % 150);
      bc.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
      bc.fillRect(x, 0, 1.4, HS);
    }
  }

  const skinDiffC = makeCanvas(256, 256);
  if (skinDiffC) {
    const sc = skinDiffC.getContext('2d');
    const sGrad = sc.createLinearGradient(0, 0, 0, 256);
    sGrad.addColorStop(0, '#d8aa88');
    sGrad.addColorStop(0.48, '#dead8c');
    sGrad.addColorStop(0.78, '#d4a180');
    sGrad.addColorStop(1, '#c79374');
    sc.fillStyle = sGrad;
    sc.fillRect(0, 0, 256, 256);
    // Subtle cheek blush & brow shading matching u=0.5 forward face UV
    const cheekL = sc.createRadialGradient(96, 134, 4, 96, 134, 28);
    cheekL.addColorStop(0, 'rgba(195, 118, 98, 0.24)');
    cheekL.addColorStop(1, 'rgba(195, 118, 98, 0.0)');
    sc.fillStyle = cheekL;
    sc.fillRect(0, 0, 256, 256);
    const cheekR = sc.createRadialGradient(160, 134, 4, 160, 134, 28);
    cheekR.addColorStop(0, 'rgba(195, 118, 98, 0.24)');
    cheekR.addColorStop(1, 'rgba(195, 118, 98, 0.0)');
    sc.fillStyle = cheekR;
    sc.fillRect(0, 0, 256, 256);
    // Lip color, in the corner of the map that lies at the back of the head under the hair
    sc.fillStyle = '#b67e70';
    sc.fillRect(0, 244, 12, 12);
  }

  const textures = {
    trimDiff: wrapTex(trimDiffC, 1, 1, true, false),
    trimRough: wrapTex(trimRoughC, 1, 1, false, false),
    trimMetal: wrapTex(trimMetalC, 1, 1, false, false),
    trimBump: wrapTex(trimBumpC, 1, 1, false, false),
    trimEmiss: wrapTex(trimEmissC, 1, 1, false, false),
    leatherDiff: wrapTex(leatherDiffC, 3, 3, true, true),
    leatherBump: wrapTex(leatherBumpC, 3, 3, false, true),
    leatherRough: wrapTex(leatherRoughC, 3, 3, false, true),
    waferDiff: wrapTex(waferDiffC, 1, 1, true, false),
    waferBump: wrapTex(waferBumpC, 1, 1, false, false),
    waferEmiss: wrapTex(waferEmissC, 1, 1, true, false),
    hairDiff: wrapTex(hairDiffC, 2, 1, true, true),
    hairBump: wrapTex(hairBumpC, 2, 1, false, true),
    skinDiff: wrapTex(skinDiffC, 1, 1, true, false),
  };

  _texCache.set(THREE, textures);
  return textures;
}

// ---------------------------------------------------------------------------
// Custom Materials & Shaders
// ---------------------------------------------------------------------------

/**
 * AAA 4-Quadrant Hard-Surface Trim Sheet Material:
 * Uses Three.js MeshStandardMaterial + 4-line emissive channel split so:
 *   emissiveMap.r (Copper Busbars) -> independent molten uCopperEmissive
 *   emissiveMap.g (Verdant LEDs)   -> independent blazing uLedEmissive
 */
function createTrimSheetMaterial(THREE, tex, sharedUniforms) {
  const hasTex = Boolean(tex.trimDiff);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.trimDiff,
    roughnessMap: tex.trimRough,
    metalnessMap: tex.trimMetal,
    bumpMap: tex.trimBump,
    bumpScale: 0.016,
    emissive: 0x000000,
    emissiveMap: tex.trimEmiss,
    emissiveIntensity: hasTex ? 1.0 : 0.25,
    roughness: hasTex ? 1.0 : 0.32,
    metalness: hasTex ? 1.0 : 0.84,
    vertexColors: !hasTex,
  });
  mat.name = 'seraphTrimSheet';
  mat.userData.batchSafe = true; // the added code only tints the glow, wherever the part is
  mat.customProgramCacheKey = () => 'seraph_trim_sheet_v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCopperEmissive = sharedUniforms.uCopperEmissive;
    shader.uniforms.uLedEmissive = sharedUniforms.uLedEmissive;
    shader.uniforms.uHitTint = sharedUniforms.uHitTint;
    shader.fragmentShader =
      `uniform vec3 uCopperEmissive;\nuniform vec3 uLedEmissive;\nuniform float uHitTint;\n` +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
        #ifdef USE_EMISSIVEMAP
          vec4 trimEm = texture2D( emissiveMap, vEmissiveMapUv );
          totalEmissiveRadiance = trimEm.r * uCopperEmissive + trimEm.g * uLedEmissive;
        #endif
        totalEmissiveRadiance += vec3(0.62, 0.72, 0.66) * uHitTint;
        `
      );
  };
  return mat;
}

function createPcbCoreShader(THREE, sharedUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedUniforms.uTime,
      uRun: sharedUniforms.uRun,
      uOverheat: sharedUniforms.uOverheat,
      uEmissiveBoost: sharedUniforms.uEmissiveBoost,
      uCoreCharge: sharedUniforms.uCoreCharge,
      uDamageFlash: sharedUniforms.uDamageFlash,
      uPoiseBreak: sharedUniforms.uPoiseBreak,
      uTelegraph: sharedUniforms.uTelegraph,
      uTelegraphColor: sharedUniforms.uTelegraphColor,
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec4 uRun;
      uniform float uOverheat;
      uniform float uEmissiveBoost;
      uniform float uCoreCharge;
      uniform float uDamageFlash;
      uniform float uPoiseBreak;
      uniform float uTelegraph;
      uniform vec3 uTelegraphColor;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        vec2 p = (vUv - 0.5) * 6.0;
        float gx = abs(fract(p.x) - 0.5);
        float gy = abs(fract(p.y) - 0.5);
        float gd = abs(fract((p.x + p.y) * 0.7071) - 0.5);
        float line = smoothstep(0.08, 0.015, min(min(gx, gy), gd));

        float r = length(p);
        float ringWave = 0.5 + 0.5 * sin(r * 4.8 - uRun.x);
        float coreHot = exp(-r * 0.62);

        vec3 verdant = vec3(0.30, 1.0, 0.10);
        vec3 cyanCore = vec3(0.0, 0.94, 0.66);
        vec3 molten = vec3(1.0, 0.42, 0.10);
        vec3 whiteHot = vec3(0.92, 1.0, 0.90);

        vec3 baseCol = mix(verdant, cyanCore, 0.35 * ringWave);
        baseCol = mix(baseCol, molten, clamp(uOverheat * 0.72 + uPoiseBreak * 0.85, 0.0, 1.0));
        baseCol = mix(baseCol, uTelegraphColor, clamp(uTelegraph * 0.7, 0.0, 1.0));

        float fresnel = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewDir)), 0.0), 2.1);
        float flicker = 1.0 - uPoiseBreak * (0.45 + 0.08 * sin(uTime * 5.0));

        float intensity = (0.38 + line * (0.8 + 0.85 * ringWave) + coreHot * (1.25 + uCoreCharge * 1.9) + fresnel * 0.95)
          * (1.0 + uEmissiveBoost * 0.85 + uCoreCharge * 1.05) * flicker;

        vec3 col = mix(vec3(0.02, 0.07, 0.03), baseCol, clamp(intensity * 0.65, 0.0, 1.0));
        col += whiteHot * max(0.0, intensity - 1.35) * 0.65;
        col = mix(col, vec3(1.0, 0.96, 0.92), uDamageFlash * 0.72);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    toneMapped: false,
  });
}

function createCoolantTubeShader(THREE, sharedUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedUniforms.uTime,
      uRun: sharedUniforms.uRun,
      uOverheat: sharedUniforms.uOverheat,
      uEmissiveBoost: sharedUniforms.uEmissiveBoost,
      uPoiseBreak: sharedUniforms.uPoiseBreak,
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec4 uRun;
      uniform float uOverheat;
      uniform float uEmissiveBoost;
      uniform float uPoiseBreak;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float flow = vUv.x * 11.0 - uRun.y;
        float b1 = smoothstep(0.54, 0.98, 0.5 + 0.5 * sin(flow + sin(vUv.y * 12.0)));
        float b2 = smoothstep(0.70, 0.99, 0.5 + 0.5 * sin(flow * 1.9 - vUv.y * 8.0));
        float fresnel = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewDir)), 0.0), 2.4);

        vec3 coolant = mix(vec3(0.0, 0.94, 0.66), vec3(0.30, 1.0, 0.10), 0.35 + 0.35 * sin(vUv.x * 6.0 - uTime * 3.0));
        vec3 hotCol = vec3(1.0, 0.44, 0.12);
        vec3 fluid = mix(coolant, hotCol, clamp(uOverheat * 0.62 + uPoiseBreak * 0.72, 0.0, 1.0));

        float lum = (0.58 + b1 * 0.62 + b2 * 0.85) * (1.0 + uEmissiveBoost * 0.55);
        vec3 col = fluid * lum + vec3(0.75, 1.0, 0.92) * fresnel * 0.82;
        gl_FragColor = vec4(col, 0.92);
      }
    `,
    transparent: true,
    toneMapped: false,
  });
}

function createWingPlumeShader(THREE, sharedUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedUniforms.uTime,
      uRun: sharedUniforms.uRun,
      uOverheat: sharedUniforms.uOverheat,
      uEmissiveBoost: sharedUniforms.uEmissiveBoost,
      uCoreCharge: sharedUniforms.uCoreCharge,
      uTelegraph: sharedUniforms.uTelegraph,
      uTelegraphColor: sharedUniforms.uTelegraphColor,
      uOpacity: sharedUniforms.uPlumeOpacity,
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec4 uRun;
      uniform float uOverheat;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float flutter = sin(uRun.z - uv.x * 5.8 + uv.y * 4.5) * 0.048 * uv.x * uv.x;
        pos.z += flutter;
        #ifdef USE_INSTANCING
          vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
        #else
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        #endif
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec4 uRun;
      uniform float uOverheat;
      uniform float uEmissiveBoost;
      uniform float uCoreCharge;
      uniform float uTelegraph;
      uniform vec3 uTelegraphColor;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        float edgeY = abs(vUv.y - 0.5) * 2.0;
        float taper = mix(0.95, 0.04, pow(vUv.x, 1.15));
        float shape = smoothstep(taper, taper * 0.32, edgeY) * smoothstep(0.0, 0.10, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));

        float streak = 0.55 + 0.45 * sin(vUv.x * 24.0 - uRun.w + edgeY * 8.0);
        float fineLines = smoothstep(0.38, 0.92, abs(sin(vUv.y * 28.0)));
        float energy = shape * (0.65 + streak * 0.65 + fineLines * 0.35);

        vec3 verdant = vec3(0.30, 1.0, 0.10);
        vec3 cyanTip = vec3(0.0, 0.94, 0.66);
        vec3 goldHot = vec3(1.0, 0.66, 0.18);

        vec3 col = mix(verdant, cyanTip, vUv.x * 0.52);
        col = mix(col, goldHot, clamp(uOverheat * 0.72 + uCoreCharge * 0.45, 0.0, 1.0));
        col = mix(col, uTelegraphColor, clamp(uTelegraph * 0.78, 0.0, 1.0));
        col *= (1.08 + uEmissiveBoost * 0.8 + uCoreCharge * 0.85);

        float alpha = clamp(energy * uOpacity, 0.0, 0.94);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

function createGroundSigilShader(THREE, sharedUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedUniforms.uTime,
      uOverheat: sharedUniforms.uOverheat,
      uCoreCharge: sharedUniforms.uCoreCharge,
      uEmissiveBoost: sharedUniforms.uEmissiveBoost,
      uAlphaScale: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOverheat;
      uniform float uCoreCharge;
      uniform float uEmissiveBoost;
      uniform float uAlphaScale;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);

        float rotA = a + uTime * 0.45;
        // Crisp equilateral Verdant Prism triangle + hex compass ring
        float hexR = cos(3.14159 / 6.0) / cos(mod(rotA + 3.14159 / 6.0, 3.14159 / 3.0) - 3.14159 / 6.0);
        float triR = cos(3.14159 / 3.0) / cos(mod(-rotA * 1.4 + 3.14159 / 3.0, 2.0 * 3.14159 / 3.0) - 3.14159 / 3.0);

        float outerRing = smoothstep(0.032, 0.0, abs(r - 0.93));
        float innerRing = smoothstep(0.026, 0.0, abs(r - 0.56));
        float hexLine = smoothstep(0.028, 0.0, abs(r * hexR - 0.80));
        float triLine = smoothstep(0.028, 0.0, abs(r * triR - 0.44));
        float ticks = smoothstep(0.84, 0.98, cos(rotA * 18.0)) * smoothstep(0.075, 0.0, abs(r - 0.74));
        float coreGlow = exp(-r * 2.7) * (0.45 + 0.22 * sin(uTime * 4.2));

        float pattern = outerRing + innerRing * 0.75 + hexLine * 0.88 + triLine * 0.9 + ticks * 0.65 + coreGlow;
        vec3 verdant = vec3(0.30, 1.0, 0.10);
        vec3 cyan = vec3(0.0, 0.94, 0.66);
        vec3 gold = vec3(1.0, 0.68, 0.18);
        vec3 col = mix(verdant, cyan, 0.32);
        col = mix(col, gold, clamp(uOverheat * 0.65 + uCoreCharge * 0.35, 0.0, 1.0));
        col *= (0.95 + uEmissiveBoost * 0.62);

        float alpha = clamp(pattern * 0.56 * uAlphaScale * (1.0 - smoothstep(0.95, 1.0, r)), 0.0, 0.88);
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

// ---------------------------------------------------------------------------
// Sculpted Jett Mercer Head, Ears & 40-Lock Swept Silver Hair (1:1 w/ @20 P1!)
// ---------------------------------------------------------------------------
function createSculptedHeadWithEars(THREE) {
  const parts = [];

  // Anatomically sculpted head cranium (exact @20 Jett Mercer proportions, slightly heroic 1.08x)
  const geo = new THREE.SphereGeometry(1, 36, 28);
  geo.rotateY(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    let px = x * 0.092;
    let py = y * 0.124;
    let pz = z * 0.104;

    if (py > 0.01 && pz < 0) {
      pz -= 0.008 * smoothstep(0.01, 0.075, py) * smoothstep(0, -0.065, pz);
      px *= 1.0 + 0.04 * smoothstep(0.0, 0.065, py);
    }
    const temple = gaussian(Math.abs(px) - 0.080, py - 0.034, pz - 0.026, 0.019, 0.034, 0.038);
    px *= 1.0 - 0.07 * temple;

    if (py < 0) {
      const lowerT = smoothstep(0, -0.122, py);
      px *= 1.0 - 0.24 * lowerT;
      pz *= 1.0 - 0.08 * lowerT;
      const jawCorner = gaussian(Math.abs(px) - 0.060, py + 0.062, pz + 0.005, 0.021, 0.024, 0.030);
      px += Math.sign(px) * 0.0075 * jawCorner;
    }

    const cheek = gaussian(Math.abs(px) - 0.058, py + 0.006, pz - 0.066, 0.024, 0.019, 0.028);
    px += Math.sign(px) * 0.0075 * cheek;
    pz += 0.0065 * cheek;

    const brow = gaussian(px, py - 0.036, pz - 0.088, 0.056, 0.013, 0.024);
    pz += 0.0095 * brow;

    const socket = gaussian(Math.abs(px) - 0.036, py - 0.013, pz - 0.088, 0.020, 0.016, 0.026);
    pz -= 0.014 * socket;

    const noseBridge = gaussian(px, py - 0.006, pz - 0.094, 0.012, 0.026, 0.026);
    const noseTip = gaussian(px, py + 0.023, pz - 0.096, 0.014, 0.014, 0.026);
    const nostril = gaussian(Math.abs(px) - 0.016, py + 0.029, pz - 0.092, 0.010, 0.009, 0.019);
    pz += 0.017 * noseBridge + 0.026 * noseTip + 0.0075 * nostril;
    py -= 0.004 * noseTip;

    const upperLip = gaussian(px, py + 0.051, pz - 0.090, 0.026, 0.009, 0.021);
    pz += 0.0095 * upperLip;

    if (py < -0.058 && pz > 0.02) {
      const chinMask = smoothstep(-0.058, -0.10, py) * smoothstep(0.02, 0.075, pz);
      pz -= 0.0095 * chinMask;
    }

    pos.setXYZ(i, px, py + 0.125, pz);
  }
  geo.computeVertexNormals();
  parts.push(geo);

  // Sculpted ears merged cleanly into the head mesh (zero extra draw calls!)
  for (const side of [-1, 1]) {
    const ear = new THREE.SphereGeometry(1, 12, 10);
    const epos = ear.attributes.position;
    for (let i = 0; i < epos.count; i++) {
      let px = epos.getX(i) * 0.012;
      let py = epos.getY(i) * 0.032;
      let pz = epos.getZ(i) * 0.019;
      px += side * smoothstep(0.0, -0.017, pz) * 0.0065;
      if (py < -0.013) pz *= 0.72;
      epos.setXYZ(i, px + side * 0.089, py + 0.121, pz - 0.006);
    }
    ear.computeVertexNormals();
    parts.push(ear);
  }

  return mergeGeometries(THREE, parts);
}

function createSweptSilverHairGeometry(THREE) {
  const parts = [];

  // Swept silver cap hugging cranium with executive crown lift & clean hairline
  const cap = new THREE.SphereGeometry(1, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.66);
  cap.rotateY(-Math.PI / 2);
  const cpos = cap.attributes.position;
  for (let i = 0; i < cpos.count; i++) {
    let px = cpos.getX(i) * 0.100;
    let py = cpos.getY(i) * 0.132;
    let pz = cpos.getZ(i) * 0.114;

    if (py > 0.038) {
      const topLift = smoothstep(0.038, 0.122, py);
      py += 0.022 * topLift; // slightly wind-lifted by overclock aura!
      pz -= 0.011 * topLift;
    }
    if (pz < -0.022) {
      const backMask = smoothstep(-0.022, -0.096, pz);
      py -= 0.048 * backMask * smoothstep(0.065, -0.045, py);
      px *= 1.0 - 0.06 * backMask * smoothstep(0.045, -0.055, py);
    }
    // Same hairline as the first form: below it the cap dives under the skin
    const around = Math.atan2(Math.abs(px), pz);
    const line =
      0.060 + 0.015 * smoothstep(0.12, 0.55, around) - 0.100 * smoothstep(0.66, 1.25, around) - 0.10 * smoothstep(1.70, 2.50, around);
    const bare = smoothstep(line + 0.004, line - 0.012, py);
    px *= 1.0 - 0.17 * bare;
    pz *= 1.0 - 0.17 * bare;
    cpos.setXYZ(i, px, py + 0.132, pz - 0.005);
  }
  cap.computeVertexNormals();
  parts.push(cap);

  function addLock(pts, baseR, tipR, flatY = 0.56) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1] + 0.125, p[2])));
    const segs = 10;
    const radSegs = 5;
    const tube = new THREE.TubeGeometry(curve, segs, 1.0, radSegs, false);
    const pos = tube.attributes.position;
    const frames = curve.computeFrenetFrames(segs, false);
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const center = curve.getPointAt(t);
      const N = frames.normals[s];
      const B = frames.binormals[s];
      const env = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92);
      const radius = Math.max(0.002, lerp(baseR, tipR, t) * (0.35 + 0.65 * env));
      for (let k = 0; k <= radSegs; k++) {
        const idx = s * (radSegs + 1) + k;
        const a = (k / radSegs) * Math.PI * 2;
        const ca = Math.cos(a) * radius;
        const sa = Math.sin(a) * radius * flatY;
        pos.setXYZ(
          idx,
          center.x + N.x * ca + B.x * sa,
          center.y + N.y * ca + B.y * sa,
          center.z + N.z * ca + B.z * sa
        );
      }
    }
    tube.computeVertexNormals();
    parts.push(tube);
  }

  const rand = mulberry32(2026);
  // Swept-back overclock-charged crown locks
  for (let i = 0; i < 16; i++) {
    const frac = i / 15;
    const xStart = -0.072 + frac * 0.146;
    const sway = xStart < -0.025 ? -0.018 : 0.024;
    const lift = 0.020 + (1 - Math.abs(frac - 0.5) * 1.55) * 0.018 + (rand() - 0.5) * 0.008;
    const zFront = 0.070 - Math.abs(xStart) * 0.35 + (rand() - 0.5) * 0.012;
    addLock(
      [
        [xStart, 0.094 + lift * 0.3, zFront],
        [xStart + sway * 0.4, 0.144 + lift, zFront * 0.32],
        [xStart + sway * 0.85, 0.150 + lift * 0.85, -0.036],
        [xStart * 0.92 + sway, 0.106 + lift * 0.3, -0.104],
        [xStart * 0.84 + sway * 0.8, 0.044, -0.120],
      ],
      0.017 + rand() * 0.005,
      0.004,
      0.54
    );
  }
  // Front-brow tousled sweep
  for (let i = 0; i < 6; i++) {
    const x0 = -0.050 + (i / 5) * 0.112;
    addLock(
      [
        [x0, 0.102, 0.076],
        [x0 + 0.015, 0.128, 0.088],
        [x0 + 0.034, 0.140, 0.046],
        [x0 + 0.038, 0.136, -0.016],
      ],
      0.013,
      0.0038,
      0.52
    );
  }
  // Side temple sweeps & rear nape layers (crisp from behind-boss camera!)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const yBase = 0.024 + i * 0.017;
      addLock(
        [
          [side * 0.088, yBase, 0.044 - i * 0.004],
          [side * 0.102, yBase + 0.012, 0.0],
          [side * 0.096, yBase + 0.005, -0.064],
          [side * 0.072, yBase - 0.014, -0.106],
        ],
        0.014,
        0.004,
        0.5
      );
    }
  }
  for (let i = 0; i < 8; i++) {
    const x0 = -0.066 + (i / 7) * 0.132;
    addLock(
      [
        [x0, 0.072, -0.104],
        [x0 * 0.96, 0.028, -0.116],
        [x0 * 0.86, -0.024, -0.110],
        [x0 * 0.76, -0.058, -0.094],
      ],
      0.015,
      0.0038,
      0.52
    );
  }

  return mergeGeometries(THREE, parts);
}

// ---------------------------------------------------------------------------
// Shared Instanced Sub-Geometries: Turbo-Fan Rotor & Wing Feather Plume Cluster
// ---------------------------------------------------------------------------
function createTurboFanRotorGeometry(THREE) {
  // Unit radius = 1.0 rotor scaled per fan instance!
  const tb = createTrimBuilder(THREE);
  // Central machined titanium hub
  tb.add(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 14), TRIM_QUAD.TITANIUM, [0, 0, 0], [Math.PI * 0.5, 0, 0]);
  // Blazing emerald hub cap visible front & back
  tb.add(new THREE.CylinderGeometry(0.16, 0.16, 0.255, 12), TRIM_QUAD.LED, [0, 0, 0], [Math.PI * 0.5, 0, 0]);

  // 9 aggressively pitched obsidian-carbon turbine blades with thin emerald edge tips!
  const bladeCount = 9;
  const mat4 = new THREE.Matrix4();
  const qRot = new THREE.Quaternion();
  const qPitch = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.54, 0.14, 0));
  const qComb = new THREE.Quaternion();
  const vZero = new THREE.Vector3();
  const vOne = new THREE.Vector3(1, 1, 1);

  const geos = [];
  for (let i = 0; i < bladeCount; i++) {
    const ang = (i * Math.PI * 2) / bladeCount;
    qRot.setFromAxisAngle(new THREE.Vector3(0, 0, 1), ang);
    qComb.multiplyQuaternions(qRot, qPitch);
    mat4.compose(vZero, qComb, vOne);

    const bladeGeo = new THREE.BoxGeometry(0.66, 0.21, 0.026);
    bladeGeo.translate(0.52, 0, 0);
    geos.push(bakeGeo(THREE, bladeGeo, mat4, TRIM_QUAD.OBSIDIAN));
    bladeGeo.dispose();

    const tipLed = new THREE.BoxGeometry(0.08, 0.19, 0.03);
    tipLed.translate(0.84, 0, 0);
    geos.push(bakeGeo(THREE, tipLed, mat4, TRIM_QUAD.LED));
    tipLed.dispose();
  }
  const hubMesh = tb.build(null, 'tmp', false);
  geos.push(hubMesh.geometry);
  return mergeGeometries(THREE, geos);
}

function createWingPlumeClusterGeometry(THREE) {
  // 3 staggered sweeping feather planes anchored at origin extending along +X (scale.x = -1 mirrors left!)
  const geos = [];
  const specs = [
    { len: 0.92, w: 0.24, ox: -0.06, oy: 0.09, oz: 0.0, rz: -0.05, ry: -0.10 },
    { len: 0.78, w: 0.21, ox: -0.18, oy: -0.03, oz: -0.02, rz: -0.17, ry: -0.04 },
    { len: 0.64, w: 0.18, ox: -0.30, oy: -0.16, oz: -0.04, rz: -0.29, ry: 0.04 },
  ];
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3(1, 1, 1);

  for (const sp of specs) {
    const g = new THREE.PlaneGeometry(sp.len, sp.w, 8, 1);
    g.translate(sp.len * 0.5, 0, 0);
    pos.set(sp.ox, sp.oy, sp.oz);
    quat.setFromEuler(new THREE.Euler(0, sp.ry, sp.rz));
    mat4.compose(pos, quat, scl);
    const baked = g.index ? g.toNonIndexed() : g;
    baked.applyMatrix4(mat4);
    geos.push(baked);
  }
  return mergeGeometries(THREE, geos);
}

/** Add a static fan shroud duct + emerald stator ring + rear struts into a TrimBuilder */
function addFanShroudToTrim(THREE, tb, radius, cx, cy, cz) {
  tb.add(new THREE.TorusGeometry(radius, radius * 0.145, 9, 22), TRIM_QUAD.OBSIDIAN, [cx, cy, cz]);
  tb.add(new THREE.TorusGeometry(radius * 0.92, radius * 0.048, 7, 22), TRIM_QUAD.LED, [cx, cy, cz]);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    tb.add(
      new THREE.BoxGeometry(radius * 1.84, radius * 0.06, radius * 0.048),
      TRIM_QUAD.TITANIUM,
      [cx, cy, cz - radius * 0.12],
      [0, 0, a]
    );
  }
}

/** Build one articulated GPU-Fin Radiator Wing (ONLY 2 trim meshes: root + mid; fans & plumes instanced!) */
function buildGpuWing(THREE, config, mats, fanRegistrations, plumeRegistrations) {
  const {
    index,
    side,
    tier,
    mountPos,
    lengthInner,
    lengthOuter,
    chordInner,
    chordOuter,
    finCount,
    fanCount,
    fanRadius,
    baseAngles,
    midAngles,
  } = config;

  const prefix = `wing_${tier}_${side < 0 ? 'L' : 'R'}`;
  const root = new THREE.Group();
  root.name = `${prefix}_root`;
  root.position.set(mountPos[0], mountPos[1], mountPos[2]);
  root.rotation.set(baseAngles.x, baseAngles.y, baseAngles.z);

  const fans = [];

  // --- 1. INNER WING ROOT (1 SINGLE MERGED TRIM-SHEET MESH!) ---
  const rootTB = createTrimBuilder(THREE);

  // Heavy articulated titanium dorsal pylon + emerald telemetry collar
  rootTB.add(new THREE.CylinderGeometry(0.068, 0.088, 0.22, 10), TRIM_QUAD.TITANIUM, [side * 0.06, 0, 0], [0, 0, Math.PI * 0.5]);
  rootTB.add(new THREE.TorusGeometry(0.076, 0.016, 7, 16), TRIM_QUAD.LED, [side * 0.14, 0, 0], [0, Math.PI * 0.5, 0]);

  // Obsidian carbon main spar + top/bottom titanium GPU shroud rails + emerald leading edge
  rootTB.add(new THREE.BoxGeometry(lengthInner, chordInner * 0.34, 0.115), TRIM_QUAD.OBSIDIAN, [side * (lengthInner * 0.5 + 0.06), 0, 0]);
  rootTB.add(new THREE.BoxGeometry(lengthInner * 0.96, 0.044, 0.138), TRIM_QUAD.TITANIUM, [side * (lengthInner * 0.5 + 0.06), chordInner * 0.44, 0]);
  rootTB.add(new THREE.BoxGeometry(lengthInner * 0.96, 0.042, 0.132), TRIM_QUAD.TITANIUM, [side * (lengthInner * 0.5 + 0.06), -chordInner * 0.38, 0]);
  rootTB.add(new THREE.BoxGeometry(lengthInner * 0.92, 0.020, 0.148), TRIM_QUAD.LED, [side * (lengthInner * 0.5 + 0.06), chordInner * 0.495, 0]);

  // Sculpted naked reddish-gold copper busbar / heatpipe arches + chrome quick-disconnect collars!
  const pipeCount = tier === 'mid' ? 3 : 2;
  for (let p = 0; p < pipeCount; p++) {
    const yOff = (p - (pipeCount - 1) * 0.5) * (chordInner * 0.28);
    const zArc = (p % 2 === 0 ? 1 : -1) * 0.088;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, yOff * 0.4, -0.02),
      new THREE.Vector3(side * lengthInner * 0.30, yOff + 0.055, zArc),
      new THREE.Vector3(side * lengthInner * 0.72, yOff - 0.02, zArc * 0.8),
      new THREE.Vector3(side * (lengthInner + 0.06), yOff * 0.7, 0),
    ]);
    rootTB.addRaw(new THREE.TubeGeometry(curve, 12, 0.018, 7, false), TRIM_QUAD.COPPER);
    // Chrome quick-disconnect collar near root
    rootTB.add(new THREE.CylinderGeometry(0.028, 0.028, 0.048, 8), TRIM_QUAD.TITANIUM, [side * 0.22, yOff * 0.72, zArc * 0.52], [0, 0, Math.PI * 0.5]);
  }

  // Inner turbo-fan duct & rotor anchor (for dual-fan flagship mid wings!)
  if (fanCount >= 2) {
    const fx = side * (lengthInner * 0.56 + 0.04);
    addFanShroudToTrim(THREE, rootTB, fanRadius, fx, 0.02, 0.01);
    const rotorAnchor = new THREE.Group();
    rotorAnchor.name = `${prefix}_innerFanRotor`;
    rotorAnchor.position.set(fx, 0.02, 0.01);
    rotorAnchor.scale.setScalar(fanRadius);
    root.add(rotorAnchor);
    fans.push(rotorAnchor);
    fanRegistrations.push(rotorAnchor);
  }

  const rootMesh = rootTB.build(mats.trimSheet, `${prefix}_rootMesh`, true);
  root.add(rootMesh);

  // --- 2. MID ARTICULATED GPU RADIATOR ARRAY (1 SINGLE MERGED TRIM-SHEET MESH w/ ALL HEATSINK FINS!) ---
  const mid = new THREE.Group();
  mid.name = `${prefix}_mid`;
  mid.position.set(side * (lengthInner + 0.06), 0, 0);
  mid.rotation.set(midAngles.x, midAngles.y, midAngles.z);
  root.add(mid);

  const midTB = createTrimBuilder(THREE);

  // Hydraulic hinge knuckle
  midTB.add(new THREE.CylinderGeometry(0.056, 0.056, chordInner * 0.64, 10), TRIM_QUAD.TITANIUM, [0, 0, 0]);
  // Swept chamfered obsidian GPU shroud rails + emerald telemetry edge
  midTB.add(new THREE.BoxGeometry(lengthOuter, 0.050, 0.145), TRIM_QUAD.OBSIDIAN, [side * lengthOuter * 0.5, chordOuter * 0.46, 0], [0, 0, side * -0.08]);
  midTB.add(new THREE.BoxGeometry(lengthOuter * 0.92, 0.044, 0.125), TRIM_QUAD.OBSIDIAN, [side * lengthOuter * 0.46, -chordOuter * 0.42, 0], [0, 0, side * 0.14]);
  midTB.add(new THREE.BoxGeometry(lengthOuter * 0.96, 0.022, 0.158), TRIM_QUAD.LED, [side * lengthOuter * 0.5, chordOuter * 0.515, 0], [0, 0, side * -0.08]);

  // ALL SKIVED METALLIC HEATSINK RADIATOR FINS BAKED DIRECTLY INTO THIS 1 MESH! (ZERO extra draw calls!)
  for (let i = 0; i < finCount; i++) {
    const t = i / Math.max(1, finCount - 1);
    const fx = side * (0.08 + t * (lengthOuter - 0.14));
    const finH = lerp(chordOuter * 0.88, chordOuter * 0.44, t);
    const finD = lerp(0.128, 0.092, t);
    midTB.add(
      new THREE.BoxGeometry(0.011, finH, finD),
      TRIM_QUAD.TITANIUM,
      [fx, lerp(0.02, 0.06, t), 0],
      [0, 0, side * -0.06]
    );
  }

  // Dual exposed copper heatpipes piercing through the entire heatsink fin stack
  for (let p = 0; p < 2; p++) {
    const yOff = p === 0 ? chordOuter * 0.21 : -chordOuter * 0.14;
    midTB.add(
      new THREE.CylinderGeometry(0.016, 0.016, lengthOuter * 0.92, 7),
      TRIM_QUAD.COPPER,
      [side * lengthOuter * 0.48, yOff, p === 0 ? 0.072 : -0.072],
      [0, 0, Math.PI * 0.5]
    );
  }

  // Outer turbo-fan shroud + rotor anchor
  const outerFanR = fanRadius * (fanCount >= 2 ? 0.92 : 1.0);
  const ofx = side * (lengthOuter * 0.43);
  addFanShroudToTrim(THREE, midTB, outerFanR, ofx, 0.03, 0.02);
  const outerRotorAnchor = new THREE.Group();
  outerRotorAnchor.name = `${prefix}_outerFanRotor`;
  outerRotorAnchor.position.set(ofx, 0.03, 0.02);
  outerRotorAnchor.scale.setScalar(outerFanR);
  mid.add(outerRotorAnchor);
  fans.push(outerRotorAnchor);
  fanRegistrations.push(outerRotorAnchor);

  // Razor beveled titanium wingtip blade cap
  midTB.add(new THREE.ConeGeometry(0.076, 0.36, 4), TRIM_QUAD.TITANIUM, [side * (lengthOuter + 0.14), 0.04, 0], [0, 0, side * -Math.PI * 0.5]);

  const midMesh = midTB.build(mats.trimSheet, `${prefix}_midMesh`, true);
  mid.add(midMesh);

  // Exhaust manifold vent marker (@84 cryogenic plumes & overheat vents)
  const exhaustVent = new THREE.Object3D();
  exhaustVent.name = `exhaust_${index}`;
  exhaustVent.position.set(side * lengthOuter * 0.65, -chordOuter * 0.25, -0.09);
  mid.add(exhaustVent);

  // --- 3. WING TIP & INSTANCED HOLOGRAPHIC ENERGY PLUME ANCHOR ---
  const tip = new THREE.Group();
  tip.name = `${prefix}_tip`;
  tip.position.set(side * lengthOuter, 0.04, 0);
  mid.add(tip);

  const plumeAnchor = new THREE.Group();
  plumeAnchor.name = `${prefix}_plumeAnchor`;
  const plumeScale = tier === 'mid' ? 1.0 : 0.72;
  plumeAnchor.scale.set(side * plumeScale, plumeScale, plumeScale);
  tip.add(plumeAnchor);
  plumeRegistrations.push(plumeAnchor);

  const tipSocket = new THREE.Object3D();
  tipSocket.name = `wingTip${index}`;
  tipSocket.position.set(side * (tier === 'mid' ? 0.78 : 0.52), 0, 0);
  tip.add(tipSocket);

  return {
    index,
    side,
    tier,
    root,
    mid,
    tip,
    tipSocket,
    exhaustVent,
    fanSpin: fans[fans.length - 1],
    fans,
    plume: plumeAnchor,
    plumeBaseScale: plumeScale,
    heatpipes: [rootMesh, midMesh],
    baseAngles: { ...baseAngles },
    midAngles: { ...midAngles },
  };
}

// ---------------------------------------------------------------------------
// Exported Standalone Helper: 300mm Golden Silicon Wafer-Halberd (3 draw calls!)
// ---------------------------------------------------------------------------
export function createWaferHalberd(THREE_OVERRIDE, sharedMats = null) {
  const THREE = THREE_OVERRIDE || DEFAULT_THREE;
  const tex = getProceduralTextures(THREE);

  const hasTex = Boolean(tex.trimDiff);
  const trimMat = sharedMats?.trimSheet || new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.trimDiff,
    roughnessMap: tex.trimRough,
    metalnessMap: tex.trimMetal,
    bumpMap: tex.trimBump,
    bumpScale: 0.015,
    emissive: hasTex ? 0x4cff1a : 0x0a160c,
    emissiveMap: tex.trimEmiss,
    emissiveIntensity: hasTex ? 1.4 : 0.25,
    roughness: hasTex ? 1.0 : 0.32,
    metalness: hasTex ? 1.0 : 0.84,
    vertexColors: !hasTex,
  });
  const waferMat = sharedMats?.siliconWafer || new THREE.MeshPhysicalMaterial({
    color: 0xf4c854,
    map: tex.waferDiff,
    bumpMap: tex.waferBump,
    bumpScale: 0.015,
    emissive: tex.waferEmiss ? 0x4cff1a : 0x996e14,
    emissiveMap: tex.waferEmiss,
    emissiveIntensity: tex.waferEmiss ? 0.65 : 0.42,
    metalness: 0.66,
    roughness: 0.22,
    iridescence: 1.0,
    iridescenceIOR: 1.85,
    iridescenceThicknessRange: [220, 680],
    clearcoat: 0.88,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
  });
  const edgeMat = sharedMats?.halberdEdge || new THREE.MeshStandardMaterial({
    color: 0x4cff1a,
    emissive: 0x4cff1a,
    emissiveIntensity: 2.3,
    roughness: 0.14,
    metalness: 0.25,
    toneMapped: false,
  });

  const halberd = new THREE.Group();
  halberd.name = 'waferHalberd';

  // 1. ALL shaft, collars, heatsink head, copper heatpipes, pommel & back-spike in 1 TRIM MESH!
  const tb = createTrimBuilder(THREE);
  tb.add(new THREE.CylinderGeometry(0.028, 0.033, 2.74, 8), TRIM_QUAD.OBSIDIAN, [0, 0.36, 0]);
  for (const gy of [-0.46, -0.12, 0.18, 0.88, 1.18]) {
    tb.add(new THREE.CylinderGeometry(0.045, 0.045, 0.078, 8), TRIM_QUAD.TITANIUM, [0, gy, 0]);
  }
  tb.add(new THREE.BoxGeometry(0.145, 0.46, 0.125), TRIM_QUAD.OBSIDIAN, [0, 1.48, 0]);
  for (let i = 0; i < 6; i++) {
    tb.add(new THREE.BoxGeometry(0.21, 0.016, 0.155), TRIM_QUAD.TITANIUM, [-0.04, 1.3 + i * 0.072, 0]);
  }
  for (const zSign of [-1, 1]) {
    const pCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, 1.22, zSign * 0.056),
      new THREE.Vector3(0.14, 1.42, zSign * 0.078),
      new THREE.Vector3(0.22, 1.64, zSign * 0.046),
    ]);
    tb.addRaw(new THREE.TubeGeometry(pCurve, 10, 0.015, 6, false), TRIM_QUAD.COPPER);
  }
  tb.add(new THREE.ConeGeometry(0.072, 0.38, 4), TRIM_QUAD.TITANIUM, [-0.18, 1.62, 0], [0, 0, Math.PI * 0.55]);
  tb.add(new THREE.OctahedronGeometry(0.076, 0), TRIM_QUAD.TITANIUM, [0, 1.82, 0], [0, 0, 0], [0.75, 1.5, 0.55]);
  tb.add(new THREE.ConeGeometry(0.052, 0.28, 4), TRIM_QUAD.TITANIUM, [0, -1.08, 0], [Math.PI, 0, 0]);
  halberd.add(tb.build(trimMat, 'halberdChassis', true));

  // 2. EXACT-ALIGNED BEVELED 300mm GOLDEN SILICON WAFER CRESCENT BLADE (1 MESH!)
  const waferRadius = 0.48;
  const arcHalf = Math.PI * 0.44; // -79 deg to +79 deg cleaved wafer crescent facing +X!
  const bladeCenterX = 0.06;
  const bladeCenterY = 1.50;

  const crescentShape = new THREE.Shape();
  crescentShape.absarc(0, 0, waferRadius, -arcHalf, arcHalf, false);
  // Swept concave inner spine cut hugging the GPU-cooler collar cleanly
  crescentShape.quadraticCurveTo(0.06, 0.16, 0.02, 0.0);
  crescentShape.quadraticCurveTo(0.06, -0.16, Math.cos(-arcHalf) * waferRadius, Math.sin(-arcHalf) * waferRadius);

  const waferGeo = new THREE.ExtrudeGeometry(crescentShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 28,
  });
  waferGeo.translate(0, 0, -0.009);
  // Normalize planar UVs across the crescent face so the 1024px semiconductor die-grid maps 1:1!
  const wPos = waferGeo.attributes.position;
  const wUv = waferGeo.attributes.uv;
  for (let i = 0; i < wPos.count; i++) {
    wUv.setXY(i, 0.5 + wPos.getX(i) / (waferRadius * 2.05), 0.5 + wPos.getY(i) / (waferRadius * 2.05));
  }
  wUv.needsUpdate = true;

  const waferDisc = new THREE.Mesh(waferGeo, waferMat);
  waferDisc.name = 'halberdBlade';
  waferDisc.position.set(bladeCenterX, bladeCenterY, 0);
  waferDisc.castShadow = true;
  halberd.add(waferDisc);

  // 3. ALL BLAZING PLASMA EDGES (100% GEOMETRICALLY LOCKED TO CRESCENT ARC!) IN 1 MERGED MESH!
  const edgeParts = [];
  const mat4 = new THREE.Matrix4();
  const addEdge = (geo, p, r = [0, 0, 0]) => {
    mat4.compose(
      new THREE.Vector3(p[0], p[1], p[2]),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2])),
      new THREE.Vector3(1, 1, 1)
    );
    edgeParts.push(bakeGeo(THREE, geo, mat4));
    geo.dispose();
  };

  // Coiling emerald conduit up the polearm shaft
  const coilPts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const ang = t * Math.PI * 5.0;
    coilPts.push(new THREE.Vector3(Math.cos(ang) * 0.041, lerp(-0.5, 1.25, t), Math.sin(ang) * 0.041));
  }
  const coilGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 32, 0.009, 6, false);
  edgeParts.push(bakeGeo(THREE, coilGeo, null));
  coilGeo.dispose();

  // Exact outer razor plasma arc hugging the cleaved silicon wafer edge!
  const edgeArcPts = [];
  for (let i = 0; i <= 24; i++) {
    const a = lerp(-arcHalf, arcHalf, i / 24);
    edgeArcPts.push(new THREE.Vector3(
      bladeCenterX + Math.cos(a) * (waferRadius + 0.008),
      bladeCenterY + Math.sin(a) * (waferRadius + 0.008),
      0
    ));
  }
  const edgeArcGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edgeArcPts), 28, 0.013, 7, false);
  edgeParts.push(bakeGeo(THREE, edgeArcGeo, null));
  edgeArcGeo.dispose();

  addEdge(new THREE.ConeGeometry(0.032, 0.34, 4), [-0.20, 1.62, 0], [0, 0, Math.PI * 0.55]);
  addEdge(new THREE.ConeGeometry(0.058, 0.50, 4), [0, 2.09, 0]);
  addEdge(new THREE.OctahedronGeometry(0.044, 0), [0, -0.96, 0]);

  const edgeMesh = new THREE.Mesh(mergeGeometries(THREE, edgeParts), edgeMat);
  edgeMesh.name = 'halberdPlasmaEdge';
  halberd.add(edgeMesh);

  // Exact VFX & hitbox sockets
  const halberdGrip = new THREE.Object3D();
  halberdGrip.name = 'halberdGrip';
  const halberdCenter = new THREE.Object3D();
  halberdCenter.name = 'halberdCenter';
  halberdCenter.position.set(0.36, 1.54, 0);
  const halberdTip = new THREE.Object3D();
  halberdTip.name = 'halberdTip';
  halberdTip.position.set(0, 2.36, 0);
  const halberdBase = new THREE.Object3D();
  halberdBase.name = 'halberdBase';
  halberdBase.position.set(0, -1.22, 0);
  halberd.add(halberdGrip, halberdCenter, halberdTip, halberdBase);

  return {
    group: halberd,
    blade: waferDisc,
    edgeMat,
    waferMat,
    sockets: { halberdGrip, halberdCenter, halberdTip, halberdBase },
  };
}

// ---------------------------------------------------------------------------
// Wing Formation Target Presets
// ---------------------------------------------------------------------------
function getWingFormationAngles(formation, wing) {
  const s = wing.side;
  const tier = wing.tier;

  switch (formation) {
    case 'cocoon':
      return {
        rx: tier === 'upper' ? 0.25 : tier === 'mid' ? 0.12 : -0.15,
        ry: s * 1.32,
        rz: s * (tier === 'upper' ? -0.65 : tier === 'mid' ? -0.35 : -0.85),
        midY: s * 0.92,
        midZ: s * -0.42,
      };
    case 'x_flare':
      return {
        rx: 0.08,
        ry: s * -0.18,
        rz: s * (tier === 'upper' ? 0.84 : tier === 'mid' ? 0.70 : -0.80),
        midY: s * -0.05,
        midZ: s * (tier === 'lower' ? -0.18 : 0.16),
      };
    case 'hex_halo':
      return {
        rx: 0.0,
        ry: s * -0.14,
        rz: s * (tier === 'upper' ? 1.05 : tier === 'mid' ? 0.0 : -1.05),
        midY: 0.0,
        midZ: 0.0,
      };
    case 'maelstrom':
      return {
        rx: 0.18,
        ry: s * 0.56,
        rz: s * (tier === 'upper' ? 0.45 : tier === 'mid' ? 0.06 : -0.42),
        midY: s * 0.26,
        midZ: s * 0.04,
      };
    case 'shield':
      return {
        rx: 0.1,
        ry: s * 0.88,
        rz: s * (tier === 'upper' ? 0.25 : tier === 'mid' ? -0.05 : -0.35),
        midY: s * 0.45,
        midZ: s * -0.12,
      };
    case 'normal':
    default:
      return {
        rx: wing.baseAngles.x,
        ry: wing.baseAngles.y,
        rz: wing.baseAngles.z,
        midY: wing.midAngles.y,
        midZ: wing.midAngles.z,
      };
  }
}

// ---------------------------------------------------------------------------
// Main Factory: createBossP2Model(THREE_OVERRIDE)
// ---------------------------------------------------------------------------
export function createBossP2Model(THREE_OVERRIDE) {
  const THREE = THREE_OVERRIDE || DEFAULT_THREE;
  const tex = getProceduralTextures(THREE);

  const sharedUniforms = {
    uTime: { value: 0 },
    uOverheat: { value: 0 },
    uEmissiveBoost: { value: 0 },
    uCoreCharge: { value: 0 },
    uDamageFlash: { value: 0 },
    uPoiseBreak: { value: 0 },
    uTelegraph: { value: 0 },
    uTelegraphColor: { value: new THREE.Color(0x4cff1a) },
    uCopperEmissive: { value: new THREE.Color(0x451200) },
    uLedEmissive: { value: new THREE.Color(0x4cff1a).multiplyScalar(2.1) },
    uHitTint: { value: 0 },
    uPlumeOpacity: { value: 0.78 },
    // Phases of the running patterns, added up picture by picture (core, tubes, plume flutter, plume streaks).
    // Clock times speed raced through dozens of turns as soon as the speed changed: that was the flicker on him.
    uRun: { value: new THREE.Vector4() },
  };

  // --- Consolidated AAA PBR Materials ---
  const mats = {
    trimSheet: createTrimSheetMaterial(THREE, tex, sharedUniforms),
    quiltedLeather: new THREE.MeshPhysicalMaterial({
      color: tex.leatherDiff ? 0xd8dee6 : 0x161a22,
      map: tex.leatherDiff,
      bumpMap: tex.leatherBump,
      bumpScale: 0.024,
      roughnessMap: tex.leatherRough,
      roughness: 0.42,
      metalness: 0.12,
      clearcoat: 0.46,
      clearcoatRoughness: 0.30,
      sheen: 0.38,
      sheenRoughness: 0.46,
      sheenColor: new THREE.Color(0x2c3b46),
    }),
    siliconWafer: new THREE.MeshPhysicalMaterial({
      color: 0xf4c854,
      map: tex.waferDiff,
      bumpMap: tex.waferBump,
      bumpScale: 0.015,
      emissive: tex.waferEmiss ? 0x4cff1a : 0x996e14,
      emissiveMap: tex.waferEmiss,
      emissiveIntensity: tex.waferEmiss ? 0.62 : 0.44,
      metalness: 0.66,
      roughness: 0.22,
      iridescence: 1.0,
      iridescenceIOR: 1.85,
      iridescenceThicknessRange: [220, 680],
      clearcoat: 0.88,
      clearcoatRoughness: 0.08,
      side: THREE.DoubleSide,
    }),
    halberdEdge: new THREE.MeshStandardMaterial({
      color: 0x4cff1a,
      emissive: 0x4cff1a,
      emissiveIntensity: 2.3,
      roughness: 0.14,
      metalness: 0.25,
      toneMapped: false,
    }),
    skin: new THREE.MeshPhysicalMaterial({
      color: tex.skinDiff ? 0xffffff : 0xd8aa88,
      map: tex.skinDiff,
      emissive: new THREE.Color(0xd8aa88).multiplyScalar(0.10), // soft fill, so his skin never drops to dark brown or green
      roughness: 0.54,
      metalness: 0.03,
      sheen: 0.18,
      sheenColor: new THREE.Color(0xffd4ba),
    }),
    hair: new THREE.MeshPhysicalMaterial({
      color: 0xe5ebf2,
      map: tex.hairDiff,
      bumpMap: tex.hairBump,
      bumpScale: 0.020,
      roughness: 0.34,
      metalness: 0.16,
      sheen: 0.45,
      sheenColor: new THREE.Color(0xdcf5ff),
    }),
    glassesLens: new THREE.MeshPhysicalMaterial({
      color: 0xd2ffe4,
      emissive: 0x4cff1a,
      emissiveIntensity: 0.65,
      roughness: 0.05,
      metalness: 0.14,
      transparent: true,
      opacity: 0.44,
      iridescence: 0.85,
      clearcoat: 1.0,
    }),
    glassesGlint: new THREE.MeshBasicMaterial({
      color: 0xd8ffea,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
    eyeMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x4cff1a,
      emissiveIntensity: 1.5,
      toneMapped: false,
    }),
    pcbCore: createPcbCoreShader(THREE, sharedUniforms),
    coolantTube: createCoolantTubeShader(THREE, sharedUniforms),
    wingPlume: createWingPlumeShader(THREE, sharedUniforms),
    groundSigil: createGroundSigilShader(THREE, sharedUniforms),
  };

  // --- Root Assembly ---
  const group = new THREE.Group();
  group.name = 'BossP2_OverclockedSingularity';

  // Ground-projected holographic Verdant Prism Levitation Sigil (stays locked to floor Y = 0.025)
  const groundAura = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), mats.groundSigil);
  groundAura.rotation.x = -Math.PI * 0.5;
  groundAura.position.y = 0.025;
  groundAura.name = 'groundSigil';
  group.add(groundAura);

  const groundCenter = new THREE.Object3D();
  groundCenter.name = 'groundCenter';
  groundCenter.position.set(0, 0.04, 0);
  group.add(groundCenter);

  // Inner hover root (elevates Seraph cleanly ~0.85m-1.0m off floor -> crown peak ~3.32m!)
  const root = new THREE.Group();
  root.name = 'root';
  group.add(root);

  // --- Magnetic Levitation Gyro-Ring around hovering shins (1 draw call!) ---
  const levitationRing = new THREE.Group();
  levitationRing.name = 'levitationRing';
  levitationRing.position.set(0, 0.78, 0);
  root.add(levitationRing);

  const levOuter = new THREE.Group();
  const levTB = createTrimBuilder(THREE);
  levTB.add(new THREE.TorusGeometry(0.70, 0.024, 9, 36), TRIM_QUAD.OBSIDIAN, [0, 0, 0], [Math.PI * 0.5, 0, 0]);
  levTB.add(new THREE.TorusGeometry(0.70, 0.011, 7, 36), TRIM_QUAD.LED, [0, -0.022, 0], [Math.PI * 0.5, 0, 0]);
  levTB.add(new THREE.TorusGeometry(0.53, 0.015, 7, 30), TRIM_QUAD.COPPER, [0, 0.03, 0], [Math.PI * 0.5, 0, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    levTB.add(new THREE.BoxGeometry(0.08, 0.045, 0.11), TRIM_QUAD.TITANIUM, [Math.cos(a) * 0.70, 0, Math.sin(a) * 0.70], [0, -a, 0]);
  }
  levOuter.add(levTB.build(mats.trimSheet, 'levitationGyroMesh', false));
  levitationRing.add(levOuter);

  // --- PELVIS, ABDOMEN ARMOR & BILLOWING QUILTED LEATHER COAT MANTLE (Elevated Y = 1.74!) ---
  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, 1.74, 0);
  root.add(pelvis);

  const pelvisTB = createTrimBuilder(THREE);
  pelvisTB.add(new THREE.CylinderGeometry(0.215, 0.195, 0.22, 12), TRIM_QUAD.OBSIDIAN, [0, 0, 0], [0, 0, 0], [1.18, 1.0, 0.78]);
  pelvisTB.add(new THREE.BoxGeometry(0.46, 0.072, 0.34), TRIM_QUAD.TITANIUM, [0, 0.06, 0]);
  pelvisTB.add(new THREE.OctahedronGeometry(0.048, 0), TRIM_QUAD.LED, [0, 0.06, 0.18], [0, 0, 0], [1.2, 0.8, 0.5]);
  // Seamless lower abdomen & titanium rib plates baked onto pelvis (saves 1 draw call + eliminates waist seam!)
  pelvisTB.add(new THREE.CylinderGeometry(0.225, 0.188, 0.30, 12), TRIM_QUAD.OBSIDIAN, [0, 0.25, 0], [0, 0, 0], [1.18, 1.0, 0.78]);
  for (let i = 0; i < 3; i++) {
    pelvisTB.add(new THREE.BoxGeometry(0.36 - i * 0.03, 0.048, 0.31 - i * 0.01), TRIM_QUAD.TITANIUM, [0, 0.16 + i * 0.075, 0]);
  }
  pelvis.add(pelvisTB.build(mats.trimSheet, 'pelvisArmor', true));

  // Billowing rear & side quilted-leather executive coat tails (1 single articulated mantle!)
  const coatMantle = new THREE.Group();
  coatMantle.name = 'coatMantle';
  coatMantle.position.set(0, 0.02, -0.15);
  const mantleGeos = [];
  const tailSpecs = [
    { x: -0.15, z: -0.02, ry: -0.22, rx: -0.24, w: 0.25, h: 0.68 },
    { x: 0.15, z: -0.02, ry: 0.22, rx: -0.24, w: 0.25, h: 0.68 },
    { x: -0.24, z: 0.12, ry: -1.32, rx: -0.18, w: 0.18, h: 0.54 },
    { x: 0.24, z: 0.12, ry: 1.32, rx: -0.18, w: 0.18, h: 0.54 },
  ];
  const mTmp = new THREE.Matrix4();
  for (const ts of tailSpecs) {
    const pGeo = new THREE.BoxGeometry(ts.w, ts.h, 0.028);
    pGeo.translate(0, -ts.h * 0.5, 0);
    mTmp.compose(
      new THREE.Vector3(ts.x, 0, ts.z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(ts.rx, ts.ry, 0)),
      new THREE.Vector3(1, 1, 1)
    );
    mantleGeos.push(bakeGeo(THREE, pGeo, mTmp));
    pGeo.dispose();
  }
  const mantleMesh = new THREE.Mesh(mergeGeometries(THREE, mantleGeos), mats.quiltedLeather);
  mantleMesh.castShadow = true;
  coatMantle.add(mantleMesh);
  pelvis.add(coatMantle);

  // --- LEGS (Anatomical L = +X, R = -X matching @20! Commanding Floating Seraph Pose!) ---
  function buildLeg(side) {
    const sName = side > 0 ? 'L' : 'R';
    const isLeft = side > 0;
    const thigh = new THREE.Group();
    thigh.name = `thigh${sName}`;
    thigh.position.set(side * 0.138, -0.08, 0);
    // Regal mid-air levitation poise: left knee bent slightly higher forward, right poised downward!
    thigh.rotation.set(isLeft ? -0.42 : -0.12, 0, side * 0.07);
    pelvis.add(thigh);

    const thighTB = createTrimBuilder(THREE);
    thighTB.add(new THREE.CapsuleGeometry(0.088, 0.34, 6, 10), TRIM_QUAD.OBSIDIAN, [0, -0.22, 0]);
    thighTB.add(new THREE.BoxGeometry(0.052, 0.34, 0.145), TRIM_QUAD.TITANIUM, [side * 0.074, -0.22, 0.01]);
    thigh.add(thighTB.build(mats.trimSheet, `thighMesh${sName}`, true));

    const shin = new THREE.Group();
    shin.name = `shin${sName}`;
    shin.position.set(0, -0.45, 0);
    shin.rotation.set(isLeft ? 0.66 : 0.24, 0, 0);
    thigh.add(shin);

    // Liquid-cooled titanium greave + knee plate + pointed hover-boot merged into 1 shin mesh!
    const shinTB = createTrimBuilder(THREE);
    shinTB.add(new THREE.CylinderGeometry(0.076, 0.058, 0.44, 10), TRIM_QUAD.OBSIDIAN, [0, -0.22, 0]);
    shinTB.add(new THREE.OctahedronGeometry(0.068, 0), TRIM_QUAD.TITANIUM, [0, 0, 0.068], [0, 0, 0], [0.85, 1.1, 0.75]);
    shinTB.add(new THREE.BoxGeometry(0.022, 0.30, 0.026), TRIM_QUAD.LED, [side * 0.068, -0.22, -0.01]);
    // Angled magnetic hover-boot at bottom of shin
    shinTB.add(new THREE.BoxGeometry(0.11, 0.088, 0.25), TRIM_QUAD.OBSIDIAN, [0, -0.49, 0.075], [0.46, 0, 0]);
    shinTB.add(new THREE.BoxGeometry(0.082, 0.022, 0.19), TRIM_QUAD.LED, [0, -0.535, 0.068], [0.46, 0, 0]);
    shin.add(shinTB.build(mats.trimSheet, `shinBootMesh${sName}`, true));

    const foot = new THREE.Group();
    foot.name = `foot${sName}`;
    foot.position.set(0, -0.46, 0.04);
    shin.add(foot);

    return { thigh, shin, foot };
  }

  const legL = buildLeg(1);
  const legR = buildLeg(-1);

  // --- SPINE ARTICULATION PIVOT & CHEST ---
  const spine = new THREE.Group();
  spine.name = 'spine';
  spine.position.set(0, 0.11, 0);
  pelvis.add(spine);

  const chest = new THREE.Group();
  chest.name = 'chest';
  chest.position.set(0, 0.30, 0);
  spine.add(chest);

  // 1. ICONIC QUILTED BLACK CAFÉ-RACER BIKER LEATHER JACKET (1 merged leather mesh!)
  const jacketParts = [];
  const addLeather = (geo, p, r = [0, 0, 0], s = [1, 1, 1]) => {
    mTmp.compose(
      new THREE.Vector3(p[0], p[1], p[2]),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2])),
      new THREE.Vector3(s[0], s[1], s[2])
    );
    jacketParts.push(bakeGeo(THREE, geo, mTmp));
    geo.dispose();
  };
  addLeather(new THREE.CylinderGeometry(0.325, 0.232, 0.44, 14), [0, 0.20, 0], [0, 0, 0], [1.16, 1.0, 0.76]);
  // Signature café-racer band collar wrapping neck!
  addLeather(new THREE.CylinderGeometry(0.115, 0.132, 0.088, 16, 1, true, -Math.PI * 0.88, Math.PI * 1.76), [0, 0.435, 0.005], [0, Math.PI, 0]);
  for (const side of [-1, 1]) {
    // Open-split front lapels framing the blazing Verdant Prism Chest Core
    addLeather(new THREE.BoxGeometry(0.185, 0.38, 0.072), [side * 0.185, 0.21, 0.19], [-0.08, side * -0.26, side * -0.14]);
    // Sculpted diamond-quilted shoulder pauldrons
    addLeather(new THREE.BoxGeometry(0.245, 0.142, 0.285), [side * 0.355, 0.37, -0.01], [0, 0, side * -0.22]);
  }
  const jacketMesh = new THREE.Mesh(mergeGeometries(THREE, jacketParts), mats.quiltedLeather);
  jacketMesh.name = 'bikerLeatherJacket';
  jacketMesh.castShadow = true;
  jacketMesh.receiveShadow = true;
  chest.add(jacketMesh);

  // 2. ALL CHEST & DORSAL HARDWARE (Zippers, Snap Tab, Chest Housing, Dorsal Spine Reactor,
  //    NAKED COPPER BUSBAR SERAPH RIBS, Chrome Quick-Disconnect Collars, LEDs -> 1 TRIM MESH!)
  const chestTB = createTrimBuilder(THREE);
  // Chrome café-racer collar snap tab!
  chestTB.add(new THREE.BoxGeometry(0.055, 0.032, 0.016), TRIM_QUAD.TITANIUM, [0.035, 0.445, 0.125], [0, 0.15, 0]);
  for (const side of [-1, 1]) {
    // Asymmetric chrome zippers & pauldron GPU armor trim
    chestTB.add(new THREE.BoxGeometry(0.018, 0.36, 0.078), TRIM_QUAD.TITANIUM, [side * 0.108, 0.21, 0.21], [0, 0, side * -0.14]);
    chestTB.add(new THREE.BoxGeometry(0.255, 0.026, 0.295), TRIM_QUAD.TITANIUM, [side * 0.36, 0.435, -0.01], [0, 0, side * -0.22]);
    chestTB.add(new THREE.BoxGeometry(0.19, 0.020, 0.028), TRIM_QUAD.LED, [side * 0.355, 0.446, -0.145], [0, 0, side * -0.22]);

    // EXPOSED NAKED COPPER BUSBAR SERAPH RIBS arcing across collar & upper back (per @6 bible!)
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const ry = 0.36 - rIdx * 0.11;
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.08, ry, -0.27),
        new THREE.Vector3(side * 0.26, ry + 0.04, -0.22),
        new THREE.Vector3(side * 0.32, ry - 0.02, -0.04),
        new THREE.Vector3(side * 0.16, ry - 0.03, 0.22),
      ]);
      chestTB.addRaw(new THREE.TubeGeometry(ribCurve, 12, 0.014, 6, false), TRIM_QUAD.COPPER);
    }

    // Chrome quick-disconnect collars on dorsal coolant reservoirs
    for (const cy of [0.05, 0.43]) {
      chestTB.add(new THREE.CylinderGeometry(0.048, 0.048, 0.042, 10), TRIM_QUAD.TITANIUM, [side * 0.165, cy, -0.295]);
    }
  }
  // Front Chest Core hexagonal obsidian bezel & glowing emerald ring
  chestTB.add(new THREE.CylinderGeometry(0.128, 0.142, 0.068, 6), TRIM_QUAD.OBSIDIAN, [0, 0.23, 0.22], [Math.PI * 0.5, 0, 0]);
  chestTB.add(new THREE.TorusGeometry(0.118, 0.015, 7, 6), TRIM_QUAD.LED, [0, 0.23, 0.252]);

  // HERO BEHIND-BOSS DORSAL SPINE REACTOR CHASSIS & VERTEBRAE
  chestTB.add(new THREE.BoxGeometry(0.39, 0.50, 0.145), TRIM_QUAD.OBSIDIAN, [0, 0.22, -0.22]);
  chestTB.add(new THREE.TorusGeometry(0.134, 0.020, 7, 6), TRIM_QUAD.TITANIUM, [0, 0.26, -0.305]);
  for (let v = 0; v < 5; v++) {
    const vy = 0.08 - v * 0.082;
    chestTB.add(new THREE.BoxGeometry(0.135 - v * 0.01, 0.052, 0.115), TRIM_QUAD.TITANIUM, [0, vy, -0.24]);
    chestTB.add(new THREE.BoxGeometry(0.065, 0.020, 0.13), TRIM_QUAD.LED, [0, vy, -0.24]);
  }
  chest.add(chestTB.build(mats.trimSheet, 'chestAndDorsalReactor', true));

  // 3. FRONT + DORSAL BLAZING PCB REACTOR CRYSTALS (1 merged shader mesh!)
  const pcbParts = [];
  const frontHex = new THREE.CylinderGeometry(0.10, 0.10, 0.078, 6);
  mTmp.compose(new THREE.Vector3(0, 0.23, 0.225), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI * 0.5, 0, 0)), new THREE.Vector3(1, 1, 1));
  pcbParts.push(bakeGeo(THREE, frontHex, mTmp));
  frontHex.dispose();
  const backHex = new THREE.CylinderGeometry(0.118, 0.118, 0.17, 6);
  mTmp.compose(new THREE.Vector3(0, 0.26, -0.24), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI * 0.5, 0, 0)), new THREE.Vector3(1, 1, 1));
  pcbParts.push(bakeGeo(THREE, backHex, mTmp));
  backHex.dispose();
  chest.add(new THREE.Mesh(mergeGeometries(THREE, pcbParts), mats.pcbCore));

  // 4. PRESSURIZED EMERALD-CYAN LIQUID-COOLANT RESERVOIRS & OVER-SHOULDER HOSES (1 merged shader mesh!)
  const coolantParts = [];
  for (const side of [-1, 1]) {
    const tankGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.38, 10);
    mTmp.makeTranslation(side * 0.165, 0.24, -0.295);
    coolantParts.push(bakeGeo(THREE, tankGeo, mTmp));
    tankGeo.dispose();

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.165, 0.43, -0.295),
      new THREE.Vector3(side * 0.19, 0.55, -0.14),
      new THREE.Vector3(side * 0.115, 0.36, 0.22),
    ]);
    const hGeo = new THREE.TubeGeometry(hoseCurve, 12, 0.017, 7, false);
    coolantParts.push(bakeGeo(THREE, hGeo, null));
    hGeo.dispose();
  }
  chest.add(new THREE.Mesh(mergeGeometries(THREE, coolantParts), mats.coolantTube));

  // Exact sockets for chestCore & dorsalCore
  const chestCore = new THREE.Object3D();
  chestCore.name = 'chestCore';
  chestCore.position.set(0, 0.23, 0.26);
  chest.add(chestCore);

  const dorsalCore = new THREE.Object3D();
  dorsalCore.name = 'dorsalCore';
  dorsalCore.position.set(0, 0.26, -0.32);
  chest.add(dorsalCore);

  // --- NECK, SCULPTED JETT MERCER HEAD (1:1 w/ @20!), SWEPT SILVER HAIR & RIMLESS GLASSES ---
  const neck = new THREE.Group();
  neck.name = 'neck';
  neck.position.set(0, 0.44, 0.01);
  chest.add(neck);

  const head = new THREE.Group();
  head.name = 'head';
  head.position.set(0, 0.068, 0.015);
  neck.add(head);

  // Merge neck cylinder + sculpted head + ears into 1 crisp skin mesh!
  const neckGeo = new THREE.CylinderGeometry(0.062, 0.078, 0.12, 14);
  levelSkinNormals(neckGeo, { hairline: 1, crown: 2, tilt: -0.10 }); // a little shade under the chin
  mTmp.makeTranslation(0, -0.01, -0.008);
  // The same fine lips as the first form, inside the skin meshes: colored by a corner of the skin map
  const lipGeo = (radius, width, y, z) => {
    const g = new THREE.CapsuleGeometry(radius, width, 5, 8);
    g.rotateZ(Math.PI / 2);
    g.scale(1.0, 0.8, 0.8);
    g.translate(0, y, z);
    g.attributes.uv.array.fill(0.02);
    return g;
  };
  const headSkinGeo = mergeGeometries(THREE, [
    lipGeo(0.0032, 0.028, 0.0685, 0.0962),
    bakeGeo(THREE, neckGeo, mTmp),
    levelSkinNormals(createSculptedHeadWithEars(THREE), { hairline: 0.18, crown: 0.235, down: 0.17, up: 0.5, tilt: 0.04 }),
  ]);
  neckGeo.dispose();
  const headMesh = new THREE.Mesh(headSkinGeo, mats.skin);
  headMesh.name = 'headMesh';
  headMesh.castShadow = true;
  head.add(headMesh);

  // Articulated Jaw (for lip-sync & speech!)
  const jaw = new THREE.Group();
  jaw.name = 'jaw';
  jaw.position.set(0, 0.088, 0.010);
  head.add(jaw);

  const chinGeo = new THREE.SphereGeometry(0.056, 14, 12);
  chinGeo.scale(1.06, 0.84, 1.04);
  levelSkinNormals(chinGeo, { hairline: 1, crown: 2, down: 0.17, up: 0.17, tilt: 0.04 });
  const chinMesh = new THREE.Mesh(mergeGeometries(THREE, [chinGeo, lipGeo(0.0034, 0.024, 0.0105, 0.0618)]), mats.skin);
  chinMesh.position.set(0, -0.036, 0.018);
  jaw.add(chinMesh);

  // Glowing Overclocked Eyes (merged 1 mesh!)
  const eyeLGeo = new THREE.SphereGeometry(0.0145, 10, 8);
  const eyeRGeo = new THREE.SphereGeometry(0.0145, 10, 8);
  const eyesMesh = new THREE.Mesh(
    mergeGeometries(THREE, [
      bakeGeo(THREE, eyeLGeo, new THREE.Matrix4().makeTranslation(-0.036, 0.138, 0.082)),
      bakeGeo(THREE, eyeRGeo, new THREE.Matrix4().makeTranslation(0.036, 0.138, 0.082)),
    ]),
    mats.eyeMat
  );
  eyeLGeo.dispose();
  eyeRGeo.dispose();
  head.add(eyesMesh);

  // Articulated Silver-Salt Eyebrows (L = +X, R = -X matching @20!)
  const leftBrow = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.011, 0.014), mats.hair);
  leftBrow.name = 'leftBrow';
  leftBrow.position.set(0.038, 0.162, 0.094);
  leftBrow.rotation.z = 0.10;
  head.add(leftBrow);

  const rightBrow = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.011, 0.014), mats.hair);
  rightBrow.name = 'rightBrow';
  rightBrow.position.set(-0.038, 0.162, 0.094);
  rightBrow.rotation.z = -0.10;
  head.add(rightBrow);

  // Signature 40-Lock Swept Silver-White Hair (1 single merged mesh!)
  const hairMesh = new THREE.Mesh(createSweptSilverHairGeometry(THREE), mats.hair);
  hairMesh.name = 'silverHairMesh';
  hairMesh.castShadow = true;
  head.add(hairMesh);

  // SIGNATURE RIMLESS RECTANGULAR GLASSES (rounded lenses + thin titanium bridge/temples + anime glint!)
  const glasses = new THREE.Group();
  glasses.name = 'glasses';
  glasses.position.set(0, 0.139, 0.104);
  head.add(glasses);

  // Rounded-rectangle rimless lenses merged into 1 mesh
  const lensShape = new THREE.Shape();
  const lw = 0.027;
  const lh = 0.0155;
  const lr = 0.005;
  lensShape.moveTo(-lw + lr, -lh);
  lensShape.lineTo(lw - lr, -lh);
  lensShape.quadraticCurveTo(lw, -lh, lw, -lh + lr);
  lensShape.lineTo(lw, lh - lr);
  lensShape.quadraticCurveTo(lw, lh, lw - lr, lh);
  lensShape.lineTo(-lw + lr, lh);
  lensShape.quadraticCurveTo(-lw, lh, -lw, lh - lr);
  lensShape.lineTo(-lw, -lh + lr);
  lensShape.quadraticCurveTo(-lw, -lh, -lw + lr, -lh);
  const rawLens = new THREE.ExtrudeGeometry(lensShape, { depth: 0.0025, bevelEnabled: false });
  const lensMesh = new THREE.Mesh(
    mergeGeometries(THREE, [
      bakeGeo(THREE, rawLens, new THREE.Matrix4().compose(new THREE.Vector3(-0.037, 0, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.09, 0)), new THREE.Vector3(1, 1, 1))),
      bakeGeo(THREE, rawLens, new THREE.Matrix4().compose(new THREE.Vector3(0.037, 0, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.09, 0)), new THREE.Vector3(1, 1, 1))),
    ]),
    mats.glassesLens
  );
  rawLens.dispose();
  glasses.add(lensMesh);

  // Thin titanium bridge & curved temple arms (1 merged trim mesh!)
  const frameTB = createTrimBuilder(THREE);
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.012, 0.003, 0.001),
    new THREE.Vector3(0, 0.007, 0.004),
    new THREE.Vector3(0.012, 0.003, 0.001),
  ]);
  frameTB.addRaw(new THREE.TubeGeometry(bridgeCurve, 6, 0.0020, 5, false), TRIM_QUAD.TITANIUM);
  for (const side of [-1, 1]) {
    frameTB.add(new THREE.BoxGeometry(0.010, 0.004, 0.004), TRIM_QUAD.TITANIUM, [side * 0.066, 0.003, -0.002]);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.069, 0.003, -0.003),
      new THREE.Vector3(side * 0.088, 0.002, -0.048),
      new THREE.Vector3(side * 0.092, -0.002, -0.102),
      new THREE.Vector3(side * 0.088, -0.024, -0.122),
    ]);
    frameTB.addRaw(new THREE.TubeGeometry(armCurve, 10, 0.0020, 5, false), TRIM_QUAD.TITANIUM);
  }
  glasses.add(frameTB.build(mats.trimSheet, 'glassesFrame', false));

  // Sweeping Anime-Soulslike Specular Glasses Glint (only visible when firing -> 0 idle draw calls!)
  const glintPlane = new THREE.PlaneGeometry(0.016, 0.040);
  const glassesGlintMesh = new THREE.Mesh(
    mergeGeometries(THREE, [
      bakeGeo(THREE, glintPlane, new THREE.Matrix4().compose(new THREE.Vector3(-0.037, 0, 0.005), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.45)), new THREE.Vector3(1, 1, 1))),
      bakeGeo(THREE, glintPlane, new THREE.Matrix4().compose(new THREE.Vector3(0.037, 0, 0.005), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.45)), new THREE.Vector3(1, 1, 1))),
    ]),
    mats.glassesGlint
  );
  glintPlane.dispose();
  glassesGlintMesh.visible = false;
  glasses.add(glassesGlintMesh);

  // --- RADIANT 300mm GOLDEN SILICON WAFER HALO (Crown Apex ~3.40m! 2 draw calls!) ---
  const haloRing = new THREE.Group();
  haloRing.name = 'haloRing';
  haloRing.position.set(0, 0.68, -0.26);
  chest.add(haloRing);

  const haloOuter = new THREE.Group();
  haloOuter.name = 'haloOuter';
  haloOuter.add(new THREE.Mesh(new THREE.RingGeometry(0.36, 0.56, 36), mats.siliconWafer));

  const haloTB = createTrimBuilder(THREE);
  haloTB.add(new THREE.TorusGeometry(0.566, 0.018, 8, 36), TRIM_QUAD.TITANIUM);
  haloTB.add(new THREE.TorusGeometry(0.36, 0.015, 7, 36), TRIM_QUAD.LED);
  haloTB.add(new THREE.TorusGeometry(0.28, 0.010, 6, 6), TRIM_QUAD.LED);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6 + Math.PI / 6;
    haloTB.add(
      new THREE.ConeGeometry(0.034, 0.23, 4),
      i % 2 === 0 ? TRIM_QUAD.TITANIUM : TRIM_QUAD.LED,
      [Math.cos(a) * 0.655, Math.sin(a) * 0.655, 0],
      [0, 0, a - Math.PI * 0.5]
    );
  }
  haloOuter.add(haloTB.build(mats.trimSheet, 'haloCrownRim', false));
  haloRing.add(haloOuter);

  const haloCenter = new THREE.Object3D();
  haloCenter.name = 'haloCenter';
  haloRing.add(haloCenter);

  // --- ARMS, LIQUID-COOLED GAUNTLETS & WEAPON SOCKETS (Anatomical L=+X, R=-X matching @20!) ---
  function buildArm(side) {
    const isLeft = side > 0;
    const sName = isLeft ? 'L' : 'R';
    const shoulder = new THREE.Group();
    shoulder.name = `shoulder${sName}`;
    shoulder.position.set(side * 0.365, 0.36, 0);
    chest.add(shoulder);

    // Outward sovereign arm abduction: +side tilts -Y arm cleanly OUTWARD away from torso!
    const upperArm = new THREE.Group();
    upperArm.name = `upperArm${sName}`;
    upperArm.rotation.set(isLeft ? -0.18 : -0.26, 0, side * 0.34);
    shoulder.add(upperArm);

    const bicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.26, 6, 10), mats.quiltedLeather);
    bicep.position.y = -0.16;
    bicep.castShadow = true;
    upperArm.add(bicep);

    const forearm = new THREE.Group();
    forearm.name = `forearm${sName}`;
    forearm.position.set(0, -0.34, 0);
    forearm.rotation.set(isLeft ? -0.34 : -0.44, 0, side * 0.08);
    upperArm.add(forearm);

    // Liquid-cooled gauntlet + exposed copper heatpipe + emerald rail + armored hand in 1 TRIM MESH!
    const armTB = createTrimBuilder(THREE);
    armTB.add(new THREE.CylinderGeometry(0.072, 0.056, 0.32, 10), TRIM_QUAD.OBSIDIAN, [0, -0.16, 0]);
    armTB.add(new THREE.CylinderGeometry(0.013, 0.013, 0.28, 6), TRIM_QUAD.COPPER, [side * 0.064, -0.16, -0.02]);
    armTB.add(new THREE.BoxGeometry(0.018, 0.26, 0.022), TRIM_QUAD.LED, [side * 0.068, -0.16, 0.02]);
    armTB.add(new THREE.BoxGeometry(0.086, 0.10, 0.050), TRIM_QUAD.OBSIDIAN, [0, -0.38, 0]);
    armTB.add(new THREE.OctahedronGeometry(0.025, 0), TRIM_QUAD.LED, [side * -0.02, -0.385, 0.028]);
    armTB.add(new THREE.BoxGeometry(0.078, 0.072, 0.044), TRIM_QUAD.TITANIUM, [0, -0.445, 0.014], [isLeft ? -0.25 : -0.55, 0, 0]);
    forearm.add(armTB.build(mats.trimSheet, `gauntletHand${sName}`, true));

    const hand = new THREE.Group();
    hand.name = `hand${sName}`;
    hand.position.set(0, -0.34, 0);
    forearm.add(hand);

    // Weapon mount: angled proudly OUTWARD away from torso & face so hero shots stay 100% unobstructed!
    const weaponSocket = new THREE.Group();
    weaponSocket.name = `weaponSocket${sName}`;
    weaponSocket.position.set(side * 0.06, -0.08, 0.04);
    weaponSocket.rotation.set(0.32, side * 0.24, side * -0.32);
    hand.add(weaponSocket);

    return { shoulder, upperArm, forearm, hand, weaponSocket };
  }

  const armL = buildArm(1);
  const armR = buildArm(-1);

  // --- PRIMARY & ZERO-ALLOC TWIN 300mm WAFER-HALBERDS ---
  const primaryHalberdObj = createWaferHalberd(THREE, mats);
  const halberd = primaryHalberdObj.group;
  halberd.scale.x = -1; // crescent blade faces outward away from Mercer's right side (-X)!
  armR.weaponSocket.add(halberd);

  const twinHalberdObj = createWaferHalberd(THREE, mats);
  const halberdL = twinHalberdObj.group;
  halberdL.name = 'waferHalberdTwinL';
  halberdL.visible = false;
  armL.weaponSocket.add(halberdL);

  // --- SIX ARTICULATED GPU-FIN RADIATOR WINGS (~4.85m Span, Open Behind-Boss Sightline!) ---
  const wingConfigs = [
    {
      index: 0, side: -1, tier: 'upper',
      mountPos: [-0.22, 0.36, -0.22],
      lengthInner: 0.62, lengthOuter: 1.06,
      chordInner: 0.28, chordOuter: 0.34,
      finCount: 20, fanCount: 1, fanRadius: 0.148,
      baseAngles: { x: 0.06, y: 0.34, z: -0.62 },
      midAngles:  { x: 0.0,  y: 0.14, z: 0.12 },
    },
    {
      index: 1, side: 1, tier: 'upper',
      mountPos: [0.22, 0.36, -0.22],
      lengthInner: 0.62, lengthOuter: 1.06,
      chordInner: 0.28, chordOuter: 0.34,
      finCount: 20, fanCount: 1, fanRadius: 0.148,
      baseAngles: { x: 0.06, y: -0.34, z: 0.62 },
      midAngles:  { x: 0.0,  y: -0.14, z: -0.12 },
    },
    {
      index: 2, side: -1, tier: 'mid',
      mountPos: [-0.26, 0.18, -0.25],
      lengthInner: 0.78, lengthOuter: 1.44,
      chordInner: 0.42, chordOuter: 0.48,
      finCount: 34, fanCount: 2, fanRadius: 0.188,
      baseAngles: { x: 0.04, y: 0.38, z: -0.14 },
      midAngles:  { x: 0.0,  y: 0.16, z: 0.08 },
    },
    {
      index: 3, side: 1, tier: 'mid',
      mountPos: [0.26, 0.18, -0.25],
      lengthInner: 0.78, lengthOuter: 1.44,
      chordInner: 0.42, chordOuter: 0.48,
      finCount: 34, fanCount: 2, fanRadius: 0.188,
      baseAngles: { x: 0.04, y: -0.38, z: 0.14 },
      midAngles:  { x: 0.0,  y: -0.16, z: -0.08 },
    },
    {
      index: 4, side: -1, tier: 'lower',
      mountPos: [-0.20, -0.04, -0.23],
      lengthInner: 0.54, lengthOuter: 0.94,
      chordInner: 0.26, chordOuter: 0.30,
      finCount: 18, fanCount: 1, fanRadius: 0.138,
      baseAngles: { x: -0.05, y: 0.42, z: 0.56 },
      midAngles:  { x: 0.0,   y: 0.12, z: -0.12 },
    },
    {
      index: 5, side: 1, tier: 'lower',
      mountPos: [0.20, -0.04, -0.23],
      lengthInner: 0.54, lengthOuter: 0.94,
      chordInner: 0.26, chordOuter: 0.30,
      finCount: 18, fanCount: 1, fanRadius: 0.138,
      baseAngles: { x: -0.05, y: -0.42, z: -0.56 },
      midAngles:  { x: 0.0,   y: -0.12, z: 0.12 },
    },
  ];

  const wings = [];
  const allFans = [];
  const plumeAnchors = [];
  const allHeatpipes = [];

  for (const cfg of wingConfigs) {
    const w = buildGpuWing(THREE, cfg, mats, allFans, plumeAnchors);
    chest.add(w.root);
    wings.push(w);
    allHeatpipes.push(...w.heatpipes);
  }

  // --- INSTANCED 8 TURBO-FAN ROTORS (1 DRAW CALL FOR ALL 8 SPINNING FANS!) ---
  const fanRotorGeo = createTurboFanRotorGeometry(THREE);
  const fanInstMesh = new THREE.InstancedMesh(fanRotorGeo, mats.trimSheet, allFans.length);
  fanInstMesh.name = 'turboFanRotorsInstanced';
  fanInstMesh.frustumCulled = false;
  group.add(fanInstMesh);

  // --- INSTANCED 6 WING-TIP HOLOGRAPHIC FEATHER CLUSTERS (1 DRAW CALL FOR ALL 6 WINGS!) ---
  const plumeClusterGeo = createWingPlumeClusterGeometry(THREE);
  const plumeInstMesh = new THREE.InstancedMesh(plumeClusterGeo, mats.wingPlume, plumeAnchors.length);
  plumeInstMesh.name = 'wingPlumesInstanced';
  plumeInstMesh.frustumCulled = false;
  group.add(plumeInstMesh);

  // --- 6 ORBITING MATRIX-PRISM SILICON DIE-SHARDS (1 INSTANCED DRAW CALL!) ---
  const shardGeo = new THREE.BoxGeometry(0.115, 0.145, 0.026);
  const orbitShardInst = new THREE.InstancedMesh(shardGeo, mats.siliconWafer, 6);
  orbitShardInst.name = 'orbitMatrixShardsInstanced';
  orbitShardInst.frustumCulled = false;
  root.add(orbitShardInst);

  const orbitShards = [];
  for (let i = 0; i < 6; i++) {
    const sh = new THREE.Object3D();
    sh.name = `orbitShard_${i}`;
    orbitShards.push(sh);
  }

  // Zero-lag instanced matrix synchronizer (runs on updateVisual AND onBeforeRender!)
  const _invGroupMat = new THREE.Matrix4();
  const _relMat = new THREE.Matrix4();
  function syncInstancedParts(refresh = true) {
    if (refresh) group.updateMatrixWorld(true);
    _invGroupMat.copy(group.matrixWorld).invert();

    for (let i = 0; i < allFans.length; i++) {
      _relMat.multiplyMatrices(_invGroupMat, allFans[i].matrixWorld);
      fanInstMesh.setMatrixAt(i, _relMat);
    }
    fanInstMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < plumeAnchors.length; i++) {
      _relMat.multiplyMatrices(_invGroupMat, plumeAnchors[i].matrixWorld);
      plumeInstMesh.setMatrixAt(i, _relMat);
    }
    plumeInstMesh.instanceMatrix.needsUpdate = true;
  }
  fanInstMesh.onBeforeRender = (renderer, scene) => syncInstancedParts(scene.matrixWorldAutoUpdate !== false);

  // --- COMPREHENSIVE SOCKET / ANCHOR MAP ---
  const sockets = {
    root,
    pelvis,
    chest,
    head,
    chestCore,
    dorsalCore,
    haloCenter,
    levitationRing,
    groundCenter,
    handL: armL.hand,
    handR: armR.hand,
    leftHand: armL.hand,
    rightHand: armR.hand,
    weaponSocketL: armL.weaponSocket,
    weaponSocketR: armR.weaponSocket,
    halberdGrip: primaryHalberdObj.sockets.halberdGrip,
    halberdCenter: primaryHalberdObj.sockets.halberdCenter,
    halberdTip: primaryHalberdObj.sockets.halberdTip,
    halberdBase: primaryHalberdObj.sockets.halberdBase,
    halberdLTip: twinHalberdObj.sockets.halberdTip,
    halberdLBase: twinHalberdObj.sockets.halberdBase,
    wingTips: wings.map((w) => w.tipSocket),
    wingSockets: wings.map((w) => w.root),
    exhaustVents: wings.map((w) => w.exhaustVent),
  };
  for (let i = 0; i < wings.length; i++) {
    sockets[`wingTip${i}`] = wings[i].tipSocket;
    sockets[`wingRoot${i}`] = wings[i].root;
    sockets[`exhaust${i}`] = wings[i].exhaustVent;
  }

  // --- REACTIVE STATE & PUBLIC API ---
  const vis = {
    time: 0,
    overheat: 0,
    emissiveBoost: 0,
    coreCharge: 0,
    damageFlash: 0,
    poiseBreak: 0,
    telegraph: 0,
    telegraphColor: new THREE.Color(0x4cff1a),
    fanSpeedMult: 1.0,
    wingSpread: 1.0,
    wingFormation: 'normal',
    wingFormationBlend: 0.0,
    wingUnfurlPairs: [1, 1, 1],
    halberdReveal: 1.0,
    halberdGlow: 1.0,
    halberdGlowColor: new THREE.Color(0x4cff1a),
    twinHalberd: false,
    twinBlend: 0,
    hoverHeight: 0,
    collapseProgress: 0,
    transformProgress: 1.0,
    expression: 'serene',
    lipSync: 0,
    glintTimer: 0,
  };

  const _tmpColA = new THREE.Color();
  const _tmpColB = new THREE.Color();
  const _verdantHex = new THREE.Color(0x4cff1a);
  const _amberHex = new THREE.Color(0xff7718);
  const _copperBaseEm = new THREE.Color(0x481200);
  const _copperHotEm = new THREE.Color(0xff520c);
  const _whiteCol = new THREE.Color(0xffffff);
  const _shardMat4 = new THREE.Matrix4();
  const _shardPos = new THREE.Vector3();
  const _shardQuat = new THREE.Quaternion();
  const _shardEuler = new THREE.Euler();
  const _shardScl = new THREE.Vector3(1, 1, 1);

  // What is drawn follows the values the attacks set: up within a few pictures, down over many. Set directly,
  // the whole figure stepped brighter or darker from one picture to the next.
  const ez = {
    overheat: 0, emissiveBoost: 0, coreCharge: 0, telegraph: 0, halberdGlow: 0, damageFlash: 0, poiseBreak: 0,
    telegraphColor: new THREE.Color(0x4cff1a), halberdGlowColor: new THREE.Color(0x4cff1a), flutter: 0, orbit: 0,
  };
  const EASED = ['overheat', 'emissiveBoost', 'coreCharge', 'telegraph', 'halberdGlow', 'damageFlash', 'poiseBreak'];
  function easeLooks(dt) {
    const up = 1 - Math.exp(-dt * 15);
    const down = 1 - Math.exp(-dt * 7);
    for (const n of EASED) {
      const to = Number(vis[n]) || 0;
      ez[n] += (to - ez[n]) * (to > ez[n] ? up : down);
    }
    ez.telegraphColor.lerp(vis.telegraphColor, up);
    ez.halberdGlowColor.lerp(vis.halberdGlowColor, up);
    // Speeds that change are added up; multiplied by the clock they made wings and shards jump
    ez.flutter = (ez.flutter + dt * (2.6 + ez.overheat * 2.0)) % (Math.PI * 200);
    const TURNS = Math.PI * 200;
    const run = sharedUniforms.uRun.value;
    run.x = (run.x + dt * (2.6 + ez.overheat * 2.0 + ez.coreCharge * 3.0)) % TURNS;
    run.y = (run.y + dt * (4.4 + ez.overheat * 3.5)) % TURNS;
    run.z = (run.z + dt * (6.2 + ez.overheat * 3.0)) % TURNS;
    run.w = (run.w + dt * (7.0 + ez.overheat * 3.0)) % TURNS;
    ez.orbit = (ez.orbit + dt * (0.74 + ez.overheat * 1.3 + ez.coreCharge * 1.8)) % (Math.PI * 2);
  }

  function setOverheat(level) {
    vis.overheat = clamp(Number(level) || 0, 0, 1.5);
  }
  function setEmissiveBoost(mult) {
    vis.emissiveBoost = clamp(Number(mult) || 0, -1.0, 4.0);
  }
  function setCoreCharge(level) {
    vis.coreCharge = clamp(Number(level) || 0, 0, 1.5);
  }
  function setDamageFlash(amount) {
    vis.damageFlash = clamp(Number(amount) || 0, 0, 1.0);
  }
  function setPoiseBreak(isBroken) {
    vis.poiseBreak = isBroken ? 1.0 : 0.0;
  }
  function triggerGlassesGlint(intensity = 1.0, hexColor = 0xd8ffea) {
    vis.glintTimer = clamp(Number(intensity) || 1.0, 0.2, 1.5);
    mats.glassesGlint.color.set(hexColor);
  }
  function setTelegraph(intensity, colorHex) {
    const val = clamp(Number(intensity) || 0, 0, 1.5);
    if (val > 0.35 && vis.telegraph <= 0.35) {
      triggerGlassesGlint(0.95, colorHex || 0x4cff1a);
    }
    vis.telegraph = val;
    if (colorHex !== undefined && colorHex !== null) {
      vis.telegraphColor.set(colorHex);
    } else {
      vis.telegraphColor.copy(_verdantHex);
    }
  }
  function setFanSpeed(mult) {
    vis.fanSpeedMult = clamp(Number(mult) ?? 1.0, 0, 8.0);
  }
  function setFanRPM(rpmOrMult) {
    const v = Number(rpmOrMult);
    if (!Number.isFinite(v)) return;
    vis.fanSpeedMult = v > 15 ? clamp(v / 1200, 0, 8.0) : clamp(v, 0, 8.0);
  }
  function setWingSpread(amount) {
    vis.wingSpread = clamp(Number(amount) ?? 1.0, 0, 1.6);
  }
  function setWingFormation(mode = 'normal', blend = 1.0) {
    vis.wingFormation = mode || 'normal';
    vis.wingFormationBlend = clamp(Number(blend) ?? 1.0, 0, 1.0);
  }
  function setWingUnfurl(val) {
    if (Array.isArray(val)) {
      vis.wingUnfurlPairs[0] = clamp(val[0] ?? 1, 0, 1);
      vis.wingUnfurlPairs[1] = clamp(val[1] ?? val[0] ?? 1, 0, 1);
      vis.wingUnfurlPairs[2] = clamp(val[2] ?? val[0] ?? 1, 0, 1);
    } else {
      const s = clamp(Number(val) ?? 1, 0, 1);
      vis.wingUnfurlPairs[0] = s;
      vis.wingUnfurlPairs[1] = s;
      vis.wingUnfurlPairs[2] = s;
    }
  }
  function setHalberdReveal(t) {
    vis.halberdReveal = clamp(Number(t) ?? 1, 0, 1);
    const s = smoothstep(0.02, 0.98, vis.halberdReveal);
    halberd.visible = s > 0.01;
    halberd.scale.set(-lerp(0.15, 1.0, s), lerp(0.05, 1.0, s), lerp(0.15, 1.0, s));
  }
  function setHalberdGlow(intensity, colorHex) {
    vis.halberdGlow = clamp(Number(intensity) ?? 1, 0, 3.5);
    if (colorHex !== undefined && colorHex !== null) {
      vis.halberdGlowColor.set(colorHex);
    } else {
      vis.halberdGlowColor.copy(_verdantHex);
    }
  }
  function setTwinHalberd(enabled, blend = 1.0) {
    vis.twinHalberd = Boolean(enabled);
    vis.twinBlend = clamp(Number(blend) ?? (enabled ? 1 : 0), 0, 1);
    const active = vis.twinHalberd && vis.twinBlend > 0.02;
    halberdL.visible = active;
    if (active) {
      const s = smoothstep(0, 1, vis.twinBlend);
      halberdL.scale.set(lerp(0.2, 1.0, s), lerp(0.1, 1.0, s), lerp(0.2, 1.0, s));
    }
  }
  function setHoverHeight(metersOffset) {
    vis.hoverHeight = clamp(Number(metersOffset) || 0, -1.5, 4.0);
  }
  function setExpression(name = 'serene') {
    vis.expression = name;
    if (name === 'snarl' || name === 'shout') {
      leftBrow.rotation.z = 0.26;
      rightBrow.rotation.z = -0.26;
      leftBrow.position.y = 0.156;
      rightBrow.position.y = 0.156;
    } else if (name === 'smirk') {
      leftBrow.rotation.z = 0.20;
      rightBrow.rotation.z = -0.05;
      leftBrow.position.y = 0.167;
      rightBrow.position.y = 0.162;
    } else if (name === 'shock') {
      leftBrow.rotation.z = -0.16;
      rightBrow.rotation.z = 0.16;
      leftBrow.position.y = 0.172;
      rightBrow.position.y = 0.172;
    } else {
      leftBrow.rotation.z = 0.10;
      rightBrow.rotation.z = -0.10;
      leftBrow.position.y = 0.162;
      rightBrow.position.y = 0.162;
    }
  }
  function setLipSync(open01) {
    vis.lipSync = clamp(Number(open01) || 0, 0, 1);
    jaw.rotation.x = vis.lipSync * 0.32;
  }

  function applyWingPose(time) {
    for (let i = 0; i < wings.length; i++) {
      const w = wings[i];
      const pairIdx = i >> 1;
      const unfurl = vis.wingUnfurlPairs[pairIdx];
      const cocoon = getWingFormationAngles('cocoon', w);
      const normal = getWingFormationAngles('normal', w);
      const targetForm = getWingFormationAngles(vis.wingFormation, w);

      const fBlend = vis.wingFormationBlend;
      const openRx = lerp(normal.rx, targetForm.rx, fBlend);
      const openRy = lerp(normal.ry, targetForm.ry, fBlend);
      const openRz = lerp(normal.rz, targetForm.rz, fBlend);
      const openMidY = lerp(normal.midY, targetForm.midY, fBlend);
      const openMidZ = lerp(normal.midZ, targetForm.midZ, fBlend);

      const spreadDelta = (vis.wingSpread - 1.0) * 0.34;
      const spreadRy = openRy - w.side * spreadDelta;

      const flutter = Math.sin(ez.flutter + pairIdx * 0.85) * 0.045 * unfurl;
      w.root.rotation.x = lerp(cocoon.rx, openRx, unfurl);
      w.root.rotation.y = lerp(cocoon.ry, spreadRy, unfurl) + w.side * flutter;
      w.root.rotation.z = lerp(cocoon.rz, openRz, unfurl) + w.side * flutter * 0.6;
      w.mid.rotation.y = lerp(cocoon.midY, openMidY, unfurl) + w.side * flutter * 0.8;
      w.mid.rotation.z = lerp(cocoon.midZ, openMidZ, unfurl);

      // Scale wing plume cleanly with wing unfurl (0 when folded, full when unfurled!)
      const pVis = smoothstep(0.45, 0.92, unfurl) * (1.0 - vis.collapseProgress);
      const pS = w.plumeBaseScale * Math.max(0.0001, pVis);
      w.plume.scale.set(w.side * pS, pS, pS);
    }
  }

  function setTransformProgress(t) {
    const p = clamp(Number(t) ?? 1, 0, 1);
    vis.transformProgress = p;
    vis.collapseProgress = 0;

    const coreIgnite = smoothstep(0.0, 0.22, p);
    const pairUpper = smoothstep(0.20, 0.40, p);
    const pairMid = smoothstep(0.32, 0.54, p);
    const pairLower = smoothstep(0.45, 0.66, p);
    const haloIgnite = smoothstep(0.64, 0.82, p);
    const halberdForge = smoothstep(0.66, 0.86, p);
    const finaleSurge = smoothstep(0.84, 1.0, p);

    vis.wingUnfurlPairs[0] = pairUpper;
    vis.wingUnfurlPairs[1] = pairMid;
    vis.wingUnfurlPairs[2] = pairLower;

    vis.hoverHeight = lerp(-0.62, 0.0, smoothstep(0.05, 0.78, p));
    vis.coreCharge = lerp(0.1, 1.25, coreIgnite) * (1.0 - finaleSurge * 0.55) + finaleSurge * 0.35;
    vis.emissiveBoost = lerp(0.0, 1.35, smoothstep(0.1, 0.85, p)) * (1.0 - finaleSurge * 0.45);
    vis.fanSpeedMult = lerp(0.05, 2.4, smoothstep(0.22, 0.8, p)) * (1.0 - finaleSurge * 0.35);

    setHalberdReveal(halberdForge);

    haloRing.visible = haloIgnite > 0.01;
    haloRing.scale.setScalar(Math.max(0.001, haloIgnite));

    const levScale = smoothstep(0.12, 0.48, p);
    levitationRing.visible = levScale > 0.02;
    levitationRing.scale.setScalar(Math.max(0.001, levScale));

    orbitShardInst.visible = p > 0.72;
    mats.groundSigil.uniforms.uAlphaScale.value = smoothstep(0.05, 0.35, p);

    applyWingPose(vis.time);
    root.position.y = vis.hoverHeight;
    syncInstancedParts();
  }

  function setCollapseProgress(t) {
    const c = clamp(Number(t) || 0, 0, 1);
    vis.collapseProgress = c;
    const ease = smoothstep(0, 1, c);

    vis.hoverHeight = lerp(0, -0.88, ease);
    vis.fanSpeedMult = lerp(1.0, 0.0, smoothstep(0, 0.55, c));
    vis.poiseBreak = smoothstep(0.0, 0.4, c);
    vis.emissiveBoost = lerp(0.0, -0.85, ease);
    vis.coreCharge = 0;

    spine.rotation.x = lerp(0, 0.52, ease);
    head.rotation.x = lerp(0, 0.44, ease);
    armL.upperArm.rotation.x = lerp(-0.14, 0.35, ease);
    armR.upperArm.rotation.x = lerp(-0.22, 0.45, ease);

    const fadeOut = 1.0 - smoothstep(0.15, 0.75, c);
    haloRing.scale.setScalar(Math.max(0.001, fadeOut));
    haloRing.visible = fadeOut > 0.02;
    levitationRing.scale.setScalar(Math.max(0.001, fadeOut));
    levitationRing.visible = fadeOut > 0.02;
    orbitShardInst.visible = fadeOut > 0.05;
    mats.groundSigil.uniforms.uAlphaScale.value = fadeOut;
    sharedUniforms.uPlumeOpacity.value = 0.78 * fadeOut;

    for (const w of wings) {
      w.root.rotation.x = lerp(w.baseAngles.x, 0.38, ease);
      w.root.rotation.y = lerp(w.baseAngles.y, w.side * -0.58, ease);
      w.root.rotation.z = lerp(w.baseAngles.z, w.side * -0.78, ease);
      w.mid.rotation.z = lerp(w.midAngles.z, w.side * -0.45, ease);
    }

    root.position.y = vis.hoverHeight;
    syncInstancedParts();
  }

  function getSocketWorldPos(name, outVec3) {
    const out = outVec3 || new THREE.Vector3();
    const target = sockets[name];
    if (!target) {
      group.getWorldPosition(out);
      return out;
    }
    target.getWorldPosition(out);
    return out;
  }

  function updateVisual(dt = 0.016, state = null) {
    const safeDt = clamp(Number(dt) || 0, 0, 0.1);
    const timeScale = state && typeof state.timeScale === 'number' ? state.timeScale : 1.0;
    vis.time += safeDt * timeScale;

    if (state) {
      if (state.overheat !== undefined) setOverheat(state.overheat);
      else if (state.overclock !== undefined) setOverheat(state.overclock);
      else if (state.heat !== undefined) setOverheat(state.heat);

      if (state.emissiveBoost !== undefined) setEmissiveBoost(state.emissiveBoost);
      if (state.coreCharge !== undefined) setCoreCharge(state.coreCharge);
      if (state.damageFlash !== undefined) setDamageFlash(state.damageFlash);
      else if (state.hitFlash !== undefined) setDamageFlash(state.hitFlash);

      if (state.poiseBreak !== undefined) setPoiseBreak(state.poiseBreak);
      if (state.fanSpeed !== undefined) setFanSpeed(state.fanSpeed);
      else if (state.fanSpinSpeed !== undefined) setFanSpeed(state.fanSpinSpeed);
      else if (state.fanRPM !== undefined) setFanRPM(state.fanRPM);

      if (state.wingSpread !== undefined) setWingSpread(state.wingSpread);
      else if (state.wingFlare !== undefined) setWingSpread(1.0 + state.wingFlare * 0.5);

      if (state.wingFormation !== undefined) {
        setWingFormation(state.wingFormation, state.wingFormationBlend ?? 1.0);
      }
      if (state.wingUnfurl !== undefined) setWingUnfurl(state.wingUnfurl);
      if (state.halberdGlow !== undefined) setHalberdGlow(state.halberdGlow, state.halberdGlowColor);
      if (state.halberdReveal !== undefined) setHalberdReveal(state.halberdReveal);
      if (state.twinHalberd !== undefined) setTwinHalberd(state.twinHalberd, state.twinBlend ?? 1.0);
      if (state.hoverHeight !== undefined) setHoverHeight(state.hoverHeight);
      if (state.telegraph !== undefined) setTelegraph(state.telegraph, state.telegraphColor);
      else if (state.attackTelegraph !== undefined) setTelegraph(state.attackTelegraph, state.telegraphColor);
      if (state.expression !== undefined) setExpression(state.expression);
      if (state.lipSync !== undefined) setLipSync(state.lipSync);
      if (state.glassesGlint) triggerGlassesGlint(1.0, state.glintColor || 0x4cff1a);
      if (state.transformProgress !== undefined) setTransformProgress(state.transformProgress);
      if (state.collapseProgress !== undefined) setCollapseProgress(state.collapseProgress);
    }

    if (!state || (state.damageFlash === undefined && state.hitFlash === undefined)) {
      vis.damageFlash = Math.max(0, vis.damageFlash - safeDt * 4.5);
    }

    // Update glasses anime glint
    if (vis.glintTimer > 0) {
      vis.glintTimer = Math.max(0, vis.glintTimer - safeDt * 2.6);
      glassesGlintMesh.visible = vis.glintTimer > 0.02;
      mats.glassesGlint.opacity = Math.sin(clamp(vis.glintTimer, 0, 1) * Math.PI) * 0.92;
    } else if (glassesGlintMesh.visible) {
      glassesGlintMesh.visible = false;
    }

    // Shared GLSL uniforms
    easeLooks(safeDt);
    sharedUniforms.uTime.value = vis.time;
    sharedUniforms.uOverheat.value = ez.overheat;
    sharedUniforms.uEmissiveBoost.value = ez.emissiveBoost;
    sharedUniforms.uCoreCharge.value = ez.coreCharge;
    sharedUniforms.uDamageFlash.value = ez.damageFlash;
    sharedUniforms.uPoiseBreak.value = ez.poiseBreak;
    sharedUniforms.uTelegraph.value = ez.telegraph;
    sharedUniforms.uTelegraphColor.value.copy(ez.telegraphColor);
    sharedUniforms.uHitTint.value = ez.damageFlash;

    // 1. Spin all 8 turbo-fan rotor anchors
    const fanSpinRate = (12.0 + ez.overheat * 19.0 + ez.coreCharge * 15.0) * vis.fanSpeedMult * (1.0 - ez.poiseBreak * 0.82);
    for (let i = 0; i < allFans.length; i++) {
      allFans[i].rotation.z += safeDt * fanSpinRate * (i % 2 === 0 ? 1 : -1);
    }

    // 2. Rotate 300mm Wafer Halo & Magnetic Levitation Ring
    const haloSpeed = (0.48 + ez.overheat * 0.9 + ez.coreCharge * 1.4) * (1.0 - ez.poiseBreak * 0.75);
    haloOuter.rotation.z += safeDt * haloSpeed;
    levOuter.rotation.y += safeDt * (1.25 + ez.overheat * 1.8);
    levitationRing.position.y = 0.76 + Math.sin(vis.time * 2.8) * 0.04;

    // 3. Orbiting Matrix-Prism Silicon Die-Shards (Instanced!)
    if (orbitShardInst.visible) {
      const orbitR = 1.24 + ez.coreCharge * 0.42 + ez.overheat * 0.16;
      const sScale = smoothstep(0.72, 0.96, vis.transformProgress);
      _shardScl.setScalar(Math.max(0.001, sScale));
      for (let i = 0; i < 6; i++) {
        const a = ez.orbit + (i * Math.PI * 2) / 6;
        _shardPos.set(Math.cos(a) * orbitR, 2.12 + Math.sin(a * 2.0 + i) * 0.24, Math.sin(a) * orbitR * 0.62 - 0.18);
        _shardEuler.set(Math.sin(vis.time * 2.0 + i) * 0.4, -a + vis.time * 1.5, 0);
        _shardQuat.setFromEuler(_shardEuler);
        _shardMat4.compose(_shardPos, _shardQuat, _shardScl);
        orbitShardInst.setMatrixAt(i, _shardMat4);
        orbitShards[i].position.copy(_shardPos);
      }
      orbitShardInst.instanceMatrix.needsUpdate = true;
    }

    // 4. Coat-mantle subtle hover billow
    coatMantle.rotation.x = Math.sin(vis.time * 3.1) * 0.065;

    // 5. Hover elevation bob & wing kinematics
    if (vis.collapseProgress < 0.01) {
      root.position.y = vis.hoverHeight + Math.sin(vis.time * 2.15) * 0.065;
      if (!state || !state.externalWingPose) {
        applyWingPose(vis.time);
      }
    }

    // 6. Reactive Trim-Sheet Copper & LED Emissive Uniforms + Halberd/Leather Flash
    const poiseFlicker = lerp(1.0, 0.45 + 0.1 * Math.sin(vis.time * 5.0), clamp(ez.poiseBreak, 0, 1));

    // Naked copper busbars glow molten orange-gold at high overheat
    _tmpColA.copy(_copperBaseEm).lerp(_copperHotEm, clamp(ez.overheat, 0, 1));
    const copperBoost = (0.35 + ez.overheat * 2.3 + ez.coreCharge * 0.9) * poiseFlicker;
    sharedUniforms.uCopperEmissive.value.copy(_tmpColA).multiplyScalar(copperBoost);

    // High-voltage Verdant Emerald LEDs (#4CFF1A)
    _tmpColA.copy(_verdantHex).lerp(_amberHex, clamp(ez.poiseBreak * 0.85 + ez.overheat * 0.32, 0, 1));
    if (ez.telegraph > 0.01) {
      _tmpColA.lerp(ez.telegraphColor, clamp(ez.telegraph * 0.78, 0, 1));
    }
    if (ez.damageFlash > 0.01) {
      _tmpColA.lerp(_whiteCol, ez.damageFlash * 0.75);
    }
    const ledBoost = Math.max(0.12, (2.1 + ez.emissiveBoost * 1.35 + ez.coreCharge * 1.2 + ez.telegraph * 1.5) * poiseFlicker);
    sharedUniforms.uLedEmissive.value.copy(_tmpColA).multiplyScalar(ledBoost);

    // Glasses HUD visor & glowing eyes
    mats.glassesLens.emissive.copy(_tmpColA);
    mats.glassesLens.emissiveIntensity = (0.62 + ez.overheat * 1.15 + ez.telegraph * 1.7 + ez.coreCharge * 1.0) * poiseFlicker;
    mats.eyeMat.emissive.copy(_tmpColA);
    mats.eyeMat.emissiveIntensity = (1.35 + ez.coreCharge * 1.1 + ez.telegraph * 1.3) * poiseFlicker;

    // Wafer-Halberd plasma edge flare
    _tmpColB.copy(ez.halberdGlowColor);
    if (ez.telegraph > 0.01) {
      _tmpColB.lerp(ez.telegraphColor, clamp(ez.telegraph * 0.72, 0, 1));
    }
    mats.halberdEdge.emissive.copy(_tmpColB);
    mats.halberdEdge.emissiveIntensity = Math.max(0.15, (1.85 + ez.halberdGlow * 1.1 + ez.emissiveBoost * 0.85 + ez.telegraph * 2.0) * poiseFlicker);
    mats.siliconWafer.emissiveIntensity = (0.65 + ez.overheat * 0.75 + ez.halberdGlow * 0.38) * poiseFlicker;

    if (ez.damageFlash > 0.005) {
      mats.quiltedLeather.emissive.setRGB(ez.damageFlash * 0.62, ez.damageFlash * 0.68, ez.damageFlash * 0.64);
    } else {
      mats.quiltedLeather.emissive.setRGB(0, 0, 0);
    }

    syncInstancedParts();
  }

  function dispose() {
    group.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') {
        obj.geometry.dispose();
      }
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m && typeof m.dispose === 'function' && m.dispose());
        } else if (typeof obj.material.dispose === 'function') {
          obj.material.dispose();
        }
      }
    });
  }

  // --- UNIFIED JOINTS (@23) & PARTS (@19) CONTRACTS ---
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
    leftBrow,
    rightBrow,
    glasses,
    haloRing,
    crown: haloRing,
    levitationRing,
    shoulderL: armL.shoulder,
    upperArmL: armL.upperArm,
    forearmL: armL.forearm,
    handL: armL.hand,
    leftHand: armL.hand,
    weaponSocketL: armL.weaponSocket,
    weaponMountL: armL.weaponSocket,
    shoulderR: armR.shoulder,
    upperArmR: armR.upperArm,
    forearmR: armR.forearm,
    handR: armR.hand,
    rightHand: armR.hand,
    weaponSocketR: armR.weaponSocket,
    weaponMountR: armR.weaponSocket,
    thighL: legL.thigh,
    shinL: legL.shin,
    footL: legL.foot,
    thighR: legR.thigh,
    shinR: legR.shin,
    footR: legR.foot,
    wings,
    heatpipes: allHeatpipes,
    halberd,
    waferHalberd: halberd,
    halberdL,
    chestCore,
    dorsalCore,
    orbitShards,
  };

  const parts = {
    root,
    pelvis,
    torso: spine,
    chest,
    neck,
    head,
    jaw,
    glasses,
    crown: haloRing,
    haloRing,
    levitationRing,
    wings,
    fans: allFans,
    heatpipes: allHeatpipes,
    halberd,
    waferHalberd: halberd,
    halberdL,
    halberdTip: primaryHalberdObj.sockets.halberdTip,
    halberdBase: primaryHalberdObj.sockets.halberdBase,
    armL: armL.upperArm,
    forearmL: armL.forearm,
    handL: armL.hand,
    armR: armR.upperArm,
    forearmR: armR.forearm,
    handR: armR.hand,
    legL: legL.thigh,
    shinL: legL.shin,
    legR: legR.thigh,
    shinR: legR.shin,
    chestCore,
    dorsalCore,
    orbitShards,
  };

  updateVisual(0.016);

  return {
    group,
    parts,
    joints,
    sockets,
    anchors: sockets,
    materials: mats,
    updateVisual,
    update: updateVisual,
    setTransformProgress,
    setCollapseProgress,
    setWingUnfurl,
    setWingSpread,
    setWingFormation,
    setFanSpeed,
    setFanRPM,
    setHalberdReveal,
    setHalberdGlow,
    setTwinHalberd,
    setHoverHeight,
    setOverheat,
    setOverclock: setOverheat,
    setCoreCharge,
    setEmissiveBoost,
    setDamageFlash,
    setHitFlash: setDamageFlash,
    setPoiseBreak,
    setTelegraph,
    triggerGlassesGlint,
    setExpression,
    setLipSync,
    getSocketWorldPos,
    dispose,
  };
}

export default createBossP2Model;
