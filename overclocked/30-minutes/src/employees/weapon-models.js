/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Bespoke 3D Employee Weapons, Trails & Deployables
 * Owner: Session 54 (@employees) — paired with Session 57's src/employees/visual-rig.js
 *
 * Pure Native ES Module (.js) — zero build step, zero external assets, zero real trademarks.
 * Implements all 13 iconic hero weapons from notes/employee-appearance-bible.md,
 * zero-GC dynamic ribbon swing trails, and world-space deployable combat props.
 *
 * Exports:
 *   - resolveEmployeeWeaponKey(idOrDef) -> 'emp-01'..'emp-13'
 *   - createEmployeeWeapon(THREE_or_empId, maybeEmpId, visualSpec)
 *   - createWeaponRibbonTrail(THREE_or_opts, maybeOpts)
 *   - createDeployableProp(THREE_or_type, maybeType, maybeOptions)
 */

import * as DEFAULT_THREE from 'three';

const ALIAS_TO_KEY = Object.freeze({
  '1': 'emp-01',
  '01': 'emp-01',
  'emp-01': 'emp-01',
  'emp_01': 'emp-01',
  'emp-01-devon': 'emp-01',
  'emp_01_devon': 'emp-01',
  devon: 'emp-01',

  '2': 'emp-02',
  '02': 'emp-02',
  'emp-02': 'emp-02',
  'emp_02': 'emp-02',
  'emp-02-chloe': 'emp-02',
  'emp_02_chloe': 'emp-02',
  chloe: 'emp-02',

  '3': 'emp-03',
  '03': 'emp-03',
  'emp-03': 'emp-03',
  'emp_03': 'emp-03',
  'emp-03-marcus': 'emp-03',
  'emp_03_marcus': 'emp-03',
  marcus: 'emp-03',

  '4': 'emp-04',
  '04': 'emp-04',
  'emp-04': 'emp-04',
  'emp_04': 'emp-04',
  'emp-04-priya': 'emp-04',
  'emp_04_priya': 'emp-04',
  priya: 'emp-04',

  '5': 'emp-05',
  '05': 'emp-05',
  'emp-05': 'emp-05',
  'emp_05': 'emp-05',
  'emp-05-toby': 'emp-05',
  'emp_05_toby': 'emp-05',
  toby: 'emp-05',

  '6': 'emp-06',
  '06': 'emp-06',
  'emp-06': 'emp-06',
  'emp_06': 'emp-06',
  'emp-06-elena': 'emp-06',
  'emp_06_elena': 'emp-06',
  elena: 'emp-06',

  '7': 'emp-07',
  '07': 'emp-07',
  'emp-07': 'emp-07',
  'emp_07': 'emp-07',
  'emp-07-darius': 'emp-07',
  'emp_07_darius': 'emp-07',
  darius: 'emp-07',

  '8': 'emp-08',
  '08': 'emp-08',
  'emp-08': 'emp-08',
  'emp_08': 'emp-08',
  'emp-08-sora': 'emp-08',
  'emp_08_sora': 'emp-08',
  sora: 'emp-08',

  '9': 'emp-09',
  '09': 'emp-09',
  'emp-09': 'emp-09',
  'emp_09': 'emp-09',
  'emp-09-gideon': 'emp-09',
  'emp_09_gideon': 'emp-09',
  gideon: 'emp-09',

  '10': 'emp-10',
  'emp-10': 'emp-10',
  'emp_10': 'emp-10',
  'emp-10-maren': 'emp-10',
  'emp_10_maren': 'emp-10',
  maren: 'emp-10',

  '11': 'emp-11',
  'emp-11': 'emp-11',
  'emp_11': 'emp-11',
  'emp-11-auditor': 'emp-11',
  'emp_11_auditor': 'emp-11',
  auditor: 'emp-11',
  quinn: 'emp-11',
  vera: 'emp-11',

  '12': 'emp-12',
  'emp-12': 'emp-12',
  'emp_12': 'emp-12',
  'emp-12-hank': 'emp-12',
  'emp_12_hank': 'emp-12',
  hank: 'emp-12',

  '13': 'emp-13',
  'emp-13': 'emp-13',
  'emp_13': 'emp-13',
  'emp-13-kyle': 'emp-13',
  'emp_13_kyle': 'emp-13',
  kyle: 'emp-13',
});

export function resolveEmployeeWeaponKey(idOrDef) {
  if (idOrDef == null) return 'emp-01';
  if (typeof idOrDef === 'number') {
    const idx = Math.max(1, Math.min(13, Math.round(idOrDef)));
    return `emp-${String(idx).padStart(2, '0')}`;
  }
  if (typeof idOrDef === 'object') {
    if (idOrDef.id) return resolveEmployeeWeaponKey(idOrDef.id);
    if (idOrDef.index || idOrDef.order) return resolveEmployeeWeaponKey(idOrDef.index || idOrDef.order);
    if (idOrDef.name) return resolveEmployeeWeaponKey(idOrDef.name);
    return 'emp-01';
  }
  const raw = String(idOrDef).trim().toLowerCase();
  if (ALIAS_TO_KEY[raw]) return ALIAS_TO_KEY[raw];
  const m = raw.match(/emp[-_]?(\d{1,2})/);
  if (m) return `emp-${m[1].padStart(2, '0')}`;
  for (const [k, v] of Object.entries(ALIAS_TO_KEY)) {
    if (k.length >= 4 && raw.includes(k)) return v;
  }
  return 'emp-01';
}

function isThreeLike(obj) {
  return Boolean(obj && typeof obj === 'object' && obj.Group && obj.Mesh && obj.Vector3);
}

// ============================================================================
// SHARED PROCEDURAL CANVAS TEXTURE CACHE (Zero External Assets, Low Memory)
// ============================================================================
const TEXTURE_CACHE = new Map();

function makeCanvasTexture(THREE, cacheKey, width, height, drawFn) {
  if (TEXTURE_CACHE.has(cacheKey)) return TEXTURE_CACHE.get(cacheKey);
  if (typeof document === 'undefined' || !document.createElement) return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    drawFn(ctx, width, height);
    const tex = new THREE.CanvasTexture(canvas);
    if ('SRGBColorSpace' in THREE && 'colorSpace' in tex) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    TEXTURE_CACHE.set(cacheKey, tex);
    return tex;
  } catch {
    return null;
  }
}

function getBadgeTexture(THREE) {
  return makeCanvasTexture(THREE, 'tex_devon_badge', 128, 192, (ctx, w, h) => {
    ctx.fillStyle = '#0d1514';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#00e676';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#07140d';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('INTERN', 28, 23);
    ctx.strokeStyle = '#00e676';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 48, 92, 74);
    ctx.fillStyle = '#1d332b';
    ctx.fillRect(22, 52, 84, 66);
    ctx.fillStyle = '#d8a684';
    ctx.beginPath();
    ctx.arc(64, 78, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#243038';
    ctx.fillRect(42, 96, 44, 20);
    ctx.fillStyle = '#e2f5ea';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('TEMP #9482', 20, 146);
    for (let x = 16; x < 112; x += 5) {
      ctx.fillStyle = x % 10 === 0 ? '#00e676' : '#a7f3d0';
      ctx.fillRect(x, 158, (x % 3) + 1, 22);
    }
  });
}

function getTabletGridTexture(THREE) {
  return makeCanvasTexture(THREE, 'tex_chloe_tablet', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0d151d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.24)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= w; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 46, 184, 156);
    ctx.beginPath();
    ctx.moveTo(44, 180);
    ctx.bezierCurveTo(95, 50, 165, 210, 212, 68);
    ctx.strokeStyle = '#38f9d7';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const [hx, hy] of [[36, 46], [220, 46], [36, 202], [220, 202]]) {
      ctx.fillRect(hx - 5, hy - 5, 10, 10);
    }
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('FRAME 01 // GRID 8PX', 40, 32);
  });
}

function getRoadmapShieldTexture(THREE) {
  return makeCanvasTexture(THREE, 'tex_toby_roadmap', 256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#121b24';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e2c3a';
    ctx.fillRect(0, 0, w, 58);
    ctx.fillStyle = '#4cff1a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Q4 ROADMAP', 22, 37);
    // Vertical quarter gridlines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 2;
    for (let x = 24; x < w; x += 52) {
      ctx.beginPath();
      ctx.moveTo(x, 62);
      ctx.lineTo(x, h - 18);
      ctx.stroke();
    }
    // Horizontal Gantt bars
    const bars = [
      [26, 86, 125, '#22c55e', 'P0 ALIGN'],
      [68, 136, 146, '#00e5ff', 'SYNERGY'],
      [42, 186, 170, '#f59e0b', 'BLOCKED'],
      [92, 236, 132, '#4cff1a', 'SPRINT 9'],
      [30, 286, 158, '#ef4444', 'SCOPE CREEP'],
      [74, 336, 148, '#22c55e', 'SHIP Q4'],
      [46, 386, 180, '#f59e0b', 'RE-ORG'],
      [84, 436, 140, '#38bdf8', 'DECK V14'],
    ];
    for (const [bx, by, bw, col, lbl] of bars) {
      ctx.fillStyle = col;
      ctx.fillRect(bx, by, bw, 28);
      ctx.fillStyle = '#091118';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(lbl, bx + 8, by + 19);
    }
    ctx.strokeStyle = '#4cff1a';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  });
}

function getServerBladeTexture(THREE) {
  return makeCanvasTexture(THREE, 'tex_priya_server', 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#151920';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    // Drive bays & vents
    for (let x = 16; x < 180; x += 26) {
      ctx.fillStyle = '#0b0e13';
      ctx.fillRect(x, 18, 20, 92);
      ctx.fillStyle = x % 52 === 0 ? '#00f5a0' : '#ffaa22';
      ctx.fillRect(x + 4, 24, 12, 5);
    }
    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('1U-NODE', 186, 46);
    ctx.fillStyle = '#4cff1a';
    ctx.fillText('99.99%', 186, 74);
  });
}

function getWaferDieTexture(THREE) {
  return makeCanvasTexture(THREE, 'tex_gideon_wafer', 256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#c89b3c');
    grad.addColorStop(0.38, '#e6c25b');
    grad.addColorStop(0.66, '#38e89e');
    grad.addColorStop(1, '#b88628');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(12, 26, 20, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(76, 255, 26, 0.35)';
    for (let y = 6; y < h; y += 24) {
      for (let x = 6; x < w; x += 24) {
        if ((x + y) % 48 === 0) ctx.fillRect(x, y, 12, 12);
      }
    }
  });
}

function getPolicyBinderTexture(THREE) {
  return makeCanvasTexture(THREE, 'tex_quinn_binder', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5c1424';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#f8e7b5';
    ctx.font = 'bold 26px serif';
    ctx.fillText('COMPLIANCE', 36, 94);
    ctx.fillText('POLICY', 72, 134);
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = '#ff4d6d';
    ctx.fillText('REV 9 // 1,400 PP', 36, 178);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(46, 198, w - 92, 6);
  });
}

