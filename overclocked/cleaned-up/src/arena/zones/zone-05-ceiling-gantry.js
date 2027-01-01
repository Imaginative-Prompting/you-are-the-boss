/**
 * src/arena/zones/zone-05-ceiling-gantry.js
 * Zone 05 — THE PRISM CROWN:
 *   1. Monumental Geodesic Prism Ceiling Deck, Biophilic Dark-Walnut Baffles & 135 kW Copper Busbars
 *   2. 6-Petal Retractable Triangular Iris Skylight w/ Articulated Hydraulic Pistons & Steam Vents
 *   3. Suspended 3-Ring Kinetic Silicon Wafer Chandelier ("The Halo of Moore") w/ Thin-Film Iridescence,
 *      Damped 2-Axis Pendulum Combat Physics, Destructible Falling Wafer Shards & P2 Astrolabe Ascension
 *   4. Overhead Polar Motorized Server-Rack Drop Gantry ("VGX-7200 Fab-Line Crane") w/ Live @36 Rack-Drop
 *      Choreography, Laser Targeting Columns, Magnetic Claws & North Jumbotron Clearance
 *   5. Progressive Employee-Linked Ceiling Dimming -> Haunting Lone Victory Spotlight
 *   6. Custom GLSL Volumetric God-Rays, Thin-Film Wafer Diffraction, Silicon Prism Core & Upward Embers
 *
 * Performance Budget: Strictly <= 14 draw calls, <= 18k triangles, 0 extra real Three.js lights,
 * zero transmission render passes, zero per-frame allocations in update().
 */

export const ZONE_ID = 'zone-05-ceiling-gantry';

// ---------------------------------------------------------------------------
// SPATIAL CONSTANTS (Aligned with src/arena/arena-layout.js & notes/arena-spec.md)
// ---------------------------------------------------------------------------
const CEILING_Y = 14.0;
const SKYLIGHT_OUTER_R = 13.85;
const SKYLIGHT_APOTHEM = SKYLIGHT_OUTER_R * Math.cos(Math.PI / 6); // 11.994m
const SKYLIGHT_HALF_BASE = SKYLIGHT_OUTER_R * 0.5;                 // 6.925m
const SKYLIGHT_HINGE_Y = 14.22;
const SKYLIGHT_PEAK_RISE = 2.48;                                   // Apex at Y = 16.70m closed
const DECK_OUTER_R = 24.75;
const GANTRY_RAIL_R = 17.6;
const GANTRY_RAIL_Y = 13.15;

// North Jumbotron clearance corridor: azimuth 0 = North (-Z).
// Patrolling perimeter racks stay strictly outside [-50 deg, +50 deg] around North!
const PATROL_RACK_COUNT = 6;
const DROP_BAY_COUNT = 3;
const TOTAL_RACKS = PATROL_RACK_COUNT + DROP_BAY_COUNT;

const CHANDELIER_P1_Y = 11.35;
const CHANDELIER_P2_Y = 13.65;
const CHANDELIER_RING_RADII = [4.65, 3.25, 1.95];
const CHANDELIER_WAFER_COUNTS = [24, 18, 12]; // 54 ring wafers + 6 orbital = 60 total
const ORBITAL_WAFER_COUNT = 6;
const TOTAL_WAFERS = 60;
const MAX_DETACHED_WAFERS = 12;

const PARTICLE_COUNT = 320;
const AMBIENT_PARTICLE_END = 160;
const STEAM_PARTICLE_END = 256;

// ---------------------------------------------------------------------------
// HELPER: Self-contained BufferGeometry merger (zero addon dependency)
// ---------------------------------------------------------------------------
function mergeBufferGeometries(THREE, geos) {
  let totalVerts = 0;
  const prepared = [];

  for (let i = 0; i < geos.length; i++) {
    const src = geos[i];
    if (!src) continue;
    const g = src.index ? src.toNonIndexed() : src.clone();
    const pos = g.getAttribute('position');
    if (!pos || pos.count === 0) {
      g.dispose();
      continue;
    }
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals();
    }
    if (!g.getAttribute('uv')) {
      const uvArr = new Float32Array(pos.count * 2);
      g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    }
    totalVerts += pos.count;
    prepared.push(g);
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let offset = 0;
  for (let i = 0; i < prepared.length; i++) {
    const g = prepared[i];
    const pos = g.getAttribute('position');
    const norm = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    const count = pos.count;

    positions.set(pos.array, offset * 3);
    normals.set(norm.array, offset * 3);
    uvs.set(uv.array, offset * 2);

    offset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.computeBoundingSphere();
  return merged;
}

function makeTransformedBox(THREE, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
  g.applyMatrix4(m);
  return g;
}

function makeStrutBetween(THREE, a, b, width, height) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 1e-4) return null;
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const g = new THREE.BoxGeometry(width, height, len);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
  const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
  g.applyMatrix4(m);
  return g;
}

function makeCylinderBetween(THREE, a, b, radius, radialSegs = 8) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 1e-4) return null;
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const g = new THREE.CylinderGeometry(radius, radius, len, radialSegs, 1, false);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
  g.applyMatrix4(m);
  return g;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) * 0.5;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// ---------------------------------------------------------------------------
// PROCEDURAL TEXTURE GENERATORS (100% offline, zero external files)
// ---------------------------------------------------------------------------
function createCanvasSafe(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeFallbackTexture(THREE, r, g, b) {
  const data = new Uint8Array([r, g, b, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.needsUpdate = true;
  return tex;
}

function createSiliconWaferTexture(THREE) {
  const canvas = createCanvasSafe(512, 512);
  if (!canvas) return makeFallbackTexture(THREE, 230, 184, 76);
  const ctx = canvas.getContext('2d');

  // Deep iridescent gold-obsidian radial base
  const grad = ctx.createRadialGradient(256, 256, 12, 256, 256, 252);
  grad.addColorStop(0.0, '#f5d27a');
  grad.addColorStop(0.35, '#d9a43d');
  grad.addColorStop(0.68, '#7a9e52');
  grad.addColorStop(0.88, '#286a62');
  grad.addColorStop(1.0, '#182428');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Micro-lithography rectangular GPU die matrix
  const step = 28;
  for (let y = 14; y < 500; y += step) {
    for (let x = 14; x < 500; x += step) {
      const dx = x + step * 0.5 - 256;
      const dy = y + step * 0.5 - 256;
      if (dx * dx + dy * dy > 236 * 236) continue;

      const hueShift = ((x * 7 + y * 13) % 36);
      ctx.fillStyle = hueShift < 12
        ? 'rgba(255, 224, 130, 0.28)'
        : hueShift < 24
          ? 'rgba(76, 255, 26, 0.20)'
          : 'rgba(56, 228, 255, 0.22)';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);

      // Internal sub-core blocks inside each die
      ctx.fillStyle = 'rgba(18, 22, 26, 0.34)';
      ctx.fillRect(x + 5, y + 5, step - 10, 6);
      ctx.fillRect(x + 5, y + 14, (step - 12) * 0.5, 7);
      ctx.fillRect(x + 15, y + 14, (step - 12) * 0.45, 7);

      // Etched scribe lines
      ctx.strokeStyle = 'rgba(255, 240, 190, 0.42)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, step - 1, step - 1);
    }
  }

  // Concentric calibration rings & specular rim bevel
  ctx.strokeStyle = 'rgba(255, 232, 165, 0.65)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 242, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(76, 255, 26, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createServerRackTextures(THREE) {
  const albedoCanvas = createCanvasSafe(512, 512);
  const emissiveCanvas = createCanvasSafe(512, 512);
  if (!albedoCanvas || !emissiveCanvas) {
    return {
      map: makeFallbackTexture(THREE, 72, 82, 96),
      emissiveMap: makeFallbackTexture(THREE, 0, 0, 0),
    };
  }

  const actx = albedoCanvas.getContext('2d');
  const ectx = emissiveCanvas.getContext('2d');

  // Calibrated mid-bright steel canvas multiplied by dark-obsidian rackMat.color (0x36404e)
  // so WebGL2 renders rich dark obsidian AND non-textured software rasterizers never show white blocks!
  actx.fillStyle = '#485464';
  actx.fillRect(0, 0, 512, 512);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 512, 512);

  // Heavy outer brushed gunmetal frame
  actx.strokeStyle = '#8b99ab';
  actx.lineWidth = 20;
  actx.strokeRect(10, 10, 492, 492);

  // Twin vertical naked copper power busbars (135 kW liquid monolith industrial design)
  const copperGrad = actx.createLinearGradient(0, 0, 26, 0);
  copperGrad.addColorStop(0, '#c87030');
  copperGrad.addColorStop(0.5, '#ffb878');
  copperGrad.addColorStop(1, '#a65522');
  actx.fillStyle = copperGrad;
  actx.fillRect(28, 24, 18, 464);
  actx.fillRect(466, 24, 18, 464);

  // Direct-to-chip emerald liquid coolant manifold pipes beside copper busbars
  actx.fillStyle = '#2d8f52';
  actx.fillRect(52, 26, 10, 460);
  actx.fillRect(450, 26, 10, 460);
  ectx.fillStyle = '#28e86c';
  ectx.fillRect(54, 28, 6, 456);
  ectx.fillRect(452, 28, 6, 456);

  // Top header stencil plate: VGX-7200 · 135 kW
  actx.fillStyle = '#5a687a';
  actx.fillRect(72, 24, 368, 42);
  actx.fillStyle = '#f0faf4';
  actx.font = 'bold 22px monospace';
  actx.textAlign = 'center';
  actx.textBaseline = 'middle';
  actx.fillText('VGX-7200  //  135 kW', 256, 46);
  ectx.fillStyle = '#4cff1a';
  ectx.font = 'bold 22px monospace';
  ectx.textAlign = 'center';
  ectx.textBaseline = 'middle';
  ectx.fillText('VGX-7200  //  135 kW', 256, 46);

  // 14 horizontal compute blade trays with ventilation grilles & status LED arrays
  const trayStart = 78;
  const trayStep = 27;
  for (let i = 0; i < 14; i++) {
    const ty = trayStart + i * trayStep;
    actx.fillStyle = i % 2 === 0 ? '#5c697a' : '#4e5a6a';
    actx.fillRect(72, ty, 368, 22);
    actx.strokeStyle = '#7c8b9e';
    actx.lineWidth = 1.5;
    actx.strokeRect(72, ty, 368, 22);

    // Perforated vent ribs
    actx.fillStyle = '#242b34';
    for (let vx = 82; vx < 340; vx += 14) {
      actx.fillRect(vx, ty + 5, 9, 12);
    }

    // Quick-disconnect steel manifold couplers
    actx.fillStyle = '#d0dce8';
    actx.fillRect(50, ty + 7, 14, 7);
    actx.fillRect(448, ty + 7, 14, 7);

    // Glowing blade telemetry LEDs (emerald, cyan, occasional amber)
    for (let l = 0; l < 6; l++) {
      const lx = 354 + l * 13;
      const ly = ty + 8;
      const hash = (i * 19 + l * 7) % 11;
      let col = '#4cff1a';
      if (hash === 0 || hash === 5) col = '#00f0a8';
      else if (hash === 9) col = '#ff9830';
      else if (hash === 3) col = '#2a5a32';

      actx.fillStyle = col;
      actx.fillRect(lx, ly, 7, 6);
      if (hash !== 3) {
        ectx.fillStyle = col;
        ectx.fillRect(lx, ly, 7, 6);
      }
    }
  }

  // Bottom industrial caution hazard strip
  const hazardY = 462;
  actx.save();
  actx.beginPath();
  actx.rect(72, hazardY, 368, 24);
  actx.clip();
  actx.fillStyle = '#2e3238';
  actx.fillRect(72, hazardY, 368, 24);
  actx.fillStyle = '#f2b840';
  for (let hx = 56; hx < 460; hx += 28) {
    actx.beginPath();
    actx.moveTo(hx, hazardY + 24);
    actx.lineTo(hx + 14, hazardY);
    actx.lineTo(hx + 24, hazardY);
    actx.lineTo(hx + 10, hazardY + 24);
    actx.closePath();
    actx.fill();
  }
  actx.restore();

  const map = new THREE.CanvasTexture(albedoCanvas);
  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  if (THREE.SRGBColorSpace) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 4;
  emissiveMap.anisotropy = 4;
  return { map, emissiveMap };
}

function createCollarPlaqueController(THREE) {
  const canvas = createCanvasSafe(2048, 256);
  const emissiveCanvas = createCanvasSafe(2048, 256);
  if (!canvas || !emissiveCanvas) {
    const fallback = makeFallbackTexture(THREE, 24, 32, 28);
    return {
      map: fallback,
      emissiveMap: fallback,
      redraw() {},
      dispose() { fallback.dispose(); },
    };
  }

  const ctx = canvas.getContext('2d');
  const ectx = emissiveCanvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  if (THREE.SRGBColorSpace) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;

  let lastKey = '';

  function redraw(mode, runNumber, defeatedCount, totalEmployees, takeoverName = '') {
    const key = `${mode}|${runNumber}|${defeatedCount}|${totalEmployees}|${takeoverName}`;
    if (key === lastKey) return;
    lastKey = key;

    // Brushed titanium collar base (multiplied by dark collarMat.color in WebGL2)
    ctx.fillStyle = '#384452';
    ctx.fillRect(0, 0, 2048, 256);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 2048, 256);

    // Subtle metallic brushed horizontal hairlines
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 0; y < 256; y += 6) {
      ctx.fillRect(0, y, 2048, 1);
    }

    const isP2 = mode === 'phase2';
    const isVictory = mode === 'victory';
    const isDefeat = mode === 'defeat';

    const accent = isVictory
      ? '#c8e4ff'
      : isDefeat
        ? '#ffaa38'
        : isP2
          ? '#4cff1a'
          : '#35e86a';
    const secondary = isVictory
      ? '#6e8aa8'
      : isDefeat
        ? '#ff4455'
        : isP2
          ? '#ff7a28'
          : '#e6b84c';

    // Top and bottom laser-etched accent rules
    ctx.fillStyle = accent;
    ctx.fillRect(0, 22, 2048, 5);
    ctx.fillRect(0, 229, 2048, 5);
    ectx.fillStyle = accent;
    ectx.fillRect(0, 22, 2048, 5);
    ectx.fillRect(0, 229, 2048, 5);

    // Run-aware Easter egg tag
    let runTag = '100% FLAT ORG · 60 DIRECT REPORTS';
    if (runNumber >= 10) runTag = 'QA SPEEDRUNNER ANOMALY DETECTED · FLOOR 42';
    else if (runNumber >= 6) runTag = 'BUILDING OPS OVERRIDE · FLOOR BUFFER ARMED';
    else if (runNumber >= 3) runTag = 'COMPLIANCE AUDIT TELEMETRY ACTIVE';

    const remaining = Math.max(0, totalEmployees - defeatedCount);
    let primaryLine;
    let subLine;
    if (isVictory) {
      primaryLine = '◈  VERDANT SILICON  ·  HEADCOUNT: 1  ·  YOU ARE THE ONLY ONE HERE  ·  $VRDT $10.00T  ◈';
      subLine = 'ALL-HANDS CONCLUDED  ·  PRISM PENTHOUSE STANDBY  ·  NO FURTHER 1-ON-1s SCHEDULED';
    } else if (isDefeat) {
      const ceoLabel = takeoverName ? String(takeoverName).toUpperCase().slice(0, 24) : 'NEW ACTING CEO';
      primaryLine = `◈  LEADERSHIP TRANSITION COMPLETE  ·  ACTING CEO: ${ceoLabel}  ·  $VRDT +14.2%  ◈`;
      subLine = 'EXECUTIVE CHAIR REASSIGNED  ·  BOARD APPROVED  ·  NEXT ALL-HANDS IN PROGRESS';
    } else if (isP2) {
      primaryLine = '▲  OVERCLOCK SINGULARITY  //  135 kW REDLINE  //  4x PHANTOM-FRAME ACTIVE  //  PRISMVERSE BREACH  ▲';
      subLine = `THERMAL THROTTLE BYPASSED  ·  REMAINING HEADCOUNT: ${remaining}  ·  ${runTag}`;
    } else {
      primaryLine = '◈  VERDANT SILICON  ·  PRISM PENTHOUSE  ·  "THE MORE YOU BUY, THE MORE YOU SAVE"  ·  $VRDT  ◈';
      subLine = `VGX-7200 FAB GANTRY ONLINE  ·  135 kW LIQUID COOLED  ·  ${runTag}`;
    }

    // Draw twice around cylinder (0..1024 and 1024..2048) so it reads crisply from every angle
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ectx.textAlign = 'center';
    ectx.textBaseline = 'middle';

    for (let rep = 0; rep < 2; rep++) {
      const cx = rep * 1024 + 512;

      // Geometric equilateral Prism emblem dividers
      for (const ex of [cx - 472, cx + 472]) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ex, 78);
        ctx.lineTo(ex - 20, 114);
        ctx.lineTo(ex + 20, 114);
        ctx.closePath();
        ctx.stroke();
        ectx.strokeStyle = accent;
        ectx.lineWidth = 3;
        ectx.beginPath();
        ectx.moveTo(ex, 78);
        ectx.lineTo(ex - 20, 114);
        ectx.lineTo(ex + 20, 114);
        ectx.closePath();
        ectx.stroke();
      }

      ctx.font = 'bold 34px monospace';
      ctx.fillStyle = '#f2faf5';
      ctx.fillText(primaryLine, cx, 96);
      ectx.font = 'bold 34px monospace';
      ectx.fillStyle = accent;
      ectx.fillText(primaryLine, cx, 96);

      ctx.font = 'bold 22px monospace';
      ctx.fillStyle = secondary;
      ctx.fillText(subLine, cx, 150);
      ectx.font = 'bold 22px monospace';
      ectx.fillStyle = secondary;
      ectx.fillText(subLine, cx, 150);

      // Wattmeter segmented bar gauge
      const segs = 24;
      const barW = 540;
      const startX = cx - barW * 0.5;
      const litSegs = isVictory ? 1 : isP2 ? segs : Math.max(4, Math.round(8 + (defeatedCount / Math.max(1, totalEmployees)) * 12));
      for (let s = 0; s < segs; s++) {
        const sx = startX + s * (barW / segs);
        const lit = s < litSegs;
        const barCol = !lit
          ? '#1a2028'
          : isVictory
            ? '#a8d4ff'
            : s > 18
              ? '#ff5a1f'
              : '#4cff1a';
        ctx.fillStyle = barCol;
        ctx.fillRect(sx, 186, barW / segs - 5, 18);
        if (lit) {
          ectx.fillStyle = barCol;
          ectx.fillRect(sx, 186, barW / segs - 5, 18);
        }
      }
    }

    map.needsUpdate = true;
    emissiveMap.needsUpdate = true;
  }

  redraw('phase1', 1, 0, 10);

  return {
    map,
    emissiveMap,
    redraw,
    dispose() {
      map.dispose();
      emissiveMap.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// GEOMETRY BUILDERS (Architectural, Chamfered, Low-Poly AAA Craft)
// ---------------------------------------------------------------------------
function buildStaticObsidianCeiling(THREE) {
  const parts = [];
  const segs = 12;

  // 1. 12-sided faceted penthouse ceiling soffit ring (R = 13.85 .. 24.75, Y = 13.95 .. 14.80)
  // Built from 12 trapezoidal slab segments around the perimeter for exact hexagonal-12 alignment
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const am = (a0 + a1) * 0.5;
    const midR = (SKYLIGHT_OUTER_R + DECK_OUTER_R) * 0.5;
    const radialDepth = DECK_OUTER_R - SKYLIGHT_OUTER_R;
    const chordW = 2 * DECK_OUTER_R * Math.sin(Math.PI / segs) + 0.35;
    const cx = Math.sin(am) * midR;
    const cz = -Math.cos(am) * midR;
    parts.push(makeTransformedBox(THREE, chordW, 0.72, radialDepth, cx, 14.38, cz, 0, -am, 0));

    // Inner chamfered skylight tension collar beam (R = 13.65, Y = 13.55..14.35)
    const collarChord = 2 * SKYLIGHT_OUTER_R * Math.sin(Math.PI / segs) + 0.25;
    const colX = Math.sin(am) * (SKYLIGHT_OUTER_R - 0.05);
    const colZ = -Math.cos(am) * (SKYLIGHT_OUTER_R - 0.05);
    parts.push(makeTransformedBox(THREE, collarChord, 0.86, 0.82, colX, 13.95, colZ, 0, -am, 0));

    // Radial structural cathedral I-beam rib every 30 deg (matching @66 perimeter mullions!)
    const pInner = new THREE.Vector3(Math.sin(a0) * (SKYLIGHT_OUTER_R - 0.1), 13.78, -Math.cos(a0) * (SKYLIGHT_OUTER_R - 0.1));
    const pOuter = new THREE.Vector3(Math.sin(a0) * (DECK_OUTER_R - 0.35), 13.78, -Math.cos(a0) * (DECK_OUTER_R - 0.35));
    const ribWeb = makeStrutBetween(THREE, pInner, pOuter, 0.34, 0.54);
    if (ribWeb) parts.push(ribWeb);
    const pInnerFlange = new THREE.Vector3(pInner.x, 13.50, pInner.z);
    const pOuterFlange = new THREE.Vector3(pOuter.x, 13.50, pOuter.z);
    const ribFlange = makeStrutBetween(THREE, pInnerFlange, pOuterFlange, 0.58, 0.10);
    if (ribFlange) parts.push(ribFlange);

    // Outer perimeter fascia drop-lip sealing neatly onto @66 glass curtain wall (R = 24.1m)
    const fasX = Math.sin(am) * 24.25;
    const fasZ = -Math.cos(am) * 24.25;
    parts.push(makeTransformedBox(THREE, chordW, 0.95, 0.65, fasX, 13.85, fasZ, 0, -am, 0));
  }

  // 2. 6 Watertight Hexagonal-to-Dodecagonal Spandrel Filler Decks + Heavy Hinge Trunnions
  // Seals the exact gap between the 6 straight hex petal bases (R=11.99m) and 12-sided roof deck (R=13.85m)!
  for (let i = 0; i < 6; i++) {
    const theta = (i + 0.5) * (Math.PI / 3);
    const spandrelR = (SKYLIGHT_APOTHEM + SKYLIGHT_OUTER_R) * 0.5 + 0.08;
    const spandrelDepth = (SKYLIGHT_OUTER_R - SKYLIGHT_APOTHEM) + 0.55;
    const spx = Math.sin(theta) * spandrelR;
    const spz = Math.cos(theta) * spandrelR;
    parts.push(makeTransformedBox(THREE, SKYLIGHT_HALF_BASE * 1.98, 0.56, spandrelDepth, spx, 14.32, spz, 0, theta, 0));

    const hx = Math.sin(theta) * (SKYLIGHT_APOTHEM + 0.58);
    const hz = Math.cos(theta) * (SKYLIGHT_APOTHEM + 0.58);
    parts.push(makeTransformedBox(THREE, 2.8, 0.72, 1.35, hx, 14.34, hz, 0, theta, 0));
    // Twin corner exhaust vent cowlings
    const cornerAng = i * (Math.PI / 3);
    const vx = Math.sin(cornerAng) * (SKYLIGHT_OUTER_R + 0.35);
    const vz = Math.cos(cornerAng) * (SKYLIGHT_OUTER_R + 0.35);
    parts.push(makeTransformedBox(THREE, 0.85, 0.65, 0.85, vx, 14.12, vz, 0, cornerAng, 0));
  }

  // 3. Circular Industrial Monorail Gantry Track (R = 17.6m, Y = 13.15m) + 12 ceiling hangers
  const railSegs = 24;
  for (let i = 0; i < railSegs; i++) {
    const a0 = (i / railSegs) * Math.PI * 2;
    const a1 = ((i + 1) / railSegs) * Math.PI * 2;
    for (const rOff of [-0.26, 0.26]) {
      const rr = GANTRY_RAIL_R + rOff;
      const p0 = new THREE.Vector3(Math.sin(a0) * rr, GANTRY_RAIL_Y, -Math.cos(a0) * rr);
      const p1 = new THREE.Vector3(Math.sin(a1) * rr, GANTRY_RAIL_Y, -Math.cos(a1) * rr);
      const seg = makeStrutBetween(THREE, p0, p1, 0.16, 0.28);
      if (seg) parts.push(seg);
    }
    if (i % 2 === 0) {
      // Cross tie & vertical ceiling hanger up to Y = 14.0m
      const cx = Math.sin(a0) * GANTRY_RAIL_R;
      const cz = -Math.cos(a0) * GANTRY_RAIL_R;
      parts.push(makeTransformedBox(THREE, 0.82, 0.12, 0.18, cx, GANTRY_RAIL_Y + 0.18, cz, 0, -a0 + Math.PI * 0.5, 0));
      parts.push(makeTransformedBox(THREE, 0.18, 0.85, 0.18, cx, GANTRY_RAIL_Y + 0.62, cz, 0, -a0, 0));
    }
  }

  // 4. North WorkLink Jumbotron Ceiling Suspension Cradle (Z = -22.0, X = +-5.6, Y = 12.66..14.0)
  // Visually anchors @67's monumental curved 14m x 6.2m Jumbotron to the Penthouse roof!
  for (const jx of [-5.6, 0.0, 5.6]) {
    parts.push(makeTransformedBox(THREE, 0.32, 1.32, 0.42, jx, 13.34, -22.05, 0, 0, 0));
    parts.push(makeTransformedBox(THREE, 0.68, 0.16, 0.68, jx, 12.74, -22.05, 0, 0, 0));
  }
  parts.push(makeTransformedBox(THREE, 13.8, 0.26, 0.45, 0, 13.18, -22.05, 0, 0, 0));

  return mergeBufferGeometries(THREE, parts);
}

function buildStaticWalnutBaffles(THREE) {
  const parts = [];
  // Biophilic Silicon-Valley luxury dark walnut acoustic ceiling slats & triangular prism baffles
  // Positioned at Y = 13.45..13.90m (cleanly above @67's Y = 12.6m Jumbotron!)
  const rings = [
    { radius: 15.8, count: 18, len: 2.2, depth: 0.42 },
    { radius: 20.6, count: 18, len: 3.1, depth: 0.46 },
  ];
  for (let rIdx = 0; rIdx < rings.length; rIdx++) {
    const ring = rings[rIdx];
    for (let i = 0; i < ring.count; i++) {
      const ang = ((i + (rIdx * 0.5)) / ring.count) * Math.PI * 2;
      const x = Math.sin(ang) * ring.radius;
      const z = -Math.cos(ang) * ring.radius;
      // Sleek angled acoustic timber fin
      parts.push(makeTransformedBox(THREE, ring.len, ring.depth, 0.14, x, 13.68, z, 0.16, -ang, 0));
    }
  }
  // 12 recessed warm walnut architectural coffer inlays between radial obsidian ribs
  for (let i = 0; i < 12; i++) {
    const am = ((i + 0.5) / 12) * Math.PI * 2;
    const x = Math.sin(am) * 19.6;
    const z = -Math.cos(am) * 19.6;
    parts.push(makeTransformedBox(THREE, 4.2, 0.10, 5.2, x, 13.98, z, 0, -am, 0));
  }
  return mergeBufferGeometries(THREE, parts);
}

function buildStaticCopperBusbars(THREE) {
  const parts = [];
  const segs = 24;
  // Twin gleaming exposed 135 kW copper busbar rings hugging the skylight collar & gantry rail
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;

    // Collar busbar ring (R = 14.08, Y = 13.52)
    const p0 = new THREE.Vector3(Math.sin(a0) * 14.08, 13.52, -Math.cos(a0) * 14.08);
    const p1 = new THREE.Vector3(Math.sin(a1) * 14.08, 13.52, -Math.cos(a1) * 14.08);
    const b0 = makeCylinderBetween(THREE, p0, p1, 0.065, 6);
    if (b0) parts.push(b0);

    // Gantry power feed copper rail (R = 17.60, Y = 13.34)
    const g0 = new THREE.Vector3(Math.sin(a0) * GANTRY_RAIL_R, GANTRY_RAIL_Y + 0.21, -Math.cos(a0) * GANTRY_RAIL_R);
    const g1 = new THREE.Vector3(Math.sin(a1) * GANTRY_RAIL_R, GANTRY_RAIL_Y + 0.21, -Math.cos(a1) * GANTRY_RAIL_R);
    const b1 = makeCylinderBetween(THREE, g0, g1, 0.055, 6);
    if (b1) parts.push(b1);
  }

  // 6 heavy twin radial copper feeder conduits running along alternating structural ribs
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    for (const side of [-0.28, 0.28]) {
      const perpX = Math.cos(ang) * side;
      const perpZ = Math.sin(ang) * side;
      const p0 = new THREE.Vector3(Math.sin(ang) * 14.0 + perpX, 13.54, -Math.cos(ang) * 14.0 + perpZ);
      const p1 = new THREE.Vector3(Math.sin(ang) * 23.6 + perpX, 13.54, -Math.cos(ang) * 23.6 + perpZ);
      const pipe = makeCylinderBetween(THREE, p0, p1, 0.06, 6);
      if (pipe) parts.push(pipe);
    }
  }
  return mergeBufferGeometries(THREE, parts);
}

