/**
 * src/arena/zones/zone-07-destruction-state.js
 * Zone 07 (Owner: Session 73) — Progressive Office Emptying, Persistent Battle Scars,
 * Hank's Floor-Buffer Mirror Polish & Run 1-10+ Environmental Easter Eggs.
 *
 * Spatial Contract (notes/arena-spec.md & src/arena/arena-layout.js):
 *   - 4 Diagonal Mezzanine Alcoves (NE/SE/SW/NW at +/-45, +/-135 deg, R=19.8..23.6m, Y=0..7.8m)
 *   - 4 Canonical Destructible Easter-Egg Shrines at (+/-13.8, 0, +/-13.8)
 *   - Persistent Floor Battle Scars strictly on Y=0.009..0.015 (zero Z-fighting with inlay/telegraphs)
 *   - Budget: 13 draw calls, ~11k triangles, 0 extra real Three.js lights, 0 per-frame GC allocations
 */

export const ZONE_ID = 'zone-07-destruction-state';
export const ZONE_NAME = 'Outer Mezzanine, Battle Scars & Secrets';

/** Canonical 10-employee workstation roster (Bay 0..9 across NE, SE, SW, NW diagonals)
 *  NE (-59/-51/-34) & NW (-146/-129/-121) frame wide centerpiece pockets around the NE/NW shrines
 *  so ALL 10 workstations have 100% unobstructed sightlines from center arena & @85 crane-up cam!
 */
const EMPLOYEE_BAYS_SPEC = Object.freeze([
  { index: 0, id: 'emp-01-devon',  canonicalId: 'emp_01_devon',  shortId: 'emp-01', name: 'DEVON',  role: 'Summer Intern',   tenure: '2 wks',   quadrant: 'NE', angleDeg: -59, accent: '#52e5ff', screenKind: 'intern' },
  { index: 1, id: 'emp-02-chloe',  canonicalId: 'emp_02_chloe',  shortId: 'emp-02', name: 'CHLOE',  role: 'UX Designer',     tenure: '4 mos',   quadrant: 'NE', angleDeg: -51, accent: '#ff70d9', screenKind: 'ux' },
  { index: 2, id: 'emp-03-marcus', canonicalId: 'emp_03_marcus', shortId: 'emp-03', name: 'MARCUS', role: 'Growth Hacker',   tenure: '11 mos',  quadrant: 'NE', angleDeg: -34, accent: '#62ff4a', screenKind: 'growth' },
  { index: 3, id: 'emp-04-priya',  canonicalId: 'emp_04_priya',  shortId: 'emp-04', name: 'PRIYA',  role: 'DevOps Engineer', tenure: '2 yrs',   quadrant: 'SE', angleDeg:  36, accent: '#ffae42', screenKind: 'devops' },
  { index: 4, id: 'emp-05-toby',   canonicalId: 'emp_05_toby',   shortId: 'emp-05', name: 'TOBY',   role: 'Product Manager', tenure: '3.5 yrs', quadrant: 'SE', angleDeg:  54, accent: '#7b83eb', screenKind: 'pm' },
  { index: 5, id: 'emp-06-elena',  canonicalId: 'emp_06_elena',  shortId: 'emp-06', name: 'ELENA',  role: 'Sr. Graphics',    tenure: '5 yrs',   quadrant: 'SW', angleDeg: 126, accent: '#39ffb4', screenKind: 'graphics' },
  { index: 6, id: 'emp-07-darius', canonicalId: 'emp_07_darius', shortId: 'emp-07', name: 'DARIUS', role: 'Staff Security',  tenure: '7 yrs',   quadrant: 'SW', angleDeg: 144, accent: '#ff4f5e', screenKind: 'security' },
  { index: 7, id: 'emp-08-sora',   canonicalId: 'emp_08_sora',   shortId: 'emp-08', name: 'SORA',   role: 'Principal ML',    tenure: '9 yrs',   quadrant: 'NW', angleDeg: -146, accent: '#c07bff', screenKind: 'ml' },
  { index: 8, id: 'emp-09-gideon', canonicalId: 'emp_09_gideon', shortId: 'emp-09', name: 'GIDEON', role: 'Dist. Architect', tenure: '12 yrs',  quadrant: 'NW', angleDeg: -129, accent: '#f5b841', screenKind: 'wafer' },
  { index: 9, id: 'emp-10-maren',  canonicalId: 'emp_10_maren',  shortId: 'emp-10', name: 'MAREN',  role: 'Co-Founder #001', tenure: '16 yrs',  quadrant: 'NW', angleDeg: -121, accent: '#ffe17a', screenKind: 'founder' },
]);

/** Canonical diagonal destructible shrines — exact IDs & coords from src/arena/arena-layout.js */
export const ZONE_PROPS = Object.freeze([
  { id: 'diag-ne-qa-boxes',           zoneId: ZONE_ID, x:  13.8, y: 0, z: -13.8, radius: 1.8, maxHp: 50, kind: 'cardboard', blocksMovement: false, easterEggId: 'qa_devkit' },
  { id: 'diag-nw-compliance-archive', zoneId: ZONE_ID, x: -13.8, y: 0, z: -13.8, radius: 1.8, maxHp: 75, kind: 'glass',     blocksMovement: false, easterEggId: 'compliance_archive' },
  { id: 'diag-se-ops-alcove',         zoneId: ZONE_ID, x:  13.8, y: 0, z:  13.8, radius: 1.8, maxHp: 65, kind: 'metal',     blocksMovement: false, easterEggId: 'ops_breaker_panel' },
  { id: 'diag-sw-org-trophy',         zoneId: ZONE_ID, x: -13.8, y: 0, z:  13.8, radius: 1.8, maxHp: 75, kind: 'glass',     blocksMovement: false, easterEggId: 'golden_spatula_shrine' },
]);

const MAJOR_FIXTURE_KEYWORDS = [
  'exec_desk', 'north-exec-desk',
  'gpu_oven', 'east-gpu-oven', 'kitchen_gpu_oven',
  'jacket_vault', 'north-jacket-vault',
  'boardroom_table', 'south-boardroom-table',
  'wafer_chandelier', 'chandelier',
];

const SCAR_TYPES = Object.freeze({
  scorch:  0,
  crack:   1,
  skid:    2,
  coolant: 3,
  glass:   4,
  laser:   5,
  badge:   6,
  wax:     7,
});

const MAX_SCARS = 140;
const MAX_PINK_SLIPS = 48;
const MAX_DEBRIS = 96;
const MAX_SPARKS = 48;

// ---------------------------------------------------------------------------
// HELPERS: ZERO-DEPENDENCY GEOMETRY MERGER & SAFE CANVAS CREATOR
// ---------------------------------------------------------------------------

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(w, h);
  }
  return null;
}

function mergeGeometries(THREE, geometries) {
  const nonIndexed = [];
  let totalVerts = 0;

  for (let i = 0; i < geometries.length; i++) {
    const src = geometries[i];
    if (!src) continue;
    const g = src.index ? src.toNonIndexed() : src.clone();
    const pos = g.getAttribute('position');
    if (!pos) {
      g.dispose();
      continue;
    }
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!g.getAttribute('uv')) {
      const uvs = new Float32Array(pos.count * 2);
      g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }
    totalVerts += pos.count;
    nonIndexed.push(g);
    src.dispose();
  }

  const merged = new THREE.BufferGeometry();
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let vOffset = 0;
  for (let i = 0; i < nonIndexed.length; i++) {
    const g = nonIndexed[i];
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const u = g.getAttribute('uv');
    positions.set(p.array, vOffset * 3);
    normals.set(n.array, vOffset * 3);
    uvs.set(u.array, vOffset * 2);
    vOffset += p.count;
    g.dispose();
  }

  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.computeBoundingSphere();
  return merged;
}

function transformBox(THREE, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
  g.applyMatrix4(m);
  return g;
}

function transformPlaneAtlas(THREE, w, h, pos, quat, col, row, cols, rows) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.getAttribute('uv');
  const u0 = col / cols;
  const u1 = (col + 1) / cols;
  // Flip Y so row 0 is top of canvas
  const v1 = 1 - row / rows;
  const v0 = 1 - (row + 1) / rows;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    uv.setXY(i, u0 + u * (u1 - u0), v0 + v * (v1 - v0));
  }
  const m = new THREE.Matrix4().compose(pos, quat, new THREE.Vector3(1, 1, 1));
  g.applyMatrix4(m);
  return g;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function resolveMaterial(THREE, materials, keys, fallbackSpec) {
  if (materials) {
    for (let i = 0; i < keys.length; i++) {
      const m = materials[keys[i]];
      if (m) return m;
    }
  }
  return new THREE.MeshStandardMaterial(fallbackSpec);
}

// ---------------------------------------------------------------------------
// PROCEDURAL TEXTURE ATLAS GENERATORS (ZERO EXTERNAL ASSETS)
// ---------------------------------------------------------------------------