function getBreakerPanelTexture(THREE) {
  return makeCanvasTexture(THREE, 'tex_hank_breaker', 256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#252b33';
    ctx.fillRect(0, 0, w, h);
    // Yellow/black HV hazard chevron frame
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillRect(0, h - 24, w, 24);
    ctx.fillStyle = '#111827';
    for (let x = -24; x < w + 24; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 16, 0);
      ctx.lineTo(x + 4, 24);
      ctx.lineTo(x - 12, 24);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, h - 24);
      ctx.lineTo(x + 16, h - 24);
      ctx.lineTo(x + 4, h);
      ctx.lineTo(x - 12, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('480V MAIN', 54, 68);
    ctx.fillStyle = '#11151b';
    ctx.fillRect(28, 92, w - 56, 224);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 92, w - 56, 224);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('FACILITIES OPS', 68, 344);
  });
}

function getKeyboardTopTexture(THREE) {
  return makeCanvasTexture(THREE, 'tex_kyle_keyboard', 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#14171d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#00f5a0';
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    const cols = ['#00f5a0', '#00e5ff', '#a855f7', '#4cff1a', '#ff4d94'];
    const rows = 5;
    const keyH = 19;
    for (let r = 0; r < rows; r++) {
      let x = 10;
      const y = 10 + r * (keyH + 3);
      while (x < w - 16) {
        const isSpace = r === 4 && x > 68 && x < 164;
        const kw = isSpace ? 86 : r === 0 && x === 10 ? 22 : 16;
        if (x + kw > w - 10) break;
        ctx.fillStyle = '#242933';
        ctx.fillRect(x, y, kw - 2, keyH - 2);
        ctx.strokeStyle = cols[(r + Math.floor(x / 32)) % cols.length];
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 1, y + 1, kw - 4, keyH - 4);
        x += kw + 1;
      }
    }
  });
}

function getWetFloorTexture(THREE) {
  return makeCanvasTexture(THREE, 'tex_wet_floor', 128, 192, (ctx, w, h) => {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('CAUTION', 18, 42);
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('WET FLOOR', 16, 70);
    // Slipping stick figure icon
    ctx.beginPath();
    ctx.arc(64, 102, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 114);
    ctx.lineTo(54, 140);
    ctx.lineTo(36, 152);
    ctx.moveTo(54, 140);
    ctx.lineTo(82, 154);
    ctx.stroke();
    ctx.font = 'bold 13px monospace';
    ctx.fillText('NO ROLLING', 22, 178);
  });
}

// ============================================================================
// ZERO-GC WEAPON SWING RIBBON TRAIL
// ============================================================================
export function createWeaponRibbonTrail(THREE_or_opts, maybeOpts) {
  const THREE = isThreeLike(THREE_or_opts) ? THREE_or_opts : DEFAULT_THREE;
  const opts = isThreeLike(THREE_or_opts) ? maybeOpts || {} : THREE_or_opts || {};

  const maxSegments = Math.max(4, Math.min(32, opts.maxSegments || 14));
  const vertexCount = (maxSegments + 1) * 2;
  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const indices = [];

  for (let i = 0; i < maxSegments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  const colAttr = new THREE.BufferAttribute(colors, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  colAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('color', colAttr);
  geo.setIndex(indices);

  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: opts.opacity ?? 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.name = opts.name || 'weapon_ribbon_trail';

  const cStart = new THREE.Color(opts.color ?? 0x4cff1a);
  const cEnd = new THREE.Color(opts.colorEnd ?? opts.color ?? 0x00e5ff);
  const tmpColor = new THREE.Color();
  const historyTip = Array.from({ length: maxSegments + 1 }, () => new THREE.Vector3());
  const historyBase = Array.from({ length: maxSegments + 1 }, () => new THREE.Vector3());
  let sampleCount = 0;
  let fadeTimer = 0;

  function reset() {
    sampleCount = 0;
    fadeTimer = 0;
    mesh.visible = false;
  }

  function setColor(hex, hexEnd) {
    cStart.set(hex);
    if (hexEnd !== undefined) cEnd.set(hexEnd);
    else cEnd.copy(cStart);
  }

  function sample(tipWorld, baseWorld, active, dt = 1 / 60) {
    if (!active) {
      if (sampleCount > 0) {
        fadeTimer += dt;
        mat.opacity = Math.max(0, (opts.opacity ?? 0.72) * (1 - fadeTimer / 0.16));
        if (fadeTimer >= 0.16) reset();
      }
      return;
    }

    fadeTimer = 0;
    mat.opacity = opts.opacity ?? 0.72;

    // Shift ring history without allocations
    const limit = Math.min(sampleCount, maxSegments);
    for (let i = limit; i > 0; i--) {
      historyTip[i].copy(historyTip[i - 1]);
      historyBase[i].copy(historyBase[i - 1]);
    }
    historyTip[0].copy(tipWorld);
    historyBase[0].copy(baseWorld);
    sampleCount = Math.min(sampleCount + 1, maxSegments + 1);

    if (sampleCount < 2) {
      mesh.visible = false;
      return;
    }

    mesh.visible = true;
    for (let i = 0; i <= maxSegments; i++) {
      const idx = Math.min(i, sampleCount - 1);
      const t = i / maxSegments;
      const alpha = (1 - t) * (1 - t);
      tmpColor.copy(cStart).lerp(cEnd, t).multiplyScalar(alpha);

      const vTip = i * 6;
      const vBase = vTip + 3;
      positions[vTip] = historyTip[idx].x;
      positions[vTip + 1] = historyTip[idx].y;
      positions[vTip + 2] = historyTip[idx].z;
      positions[vBase] = historyBase[idx].x;
      positions[vBase + 1] = historyBase[idx].y;
      positions[vBase + 2] = historyBase[idx].z;

      colors[vTip] = tmpColor.r;
      colors[vTip + 1] = tmpColor.g;
      colors[vTip + 2] = tmpColor.b;
      colors[vBase] = tmpColor.r * 0.45;
      colors[vBase + 1] = tmpColor.g * 0.45;
      colors[vBase + 2] = tmpColor.b * 0.45;
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }

  function dispose() {
    geo.dispose();
    mat.dispose();
  }

  return { mesh, sample, setColor, reset, dispose };
}

// ============================================================================
// MATERIAL & SOCKET HELPERS
// ============================================================================
function stdMat(THREE, params, trackList) {
  const m = new THREE.MeshStandardMaterial(params);
  if (trackList) trackList.push(m);
  return m;
}

function addMesh(THREE, parent, geo, mat, pos, rot, trackGeos) {
  const mesh = new THREE.Mesh(geo, mat);
  if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  parent.add(mesh);
  if (trackGeos) trackGeos.push(geo);
  return mesh;
}

function addMarker(THREE, parent, x, y, z, name) {
  const m = new THREE.Object3D();
  m.position.set(x, y, z);
  m.name = name;
  parent.add(m);
  return m;
}

// ============================================================================
// BESPOKE BUILDERS FOR ALL 13 EMPLOYEES
// Origin (0,0,0) = palm grip inside weaponSocketR / weaponSocketL; blade extends along +Y
// ============================================================================

function buildDevonWhip(THREE, geos, mats) {
  const rightMesh = new THREE.Group();
  rightMesh.name = 'weapon_emp01_lanyard_whip';

  const metalMat = stdMat(THREE, { color: 0xb0bac6, metalness: 0.85, roughness: 0.25 }, mats);
  const strapMat = stdMat(
    THREE,
    { color: 0x00d97e, emissive: 0x00994d, emissiveIntensity: 0.55, roughness: 0.45 },
    mats
  );
  const badgeTex = getBadgeTexture(THREE);
  const badgeMat = stdMat(
    THREE,
    {
      color: badgeTex ? 0xffffff : 0x00e676,
      map: badgeTex || null,
      emissive: 0x00cc66,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    },
    mats
  );

  // Retractable reel handle
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.032, 0.032, 0.09, 10), metalMat, [0, 0, 0], [0, 0, Math.PI / 2], geos);
  // Articulated 7-segment lanyard whip lash
  const segments = [];
  let prev = rightMesh;
  for (let i = 0; i < 7; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(0, i === 0 ? 0.04 : 0.145, 0);
    prev.add(pivot);
    addMesh(
      THREE,
      pivot,
      new THREE.BoxGeometry(0.026 - i * 0.001, 0.145, 0.008),
      strapMat,
      [0, 0.072, 0],
      null,
      geos
    );
    segments.push(pivot);
    prev = pivot;
  }
  // Glowing acrylic intern badge + brass carabiner at whip tip
  const badgePivot = new THREE.Group();
  badgePivot.position.set(0, 0.15, 0);
  prev.add(badgePivot);
  addMesh(THREE, badgePivot, new THREE.TorusGeometry(0.024, 0.006, 6, 12), metalMat, [0, 0.015, 0], null, geos);
  addMesh(THREE, badgePivot, new THREE.BoxGeometry(0.11, 0.16, 0.014), badgeMat, [0, 0.105, 0], null, geos);

  const baseR = addMarker(THREE, rightMesh, 0, 0.15, 0, 'baseR');
  const tipR = addMarker(THREE, badgePivot, 0, 0.18, 0, 'tipR');

  let t = 0;
  return {
    rightMesh,
    leftMesh: null,
    hipProp: null,
    trailColor: 0x00ff88,
    trailColorAlt: 0xd9f99d,
    trailSockets: { tipR, baseR, tipL: null, baseL: null },
    updateHook(simState, dt) {
      t += dt;
      const isSwinging = simState && (simState.state === 'attack' || simState.animState?.includes('attack'));
      const isExhausted = simState && (simState.isExhausted || simState.state === 'exhausted');
      const amp = isSwinging ? 0.28 : isExhausted ? 0.34 : 0.12;
      const freq = isSwinging ? 16 : isExhausted ? 4.5 : 5.5;
      for (let i = 0; i < segments.length; i++) {
        segments[i].rotation.x = isExhausted
          ? 0.22 + Math.sin(t * freq + i) * 0.06
          : Math.sin(t * freq - i * 0.65) * amp;
        segments[i].rotation.z = Math.cos(t * (freq * 0.7) - i * 0.5) * (amp * 0.55);
      }
    },
  };
}

function buildChloeRapierAndBuckler(THREE, geos, mats) {
  const rightMesh = new THREE.Group();
  rightMesh.name = 'weapon_emp02_bezier_foil';

  const alumMat = stdMat(THREE, { color: 0xd8e0e8, metalness: 0.88, roughness: 0.2 }, mats);
  const darkMat = stdMat(THREE, { color: 0x202630, metalness: 0.5, roughness: 0.45 }, mats);
  const nibMat = stdMat(
    THREE,
    { color: 0x00f0ff, emissive: 0x00e5ff, emissiveIntensity: 1.5, roughness: 0.15 },
    mats
  );

  // Stylus grip & barrel
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.019, 0.022, 0.24, 10), darkMat, [0, 0.02, 0], null, geos);
  // Stylized digital pen side-button guard
  addMesh(THREE, rightMesh, new THREE.TorusGeometry(0.055, 0.008, 6, 16), alumMat, [0, 0.14, 0], [Math.PI / 2, 0, 0], geos);
  // Long slender aluminum stylus foil blade
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.005, 0.018, 0.92, 8), alumMat, [0, 0.61, 0], null, geos);
  // Glowing precision pressure-sensitive nib tip
  addMesh(THREE, rightMesh, new THREE.ConeGeometry(0.015, 0.14, 8), nibMat, [0, 1.12, 0], null, geos);
  // Floating Bezier anchor handles around blade
  const anchorA = addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.032, 0.032, 0.032), nibMat, [0.06, 0.58, 0], null, geos);
  const anchorB = addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.028, 0.028, 0.028), nibMat, [-0.06, 0.84, 0], null, geos);

  // Left: Artboard Slate Tablet Buckler
  const leftMesh = new THREE.Group();
  leftMesh.name = 'weapon_emp02_artboard_slate';
  const tabletTex = getTabletGridTexture(THREE);
  const screenMat = stdMat(
    THREE,
    {
      color: tabletTex ? 0xffffff : 0x0e2a38,
      map: tabletTex || null,
      emissive: 0x00d9ff,
      emissiveIntensity: 0.45,
      roughness: 0.18,
    },
    mats
  );
  addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.42, 0.52, 0.026), darkMat, [0, 0.08, 0.07], null, geos);
  addMesh(THREE, leftMesh, new THREE.PlaneGeometry(0.37, 0.46), screenMat, [0, 0.08, 0.085], null, geos);
  const rimMat = stdMat(THREE, { color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.1 }, mats);
  addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.435, 0.016, 0.032), rimMat, [0, 0.34, 0.07], null, geos);
  addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.435, 0.016, 0.032), rimMat, [0, -0.18, 0.07], null, geos);

  const baseR = addMarker(THREE, rightMesh, 0, 0.25, 0, 'baseR');
  const tipR = addMarker(THREE, rightMesh, 0, 1.19, 0, 'tipR');

  let t = 0;
  let mode = 'normal';
  return {
    rightMesh,
    leftMesh,
    hipProp: null,
    trailColor: 0x00f0ff,
    trailColorAlt: 0xffaa22,
    trailSockets: { tipR, baseR, tipL: null, baseL: null },
    setModeHook(m) {
      mode = m || 'normal';
      if (mode === 'greed') {
        nibMat.color.setHex(0xff3b5c);
        nibMat.emissive.setHex(0xff2a4b);
        nibMat.emissiveIntensity = 2.2;
      } else if (mode === 'low_battery') {
        screenMat.emissive.setHex(0xff2a4b);
        rimMat.emissive.setHex(0xff2a4b);
      } else {
        nibMat.color.setHex(0x00f0ff);
        nibMat.emissive.setHex(0x00e5ff);
        nibMat.emissiveIntensity = 1.5;
        screenMat.emissive.setHex(0x00d9ff);
        rimMat.emissive.setHex(0x00f0ff);
      }
    },
    updateHook(simState, dt) {
      t += dt;
      anchorA.position.x = Math.cos(t * 4.5) * 0.065;
      anchorA.position.z = Math.sin(t * 4.5) * 0.065;
      anchorA.rotation.y = t * 3;
      anchorB.position.x = Math.cos(t * 4.5 + Math.PI) * 0.055;
      anchorB.position.z = Math.sin(t * 4.5 + Math.PI) * 0.055;
      const exhausted = simState && (simState.isExhausted || simState.isGuardBroken);
      if (exhausted || mode === 'low_battery') {
        screenMat.emissive.setHex(0xff2a4b);
        screenMat.emissiveIntensity = 0.4 + Math.abs(Math.sin(t * 14)) * 0.9;
      }
    },
  };
}

