/**
 * src/arena/zones/zone-01-exec-desk.js
 * Zone 01 (NORTH, Y = 0..5.52m, Z = -17.2..-23.6m, X = -9.4..+9.4m):
 *   1. Cantilevered Triangular Obsidian Monolith Executive Desk (6-wedge destructible slab
 *      exposing 135 kW copper busbars & glowing emerald liquid-coolant conduits on shatter!)
 *   2. Knockable Executive Props: Floating iridescent 300mm Golden Silicon Wafer in magnetic
 *      cradle, angled Smart-Glass Layoff Slate, $4.2T Prism Trophy, brass Founder Nameplate,
 *      Espresso Demitasse & Keynote Clicker.
 *   3. Sweeping Curved Left/Right $VRDT Wing OLED Monitors (axis-less hockey-stick valuation
 *      chart & 60-direct-reports telemetry; individually crack & glitch when hit) + Panoramic
 *      Curved $VRDT Overhead Stock Ticker Crown (Y = 4.66..5.44m, cleanly below @2's floating
 *      3D WorkLink Jumbotron LED Wall at Y = 5.85..12.05m!).
 *   4. Curved Museum-Lit Glass Vault of 12 Identical Glossy Quilted Black Biker Leather Jackets
 *      with deadpan brass placards, volumetric tungsten->emerald spotlight cones, individually
 *      shatterable glass vitrines, ballistic glass shards, AND Secret Prototype Jacket #13
 *      ("Emerald Fiber-Weave") rising from the hidden Center Prism Archway if all 12 break!
 *
 * Pure Native ESM (.js), ZERO top-level Three.js import (100% headless Node safe!).
 * Budget: 12 draw calls (<= 14), ~15k triangles (<= 20k), 0 extra real lights, 0 per-frame GC.
 */

export const ZONE_ID = 'zone-01-exec-desk';
export const ZONE_NAME = 'North Executive Sanctum, Curved $VRDT Ticker & 12-Jacket Glass Vault';

/**
 * Pure-sim destructible descriptors aligned with src/arena/arena-layout.js & src/contracts/arena.js.
 */
export const ZONE_PROPS = Object.freeze([
  { id: 'north-exec-desk', zoneId: ZONE_ID, kind: 'desk', x: 0, y: 0, z: -18.5, radius: 2.8, height: 1.0, maxHp: 180, blocksMovement: false, interactiveEffect: null },
  { id: 'north-ticker-monitors', zoneId: ZONE_ID, kind: 'monitor', x: 0, y: 0, z: -18.9, radius: 2.2, height: 2.1, maxHp: 90, blocksMovement: false, interactiveEffect: 'glass_shatter' },
  { id: 'north-jacket-vault-left', zoneId: ZONE_ID, kind: 'glass_case', x: -5.2, y: 0, z: -20.2, radius: 2.0, height: 4.2, maxHp: 80, blocksMovement: false, interactiveEffect: 'jacket_scatter' },
  { id: 'north-jacket-vault-center', zoneId: ZONE_ID, kind: 'glass_case', x: 0, y: 0, z: -21.2, radius: 2.2, height: 4.2, maxHp: 80, blocksMovement: false, interactiveEffect: 'jacket_scatter' },
  { id: 'north-jacket-vault-right', zoneId: ZONE_ID, kind: 'glass_case', x: 5.2, y: 0, z: -20.2, radius: 2.0, height: 4.2, maxHp: 80, blocksMovement: false, interactiveEffect: 'jacket_scatter' },
]);

const JACKET_PLACARDS = Object.freeze([
  { num: '01', title: "KEYPULSE '16", sub: 'CLASSIC CAFE-RACER' },
  { num: '02', title: "KEYPULSE '18", sub: 'SLIGHTLY DARKER BLACK' },
  { num: '03', title: "KEYPULSE '20", sub: 'KITCHEN OVEN EDITION' },
  { num: '04', title: "KEYPULSE '21", sub: 'DIGITAL TWIN (CGI)' },
  { num: '05', title: "KEYPULSE '22", sub: 'MATTE CALFSKIN' },
  { num: '06', title: "KEYPULSE '23", sub: 'SILICON-STITCH QUILT' },
  { num: '07', title: "KEYPULSE '24", sub: 'GLOSSY SCALE EDITION' },
  { num: '08', title: "KEYPULSE '25", sub: 'LIQUID-COOLED LINING' },
  { num: '09', title: "KEYPULSE '26", sub: 'THERMAL-WEAVE' },
  { num: '10', title: 'ALL-HANDS', sub: 'IDENTICAL BACKUP #1' },
  { num: '11', title: 'BOARD SYNC', sub: 'ABSENCE OF CHOICE' },
  { num: '12', title: '$10T SPARE', sub: 'EMERGENCY BACKUP #2' },
]);

// ---------------------------------------------------------------------------
// GEOMETRY UTILITIES (ZERO EXTERNAL ADDON IMPORTS, STRICT FINITE VERTEX CHECK)
// ---------------------------------------------------------------------------

function mergeGeometries(THREE, geos) {
  const normalized = [];
  let totalVerts = 0;

  for (let i = 0; i < geos.length; i++) {
    const src = geos[i];
    if (!src) continue;
    const g = src.index ? src.toNonIndexed() : src;
    if (!g.attributes.normal) g.computeVertexNormals();
    const posAttr = g.attributes.position;
    if (!posAttr) continue;
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(posAttr.count * 2), 2));
    }
    normalized.push(g);
    totalVerts += posAttr.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let vOffset = 0;
  for (let i = 0; i < normalized.length; i++) {
    const g = normalized[i];
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    const count = p.count;

    for (let j = 0; j < count; j++) {
      const idx3 = (vOffset + j) * 3;
      const idx2 = (vOffset + j) * 2;
      const px = p.getX(j);
      const py = p.getY(j);
      const pz = p.getZ(j);
      const nx = n.getX(j);
      const ny = n.getY(j);
      const nz = n.getZ(j);
      const ux = u.getX(j);
      const uy = u.getY(j);

      positions[idx3] = Number.isFinite(px) ? px : 0;
      positions[idx3 + 1] = Number.isFinite(py) ? py : 0;
      positions[idx3 + 2] = Number.isFinite(pz) ? pz : 0;
      normals[idx3] = Number.isFinite(nx) ? nx : 0;
      normals[idx3 + 1] = Number.isFinite(ny) ? ny : 1;
      normals[idx3 + 2] = Number.isFinite(nz) ? nz : 0;
      uvs[idx2] = Number.isFinite(ux) ? ux : 0;
      uvs[idx2 + 1] = Number.isFinite(uy) ? uy : 0;
    }
    vOffset += count;
    if (g !== geos[i]) g.dispose();
  }

  for (let i = 0; i < geos.length; i++) {
    if (geos[i]) geos[i].dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.computeBoundingSphere();
  return out;
}

function remapUVs(geo, u0, v0, u1, v1) {
  const uv = geo.attributes.uv;
  if (!uv) return geo;
  const du = u1 - u0;
  const dv = v1 - v0;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + uv.getX(i) * du, v0 + uv.getY(i) * dv);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Concave cylindrical North panel (-Z) facing arena center (+Z).
 * Front-facing CCW winding; U runs left(-X)->right(+X), V runs bottom->top.
 */
function buildCurvedNorthPanel(THREE, opts) {
  const {
    radius,
    thetaStart,
    thetaEnd,
    yBottom,
    yTop,
    segsX = 16,
    segsY = 2,
    uMin = 0,
    uMax = 1,
    vMin = 0,
    vMax = 1,
    tiltRad = 0,
    centerZ = 0,
  } = opts;

  const yMid = (yBottom + yTop) * 0.5;
  const height = yTop - yBottom;
  const cols = segsX + 1;
  const rows = segsY + 1;

  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices = [];

  for (let r = 0; r < rows; r++) {
    const s = r / segsY;
    const dyLocal = (s - 0.5) * height;
    const y = yMid + dyLocal * Math.cos(tiltRad);
    const effR = radius - dyLocal * Math.sin(tiltRad);
    const v = vMin + (vMax - vMin) * s;

    for (let c = 0; c < cols; c++) {
      const t = c / segsX;
      const theta = thetaStart + (thetaEnd - thetaStart) * t;
      const x = effR * Math.sin(theta);
      const z = centerZ - effR * Math.cos(theta);
      const u = uMin + (uMax - uMin) * t;

      const idx = r * cols + c;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let r = 0; r < segsY; r++) {
    for (let c = 0; c < segsX; c++) {
      const i00 = r * cols + c;
      const i10 = i00 + 1;
      const i01 = i00 + cols;
      const i11 = i01 + 1;
      indices.push(i00, i10, i11);
      indices.push(i00, i11, i01);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Thick beveled curved architectural arc slab at North (-Z).
 */
function buildCurvedArchBeam(THREE, radiusInner, radiusOuter, thetaStart, thetaEnd, yBottom, yTop, segs = 16) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const th = thetaStart + (thetaEnd - thetaStart) * (i / segs);
    const x = radiusOuter * Math.sin(th);
    const y = radiusOuter * Math.cos(th);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const th = thetaStart + (thetaEnd - thetaStart) * (i / segs);
    const x = radiusInner * Math.sin(th);
    const y = radiusInner * Math.cos(th);
    shape.lineTo(x, y);
  }
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: yTop - yBottom,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 1,
    curveSegments: 1,
  });
  extrude.rotateX(-Math.PI * 0.5);
  extrude.translate(0, yBottom, 0);
  return extrude;
}

/**
 * Chamfered triangular obsidian wedge for the 6-piece destructible Executive Desk slab.
 */
function buildDeskWedgeGeometry(THREE) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.58);
  shape.lineTo(-0.56, -0.44);
  shape.lineTo(0.56, -0.44);
  shape.closePath();

  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.022,
    bevelSegments: 1,
  });
  g.rotateX(-Math.PI * 0.5);
  g.center();
  return g;
}

/**
 * High-craft procedural café-racer quilted biker leather jacket mounted on a bust (~680 tris).
 * Clamped hNorm guarantees strictly finite vertices (zero NaNs!).
 */
function buildBikerJacketGeometry(THREE) {
  const parts = [];

  // 1. Sculpted athletic torso (tapered waist, broad chest, structured moto shoulders)
  const torso = new THREE.CylinderGeometry(0.24, 0.185, 0.62, 12, 4, false);
  const tp = torso.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    let x = tp.getX(i);
    const y = tp.getY(i);
    let z = tp.getZ(i);
    // Clamp to [0, 1] so negative floating-point epsilon NEVER produces NaN in Math.pow!
    const hNorm = Math.max(0, Math.min(1, (y + 0.31) / 0.62));
    const widthScale = 1.0 + 0.25 * Math.pow(hNorm, 1.35);
    const depthScale = 0.62 + 0.12 * Math.sin(hNorm * Math.PI);
    x *= widthScale;
    z *= depthScale;
    if (z > 0) z += 0.032 * Math.sin(hNorm * Math.PI);
    if (z > 0.05 && Math.abs(x) < 0.028) z -= 0.012;
    tp.setXYZ(i, x, y, z);
  }
  torso.computeVertexNormals();
  torso.translate(0, 0.02, 0);
  parts.push(torso);

  // 2. Quilted shoulder yoke & contoured moto shoulder caps
  const yoke = new THREE.BoxGeometry(0.59, 0.12, 0.27, 2, 1, 1);
  yoke.translate(0, 0.285, 0.004);
  parts.push(yoke);

  for (const side of [-1, 1]) {
    const cap = new THREE.SphereGeometry(0.115, 8, 6);
    cap.scale(0.96, 0.84, 1.06);
    cap.translate(side * 0.278, 0.265, 0.0);
    parts.push(cap);

    // Sculpted quilted shoulder pad strip
    const pad = new THREE.BoxGeometry(0.14, 0.032, 0.15);
    pad.rotateZ(side * -0.22);
    pad.translate(side * 0.21, 0.345, 0.0);
    parts.push(pad);

    // Upper sleeve
    const upper = new THREE.CylinderGeometry(0.088, 0.072, 0.34, 8, 1);
    upper.rotateZ(side * -0.18);
    upper.rotateX(0.06);
    upper.translate(side * 0.318, 0.10, 0.015);
    parts.push(upper);

    // Forearm sleeve with subtle tailored elbow angle
    const lower = new THREE.CylinderGeometry(0.070, 0.055, 0.30, 8, 1);
    lower.rotateZ(side * -0.09);
    lower.rotateX(-0.18);
    lower.translate(side * 0.354, -0.175, 0.055);
    parts.push(lower);

    // Zippered moto cuff ring
    const cuff = new THREE.CylinderGeometry(0.060, 0.056, 0.048, 8, 1);
    cuff.rotateZ(side * -0.09);
    cuff.rotateX(-0.18);
    cuff.translate(side * 0.364, -0.326, 0.082);
    parts.push(cuff);
  }

  // 3. Iconic popped café-racer band collar + asymmetric notched moto lapels
  const collar = new THREE.CylinderGeometry(0.114, 0.130, 0.098, 10, 1, true, -Math.PI * 0.85, Math.PI * 1.7);
  collar.rotateY(Math.PI);
  collar.translate(0, 0.368, -0.008);
  parts.push(collar);

  const lapelL = new THREE.BoxGeometry(0.098, 0.165, 0.025);
  lapelL.rotateZ(0.28);
  lapelL.rotateY(-0.22);
  lapelL.translate(-0.086, 0.242, 0.156);
  parts.push(lapelL);

  const lapelR = new THREE.BoxGeometry(0.098, 0.165, 0.025);
  lapelR.rotateZ(-0.28);
  lapelR.rotateY(0.22);
  lapelR.translate(0.086, 0.242, 0.156);
  parts.push(lapelR);

  // 4. Structured leather hem / belt waist band
  const hem = new THREE.CylinderGeometry(0.196, 0.202, 0.072, 10, 1);
  hem.scale(1.12, 1, 0.68);
  hem.translate(0, -0.292, 0.0);
  parts.push(hem);

  return mergeGeometries(THREE, parts);
}

// ---------------------------------------------------------------------------
// PROCEDURAL CANVAS TEXTURES (QUILTED LEATHER, VOLUMETRIC BEAMS, TICKER, PLAQUES)
// ---------------------------------------------------------------------------

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

