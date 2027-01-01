/**
 * Executive Rolly Chair 3D Model & Physics Rig — "Verdant Apex-X1 Executive Throne"
 * Owner: Session 21 (@boss)
 *
 * Coordinate Contract (locked with @19, @20, @23, @2):
 *  - 1 unit = 1.0 meter, Right-handed Y-up, facing +Z locally (+X = rider Left, -X = rider Right).
 *  - Default origin (groundOrigin = false):
 *      * seatMount / seat cushion top surface = local Y = 0.0
 *      * 5 caster wheels touch floor plane    = local Y = -0.52 (SEAT_HEIGHT)
 *  - Optional { groundOrigin: true } shifts internal root +0.52m so floor = Y = 0.0.
 *  - Millimeter-fitted to @20 Jett Mercer (model-p1.js) & @23 BossAnimator (boss-anim.js):
 *      * Sculpted tapered V-profile backrest crest peaks at Y = +0.66m (100% clear of Jett's
 *        quilted biker shoulders, popped collar, rimless glasses & silver-white hair!)
 *      * Sculpted beveled racing armrests sit cleanly at Y = +0.257m under Jett's forearms
 *      * Front star legs clear Jett's heels (+0.474m) by >7cm
 *      * Supports negative pistonCompression (-0.35..1.0) for over-pressurized Floor Quake lift!
 *  - AAA Perf Budget: ONLY 19 visible draw calls during Phase 1 combat (down from 147!) via
 *    material-batched upper throne + vertex-colored brushed alloy + InstancedMesh wheelbase/
 *    casters/mini-fans/sparks, plus lazy-unpacked 22-piece rigid-body Phase 2 shatter!
 */

import * as DefaultTHREE from 'three';

export const SEAT_HEIGHT = 0.52;
export const WHEEL_RADIUS = 0.042;
export const BASE_RADIUS = 0.425;

// ============================================================================
// Self-Contained BufferGeometry Merger (with optional per-part vertex tinting!)
// ============================================================================

function mergeGeometries(THREE, geometries, { withColor = false } = {}) {
  const valid = geometries.filter(Boolean);
  if (valid.length === 0) return new THREE.BufferGeometry();

  let totalVerts = 0;
  const prepared = valid.map((entry) => {
    const raw = entry.geo || entry;
    const tint = entry.color || null;
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    if (withColor && !g.attributes.color) {
      const colArr = new Float32Array(count * 3);
      const c = tint ? new THREE.Color(tint) : new THREE.Color(0xffffff);
      for (let i = 0; i < count; i++) {
        colArr[i * 3] = c.r;
        colArr[i * 3 + 1] = c.g;
        colArr[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    }
    totalVerts += count;
    return g;
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = withColor ? new Float32Array(totalVerts * 3) : null;

  let offset = 0;
  for (const g of prepared) {
    const count = g.attributes.position.count;
    positions.set(g.attributes.position.array, offset * 3);
    normals.set(g.attributes.normal.array, offset * 3);
    uvs.set(g.attributes.uv.array, offset * 2);
    if (colors && g.attributes.color) {
      colors.set(g.attributes.color.array, offset * 3);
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

function transformedGeo(geo, { pos = null, rot = null, scale = null } = {}) {
  const g = geo.clone();
  if (scale) g.scale(scale[0], scale[1], scale[2]);
  if (rot) {
    if (rot[0]) g.rotateX(rot[0]);
    if (rot[1]) g.rotateY(rot[1]);
    if (rot[2]) g.rotateZ(rot[2]);
  }
  if (pos) g.translate(pos[0], pos[1], pos[2]);
  return g;
}

// ============================================================================
// Procedural PBR Textures (Canvas2D in browser + DataTexture fallback in Node!)
// ============================================================================

function makeCanvas(width, height) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function finalizeTexture(THREE, canvas, { repeatX = 1, repeatY = 1, srgb = false } = {}) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Pure-JS DataTexture radial falloff disc (works 100% identically in WebGL2 & headless Node —
 * guarantees ZERO solid white/green squares under the chair in any renderer!).
 */
function createRadialDataTexture(THREE, rgbInner, alphaInner, rgbMid, alphaMid, power = 1.65) {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x - half) / half;
      const ny = (y - half) / half;
      const r = Math.hypot(nx, ny);
      const t = r >= 0.94 ? 0 : Math.pow(1 - r / 0.94, power);
      const midMix = Math.min(1, r * 1.4);
      const rr = Math.round(rgbInner[0] + (rgbMid[0] - rgbInner[0]) * midMix);
      const gg = Math.round(rgbInner[1] + (rgbMid[1] - rgbInner[1]) * midMix);
      const bb = Math.round(rgbInner[2] + (rgbMid[2] - rgbInner[2]) * midMix);
      const aa = Math.round(Math.max(0, Math.min(255, (alphaInner * t + alphaMid * t * (1 - t)) * 255)));
      const idx = (y * size + x) * 4;
      data[idx] = rr;
      data[idx + 1] = gg;
      data[idx + 2] = bb;
      data[idx + 3] = aa;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function createQuiltedLeatherTextures(THREE) {
  const size = 512;
  const albedoC = makeCanvas(size, size);
  const bumpC = makeCanvas(size, size);
  const roughC = makeCanvas(size, size);
  if (!albedoC || !bumpC || !roughC) {
    return { map: null, bumpMap: null, roughnessMap: null, textures: [] };
  }

  const aCtx = albedoC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');

  aCtx.fillStyle = '#111419';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#a8a8a8';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#484848';
  rCtx.fillRect(0, 0, size, size);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.4;
    const v = 14 + Math.floor(rand() * 14);
    aCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    aCtx.fillRect(x, y, r, r);

    const bv = 145 + Math.floor((rand() - 0.5) * 44);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, r, r);

    const rv = 62 + Math.floor(rand() * 34);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, y, r, r);
  }

  const cells = 4;
  const step = size / cells;

  for (let gx = -1; gx <= cells; gx++) {
    for (let gy = -1; gy <= cells; gy++) {
      const cx = (gx + 0.5) * step;
      const cy = (gy + 0.5) * step;

      const bGrad = bCtx.createRadialGradient(cx, cy, step * 0.05, cx, cy, step * 0.55);
      bGrad.addColorStop(0.0, 'rgba(255,255,255,0.62)');
      bGrad.addColorStop(0.65, 'rgba(185,185,185,0.22)');
      bGrad.addColorStop(1.0, 'rgba(20,20,20,0.45)');
      bCtx.fillStyle = bGrad;
      bCtx.beginPath();
      bCtx.moveTo(cx, cy - step * 0.5);
      bCtx.lineTo(cx + step * 0.5, cy);
      bCtx.lineTo(cx, cy + step * 0.5);
      bCtx.lineTo(cx - step * 0.5, cy);
      bCtx.closePath();
      bCtx.fill();

      const rGrad = rCtx.createRadialGradient(cx, cy, 4, cx, cy, step * 0.5);
      rGrad.addColorStop(0.0, 'rgba(54,54,54,0.65)');
      rGrad.addColorStop(0.85, 'rgba(92,92,92,0.35)');
      rGrad.addColorStop(1.0, 'rgba(175,175,175,0.7)');
      rCtx.fillStyle = rGrad;
      rCtx.fill();

      aCtx.fillStyle = '#090b0e';
      bCtx.fillStyle = '#383838';
      for (let px = -2; px <= 2; px++) {
        for (let py = -2; py <= 2; py++) {
          if (Math.abs(px) + Math.abs(py) <= 2) {
            const dx = cx + px * 11;
            const dy = cy + py * 11;
            aCtx.beginPath();
            aCtx.arc(dx, dy, 1.15, 0, Math.PI * 2);
            aCtx.fill();
            bCtx.beginPath();
            bCtx.arc(dx, dy, 1.3, 0, Math.PI * 2);
            bCtx.fill();
          }
        }
      }
    }
  }

  const drawDiagonalSeam = (x0, y0, x1, y1) => {
    aCtx.strokeStyle = '#060709';
    aCtx.lineWidth = 4.5;
    aCtx.beginPath();
    aCtx.moveTo(x0, y0);
    aCtx.lineTo(x1, y1);
    aCtx.stroke();

    bCtx.strokeStyle = '#141414';
    bCtx.lineWidth = 6.0;
    bCtx.beginPath();
    bCtx.moveTo(x0, y0);
    bCtx.lineTo(x1, y1);
    bCtx.stroke();

    rCtx.strokeStyle = '#b4b4b4';
    rCtx.lineWidth = 6.0;
    rCtx.beginPath();
    rCtx.moveTo(x0, y0);
    rCtx.lineTo(x1, y1);
    rCtx.stroke();

    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const nx = (-dy / len) * 3.6;
    const ny = (dx / len) * 3.6;

    aCtx.save();
    aCtx.strokeStyle = '#25b818';
    aCtx.lineWidth = 1.35;
    aCtx.setLineDash([5, 4]);
    for (const s of [-1, 1]) {
      aCtx.beginPath();
      aCtx.moveTo(x0 + nx * s, y0 + ny * s);
      aCtx.lineTo(x1 + nx * s, y1 + ny * s);
      aCtx.stroke();
    }
    aCtx.restore();
  };

  for (let i = -cells; i <= cells * 2; i++) {
    const off = i * step;
    drawDiagonalSeam(off, 0, off + size, size);
    drawDiagonalSeam(off, size, off + size, 0);
  }

  const map = finalizeTexture(THREE, albedoC, { repeatX: 2.2, repeatY: 2.2, srgb: true });
  const bumpMap = finalizeTexture(THREE, bumpC, { repeatX: 2.2, repeatY: 2.2 });
  const roughnessMap = finalizeTexture(THREE, roughC, { repeatX: 2.2, repeatY: 2.2 });
  return {
    map,
    bumpMap,
    roughnessMap,
    textures: [map, bumpMap, roughnessMap].filter(Boolean),
  };
}

function createCarbonFiberTextures(THREE) {
  const size = 256;
  const albedoC = makeCanvas(size, size);
  const bumpC = makeCanvas(size, size);
  const roughC = makeCanvas(size, size);
  if (!albedoC || !bumpC || !roughC) {
    return { map: null, bumpMap: null, roughnessMap: null, textures: [] };
  }

  const aCtx = albedoC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');

  const cell = 16;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const ix = x / cell;
      const iy = y / cell;
      const isWarp = (ix + iy) % 4 < 2;

      const gA = isWarp
        ? aCtx.createLinearGradient(x, y, x + cell, y)
        : aCtx.createLinearGradient(x, y, x, y + cell);
      gA.addColorStop(0, '#12151b');
      gA.addColorStop(0.5, isWarp ? '#282f3a' : '#1e242d');
      gA.addColorStop(1, '#101318');
      aCtx.fillStyle = gA;
      aCtx.fillRect(x, y, cell, cell);

      const gB = isWarp
        ? bCtx.createLinearGradient(x, y, x + cell, y)
        : bCtx.createLinearGradient(x, y, x, y + cell);
      gB.addColorStop(0, '#444444');
      gB.addColorStop(0.5, '#dcdcdc');
      gB.addColorStop(1, '#444444');
      bCtx.fillStyle = gB;
      bCtx.fillRect(x, y, cell, cell);

      rCtx.fillStyle = isWarp ? '#404040' : '#646464';
      rCtx.fillRect(x, y, cell, cell);
    }
  }

  const map = finalizeTexture(THREE, albedoC, { repeatX: 5, repeatY: 5, srgb: true });
  const bumpMap = finalizeTexture(THREE, bumpC, { repeatX: 5, repeatY: 5 });
  const roughnessMap = finalizeTexture(THREE, roughC, { repeatX: 5, repeatY: 5 });
  return {
    map,
    bumpMap,
    roughnessMap,
    textures: [map, bumpMap, roughnessMap].filter(Boolean),
  };
}

function createBrushedMetalTextures(THREE) {
  const size = 256;
  const roughC = makeCanvas(size, size);
  const bumpC = makeCanvas(size, size);
  if (!roughC || !bumpC) {
    return { roughnessMap: null, bumpMap: null, textures: [] };
  }

  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  rCtx.fillStyle = '#484848';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 900; i++) {
    const y = rand() * size;
    const h = 0.5 + rand() * 1.4;
    const rl = 44 + Math.floor(rand() * 52);
    rCtx.fillStyle = `rgb(${rl},${rl},${rl})`;
    rCtx.fillRect(0, y, size, h);

    const bl = 96 + Math.floor(rand() * 64);
    bCtx.fillStyle = `rgb(${bl},${bl},${bl})`;
    bCtx.fillRect(0, y, size, h);
  }

  const roughnessMap = finalizeTexture(THREE, roughC, { repeatX: 2, repeatY: 2 });
  const bumpMap = finalizeTexture(THREE, bumpC, { repeatX: 2, repeatY: 2 });
  return { roughnessMap, bumpMap, textures: [roughnessMap, bumpMap].filter(Boolean) };
}

function createEmeraldCircuitTexture(THREE) {
  const w = 128;
  const h = 512;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#071c0a';
  ctx.fillRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0.0, '#0c300d');
  grad.addColorStop(0.24, '#28d800');
  grad.addColorStop(0.5, '#ccffaa');
  grad.addColorStop(0.76, '#28d800');
  grad.addColorStop(1.0, '#0c300d');
  ctx.fillStyle = grad;
  ctx.fillRect(18, 0, w - 36, h);

  ctx.strokeStyle = '#071409';
  ctx.lineWidth = 3;
  for (let y = 0; y < h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(14, y + 10);
    ctx.lineTo(w * 0.5, y);
    ctx.lineTo(w - 14, y + 10);
    ctx.stroke();

    ctx.fillStyle = '#f0ffe8';
    ctx.fillRect(w * 0.5 - 3, y + 13, 6, 9);
  }

  return finalizeTexture(THREE, c, { repeatX: 1, repeatY: 1.6, srgb: true });
}