function buildMarcusGrowthArrowBlades(THREE, geos, mats) {
  const gripMat = stdMat(THREE, { color: 0x181c22, metalness: 0.45, roughness: 0.55 }, mats);
  const spineMat = stdMat(THREE, { color: 0xb8c4d0, metalness: 0.9, roughness: 0.2 }, mats);
  const edgeMat = stdMat(
    THREE,
    { color: 0xffaa22, emissive: 0xff8c00, emissiveIntensity: 1.65, roughness: 0.15, metalness: 0.3 },
    mats
  );

  // Build sculpted upward hockey-stick KPI Growth-Arrow Dagger!
  function makeArrowDagger(mirrorX, name) {
    const g = new THREE.Group();
    g.name = name;
    // Wrapped tactical grip
    addMesh(THREE, g, new THREE.CylinderGeometry(0.02, 0.022, 0.19, 8), gripMat, [0, 0, 0], null, geos);
    // Angled handguard knuckle bar
    addMesh(THREE, g, new THREE.BoxGeometry(0.04, 0.025, 0.13), spineMat, [0, 0.1, 0.015], null, geos);

    // Jagged ascending hockey-stick blade (3 rising segments -> sharp arrowhead tip!)
    const seg1 = addMesh(THREE, g, new THREE.BoxGeometry(0.014, 0.22, 0.065), spineMat, [0, 0.21, 0.02], [0.16, 0, 0], geos);
    seg1.scale.x = 1;
    addMesh(THREE, g, new THREE.BoxGeometry(0.012, 0.26, 0.055), edgeMat, [0, 0.39, -0.015], [-0.22, 0, 0], geos);
    addMesh(THREE, g, new THREE.BoxGeometry(0.014, 0.3, 0.062), edgeMat, [0, 0.62, 0.035], [0.24, 0, 0], geos);
    // Blazing arrow chevron head (↗) at tip!
    addMesh(THREE, g, new THREE.ConeGeometry(0.058, 0.17, 4), edgeMat, [0, 0.81, 0.075], [0.22, Math.PI / 4, 0], geos);
    // Side speed-chevron barb
    addMesh(
      THREE,
      g,
      new THREE.BoxGeometry(0.01, 0.11, 0.03),
      edgeMat,
      [mirrorX * 0.012, 0.72, -0.01],
      [-0.65, 0, 0],
      geos
    );
    const base = addMarker(THREE, g, 0, 0.16, 0, 'base');
    const tip = addMarker(THREE, g, 0, 0.9, 0.09, 'tip');
    return { group: g, base, tip };
  }

  const right = makeArrowDagger(1, 'weapon_emp03_kpi_blade_r');
  const left = makeArrowDagger(-1, 'weapon_emp03_kpi_blade_l');

  let t = 0;
  let mode = 'A';
  return {
    rightMesh: right.group,
    leftMesh: left.group,
    hipProp: null,
    trailColor: 0xffaa22,
    trailColorAlt: 0x00f5a0,
    trailSockets: { tipR: right.tip, baseR: right.base, tipL: left.tip, baseL: left.base },
    setModeHook(m) {
      mode = m || 'A';
      if (mode === 'B' || mode === 'variant_b_curved') {
        edgeMat.color.setHex(0x00f5a0);
        edgeMat.emissive.setHex(0x00e68a);
        edgeMat.emissiveIntensity = 2.0;
      } else if (mode === 'burn_rate' || mode === 'burn_rate_crunch') {
        edgeMat.color.setHex(0xff5a1f);
        edgeMat.emissive.setHex(0xff3d00);
        edgeMat.emissiveIntensity = 2.4;
      } else {
        edgeMat.color.setHex(0xffaa22);
        edgeMat.emissive.setHex(0xff8c00);
        edgeMat.emissiveIntensity = 1.65;
      }
    },
    updateHook(simState, dt) {
      t += dt;
      const vf = simState && simState.visualFlags;
      if (vf) {
        if (vf.burnRateAura) {
          edgeMat.color.setHex(0xff5a1f);
          edgeMat.emissive.setHex(0xff3d00);
          edgeMat.emissiveIntensity = 2.0 + Math.sin(t * 20) * 0.6;
        } else if (vf.variantBActive) {
          edgeMat.color.setHex(0x00f5a0);
          edgeMat.emissive.setHex(0x00e68a);
          edgeMat.emissiveIntensity = 1.85 + Math.sin(t * 12) * 0.35;
        } else if (vf.sprinterCrouch) {
          edgeMat.emissiveIntensity = 2.3 + Math.sin(t * 24) * 0.4;
        } else {
          edgeMat.emissiveIntensity = 1.45;
        }
      }
    },
  };
}

function buildPriyaServerHalberd(THREE, geos, mats) {
  const rightMesh = new THREE.Group();
  rightMesh.name = 'weapon_emp04_server_halberd';

  const railMat = stdMat(THREE, { color: 0xa6b2be, metalness: 0.86, roughness: 0.28 }, mats);
  const copperMat = stdMat(THREE, { color: 0xd97b38, metalness: 0.88, roughness: 0.24 }, mats);
  const serverTex = getServerBladeTexture(THREE);
  const bladeMat = stdMat(
    THREE,
    {
      color: serverTex ? 0xffffff : 0x1c222b,
      map: serverTex || null,
      metalness: 0.65,
      roughness: 0.32,
    },
    mats
  );
  const ledMat = stdMat(THREE, { color: 0x00f5a0, emissive: 0x00ff88, emissiveIntensity: 1.8 }, mats);
  const fiberMat = stdMat(THREE, { color: 0x00e5ff, emissive: 0x00d4ff, emissiveIntensity: 1.1 }, mats);

  // 1.78m aluminum rack-rail polearm shaft
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.022, 0.024, 1.78, 8), railMat, [0, 0.56, 0], null, geos);
  // Coiled cyan fiber-optic wrap rings
  for (let i = 0; i < 4; i++) {
    addMesh(THREE, rightMesh, new THREE.TorusGeometry(0.03, 0.006, 6, 12), fiberMat, [0, 0.25 + i * 0.24, 0], [Math.PI / 2 + 0.25, 0, 0], geos);
  }
  // Twin opposing 1U Server-Rack axe blades
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.032, 0.36, 0.28), bladeMat, [0, 1.24, 0.14], null, geos);
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.024, 0.24, 0.16), copperMat, [0, 1.24, -0.1], null, geos);
  // Blinking status LED bar on axe edge
  const ledStrip = addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.038, 0.32, 0.022), ledMat, [0, 1.24, 0.285], null, geos);
  // Rack-latch spearhead top
  addMesh(THREE, rightMesh, new THREE.ConeGeometry(0.042, 0.28, 4), copperMat, [0, 1.58, 0], [0, Math.PI / 4, 0], geos);

  // Optional blinking hip pager prop
  const hipProp = new THREE.Group();
  hipProp.name = 'prop_emp04_hip_pager';
  const pagerLedMat = stdMat(THREE, { color: 0x00ff88, emissive: 0x00ff88, emissiveIntensity: 1.4 }, mats);
  addMesh(THREE, hipProp, new THREE.BoxGeometry(0.07, 0.095, 0.03), bladeMat, [0, 0, 0], null, geos);
  addMesh(THREE, hipProp, new THREE.BoxGeometry(0.048, 0.022, 0.034), pagerLedMat, [0, 0.022, 0], null, geos);

  const baseR = addMarker(THREE, rightMesh, 0, 1.0, 0, 'baseR');
  const tipR = addMarker(THREE, rightMesh, 0, 1.72, 0, 'tipR');

  let t = 0;
  return {
    rightMesh,
    leftMesh: null,
    hipProp,
    trailColor: 0x00e5ff,
    trailColorAlt: 0x4cff1a,
    trailSockets: { tipR, baseR, tipL: null, baseL: null },
    updateHook(simState, dt) {
      t += dt;
      const pagerStun = Boolean(simState && simState.visualFlags && simState.visualFlags.pagerFlash);
      if (pagerStun) {
        const blink = Math.sin(t * 28) > 0;
        pagerLedMat.color.setHex(0xff2a4b);
        pagerLedMat.emissive.setHex(0xff2a4b);
        pagerLedMat.emissiveIntensity = blink ? 3.2 : 0.2;
        ledMat.emissive.setHex(0xff2a4b);
      } else {
        pagerLedMat.color.setHex(0x00ff88);
        pagerLedMat.emissive.setHex(0x00ff88);
        pagerLedMat.emissiveIntensity = 0.8 + Math.sin(t * 6) * 0.5;
        ledMat.emissive.setHex(0x00ff88);
        ledStrip.scale.y = 1;
      }
    },
  };
}