/** 4x2 Procedural Battle Scar Atlas (1024x512): scorch, crack, skid, coolant, glass, laser, badge, wax */
function createScarAtlasTexture(THREE) {
  const canvas = makeCanvas(1024, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 512);

  // Tile helper: each tile is 256x256
  const tileOrigin = (idx) => [(idx % 4) * 256, Math.floor(idx / 4) * 256];

  // --- TILE 0: PHOTOREALISTIC CHARRED OBSIDIAN SCORCH CRATER (organic carbon soot + cooling magma micro-cracks) ---
  {
    const [ox, oy] = tileOrigin(0);
    const cx = ox + 128, cy = oy + 128;

    // Multi-lobe organic carbonized blast cloud (no artificial straight spokes!)
    for (let k = 0; k < 14; k++) {
      const a = k * 2.399;
      const dist = (k === 0) ? 0 : (14 + ((k * 29) % 44));
      const rad = 52 + ((k * 17) % 46);
      const px = cx + Math.cos(a) * dist;
      const py = cy + Math.sin(a) * dist;
      const puff = ctx.createRadialGradient(px, py, 4, px, py, rad);
      puff.addColorStop(0.0, 'rgba(5, 6, 8, 0.72)');
      puff.addColorStop(0.55, 'rgba(11, 10, 12, 0.42)');
      puff.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = puff;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Deep charred core pit
    const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, 62);
    core.addColorStop(0.0, 'rgba(4, 4, 6, 0.96)');
    core.addColorStop(0.55, 'rgba(14, 11, 10, 0.78)');
    core.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 64, 0, Math.PI * 2);
    ctx.fill();

    // Jagged branching thermal micro-fissures inside the scorched core (subtle warm molten hairline!)
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 9; i++) {
      let a = (i / 9) * Math.PI * 2 + (i % 3) * 0.21;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let s = 1; s <= 4; s++) {
        const r = s * 16 + ((i * 13 + s * 7) % 8) - 4;
        a += ((i + s) % 2 === 0 ? 1 : -1) * 0.24;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.strokeStyle = 'rgba(3, 3, 4, 0.95)';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(235, 95, 28, 0.62)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- TILE 1: CRACKED OBSIDIAN FRACTURE (spiderweb stone cracks + emerald core hint) ---
  {
    const [ox, oy] = tileOrigin(1);
    const cx = ox + 128, cy = oy + 128;
    // Soft stone dust halo
    const dust = ctx.createRadialGradient(cx, cy, 5, cx, cy, 114);
    dust.addColorStop(0, 'rgba(10, 14, 16, 0.72)');
    dust.addColorStop(0.55, 'rgba(25, 32, 36, 0.35)');
    dust.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = dust;
    ctx.beginPath();
    ctx.arc(cx, cy, 115, 0, Math.PI * 2);
    ctx.fill();

    // Jagged radial fracture lines
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 11; i++) {
      let a = (i / 11) * Math.PI * 2 + 0.17;
      let px = 0, py = 0;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let s = 1; s <= 5; s++) {
        const r = s * 21 + ((i * 19 + s * 13) % 10) - 5;
        a += (((i + s) % 2 === 0 ? 1 : -1) * 0.12);
        px = Math.cos(a) * r;
        py = Math.sin(a) * r;
        ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(4, 6, 8, 0.95)';
      ctx.lineWidth = 4.0;
      ctx.stroke();
      // Crisp specular/emerald fracture rim
      ctx.strokeStyle = 'rgba(72, 255, 130, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    // Concentric shock ring cracks
    for (let ring = 1; ring <= 2; ring++) {
      const rr = ring * 38;
      ctx.beginPath();
      for (let k = 0; k <= 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const r = rr + Math.sin(k * 2.7 + ring) * 6;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.strokeStyle = 'rgba(12, 16, 20, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- TILE 2: CHAIR CASTER SKID ARC (twin parallel scorched caster tracks) ---
  {
    const [ox, oy] = tileOrigin(2);
    ctx.save();
    ctx.translate(ox + 128, oy + 128);
    const tracks = [-34, -12, 14, 36];
    for (let t = 0; t < tracks.length; t++) {
      const yOff = tracks[t];
      const grad = ctx.createLinearGradient(-110, yOff, 110, yOff);
      grad.addColorStop(0, 'rgba(15, 15, 18, 0)');
      grad.addColorStop(0.2, 'rgba(20, 18, 16, 0.72)');
      grad.addColorStop(0.55, 'rgba(65, 52, 36, 0.52)');
      grad.addColorStop(0.85, 'rgba(20, 18, 18, 0.68)');
      grad.addColorStop(1, 'rgba(15, 15, 18, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = t === 0 || t === 3 ? 9 : 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-108, yOff + 8);
      ctx.quadraticCurveTo(0, yOff - 14, 108, yOff + 6);
      ctx.stroke();

      // Thin metallic scrape highlight
      ctx.strokeStyle = 'rgba(190, 210, 225, 0.24)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- TILE 3: EMERALD COOLANT PUDDLE (liquid-cooled server splatter) ---
  {
    const [ox, oy] = tileOrigin(3);
    const cx = ox + 128, cy = oy + 128;
    ctx.save();
    ctx.translate(cx, cy);
    // Organic lobed puddle
    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r = 74 + Math.sin(a * 3) * 18 + Math.cos(a * 5 + 1.1) * 12;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(-10, -10, 12, 0, 0, 104);
    g.addColorStop(0.0, 'rgba(120, 255, 175, 0.88)');
    g.addColorStop(0.45, 'rgba(30, 220, 100, 0.78)');
    g.addColorStop(0.82, 'rgba(8, 130, 62, 0.62)');
    g.addColorStop(1.0, 'rgba(0, 60, 30, 0.0)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 255, 220, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Outer droplets
    for (let d = 0; d < 8; d++) {
      const a = d * 0.81 + 0.3;
      const r = 92 + (d % 3) * 10;
      ctx.fillStyle = 'rgba(60, 255, 135, 0.72)';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 5 + (d % 4) * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // --- TILE 4: SHATTERED TEMPERED GLASS CLUSTER ---
  {
    const [ox, oy] = tileOrigin(4);
    ctx.save();
    ctx.translate(ox + 128, oy + 128);
    // Faint frost dust
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 112);
    g.addColorStop(0, 'rgba(190, 230, 245, 0.25)');
    g.addColorStop(1, 'rgba(180, 220, 240, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 112, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 42; i++) {
      const a = i * 2.399;
      const r = Math.sqrt(i / 42) * 104;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      const sz = 6 + ((i * 17) % 14);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(i * 1.13);
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.72, sz * 0.45);
      ctx.lineTo(-sz * 0.58, sz * 0.65);
      ctx.closePath();
      ctx.fillStyle = i % 3 === 0 ? 'rgba(235, 250, 255, 0.85)' : 'rgba(145, 205, 225, 0.58)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // --- TILE 5: THERMAL LASER TRENCH (seared keynote laser line) ---
  {
    const [ox, oy] = tileOrigin(5);
    ctx.save();
    ctx.translate(ox + 128, oy + 128);
    const outer = ctx.createLinearGradient(0, -48, 0, 48);
    outer.addColorStop(0, 'rgba(0,0,0,0)');
    outer.addColorStop(0.28, 'rgba(16, 12, 10, 0.82)');
    outer.addColorStop(0.5, 'rgba(90, 255, 110, 0.88)');
    outer.addColorStop(0.72, 'rgba(16, 12, 10, 0.82)');
    outer.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = outer;
    ctx.fillRect(-118, -48, 236, 96);

    // Hot centerline
    const core = ctx.createLinearGradient(-118, 0, 118, 0);
    core.addColorStop(0, 'rgba(76, 255, 26, 0)');
    core.addColorStop(0.15, 'rgba(210, 255, 180, 0.95)');
    core.addColorStop(0.85, 'rgba(210, 255, 180, 0.95)');
    core.addColorStop(1, 'rgba(76, 255, 26, 0)');
    ctx.fillStyle = core;
    ctx.fillRect(-118, -5, 236, 10);
    ctx.restore();
  }

  // --- TILE 6: DROPPED REVOKED EMPLOYEE BADGE & TERMINATED STAMP ---
  {
    const [ox, oy] = tileOrigin(6);
    ctx.save();
    ctx.translate(ox + 128, oy + 128);
    // Faint scorch ring around fallen employee spot
    const bg = ctx.createRadialGradient(0, 0, 10, 0, 0, 112);
    bg.addColorStop(0, 'rgba(255, 42, 75, 0.28)');
    bg.addColorStop(0.65, 'rgba(20, 12, 16, 0.35)');
    bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, 112, 0, Math.PI * 2);
    ctx.fill();

    // Lanyard strap curve
    ctx.strokeStyle = '#28d800';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-18, -16);
    ctx.bezierCurveTo(-92, -68, -45, -108, 34, -84);
    ctx.bezierCurveTo(96, -64, 86, 12, 22, -8);
    ctx.stroke();

    // Badge card
    ctx.rotate(-0.22);
    ctx.fillStyle = '#e8edf2';
    ctx.fillRect(-38, -24, 76, 98);
    ctx.fillStyle = '#0e1318';
    ctx.fillRect(-38, -24, 76, 22);
    ctx.fillStyle = '#4cff1a';
    ctx.fillRect(-32, -16, 16, 6);
    // Avatar box
    ctx.fillStyle = '#303844';
    ctx.fillRect(-24, 6, 48, 36);
    // Red REVOKED diagonal stamp
    ctx.save();
    ctx.rotate(-0.32);
    ctx.strokeStyle = '#ff2344';
    ctx.lineWidth = 4;
    ctx.strokeRect(-42, 8, 84, 24);
    ctx.fillStyle = '#ff2344';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('REVOKED', 0, 26);
    ctx.restore();
    ctx.restore();
  }

  // --- TILE 7: HANK'S MIRROR-WAX POLISH STRIP (squeaky-clean sheen) ---
  {
    const [ox, oy] = tileOrigin(7);
    const cx = ox + 128, cy = oy + 128;
    const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 116);
    g.addColorStop(0.0, 'rgba(255, 252, 232, 0.72)');
    g.addColorStop(0.45, 'rgba(210, 240, 255, 0.42)');
    g.addColorStop(0.8, 'rgba(140, 215, 255, 0.16)');
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 116, 0, Math.PI * 2);
    ctx.fill();

    // Rotary buffer concentric buff swirls
    ctx.save();
    ctx.translate(cx, cy);
    for (let r = 24; r <= 94; r += 18) {
      ctx.strokeStyle = 'rgba(255, 255, 245, 0.42)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0.3, Math.PI * 1.65);
      ctx.stroke();
    }
    // 4-point sparkle star in center
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.moveTo(0, -24); ctx.lineTo(5, -5); ctx.lineTo(24, 0); ctx.lineTo(5, 5);
    ctx.lineTo(0, 24); ctx.lineTo(-5, 5); ctx.lineTo(-24, 0); ctx.lineTo(-5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Crisp Pink Slip / Severance Notice CanvasTexture */
function createPinkSlipTexture(THREE) {
  const canvas = makeCanvas(256, 320);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  // Subtle pale rose-tinted corporate form paper
  ctx.fillStyle = '#f8e6ea';
  ctx.fillRect(0, 0, 256, 320);
  // Header strip
  ctx.fillStyle = '#12171c';
  ctx.fillRect(0, 0, 256, 44);
  // Verdant Prism triangle emblem
  ctx.fillStyle = '#4cff1a';
  ctx.beginPath();
  ctx.moveTo(26, 10); ctx.lineTo(40, 34); ctx.lineTo(12, 34);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e4ecf0';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('VERDANT SILICON', 50, 22);
  ctx.fillStyle = '#8fa3ad';
  ctx.font = '10px monospace';
  ctx.fillText('WORKFORCE OPTIMIZATION', 50, 36);

  // Faux body lines
  ctx.fillStyle = '#2d333b';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('NOTICE OF TRANSITION', 18, 72);
  ctx.fillStyle = '#6c7480';
  for (let i = 0; i < 8; i++) {
    const w = i === 7 ? 120 : 210 - ((i * 19) % 32);
    ctx.fillRect(18, 92 + i * 18, w, 6);
  }
  // Signature line
  ctx.fillStyle = '#2d333b';
  ctx.fillRect(18, 268, 128, 2);
  ctx.font = 'italic 16px serif';
  ctx.fillText('J. Mercer', 24, 262);

  // Diagonal crimson TERMINATED stamp
  ctx.save();
  ctx.translate(136, 178);
  ctx.rotate(-0.28);
  ctx.strokeStyle = '#d91e3a';
  ctx.lineWidth = 5;
  ctx.strokeRect(-86, -24, 172, 48);
  ctx.fillStyle = 'rgba(217, 30, 58, 0.14)';
  ctx.fillRect(-86, -24, 172, 48);
  ctx.fillStyle = '#d91e3a';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TERMINATED', 0, 8);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Crisp Corrugated Cardboard HR Banker Box / VTX-9090 Shipping Box Texture */
function createBankerBoxTexture(THREE) {
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  // Corrugated kraft base
  ctx.fillStyle = '#9c7852';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle fiber stripes
  ctx.fillStyle = 'rgba(65, 45, 25, 0.12)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }
  // Packing tape strip across top
  ctx.fillStyle = 'rgba(225, 208, 176, 0.45)';
  ctx.fillRect(0, 0, 256, 36);
  // Dark lid lip
  ctx.fillStyle = '#7c5d3d';
  ctx.fillRect(0, 36, 256, 8);
  // Hand-cut carry handle slot
  ctx.fillStyle = '#221912';
  ctx.fillRect(88, 62, 80, 20);
  // White shipping label
  ctx.fillStyle = '#eef2f5';
  ctx.fillRect(36, 108, 184, 102);
  ctx.fillStyle = '#12181f';
  ctx.fillRect(36, 108, 184, 24);
  ctx.fillStyle = '#4cff1a';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('VERDANT HR // BOX', 46, 125);
  ctx.fillStyle = '#1d242b';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('PERSONAL EFFECTS', 46, 154);
  ctx.fillStyle = '#d91e3a';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('BADGE DEACTIVATED', 46, 178);
  // Barcode lines
  ctx.fillStyle = '#12181f';
  for (let b = 0; b < 24; b++) {
    ctx.fillRect(46 + b * 7, 188, (b % 3 === 0 ? 4 : 2), 14);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Glossy Obsidian-Emerald VTX-9090 Foundry Edition GPU Retail Box Texture (Kyle's QA Shrine!) */
function createVtxGpuBoxTexture(THREE) {
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  // Deep brushed obsidian packaging
  const bg = ctx.createLinearGradient(0, 0, 256, 256);
  bg.addColorStop(0, '#0e1319');
  bg.addColorStop(0.55, '#19212c');
  bg.addColorStop(1, '#090d11');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Diagonal Verdant emerald keynote stripe
  ctx.fillStyle = '#4cff1a';
  ctx.beginPath();
  ctx.moveTo(0, 178); ctx.lineTo(256, 134); ctx.lineTo(256, 152); ctx.lineTo(0, 196);
  ctx.closePath();
  ctx.fill();

  // Sharp emerald Prism triangle emblem
  ctx.strokeStyle = '#4cff1a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(42, 24); ctx.lineTo(66, 66); ctx.lineTo(18, 66);
  ctx.closePath();
  ctx.stroke();

  // Cut-out speedrunner visor eye-slits (subtle dark cutouts w/ cyan rim)
  ctx.fillStyle = '#040608';
  ctx.fillRect(62, 84, 52, 20);
  ctx.fillRect(142, 84, 52, 20);
  ctx.strokeStyle = '#00f0ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(62, 84, 52, 20);
  ctx.strokeRect(142, 84, 52, 20);

  // Retail typography
  ctx.fillStyle = '#eef6fc';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('VTX 9090', 84, 46);
  ctx.fillStyle = '#f5b841';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('FOUNDRY EDITION', 84, 64);

  // QA Yellow Sticky Note taped to corner
  ctx.save();
  ctx.translate(184, 212);
  ctx.rotate(-0.09);
  ctx.fillStyle = '#ffe359';
  ctx.fillRect(-58, -24, 116, 48);
  ctx.fillStyle = '#14181e';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('QA BUILD #4200', 0, -4);
  ctx.fillText('DO NOT SHIP', 0, 14);
  ctx.restore();

  ctx.fillStyle = '#8fa4b8';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('4x PHANTOM FRAMES', 14, 232);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Dynamic 4x3 Monitor Canvas Atlas (1024x1024): Panels 0..9 = Emp Bays, 10 = Upper Gallery, 11 = QA/Ops */
function createMonitorAtlas(THREE) {
  const canvas = makeCanvas(1024, 1024);
  if (!canvas) return { texture: null, paintPanel: () => {}, markDirty: () => {} };
  const ctx = canvas.getContext('2d');
  const cellW = 256;
  const cellH = 341;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function paintPanel(panelIdx, mode, spec, extra = {}) {
    const col = panelIdx % 4;
    const row = Math.floor(panelIdx / 4);
    const x = col * cellW;
    const y = row * cellH;

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, cellW, cellH);
    ctx.clip();

    // Base dark OLED glass
    ctx.fillStyle = '#070a0e';
    ctx.fillRect(x, y, cellW, cellH);

    if (mode === 'dead') {
      // Dark dead glass with subtle reflection band
      const gr = ctx.createLinearGradient(x, y, x + cellW, y + cellH);
      gr.addColorStop(0, '#0a0e14');
      gr.addColorStop(0.5, '#121820');
      gr.addColorStop(1, '#06080b');
      ctx.fillStyle = gr;
      ctx.fillRect(x, y, cellW, cellH);
      ctx.restore();
      tex.needsUpdate = true;
      return;
    }

    if (mode === 'wink') {
      // CRT horizontal collapse line!
      const collapse = clamp(extra.collapse ?? 0.5, 0, 1);
      const lineH = Math.max(3, (1 - collapse) * 42);
      const lineW = Math.max(18, (1 - collapse * 0.85) * cellW);
      ctx.fillStyle = '#ff3858';
      ctx.fillRect(x + (cellW - lineW) * 0.5, y + cellH * 0.5 - lineH * 0.5, lineW, lineH);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + (cellW - lineW) * 0.5, y + cellH * 0.5 - 2, lineW, 4);
      ctx.restore();
      tex.needsUpdate = true;
      return;
    }

    if (mode === 'revoked') {
      // Dramatic crimson BADGE REVOKED / SESSION TERMINATED screen!
      ctx.fillStyle = '#24050b';
      ctx.fillRect(x, y, cellW, cellH);
      // Scanline static bars
      ctx.fillStyle = 'rgba(255, 42, 75, 0.22)';
      for (let sy = 0; sy < cellH; sy += 10) {
        ctx.fillRect(x, y + sy, cellW, 3);
      }
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 6;
      ctx.strokeRect(x + 12, y + 18, cellW - 24, cellH - 36);

      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(x + 18, y + 72, cellW - 36, 46);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BADGE REVOKED', x + cellW * 0.5, y + 102);

      ctx.fillStyle = '#ff8a9e';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('SESSION TERMINATED', x + cellW * 0.5, y + 158);
      if (spec) {
        ctx.fillStyle = '#ffd0d8';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(spec.name, x + cellW * 0.5, y + 206);
        ctx.fillStyle = '#ff657c';
        ctx.font = '12px monospace';
        ctx.fillText('ACCESS: 0x0000', x + cellW * 0.5, y + 234);
      }
      ctx.fillStyle = '#ff2a4b';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('RETURN LAPTOP TO HR', x + cellW * 0.5, y + 286);
      ctx.restore();
      tex.needsUpdate = true;
      return;
    }

    if (mode === 'combat') {
      // Active Challenger Bay — WorkLink violet LIVE IN ARENA indicator!
      ctx.fillStyle = '#111024';
      ctx.fillRect(x, y, cellW, cellH);
      ctx.strokeStyle = '#7b83eb';
      ctx.lineWidth = 5;
      ctx.strokeRect(x + 10, y + 14, cellW - 20, cellH - 28);
      ctx.fillStyle = '#7b83eb';
      ctx.fillRect(x + 18, y + 36, cellW - 36, 40);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LIVE ON WORKLINK', x + cellW * 0.5, y + 62);
      if (spec) {
        ctx.fillStyle = '#eef2ff';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(spec.name, x + cellW * 0.5, y + 132);
        ctx.fillStyle = '#a4aefc';
        ctx.font = '14px sans-serif';
        ctx.fillText(spec.role, x + cellW * 0.5, y + 162);
      }
      ctx.fillStyle = '#4cff1a';
      ctx.font = 'bold 15px monospace';
      ctx.fillText('● IN PENTHOUSE ARENA', x + cellW * 0.5, y + 224);
      ctx.fillStyle = '#8b96b8';
      ctx.font = '12px monospace';
      ctx.fillText('DESK STATUS: AWAY', x + cellW * 0.5, y + 266);
      ctx.fillText('CAM FEED: STREAMING', x + cellW * 0.5, y + 292);
      ctx.restore();
      tex.needsUpdate = true;
      return;
    }

    if (mode === 'overclock') {
      // Phase 2 emergency 135kW emerald thermal alert!
      ctx.fillStyle = '#041a0d';
      ctx.fillRect(x, y, cellW, cellH);
      ctx.strokeStyle = '#4cff1a';
      ctx.lineWidth = 5;
      ctx.strokeRect(x + 10, y + 14, cellW - 20, cellH - 28);
      ctx.fillStyle = '#4cff1a';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('135kW OVERCLOCK', x + cellW * 0.5, y + 76);
      ctx.fillStyle = '#00f0a8';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('THERMAL RUNAWAY', x + cellW * 0.5, y + 112);
      // Waveform bars
      for (let b = 0; b < 10; b++) {
        const bh = 28 + Math.abs(Math.sin((extra.pulse || 0) * 5 + b * 0.9)) * 96;
        ctx.fillStyle = b % 2 === 0 ? '#4cff1a' : '#00f0a8';
        ctx.fillRect(x + 24 + b * 21, y + 260 - bh, 14, bh);
      }
      ctx.fillStyle = '#e0ffe8';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('EVACUATE PENTHOUSE', x + cellW * 0.5, y + 300);
      ctx.restore();
      tex.needsUpdate = true;
      return;
    }

    // --- ACTIVE WORKSTATION SCREEN ---
    const accent = (spec && spec.accent) || '#4cff1a';
    const isEmergency = Boolean(extra.thermalBlackout);
    ctx.fillStyle = isEmergency ? '#06140c' : '#0b1118';
    ctx.fillRect(x, y, cellW, cellH);

    // Top WorkLink / IDE bar
    ctx.fillStyle = isEmergency ? '#0d2b18' : '#161f2b';
    ctx.fillRect(x, y, cellW, 34);
    ctx.fillStyle = isEmergency ? '#4cff1a' : accent;
    ctx.fillRect(x + 10, y + 11, 12, 12);
    ctx.fillStyle = '#dce6f0';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    if (panelIdx === 10) {
      ctx.fillText('PRISM ENG FLOOR // LIVE', x + 28, y + 22);
    } else if (panelIdx === 11) {
      const label = (extra.runNumber >= 10) ? 'QA // LET ME LAY HIM OFF' : 'OPS // FLOOR INTEGRITY';
      ctx.fillText(label, x + 28, y + 22);
    } else if (spec) {
      ctx.fillText(`BAY 0${spec.index + 1} · ${spec.name}`, x + 28, y + 22);
    }

    // Customized per-role workstation graphics
    const kind = spec ? spec.screenKind : (panelIdx === 11 ? 'ops' : 'code');
    if (kind === 'ops') {
      const wreck = clamp(extra.destructionRatio ?? 0, 0, 1);
      const integrity = Math.round((1 - wreck) * 100);
      ctx.fillStyle = wreck >= 0.55 ? '#ff2a4b' : '#4cff1a';
      ctx.font = 'bold 28px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${integrity}%`, x + cellW * 0.5, y + 104);
      ctx.fillStyle = '#b4c4d0';
      ctx.font = '12px monospace';
      ctx.fillText('MARBLE FLOOR INTEGRITY', x + cellW * 0.5, y + 132);
      // Integrity bar
      ctx.fillStyle = '#1b242e';
      ctx.fillRect(x + 22, y + 150, cellW - 44, 22);
      ctx.fillStyle = wreck >= 0.55 ? '#ff2a4b' : (wreck >= 0.35 ? '#ffb545' : '#4cff1a');
      ctx.fillRect(x + 22, y + 150, (cellW - 44) * (1 - wreck), 22);

      // Run 10 QA Speedrun split panel on bottom half
      ctx.fillStyle = '#131b26';
      ctx.fillRect(x + 16, y + 194, cellW - 32, 126);
      ctx.strokeStyle = extra.runNumber >= 10 ? '#00f0ff' : '#3a4a5e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 16, y + 194, cellW - 32, 126);
      ctx.fillStyle = extra.runNumber >= 10 ? '#00f0ff' : '#ffd84d';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(extra.runNumber >= 10 ? 'TICKET #0001: ACTIVE' : 'QA BUILD #4200', x + cellW * 0.5, y + 224);
      ctx.fillStyle = '#d8e6f2';
      ctx.font = '12px monospace';
      ctx.fillText('PB SPLIT: 01:42.88', x + cellW * 0.5, y + 258);
      ctx.fillStyle = '#4cff1a';
      ctx.fillText(wreck >= 0.55 ? 'HANK DISPATCHED!' : '4x PHANTOM: WONTFIX', x + cellW * 0.5, y + 292);
    } else if (kind === 'growth' || kind === 'ml') {
      // Exponential hockey-stick / loss curve graph
      ctx.strokeStyle = '#253445';
      ctx.lineWidth = 1;
      for (let g = 0; g < 5; g++) {
        ctx.beginPath();
        ctx.moveTo(x + 20, y + 70 + g * 45);
        ctx.lineTo(x + cellW - 20, y + 70 + g * 45);
        ctx.stroke();
      }
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let p = 0; p < 12; p++) {
        const px = x + 22 + p * 19;
        const t = p / 11;
        const py = kind === 'growth'
          ? y + 265 - Math.pow(t, 3.1) * 190
          : y + 95 + (1 - Math.exp(-t * 3.5)) * 155;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = '#a4bac8';
      ctx.font = '11px monospace';
      ctx.fillText(kind === 'growth' ? 'Y-AXIS: CLASSIFIED' : 'BOSS POLICY LOSS: 0.04', x + 20, y + 305);
    } else if (kind === 'wafer' || kind === 'founder') {
      // Golden 300mm Wafer lithography circle!
      const cx = x + cellW * 0.5, cy = y + 172;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(245, 184, 65, 0.14)';
      ctx.fill();
      for (let gx = -60; gx <= 60; gx += 20) {
        for (let gy = -60; gy <= 60; gy += 20) {
          if (gx * gx + gy * gy < 66 * 66) {
            ctx.strokeStyle = 'rgba(255, 224, 120, 0.42)';
            ctx.lineWidth = 1;
            ctx.strokeRect(cx + gx - 8, cy + gy - 8, 16, 16);
          }
        }
      }
      ctx.fillStyle = accent;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(kind === 'founder' ? 'REV-0 FOUNDER PROTOCOL' : '300MM DIE YIELD: 99.4%', cx, y + 300);
    } else {
      // Code / Dashboard / Wireframe / Security panels
      for (let line = 0; line < 13; line++) {
        const ly = y + 54 + line * 19;
        const indent = ((line * 7) % 3) * 14;
        const w = 52 + ((line * 43 + panelIdx * 29) % 132);
        ctx.fillStyle = line % 4 === 0 ? accent : (line % 3 === 0 ? '#5c7c99' : '#2e4154');
        ctx.fillRect(x + 18 + indent, ly, Math.min(w, cellW - 36 - indent), 8);
      }
      // Mini status pills at bottom
      ctx.fillStyle = 'rgba(76, 255, 26, 0.18)';
      ctx.fillRect(x + 18, y + 304, 96, 20);
      ctx.fillStyle = '#4cff1a';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('WORKLINK: LIVE', x + 24, y + 318);
    }

    ctx.restore();
    tex.needsUpdate = true;
  }

  return { texture: tex, paintPanel };
}

/**
 * Dynamic 4x4 Signage, Badge & Run-Aware Corporate Poster Atlas (1024x1024)
 * Slots 0..9  = Employee Bay Nameplates/Badges (blits @81's badge canvas if available!)
 * Slots 10..13 = 4 Run-Aware Corporate Posters on diagonal columns (blits @81's poster if available!)
 * Slots 14..15 = Easter Egg Shrine Plaques (QA / Ops / Compliance / Golden Spatula)
 */
function createSignageAtlas(THREE, inworldGraphics) {
  const canvas = makeCanvas(1024, 1024);
  if (!canvas) return { texture: null, paintBadge: () => {}, paintPoster: () => {}, paintShrinePlaque: () => {} };
  const ctx = canvas.getContext('2d');
  const cell = 256;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function drawExternalOrFallback(slotIdx, externalTex, fallbackFn) {
    const col = slotIdx % 4;
    const row = Math.floor(slotIdx / 4);
    const x = col * cell;
    const y = row * cell;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, cell, cell);
    ctx.clip();
    const img = externalTex && externalTex.image;
    if (img && img.width > 0 && img.height > 0) {
      ctx.drawImage(img, x, y, cell, cell);
    } else {
      fallbackFn(ctx, x, y, cell);
    }
    ctx.restore();
    tex.needsUpdate = true;
  }

  function paintBadge(bayIdx, spec, revoked) {
    let ext = null;
    if (inworldGraphics && typeof inworldGraphics.getEmployeeBadgeTexture === 'function') {
      try {
        ext = inworldGraphics.getEmployeeBadgeTexture(spec.shortId || spec.id, revoked)
          || inworldGraphics.getEmployeeBadgeTexture(spec.id, revoked);
      } catch (_) {
        ext = null;
      }
    }
    drawExternalOrFallback(bayIdx, ext, (c, x, y, s) => {
      c.fillStyle = revoked ? '#170a0d' : '#101720';
      c.fillRect(x, y, s, s);
      c.strokeStyle = revoked ? '#ff2a4b' : spec.accent;
      c.lineWidth = 6;
      c.strokeRect(x + 8, y + 8, s - 16, s - 16);

      c.fillStyle = '#090d12';
      c.fillRect(x + 8, y + 8, s - 16, 48);
      c.fillStyle = revoked ? '#ff2a4b' : '#4cff1a';
      c.font = 'bold 18px monospace';
      c.textAlign = 'center';
      c.fillText(`BAY 0${bayIdx + 1} · $VRDT`, x + s * 0.5, y + 38);

      c.fillStyle = revoked ? '#7c656c' : '#eef4fa';
      c.font = 'bold 34px sans-serif';
      c.fillText(spec.name, x + s * 0.5, y + 118);

      c.fillStyle = revoked ? '#644f55' : '#9bb0c4';
      c.font = '18px sans-serif';
      c.fillText(spec.role, x + s * 0.5, y + 152);
      c.font = '15px monospace';
      c.fillText(`TENURE: ${spec.tenure}`, x + s * 0.5, y + 182);

      // Status banner
      c.fillStyle = revoked ? '#c91b38' : 'rgba(76, 255, 26, 0.18)';
      c.fillRect(x + 28, y + 202, s - 56, 34);
      c.fillStyle = revoked ? '#ffffff' : '#4cff1a';
      c.font = 'bold 18px monospace';
      c.fillText(revoked ? 'BADGE REVOKED' : 'ACTIVE · ON CALL', x + s * 0.5, y + 225);
    });
  }

  const POSTER_COPY = [
    { id: 'buyMore',  head: 'THE MORE YOU BUY', sub: 'THE MORE YOU SAVE', note3: 'LEGAL: CHECK MATH', note6: 'HANK: STOP BREAKING DESKS', note10: 'KYLE: PB 01:42.88' },
    { id: 'flatOrg',  head: '60 DIRECT REPORTS', sub: 'ZERO ONE-ON-ONES', note3: 'AUDIT SCHEDULED', note6: 'FACILITIES LOCKDOWN', note10: 'WONTFIX // VRDT-0001' },
    { id: 't5t',      head: 'SEND YOUR T5T', sub: 'AT SPEED OF LIGHT', note3: 'SUBPOENA FILED', note6: 'COOLANT ON MARBLE!!', note10: 'LET ME LAY HIM OFF' },
    { id: 'frames4x', head: '4x PHANTOM FRAMES', sub: 'IT JUST WORKS*', note3: 'EXHIBIT A: GRABS', note6: '480V BREAKER ARMED', note10: 'BOX-HEAD IN CALL' },
  ];

  function paintPoster(posterIdx, runNumber) {
    const slot = 10 + posterIdx;
    const copy = POSTER_COPY[posterIdx % POSTER_COPY.length];
    let ext = null;
    if (inworldGraphics && typeof inworldGraphics.getCorporatePosterTexture === 'function') {
      try {
        ext = inworldGraphics.getCorporatePosterTexture(copy.id, runNumber);
      } catch (_) {
        ext = null;
      }
    }
    drawExternalOrFallback(slot, ext, (c, x, y, s) => {
      c.fillStyle = '#0d1218';
      c.fillRect(x, y, s, s);
      c.strokeStyle = '#4cff1a';
      c.lineWidth = 4;
      c.strokeRect(x + 10, y + 10, s - 20, s - 20);

      // Prism triangle watermark
      c.strokeStyle = 'rgba(76, 255, 26, 0.22)';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(x + s * 0.5, y + 32);
      c.lineTo(x + s - 46, y + 162);
      c.lineTo(x + 46, y + 162);
      c.closePath();
      c.stroke();

      c.fillStyle = '#eef5fa';
      c.font = 'bold 21px sans-serif';
      c.textAlign = 'center';
      c.fillText(copy.head, x + s * 0.5, y + 104);
      c.fillStyle = '#4cff1a';
      c.font = 'bold 17px monospace';
      c.fillText(copy.sub, x + s * 0.5, y + 138);
      c.fillStyle = '#6f8294';
      c.font = '11px monospace';
      c.fillText(`VERDANT SILICON · Q${Math.max(1, runNumber)}`, x + s * 0.5, y + 226);

      // Run-reactive yellow sticky note slapped onto the poster!
      if (runNumber >= 3) {
        const note = runNumber >= 10 ? copy.note10 : (runNumber >= 6 ? copy.note6 : copy.note3);
        c.save();
        c.translate(x + s * 0.56, y + 184);
        c.rotate(-0.08);
        c.fillStyle = runNumber >= 10 ? '#00e6ff' : '#ffe359';
        c.fillRect(-94, -22, 188, 44);
        c.fillStyle = '#14181e';
        c.font = 'bold 13px monospace';
        c.fillText(note, 0, 5);
        c.restore();
      }
    });
  }

  function paintShrinePlaque(which, runNumber, destructionRatio) {
    // Slot 14 = QA & Compliance (split top/bottom), Slot 15 = Hank Ops & Golden Spatula
    const slot = which === 'north' ? 14 : 15;
    drawExternalOrFallback(slot, null, (c, x, y, s) => {
      c.fillStyle = '#10151c';
      c.fillRect(x, y, s, s);
      if (which === 'north') {
        // Top half: Kyle QA
        c.fillStyle = runNumber >= 10 ? '#002c36' : '#181c22';
        c.fillRect(x + 8, y + 8, s - 16, 114);
        c.strokeStyle = runNumber >= 10 ? '#00f0ff' : '#ffd84d';
        c.lineWidth = 3;
        c.strokeRect(x + 8, y + 8, s - 16, 114);
        c.fillStyle = '#ffd84d';
        c.font = 'bold 16px monospace';
        c.textAlign = 'center';
        c.fillText('QA DEV-KIT // #4200', x + s * 0.5, y + 44);
        c.fillStyle = '#eef5fa';
        c.font = 'bold 14px sans-serif';
        c.fillText(runNumber >= 10 ? 'LET ME LAY HIM OFF' : 'DO NOT SHIP — KYLE', x + s * 0.5, y + 82);
        // Bottom half: Vera Compliance
        c.fillStyle = '#240b10';
        c.fillRect(x + 8, y + 134, s - 16, 114);
        c.strokeStyle = '#ff2a4b';
        c.strokeRect(x + 8, y + 134, s - 16, 114);
        c.fillStyle = '#ff4f6a';
        c.font = 'bold 16px monospace';
        c.fillText('COMPLIANCE ARCHIVE', x + s * 0.5, y + 174);
        c.fillStyle = '#ffe0e5';
        c.font = '13px monospace';
        c.fillText('EXHIBIT A: OFFBOARDING', x + s * 0.5, y + 210);
      } else {
        // Top half: Hank Building Ops
        const alert = destructionRatio >= 0.45 || runNumber >= 6;
        c.fillStyle = alert ? '#2b1006' : '#161b20';
        c.fillRect(x + 8, y + 8, s - 16, 114);
        c.strokeStyle = alert ? '#ff4a2a' : '#ffbf2e';
        c.lineWidth = 3;
        c.strokeRect(x + 8, y + 8, s - 16, 114);
        c.fillStyle = '#ffbf2e';
        c.font = 'bold 16px monospace';
        c.textAlign = 'center';
        c.fillText("HANK'S FLOOR CARE", x + s * 0.5, y + 44);
        c.fillStyle = alert ? '#ff5c42' : '#dce6ee';
        c.font = 'bold 13px monospace';
        c.fillText(alert ? '480V BREAKER ARMED!' : 'NO SCORCHING MARBLE', x + s * 0.5, y + 82);
        // Bottom half: KeyPulse '20 Golden Spatula
        c.fillStyle = '#1d170b';
        c.fillRect(x + 8, y + 134, s - 16, 114);
        c.strokeStyle = '#f5b841';
        c.strokeRect(x + 8, y + 134, s - 16, 114);
        c.fillStyle = '#f5b841';
        c.font = 'bold 15px serif';
        c.fillText("KEYPULSE '20 SPATULA", x + s * 0.5, y + 174);
        c.fillStyle = '#f3e2bc';
        c.font = '12px monospace';
        c.fillText("SUNNY'S BOOTH #4 · 1993", x + s * 0.5, y + 210);
      }
    });
  }

  return { texture: tex, paintBadge, paintPoster, paintShrinePlaque };
}

// ---------------------------------------------------------------------------
// CUSTOM GLSL INSTANCED SCAR SHADER (1 DRAW CALL FOR 140 MULTI-TYPE SCARS!)
// ---------------------------------------------------------------------------

function createScarMaterial(THREE, atlasTex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: atlasTex },
      uTime: { value: 0 },
      uPhase2: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aAtlasIdx;
      attribute float aAlpha;
      attribute float aGlow;
      attribute float aWax;
      varying vec2 vUv;
      varying vec2 vLocalUv;
      varying float vAtlasIdx;
      varying float vAlpha;
      varying float vGlow;
      varying float vWax;

      void main() {
        vAtlasIdx = aAtlasIdx;
        vAlpha = aAlpha;
        vGlow = aGlow;
        vWax = aWax;
        vLocalUv = uv;

        float col = mod(floor(aAtlasIdx + 0.5), 4.0);
        float row = floor((aAtlasIdx + 0.5) / 4.0);
        // Flip row so row 0 maps to top half of canvas
        float vMin = 1.0 - (row + 1.0) * 0.5;
        vUv = vec2((col + uv.x) * 0.25, vMin + uv.y * 0.5);

        vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform float uTime;
      uniform float uPhase2;
      varying vec2 vUv;
      varying vec2 vLocalUv;
      varying float vAtlasIdx;
      varying float vAlpha;
      varying float vGlow;
      varying float vWax;

      void main() {
        if (vAlpha <= 0.01) discard;
        vec4 tex = texture2D(uAtlas, vUv);
        // Soft edge vignette so zero hard quad seams ever appear on marble
        float edgeDist = length((vLocalUv - 0.5) * 2.0);
        float edgeMask = 1.0 - smoothstep(0.78, 1.0, edgeDist);
        float a = tex.a * vAlpha * edgeMask;
        if (a <= 0.02) discard;

        vec3 col = tex.rgb;
        float idx = floor(vAtlasIdx + 0.5);

        // Tile 0 (scorch): restrained molten hairline ember inside deep dark carbon soot (never cartoony orange!)
        if (idx < 0.5) {
          float emberMask = clamp((tex.r - tex.b) * 2.6, 0.0, 1.0);
          float heat = vGlow * (0.72 + 0.28 * sin(uTime * 4.2));
          col += vec3(1.05, 0.34, 0.05) * emberMask * heat * 0.85;
        }
        // Tile 1 (crack): emerald sub-floor server core pulses through cracks in Phase 2!
        else if (idx < 1.5) {
          float p2Glow = (0.14 + uPhase2 * 1.15) * (0.72 + 0.28 * sin(uTime * 3.8 + vUv.x * 16.0));
          float greenMask = clamp((tex.g - tex.r) * 3.2, 0.0, 1.0);
          col += vec3(0.22, 1.45, 0.58) * greenMask * p2Glow;
        }
        // Tile 3 (coolant) & Tile 5 (laser): luminous pulsing emerald
        else if (abs(idx - 3.0) < 0.5 || abs(idx - 5.0) < 0.5) {
          float pulse = 0.8 + 0.25 * sin(uTime * 5.0 + vUv.y * 10.0);
          col *= (1.05 + (0.28 + vGlow * 0.55) * pulse);
        }
        // Tile 4 (broken glass): splinters on dark marble, not a white plate
        else if (abs(idx - 4.0) < 0.5) {
          col *= 0.32;
          a *= 0.6;
        }
        // Tile 7 (Hank mirror-wax): crisp specular shimmer!
        else if (idx > 6.5) {
          float shimmer = 0.85 + 0.35 * sin(uTime * 6.0 + (vUv.x + vUv.y) * 24.0);
          col = mix(col, vec3(1.2, 1.25, 1.35), 0.35 * vWax) * shimmer;
        }

        gl_FragColor = vec4(col, clamp(a, 0.0, 0.94));
      }
    `,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  });
}

// ---------------------------------------------------------------------------
// MAIN ZONE FACTORY
// ---------------------------------------------------------------------------

export function createZone(ctx = {}) {
  const THREE = ctx.THREE;
  if (!THREE) {
    throw new Error('[zone-07-destruction-state] ctx.THREE is required');
  }

  const materials = ctx.materials || {};
  const inworldGraphics = ctx.inworldGraphics || null;
  const emit = typeof ctx.emit === 'function' ? ctx.emit : (() => {});
  const bus = ctx.bus || ctx.eventBus || null;

  const group = new THREE.Group();
  group.name = ZONE_ID;

  // Scratch objects (ZERO per-frame GC!)
  const _m4 = new THREE.Matrix4();
  const _v3 = new THREE.Vector3();
  const _v3b = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const _e = new THREE.Euler(0, 0, 0, 'YXZ');
  const _c = new THREE.Color();
  const _up = new THREE.Vector3(0, 1, 0);

  // Owned disposable resources
  const ownedGeos = [];
  const ownedMats = [];
  const ownedTexs = [];
  const unsubscribers = [];

  // Resolve shared materials with graceful PBR fallbacks
  const matObsidian = resolveMaterial(THREE, materials, ['anodizedObsidian', 'obsidianMarble', 'matteCharcoal'], {
    color: 0x10141a, roughness: 0.28, metalness: 0.35,
  });
  const matTitanium = resolveMaterial(THREE, materials, ['brushedTitanium', 'darkTitanium', 'chromeSteel', 'chrome'], {
    color: 0x3b4452, roughness: 0.32, metalness: 0.85,
  });
  const matGlass = resolveMaterial(THREE, materials, ['architecturalGlass', 'vaultGlass', 'frostedGlass'], {
    color: 0x1a2a36, roughness: 0.08, metalness: 0.18, transparent: true, opacity: 0.28,
  });

  // -------------------------------------------------------------------------
  // 1. STATIC DIAGONAL ARCHITECTURE + 10 HERO WORKSTATIONS (MERGED: 3 DCs)
  // -------------------------------------------------------------------------
  const obsidianGeos = [];
  const metalGeos = [];
  const glassGeos = [];
  const monitorGeos = [];
  const signageGeos = [];

  const bayLightsData = []; // { matrix, baseColor, kind, bayIndex, quadrantIndex, angle }
  const chairsData = [];    // { basePos, baseYaw, curOffset, curYawOffset, bayIndex, isUpper }
  const bankerBoxData = []; // { targetPos, yaw, bayIndex, kind, dropT, visible, pos, vel, rot, rotVel, active, shrineIdx }
  const qaGpuBoxData = [];  // Kyle's glossy obsidian-emerald VTX-9090 Foundry Edition retail boxes (DC #14!)
  const easterPropData = []; // { basePos, pos, vel, rot, rotVel, scale, color, shrineIdx, kind, visible, smashed }

  const QUADRANT_CENTERS = [
    { name: 'NE', angleDeg: -45, qIdx: 0 },
    { name: 'SE', angleDeg:  45, qIdx: 1 },
    { name: 'SW', angleDeg: 135, qIdx: 2 },
    { name: 'NW', angleDeg: -135, qIdx: 3 },
  ];

  // Build 4 diagonal two-tier mezzanine alcoves (R=20.0..23.5m, strictly clear of N/E/W/S!)
  for (let qi = 0; qi < QUADRANT_CENTERS.length; qi++) {
    const qc = QUADRANT_CENTERS[qi];
    const rad = (qc.angleDeg * Math.PI) / 180;
    const cx = Math.cos(rad) * 21.8;
    const cz = Math.sin(rad) * 21.8;
    const facingYaw = Math.atan2(-cx, -cz);
    const qRot = new THREE.Quaternion().setFromAxisAngle(_up, facingYaw);

    const addLocal = (arr, w, h, d, lx, ly, lz, rx = 0, ry = 0, rz = 0) => {
      const g = new THREE.BoxGeometry(w, h, d);
      const localPos = new THREE.Vector3(lx, ly, lz).applyQuaternion(qRot);
      const localQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
      localQ.premultiply(qRot);
      g.applyMatrix4(new THREE.Matrix4().compose(
        new THREE.Vector3(cx + localPos.x, ly, cz + localPos.z),
        localQ,
        new THREE.Vector3(1, 1, 1)
      ));
      arr.push(g);
    };

    // Lower obsidian dais terrace (Y=0..0.24m) + stepped luxury front marble lip (generous framing for all bays!)
    addLocal(obsidianGeos, 12.6, 0.24, 3.2, 0, 0.12, 0.0);
    addLocal(obsidianGeos, 12.8, 0.10, 0.35, 0, 0.05, 1.72);
    // Upper cantilevered mezzanine gallery deck (Y=4.45..4.75m) + acoustic ceiling baffle fins
    addLocal(obsidianGeos, 12.6, 0.30, 2.85, 0, 4.60, -0.35);
    addLocal(obsidianGeos, 12.4, 0.10, 0.18, 0, 4.38, 0.45);
    addLocal(obsidianGeos, 12.4, 0.10, 0.18, 0, 4.38, -0.25);
    // Overhead architectural soffit beam above upper gallery (Y=7.55m)
    addLocal(obsidianGeos, 12.6, 0.22, 2.45, 0, 7.55, -0.45);
    // Flanking brushed-titanium diagonal structural columns
    addLocal(metalGeos, 0.30, 7.6, 0.36, -5.95, 3.8, -0.75);
    addLocal(metalGeos, 0.30, 7.6, 0.36,  5.95, 3.8, -0.75);
    // Silicon-Gothic equilateral triangular V-truss brackets bracing upper deck & soffit!
    addLocal(metalGeos, 0.11, 1.85, 0.12, -5.30, 3.65, -0.15, 0, 0, -0.62);
    addLocal(metalGeos, 0.11, 1.85, 0.12,  5.30, 3.65, -0.15, 0, 0,  0.62);
    addLocal(metalGeos, 0.10, 1.65, 0.11, -5.40, 6.75, -0.20, 0, 0, -0.58);
    addLocal(metalGeos, 0.10, 1.65, 0.11,  5.40, 6.75, -0.20, 0, 0,  0.58);
    // Upper mezzanine titanium fascia trim & handrail
    addLocal(metalGeos, 12.6, 0.10, 0.12, 0, 5.75, 1.02);
    // Smoked glass balustrade along upper gallery
    addLocal(glassGeos, 12.2, 1.02, 0.06, 0, 5.24, 1.02);
    // Biophilic vertical green-wall planter troughs on right structural column (luxury Silicon Valley detail!)
    addLocal(obsidianGeos, 0.62, 0.46, 0.46, 5.52, 0.47, 0.38);
    for (let f = 0; f < 2; f++) {
      const fp = new THREE.Vector3(5.52, 1.25 + f * 0.95, 0.42).applyQuaternion(qRot).add(new THREE.Vector3(cx, 0, cz));
      fp.y = 1.25 + f * 0.95;
      easterPropData.push({
        basePos: fp.clone(), pos: fp.clone(), vel: new THREE.Vector3(),
        rot: new THREE.Euler(0, facingYaw + f * 0.25, 0), rotVel: new THREE.Vector3(),
        scale: new THREE.Vector3(0.46, 0.88, 0.24),
        color: new THREE.Color(f === 0 ? 0x1d6b34 : 0x2a8c44),
        shrineIdx: -1, kind: 'foliage', visible: true, smashed: false,
      });
    }

    // Run-aware corporate poster mounted cleanly on outer left structural column (ZERO overlap with Bay 0/7!)
    const posterPos = new THREE.Vector3(-5.95, 2.65, -0.30).applyQuaternion(qRot).add(new THREE.Vector3(cx, 0, cz));
    posterPos.y = 2.65;
    const posterQ = new THREE.Quaternion().setFromAxisAngle(_up, 0.28).premultiply(qRot);
    signageGeos.push(transformPlaneAtlas(THREE, 1.12, 1.40, posterPos, posterQ, (10 + qi) % 4, Math.floor((10 + qi) / 4), 4, 4));
    // Poster frame backing
    addLocal(metalGeos, 1.20, 1.48, 0.08, -5.98, 2.65, -0.35, 0, 0.28, 0);

    // 2 upper mezzanine distant workstation desks + monitors + chairs per quadrant
    for (let u = 0; u < 2; u++) {
      const ux = (u === 0 ? -2.4 : 2.4);
      addLocal(obsidianGeos, 2.1, 0.08, 0.85, ux, 5.45, -0.15);
      addLocal(metalGeos, 0.12, 0.72, 0.65, ux - 0.85, 5.08, -0.15);
      addLocal(metalGeos, 0.12, 0.72, 0.65, ux + 0.85, 5.08, -0.15);
      // Upper monitor plane (atlas panel 10)
      const umPos = new THREE.Vector3(ux, 5.95, -0.35).applyQuaternion(qRot).add(new THREE.Vector3(cx, 0, cz));
      umPos.y = 5.95;
      monitorGeos.push(transformPlaneAtlas(THREE, 1.35, 0.68, umPos, qRot, 10 % 4, Math.floor(10 / 4), 4, 3));
      addLocal(obsidianGeos, 1.42, 0.74, 0.06, ux, 5.95, -0.40);

      // Upper chair instance
      const ucPos = new THREE.Vector3(ux, 4.75, 0.45).applyQuaternion(qRot).add(new THREE.Vector3(cx, 0, cz));
      ucPos.y = 4.75;
      chairsData.push({
        basePos: ucPos,
        baseYaw: facingYaw + Math.PI,
        curOffset: 0,
        curYawOffset: 0,
        bayIndex: (qi * 2 + u) % 10,
        isUpper: true,
      });

      // Upper overhead light bar (instance in bayLightsInst!)
      const ulPos = new THREE.Vector3(ux, 7.36, -0.1).applyQuaternion(qRot).add(new THREE.Vector3(cx, 0, cz));
      ulPos.y = 7.36;
      const ulMat = new THREE.Matrix4().compose(ulPos, qRot, new THREE.Vector3(2.6, 0.07, 0.14));
      bayLightsData.push({
        matrix: ulMat,
        baseColor: new THREE.Color(1.45, 1.02, 0.64), // warm tungsten architectural upper strip
        kind: 'upper',
        bayIndex: Math.min(9, Math.floor((qi * 2 + u) * 1.25)),
        quadrantIndex: qi,
        angle: rad,
      });
    }

    // Lower terrace front architectural emerald edge strip
    const stripPos = new THREE.Vector3(0, 0.25, 1.52).applyQuaternion(qRot).add(new THREE.Vector3(cx, 0, cz));
    stripPos.y = 0.25;
    bayLightsData.push({
      matrix: new THREE.Matrix4().compose(stripPos, qRot, new THREE.Vector3(10.2, 0.04, 0.06)),
      baseColor: new THREE.Color(0.35, 1.45, 0.42),
      kind: 'terrace',
      bayIndex: -1,
      quadrantIndex: qi,
      angle: rad,
    });
  }

  // Build the 10 Hero Named Employee Workstations (Lower Diagonal Terraces!)
  const bays = [];
  for (let i = 0; i < EMPLOYEE_BAYS_SPEC.length; i++) {
    const spec = EMPLOYEE_BAYS_SPEC[i];
    const rad = (spec.angleDeg * Math.PI) / 180;
    const R = 21.85;
    const bx = Math.cos(rad) * R;
    const bz = Math.sin(rad) * R;
    const yaw = Math.atan2(-bx, -bz); // faces inward toward (0,0,0)!
    const qRot = new THREE.Quaternion().setFromAxisAngle(_up, yaw);
    const baseY = 0.24;

    const toWorld = (lx, ly, lz) => {
      const v = new THREE.Vector3(lx, ly, lz).applyQuaternion(qRot);
      v.x += bx;
      v.y = baseY + ly;
      v.z += bz;
      return v;
    };

    const addPart = (arr, w, h, d, lx, ly, lz, rx = 0, ry = 0, rz = 0) => {
      const g = new THREE.BoxGeometry(w, h, d);
      const qL = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
      qL.premultiply(qRot);
      g.applyMatrix4(new THREE.Matrix4().compose(toWorld(lx, ly, lz), qL, new THREE.Vector3(1, 1, 1)));
      arr.push(g);
    };

    // Chamfered executive engineering desk + privacy side fin + mini VGX dev-tower + keyboard tray
    addPart(obsidianGeos, 2.35, 0.08, 1.05, 0, 0.76, -0.05);
    addPart(obsidianGeos, 2.35, 0.52, 0.06, 0, 0.50, 0.45); // front modesty panel
    addPart(obsidianGeos, 0.26, 0.48, 0.48, 0.88, 0.24, -0.10); // under-desk mini VGX dev tower
    addPart(obsidianGeos, 0.52, 0.03, 0.18, -0.08, 0.82, 0.18); // mechanical keyboard silhouette
    addPart(metalGeos, 0.09, 0.74, 0.90, -1.08, 0.37, -0.05);
    addPart(metalGeos, 0.09, 0.74, 0.90,  1.08, 0.37, -0.05);
    // Frosted acoustic glass divider between adjacent bays
    addPart(glassGeos, 0.05, 1.65, 1.35, 1.32, 0.92, -0.15);

    // Overhead linear light canopy frame above each bay (Y = 3.25m)
    addPart(obsidianGeos, 2.25, 0.12, 0.48, 0, 3.05, 0.0);
    addPart(metalGeos, 0.05, 1.15, 0.05, -0.95, 3.68, -0.1);
    addPart(metalGeos, 0.05, 1.15, 0.05,  0.95, 3.68, -0.1);

    // Dual angled ultrawide OLED monitors (facing inward so combat cam & @85 crane-up see them live!)
    const col = i % 4;
    const row = Math.floor(i / 4);
    const monOffsets = [
      { lx: -0.52, ry:  0.16 },
      { lx:  0.52, ry: -0.16 },
    ];
    for (let m = 0; m < 2; m++) {
      const mo = monOffsets[m];
      const qMon = new THREE.Quaternion().setFromAxisAngle(_up, mo.ry);
      qMon.premultiply(qRot);
      // Monitor stand + slim obsidian housing
      addPart(metalGeos, 0.08, 0.32, 0.08, mo.lx, 0.94, -0.25);
      addPart(obsidianGeos, 0.98, 0.58, 0.05, mo.lx, 1.24, -0.24, 0, mo.ry, 0);
      // Crisp glowing screen face (slightly proud of bezel so zero z-fighting)
      const screenPos = toWorld(mo.lx, 1.24, -0.205);
      monitorGeos.push(transformPlaneAtlas(THREE, 0.92, 0.52, screenPos, qMon, col, row, 4, 3));
    }

    // Glowing Employee Bay Nameplate / Badge Plaque cleanly suspended by twin titanium cables from canopy!
    const badgePos = toWorld(0, 2.52, 0.24);
    signageGeos.push(transformPlaneAtlas(THREE, 0.72, 0.72, badgePos, qRot, i % 4, Math.floor(i / 4), 4, 4));
    addPart(metalGeos, 0.78, 0.78, 0.05, 0, 2.52, 0.20);
    addPart(metalGeos, 0.025, 0.24, 0.025, -0.28, 2.98, 0.20); // left suspension cable to canopy
    addPart(metalGeos, 0.025, 0.24, 0.025,  0.28, 2.98, 0.20); // right suspension cable to canopy

    // Overhead light strip instance (Bay canopy)
    const canopyLightIdx = bayLightsData.length;
    bayLightsData.push({
      matrix: new THREE.Matrix4().compose(toWorld(0, 2.97, 0.02), qRot, new THREE.Vector3(2.05, 0.05, 0.26)),
      baseColor: new THREE.Color(1.55, 1.15, 0.75), // warm executive tungsten
      kind: 'bay_canopy',
      bayIndex: i,
      quadrantIndex: Math.floor(i / 3),
      angle: rad,
    });

    // Under-desk emerald LED bar instance
    const deskLedIdx = bayLightsData.length;
    const accentCol = new THREE.Color(spec.accent).multiplyScalar(1.35);
    bayLightsData.push({
      matrix: new THREE.Matrix4().compose(toWorld(0, 0.71, 0.48), qRot, new THREE.Vector3(2.15, 0.04, 0.05)),
      baseColor: accentCol,
      kind: 'bay_desk',
      bayIndex: i,
      quadrantIndex: Math.floor(i / 3),
      angle: rad,
    });

    // Recessed floor-wash bounce bar along front of bay dais (flickers dead during 0.9s breaker cascade!)
    const floorWashIdx = bayLightsData.length;
    bayLightsData.push({
      matrix: new THREE.Matrix4().compose(toWorld(0, -0.18, 1.25), qRot, new THREE.Vector3(2.1, 0.03, 0.14)),
      baseColor: new THREE.Color(1.25, 0.88, 0.52),
      kind: 'bay_floor_wash',
      bayIndex: i,
      quadrantIndex: Math.floor(i / 3),
      angle: rad,
    });

    // Bay status beacon pip above nameplate
    const beaconIdx = bayLightsData.length;
    bayLightsData.push({
      matrix: new THREE.Matrix4().compose(toWorld(0.44, 2.86, 0.25), qRot, new THREE.Vector3(0.11, 0.11, 0.06)),
      baseColor: new THREE.Color(0.35, 1.8, 0.45),
      kind: 'bay_beacon',
      bayIndex: i,
      quadrantIndex: Math.floor(i / 3),
      angle: rad,
    });

    // Ergonomic rolling office chair behind/beside desk
    const chairIdx = chairsData.length;
    chairsData.push({
      basePos: toWorld(0, 0.0, 0.92),
      baseYaw: yaw + Math.PI + (i % 2 === 0 ? 0.12 : -0.14),
      curOffset: 0,
      curYawOffset: 0,
      bayIndex: i,
      isUpper: false,
    });

    // HR Personal Effects Banker Box (initially hidden -> drops onto desk at t=0.6s of office-dim!)
    const boxIdx = bankerBoxData.length;
    bankerBoxData.push({
      targetPos: toWorld(0.55, 1.02, 0.12),
      yaw: yaw + ((i % 3) - 1) * 0.18,
      bayIndex: i,
      kind: 'hr_box',
      dropT: 0,
      visible: false,
      pos: toWorld(0.55, 2.2, 0.12),
      vel: new THREE.Vector3(),
      rot: new THREE.Euler(0, yaw, 0),
      rotVel: new THREE.Vector3(),
      active: false,
      shrineIdx: -1,
    });

    // Small desk mug / succulent detail in easterPropsInst
    easterPropData.push({
      basePos: toWorld(-0.88, 0.87, 0.18),
      pos: toWorld(-0.88, 0.87, 0.18),
      vel: new THREE.Vector3(),
      rot: new THREE.Euler(0, yaw, 0),
      rotVel: new THREE.Vector3(),
      scale: new THREE.Vector3(0.11, 0.14, 0.11),
      color: new THREE.Color(i % 2 === 0 ? 0x3ba85c : 0xe8edf2),
      shrineIdx: -1,
      kind: 'mug',
      visible: true,
      smashed: false,
    });

    // Camera anchor for @85 post-finisher crane-up!
    const focusCamPos = [bx * 0.72, 2.35, bz * 0.72];
    const focusLookAt = [bx, 1.48, bz];

    bays.push({
      spec,
      index: i,
      pos: [bx, baseY, bz],
      yaw,
      focusCamPos,
      focusLookAt,
      canopyLightIdx,
      deskLedIdx,
      floorWashIdx,
      beaconIdx,
      chairIdx,
      boxIdx,
      state: 'active', // 'active' | 'dimming' | 'dark'
      inCombat: false,
      dimTimer: 0,
      dimDuration: 0.9,
      screenPhase: 'active',
      papersSpawned: false,
      badgeRevokedPainted: false,
    });
  }

  // -------------------------------------------------------------------------
  // 2. THE 4 CANONICAL DIAGONAL EASTER-EGG SHRINES AT (+/-13.8, 0, +/-13.8)
  // -------------------------------------------------------------------------
  const shrines = [];
  for (let si = 0; si < ZONE_PROPS.length; si++) {
    const p = ZONE_PROPS[si];
    const yaw = Math.atan2(-p.x, -p.z);
    const qRot = new THREE.Quaternion().setFromAxisAngle(_up, yaw);

    const toShrine = (lx, ly, lz) => {
      const v = new THREE.Vector3(lx, ly, lz).applyQuaternion(qRot);
      v.x += p.x;
      v.y = ly;
      v.z += p.z;
      return v;
    };

    // Base plinth for each shrine (merged static obsidian + trim)
    const plinthG = new THREE.BoxGeometry(2.1, 0.22, 1.4);
    plinthG.applyMatrix4(new THREE.Matrix4().compose(toShrine(0, 0.11, 0), qRot, new THREE.Vector3(1, 1, 1)));
    obsidianGeos.push(plinthG);

    // Shrine accent LED strip (in bayLightsInst)
    const shrineLightIdx = bayLightsData.length;
    const shrineBaseColors = [0x00e6ff, 0xff2a4b, 0xffbf2e, 0xf5b841];
    bayLightsData.push({
      matrix: new THREE.Matrix4().compose(toShrine(0, 0.24, 0.68), qRot, new THREE.Vector3(1.9, 0.04, 0.06)),
      baseColor: new THREE.Color(shrineBaseColors[si]).multiplyScalar(1.3),
      kind: 'shrine',
      bayIndex: -1,
      quadrantIndex: si,
      angle: Math.atan2(p.z, p.x),
    });

    // Angled museum plaque quaternion (tilted cleanly on front face of plinth — ZERO prop overlap!)
    const plaqueQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.38, 0, 0, 'YXZ')).premultiply(qRot);

    // Dedicated shrine props (destructible, fly apart with ballistic physics when smashed!)
    if (p.id === 'diag-ne-qa-boxes') {
      // KYLE FROM QA (Secret C): Glossy VTX-9090 Foundry Edition GPU Box Pyramid + Eye-Slit Helmet + Dual RGB Keyboards!
      const boxOffsets = [
        [-0.54, 0.46, -0.15, 0.08],
        [ 0.02, 0.46, -0.18, -0.05],
        [ 0.58, 0.46, -0.12, 0.12],
        [-0.26, 0.92, -0.16, -0.10],
        [ 0.30, 0.92, -0.14, 0.07],
        [ 0.02, 1.38, -0.15, 0.18], // Top box = Kyle's iconic VTX-9090 Box-Head helmet!
      ];
      for (let b = 0; b < boxOffsets.length; b++) {
        const [lx, ly, lz, ry] = boxOffsets[b];
        const bp = toShrine(lx, ly, lz);
        qaGpuBoxData.push({
          targetPos: bp.clone(),
          pos: bp.clone(),
          yaw: yaw + ry,
          visible: true,
          vel: new THREE.Vector3(),
          rot: new THREE.Euler(0, yaw + ry, 0),
          rotVel: new THREE.Vector3(),
          active: false,
          shrineIdx: si,
        });
      }
      // Dual RGB Mechanical Keyboards in front of box pyramid!
      for (let k = 0; k < 2; k++) {
        const kp = toShrine(k === 0 ? -0.38 : 0.38, 0.29, 0.38);
        easterPropData.push({
          basePos: kp.clone(), pos: kp.clone(), vel: new THREE.Vector3(),
          rot: new THREE.Euler(0.12, yaw + (k === 0 ? 0.15 : -0.15), 0), rotVel: new THREE.Vector3(),
          scale: new THREE.Vector3(0.46, 0.06, 0.19),
          color: new THREE.Color(k === 0 ? 0x00f0ff : 0xff42d8),
          shrineIdx: si, kind: 'rgb_keyboard', visible: true, smashed: false,
        });
      }
      // QA Build #4200 speedrun monitor stand (panel 11) + metal bracket
      const standG = new THREE.BoxGeometry(0.10, 0.62, 0.10);
      standG.applyMatrix4(new THREE.Matrix4().compose(toShrine(0.75, 0.48, 0.18), qRot, new THREE.Vector3(1, 1, 1)));
      metalGeos.push(standG);
      const qmPos = toShrine(0.75, 0.78, 0.22);
      monitorGeos.push(transformPlaneAtlas(THREE, 0.56, 0.42, qmPos, qRot, 11 % 4, Math.floor(11 / 4), 4, 3));
      // Angled front museum lectern plaque — top half of slot 14 (QA DEV-KIT // #4200)!
      signageGeos.push(transformPlaneAtlas(THREE, 0.82, 0.34, toShrine(0, 0.16, 0.76), plaqueQ, 2, 6, 4, 8));
    } else if (p.id === 'diag-nw-compliance-archive') {
      // QUINN COMPLIANCE AUDITOR (Secret A): Red-tape binder stacks + red stanchions + stretched caution tape!
      for (let st = 0; st < 4; st++) {
        const sp = toShrine(-0.58 + st * 0.38, 0.44 + (st % 2) * 0.24, -0.05);
        easterPropData.push({
          basePos: sp.clone(), pos: sp.clone(), vel: new THREE.Vector3(),
          rot: new THREE.Euler(0, yaw + (st - 1.5) * 0.15, 0), rotVel: new THREE.Vector3(),
          scale: new THREE.Vector3(0.28, 0.42 + (st % 2) * 0.32, 0.34),
          color: new THREE.Color(st % 2 === 0 ? 0xd92341 : 0xf2c94c),
          shrineIdx: si, kind: 'binder', visible: true, smashed: false,
        });
      }
      // Flanking red-tape stanchions + stretched red-tape ribbon spanning across front
      for (let side = -1; side <= 1; side += 2) {
        const postP = toShrine(side * 0.92, 0.62, 0.42);
        easterPropData.push({
          basePos: postP.clone(), pos: postP.clone(), vel: new THREE.Vector3(),
          rot: new THREE.Euler(0, yaw, 0), rotVel: new THREE.Vector3(),
          scale: new THREE.Vector3(0.11, 0.95, 0.11),
          color: new THREE.Color(0xc81e38),
          shrineIdx: si, kind: 'stanchion', visible: true, smashed: false,
        });
      }
      const tapeP = toShrine(0, 0.92, 0.42);
      easterPropData.push({
        basePos: tapeP.clone(), pos: tapeP.clone(), vel: new THREE.Vector3(),
        rot: new THREE.Euler(0, yaw, 0), rotVel: new THREE.Vector3(),
        scale: new THREE.Vector3(1.76, 0.08, 0.03),
        color: new THREE.Color(0xff2a4b),
        shrineIdx: si, kind: 'red_tape', visible: true, smashed: false,
      });
      // Open titanium corner vitrine frame (keeps crimson/gold binders 100% crisp & visible!)
      for (let cx2 = -1; cx2 <= 1; cx2 += 2) {
        for (let cz2 = -1; cz2 <= 1; cz2 += 2) {
          const postG = new THREE.BoxGeometry(0.04, 1.12, 0.04);
          postG.applyMatrix4(new THREE.Matrix4().compose(toShrine(cx2 * 0.72, 0.78, -0.05 + cz2 * 0.42), qRot, new THREE.Vector3(1, 1, 1)));
          metalGeos.push(postG);
        }
      }
      // Bottom half of slot 14 (COMPLIANCE ARCHIVE)!
      signageGeos.push(transformPlaneAtlas(THREE, 0.82, 0.34, toShrine(0, 0.16, 0.76), plaqueQ, 2, 7, 4, 8));
    } else if (p.id === 'diag-se-ops-alcove') {
      // HANK BUILDING OPS (Secret B): 3 Iconic Yellow A-Frame WET FLOOR Signs + Rotary Buffer T-Handle + 480V Breaker Panel
      const coneOffsets = [[-0.68, 0.50, 0.36], [0.0, 0.50, 0.44], [0.68, 0.50, 0.32]];
      for (let c = 0; c < coneOffsets.length; c++) {
        // Two leaning panels forming a crisp yellow A-frame Wet Floor sign!
        for (let leaf = -1; leaf <= 1; leaf += 2) {
          const cp = toShrine(coneOffsets[c][0], coneOffsets[c][1], coneOffsets[c][2] + leaf * 0.07);
          easterPropData.push({
            basePos: cp.clone(), pos: cp.clone(), vel: new THREE.Vector3(),
            rot: new THREE.Euler(leaf * 0.24, yaw + (c - 1) * 0.22, 0), rotVel: new THREE.Vector3(),
            scale: new THREE.Vector3(0.32, 0.62, 0.04),
            color: new THREE.Color(0xffc11e), // unmistakable safety wet-floor amber!
            shrineIdx: si, kind: 'wet_cone', visible: true, smashed: false,
          });
        }
      }
      // Metallic floor-buffer rotary disc + sculpted upright chrome T-handle!
      const dockP = toShrine(-0.22, 0.34, -0.25);
      easterPropData.push({
        basePos: dockP.clone(), pos: dockP.clone(), vel: new THREE.Vector3(),
        rot: new THREE.Euler(0, yaw, 0), rotVel: new THREE.Vector3(),
        scale: new THREE.Vector3(0.66, 0.22, 0.66),
        color: new THREE.Color(0x98a8b8),
        shrineIdx: si, kind: 'buffer_dock', visible: true, smashed: false,
      });
      const handleShaft = new THREE.BoxGeometry(0.06, 1.15, 0.06);
      handleShaft.applyMatrix4(new THREE.Matrix4().compose(toShrine(-0.22, 0.92, -0.28), qRot, new THREE.Vector3(1, 1, 1)));
      metalGeos.push(handleShaft);
      const handleBar = new THREE.BoxGeometry(0.46, 0.06, 0.06);
      handleBar.applyMatrix4(new THREE.Matrix4().compose(toShrine(-0.22, 1.48, -0.28), qRot, new THREE.Vector3(1, 1, 1)));
      metalGeos.push(handleBar);
      const panelG = new THREE.BoxGeometry(0.68, 1.12, 0.24);
      panelG.applyMatrix4(new THREE.Matrix4().compose(toShrine(0.55, 0.92, -0.36), qRot, new THREE.Vector3(1, 1, 1)));
      metalGeos.push(panelG);
      // Ops floor integrity live readout screen (panel 11)
      monitorGeos.push(transformPlaneAtlas(THREE, 0.56, 0.48, toShrine(0.55, 1.04, -0.22), qRot, 11 % 4, Math.floor(11 / 4), 4, 3));
      // Top half of slot 15 (HANK'S FLOOR CARE)!
      signageGeos.push(transformPlaneAtlas(THREE, 0.82, 0.34, toShrine(0, 0.16, 0.76), plaqueQ, 3, 6, 4, 8));
    } else if (p.id === 'diag-sw-org-trophy') {
      // KEYPULSE '20 GOLDEN SPATULA & FLAT-ORG PYRAMID SHRINE
      // Stepped obsidian museum plinth + titanium crown rim + open corner glass-case frame!
      const riserG = new THREE.BoxGeometry(0.95, 0.85, 0.75);
      riserG.applyMatrix4(new THREE.Matrix4().compose(toShrine(0, 0.64, -0.05), qRot, new THREE.Vector3(1, 1, 1)));
      obsidianGeos.push(riserG);
      const trimG = new THREE.BoxGeometry(1.06, 0.06, 0.86);
      trimG.applyMatrix4(new THREE.Matrix4().compose(toShrine(0, 1.08, -0.05), qRot, new THREE.Vector3(1, 1, 1)));
      metalGeos.push(trimG);
      const topCrownG = new THREE.BoxGeometry(1.06, 0.05, 0.86);
      topCrownG.applyMatrix4(new THREE.Matrix4().compose(toShrine(0, 2.02, -0.05), qRot, new THREE.Vector3(1, 1, 1)));
      metalGeos.push(topCrownG);
      for (let cx2 = -1; cx2 <= 1; cx2 += 2) {
        for (let cz2 = -1; cz2 <= 1; cz2 += 2) {
          const postG = new THREE.BoxGeometry(0.035, 0.94, 0.035);
          postG.applyMatrix4(new THREE.Matrix4().compose(toShrine(cx2 * 0.50, 1.55, -0.05 + cz2 * 0.40), qRot, new THREE.Vector3(1, 1, 1)));
          metalGeos.push(postG);
        }
      }
      // Golden Spatula blade + handle (gleaming unobstructed inside museum display frame!)
      const spatBlade = toShrine(-0.22, 1.70, -0.05);
      easterPropData.push({
        basePos: spatBlade.clone(), pos: spatBlade.clone(), vel: new THREE.Vector3(),
        rot: new THREE.Euler(0.12, yaw + 0.25, -0.32), rotVel: new THREE.Vector3(),
        scale: new THREE.Vector3(0.30, 0.36, 0.05),
        color: new THREE.Color(0xffd24c),
        shrineIdx: si, kind: 'golden_spatula', visible: true, smashed: false,
      });
      const spatHandle = toShrine(-0.08, 1.36, -0.05);
      easterPropData.push({
        basePos: spatHandle.clone(), pos: spatHandle.clone(), vel: new THREE.Vector3(),
        rot: new THREE.Euler(0.12, yaw + 0.25, -0.32), rotVel: new THREE.Vector3(),
        scale: new THREE.Vector3(0.08, 0.44, 0.06),
        color: new THREE.Color(0xf2b532),
        shrineIdx: si, kind: 'golden_spatula_handle', visible: true, smashed: false,
      });
      // Miniature Flat-Org Emerald Crystal Obelisk beside it
      const obeliskP = toShrine(0.24, 1.46, -0.05);
      easterPropData.push({
        basePos: obeliskP.clone(), pos: obeliskP.clone(), vel: new THREE.Vector3(),
        rot: new THREE.Euler(0, yaw + 0.78, 0), rotVel: new THREE.Vector3(),
        scale: new THREE.Vector3(0.26, 0.60, 0.26),
        color: new THREE.Color(0x4cff1a),
        shrineIdx: si, kind: 'flat_org_crystal', visible: true, smashed: false,
      });
      // Bottom half of slot 15 (KEYPULSE '20 SPATULA)!
      signageGeos.push(transformPlaneAtlas(THREE, 0.82, 0.34, toShrine(0, 0.16, 0.76), plaqueQ, 3, 7, 4, 8));
    }

    shrines.push({
      spec: p,
      index: si,
      hp: p.maxHp,
      maxHp: p.maxHp,
      destroyed: false,
      shrineLightIdx,
      pos: new THREE.Vector3(p.x, 0, p.z),
    });
  }

  // Reserve 1 extra slot in easterPropData for fallen leather jacket pickup (`jacket_vault_swap` Easter egg!)
  const jacketPickupIdx = easterPropData.length;
  easterPropData.push({
    basePos: new THREE.Vector3(0, 0.16, -16.2),
    pos: new THREE.Vector3(0, 0.16, -16.2),
    vel: new THREE.Vector3(),
    rot: new THREE.Euler(0, 0.35, 0),
    rotVel: new THREE.Vector3(),
    scale: new THREE.Vector3(0.76, 0.18, 0.62),
    color: new THREE.Color(0x14171c),
    shrineIdx: -2,
    kind: 'spare_jacket',
    visible: false,
    smashed: false,
  });

  // -------------------------------------------------------------------------
  // 3. BUILD MERGED STATIC MESHES (5 DCs: Obsidian, Titanium, Glass, Monitors, Signage)
  // -------------------------------------------------------------------------
  const archObsidianGeo = mergeGeometries(THREE, obsidianGeos);
  ownedGeos.push(archObsidianGeo);
  const archObsidianMesh = new THREE.Mesh(archObsidianGeo, matObsidian);
  archObsidianMesh.name = 'zone07-arch-obsidian';
  archObsidianMesh.receiveShadow = true;
  archObsidianMesh.castShadow = true;
  group.add(archObsidianMesh);

  const archMetalGeo = mergeGeometries(THREE, metalGeos);
  ownedGeos.push(archMetalGeo);
  const archMetalMesh = new THREE.Mesh(archMetalGeo, matTitanium);
  archMetalMesh.name = 'zone07-arch-metal';
  archMetalMesh.castShadow = true;
  group.add(archMetalMesh);

  const archGlassGeo = mergeGeometries(THREE, glassGeos);
  ownedGeos.push(archGlassGeo);
  const archGlassMesh = new THREE.Mesh(archGlassGeo, matGlass);
  archGlassMesh.name = 'zone07-arch-glass';
  group.add(archGlassMesh);

  // Monitors Mesh (1 DC for ALL 20 bay monitors + upper gallery + QA/Ops terminals!)
  const monitorAtlas = createMonitorAtlas(THREE);
  if (monitorAtlas.texture) ownedTexs.push(monitorAtlas.texture);
  const monitorsGeo = mergeGeometries(THREE, monitorGeos);
  ownedGeos.push(monitorsGeo);
  const monitorsMat = new THREE.MeshBasicMaterial({
    map: monitorAtlas.texture,
    toneMapped: false,
  });
  ownedMats.push(monitorsMat);
  const monitorsMesh = new THREE.Mesh(monitorsGeo, monitorsMat);
  monitorsMesh.name = 'zone07-monitors-atlas';
  group.add(monitorsMesh);

  // Signage / Badges / Posters Mesh (1 DC for ALL 10 bay badges + 4 Run posters + shrine plaques!)
  const signageAtlas = createSignageAtlas(THREE, inworldGraphics);
  if (signageAtlas.texture) ownedTexs.push(signageAtlas.texture);
  const signageGeo = mergeGeometries(THREE, signageGeos);
  ownedGeos.push(signageGeo);
  const signageMat = new THREE.MeshStandardMaterial({
    map: signageAtlas.texture,
    emissiveMap: signageAtlas.texture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.55,
    roughness: 0.32,
    metalness: 0.15,
  });
  ownedMats.push(signageMat);
  const signageMesh = new THREE.Mesh(signageGeo, signageMat);
  signageMesh.name = 'zone07-signage-atlas';
  group.add(signageMesh);

  // -------------------------------------------------------------------------
  // 4. INSTANCED DYNAMIC LIGHT STRIPS, CHAIRS, BANKER BOXES, EASTER PROPS (4 DCs)
  // -------------------------------------------------------------------------
  // 4a. Bay Lights InstancedMesh (1 DC — selective bloom emissive strips!)
  const lightUnitGeo = new THREE.BoxGeometry(1, 1, 1);
  ownedGeos.push(lightUnitGeo);
  const lightUnitMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });
  ownedMats.push(lightUnitMat);
  const bayLightsInst = new THREE.InstancedMesh(lightUnitGeo, lightUnitMat, bayLightsData.length);
  bayLightsInst.name = 'zone07-bay-lights';
  for (let i = 0; i < bayLightsData.length; i++) {
    bayLightsInst.setMatrixAt(i, bayLightsData[i].matrix);
    bayLightsInst.setColorAt(i, bayLightsData[i].baseColor);
  }
  bayLightsInst.instanceMatrix.needsUpdate = true;
  if (bayLightsInst.instanceColor) bayLightsInst.instanceColor.needsUpdate = true;
  group.add(bayLightsInst);

  // 4b. Ergonomic Swivel Chairs InstancedMesh (1 DC — sleek merged seat+back+stem!)
  const chairGeo = mergeGeometries(THREE, [
    transformBox(THREE, 0.54, 0.09, 0.52, 0, 0.48, 0),          // seat cushion
    transformBox(THREE, 0.50, 0.62, 0.08, 0, 0.82, -0.24, -0.1), // sculpted backrest
    transformBox(THREE, 0.08, 0.44, 0.08, 0, 0.24, 0),          // hydraulic stem
    transformBox(THREE, 0.56, 0.06, 0.10, 0, 0.05, 0, 0, 0.78), // caster star X
    transformBox(THREE, 0.56, 0.06, 0.10, 0, 0.05, 0, 0, -0.78),
  ]);
  ownedGeos.push(chairGeo);
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x1a1f28, roughness: 0.42, metalness: 0.48 });
  ownedMats.push(chairMat);
  const chairsInst = new THREE.InstancedMesh(chairGeo, chairMat, chairsData.length);
  chairsInst.name = 'zone07-office-chairs';
  group.add(chairsInst);

  // 4c. HR Personal Effects Banker Boxes InstancedMesh (1 DC — corrugated matte kraft cardboard)
  const boxGeo = new THREE.BoxGeometry(0.46, 0.34, 0.36);
  ownedGeos.push(boxGeo);
  const boxTex = createBankerBoxTexture(THREE);
  if (boxTex) ownedTexs.push(boxTex);
  const boxMat = new THREE.MeshStandardMaterial({
    map: boxTex,
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.04,
  });
  ownedMats.push(boxMat);
  const bankerBoxesInst = new THREE.InstancedMesh(boxGeo, boxMat, bankerBoxData.length);
  bankerBoxesInst.name = 'zone07-banker-boxes';
  group.add(bankerBoxesInst);

  // 4c-2. Kyle's Glossy VTX-9090 Foundry Edition GPU Retail Boxes InstancedMesh (DC #14!)
  const vtxBoxGeo = new THREE.BoxGeometry(0.50, 0.42, 0.42);
  ownedGeos.push(vtxBoxGeo);
  const vtxBoxTex = createVtxGpuBoxTexture(THREE);
  if (vtxBoxTex) ownedTexs.push(vtxBoxTex);
  const vtxBoxMat = new THREE.MeshStandardMaterial({
    map: vtxBoxTex,
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.45,
  });
  ownedMats.push(vtxBoxMat);
  const qaGpuBoxesInst = new THREE.InstancedMesh(vtxBoxGeo, vtxBoxMat, Math.max(1, qaGpuBoxData.length));
  qaGpuBoxesInst.name = 'zone07-kyle-vtx-gpu-boxes';
  group.add(qaGpuBoxesInst);

  // 4d. Easter Egg Hero Props InstancedMesh (1 DC — chamfered prism geometry for cones, spatula, keyboards, foliage!)
  const propUnitGeo = new THREE.CylinderGeometry(0.46, 0.58, 1.0, 4, 1);
  propUnitGeo.rotateY(Math.PI * 0.25);
  ownedGeos.push(propUnitGeo);
  const propUnitMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.48,
  });
  ownedMats.push(propUnitMat);
  const easterPropsInst = new THREE.InstancedMesh(propUnitGeo, propUnitMat, easterPropData.length);
  easterPropsInst.name = 'zone07-easter-props';
  group.add(easterPropsInst);

  // -------------------------------------------------------------------------
  // 5. PERSISTENT BATTLE SCARS, PINK SLIPS, 3D DEBRIS, MICRO-SPARKLES (4 DCs)
  // -------------------------------------------------------------------------
  // 5a. Battle Scars InstancedMesh (1 DC, custom GLSL 4x2 atlas, Y=0.009..0.015)
  const scarAtlasTex = createScarAtlasTexture(THREE);
  if (scarAtlasTex) ownedTexs.push(scarAtlasTex);
  const scarGeo = new THREE.PlaneGeometry(1, 1);
  scarGeo.rotateX(-Math.PI / 2);
  ownedGeos.push(scarGeo);

  const scarAtlasArr = new Float32Array(MAX_SCARS);
  const scarAlphaArr = new Float32Array(MAX_SCARS);
  const scarGlowArr = new Float32Array(MAX_SCARS);
  const scarWaxArr = new Float32Array(MAX_SCARS);
  const scarAtlasAttr = new THREE.InstancedBufferAttribute(scarAtlasArr, 1);
  const scarAlphaAttr = new THREE.InstancedBufferAttribute(scarAlphaArr, 1);
  const scarGlowAttr = new THREE.InstancedBufferAttribute(scarGlowArr, 1);
  const scarWaxAttr = new THREE.InstancedBufferAttribute(scarWaxArr, 1);
  scarGeo.setAttribute('aAtlasIdx', scarAtlasAttr);
  scarGeo.setAttribute('aAlpha', scarAlphaAttr);
  scarGeo.setAttribute('aGlow', scarGlowAttr);
  scarGeo.setAttribute('aWax', scarWaxAttr);

  const scarMat = createScarMaterial(THREE, scarAtlasTex);
  ownedMats.push(scarMat);
  const scarsDecalInst = new THREE.InstancedMesh(scarGeo, scarMat, MAX_SCARS);
  scarsDecalInst.name = 'zone07-battle-scars';
  scarsDecalInst.frustumCulled = false;
  scarsDecalInst.renderOrder = 2;
  group.add(scarsDecalInst);

  const scars = [];
  for (let i = 0; i < MAX_SCARS; i++) {
    scars.push({
      active: false,
      type: 0,
      x: 0,
      z: 0,
      radius: 1,
      yaw: 0,
      alpha: 0,
      targetAlpha: 0,
      glow: 0,
      wax: 0,
      wiping: false,
      yLayer: 0.009 + (i % 14) * 0.00045, // strictly inside 0.009..0.0155!
    });
    _m4.makeScale(0, 0, 0);
    scarsDecalInst.setMatrixAt(i, _m4);
  }
  scarsDecalInst.instanceMatrix.needsUpdate = true;

  // 5b. Fluttering Pink Slips / Severance Notices InstancedMesh (1 DC)
  const slipGeo = new THREE.PlaneGeometry(0.28, 0.36);
  ownedGeos.push(slipGeo);
  const slipTex = createPinkSlipTexture(THREE);
  if (slipTex) ownedTexs.push(slipTex);
  const slipMat = new THREE.MeshStandardMaterial({
    map: slipTex,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  ownedMats.push(slipMat);
  const pinkSlipsInst = new THREE.InstancedMesh(slipGeo, slipMat, MAX_PINK_SLIPS);
  pinkSlipsInst.name = 'zone07-pink-slips';
  pinkSlipsInst.frustumCulled = false;
  group.add(pinkSlipsInst);

  const pinkSlips = [];
  for (let i = 0; i < MAX_PINK_SLIPS; i++) {
    pinkSlips.push({
      active: false,
      settled: false,
      x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      phase: i * 0.73,
      yRest: 0.014 + (i % 8) * 0.0003,
    });
    _m4.makeScale(0, 0, 0);
    pinkSlipsInst.setMatrixAt(i, _m4);
  }
  pinkSlipsInst.instanceMatrix.needsUpdate = true;

  // 5c. 3D Ballistic Rubble & Shattered Glass Shards InstancedMesh (1 DC)
  const debrisGeo = new THREE.OctahedronGeometry(0.14, 0);
  ownedGeos.push(debrisGeo);
  const debrisMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.42,
  });
  ownedMats.push(debrisMat);
  const debrisShardsInst = new THREE.InstancedMesh(debrisGeo, debrisMat, MAX_DEBRIS);
  debrisShardsInst.name = 'zone07-debris-shards';
  debrisShardsInst.frustumCulled = false;
  group.add(debrisShardsInst);

  const debrisPool = [];
  for (let i = 0; i < MAX_DEBRIS; i++) {
    debrisPool.push({
      active: false,
      settled: false,
      x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      vrx: 0, vry: 0, vrz: 0,
      sx: 1, sy: 0.6, sz: 1,
    });
    _m4.makeScale(0, 0, 0);
    debrisShardsInst.setMatrixAt(i, _m4);
    debrisShardsInst.setColorAt(i, _c.setHex(0x28303a));
  }
  debrisShardsInst.instanceMatrix.needsUpdate = true;

  // 5d. Additive Micro-Sparkles (Hank wax sparkles, breaker arcs, P2 floor embers) (1 DC)
  const sparkGeo = new THREE.OctahedronGeometry(0.06, 0);
  ownedGeos.push(sparkGeo);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  ownedMats.push(sparkMat);
  const sparksInst = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
  sparksInst.name = 'zone07-sparks';
  sparksInst.frustumCulled = false;
  group.add(sparksInst);

  const sparksPool = [];
  for (let i = 0; i < MAX_SPARKS; i++) {
    sparksPool.push({
      active: false,
      age: 0,
      life: 0.6,
      x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0,
      scale: 1,
    });
    _m4.makeScale(0, 0, 0);
    sparksInst.setMatrixAt(i, _m4);
    sparksInst.setColorAt(i, _c.setHex(0xffffff));
  }
  sparksInst.instanceMatrix.needsUpdate = true;

  // -------------------------------------------------------------------------
  // 6. RUNTIME STATE & TELEMETRY
  // -------------------------------------------------------------------------
  let scarCursor = 0;
  let slipCursor = 0;
  let debrisCursor = 0;
  let sparkCursor = 0;

  let currentPhase = 1;
  let phaseProgress = 0;
  let currentRunNumber = 1;
  let thermalBlackoutActive = false;
  let defeatedCount = 0;
  let totalElapsed = 0;

  // Victory blackout cascade state (for @86)
  let victoryBlackout = { active: false, timer: 0, duration: 2.6, loneSlipSpawned: false };

  // Boss caster skid auto-tracker
  let prevBossX = null;
  let prevBossZ = null;
  let skidCooldown = 0;

  // Spare jacket Easter-egg pickup state (triggered when North Jacket Vault shatters)
  let spareJacketActive = false;
  let spareJacketClaimed = false;
  let chandelierDropped = false;

  // Destruction & Easter egg telemetry (synced with @66 / @63 / @86 / @10)
  const destroyedPropIds = new Set();
  const majorDestroyedIds = new Set();
  const easterEggsFound = new Set();
  let totalExternalProps = 19; // canonical count in src/arena/arena-layout.js
  let externalDestructionRatio = -1;
  let glassBrokenCount = 0;
  let scorchCount = 0;
  let coolantSpillsCount = 0;
  let scarsEverSpawned = 0;
  let pinkSlipsDroppedCount = 0;
  let hazardsClearedCount = 0;
  let opsMonitorDirty = true;
  let opsPaintCooldown = 0;
  let breakerSparkCooldown = 0;

  // -------------------------------------------------------------------------
  // 7. CORE SPAWN & STATE MUTATION HELPERS
  // -------------------------------------------------------------------------

  function computeDestructionRatio() {
    if (externalDestructionRatio >= 0) return clamp(externalDestructionRatio, 0, 1);
    const localCount = destroyedPropIds.size;
    // Also factor heavy scar coverage gently if external prop count isn't wired
    const propRatio = localCount / Math.max(1, totalExternalProps);
    return clamp(propRatio, 0, 1);
  }

  function getDestructionStats() {
    let activeScars = 0;
    for (let i = 0; i < MAX_SCARS; i++) if (scars[i].active && scars[i].type !== SCAR_TYPES.wax) activeScars++;
    let baysDarkened = 0;
    for (let i = 0; i < bays.length; i++) if (bays[i].state === 'dark') baysDarkened++;
    return {
      destructionRatio: computeDestructionRatio(),
      propsDestroyed: destroyedPropIds.size,
      propsDestroyedIds: Array.from(destroyedPropIds),
      totalProps: totalExternalProps,
      majorFixturesDestroyed: majorDestroyedIds.size,
      scarsCount: activeScars,
      totalScarsSpawned: scarsEverSpawned,
      scorchCount,
      coolantSpills: coolantSpillsCount,
      glassBroken: glassBrokenCount,
      pinkSlipsDropped: pinkSlipsDroppedCount,
      hazardsCleared: hazardsClearedCount,
      baysDarkened,
      totalBays: bays.length,
      easterEggsFound: Array.from(easterEggsFound),
    };
  }

  function recordPropDestroyed(propId, kind = '') {
    if (!propId) return;
    const idStr = String(propId);
    const wasNew = !destroyedPropIds.has(idStr);
    destroyedPropIds.add(idStr);
    if (wasNew) {
      if (kind === 'glass' || idStr.includes('glass') || idStr.includes('vault') || idStr.includes('monitor')) {
        glassBrokenCount++;
      }
      const lower = idStr.toLowerCase();
      for (let i = 0; i < MAJOR_FIXTURE_KEYWORDS.length; i++) {
        if (lower.includes(MAJOR_FIXTURE_KEYWORDS[i])) {
          majorDestroyedIds.add(idStr);
          break;
        }
      }
      // If North Jacket Vault shatters, drop a spare identical black leather jacket near (-0.4, -15.4)!
      if (lower.includes('jacket') && !spareJacketClaimed && !spareJacketActive) {
        activateSpareJacketPickup(0.0, -15.4);
      }
      opsMonitorDirty = true;
    }
  }

  function activateSpareJacketPickup(x, z) {
    spareJacketActive = true;
    const jp = easterPropData[jacketPickupIdx];
    jp.visible = true;
    jp.basePos.set(x, 0.16, z);
    jp.pos.set(x, 0.16, z);
    syncEasterPropsInstances();
  }

  function spawnSpark(x, y, z, vx, vy, vz, colorHex, life = 0.55, scale = 1.0) {
    const idx = sparkCursor;
    sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
    const s = sparksPool[idx];
    s.active = true;
    s.age = 0;
    s.life = life;
    s.x = x; s.y = y; s.z = z;
    s.vx = vx; s.vy = vy; s.vz = vz;
    s.scale = scale;
    sparksInst.setColorAt(idx, _c.setHex(colorHex));
    if (sparksInst.instanceColor) sparksInst.instanceColor.needsUpdate = true;
  }

  function spawnScar(kind, x, z, radius = 1.6, yaw = 0, opts = {}) {
    // Keep strictly inside penthouse marble floor
    const dist = Math.hypot(x, z);
    if (dist > 18.6) {
      const k = 18.6 / dist;
      x *= k;
      z *= k;
    }
    const typeIdx = typeof kind === 'number' ? kind : (SCAR_TYPES[kind] ?? SCAR_TYPES.scorch);
    if (typeIdx !== SCAR_TYPES.wax) {
      scarsEverSpawned++;
      if (typeIdx === SCAR_TYPES.scorch) scorchCount++;
      if (typeIdx === SCAR_TYPES.coolant) coolantSpillsCount++;
      if (typeIdx === SCAR_TYPES.glass) glassBrokenCount++;
    }
    // The same kind of scar on the same spot is only heated up again: piled up they became one opaque plate
    for (let i = 0; i < MAX_SCARS; i++) {
      const o = scars[i];
      if (!o.active || o.wiping || o.type !== typeIdx || Math.hypot(o.x - x, o.z - z) > 0.7) continue;
      o.glowTo = opts.glow ?? 0.6;
      return i;
    }
    const idx = scarCursor;
    scarCursor = (scarCursor + 1) % MAX_SCARS;
    const sc = scars[idx];
    sc.burn = 0; // burns in over twelve pictures
    sc.glowTo = 0;
    sc.active = true;
    sc.type = typeIdx;
    sc.x = x;
    sc.z = z;
    sc.radius = clamp(radius, 0.45, 5.2);
    sc.yaw = yaw;
    sc.alpha = opts.alpha ?? (typeIdx === SCAR_TYPES.wax ? 0.85 : 0.92);
    sc.targetAlpha = sc.alpha;
    sc.glow = opts.glow ?? (typeIdx === SCAR_TYPES.scorch || typeIdx === SCAR_TYPES.laser || typeIdx === SCAR_TYPES.coolant ? 1.0 : 0.25);
    sc.wax = typeIdx === SCAR_TYPES.wax ? 1.0 : 0.0;
    sc.wiping = false;

    const stretchX = typeIdx === SCAR_TYPES.laser ? sc.radius * 2.6 : (typeIdx === SCAR_TYPES.skid ? sc.radius * 1.7 : sc.radius * 2.0);
    const stretchZ = typeIdx === SCAR_TYPES.laser ? Math.max(0.75, sc.radius * 0.55) : (typeIdx === SCAR_TYPES.skid ? sc.radius * 0.95 : sc.radius * 2.0);

    _v3.set(x, sc.yLayer, z);
    _q.setFromAxisAngle(_up, yaw);
    _v3b.set(stretchX, 1, stretchZ);
    _m4.compose(_v3, _q, _v3b);
    scarsDecalInst.setMatrixAt(idx, _m4);
    scarsDecalInst.instanceMatrix.needsUpdate = true;

    scarAtlasArr[idx] = typeIdx;
    scarAlphaArr[idx] = 0;
    scarGlowArr[idx] = sc.glow;
    scarWaxArr[idx] = sc.wax;
    scarAtlasAttr.needsUpdate = true;
    scarAlphaAttr.needsUpdate = true;
    scarGlowAttr.needsUpdate = true;
    scarWaxAttr.needsUpdate = true;

    return idx;
  }

  /** Hank's Floor Buffer Polish — wipes battle scars & leaves squeaky-clean mirror wax sheen! */
  function clearScarsInRadius(x, z, radius = 4.0, opts = {}) {
    const r2 = radius * radius;
    let wiped = 0;
    for (let i = 0; i < MAX_SCARS; i++) {
      const sc = scars[i];
      if (!sc.active || sc.type === SCAR_TYPES.wax) continue;
      const dx = sc.x - x;
      const dz = sc.z - z;
      if (dx * dx + dz * dz <= r2) {
        sc.wiping = true;
        wiped++;
      }
    }
    // Sweep aside nearby settled pink slips with buffer air draft!
    for (let i = 0; i < MAX_PINK_SLIPS; i++) {
      const ps = pinkSlips[i];
      if (!ps.active) continue;
      const dx = ps.x - x;
      const dz = ps.z - z;
      const d2 = dx * dx + dz * dz;
      if (d2 <= r2 && d2 > 0.001) {
        const d = Math.sqrt(d2);
        ps.settled = false;
        ps.vx += (dx / d) * 4.5;
        ps.vy += 1.8;
        ps.vz += (dz / d) * 4.5;
      }
    }
    // Lay down Hank's gleaming mirror-wax polish strip + sparkle burst!
    if (opts.waxStrip !== false && opts.polishFloor !== false) {
      spawnScar(SCAR_TYPES.wax, x, z, Math.max(1.5, radius * 0.58), totalElapsed * 1.7, { alpha: 0.78 });
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + totalElapsed;
        const rr = (0.3 + (k % 3) * 0.25) * radius * 0.7;
        spawnSpark(
          x + Math.cos(a) * rr, 0.14, z + Math.sin(a) * rr,
          Math.cos(a) * 0.8, 1.4 + (k % 3) * 0.45, Math.sin(a) * 0.8,
          k % 2 === 0 ? 0xffffff : 0xb8f0ff,
          0.65,
          1.35
        );
      }
    }
    hazardsClearedCount += Math.max(1, wiped);
    return wiped;
  }

  function spawnPinkSlipBurst(x, y, z, count = 5, driftSpeed = 2.4) {
    for (let n = 0; n < count; n++) {
      const idx = slipCursor;
      slipCursor = (slipCursor + 1) % MAX_PINK_SLIPS;
      const ps = pinkSlips[idx];
      const a = (n / Math.max(1, count)) * Math.PI * 2 + totalElapsed * 1.9;
      ps.active = true;
      ps.settled = false;
      ps.x = x + Math.cos(a) * 0.35;
      ps.y = Math.max(0.25, y + (n % 3) * 0.28);
      ps.z = z + Math.sin(a) * 0.35;
      // Bias slightly inward toward arena center if spawned near outer mezzanine
      const inX = -x * 0.08;
      const inZ = -z * 0.08;
      ps.vx = Math.cos(a) * driftSpeed + inX;
      ps.vy = 0.65 + (n % 3) * 0.4;
      ps.vz = Math.sin(a) * driftSpeed + inZ;
      ps.rx = (n % 4) * 0.5;
      ps.ry = a;
      ps.rz = (n % 3) * 0.4;
      pinkSlipsDroppedCount++;
    }
  }

  function spawnDebrisBurst(x, y, z, count = 8, colorHex = 0x262d36, power = 1.0) {
    for (let n = 0; n < count; n++) {
      const idx = debrisCursor;
      debrisCursor = (debrisCursor + 1) % MAX_DEBRIS;
      const d = debrisPool[idx];
      const a = n * 2.399 + totalElapsed * 3.1;
      const spd = (2.2 + ((n * 17) % 10) * 0.42) * power;
      d.active = true;
      d.settled = false;
      d.x = x + Math.cos(a) * 0.25;
      d.y = Math.max(0.18, y);
      d.z = z + Math.sin(a) * 0.25;
      d.vx = Math.cos(a) * spd - x * 0.05;
      d.vy = (2.4 + (n % 4) * 0.9) * Math.min(1.5, power);
      d.vz = Math.sin(a) * spd - z * 0.05;
      d.rx = n; d.ry = n * 0.7; d.rz = n * 1.3;
      d.vrx = 6 + (n % 5) * 2;
      d.vry = 5 + (n % 4) * 2;
      d.vrz = 7 + (n % 3) * 2;
      d.sx = 0.85 + (n % 3) * 0.45;
      d.sy = 0.22 + (n % 2) * 0.20;
      d.sz = 0.75 + ((n + 1) % 3) * 0.42;
      debrisShardsInst.setColorAt(idx, _c.setHex(colorHex));
    }
    if (debrisShardsInst.instanceColor) debrisShardsInst.instanceColor.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // 8. PROGRESSIVE OFFICE EMPTYING & BAY BREAKER CASCADE (@85 + @86)
  // -------------------------------------------------------------------------

  function findBayIndex(empIndex, empId) {
    if (empId) {
      const norm = String(empId).toLowerCase().replace(/_/g, '-');
      for (let i = 0; i < bays.length; i++) {
        const s = bays[i].spec;
        if (s.id === norm || s.shortId === norm || norm.includes(s.name.toLowerCase())) {
          return i;
        }
      }
    }
    if (typeof empIndex === 'number' && Number.isFinite(empIndex)) {
      // Handle both 0-based (0..9) and 1-based (1..10) callers cleanly
      const idx = empIndex >= 1 && empIndex <= 10 && bays[empIndex - 1]?.state === 'active' && !empId
        ? empIndex - 1
        : clamp(Math.floor(empIndex), 0, bays.length - 1);
      return idx;
    }
    // Fallback: next active bay
    for (let i = 0; i < bays.length; i++) {
      if (bays[i].state === 'active') return i;
    }
    return -1;
  }

  function triggerOfficeDim(empIndex, empId = null, opts = {}) {
    const idx = findBayIndex(empIndex, empId);
    if (idx < 0 || idx >= bays.length) return null;
    const bay = bays[idx];
    if (bay.state === 'dark') return getBayFocusPoint(idx);
    bay.state = 'dimming';
    bay.dimTimer = 0;
    bay.dimDuration = Math.max(0.25, opts.duration ?? 0.9);
    bay.papersSpawned = false;
    bay.badgeRevokedPainted = false;
    defeatedCount = Math.max(defeatedCount, idx + 1);
    return getBayFocusPoint(idx);
  }

  function setDefeatedCount(count) {
    const n = clamp(Math.floor(count || 0), 0, bays.length);
    defeatedCount = n;
    for (let i = 0; i < bays.length; i++) {
      const bay = bays[i];
      if (i < n && bay.state === 'active') {
        // Snap earlier bays dark cleanly; trigger cascade on the newest defeated bay
        if (i === n - 1) {
          triggerOfficeDim(i, bay.spec.id, { duration: 0.9 });
        } else {
          bay.state = 'dark';
          bay.dimTimer = bay.dimDuration;
          bay.screenPhase = 'dead';
          monitorAtlas.paintPanel(i, 'dead', bay.spec);
          signageAtlas.paintBadge(i, bay.spec, true);
          const box = bankerBoxData[bay.boxIdx];
          box.visible = true;
          box.dropT = 1;
          box.pos.copy(box.targetPos);
          const ch = chairsData[bay.chairIdx];
          ch.curOffset = 0.55;
          ch.curYawOffset = 0.65;
        }
      }
    }
    syncChairsInstances();
    syncBankerBoxesInstances();
  }

  function getBayFocusPoint(empIndex) {
    const idx = clamp(Math.floor(empIndex ?? Math.max(0, defeatedCount - 1)), 0, bays.length - 1);
    const bay = bays[idx];
    return {
      pos: bay.focusCamPos.slice(),
      lookAt: bay.focusLookAt.slice(),
      bayPos: bay.pos.slice(),
      empIndex: idx,
      empId: bay.spec.id,
      name: bay.spec.name,
    };
  }

  function triggerVictoryBlackout(durationSec = 2.6) {
    victoryBlackout.active = true;
    victoryBlackout.timer = 0;
    victoryBlackout.duration = Math.max(0.6, durationSec);
    victoryBlackout.loneSlipSpawned = false;
    // Ensure all 10 employee bays are dark
    for (let i = 0; i < bays.length; i++) {
      if (bays[i].state !== 'dark') {
        bays[i].state = 'dark';
        bays[i].screenPhase = 'dead';
        monitorAtlas.paintPanel(i, 'dead', bays[i].spec);
        signageAtlas.paintBadge(i, bays[i].spec, true);
      }
    }
    monitorAtlas.paintPanel(10, 'dead', null);
    monitorAtlas.paintPanel(11, 'dead', null);
  }

  function triggerChandelierCrash(x = 0, z = 0) {
    if (chandelierDropped) return;
    chandelierDropped = true;
    spawnScar(SCAR_TYPES.crack, x, z, 4.4, 0.2, { glow: 1.0 });
    spawnScar(SCAR_TYPES.glass, x + 0.6, z - 0.5, 3.8, 1.1);
    spawnDebrisBurst(x, 1.2, z, 18, 0xf5b841, 1.45);
    spawnDebrisBurst(x, 1.4, z, 12, 0xbfefff, 1.25);
    easterEggsFound.add('chandelier_drop');
    recordPropDestroyed('wafer_chandelier', 'glass');
    emit('arena:easter_egg_triggered', { id: 'chandelier_drop', x, z, by: 'boss' });
    emit('arena:interactive', { kind: 'chandelier_drop', id: 'chandelier_drop', zoneId: ZONE_ID, pos: { x, y: 0, z }, x, z });
    emit('arena:easterEggFound', { id: 'chandelier_drop', x, z });
  }

  // -------------------------------------------------------------------------
  // 9. DESTRUCTIBLE EASTER-EGG SHRINE HANDLERS (MATCHES arena-layout.js!)
  // -------------------------------------------------------------------------

  function damageShrine(shrine, dmg, hitPos, dir) {
    if (shrine.destroyed || dmg <= 0) return;
    shrine.hp = Math.max(0, shrine.hp - dmg);
    // Emit chip sparks
    const hx = hitPos ? (hitPos.x ?? shrine.pos.x) : shrine.pos.x;
    const hz = hitPos ? (hitPos.z ?? shrine.pos.z) : shrine.pos.z;
    for (let s = 0; s < 4; s++) {
      spawnSpark(hx, 0.8, hz, (s - 1.5) * 1.4, 2.2, (1.5 - s) * 1.4, 0xffd260, 0.45, 1.1);
    }
    if (shrine.hp <= 0) {
      destroyShrine(shrine, hitPos, dir);
    }
  }

  function destroyShrine(shrine, hitPos, dir) {
    if (shrine.destroyed) return;
    shrine.destroyed = true;
    shrine.hp = 0;

    const p = shrine.spec;
    recordPropDestroyed(p.id, p.kind);

    // Blast all boxes & Easter props belonging to this shrine outward!
    const dxBias = dir ? (dir.x ?? -p.x * 0.05) : -p.x * 0.05;
    const dzBias = dir ? (dir.z ?? -p.z * 0.05) : -p.z * 0.05;

    for (let i = 0; i < qaGpuBoxData.length; i++) {
      const b = qaGpuBoxData[i];
      if (b.shrineIdx === shrine.index && b.visible) {
        b.active = true;
        b.vel.set(dxBias * 2.8 + ((i % 3) - 1) * 2.6, 3.8 + (i % 4) * 0.95, dzBias * 2.8 + (((i + 1) % 3) - 1) * 2.6);
        b.rotVel.set(4.8, 5.6, 4.1);
      }
    }
    for (let i = 0; i < easterPropData.length; i++) {
      const ep = easterPropData[i];
      if (ep.shrineIdx === shrine.index && ep.visible) {
        ep.smashed = true;
        ep.vel.set(dxBias * 3.0 + ((i % 3) - 1) * 2.8, 3.8 + (i % 3) * 1.1, dzBias * 3.0 + (((i + 2) % 3) - 1) * 2.8);
        ep.rotVel.set(5.5, 6.2, 4.4);
      }
    }

    // Visual scar & debris flavor per shrine
    if (p.id === 'diag-ne-qa-boxes') {
      spawnDebrisBurst(p.x, 0.9, p.z, 12, 0x16221c, 1.25);
      spawnPinkSlipBurst(p.x, 1.1, p.z, 6, 3.0);
      spawnScar(SCAR_TYPES.scorch, p.x * 0.9, p.z * 0.9, 1.7, 0.4);
      // Directly notify @10's run-mutator-director.js (`EVENTS.PROP_DESTROYED` with 'qa_devkit') -> summons Kyle!
      if (bus && typeof bus.emit === 'function') {
        bus.emit('arena:prop:destroyed', { propId: 'qa_devkit', zoneId: ZONE_ID, pos: { x: p.x, y: 0, z: p.z } });
      }
    } else if (p.id === 'diag-nw-compliance-archive') {
      spawnDebrisBurst(p.x, 0.9, p.z, 12, 0xd8f0ff, 1.2);
      spawnPinkSlipBurst(p.x, 1.2, p.z, 8, 3.2);
      spawnScar(SCAR_TYPES.glass, p.x * 0.9, p.z * 0.9, 2.2, 0.7);
    } else if (p.id === 'diag-se-ops-alcove') {
      spawnDebrisBurst(p.x, 0.9, p.z, 10, 0xffbf2e, 1.3);
      spawnScar(SCAR_TYPES.coolant, p.x * 0.9, p.z * 0.9, 2.1, 0.2);
      for (let k = 0; k < 10; k++) {
        spawnSpark(p.x, 1.1, p.z, Math.cos(k) * 3.4, 2.5 + (k % 3), Math.sin(k) * 3.4, 0xff5a1f, 0.7, 1.5);
      }
    } else if (p.id === 'diag-sw-org-trophy') {
      spawnDebrisBurst(p.x, 1.1, p.z, 14, 0xffe49c, 1.3);
      spawnScar(SCAR_TYPES.glass, p.x * 0.9, p.z * 0.9, 2.3, 1.2);
    }

    // Trigger canonical Easter egg event! (Especially 'qa_devkit' -> summons Secret C Kyle!)
    easterEggsFound.add(p.easterEggId);
    emit('arena:propDestroyed', { propId: p.id, zoneId: ZONE_ID, x: p.x, z: p.z, kind: p.kind });
    emit('arena:easter_egg_triggered', { id: p.easterEggId, propId: p.id, x: p.x, z: p.z, by: 'boss' });
    emit('arena:interactive', { kind: p.easterEggId, id: p.easterEggId, propId: p.id, zoneId: ZONE_ID, pos: { x: p.x, y: 0, z: p.z }, x: p.x, z: p.z });
    emit('arena:easterEggFound', { id: p.easterEggId, propId: p.id, x: p.x, z: p.z });
    opsMonitorDirty = true;
  }

  const destructibles = shrines.map((sh) => ({
    id: sh.spec.id,
    zoneId: ZONE_ID,
    x: sh.spec.x,
    z: sh.spec.z,
    radius: sh.spec.radius,
    maxHp: sh.spec.maxHp,
    get hp() { return sh.hp; },
    set hp(v) { sh.hp = v; },
    get destroyed() { return sh.destroyed; },
    set destroyed(v) { sh.destroyed = Boolean(v); },
    onDamage(dmg, hitPos, dir) { damageShrine(sh, dmg, hitPos, dir); },
    onDestroy(hitPos, dir) { destroyShrine(sh, hitPos, dir); },
  }));

  // -------------------------------------------------------------------------
  // 10. INSTANCE SYNC HELPERS (ZERO GC)
  // -------------------------------------------------------------------------

  function syncChairsInstances() {
    for (let i = 0; i < chairsData.length; i++) {
      const ch = chairsData[i];
      const yaw = ch.baseYaw + ch.curYawOffset;
      _v3.set(
        ch.basePos.x + Math.sin(ch.baseYaw) * ch.curOffset,
        ch.basePos.y,
        ch.basePos.z + Math.cos(ch.baseYaw) * ch.curOffset
      );
      _q.setFromAxisAngle(_up, yaw);
      _v3b.set(1, 1, 1);
      _m4.compose(_v3, _q, _v3b);
      chairsInst.setMatrixAt(i, _m4);
    }
    chairsInst.instanceMatrix.needsUpdate = true;
  }

  function syncBankerBoxesInstances() {
    for (let i = 0; i < bankerBoxData.length; i++) {
      const b = bankerBoxData[i];
      if (!b.visible) {
        _m4.makeScale(0, 0, 0);
      } else {
        _q.setFromEuler(b.rot);
        _v3b.set(1, 1, 1);
        _m4.compose(b.pos, _q, _v3b);
      }
      bankerBoxesInst.setMatrixAt(i, _m4);
    }
    bankerBoxesInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < qaGpuBoxData.length; i++) {
      const b = qaGpuBoxData[i];
      if (!b.visible) {
        _m4.makeScale(0, 0, 0);
      } else {
        _q.setFromEuler(b.rot);
        _v3b.set(1, 1, 1);
        _m4.compose(b.pos, _q, _v3b);
      }
      qaGpuBoxesInst.setMatrixAt(i, _m4);
    }
    qaGpuBoxesInst.instanceMatrix.needsUpdate = true;
  }

  function syncEasterPropsInstances() {
    for (let i = 0; i < easterPropData.length; i++) {
      const ep = easterPropData[i];
      if (!ep.visible) {
        _m4.makeScale(0, 0, 0);
      } else {
        _q.setFromEuler(ep.rot);
        _m4.compose(ep.pos, _q, ep.scale);
      }
      easterPropsInst.setMatrixAt(i, _m4);
      easterPropsInst.setColorAt(i, ep.color);
    }
    easterPropsInst.instanceMatrix.needsUpdate = true;
    if (easterPropsInst.instanceColor) easterPropsInst.instanceColor.needsUpdate = true;
  }

  // Paint initial monitors, badges, posters, plaques
  function paintAllInitialCanvases() {
    for (let i = 0; i < bays.length; i++) {
      monitorAtlas.paintPanel(i, 'active', bays[i].spec, { thermalBlackout: thermalBlackoutActive });
      signageAtlas.paintBadge(i, bays[i].spec, false);
    }
    monitorAtlas.paintPanel(10, 'active', null, { thermalBlackout: thermalBlackoutActive });
    monitorAtlas.paintPanel(11, 'active', null, { runNumber: currentRunNumber, destructionRatio: computeDestructionRatio() });
    for (let p = 0; p < 4; p++) {
      signageAtlas.paintPoster(p, currentRunNumber);
    }
    signageAtlas.paintShrinePlaque('north', currentRunNumber, computeDestructionRatio());
    signageAtlas.paintShrinePlaque('south', currentRunNumber, computeDestructionRatio());
  }

  paintAllInitialCanvases();
  syncChairsInstances();
  syncBankerBoxesInstances();
  syncEasterPropsInstances();

  // -------------------------------------------------------------------------
  // 11. EVENT BUS SUBSCRIPTIONS (HANK, CINEMATICS, PROPS, CHANDELIER)
  // -------------------------------------------------------------------------
  if (bus && typeof bus.on === 'function') {
    const sub = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') unsubscribers.push(off);
    };

    // Hank's Rotary Floor Buffer sweeps scars into mirror marble!
    sub('hazard:clear', (ev = {}) => {
      if (ev.x !== undefined && ev.z !== undefined) {
        clearScarsInRadius(ev.x, ev.z, ev.radius ?? 4.0, ev);
      }
    });
    sub('hank:buffer-sweep', (ev = {}) => {
      if (ev.x !== undefined && ev.z !== undefined) {
        clearScarsInRadius(ev.x, ev.z, ev.radius ?? 4.0, { waxStrip: true, ...ev });
      }
    });

    // @85 Post-finisher office dimming & @86 Victory blackout
    sub('cinematic:office-dim', (ev = {}) => {
      triggerOfficeDim(ev.empIndex ?? ev.index, ev.empId ?? ev.id, ev);
    });
    sub('arena:office-dim', (ev = {}) => {
      triggerOfficeDim(ev.empIndex ?? ev.index, ev.empId ?? ev.id, ev);
    });
    sub('cinematic:victory-blackout', (ev = {}) => {
      triggerVictoryBlackout(ev.duration ?? ev.durationSec ?? 2.6);
    });

    // Sync prop destruction from other zones (@67-@71) & pure sim
    sub('arena:prop:destroyed', (ev = {}) => {
      recordPropDestroyed(ev.propId || ev.id, ev.kind);
      if (ev.pos) {
        const x = ev.pos.x ?? ev.pos[0] ?? 0;
        const z = ev.pos.z ?? ev.pos[2] ?? 0;
        spawnScar(ev.kind === 'glass' ? SCAR_TYPES.glass : SCAR_TYPES.scorch, x, z, 1.8, totalElapsed);
        spawnDebrisBurst(x, 0.8, z, 8, ev.kind === 'glass' ? 0xd0eeff : 0x2a313a, 1.1);
      }
    });
    sub('arena:propDestroyed', (ev = {}) => {
      recordPropDestroyed(ev.propId || ev.id, ev.kind);
    });
    sub('arena:chandelier:drop', (ev = {}) => {
      triggerChandelierCrash(ev.x ?? 0, ev.z ?? 0);
    });
    sub('emp:dead', (ev = {}) => {
      if (ev.pos) {
        const x = ev.pos.x ?? ev.pos[0] ?? 0;
        const z = ev.pos.z ?? ev.pos[2] ?? 0;
        spawnScar(SCAR_TYPES.badge, x, z, 1.25, totalElapsed * 0.7);
        spawnPinkSlipBurst(x, 1.4, z, 5, 2.2);
      }
    });
  }

  // -------------------------------------------------------------------------
  // 12. LIFECYCLE CALLBACKS (update, onPhaseChange, onEmployeeDefeated, onImpact, reset, dispose)
  // -------------------------------------------------------------------------

  function update(dt, state = {}) {
    const safeDt = Math.min(dt || 0.016, 0.05);
    totalElapsed += safeDt;

    // Sync run & thermal blackout mutator
    if (state.runNumber && state.runNumber !== currentRunNumber) {
      onRunChange(state.runNumber);
    }
    const isBlackoutRun = currentRunNumber === 5 ||
      (Array.isArray(state.activeMutators) && state.activeMutators.includes('thermal_blackout'));
    if (isBlackoutRun !== thermalBlackoutActive) {
      thermalBlackoutActive = isBlackoutRun;
      for (let i = 0; i < bays.length; i++) {
        if (bays[i].state === 'active') {
          monitorAtlas.paintPanel(i, currentPhase === 2 ? 'overclock' : 'active', bays[i].spec, {
            thermalBlackout: thermalBlackoutActive,
            pulse: totalElapsed,
          });
        }
      }
    }

    // Sync defeated count passively if caller only updates state.defeatedCount
    if (typeof state.defeatedCount === 'number' && state.defeatedCount > defeatedCount) {
      setDefeatedCount(state.defeatedCount);
    }

    // Sync Phase 2 visual progress
    const targetP2 = state.phase === 2 ? Math.max(0.15, state.phaseProgress ?? 1) : (state.phaseProgress ?? 0);
    phaseProgress += (targetP2 - phaseProgress) * Math.min(1, safeDt * 5);
    scarMat.uniforms.uTime.value = totalElapsed;
    scarMat.uniforms.uPhase2.value = phaseProgress;

    // A. Auto-lay subtle Boss Chair Caster Skid Arcs when rolling fast in Phase 1!
    if (state.bossPos && (state.phase ?? currentPhase) === 1 && state.mode !== 'menu' && state.mode !== 'victory') {
      const bx = state.bossPos.x ?? 0;
      const bz = state.bossPos.z ?? 0;
      if (prevBossX !== null && safeDt > 0.001) {
        const vx = (bx - prevBossX) / safeDt;
        const vz = (bz - prevBossZ) / safeDt;
        const speed = Math.hypot(vx, vz);
        skidCooldown -= safeDt;
        if (speed > 3.6 && skidCooldown <= 0 && Math.hypot(bx, bz) < 17.5) {
          spawnScar(SCAR_TYPES.skid, bx, bz, 0.95 + Math.min(0.5, speed * 0.05), Math.atan2(vx, vz), { alpha: 0.42 });
          skidCooldown = 0.24;
        }
      }
      prevBossX = bx;
      prevBossZ = bz;
    }

    // B. Check Spare Leather Jacket Easter Egg Pickup (`jacket_vault_swap`)!
    if (spareJacketActive && !spareJacketClaimed && state.bossPos && (state.bossHpRatio ?? 1) < 0.85) {
      const jp = easterPropData[jacketPickupIdx];
      const dx = (state.bossPos.x ?? 0) - jp.pos.x;
      const dz = (state.bossPos.z ?? 0) - jp.pos.z;
      if (dx * dx + dz * dz < 2.4 * 2.4) {
        spareJacketClaimed = true;
        spareJacketActive = false;
        jp.visible = false;
        syncEasterPropsInstances();
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2;
          spawnSpark(jp.pos.x, 0.6, jp.pos.z, Math.cos(a) * 2.2, 2.4, Math.sin(a) * 2.2, 0x4cff1a, 0.75, 1.4);
        }
        easterEggsFound.add('jacket_vault_swap');
        emit('arena:easter_egg_triggered', { id: 'jacket_vault_swap', x: jp.pos.x, z: jp.pos.z, by: 'boss' });
        emit('arena:interactive', { kind: 'jacket_vault_swap', id: 'jacket_vault_swap', zoneId: ZONE_ID, pos: { x: jp.pos.x, y: 0, z: jp.pos.z }, x: jp.pos.x, z: jp.pos.z });
        emit('arena:easterEggFound', { id: 'jacket_vault_swap', x: jp.pos.x, z: jp.pos.z });
      }
    }

    // C. Live Active-Fighter Bay Storytelling + 0.9s 3-Beat Office Dimming Cascade!
    let chairsDirty = false;
    let boxesDirty = false;
    let lightsDirty = false;

    const activeFighterBayIdx = state.empId ? findBayIndex(null, state.empId) : -1;
    for (let i = 0; i < bays.length; i++) {
      const bay = bays[i];
      if (bay.state === 'active') {
        const shouldBeInCombat = i === activeFighterBayIdx && state.mode !== 'menu' && state.mode !== 'victory';
        if (shouldBeInCombat !== bay.inCombat) {
          bay.inCombat = shouldBeInCombat;
          if (currentPhase !== 2) {
            monitorAtlas.paintPanel(i, shouldBeInCombat ? 'combat' : 'active', bay.spec, { thermalBlackout: thermalBlackoutActive });
          }
          // Chair subtly pushed back when they stand up to ride the elevator into battle!
          const ch = chairsData[bay.chairIdx];
          ch.curOffset = shouldBeInCombat ? 0.36 : 0;
          ch.curYawOffset = shouldBeInCombat ? (i % 2 === 0 ? 0.38 : -0.34) : 0;
          chairsDirty = true;
        }
      }
      if (bay.state === 'dimming') {
        bay.dimTimer += safeDt;
        const p = clamp(bay.dimTimer / bay.dimDuration, 0, 1);

        // Beat 1 (0.00..0.28): Canopy, floor-wash & under-desk lights violently flicker, then CLUNK dead!
        if (p < 0.28) {
          const flicker = 1 - 0.92 * (p / 0.28); // goes out in one breath (it flickered twelve times a second)
          _c.copy(bayLightsData[bay.canopyLightIdx].baseColor).multiplyScalar(flicker);
          bayLightsInst.setColorAt(bay.canopyLightIdx, _c);
          _c.copy(bayLightsData[bay.floorWashIdx].baseColor).multiplyScalar(flicker);
          bayLightsInst.setColorAt(bay.floorWashIdx, _c);
          _c.setRGB(1.6 * flicker, 0.15 * flicker, 0.25 * flicker);
          bayLightsInst.setColorAt(bay.deskLedIdx, _c);
          bayLightsInst.setColorAt(bay.beaconIdx, _c);
          lightsDirty = true;
        } else {
          // Dead dark charcoal!
          _c.setHex(0x0b0e12);
          bayLightsInst.setColorAt(bay.canopyLightIdx, _c);
          bayLightsInst.setColorAt(bay.floorWashIdx, _c);
          bayLightsInst.setColorAt(bay.deskLedIdx, _c);
          _c.setRGB(0.32, 0.03, 0.05); // faint dead red standby LED
          bayLightsInst.setColorAt(bay.beaconIdx, _c);
          lightsDirty = true;
        }

        // Beat 2 (0.28..0.62): Monitors flash crimson BADGE REVOKED -> CRT wink-out -> dark!
        if (p >= 0.25 && p < 0.52 && bay.screenPhase !== 'revoked') {
          bay.screenPhase = 'revoked';
          monitorAtlas.paintPanel(i, 'revoked', bay.spec);
        } else if (p >= 0.52 && p < 0.68) {
          bay.screenPhase = 'wink';
          monitorAtlas.paintPanel(i, 'wink', bay.spec, { collapse: (p - 0.52) / 0.16 });
        } else if (p >= 0.68 && bay.screenPhase !== 'dead') {
          bay.screenPhase = 'dead';
          monitorAtlas.paintPanel(i, 'dead', bay.spec);
        }

        // Beat 3 (0.56..0.95): Badge flips REVOKED, chair drifts back, HR banker box drops onto desk, pink slips flutter!
        if (p >= 0.56 && !bay.badgeRevokedPainted) {
          bay.badgeRevokedPainted = true;
          signageAtlas.paintBadge(i, bay.spec, true);
        }
        if (p >= 0.58) {
          const dropP = clamp((p - 0.58) / 0.34, 0, 1);
          const ease = 1 - Math.pow(1 - dropP, 3);
          const ch = chairsData[bay.chairIdx];
          ch.curOffset = 0.55 * ease;
          ch.curYawOffset = (i % 2 === 0 ? 0.68 : -0.62) * ease;
          chairsDirty = true;

          const box = bankerBoxData[bay.boxIdx];
          box.visible = true;
          box.dropT = dropP;
          // Damped drop settle onto desk
          const bounce = Math.sin(dropP * Math.PI) * 0.06 * (1 - dropP);
          box.pos.set(box.targetPos.x, box.targetPos.y + (1 - ease) * 0.75 + bounce, box.targetPos.z);
          boxesDirty = true;

          if (!bay.papersSpawned) {
            bay.papersSpawned = true;
            spawnPinkSlipBurst(bay.pos[0] * 0.92, 1.9, bay.pos[2] * 0.92, 5, 2.6);
          }
        }

        if (p >= 1) {
          bay.state = 'dark';
        }
      }
    }

    // D. Update Bay, Upper Mezzanine, Terrace & Shrine Light Strips (P1 / P2 / Blackout / Victory Cascade)
    if (victoryBlackout.active) {
      victoryBlackout.timer += safeDt;
      const vp = clamp(victoryBlackout.timer / victoryBlackout.duration, 0, 1);
      // Counter-clockwise blackout relay sweep from angle -PI to +PI!
      const sweepAngle = -Math.PI + vp * Math.PI * 2.15;
      for (let i = 0; i < bayLightsData.length; i++) {
        const ld = bayLightsData[i];
        const isKilled = ld.angle <= sweepAngle || vp >= 0.96;
        if (isKilled) {
          _c.setHex(0x07090c);
        } else {
          const dim = 0.45 * (1 - vp * 0.6);
          _c.copy(ld.baseColor).multiplyScalar(dim);
        }
        bayLightsInst.setColorAt(i, _c);
      }
      lightsDirty = true;

      // Spawn the iconic lone drifting pink slip across center floor halfway through Victory Blackout!
      if (!victoryBlackout.loneSlipSpawned && vp >= 0.45) {
        victoryBlackout.loneSlipSpawned = true;
        const idx = slipCursor;
        slipCursor = (slipCursor + 1) % MAX_PINK_SLIPS;
        const ps = pinkSlips[idx];
        ps.active = true;
        ps.settled = false;
        ps.x = -2.2; ps.y = 3.4; ps.z = -12.0;
        ps.vx = 0.72; ps.vy = -0.35; ps.vz = 0.45;
        ps.rx = 0.4; ps.ry = 0.8; ps.rz = 0.2;
      }
    } else {
      // Live dynamic lights for active bays, upper gallery, terrace & shrines
      const p2Pulse = 0.72 + 0.38 * Math.sin(totalElapsed * 7.5);
      const blackoutPulse = 0.32 + 0.45 * Math.abs(Math.sin(totalElapsed * 2.8));
      const wreck = computeDestructionRatio();

      for (let i = 0; i < bayLightsData.length; i++) {
        const ld = bayLightsData[i];
        if (ld.kind === 'bay_canopy' || ld.kind === 'bay_desk' || ld.kind === 'bay_beacon' || ld.kind === 'bay_floor_wash') {
          const bay = bays[ld.bayIndex];
          if (bay.state !== 'active') continue;
          if (phaseProgress > 0.15) {
            // Active bays overload electric emerald-cyan in Phase 2!
            _c.setRGB(0.22 * p2Pulse, 1.75 * p2Pulse, 0.85 * p2Pulse);
          } else if (bay.inCombat && (ld.kind === 'bay_beacon' || ld.kind === 'bay_desk')) {
            // Active challenger bay pulses WorkLink Violet (#7B83EB)!
            const vPulse = 0.85 + 0.55 * Math.sin(totalElapsed * 6.0);
            _c.setRGB(0.55 * vPulse, 0.60 * vPulse, 1.65 * vPulse);
          } else if (thermalBlackoutActive) {
            _c.setRGB(0.18 * blackoutPulse, 1.25 * blackoutPulse, 0.35 * blackoutPulse);
          } else {
            _c.copy(ld.baseColor);
          }
          bayLightsInst.setColorAt(i, _c);
          lightsDirty = true;
        } else if (ld.kind === 'upper') {
          const upperDead = ld.bayIndex < defeatedCount;
          if (upperDead) {
            _c.setHex(0x090c10);
          } else if (phaseProgress > 0.15) {
            _c.setRGB(0.2 * p2Pulse, 1.45 * p2Pulse, 0.7 * p2Pulse);
          } else if (thermalBlackoutActive) {
            _c.setRGB(0.15 * blackoutPulse, 0.95 * blackoutPulse, 0.3 * blackoutPulse);
          } else {
            _c.copy(ld.baseColor);
          }
          bayLightsInst.setColorAt(i, _c);
          lightsDirty = true;
        } else if (ld.kind === 'terrace') {
          const dimFactor = clamp(1 - (defeatedCount / 10) * 0.82, 0.12, 1.0);
          if (phaseProgress > 0.15) {
            _c.setRGB(0.35 * p2Pulse, 1.85 * p2Pulse, 0.65 * p2Pulse);
          } else {
            _c.copy(ld.baseColor).multiplyScalar(dimFactor);
          }
          bayLightsInst.setColorAt(i, _c);
          lightsDirty = true;
        } else if (ld.kind === 'shrine') {
          const sh = shrines[ld.quadrantIndex];
          if (sh && sh.destroyed) {
            _c.setHex(0x0b0e12);
          } else if (sh && sh.spec.id === 'diag-se-ops-alcove' && (wreck >= 0.40 || currentRunNumber >= 6)) {
            const alert = Math.sin(totalElapsed * 10) > 0 ? 1.8 : 0.35;
            _c.setRGB(alert, 0.18 * alert, 0.08 * alert);
          } else if (sh && sh.spec.id === 'diag-ne-qa-boxes' && currentRunNumber >= 10) {
            const rainbow = 0.5 + 0.5 * Math.sin(totalElapsed * 5.0);
            _c.setRGB(0.2 + rainbow * 1.4, 1.35, 1.65 - rainbow * 0.6);
          } else {
            _c.copy(ld.baseColor);
          }
          bayLightsInst.setColorAt(i, _c);
          lightsDirty = true;
        }
      }
    }

    if (lightsDirty && bayLightsInst.instanceColor) {
      bayLightsInst.instanceColor.needsUpdate = true;
    }

    // E. Physics for smashed shrine GPU boxes & Easter props + RGB keyboard wave!
    let easterDirty = false;
    for (let i = 0; i < qaGpuBoxData.length; i++) {
      const b = qaGpuBoxData[i];
      if (!b.active) continue;
      b.vel.y -= 14.5 * safeDt;
      b.pos.x += b.vel.x * safeDt;
      b.pos.y += b.vel.y * safeDt;
      b.pos.z += b.vel.z * safeDt;
      b.rot.x += b.rotVel.x * safeDt;
      b.rot.y += b.rotVel.y * safeDt;
      b.rot.z += b.rotVel.z * safeDt;
      if (b.pos.y <= 0.21) {
        b.pos.y = 0.21;
        b.vel.y = -b.vel.y * 0.34;
        b.vel.x *= 0.72;
        b.vel.z *= 0.72;
        b.rotVel.multiplyScalar(0.62);
        if (Math.abs(b.vel.y) < 0.25 && Math.hypot(b.vel.x, b.vel.z) < 0.18) {
          b.active = false;
        }
      }
      boxesDirty = true;
    }

    for (let i = 0; i < easterPropData.length; i++) {
      const ep = easterPropData[i];
      if (ep.kind === 'rgb_keyboard' && ep.visible && !ep.smashed) {
        // Subtle RGB mechanical keyboard wave in Kyle's QA corner!
        ep.color.setHSL((totalElapsed * 0.35 + i * 0.27) % 1, 0.92, 0.56);
        easterDirty = true;
      }
      if (!ep.smashed) continue;
      ep.vel.y -= 15.0 * safeDt;
      ep.pos.x += ep.vel.x * safeDt;
      ep.pos.y += ep.vel.y * safeDt;
      ep.pos.z += ep.vel.z * safeDt;
      ep.rot.x += ep.rotVel.x * safeDt;
      ep.rot.y += ep.rotVel.y * safeDt;
      ep.rot.z += ep.rotVel.z * safeDt;
      const floorH = Math.max(0.08, ep.scale.y * 0.35);
      if (ep.pos.y <= floorH) {
        ep.pos.y = floorH;
        ep.vel.y = -ep.vel.y * 0.36;
        ep.vel.x *= 0.74;
        ep.vel.z *= 0.74;
        ep.rotVel.multiplyScalar(0.6);
        if (Math.abs(ep.vel.y) < 0.22 && Math.hypot(ep.vel.x, ep.vel.z) < 0.15) {
          ep.smashed = false;
        }
      }
      easterDirty = true;
    }

    if (chairsDirty) syncChairsInstances();
    if (boxesDirty) syncBankerBoxesInstances();
    if (easterDirty) syncEasterPropsInstances();

    // F. Update Scars (cooling embers + Hank wipe fade-out!)
    let scarAlphaDirty = false;
    let scarGlowDirty = false;
    for (let i = 0; i < MAX_SCARS; i++) {
      const sc = scars[i];
      if (!sc.active) continue;
      if (sc.burn < 1 && !sc.wiping) {
        sc.burn = Math.min(1, sc.burn + safeDt * 5);
        scarAlphaArr[i] = sc.alpha * sc.burn;
        scarAlphaDirty = true;
      }
      if (sc.glowTo > sc.glow) {
        sc.glow = Math.min(sc.glowTo, sc.glow + safeDt * 4);
        scarGlowArr[i] = sc.glow;
        scarGlowDirty = true;
        continue;
      }
      sc.glowTo = 0;
      if (sc.wiping) {
        sc.alpha = Math.max(0, sc.alpha - safeDt * 2.4);
        scarAlphaArr[i] = sc.alpha;
        scarAlphaDirty = true;
        if (sc.alpha <= 0.01) {
          sc.active = false;
          sc.wiping = false;
          _m4.makeScale(0, 0, 0);
          scarsDecalInst.setMatrixAt(i, _m4);
          scarsDecalInst.instanceMatrix.needsUpdate = true;
        }
      } else if (sc.type === SCAR_TYPES.wax) {
        // Mirror wax stays gleaming for a long time, very slow subtle fade
        if (sc.alpha > 0.28) {
          sc.alpha = Math.max(0.28, sc.alpha - safeDt * 0.015);
          scarAlphaArr[i] = sc.alpha * sc.burn;
          scarAlphaDirty = true;
        }
      } else if (sc.glow > 0.12) {
        sc.glow = Math.max(0.12, sc.glow - safeDt * 0.18);
        scarGlowArr[i] = sc.glow;
        scarGlowDirty = true;
      }
    }
    if (scarAlphaDirty) scarAlphaAttr.needsUpdate = true;
    if (scarGlowDirty) scarGlowAttr.needsUpdate = true;

    // G. Update Fluttering Pink Slips (aerodynamic leaf-fall + rest on marble)
    let slipsDirty = false;
    for (let i = 0; i < MAX_PINK_SLIPS; i++) {
      const ps = pinkSlips[i];
      if (!ps.active || ps.settled) continue;
      ps.phase += safeDt * 4.2;
      // Gentle terminal velocity + fluttering air drag
      ps.vy = Math.max(-0.95, ps.vy - 1.65 * safeDt);
      ps.vx += Math.sin(ps.phase) * 0.9 * safeDt;
      ps.vz += Math.cos(ps.phase * 0.85) * 0.9 * safeDt;
      ps.vx *= Math.max(0, 1 - 1.15 * safeDt);
      ps.vz *= Math.max(0, 1 - 1.15 * safeDt);

      ps.x += ps.vx * safeDt;
      ps.y += ps.vy * safeDt;
      ps.z += ps.vz * safeDt;
      ps.rx = Math.sin(ps.phase) * 0.65;
      ps.ry += safeDt * 1.4;
      ps.rz = Math.cos(ps.phase * 1.1) * 0.55;

      if (ps.y <= ps.yRest) {
        ps.y = ps.yRest;
        ps.rx = -Math.PI * 0.5;
        ps.rz = 0;
        ps.settled = true;
      }
      _v3.set(ps.x, ps.y, ps.z);
      _e.set(ps.rx, ps.ry, ps.rz, 'YXZ');
      _q.setFromEuler(_e);
      _v3b.set(1, 1, 1);
      _m4.compose(_v3, _q, _v3b);
      pinkSlipsInst.setMatrixAt(i, _m4);
      slipsDirty = true;
    }
    if (slipsDirty) pinkSlipsInst.instanceMatrix.needsUpdate = true;

    // H. Update 3D Ballistic Debris Chunks
    let debrisDirty = false;
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const d = debrisPool[i];
      if (!d.active || d.settled) continue;
      d.vy -= 16.0 * safeDt;
      d.x += d.vx * safeDt;
      d.y += d.vy * safeDt;
      d.z += d.vz * safeDt;
      d.rx += d.vrx * safeDt;
      d.ry += d.vry * safeDt;
      d.rz += d.vrz * safeDt;

      if (d.y <= 0.07) {
        d.y = 0.07;
        d.vy = -d.vy * 0.35;
        d.vx *= 0.68;
        d.vz *= 0.68;
        d.vrx *= 0.55; d.vry *= 0.55; d.vrz *= 0.55;
        if (Math.abs(d.vy) < 0.25 && Math.hypot(d.vx, d.vz) < 0.16) {
          d.settled = true;
        }
      }
      _v3.set(d.x, d.y, d.z);
      _e.set(d.rx, d.ry, d.rz, 'YXZ');
      _q.setFromEuler(_e);
      _v3b.set(d.sx, d.sy, d.sz);
      _m4.compose(_v3, _q, _v3b);
      debrisShardsInst.setMatrixAt(i, _m4);
      debrisDirty = true;
    }
    if (debrisDirty) debrisShardsInst.instanceMatrix.needsUpdate = true;

    // I. Update Micro-Sparkles + Breaker Panel Fault Arcs when wreck climbs toward Hank threshold!
    breakerSparkCooldown -= safeDt;
    if (!victoryBlackout.active && computeDestructionRatio() >= 0.35 && breakerSparkCooldown <= 0) {
      const ops = shrines[2]; // SE Hank Ops Alcove
      if (ops && !ops.destroyed) {
        spawnSpark(ops.pos.x, 1.15, ops.pos.z, (Math.sin(totalElapsed * 13)) * 1.4, 1.9, (Math.cos(totalElapsed * 17)) * 1.4, 0xff5522, 0.42, 1.15);
      }
      breakerSparkCooldown = computeDestructionRatio() >= 0.55 ? 0.28 : 0.75;
    }

    let sparksDirty = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const sp = sparksPool[i];
      if (!sp.active) continue;
      sp.age += safeDt;
      if (sp.age >= sp.life) {
        sp.active = false;
        _m4.makeScale(0, 0, 0);
        sparksInst.setMatrixAt(i, _m4);
        sparksDirty = true;
        continue;
      }
      sp.vy -= 5.8 * safeDt;
      sp.x += sp.vx * safeDt;
      sp.y = Math.max(0.05, sp.y + sp.vy * safeDt);
      sp.z += sp.vz * safeDt;
      const t = 1 - sp.age / sp.life;
      _v3.set(sp.x, sp.y, sp.z);
      _q.setFromAxisAngle(_up, sp.age * 9.0);
      _v3b.setScalar(sp.scale * t);
      _m4.compose(_v3, _q, _v3b);
      sparksInst.setMatrixAt(i, _m4);
      sparksDirty = true;
    }
    if (sparksDirty) sparksInst.instanceMatrix.needsUpdate = true;

    // J. Throttled repaint of Ops/QA dynamic readout screen when destruction changes
    opsPaintCooldown -= safeDt;
    if (opsMonitorDirty && opsPaintCooldown <= 0 && !victoryBlackout.active) {
      opsMonitorDirty = false;
      opsPaintCooldown = 0.5;
      const r = computeDestructionRatio();
      monitorAtlas.paintPanel(11, 'active', null, { runNumber: currentRunNumber, destructionRatio: r });
      signageAtlas.paintShrinePlaque('south', currentRunNumber, r);
    }
  }

  function onPhaseChange(phase, progress = 1) {
    const prev = currentPhase;
    currentPhase = phase === 2 ? 2 : 1;
    phaseProgress = clamp(progress, 0, 1);

    if (currentPhase === 2 && prev !== 2) {
      // Switch all still-active workstation monitors to 135kW THERMAL OVERCLOCK alert!
      for (let i = 0; i < bays.length; i++) {
        if (bays[i].state === 'active') {
          monitorAtlas.paintPanel(i, 'overclock', bays[i].spec, { pulse: totalElapsed });
        }
      }
      monitorAtlas.paintPanel(10, 'overclock', null, { pulse: totalElapsed });
      // Spawn dramatic spiderweb obsidian fracture right under Mercer's shattered chair!
      spawnScar(SCAR_TYPES.crack, 0, 0, 3.6, 0.45, { glow: 1.0 });
      spawnDebrisBurst(0, 0.6, 0, 14, 0x1a2028, 1.3);
    } else if (currentPhase === 1 && prev !== 1) {
      for (let i = 0; i < bays.length; i++) {
        if (bays[i].state === 'active') {
          monitorAtlas.paintPanel(i, 'active', bays[i].spec, { thermalBlackout: thermalBlackoutActive });
        }
      }
      monitorAtlas.paintPanel(10, 'active', null, { thermalBlackout: thermalBlackoutActive });
    }
  }

  function onEmployeeDefeated(empInfo, newDefeatedCount) {
    const idx = empInfo && typeof empInfo.index === 'number'
      ? (empInfo.index >= 1 && empInfo.index <= 10 ? empInfo.index - 1 : empInfo.index)
      : (typeof newDefeatedCount === 'number' ? newDefeatedCount - 1 : defeatedCount);
    const empId = empInfo && (empInfo.id || empInfo.employeeId);
    triggerOfficeDim(idx, empId, { duration: 0.9 });

    // Drop revoked badge scar + pink slips where they fell (if pos provided)
    if (empInfo && empInfo.pos) {
      const ex = empInfo.pos.x ?? empInfo.pos[0] ?? 0;
      const ez = empInfo.pos.z ?? empInfo.pos[2] ?? 0;
      spawnScar(SCAR_TYPES.badge, ex, ez, 1.25, totalElapsed * 0.9);
      spawnPinkSlipBurst(ex, 1.3, ez, 5, 2.3);
    }
  }

  function onImpact(evt = {}) {
    const x = evt.x ?? (evt.pos && evt.pos.x) ?? 0;
    const z = evt.z ?? (evt.pos && evt.pos.z) ?? 0;
    const radius = evt.radius ?? 2.2;
    const power = evt.power ?? 1.0;
    const kind = String(evt.kind || 'slam').toLowerCase();
    const yaw = (evt.dirX || evt.dirZ) ? Math.atan2(evt.dirX || 0, evt.dirZ || 0) : totalElapsed * 1.3;

    // 1. Smart 24-attack scar router — every P1/P2 signature move leaves its distinct battle mark!
    if (kind.includes('coolant') || kind.includes('puddle') || kind.includes('monolith')) {
      spawnScar(SCAR_TYPES.coolant, x, z, Math.max(1.5, radius * 0.72), yaw, { glow: 1.0 });
    } else if (kind.includes('laser') || kind.includes('beam') || kind.includes('skybeam') || kind.includes('prism') || kind.includes('blink')) {
      spawnScar(SCAR_TYPES.laser, x, z, Math.max(1.4, radius * 0.85), yaw, { glow: 1.0 });
    } else if (kind.includes('glass') || kind.includes('shatter') || kind.includes('wafer') || kind.includes('discus')) {
      spawnScar(SCAR_TYPES.glass, x, z, Math.max(1.4, radius * 0.75), yaw);
      spawnDebrisBurst(x, 0.6, z, 10, kind.includes('wafer') ? 0xf5b841 : 0xc8eeff, Math.min(1.5, power));
    } else if (kind.includes('drift') || kind.includes('skid') || kind.includes('spin') || kind.includes('cleave')) {
      spawnScar(SCAR_TYPES.skid, x, z, Math.max(1.2, radius * 0.68), yaw, { alpha: 0.68 });
    } else if (kind.includes('grab') || kind.includes('pink_slip') || kind.includes('reorg')) {
      spawnScar(SCAR_TYPES.badge, x, z, Math.max(1.3, radius * 0.65), yaw);
      spawnScar(SCAR_TYPES.crack, x, z, Math.max(1.4, radius * 0.62), yaw + 0.5, { glow: 0.8 });
      spawnPinkSlipBurst(x, 1.25, z, 8, 3.1);
    } else if (kind.includes('quake') || kind.includes('rack') || kind.includes('heavy') || kind.includes('supernova') || kind.includes('oven') || kind.includes('meteor') || kind.includes('hockey') || power >= 1.35) {
      spawnScar(SCAR_TYPES.crack, x, z, Math.max(1.8, radius * 0.78), yaw, { glow: 0.9 });
      spawnScar(SCAR_TYPES.scorch, x, z, Math.max(1.4, radius * 0.62), yaw + 0.7, { glow: 1.0 });
      spawnDebrisBurst(x, 0.35, z, 9, kind.includes('oven') ? 0xff7030 : 0x1b222c, Math.min(1.5, power));
    } else {
      spawnScar(SCAR_TYPES.scorch, x, z, Math.max(1.2, radius * 0.62), yaw, { glow: 0.85 });
      if (power >= 0.85) spawnDebrisBurst(x, 0.25, z, 5, 0x202730, power);
    }

    // 2. Shockwave re-lifts nearby settled pink slips (or sucks inward on Fan Maelstrom!)
    const isSuction = kind.includes('maelstrom') || kind.includes('suction');
    const liftR2 = (radius + (isSuction ? 8.0 : 3.5)) * (radius + (isSuction ? 8.0 : 3.5));
    for (let i = 0; i < MAX_PINK_SLIPS; i++) {
      const ps = pinkSlips[i];
      if (!ps.active) continue;
      const dx = ps.x - x;
      const dz = ps.z - z;
      const d2 = dx * dx + dz * dz;
      if (d2 <= liftR2) {
        const d = Math.sqrt(d2) || 0.5;
        ps.settled = false;
        const dirSign = isSuction ? -1 : 1;
        ps.vx += (dx / d) * 3.4 * power * dirSign;
        ps.vy += (2.1 + (i % 3) * 0.4) * Math.min(1.4, power);
        ps.vz += (dz / d) * 3.4 * power * dirSign;
      }
    }

    // 3. Damage diagonal Easter-egg shrines if impact reaches them
    for (let i = 0; i < shrines.length; i++) {
      const sh = shrines[i];
      if (sh.destroyed) continue;
      const dx = sh.pos.x - x;
      const dz = sh.pos.z - z;
      const reach = radius + sh.spec.radius;
      if (dx * dx + dz * dz <= reach * reach) {
        damageShrine(sh, 38 * power, { x, z }, { x: dx, z: dz });
      }
    }
  }

  function onRunChange(runNumber) {
    currentRunNumber = Math.max(1, Math.floor(runNumber || 1));
    thermalBlackoutActive = currentRunNumber === 5;
    for (let p = 0; p < 4; p++) {
      signageAtlas.paintPoster(p, currentRunNumber);
    }
    signageAtlas.paintShrinePlaque('north', currentRunNumber, computeDestructionRatio());
    signageAtlas.paintShrinePlaque('south', currentRunNumber, computeDestructionRatio());
    monitorAtlas.paintPanel(11, 'active', null, { runNumber: currentRunNumber, destructionRatio: computeDestructionRatio() });
  }

  function reset(opts = {}) {
    const keepScars = Boolean(opts.keepScars);
    if (opts.runNumber) currentRunNumber = Math.max(1, Math.floor(opts.runNumber));

    victoryBlackout.active = false;
    victoryBlackout.timer = 0;
    victoryBlackout.loneSlipSpawned = false;
    currentPhase = 1;
    phaseProgress = 0;
    prevBossX = null;
    prevBossZ = null;

    if (!keepScars) {
      defeatedCount = 0;
      destroyedPropIds.clear();
      majorDestroyedIds.clear();
      easterEggsFound.clear();
      externalDestructionRatio = -1;
      glassBrokenCount = 0;
      scorchCount = 0;
      coolantSpillsCount = 0;
      scarsEverSpawned = 0;
      pinkSlipsDroppedCount = 0;
      hazardsClearedCount = 0;
      spareJacketActive = false;
      spareJacketClaimed = false;
      chandelierDropped = false;

      // Restore all 10 mezzanine bays
      for (let i = 0; i < bays.length; i++) {
        const bay = bays[i];
        bay.state = 'active';
        bay.dimTimer = 0;
        bay.screenPhase = 'active';
        bay.papersSpawned = false;
        bay.badgeRevokedPainted = false;
        const ch = chairsData[bay.chairIdx];
        ch.curOffset = 0;
        ch.curYawOffset = 0;
        const box = bankerBoxData[bay.boxIdx];
        box.visible = false;
        box.dropT = 0;
        box.active = false;
      }

      // Restore 4 Easter-egg shrines
      for (let i = 0; i < shrines.length; i++) {
        shrines[i].hp = shrines[i].maxHp;
        shrines[i].destroyed = false;
      }
      for (let i = 0; i < qaGpuBoxData.length; i++) {
        const b = qaGpuBoxData[i];
        b.pos.copy(b.targetPos);
        b.vel.set(0, 0, 0);
        b.rot.set(0, b.yaw, 0);
        b.rotVel.set(0, 0, 0);
        b.active = false;
        b.visible = true;
      }
      for (let i = 0; i < bays.length; i++) bays[i].inCombat = false;
      for (let i = 0; i < easterPropData.length; i++) {
        const ep = easterPropData[i];
        ep.pos.copy(ep.basePos);
        ep.vel.set(0, 0, 0);
        ep.rotVel.set(0, 0, 0);
        ep.smashed = false;
        ep.visible = ep.kind !== 'spare_jacket';
      }

      // Clear all battle scars, pink slips, debris, sparkles
      _m4.makeScale(0, 0, 0);
      for (let i = 0; i < MAX_SCARS; i++) {
        scars[i].active = false;
        scars[i].wiping = false;
        scarAlphaArr[i] = 0;
        scarsDecalInst.setMatrixAt(i, _m4);
      }
      scarAlphaAttr.needsUpdate = true;
      scarsDecalInst.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < MAX_PINK_SLIPS; i++) {
        pinkSlips[i].active = false;
        pinkSlipsInst.setMatrixAt(i, _m4);
      }
      pinkSlipsInst.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < MAX_DEBRIS; i++) {
        debrisPool[i].active = false;
        debrisShardsInst.setMatrixAt(i, _m4);
      }
      debrisShardsInst.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < MAX_SPARKS; i++) {
        sparksPool[i].active = false;
        sparksInst.setMatrixAt(i, _m4);
      }
      sparksInst.instanceMatrix.needsUpdate = true;

      paintAllInitialCanvases();
      syncChairsInstances();
      syncBankerBoxesInstances();
      syncEasterPropsInstances();
    }
  }

  function dispose() {
    for (let i = 0; i < unsubscribers.length; i++) {
      try { unsubscribers[i](); } catch (_) {}
    }
    for (let i = 0; i < ownedGeos.length; i++) ownedGeos[i].dispose();
    for (let i = 0; i < ownedMats.length; i++) ownedMats[i].dispose();
    for (let i = 0; i < ownedTexs.length; i++) ownedTexs[i].dispose();
  }

  // Named anchors merged into arenaManager.getAnchors()
  const anchors = {
    qaShrineNE: { pos: [11.2, 1.8, -11.2], lookAt: [13.8, 0.8, -13.8] },
    complianceShrineNW: { pos: [-11.2, 1.8, -11.2], lookAt: [-13.8, 0.8, -13.8] },
    opsAlcoveSE: { pos: [11.2, 1.8, 11.2], lookAt: [13.8, 0.8, 13.8] },
    goldenSpatulaSW: { pos: [-11.2, 1.8, 11.2], lookAt: [-13.8, 1.1, 13.8] },
  };
  for (let i = 0; i < bays.length; i++) {
    anchors[`mezzanineBay0${i + 1}`] = {
      pos: bays[i].focusCamPos.slice(),
      lookAt: bays[i].focusLookAt.slice(),
    };
  }

  let defeatModeVal = 0;
  function setVictoryMode(v = 1) {
    if (v > 0.5 && !victoryBlackout.active) {
      triggerVictoryBlackout(2.6);
    } else if (v <= 0.1 && victoryBlackout.active) {
      victoryBlackout.active = false;
      victoryBlackout.timer = 0;
    }
  }
  function setDefeatMode(d = 1) {
    defeatModeVal = clamp(Number(d) || 0, 0, 1);
    if (defeatModeVal > 0.5) {
      for (let i = 0; i < bays.length; i++) {
        if (bays[i].state === 'active') {
          monitorAtlas.paintPanel(i, 'revoked', bays[i].spec);
        }
      }
    }
  }
  function setPhase2Progress(t = 0) {
    const p = clamp(Number(t) || 0, 0, 1);
    onPhaseChange(p >= 0.5 ? 2 : 1, p);
  }

  const hooks = {
    triggerOfficeDim,
    setDefeatedCount,
    getBayFocusPoint,
    triggerVictoryBlackout,
    setVictoryMode,
    setDefeatMode,
    setPhase2Progress,
    getDestructionStats,
    getStats: getDestructionStats,
    spawnScar,
    clearScarsInRadius,
    spawnPinkSlipBurst,
    spawnDebrisBurst,
    triggerChandelierCrash,
    activateSpareJacketPickup,
    recordExternalPropDestroyed: recordPropDestroyed,
    setExternalDestructionStats(stats = {}) {
      if (typeof stats.destructionRatio === 'number') externalDestructionRatio = stats.destructionRatio;
      if (typeof stats.totalProps === 'number' && stats.totalProps > 0) totalExternalProps = stats.totalProps;
      if (typeof stats.glassBroken === 'number') glassBrokenCount = Math.max(glassBrokenCount, stats.glassBroken);
      opsMonitorDirty = true;
    },
    SCAR_TYPES,
  };

  return {
    id: ZONE_ID,
    name: ZONE_NAME,
    group,
    destructibles,
    anchors,
    hooks,
    // Expose primary methods at top-level too so both zone.triggerOfficeDim() & zone.hooks.triggerOfficeDim() work!
    triggerOfficeDim,
    setDefeatedCount,
    getBayFocusPoint,
    triggerVictoryBlackout,
    setVictoryMode,
    setDefeatMode,
    setPhase2Progress,
    getDestructionStats,
    getStats: getDestructionStats,
    spawnScar,
    clearScarsInRadius,
    spawnPinkSlipBurst,
    spawnDebrisBurst,
    update,
    onPhaseChange,
    onPhase2(active) { onPhaseChange(active ? 2 : 1, active ? 1 : 0); },
    onEmployeeArrive() {},
    onEmployeeDefeated,
    onPropDestroyed(ev) { recordPropDestroyed(ev && (ev.propId || ev.id), ev && ev.kind); },
    onImpact,
    onBossHit() {},
    onRunChange,
    reset,
    dispose,
  };
}

// Dual-contract compatibility: supports BOTH `createZone(ctx)` AND `default { id, name, props, buildVisuals }`
createZone.id = ZONE_ID;
createZone.zoneName = ZONE_NAME;
createZone.props = ZONE_PROPS;
createZone.buildVisuals = createZone;

export const ZONE = {
  id: ZONE_ID,
  name: ZONE_NAME,
  props: ZONE_PROPS,
  buildVisuals: createZone,
};

export default createZone;