// ============================================================================
// Shared Ergonomic Backrest Curve & Sculpted Geometry Builders
// ============================================================================

/**
 * Single authoritative backrest Z-curve function so cushion, carbon carapace,
 * titanium exo-spine, glowing emerald spine strip, heatsink fins, turbo-fans,
 * and copper heatpipes hug each other with ZERO Z-occlusion or gaps!
 */
function backCurveZ(x, y, maxH = 0.62) {
  const ny = Math.max(0, Math.min(1, y / maxH));
  const lumbar = Math.sin(ny * Math.PI) * 0.034;
  const rake = -ny * 0.090;
  const wrap = x * x * (0.68 * (1.0 - ny * 0.42));
  const bottomHook = y < 0 ? -y * 0.52 : 0;
  return rake + lumbar + wrap + bottomHook;
}

function createStarLegGeometry(THREE) {
  const shape = new THREE.Shape();
  shape.moveTo(0.035, 0.036);
  shape.quadraticCurveTo(0.19, 0.032, 0.385, -0.014);
  shape.lineTo(0.432, -0.024);
  shape.lineTo(0.432, -0.056);
  shape.lineTo(0.365, -0.052);
  shape.quadraticCurveTo(0.18, -0.010, 0.035, -0.022);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.022);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createSeatPanGeometry(THREE) {
  const w = 0.285;
  const shape = new THREE.Shape();
  shape.moveTo(-w, -0.015);
  shape.quadraticCurveTo(-w * 1.04, 0.034, -w * 0.78, 0.036);
  shape.quadraticCurveTo(-w * 0.45, -0.004, 0.0, -0.005);
  shape.quadraticCurveTo(w * 0.45, -0.004, w * 0.78, 0.036);
  shape.quadraticCurveTo(w * 1.04, 0.034, w, -0.015);
  shape.quadraticCurveTo(w * 0.85, -0.064, w * 0.45, -0.068);
  shape.lineTo(-w * 0.45, -0.068);
  shape.quadraticCurveTo(-w * 0.85, -0.064, -w, -0.015);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.translate(0, 0, -0.225);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    if (z > 0.14) {
      const t = (z - 0.14) / 0.14;
      y -= t * t * 0.036;
    }
    const rearTaper = z < -0.10 ? 1.0 - ((-0.10 - z) / 0.18) * 0.08 : 1.0;
    pos.setXYZ(i, x * rearTaper, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sleek contoured beveled racing armrest pad (replaces boxy rectangle!).
 */
function createSculptedArmPadGeometry(THREE) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.044, -0.17);
  shape.quadraticCurveTo(-0.049, 0.02, -0.039, 0.19);
  shape.quadraticCurveTo(0.0, 0.215, 0.039, 0.19);
  shape.quadraticCurveTo(0.049, 0.02, 0.044, -0.17);
  shape.quadraticCurveTo(0.0, -0.19, -0.044, -0.17);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.011, 0);
  geo.computeVertexNormals();
  return geo;
}

function createBackrestContourGeometry(THREE, thickness = 0.048, scaleW = 1.0, maxH = 0.60) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.20 * scaleW, 0.02);
  shape.quadraticCurveTo(-0.265 * scaleW, 0.16, -0.235 * scaleW, 0.29);
  shape.quadraticCurveTo(-0.185 * scaleW, 0.44, -0.105 * scaleW, maxH - 0.05);
  shape.quadraticCurveTo(-0.055 * scaleW, maxH + 0.015, 0.0, maxH + 0.022);
  shape.quadraticCurveTo(0.055 * scaleW, maxH + 0.015, 0.105 * scaleW, maxH - 0.05);
  shape.quadraticCurveTo(0.185 * scaleW, 0.44, 0.235 * scaleW, 0.29);
  shape.quadraticCurveTo(0.265 * scaleW, 0.16, 0.20 * scaleW, 0.02);
  shape.quadraticCurveTo(0.10 * scaleW, -0.015, 0.0, -0.018);
  shape.quadraticCurveTo(-0.10 * scaleW, -0.015, -0.20 * scaleW, 0.02);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 14,
  });
  geo.translate(0, 0, -thickness * 0.5);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, pos.getZ(i) + backCurveZ(x, y, maxH));
  }
  geo.computeVertexNormals();
  return geo;
}

function createExoSpineGeometry(THREE) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.056, -0.08);
  shape.lineTo(-0.068, 0.14);
  shape.quadraticCurveTo(-0.145, 0.28, -0.175, 0.41);
  shape.lineTo(-0.135, 0.44);
  shape.quadraticCurveTo(-0.085, 0.34, -0.044, 0.27);
  shape.lineTo(-0.036, 0.62);
  shape.lineTo(0.0, 0.665);
  shape.lineTo(0.036, 0.62);
  shape.lineTo(0.044, 0.27);
  shape.quadraticCurveTo(0.085, 0.34, 0.135, 0.44);
  shape.lineTo(0.175, 0.41);
  shape.quadraticCurveTo(0.145, 0.28, 0.068, 0.14);
  shape.lineTo(0.056, -0.08);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.013);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, pos.getZ(i) + backCurveZ(x, y, 0.62));
  }
  geo.computeVertexNormals();
  return geo;
}

function createSpineLedStripGeometry(THREE) {
  const pts = [];
  for (let i = 0; i <= 18; i++) {
    const y = 0.01 + (i / 18) * 0.60;
    // Exact rear surface of exo-spine is at backCurveZ(0, y) - 0.082; place LED proudly at -0.086!
    const z = backCurveZ(0, y, 0.62) - 0.086;
    pts.push(new THREE.Vector3(0, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  // Keep tube unscaled in Z so it follows backCurveZ with ZERO forward shift/occlusion!
  const geo = new THREE.TubeGeometry(curve, 26, 0.011, 8, false);
  geo.computeVertexNormals();
  return geo;
}

function createPrismCrestGeometry(THREE) {
  const shape = new THREE.Shape();
  const r = 0.048;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    const px = Math.cos(a) * r * 0.86;
    const py = Math.sin(a) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(0, 0.025);
  hole.lineTo(0.022, -0.017);
  hole.lineTo(-0.022, -0.017);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.007);
  geo.computeVertexNormals();
  return geo;
}

function createMiniTurboFanGeometry(THREE, radius = 0.044) {
  const parts = [];
  const hub = new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.012, 12);
  hub.rotateX(Math.PI / 2);
  parts.push(hub);

  const bladeBase = new THREE.BoxGeometry(radius * 0.68, radius * 0.20, 0.0035);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const b = bladeBase.clone();
    b.rotateX(0.42);
    b.translate(radius * 0.56, 0, 0);
    b.rotateZ(a);
    parts.push(b);
  }
  bladeBase.dispose();
  const merged = mergeGeometries(THREE, parts);
  for (const p of parts) p.dispose();
  return merged;
}

function createHelicalSpringGeometry(THREE, radius = 0.039, height = 0.18, turns = 5.5, tubeRadius = 0.0052) {
  const pts = [];
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(angle) * radius, (t - 0.5) * height, Math.sin(angle) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 72, tubeRadius, 7, false);
}

function createCopperHeatpipeGeometry(THREE, side = 1) {
  const s = side;
  const samples = [
    [s * 0.042, 0.04],
    [s * 0.115, 0.14],
    [s * 0.146, 0.28],
    [s * 0.110, 0.43],
    [s * 0.048, 0.56],
  ];
  // Proud of the rear carbon shell & radiator fins (exact rear stacking Z = backCurveZ - 0.074)
  const pts = samples.map(([x, y]) => new THREE.Vector3(x, y, backCurveZ(x, y, 0.62) - 0.074));
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 24, 0.0088, 8, false);
}

function createArmrestBracketGeometry(THREE, side = 1) {
  const s = side;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(s * 0.16, -0.065, -0.01),
    new THREE.Vector3(s * 0.295, -0.052, -0.01),
    new THREE.Vector3(s * 0.342, 0.07, 0.015),
    new THREE.Vector3(s * 0.328, 0.215, 0.065),
  ]);
  return new THREE.TubeGeometry(curve, 18, 0.016, 8, false);
}