function buildTobyRoadmapShieldAndSpear(THREE, geos, mats) {
  // Right: Telescoping Sprint Spear
  const rightMesh = new THREE.Group();
  rightMesh.name = 'weapon_emp05_sprint_spear';

  const tiMat = stdMat(THREE, { color: 0xc2ccd6, metalness: 0.9, roughness: 0.2 }, mats);
  const gripMat = stdMat(THREE, { color: 0x1e293b, roughness: 0.55 }, mats);
  const laserMat = stdMat(THREE, { color: 0x4cff1a, emissive: 0x4cff1a, emissiveIntensity: 1.8 }, mats);

  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.024, 0.026, 0.36, 10), gripMat, [0, 0.06, 0], null, geos);
  const telescopeGroup = new THREE.Group();
  rightMesh.add(telescopeGroup);
  addMesh(THREE, telescopeGroup, new THREE.CylinderGeometry(0.017, 0.021, 0.9, 10), tiMat, [0, 0.68, 0], null, geos);
  addMesh(THREE, telescopeGroup, new THREE.CylinderGeometry(0.011, 0.016, 0.45, 8), tiMat, [0, 1.32, 0], null, geos);
  addMesh(THREE, telescopeGroup, new THREE.ConeGeometry(0.032, 0.24, 6), laserMat, [0, 1.66, 0], null, geos);

  // Left: Colossal Q4 Roadmap Greatshield w/ Gantt texture + 6 physical rattling sticky notes!
  const leftMesh = new THREE.Group();
  leftMesh.name = 'weapon_emp05_roadmap_greatshield';

  const frameMat = stdMat(THREE, { color: 0x94a3b8, metalness: 0.85, roughness: 0.26 }, mats);
  const shieldTex = getRoadmapShieldTexture(THREE);
  const faceMat = stdMat(
    THREE,
    {
      color: shieldTex ? 0xffffff : 0x1b2838,
      map: shieldTex || null,
      emissive: 0x22c55e,
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.35,
    },
    mats
  );
  const rimGlowMat = stdMat(THREE, { color: 0x4cff1a, emissive: 0x4cff1a, emissiveIntensity: 0.95 }, mats);

  addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.68, 1.24, 0.065), frameMat, [0, 0.14, 0.1], null, geos);
  addMesh(THREE, leftMesh, new THREE.PlaneGeometry(0.61, 1.16), faceMat, [0, 0.14, 0.135], null, geos);
  // Glowing alignment-grid border strips
  addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.7, 0.025, 0.078), rimGlowMat, [0, 0.76, 0.1], null, geos);
  addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.7, 0.025, 0.078), rimGlowMat, [0, -0.48, 0.1], null, geos);

  // 6 Neon Sticky Notes stuck across the shield — rattle on block & pop off on guard-break!
  const stickyColors = [0xfef08a, 0xfda4af, 0x86efac, 0xfdba74, 0x93c5fd, 0xfde047];
  const stickyCoords = [
    [-0.19, 0.52, 0.14, 0.08],
    [0.18, 0.44, 0.14, -0.1],
    [-0.21, 0.12, 0.14, -0.05],
    [0.2, 0.06, 0.14, 0.12],
    [-0.16, -0.24, 0.14, 0.07],
    [0.19, -0.3, 0.14, -0.09],
  ];
  const stickies = stickyCoords.map(([sx, sy, sz, rotZ], idx) => {
    const sMat = stdMat(
      THREE,
      { color: stickyColors[idx], emissive: stickyColors[idx], emissiveIntensity: 0.25, roughness: 0.7 },
      mats
    );
    const note = addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.11, 0.11, 0.008), sMat, [sx, sy, sz], [0, 0, rotZ], geos);
    note.userData.homePos = new THREE.Vector3(sx, sy, sz);
    note.userData.homeRotZ = rotZ;
    note.userData.burstVel = new THREE.Vector3((idx % 2 === 0 ? -1 : 1) * (1.2 + idx * 0.2), 1.4 + idx * 0.15, 1.8);
    note.userData.detached = false;
    return note;
  });

  const baseR = addMarker(THREE, telescopeGroup, 0, 0.7, 0, 'baseR');
  const tipR = addMarker(THREE, telescopeGroup, 0, 1.78, 0, 'tipR');

  let t = 0;
  let burstTimer = 0;
  return {
    rightMesh,
    leftMesh,
    hipProp: null,
    trailColor: 0x4cff1a,
    trailColorAlt: 0xffc107,
    trailSockets: { tipR, baseR, tipL: null, baseL: null },
    triggerSpecialHook(kind) {
      if (kind === 'guard_break' || kind === 'sticky_burst') {
        burstTimer = 1.2;
        for (const n of stickies) n.userData.detached = true;
      }
    },
    updateHook(simState, dt) {
      t += dt;
      const isAttacking = Boolean(simState && simState.state === 'attack');
      const isBlocking = Boolean(simState && (simState.isBlocking || simState.state === 'block'));
      const isGuardBroken = Boolean(simState && (simState.isGuardBroken || simState.state === 'guard_broken'));

      // Smooth telescope extension on thrusts!
      const targetExt = isAttacking ? 0.32 : 0.0;
      telescopeGroup.position.y += (targetExt - telescopeGroup.position.y) * Math.min(1, dt * 14);

      if (isGuardBroken && burstTimer <= 0) {
        burstTimer = 1.4;
        for (const n of stickies) n.userData.detached = true;
      }

      if (burstTimer > 0) {
        burstTimer -= dt;
        for (const n of stickies) {
          n.position.addScaledVector(n.userData.burstVel, dt);
          n.rotation.x += dt * 7;
          n.rotation.z += dt * 5;
        }
        if (burstTimer <= 0) {
          for (const n of stickies) {
            n.position.copy(n.userData.homePos);
            n.rotation.set(0, 0, n.userData.homeRotZ);
            n.userData.detached = false;
          }
        }
      } else if (isBlocking) {
        for (let i = 0; i < stickies.length; i++) {
          stickies[i].rotation.z = stickies[i].userData.homeRotZ + Math.sin(t * 32 + i * 2) * 0.08;
        }
        rimGlowMat.emissive.setHex(0x4cff1a);
        rimGlowMat.emissiveIntensity = 1.65;
      } else {
        rimGlowMat.emissiveIntensity = 0.85;
      }
    },
  };
}

function buildElenaShaderTwinblades(THREE, geos, mats) {
  const hiltMat = stdMat(THREE, { color: 0x1a1f28, metalness: 0.75, roughness: 0.3 }, mats);
  const copperMat = stdMat(THREE, { color: 0xd97b38, metalness: 0.9, roughness: 0.22 }, mats);
  const vertexMat = stdMat(
    THREE,
    { color: 0x00f0b5, emissive: 0x00f0b5, emissiveIntensity: 1.65, metalness: 0.4, roughness: 0.14 },
    mats
  );
  const fragMat = stdMat(
    THREE,
    { color: 0xff4d94, emissive: 0xff3b80, emissiveIntensity: 1.65, metalness: 0.4, roughness: 0.14 },
    mats
  );
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x7efce0, wireframe: true, transparent: true, opacity: 0.5 });
  mats.push(wireMat);

  function buildScimitar(bladeMat, guardMat, withWire, name) {
    const g = new THREE.Group();
    g.name = name;
    addMesh(THREE, g, new THREE.CylinderGeometry(0.018, 0.02, 0.22, 8), hiltMat, [0, 0, 0], null, geos);
    addMesh(THREE, g, new THREE.OctahedronGeometry(0.042, 0), guardMat, [0, 0.12, 0], null, geos);
    // Curved asymmetric scimitar segments
    addMesh(THREE, g, new THREE.BoxGeometry(0.012, 0.34, 0.068), bladeMat, [0, 0.29, 0.018], [0.1, 0, 0], geos);
    addMesh(THREE, g, new THREE.BoxGeometry(0.01, 0.34, 0.056), bladeMat, [0, 0.6, 0.068], [0.22, 0, 0], geos);
    addMesh(THREE, g, new THREE.ConeGeometry(0.032, 0.18, 4), bladeMat, [0, 0.83, 0.115], [0.3, Math.PI / 4, 0], geos);
    if (withWire) {
      addMesh(THREE, g, new THREE.BoxGeometry(0.024, 0.66, 0.088), wireMat, [0, 0.48, 0.045], [0.15, 0, 0], geos);
    }
    const base = addMarker(THREE, g, 0, 0.18, 0, 'base');
    const tip = addMarker(THREE, g, 0, 0.92, 0.14, 'tip');
    return { group: g, base, tip };
  }

  const right = buildScimitar(vertexMat, vertexMat, true, 'weapon_emp06_vertex_blade');
  const left = buildScimitar(fragMat, copperMat, false, 'weapon_emp06_fragment_blade');

  let t = 0;
  return {
    rightMesh: right.group,
    leftMesh: left.group,
    hipProp: null,
    trailColor: 0x00f0b5,
    trailColorAlt: 0xff4d94,
    trailSockets: { tipR: right.tip, baseR: right.base, tipL: left.tip, baseL: left.base },
    updateHook(simState, dt) {
      t += dt;
      const exhausted = Boolean(simState && simState.isExhausted);
      const pulse = exhausted ? 0.35 : 1.55 + Math.sin(t * 9) * 0.3;
      vertexMat.emissiveIntensity = pulse;
      fragMat.emissiveIntensity = pulse;
      fragMat.emissive.setHSL(0.93 + Math.sin(t * 3) * 0.05, 0.95, 0.55);
    },
  };
}