/**
 * Local-frame geodesic equilateral triangular skylight petal frame:
 * Origin (0,0,0) = outer base hinge midpoint; +Z points radially INWARD to apex.
 */
function buildSkylightPetalFrameGeo(THREE) {
  const parts = [];
  const vL = new THREE.Vector3(-SKYLIGHT_HALF_BASE, 0, 0);
  const vR = new THREE.Vector3(+SKYLIGHT_HALF_BASE, 0, 0);
  const vA = new THREE.Vector3(0, SKYLIGHT_PEAK_RISE, SKYLIGHT_APOTHEM);

  const mL = new THREE.Vector3().addVectors(vL, vA).multiplyScalar(0.5);
  const mR = new THREE.Vector3().addVectors(vR, vA).multiplyScalar(0.5);
  const mB = new THREE.Vector3(0, 0, 0); // midpoint of base

  // Heavy outer perimeter frame beams
  parts.push(makeStrutBetween(THREE, vL, vR, 0.34, 0.42));
  parts.push(makeStrutBetween(THREE, vL, vA, 0.30, 0.38));
  parts.push(makeStrutBetween(THREE, vR, vA, 0.30, 0.38));

  // Geodesic internal triangular mullions (subdividing into 4 crystal triangles!)
  parts.push(makeStrutBetween(THREE, mL, mR, 0.16, 0.24));
  parts.push(makeStrutBetween(THREE, mL, mB, 0.16, 0.24));
  parts.push(makeStrutBetween(THREE, mR, mB, 0.16, 0.24));

  // Central spine stiffener from base midpoint to apex
  parts.push(makeStrutBetween(THREE, mB, vA, 0.14, 0.20));

  // Twin hydraulic hinge lugs near outer base (X = +-2.8m, Z = 1.6m)
  for (const sx of [-2.8, 2.8]) {
    parts.push(makeTransformedBox(THREE, 0.36, 0.46, 0.72, sx, -0.10, 1.55, 0, 0, 0));
  }

  // Sculpted apex prism locking tip
  parts.push(makeTransformedBox(THREE, 0.56, 0.42, 0.56, vA.x, vA.y, vA.z - 0.28, 0, Math.PI * 0.25, 0));

  return mergeBufferGeometries(THREE, parts);
}

function buildSkylightPetalGlassGeo(THREE) {
  const geo = new THREE.BufferGeometry();
  const inset = 0.985;
  const xL = -SKYLIGHT_HALF_BASE * inset;
  const xR = SKYLIGHT_HALF_BASE * inset;
  const yOff = -0.04;
  const zB = 0.12;
  const yA = SKYLIGHT_PEAK_RISE - 0.04;
  const zA = SKYLIGHT_APOTHEM * inset;

  const positions = new Float32Array([
    xL, yOff, zB,
    xR, yOff, zB,
    0, yA, zA,
  ]);
  const uvs = new Float32Array([
    0, 0,
    1, 0,
    0.5, 1,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Chamfered architectural halo ring (unit radius 1.0, scaled per gimbal ring).
 */
function buildChamferedHaloRingGeo(THREE) {
  const segs = 36;
  const parts = [];
  const r = 1.0;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const p0 = new THREE.Vector3(Math.cos(a0) * r, 0, Math.sin(a0) * r);
    const p1 = new THREE.Vector3(Math.cos(a1) * r, 0, Math.sin(a1) * r);
    const seg = makeStrutBetween(THREE, p0, p1, 0.048, 0.072);
    if (seg) parts.push(seg);
  }
  return mergeBufferGeometries(THREE, parts);
}

/**
 * Sculpted VGX-7200 Liquid-Cooled Server Monolith unit geometry (1x1x1 centered at origin):
 * Beveled compute chassis + top coolant manifold crown + exposed vertical busbar rails + corner fins.
 */
function buildServerRackUnitGeo(THREE) {
  const parts = [];
  parts.push(new THREE.BoxGeometry(0.90, 0.88, 0.90));
  parts.push(makeTransformedBox(THREE, 1.0, 0.09, 1.0, 0, 0.455, 0));
  parts.push(makeTransformedBox(THREE, 0.98, 0.06, 0.98, 0, -0.47, 0));
  // Top twin liquid-cooling manifold blocks
  parts.push(makeTransformedBox(THREE, 0.28, 0.08, 0.82, -0.24, 0.51, 0));
  parts.push(makeTransformedBox(THREE, 0.28, 0.08, 0.82, 0.24, 0.51, 0));
  // Four chamfered corner structural vertical columns
  for (const sx of [-0.45, 0.45]) {
    for (const sz of [-0.45, 0.45]) {
      parts.push(makeTransformedBox(THREE, 0.11, 0.94, 0.11, sx, 0, sz));
    }
  }
  return mergeBufferGeometries(THREE, parts);
}

/**
 * Sculpted Triangular Silicon Prism Singularity Core (centerpiece chandelier sculpture, 1 DC!).
 */
function buildPrismCoreGeo(THREE) {
  const parts = [];
  // Primary faceted crystalline spire
  const main = new THREE.OctahedronGeometry(0.96, 1);
  main.scale(0.86, 1.62, 0.86);
  parts.push(main);

  // Sculpted upper & lower razor crystal needles
  const topNeedle = new THREE.ConeGeometry(0.32, 0.95, 6);
  topNeedle.translate(0, 1.55, 0);
  parts.push(topNeedle);

  const botNeedle = new THREE.ConeGeometry(0.32, 1.15, 6);
  botNeedle.rotateX(Math.PI);
  botNeedle.translate(0, -1.62, 0);
  parts.push(botNeedle);

  // 3 sculpted equilateral prism crown fins orbiting the equator
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    parts.push(makeTransformedBox(THREE, 0.14, 1.18, 0.46, Math.sin(a) * 0.92, 0, Math.cos(a) * 0.92, 0.18, a, 0));
  }

  return mergeBufferGeometries(THREE, parts);
}

/**
 * Custom GLSL Rain-Streaked & Lightning-Glint Skylight Glass Shader (ZERO transmission pass cost!).
 * Shows subtle sliding storm rain streaks & reflections across the 6 triangular skylight panes in P1,
 * flashes with distant lightning, and ignites with emerald mullion refraction in P2!
 */
function createSkylightStormGlassMaterial(THREE) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOverclock: { value: 0 },
      uLightning: { value: 0 },
      uVictory: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          mat4 instMat = instanceMatrix;
        #else
          mat4 instMat = mat4(1.0);
        #endif
        vec4 wp = modelMatrix * instMat * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix * instMat) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOverclock;
      uniform float uLightning;
      uniform float uVictory;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(clamp(1.0 - abs(dot(N, V)), 0.0001, 1.0), 2.2);

        // Procedural rain streaks sliding down from skylight apex (vUv.y = 1) toward outer eaves (vUv.y = 0)
        vec2 rainGrid = vec2(vUv.x * 26.0, vUv.y * 12.0 + uTime * (1.35 + uOverclock * 1.1));
        vec2 cellId = floor(rainGrid);
        vec2 cellUv = fract(rainGrid) - 0.5;
        float rnd = hash21(cellId);
        float dropX = cellUv.x + (rnd - 0.5) * 0.45;
        float streak = smoothstep(0.14, 0.02, abs(dropX)) * smoothstep(0.45, -0.45, cellUv.y) * step(0.55, rnd);
        float headDrop = smoothstep(0.11, 0.02, length(vec2(dropX, cellUv.y + 0.28) * vec2(1.0, 1.6))) * step(0.55, rnd);
        float rainGlint = (streak * 0.45 + headDrop * 0.95) * (1.0 - uVictory * 0.6);

        // Triangular pane bevel sheen near edges
        float edgeDist = min(vUv.y, min(vUv.x, 1.0 - vUv.x));
        float edgeHighlight = smoothstep(0.12, 0.0, edgeDist);

        vec3 glassBase = vec3(0.06, 0.11, 0.16);
        vec3 skyRefl = mix(vec3(0.16, 0.34, 0.44), vec3(0.22, 0.95, 0.46), uOverclock * 0.85);
        vec3 lightningCol = vec3(0.68, 0.92, 1.0) * uLightning * 1.35;
        vec3 rainCol = mix(vec3(0.65, 0.88, 0.95), vec3(0.35, 1.15, 0.55), uOverclock) * rainGlint * 0.65;

        vec3 col = glassBase
          + skyRefl * (0.28 + fresnel * 0.85 + edgeHighlight * (0.30 + uOverclock * 0.75))
          + rainCol
          + lightningCol;

        float alpha = clamp(0.22 + fresnel * 0.34 + rainGlint * 0.18 + uLightning * 0.25 + edgeHighlight * 0.16, 0.18, 0.72);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// ---------------------------------------------------------------------------