// ============================================================================
// Math Helpers
// ============================================================================

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function shortestAngleDelta(from, to) {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function extractVec3(src, fallbackX = 0, fallbackY = 0, fallbackZ = 0) {
  if (!src) return { x: fallbackX, y: fallbackY, z: fallbackZ };
  if (Array.isArray(src)) {
    return { x: Number(src[0]) || 0, y: Number(src[1]) || 0, z: Number(src[2]) || 0 };
  }
  return {
    x: Number(src.x) || 0,
    y: Number(src.y) || 0,
    z: Number(src.z) || 0,
  };
}

// ============================================================================
// Main Factory: createChairModel(THREE, options)
// ============================================================================

export function createChairModel(THREE_or_opts, maybeOptions) {
  let THREE = DefaultTHREE;
  let options = {};
  if (THREE_or_opts && typeof THREE_or_opts.Group === 'function') {
    THREE = THREE_or_opts;
    options = maybeOptions || {};
  } else if (THREE_or_opts && typeof THREE_or_opts === 'object') {
    options = THREE_or_opts;
  }

  const groundOrigin = Boolean(options.groundOrigin);
  const floorY = -SEAT_HEIGHT;

  const ownedGeos = [];
  const ownedMats = [];
  const ownedTex = [];
  const trackGeo = (g) => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = (m) => {
    ownedMats.push(m);
    return m;
  };

  // --- Procedural PBR Textures (Canvas2D + universal DataTexture fallbacks!) ---
  const leatherTex = createQuiltedLeatherTextures(THREE);
  const carbonTex = createCarbonFiberTextures(THREE);
  const metalTex = createBrushedMetalTextures(THREE);
  const circuitTex = createEmeraldCircuitTexture(THREE);
  const shadowTex = createRadialDataTexture(THREE, [0, 0, 0], 0.72, [0, 0, 0], 0.25, 1.8);
  const underglowTex = createRadialDataTexture(THREE, [76, 255, 26], 0.62, [40, 216, 0], 0.18, 2.0);
  ownedTex.push(...leatherTex.textures, ...carbonTex.textures, ...metalTex.textures, shadowTex, underglowTex);
  if (circuitTex) ownedTex.push(circuitTex);

  // --- PBR Materials (Art Bible §1: Dark Luxury Silicon Gothic) ---
  const leatherMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: leatherTex.map ? 0x161920 : 0x14171d,
    map: leatherTex.map,
    bumpMap: leatherTex.bumpMap,
    bumpScale: 0.011,
    roughnessMap: leatherTex.roughnessMap,
    roughness: 0.44,
    metalness: 0.08,
    clearcoat: 0.38,
    clearcoatRoughness: 0.30,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  }));

  const carbonMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: carbonTex.map ? 0x1c212a : 0x1b2028,
    map: carbonTex.map,
    bumpMap: carbonTex.bumpMap,
    bumpScale: 0.005,
    roughnessMap: carbonTex.roughnessMap,
    roughness: 0.32,
    metalness: 0.26,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  }));

  // Vertex-colored brushed alloy material: rich dark gunmetal-titanium base so it looks
  // sleek in WebGL2 AND non-vertexColor preview renderers alike!
  const brushedAlloyMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x8692a2,
    vertexColors: true,
    roughnessMap: metalTex.roughnessMap,
    bumpMap: metalTex.bumpMap,
    bumpScale: 0.003,
    metalness: 0.92,
    roughness: 0.24,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  }));

  const titaniumMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x768292,
    roughnessMap: metalTex.roughnessMap,
    bumpMap: metalTex.bumpMap,
    bumpScale: 0.003,
    metalness: 0.92,
    roughness: 0.25,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  }));

  const copperMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xd87a3c,
    roughnessMap: metalTex.roughnessMap,
    metalness: 0.93,
    roughness: 0.24,
    emissive: new THREE.Color(0x3a1204),
    emissiveIntensity: 0.18,
  }));

  const rubberWheelMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x15181e,
    roughness: 0.66,
    metalness: 0.12,
  }));

  const emeraldCoreMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x193814,
    map: circuitTex,
    emissive: new THREE.Color(0x4cff1a),
    emissiveMap: circuitTex,
    emissiveIntensity: 1.55,
    roughness: 0.22,
    metalness: 0.3,
  }));

  const emeraldAccentMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x1e4018,
    emissive: new THREE.Color(0x3be814),
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.4,
  }));

  const wheelRimGlowMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x20321c,
    emissive: new THREE.Color(0x4cff1a),
    emissiveIntensity: 0.7,
    roughness: 0.25,
    metalness: 0.5,
  }));

  const fractureMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xb8ff7a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // Vertex color palette constants (multiplied against brushedAlloyMat 0x8692a2)
  const COL_TITANIUM = 0x8c98a8;
  const COL_GUNMETAL = 0x343e4c;
  const COL_FIN_DARK = 0x222933;
  const COL_CHROME = 0xffffff;
  const COL_COPPER = 0xff9a54;

  const castReceive = (mesh, cast = true, receive = true) => {
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    return mesh;
  };

  // ==========================================================================
  // Scene Graph Hierarchy
  // ==========================================================================
  const group = new THREE.Group();
  group.name = 'executive_rolly_chair';

  const originShift = new THREE.Group();
  originShift.name = 'chair_origin_shift';
  originShift.position.y = groundOrigin ? SEAT_HEIGHT : 0;
  group.add(originShift);

  const bankPivot = new THREE.Group();
  bankPivot.name = 'chair_bank_pivot';
  originShift.add(bankPivot);

  const chairBody = new THREE.Group();
  chairBody.name = 'chair_body';
  bankPivot.add(chairBody);

  // Circular soft contact shadow & dynamic emerald floor underglow (CircleGeometry + DataTexture = ZERO quad corners!)
  const shadowDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.60, 32)),
    trackMat(new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }))
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = floorY + 0.003;
  shadowDisc.name = 'chair_contact_shadow';
  originShift.add(shadowDisc);

  const underglowMat = trackMat(new THREE.MeshBasicMaterial({
    map: underglowTex,
    color: 0x4cff1a,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const underglowDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.74, 32)),
    underglowMat
  );
  underglowDisc.rotation.x = -Math.PI / 2;
  underglowDisc.position.y = floorY + 0.005;
  underglowDisc.name = 'chair_floor_underglow';
  originShift.add(underglowDisc);

  // --------------------------------------------------------------------------
  // 1. FIVE-STAR WHEELBASE & 5 SWIVEL DUAL-WHEEL CASTERS (7 InstancedMesh DCs!)
  //    Mounted inside `base` while intact so external `base.rotation.y` updates
  //    from @23 boss-anim.js apply immediately with ZERO 1-frame lag!
  // --------------------------------------------------------------------------
  const base = new THREE.Group();
  base.name = 'chair_base';
  chairBody.add(base);

  // Merged unit geometries for the 5 star legs, 5 swivel forks, and 5 dual-wheel casters
  const rawBlade = createStarLegGeometry(THREE);
  const rawRidge = transformedGeo(new THREE.BoxGeometry(0.016, 0.009, 0.34), {
    pos: [0, 0.014, 0.21],
    rot: [0.14, 0, 0],
  });
  const rawSocket = transformedGeo(new THREE.CylinderGeometry(0.025, 0.028, 0.042, 14), {
    pos: [0, -0.036, 0.415],
  });
  const legAlloyGeo = trackGeo(mergeGeometries(THREE, [
    { geo: rawBlade, color: COL_TITANIUM },
    { geo: rawRidge, color: COL_CHROME },
    { geo: rawSocket, color: COL_GUNMETAL },
  ], { withColor: true }));
  rawBlade.dispose();
  rawRidge.dispose();
  rawSocket.dispose();

  const legLedGeo = trackGeo(transformedGeo(new THREE.BoxGeometry(0.007, 0.006, 0.25), {
    pos: [0, 0.018, 0.23],
    rot: [0.145, 0, 0],
  }));

  const rawHood = transformedGeo(new THREE.BoxGeometry(0.058, 0.036, 0.066), {
    pos: [0, -0.016, -0.018],
    rot: [0.16, 0, 0],
  });
  const rawStem = transformedGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.028, 10), {
    pos: [0, 0.008, 0],
  });
  const forkAlloyGeo = trackGeo(mergeGeometries(THREE, [
    { geo: rawHood, color: COL_GUNMETAL },
    { geo: rawStem, color: COL_CHROME },
  ], { withColor: true }));
  rawHood.dispose();
  rawStem.dispose();

  const forkLedGeo = trackGeo(transformedGeo(new THREE.BoxGeometry(0.061, 0.008, 0.046), {
    pos: [0, -0.002, -0.022],
    rot: [0.16, 0, 0],
  }));

  const tmpTire = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.015, 20);
  tmpTire.rotateZ(Math.PI / 2);
  const wheelDualTireGeo = trackGeo(mergeGeometries(THREE, [
    transformedGeo(tmpTire, { pos: [-0.021, 0, 0] }),
    transformedGeo(tmpTire, { pos: [0.021, 0, 0] }),
  ]));
  tmpTire.dispose();

  const tmpHub = new THREE.CylinderGeometry(WHEEL_RADIUS * 0.62, WHEEL_RADIUS * 0.62, 0.017, 14);
  tmpHub.rotateZ(Math.PI / 2);
  const tmpAxle = new THREE.CylinderGeometry(0.006, 0.006, 0.064, 8);
  tmpAxle.rotateZ(Math.PI / 2);
  const tmpSpoke = new THREE.BoxGeometry(0.019, WHEEL_RADIUS * 1.15, 0.006);
  const wheelDualAlloyGeo = trackGeo(mergeGeometries(THREE, [
    { geo: tmpAxle, color: COL_CHROME },
    { geo: transformedGeo(tmpHub, { pos: [-0.021, 0, 0] }), color: COL_CHROME },
    { geo: transformedGeo(tmpHub, { pos: [0.021, 0, 0] }), color: COL_CHROME },
    { geo: transformedGeo(tmpSpoke, { pos: [-0.021, 0, 0] }), color: COL_GUNMETAL },
    { geo: transformedGeo(tmpSpoke, { pos: [-0.021, 0, 0], rot: [Math.PI / 2, 0, 0] }), color: COL_GUNMETAL },
    { geo: transformedGeo(tmpSpoke, { pos: [0.021, 0, 0] }), color: COL_GUNMETAL },
    { geo: transformedGeo(tmpSpoke, { pos: [0.021, 0, 0], rot: [Math.PI / 2, 0, 0] }), color: COL_GUNMETAL },
  ], { withColor: true }));
  tmpHub.dispose();
  tmpAxle.dispose();
  tmpSpoke.dispose();

  const tmpRim = new THREE.TorusGeometry(WHEEL_RADIUS * 0.66, 0.0032, 6, 18);
  tmpRim.rotateY(Math.PI / 2);
  const wheelDualGlowGeo = trackGeo(mergeGeometries(THREE, [
    transformedGeo(tmpRim, { pos: [-0.0285, 0, 0] }),
    transformedGeo(tmpRim, { pos: [0.0285, 0, 0] }),
  ]));
  tmpRim.dispose();

  const baseInstContainer = new THREE.Group();
  baseInstContainer.name = 'chair_base_instances';
  base.add(baseInstContainer);

  const makeBaseInst = (geo, mat, count, name, shadow = true) => {
    const im = new THREE.InstancedMesh(geo, mat, count);
    im.name = name;
    im.castShadow = shadow;
    im.receiveShadow = shadow;
    im.frustumCulled = false;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    baseInstContainer.add(im);
    return im;
  };

  const instLegAlloy = makeBaseInst(legAlloyGeo, brushedAlloyMat, 5, 'inst_star_legs_alloy', true);
  const instLegLed = makeBaseInst(legLedGeo, emeraldAccentMat, 5, 'inst_star_legs_led', false);
  const instForkAlloy = makeBaseInst(forkAlloyGeo, brushedAlloyMat, 5, 'inst_caster_forks_alloy', true);
  const instForkLed = makeBaseInst(forkLedGeo, emeraldAccentMat, 5, 'inst_caster_forks_led', false);
  const instWheelTire = makeBaseInst(wheelDualTireGeo, rubberWheelMat, 5, 'inst_caster_tires', true);
  const instWheelAlloy = makeBaseInst(wheelDualAlloyGeo, brushedAlloyMat, 5, 'inst_caster_hubs_alloy', false);
  const instWheelGlow = makeBaseInst(wheelDualGlowGeo, wheelRimGlowMat, 5, 'inst_caster_rims_glow', false);

  const starLegs = [];
  const casterFork = [];
  const casterWheel = [];
  const sparkPoints = [];
  const casterLocalOffsets = [];

  for (let i = 0; i < 5; i++) {
    const angle = ((i * 72 + 36) * Math.PI) / 180;
    const legNode = new THREE.Group();
    legNode.name = `chair_star_leg_${i}`;
    legNode.position.set(0, -0.392, 0);
    legNode.rotation.y = angle;
    base.add(legNode);
    starLegs.push(legNode);

    const rx = Math.sin(angle) * 0.415;
    const rz = Math.cos(angle) * 0.415;
    casterLocalOffsets.push({ x: rx, z: rz, angle });

    const fork = new THREE.Group();
    fork.name = `chair_caster_fork_${i}`;
    fork.position.set(rx, -0.448, rz);
    fork.rotation.y = angle + Math.PI;
    base.add(fork);

    const wheelNode = new THREE.Group();
    wheelNode.name = `chair_caster_wheel_${i}`;
    wheelNode.position.set(0, -0.030, -0.022);
    fork.add(wheelNode);

    const sparkPt = new THREE.Object3D();
    sparkPt.name = `chair_spark_point_${i}`;
    sparkPt.position.set(0, -0.072, -0.022);
    fork.add(sparkPt);

    casterFork.push(fork);
    casterWheel.push(wheelNode);
    sparkPoints.push(sparkPt);
  }

  // --------------------------------------------------------------------------
  // 2. CENTRAL HUB + HYDRAULIC PISTON + 3D COIL SPRING (3 Draw Calls total!)
  // --------------------------------------------------------------------------
  const pistonGroup = new THREE.Group();
  pistonGroup.name = 'chair_piston';
  chairBody.add(pistonGroup);

  const hubProfile = [
    new THREE.Vector2(0.032, -0.042),
    new THREE.Vector2(0.068, -0.036),
    new THREE.Vector2(0.078, -0.012),
    new THREE.Vector2(0.074, 0.024),
    new THREE.Vector2(0.052, 0.042),
    new THREE.Vector2(0.036, 0.044),
  ];
  const rawHub = transformedGeo(new THREE.LatheGeometry(hubProfile, 24), { pos: [0, -0.392, 0] });
  const rawHubCollar = transformedGeo(new THREE.CylinderGeometry(0.056, 0.068, 0.018, 24), { pos: [0, -0.360, 0] });

  const outerSleeveProfile = [
    new THREE.Vector2(0.030, -0.385),
    new THREE.Vector2(0.035, -0.375),
    new THREE.Vector2(0.034, -0.275),
    new THREE.Vector2(0.042, -0.268),
    new THREE.Vector2(0.042, -0.246),
    new THREE.Vector2(0.031, -0.240),
    new THREE.Vector2(0.029, -0.220),
  ];
  const rawOuterSleeve = new THREE.LatheGeometry(outerSleeveProfile, 20);

  const hoseParts = [-1, 1].map((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.046, -0.355, -0.02),
      new THREE.Vector3(side * 0.072, -0.25, -0.055),
      new THREE.Vector3(side * 0.064, -0.15, -0.065),
      new THREE.Vector3(side * 0.052, -0.085, -0.04),
    ]);
    return { geo: new THREE.TubeGeometry(curve, 16, 0.0065, 7, false), color: COL_COPPER };
  });

  const pistonBaseGeo = trackGeo(mergeGeometries(THREE, [
    { geo: rawHub, color: COL_GUNMETAL },
    { geo: rawHubCollar, color: COL_CHROME },
    { geo: rawOuterSleeve, color: COL_GUNMETAL },
    ...hoseParts,
  ], { withColor: true }));
  rawHub.dispose();
  rawHubCollar.dispose();
  rawOuterSleeve.dispose();
  hoseParts.forEach((h) => h.geo.dispose());

  const pistonBaseMesh = castReceive(new THREE.Mesh(pistonBaseGeo, brushedAlloyMat));
  pistonBaseMesh.name = 'chair_piston_base_merged';
  pistonGroup.add(pistonBaseMesh);

  // Merged glowing emerald collars on hub & pneumatic piston (1 DC!)
  const rawHubLed = transformedGeo(new THREE.TorusGeometry(0.073, 0.0055, 8, 28), {
    pos: [0, -0.402, 0],
    rot: [Math.PI / 2, 0, 0],
  });
  const rawPistonLed = transformedGeo(new THREE.TorusGeometry(0.043, 0.005, 8, 24), {
    pos: [0, -0.257, 0],
    rot: [Math.PI / 2, 0, 0],
  });
  const baseEmeraldGeo = trackGeo(mergeGeometries(THREE, [rawHubLed, rawPistonLed]));
  rawHubLed.dispose();
  rawPistonLed.dispose();
  const baseEmeraldMesh = new THREE.Mesh(baseEmeraldGeo, emeraldAccentMat);
  baseEmeraldMesh.name = 'chair_base_led_rings';
  pistonGroup.add(baseEmeraldMesh);

  // Compressing 3D Helical Steel Coil Spring (1 DC, scales smoothly on squat/lift!)
  const coilSpringGeo = trackGeo(createHelicalSpringGeometry(THREE, 0.039, 0.18, 5.5, 0.0052));
  const coilSpring = castReceive(new THREE.Mesh(coilSpringGeo, titaniumMat));
  coilSpring.name = 'chair_coil_spring';
  coilSpring.position.y = -0.175;
  pistonGroup.add(coilSpring);

  // --------------------------------------------------------------------------
  // 3. SEAT PIVOT (Y = 0.0 resting — pitches, rolls, swivels, squats & lifts!)
  //    Upper Executive Throne is batched strictly by PBR material into ONLY
  //    5 draw calls (+1 instanced mini-fans +1 height lever = 7 DCs total!!),
  //    with lazy-unpacked 22-piece rigid-body debris for Phase 2 shatter!
  // --------------------------------------------------------------------------
  const seatPivot = new THREE.Group();
  seatPivot.name = 'chair_seat_pivot';
  chairBody.add(seatPivot);

  const seatMount = new THREE.Group();
  seatMount.name = 'chair_seat_mount';
  seatPivot.add(seatMount);

  // Logical reference anchor nodes for @19/@23 API compatibility (0 draw calls!)
  const seatAnchor = new THREE.Group();
  seatAnchor.name = 'chair_seat';
  seatPivot.add(seatAnchor);

  const underChassisAnchor = new THREE.Group();
  underChassisAnchor.name = 'chair_under_chassis';
  underChassisAnchor.position.set(0, -0.072, -0.02);
  seatPivot.add(underChassisAnchor);

  const backrestAnchor = new THREE.Group();
  backrestAnchor.name = 'chair_backrest';
  backrestAnchor.position.set(0, 0, -0.247);
  seatPivot.add(backrestAnchor);

  const armrestsAnchor = new THREE.Group();
  armrestsAnchor.name = 'chair_armrests';
  seatPivot.add(armrestsAnchor);

  const armRestL = new THREE.Group();
  armRestL.name = 'chair_armrest_l';
  armRestL.position.set(0.326, 0.243, 0.12);
  armrestsAnchor.add(armRestL);

  const armRestR = new THREE.Group();
  armRestR.name = 'chair_armrest_r';
  armRestR.position.set(-0.326, 0.243, 0.12);
  armrestsAnchor.add(armRestR);

  // --- Construct High-Detail Source Geometries (reused for merged combat batch & lazy shatter!) ---
  const BACK_Z = -0.247;

  // Leather parts: Seat Pan + Backrest Front Cushion + Sculpted Left & Right Racing Armrest Pads
  const geoSeatPan = trackGeo(createSeatPanGeometry(THREE));
  const geoBackCushion = trackGeo(createBackrestContourGeometry(THREE, 0.048, 0.96, 0.58));
  const geoArmPad = trackGeo(createSculptedArmPadGeometry(THREE));

  // Carbon parts: Seat Side Skirts + Backrest Carapace Shell + Armrest Under-Shells
  const rawSkirt = new THREE.BoxGeometry(0.022, 0.056, 0.44);
  const geoSeatSkirts = trackGeo(mergeGeometries(THREE, [
    transformedGeo(rawSkirt, { pos: [-0.296, -0.024, 0], rot: [0, 0, 0.18] }),
    transformedGeo(rawSkirt, { pos: [0.296, -0.024, 0], rot: [0, 0, -0.18] }),
  ]));
  rawSkirt.dispose();
  const geoBackShell = trackGeo(createBackrestContourGeometry(THREE, 0.034, 1.02, 0.60));
  const geoArmShell = trackGeo(new THREE.BoxGeometry(0.088, 0.011, 0.34));

  // Brushed Alloy parts (Titanium + Gunmetal + Chrome + 24 GPU Heatsink Fins + Inner Chrome Piston Shaft!)
  const geoUnderBox = trackGeo(new THREE.BoxGeometry(0.26, 0.064, 0.30));
  const geoTensionKnob = trackGeo(transformedGeo(new THREE.CylinderGeometry(0.026, 0.032, 0.065, 16), {
    pos: [0, -0.048, 0.095],
    rot: [0.25, 0, 0],
  }));
  // Telescoping chrome hydraulic shaft rides rigidly with seatPivot!
  const geoInnerShaft = trackGeo(transformedGeo(new THREE.CylinderGeometry(0.023, 0.023, 0.27, 20), {
    pos: [0, -0.205, 0],
  }));

  const geoBracketL = trackGeo(createArmrestBracketGeometry(THREE, 1));
  const geoBracketR = trackGeo(createArmrestBracketGeometry(THREE, -1));
  const geoElbowCap = trackGeo(new THREE.BoxGeometry(0.044, 0.046, 0.10));

  const geoExoSpineRaw = trackGeo(createExoSpineGeometry(THREE));
  const geoCrestRaw = trackGeo(createPrismCrestGeometry(THREE));

  // Build 24 crisp anodized GPU heatsink louver fins proud of backShell & radiator backplane!
  const finUnit = new THREE.BoxGeometry(0.082, 0.006, 0.018);
  const finGeos = [];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 12; k++) {
      const t = k / 11;
      const y = 0.12 + t * 0.27;
      const x = side * (0.095 - t * 0.018);
      const z = backCurveZ(x, y, 0.62) - 0.066;
      finGeos.push(
        transformedGeo(finUnit, {
          pos: [x, y, z],
          rot: [0.14, side * -0.16, side * -0.08],
          scale: [1.08 - t * 0.36, 1, 1],
        })
      );
    }
  }
  finUnit.dispose();
  const geoHeatsinkFins = trackGeo(mergeGeometries(THREE, finGeos));
  finGeos.forEach((g) => g.dispose());

  // Hex bolts for exo-spine (proud of exo-spine rear face at -0.082)
  const rawBolt = new THREE.CylinderGeometry(0.011, 0.011, 0.014, 6);
  rawBolt.rotateX(Math.PI / 2);
  const boltCoords = [
    [-0.142, 0.39],
    [0.142, 0.39],
    [-0.048, 0.14],
    [0.048, 0.14],
  ];
  const geoSpineBolts = trackGeo(mergeGeometries(
    THREE,
    boltCoords.map(([bx, by]) => transformedGeo(rawBolt, { pos: [bx, by, backCurveZ(bx, by, 0.62) - 0.083] }))
  ));
  rawBolt.dispose();

  // Copper parts: Twin Exposed Backrest Heatpipes + Armrest Thermal Side Vents
  const geoHeatpipeL = trackGeo(createCopperHeatpipeGeometry(THREE, 1));
  const geoHeatpipeR = trackGeo(createCopperHeatpipeGeometry(THREE, -1));
  const geoArmVent = trackGeo(new THREE.BoxGeometry(0.014, 0.024, 0.14));

  // Emerald Core/Accent parts: Unbroken Continuous Spine Strip + Prism Crest Core + Radiator Backplanes
  const geoSpineLed = trackGeo(createSpineLedStripGeometry(THREE));
  const crestZ = backCurveZ(0, 0.635, 0.62) - 0.084;
  const geoCrestCore = trackGeo(transformedGeo(new THREE.CircleGeometry(0.025, 3), {
    pos: [0, 0.635, crestZ - 0.008],
    rot: [0.14, Math.PI, Math.PI / 6],
  }));
  const rawRadBack = new THREE.BoxGeometry(0.076, 0.28, 0.008);
  const geoRadBacks = trackGeo(mergeGeometries(THREE, [
    transformedGeo(rawRadBack, { pos: [-0.090, 0.25, backCurveZ(-0.090, 0.25, 0.62) - 0.056], rot: [0.13, 0.14, 0] }),
    transformedGeo(rawRadBack, { pos: [0.090, 0.25, backCurveZ(0.090, 0.25, 0.62) - 0.056], rot: [0.13, -0.14, 0] }),
  ]));
  rawRadBack.dispose();

  const geoUnderLedBar = trackGeo(new THREE.BoxGeometry(0.22, 0.012, 0.24));
  const rawPipe = new THREE.BoxGeometry(0.008, 0.008, 0.38);
  const geoSeatPiping = trackGeo(mergeGeometries(THREE, [
    transformedGeo(rawPipe, { pos: [-0.305, -0.004, 0.01] }),
    transformedGeo(rawPipe, { pos: [0.305, -0.004, 0.01] }),
  ]));
  rawPipe.dispose();
  const geoArmLed = trackGeo(new THREE.BoxGeometry(0.009, 0.008, 0.27));

  // --- ULTRA-BATCHED UPPER THRONE (ONLY 5 DRAW CALLS IN COMBAT!) ---
  const mergedUpperGroup = new THREE.Group();
  mergedUpperGroup.name = 'chair_upper_batched';
  seatPivot.add(mergedUpperGroup);

  // 1/5: All Quilted Obsidian Leather
  const upperLeatherGeo = trackGeo(mergeGeometries(THREE, [
    geoSeatPan,
    transformedGeo(geoBackCushion, { pos: [0, 0, BACK_Z + 0.014] }),
    transformedGeo(geoArmPad, { pos: [0.326, 0.243, 0.12] }),
    transformedGeo(geoArmPad, { pos: [-0.326, 0.243, 0.12] }),
  ]));
  mergedUpperGroup.add(castReceive(new THREE.Mesh(upperLeatherGeo, leatherMat)));

  // 2/5: All Woven Dark Carbon Fiber
  const upperCarbonGeo = trackGeo(mergeGeometries(THREE, [
    geoSeatSkirts,
    transformedGeo(geoBackShell, { pos: [0, 0, BACK_Z - 0.022] }),
    transformedGeo(geoArmShell, { pos: [0.326, 0.226, 0.115] }),
    transformedGeo(geoArmShell, { pos: [-0.326, 0.226, 0.115] }),
  ]));
  mergedUpperGroup.add(castReceive(new THREE.Mesh(upperCarbonGeo, carbonMat)));

  // 3/5: All Brushed Alloy (Titanium Exo-Spine & Brackets + Gunmetal Chassis & 24 Fins + Chrome Crest & Shaft!)
  const upperAlloyGeo = trackGeo(mergeGeometries(THREE, [
    { geo: transformedGeo(geoUnderBox, { pos: [0, -0.072, -0.02] }), color: COL_GUNMETAL },
    { geo: transformedGeo(geoTensionKnob, { pos: [0, -0.072, -0.02] }), color: COL_TITANIUM },
    { geo: geoInnerShaft, color: COL_CHROME },
    { geo: geoBracketL, color: COL_TITANIUM },
    { geo: geoBracketR, color: COL_TITANIUM },
    { geo: transformedGeo(geoElbowCap, { pos: [0.328, 0.205, 0.065] }), color: COL_GUNMETAL },
    { geo: transformedGeo(geoElbowCap, { pos: [-0.328, 0.205, 0.065] }), color: COL_GUNMETAL },
    { geo: transformedGeo(geoExoSpineRaw, { pos: [0, 0, BACK_Z - 0.062] }), color: COL_TITANIUM },
    { geo: transformedGeo(geoSpineBolts, { pos: [0, 0, BACK_Z] }), color: COL_CHROME },
    { geo: transformedGeo(geoCrestRaw, { pos: [0, 0.635, BACK_Z + crestZ], rot: [0.14, 0, 0] }), color: COL_CHROME },
    { geo: transformedGeo(geoHeatsinkFins, { pos: [0, 0, BACK_Z] }), color: COL_FIN_DARK },
  ], { withColor: true }));
  mergedUpperGroup.add(castReceive(new THREE.Mesh(upperAlloyGeo, brushedAlloyMat)));

  // 4/5: All Exposed Copper Heatpipes & Thermal Vents
  const upperCopperGeo = trackGeo(mergeGeometries(THREE, [
    transformedGeo(geoHeatpipeL, { pos: [0, 0, BACK_Z] }),
    transformedGeo(geoHeatpipeR, { pos: [0, 0, BACK_Z] }),
    transformedGeo(geoArmVent, { pos: [0.368, 0.208, 0.055] }),
    transformedGeo(geoArmVent, { pos: [-0.368, 0.208, 0.055] }),
  ]));
  mergedUpperGroup.add(castReceive(new THREE.Mesh(upperCopperGeo, copperMat)));

  // 5/5: All Flowing Verdant Emerald Spine, Crest Core, Radiator Backplanes, Underbar & Accents
  const upperEmeraldGeo = trackGeo(mergeGeometries(THREE, [
    transformedGeo(geoSpineLed, { pos: [0, 0, BACK_Z] }),
    transformedGeo(geoCrestCore, { pos: [0, 0, BACK_Z] }),
    transformedGeo(geoRadBacks, { pos: [0, 0, BACK_Z] }),
    transformedGeo(geoUnderLedBar, { pos: [0, -0.106, -0.02] }),
    geoSeatPiping,
    transformedGeo(geoArmLed, { pos: [0.371, 0.233, 0.12] }),
    transformedGeo(geoArmLed, { pos: [-0.371, 0.233, 0.12] }),
  ]));
  const upperEmeraldMesh = new THREE.Mesh(upperEmeraldGeo, emeraldCoreMat);
  upperEmeraldMesh.name = 'chair_upper_emerald';
  mergedUpperGroup.add(upperEmeraldMesh);

  // --- Articulated Upper Details (2 DCs: Twin Spinning Mini GPU Turbo-Fans + Right-Hand Height Lever!) ---
  const miniFanGeo = trackGeo(createMiniTurboFanGeometry(THREE, 0.044));
  const instMiniFans = new THREE.InstancedMesh(miniFanGeo, titaniumMat, 2);
  instMiniFans.name = 'chair_turbo_fans';
  instMiniFans.frustumCulled = false;
  seatPivot.add(instMiniFans);

  const fanDummy = new THREE.Object3D();
  const fanConfigs = [
    { x: 0.114, y: 0.21, side: 1 },
    { x: -0.114, y: 0.21, side: -1 },
  ];
  function updateMiniFansMatrices(angle) {
    for (let i = 0; i < 2; i++) {
      const fc = fanConfigs[i];
      fanDummy.position.set(fc.x, fc.y, BACK_Z + backCurveZ(fc.x, fc.y, 0.62) - 0.078);
      fanDummy.rotation.set(0.13, fc.side * -0.18, fc.side * angle);
      fanDummy.scale.set(1, 1, 1);
      fanDummy.updateMatrix();
      instMiniFans.setMatrixAt(i, fanDummy.matrix);
    }
    instMiniFans.instanceMatrix.needsUpdate = true;
  }
  updateMiniFansMatrices(0);

  // Rider's RIGHT-hand pneumatic height adjustment paddle lever (-X in +Z forward space!)
  const leverR = new THREE.Group();
  leverR.name = 'chair_lever_r';
  leverR.position.set(-0.13, -0.077, 0.01);
  seatPivot.add(leverR);

  const rawLevRod = transformedGeo(new THREE.CylinderGeometry(0.0055, 0.0055, 0.145, 8), {
    pos: [-0.072, 0, 0],
    rot: [0, 0, Math.PI / 2],
  });
  const rawLevPad = transformedGeo(new THREE.BoxGeometry(0.068, 0.012, 0.044), { pos: [-0.155, 0, 0] });
  const leverMergedGeo = trackGeo(mergeGeometries(THREE, [
    { geo: rawLevRod, color: COL_CHROME },
    { geo: rawLevPad, color: COL_GUNMETAL },
  ], { withColor: true }));
  rawLevRod.dispose();
  rawLevPad.dispose();
  leverR.add(castReceive(new THREE.Mesh(leverMergedGeo, brushedAlloyMat)));

  // --- Pre-Shatter Glowing Fracture Seams (hidden during combat -> 0 DC until stressed!) ---
  const crackSpecs = [
    { pos: [0, 0.26, BACK_Z - 0.058], rot: [0.1, 0, 0.35], scale: [0.012, 0.34, 0.012] },
    { pos: [-0.07, 0.36, BACK_Z - 0.068], rot: [0.12, 0, -0.62], scale: [0.009, 0.24, 0.009] },
    { pos: [0.08, 0.22, BACK_Z - 0.055], rot: [0.08, 0, 0.78], scale: [0.009, 0.22, 0.009] },
    { pos: [0, -0.16, 0.0], rot: [0, 0.4, 0.28], scale: [0.055, 0.18, 0.055] },
    { pos: [0, -0.04, -0.14], rot: [0.4, 0, 1.2], scale: [0.011, 0.36, 0.011] },
  ];
  const baseCrackGeo = new THREE.OctahedronGeometry(0.5, 0);
  const mergedCrackGeo = trackGeo(mergeGeometries(
    THREE,
    crackSpecs.map((s) => transformedGeo(baseCrackGeo, s))
  ));
  baseCrackGeo.dispose();
  const fractureMesh = new THREE.Mesh(mergedCrackGeo, fractureMat);
  fractureMesh.name = 'chair_fracture_seams';
  fractureMesh.visible = false;
  seatPivot.add(fractureMesh);

  // --------------------------------------------------------------------------
  // 4. LAZY-UNPACKED 22-PIECE PHASE 2 RIGID-BODY SHATTER DEBRIS SYSTEM
  //    Zero draw calls during Phase 1 combat; spawns full flying chair wreckage
  //    on triggerShatter() or setShatterProgress(> 0.18) and resets cleanly!
  // --------------------------------------------------------------------------
  const debrisContainer = new THREE.Group();
  debrisContainer.name = 'chair_shatter_debris';
  debrisContainer.visible = false;
  originShift.add(debrisContainer);

  const ruptureMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xb8ff84,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ruptureFlash = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.32, 2)), ruptureMat);
  ruptureFlash.position.set(0, -0.18, -0.04);
  ruptureFlash.visible = false;
  originShift.add(ruptureFlash);

  const ruptureRingMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x4cff1a,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ruptureRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.18, 0.34, 32)), ruptureRingMat);
  ruptureRing.rotation.x = -Math.PI / 2;
  ruptureRing.position.set(0, floorY + 0.05, 0);
  ruptureRing.visible = false;
  originShift.add(ruptureRing);

  // Build lazy upper-chair debris pieces only on first shatter (zero idle overhead!)
  let shatterPieces = null;
  let upperDebrisMeshes = [];

  function ensureShatterPieces() {
    if (shatterPieces) return shatterPieces;

    const makeDebrisObj = (mesh, localPos, dir, speed, spin, radius) => {
      const holder = new THREE.Group();
      holder.position.set(localPos[0], localPos[1], localPos[2]);
      holder.add(mesh);
      upperDebrisMeshes.push(holder);
      return { obj: holder, attachedTo: seatPivot, isBaseNode: false, dir, speed, spin, radius };
    };

    const upperDefs = [
      makeDebrisObj(new THREE.Mesh(geoSeatPan, leatherMat), [0, 0, 0], [0.05, 0.86, 0.58], 4.6, 5.2, 0.11),
      makeDebrisObj(new THREE.Mesh(geoUnderBox, brushedAlloyMat), [0, -0.072, -0.02], [0.12, 0.42, 0.48], 3.6, 6.2, 0.08),
      makeDebrisObj(new THREE.Mesh(geoInnerShaft, titaniumMat), [0, 0, 0], [0.32, 0.82, -0.18], 4.1, 10.0, 0.04),
      makeDebrisObj(new THREE.Mesh(geoArmPad, leatherMat), [0.326, 0.243, 0.12], [1.0, 0.65, 0.15], 5.4, 8.8, 0.07),
      makeDebrisObj(new THREE.Mesh(geoArmPad, leatherMat), [-0.326, 0.243, 0.12], [-1.0, 0.68, 0.18], 5.6, 9.2, 0.07),
      makeDebrisObj(new THREE.Mesh(geoBracketL, titaniumMat), [0, 0, 0], [0.92, 0.48, 0.22], 5.0, 9.4, 0.06),
      makeDebrisObj(new THREE.Mesh(geoBracketR, titaniumMat), [0, 0, 0], [-0.92, 0.52, 0.24], 5.2, 9.6, 0.06),
      makeDebrisObj(new THREE.Mesh(geoBackCushion, leatherMat), [0, 0, BACK_Z + 0.014], [-0.14, 0.78, -0.95], 4.8, 5.8, 0.09),
      makeDebrisObj(new THREE.Mesh(geoBackShell, carbonMat), [0, 0, BACK_Z - 0.022], [0.22, 0.72, -1.08], 5.4, 6.6, 0.09),
      makeDebrisObj(new THREE.Mesh(geoExoSpineRaw, titaniumMat), [0, 0, BACK_Z - 0.062], [0.0, 0.96, -1.05], 6.1, 7.4, 0.08),
      makeDebrisObj(new THREE.Mesh(geoHeatsinkFins, brushedAlloyMat), [0, 0, BACK_Z], [-0.42, 0.82, -0.92], 5.2, 8.4, 0.07),
      makeDebrisObj(new THREE.Mesh(geoHeatpipeL, copperMat), [0, 0, BACK_Z], [0.88, 0.88, -0.64], 6.3, 12.0, 0.05),
      makeDebrisObj(new THREE.Mesh(geoHeatpipeR, copperMat), [0, 0, BACK_Z], [-0.88, 0.90, -0.62], 6.5, 12.5, 0.05),
      makeDebrisObj(new THREE.Mesh(geoSpineLed, emeraldCoreMat), [0, 0, BACK_Z], [0.08, 1.05, -0.82], 6.8, 11.5, 0.04),
    ];

    const baseDefs = [
      ...starLegs.map((obj, idx) => {
        const a = casterLocalOffsets[idx].angle;
        return { obj, attachedTo: base, isBaseNode: true, dir: [Math.sin(a), 0.38, Math.cos(a)], speed: 4.8, spin: 9.5, radius: 0.05 };
      }),
      ...casterFork.map((obj, idx) => {
        const a = casterLocalOffsets[idx].angle;
        return { obj, attachedTo: base, isBaseNode: true, dir: [Math.sin(a) * 1.15, 0.55, Math.cos(a) * 1.15], speed: 6.4, spin: 16.0, radius: 0.045 };
      }),
      { obj: pistonBaseMesh, attachedTo: pistonGroup, isBaseNode: true, dir: [-0.2, 0.48, 0.3], speed: 3.2, spin: 8.2, radius: 0.06 },
      { obj: coilSpring, attachedTo: pistonGroup, isBaseNode: true, dir: [-0.45, 0.95, 0.52], speed: 5.5, spin: 14.0, radius: 0.05 },
    ];

    const allDefs = [...baseDefs, ...upperDefs];
    shatterPieces = allDefs.map((entry, idx) => ({
      obj: entry.obj,
      restParent: entry.attachedTo,
      isBaseNode: entry.isBaseNode,
      restPos: entry.obj.position.clone(),
      restQuat: entry.obj.quaternion.clone(),
      restScale: entry.obj.scale.clone(),
      launchOrigin: new THREE.Vector3(),
      launchQuat: new THREE.Quaternion(),
      launchDir: new THREE.Vector3(...entry.dir).normalize(),
      baseSpeed: entry.speed,
      vel: new THREE.Vector3(),
      spinAxis: new THREE.Vector3(
        Math.sin(idx * 2.17 + 0.5),
        Math.cos(idx * 1.43 + 1.1),
        Math.sin(idx * 3.09 - 0.7)
      ).normalize(),
      spinRate: entry.spin,
      radius: entry.radius,
    }));
    return shatterPieces;
  }

  // --------------------------------------------------------------------------
  // 5. BUILT-IN GPU INSTANCED CASTER SPARK SYSTEM (1 DC when active, 96 Sparks!)
  // --------------------------------------------------------------------------
  const MAX_SPARKS = 96;
  const sparkGeo = trackGeo(new THREE.OctahedronGeometry(0.011, 0));
  sparkGeo.scale(0.45, 0.45, 3.8);
  const sparkMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
  sparkMesh.name = 'chair_caster_sparks';
  sparkMesh.frustumCulled = false;
  sparkMesh.visible = false;
  sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  originShift.add(sparkMesh);

  const sparks = [];
  const zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
  const sparkColorGold = new THREE.Color(0xfff2b8);
  const sparkColorOrange = new THREE.Color(0xff6b1a);
  const sparkColorEmerald = new THREE.Color(0x64ff32);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < MAX_SPARKS; i++) {
    sparks.push({
      active: false,
      age: 0,
      life: 0.4,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      emeraldMix: 0,
      size: 1,
    });
    sparkMesh.setMatrixAt(i, zeroMatrix);
    sparkMesh.setColorAt(i, sparkColorGold);
  }
  sparkMesh.instanceMatrix.needsUpdate = true;
  if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;

  let sparkCursor = 0;
  let sparkSeed = 9001;
  const sparkRand = () => {
    sparkSeed = (sparkSeed * 16807) % 2147483647;
    return (sparkSeed - 1) / 2147483646;
  };

  function spawnOneSpark(ox, oy, oz, vx, vy, vz, intensity = 1.0, emeraldChance = 0.35) {
    const s = sparks[sparkCursor];
    sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
    s.active = true;
    s.age = 0;
    s.life = 0.22 + sparkRand() * 0.36 * clamp(intensity, 0.6, 2.0);
    s.pos.set(ox, oy, oz);
    s.vel.set(vx, vy, vz);
    s.emeraldMix = sparkRand() < emeraldChance ? 1 : 0;
    s.size = (0.7 + sparkRand() * 0.9) * clamp(intensity, 0.6, 2.2);
  }

  // Scratch math objects (zero per-frame allocations)
  const tmpMat4A = new THREE.Matrix4();
  const tmpMat4B = new THREE.Matrix4();
  const tmpVecA = new THREE.Vector3();
  const tmpVecB = new THREE.Vector3();
  const tmpVecC = new THREE.Vector3();
  const tmpQuatA = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const sparkDummy = new THREE.Object3D();

  /**
   * Syncs all 7 wheelbase/caster InstancedMeshes relative to their current parent
   * (`base` while intact so @23 base rotations have zero lag; `originShift` during shatter!).
   */
  function syncBaseInstances() {
    const refSpace = baseInstContainer.parent || base;
    refSpace.updateMatrixWorld(true);
    tmpMat4A.copy(refSpace.matrixWorld).invert();

    for (let i = 0; i < 5; i++) {
      const legObj = starLegs[i];
      if (!legObj.visible) {
        tmpMat4B.copy(zeroMatrix);
      } else {
        tmpMat4B.multiplyMatrices(tmpMat4A, legObj.matrixWorld);
      }
      instLegAlloy.setMatrixAt(i, tmpMat4B);
      instLegLed.setMatrixAt(i, tmpMat4B);

      const forkObj = casterFork[i];
      if (!forkObj.visible) {
        tmpMat4B.copy(zeroMatrix);
      } else {
        tmpMat4B.multiplyMatrices(tmpMat4A, forkObj.matrixWorld);
      }
      instForkAlloy.setMatrixAt(i, tmpMat4B);
      instForkLed.setMatrixAt(i, tmpMat4B);

      const wheelObj = casterWheel[i];
      if (!forkObj.visible || !wheelObj.visible) {
        tmpMat4B.copy(zeroMatrix);
      } else {
        tmpMat4B.multiplyMatrices(tmpMat4A, wheelObj.matrixWorld);
      }
      instWheelTire.setMatrixAt(i, tmpMat4B);
      instWheelAlloy.setMatrixAt(i, tmpMat4B);
      instWheelGlow.setMatrixAt(i, tmpMat4B);
    }

    instLegAlloy.instanceMatrix.needsUpdate = true;
    instLegLed.instanceMatrix.needsUpdate = true;
    instForkAlloy.instanceMatrix.needsUpdate = true;
    instForkLed.instanceMatrix.needsUpdate = true;
    instWheelTire.instanceMatrix.needsUpdate = true;
    instWheelAlloy.instanceMatrix.needsUpdate = true;
    instWheelGlow.instanceMatrix.needsUpdate = true;
  }

  syncBaseInstances();

  // ==========================================================================
  // Dynamic Physics & Visual State
  // ==========================================================================
  const phys = {
    time: 0,
    prevLocalVx: 0,
    prevLocalVz: 0,
    hasPrevVel: false,
    pitch: 0,
    pitchVel: 0,
    roll: 0,
    rollVel: 0,
    baseLagYaw: 0,
    baseLagVel: 0,
    squatCurrent: 0,
    squatTarget: 0,
    leverCurrent: 0,
    leverTarget: 0,
    fanAngle: 0,
    overheat: 0,
    damageFlash: 0,
    poiseBreak: false,
    preShatterStress: 0,
    manualPitch: 0,
    manualRoll: 0,
    hasManualTilt: false,
    victoryYaw: 0,
    victoryRecline: 0,
    victoryActive: false,
    driftActive: false,
    driftIntensity: 0,
    driftBank: 0,
    driftSlipYaw: 0,
    driftUnderglow: 0,
    currentBankAngle: 0,
    sparkAccum: 0,
    casterYaw: casterFork.map((f) => f.rotation.y),
    casterSpin: [0, 0, 0, 0, 0],
  };

  let shatterMode = 'intact';
  let shatterElapsed = 0;
  let shatterForce = 1.0;
  let shatterUpBoost = 1.0;
  let shatterSwirl = 0.8;
  let shatterFadeAfter = 4.5;

  function detachPiecesForShatter() {
    if (shatterMode !== 'intact') return;
    const pieces = ensureShatterPieces();

    // Move instanced wheelbase container into originShift for free-flying leg/caster debris
    originShift.add(baseInstContainer);
    originShift.updateMatrixWorld(true);
    const invOrigin = tmpMat4A.copy(originShift.matrixWorld).invert();

    // Hide batched intact upper throne & reveal 22-piece debris container
    mergedUpperGroup.visible = false;
    instMiniFans.visible = false;
    leverR.visible = false;
    baseEmeraldMesh.visible = false;
    shadowDisc.visible = false;
    fractureMesh.visible = false;
    debrisContainer.visible = true;

    for (const p of pieces) {
      if (!p.isBaseNode) {
        // Place temporarily under seatPivot to compute exact world matrix at shatter instant
        p.restParent.add(p.obj);
        p.obj.position.copy(p.restPos);
        p.obj.quaternion.copy(p.restQuat);
        p.obj.scale.copy(p.restScale);
        p.obj.updateMatrixWorld(true);
      }
      tmpMat4B.multiplyMatrices(invOrigin, p.obj.matrixWorld);
      tmpMat4B.decompose(p.launchOrigin, p.launchQuat, tmpScale);

      debrisContainer.add(p.obj);
      p.obj.position.copy(p.launchOrigin);
      p.obj.quaternion.copy(p.launchQuat);
      p.obj.scale.copy(tmpScale);
      p.obj.visible = true;

      const tangentX = -p.launchDir.z;
      const tangentZ = p.launchDir.x;
      p.vel.set(
        (p.launchDir.x * p.baseSpeed + tangentX * shatterSwirl * 2.2) * shatterForce,
        Math.max(1.4, p.launchDir.y * p.baseSpeed * 1.15) * shatterUpBoost * shatterForce,
        (p.launchDir.z * p.baseSpeed + tangentZ * shatterSwirl * 2.2) * shatterForce
      );
    }
    syncBaseInstances();
  }

  function stepShatterLive(dt) {
    shatterElapsed += dt;
    const gravity = -14.8;
    const pieces = ensureShatterPieces();

    if (shatterElapsed < 0.55) {
      const ft = shatterElapsed / 0.55;
      ruptureFlash.visible = true;
      ruptureFlash.scale.setScalar(0.5 + ft * 4.4);
      ruptureMat.opacity = Math.pow(1 - ft, 1.8) * 0.92;

      ruptureRing.visible = true;
      ruptureRing.scale.setScalar(0.6 + ft * 9.5);
      ruptureRingMat.opacity = Math.pow(1 - ft, 1.4) * 0.85;
    } else {
      ruptureFlash.visible = false;
      ruptureRing.visible = false;
    }

    underglowMat.opacity = Math.max(0, 0.55 * (1 - shatterElapsed / 1.4));

    for (const p of pieces) {
      p.vel.y += gravity * dt;
      p.obj.position.addScaledVector(p.vel, dt);

      const minY = floorY + p.radius;
      if (p.obj.position.y < minY) {
        p.obj.position.y = minY;
        if (p.vel.y < -0.6) {
          p.vel.y = -p.vel.y * 0.42;
          p.vel.x *= 0.72;
          p.vel.z *= 0.72;
        } else {
          p.vel.y = 0;
          p.vel.x *= Math.max(0, 1 - dt * 5.2);
          p.vel.z *= Math.max(0, 1 - dt * 5.2);
        }
      }

      const speedMag = p.vel.length();
      if (speedMag > 0.15) {
        const spinStep = p.spinRate * dt * clamp(speedMag / 3.0, 0.15, 1.25);
        tmpQuatA.setFromAxisAngle(p.spinAxis, spinStep);
        p.obj.quaternion.premultiply(tmpQuatA);
      }

      if (shatterFadeAfter > 0 && shatterElapsed > shatterFadeAfter) {
        const fadeT = clamp((shatterElapsed - shatterFadeAfter) / 1.2, 0, 1);
        const s = Math.max(0.0001, 1 - fadeT);
        p.obj.scale.setScalar(s);
        p.obj.visible = fadeT < 0.99;
      }
    }

    syncBaseInstances();
  }

  function applyShatterScrub(progress) {
    const t = clamp(progress, 0, 1);

    // If triggerShatter() already fired (e.g., @84 scene-phase2.js triggers at 3.55s then
    // scrubs postShatterT from 0 -> 1 over 3.55..4.55s), NEVER un-shatter the chair!
    const alreadyDetached = shatterMode === 'live' || shatterMode === 'scrub';

    if (!alreadyDetached) {
      if (t <= 0.001) {
        setPreShatterStress(0);
        return;
      }
      if (t < 0.18) {
        const preT = t / 0.18;
        setPreShatterStress(preT);
        setOverheat(0.55 + preT * 0.45);
        const jitter = preT * preT * 0.022;
        chairBody.position.set(
          Math.sin(t * 420) * jitter,
          Math.cos(t * 370) * jitter * 0.6,
          Math.sin(t * 510) * jitter
        );
        ruptureFlash.visible = preT > 0.45;
        ruptureFlash.scale.setScalar(0.25 + (preT - 0.45) * 1.4);
        ruptureMat.opacity = Math.max(0, (preT - 0.45) * 1.6);
        ruptureRing.visible = false;
        syncBaseInstances();
        return;
      }
      chairBody.position.set(0, 0, 0);
      detachPiecesForShatter();
      emitSparkBurst(70, 2.0);
    }

    shatterMode = 'scrub';
    chairBody.position.set(0, 0, 0);

    const pieces = ensureShatterPieces();
    const expT = alreadyDetached ? t : (t - 0.18) / 0.82;
    const simTime = expT * 1.95;
    const gravity = -14.8;

    if (expT < 0.28) {
      const ft = expT / 0.28;
      ruptureFlash.visible = true;
      ruptureFlash.scale.setScalar(0.6 + ft * 4.2);
      ruptureMat.opacity = Math.pow(1 - ft, 1.6) * 0.95;
      ruptureRing.visible = true;
      ruptureRing.scale.setScalar(0.6 + ft * 10.0);
      ruptureRingMat.opacity = Math.pow(1 - ft, 1.3) * 0.88;
    } else {
      ruptureFlash.visible = false;
      ruptureRing.visible = false;
    }
    underglowMat.opacity = Math.max(0, 0.65 * (1 - expT * 1.5));

    for (const p of pieces) {
      p.obj.visible = true;
      let px = p.launchOrigin.x + p.vel.x * simTime;
      let pz = p.launchOrigin.z + p.vel.z * simTime;
      let py = p.launchOrigin.y + p.vel.y * simTime + 0.5 * gravity * simTime * simTime;

      const minY = floorY + p.radius;
      if (py < minY) {
        const a = 0.5 * gravity;
        const b = p.vel.y;
        const c = p.launchOrigin.y - minY;
        const disc = Math.max(0, b * b - 4 * a * c);
        const tHit = (-b - Math.sqrt(disc)) / (2 * a);
        const dtPost = Math.max(0, simTime - tHit);
        const vHitY = Math.abs(b + gravity * tHit) * 0.42;
        py = Math.max(minY, minY + vHitY * dtPost + 0.5 * gravity * dtPost * dtPost);
        px = p.launchOrigin.x + p.vel.x * (tHit + dtPost * 0.68);
        pz = p.launchOrigin.z + p.vel.z * (tHit + dtPost * 0.68);
      }

      p.obj.position.set(px, py, pz);
      tmpQuatA.setFromAxisAngle(p.spinAxis, p.spinRate * simTime * 0.85);
      p.obj.quaternion.copy(tmpQuatA).multiply(p.launchQuat);

      const scaleFade = expT > 0.86 ? Math.max(0.001, 1 - (expT - 0.86) / 0.14) : 1.0;
      p.obj.scale.copy(p.restScale).multiplyScalar(scaleFade);
    }

    syncBaseInstances();
  }

  function updateSparks(dt) {
    let anyActive = false;
    const gravity = -11.5;

    for (let i = 0; i < MAX_SPARKS; i++) {
      const s = sparks[i];
      if (!s.active) continue;

      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        sparkMesh.setMatrixAt(i, zeroMatrix);
        continue;
      }

      anyActive = true;
      s.vel.y += gravity * dt;
      s.pos.addScaledVector(s.vel, dt);

      if (s.pos.y < floorY + 0.008) {
        s.pos.y = floorY + 0.008;
        s.vel.y = Math.abs(s.vel.y) * 0.48;
        s.vel.x *= 0.78;
        s.vel.z *= 0.78;
      }

      const lifeT = s.age / s.life;
      const fade = Math.max(0.05, 1 - lifeT);
      const speed = s.vel.length();

      sparkDummy.position.copy(s.pos);
      if (speed > 0.05) {
        tmpVecA.copy(s.pos).add(s.vel);
        sparkDummy.lookAt(tmpVecA);
      }
      const stretch = clamp(speed * 0.24, 0.4, 2.6) * s.size;
      sparkDummy.scale.set(fade * s.size, fade * s.size, stretch * fade);
      sparkDummy.updateMatrix();
      sparkMesh.setMatrixAt(i, sparkDummy.matrix);

      if (s.emeraldMix) {
        tmpColor.copy(sparkColorGold).lerp(sparkColorEmerald, clamp(lifeT * 1.4, 0, 1));
      } else {
        tmpColor.copy(sparkColorGold).lerp(sparkColorOrange, clamp(lifeT * 1.25, 0, 1));
      }
      sparkMesh.setColorAt(i, tmpColor);
    }

    sparkMesh.instanceMatrix.needsUpdate = true;
    if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
    sparkMesh.visible = anyActive;
  }

  // ==========================================================================
  // Public Reactive Hooks (@19, @23, @32, @84, @87)
  // ==========================================================================

  function setOverheat(value) {
    phys.overheat = clamp(Number(value) || 0, 0, 1);
  }

  function setDamageFlash(value) {
    phys.damageFlash = clamp(Number(value) || 0, 0, 1);
  }

  function setPoiseBreak(broken) {
    phys.poiseBreak = Boolean(broken);
  }

  function setTilt(pitchRad = 0, rollRad = 0) {
    phys.manualPitch = clamp(Number(pitchRad) || 0, -0.45, 0.45);
    phys.manualRoll = clamp(Number(rollRad) || 0, -0.45, 0.45);
    phys.hasManualTilt = true;
  }

  /**
   * Supports [-0.35 .. 1.0]: negative = over-pressurized lift (Pneumatic Floor Quake!),
   * positive = hydraulic squat compression.
   */
  function setPistonCompression(value) {
    phys.squatTarget = clamp(Number(value) || 0, -0.35, 1.0);
  }

  function actuateLever(value = 1) {
    phys.leverTarget = clamp(Number(value) || 0, 0, 1);
  }

  function setDriftState(cfg = {}) {
    if (!cfg || cfg.active === false) {
      phys.driftActive = false;
      phys.driftIntensity = 0;
      phys.driftBank = 0;
      phys.driftSlipYaw = 0;
      phys.driftUnderglow = 0;
      return;
    }
    phys.driftActive = true;
    phys.driftIntensity = clamp(cfg.intensity ?? 1.0, 0, 1.5);
    phys.driftBank = clamp(cfg.bankAngle ?? 0, -0.42, 0.42);
    phys.driftSlipYaw = clamp(cfg.slipYaw ?? 0, -1.2, 1.2);
    if (typeof cfg.squat === 'number') phys.squatTarget = clamp(cfg.squat, -0.35, 1.0);
    if (typeof cfg.underglowHeat === 'number') phys.driftUnderglow = clamp(cfg.underglowHeat, 0, 1);
    if (cfg.sparkBurst) {
      emitSparkBurst(
        Math.round(14 * clamp(Number(cfg.sparkBurst) || 1, 0.5, 3)),
        clamp(cfg.intensity ?? 1.2, 0.8, 2.2)
      );
    }
  }

  function emitSparkBurst(count = 16, intensity = 1.2, dirVec3 = null) {
    const n = clamp(Math.round(count), 1, MAX_SPARKS);
    const dir = dirVec3 ? extractVec3(dirVec3) : null;
    originShift.updateMatrixWorld(true);
    const invOrigin = tmpMat4A.copy(originShift.matrixWorld).invert();

    for (let i = 0; i < n; i++) {
      const cIdx = i % 5;
      sparkPoints[cIdx].getWorldPosition(tmpVecB);
      tmpVecB.applyMatrix4(invOrigin);

      const angle = sparkRand() * Math.PI * 2;
      const spd = (2.2 + sparkRand() * 4.5) * intensity;
      let vx = Math.cos(angle) * spd;
      let vy = (1.4 + sparkRand() * 3.6) * intensity;
      let vz = Math.sin(angle) * spd;

      if (dir) {
        vx = vx * 0.45 + dir.x * spd * 0.85;
        vy = Math.max(0.8, vy * 0.6 + dir.y * spd * 0.4);
        vz = vz * 0.45 + dir.z * spd * 0.85;
      }

      spawnOneSpark(
        tmpVecB.x,
        Math.max(floorY + 0.015, tmpVecB.y),
        tmpVecB.z,
        vx,
        vy,
        vz,
        intensity,
        0.42
      );
    }
  }

  function setPreShatterStress(value) {
    phys.preShatterStress = clamp(Number(value) || 0, 0, 1);
  }

  function triggerShatter(opts = {}) {
    if (shatterMode === 'live') return;
    // Normalize both multiplier-style (1.0..2.2) and m/s-style (e.g. 11.8 from scene-phase2.js)
    const rawForce = opts.force ?? 1.15;
    const rawUp = opts.upwardBoost ?? 1.15;
    const rawSwirl = opts.swirl ?? 0.9;
    shatterForce = rawForce > 3.5 ? clamp(rawForce / 7.5, 1.0, 2.1) : clamp(rawForce, 0.35, 2.2);
    shatterUpBoost = rawUp > 3.5 ? clamp(rawUp / 4.8, 0.9, 1.8) : clamp(rawUp, 0.35, 2.0);
    shatterSwirl = Math.abs(rawSwirl) > 3.0 ? clamp(rawSwirl / 3.2, -2.0, 2.0) : clamp(rawSwirl, -2.0, 2.0);
    shatterFadeAfter = opts.fadeAfterSec ?? 5.0;
    shatterElapsed = 0;
    detachPiecesForShatter();
    shatterMode = 'live';
    emitSparkBurst(72, 2.2);
  }

  function setShatterProgress(progress) {
    applyShatterScrub(progress);
  }

  function resetChair() {
    shatterMode = 'intact';
    shatterElapsed = 0;

    if (shatterPieces) {
      for (const p of shatterPieces) {
        if (p.isBaseNode) {
          p.restParent.add(p.obj);
          p.obj.position.copy(p.restPos);
          p.obj.quaternion.copy(p.restQuat);
          p.obj.scale.copy(p.restScale);
          p.obj.visible = true;
        } else if (p.obj.parent) {
          p.obj.parent.remove(p.obj);
        }
      }
    }

    base.add(baseInstContainer);
    debrisContainer.visible = false;
    mergedUpperGroup.visible = true;
    instMiniFans.visible = true;
    leverR.visible = true;
    baseEmeraldMesh.visible = true;
    shadowDisc.visible = true;
    ruptureFlash.visible = false;
    ruptureRing.visible = false;
    fractureMesh.visible = false;

    chairBody.position.set(0, 0, 0);
    bankPivot.position.set(0, 0, 0);
    bankPivot.rotation.set(0, 0, 0);
    chairBody.rotation.set(0, 0, 0);
    seatPivot.position.set(0, 0, 0);
    seatPivot.rotation.set(0, 0, 0);
    base.rotation.set(0, 0, 0);

    phys.overheat = 0;
    phys.damageFlash = 0;
    phys.poiseBreak = false;
    phys.preShatterStress = 0;
    phys.squatCurrent = 0;
    phys.squatTarget = 0;
    phys.leverCurrent = 0;
    phys.leverTarget = 0;
    phys.driftActive = false;
    phys.driftIntensity = 0;
    phys.driftBank = 0;
    phys.driftSlipYaw = 0;
    phys.driftUnderglow = 0;
    phys.currentBankAngle = 0;
    phys.victoryActive = false;
    phys.victoryYaw = 0;
    phys.victoryRecline = 0;
    phys.hasManualTilt = false;
    phys.pitch = 0;
    phys.pitchVel = 0;
    phys.roll = 0;
    phys.rollVel = 0;
    phys.baseLagYaw = 0;
    phys.baseLagVel = 0;
    // Clear any leftover drift/shatter sparks cleanly on rematch reset
    for (let i = 0; i < MAX_SPARKS; i++) {
      sparks[i].active = false;
      sparkMesh.setMatrixAt(i, zeroMatrix);
    }
    sparkMesh.instanceMatrix.needsUpdate = true;
    sparkMesh.visible = false;
    group.visible = true;
    syncBaseInstances();
  }

  function seatRider(riderGroup, opts = {}) {
    if (!riderGroup) return;
    if (shatterMode !== 'intact') resetChair();
    seatMount.add(riderGroup);
    riderGroup.position.set(opts.offsetX ?? 0, opts.hipOffsetY ?? 0, opts.forwardZ ?? 0);
    riderGroup.rotation.set(0, opts.yawOffset ?? 0, 0);
    if (typeof opts.recline === 'number') {
      phys.victoryRecline = clamp(opts.recline, -0.15, 0.35);
      phys.victoryActive = true;
    }
  }

  function unseatRider(riderGroup) {
    if (riderGroup && riderGroup.parent === seatMount) {
      seatMount.remove(riderGroup);
    }
  }

  function setVictorySwivel(yawRad = 0, reclineRad = 0.14) {
    phys.victoryActive = true;
    // Avoid double-rotating when caller (e.g. scene-defeat.js) already rotated chair.group.rotation.y!
    const groupAlreadyAtYaw = Math.abs(shortestAngleDelta(group.rotation.y || 0, Number(yawRad) || 0)) < 0.08;
    phys.victoryYaw = groupAlreadyAtYaw ? 0 : Number(yawRad) || 0;
    phys.victoryRecline = clamp(Number(reclineRad) || 0, -0.15, 0.35);

    // Apply immediately so cutscene frames without updateVisual() still show recline, spring squash & lever click!
    seatPivot.rotation.x = -phys.victoryRecline;
    seatPivot.rotation.y = phys.victoryYaw;
    const dropY = seatPivot.position.y;
    const springScaleY = clamp(1.0 + dropY / 0.19, 0.34, 1.30);
    coilSpring.scale.y = springScaleY;
    coilSpring.position.y = -0.265 + 0.09 * springScaleY;
    leverR.rotation.z = Math.abs(dropY) > 0.01 ? -0.28 : 0;
  }

  function getWorldPos(outVec3) {
    const out = outVec3 || new THREE.Vector3();
    group.getWorldPosition(out);
    return out;
  }

  function getCasterWorldPositions() {
    group.updateMatrixWorld(true);
    return sparkPoints.map((pt) => pt.getWorldPosition(new THREE.Vector3()));
  }

  // ==========================================================================
  // Main Per-Frame Visual & Kinematics Update: updateVisual(dt, state)
  // ==========================================================================
  const cEmeraldIdle = new THREE.Color(0x28d800);
  const cEmeraldHot = new THREE.Color(0x66ff33);
  const cOverclockAmber = new THREE.Color(0xff7a1f);
  const cDamageRed = new THREE.Color(0xff2a4b);
  const cStressWhite = new THREE.Color(0xd8ffbe);
  const cWorkA = new THREE.Color();
  const cWorkB = new THREE.Color();

  function updateVisual(rawDt = 0.016, state = null) {
    const dt = clamp(Number(rawDt) || 0.016, 0.0001, 0.1);
    phys.time += dt;

    updateSparks(dt);

    if (shatterMode === 'live') {
      stepShatterLive(dt);
      return;
    }
    if (shatterMode === 'scrub') {
      return;
    }

    let localVx = 0;
    let localVz = 0;
    let angularVel = 0;
    let stateHeat = phys.overheat;
    let stateSquat = phys.squatTarget;
    let stateDrift = phys.driftIntensity;
    let stateBank = phys.driftBank;
    let stateSlipYaw = phys.driftSlipYaw;
    let stateUnderglow = phys.driftUnderglow;
    let hitstopTimer = 0;
    let flinchTimer = 0;
    let hpRatio = 1.0;

    if (state && typeof state === 'object') {
      if (state.localVel) {
        const lv = extractVec3(state.localVel);
        localVx = lv.x;
        localVz = lv.z;
      } else if (state.vel || state.velocity) {
        const wv = extractVec3(state.vel || state.velocity);
        const yaw = Number(state.yaw ?? group.rotation.y) || 0;
        const c = Math.cos(yaw);
        const s = Math.sin(yaw);
        localVx = wv.x * c - wv.z * s;
        localVz = wv.x * s + wv.z * c;
      }

      angularVel = Number(state.angularVel ?? state.yawVel ?? state.spinSpeed ?? 0) || 0;

      if (typeof state.heat === 'number') stateHeat = Math.max(stateHeat, clamp(state.heat > 1 ? state.heat / 100 : state.heat, 0, 1));
      if (typeof state.overclock === 'number') stateHeat = Math.max(stateHeat, clamp(state.overclock, 0, 1));
      if (typeof state.overheat === 'number') stateHeat = Math.max(stateHeat, clamp(state.overheat, 0, 1));
      if (typeof state.underglowHeat === 'number') stateUnderglow = Math.max(stateUnderglow, clamp(state.underglowHeat, 0, 1));

      if (typeof state.squat === 'number') stateSquat = clamp(state.squat, -0.35, 1.0);
      if (typeof state.pneumaticSquat === 'number') stateSquat = clamp(state.pneumaticSquat, -0.35, 1.0);
      if (typeof state.pistonCompression === 'number') stateSquat = clamp(state.pistonCompression, -0.35, 1.0);

      if (typeof state.driftIntensity === 'number') stateDrift = Math.max(stateDrift, clamp(state.driftIntensity, 0, 1.5));
      if (typeof state.driftBank === 'number') stateBank = state.driftBank;
      if (typeof state.driftSlipYaw === 'number') stateSlipYaw = state.driftSlipYaw;
      if (state.isDrifting) stateDrift = Math.max(stateDrift, 0.85);
      if (state.casterSparkBurst || state.sparkBurst) {
        emitSparkBurst(12, clamp(Number(state.casterSparkBurst || state.sparkBurst) || 1.2, 0.8, 2.2));
      }

      hitstopTimer = Math.max(0, Number(state.hitstopTimer) || 0);
      flinchTimer = Math.max(0, Number(state.flinchTimer) || 0);

      if (typeof state.hpRatio === 'number') {
        hpRatio = state.hpRatio;
      } else if (typeof state.hp === 'number' && typeof state.maxHp === 'number' && state.maxHp > 0) {
        hpRatio = state.hp / state.maxHp;
      }

      if (typeof state.poiseBroken === 'boolean') phys.poiseBreak = state.poiseBroken;
      if (typeof state.damageFlash === 'number') phys.damageFlash = Math.max(phys.damageFlash, clamp(state.damageFlash, 0, 1));

      if (state.attackPhase === 'windup' || state.attackPhase === 'hold') {
        const p = clamp(Number(state.attackPhaseProgress ?? state.holdProgress ?? 0.5), 0, 1);
        stateHeat = Math.max(stateHeat, 0.35 + p * 0.45);
      } else if (state.attackPhase === 'active') {
        stateHeat = Math.max(stateHeat, 0.72);
      }
    }

    let effectiveStress = phys.preShatterStress;
    if (hpRatio > 0.49 && hpRatio < 0.64) {
      const lowHpStress = clamp((0.64 - hpRatio) / 0.14, 0, 1);
      effectiveStress = Math.max(effectiveStress, lowHpStress * 0.85);
    }

    let accelX = 0;
    let accelZ = 0;
    if (phys.hasPrevVel) {
      accelX = clamp((localVx - phys.prevLocalVx) / dt, -26, 26);
      accelZ = clamp((localVz - phys.prevLocalVz) / dt, -26, 26);
    }
    phys.prevLocalVx = localVx;
    phys.prevLocalVz = localVz;
    phys.hasPrevVel = true;

    const linearSpeed = Math.hypot(localVx, localVz);

    const idleBreathPitch = Math.sin(phys.time * 1.9) * 0.010;
    const idleBreathRoll = Math.cos(phys.time * 1.35) * 0.007;

    let targetPitch = -accelZ * 0.011 - localVz * 0.012 + idleBreathPitch;
    let targetRoll = accelX * 0.014 + clamp(angularVel * linearSpeed * 0.008, -0.18, 0.18) + idleBreathRoll;

    if (phys.hasManualTilt) {
      targetPitch = phys.manualPitch;
      targetRoll = phys.manualRoll;
    }
    if (phys.victoryActive) {
      targetPitch = -phys.victoryRecline;
      targetRoll = 0;
    }
    if (phys.poiseBreak) {
      targetPitch += 0.18;
      targetRoll += Math.sin(phys.time * 9.5) * 0.10;
    }

    targetPitch = clamp(targetPitch, -0.34, 0.34);
    targetRoll = clamp(targetRoll, -0.34, 0.34);

    const springK = 48.0;
    const damping = 9.5;
    phys.pitchVel += ((targetPitch - phys.pitch) * springK - phys.pitchVel * damping) * dt;
    phys.pitch += phys.pitchVel * dt;
    phys.rollVel += ((targetRoll - phys.roll) * springK - phys.rollVel * damping) * dt;
    phys.roll += phys.rollVel * dt;

    // --- Pneumatic Hydraulic Squat & Over-Pressurized Lift (-0.35..1.0) ---
    phys.squatCurrent = lerp(phys.squatCurrent, stateSquat, 1 - Math.exp(-14 * dt));
    const dropY = -phys.squatCurrent * 0.125;
    seatPivot.position.y = dropY;

    const springScaleY = clamp(1.0 + dropY / 0.19, 0.34, 1.30);
    coilSpring.scale.y = springScaleY;
    coilSpring.position.y = -0.265 + 0.09 * springScaleY;

    const leverGoal = Math.max(phys.leverTarget, Math.abs(phys.squatCurrent) > 0.25 ? 0.65 : 0);
    phys.leverCurrent = lerp(phys.leverCurrent, leverGoal, 1 - Math.exp(-18 * dt));
    leverR.rotation.z = -phys.leverCurrent * 0.32;

    // --- Seat Pivot Orientation + 5-Star Base Gyroscopic Lag ---
    seatPivot.rotation.x = phys.pitch;
    seatPivot.rotation.z = phys.roll;
    seatPivot.rotation.y = phys.victoryActive ? phys.victoryYaw : stateSlipYaw * 0.45;

    const targetBaseLag = clamp(-angularVel * 0.11, -0.65, 0.65);
    phys.baseLagVel += ((targetBaseLag - phys.baseLagYaw) * 32 - phys.baseLagVel * 7.5) * dt;
    phys.baseLagYaw += phys.baseLagVel * dt;
    base.rotation.y = phys.baseLagYaw;

    // --- Drift Outer-Caster Banking (@32 Caster Drift Bulldoze!) ---
    const desiredBank = clamp(stateBank, -0.38, 0.38);
    phys.currentBankAngle = lerp(phys.currentBankAngle, desiredBank, 1 - Math.exp(-12 * dt));
    if (Math.abs(phys.currentBankAngle) > 0.002) {
      const pivotSide = phys.currentBankAngle >= 0 ? -1 : 1;
      const pivotX = pivotSide * 0.34;
      bankPivot.position.set(pivotX, floorY, 0);
      bankPivot.rotation.z = phys.currentBankAngle;
      chairBody.position.set(-pivotX, -floorY, 0);
    } else {
      bankPivot.position.set(0, 0, 0);
      bankPivot.rotation.z = 0;
      chairBody.position.set(0, 0, 0);
    }

    // --- Hitstop Micro-Shake, Flinch Jolt & Pre-Shatter Tremor ---
    let shakeAmp = 0;
    if (hitstopTimer > 0) shakeAmp = Math.max(shakeAmp, 0.016);
    if (flinchTimer > 0) shakeAmp = Math.max(shakeAmp, clamp(flinchTimer * 0.08, 0, 0.024));
    if (effectiveStress > 0.1) shakeAmp = Math.max(shakeAmp, effectiveStress * effectiveStress * 0.014);

    if (shakeAmp > 0.0005) {
      chairBody.position.x += Math.sin(phys.time * 135) * shakeAmp;
      chairBody.position.y += Math.cos(phys.time * 165) * shakeAmp * 0.45;
      chairBody.position.z += Math.sin(phys.time * 190) * shakeAmp;
    }

    // --- Exact Per-Caster Kinematics (Velocity-Aligned Swivel + True Wheel Roll) ---
    const cosB = Math.cos(base.rotation.y);
    const sinB = Math.sin(base.rotation.y);
    const baseOmega = angularVel + phys.baseLagVel;

    for (let i = 0; i < 5; i++) {
      const off = casterLocalOffsets[i];
      const rx = off.x * cosB + off.z * sinB;
      const rz = -off.x * sinB + off.z * cosB;

      const cvx = localVx + baseOmega * rz;
      const cvz = localVz - baseOmega * rx;
      const cSpeed = Math.hypot(cvx, cvz);

      if (cSpeed > 0.08) {
        const bvx = cvx * cosB - cvz * sinB;
        const bvz = cvx * sinB + cvz * cosB;
        const targetForkYaw = Math.atan2(bvx, bvz);
        const deltaYaw = shortestAngleDelta(phys.casterYaw[i], targetForkYaw);
        const alignRate = clamp(cSpeed * 4.5, 6.0, 26.0);
        phys.casterYaw[i] += deltaYaw * (1 - Math.exp(-alignRate * dt));
        casterFork[i].rotation.y = phys.casterYaw[i];

        phys.casterSpin[i] += (cSpeed * dt) / WHEEL_RADIUS;
        casterWheel[i].rotation.x = phys.casterSpin[i];
      }
    }

    syncBaseInstances();

    // --- Automatic Caster Sparks on Drift / Fast Spin / Pre-Shatter ---
    const slipRate =
      Math.max(0, linearSpeed - 3.6) * 1.4 +
      Math.max(0, Math.abs(angularVel) - 2.6) * 2.1 +
      stateDrift * 14.0 +
      effectiveStress * 6.5;

    if (slipRate > 0.25) {
      phys.sparkAccum += slipRate * dt * 5.2;
      const emitN = Math.min(8, Math.floor(phys.sparkAccum));
      if (emitN > 0) {
        phys.sparkAccum -= emitN;
        originShift.updateMatrixWorld(true);
        const invOrigin = tmpMat4A.copy(originShift.matrixWorld).invert();
        for (let k = 0; k < emitN; k++) {
          const ci = Math.floor(sparkRand() * 5);
          sparkPoints[ci].getWorldPosition(tmpVecC);
          tmpVecC.applyMatrix4(invOrigin);

          const spread = 1.6 + stateDrift * 1.4;
          const svx = -localVx * 0.45 + (sparkRand() - 0.5) * spread * 2.2;
          const svy = 1.1 + sparkRand() * (2.2 + stateDrift * 1.8);
          const svz = -localVz * 0.45 + (sparkRand() - 0.5) * spread * 2.2;
          spawnOneSpark(
            tmpVecC.x,
            floorY + 0.016,
            tmpVecC.z,
            svx,
            svy,
            svz,
            0.85 + stateDrift * 0.75 + effectiveStress * 0.5,
            0.35 + stateHeat * 0.25
          );
        }
      }
    }

    // --- Reactive Emissives, Flowing Coolant Spine & Twin Spinning GPU Turbo-Fans! ---
    const heat = clamp(Math.max(stateHeat, stateUnderglow * 0.8, effectiveStress * 0.9), 0, 1);
    // The beat is added up: time times a changing speed raced through whole turns whenever the heat moved
    phys.pulsePhase = (phys.pulsePhase || 0) + dt * (3.2 + heat * 5.0);
    const pulse = 0.88 + 0.12 * Math.sin(phys.pulsePhase);
    // Out of balance: the chair's lights dim and breathe, they don't strobe
    phys.poiseDim = (phys.poiseDim ?? 0) + ((phys.poiseBreak ? 1 : 0) - (phys.poiseDim ?? 0)) * Math.min(1, dt * 7);
    const poiseFlicker = 1.0 - phys.poiseDim * (0.35 + 0.2 * Math.sin(phys.time * 7));

    const fanRpm = 3.8 + heat * 26.0 + stateDrift * 12.0 + Math.min(8, linearSpeed);
    phys.fanAngle += fanRpm * dt;
    updateMiniFansMatrices(phys.fanAngle);

    if (circuitTex) {
      circuitTex.offset.y = (circuitTex.offset.y - dt * (0.28 + heat * 1.65)) % 1;
    }

    cWorkA.copy(cEmeraldIdle).lerp(cEmeraldHot, clamp(heat * 1.4, 0, 1));
    if (heat > 0.65) {
      cWorkA.lerp(cOverclockAmber, clamp((heat - 0.65) / 0.35, 0, 0.75));
    }
    if (effectiveStress > 0.4) {
      cWorkA.lerp(cStressWhite, clamp((effectiveStress - 0.4) * 0.9, 0, 0.55));
    }
    if (phys.poiseBreak) {
      cWorkA.lerp(cDamageRed, 0.55);
    }

    emeraldCoreMat.emissive.copy(cWorkA);
    emeraldCoreMat.emissiveIntensity = (1.35 + heat * 2.4 + effectiveStress * 1.5) * pulse * poiseFlicker;

    emeraldAccentMat.emissive.copy(cWorkA);
    emeraldAccentMat.emissiveIntensity = (1.15 + heat * 1.9 + stateDrift * 0.9) * pulse * poiseFlicker;

    const wheelHeat = clamp(
      stateDrift * 0.85 + Math.max(0, linearSpeed - 3.0) * 0.15 + Math.abs(angularVel) * 0.12,
      0,
      1
    );
    cWorkB.copy(cEmeraldHot).lerp(cOverclockAmber, wheelHeat * 0.85);
    wheelRimGlowMat.emissive.copy(cWorkB);
    wheelRimGlowMat.emissiveIntensity = 0.55 + wheelHeat * 2.6;

    copperMat.emissive.setRGB(0.24 + heat * 0.65, 0.07 + heat * 0.24, 0.02);
    copperMat.emissiveIntensity = 0.15 + heat * 1.15;

    underglowMat.color.copy(cWorkA);
    underglowMat.opacity = clamp(
      0.26 + heat * 0.38 + stateDrift * 0.25 + Math.max(0, phys.squatCurrent) * 0.18,
      0.15,
      0.88
    ) * poiseFlicker;
    const glowScale = 1.0 + heat * 0.24 + stateDrift * 0.22;
    underglowDisc.scale.set(glowScale, glowScale, 1);

    if (phys.damageFlash > 0.001) {
      const df = phys.damageFlash;
      brushedAlloyMat.emissive.copy(cDamageRed);
      brushedAlloyMat.emissiveIntensity = df * 0.95;
      leatherMat.emissive.copy(cDamageRed);
      leatherMat.emissiveIntensity = df * 0.45;
      phys.damageFlash = Math.max(0, phys.damageFlash - dt * 5.2);
    } else {
      brushedAlloyMat.emissiveIntensity = 0;
      leatherMat.emissiveIntensity = 0;
    }

    if (effectiveStress > 0.08) {
      fractureMesh.visible = true;
      fractureMat.opacity =
        clamp((effectiveStress - 0.08) * 1.1, 0, 0.95) * (0.9 + 0.1 * Math.sin(phys.time * 8));
    } else {
      fractureMesh.visible = false;
    }
  }

  function dispose() {
    for (const g of ownedGeos) g.dispose();
    for (const m of ownedMats) m.dispose();
    for (const t of ownedTex) t.dispose();
  }

  const parts = {
    base,
    starLegs,
    casters: casterWheel,
    casterForks: casterFork,
    casterWheels: casterWheel,
    piston: pistonGroup,
    stem: pistonGroup,
    coilSpring,
    seatPivot,
    seatMount,
    seat: seatAnchor,
    underChassis: underChassisAnchor,
    backrest: backrestAnchor,
    armrests: armrestsAnchor,
    armRestL,
    armRestR,
    leverR,
    miniFans: instMiniFans,
    sparkPoints,
    sparkAnchors: sparkPoints,
  };

  const joints = {
    root: group,
    base,
    casterFork,
    casterWheel,
    stem: pistonGroup,
    piston: pistonGroup,
    seatPivot,
    seatMount,
    seat: seatAnchor,
    backrest: backrestAnchor,
    armRestL,
    armRestR,
    leverR,
    sparkPoints,
    sparkAnchors: sparkPoints,
  };

  return {
    group,
    groundOrigin,
    SEAT_HEIGHT,
    seatHeight: SEAT_HEIGHT,
    WHEEL_RADIUS,
    BASE_RADIUS,
    groundOffsetY: groundOrigin ? 0 : -SEAT_HEIGHT,
    seatMount,
    riderMount: seatMount,
    parts,
    joints,
    updateVisual,
    update: updateVisual,
    setOverheat,
    setDamageFlash,
    setPoiseBreak,
    setTilt,
    setPistonCompression,
    setPneumaticSquat: setPistonCompression,
    actuateLever,
    setDriftState,
    emitSparkBurst,
    setPreShatterStress,
    triggerShatter,
    setShatterProgress,
    isShattered: () => shatterMode !== 'intact',
    resetChair,
    seatRider,
    mountRider: seatRider,
    unseatRider,
    setVictorySwivel,
    getWorldPos,
    getCasterWorldPositions,
    setVisible: (v) => {
      group.visible = Boolean(v);
    },
    dispose,
  };
}

export default createChairModel;