function buildDariusZeroTrustKatana(THREE, geos, mats) {
  const rightMesh = new THREE.Group();
  rightMesh.name = 'weapon_emp07_zerotrust_katana';

  const carbonMat = stdMat(THREE, { color: 0x12161d, metalness: 0.72, roughness: 0.25 }, mats);
  const hashMat = stdMat(THREE, { color: 0x00f0ff, emissive: 0x00e5ff, emissiveIntensity: 1.75 }, mats);
  const fobMat = stdMat(THREE, { color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 }, mats);

  // Wrapped tsuka handle + dangling security-key pommel fob
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.017, 0.019, 0.28, 8), carbonMat, [0, -0.02, 0], null, geos);
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.018, 0.042, 0.008), fobMat, [0, -0.19, 0], [0, 0, 0.2], geos);
  // Hexagonal Zero-Trust tsuba guard w/ cyan LED ring
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.056, 0.056, 0.014, 6), carbonMat, [0, 0.13, 0], null, geos);
  const guardRing = addMesh(THREE, rightMesh, new THREE.TorusGeometry(0.058, 0.005, 6, 6), hashMat, [0, 0.13, 0], [Math.PI / 2, 0, 0], geos);
  // Sleek carbon katana blade + glowing cyan TLS-1.3 hash spine
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.009, 0.98, 0.038), carbonMat, [0, 0.63, 0.01], [0.025, 0, 0], geos);
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.012, 0.92, 0.01), hashMat, [0, 0.62, -0.008], [0.025, 0, 0], geos);
  addMesh(THREE, rightMesh, new THREE.ConeGeometry(0.02, 0.14, 4), carbonMat, [0, 1.18, 0.025], [0.06, Math.PI / 4, 0], geos);

  // Left: Sleek magnetic obsidian scabbard
  const leftMesh = new THREE.Group();
  leftMesh.name = 'weapon_emp07_magnetic_scabbard';
  addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.026, 0.96, 0.052), carbonMat, [0, 0.25, 0], [0.15, 0, 0], geos);
  addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.032, 0.035, 0.058), hashMat, [0, 0.72, 0.07], [0.15, 0, 0], geos);

  const baseR = addMarker(THREE, rightMesh, 0, 0.18, 0, 'baseR');
  const tipR = addMarker(THREE, rightMesh, 0, 1.24, 0.03, 'tipR');

  let flashTimer = 0;
  let flashColor = 0x00f0ff;
  return {
    rightMesh,
    leftMesh,
    hipProp: null,
    trailColor: 0x00f0ff,
    trailColorAlt: 0x38bdf8,
    trailSockets: { tipR, baseR, tipL: null, baseL: null },
    triggerSpecialHook(kind) {
      if (kind === 'parry_success') {
        flashTimer = 0.45;
        flashColor = 0x00ffff;
      } else if (kind === 'parry_whiff') {
        flashTimer = 0.5;
        flashColor = 0xffaa00;
      }
    },
    updateHook(simState, dt) {
      const vf = simState && simState.visualFlags;
      if (flashTimer > 0) {
        flashTimer -= dt;
        hashMat.emissive.setHex(flashColor);
        hashMat.emissiveIntensity = 3.2;
        guardRing.scale.setScalar(1.35);
      } else if (vf && vf.parryWhiff) {
        hashMat.emissive.setHex(0xffaa00);
        hashMat.emissiveIntensity = 2.6;
        guardRing.scale.setScalar(1.2);
      } else if (vf && vf.parryStance) {
        hashMat.emissive.setHex(0x00ffff);
        hashMat.emissiveIntensity = 2.5;
        guardRing.scale.setScalar(1.18);
      } else {
        hashMat.emissive.setHex(0x00e5ff);
        hashMat.emissiveIntensity = 1.4;
        guardRing.scale.setScalar(1.0);
      }
    },
  };
}

function buildSoraGradientScythe(THREE, geos, mats) {
  const rightMesh = new THREE.Group();
  rightMesh.name = 'weapon_emp08_gradient_scythe';

  const shaftMat = stdMat(THREE, { color: 0x1b1c26, metalness: 0.78, roughness: 0.28 }, mats);
  const collarMat = stdMat(THREE, { color: 0x94a3b8, metalness: 0.9, roughness: 0.2 }, mats);
  const bladeMat = stdMat(
    THREE,
    {
      color: 0x8b5cf6,
      emissive: 0x7c3aed,
      emissiveIntensity: 1.75,
      transparent: true,
      opacity: 0.92,
      roughness: 0.12,
    },
    mats
  );

  // Tall carbon-fiber polearm shaft
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.019, 0.021, 1.92, 10), shaftMat, [0, 0.62, 0], null, geos);
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.028, 0.028, 0.08, 10), collarMat, [0, 1.54, 0], null, geos);

  // Curved exponential loss-curve plasma scythe blade (3 sleek sweeping arcs)
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.014, 0.14, 0.36), bladeMat, [0, 1.56, 0.18], [0.22, 0, 0], geos);
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.012, 0.11, 0.34), bladeMat, [0, 1.46, 0.48], [0.58, 0, 0], geos);
  addMesh(THREE, rightMesh, new THREE.ConeGeometry(0.052, 0.32, 4), bladeMat, [0, 1.26, 0.72], [2.25, 0, 0], geos);

  // 3 Orbiting holographic diamond telemetry motes!
  const motes = [];
  for (let i = 0; i < 3; i++) {
    const mote = addMesh(THREE, rightMesh, new THREE.OctahedronGeometry(0.036, 0), bladeMat, [0.18, 1.48, 0.2], null, geos);
    motes.push(mote);
  }

  const baseR = addMarker(THREE, rightMesh, 0, 1.55, 0.06, 'baseR');
  const tipR = addMarker(THREE, rightMesh, 0, 1.22, 0.84, 'tipR');

  let t = 0;
  let confidence = 0.2;
  let mode = 'normal';
  const cViolet = new THREE.Color(0x8b5cf6);
  const cCyan = new THREE.Color(0x00f0ff);
  const cOod = new THREE.Color(0xff3355);
  const cMix = new THREE.Color();

  return {
    rightMesh,
    leftMesh: null,
    hipProp: null,
    trailColor: 0x8b5cf6,
    trailColorAlt: 0x00f0ff,
    trailSockets: { tipR, baseR, tipL: null, baseL: null },
    setModeHook(m) {
      mode = m || 'normal';
    },
    setChargeHook(v) {
      confidence = Math.max(0, Math.min(1, Number(v) || 0));
    },
    updateHook(simState, dt) {
      t += dt;
      const vf = simState && simState.visualFlags;
      const conf = vf && typeof vf.confidenceLevel === 'number' ? vf.confidenceLevel : confidence;
      const isOod = Boolean((vf && vf.oodGlitch) || mode === 'ood');

      if (isOod) {
        cMix.copy(cOod);
        bladeMat.emissiveIntensity = 2.4 + Math.sin(t * 36) * 0.9;
      } else {
        cMix.copy(cViolet).lerp(cCyan, conf);
        bladeMat.emissiveIntensity = 1.4 + conf * 1.0;
      }
      bladeMat.color.copy(cMix);
      bladeMat.emissive.copy(cMix);

      const speed = 2.2 + conf * 5.0;
      for (let i = 0; i < motes.length; i++) {
        const ang = t * speed + (i * Math.PI * 2) / 3;
        motes[i].position.set(Math.cos(ang) * 0.2, 1.45 + Math.sin(ang * 1.5) * 0.08, 0.22 + Math.sin(ang) * 0.2);
        motes[i].rotation.y = t * 4;
      }
    },
  };
}

function buildGideonWaferGreatsword(THREE, geos, mats) {
  const rightMesh = new THREE.Group();
  rightMesh.name = 'weapon_emp09_wafer_greatsword';

  const tiMat = stdMat(THREE, { color: 0xaab4c0, metalness: 0.9, roughness: 0.22 }, mats);
  const copperMat = stdMat(THREE, { color: 0xd87a3c, metalness: 0.92, roughness: 0.2 }, mats);
  const waferTex = getWaferDieTexture(THREE);
  const waferMat = stdMat(
    THREE,
    {
      color: waferTex ? 0xffffff : 0xe6b84c,
      map: waferTex || null,
      emissive: 0x38d878,
      emissiveIntensity: 0.45,
      metalness: 0.78,
      roughness: 0.16,
    },
    mats
  );
  const traceMat = stdMat(THREE, { color: 0x4cff1a, emissive: 0x4cff1a, emissiveIntensity: 1.5 }, mats);

  // Two-handed titanium server-rail hilt + heavy pommel
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.022, 0.024, 0.42, 10), tiMat, [0, -0.05, 0], null, geos);
  addMesh(THREE, rightMesh, new THREE.OctahedronGeometry(0.045, 0), copperMat, [0, -0.28, 0], null, geos);
  // Broad copper bus-bar crossguard
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.05, 0.055, 0.34), copperMat, [0, 0.18, 0], null, geos);
  // Colossal 1.48m sheared 300mm photolithography Wafer blade!
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.024, 1.38, 0.24), waferMat, [0, 0.89, 0], null, geos);
  // Heavy central titanium spine & glowing emerald trace channel
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.042, 1.32, 0.055), tiMat, [0, 0.86, 0], null, geos);
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.046, 1.24, 0.018), traceMat, [0, 0.88, 0], null, geos);
  // Broad architectural bevel point
  addMesh(THREE, rightMesh, new THREE.ConeGeometry(0.14, 0.28, 4), waferMat, [0, 1.71, 0], [0, Math.PI / 4, 0], geos);

  const baseR = addMarker(THREE, rightMesh, 0, 0.25, 0, 'baseR');
  const tipR = addMarker(THREE, rightMesh, 0, 1.85, 0, 'tipR');

  let t = 0;
  return {
    rightMesh,
    leftMesh: null,
    hipProp: null,
    trailColor: 0xe6b84c,
    trailColorAlt: 0x4cff1a,
    trailSockets: { tipR, baseR, tipL: null, baseL: null },
    updateHook(simState, dt) {
      t += dt;
      const vf = simState && simState.visualFlags;
      if (vf && (vf.fakeHealBait || vf.hyperArmor)) {
        traceMat.emissiveIntensity = 2.6 + Math.sin(t * 20) * 0.6;
        waferMat.emissiveIntensity = 0.9;
      } else {
        traceMat.emissiveIntensity = 1.25;
        waferMat.emissiveIntensity = 0.42;
      }
    },
  };
}