// CUSTOM GLSL SHADERS (Iridescent Wafer, Silicon Prism Core, Volumetric Beams, Particles)
// ---------------------------------------------------------------------------
function createIridescentWaferMaterial(THREE, waferTex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOverclock: { value: 0 },
      uImpactFlash: { value: 0 },
      uVictory: { value: 0 },
      uWaferTex: { value: waferTex },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vInstanceSeed;

      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          mat4 instMat = instanceMatrix;
          vInstanceSeed = float(gl_InstanceID) * 0.37;
        #else
          mat4 instMat = mat4(1.0);
          vInstanceSeed = 0.0;
        #endif
        vec4 wp = modelMatrix * instMat * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix * instMat) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOverclock;
      uniform float uImpactFlash;
      uniform float uVictory;
      uniform sampler2D uWaferTex;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vInstanceSeed;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = pow(max(1.0 - ndotv, 0.0001), 2.4);

        vec3 texCol = texture2D(uWaferTex, vUv).rgb;

        // Thin-film rainbow silicon diffraction: Gold -> Verdant Emerald -> Prism Cyan -> Copper
        float phase = ndotv * 5.2 + uTime * (0.45 + uOverclock * 1.4) + vInstanceSeed;
        vec3 irid = 0.5 + 0.5 * cos(phase + vec3(0.0, 2.1, 4.2));
        vec3 goldTint = vec3(0.95, 0.75, 0.32);
        vec3 emeraldTint = vec3(0.30, 1.0, 0.14);
        vec3 cyanTint = vec3(0.22, 0.92, 1.0);
        vec3 copperTint = vec3(1.0, 0.45, 0.14);

        vec3 thinFilm = mix(goldTint, emeraldTint, irid.g);
        thinFilm = mix(thinFilm, cyanTint, irid.b * 0.45);
        thinFilm = mix(thinFilm, copperTint, uOverclock * (0.35 + 0.35 * irid.r));

        // Dual analytical studio lights for crisp metallic glint even without envMap
        vec3 L1 = normalize(vec3(0.35, 0.85, 0.42));
        vec3 L2 = normalize(vec3(-0.6, -0.4, -0.7));
        vec3 H1 = normalize(L1 + V);
        vec3 H2 = normalize(L2 + V);
        float spec1 = pow(max(dot(N, H1), 0.0001), 42.0);
        float spec2 = pow(max(dot(N, H2), 0.0001), 28.0);
        float diff = 0.35 + 0.65 * abs(dot(N, L1));

        // Restrained HDR bloom cap so wafers shimmer with rich gold-emerald iridescence without clipping pure white
        vec3 base = texCol * thinFilm * diff * 0.92;
        vec3 rimGlow = mix(vec3(0.95, 0.74, 0.30), vec3(0.28, 1.12, 0.36), 0.48 + 0.52 * uOverclock) * fresnel * (0.68 + uOverclock * 0.95);
        vec3 specGlow = (goldTint * spec1 * 0.88 + emeraldTint * spec2 * 0.65) * (0.85 + uOverclock * 0.85);
        vec3 impactPulse = vec3(0.55, 1.35, 0.40) * uImpactFlash * (0.45 + fresnel);

        vec3 finalCol = min(base + rimGlow + specGlow + impactPulse, vec3(1.65));

        // Victory dimming: cold metallic silence
        vec3 coldMono = vec3(dot(finalCol, vec3(0.299, 0.587, 0.114))) * vec3(0.65, 0.82, 1.0) * 0.45;
        finalCol = mix(finalCol, coldMono, uVictory * 0.82);

        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