function createProceduralLeatherMaps(THREE) {
  const bumpCanvas = makeCanvas(256, 256);
  const roughCanvas = makeCanvas(256, 256);
  if (!bumpCanvas || !roughCanvas) return {};

  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');

  bCtx.fillStyle = '#d8d8d8';
  bCtx.fillRect(0, 0, 256, 256);
  rCtx.fillStyle = '#3c3c3c'; // glossy ~0.24 leather sheen
  rCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    bCtx.fillRect(x, y, 2, 2);
  }

  bCtx.strokeStyle = '#1e1e1e';
  bCtx.lineWidth = 3;
  rCtx.strokeStyle = '#b0b0b0'; // ~0.69 matte stitch creases
  rCtx.lineWidth = 4;

  for (let d = -256; d <= 512; d += 32) {
    bCtx.beginPath();
    bCtx.moveTo(d, 0);
    bCtx.lineTo(d + 256, 256);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(d, 256);
    bCtx.lineTo(d + 256, 0);
    bCtx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(d, 0);
    rCtx.lineTo(d + 256, 256);
    rCtx.stroke();
    rCtx.beginPath();
    rCtx.moveTo(d, 256);
    rCtx.lineTo(d + 256, 0);
    rCtx.stroke();
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  roughnessMap.repeat.set(3, 3);
  return { bumpMap, roughnessMap };
}

function createVolumetricBeamTexture(THREE) {
  const c = makeCanvas(128, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.68)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.34)');
  grad.addColorStop(0.76, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  hGrad.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  hGrad.addColorStop(0.5, 'rgba(255,255,255,1.0)');
  hGrad.addColorStop(0.75, 'rgba(255,255,255,0.85)');
  hGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createPlacardAtlasTexture(THREE, inworldGraphics) {
  const c = makeCanvas(1024, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0d1015';
  ctx.fillRect(0, 0, 1024, 512);

  // Top strip (y = 0..128): Main Vault Arch Header Plaque
  let drewExternal = false;
  if (inworldGraphics && typeof inworldGraphics.getJacketVaultPlaqueTexture === 'function') {
    try {
      const ext = inworldGraphics.getJacketVaultPlaqueTexture();
      const img = ext && (ext.image || ext.canvas);
      if (img) {
        ctx.drawImage(img, 0, 0, 1024, 128);
        drewExternal = true;
      }
    } catch (_e) {
      drewExternal = false;
    }
  }
  if (!drewExternal) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 1024, 128);
    ctx.clip();
    ctx.scale(0.44, 1.0);
    const hdrW = 2327;
    const hdrGrad = ctx.createLinearGradient(0, 0, hdrW, 0);
    hdrGrad.addColorStop(0, '#0b0f14');
    hdrGrad.addColorStop(0.5, '#18222a');
    hdrGrad.addColorStop(1, '#0b0f14');
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(0, 0, hdrW, 128);

    ctx.strokeStyle = '#d4ae58';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 8, hdrW - 28, 112);

    ctx.strokeStyle = '#4cff1a';
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 16, hdrW - 52, 96);

    ctx.fillStyle = '#efd07e';
    ctx.font = 'bold 46px "Space Grotesk", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE SILICON ARCHIVE  //  QUILTED BLACK EDITION', hdrW * 0.5, 62);

    ctx.fillStyle = '#92f7ad';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText('"BLACK IS THE ABSENCE OF CHOICE."  —  12 IDENTICAL UNITS  •  CLIMATE LOCKED 68°F', hdrW * 0.5, 100);
    ctx.restore();
  }

  // Rows 1..3 (y = 128..512): 4 cols x 3 rows = 12 individual deadpan brass museum placards
  for (let i = 0; i < 12; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x0 = col * 256;
    const y0 = 128 + row * 128;

    ctx.fillStyle = '#11151b';
    ctx.fillRect(x0 + 4, y0 + 4, 248, 120);

    ctx.strokeStyle = '#d4ae58';
    ctx.lineWidth = 3;
    ctx.strokeRect(x0 + 8, y0 + 8, 240, 112);

    ctx.fillStyle = '#4cff1a';
    ctx.fillRect(x0 + 16, y0 + 18, 8, 24);

    const info = JACKET_PLACARDS[i];
    ctx.textAlign = 'left';
    ctx.fillStyle = '#eccb74';
    ctx.font = 'bold 25px "JetBrains Mono", monospace';
    ctx.fillText(`#${info.num}  ${info.title}`, x0 + 32, y0 + 42);

    ctx.fillStyle = '#dce6ef';
    ctx.font = '600 16px Inter, sans-serif';
    ctx.fillText(info.sub, x0 + 18, y0 + 78);

    ctx.fillStyle = '#68dc88';
    ctx.font = '13px "JetBrains Mono", monospace';
    ctx.fillText('VERDANT ARCHIVE  //  IDENTICAL', x0 + 18, y0 + 105);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Dynamic 1024x1024 $VRDT Ticker Crown + Left/Right Wing OLEDs + Desk Smart-Glass Layoff Slate.
 * Integrates @81's createStockTickerDisplay() if provided, with rich standalone live graphics.
 */
function createTickerAtlasController(THREE, inworldGraphics, renderer = null) {
  const c = makeCanvas(2048, 1024);
  if (!c) {
    return { texture: null, update() {}, dispose() {} };
  }
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  let externalTicker = null;
  if (inworldGraphics && typeof inworldGraphics.createStockTickerDisplay === 'function') {
    try {
      externalTicker = inworldGraphics.createStockTickerDisplay();
    } catch (_e) {
      externalTicker = null;
    }
  }

  // Sending all 2048x1024 pixels to the graphics chip ten times a second made the picture stutter.
  // Only the part of the screens that changed is drawn and sent.
  const part = (x, y, w, h) => {
    const canvas = makeCanvas(w, h);
    return { x, y, w, h, ctx: canvas.getContext('2d'), tex: new THREE.CanvasTexture(canvas), at: new THREE.Vector3(x, 1024 - y - h, 0), key: '' };
  };
  const PARTS = {
    top: part(0, 0, 2048, 280),
    tape: part(0, 190, 2048, 78),
    left: part(0, 288, 1024, 532),
    right: part(1024, 288, 1024, 532),
    scope: part(1080, 700, 916, 84),
    slate: part(0, 828, 2048, 196),
  };
  const canSend = typeof renderer?.copyTextureToTexture === 'function';
  let whole = true; // the first picture goes over in one piece
  let tick = 0;
  function send(p) {
    if (whole || !canSend) {
      tex.needsUpdate = true;
      return;
    }
    p.ctx.drawImage(c, p.x, p.y, p.w, p.h, 0, 0, p.w, p.h);
    renderer.copyTextureToTexture(p.tex, tex, null, p.at);
  }

  function drawCrackOverlay(x, y, w, h, severity, t) {
    if (severity <= 0.05) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const bandCount = Math.floor(4 + severity * 10);
    for (let i = 0; i < bandCount; i++) {
      const by = y + (((i * 97 + t * 2.5) % 100) / 100) * h;
      const bh = 3 + ((i * 13) % 10);
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(76,255,26,0.34)' : i % 3 === 1 ? 'rgba(255,42,75,0.32)' : 'rgba(8,10,14,0.78)';
      ctx.fillRect(x, by, w, bh);
    }

    const cx = x + w * 0.44;
    const cy = y + h * 0.46;
    ctx.strokeStyle = 'rgba(215,255,226,0.88)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 9; k++) {
      const ang = (k / 9) * Math.PI * 2 + 0.3;
      const len = (0.3 + (k % 3) * 0.25) * Math.min(w, h) * severity;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * len * 0.55, cy + Math.sin(ang) * len * 0.55);
      ctx.lineTo(cx + Math.cos(ang + 0.14) * len, cy + Math.sin(ang + 0.14) * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  function update(dt, model) {
    const t = model.elapsed;
    const isP2 = model.phase === 2 || model.phaseProgress > 0.5;
    const isVictory = model.mode === 'victory';
    const isDefeat = model.mode === 'defeat';
    const isDip = model.dipTimer > 0;
    const accent = isDip ? '#ff3352' : isP2 ? '#00ffd5' : '#4cff1a';
    const rem = Math.max(0, model.totalEmployees - model.defeatedCount);
    const W = 5688;
    const mood = `${isP2}|${isVictory}|${isDefeat}|${isDip}`;
    const changed = (p, key) => (p.key === key ? false : ((p.key = key), true));

    if (whole) {
      ctx.fillStyle = '#070a0e';
      ctx.fillRect(0, 0, 2048, 1024);
    }

    // -----------------------------------------------------------------------
    // 1. TOP BAND (y = 0..280): PANORAMIC CURVED $VRDT OVERHEAD TICKER CROWN
    //    Mapped to ~22.8:1 curved ribbon -> scale(0.36, 1.0) on 2048px = 5688px logical (1:1 crisp!)
    // -----------------------------------------------------------------------
    const paintTop = () => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 2048, 280);
    ctx.clip();
    ctx.scale(0.36, 1.0);

    const topGrad = ctx.createLinearGradient(0, 0, 0, 280);
    topGrad.addColorStop(0, isP2 ? '#071d1c' : '#08130d');
    topGrad.addColorStop(1, '#05080c');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 280);

    ctx.fillStyle = 'rgba(76,255,26,0.05)';
    for (let y = 0; y < 280; y += 8) ctx.fillRect(0, y, W, 2);

    ctx.fillStyle = accent;
    ctx.fillRect(0, 4, W, 7);
    ctx.fillRect(0, 269, W, 7);

    // Left Wall-Street Valuation Box
    ctx.fillStyle = '#0d151b';
    ctx.fillRect(60, 22, 1080, 158);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(60, 22, 1080, 158);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#cad8e4';
    ctx.font = 'bold 34px "Space Grotesk", Inter, sans-serif';
    ctx.fillText('VERDANT SILICON  ($VRDT)', 96, 66);

    ctx.fillStyle = accent;
    ctx.font = 'bold 72px "JetBrains Mono", monospace';
    ctx.fillText(`$${model.marketCapT.toFixed(2)}T`, 96, 144);

    const deltaSign = isDip ? '▼ -1.5% KEY-MAN RISK!' : `▲ +${model.pctGain.toFixed(1)}% SYNERGY`;
    ctx.fillStyle = isDip ? '#ff4a66' : '#6bff7a';
    ctx.font = 'bold 34px "JetBrains Mono", monospace';
    ctx.fillText(deltaSign, 510, 138);

    // Center Live Reactive Event Headline
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'bold 54px "Space Grotesk", Inter, sans-serif';
    let headline = model.headline;
    if (isVictory) headline = 'HEADCOUNT: 1  //  YOU ARE THE ONLY ONE HERE.';
    else if (isDefeat) headline = 'NEW LEADERSHIP DETECTED  //  $VRDT +12.4% ON CHAIR TRANSITION';
    else if (model.secretUnlocked) headline = 'WARDROBE SINGULARITY  //  PROTOTYPE JACKET #13 DEPLOYED';
    else if (isP2) headline = 'OVERCLOCKED SINGULARITY  //  135 kW LIQUID COOLING ACTIVE';
    ctx.fillText(headline, 1230, 92, 3260);

    ctx.fillStyle = isP2 ? '#60ffee' : '#8fdca0';
    ctx.font = '600 32px "JetBrains Mono", monospace';
    ctx.fillText(
      `DIRECT REPORTS REMAINING: ${rem}/${model.totalEmployees}   •   4X PHANTOM-FRAME GEN: ON   •   T5T STATUS: OVERDUE`,
      1230,
      148,
      3260
    );

    // Right Live Status Badge
    ctx.fillStyle = '#0d151b';
    ctx.fillRect(4580, 22, 1040, 158);
    ctx.strokeStyle = isP2 ? '#00ffd5' : '#4cff1a';
    ctx.lineWidth = 4;
    ctx.strokeRect(4580, 22, 1040, 158);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cad8e4';
    ctx.font = 'bold 30px "JetBrains Mono", monospace';
    ctx.fillText(isP2 ? 'PENTHOUSE POWER DRAW' : 'ALL-HANDS BROADCAST', 5100, 74);
    ctx.fillStyle = accent;
    ctx.font = 'bold 54px "JetBrains Mono", monospace';
    ctx.fillText(isP2 ? '135,000 W' : `RUN #${model.runNumber}  •  LIVE`, 5100, 144);
    ctx.restore();
    };

    // Scrolling Wall-Street ticker tape (y = 194..264)
    const paintTape = () => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 190, 2048, 78);
    ctx.clip();
    ctx.scale(0.36, 1.0);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#091016';
    ctx.fillRect(0, 194, W, 70);
    let tape = isP2
      ? '  $VRDT $10.00T TARGET  ◆  THERMAL LIMIT: DISABLED  ◆  135 kW COPPER BUSBARS ONLINE  ◆  ONLY 1 OF 4 SLASHES IS REAL  ◆  THE MORE YOU CUT, THE MORE YOU SAVE  ◆  '
      : '  $VRDT ▲ STRONG BUY  ◆  "THE MORE YOU BUY, THE MORE YOU SAVE"  ◆  VTX 9090 FOUNDRY: SOLD OUT  ◆  60 DIRECT REPORTS, ZERO 1-ON-1s  ◆  SHIPPING AT SPEED OF LIGHT  ◆  ';
    if (model.runNumber >= 10) {
      tape = '  QA ANOMALY: BOX-HEAD SPEEDRUNNER SPOTTED ON ROOFTOP  ◆  ' + tape;
    } else if (model.runNumber >= 6) {
      tape = '  BUILDING OPS TICKET #409: STOP CASTER-DRIFTING ON IMPORTED OBSIDIAN  ◆  ' + tape;
    } else if (model.runNumber >= 3) {
      tape = '  COMPLIANCE AUDIT: 12 IDENTICAL LEATHER JACKETS EXPENSED AS R&D  ◆  ' + tape;
    }
    ctx.font = 'bold 38px "JetBrains Mono", monospace';
    ctx.fillStyle = isDip ? '#ff5c77' : accent;
    const scrollPx = (t * 210) % 2800;
    ctx.fillText(tape + tape + tape, -scrollPx, 244);
    ctx.restore();
    };

    // The three panels below are laid out 1024 wide on a 2048 wide canvas (2x sharper OLEDs!)
    // -----------------------------------------------------------------------
    // 2. BOTTOM-LEFT (0..512, 288..820): LEFT WING OLED ($VRDT HOCKEY STICK)
    // -----------------------------------------------------------------------
    const paintLeft = () => {
    ctx.save();
    ctx.scale(2.0, 1.0);
    ctx.save();
    ctx.fillStyle = '#0a1016';
    ctx.fillRect(8, 294, 496, 518);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 294, 496, 518);

    let drewExtWing = false;
    if (externalTicker && externalTicker.texture && externalTicker.texture.image) {
      try {
        ctx.drawImage(externalTicker.texture.image, 14, 300, 484, 210);
        drewExtWing = true;
      } catch (_e) {
        drewExtWing = false;
      }
    }

    ctx.textAlign = 'left';
    if (!drewExtWing) {
      ctx.fillStyle = accent;
      ctx.font = 'bold 29px "Space Grotesk", Inter, sans-serif';
      ctx.fillText('$VRDT VALUATION (NO Y-AXIS)', 28, 344);
      ctx.fillStyle = '#9bb0c4';
      ctx.font = '17px "JetBrains Mono", monospace';
      ctx.fillText('KEYPULSE SLIDE  //  4X PHANTOM-FRAME ADJUSTED', 28, 374);
    }

    // Iconic axis-less exponential hockey-stick bar chart
    const chartBaseY = 740;
    const bars = [
      { label: 'OTHER', h: 26, col: '#4a5564' },
      { label: 'Q1', h: 64, col: '#1f7a38' },
      { label: 'Q2', h: 116, col: '#249c45' },
      { label: 'Q3', h: 204, col: '#2ed155' },
      { label: 'NOW', h: Math.min(340, 260 + model.defeatedCount * 11 + (isP2 ? 45 : 0)), col: accent },
    ];
    for (let i = 0; i < bars.length; i++) {
      const bx = 42 + i * 88;
      const bw = 62;
      const bh = bars[i].h;
      ctx.fillStyle = bars[i].col;
      ctx.fillRect(bx, chartBaseY - bh, bw, bh);
      ctx.fillStyle = '#d4e2ee';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(bars[i].label, bx + bw * 0.5, chartBaseY + 28);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#73899e';
    ctx.font = '15px "JetBrains Mono", monospace';
    ctx.fillText('*Measured with 4x Phantom-Frame Gen on internal slides.', 28, 798);

    drawCrackOverlay(8, 294, 496, 518, model.leftMonitorCrack, t);
    ctx.restore();
    ctx.restore();
    };

    // -----------------------------------------------------------------------
    // 3. BOTTOM-RIGHT (512..1024, 288..820): RIGHT WING OLED (FLAT ORG & TELEMETRY)
    // -----------------------------------------------------------------------
    const paintRight = () => {
    ctx.save();
    ctx.scale(2.0, 1.0);
    ctx.save();
    ctx.fillStyle = '#0a1016';
    ctx.fillRect(520, 294, 496, 518);
    ctx.strokeStyle = isP2 ? '#00ffd5' : '#4cff1a';
    ctx.lineWidth = 3;
    ctx.strokeRect(520, 294, 496, 518);

    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    ctx.font = 'bold 28px "Space Grotesk", Inter, sans-serif';
    ctx.fillText('KEYPULSE EXECUTIVE TELEMETRY', 540, 344);

    // Ultra-flat org chart mini graphic: JETT -> 10 dimming boxes
    ctx.fillStyle = accent;
    ctx.fillRect(700, 370, 136, 42);
    ctx.fillStyle = '#05080c';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('JETT (CEO)', 768, 398);

    ctx.strokeStyle = 'rgba(76,255,26,0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const rx = 555 + i * 47;
      const ry = 468;
      const alive = i >= model.defeatedCount;
      ctx.beginPath();
      ctx.moveTo(768, 412);
      ctx.lineTo(rx + 14, ry);
      ctx.stroke();
      ctx.fillStyle = alive ? (i === model.defeatedCount ? '#f2c811' : '#32d964') : '#232830';
      ctx.fillRect(rx, ry, 28, 28);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#dce8f2';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.fillText(`ACTIVE 1-ON-1: ${model.empName || 'STANDBY'}`, 542, 545, 455);

    ctx.fillStyle = isP2 ? '#54ffea' : '#94e6a4';
    ctx.font = '20px "JetBrains Mono", monospace';
    ctx.fillText(`THERMAL LOAD: ${isP2 ? '135,000 W (LIQUID)' : '420 W (CHAIR CASTER)'}`, 542, 592);
    ctx.fillText(`VAULT CASES INTACT: ${12 - model.shatteredVitrines} / 12`, 542, 632);
    ctx.fillText(`RUN #${model.runNumber}  •  BOSS HP: ${Math.round(model.bossHpRatio * 100)}%`, 542, 672);
    ctx.restore();
    ctx.restore();
    };

    const paintScope = () => {
    ctx.save();
    ctx.scale(2.0, 1.0);
    // Live wattage oscilloscope
    ctx.fillStyle = '#121b22';
    ctx.fillRect(542, 704, 450, 74);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) {
      const wx = 548 + (i / 30) * 438;
      const amp = isP2 ? 26 : 12;
      const wy = 741 + Math.sin(t * (isP2 ? 5 : 3.5) + i * 0.65) * amp * Math.cos(i * 0.25);
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();
    ctx.restore();
    };

    const paintRightCracks = () => {
      if (model.rightMonitorCrack <= 0.05) return;
      ctx.save();
      ctx.scale(2.0, 1.0);
      drawCrackOverlay(520, 294, 496, 518, model.rightMonitorCrack, t);
      ctx.restore();
    };

    // -----------------------------------------------------------------------
    // 4. BOTTOM STRIP (0..1024, 828..1024): DESK SMART-GLASS LAYOFF SLATE
    // -----------------------------------------------------------------------
    const paintSlate = () => {
    ctx.save();
    ctx.scale(2.0, 1.0);
    ctx.fillStyle = '#06140e';
    ctx.fillRect(0, 828, 1024, 196);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 836, 1008, 180);

    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = 'bold 34px "Space Grotesk", Inter, sans-serif';
    ctx.fillText(
      isP2
        ? 'OVERCLOCK PROTOCOL  //  THERMAL LIMIT REMOVED'
        : isVictory
          ? 'RESTRUCTURING COMPLETE  //  ZERO DIRECT REPORTS'
          : 'ALL-HANDS ANNOUNCEMENT  //  EFFECTIVE IMMEDIATELY',
      512,
      896
    );
    ctx.fillStyle = '#cfe8d8';
    ctx.font = '24px "JetBrains Mono", monospace';
    ctx.fillText(
      isP2
        ? '"ONLY ONE OF THESE SLASHES IS REAL. THE OTHER THREE ARE AI-GENERATED."'
        : '"THE MORE HEADCOUNT WE CUT, THE MORE VALUE WE CREATE. PLEASE RETURN BADGES."',
      512,
      952,
      960
    );
    ctx.restore();
    };

    if (changed(PARTS.top, `${mood}|${model.marketCapT.toFixed(2)}|${model.pctGain.toFixed(1)}|${model.headline}|${model.secretUnlocked}|${rem}/${model.totalEmployees}|${model.runNumber}`)) {
      paintTop();
      paintTape();
      send(PARTS.top);
    } else {
      paintTape();
      send(PARTS.tape);
    }

    // The price chart on the left moves slowly, the flicker of a broken screen doesn't
    if (whole || tick % (model.leftMonitorCrack > 0.05 ? 2 : 4) === 0) {
      if (externalTicker && typeof externalTicker.update === 'function') {
        try {
          externalTicker.update(Math.min(0.5, dt * 4), model);
        } catch (_e) {
          // Non-fatal
        }
      }
      paintLeft();
      send(PARTS.left);
    }

    const broken = model.rightMonitorCrack > 0.05;
    if (changed(PARTS.right, `${mood}|${model.defeatedCount}|${model.empName}|${model.shatteredVitrines}|${model.runNumber}|${Math.round(model.bossHpRatio * 100)}|${broken ? Math.floor(tick / 2) : ''}`)) {
      paintRight();
      paintScope();
      paintRightCracks();
      send(PARTS.right);
    } else if (!broken && tick % 2 === 1) {
      paintScope();
      send(PARTS.scope);
    }

    if (changed(PARTS.slate, mood)) {
      paintSlate();
      send(PARTS.slate);
    }

    whole = false;
    tick++;
  }

  return {
    texture: tex,
    update,
    dispose() {
      tex.dispose();
      if (externalTicker && typeof externalTicker.dispose === 'function') {
        try {
          externalTicker.dispose();
        } catch (_e) {}
      }
    },
  };
}