function buildMarenPrototypeTwinSpear(THREE, geos, mats) {
  const rightMesh = new THREE.Group();
  rightMesh.name = 'weapon_emp10_rev0_twin_spear_r';

  const leftMesh = new THREE.Group();
  leftMesh.name = 'weapon_emp10_rev0_copper_lance_l';
  leftMesh.visible = false; // Hidden while coupled in P1; pops visible on setMode('split')!

  const shaftMat = stdMat(THREE, { color: 0x181c22, metalness: 0.82, roughness: 0.24 }, mats);
  const tiMat = stdMat(THREE, { color: 0xd0d8e2, metalness: 0.92, roughness: 0.18 }, mats);
  const emeraldMat = stdMat(THREE, { color: 0x4cff1a, emissive: 0x00ff88, emissiveIntensity: 1.9, roughness: 0.15 }, mats);
  const copperMat = stdMat(THREE, { color: 0xff8a3d, emissive: 0xff5a1f, emissiveIntensity: 1.75, metalness: 0.75, roughness: 0.2 }, mats);

  // Upper half (always in Right Hand): Emerald Coolant Lance
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.02, 0.022, 1.15, 10), shaftMat, [0, 0.44, 0], null, geos);
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.032, 0.028, 0.14, 8), tiMat, [0, 1.0, 0], null, geos);
  // Translucent emerald coolant coils + blazing spearhead
  addMesh(THREE, rightMesh, new THREE.TorusGeometry(0.038, 0.008, 6, 12), emeraldMat, [0, 0.84, 0], [Math.PI / 2, 0, 0], geos);
  addMesh(THREE, rightMesh, new THREE.TorusGeometry(0.038, 0.008, 6, 12), emeraldMat, [0, 0.92, 0], [Math.PI / 2, 0, 0], geos);
  addMesh(THREE, rightMesh, new THREE.ConeGeometry(0.056, 0.42, 4), emeraldMat, [0, 1.28, 0], [0, Math.PI / 4, 0], geos);

  // Coupled lower tail (visible ONLY when coupled; detaches into leftMesh on 'split'!)
  const coupledTail = new THREE.Group();
  rightMesh.add(coupledTail);
  addMesh(THREE, coupledTail, new THREE.CylinderGeometry(0.02, 0.022, 0.95, 10), shaftMat, [0, -0.58, 0], null, geos);
  addMesh(THREE, coupledTail, new THREE.ConeGeometry(0.052, 0.36, 4), copperMat, [0, -1.2, 0], [Math.PI, Math.PI / 4, 0], geos);

  // Left-hand Copper Overvolt Lance (revealed when Maren splits her Twin-Spear!)
  addMesh(THREE, leftMesh, new THREE.CylinderGeometry(0.02, 0.022, 1.08, 10), shaftMat, [0, 0.42, 0], null, geos);
  addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.07, 0.14, 0.07), copperMat, [0, 0.94, 0], null, geos);
  addMesh(THREE, leftMesh, new THREE.ConeGeometry(0.056, 0.4, 4), copperMat, [0, 1.22, 0], [0, Math.PI / 4, 0], geos);

  const baseR = addMarker(THREE, rightMesh, 0, 0.85, 0, 'baseR');
  const tipR = addMarker(THREE, rightMesh, 0, 1.5, 0, 'tipR');
  const baseL = addMarker(THREE, leftMesh, 0, 0.8, 0, 'baseL');
  const tipL = addMarker(THREE, leftMesh, 0, 1.44, 0, 'tipL');

  let t = 0;
  let split = false;
  return {
    rightMesh,
    leftMesh,
    hipProp: null,
    trailColor: 0x4cff1a,
    trailColorAlt: 0xff6b2b,
    trailSockets: { tipR, baseR, tipL, baseL },
    setModeHook(mode) {
      split = mode === 'split' || mode === 'dual' || mode === 'dual_lances';
      coupledTail.visible = !split;
      leftMesh.visible = split;
    },
    updateHook(simState, dt) {
      t += dt;
      if (simState && simState.visualFlags && simState.visualFlags.customState === 'dual_lances' && !split) {
        split = true;
        coupledTail.visible = false;
        leftMesh.visible = true;
      }
      emeraldMat.emissiveIntensity = 1.65 + Math.sin(t * 10) * 0.35;
      copperMat.emissiveIntensity = (split ? 2.1 : 1.5) + Math.cos(t * 12) * 0.35;
    },
  };
}

function buildQuinnPolicyHammerAndChains(THREE, geos, mats) {
  // Right: Colossal 1,400-Page Policy Binder Gavel Hammer!
  const rightMesh = new THREE.Group();
  rightMesh.name = 'weapon_emp11_policy_hammer';

  const woodMat = stdMat(THREE, { color: 0x4a1f16, roughness: 0.42 }, mats);
  const brassMat = stdMat(THREE, { color: 0xd4af37, metalness: 0.9, roughness: 0.22 }, mats);
  const binderTex = getPolicyBinderTexture(THREE);
  const binderMat = stdMat(
    THREE,
    { color: binderTex ? 0xffffff : 0x6b1426, map: binderTex || null, roughness: 0.45 },
    mats
  );
  const pageMat = stdMat(THREE, { color: 0xf5ebd2, roughness: 0.75 }, mats);
  const sealMat = stdMat(THREE, { color: 0xdc2626, emissive: 0xff2a4b, emissiveIntensity: 1.5 }, mats);

  // Heavy mahogany & brass gavel haft
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.024, 0.026, 1.38, 10), woodMat, [0, 0.48, 0], null, geos);
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.036, 0.036, 0.08, 10), brassMat, [0, -0.2, 0], null, geos);
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.038, 0.038, 0.12, 10), brassMat, [0, 0.95, 0], null, geos);
  // Giant 1,400-page Compliance Policy Binder mounted as colossal hammer head!
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.32, 0.34, 0.46), binderMat, [0, 1.18, 0], null, geos);
  addMesh(THREE, rightMesh, new THREE.BoxGeometry(0.28, 0.3, 0.49), pageMat, [0, 1.18, 0], null, geos);
  // Brass binder rings + glowing crimson subpoena wax seals
  for (let z = -0.14; z <= 0.14; z += 0.14) {
    addMesh(THREE, rightMesh, new THREE.TorusGeometry(0.055, 0.01, 6, 12), brassMat, [0.16, 1.18, z], [0, Math.PI / 2, 0], geos);
  }
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.055, 0.055, 0.025, 12), sealMat, [0, 1.18, 0.25], [Math.PI / 2, 0, 0], geos);
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.055, 0.055, 0.025, 12), sealMat, [0, 1.18, -0.25], [Math.PI / 2, 0, 0], geos);

  // Left: Red-Tape Chain Spool + live stretching crimson tether beam!
  const leftMesh = new THREE.Group();
  leftMesh.name = 'weapon_emp11_red_tape_chains';
  const tapeMat = stdMat(THREE, { color: 0xe11d48, emissive: 0xff2a4b, emissiveIntensity: 1.45, roughness: 0.35 }, mats);
  addMesh(THREE, leftMesh, new THREE.TorusGeometry(0.09, 0.026, 8, 16), brassMat, [0, 0.04, 0.04], null, geos);
  addMesh(THREE, leftMesh, new THREE.TorusGeometry(0.092, 0.018, 6, 16), tapeMat, [0, 0.04, 0.04], [0.3, 0.2, 0], geos);

  // Dynamic tether beam (child of leftMesh stretched toward target world point!)
  const tetherBeam = addMesh(THREE, leftMesh, new THREE.CylinderGeometry(0.022, 0.022, 1.0, 6), tapeMat, [0, 0, 0], null, geos);
  tetherBeam.visible = false;

  const baseR = addMarker(THREE, rightMesh, 0, 0.9, 0, 'baseR');
  const tipR = addMarker(THREE, rightMesh, 0, 1.38, 0, 'tipR');

  const tmpOrigin = new THREE.Vector3();
  const tmpLocalTarget = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpDir = new THREE.Vector3();
  let tetherTargetWorld = null;
  let t = 0;

  return {
    rightMesh,
    leftMesh,
    hipProp: null,
    trailColor: 0xff2a4b,
    trailColorAlt: 0xd4af37,
    trailSockets: { tipR, baseR, tipL: null, baseL: null },
    setTetherTargetHook(vec3OrNull) {
      if (!vec3OrNull) {
        tetherTargetWorld = null;
        tetherBeam.visible = false;
      } else {
        if (!tetherTargetWorld) tetherTargetWorld = new THREE.Vector3();
        tetherTargetWorld.set(vec3OrNull.x || 0, vec3OrNull.y ?? 0.9, vec3OrNull.z || 0);
      }
    },
    updateHook(simState, dt) {
      t += dt;
      if (tetherTargetWorld) {
        leftMesh.getWorldPosition(tmpOrigin);
        tmpLocalTarget.copy(tetherTargetWorld);
        leftMesh.worldToLocal(tmpLocalTarget);
        const dist = tmpLocalTarget.length();
        if (dist > 0.25 && dist < 24) {
          tetherBeam.visible = true;
          tetherBeam.position.copy(tmpLocalTarget).multiplyScalar(0.5);
          tetherBeam.scale.set(1, dist, 1);
          tmpDir.copy(tmpLocalTarget).normalize();
          tetherBeam.quaternion.setFromUnitVectors(upVec, tmpDir);
          tapeMat.emissiveIntensity = 1.6 + Math.sin(t * 18) * 0.6;
        } else {
          tetherBeam.visible = false;
        }
      } else {
        tetherBeam.visible = false;
      }
    },
  };
}