function createPrismCoreMaterial(THREE) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOverclock: { value: 0 },
      uImpactFlash: { value: 0 },
      uVictory: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOverclock;
      uniform float uImpactFlash;
      uniform float uVictory;

      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(clamp(1.0 - abs(dot(N, V)), 0.0001, 1.0), 2.2);

        // Internal silicon die lattice bands flowing vertically through the crystal
        float gridY = abs(sin(vLocalPos.y * 14.0 - uTime * 2.4));
        float gridX = abs(sin((vLocalPos.x + vLocalPos.z) * 12.0 + uTime * 1.1));
        float lattice = smoothstep(0.86, 0.99, max(gridY, gridX));

        vec3 darkObsidian = vec3(0.05, 0.08, 0.09);
        vec3 p1Accent = vec3(0.30, 1.05, 0.25);
        vec3 p2Accent = mix(vec3(0.15, 1.25, 0.72), vec3(1.15, 0.52, 0.16), 0.35 + 0.35 * sin(uTime * 3.5));
        vec3 energyCol = mix(p1Accent, p2Accent, uOverclock);

        float pulse = 0.80 + (0.12 + uOverclock * 0.08) * sin(uTime * 2.6);
        vec3 col = darkObsidian
          + energyCol * lattice * (0.65 + uOverclock * 1.15) * pulse
          + energyCol * fresnel * (0.95 + uOverclock * 1.55)
          + vec3(0.6, 1.4, 0.45) * uImpactFlash * 1.1;

        // Cold dim slate in Victory mode
        vec3 vicCol = vec3(0.16, 0.22, 0.30) + vec3(0.45, 0.65, 0.90) * fresnel * 0.45;
        col = mix(col, vicCol, uVictory * 0.88);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createVolumetricBeamsMaterial(THREE) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aBeamColor;
      attribute vec4 aBeamParams; // x=intensity, y=scrollSpeed, z=fresnelPow, w=scanMode (0=godray, 1=laserDrop, 2=conduit)

      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vBeamColor;
      varying vec4 vBeamParams;

      void main() {
        vUv = uv;
        vBeamColor = aBeamColor;
        vBeamParams = aBeamParams;
        #ifdef USE_INSTANCING
          mat4 instMat = instanceMatrix;
        #else
          mat4 instMat = mat4(1.0);
        #endif
        vec4 wp = modelMatrix * instMat * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix * instMat) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vBeamColor;
      varying vec4 vBeamParams;

      void main() {
        float intensity = vBeamParams.x;
        if (intensity <= 0.002) discard;

        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        // Soft cylindrical edge falloff (brightest through center, zero at silhouette edge!)
        float edgeFade = pow(clamp(abs(dot(N, V)), 0.0001, 1.0), max(0.6, vBeamParams.z));

        // Vertical fade: smooth top entry & soft floor dissipation
        float topFade = smoothstep(1.0, 0.84, vUv.y);
        float botFade = smoothstep(0.0, 0.22, vUv.y);
        float vFade = topFade * botFade;

        float speed = vBeamParams.y;
        float mode = vBeamParams.w;

        // Animated procedural volumetric dust streaks / scan bands
        float streak1 = 0.5 + 0.5 * sin(vUv.x * 25.1327 + uTime * 0.45 + vUv.y * 4.0);
        float streak2 = 0.5 + 0.5 * sin(vUv.x * 12.5664 - uTime * 0.30 - vUv.y * 7.0);
        float pattern = mix(0.70, 1.0, streak1 * 0.6 + streak2 * 0.4);

        if (mode > 0.5 && mode < 1.5) {
          // Mode 1: Rack-Drop targeting laser column (crisp descending warning scan-rings!)
          float scan = smoothstep(0.65, 0.98, 0.5 + 0.5 * sin(vUv.y * 34.0 + uTime * speed * 9.0));
          pattern = 0.55 + 0.85 * scan;
          vFade = smoothstep(1.0, 0.92, vUv.y) * smoothstep(0.0, 0.06, vUv.y);
        } else if (mode >= 1.5) {
          // Mode 2: P2 Sky Conduit / Victory Spotlight
          float surge = 0.72 + 0.28 * sin(vUv.y * 18.0 - uTime * speed * 6.0);
          pattern = surge * (0.8 + 0.2 * streak1);
          vFade = smoothstep(1.0, 0.88, vUv.y) * smoothstep(0.0, 0.12, vUv.y);
        }

        float alpha = edgeFade * vFade * pattern * intensity;
        gl_FragColor = vec4(vBeamColor * alpha, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

function createCeilingParticlesMaterial(THREE) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1.0 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aAlpha;
      attribute vec3 aColor;
      uniform float uPixelRatio;

      varying float vAlpha;
      varying vec3 vColor;

      void main() {
        vAlpha = aAlpha;
        vColor = aColor;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (260.0 / max(1.0, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying vec3 vColor;
      void main() {
        if (vAlpha <= 0.01) discard;
        vec2 c = gl_PointCoord - 0.5;
        float r2 = dot(c, c);
        if (r2 > 0.25) discard;
        float soft = exp(-r2 * 14.0);
        gl_FragColor = vec4(vColor * soft * vAlpha, soft * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

// ---------------------------------------------------------------------------
// MAIN ZONE FACTORY
// ---------------------------------------------------------------------------
export function createZone(ctx = {}) {
  const THREE = ctx.THREE;
  if (!THREE) {
    throw new Error(`[${ZONE_ID}] ctx.THREE is required`);
  }

  const mats = ctx.materials || {};
  const emit = typeof ctx.emit === 'function' ? ctx.emit : () => {};
  const bus = ctx.bus || null;

  const group = new THREE.Group();
  group.name = ZONE_ID;

  // Track resources we own for clean dispose()
  const ownedGeometries = [];
  const ownedMaterials = [];
  const ownedTextures = [];
  const unsubFns = [];

  const trackGeo = (g) => { ownedGeometries.push(g); return g; };
  const trackMat = (m) => { ownedMaterials.push(m); return m; };
  const trackTex = (t) => { ownedTextures.push(t); return t; };

  // -------------------------------------------------------------------------
  // 1. RESOLVE SHARED @74 PBR MATERIALS (with rich procedural fallbacks!)
  // -------------------------------------------------------------------------
  const obsidianMat = mats.darkTitanium || mats.anodizedObsidian || mats.brushedTitanium || trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x171c24,
      metalness: 0.84,
      roughness: 0.30,
      envMapIntensity: 1.4,
    })
  );

  const walnutMat = mats.darkWalnut || trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3d2518,
      metalness: 0.08,
      roughness: 0.54,
      envMapIntensity: 0.9,
    })
  );

  const copperMat = mats.copperHeatpipe || trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd87a3c,
      metalness: 0.92,
      roughness: 0.22,
      envMapIntensity: 1.6,
    })
  );

  const chromeMat = mats.chromeSteel || mats.chrome || mats.brushedTitanium || trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9aa6b4,
      metalness: 0.92,
      roughness: 0.20,
      envMapIntensity: 1.7,
    })
  );

  // Custom GLSL Rain-Streaked & Lightning-Glint Skylight Glass (ZERO transmission pass!)
  const skylightGlassMat = trackMat(createSkylightStormGlassMaterial(THREE));

  // Procedural custom textures
  const waferTex = trackTex(createSiliconWaferTexture(THREE));
  const rackTextures = createServerRackTextures(THREE);
  trackTex(rackTextures.map);
  trackTex(rackTextures.emissiveMap);
  const collarPlaque = createCollarPlaqueController(THREE);

  // -------------------------------------------------------------------------
  // 2. BUILD ALL 14 DRAW-CALL MESHES
  // -------------------------------------------------------------------------

  // DC #1: Static Structural Obsidian Ceiling Deck, 12 Cathedral Ribs, Gantry Rail & Jumbotron Mounts
  const staticObsidianGeo = trackGeo(buildStaticObsidianCeiling(THREE));
  const staticObsidianMesh = new THREE.Mesh(staticObsidianGeo, obsidianMat);
  staticObsidianMesh.name = 'z05_static_obsidian_ceiling';
  group.add(staticObsidianMesh);

  // DC #2: Static Warm Dark-Walnut Acoustic Baffles & Coffer Inlays
  const staticWalnutGeo = trackGeo(buildStaticWalnutBaffles(THREE));
  const staticWalnutMesh = new THREE.Mesh(staticWalnutGeo, walnutMat);
  staticWalnutMesh.name = 'z05_static_walnut_baffles';
  group.add(staticWalnutMesh);

  // DC #3: Static Exposed 135 kW Copper Power Busbars & Radial Coolant Feeders
  const staticCopperGeo = trackGeo(buildStaticCopperBusbars(THREE));
  const staticCopperMesh = new THREE.Mesh(staticCopperGeo, copperMat);
  staticCopperMesh.name = 'z05_static_copper_busbars';
  group.add(staticCopperMesh);

  // DC #4: Corporate Etched Skylight Collar Plaque (tapered inward cylinder facing floor!)
  const collarGeo = trackGeo(new THREE.CylinderGeometry(13.42, 13.68, 0.66, 24, 1, true));
  const collarMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x2c3440,
    map: collarPlaque.map,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: collarPlaque.emissiveMap,
    emissiveIntensity: 1.25,
    metalness: 0.72,
    roughness: 0.34,
    side: THREE.BackSide, // Inward facing toward arena!
  }));
  const collarMesh = new THREE.Mesh(collarGeo, collarMat);
  collarMesh.position.set(0, 13.92, 0);
  collarMesh.name = 'z05_corporate_collar_plaque';
  group.add(collarMesh);

  // DC #5: 6 Animated Triangular Geodesic Skylight Petal Frames (InstancedMesh x6)
  const petalFrameGeo = trackGeo(buildSkylightPetalFrameGeo(THREE));
  const skylightFramesInst = new THREE.InstancedMesh(petalFrameGeo, obsidianMat, 6);
  skylightFramesInst.name = 'z05_skylight_petal_frames';
  skylightFramesInst.frustumCulled = false;
  group.add(skylightFramesInst);

  // DC #6: 6 Animated Triangular Skylight Glass Panes (InstancedMesh x6)
  const petalGlassGeo = trackGeo(buildSkylightPetalGlassGeo(THREE));
  const skylightGlassInst = new THREE.InstancedMesh(petalGlassGeo, skylightGlassMat, 6);
  skylightGlassInst.name = 'z05_skylight_petal_glass';
  skylightGlassInst.frustumCulled = false;
  skylightGlassInst.renderOrder = 2;
  group.add(skylightGlassInst);

  // DC #7: Dynamic Articulated Mechanical Parts (InstancedMesh x84)
  // Layout:
  //   0..11   (12) Skylight hydraulic actuator pistons (2 per petal)
  //   12..17  (6)  Chandelier tension suspension cables (retract in P2!)
  //   18..20  (3)  Overhead polar radial gantry crane bridge beams
  //   21..23  (3)  Motorized gantry trolley carriages
  //   24..35  (12) Articulated magnetic rack grapple claws (4 per drop bay)
  //   36..47  (12) 6 perimeter rack patrol carriages + twin grapple arms
  //   48..59  (12) Chandelier ring radial support spokes (4 per gimbal ring)
  //   60..83  (24) Spare mechanical couplings / Jumbotron cable stays
  const MECH_COUNT = 84;
  const unitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const mechInst = new THREE.InstancedMesh(unitBoxGeo, chromeMat, MECH_COUNT);
  mechInst.name = 'z05_dynamic_mechanisms';
  mechInst.frustumCulled = false;
  group.add(mechInst);

  // DC #8: Dynamic HDR Emissive Accents (InstancedMesh x64, triggers selective bloom!)
  // Layout:
  //   0..9    (10) Employee-linked perimeter warm tungsten cove luminaire panels (dim 1-by-1 per KO!)
  //   10..21  (12) Radial cathedral rib emerald LED inlay strips
  //   22..33  (12) Skylight petal inner-seam LED trim strips (2 per petal, moving with petals!)
  //   34..39  (6)  Skylight corner spinning retraction / rack-drop strobe beacons
  //   40..42  (3)  Active gantry drop-trolley targeting strobe collars
  //   43..54  (12) Perimeter patrolling rack emerald coolant umbilical glow tubes (2 per rack)
  //   55..63  (9)  Drop-bay warning bars & chandelier core vertical accent needles
  const EMISSIVE_COUNT = 64;
  const emissiveUnitMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  }));
  const emissiveInst = new THREE.InstancedMesh(unitBoxGeo, emissiveUnitMat, EMISSIVE_COUNT);
  emissiveInst.name = 'z05_dynamic_emissives';
  emissiveInst.frustumCulled = false;
  group.add(emissiveInst);

  // DC #9: 3 Concentric Gimbaled Chandelier Titanium Rings + 3 Nested Copper Coolant Rings (InstancedMesh x6)
  const haloRingGeo = trackGeo(buildChamferedHaloRingGeo(THREE));
  const chandelierRingMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff, // Tinted via instanceColor (titanium silver-obsidian & polished copper)
    metalness: 0.90,
    roughness: 0.22,
    envMapIntensity: 1.7,
  }));
  const chandelierRingsInst = new THREE.InstancedMesh(haloRingGeo, chandelierRingMat, 6);
  chandelierRingsInst.name = 'z05_chandelier_gimbal_rings';
  chandelierRingsInst.frustumCulled = false;
  group.add(chandelierRingsInst);

  // DC #10: 60 Iridescent 300mm Silicon Wafer Medallions (InstancedMesh x60, Custom Thin-Film GLSL!)
  const waferGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.032, 18));
  const waferMat = trackMat(createIridescentWaferMaterial(THREE, waferTex));
  const wafersInst = new THREE.InstancedMesh(waferGeo, waferMat, TOTAL_WAFERS);
  wafersInst.name = 'z05_chandelier_wafers';
  wafersInst.frustumCulled = false;
  group.add(wafersInst);

  // DC #11: Centerpiece Sculpted Faceted Silicon Prism Core Spire (Custom GLSL Singularity Crystal!)
  const coreGeo = trackGeo(buildPrismCoreGeo(THREE));
  const coreMat = trackMat(createPrismCoreMaterial(THREE));
  const prismCoreMesh = new THREE.Mesh(coreGeo, coreMat);
  prismCoreMesh.name = 'z05_chandelier_prism_core';
  prismCoreMesh.position.set(0, CHANDELIER_P1_Y, 0);
  group.add(prismCoreMesh);

  // DC #12: 9 Liquid-Cooled VGX-7200 Server Racks (6 Perimeter Patrol + 3 Active Drop Bays)
  const rackUnitGeo = trackGeo(buildServerRackUnitGeo(THREE));
  const rackMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x36404e,
    map: rackTextures.map,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: rackTextures.emissiveMap,
    emissiveIntensity: 1.60,
    metalness: 0.78,
    roughness: 0.32,
    envMapIntensity: 1.35,
  }));
  const racksInst = new THREE.InstancedMesh(rackUnitGeo, rackMat, TOTAL_RACKS);
  racksInst.name = 'z05_vgx7200_server_racks';
  racksInst.frustumCulled = false;
  group.add(racksInst);

  // DC #13: 10 Volumetric Additive Beams (6 Skylight God-Rays + 1 Central Conduit/Victory Spot + 3 Rack Drop Lasers)
  const BEAM_COUNT = 10;
  const beamGeo = trackGeo(new THREE.CylinderGeometry(0.42, 1.0, 1.0, 20, 1, true));
  const beamColorsArr = new Float32Array(BEAM_COUNT * 3);
  const beamParamsArr = new Float32Array(BEAM_COUNT * 4);
  const beamColorAttr = new THREE.InstancedBufferAttribute(beamColorsArr, 3);
  const beamParamAttr = new THREE.InstancedBufferAttribute(beamParamsArr, 4);
  beamGeo.setAttribute('aBeamColor', beamColorAttr);
  beamGeo.setAttribute('aBeamParams', beamParamAttr);
  const beamMat = trackMat(createVolumetricBeamsMaterial(THREE));
  const beamsInst = new THREE.InstancedMesh(beamGeo, beamMat, BEAM_COUNT);
  beamsInst.name = 'z05_volumetric_beams';
  beamsInst.frustumCulled = false;
  beamsInst.renderOrder = 4;
  group.add(beamsInst);

  // DC #14: Unified Ceiling Atmospheric Particles (320 points: dust motes / P2 embers / steam vents / sparks)
  const pPosArr = new Float32Array(PARTICLE_COUNT * 3);
  const pSizeArr = new Float32Array(PARTICLE_COUNT);
  const pAlphaArr = new Float32Array(PARTICLE_COUNT);
  const pColArr = new Float32Array(PARTICLE_COUNT * 3);
  const pVelArr = new Float32Array(PARTICLE_COUNT * 3);
  const pLifeArr = new Float32Array(PARTICLE_COUNT);
  const pMaxLifeArr = new Float32Array(PARTICLE_COUNT);

  const particleGeo = trackGeo(new THREE.BufferGeometry());
  const pPosAttr = new THREE.BufferAttribute(pPosArr, 3);
  const pSizeAttr = new THREE.BufferAttribute(pSizeArr, 1);
  const pAlphaAttr = new THREE.BufferAttribute(pAlphaArr, 1);
  const pColAttr = new THREE.BufferAttribute(pColArr, 3);
  particleGeo.setAttribute('position', pPosAttr);
  particleGeo.setAttribute('aSize', pSizeAttr);
  particleGeo.setAttribute('aAlpha', pAlphaAttr);
  particleGeo.setAttribute('aColor', pColAttr);

  const particleMat = trackMat(createCeilingParticlesMaterial(THREE));
  const particlesPoints = new THREE.Points(particleGeo, particleMat);
  particlesPoints.name = 'z05_ceiling_particles';
  particlesPoints.frustumCulled = false;
  particlesPoints.renderOrder = 5;
  group.add(particlesPoints);

  // -------------------------------------------------------------------------
  // 3. STATE & PRE-ALLOCATED SCRATCH OBJECTS (ZERO PER-FRAME ALLOCATIONS!)
  // -------------------------------------------------------------------------
  const _m4 = new THREE.Matrix4();
  const _m4b = new THREE.Matrix4();
  const _m4Petal = new THREE.Matrix4();
  const _v3A = new THREE.Vector3();
  const _v3B = new THREE.Vector3();
  const _v3C = new THREE.Vector3();
  const _v3Scale = new THREE.Vector3();
  const _v3Up = new THREE.Vector3(0, 1, 0);
  const _v3Fwd = new THREE.Vector3(0, 0, 1);
  const _quat = new THREE.Quaternion();
  const _quatB = new THREE.Quaternion();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _col = new THREE.Color();
  const _colA = new THREE.Color();
  const _colB = new THREE.Color();

  // Initialize deterministic pseudo-random helper for particle reset (zero external state)
  let _seed = 71051337;
  function rand() {
    _seed = (_seed * 1664525 + 1013904223) >>> 0;
    return _seed / 4294967296;
  }

  // Initialize particle pool
  function initAmbientParticle(i, randomY = false) {
    const r = Math.sqrt(rand()) * 13.0;
    const ang = rand() * Math.PI * 2;
    pPosArr[i * 3] = Math.cos(ang) * r;
    pPosArr[i * 3 + 1] = randomY ? (4.5 + rand() * 12.0) : (4.5 + rand() * 2.5);
    pPosArr[i * 3 + 2] = Math.sin(ang) * r;
    pVelArr[i * 3] = (rand() - 0.5) * 0.45;
    pVelArr[i * 3 + 1] = 0.25 + rand() * 0.55;
    pVelArr[i * 3 + 2] = (rand() - 0.5) * 0.45;
    pSizeArr[i] = 0.16 + rand() * 0.24;
    pLifeArr[i] = rand() * 6.0;
    pMaxLifeArr[i] = 5.0 + rand() * 4.0;
  }

  for (let i = 0; i < AMBIENT_PARTICLE_END; i++) {
    initAmbientParticle(i, true);
  }
  for (let i = AMBIENT_PARTICLE_END; i < PARTICLE_COUNT; i++) {
    pPosArr[i * 3 + 1] = -999;
    pAlphaArr[i] = 0;
    pLifeArr[i] = 1;
    pMaxLifeArr[i] = 1;
  }

  // Static ring tint init
  for (let i = 0; i < 6; i++) {
    // 0,1,2 = brushed obsidian-titanium gimbal rings; 3,4,5 = exposed copper coolant rings
    _col.setHex(i < 3 ? 0x627080 : 0xe48844);
    chandelierRingsInst.setColorAt(i, _col);
  }
  if (chandelierRingsInst.instanceColor) chandelierRingsInst.instanceColor.needsUpdate = true;

  // Rack instance tint init (standard obsidian vs gold-trimmed PRISM-72 Flagship at index 8!)
  for (let i = 0; i < TOTAL_RACKS; i++) {
    _col.setHex(i === TOTAL_RACKS - 1 ? 0xffdfa8 : 0xffffff);
    racksInst.setColorAt(i, _col);
  }
  if (racksInst.instanceColor) racksInst.instanceColor.needsUpdate = true;

  // Initialize emissive instanceColor buffer
  for (let i = 0; i < EMISSIVE_COUNT; i++) {
    _col.setRGB(0.2, 0.8, 0.3);
    emissiveInst.setColorAt(i, _col);
  }
  if (emissiveInst.instanceColor) emissiveInst.instanceColor.needsUpdate = true;

  // Zone simulation & visual state
  const st = {
    elapsed: 0,
    phase: 1,
    runNumber: 1,
    defeatedCount: 0,
    totalEmployees: 10,

    // Skylight & Chandelier continuous control (0..1)
    skylightOpen: 0,
    skylightTarget: 0,
    skylightManual: false,
    skylightAutoSpeed: 0.45,

    chandelierOverclock: 0,
    chandelierTarget: 0,
    chandelierManual: false,
    chandelierAutoSpeed: 0.42,

    // Victory, Defeat & Office Dimming cinematic states
    victoryProgress: 0,
    victoryManual: false,
    victoryTargetX: 0,
    victoryTargetZ: -6.0,
    defeatProgress: 0,
    defeatWinnerName: '',
    officeDim: 0,
    lightningFlash: 0,
    lightningWant: 0,
    impactWant: 0,
    pulsePhase: 0,

    // Combat reactivity
    overclockHeat: 0,
    impactFlash: 0,
    conduitPulse: 0,
    conduitPulseColor: new THREE.Color(0.30, 1.45, 0.55),

    // Deduplication cache for @36 dual-emitted attack:rack-drop + gantry:rack-lock
    recentRackKeys: [],

    // External spotlight beacon override
    beaconActive: false,
    beaconTimer: 0,
    beaconX: 0,
    beaconZ: 0,
    beaconColor: new THREE.Color(0.35, 1.5, 0.45),
    beaconIntensity: 0,

    // 2-axis damped pendulum physics for the Wafer Chandelier!
    swingX: 0,
    swingZ: 0,
    swingVelX: 0,
    swingVelZ: 0,
    ringAngles: [0, 0, 0],

    // Progressive luminaire shutoff timers (for realistic relay flicker!)
    luminaireStates: new Float32Array(10).fill(1),
    luminaireFlicker: new Float32Array(10).fill(0),

    // Destructible falling wafer shards pool
    detachedCount: 0,
    waferShards: Array.from({ length: TOTAL_WAFERS }, () => ({
      detached: false,
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      vrx: 0, vry: 0, vrz: 0,
      landedAge: 0,
    })),

    // 3 Active Overhead Polar Gantry Drop Bays (synchronized with @36 @ Y~12.6m!)
    dropBays: [
      {
        bayIndex: 0,
        railY: 12.88,
        parkAngle: 2.06, // SE (clear of North Jumbotron & NW Birdseye!)
        angle: 2.06,
        radius: 16.8,
        targetAngle: 2.06,
        targetRadius: 16.8,
        targetX: Math.sin(2.06) * 16.8,
        targetZ: -Math.cos(2.06) * 16.8,
        state: 'idle', // 'idle' | 'slewing' | 'locking' | 'released' | 'reloading'
        timer: 0,
        telegraphSec: 1.1,
        clawOpen: 0,
        rackVisible: true,
        rackWidth: 1.3,
        rackHeight: 2.6,
        rackDepth: 1.3,
        isFlagship: false,
        visualFall: false,
        fallY: 12.45,
        fallVy: 0,
      },
      {
        bayIndex: 1,
        railY: 12.72,
        parkAngle: Math.PI, // South
        angle: Math.PI,
        radius: 16.8,
        targetAngle: Math.PI,
        targetRadius: 16.8,
        targetX: 0,
        targetZ: 16.8,
        state: 'idle',
        timer: 0,
        telegraphSec: 1.1,
        clawOpen: 0,
        rackVisible: true,
        rackWidth: 1.3,
        rackHeight: 2.6,
        rackDepth: 1.3,
        isFlagship: false,
        visualFall: false,
        fallY: 12.45,
        fallVy: 0,
      },
      {
        bayIndex: 2,
        railY: 12.56,
        parkAngle: -2.06, // SW (clear of North Jumbotron & NW Birdseye!)
        angle: -2.06,
        radius: 16.8,
        targetAngle: -2.06,
        targetRadius: 16.8,
        targetX: Math.sin(-2.06) * 16.8,
        targetZ: -Math.cos(-2.06) * 16.8,
        state: 'idle',
        timer: 0,
        telegraphSec: 1.25,
        clawOpen: 0,
        rackVisible: true,
        rackWidth: 1.65,
        rackHeight: 3.1,
        rackDepth: 1.65,
        isFlagship: true, // PRISM-72 Flagship Rack!
        visualFall: false,
        fallY: 12.65,
        fallVy: 0,
      },
    ],
    nextBayCursor: 0,
    burstCursor: STEAM_PARTICLE_END,
  };

  // -------------------------------------------------------------------------
  // 4. HELPER UTILITIES (Matrix Placement & Particle Spawners)
  // -------------------------------------------------------------------------
  // Dedicated private scratch objects for setBoxBetween so it NEVER clobbers caller's _quat/_v3/_m4!
  const _sbDir = new THREE.Vector3();
  const _sbMid = new THREE.Vector3();
  const _sbScale = new THREE.Vector3();
  const _sbQuat = new THREE.Quaternion();
  const _sbM4 = new THREE.Matrix4();

  function setBoxBetween(instMesh, idx, a, b, thicknessX, thicknessY) {
    _sbDir.subVectors(b, a);
    const len = _sbDir.length();
    if (len < 1e-4) {
      _sbM4.makeScale(0.0001, 0.0001, 0.0001);
      instMesh.setMatrixAt(idx, _sbM4);
      return;
    }
    _sbScale.set(thicknessX, thicknessY, len);
    _sbDir.multiplyScalar(1 / len);
    _sbQuat.setFromUnitVectors(_v3Fwd, _sbDir);
    _sbMid.addVectors(a, b).multiplyScalar(0.5);
    _sbM4.compose(_sbMid, _sbQuat, _sbScale);
    instMesh.setMatrixAt(idx, _sbM4);
  }

  function spawnBurstParticles(x, y, z, count, r, g, b, speed, size = 0.28, upwardBias = 0.0) {
    const burstSpan = PARTICLE_COUNT - STEAM_PARTICLE_END;
    for (let k = 0; k < count; k++) {
      const idx = STEAM_PARTICLE_END + ((st.burstCursor - STEAM_PARTICLE_END + k) % burstSpan);
      pPosArr[idx * 3] = x + (rand() - 0.5) * 0.45;
      pPosArr[idx * 3 + 1] = y + (rand() - 0.5) * 0.35;
      pPosArr[idx * 3 + 2] = z + (rand() - 0.5) * 0.45;
      const theta = rand() * Math.PI * 2;
      const phi = (rand() - 0.4) * Math.PI * 0.7;
      const spd = speed * (0.45 + rand() * 0.85);
      pVelArr[idx * 3] = Math.cos(theta) * Math.cos(phi) * spd;
      pVelArr[idx * 3 + 1] = Math.sin(phi) * spd + upwardBias;
      pVelArr[idx * 3 + 2] = Math.sin(theta) * Math.cos(phi) * spd;
      pColArr[idx * 3] = r;
      pColArr[idx * 3 + 1] = g;
      pColArr[idx * 3 + 2] = b;
      pSizeArr[idx] = size * (0.65 + rand() * 0.8);
      pLifeArr[idx] = 0;
      pMaxLifeArr[idx] = 0.45 + rand() * 0.65;
      pAlphaArr[idx] = 0.95;
    }
    st.burstCursor = STEAM_PARTICLE_END + ((st.burstCursor - STEAM_PARTICLE_END + count) % burstSpan);
  }

  function detachRandomWafer(impulseX, impulseZ, power) {
    if (st.detachedCount >= MAX_DETACHED_WAFERS) return;
    // Pick from outer ring wafers (indices 0..23) so chandelier core remains majestic
    for (let attempt = 0; attempt < 8; attempt++) {
      const idx = Math.floor(rand() * 24);
      const shard = st.waferShards[idx];
      if (!shard.detached) {
        shard.detached = true;
        st.detachedCount++;
        const ang = (idx / 24) * Math.PI * 2 + st.ringAngles[0];
        const rr = CHANDELIER_RING_RADII[0] * (1 + st.chandelierOverclock * 0.26);
        const cy = CHANDELIER_P1_Y + (CHANDELIER_P2_Y - CHANDELIER_P1_Y) * st.chandelierOverclock;
        shard.x = Math.cos(ang) * rr;
        shard.y = cy - 0.55;
        shard.z = Math.sin(ang) * rr;
        const outDirX = Math.cos(ang) * (2.5 + power * 3.0) + impulseX * 1.4;
        const outDirZ = Math.sin(ang) * (2.5 + power * 3.0) + impulseZ * 1.4;
        shard.vx = outDirX;
        shard.vy = 1.2 + rand() * 2.2;
        shard.vz = outDirZ;
        shard.rx = rand() * Math.PI;
        shard.ry = rand() * Math.PI;
        shard.rz = rand() * Math.PI;
        shard.vrx = (rand() - 0.5) * 14;
        shard.vry = (rand() - 0.5) * 14;
        shard.vrz = (rand() - 0.5) * 14;
        shard.landedAge = 0;
        spawnBurstParticles(shard.x, shard.y, shard.z, 8, 0.95, 0.85, 0.35, 3.2, 0.22, -0.5);
        break;
      }
    }
  }

  function applyShockwave(x, z, power = 0.6) {
    const p = Math.min(2.0, Math.max(0.08, power));
    const dist = Math.hypot(x, z) || 1;
    // Impart directional pendulum impulse to the suspended Wafer Chandelier!
    const dirX = x / dist;
    const dirZ = z / dist;
    st.swingVelX += (-dirZ * 0.42 + (rand() - 0.5) * 0.16) * p;
    st.swingVelZ += (dirX * 0.42 + (rand() - 0.5) * 0.16) * p;
    st.impactFlash = Math.min(1.5, st.impactFlash + 0.55 * p);

    // Occasional chandelier spark rattle + falling wafer shard on massive slams
    const cy = CHANDELIER_P1_Y + (CHANDELIER_P2_Y - CHANDELIER_P1_Y) * st.chandelierOverclock;
    if (p >= 0.45) {
      spawnBurstParticles(0, cy - 0.6, 0, Math.min(14, Math.round(6 + p * 6)), 0.45, 1.0, 0.35, 4.2, 0.20, -1.2);
    }
    if (p >= 0.78 && rand() < 0.65) {
      detachRandomWafer(dirX, dirZ, p);
    }
  }

  function updateCollarPlaqueMode() {
    const mode = st.victoryProgress > 0.45
      ? 'victory'
      : st.defeatProgress > 0.45
        ? 'defeat'
        : (st.phase === 2 || st.skylightOpen > 0.35 || st.chandelierOverclock > 0.45)
          ? 'phase2'
          : 'phase1';
    collarPlaque.redraw(mode, st.runNumber, st.defeatedCount, st.totalEmployees, st.defeatWinnerName);
  }

  // -------------------------------------------------------------------------
  // 5. PUBLIC HOOKS (For @84 P2 Cinematic, @36 Rack Drop, @66 ArenaManager, @86 Victory, @87 Defeat)
  // -------------------------------------------------------------------------
  function setPhase(phase, instant = false) {
    const p = phase >= 2 ? 2 : 1;
    st.phase = p;
    // Returning to Phase 1 (e.g. next employee wave!) always releases cinematic P2 locks cleanly!
    if (p === 1) {
      st.skylightManual = false;
      st.chandelierManual = false;
      st.skylightTarget = 0;
      st.chandelierTarget = 0;
      if (instant) {
        st.skylightOpen = 0;
        st.chandelierOverclock = 0;
      }
    } else {
      if (!st.skylightManual) st.skylightTarget = 1;
      if (!st.chandelierManual) st.chandelierTarget = 1;
      if (instant) {
        st.skylightOpen = 1;
        st.chandelierOverclock = 1;
      }
    }
    updateCollarPlaqueMode();
  }

  function setPhaseProgress(t) {
    const v = clamp01(Number(t) || 0);
    st.phase = v > 0.35 ? 2 : 1;
    if (!st.skylightManual) {
      st.skylightOpen = v;
      st.skylightTarget = v;
    }
    if (!st.chandelierManual) {
      st.chandelierOverclock = v;
      st.chandelierTarget = v;
    }
    updateCollarPlaqueMode();
  }

  function setSkylightOpen(t) {
    const v = clamp01(Number(t) || 0);
    st.skylightManual = true;
    st.skylightOpen = v;
    st.skylightTarget = v;
    if (v > 0.4 && st.victoryProgress < 0.3 && st.defeatProgress < 0.3) st.phase = 2;
    updateCollarPlaqueMode();
  }

  function setChandelierOverclock(t) {
    const v = clamp01(Number(t) || 0);
    st.chandelierManual = true;
    st.chandelierOverclock = v;
    st.chandelierTarget = v;
    if (v > 0.4 && st.victoryProgress < 0.3 && st.defeatProgress < 0.3) st.phase = 2;
    updateCollarPlaqueMode();
  }

  function triggerPhase2Retract(opts = {}) {
    const fast = Boolean(opts && opts.fast);
    st.phase = 2;
    st.skylightManual = false;
    st.chandelierManual = false;
    st.skylightTarget = 1;
    st.chandelierTarget = 1;
    st.skylightAutoSpeed = fast ? 1.25 : 0.48;
    st.chandelierAutoSpeed = fast ? 1.15 : 0.38;
    st.impactFlash = 1.3;
    st.conduitPulse = 1.2;
    st.lightningWant = Math.max(st.lightningWant, st.lightningFlash, 0.8);
    applyShockwave(0, 0, 1.1);
    updateCollarPlaqueMode();
  }

  function releaseCinematicControl() {
    st.skylightManual = false;
    st.chandelierManual = false;
    st.victoryManual = false;
  }

  function triggerRackDrop(xOrPayload, zArg, telegraphArg, rackIndexArg) {
    let payload;
    if (xOrPayload && typeof xOrPayload === 'object') {
      payload = xOrPayload;
    } else {
      payload = {
        x: Number(xOrPayload) || 0,
        z: Number(zArg) || 0,
        telegraphSec: telegraphArg,
        rackIndex: rackIndexArg,
      };
    }

    // Deduplicate consecutive identical emits (attack:rack-drop + gantry:rack-lock from @36!)
    const dedupeKey = payload.rackId != null
      ? `id:${payload.rackId}`
      : `pos:${payload.rackIndex ?? 'a'}:${Math.round((Number(payload.x) || 0) * 10)}:${Math.round((Number(payload.z) || 0) * 10)}`;
    const now = st.elapsed;
    for (let i = st.recentRackKeys.length - 1; i >= 0; i--) {
      if (now - st.recentRackKeys[i].t > 0.25) {
        st.recentRackKeys.splice(i, 1);
      } else if (st.recentRackKeys[i].k === dedupeKey) {
        return st.recentRackKeys[i].bayIdx;
      }
    }

    const rawX = Number(payload.x) || 0;
    const rawZ = Number(payload.z) || 0;
    const dist = Math.hypot(rawX, rawZ);
    const maxR = 16.5;
    const scale = dist > maxR && dist > 0 ? maxR / dist : 1;
    const tx = rawX * scale;
    const tz = rawZ * scale;

    const isFlagship = Boolean(payload.isFlagship) || payload.rackIndex === 2;
    const bayIdx = typeof payload.rackIndex === 'number' && payload.rackIndex >= 0 && payload.rackIndex < DROP_BAY_COUNT
      ? payload.rackIndex
      : isFlagship
        ? 2
        : (st.nextBayCursor++ % DROP_BAY_COUNT);

    st.recentRackKeys.push({ k: dedupeKey, t: now, bayIdx });
    if (st.recentRackKeys.length > 8) st.recentRackKeys.shift();

    const bay = st.dropBays[bayIdx];
    bay.targetX = tx;
    bay.targetZ = tz;
    bay.targetRadius = Math.min(maxR, Math.hypot(tx, tz));
    bay.targetAngle = Math.atan2(tx, -tz); // 0 = North (-Z)
    bay.telegraphSec = Math.max(0.25, Number(payload.telegraphSec ?? payload.delay) || 1.05);
    bay.timer = 0;
    bay.state = 'slewing';
    bay.clawOpen = 0;
    bay.rackVisible = true;
    bay.isFlagship = isFlagship;
    bay.rackWidth = Number(payload.width) || (isFlagship ? 1.65 : 1.3);
    bay.rackHeight = Number(payload.height) || (isFlagship ? 3.1 : 2.6);
    bay.rackDepth = Number(payload.depth) || (isFlagship ? 1.65 : 1.3);
    bay.visualFall = Boolean(payload.spawnVisualRack);
    bay.fallY = 11.15 + bay.rackHeight * 0.5;
    bay.fallVy = 0;

    // Rail electric spark burst as crane carriage launches!
    const curX = Math.sin(bay.angle) * bay.radius;
    const curZ = -Math.cos(bay.angle) * bay.radius;
    spawnBurstParticles(curX, bay.railY - 0.1, curZ, 12, 0.45, 1.0, 0.35, 4.5, 0.22, -0.8);

    emit('gantry:rack-lock', {
      bayIndex: bayIdx,
      x: tx,
      z: tz,
      telegraphSec: bay.telegraphSec,
      isFlagship,
      _fromZone05: true,
    });
    return bayIdx;
  }

  function notifyRackRelease(rackIndexOrPayload) {
    const idx = typeof rackIndexOrPayload === 'object'
      ? Number(rackIndexOrPayload?.rackIndex ?? rackIndexOrPayload?.index ?? 0)
      : Number(rackIndexOrPayload || 0);
    const bay = st.dropBays[Math.abs(idx) % DROP_BAY_COUNT];
    if (!bay) return;
    if (bay.state === 'slewing' || bay.state === 'locking') {
      bay.state = 'released';
      bay.timer = 0;
      bay.clawOpen = 1;
      if (!bay.visualFall) bay.rackVisible = false;
      spawnBurstParticles(bay.targetX, 11.6, bay.targetZ, 18, 0.35, 1.0, 0.72, 5.2, 0.36, -1.6);
    }
  }

  function notifyRackImpact(payload = {}) {
    const x = Number(payload.x) || 0;
    const z = Number(payload.z) || 0;
    const power = payload.isFlagship ? 1.25 : 0.85;
    applyShockwave(x, z, power);
    spawnBurstParticles(x, GANTRY_RAIL_Y - 0.3, z, 10, 1.0, 0.65, 0.25, 3.8, 0.22, -2.0);
  }

  function setTargetBeacon(pos, colorHex = 0x4cff1a, intensity = 1.0, duration = 2.0) {
    if (!pos || intensity <= 0) {
      st.beaconActive = false;
      st.beaconIntensity = 0;
      return;
    }
    st.beaconActive = true;
    st.beaconX = Number(pos.x ?? pos[0]) || 0;
    st.beaconZ = Number(pos.z ?? pos[2]) || 0;
    st.beaconColor.setHex(colorHex);
    st.beaconIntensity = intensity;
    st.beaconTimer = duration;
  }

  function triggerSkyConduitPulse(intensity = 1.2, colorHex = 0x4cff1a) {
    st.conduitPulse = Math.max(st.conduitPulse, intensity);
    st.conduitPulseColor.setHex(colorHex);
    st.impactFlash = Math.max(st.impactFlash, intensity * 0.65);
  }

  function setEmployeesRemaining(remaining, total = 10) {
    st.totalEmployees = Math.max(1, Number(total) || 10);
    const nextDefeated = Math.max(0, st.totalEmployees - Math.max(0, Number(remaining) || 0));
    if (nextDefeated !== st.defeatedCount) {
      // Trigger realistic electrical shutoff flicker on newly darkened luminaire banks
      for (let i = st.defeatedCount; i < Math.min(10, nextDefeated); i++) {
        st.luminaireFlicker[i] = 0.72;
      }
      st.defeatedCount = nextDefeated;
      updateCollarPlaqueMode();
    }
  }

  function setDefeatedCount(count, total = 10) {
    const t = Math.max(1, Number(total) || st.totalEmployees);
    const rem = Math.max(0, t - Math.max(0, Number(count) || 0));
    setEmployeesRemaining(rem, t);
  }

  function setVictorySpotlight(t, targetPos) {
    const v = clamp01(Number(t) || 0);
    st.victoryManual = v > 0.001;
    st.victoryProgress = v;
    if (v > 0.01) st.defeatProgress = 0;
    if (targetPos) {
      st.victoryTargetX = Number(targetPos.x ?? targetPos[0]) || 0;
      st.victoryTargetZ = Number(targetPos.z ?? targetPos[2]) || -6.0;
    }
    updateCollarPlaqueMode();
  }

  function setVictoryMode(t = 1) {
    setVictorySpotlight(t, { x: 0, z: -20.1 });
  }

  function setDefeatMode(t = 1, winnerEmp = '') {
    const d = clamp01(Number(t) || 0);
    st.defeatProgress = d;
    if (d > 0.01) {
      st.victoryProgress = 0;
      st.victoryManual = false;
    }
    if (winnerEmp) {
      st.defeatWinnerName = typeof winnerEmp === 'string'
        ? winnerEmp
        : (winnerEmp.name || winnerEmp.role || '');
    }
    updateCollarPlaqueMode();
  }

  function setOfficeDim(t) {
    st.officeDim = clamp01(Number(t) || 0);
  }

  function triggerLightningFlash(intensity = 1.0) {
    st.lightningWant = Math.min(1.0, Math.max(st.lightningWant, st.lightningFlash, Number(intensity) || 1.0));
  }

  function setOverclockLevel(level) {
    st.overclockHeat = clamp01(Number(level) || 0);
  }

  // Named cinematic camera anchors inside Zone 05 (Y = 11..18m + hero low-angles)
  const anchors = Object.freeze({
    skylightCenter: { pos: [0, 14.0, 0], lookAt: [0, 0, 0] },
    chandelierCenter: { pos: [0, CHANDELIER_P1_Y, 0], lookAt: [0, 0, 0] },
    skylightCrownLow: { pos: [0, 3.2, 8.8], lookAt: [0, 11.8, 0] },
    astrolabeHaloHero: { pos: [4.5, 4.8, 7.5], lookAt: [0, 9.6, 0] },
    skylightApexCrane: { pos: [0, 16.4, 9.2], lookAt: [0, 2.2, 0] },
    gantryRailSweep: { pos: [13.5, 11.4, 9.5], lookAt: [0, 4.0, 0] },
  });

  function getCameraAnchors() {
    return anchors;
  }

  function getStats() {
    return {
      id: ZONE_ID,
      drawCalls: 14,
      estimatedTriangles: 15800,
      phase: st.phase,
      skylightOpen: Number(st.skylightOpen.toFixed(3)),
      chandelierOverclock: Number(st.chandelierOverclock.toFixed(3)),
      detachedWafers: st.detachedCount,
      activeDropBays: st.dropBays.filter((b) => b.state !== 'idle').length,
      defeatedCount: st.defeatedCount,
    };
  }

  // -------------------------------------------------------------------------
  // 6. EVENT BUS SUBSCRIPTIONS (Cross-department live combat integration)
  // -------------------------------------------------------------------------
  if (bus && typeof bus.on === 'function') {
    const sub = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') unsubFns.push(off);
    };

    sub('attack:rack-drop', (p) => { if (!p || !p._fromZone05) triggerRackDrop(p); });
    sub('rackDrop', (p) => { if (!p || !p._fromZone05) triggerRackDrop(p); });
    sub('gantry:rack-lock', (p) => { if (!p || !p._fromZone05) triggerRackDrop(p); });
    sub('gantry:rack-release', (p) => { if (!p || !p._fromZone05) notifyRackRelease(p); });
    sub('attack:rack-impact', (p) => { if (!p || !p._fromZone05) notifyRackImpact(p); });
    sub('attack:rack-detonate', (p) => { if (!p || !p._fromZone05) notifyRackImpact(p); });
    sub('gantry:rack-impact', (p) => { if (!p || !p._fromZone05) notifyRackImpact(p); });

    sub('boss:phase2:start', (p) => {
      if (!st.skylightManual && !st.chandelierManual) {
        triggerPhase2Retract({ fast: p && p.firstTime === false });
      }
    });
    sub('boss:phase2:done', () => {
      st.phase = 2;
      if (!st.skylightManual) st.skylightTarget = 1;
      if (!st.chandelierManual) st.chandelierTarget = 1;
      updateCollarPlaqueMode();
    });

    sub('boss:attack:active', (p) => {
      if (!p || !p.attackId) return;
      const id = String(p.attackId);
      if (id.includes('skybeam') || id.includes('supernova') || id.includes('meteor') || id.includes('prism')) {
        triggerSkyConduitPulse(1.15, id.includes('skybeam') ? 0x4cff1a : 0x00f0a8);
      } else if (id.includes('quake') || id.includes('oven') || id.includes('slam')) {
        applyShockwave(p.boss?.x || 0, p.boss?.z || 0, 0.72);
      }
    });

    sub('fx:camera:trauma', (p) => {
      const amt = Number(p?.amount) || 0;
      if (amt > 0.25) applyShockwave(0, 0, amt * 0.65);
    });

    sub('wave:cleared', (p) => {
      if (typeof p?.waveIndex === 'number') {
        const total = Number(p?.totalWaves) || st.totalEmployees;
        setEmployeesRemaining(Math.max(0, total - (p.waveIndex + 1)), total);
      }
    });

    sub('run:started', (p) => {
      if (p && typeof p.runNumber === 'number') {
        st.runNumber = p.runNumber;
        updateCollarPlaqueMode();
      }
    });
  }

  // -------------------------------------------------------------------------
  // 7. CORE FRAME UPDATE LOOP (Zero-Allocation 60Hz Hot Path!)
  // -------------------------------------------------------------------------
  function update(dtRaw, state = {}) {
    const dt = Math.min(0.05, Math.max(0.0, Number(dtRaw) || 0.016));
    st.elapsed += dt;
    const t = st.elapsed;

    // Sync state from arena-manager if not manually driven by @84 cinematic
    if (typeof state.runNumber === 'number' && state.runNumber !== st.runNumber) {
      st.runNumber = state.runNumber;
      updateCollarPlaqueMode();
    }
    if (typeof state.defeatedCount === 'number') {
      const total = Number(state.totalEmployees) || st.totalEmployees;
      const rem = Math.max(0, total - state.defeatedCount);
      if (state.defeatedCount !== st.defeatedCount || total !== st.totalEmployees) {
        setEmployeesRemaining(rem, total);
      }
    }
    if (typeof state.phase === 'number' && state.phase !== st.phase && !st.skylightManual) {
      setPhase(state.phase);
    }

    const phaseProg = typeof state.phaseProgress === 'number' ? clamp01(state.phaseProgress) : (st.phase === 2 ? 1 : 0);

    if (!st.skylightManual) {
      const desired = Math.max(st.skylightTarget, phaseProg);
      const diff = desired - st.skylightOpen;
      const step = st.skylightAutoSpeed * dt;
      st.skylightOpen = Math.abs(diff) <= step ? desired : st.skylightOpen + Math.sign(diff) * step;
    }
    if (!st.chandelierManual) {
      const desired = Math.max(st.chandelierTarget, phaseProg);
      const diff = desired - st.chandelierOverclock;
      const step = st.chandelierAutoSpeed * dt;
      st.chandelierOverclock = Math.abs(diff) <= step ? desired : st.chandelierOverclock + Math.sign(diff) * step;
    }

    // Victory spotlight tracking
    if (!st.victoryManual) {
      const targetVic = state.mode === 'victory' ? 1.0 : 0.0;
      st.victoryProgress += (targetVic - st.victoryProgress) * Math.min(1, dt * 2.2);
      if (state.mode === 'victory' && state.bossPos) {
        st.victoryTargetX = Number(state.bossPos.x) || 0;
        st.victoryTargetZ = Number(state.bossPos.z) || -6.0;
      }
    }

    // Decay transient combat flashes, lightning & conduit surges
    st.impactFlash = Math.max(0, st.impactFlash - dt * 2.4);
    st.conduitPulse = Math.max(0, st.conduitPulse - dt * 1.4);
    if (st.lightningWant > st.lightningFlash) {
      st.lightningFlash = Math.min(st.lightningWant, st.lightningFlash + dt * 9);
      if (st.lightningFlash >= st.lightningWant) st.lightningWant = 0;
    } else {
      st.lightningWant = 0;
      st.lightningFlash = Math.max(0, st.lightningFlash - dt * 1.9);
    }
    if (st.beaconActive) {
      st.beaconTimer -= dt;
      if (st.beaconTimer <= 0) {
        st.beaconActive = false;
        st.beaconIntensity = 0;
      }
    }

    // Subtle idle heat pulse from bossHpRatio (lower HP in P1 builds tension!)
    const hpRatio = typeof state.bossHpRatio === 'number' ? clamp01(state.bossHpRatio) : 1;
    const heat = Math.max(st.overclockHeat, st.chandelierOverclock, (1 - hpRatio) * 0.65);

    const openT = st.skylightOpen;
    const ovT = st.chandelierOverclock;
    const vicT = st.victoryProgress;
    const defT = st.defeatProgress;
    const dimMask = Math.max(0.05, 1 - Math.max(vicT, st.officeDim * 0.92));

    // Update Rain-Streaked & Lightning-Glint Skylight Storm Glass shader uniforms!
    skylightGlassMat.uniforms.uTime.value = t;
    skylightGlassMat.uniforms.uOverclock.value = ovT;
    skylightGlassMat.uniforms.uLightning.value = st.lightningFlash + (Math.sin(t * 0.37) > 0.992 ? 0.45 : 0.0);
    skylightGlassMat.uniforms.uVictory.value = vicT;

    // -----------------------------------------------------------------------
    // A. UPDATE 6 RETRACTABLE TRIANGULAR SKYLIGHT PETALS + HYDRAULIC PISTONS
    // -----------------------------------------------------------------------
    const mechCursor = { i: 0 };
    const emCursor = { i: 0 };

    // First 10 emissives: Employee-linked perimeter ceiling cove luminaires (R = 19.8m, Y = 13.84m)
    for (let k = 0; k < 10; k++) {
      const ang = ((k + 0.5) / 10) * Math.PI * 2;
      const lx = Math.sin(ang) * 19.8;
      const lz = -Math.cos(ang) * 19.8;
      _euler.set(0, -ang, 0);
      _quat.setFromEuler(_euler);
      _v3A.set(lx, 13.82, lz);
      _v3Scale.set(2.85, 0.08, 0.24);
      _m4.compose(_v3A, _quat, _v3Scale);
      emissiveInst.setMatrixAt(k, _m4);

      const isDefeated = k < st.defeatedCount;
      if (st.luminaireFlicker[k] > 0) {
        st.luminaireFlicker[k] = Math.max(0, st.luminaireFlicker[k] - dt);
        // The lamp goes down softly (it switched on and off nine times a second)
        st.luminaireStates[k] = Math.max(0.02, (st.luminaireStates[k] ?? 1) - dt * 1.6);
      } else {
        st.luminaireStates[k] = isDefeated ? 0.02 : 1.0;
      }

      // Rich Warm Tungsten architectural cove luminaires in P1 (Art Bible 20% warm luxury contrast!)
      // -> Kill & flicker out in Phase 2 Overclock, Office Dimming & Victory!
      const p1WarmPower = st.luminaireStates[k] * (1 - smoothstep(0.08, 0.62, ovT)) * dimMask;
      const p2AlertPower = dimMask * smoothstep(0.45, 0.95, ovT) * (isDefeated ? 0.10 : 0.48) * (0.65 + 0.35 * Math.sin(t * 4.0 + k));
      _col.setRGB(
        1.72 * p1WarmPower + 0.12 * p2AlertPower + 0.015,
        1.05 * p1WarmPower + 1.18 * p2AlertPower + 0.018,
        0.48 * p1WarmPower + 0.38 * p2AlertPower + 0.022
      );
      emissiveInst.setColorAt(k, _col);
    }

    // Emissives 10..21: 12 radial structural rib LED inlay strips (restrained warm-gold/subtle emerald in P1 -> electric neon emerald in P2!)
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      const rx = Math.sin(ang) * 18.9;
      const rz = -Math.cos(ang) * 18.9;
      _euler.set(0, -ang, 0);
      _quat.setFromEuler(_euler);
      _v3A.set(rx, 13.44, rz);
      _v3Scale.set(0.07, 0.045, 9.2);
      _m4.compose(_v3A, _quat, _v3Scale);
      emissiveInst.setMatrixAt(10 + k, _m4);

      const aliveFrac = Math.max(0.15, 1 - st.defeatedCount / Math.max(1, st.totalEmployees));
      const pulse = 0.82 + 0.18 * Math.sin(t * 2.4 - k * 0.5);
      const p1Gain = 0.46 * aliveFrac * (1 - ovT) * pulse * dimMask;
      const p2Gain = (ovT * 1.65 + st.impactFlash * 0.65) * pulse * dimMask;
      _col.setRGB(
        0.95 * p1Gain + 0.18 * p2Gain + 0.015,
        0.78 * p1Gain + 1.25 * p2Gain + 0.02,
        0.34 * p1Gain + 0.68 * p2Gain + 0.015
      );
      emissiveInst.setColorAt(10 + k, _col);
    }

    // 6 Skylight Petals + 12 Hydraulic Pistons + 12 Petal Edge LEDs + 6 Corner Strobe Beacons
    const anyRackActive = st.dropBays[0].state !== 'idle' || st.dropBays[1].state !== 'idle' || st.dropBays[2].state !== 'idle';
    const isRetracting = openT > 0.02 && openT < 0.98;

    for (let i = 0; i < 6; i++) {
      // Slight mechanical wave stagger across the 6 petals during opening!
      const stagger = (i % 2 === 0 ? 0.0 : -0.045);
      const petalOpen = easeInOutCubic(clamp01((openT + stagger) / (1 - Math.abs(stagger))));
      // Small mechanical settle recoil at full open
      const pivotAngle = -petalOpen * 1.38; // 0 -> -79 deg (upward & slightly outward lotus crown!)

      const theta = (i + 0.5) * (Math.PI / 3);
      const hingeX = Math.sin(theta) * SKYLIGHT_APOTHEM;
      const hingeZ = Math.cos(theta) * SKYLIGHT_APOTHEM;

      // World transform for petal i: translate to hinge, rotate Y to face inward, pitch around local X
      _v3A.set(hingeX, SKYLIGHT_HINGE_Y, hingeZ);
      _euler.set(pivotAngle, theta + Math.PI, 0, 'YXZ');
      _quat.setFromEuler(_euler);
      _v3Scale.set(1, 1, 1);
      _m4Petal.compose(_v3A, _quat, _v3Scale);

      skylightFramesInst.setMatrixAt(i, _m4Petal);
      skylightGlassInst.setMatrixAt(i, _m4Petal);

      // Twin Hydraulic Actuator Pistons (mechInst 0..11) connecting outer collar mount to moving petal lug
      for (let side = 0; side < 2; side++) {
        const sx = side === 0 ? -2.8 : 2.8;
        // Fixed mount on outer skylight collar
        _v3A.set(sx, -0.42, -0.78);
        _euler.set(0, theta + Math.PI, 0, 'YXZ');
        _quatB.setFromEuler(_euler);
        _v3A.applyQuaternion(_quatB);
        _v3A.x += hingeX;
        _v3A.y += SKYLIGHT_HINGE_Y;
        _v3A.z += hingeZ;

        // Moving lug on petal
        _v3B.set(sx, -0.10, 1.55).applyMatrix4(_m4Petal);
        setBoxBetween(mechInst, i * 2 + side, _v3A, _v3B, 0.13, 0.13);
      }

      // Twin Glowing Inner-Seam LED Strips riding along each petal's left & right diagonal ribs (emissive 22..33)
      for (let side = 0; side < 2; side++) {
        const startX = side === 0 ? -SKYLIGHT_HALF_BASE * 0.94 : SKYLIGHT_HALF_BASE * 0.94;
        _v3A.set(startX, -0.18, 0.25).applyMatrix4(_m4Petal);
        _v3B.set(0, SKYLIGHT_PEAK_RISE - 0.18, SKYLIGHT_APOTHEM * 0.94).applyMatrix4(_m4Petal);
        setBoxBetween(emissiveInst, 22 + i * 2 + side, _v3A, _v3B, 0.065, 0.065);

        const warnBlend = isRetracting ? (0.6 + 0.3 * Math.sin(t * 5 + i)) : 0;
        const pGain = (0.72 + ovT * 1.35 + st.impactFlash * 0.55) * (1 - vicT * 0.92);
        _col.setRGB(
          (0.28 + warnBlend * 1.5 + ovT * 0.25) * pGain,
          (1.10 + ovT * 0.65 - warnBlend * 0.25) * pGain,
          (0.55 * (1 - ovT) + ovT * 0.60) * pGain
        );
        emissiveInst.setColorAt(22 + i * 2 + side, _col);
      }

      // 6 Skylight Corner Warning Strobe Beacons (emissive 34..39)
      const cAng = i * (Math.PI / 3);
      const bx = Math.sin(cAng) * (SKYLIGHT_OUTER_R + 0.35);
      const bz = Math.cos(cAng) * (SKYLIGHT_OUTER_R + 0.35);
      const strobeSpeed = 1.0;
      _euler.set(0, t * strobeSpeed + i * 1.047, 0);
      _quat.setFromEuler(_euler);
      _v3A.set(bx, 13.72, bz);
      _v3Scale.set(0.38, 0.22, 0.18);
      _m4.compose(_v3A, _quat, _v3Scale);
      emissiveInst.setMatrixAt(34 + i, _m4);

      const alert = isRetracting || anyRackActive;
      const strobeFlash = alert ? (1.0 + 0.6 * Math.sin(t * 5 + i * 1.5)) : (0.35 + ovT * 0.95);
      const sGain = strobeFlash * (1 - vicT * 0.96);
      if (alert) {
        _col.setRGB(1.65 * sGain, 0.72 * sGain, 0.14 * sGain);
      } else {
        _col.setRGB(0.22 * sGain, 1.35 * sGain, 0.38 * sGain);
      }
      emissiveInst.setColorAt(34 + i, _col);
    }

    skylightFramesInst.instanceMatrix.needsUpdate = true;
    skylightGlassInst.instanceMatrix.needsUpdate = true;

    // -----------------------------------------------------------------------
    // B. KINETIC SILICON WAFER CHANDELIER (Pendulum Physics + P2 Astrolabe Halo)
    // -----------------------------------------------------------------------
    // Damped harmonic spring pendulum (stiffness k=5.8, damping c=1.35)
    const kSpring = 5.8;
    const cDamp = 1.35;
    st.swingVelX += (-kSpring * st.swingX - cDamp * st.swingVelX) * dt;
    st.swingVelZ += (-kSpring * st.swingZ - cDamp * st.swingVelZ) * dt;
    st.swingX = Math.max(-0.26, Math.min(0.26, st.swingX + st.swingVelX * dt));
    st.swingZ = Math.max(-0.26, Math.min(0.26, st.swingZ + st.swingVelZ * dt));

    // Gently reduce pendulum sway in P2 as electromagnetic levitation stabilizes the Astrolabe
    const swayScale = 1 - ovT * 0.75;
    const curSwayX = st.swingX * swayScale;
    const curSwayZ = st.swingZ * swayScale;

    const chanY = CHANDELIER_P1_Y + (CHANDELIER_P2_Y - CHANDELIER_P1_Y) * easeInOutCubic(ovT)
      + Math.sin(t * 1.4) * (0.06 + ovT * 0.22);
    const chanOffsetX = Math.sin(curSwayZ) * 1.4;
    const chanOffsetZ = -Math.sin(curSwayX) * 1.4;

    // Update centerpiece Silicon Prism Core
    prismCoreMesh.position.set(chanOffsetX, chanY, chanOffsetZ);
    prismCoreMesh.rotation.y = t * (0.55 + ovT * 2.8) * (1 - vicT * 0.9);
    prismCoreMesh.rotation.x = curSwayX + Math.sin(t * 1.5) * 0.08 * ovT;
    prismCoreMesh.rotation.z = curSwayZ + Math.cos(t * 1.3) * 0.08 * ovT;
    const coreScale = 1.0 + ovT * 0.32 + st.impactFlash * 0.14;
    prismCoreMesh.scale.setScalar(coreScale);

    // Update custom GLSL uniforms for Prism Core & Iridescent Wafers
    coreMat.uniforms.uTime.value = t;
    coreMat.uniforms.uOverclock.value = ovT;
    coreMat.uniforms.uImpactFlash.value = st.impactFlash;
    coreMat.uniforms.uVictory.value = vicT;

    waferMat.uniforms.uTime.value = t;
    waferMat.uniforms.uOverclock.value = ovT;
    waferMat.uniforms.uImpactFlash.value = st.impactFlash;
    waferMat.uniforms.uVictory.value = vicT;

    // 6 Chandelier Suspension Tension Cables (mechInst 12..17) — spool/retract cleanly in P2!
    const cableRetract = smoothstep(0.15, 0.78, ovT);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      // Anchor on skylight collar
      _v3A.set(Math.sin(ang) * 13.45, 13.68, Math.cos(ang) * 13.45);
      // Target on chandelier outer ring (lerped back toward anchor as cables spool up in P2!)
      const attachR = CHANDELIER_RING_RADII[0];
      _v3B.set(
        chanOffsetX + Math.sin(ang) * attachR,
        chanY + 0.18,
        chanOffsetZ + Math.cos(ang) * attachR
      );
      _v3B.lerp(_v3A, cableRetract);
      setBoxBetween(mechInst, 12 + i, _v3A, _v3B, 0.032, 0.032);
    }

    // Spin & gimbal tilt the 3 Concentric Chandelier Rings + 3 Copper Halo Rings + 54 Mounted Wafers
    const speedMult = (1.0 + ovT * 5.6 + st.conduitPulse * 2.5) * (1 - vicT * 0.92);
    const ringBaseSpeeds = [0.22, -0.34, 0.48];
    const ringExpand = 1.0 + ovT * 0.28;
    // Distinct orthogonal 3-axis celestial Armillary Astrolabe gimbal orientations in Phase 2!
    const p2TiltsX = [0.58, -1.04, 1.32];
    const p2TiltsZ = [0.38, 0.88, -1.14];

    let waferCursor = 0;
    let spokeCursor = 48;

    for (let r = 0; r < 3; r++) {
      st.ringAngles[r] += ringBaseSpeeds[r] * speedMult * dt;
      const radius = CHANDELIER_RING_RADII[r] * ringExpand;
      const yStep = (r - 1) * (-0.38 * (1 - ovT * 0.85));

      // Ring orientation: gentle pendulum in P1 -> dramatic 3-axis crisscrossing Armillary Astrolabe in P2!
      const ovEase = easeInOutCubic(ovT);
      const tiltX = curSwayX + p2TiltsX[r] * ovEase + Math.sin(t * (1.2 + r * 0.55) + r * 2.1) * 0.24 * ovT;
      const tiltZ = curSwayZ + p2TiltsZ[r] * ovEase + Math.cos(t * (1.0 + r * 0.48) + r * 1.7) * 0.24 * ovT;
      _euler.set(tiltX, st.ringAngles[r] + r * 1.05 * ovEase, tiltZ, 'XYZ');
      _quat.setFromEuler(_euler);

      _v3A.set(chanOffsetX, chanY + yStep, chanOffsetZ);
      _v3Scale.set(radius, 1.0 + ovT * 0.25, radius);
      _m4.compose(_v3A, _quat, _v3Scale);
      chandelierRingsInst.setMatrixAt(r, _m4);

      // Nested Copper Coolant Halo Ring riding slightly offset on each gimbal
      _v3Scale.set(radius * 0.955, 0.65, radius * 0.955);
      _v3B.set(0, -0.10, 0).applyQuaternion(_quat).add(_v3A);
      _m4b.compose(_v3B, _quat, _v3Scale);
      chandelierRingsInst.setMatrixAt(3 + r, _m4b);

      // 4 sleek titanium gimbal spokes per ring (mechInst 48..59)
      for (let sp = 0; sp < 4; sp++) {
        const spAng = (sp / 4) * Math.PI * 2;
        _v3B.set(Math.cos(spAng) * radius, 0, Math.sin(spAng) * radius).applyQuaternion(_quat).add(_v3A);
        _v3C.set(Math.cos(spAng) * (radius * 0.82), 0, Math.sin(spAng) * (radius * 0.82)).applyQuaternion(_quat).add(_v3A);
        setBoxBetween(mechInst, spokeCursor++, _v3C, _v3B, 0.06, 0.06);
      }

      // Mount iridescent 300mm silicon wafer medallions around ring r!
      const count = CHANDELIER_WAFER_COUNTS[r];
      for (let w = 0; w < count; w++) {
        const idx = waferCursor++;
        const shard = st.waferShards[idx];

        if (shard.detached) {
          // Ballistic tumbling wafer shard!
          if (shard.y > 0.04) {
            shard.vy -= 14.5 * dt;
            shard.x += shard.vx * dt;
            shard.y += shard.vy * dt;
            shard.z += shard.vz * dt;
            shard.rx += shard.vrx * dt;
            shard.ry += shard.vry * dt;
            shard.rz += shard.vrz * dt;
            if (shard.y <= 0.04) {
              shard.y = 0.04;
              shard.vx *= 0.25;
              shard.vz *= 0.25;
              shard.vy = 0;
              shard.rx = 0;
              shard.rz = 0;
            }
          } else {
            shard.landedAge += dt;
          }
          const fadeScale = shard.landedAge > 6.0 ? Math.max(0.0001, 1 - (shard.landedAge - 6.0) * 0.5) : 1.0;
          _euler.set(shard.rx, shard.ry, shard.rz);
          _quatB.setFromEuler(_euler);
          _v3B.set(shard.x, shard.y, shard.z);
          _v3Scale.setScalar(fadeScale);
          _m4b.compose(_v3B, _quatB, _v3Scale);
          wafersInst.setMatrixAt(idx, _m4b);
          continue;
        }

        const wAng = (w / count) * Math.PI * 2;
        const dropY = -0.32 * (1 - ovT * 0.85) - (w % 2 === 0 ? 0.16 : 0.0);
        // Position in ring local space -> world space
        _v3B.set(Math.cos(wAng) * radius, dropY, Math.sin(wAng) * radius)
          .applyQuaternion(_quat)
          .add(_v3A);

        // Wafer hangs angled vertically in P1 (catching overhead lights!), pitches outward like blazing blades in P2,
        // AND snaps into a synchronized Parabolic Focusing Dish during P2 Sky-Beam/Supernova conduit surges!
        const flutter = Math.sin(t * 2.2 + idx * 0.7) * 0.09;
        const focusSnap = clamp01(st.conduitPulse) * (0.55 + r * 0.14);
        _euler.set(Math.PI * 0.42 - ovT * 0.35 - focusSnap + flutter, -wAng + t * 0.4, 0.18 * (w % 2 === 0 ? 1 : -1));
        _quatB.setFromEuler(_euler);
        _quatB.premultiply(_quat);

        const wScale = (r === 0 ? 1.15 : r === 1 ? 0.98 : 0.84) * (1 + ovT * 0.18 + focusSnap * 0.15);
        _v3Scale.set(wScale, 1.0, wScale);
        _m4b.compose(_v3B, _quatB, _v3Scale);
        wafersInst.setMatrixAt(idx, _m4b);
      }
    }

    // 6 Orbital Micro-Wafers circling the Prism Core (indices 54..59)
    for (let o = 0; o < ORBITAL_WAFER_COUNT; o++) {
      const idx = 54 + o;
      const oAng = (o / ORBITAL_WAFER_COUNT) * Math.PI * 2 - t * (0.95 + ovT * 3.2);
      const oRad = 1.42 + ovT * 0.55;
      const oY = Math.sin(t * 2.1 + o * 1.05) * (0.45 + ovT * 0.55);
      _v3B.set(chanOffsetX + Math.cos(oAng) * oRad, chanY + oY, chanOffsetZ + Math.sin(oAng) * oRad);
      _euler.set(Math.PI * 0.32 + t * 0.8, -oAng, Math.sin(t + o) * 0.4);
      _quatB.setFromEuler(_euler);
      _v3Scale.set(0.72, 1.0, 0.72);
      _m4b.compose(_v3B, _quatB, _v3Scale);
      wafersInst.setMatrixAt(idx, _m4b);
    }

    chandelierRingsInst.instanceMatrix.needsUpdate = true;
    wafersInst.instanceMatrix.needsUpdate = true;

    // -----------------------------------------------------------------------
    // C. OVERHEAD SERVER-RACK DROP GANTRY (6 Patrolling Perimeter + 3 Polar Drop Bays)
    // -----------------------------------------------------------------------
    // 6 Perimeter Patrolling VGX-7200 Racks (indices 0..5)
    // Strictly routed on East arc [+52 deg..+148 deg] and West arc [-148 deg..-52 deg]
    // so they NEVER block @67's North WorkLink Jumbotron LED wall!
    for (let p = 0; p < PATROL_RACK_COUNT; p++) {
      const isEast = p < 3;
      const slot = p % 3;
      const baseDeg = 60 + slot * 38; // 60, 98, 136 deg
      const swayDeg = Math.sin(t * (0.28 + slot * 0.07) + p * 1.7) * 9.0 * (1 - vicT * 0.9);
      const az = ((isEast ? 1 : -1) * (baseDeg + swayDeg)) * (Math.PI / 180);

      const px = Math.sin(az) * GANTRY_RAIL_R;
      const pz = -Math.cos(az) * GANTRY_RAIL_R;
      const pendSwing = Math.cos(t * (0.28 + slot * 0.07) + p * 1.7) * 0.035 + st.swingX * 0.25;

      // Rack center Y = 12.25m (height 2.0m -> bottom Y = 11.25m, cleanly clearing West Elevator & NW Birdseye!)
      _v3A.set(px, 12.25, pz);
      _euler.set(pendSwing, -az, 0, 'YXZ');
      _quat.setFromEuler(_euler);
      _v3Scale.set(1.3, 2.0, 1.3);
      _m4.compose(_v3A, _quat, _v3Scale);
      racksInst.setMatrixAt(p, _m4);

      // Patrol trolley carriage + grapple yoke (mechInst 36..47)
      _v3B.set(px, GANTRY_RAIL_Y - 0.08, pz);
      _v3Scale.set(0.95, 0.34, 0.85);
      _m4b.compose(_v3B, _quat, _v3Scale);
      mechInst.setMatrixAt(36 + p * 2, _m4b);

      _v3B.set(px, 13.08, pz);
      _v3Scale.set(1.18, 0.24, 0.22);
      _m4b.compose(_v3B, _quat, _v3Scale);
      mechInst.setMatrixAt(36 + p * 2 + 1, _m4b);

      // Twin glowing emerald coolant umbilical strips connecting ceiling trolley to rack (emissive 43..54)
      for (let u = 0; u < 2; u++) {
        const uOff = u === 0 ? -0.45 : 0.45;
        _v3B.set(uOff, 0.56, 0).applyQuaternion(_quat).add(_v3A);
        _v3C.set(uOff * 0.65, 1.05, 0).applyQuaternion(_quat).add(_v3A);
        setBoxBetween(emissiveInst, 43 + p * 2 + u, _v3B, _v3C, 0.05, 0.05);

        const cPulse = (0.78 + (0.14 + heat * 0.12) * Math.sin(t * 3.5 + p + u)) * (1 - vicT * 0.94);
        _col.setRGB(0.14 * cPulse, (1.15 + ovT * 0.7) * cPulse, (0.45 + ovT * 0.45) * cPulse);
        emissiveInst.setColorAt(43 + p * 2 + u, _col);
      }
    }

    // 3 Active Polar Gantry Drop Bays (racksInst 6, 7, 8 — synchronized live with @36!)
    for (let b = 0; b < DROP_BAY_COUNT; b++) {
      const bay = st.dropBays[b];
      bay.timer += dt;

      if (bay.state === 'slewing' || bay.state === 'locking') {
        // Slew polar bridge angle & trolley radius rapidly to target (x, z)
        let dAng = bay.targetAngle - bay.angle;
        dAng = Number.isFinite(dAng) ? dAng - Math.PI * 2 * Math.round(dAng / (Math.PI * 2)) : 0;
        bay.angle += dAng * Math.min(1, dt * 11.0);
        bay.radius += (bay.targetRadius - bay.radius) * Math.min(1, dt * 11.0);

        if (Math.abs(dAng) < 0.08 && Math.abs(bay.targetRadius - bay.radius) < 0.45) {
          bay.state = 'locking';
        }
        if (bay.timer >= bay.telegraphSec) {
          bay.state = 'released';
          bay.timer = 0;
          bay.clawOpen = 1.0;
          if (!bay.visualFall) bay.rackVisible = false;
          const rx = Math.sin(bay.angle) * bay.radius;
          const rz = -Math.cos(bay.angle) * bay.radius;
          spawnBurstParticles(rx, 11.6, rz, 18, 0.30, 1.1, 0.75, 5.2, 0.34, -1.8);
          emit('gantry:rack-release', {
            bayIndex: b,
            x: bay.targetX,
            z: bay.targetZ,
            isFlagship: bay.isFlagship,
            _fromZone05: true,
          });
        }
      } else if (bay.state === 'released') {
        if (bay.visualFall && bay.rackVisible) {
          bay.fallVy -= 36.0 * dt;
          bay.fallY += bay.fallVy * dt;
          if (bay.fallY <= bay.rackHeight * 0.5) {
            bay.fallY = bay.rackHeight * 0.5;
            bay.visualFall = false;
            bay.rackVisible = false;
            notifyRackImpact({ x: bay.targetX, z: bay.targetZ, isFlagship: bay.isFlagship });
          }
        }
        if (bay.timer > 1.8) {
          bay.state = 'reloading';
          bay.timer = 0;
          bay.targetAngle = bay.parkAngle;
          bay.targetRadius = 16.2;
        }
      } else if (bay.state === 'reloading') {
        let dAng = bay.parkAngle - bay.angle;
        dAng = Number.isFinite(dAng) ? dAng - Math.PI * 2 * Math.round(dAng / (Math.PI * 2)) : 0;
        bay.angle += dAng * Math.min(1, dt * 3.8);
        bay.radius += (16.2 - bay.radius) * Math.min(1, dt * 3.8);
        bay.clawOpen = Math.max(0, bay.clawOpen - dt * 2.5);
        if (bay.timer > 1.4) {
          bay.rackVisible = true;
          bay.state = 'idle';
          bay.timer = 0;
        }
      } else {
        // Idle parked neatly outside North Jumbotron & NW Birdseye corridor
        bay.clawOpen = Math.max(0, bay.clawOpen - dt * 3.0);
        const idleR = 16.8;
        const idleAng = bay.parkAngle + Math.sin(t * 0.22 + b * 2.1) * 0.05 * (1 - vicT);
        bay.angle += (idleAng - bay.angle) * Math.min(1, dt * 2.0);
        bay.radius += (idleR - bay.radius) * Math.min(1, dt * 2.0);
      }

      const bx = Math.sin(bay.angle) * bay.radius;
      const bz = -Math.cos(bay.angle) * bay.radius;

      // Polar Radial Crane Bridge Beam from circular monorail (R=17.6) inward toward trolley (mechInst 18..20)
      const railX = Math.sin(bay.angle) * GANTRY_RAIL_R;
      const railZ = -Math.cos(bay.angle) * GANTRY_RAIL_R;
      const innerSpanR = Math.min(bay.radius - 1.0, 14.5);
      _v3A.set(railX, bay.railY, railZ);
      _v3B.set(Math.sin(bay.angle) * innerSpanR, bay.railY, -Math.cos(bay.angle) * innerSpanR);
      setBoxBetween(mechInst, 18 + b, _v3A, _v3B, 0.24, 0.16);

      // Motorized Drop Trolley Carriage riding at (bx, bay.railY - 0.18, bz) (mechInst 21..23)
      _euler.set(0, -bay.angle, 0);
      _quat.setFromEuler(_euler);
      _v3A.set(bx, bay.railY - 0.22, bz);
      _v3Scale.set(1.42, 0.34, 1.42);
      _m4.compose(_v3A, _quat, _v3Scale);
      mechInst.setMatrixAt(21 + b, _m4);

      // 4 Articulated Magnetic Grapple Claws per drop bay (mechInst 24..35)
      const clawAngle = 0.08 + bay.clawOpen * 0.68; // Snaps open +40 deg on release!
      for (let c = 0; c < 4; c++) {
        const cAng = (c * Math.PI * 0.5) + Math.PI * 0.25;
        const localR = 0.62 + bay.clawOpen * 0.25;
        _v3B.set(Math.cos(cAng) * localR, -0.45, Math.sin(cAng) * localR).applyQuaternion(_quat).add(_v3A);
        _euler.set(0, -bay.angle - cAng, clawAngle, 'YXZ');
        _quatB.setFromEuler(_euler);
        _v3Scale.set(0.14, 0.72, 0.22);
        _m4b.compose(_v3B, _quatB, _v3Scale);
        mechInst.setMatrixAt(24 + b * 4 + c, _m4b);
      }

      // Active Trolley Warning Strobe Collar (emissive 40..42)
      const isActive = bay.state === 'slewing' || bay.state === 'locking';
      _v3B.set(bx, bay.railY - 0.42, bz);
      _v3Scale.set(1.52, 0.09, 1.52);
      _m4.compose(_v3B, _quat, _v3Scale);
      emissiveInst.setMatrixAt(40 + b, _m4);

      if (isActive) {
        const urg = clamp01(bay.timer / Math.max(0.1, bay.telegraphSec));
        const flash = 1.5 + 0.3 * Math.sin(t * 5);
        _col.setRGB(
          (0.35 + urg * 1.6) * flash,
          (1.45 - urg * 0.65) * flash,
          0.20 * flash
        );
      } else {
        const idleGlow = (0.35 + ovT * 0.5) * (1 - vicT * 0.94);
        _col.setRGB(0.15 * idleGlow, 1.05 * idleGlow, 0.35 * idleGlow);
      }
      emissiveInst.setColorAt(40 + b, _col);

      // Hanging Drop-Bay Server Rack Mesh (racksInst 6, 7, 8)
      if (bay.rackVisible) {
        const jitter = isActive ? Math.sin(t * 9 + b) * 0.012 : 0;
        const ry = bay.visualFall && bay.state === 'released'
          ? bay.fallY
          : (11.0 + bay.rackHeight * 0.5);
        _v3A.set(bx + jitter, ry, bz - jitter);
        _v3Scale.set(bay.rackWidth, bay.rackHeight, bay.rackDepth);
        _m4.compose(_v3A, _quat, _v3Scale);
        racksInst.setMatrixAt(PATROL_RACK_COUNT + b, _m4);
      } else {
        _m4.makeScale(0.0001, 0.0001, 0.0001);
        racksInst.setMatrixAt(PATROL_RACK_COUNT + b, _m4);
      }
    }

    // Remaining spare mechanical slots (mechInst 60..83): Jumbotron twin angled stabilizer stays + hidden spares
    for (let m = 60; m < MECH_COUNT; m++) {
      if (m === 60 || m === 61) {
        const sx = m === 60 ? -6.2 : 6.2;
        _v3A.set(sx, 12.78, -22.05);
        _v3B.set(sx * 1.15, 13.88, -20.2);
        setBoxBetween(mechInst, m, _v3A, _v3B, 0.10, 0.10);
      } else {
        _m4.makeScale(0.0001, 0.0001, 0.0001);
        mechInst.setMatrixAt(m, _m4);
      }
    }

    // Remaining emissives (55..63): Chandelier vertical core needles & subtle ceiling collar accent pips
    for (let e = 55; e < EMISSIVE_COUNT; e++) {
      const k = e - 55;
      if (k < 6) {
        // 6 glowing vertical emerald telemetry needles hanging under the skylight collar
        const ang = (k / 6) * Math.PI * 2;
        _v3A.set(Math.sin(ang) * 13.52, 13.55, Math.cos(ang) * 13.52);
        _quat.identity();
        _v3Scale.set(0.08, 0.52, 0.08);
        _m4.compose(_v3A, _quat, _v3Scale);
        emissiveInst.setMatrixAt(e, _m4);
        const g = (0.65 + ovT * 1.2) * (1 - vicT * 0.92);
        _col.setRGB(0.25 * g, 1.35 * g, 0.45 * g);
        emissiveInst.setColorAt(e, _col);
      } else {
        _m4.makeScale(0.0001, 0.0001, 0.0001);
        emissiveInst.setMatrixAt(e, _m4);
      }
    }

    mechInst.instanceMatrix.needsUpdate = true;
    emissiveInst.instanceMatrix.needsUpdate = true;
    if (emissiveInst.instanceColor) emissiveInst.instanceColor.needsUpdate = true;
    racksInst.instanceMatrix.needsUpdate = true;

    // -----------------------------------------------------------------------
    // D. VOLUMETRIC GOD-RAYS, P2 SKY CONDUIT, VICTORY SPOTLIGHT & RACK LASERS
    // -----------------------------------------------------------------------
    beamMat.uniforms.uTime.value = t;

    // Beams 0..5: 6 Angled Triangular Skylight Volumetric God-Ray Shafts
    for (let i = 0; i < 6; i++) {
      const theta = (i + 0.5) * (Math.PI / 3);
      const topR = 6.2;
      const botR = 8.4;
      _v3A.set(Math.sin(theta) * topR, 14.4, Math.cos(theta) * topR);
      _v3B.set(Math.sin(theta) * botR, 0.2, Math.cos(theta) * botR);
      _v3C.subVectors(_v3B, _v3A);
      const len = _v3C.length();
      _v3C.multiplyScalar(1 / len);
      _quat.setFromUnitVectors(_v3Up, _v3C);
      _v3C.addVectors(_v3A, _v3B).multiplyScalar(0.5);
      const rad = 2.65 + openT * 0.85;
      _v3Scale.set(rad, len, rad);
      _m4.compose(_v3C, _quat, _v3Scale);
      beamsInst.setMatrixAt(i, _m4);

      // P1: subtle luxury cool-white/emerald mist -> P2: rich electric emerald-cyan shafts -> Victory: OFF
      const rayInt = (0.095 + openT * 0.105 + st.impactFlash * 0.04) * (1 - vicT);
      beamColorsArr[i * 3] = 0.58 * (1 - ovT) + 0.24 * ovT;
      beamColorsArr[i * 3 + 1] = 0.96 * (1 - ovT) + 1.0 * ovT;
      beamColorsArr[i * 3 + 2] = 0.82 * (1 - ovT) + 0.52 * ovT;

      beamParamsArr[i * 4] = rayInt;
      beamParamsArr[i * 4 + 1] = 0.4 + ovT * 1.4;
      beamParamsArr[i * 4 + 2] = 1.65;
      beamParamsArr[i * 4 + 3] = 0.0; // godray mode
    }

    // Beam 6: Central Cathedral Zenith Column (Victory Spotlight / Defeat Coronation Spot / P2 Sky Conduit!)
    if (vicT > 0.05) {
      // Haunting icy-white spotlight down straight onto Mercer's lonely chair ("You're the only one here.")
      _v3A.set(st.victoryTargetX * 0.25, 16.5, st.victoryTargetZ * 0.25);
      _v3B.set(st.victoryTargetX, 0.0, st.victoryTargetZ);
      _v3C.subVectors(_v3B, _v3A);
      const len = _v3C.length();
      _v3C.multiplyScalar(1 / len);
      _quat.setFromUnitVectors(_v3Up, _v3C);
      _v3C.addVectors(_v3A, _v3B).multiplyScalar(0.5);
      _v3Scale.set(2.9, len, 2.9);
      _m4.compose(_v3C, _quat, _v3Scale);
      beamsInst.setMatrixAt(6, _m4);

      beamColorsArr[18] = 0.82;
      beamColorsArr[19] = 0.92;
      beamColorsArr[20] = 1.0;
      beamParamsArr[24] = 0.26 * vicT;
      beamParamsArr[25] = 0.25;
      beamParamsArr[26] = 1.85;
      beamParamsArr[27] = 2.0;
    } else if (defT > 0.05) {
      // Dramatic warm golden-amber corporate takeover coronation spotlight on the Executive Chair!
      _v3A.set(0, 14.2, -13.5);
      _v3B.set(0, 0.0, -20.1);
      _v3C.subVectors(_v3B, _v3A);
      const len = _v3C.length();
      _v3C.multiplyScalar(1 / len);
      _quat.setFromUnitVectors(_v3Up, _v3C);
      _v3C.addVectors(_v3A, _v3B).multiplyScalar(0.5);
      _v3Scale.set(3.2, len, 3.2);
      _m4.compose(_v3C, _quat, _v3Scale);
      beamsInst.setMatrixAt(6, _m4);

      beamColorsArr[18] = 1.0;
      beamColorsArr[19] = 0.72;
      beamColorsArr[20] = 0.28;
      beamParamsArr[24] = 0.24 * defT;
      beamParamsArr[25] = 0.35;
      beamParamsArr[26] = 1.75;
      beamParamsArr[27] = 2.0;
    } else if (st.beaconActive && st.beaconIntensity > 0.01) {
      // External cinematic / combat targeting beacon override
      _v3A.set(st.beaconX, 15.0, st.beaconZ);
      _v3B.set(st.beaconX, 0.0, st.beaconZ);
      _quat.identity();
      _v3C.set(st.beaconX, 7.5, st.beaconZ);
      _v3Scale.set(2.1, 15.0, 2.1);
      _m4.compose(_v3C, _quat, _v3Scale);
      beamsInst.setMatrixAt(6, _m4);

      beamColorsArr[18] = st.beaconColor.r;
      beamColorsArr[19] = st.beaconColor.g;
      beamColorsArr[20] = st.beaconColor.b;
      beamParamsArr[24] = 0.24 * st.beaconIntensity;
      beamParamsArr[25] = 1.4;
      beamParamsArr[26] = 1.4;
      beamParamsArr[27] = 1.0;
    } else {
      // P1 subtle chandelier glow -> P2 blazing vertical Singularity Sky Conduit linking to @72's eclipse!
      _quat.identity();
      const conduitHeight = 14.0 + openT * 26.0;
      const conduitCenterY = (1 - openT) * 7.0 + openT * (chanY + conduitHeight * 0.42);
      const conduitRad = 1.55 + ovT * 1.15 + st.conduitPulse * 0.8;
      _v3C.set(chanOffsetX, conduitCenterY, chanOffsetZ);
      _v3Scale.set(conduitRad, conduitHeight, conduitRad);
      _m4.compose(_v3C, _quat, _v3Scale);
      beamsInst.setMatrixAt(6, _m4);

      const cInt = 0.045 + ovT * 0.20 + st.conduitPulse * 0.28;
      beamColorsArr[18] = 0.28 + st.conduitPulseColor.r * st.conduitPulse * 0.35;
      beamColorsArr[19] = 1.0 + st.conduitPulse * 0.35;
      beamColorsArr[20] = 0.65 + ovT * 0.30;
      beamParamsArr[24] = cInt;
      beamParamsArr[25] = 1.2 + ovT * 2.2;
      beamParamsArr[26] = 1.5;
      beamParamsArr[27] = 2.0;
    }

    // Beams 7, 8, 9: 3 Server-Rack Drop Targeting Laser Columns (active during @36 telegraph!)
    for (let b = 0; b < DROP_BAY_COUNT; b++) {
      const idx = 7 + b;
      const bay = st.dropBays[b];
      const active = bay.state === 'slewing' || bay.state === 'locking';
      if (active) {
        const bx = Math.sin(bay.angle) * bay.radius;
        const bz = -Math.cos(bay.angle) * bay.radius;
        const urg = clamp01(bay.timer / Math.max(0.1, bay.telegraphSec));
        const colRad = (bay.isFlagship ? 1.45 : 1.12) * (1.15 - urg * 0.22);
        _quat.identity();
        _v3C.set(bx, 6.2, bz);
        _v3Scale.set(colRad, 12.4, colRad);
        _m4.compose(_v3C, _quat, _v3Scale);
        beamsInst.setMatrixAt(idx, _m4);

        // Telegraph color ramp: crisp emerald -> warning amber -> crimson impact release!
        beamColorsArr[idx * 3] = 0.25 + urg * 1.15;
        beamColorsArr[idx * 3 + 1] = 1.05 - urg * 0.55;
        beamColorsArr[idx * 3 + 2] = 0.30 * (1 - urg);
        beamParamsArr[idx * 4] = 0.22 + urg * 0.22;
        beamParamsArr[idx * 4 + 1] = 1.2 + urg * 2.0;
        beamParamsArr[idx * 4 + 2] = 1.15;
        beamParamsArr[idx * 4 + 3] = 1.0; // laserDrop scan-ring mode
      } else {
        _m4.makeScale(0.0001, 0.0001, 0.0001);
        beamsInst.setMatrixAt(idx, _m4);
        beamParamsArr[idx * 4] = 0.0;
      }
    }

    beamsInst.instanceMatrix.needsUpdate = true;
    beamColorAttr.needsUpdate = true;
    beamParamAttr.needsUpdate = true;

    // -----------------------------------------------------------------------
    // E. ATMOSPHERIC PARTICLES (Dust Motes -> Rising P2 Embers + Skylight Steam + Sparks)
    // -----------------------------------------------------------------------
    // 1) Ambient skylight dust motes / P2 rising ionized embers (0 .. 159)
    for (let i = 0; i < AMBIENT_PARTICLE_END; i++) {
      pLifeArr[i] += dt;
      if (pLifeArr[i] >= pMaxLifeArr[i] || pPosArr[i * 3 + 1] > 23.0) {
        initAmbientParticle(i, false);
      }
      const vyMult = (0.35 + ovT * 6.5) * (1 - vicT * 0.75);
      pPosArr[i * 3] += (pVelArr[i * 3] + Math.sin(t + i) * 0.14) * dt;
      pPosArr[i * 3 + 1] += pVelArr[i * 3 + 1] * vyMult * dt;
      pPosArr[i * 3 + 2] += (pVelArr[i * 3 + 2] + Math.cos(t * 0.9 + i) * 0.14) * dt;

      const lifeT = pLifeArr[i] / pMaxLifeArr[i];
      const env = Math.sin(lifeT * Math.PI);
      pAlphaArr[i] = env * (0.36 + ovT * 0.56) * (1 - vicT * 0.75);

      const isCopperEmber = (i % 4 === 0) && ovT > 0.35;
      if (isCopperEmber) {
        pColArr[i * 3] = 1.0;
        pColArr[i * 3 + 1] = 0.52;
        pColArr[i * 3 + 2] = 0.18;
      } else {
        pColArr[i * 3] = 0.72 * (1 - ovT) + 0.25 * ovT;
        pColArr[i * 3 + 1] = 0.95 * (1 - ovT) + 1.0 * ovT;
        pColArr[i * 3 + 2] = 0.85 * (1 - ovT) + 0.48 * ovT;
      }
    }

    // 2) Skylight corner pressurized thermal steam / coolant vent plumes (160 .. 255)
    const steamActive = (isRetracting || ovT > 0.45) && vicT < 0.3;
    for (let i = AMBIENT_PARTICLE_END; i < STEAM_PARTICLE_END; i++) {
      pLifeArr[i] += dt;
      if (pLifeArr[i] >= pMaxLifeArr[i]) {
        if (steamActive) {
          const corner = i % 6;
          const ang = corner * (Math.PI / 3);
          pPosArr[i * 3] = Math.sin(ang) * (SKYLIGHT_OUTER_R + 0.2) + (rand() - 0.5) * 0.3;
          pPosArr[i * 3 + 1] = 14.05;
          pPosArr[i * 3 + 2] = Math.cos(ang) * (SKYLIGHT_OUTER_R + 0.2) + (rand() - 0.5) * 0.3;
          pVelArr[i * 3] = -Math.sin(ang) * (1.2 + rand() * 1.4) + (rand() - 0.5) * 0.6;
          pVelArr[i * 3 + 1] = 1.6 + rand() * 2.4;
          pVelArr[i * 3 + 2] = -Math.cos(ang) * (1.2 + rand() * 1.4) + (rand() - 0.5) * 0.6;
          pSizeArr[i] = 0.55 + rand() * 0.65;
          pLifeArr[i] = 0;
          pMaxLifeArr[i] = 0.9 + rand() * 1.1;
          pColArr[i * 3] = 0.35;
          pColArr[i * 3 + 1] = 0.98;
          pColArr[i * 3 + 2] = 0.72;
        } else {
          pAlphaArr[i] = 0;
          continue;
        }
      }
      const lt = pLifeArr[i] / pMaxLifeArr[i];
      pPosArr[i * 3] += pVelArr[i * 3] * dt;
      pPosArr[i * 3 + 1] += pVelArr[i * 3 + 1] * dt;
      pPosArr[i * 3 + 2] += pVelArr[i * 3 + 2] * dt;
      pSizeArr[i] += dt * 0.45;
      pAlphaArr[i] = (1 - lt) * Math.min(1, lt * 6) * (isRetracting ? 0.52 : 0.26);
    }

    // 3) Pooled Burst Sparks & Rack Coolant Release Mist (256 .. 319)
    for (let i = STEAM_PARTICLE_END; i < PARTICLE_COUNT; i++) {
      if (pLifeArr[i] >= pMaxLifeArr[i]) {
        pAlphaArr[i] = 0;
        continue;
      }
      pLifeArr[i] += dt;
      const lt = clamp01(pLifeArr[i] / pMaxLifeArr[i]);
      pVelArr[i * 3 + 1] -= 6.5 * dt;
      pPosArr[i * 3] += pVelArr[i * 3] * dt;
      pPosArr[i * 3 + 1] += pVelArr[i * 3 + 1] * dt;
      pPosArr[i * 3 + 2] += pVelArr[i * 3 + 2] * dt;
      pAlphaArr[i] = (1 - lt) * 0.92;
    }

    pPosAttr.needsUpdate = true;
    pSizeAttr.needsUpdate = true;
    pAlphaAttr.needsUpdate = true;
    pColAttr.needsUpdate = true;

    // Subtle collar plaque rotation drift in Phase 2 Overclock
    collarPlaque.map.offset.x = (collarPlaque.map.offset.x + dt * (0.008 + ovT * 0.025) * (1 - vicT)) % 1;
    collarPlaque.emissiveMap.offset.x = collarPlaque.map.offset.x;
    collarMat.emissiveIntensity = (1.1 + ovT * 0.75 + st.impactFlash * 0.45) * (1 - vicT * 0.45);
    rackMat.emissiveIntensity = (1.35 + heat * 0.95) * (1 - vicT * 0.85);
  }

  // Run one initial pose evaluation so frame 0 renders perfectly even before update() is called!
  update(0.016, { phase: 1, phaseProgress: 0, defeatedCount: 0, totalEmployees: 10 });

  // -------------------------------------------------------------------------
  // 8. LIFECYCLE CALLBACKS & EXPORTED ZONE INTERFACE
  // -------------------------------------------------------------------------
  function onPhaseChange(phase, progress) {
    const p = phase >= 2 ? 2 : 1;
    if (p === 1 && (progress === undefined || progress <= 0.01)) {
      setPhase(1, true);
      return;
    }
    if (typeof progress === 'number') {
      st.phase = p;
      if (!st.skylightManual) st.skylightOpen = clamp01(progress);
      if (!st.chandelierManual) st.chandelierOverclock = clamp01(progress);
      updateCollarPlaqueMode();
    } else {
      setPhase(phase);
    }
  }

  function onPhase2(active) {
    if (active) triggerPhase2Retract({ fast: false });
    else setPhase(1);
  }

  function onEmployeeArrive() {
    // Subtle overhead acknowledgment shimmer when a new challenger steps off the elevator
    st.impactFlash = Math.max(st.impactFlash, 0.35);
  }

  function onEmployeeDefeated(empInfo, defeatedCount) {
    const count = typeof defeatedCount === 'number'
      ? defeatedCount
      : (typeof empInfo === 'number' ? empInfo : st.defeatedCount + 1);
    const total = typeof empInfo === 'number' && typeof defeatedCount === 'number'
      ? defeatedCount
      : st.totalEmployees;
    const finalDefeated = typeof empInfo === 'number' ? empInfo : count;
    setEmployeesRemaining(Math.max(0, total - finalDefeated), total);
  }

  function onImpact(evt = {}) {
    applyShockwave(Number(evt.x) || 0, Number(evt.z) || 0, Number(evt.power) || 0.65);
  }

  function onBossHit(dmg, pos) {
    const x = Number(pos?.x) || 0;
    const z = Number(pos?.z) || 0;
    applyShockwave(x, z, Math.min(0.65, (Number(dmg) || 20) / 90));
  }

  function onRunChange(runNumber) {
    st.runNumber = Math.max(1, Number(runNumber) || 1);
    updateCollarPlaqueMode();
  }

  function reset(opts = {}) {
    st.phase = 1;
    st.skylightManual = false;
    st.chandelierManual = false;
    st.victoryManual = false;
    st.skylightOpen = 0;
    st.skylightTarget = 0;
    st.chandelierOverclock = 0;
    st.chandelierTarget = 0;
    st.victoryProgress = 0;
    st.defeatProgress = 0;
    st.defeatWinnerName = '';
    st.officeDim = 0;
    st.lightningFlash = 0;
    st.overclockHeat = 0;
    st.impactFlash = 0;
    st.conduitPulse = 0;
    st.recentRackKeys.length = 0;
    st.beaconActive = false;
    st.swingX = 0;
    st.swingZ = 0;
    st.swingVelX = 0;
    st.swingVelZ = 0;
    st.defeatedCount = 0;
    st.luminaireStates.fill(1);
    st.luminaireFlicker.fill(0);

    if (typeof opts.runNumber === 'number') {
      st.runNumber = opts.runNumber;
    }

    if (!opts.keepScars) {
      st.detachedCount = 0;
      for (let i = 0; i < TOTAL_WAFERS; i++) {
        st.waferShards[i].detached = false;
        st.waferShards[i].landedAge = 0;
      }
    }

    for (let b = 0; b < DROP_BAY_COUNT; b++) {
      const bay = st.dropBays[b];
      bay.state = 'idle';
      bay.timer = 0;
      bay.angle = bay.parkAngle;
      bay.targetAngle = bay.parkAngle;
      bay.radius = 16.8;
      bay.targetRadius = 16.8;
      bay.clawOpen = 0;
      bay.rackVisible = true;
      bay.visualFall = false;
    }

    updateCollarPlaqueMode();
    update(0.016, { phase: 1, phaseProgress: 0, defeatedCount: 0, totalEmployees: st.totalEmployees });
  }

  function dispose() {
    for (let i = 0; i < unsubFns.length; i++) {
      try { unsubFns[i](); } catch { /* noop */ }
    }
    unsubFns.length = 0;

    collarPlaque.dispose();
    for (let i = 0; i < ownedGeometries.length; i++) ownedGeometries[i].dispose();
    for (let i = 0; i < ownedMaterials.length; i++) ownedMaterials[i].dispose();
    for (let i = 0; i < ownedTextures.length; i++) ownedTextures[i].dispose();

    ownedGeometries.length = 0;
    ownedMaterials.length = 0;
    ownedTextures.length = 0;
  }

  const hooks = {
    setPhase,
    setPhaseProgress,
    setPhase2Transform: setPhaseProgress,
    setSkylightOpen,
    setChandelierOverclock,
    triggerPhase2Retract,
    releaseCinematicControl,
    triggerRackDrop,
    dispatchRackDrop: triggerRackDrop,
    notifyRackRelease,
    notifyRackImpact,
    setTargetBeacon,
    triggerSkyConduitPulse,
    triggerLightningFlash,
    setEmployeesRemaining,
    setDefeatedCount,
    setVictorySpotlight,
    setVictoryMode,
    setDefeatMode,
    setOfficeDim,
    setOverclockLevel,
    onShockwave: (pos, power) => applyShockwave(Number(pos?.x ?? pos?.[0]) || 0, Number(pos?.z ?? pos?.[2]) || 0, power),
    getCameraAnchors,
    getStats,
  };

  return {
    id: ZONE_ID,
    name: 'Prism Crown: Retractable Skylight, Wafer Chandelier & Rack Gantry',
    group,
    destructibles: [],
    anchors,
    hooks,
    ...hooks,
    update,
    onPhaseChange,
    onPhase2,
    onEmployeeArrive,
    onEmployeeDefeated,
    onImpact,
    onBossHit,
    onRunChange,
    reset,
    dispose,
  };
}

// Dual-compatible descriptor properties for src/contracts/arena.js ArenaRegistry!
createZone.id = ZONE_ID;
createZone.displayName = 'Prism Crown: Retractable Skylight, Wafer Chandelier & Rack Gantry';
createZone.props = [];
createZone.buildVisuals = createZone;

export const zone = {
  id: ZONE_ID,
  name: 'Prism Crown: Retractable Skylight, Wafer Chandelier & Rack Gantry',
  props: [],
  buildVisuals: createZone,
};

export default createZone;