// ---------------------------------------------------------------------------
// MAIN ZONE FACTORY (ArenaZone Interface — Strict Y = 0..5.52m, 12 Draw Calls)
// ---------------------------------------------------------------------------

export function createZone(ctx = {}) {
  const THREE = ctx.THREE || (typeof globalThis !== 'undefined' ? globalThis.THREE : null);
  if (!THREE) {
    throw new Error('[zone-01-exec-desk] ctx.THREE is required to build 3D visuals.');
  }

  const matsIn = ctx.materials || {};
  const inworldGraphics = ctx.inworldGraphics || null;
  const emit = typeof ctx.emit === 'function' ? ctx.emit : () => {};

  const group = new THREE.Group();
  group.name = ZONE_ID;

  const ownedGeometries = [];
  const ownedMaterials = [];
  const ownedTextures = [];

  function trackGeo(g) {
    ownedGeometries.push(g);
    return g;
  }
  function trackMat(m) {
    ownedMaterials.push(m);
    return m;
  }
  function trackTex(t) {
    if (t) ownedTextures.push(t);
    return t;
  }

  // -------------------------------------------------------------------------
  // MATERIAL RESOLUTION (Seamless bridge for @74 & @66 keys + rich fallbacks)
  // -------------------------------------------------------------------------
  const obsidianMat =
    matsIn.obsidianMarble ||
    matsIn.anodizedObsidian ||
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0f1319, roughness: 0.24, metalness: 0.25 }));

  const darkWalnutMat =
    matsIn.darkWalnut ||
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.46, metalness: 0.08 }));

  const titaniumMat =
    matsIn.brushedTitanium ||
    matsIn.darkTitanium ||
    trackMat(new THREE.MeshStandardMaterial({ color: 0x454e5b, roughness: 0.26, metalness: 0.88 }));

  // Neutral metallic instanced material so instanceColor drives Chrome, Copper, and Brass cleanly!
  const instancedMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.20,
      metalness: 0.92,
      roughnessMap: (matsIn.textures && matsIn.textures.titaniumRoughness) || null,
      envMapIntensity: 1.5,
    })
  );

  // Glossy Quilted Black Biker Leather Jacket material
  let jacketMat;
  if (matsIn.quiltedLeather && typeof matsIn.quiltedLeather.clone === 'function') {
    jacketMat = trackMat(matsIn.quiltedLeather.clone());
    jacketMat.color.setHex(0xffffff); // Tinted via instanceColor (#1..12 glossy jet-black, #13 emerald-weave!)
  } else {
    const leatherMaps = createProceduralLeatherMaps(THREE);
    trackTex(leatherMaps.bumpMap);
    trackTex(leatherMaps.roughnessMap);
    jacketMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.30,
        metalness: 0.08,
        clearcoat: 0.72,
        clearcoatRoughness: 0.22,
        bumpMap: leatherMaps.bumpMap || null,
        bumpScale: 0.018,
        roughnessMap: leatherMaps.roughnessMap || null,
        envMapIntensity: 1.55,
      })
    );
  }

  // Tempered Reflective Vault Glass (NO expensive transmission render pass!)
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb8e6dc,
      transparent: true,
      opacity: 0.26,
      roughness: 0.06,
      metalness: 0.18,
      envMapIntensity: 1.85,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // Iridescent 300mm Golden Silicon Wafer
  const waferMat =
    matsIn.goldenWafer ||
    matsIn.siliconWafer ||
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe6b84c,
        metalness: 0.94,
        roughness: 0.14,
        iridescence: 1.0,
        iridescenceIOR: 1.45,
        envMapIntensity: 1.75,
      })
    );

  // HDR Emissive Instanced Material (triggers selective UnrealBloomPass!)
  const emissiveInstMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
    })
  );

  // Volumetric Museum Spotlight Beam Material
  const beamTex = trackTex(createVolumetricBeamTexture(THREE));
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: beamTex || null,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  );

  // Scratch objects — ZERO per-frame allocations inside update()!
  const _dummy = new THREE.Object3D();
  const _col = new THREE.Color();

  // Architectural coordinates strictly inside North sector (Y = 0..5.52m, Z = -17.3..-23.6m)
  const VAULT_RADIUS = 22.85;
  const VAULT_GLASS_RADIUS = 22.12;
  const TICKER_RADIUS = 22.08;

  const VITRINE_ANGLES = [];
  for (let i = 0; i < 6; i++) {
    VITRINE_ANGLES.push(((-21.2 + i * 3.1) * Math.PI) / 180);
  }
  for (let i = 0; i < 6; i++) {
    VITRINE_ANGLES.push(((5.7 + i * 3.1) * Math.PI) / 180);
  }

  // -------------------------------------------------------------------------
  // DC 1: STATIC OBSIDIAN MARBLE ARCHITECTURE (MERGED, Y = 0..5.52m)
  // -------------------------------------------------------------------------
  {
    const parts = [];

    // Stepped curved executive dais plinth under desk & vault (Y = 0..0.055)
    parts.push(buildCurvedArchBeam(THREE, 17.5, 23.62, -0.435, 0.435, 0.0, 0.055, 20));

    // Executive Desk recessed obsidian prism pedestals (generous knee recess on North -Z side!)
    const pedL = new THREE.BoxGeometry(1.15, 0.72, 1.05);
    pedL.rotateY(0.42);
    pedL.translate(-1.55, 0.41, -18.42);
    parts.push(pedL);

    const pedR = new THREE.BoxGeometry(1.15, 0.72, 1.05);
    pedR.rotateY(-0.42);
    pedR.translate(1.55, 0.41, -18.42);
    parts.push(pedR);

    // Front triangular desk keel spine (South apex support)
    const keel = new THREE.CylinderGeometry(0.45, 0.62, 0.70, 3);
    keel.rotateY(Math.PI);
    keel.translate(0, 0.40, -17.85);
    parts.push(keel);

    // Curved Glass Jacket Vault lower museum plinth (Y = 0.05..0.52)
    parts.push(buildCurvedArchBeam(THREE, 21.88, 23.58, -0.415, 0.415, 0.05, 0.52, 22));

    // Curved Vault upper architectural canopy / cornice (Y = 4.24..4.62)
    parts.push(buildCurvedArchBeam(THREE, 21.82, 23.60, -0.42, 0.42, 4.24, 4.62, 22));

    // Curved rear obsidian vault backing wall (Y = 0.52..4.28)
    parts.push(buildCurvedArchBeam(THREE, 23.38, 23.66, -0.415, 0.415, 0.52, 4.28, 20));

    // Curved $VRDT Ticker Crown obsidian rear backing (Y = 4.62..5.48 — cleanly below @2's Jumbotron at Y=5.85!)
    parts.push(buildCurvedArchBeam(THREE, 22.14, 22.62, -0.405, 0.405, 4.62, 5.48, 20));

    // Center Prism Archway obsidian jambs framing Secret #13 niche
    for (const s of [-1, 1]) {
      const th = s * 0.072;
      const jamb = new THREE.BoxGeometry(0.42, 3.76, 1.35);
      jamb.rotateY(-th);
      jamb.translate(22.65 * Math.sin(th), 2.38, -22.65 * Math.cos(th));
      parts.push(jamb);
    }

    // Two Flanking North Prism Monolith Pedestal Buttresses (capped cleanly at Y = 5.50m!)
    for (const s of [-1, 1]) {
      const pylon = new THREE.CylinderGeometry(0.68, 0.88, 5.50, 3);
      pylon.rotateY(s * 0.35);
      pylon.translate(s * 8.65, 2.75, -20.85);
      parts.push(pylon);
    }

    // Wing Monitor curved obsidian back-shells (Left & Right Desk OLED housings)
    for (const s of [-1, 1]) {
      const shell = new THREE.BoxGeometry(1.72, 1.18, 0.09);
      shell.rotateY(-s * 0.56);
      shell.translate(s * 3.92, 1.54, -18.78);
      parts.push(shell);
    }

    const mesh = new THREE.Mesh(trackGeo(mergeGeometries(THREE, parts)), obsidianMat);
    mesh.name = 'north-obsidian-architecture';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // -------------------------------------------------------------------------
  // DC 2: DESTRUCTIBLE TRIANGULAR DESK SLAB WEDGES + OBSIDIAN DEBRIS (INSTANCED)
  // -------------------------------------------------------------------------
  const DESK_WEDGE_COUNT = 6;
  const RUBBLE_COUNT = 18;
  const deskInstGeo = trackGeo(buildDeskWedgeGeometry(THREE));
  const deskInstMesh = new THREE.InstancedMesh(deskInstGeo, obsidianMat, DESK_WEDGE_COUNT + RUBBLE_COUNT);
  deskInstMesh.name = 'north-destructible-desk-and-rubble';
  deskInstMesh.castShadow = true;
  deskInstMesh.receiveShadow = true;
  group.add(deskInstMesh);

  const deskWedges = [
    { home: [0, 0.85, -17.80], rotY: Math.PI, sx: 1.95, sy: 1.0, sz: 1.45, outer: true },
    { home: [0, 0.85, -18.58], rotY: 0, sx: 2.05, sy: 1.0, sz: 1.35, outer: false },
    { home: [-1.22, 0.85, -18.35], rotY: Math.PI, sx: 1.90, sy: 1.0, sz: 1.35, outer: true },
    { home: [1.22, 0.85, -18.35], rotY: Math.PI, sx: 1.90, sy: 1.0, sz: 1.35, outer: true },
    { home: [-2.36, 0.85, -18.78], rotY: 0.12, sx: 1.85, sy: 1.0, sz: 1.15, outer: true },
    { home: [2.36, 0.85, -18.78], rotY: -0.12, sx: 1.85, sy: 1.0, sz: 1.15, outer: true },
  ].map((w) => ({
    ...w,
    x: w.home[0],
    y: w.home[1],
    z: w.home[2],
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0,
    ry: w.rotY,
    rz: 0,
    vrx: 0,
    vry: 0,
    vrz: 0,
    launched: false,
    jitter: 0,
  }));

  const rubblePool = [];
  for (let i = 0; i < RUBBLE_COUNT; i++) {
    rubblePool.push({
      active: false,
      x: 0,
      y: -10,
      z: -20,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: 0,
      vry: 0,
      vrz: 0,
      scale: 0.25,
    });
  }

  // -------------------------------------------------------------------------
  // DC 3: WARM DARK WALNUT BIOPHILIC ARCHITECTURAL INLAYS (MERGED)
  // -------------------------------------------------------------------------
  {
    const parts = [];
    for (let i = 0; i < 12; i++) {
      const th = VITRINE_ANGLES[i];
      for (const sub of [-0.012, 0.0, 0.012]) {
        const a = th + sub;
        const slat = new THREE.BoxGeometry(0.085, 3.68, 0.075);
        slat.rotateY(-a);
        slat.translate(23.32 * Math.sin(a), 2.38, -23.32 * Math.cos(a));
        parts.push(slat);
      }
    }
    // Warm walnut underside executive desk fascia & monolith ribs
    const deskWood = new THREE.BoxGeometry(3.8, 0.14, 0.65);
    deskWood.translate(0, 0.72, -18.52);
    parts.push(deskWood);

    for (const s of [-1, 1]) {
      const rib = new THREE.BoxGeometry(0.24, 5.15, 0.42);
      rib.rotateY(s * 0.25);
      rib.translate(s * 8.15, 2.68, -20.55);
      parts.push(rib);
    }

    const mesh = new THREE.Mesh(trackGeo(mergeGeometries(THREE, parts)), darkWalnutMat);
    mesh.name = 'north-walnut-biophilic-inlays';
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // -------------------------------------------------------------------------
  // DC 4: BRUSHED TITANIUM STRUCTURAL FRAMING (MERGED, Y = 0..5.52m)
  // -------------------------------------------------------------------------
  {
    const parts = [];

    // 14 vertical brushed-titanium vitrine mullions separating all 12 glass cases
    for (let i = 0; i < 12; i++) {
      const thLeft = VITRINE_ANGLES[i] - 0.027;
      const mul = new THREE.BoxGeometry(0.065, 3.74, 0.14);
      mul.rotateY(-thLeft);
      mul.translate(VAULT_GLASS_RADIUS * Math.sin(thLeft), 2.38, -VAULT_GLASS_RADIUS * Math.cos(thLeft));
      parts.push(mul);
      if (i === 5 || i === 11) {
        const thRight = VITRINE_ANGLES[i] + 0.027;
        const mulEnd = new THREE.BoxGeometry(0.065, 3.74, 0.14);
        mulEnd.rotateY(-thRight);
        mulEnd.translate(VAULT_GLASS_RADIUS * Math.sin(thRight), 2.38, -VAULT_GLASS_RADIUS * Math.cos(thRight));
        parts.push(mulEnd);
      }
    }

    // Horizontal titanium vault cornice & $VRDT Ticker Crown bezel framing (capped at Y = 5.52m)
    parts.push(buildCurvedArchBeam(THREE, 21.82, 22.15, -0.42, 0.42, 4.20, 4.30, 20));
    parts.push(buildCurvedArchBeam(THREE, 21.92, 22.28, -0.40, 0.40, 4.58, 4.66, 20));
    parts.push(buildCurvedArchBeam(THREE, 21.90, 22.34, -0.405, 0.405, 5.42, 5.52, 20));

    // Twin titanium pedestal crown caps atop the flanking Prism Buttresses (Y = 5.44..5.54m)
    for (const s of [-1, 1]) {
      const cap = new THREE.CylinderGeometry(0.76, 0.72, 0.10, 3);
      cap.rotateY(s * 0.35);
      cap.translate(s * 8.65, 5.49, -20.85);
      parts.push(cap);
    }

    // Articulating Wing Monitor arms (Left & Right Desk OLEDs)
    for (const s of [-1, 1]) {
      const mast = new THREE.CylinderGeometry(0.065, 0.085, 1.48, 8);
      mast.translate(s * 3.88, 0.78, -18.88);
      parts.push(mast);
      const arm = new THREE.BoxGeometry(0.14, 0.14, 0.55);
      arm.rotateY(-s * 0.55);
      arm.translate(s * 3.88, 1.48, -18.80);
      parts.push(arm);
    }

    // 12 Museum Placard angled titanium pedestals in front of each vitrine
    for (let i = 0; i < 12; i++) {
      const th = VITRINE_ANGLES[i];
      const rP = 21.72;
      const stand = new THREE.BoxGeometry(0.46, 0.05, 0.24);
      stand.rotateX(0.45);
      stand.rotateY(-th);
      stand.translate(rP * Math.sin(th), 0.54, -rP * Math.cos(th));
      parts.push(stand);
    }

    // Desk cantilevered underside titanium ribs
    for (const s of [-1, 1]) {
      const rib = new THREE.BoxGeometry(2.6, 0.08, 0.12);
      rib.rotateY(s * 0.44);
      rib.translate(s * 1.42, 0.74, -18.18);
      parts.push(rib);
    }

    const mesh = new THREE.Mesh(trackGeo(mergeGeometries(THREE, parts)), titaniumMat);
    mesh.name = 'north-titanium-framing';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // -------------------------------------------------------------------------
  // DC 5: INSTANCED CHROME BUSTS, BIKER ZIPPERS, COPPER 135kW BUSBARS & BRASS PROPS
  // -------------------------------------------------------------------------
  const METAL_TOTAL = 82;
  //   0..11  : 12 Chrome Mannequin Pedestal Stems
  //   12..23 : 12 Chrome Mannequin Neck/Bust Collars
  //   24..35 : 12 Asymmetric Diagonal Silver Biker Zippers
  //   36..47 : 12 Chest Zip / Collar Snap Hardware Bars
  //   48..59 : 12 Chrome Pedestal Disc Bases inside Vitrines
  //   60..69 : 10 Heavy Exposed Gleaming Copper 135kW Desk Busbars
  //   70..75 :  6 Rear Vault Vertical Copper Power Busbars
  //   76     : Secret #13 Rising Chrome Display Column
  //   77     : Floating Wafer Magnetic Cradle Ring (Chrome)
  //   78..81 : 4 Knockable Desktop Props (Brass Nameplate, Espresso, Clicker, $4.2T Trophy)
  const unitMetalGeo = trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 1.0, 10));
  const metalInstMesh = new THREE.InstancedMesh(unitMetalGeo, instancedMetalMat, METAL_TOTAL);
  metalInstMesh.name = 'north-chrome-copper-brass-hardware';
  metalInstMesh.castShadow = true;
  group.add(metalInstMesh);

  const COL_CHROME = new THREE.Color(0xdce6f2);
  const COL_COPPER = new THREE.Color(0xea8546);
  const COL_BRASS = new THREE.Color(0xe6be5c);

  const deskProps = [
    { idx: 78, home: [0.0, 0.94, -17.72], sx: 0.52, sy: 0.09, sz: 0.14, color: COL_BRASS, rotY: 0 },
    { idx: 79, home: [0.88, 0.96, -18.58], sx: 0.11, sy: 0.12, sz: 0.11, color: COL_CHROME, rotY: 0 },
    { idx: 80, home: [0.58, 0.92, -18.68], sx: 0.07, sy: 0.035, sz: 0.22, color: COL_CHROME, rotY: 0.35 },
    { idx: 81, home: [-1.85, 1.08, -18.42], sx: 0.24, sy: 0.36, sz: 0.24, color: COL_BRASS, rotY: 0.4 },
  ].map((p) => ({
    ...p,
    x: p.home[0],
    y: p.home[1],
    z: p.home[2],
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0,
    ry: p.rotY,
    rz: 0,
    vrx: 0,
    vry: 0,
    vrz: 0,
    launched: false,
  }));

  for (let i = 0; i < 60; i++) metalInstMesh.setColorAt(i, COL_CHROME);
  for (let i = 60; i < 76; i++) metalInstMesh.setColorAt(i, COL_COPPER);
  metalInstMesh.setColorAt(76, COL_CHROME);
  metalInstMesh.setColorAt(77, COL_CHROME);
  for (let i = 0; i < deskProps.length; i++) metalInstMesh.setColorAt(deskProps[i].idx, deskProps[i].color);

  // Static exposed 135kW copper busbars inside Desk core + rear Vault power busbars
  for (let i = 0; i < 10; i++) {
    const lane = (i % 5) - 2;
    const isTop = i >= 5;
    _dummy.position.set(lane * 0.42, isTop ? 0.64 : 0.48, -18.38 + (isTop ? 0.15 : -0.12));
    _dummy.rotation.set(0, 0, Math.PI * 0.5);
    _dummy.scale.set(0.068, 2.8 - Math.abs(lane) * 0.38, 0.068);
    _dummy.updateMatrix();
    metalInstMesh.setMatrixAt(60 + i, _dummy.matrix);
  }
  for (let i = 0; i < 6; i++) {
    const th = -0.34 + i * 0.136;
    _dummy.position.set(23.18 * Math.sin(th), 2.38, -23.18 * Math.cos(th));
    _dummy.rotation.set(0, -th, 0);
    _dummy.scale.set(0.08, 3.65, 0.08);
    _dummy.updateMatrix();
    metalInstMesh.setMatrixAt(70 + i, _dummy.matrix);
  }
  _dummy.position.set(1.65, 0.94, -18.35);
  _dummy.rotation.set(0, 0, 0);
  _dummy.scale.set(0.32, 0.07, 0.32);
  _dummy.updateMatrix();
  metalInstMesh.setMatrixAt(77, _dummy.matrix);

  // -------------------------------------------------------------------------
  // DC 6: THE 12 IDENTICAL GLOSSY QUILTED BLACK BIKER LEATHER JACKETS + SECRET #13!
  // -------------------------------------------------------------------------
  const jacketGeo = trackGeo(buildBikerJacketGeometry(THREE));
  const jacketInstMesh = new THREE.InstancedMesh(jacketGeo, jacketMat, 13);
  jacketInstMesh.name = 'north-12-leather-jackets-plus-secret-13';
  jacketInstMesh.castShadow = true;
  jacketInstMesh.receiveShadow = true;
  group.add(jacketInstMesh);

  const COL_JACKET_BLACK = new THREE.Color(0x161920);
  const COL_JACKET_PROTO = new THREE.Color(0x20aa5e);
  const COL_JACKET_RUN10_GLINT = new THREE.Color(0x283e30);

  for (let i = 0; i < 12; i++) jacketInstMesh.setColorAt(i, COL_JACKET_BLACK);
  jacketInstMesh.setColorAt(12, COL_JACKET_PROTO);
  if (jacketInstMesh.instanceColor) jacketInstMesh.instanceColor.needsUpdate = true;

  const vitrines = VITRINE_ANGLES.map((theta, idx) => ({
    index: idx,
    theta,
    x: VAULT_RADIUS * Math.sin(theta),
    z: -VAULT_RADIUS * Math.cos(theta),
    glassX: VAULT_GLASS_RADIUS * Math.sin(theta),
    glassZ: -VAULT_GLASS_RADIUS * Math.cos(theta),
    hp: 35,
    maxHp: 35,
    shattered: false,
    shatterTime: 0,
    wobble: 0,
    lift: 0,
  }));

  // -------------------------------------------------------------------------
  // DC 7: 12 INDIVIDUALLY SHATTERABLE VITRINE GLASS DOORS + SLATE + 70 GLASS SHARDS
  // -------------------------------------------------------------------------
  const SHARD_COUNT = 70;
  const GLASS_TOTAL = 14 + SHARD_COUNT;
  const glassGeo = trackGeo(new THREE.BoxGeometry(1.0, 1.0, 0.04));
  const glassInstMesh = new THREE.InstancedMesh(glassGeo, glassMat, GLASS_TOTAL);
  glassInstMesh.name = 'north-shatterable-vault-glass-and-shards';
  group.add(glassInstMesh);

  const glassShards = [];
  for (let i = 0; i < SHARD_COUNT; i++) {
    glassShards.push({
      active: false,
      x: 0,
      y: -10,
      z: -20,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: 0,
      vry: 0,
      vrz: 0,
      sx: 0.22,
      sy: 0.32,
      life: 0,
    });
  }

  let shardCursor = 0;
  function spawnGlassBurst(cx, cy, cz, dirX, dirZ, count = 6, spread = 1.1) {
    for (let k = 0; k < count; k++) {
      const s = glassShards[shardCursor % SHARD_COUNT];
      shardCursor++;
      s.active = true;
      s.life = 9.0;
      const a = (k / count) * Math.PI * 2 + shardCursor * 0.71;
      s.x = cx + Math.cos(a) * 0.35;
      s.y = cy + Math.sin(a * 1.7) * 0.65;
      s.z = cz + Math.sin(a) * 0.15;
      const spd = 2.8 + (k % 4) * 1.35;
      s.vx = dirX * spd * 0.65 + Math.cos(a) * spread * 2.2;
      s.vy = 2.2 + (k % 3) * 1.5;
      s.vz = Math.max(1.8, dirZ * spd * 0.75 + 2.4);
      s.rx = a;
      s.ry = a * 0.5;
      s.rz = a * 1.3;
      s.vrx = (k % 2 === 0 ? 1 : -1) * (5 + (k % 5) * 2);
      s.vry = (k % 3 === 0 ? 1 : -1) * (4 + (k % 4) * 2);
      s.vrz = (k % 2 === 0 ? -1 : 1) * (6 + (k % 3) * 2);
      s.sx = 0.16 + (k % 3) * 0.12;
      s.sy = 0.22 + (k % 4) * 0.13;
    }
  }

  // -------------------------------------------------------------------------
  // DC 8: IRIDESCENT 300MM GOLDEN WAFER PAPERWEIGHT & VAULT CENTER PRISM CREST
  // -------------------------------------------------------------------------
  const waferGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.028, 24));
  const waferInstMesh = new THREE.InstancedMesh(waferGeo, waferMat, 3);
  waferInstMesh.name = 'north-golden-wafers-and-crest';
  group.add(waferInstMesh);

  const deskWafer = {
    x: 1.65,
    y: 1.32,
    z: -18.35,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0.42,
    ry: 0,
    rz: 0.15,
    launched: false,
  };

  // -------------------------------------------------------------------------
  // DC 9: HDR EMISSIVE ARCHITECTURAL ACCENTS, COOLANT PIPES, CASE LEDS & RINGS
  // -------------------------------------------------------------------------
  const EMISSIVE_TOTAL = 64;
  //   0..11  : 12 Vitrine Base Glow Rings
  //   12..23 : 12 Vitrine Top Climate/Alarm Status LEDs
  //   24..35 : 12 Vitrine Overhead Pin-Spot Emitter Bars
  //   36..41 :  6 Triangular Desk Underside Emerald Edge Strips
  //   42..47 :  6 Exposed Desk Liquid-Coolant Glowing Pipes
  //   48..55 :  8 Flanking Prism Buttress Vertical Circuit Veins & Ticker Rim Strips
  //   56..63 :  8 Center Prism Archway Border Strips & Secret #13 Aura Rings
  const emissiveGeo = trackGeo(new THREE.BoxGeometry(1.0, 1.0, 1.0));
  const emissiveInstMesh = new THREE.InstancedMesh(emissiveGeo, emissiveInstMat, EMISSIVE_TOTAL);
  emissiveInstMesh.name = 'north-hdr-emissive-accents';
  group.add(emissiveInstMesh);

  // -------------------------------------------------------------------------
  // DC 10: VOLUMETRIC MUSEUM SPOTLIGHT CONES & SECRET #13 ASCENSION SHAFT
  // -------------------------------------------------------------------------
  const coneGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.68, 3.65, 12, 1, true));
  const beamInstMesh = new THREE.InstancedMesh(coneGeo, beamMat, 14);
  beamInstMesh.name = 'north-volumetric-museum-beams';
  beamInstMesh.renderOrder = 3;
  group.add(beamInstMesh);

  // -------------------------------------------------------------------------
  // DC 11: CURVED $VRDT TICKER CROWN + LEFT/RIGHT WING OLEDS + LAYOFF SLATE (MERGED)
  // -------------------------------------------------------------------------
  const tickerCtrl = createTickerAtlasController(THREE, inworldGraphics, ctx.renderer || null);
  {
    const screenParts = [];

    // 1. Panoramic Curved Overhead $VRDT Ticker Ribbon (Y = 4.66..5.42, cleanly under @2's Jumbotron!)
    screenParts.push(
      buildCurvedNorthPanel(THREE, {
        radius: TICKER_RADIUS - 0.08,
        thetaStart: -0.395,
        thetaEnd: 0.395,
        yBottom: 4.66,
        yTop: 5.42,
        segsX: 22,
        segsY: 1,
        uMin: 0,
        uMax: 1,
        vMin: 0.726,
        vMax: 1.0,
        tiltRad: 0.04,
      })
    );

    // 2. Left Curved Wing OLED Monitor ($VRDT Axis-Less Hockey-Stick Chart)
    const leftScreen = new THREE.PlaneGeometry(1.62, 1.08, 6, 1);
    const lp = leftScreen.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const px = lp.getX(i);
      lp.setZ(i, px * px * 0.12);
    }
    leftScreen.computeVertexNormals();
    remapUVs(leftScreen, 0.008, 0.199, 0.492, 0.713);
    leftScreen.rotateY(0.56);
    leftScreen.translate(-3.88, 1.54, -18.72);
    screenParts.push(leftScreen);

    // 3. Right Curved Wing OLED Monitor (Executive Telemetry & Flat Org)
    const rightScreen = new THREE.PlaneGeometry(1.62, 1.08, 6, 1);
    const rp = rightScreen.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const px = rp.getX(i);
      rp.setZ(i, px * px * 0.12);
    }
    rightScreen.computeVertexNormals();
    remapUVs(rightScreen, 0.508, 0.199, 0.992, 0.713);
    rightScreen.rotateY(-0.56);
    rightScreen.translate(3.88, 1.54, -18.72);
    screenParts.push(rightScreen);

    // 4. Desk Angled Smart-Glass Layoff Teleprompter Slate (unobstructed CEO sightline!)
    const slate = new THREE.PlaneGeometry(1.05, 0.28);
    remapUVs(slate, 0.008, 0.006, 0.992, 0.190);
    slate.rotateX(-0.92);
    slate.translate(-0.78, 1.01, -18.55);
    screenParts.push(slate);

    const tickerMesh = new THREE.Mesh(
      trackGeo(mergeGeometries(THREE, screenParts)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          map: tickerCtrl.texture || null,
          toneMapped: false,
        })
      )
    );
    tickerMesh.name = 'north-vrdt-ticker-and-wing-oleds';
    group.add(tickerMesh);
  }

  // -------------------------------------------------------------------------
  // DC 12: VAULT ARCH HEADER PLAQUE + 12 DEADPAN MUSEUM PLACARDS (MERGED ATLAS)
  // -------------------------------------------------------------------------
  const placardTex = trackTex(createPlacardAtlasTexture(THREE, inworldGraphics));
  {
    const pParts = [];

    pParts.push(
      buildCurvedNorthPanel(THREE, {
        radius: 21.74,
        thetaStart: -0.155,
        thetaEnd: 0.155,
        yBottom: 4.25,
        yTop: 4.58,
        segsX: 10,
        segsY: 1,
        uMin: 0.0,
        uMax: 1.0,
        vMin: 0.75,
        vMax: 1.0,
        tiltRad: 0.0,
      })
    );

    for (let i = 0; i < 12; i++) {
      const th = VITRINE_ANGLES[i];
      const col = i % 4;
      const row = Math.floor(i / 4);
      const u0 = col * 0.25 + 0.004;
      const u1 = (col + 1) * 0.25 - 0.004;
      const v1 = 0.75 - row * 0.25 - 0.006;
      const v0 = 0.75 - (row + 1) * 0.25 + 0.006;

      const card = new THREE.PlaneGeometry(0.42, 0.21);
      remapUVs(card, u0, v0, u1, v1);
      card.rotateX(-0.98);
      card.rotateY(-th);
      const rP = 21.70;
      card.translate(rP * Math.sin(th), 0.59, -rP * Math.cos(th));
      pParts.push(card);
    }

    const placardMesh = new THREE.Mesh(
      trackGeo(mergeGeometries(THREE, pParts)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: placardTex || null,
          emissive: 0x304236,
          emissiveMap: placardTex || null,
          emissiveIntensity: 0.55,
          roughness: 0.35,
          metalness: 0.45,
        })
      )
    );
    placardMesh.name = 'north-vault-museum-placards';
    group.add(placardMesh);
  }

  // -------------------------------------------------------------------------
  // RUNTIME STATE & INTERACTIVE DESTRUCTION / SECRET #13 LOGIC
  // -------------------------------------------------------------------------
  const model = {
    elapsed: 0,
    phase: 1,
    phaseProgress: 0,
    defeatedCount: 0,
    totalEmployees: 10,
    runNumber: 1,
    bossHpRatio: 1.0,
    empName: 'DEVON (INTERN)',
    mode: 'combat',
    marketCapT: 4.20,
    pctGain: 0.0,
    dipTimer: 0,
    headline: 'ALL-HANDS RESTRUCTURING LIVE  //  HEADCOUNT OPTIMIZATION ACTIVE',
    shatteredVitrines: 0,
    secretUnlocked: false,
    secretRise: 0,
    deskHp: 180,
    deskMaxHp: 180,
    deskBroken: false,
    leftMonitorCrack: 0,
    rightMonitorCrack: 0,
    slateBroken: false,
    p2GlassCascaded: false,
  };

  let tickerAccum = 1.0;

  function triggerDeskDamage(dmg, hitPos, dir) {
    if (model.deskBroken) return;
    model.deskHp = Math.max(0, model.deskHp - dmg);
    const ratio = model.deskHp / model.deskMaxHp;

    for (let i = 0; i < deskWedges.length; i++) {
      deskWedges[i].jitter = Math.min(1.0, deskWedges[i].jitter + 0.55);
    }

    if (!model.slateBroken && ratio < 0.78) {
      model.slateBroken = true;
      spawnGlassBurst(-0.78, 1.05, -18.55, 0, 1, 5, 0.8);
    }

    if (!deskWafer.launched && ratio < 0.72) {
      deskWafer.launched = true;
      deskWafer.vx = (dir ? dir.x : 0.4) * 3.5 + 1.8;
      deskWafer.vy = 4.6;
      deskWafer.vz = Math.max(2.5, (dir ? dir.z : 1) * 4.0);
    }

    if (ratio < 0.65) {
      for (let i = 0; i < deskProps.length; i++) {
        const p = deskProps[i];
        if (!p.launched) {
          p.launched = true;
          const s = i % 2 === 0 ? 1 : -1;
          p.vx = s * (1.8 + i * 0.7);
          p.vy = 3.2 + (i % 3) * 1.1;
          p.vz = 3.0 + i * 0.6;
          p.vrx = s * 7.5;
          p.vry = 6.0;
          p.vrz = -s * 5.2;
        }
      }
    }

    if (model.deskHp <= 0) {
      model.deskBroken = true;
      for (let i = 0; i < deskWedges.length; i++) {
        const w = deskWedges[i];
        if (!w.outer) continue;
        w.launched = true;
        const dx = w.x - (hitPos ? hitPos.x : 0);
        const dz = w.z - (hitPos ? hitPos.z : -18.8);
        const inv = 1 / (Math.hypot(dx, dz) || 1);
        w.vx = dx * inv * (3.2 + (i % 3) * 1.1);
        w.vy = 2.8 + (i % 2) * 1.4;
        w.vz = Math.max(2.6, dz * inv * 4.2 + 2.4);
        w.vrx = (i % 2 === 0 ? 1 : -1) * 4.5;
        w.vry = (i % 3 === 0 ? 1 : -1) * 3.8;
        w.vrz = 3.2;
      }

      for (let i = 0; i < RUBBLE_COUNT; i++) {
        const r = rubblePool[i];
        r.active = true;
        const a = (i / RUBBLE_COUNT) * Math.PI * 2;
        r.x = Math.cos(a) * 1.8;
        r.y = 0.85 + (i % 3) * 0.15;
        r.z = -18.35 + Math.sin(a) * 0.6;
        r.vx = Math.cos(a) * (2.5 + (i % 4) * 1.2);
        r.vy = 2.6 + (i % 3) * 1.6;
        r.vz = Math.max(1.5, Math.sin(a) * 2.5 + 3.2);
        r.vrx = 6 + (i % 4) * 2;
        r.vry = -5 + (i % 3) * 3;
        r.vrz = 4.5;
        r.scale = 0.18 + (i % 4) * 0.08;
      }

      model.headline = 'EXECUTIVE DESK SHATTERED  //  135 kW COPPER BUSBARS EXPOSED';
      tickerAccum = 1.0;
      emit('arena:propDestroyed', { id: 'north-exec-desk', zoneId: ZONE_ID, x: 0, z: -18.5 });
    }
  }

  function shatterVitrine(index, dirX = 0, dirZ = 1) {
    if (index < 0 || index >= 12) return false;
    const v = vitrines[index];
    if (v.shattered) return false;

    v.shattered = true;
    v.hp = 0;
    v.shatterTime = model.elapsed;
    v.wobble = 1.0;
    model.shatteredVitrines++;

    spawnGlassBurst(v.glassX, 2.35, v.glassZ, dirX, dirZ, 6, 1.0);
    emit('arena:vitrineShattered', {
      zoneId: ZONE_ID,
      vitrineIndex: index,
      placard: JACKET_PLACARDS[index],
      shatteredCount: model.shatteredVitrines,
    });

    if (model.shatteredVitrines >= 12 && !model.secretUnlocked) {
      model.secretUnlocked = true;
      spawnGlassBurst(0, 2.2, -22.1, 0, 1, 10, 1.4);
      model.headline = 'WARDROBE SINGULARITY  //  PROTOTYPE JACKET #13 DEPLOYED';
      tickerAccum = 1.0;
      emit('arena:vaultSecretUnlocked', {
        zoneId: ZONE_ID,
        secretId: 'jacket-vault-13',
        title: 'Wardrobe Singularity',
        description: 'Shattered all 12 identical leather jacket cases and revealed Prototype #13.',
      });
    }
    return true;
  }

  function shatterSection(startIdx, endIdx, dirX = 0, dirZ = 1) {
    for (let i = startIdx; i <= endIdx; i++) {
      shatterVitrine(i, dirX, dirZ);
    }
  }

  // -------------------------------------------------------------------------
  // DESTRUCTIBLES (Exact IDs synced with src/arena/arena-layout.js!)
  // -------------------------------------------------------------------------
  const destructibles = [
    {
      id: 'north-exec-desk',
      x: 0,
      z: -18.5,
      radius: 2.8,
      maxHp: 180,
      hp: 180,
      destroyed: false,
      onDamage(dmg, hitPos, dir) {
        this.hp = Math.max(0, this.hp - dmg);
        triggerDeskDamage(dmg, hitPos, dir);
        if (this.hp <= 0) this.destroyed = true;
      },
      onDestroy(hitPos, dir) {
        this.hp = 0;
        this.destroyed = true;
        triggerDeskDamage(999, hitPos, dir);
      },
    },
    {
      id: 'north-ticker-monitors',
      x: 0,
      z: -18.9,
      radius: 2.2,
      maxHp: 90,
      hp: 90,
      destroyed: false,
      onDamage(dmg, hitPos) {
        this.hp = Math.max(0, this.hp - dmg);
        const sideLeft = !hitPos || hitPos.x <= 0.4;
        const sideRight = !hitPos || hitPos.x >= -0.4;
        if (sideLeft) model.leftMonitorCrack = Math.min(1, model.leftMonitorCrack + dmg / 75);
        if (sideRight) model.rightMonitorCrack = Math.min(1, model.rightMonitorCrack + dmg / 75);
        spawnGlassBurst(sideLeft ? -3.88 : 3.88, 1.54, -18.65, 0, 1, 4, 0.7);
        tickerAccum = 1.0;
        if (this.hp <= 0) this.destroyed = true;
      },
      onDestroy() {
        this.hp = 0;
        this.destroyed = true;
        model.leftMonitorCrack = 1.0;
        model.rightMonitorCrack = 1.0;
        spawnGlassBurst(-3.88, 1.54, -18.65, 0.3, 1, 6, 0.9);
        spawnGlassBurst(3.88, 1.54, -18.65, -0.3, 1, 6, 0.9);
        tickerAccum = 1.0;
        emit('arena:propDestroyed', { id: 'north-ticker-monitors', zoneId: ZONE_ID, x: 0, z: -18.9 });
      },
    },
    {
      id: 'north-jacket-vault-left',
      x: -5.2,
      z: -20.2,
      radius: 2.0,
      maxHp: 80,
      hp: 80,
      destroyed: false,
      onDamage(dmg, _hitPos, dir) {
        this.hp = Math.max(0, this.hp - dmg);
        const targetIdx = Math.min(3, Math.floor(((this.maxHp - this.hp) / this.maxHp) * 4));
        shatterVitrine(targetIdx, dir ? dir.x : 0.2, dir ? dir.z : 1);
        if (this.hp <= 0) this.destroyed = true;
      },
      onDestroy(_hitPos, dir) {
        this.hp = 0;
        this.destroyed = true;
        shatterSection(0, 3, dir ? dir.x : 0.2, dir ? dir.z : 1);
      },
    },
    {
      id: 'north-jacket-vault-center',
      x: 0,
      z: -21.2,
      radius: 2.2,
      maxHp: 80,
      hp: 80,
      destroyed: false,
      onDamage(dmg, _hitPos, dir) {
        this.hp = Math.max(0, this.hp - dmg);
        const offset = Math.min(3, Math.floor(((this.maxHp - this.hp) / this.maxHp) * 4));
        shatterVitrine(4 + offset, dir ? dir.x : 0, dir ? dir.z : 1);
        if (this.hp <= 0) this.destroyed = true;
      },
      onDestroy(_hitPos, dir) {
        this.hp = 0;
        this.destroyed = true;
        shatterSection(4, 7, dir ? dir.x : 0, dir ? dir.z : 1);
      },
    },
    {
      id: 'north-jacket-vault-right',
      x: 5.2,
      z: -20.2,
      radius: 2.0,
      maxHp: 80,
      hp: 80,
      destroyed: false,
      onDamage(dmg, _hitPos, dir) {
        this.hp = Math.max(0, this.hp - dmg);
        const offset = Math.min(3, Math.floor(((this.maxHp - this.hp) / this.maxHp) * 4));
        shatterVitrine(8 + offset, dir ? dir.x : -0.2, dir ? dir.z : 1);
        if (this.hp <= 0) this.destroyed = true;
      },
      onDestroy(_hitPos, dir) {
        this.hp = 0;
        this.destroyed = true;
        shatterSection(8, 11, dir ? dir.x : -0.2, dir ? dir.z : 1);
      },
    },
  ];

  // -------------------------------------------------------------------------
  // INSTANCED MATRIX & EMISSIVE UPDATE PASS (ZERO PER-FRAME ALLOCATIONS!)
  // -------------------------------------------------------------------------
  function syncDynamicInstances(dt) {
    const t = model.elapsed;
    const p2 = model.phaseProgress;
    const isVictory = model.mode === 'victory';
    const dimFactor = isVictory ? 0.35 : 1.0 - (model.defeatedCount / Math.max(1, model.totalEmployees)) * 0.25;

    if (model.secretUnlocked && model.secretRise < 1.0) {
      model.secretRise = Math.min(1.0, model.secretRise + dt * 0.42);
    }

    // 1. Destructible Triangular Desk Wedges + Rubble (DC 2)
    for (let i = 0; i < deskWedges.length; i++) {
      const w = deskWedges[i];
      if (w.launched) {
        w.vy -= 14.5 * dt;
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        w.z += w.vz * dt;
        w.rx += w.vrx * dt;
        w.ry += w.vry * dt;
        w.rz += w.vrz * dt;
        if (w.y < 0.09) {
          w.y = 0.09;
          w.vy *= -0.32;
          w.vx *= 0.72;
          w.vz *= 0.72;
          w.vrx *= 0.6;
          w.vry *= 0.6;
          w.vrz *= 0.6;
        }
      } else {
        if (w.jitter > 0) w.jitter = Math.max(0, w.jitter - dt * 2.5);
        const dmgRatio = 1.0 - model.deskHp / model.deskMaxHp;
        const crackSpread = dmgRatio > 0.35 ? (dmgRatio - 0.35) * 0.14 : 0;
        const shake = w.jitter * 0.035;
        w.x = w.home[0] * (1 + crackSpread) + Math.sin(t * 48 + i) * shake;
        w.y = w.home[1] + Math.cos(t * 53 + i) * shake * 0.4 + (p2 > 0.3 && model.deskBroken ? Math.sin(t * 2 + i) * 0.08 : 0);
        w.z = w.home[2] + (i === 0 ? crackSpread * 0.25 : 0);
        w.rx = dmgRatio > 0.45 ? (i % 2 === 0 ? 0.03 : -0.025) * dmgRatio : 0;
        w.rz = dmgRatio > 0.45 ? (i < 3 ? -0.02 : 0.02) * dmgRatio : 0;
      }
      _dummy.position.set(w.x, w.y, w.z);
      _dummy.rotation.set(w.rx, w.ry, w.rz);
      _dummy.scale.set(w.sx, w.sy, w.sz);
      _dummy.updateMatrix();
      deskInstMesh.setMatrixAt(i, _dummy.matrix);
    }

    for (let i = 0; i < RUBBLE_COUNT; i++) {
      const r = rubblePool[i];
      if (!r.active) {
        _dummy.position.set(0, -20, 0);
        _dummy.scale.set(0.0001, 0.0001, 0.0001);
      } else {
        r.vy -= 15.0 * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.z += r.vz * dt;
        r.rx += r.vrx * dt;
        r.ry += r.vry * dt;
        r.rz += r.vrz * dt;
        if (r.y < 0.06) {
          r.y = 0.06;
          r.vy *= -0.35;
          r.vx *= 0.74;
          r.vz *= 0.74;
          r.vrx *= 0.55;
          r.vry *= 0.55;
          r.vrz *= 0.55;
        }
        _dummy.position.set(r.x, r.y, r.z);
        _dummy.rotation.set(r.rx, r.ry, r.rz);
        _dummy.scale.set(r.scale, r.scale * 0.75, r.scale * 1.15);
      }
      _dummy.updateMatrix();
      deskInstMesh.setMatrixAt(DESK_WEDGE_COUNT + i, _dummy.matrix);
    }
    deskInstMesh.instanceMatrix.needsUpdate = true;

    // 2. 12 Identical Leather Jackets + Secret #13 Prototype (DC 6) + Chrome Hardware (DC 5)
    for (let i = 0; i < 12; i++) {
      const v = vitrines[i];
      if (v.wobble > 0) v.wobble = Math.max(0, v.wobble - dt * 1.6);
      const targetLift = v.shattered ? 0.16 : 0.0;
      v.lift += (targetLift - v.lift) * Math.min(1, dt * 6);

      const p2Hover = p2 * (0.14 + 0.05 * Math.sin(t * 2.6 + i * 0.7));
      const wobbleRot = Math.sin(t * 22 + i) * v.wobble * 0.14;
      const yaw = -v.theta + (v.shattered ? Math.sin(t * 0.9 + i) * 0.15 : 0);
      const jY = 1.98 + v.lift + p2Hover;

      _dummy.position.set(v.x, jY, v.z);
      _dummy.rotation.set(wobbleRot * 0.4, yaw, wobbleRot);
      _dummy.scale.set(1.18, 1.18, 1.18);
      _dummy.updateMatrix();
      jacketInstMesh.setMatrixAt(i, _dummy.matrix);

      if (model.runNumber >= 10 && i === 8) {
        jacketInstMesh.setColorAt(i, COL_JACKET_RUN10_GLINT);
      }

      // Chrome pedestal stem (0..11)
      const stemH = 1.08 + v.lift;
      _dummy.position.set(v.x, 0.52 + stemH * 0.5, v.z);
      _dummy.rotation.set(0, -v.theta, 0);
      _dummy.scale.set(0.085, stemH, 0.085);
      _dummy.updateMatrix();
      metalInstMesh.setMatrixAt(i, _dummy.matrix);

      // Chrome mannequin neck collar (12..23)
      _dummy.position.set(v.x, jY + 0.47, v.z);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(0.14, 0.14, 0.14);
      _dummy.updateMatrix();
      metalInstMesh.setMatrixAt(12 + i, _dummy.matrix);

      // Asymmetric silver biker zipper bar (24..35)
      const fwdX = -Math.sin(v.theta);
      const fwdZ = Math.cos(v.theta);
      _dummy.position.set(v.x + fwdX * 0.175, jY + 0.02, v.z + fwdZ * 0.175);
      _dummy.rotation.set(0, yaw, 0.11);
      _dummy.scale.set(0.024, 0.58, 0.018);
      _dummy.updateMatrix();
      metalInstMesh.setMatrixAt(24 + i, _dummy.matrix);

      // Chrome chest pocket zip / collar snap (36..47)
      _dummy.position.set(v.x + fwdX * 0.185 - fwdZ * 0.09, jY + 0.21, v.z + fwdZ * 0.185 + fwdX * 0.09);
      _dummy.rotation.set(0, yaw, Math.PI * 0.5 - 0.18);
      _dummy.scale.set(0.018, 0.14, 0.018);
      _dummy.updateMatrix();
      metalInstMesh.setMatrixAt(36 + i, _dummy.matrix);

      // Chrome museum turntable disc base (48..59)
      _dummy.position.set(v.x, 0.565, v.z);
      _dummy.rotation.set(0, -v.theta, 0);
      _dummy.scale.set(0.72, 0.06, 0.72);
      _dummy.updateMatrix();
      metalInstMesh.setMatrixAt(48 + i, _dummy.matrix);
    }

    // Secret #13 Prototype Jacket ascending in Center Prism Archway
    const sEase = model.secretRise * model.secretRise * (3 - 2 * model.secretRise);
    const sY = -1.6 + sEase * 3.68 + (model.secretUnlocked ? Math.sin(t * 2.2) * 0.08 : 0);
    _dummy.position.set(0, sY, -22.55);
    _dummy.rotation.set(0, model.secretUnlocked ? t * 0.95 : 0, 0);
    const sScale = model.secretRise > 0.01 ? 1.32 : 0.0001;
    _dummy.scale.set(sScale, sScale, sScale);
    _dummy.updateMatrix();
    jacketInstMesh.setMatrixAt(12, _dummy.matrix);
    jacketInstMesh.instanceMatrix.needsUpdate = true;
    if (jacketInstMesh.instanceColor) jacketInstMesh.instanceColor.needsUpdate = true;

    // Secret #13 rising chrome display column (index 76)
    _dummy.position.set(0, -0.5 + sEase * 1.45, -22.55);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(0.55, 1.3, 0.55);
    _dummy.updateMatrix();
    metalInstMesh.setMatrixAt(76, _dummy.matrix);

    // Knockable desktop props (78..81)
    for (let i = 0; i < deskProps.length; i++) {
      const p = deskProps[i];
      if (p.launched) {
        p.vy -= 14.0 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        p.rz += p.vrz * dt;
        if (p.y < 0.06) {
          p.y = 0.06;
          p.vy *= -0.38;
          p.vx *= 0.76;
          p.vz *= 0.76;
          p.vrx *= 0.6;
          p.vry *= 0.6;
          p.vrz *= 0.6;
        }
      }
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, p.rz);
      _dummy.scale.set(p.sx, p.sy, p.sz);
      _dummy.updateMatrix();
      metalInstMesh.setMatrixAt(p.idx, _dummy.matrix);
    }
    metalInstMesh.instanceMatrix.needsUpdate = true;
    if (metalInstMesh.instanceColor) metalInstMesh.instanceColor.needsUpdate = true;

    // 3. 12 Shatterable Vitrine Glass Doors + Layoff Slate + Secret Baffle + 70 Shards (DC 7)
    for (let i = 0; i < 12; i++) {
      const v = vitrines[i];
      if (v.shattered) {
        _dummy.position.set(0, -20, 0);
        _dummy.scale.set(0.0001, 0.0001, 0.0001);
      } else {
        const vib = p2 > 0.15 ? Math.sin(t * 2.6 + i * 1.9) * 0.012 * p2 : 0;
        _dummy.position.set(v.glassX, 2.38, v.glassZ + vib);
        _dummy.rotation.set(0, -v.theta, 0);
        _dummy.scale.set(1.16, 3.66, 1.0);
      }
      _dummy.updateMatrix();
      glassInstMesh.setMatrixAt(i, _dummy.matrix);
    }

    if (model.slateBroken) {
      _dummy.position.set(0, -20, 0);
      _dummy.scale.set(0.0001, 0.0001, 0.0001);
    } else {
      _dummy.position.set(-0.78, 1.00, -18.56);
      _dummy.rotation.set(-0.92, 0, 0);
      _dummy.scale.set(1.12, 0.34, 0.65);
    }
    _dummy.updateMatrix();
    glassInstMesh.setMatrixAt(12, _dummy.matrix);

    if (model.secretUnlocked) {
      _dummy.position.set(0, -20, 0);
      _dummy.scale.set(0.0001, 0.0001, 0.0001);
    } else {
      _dummy.position.set(0, 2.38, -22.14);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(2.85, 3.66, 0.8);
    }
    _dummy.updateMatrix();
    glassInstMesh.setMatrixAt(13, _dummy.matrix);

    for (let i = 0; i < SHARD_COUNT; i++) {
      const s = glassShards[i];
      if (!s.active) {
        _dummy.position.set(0, -20, 0);
        _dummy.scale.set(0.0001, 0.0001, 0.0001);
      } else {
        s.life -= dt;
        s.vy -= 14.5 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        s.rx += s.vrx * dt;
        s.ry += s.vry * dt;
        s.rz += s.vrz * dt;
        if (s.y < 0.03) {
          s.y = 0.03;
          s.vy *= -0.28;
          s.vx *= 0.72;
          s.vz *= 0.72;
          s.vrx *= 0.5;
          s.vry *= 0.5;
          s.vrz *= 0.5;
          if (Math.abs(s.vy) < 0.15) s.rx = Math.PI * 0.5;
        }
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(s.rx, s.ry, s.rz);
        _dummy.scale.set(s.sx, s.sy, 0.35);
      }
      _dummy.updateMatrix();
      glassInstMesh.setMatrixAt(14 + i, _dummy.matrix);
    }
    glassInstMesh.instanceMatrix.needsUpdate = true;

    // 4. Iridescent 300mm Golden Wafer Paperweight & Center Vault Crest (DC 8)
    if (deskWafer.launched) {
      deskWafer.vy -= 13.5 * dt;
      deskWafer.x += deskWafer.vx * dt;
      deskWafer.y += deskWafer.vy * dt;
      deskWafer.z += deskWafer.vz * dt;
      deskWafer.ry += dt * 9.5;
      deskWafer.rx += dt * 2.4;
      if (deskWafer.y < 0.035) {
        deskWafer.y = 0.035;
        deskWafer.vy *= -0.45;
        deskWafer.vx *= 0.78;
        deskWafer.vz *= 0.78;
        deskWafer.rx = 0;
        deskWafer.rz = 0;
      }
    } else {
      deskWafer.y = 1.32 + Math.sin(t * 2.4) * 0.045;
      deskWafer.ry = t * (1.2 + p2 * 3.8);
    }
    _dummy.position.set(deskWafer.x, deskWafer.y, deskWafer.z);
    _dummy.rotation.set(deskWafer.rx, deskWafer.ry, deskWafer.rz);
    _dummy.scale.set(0.72, 1.0, 0.72);
    _dummy.updateMatrix();
    waferInstMesh.setMatrixAt(0, _dummy.matrix);

    _dummy.position.set(0, 3.68, -22.35);
    _dummy.rotation.set(Math.PI * 0.5, t * (0.45 + p2 * 3.2), 0);
    _dummy.scale.set(1.38, 1.0, 1.38);
    _dummy.updateMatrix();
    waferInstMesh.setMatrixAt(1, _dummy.matrix);

    _dummy.position.set(0, sY + 0.35, -22.72);
    _dummy.rotation.set(Math.PI * 0.5, -t * 1.8, 0);
    const haloS = model.secretRise > 0.05 ? 1.15 * sEase : 0.0001;
    _dummy.scale.set(haloS, 1.0, haloS);
    _dummy.updateMatrix();
    waferInstMesh.setMatrixAt(2, _dummy.matrix);
    waferInstMesh.instanceMatrix.needsUpdate = true;

    // 5. HDR Emissive Accents (DC 9) & Volumetric Museum Spotlight Cones (DC 10)
    const dipFlash = model.dipTimer > 0 ? 1.0 : 0.0;
    const pulse = 0.85 + 0.15 * Math.sin(t * 3);

    for (let i = 0; i < 12; i++) {
      const v = vitrines[i];
      // 0..11: Vitrine Base Glow Rings
      _dummy.position.set(v.x, 0.545, v.z);
      _dummy.rotation.set(0, -v.theta, 0);
      _dummy.scale.set(0.84, 0.035, 0.84);
      _dummy.updateMatrix();
      emissiveInstMesh.setMatrixAt(i, _dummy.matrix);

      if (v.shattered) {
        const blink = 0.68 + 0.24 * Math.sin(t * 3.2 + i);
        _col.setRGB(1.85 * blink, 0.45 * blink, 0.25 * blink);
      } else {
        _col.setRGB(
          (1.35 * (1 - p2) + 0.18 * p2) * dimFactor * pulse,
          (1.05 * (1 - p2) + 2.15 * p2) * dimFactor * pulse,
          (0.42 * (1 - p2) + 1.45 * p2) * dimFactor * pulse
        );
      }
      emissiveInstMesh.setColorAt(i, _col);

      // 12..23: Vitrine Top Climate/Security Status LEDs
      _dummy.position.set(v.glassX, 4.14, v.glassZ + 0.06);
      _dummy.rotation.set(0, -v.theta, 0);
      _dummy.scale.set(0.16, 0.045, 0.05);
      _dummy.updateMatrix();
      emissiveInstMesh.setMatrixAt(12 + i, _dummy.matrix);
      if (v.shattered) {
        const b = 1.3 + 0.6 * Math.sin(t * 3.2 + i);
        _col.setRGB(b, 0.15, 0.22);
      } else {
        _col.setRGB(0.25, 2.1 * dimFactor, 0.55 * dimFactor);
      }
      emissiveInstMesh.setColorAt(12 + i, _col);

      // 24..35: Vitrine Overhead Pin-Spot Bar
      _dummy.position.set(v.x, 4.21, v.z);
      _dummy.rotation.set(0, -v.theta, 0);
      _dummy.scale.set(0.68, 0.04, 0.14);
      _dummy.updateMatrix();
      emissiveInstMesh.setMatrixAt(24 + i, _dummy.matrix);
      _col.setRGB(
        (1.9 * (1 - p2) + 0.25 * p2) * dimFactor,
        (1.45 * (1 - p2) + 2.2 * p2) * dimFactor,
        (0.85 * (1 - p2) + 1.35 * p2) * dimFactor
      );
      emissiveInstMesh.setColorAt(24 + i, _col);

      // Volumetric Museum Spotlight Cones (DC 10, 0..11)
      _dummy.position.set(v.x, 2.38, v.z);
      _dummy.rotation.set(0, -v.theta, 0);
      const coneW = v.shattered ? 1.18 : 1.0;
      _dummy.scale.set(coneW, 1.0, coneW);
      _dummy.updateMatrix();
      beamInstMesh.setMatrixAt(i, _dummy.matrix);

      const beamBoost = (v.shattered ? 1.25 : 0.85) * (isVictory ? 0.32 : 1.0);
      _col.setRGB(
        (1.0 * (1 - p2) + 0.18 * p2) * beamBoost,
        (0.76 * (1 - p2) + 1.15 * p2) * beamBoost,
        (0.45 * (1 - p2) + 0.85 * p2) * beamBoost
      );
      beamInstMesh.setColorAt(i, _col);
    }

    // 36..41: Triangular Desk Underside Emerald Edge Strips
    const deskEdgeSpecs = [
      [-1.65, 0.78, -18.18, 0.45, 3.1],
      [1.65, 0.78, -18.18, -0.45, 3.1],
      [0.0, 0.78, -18.96, 0.0, 5.4],
      [-1.55, 0.08, -18.15, 0.45, 2.9],
      [1.55, 0.08, -18.15, -0.45, 2.9],
      [0.0, 0.08, -17.42, 0.0, 0.95],
    ];
    for (let i = 0; i < 6; i++) {
      const e = deskEdgeSpecs[i];
      _dummy.position.set(e[0], e[1], e[2]);
      _dummy.rotation.set(0, e[3], 0);
      _dummy.scale.set(e[4], 0.032, 0.055);
      _dummy.updateMatrix();
      emissiveInstMesh.setMatrixAt(36 + i, _dummy.matrix);
      if (dipFlash > 0) {
        _col.setRGB(2.4, 0.22, 0.35);
      } else {
        _col.setRGB(0.22, (1.85 + p2 * 0.75) * pulse, (0.45 + p2 * 1.4) * pulse);
      }
      emissiveInstMesh.setColorAt(36 + i, _col);
    }

    // 42..47: 6 Exposed Desk Liquid-Coolant Glowing Pipes
    const coolantVis = model.deskBroken ? 1.0 : Math.max(0.25, 1.0 - model.deskHp / model.deskMaxHp) + p2 * 0.6;
    for (let i = 0; i < 6; i++) {
      const lane = i - 2.5;
      _dummy.position.set(lane * 0.54, 0.56, -18.38);
      _dummy.rotation.set(0, 0, Math.PI * 0.5);
      _dummy.scale.set(0.055, 2.4 - Math.abs(lane) * 0.32, 0.055);
      _dummy.updateMatrix();
      emissiveInstMesh.setMatrixAt(42 + i, _dummy.matrix);
      const flow = 0.8 + 0.2 * Math.sin(t * 3 + i * 1.1);
      _col.setRGB(0.12 * coolantVis, 2.3 * coolantVis * flow, (0.95 + p2 * 1.3) * coolantVis * flow);
      emissiveInstMesh.setColorAt(42 + i, _col);
    }

    // 48..55: Flanking Prism Buttress Vertical Circuit Veins & Ticker Crown Trim (strictly Y <= 5.50!)
    const pillarSpecs = [
      [-8.12, 1.55, -20.22, 0.32, 0.065, 2.4, 0.065],
      [-8.12, 4.15, -20.22, 0.32, 0.065, 2.4, 0.065],
      [8.12, 1.55, -20.22, -0.32, 0.065, 2.4, 0.065],
      [8.12, 4.15, -20.22, -0.32, 0.065, 2.4, 0.065],
      [-4.6, 5.47, -21.52, 0.21, 6.8, 0.045, 0.06],
      [4.6, 5.47, -21.52, -0.21, 6.8, 0.045, 0.06],
      [-4.6, 4.61, -21.52, 0.21, 6.8, 0.045, 0.06],
      [4.6, 4.61, -21.52, -0.21, 6.8, 0.045, 0.06],
    ];
    for (let i = 0; i < 8; i++) {
      const b = pillarSpecs[i];
      _dummy.position.set(b[0], b[1], b[2]);
      _dummy.rotation.set(0, b[3], 0);
      _dummy.scale.set(b[4], b[5], b[6]);
      _dummy.updateMatrix();
      emissiveInstMesh.setMatrixAt(48 + i, _dummy.matrix);
      const wave = 0.70 + (0.22 + p2 * 0.08) * Math.sin(t * 2.6 - i * 0.8);
      if (dipFlash > 0 && i >= 4) {
        _col.setRGB(2.4, 0.25, 0.35);
      } else {
        _col.setRGB(0.18 * wave, (1.75 + p2 * 0.9) * wave * dimFactor, (0.48 + p2 * 1.4) * wave * dimFactor);
      }
      emissiveInstMesh.setColorAt(48 + i, _col);
    }

    // 56..63: Center Prism Archway Border & Secret #13 Prototype Emerald Aura Bars
    const archGlow = model.secretUnlocked ? 2.6 : 1.0 + p2 * 0.9;
    const archSpecs = [
      [-1.42, 2.38, -22.02, 0.06, 0.07, 3.65, 0.07],
      [1.42, 2.38, -22.02, -0.06, 0.07, 3.65, 0.07],
      [0.0, 4.18, -22.05, 0.0, 2.9, 0.07, 0.07],
      [0.0, 0.56, -22.05, 0.0, 2.9, 0.06, 0.07],
      [0.0, sY - 0.55, -22.55, t * 1.2, 1.25 * sEase, 0.045, 0.08],
      [0.0, sY - 0.55, -22.55, t * 1.2 + Math.PI * 0.5, 1.25 * sEase, 0.045, 0.08],
      [0.0, sY + 0.65, -22.55, -t * 1.5, 0.95 * sEase, 0.04, 0.08],
      [0.0, sY + 0.65, -22.55, -t * 1.5 + Math.PI * 0.5, 0.95 * sEase, 0.04, 0.08],
    ];
    if (isVictory || model.mode === 'defeat') for (let i = 4; i < 8; i++) archSpecs[i][4] = 0; // beside the speaker's head
    for (let i = 0; i < 8; i++) {
      const a = archSpecs[i];
      _dummy.position.set(a[0], a[1], a[2]);
      _dummy.rotation.set(0, a[3], 0);
      _dummy.scale.set(Math.max(0.0001, a[4]), Math.max(0.0001, a[5]), Math.max(0.0001, a[6]));
      _dummy.updateMatrix();
      emissiveInstMesh.setMatrixAt(56 + i, _dummy.matrix);
      _col.setRGB(0.18 * archGlow, 2.1 * archGlow * pulse, (0.65 + p2 * 1.1) * archGlow * pulse);
      emissiveInstMesh.setColorAt(56 + i, _col);
    }

    emissiveInstMesh.instanceMatrix.needsUpdate = true;
    if (emissiveInstMesh.instanceColor) emissiveInstMesh.instanceColor.needsUpdate = true;

    // Volumetric Desk Spotlight Cone (12) + Secret #13 Ascension Column (13)
    _dummy.position.set(0, 2.85, -19.15);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(2.4, 1.42, 2.4);
    _dummy.updateMatrix();
    beamInstMesh.setMatrixAt(12, _dummy.matrix);
    const deskBeam = isVictory ? 1.1 : 0.65;
    _col.setRGB(
      (0.95 * (1 - p2) + 0.22 * p2) * deskBeam,
      (0.82 * (1 - p2) + 1.15 * p2) * deskBeam,
      (0.55 * (1 - p2) + 0.92 * p2) * deskBeam
    );
    beamInstMesh.setColorAt(12, _col);

    _dummy.position.set(0, 2.4, -22.55);
    _dummy.rotation.set(0, 0, 0);
    const colS = model.secretUnlocked ? 1.55 * sEase : 0.0001;
    _dummy.scale.set(colS, 1.25, colS);
    _dummy.updateMatrix();
    beamInstMesh.setMatrixAt(13, _dummy.matrix);
    _col.setRGB(0.28, 1.85 * pulse, 1.15 * pulse);
    beamInstMesh.setColorAt(13, _col);

    beamInstMesh.instanceMatrix.needsUpdate = true;
    if (beamInstMesh.instanceColor) beamInstMesh.instanceColor.needsUpdate = true;
  }

  // Initial pose sync + first canvas paint so Frame 0 is immediately poster-ready
  syncDynamicInstances(0);
  tickerCtrl.update(0, model);

  // -------------------------------------------------------------------------
  // ANCHORS & HOOKS FOR CINEMATICS (@83-@87) AND ARENA MANAGER (@66)
  // -------------------------------------------------------------------------
  const anchors = {
    execDeskCenter: { pos: [0, 0, -19.0], lookAt: [0, 1.2, 0] },
    cinematicDeskChair: { pos: [0, 0, -20.1], lookAt: [0, 1.35, -15.0] },
    deskFrontCam: { pos: [0, 1.62, -15.6], lookAt: [0, 1.32, -20.1] },
    vaultBackdropCam: { pos: [0, 2.2, -16.8], lookAt: [0, 2.2, -22.5] },
    jacketVaultCenter: { pos: [0, 2.2, -22.5], lookAt: [0, 2.2, 0] },
    jumbotronCenter: { pos: [0, 8.8, -22.0], lookAt: [0, 4.0, 0] },
    defeatTakeoverSeat: { pos: [0, 0, -20.1], lookAt: [0, 1.35, -15.0] },
  };

  const hooks = {
    // Explicitly false so arena-manager.js mounts @2's unified GLSL src/render/jumbotron-wall.js above us!
    ownsJumbotron: false,

    setStockTickerPulse(deltaPct, headline) {
      if (deltaPct < 0) {
        model.dipTimer = 2.6;
        model.marketCapT = Math.max(3.85, model.marketCapT * (1 + deltaPct * 0.01));
      } else {
        model.pctGain += deltaPct;
        model.marketCapT = Math.min(10.0, model.marketCapT * (1 + deltaPct * 0.01));
      }
      if (headline) model.headline = headline;
      tickerAccum = 1.0;
    },

    shatterVitrine(index, dirX = 0, dirZ = 1) {
      return shatterVitrine(index, dirX, dirZ);
    },

    shatterAllVitrines() {
      shatterSection(0, 11, 0, 1);
    },

    getSecretState() {
      return {
        shatteredCount: model.shatteredVitrines,
        totalCases: 12,
        prototypeUnlocked: model.secretUnlocked,
        deskBroken: model.deskBroken,
      };
    },

    getDeskAnchor() {
      return anchors.cinematicDeskChair;
    },

    getJumbotronFocus() {
      return anchors.jumbotronCenter;
    },
  };

  // -------------------------------------------------------------------------
  // LIFECYCLE CALLBACKS
  // -------------------------------------------------------------------------
  function update(dt, state = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0));
    model.elapsed += safeDt;

    if (typeof state.phase === 'number') model.phase = state.phase;
    if (typeof state.phaseProgress === 'number') model.phaseProgress = state.phaseProgress;
    else model.phaseProgress += ((model.phase === 2 ? 1 : 0) - model.phaseProgress) * Math.min(1, safeDt * 2.5);

    if (typeof state.defeatedCount === 'number' && state.defeatedCount !== model.defeatedCount) {
      model.defeatedCount = state.defeatedCount;
      tickerAccum = 1.0;
    }
    if (typeof state.totalEmployees === 'number') model.totalEmployees = state.totalEmployees;
    if (typeof state.runNumber === 'number') model.runNumber = state.runNumber;
    if (typeof state.bossHpRatio === 'number') model.bossHpRatio = state.bossHpRatio;
    if (state.empName) model.empName = String(state.empName).toUpperCase();
    if (state.mode && state.mode !== model.mode) {
      model.mode = state.mode;
      tickerAccum = 1.0;
    }

    if (model.dipTimer > 0) {
      model.dipTimer = Math.max(0, model.dipTimer - safeDt);
      if (model.dipTimer === 0) tickerAccum = 1.0;
    }

    // Phase 2 shockwave cascades inner 4 vitrine glass doors dramatically (outer cases remain smashable for #13!)
    if (model.phaseProgress >= 0.55 && !model.p2GlassCascaded) {
      model.p2GlassCascaded = true;
      shatterVitrine(4, -0.2, 1.0);
      shatterVitrine(5, -0.1, 1.0);
      shatterVitrine(6, 0.1, 1.0);
      shatterVitrine(7, 0.2, 1.0);
      tickerAccum = 1.0;
    }

    syncDynamicInstances(safeDt);

    tickerAccum += safeDt;
    if (tickerAccum >= 0.10) {
      tickerAccum = 0;
      tickerCtrl.update(0.10, model);
    }
  }

  function onPhaseChange(phase, progress = 1) {
    // Called for every picture of the change: at once only when the form changes, otherwise ten times a second as always
    if (model.phase !== (phase === 2 ? 2 : 1)) tickerAccum = 1.0;
    model.phase = phase === 2 ? 2 : 1;
    model.phaseProgress = typeof progress === 'number' ? progress : (phase === 2 ? 1 : 0);
    if (model.phase === 2) {
      model.marketCapT = Math.max(model.marketCapT, 8.80);
      model.headline = 'OVERCLOCKED SINGULARITY  //  $10.0T VALUATION IMMINENT';
    }
  }

  function onEmployeeArrive(empInfo = {}) {
    if (empInfo.name) {
      model.empName = `${empInfo.name}${empInfo.title ? ` (${empInfo.title})` : ''}`.toUpperCase();
      model.headline = `INCOMING 1-ON-1  //  ${model.empName} HAS ENTERED THE PENTHOUSE`;
      tickerAccum = 1.0;
    }
  }

  function onEmployeeDefeated(empInfo = {}, defeatedCount) {
    const count = typeof defeatedCount === 'number' ? defeatedCount : model.defeatedCount + 1;
    model.defeatedCount = count;
    model.pctGain += 4.2;
    model.marketCapT = Math.min(10.0, Number((4.20 * Math.pow(1.092, count)).toFixed(2)));
    const who = empInfo && empInfo.name ? empInfo.name.toUpperCase() : `REPORT #${count}`;
    model.headline = `SEVERANCE DELIVERED (${who})  //  $VRDT +4.2% SYNERGY`;
    tickerAccum = 1.0;
  }

  function onImpact(evt = {}) {
    if (!evt) return;
    const ix = evt.x || 0;
    const iz = evt.z || 0;
    const rad = (evt.radius || 2.5) + 1.4;
    const dmg = (evt.power || 1.0) * 32;
    const dx = evt.dirX || 0;
    const dz = evt.dirZ || 1;

    if (iz > -12.0) return;

    if (Math.hypot(ix, iz + 18.5) <= rad + 2.8) {
      triggerDeskDamage(dmg, { x: ix, z: iz }, { x: dx, z: dz });
    }

    if (Math.hypot(ix + 3.88, iz + 18.72) <= rad + 1.4) {
      model.leftMonitorCrack = Math.min(1.0, model.leftMonitorCrack + 0.45);
      spawnGlassBurst(-3.88, 1.54, -18.65, 0.2, 1.0, 4, 0.7);
      tickerAccum = 1.0;
    }
    if (Math.hypot(ix - 3.88, iz + 18.72) <= rad + 1.4) {
      model.rightMonitorCrack = Math.min(1.0, model.rightMonitorCrack + 0.45);
      spawnGlassBurst(3.88, 1.54, -18.65, -0.2, 1.0, 4, 0.7);
      tickerAccum = 1.0;
    }

    for (let i = 0; i < 12; i++) {
      const v = vitrines[i];
      if (v.shattered) continue;
      const dist = Math.hypot(ix - v.glassX, iz - v.glassZ);
      if (dist <= rad + 1.35) {
        v.hp -= dmg;
        v.wobble = 0.8;
        if (v.hp <= 0) {
          shatterVitrine(i, dx, dz);
        }
      }
    }
  }

  function onBossHit(_dmg, _pos) {
    model.dipTimer = 2.4;
    model.marketCapT = Math.max(3.92, Number((model.marketCapT * 0.985).toFixed(2)));
    model.headline = 'ANALYST ALERT: KEY-MAN RISK DETECTED (-1.5%)';
    tickerAccum = 1.0;
  }

  function onRunChange(runNumber) {
    model.runNumber = Math.max(1, runNumber || 1);
    tickerAccum = 1.0;
  }

  function reset(opts = {}) {
    const keepScars = !!opts.keepScars;
    if (typeof opts.runNumber === 'number') model.runNumber = opts.runNumber;

    model.phase = 1;
    model.phaseProgress = 0;
    model.defeatedCount = 0;
    model.bossHpRatio = 1.0;
    model.mode = 'combat';
    model.marketCapT = 4.20;
    model.pctGain = 0;
    model.dipTimer = 0;
    model.p2GlassCascaded = false;
    model.headline = 'ALL-HANDS RESTRUCTURING LIVE  //  HEADCOUNT OPTIMIZATION ACTIVE';

    if (!keepScars) {
      model.deskHp = model.deskMaxHp;
      model.deskBroken = false;
      model.leftMonitorCrack = 0;
      model.rightMonitorCrack = 0;
      model.slateBroken = false;
      model.shatteredVitrines = 0;
      model.secretUnlocked = false;
      model.secretRise = 0;

      for (let i = 0; i < destructibles.length; i++) {
        destructibles[i].hp = destructibles[i].maxHp;
        destructibles[i].destroyed = false;
      }

      for (let i = 0; i < deskWedges.length; i++) {
        const w = deskWedges[i];
        w.x = w.home[0];
        w.y = w.home[1];
        w.z = w.home[2];
        w.vx = w.vy = w.vz = 0;
        w.rx = w.rz = 0;
        w.ry = w.rotY;
        w.vrx = w.vry = w.vrz = 0;
        w.launched = false;
        w.jitter = 0;
      }

      for (let i = 0; i < RUBBLE_COUNT; i++) rubblePool[i].active = false;
      for (let i = 0; i < SHARD_COUNT; i++) glassShards[i].active = false;

      for (let i = 0; i < deskProps.length; i++) {
        const p = deskProps[i];
        p.x = p.home[0];
        p.y = p.home[1];
        p.z = p.home[2];
        p.vx = p.vy = p.vz = 0;
        p.rx = p.rz = 0;
        p.ry = p.rotY;
        p.launched = false;
      }

      deskWafer.x = 1.65;
      deskWafer.y = 1.32;
      deskWafer.z = -18.35;
      deskWafer.vx = deskWafer.vy = deskWafer.vz = 0;
      deskWafer.rx = 0.42;
      deskWafer.rz = 0.15;
      deskWafer.launched = false;

      for (let i = 0; i < 12; i++) {
        const v = vitrines[i];
        v.hp = v.maxHp;
        v.shattered = false;
        v.wobble = 0;
        v.lift = 0;
      }
    }

    syncDynamicInstances(0);
    tickerAccum = 1.0;
  }

  function dispose() {
    for (let i = 0; i < ownedGeometries.length; i++) ownedGeometries[i].dispose();
    for (let i = 0; i < ownedMaterials.length; i++) ownedMaterials[i].dispose();
    for (let i = 0; i < ownedTextures.length; i++) ownedTextures[i].dispose();
    tickerCtrl.dispose();
  }

  return {
    id: ZONE_ID,
    name: ZONE_NAME,
    group,
    destructibles,
    anchors,
    hooks,
    update,
    onPhaseChange,
    onPhase2(active) {
      onPhaseChange(active ? 2 : 1, active ? 1 : 0);
    },
    onPropDamaged(ev) {
      if (!ev) return;
      const d = destructibles.find((item) => item.id === ev.id);
      if (d) d.onDamage(ev.damage || 35, ev.pos, ev.dir);
    },
    onPropDestroyed(ev) {
      if (!ev) return;
      const d = destructibles.find((item) => item.id === ev.id);
      if (d) d.onDestroy(ev.pos, ev.dir);
    },
    onEmployeeArrive,
    onEmployeeDefeated,
    onImpact,
    onBossHit,
    onRunChange,
    reset,
    dispose,
  };
}

export const ZONE_DESCRIPTOR = {
  id: ZONE_ID,
  name: ZONE_NAME,
  props: ZONE_PROPS,
  buildVisuals(ctx) {
    return createZone(ctx);
  },
};

export default ZONE_DESCRIPTOR;