function buildHankBufferAndBreakerShield(THREE, geos, mats) {
  // Right: Rotary Floor Buffer Hammer (spinning brass/emerald scrubbing disc!)
  const rightMesh = new THREE.Group();
  rightMesh.name = 'weapon_emp12_rotary_buffer';

  const steelMat = stdMat(THREE, { color: 0x94a3b8, metalness: 0.88, roughness: 0.26 }, mats);
  const brassMat = stdMat(THREE, { color: 0xd9a441, metalness: 0.86, roughness: 0.24 }, mats);
  const padMat = stdMat(THREE, { color: 0x16a34a, emissive: 0x22c55e, emissiveIntensity: 0.85, roughness: 0.5 }, mats);
  const motorMat = stdMat(THREE, { color: 0x1f2937, metalness: 0.6, roughness: 0.4 }, mats);

  // Heavy steel T-handle shaft
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.025, 0.026, 1.32, 10), steelMat, [0, 0.46, 0], null, geos);
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), motorMat, [0, -0.18, 0], [0, 0, Math.PI / 2], geos);
  // Motor housing
  addMesh(THREE, rightMesh, new THREE.CylinderGeometry(0.11, 0.13, 0.18, 12), motorMat, [0, 1.06, 0.06], [Math.PI / 2, 0, 0], geos);
  // Spinning Rotary Buffer Disc!
  const rotaryDisc = new THREE.Group();
  rotaryDisc.position.set(0, 1.18, 0.14);
  rightMesh.add(rotaryDisc);
  addMesh(THREE, rotaryDisc, new THREE.CylinderGeometry(0.28, 0.28, 0.055, 16), brassMat, [0, 0, 0], [Math.PI / 2, 0, 0], geos);
  addMesh(THREE, rotaryDisc, new THREE.CylinderGeometry(0.24, 0.24, 0.066, 16), padMat, [0, 0, 0], [Math.PI / 2, 0, 0], geos);
  // Radial brass scrub bars so spin is unmistakably visible from 15m!
  addMesh(THREE, rotaryDisc, new THREE.BoxGeometry(0.52, 0.045, 0.078), brassMat, [0, 0, 0], null, geos);
  addMesh(THREE, rotaryDisc, new THREE.BoxGeometry(0.045, 0.52, 0.078), brassMat, [0, 0, 0], null, geos);

  // Left: 480V Main-Panel Breaker Shield w/ 6 live Capacitor Charge LEDs (B1-B6)!
  const leftMesh = new THREE.Group();
  leftMesh.name = 'weapon_emp12_breaker_shield';

  const breakerTex = getBreakerPanelTexture(THREE);
  const boxMat = stdMat(
    THREE,
    { color: breakerTex ? 0xffffff : 0x262d36, map: breakerTex || null, metalness: 0.72, roughness: 0.34 },
    mats
  );
  const copperMat = stdMat(THREE, { color: 0xd97b38, metalness: 0.9, roughness: 0.2 }, mats);

  addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.56, 0.88, 0.095), boxMat, [0, 0.12, 0.1], null, geos);
  // Side copper busbars
  addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.032, 0.82, 0.04), copperMat, [0.29, 0.12, 0.11], null, geos);
  addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.032, 0.82, 0.04), copperMat, [-0.29, 0.12, 0.11], null, geos);

  // 6 individual toggle LEDs B1..B6 lighting amber -> cyan-white as capacitor charge climbs!
  const leds = [];
  for (let i = 0; i < 6; i++) {
    const lMat = stdMat(THREE, { color: 0x334155, emissive: 0xffaa00, emissiveIntensity: 0.1 }, mats);
    const col = i % 2 === 0 ? -0.09 : 0.09;
    const row = 0.26 - Math.floor(i / 2) * 0.16;
    addMesh(THREE, leftMesh, new THREE.BoxGeometry(0.11, 0.048, 0.03), lMat, [col, row, 0.155], null, geos);
    leds.push(lMat);
  }

  const baseR = addMarker(THREE, rightMesh, 0, 0.9, 0.12, 'baseR');
  const tipR = addMarker(THREE, rightMesh, 0, 1.46, 0.16, 'tipR');

  let charge = 0;
  let mode = 'normal';
  return {
    rightMesh,
    leftMesh,
    hipProp: null,
    trailColor: 0xd8f020,
    trailColorAlt: 0x00e5ff,
    trailSockets: { tipR, baseR, tipL: null, baseL: null },
    setModeHook(m) {
      mode = m || 'normal';
    },
    setChargeHook(v) {
      charge = Math.max(0, Math.min(1, Number(v) || 0));
    },
    updateHook(simState, dt) {
      const vf = simState && simState.visualFlags;
      const isExhausted = Boolean(simState && simState.isExhausted);
      const isSwinging = Boolean(simState && simState.state === 'attack');
      const spinSpeed = isExhausted ? 0.8 : isSwinging || mode === 'rev' ? 24.0 : 9.0;
      rotaryDisc.rotation.z += dt * spinSpeed;

      const cap = vf && typeof vf.shieldCharge === 'number' ? vf.shieldCharge : charge;
      const litCount = Math.round(cap * 6);
      const overcharged = cap >= 0.85;
      for (let i = 0; i < leds.length; i++) {
        if (i < litCount) {
          leds[i].color.setHex(overcharged ? 0x00f0ff : 0xffb703);
          leds[i].emissive.setHex(overcharged ? 0x00f0ff : 0xff9f1c);
          leds[i].emissiveIntensity = overcharged ? 2.6 : 1.7;
        } else {
          leds[i].color.setHex(0x334155);
          leds[i].emissiveIntensity = 0.08;
        }
      }
    },
  };
}

function buildKyleDualKeyboards(THREE, geos, mats) {
  const chassisMat = stdMat(THREE, { color: 0x181c24, metalness: 0.82, roughness: 0.28 }, mats);
  const keyTex = getKeyboardTopTexture(THREE);
  const keyTopMat = stdMat(
    THREE,
    { color: keyTex ? 0xffffff : 0x222732, map: keyTex || null, roughness: 0.45 },
    mats
  );
  const rgbMatR = stdMat(THREE, { color: 0x00ff88, emissive: 0x00ff88, emissiveIntensity: 2.0 }, mats);
  const rgbMatL = stdMat(THREE, { color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 2.0 }, mats);
  const cableMat = stdMat(THREE, { color: 0x10b981, roughness: 0.55 }, mats);

  function makeKeyboard(rgbMat, name) {
    const g = new THREE.Group();
    g.name = name;
    // 65% mechanical aluminum chassis wielded like a tonfa-blade!
    addMesh(THREE, g, new THREE.BoxGeometry(0.16, 0.48, 0.036), chassisMat, [0, 0.16, 0.04], null, geos);
    // Keycap top deck
    addMesh(THREE, g, new THREE.PlaneGeometry(0.145, 0.45), keyTopMat, [0, 0.16, 0.06], [0, 0, Math.PI / 2], geos);
    // Glowing perimeter per-key RGB underglow bar
    addMesh(THREE, g, new THREE.BoxGeometry(0.172, 0.495, 0.014), rgbMat, [0, 0.16, 0.03], null, geos);
    // Whipping coiled aviator cable at wrist end
    const cable = new THREE.Group();
    cable.position.set(0, -0.09, 0.04);
    g.add(cable);
    for (let i = 0; i < 4; i++) {
      addMesh(THREE, cable, new THREE.TorusGeometry(0.018, 0.005, 5, 10), cableMat, [0, -0.035 - i * 0.032, 0], [Math.PI / 2, 0, 0], geos);
    }
    const base = addMarker(THREE, g, 0, -0.04, 0.04, 'base');
    const tip = addMarker(THREE, g, 0, 0.41, 0.04, 'tip');
    return { group: g, cable, base, tip };
  }

  const right = makeKeyboard(rgbMatR, 'weapon_emp13_keyboard_r');
  const left = makeKeyboard(rgbMatL, 'weapon_emp13_keyboard_l');

  let t = 0;
  return {
    rightMesh: right.group,
    leftMesh: left.group,
    hipProp: null,
    trailColor: 0x00ff88,
    trailColorAlt: 0x00e5ff,
    trailSockets: { tipR: right.tip, baseR: right.base, tipL: left.tip, baseL: left.base },
    updateHook(simState, dt) {
      t += dt;
      const exhausted = Boolean(simState && simState.isExhausted);
      // Smooth RGB rainbow wave (dims dramatically when Kyle exhausts!)
      const intensity = exhausted ? 0.18 : 2.1;
      rgbMatR.emissive.setHSL((t * 0.45) % 1, 0.95, 0.52);
      rgbMatL.emissive.setHSL((t * 0.45 + 0.38) % 1, 0.95, 0.52);
      rgbMatR.emissiveIntensity = intensity;
      rgbMatL.emissiveIntensity = intensity;
      right.cable.rotation.z = Math.sin(t * 10) * 0.35;
      left.cable.rotation.z = Math.cos(t * 10) * 0.35;
    },
  };
}

const WEAPON_BUILDERS = Object.freeze({
  'emp-01': buildDevonWhip,
  'emp-02': buildChloeRapierAndBuckler,
  'emp-03': buildMarcusGrowthArrowBlades,
  'emp-04': buildPriyaServerHalberd,
  'emp-05': buildTobyRoadmapShieldAndSpear,
  'emp-06': buildElenaShaderTwinblades,
  'emp-07': buildDariusZeroTrustKatana,
  'emp-08': buildSoraGradientScythe,
  'emp-09': buildGideonWaferGreatsword,
  'emp-10': buildMarenPrototypeTwinSpear,
  'emp-11': buildQuinnPolicyHammerAndChains,
  'emp-12': buildHankBufferAndBreakerShield,
  'emp-13': buildKyleDualKeyboards,
});

// ============================================================================
// PUBLIC FACTORY: createEmployeeWeapon(THREE_or_empId, maybeEmpId, visualSpec)
// ============================================================================
export function createEmployeeWeapon(THREE_or_empId, maybeEmpId, maybeSpec) {
  const passedThree = isThreeLike(THREE_or_empId);
  const THREE = passedThree ? THREE_or_empId : DEFAULT_THREE;
  const empIdOrDef = passedThree ? maybeEmpId : THREE_or_empId;
  const key = resolveEmployeeWeaponKey(empIdOrDef);

  const geos = [];
  const mats = [];
  const builder = WEAPON_BUILDERS[key] || buildDevonWhip;
  const built = builder(THREE, geos, mats);

  const trailR = createWeaponRibbonTrail(THREE, {
    maxSegments: 14,
    color: built.trailColor,
    colorEnd: built.trailColorAlt,
    opacity: 0.72,
    name: `trail_${key}_r`,
  });

  const trailL = built.trailSockets.tipL
    ? createWeaponRibbonTrail(THREE, {
        maxSegments: 12,
        color: built.trailColorAlt,
        colorEnd: built.trailColor,
        opacity: 0.68,
        name: `trail_${key}_l`,
      })
    : null;

  let manualTrailActive = false;
  const tmpTipR = new THREE.Vector3();
  const tmpBaseR = new THREE.Vector3();
  const tmpTipL = new THREE.Vector3();
  const tmpBaseL = new THREE.Vector3();

  function setMode(mode) {
    if (built.setModeHook) built.setModeHook(mode);
    if (key === 'emp-03') {
      if (mode === 'B' || mode === 'variant_b_curved') {
        trailR.setColor(0x00f5a0, 0x4cff1a);
        if (trailL) trailL.setColor(0x00f5a0, 0xffaa22);
      } else if (mode === 'burn_rate' || mode === 'burn_rate_crunch') {
        trailR.setColor(0xff5a1f, 0xffaa22);
        if (trailL) trailL.setColor(0xff5a1f, 0xff2a4b);
      } else {
        trailR.setColor(0xffaa22, 0x00f5a0);
        if (trailL) trailL.setColor(0x00f5a0, 0xffaa22);
      }
    }
  }

  function setCharge(v) {
    if (built.setChargeHook) built.setChargeHook(v);
  }

  function setTetherTarget(vec3OrNull) {
    if (built.setTetherTargetHook) built.setTetherTargetHook(vec3OrNull);
  }

  function triggerSwingTrail(active, _intensity = 1, colorOverride) {
    manualTrailActive = Boolean(active);
    if (colorOverride !== undefined) {
      trailR.setColor(colorOverride);
      if (trailL) trailL.setColor(colorOverride);
    }
  }

  function triggerSpecialFlash(kind) {
    if (built.triggerSpecialHook) built.triggerSpecialHook(kind);
  }

  // Handles BOTH update(simState, dt) [@57 visual-rig] AND update(dt, simState) cleanly!
  function update(arg1, arg2) {
    let simState = null;
    let dt = 1 / 60;
    if (typeof arg1 === 'number') {
      dt = arg1;
      simState = arg2 || null;
    } else {
      simState = arg1 || null;
      dt = typeof arg2 === 'number' ? arg2 : 1 / 60;
    }
    const safeDt = Math.max(0.001, Math.min(0.1, dt));

    if (built.updateHook) built.updateHook(simState, safeDt);

    // Sample world-space swing ribbon trails during active attacks or Marcus lunges
    const isAttacking =
      manualTrailActive ||
      Boolean(
        simState &&
          (simState.state === 'attack' ||
            (simState.visualFlags && simState.visualFlags.speedGhosts && simState.activeAttack))
      );

    if (built.trailSockets.tipR && built.trailSockets.baseR) {
      built.trailSockets.tipR.getWorldPosition(tmpTipR);
      built.trailSockets.baseR.getWorldPosition(tmpBaseR);
      trailR.sample(tmpTipR, tmpBaseR, isAttacking, safeDt);
    }
    if (trailL && built.trailSockets.tipL && built.trailSockets.baseL) {
      const leftVisible = built.leftMesh ? built.leftMesh.visible : false;
      built.trailSockets.tipL.getWorldPosition(tmpTipL);
      built.trailSockets.baseL.getWorldPosition(tmpBaseL);
      trailL.sample(tmpTipL, tmpBaseL, isAttacking && leftVisible, safeDt);
    }
  }

  function dispose() {
    trailR.dispose();
    if (trailL) trailL.dispose();
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
  }

  return {
    key,
    rightMesh: built.rightMesh,
    leftMesh: built.leftMesh,
    mainHand: built.rightMesh,
    offHand: built.leftMesh,
    hipProp: built.hipProp || null,
    trailR,
    trailL,
    trailSockets: built.trailSockets,
    trailColor: built.trailColor,
    trailColorAlt: built.trailColorAlt,
    setMode,
    setCharge,
    setTetherTarget,
    triggerSwingTrail,
    triggerSpecialFlash,
    update,
    dispose,
  };
}

// ============================================================================
// PUBLIC FACTORY: createDeployableProp(THREE_or_type, maybeType, maybeOptions)
// ============================================================================
export function createDeployableProp(THREE_or_type, maybeType, maybeOptions) {
  const passedThree = isThreeLike(THREE_or_type);
  const THREE = passedThree ? THREE_or_type : DEFAULT_THREE;
  const type = String(passedThree ? maybeType : THREE_or_type || 'alert_mine').toLowerCase();
  const options = (passedThree ? maybeOptions : maybeType) || {};

  const group = new THREE.Group();
  group.name = `deployable_${type}`;
  const geos = [];
  const mats = [];
  let t = 0;
  let updateFn = null;

  if (type === 'alert_mine') {
    const bodyMat = stdMat(THREE, { color: 0x1e242d, metalness: 0.78, roughness: 0.3 }, mats);
    const domeMat = stdMat(THREE, { color: 0xffaa00, emissive: 0xff8800, emissiveIntensity: 2.0 }, mats);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffaa22,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    mats.push(ringMat);
    addMesh(THREE, group, new THREE.CylinderGeometry(0.24, 0.28, 0.1, 6), bodyMat, [0, 0.05, 0], null, geos);
    addMesh(THREE, group, new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), domeMat, [0, 0.09, 0], null, geos);
    const ring = addMesh(
      THREE,
      group,
      new THREE.RingGeometry(options.radius ? options.radius - 0.14 : 1.65, options.radius || 1.8, 24),
      ringMat,
      [0, 0.02, 0],
      [-Math.PI / 2, 0, 0],
      geos
    );
    updateFn = (dt, state) => {
      t += dt;
      const armed = !state || state.armed !== false;
      domeMat.emissiveIntensity = armed ? 1.5 + Math.abs(Math.sin(t * 10)) * 2.2 : 0.4;
      ringMat.opacity = armed ? 0.35 + Math.abs(Math.sin(t * 6)) * 0.3 : 0.15;
      ring.rotation.z = t * 0.8;
    };
  } else if (type === 'fiber_tether' || type === 'red_tape_tether') {
    const isRed = type === 'red_tape_tether';
    const beamMat = stdMat(
      THREE,
      {
        color: isRed ? 0xff2a4b : 0x00e5ff,
        emissive: isRed ? 0xff2a4b : 0x00e5ff,
        emissiveIntensity: 1.9,
      },
      mats
    );
    const beam = addMesh(THREE, group, new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6), beamMat, [0, 0.18, 0], [Math.PI / 2, 0, 0], geos);
    updateFn = (dt, state) => {
      t += dt;
      beamMat.emissiveIntensity = 1.4 + Math.sin(t * 14) * 0.6;
      if (state && state.from && state.to) {
        const dx = state.to.x - state.from.x;
        const dy = (state.to.y ?? 0.2) - (state.from.y ?? 0.2);
        const dz = state.to.z - state.from.z;
        const dist = Math.hypot(dx, dy, dz) || 0.01;
        group.position.set((state.from.x + state.to.x) * 0.5, ((state.from.y ?? 0.2) + (state.to.y ?? 0.2)) * 0.5, (state.from.z + state.to.z) * 0.5);
        beam.scale.set(1, dist, 1);
        group.lookAt(state.to.x, state.to.y ?? 0.2, state.to.z);
      }
    };
  } else if (type === 'red_tape_seal') {
    const r = options.radius || 2.1;
    const sealMat = new THREE.MeshBasicMaterial({
      color: 0xff2a4b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xd4af37,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    mats.push(sealMat, innerMat);
    const outer = addMesh(THREE, group, new THREE.RingGeometry(r - 0.16, r, 24), sealMat, [0, 0.03, 0], [-Math.PI / 2, 0, 0], geos);
    const inner = addMesh(THREE, group, new THREE.RingGeometry(r * 0.48, r * 0.56, 6), innerMat, [0, 0.035, 0], [-Math.PI / 2, 0, 0], geos);
    updateFn = (dt) => {
      t += dt;
      outer.rotation.z = t * 1.4;
      inner.rotation.z = -t * 2.2;
      sealMat.opacity = 0.55 + Math.sin(t * 10) * 0.2;
    };
  } else if (type === 'chaff_smoke') {
    const smokeMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      wireframe: true,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    mats.push(smokeMat);
    const puffs = [];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      puffs.push(
        addMesh(THREE, group, new THREE.IcosahedronGeometry(0.55 + (i % 2) * 0.2, 1), smokeMat, [Math.cos(a) * 0.5, 0.8 + i * 0.15, Math.sin(a) * 0.5], null, geos)
      );
    }
    updateFn = (dt) => {
      t += dt;
      const scale = 1 + t * 0.9;
      group.scale.setScalar(scale);
      smokeMat.opacity = Math.max(0, 0.52 - t * 0.35);
      for (const p of puffs) p.rotation.y += dt * 1.5;
    };
  } else if (type === 'keycap_burst' || type === 'sticky_note_burst') {
    const isKeycap = type === 'keycap_burst';
    const colors = isKeycap ? [0x00ff88, 0x00e5ff, 0xa855f7, 0xff4d94] : [0xfef08a, 0xfda4af, 0x86efac, 0xfdba74];
    const pieces = [];
    for (let i = 0; i < 8; i++) {
      const m = stdMat(THREE, { color: colors[i % colors.length], emissive: colors[i % colors.length], emissiveIntensity: isKeycap ? 1.2 : 0.3 }, mats);
      const geo = isKeycap ? new THREE.BoxGeometry(0.06, 0.045, 0.06) : new THREE.BoxGeometry(0.11, 0.11, 0.008);
      const p = addMesh(THREE, group, geo, m, [0, 0.9, 0], null, geos);
      const ang = (i / 8) * Math.PI * 2;
      p.userData.vel = new THREE.Vector3(Math.cos(ang) * (2.6 + (i % 3) * 0.8), 2.8 + (i % 2) * 1.2, Math.sin(ang) * (2.6 + (i % 3) * 0.8));
      pieces.push(p);
    }
    updateFn = (dt) => {
      t += dt;
      for (const p of pieces) {
        p.userData.vel.y -= 9.2 * dt;
        p.position.addScaledVector(p.userData.vel, dt);
        if (p.position.y < 0.03) {
          p.position.y = 0.03;
          p.userData.vel.multiplyScalar(0.35);
        }
        p.rotation.x += dt * 7;
        p.rotation.y += dt * 5;
      }
    };
  } else if (type === 'compute_clone') {
    const cloneMat = new THREE.MeshBasicMaterial({
      color: options.color ?? 0x00f0b5,
      wireframe: true,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    mats.push(cloneMat);
    addMesh(THREE, group, new THREE.CapsuleGeometry(0.24, 0.9, 4, 8), cloneMat, [0, 0.92, 0], null, geos);
    addMesh(THREE, group, new THREE.SphereGeometry(0.15, 8, 6), cloneMat, [0, 1.56, 0], null, geos);
    updateFn = (dt) => {
      t += dt;
      cloneMat.opacity = Math.max(0.08, 0.68 - t * 0.45);
      group.position.y = Math.sin(t * 14) * 0.02;
    };
  } else if (type === 'wet_floor_pylon') {
    const wfTex = getWetFloorTexture(THREE);
    const pylonMat = stdMat(THREE, { color: wfTex ? 0xffffff : 0xfacc15, map: wfTex || null, roughness: 0.35 }, mats);
    addMesh(THREE, group, new THREE.BoxGeometry(0.34, 0.62, 0.025), pylonMat, [0, 0.3, 0.11], [-0.28, 0, 0], geos);
    addMesh(THREE, group, new THREE.BoxGeometry(0.34, 0.62, 0.025), pylonMat, [0, 0.3, -0.11], [0.28, 0, 0], geos);
  } else if (type === 'wax_strip' || type === 'fresh_wax_strip') {
    const waxMat = stdMat(
      THREE,
      {
        color: 0xd9f99d,
        emissive: 0x4cff1a,
        emissiveIntensity: 0.28,
        metalness: 0.95,
        roughness: 0.04,
        transparent: true,
        opacity: 0.52,
      },
      mats
    );
    addMesh(THREE, group, new THREE.CircleGeometry(options.radius || 2.4, 24), waxMat, [0, 0.015, 0], [-Math.PI / 2, 0, 0], geos);
    updateFn = (dt) => {
      t += dt;
      waxMat.emissiveIntensity = 0.22 + Math.sin(t * 5) * 0.1;
    };
  } else if (type === 'kpi_arrow_dart') {
    const dartMat = stdMat(THREE, { color: 0xffaa22, emissive: 0xff8c00, emissiveIntensity: 2.0 }, mats);
    addMesh(THREE, group, new THREE.ConeGeometry(0.08, 0.36, 4), dartMat, [0, 0, 0.14], [Math.PI / 2, Math.PI / 4, 0], geos);
    addMesh(THREE, group, new THREE.BoxGeometry(0.02, 0.02, 0.38), dartMat, [0, 0, -0.14], null, geos);
    updateFn = (dt) => {
      t += dt;
      group.rotation.z += dt * 16;
    };
  } else {
    const fallbackMat = stdMat(THREE, { color: 0x4cff1a, emissive: 0x4cff1a, emissiveIntensity: 1.4 }, mats);
    addMesh(THREE, group, new THREE.OctahedronGeometry(0.22, 0), fallbackMat, [0, 0.25, 0], null, geos);
    updateFn = (dt) => {
      group.rotation.y += dt * 3;
    };
  }

  return {
    group,
    update(dt = 1 / 60, state = null) {
      if (updateFn) updateFn(Math.max(0.001, Math.min(0.1, dt)), state);
    },
    dispose() {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

export default {
  resolveEmployeeWeaponKey,
  createEmployeeWeapon,
  createWeaponRibbonTrail,
  createDeployableProp,
};
