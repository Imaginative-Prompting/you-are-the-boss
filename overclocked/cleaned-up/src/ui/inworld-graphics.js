/**
 * src/ui/inworld-graphics.js
 * Procedural Canvas2D -> THREE.CanvasTexture in-world graphics & animated displays
 * for OVERCLOCKED: THE LAST ALL-HANDS (Verdant Silicon / The Prism Penthouse).
 *
 * Owner: Session 81 (@meeting)
 * Consumed by: @66–@74 (@arena), @65 (@employees), @75–@80 (@meeting), @82–@87 (@cinematics), @30 (@attacks1)
 *
 * Strictly original parody assets: ZERO real company/person/product names or logos.
 */

import * as THREE from 'three';

// ---------------------------------------------------------------------------
// 1. BRAND PALETTE & TYPOGRAPHY (synced with notes/art-direction-bible.md)
// ---------------------------------------------------------------------------

export const BRAND_PALETTE = Object.freeze({
  obsidian: '#0D1014',
  obsidianDeep: '#06080B',
  slate: '#161A20',
  gunmetal: '#2B313B',
  smokedGlass: '#121820',
  titanium: '#8F9EA8',
  titaniumBright: '#D5E0E6',
  white: '#F2F7F5',
  warmTungsten: '#FFB56B',
  warmAmber: '#E8923A',
  walnut: '#3A2418',
  emerald: '#4CFF1A',
  emeraldMid: '#28D800',
  emeraldDeep: '#0D4A14',
  coolantCyan: '#00F0A8',
  cyanBright: '#38E4FF',
  waferGold: '#E6B84C',
  waferBright: '#FFD97D',
  copper: '#D87A3C',
  ovenOrange: '#FF5A1F',
  crimson: '#FF2A4B',
  crimsonDark: '#8A0F24',
  worklinkPurple: '#7B83EB',
  handGold: '#F2C811',
  violet: '#9D7BFF',
});

export const FONT_STACK = Object.freeze({
  display: '"Space Grotesk", "Inter", system-ui, -apple-system, sans-serif',
  sans: '"Inter", system-ui, -apple-system, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  serif: '"Cinzel", Georgia, serif',
});

export const BRAND_TOKENS = Object.freeze({
  companyName: 'Verdant Silicon',
  ticker: '$VRDT',
  ceoName: 'Jett Mercer',
  phase2Title: 'Mercer, Overclocked Singularity',
  campusName: 'The Prism Campus',
  arenaName: 'The Prism Penthouse',
  meetingApp: 'WorkLink',
  keynoteName: 'KeyPulse',
  gpuProduct: 'VTX 9090 Foundry Edition',
  rackProduct: 'VGX-7200 Liquid Monolith',
  frameGenName: '4x Phantom-Frame Gen',
  digitalTwinName: 'PrismVerse',
  dinerOrigin: "Sunny's 24-Hour Pancake House (Booth #4, 1993)",
  palette: BRAND_PALETTE,
  fonts: FONT_STACK,
  worklink: Object.freeze({
    canvas: '#1F1F1F',
    surface: '#292929',
    border: '#3B3B3B',
    hover: '#383838',
    accent: '#7B83EB',
    accentDark: '#6264A7',
    handGold: '#F2C811',
    leaveRed: '#C4314B',
    leaveRedHover: '#A7283E',
    darkTile: '#181818',
  }),
  zIndex: Object.freeze({
    canvas: 0,
    bossHud: 10,
    worklink: 20,
    letterbox: 30,
    overlays: 40,
    menus: 50,
  }),
});

// ---------------------------------------------------------------------------
// 2. CANONICAL 13 EMPLOYEES + CEO PROFILE DATA
//    Synced 1:1 with notes/employee-appearance-bible.md + S1 canonical names
// ---------------------------------------------------------------------------

export const EMPLOYEE_BADGE_PROFILES = Object.freeze({
  jett: {
    id: 'jett',
    code: '#0000',
    name: 'JETT MERCER',
    shortName: 'Jett Mercer',
    role: 'FOUNDER & CEO',
    dept: 'OFFICE OF THE CEO',
    tenure: '33 YRS',
    lanyardText: 'FOUNDER // ALL ACCESS',
    clearance: 'EXECUTIVE',
    accent: BRAND_PALETTE.emerald,
    skin: '#d9b194',
    hair: '#dce0e6',
    outfit: '#111317',
    collar: '#1f232a',
    glasses: 'rimless_emerald',
    headgear: 'swept_silver',
    secret: false,
  },
  'emp-01': {
    id: 'emp-01',
    alias: 'devon',
    index: 1,
    code: '#9482',
    name: 'DEVON PARK',
    shortName: 'Devon',
    role: 'SUMMER INTERN',
    dept: 'PLATFORM ENG',
    tenure: '2 WKS',
    lanyardText: 'INTERN / TEMP',
    clearance: 'TEMP VISITOR',
    accent: '#D8F020',
    skin: '#d8a684',
    hair: '#3b2a20',
    outfit: '#23282e',
    collar: '#00c46a',
    glasses: 'none',
    headgear: 'backwards_cap',
    capColor: '#00c46a',
    secret: false,
  },
  'emp-02': {
    id: 'emp-02',
    alias: 'chloe',
    index: 2,
    code: '#4812',
    name: 'CHLOE BENNETT',
    shortName: 'Chloe',
    role: 'UX DESIGNER',
    dept: 'DESIGN SYSTEMS',
    tenure: '4 MOS',
    lanyardText: 'DESIGN SYS',
    clearance: 'L3 PRODUCT',
    accent: '#4CFF1A',
    skin: '#e8bfa0',
    hair: '#4a2820',
    outfit: '#d9ddd4',
    collar: '#262930',
    glasses: 'round_tortoise',
    headgear: 'stylus_bun',
    secret: false,
  },
  'emp-03': {
    id: 'emp-03',
    alias: 'marcus',
    index: 3,
    code: '#7104',
    name: 'MARCUS VANCE',
    shortName: 'Marcus',
    role: 'GROWTH HACKER',
    dept: 'DEMAND GEN',
    tenure: '11 MOS',
    lanyardText: 'GROWTH',
    clearance: 'L4 METRICS',
    accent: '#FFB56B',
    skin: '#c48a62',
    hair: '#3a281d',
    outfit: '#1b263b',
    collar: '#6e859c',
    glasses: 'earbuds',
    headgear: 'undercut',
    secret: false,
  },
  'emp-04': {
    id: 'emp-04',
    alias: 'priya',
    index: 4,
    code: '#4091',
    name: 'PRIYA NAIR',
    shortName: 'Priya',
    role: 'DEVOPS ENGINEER',
    dept: 'SITE RELIABILITY',
    tenure: '2 YRS',
    lanyardText: 'SRE // ON-CALL',
    clearance: 'L5 INFRA',
    accent: '#00F0A8',
    skin: '#8d5b3e',
    hair: '#15161a',
    outfit: '#282c34',
    collar: '#333a42',
    glasses: 'neck_headset',
    headgear: 'high_ponytail',
    secret: false,
  },
  'emp-05': {
    id: 'emp-05',
    alias: 'toby',
    index: 5,
    code: '#31088',
    name: 'TOBY BROOKS',
    shortName: 'Toby',
    role: 'PRODUCT MANAGER',
    dept: 'ROADMAP OPS',
    tenure: '3.5 YRS',
    lanyardText: 'PM // ROADMAP',
    clearance: 'L5 PRODUCT',
    accent: '#4CFF1A',
    skin: '#e5b898',
    hair: '#6a4c36',
    outfit: '#2b3a4d',
    collar: '#f0f3f7',
    glasses: 'earpiece',
    headgear: 'side_part',
    secret: false,
  },
  'emp-06': {
    id: 'emp-06',
    alias: 'elena',
    index: 6,
    code: '#19402',
    name: 'ELENA NOVAK',
    shortName: 'Elena',
    role: 'SR. GRAPHICS ENG',
    dept: 'RAY-TRACING LAB',
    tenure: '5 YRS',
    lanyardText: 'GRAPHICS // RT',
    clearance: 'L6 SILICON',
    accent: '#38E4FF',
    skin: '#dfb295',
    hair: '#241b19',
    outfit: '#191d24',
    collar: '#38E4FF',
    glasses: 'ar_cyan_magenta',
    headgear: 'half_up',
    secret: false,
  },
  'emp-07': {
    id: 'emp-07',
    alias: 'darius',
    index: 7,
    code: '#09811',
    name: 'DARIUS GRANT',
    shortName: 'Darius',
    role: 'STAFF SECURITY',
    dept: 'ZERO-TRUST SEC',
    tenure: '7 YRS',
    lanyardText: 'ZERO-TRUST // KEY',
    clearance: 'L7 SECURITY',
    accent: '#00E5FF',
    skin: '#6b442a',
    hair: '#111216',
    outfit: '#16191f',
    collar: '#00E5FF',
    glasses: 'rimless_cyan',
    headgear: 'slick_back',
    secret: false,
  },
  'emp-08': {
    id: 'emp-08',
    alias: 'sora',
    index: 8,
    code: '#04217',
    name: 'SORA TAKAHASHI',
    shortName: 'Sora',
    role: 'PRINCIPAL ML',
    dept: 'FOUNDATION MODELS',
    tenure: '9 YRS',
    lanyardText: 'PRINCIPAL // ML',
    clearance: 'L8 RESEARCH',
    accent: '#9D7BFF',
    skin: '#e8c7b0',
    hair: '#1c1e28',
    outfit: '#1e1d29',
    collar: '#9D7BFF',
    glasses: 'ar_violet',
    headgear: 'silver_bob',
    secret: false,
  },
  'emp-09': {
    id: 'emp-09',
    alias: 'gideon',
    index: 9,
    code: '#01104',
    name: 'GIDEON SHAW',
    shortName: 'Gideon',
    role: 'DISTINGUISHED ARCH',
    dept: 'LITHOGRAPHY',
    tenure: '12 YRS',
    lanyardText: '12 YR // ARCH',
    clearance: 'L9 FELLOW',
    accent: '#E6B84C',
    skin: '#c99778',
    hair: '#8f959e',
    outfit: '#2c3038',
    collar: '#4e5968',
    glasses: 'wire_drafting',
    headgear: 'grey_beard',
    secret: false,
  },
  'emp-10': {
    id: 'emp-10',
    alias: 'maren',
    index: 10,
    code: '#001',
    name: 'MAREN LINDQVIST',
    shortName: 'Maren',
    role: 'CO-FOUNDER & FELLOW',
    dept: 'SILICON ARCHITECTURE',
    tenure: '16 YRS',
    lanyardText: 'REV 0.1 // #001',
    clearance: 'FOUNDING #001',
    accent: '#FFD97D',
    skin: '#ddb094',
    hair: '#3b3d44',
    outfit: '#14171c',
    collar: '#C8D3DC',
    glasses: 'rimless_silver',
    headgear: 'sharp_bun',
    secret: false,
  },
  'emp-11': {
    id: 'emp-11',
    alias: 'auditor',
    index: 11,
    code: '#AUD-409',
    name: 'QUINN HALE',
    shortName: 'Quinn Hale',
    role: 'COMPLIANCE AUDITOR',
    dept: 'EXTERNAL OVERSIGHT',
    tenure: 'EXTERNAL',
    lanyardText: 'EXTERNAL AUDIT // LVL-9',
    clearance: 'AUDIT OVERRIDE',
    accent: '#FF2A4B',
    skin: '#e4baa0',
    hair: '#565a63',
    outfit: '#202228',
    collar: '#c81e3a',
    glasses: 'rect_gold',
    headgear: 'silver_chignon',
    secret: true,
  },
  'emp-12': {
    id: 'emp-12',
    alias: 'hank',
    index: 12,
    code: '#0008',
    name: 'HANK KOWALSKI',
    shortName: 'Hank',
    role: 'BUILDING OPS LEAD',
    dept: 'PRISM FACILITIES',
    tenure: '18 YRS',
    lanyardText: 'OPS // 18 YR',
    clearance: 'MASTER KEY',
    accent: '#D8F020',
    skin: '#cf9b7c',
    hair: '#6d655e',
    outfit: '#d8f020',
    collar: '#1f2c3d',
    glasses: 'goggles_brim',
    headgear: 'facilities_cap',
    secret: true,
  },
  'emp-13': {
    id: 'emp-13',
    alias: 'kyle',
    index: 13,
    code: '#000-QA',
    name: 'KYLE BRIGGS (QA)',
    shortName: 'Kyle',
    role: 'QA SPEEDRUNNER',
    dept: 'NIGHT SHIFT QA',
    tenure: '6 YRS (TEMP)',
    lanyardText: 'CONTRACTOR - NO EQUITY',
    clearance: 'NO EQUITY',
    accent: '#00F0A8',
    skin: '#e2b99b',
    hair: '#2c3036',
    outfit: '#2c3036',
    collar: '#4CFF1A',
    glasses: 'box_slits',
    headgear: 'gpu_box',
    secret: true,
  },
});

// Clean up Toby's display name cleanly
const _ID_ALIAS_MAP = {
  jett: 'jett',
  boss: 'jett',
  mercer: 'jett',
  '0': 'jett',
  '1': 'emp-01', '01': 'emp-01', 'emp-01': 'emp-01', 'emp_01': 'emp-01', 'emp-01-devon': 'emp-01', devon: 'emp-01', intern: 'emp-01',
  '2': 'emp-02', '02': 'emp-02', 'emp-02': 'emp-02', 'emp_02': 'emp-02', 'emp-02-chloe': 'emp-02', chloe: 'emp-02', ux: 'emp-02',
  '3': 'emp-03', '03': 'emp-03', 'emp-03': 'emp-03', 'emp_03': 'emp-03', 'emp-03-marcus': 'emp-03', marcus: 'emp-03', growth: 'emp-03',
  '4': 'emp-04', '04': 'emp-04', 'emp-04': 'emp-04', 'emp_04': 'emp-04', 'emp-04-priya': 'emp-04', priya: 'emp-04', devops: 'emp-04',
  '5': 'emp-05', '05': 'emp-05', 'emp-05': 'emp-05', 'emp_05': 'emp-05', 'emp-05-toby': 'emp-05', toby: 'emp-05', pm: 'emp-05',
  '6': 'emp-06', '06': 'emp-06', 'emp-06': 'emp-06', 'emp_06': 'emp-06', 'emp-06-elena': 'emp-06', elena: 'emp-06', graphics: 'emp-06',
  '7': 'emp-07', '07': 'emp-07', 'emp-07': 'emp-07', 'emp_07': 'emp-07', 'emp-07-darius': 'emp-07', darius: 'emp-07', security: 'emp-07',
  '8': 'emp-08', '08': 'emp-08', 'emp-08': 'emp-08', 'emp_08': 'emp-08', 'emp-08-sora': 'emp-08', sora: 'emp-08', ml: 'emp-08',
  '9': 'emp-09', '09': 'emp-09', 'emp-09': 'emp-09', 'emp_09': 'emp-09', 'emp-09-gideon': 'emp-09', gideon: 'emp-09', architect: 'emp-09',
  '10': 'emp-10', 'emp-10': 'emp-10', 'emp_10': 'emp-10', 'emp-10-maren': 'emp-10', maren: 'emp-10', cofounder: 'emp-10', fellow: 'emp-10',
  '11': 'emp-11', 'emp-11': 'emp-11', 'emp_11': 'emp-11', 'emp-11-auditor': 'emp-11', auditor: 'emp-11', quinn: 'emp-11', 'quinn hale': 'emp-11', vera: 'emp-11',
  '12': 'emp-12', 'emp-12': 'emp-12', 'emp_12': 'emp-12', 'emp-12-hank': 'emp-12', hank: 'emp-12', ops: 'emp-12', facilities: 'emp-12',
  '13': 'emp-13', 'emp-13': 'emp-13', 'emp_13': 'emp-13', 'emp-13-kyle': 'emp-13', kyle: 'emp-13', qa: 'emp-13', boxhead: 'emp-13',
};

export function normalizeEmployeeId(raw) {
  if (raw == null) return 'emp-01';
  if (typeof raw === 'object' && raw.id) raw = raw.id;
  const key = String(raw).trim().toLowerCase();
  if (_ID_ALIAS_MAP[key]) return _ID_ALIAS_MAP[key];
  for (const [k, v] of Object.entries(_ID_ALIAS_MAP)) {
    if (k.length >= 4 && key.includes(k)) return v;
  }
  return 'emp-01';
}

export function getEmployeeProfile(raw) {
  const id = normalizeEmployeeId(raw);
  const p = EMPLOYEE_BADGE_PROFILES[id] || EMPLOYEE_BADGE_PROFILES['emp-01'];
  return {
    ...p,
    name: p.displayName || p.name,
  };
}

// ---------------------------------------------------------------------------
// 3. CANVAS & THREE.JS TEXTURE UTILITIES
// ---------------------------------------------------------------------------

const _staticTextureCache = new Map();

function createCanvas(width, height) {
  if (typeof document === 'undefined') {
    throw new Error('[inworld-graphics] Canvas creation requires a browser DOM');
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: true });
  return { canvas, ctx };
}

function makeThreeTexture(canvas, { animated = false, repeat = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if (animated) {
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
  } else {
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
  }
  tex.needsUpdate = true;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function chamferRect(ctx, x, y, w, h, cut = 12) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

function drawScanlines(ctx, w, h, alpha = 0.08, step = 4) {
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
  for (let y = 0; y < h; y += step) {
    ctx.fillRect(0, y, w, 1);
  }
  ctx.restore();
}

function drawGlassGlare(ctx, w, h, alpha = 0.06) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, w * 0.85, h * 0.9);
  grad.addColorStop(0, `rgba(255, 255, 255, ${alpha * 1.4})`);
  grad.addColorStop(0.28, `rgba(255, 255, 255, ${alpha * 0.25})`);
  grad.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(1, `rgba(76, 255, 26, ${alpha * 0.35})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawBrushedMetal(ctx, x, y, w, h, baseHex = '#1A2027', streakAlpha = 0.05) {
  ctx.save();
  ctx.fillStyle = baseHex;
  ctx.fillRect(x, y, w, h);
  const sheen = ctx.createLinearGradient(x, y, x + w, y + h);
  sheen.addColorStop(0, 'rgba(255,255,255,0.09)');
  sheen.addColorStop(0.35, 'rgba(255,255,255,0.0)');
  sheen.addColorStop(0.62, 'rgba(255,255,255,0.07)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);

  // Deterministic brushed lines
  let seed = 1337;
  for (let i = 0; i < Math.floor(h / 2); i++) {
    seed = (seed * 16807) % 2147483647;
    const v = (seed % 100) / 100;
    ctx.fillStyle = v > 0.5
      ? `rgba(255,255,255,${streakAlpha * v})`
      : `rgba(0,0,0,${streakAlpha * (1 - v)})`;
    ctx.fillRect(x, y + i * 2, w, 1);
  }
  ctx.restore();
}

function drawDamageAndGlitch(ctx, w, h, damage = 0, glitch = 0, time = 0) {
  if (damage <= 0.01 && glitch <= 0.01) return;
  ctx.save();

  // Horizontal RGB glitch bars
  if (glitch > 0.02) {
    const barCount = Math.ceil(4 + glitch * 10);
    for (let i = 0; i < barCount; i++) {
      // The bars wander slowly over the screen; they used to stand somewhere else in every picture
      const at = i * 0.381 + 0.13 + time * (0.03 + (i % 3) * 0.012);
      const by = Math.floor((at - Math.floor(at)) * h);
      const bh = Math.max(2, Math.floor((0.01 + glitch * 0.04) * h * ((i % 3) + 1) * 0.4));
      const shift = Math.sin(time * 1.7 + i * 7.1) * 18 * glitch;
      ctx.fillStyle = i % 2 === 0
        ? `rgba(76, 255, 26, ${0.14 * glitch})`
        : `rgba(0, 240, 168, ${0.14 * glitch})`;
      ctx.fillRect(shift, by, w, bh);
      if (glitch > 0.55 && i % 3 === 0) {
        ctx.fillStyle = `rgba(255, 42, 75, ${0.16 * glitch})`;
        ctx.fillRect(-shift * 0.7, by + 2, w * 0.6, Math.max(2, bh * 0.5));
      }
    }
  }

  // Cracked OLED glass fracture lines
  if (damage > 0.15) {
    const cx = w * 0.78;
    const cy = h * 0.28;
    const rays = Math.min(9, Math.floor(3 + damage * 7));
    ctx.strokeStyle = `rgba(220, 245, 235, ${Math.min(0.65, damage * 0.7)})`;
    ctx.lineWidth = 1.5;
    for (let r = 0; r < rays; r++) {
      const ang = (r / rays) * Math.PI * 2 + 0.35;
      const len = (0.14 + (r % 3) * 0.09) * Math.min(w, h) * damage;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      const mx = cx + Math.cos(ang + 0.1) * len * 0.52;
      const my = cy + Math.sin(ang + 0.1) * len * 0.52;
      ctx.lineTo(mx, my);
      ctx.lineTo(cx + Math.cos(ang - 0.06) * len, cy + Math.sin(ang - 0.06) * len);
      ctx.stroke();
    }
    // Dead pixel cluster at impact
    ctx.fillStyle = `rgba(4, 6, 8, ${Math.min(0.9, damage * 0.9)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 4 + damage * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

// ---------------------------------------------------------------------------
// 4. ORIGINAL VERDANT SILICON PRISM / HEX-CHIP EMBLEM (100% original!)
// ---------------------------------------------------------------------------

/**
 * Draws the original Verdant Silicon geometric Prism + Hex-Wafer emblem.
 * Zero eyes, zero spirals, zero resemblance to any real GPU logo.
 */
export function drawVerdantEmblem(ctx, x, y, radius, opts = {}) {
  const {
    variant = 'emerald', // 'emerald' | 'gold' | 'white' | 'overclock' | 'monochrome'
    glow = true,
    withWordmark = false,
  } = opts;

  const primary =
    variant === 'gold' ? BRAND_PALETTE.waferGold :
    variant === 'white' ? BRAND_PALETTE.white :
    variant === 'overclock' ? BRAND_PALETTE.coolantCyan :
    variant === 'monochrome' ? '#9AA8A2' :
    BRAND_PALETTE.emerald;

  const secondary =
    variant === 'gold' ? BRAND_PALETTE.waferBright :
    variant === 'overclock' ? BRAND_PALETTE.waferGold :
    variant === 'white' ? '#B9C7C2' :
    BRAND_PALETTE.coolantCyan;

  ctx.save();
  ctx.translate(x, y);

  if (glow) {
    ctx.shadowColor = primary;
    ctx.shadowBlur = radius * 0.45;
  }

  // Outer precision hexagonal silicon wafer ring
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = primary;
  ctx.lineWidth = Math.max(2, radius * 0.085);
  ctx.stroke();

  // Micro-trace silicon pins extending from 6 flat edges
  ctx.shadowBlur = 0;
  ctx.strokeStyle = primary;
  ctx.lineWidth = Math.max(1.5, radius * 0.05);
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 3;
    const r0 = radius * 0.87;
    const r1 = radius * 1.14;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }

  // Inner dark obsidian hex fill
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const px = Math.cos(a) * (radius * 0.84);
    const py = Math.sin(a) * (radius * 0.84);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = variant === 'white' ? 'rgba(13,16,20,0.45)' : 'rgba(10, 14, 16, 0.88)';
  ctx.fill();

  // Equilateral 3D-faceted Prism Triangle (the fundamental 3D primitive!)
  const triR = radius * 0.62;
  const topY = -triR * 0.92;
  const botY = triR * 0.68;
  const halfW = triR * 0.92;
  const centerY = triR * 0.08;

  // Left facet
  ctx.beginPath();
  ctx.moveTo(0, topY);
  ctx.lineTo(-halfW, botY);
  ctx.lineTo(0, centerY);
  ctx.closePath();
  ctx.fillStyle = primary;
  ctx.globalAlpha = 0.92;
  ctx.fill();

  // Right facet (lighter refracted tone)
  ctx.beginPath();
  ctx.moveTo(0, topY);
  ctx.lineTo(halfW, botY);
  ctx.lineTo(0, centerY);
  ctx.closePath();
  ctx.fillStyle = secondary;
  ctx.globalAlpha = 0.72;
  ctx.fill();

  // Bottom facet (deep emerald/obsidian shadow)
  ctx.beginPath();
  ctx.moveTo(-halfW, botY);
  ctx.lineTo(halfW, botY);
  ctx.lineTo(0, centerY);
  ctx.closePath();
  ctx.fillStyle = variant === 'gold' ? '#8C6518' : BRAND_PALETTE.emeraldDeep;
  ctx.globalAlpha = 0.95;
  ctx.fill();

  // Crisp inner prism wireframe highlight
  ctx.globalAlpha = 1;
  ctx.strokeStyle = BRAND_PALETTE.white;
  ctx.lineWidth = Math.max(1.2, radius * 0.04);
  ctx.beginPath();
  ctx.moveTo(0, topY);
  ctx.lineTo(halfW, botY);
  ctx.lineTo(-halfW, botY);
  ctx.closePath();
  ctx.moveTo(0, topY);
  ctx.lineTo(0, centerY);
  ctx.moveTo(-halfW, botY);
  ctx.lineTo(0, centerY);
  ctx.moveTo(halfW, botY);
  ctx.lineTo(0, centerY);
  ctx.stroke();

  if (withWordmark) {
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 ${Math.round(radius * 0.52)}px ${FONT_STACK.display}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('VERDANT SILICON', 0, radius * 1.24);
    ctx.fillStyle = primary;
    ctx.font = `600 ${Math.round(radius * 0.24)}px ${FONT_STACK.mono}`;
    ctx.fillText('$VRDT // THE PRISM CAMPUS', 0, radius * 1.84);
  }

  ctx.restore();
}

export function getEmblemDecalTexture(opts = {}) {
  const {
    size = 1024,
    variant = 'emerald',
    withWordmark = true,
    transparent = true,
    ringText = true,
  } = opts;
  const cacheKey = `emblem:${size}:${variant}:${withWordmark}:${transparent}:${ringText}`;
  if (_staticTextureCache.has(cacheKey)) return _staticTextureCache.get(cacheKey);

  const { canvas, ctx } = createCanvas(size, size);
  if (!transparent) {
    ctx.fillStyle = BRAND_PALETTE.obsidian;
    ctx.fillRect(0, 0, size, size);
  }

  const cx = size * 0.5;
  const cy = withWordmark ? size * 0.43 : size * 0.5;
  const r = size * (withWordmark ? 0.27 : 0.34);

  if (ringText) {
    ctx.save();
    ctx.strokeStyle = variant === 'gold' ? 'rgba(230,184,76,0.35)' : 'rgba(76,255,26,0.32)';
    ctx.lineWidth = Math.max(2, size * 0.004);
    ctx.setLineDash([size * 0.025, size * 0.012]);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawVerdantEmblem(ctx, cx, cy, r, { variant, glow: true, withWordmark });

  const tex = makeThreeTexture(canvas, { animated: false });
  _staticTextureCache.set(cacheKey, tex);
  return tex;
}

export function getEmblemDataURL(opts = {}) {
  const size = opts.size || 256;
  const { canvas, ctx } = createCanvas(size, size);
  drawVerdantEmblem(ctx, size * 0.5, size * 0.5, size * 0.38, {
    variant: opts.variant || 'emerald',
    glow: opts.glow !== false,
    withWordmark: Boolean(opts.withWordmark),
  });
  return canvas.toDataURL('image/png');
}

// ---------------------------------------------------------------------------
// 5. LIVE $VRDT STOCK TICKER & CURVED EXECUTIVE MONITORS (@67, @70, @66)
//    Supports variant: 'main' (1024x512 2:1), 'wingLeft' (1024x640 16:10),
//    'wingRight' (1024x640 16:10), 'ribbon' (1024x256 4:1)
// ---------------------------------------------------------------------------

const TICKER_HEADLINES = [
  '$VRDT ANNOUNCES ZERO-EMPLOYEE ROADMAP — ANALYSTS UPGRADE TO STRONG BUY',
  'THE MORE YOU BUY, THE MORE YOU SAVE: ACCOUNTING DEPT LAID OFF',
  'KEYPULSE BREAKTHROUGH: 4X PHANTOM FRAMES (3 OF 4 IMAGINED BY VIBES ENGINE)',
  'VGX-7200 LIQUID MONOLITH PULLS 135 kW — PENTHOUSE LIGHTS DIM ON LAUNCH',
  'FLAT ORG MILESTONE: 60 DIRECT REPORTS REDUCED TO 0 IN RECORD TIME',
  'EXECUTIVE LEATHER VAULT VALUED AT $50,400 — ZERO STYLE VARIANCE DETECTED',
  'ALL-HANDS WORKLINK CALL ATTENDANCE DROPS 90% — MARGINS HIT ALL-TIME HIGH',
  'SUNNY\'S PANCAKE HOUSE NAPKIN INSURED FOR $4.2 TRILLION',
  'PRISMVERSE DIGITAL TWIN ALERT: PENTHOUSE KITCHEN MAY BE 100% CGI',
];

// Live shared $VRDT market snapshot state (fed by @9 MarketShowmanshipEngine via extras-bootstrap.js)
const _liveMarketState = {
  hasSnapshot: false,
  marketCapT: 4.2,
  sharePrice: 142.8,
  deltaPct: 0,
  crossedTenTrillion: false,
  sentiment: 'neutral',
  tradingHalted: false,
  headline: '',
  headlineTag: '',
  ratingLabel: 'MEETS EXPECTATIONS',
  ratingColor: BRAND_PALETTE.emerald,
  ratingScore: 25,
  history: [],
};

const _activeStockDisplays = new Set();

/**
 * Push canonical snapshot from @9 MarketShowmanshipEngine into ALL active 3D $VRDT monitors.
 * Called directly at ~10Hz by src/systems/extras-bootstrap.js!
 */
export function setMarketSnapshot(snap) {
  if (!snap || typeof snap !== 'object') return;
  _liveMarketState.hasSnapshot = true;
  if (typeof snap.marketCapT === 'number' && Number.isFinite(snap.marketCapT)) {
    _liveMarketState.marketCapT = snap.marketCapT;
  }
  if (typeof snap.sharePrice === 'number' && Number.isFinite(snap.sharePrice)) {
    _liveMarketState.sharePrice = snap.sharePrice;
  }
  if (typeof snap.deltaPct === 'number' && Number.isFinite(snap.deltaPct)) {
    _liveMarketState.deltaPct = snap.deltaPct;
  }
  _liveMarketState.crossedTenTrillion = Boolean(snap.crossedTenTrillion);
  _liveMarketState.sentiment = snap.sentiment || 'neutral';
  _liveMarketState.tradingHalted = Boolean(snap.tradingHalted);
  if (snap.headline) _liveMarketState.headline = String(snap.headline);
  if (snap.headlineTag) _liveMarketState.headlineTag = String(snap.headlineTag);
  if (snap.rating) {
    if (snap.rating.label) _liveMarketState.ratingLabel = String(snap.rating.label);
    if (snap.rating.color) _liveMarketState.ratingColor = String(snap.rating.color);
    if (typeof snap.rating.score === 'number') _liveMarketState.ratingScore = snap.rating.score;
  }
  if (Array.isArray(snap.history) && snap.history.length > 0) {
    _liveMarketState.history = snap.history.slice(-36);
  }
  for (const disp of _activeStockDisplays) {
    if (typeof disp.applyMarketSnapshot === 'function') {
      disp.applyMarketSnapshot(_liveMarketState);
    }
  }
}

/**
 * Lightweight fallback hook from extras-bootstrap.js when pushing price/delta/headline directly.
 */
export function updateStockPrice(sharePrice, deltaPct = 0, headline = '') {
  setMarketSnapshot({
    sharePrice: Number(sharePrice) || _liveMarketState.sharePrice,
    deltaPct: Number(deltaPct) || 0,
    headline: headline || _liveMarketState.headline,
  });
}

export function getLiveMarketState() {
  return { ..._liveMarketState };
}

export function createStockTickerDisplay(opts = {}) {
  const variant = opts.variant || 'main';
  const defaultDims =
    variant === 'ribbon' ? [1024, 256] :
    variant === 'wingLeft' || variant === 'wingRight' ? [1024, 640] :
    [1024, 512];
  const width = opts.width || defaultDims[0];
  const height = opts.height || defaultDims[1];

  const { canvas, ctx } = createCanvas(width, height);
  const texture = makeThreeTexture(canvas, { animated: true });

  // Live financial/combat state
  const state = {
    time: 0,
    accum: 0,
    fpsInterval: 1 / (opts.fps || 12),
    phase: 1, // 1 | 2
    mode: 'combat', // 'menu' | 'opening' | 'combat' | 'phase2' | 'victory' | 'defeat'
    price: 420.0,
    targetPrice: 420.0,
    marketCapT: 4.2,
    headcount: 10,
    totalHeadcount: 10,
    defeatedCount: 0,
    bossHpPct: 1,
    bossHeat: 0,
    watts: 450,
    roomDamage: 0,
    glitch: 0,
    scrollX: 0,
    calloutText: '',
    calloutColor: BRAND_PALETTE.emerald,
    calloutTimer: 0,
    takeoverName: '',
    candles: [],
    lastEventTick: 0,
    liveDeltaPct: null,
    tradingHalted: false,
    crossedTenTrillion: false,
    ratingLabel: '',
    ratingColor: BRAND_PALETTE.emerald,
  };

  // Seed initial realistic climbing candle history
  let p = 382;
  for (let i = 0; i < 34; i++) {
    const delta = Math.sin(i * 0.55) * 3.8 + 1.15;
    const open = p;
    const close = p + delta;
    const high = Math.max(open, close) + 2.2 + (i % 3) * 1.1;
    const low = Math.min(open, close) - 1.8 - (i % 2) * 0.9;
    state.candles.push({ open, close, high, low, vol: 0.35 + (i % 5) * 0.12 });
    p = close;
  }
  state.price = p;
  state.targetPrice = p;

  function pushCandle(delta, vol = 0.7) {
    const open = state.price;
    const close = Math.max(250, open + delta);
    const high = Math.max(open, close) + Math.abs(delta) * 0.28 + 1.5;
    const low = Math.min(open, close) - Math.abs(delta) * 0.22 - 1.0;
    state.candles.push({ open, close, high, low, vol });
    if (state.candles.length > 36) state.candles.shift();
    state.price = close;
  }

  function triggerEvent(eventType, payload = {}) {
    switch (eventType) {
      case 'employeeDefeated':
      case 'ko': {
        state.defeatedCount = Math.min(state.totalHeadcount, (payload.defeatedCount ?? state.defeatedCount + 1));
        state.headcount = Math.max(0, state.totalHeadcount - state.defeatedCount);
        const jump = 28 + state.defeatedCount * 6;
        state.targetPrice += jump;
        state.marketCapT = +(4.2 + (state.defeatedCount / Math.max(1, state.totalHeadcount)) * 5.8).toFixed(2);
        pushCandle(jump, 1.0);
        const who = payload.name ? `${String(payload.name).toUpperCase()} OFFBOARDED` : 'HEADCOUNT OPTIMIZED';
        state.calloutText = `▲ +4.2% OPEX SYNERGY // ${who}`;
        state.calloutColor = BRAND_PALETTE.emerald;
        state.calloutTimer = 4.2;
        break;
      }
      case 'bossHit': {
        const dip = -(6 + Math.min(18, (payload.damage || 10) * 0.15));
        state.targetPrice = Math.max(300, state.targetPrice + dip * 0.35);
        pushCandle(dip, 0.85);
        state.calloutText = '▼ KEY-MAN VOLATILITY DETECTED';
        state.calloutColor = BRAND_PALETTE.crimson;
        state.calloutTimer = 2.0;
        state.glitch = Math.max(state.glitch, 0.35);
        break;
      }
      case 'phase2': {
        state.phase = 2;
        state.mode = 'phase2';
        state.watts = 135000;
        state.targetPrice = Math.max(state.targetPrice + 180, 999.99);
        pushCandle(145, 1.0);
        state.calloutText = '⚡ OVERCLOCKED SINGULARITY PRICED IN // 135 kW TDP';
        state.calloutColor = BRAND_PALETTE.waferGold;
        state.calloutTimer = 6.0;
        state.glitch = 0.85;
        break;
      }
      case 'victory': {
        state.mode = 'victory';
        state.headcount = 0;
        state.marketCapT = 10.0;
        state.targetPrice = 1000.0;
        pushCandle(95, 1.0);
        state.calloutText = 'HEADCOUNT: 1 // REVENUE PER EMPLOYEE: $10.00T';
        state.calloutColor = BRAND_PALETTE.emerald;
        state.calloutTimer = 999;
        break;
      }
      case 'defeat': {
        state.mode = 'defeat';
        state.takeoverName = payload.name || payload.winnerName || 'INTERIM CEO';
        pushCandle(-140, 1.0);
        state.calloutText = `EMERGENCY BOARD RESOLUTION // NEW CEO: ${String(state.takeoverName).toUpperCase()}`;
        state.calloutColor = BRAND_PALETTE.crimson;
        state.calloutTimer = 999;
        state.glitch = 0.7;
        break;
      }
      default:
        break;
    }
  }

  function renderMain() {
    const w = width;
    const h = height;
    const isP2 = state.phase === 2 || state.mode === 'phase2';
    const isDefeat = state.mode === 'defeat';
    const isVictory = state.mode === 'victory';
    const accent = isDefeat ? BRAND_PALETTE.crimson : isP2 ? BRAND_PALETTE.waferGold : BRAND_PALETTE.emerald;

    // Deep obsidian background with subtle radial emerald/gold aura
    ctx.fillStyle = BRAND_PALETTE.obsidianDeep;
    ctx.fillRect(0, 0, w, h);

    const bgGrad = ctx.createRadialGradient(w * 0.35, h * 0.45, 20, w * 0.35, h * 0.45, w * 0.65);
    bgGrad.addColorStop(0, isDefeat ? 'rgba(255,42,75,0.16)' : isP2 ? 'rgba(230,184,76,0.18)' : 'rgba(76,255,26,0.12)');
    bgGrad.addColorStop(1, 'rgba(6,8,11,0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric triangular architectural watermark
    ctx.save();
    ctx.strokeStyle = isP2 ? 'rgba(230,184,76,0.08)' : 'rgba(76,255,26,0.06)';
    ctx.lineWidth = 1;
    const step = 48;
    for (let gx = -step; gx < w + step; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 72);
      ctx.lineTo(gx + step * 1.5, h - 46);
      ctx.stroke();
    }
    ctx.restore();

    // Top Header Bar
    ctx.fillStyle = 'rgba(18, 24, 30, 0.94)';
    ctx.fillRect(0, 0, w, 74);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 72, w, 2);

    drawVerdantEmblem(ctx, 40, 37, 22, {
      variant: isP2 ? 'gold' : 'emerald',
      glow: true,
    });

    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 32px ${FONT_STACK.display}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('$VRDT', 76, 32);

    ctx.fillStyle = BRAND_PALETTE.titanium;
    ctx.font = `500 13px ${FONT_STACK.mono}`;
    ctx.fillText('VERDANT SILICON CORP', 76, 56);

    // Live Price Readout
    const pctChange = isP2
      ? '+4,090.0%'
      : isDefeat
        ? '-38.4%'
        : state.liveDeltaPct !== null
          ? `${state.liveDeltaPct >= 0 ? '+' : ''}${state.liveDeltaPct.toFixed(1)}%`
          : `+${(((state.price - 380) / 380) * 100).toFixed(1)}%`;
    const priceStr = isP2
      ? '∞ OVERCLOCK'
      : state.tradingHalted
        ? 'HALTED'
        : `$${state.price.toFixed(2)}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = state.tradingHalted ? BRAND_PALETTE.crimson : accent;
    ctx.font = `700 ${isP2 ? 28 : 34}px ${FONT_STACK.mono}`;
    ctx.fillText(priceStr, w - 248, 32);

    ctx.font = `700 15px ${FONT_STACK.mono}`;
    ctx.fillText(`${isDefeat || (state.liveDeltaPct !== null && state.liveDeltaPct < 0) ? '▼' : '▲'} ${pctChange} TODAY`, w - 248, 56);

    // Corporate Performance Rating Tier pill (when fed by @9 MarketShowmanshipEngine!)
    if (state.ratingLabel) {
      ctx.save();
      chamferRect(ctx, 294, 16, 212, 42, 6);
      ctx.fillStyle = 'rgba(10, 14, 18, 0.92)';
      ctx.fill();
      ctx.strokeStyle = state.ratingColor || accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = BRAND_PALETTE.titanium;
      ctx.font = `600 10px ${FONT_STACK.mono}`;
      ctx.fillText('SHOWMANSHIP GRADE', 400, 27);
      ctx.fillStyle = state.ratingColor || accent;
      ctx.font = `800 13px ${FONT_STACK.mono}`;
      ctx.fillText(state.ratingLabel, 400, 46, 198);
      ctx.restore();
    }

    // Market Cap Pill
    chamferRect(ctx, w - 230, 12, 212, 50, 8);
    ctx.fillStyle = isDefeat ? 'rgba(255,42,75,0.2)' : isP2 ? 'rgba(230,184,76,0.18)' : 'rgba(76,255,26,0.12)';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `600 11px ${FONT_STACK.mono}`;
    ctx.fillText('MARKET CAP', w - 124, 25);
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 22px ${FONT_STACK.mono}`;
    ctx.fillText(isP2 ? '$10.0T+' : `$${state.marketCapT.toFixed(2)}T`, w - 124, 48);

    // Chart Container (Left 67%)
    const cx0 = 22;
    const cy0 = 90;
    const cw = Math.floor(w * 0.65);
    const ch = h - 150;

    ctx.fillStyle = 'rgba(13, 18, 22, 0.85)';
    roundRect(ctx, cx0, cy0, cw, ch, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(143, 158, 168, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Horizontal chart gridlines
    let minP = Infinity;
    let maxP = -Infinity;
    for (const c of state.candles) {
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
    }
    const pad = Math.max(20, (maxP - minP) * 0.18);
    minP -= pad;
    maxP += pad;
    const mapY = (val) => cy0 + ch - 26 - ((val - minP) / Math.max(1, maxP - minP)) * (ch - 52);

    ctx.font = `500 11px ${FONT_STACK.mono}`;
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const gy = cy0 + 24 + ((ch - 50) * i) / 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.moveTo(cx0 + 10, gy);
      ctx.lineTo(cx0 + cw - 58, gy);
      ctx.stroke();
      const val = maxP - ((maxP - minP) * i) / 4;
      ctx.fillStyle = 'rgba(143,158,168,0.65)';
      ctx.fillText(`$${val.toFixed(0)}`, cx0 + cw - 8, gy + 4);
    }

    // Smooth glow area under closing price curve
    const plotW = cw - 76;
    const dx = plotW / Math.max(1, state.candles.length - 1);
    ctx.save();
    ctx.beginPath();
    state.candles.forEach((c, idx) => {
      const px = cx0 + 14 + idx * dx;
      const py = mapY(c.close);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.lineTo(cx0 + 14 + (state.candles.length - 1) * dx, cy0 + ch - 18);
    ctx.lineTo(cx0 + 14, cy0 + ch - 18);
    ctx.closePath();
    const areaGrad = ctx.createLinearGradient(0, cy0, 0, cy0 + ch);
    areaGrad.addColorStop(0, isDefeat ? 'rgba(255,42,75,0.32)' : isP2 ? 'rgba(230,184,76,0.36)' : 'rgba(76,255,26,0.28)');
    areaGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = areaGrad;
    ctx.fill();
    ctx.restore();

    // Volume bars + Candlesticks
    const candleW = Math.max(5, dx * 0.56);
    state.candles.forEach((c, idx) => {
      const px = cx0 + 14 + idx * dx;
      const up = c.close >= c.open;
      const col = isP2
        ? (up ? BRAND_PALETTE.waferBright : BRAND_PALETTE.coolantCyan)
        : (up ? BRAND_PALETTE.emerald : BRAND_PALETTE.crimson);

      // Volume bar at bottom
      const vh = c.vol * 34;
      ctx.fillStyle = up ? 'rgba(76,255,26,0.18)' : 'rgba(255,42,75,0.2)';
      ctx.fillRect(px - candleW * 0.45, cy0 + ch - 12 - vh, candleW * 0.9, vh);

      // Wick
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, mapY(c.high));
      ctx.lineTo(px, mapY(c.low));
      ctx.stroke();

      // Body
      const yTop = mapY(Math.max(c.open, c.close));
      const yBot = mapY(Math.min(c.open, c.close));
      ctx.fillStyle = col;
      ctx.fillRect(px - candleW * 0.5, yTop, candleW, Math.max(2.5, yBot - yTop));
    });

    // Pulsing live head node
    const last = state.candles[state.candles.length - 1];
    const lx = cx0 + 14 + (state.candles.length - 1) * dx;
    const ly = mapY(last.close);
    const pulse = 5 + Math.sin(state.time * 3) * 1.5;
    ctx.save();
    ctx.fillStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(lx, ly, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dynamic event callout overlay inside chart
    if (state.calloutTimer > 0 && state.calloutText) {
      ctx.save();
      const alpha = Math.min(1, state.calloutTimer * 1.2);
      ctx.globalAlpha = alpha;
      chamferRect(ctx, cx0 + 18, cy0 + 14, cw - 92, 36, 7);
      ctx.fillStyle = 'rgba(8, 12, 16, 0.9)';
      ctx.fill();
      ctx.strokeStyle = state.calloutColor;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = state.calloutColor;
      ctx.font = `700 15px ${FONT_STACK.mono}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.calloutText, cx0 + 32, cy0 + 32);
      ctx.restore();
    }

    // Victory / Defeat banner inside chart
    if (isVictory) {
      ctx.save();
      ctx.fillStyle = 'rgba(6, 10, 8, 0.78)';
      ctx.fillRect(cx0 + 16, cy0 + ch * 0.34, cw - 32, 92);
      ctx.strokeStyle = BRAND_PALETTE.emerald;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx0 + 16, cy0 + ch * 0.34, cw - 32, 92);
      ctx.textAlign = 'center';
      ctx.fillStyle = BRAND_PALETTE.emerald;
      ctx.font = `700 24px ${FONT_STACK.display}`;
      ctx.fillText('YOU\'RE THE ONLY ONE HERE.', cx0 + cw * 0.5, cy0 + ch * 0.34 + 34);
      ctx.fillStyle = BRAND_PALETTE.titaniumBright;
      ctx.font = `600 14px ${FONT_STACK.mono}`;
      ctx.fillText('HEADCOUNT: 1  |  MARKET CAP: $10.00T  |  REV / EMP: $10.00T', cx0 + cw * 0.5, cy0 + ch * 0.34 + 66);
      ctx.restore();
    } else if (isDefeat) {
      ctx.save();
      ctx.fillStyle = 'rgba(26, 6, 10, 0.84)';
      ctx.fillRect(cx0 + 16, cy0 + ch * 0.34, cw - 32, 92);
      ctx.strokeStyle = BRAND_PALETTE.crimson;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx0 + 16, cy0 + ch * 0.34, cw - 32, 92);
      ctx.textAlign = 'center';
      ctx.fillStyle = BRAND_PALETTE.crimson;
      ctx.font = `700 24px ${FONT_STACK.display}`;
      ctx.fillText('LEADERSHIP TRANSITION IN PROGRESS', cx0 + cw * 0.5, cy0 + ch * 0.34 + 34);
      ctx.fillStyle = BRAND_PALETTE.white;
      ctx.font = `600 15px ${FONT_STACK.mono}`;
      ctx.fillText(`INTERIM CEO: ${String(state.takeoverName || 'EMPLOYEE').toUpperCase()}`, cx0 + cw * 0.5, cy0 + ch * 0.34 + 66);
      ctx.restore();
    }

    // Right KPI Panel (31%)
    const rx = cx0 + cw + 16;
    const rw = w - rx - 20;
    const marginPct = (78.4 + (state.defeatedCount / Math.max(1, state.totalHeadcount)) * 21.5).toFixed(1);
    const directReports = Math.max(0, Math.round(60 * (state.headcount / Math.max(1, state.totalHeadcount))));
    const kpis = [
      { label: 'ACTIVE HEADCOUNT', val: `${state.headcount} / ${state.totalHeadcount}`, color: state.headcount === 0 ? BRAND_PALETTE.emerald : BRAND_PALETTE.white },
      { label: 'GROSS MARGIN', val: `${marginPct}%`, color: BRAND_PALETTE.emerald },
      { label: 'THERMAL TDP', val: isP2 ? '135 kW ⚠' : `${Math.round(state.watts)} W`, color: isP2 ? BRAND_PALETTE.waferGold : BRAND_PALETTE.coolantCyan },
      { label: 'DIRECT REPORTS', val: `${directReports} (FLAT)`, color: BRAND_PALETTE.titaniumBright },
      { label: 'PHANTOM FRAMES', val: isP2 ? '4.0x ACTIVE' : '4.0x (1 REAL)', color: isP2 ? BRAND_PALETTE.emerald : BRAND_PALETTE.warmTungsten },
    ];

    const cardH = Math.floor((ch - 16) / kpis.length) - 4;
    kpis.forEach((k, idx) => {
      const ky = cy0 + idx * (cardH + 7);
      chamferRect(ctx, rx, ky, rw, cardH, 6);
      ctx.fillStyle = 'rgba(20, 26, 33, 0.92)';
      ctx.fill();
      ctx.strokeStyle = idx === 2 && isP2 ? BRAND_PALETTE.waferGold : 'rgba(76,255,26,0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = k.color;
      ctx.fillRect(rx, ky + 8, 4, cardH - 16);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = BRAND_PALETTE.titanium;
      ctx.font = `600 11px ${FONT_STACK.mono}`;
      ctx.fillText(k.label, rx + 14, ky + 9);

      ctx.fillStyle = k.color;
      ctx.font = `700 22px ${FONT_STACK.mono}`;
      ctx.fillText(k.val, rx + 14, ky + 27);
    });

    // Bottom Scrolling News Ticker Tape
    const ty = h - 42;
    ctx.fillStyle = '#0A0E12';
    ctx.fillRect(0, ty, w, 42);
    ctx.fillStyle = accent;
    ctx.fillRect(0, ty, w, 2);

    ctx.fillStyle = accent;
    ctx.fillRect(0, ty + 2, 128, 40);
    ctx.fillStyle = BRAND_PALETTE.obsidianDeep;
    ctx.font = `800 14px ${FONT_STACK.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isP2 ? 'OVERCLOCK' : 'VRDT LIVE', 64, ty + 22);

    ctx.save();
    ctx.beginPath();
    ctx.rect(134, ty + 2, w - 140, 40);
    ctx.clip();
    const tape = TICKER_HEADLINES.join('   ◆   ');
    ctx.font = `600 15px ${FONT_STACK.mono}`;
    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.textAlign = 'left';
    const tapeW = ctx.measureText(tape).width + 120;
    const xOff = 138 - (state.scrollX % tapeW);
    ctx.fillText(tape, xOff, ty + 22);
    ctx.fillText(tape, xOff + tapeW, ty + 22);
    ctx.restore();

    drawScanlines(ctx, w, h, 0.08, 4);
    drawGlassGlare(ctx, w, h, 0.05);
    drawDamageAndGlitch(ctx, w, h, state.roomDamage, state.glitch, state.time);
  }

  function renderWingLeft() {
    const w = width;
    const h = height;
    const isP2 = state.phase === 2 || state.mode === 'phase2';
    const accent = isP2 ? BRAND_PALETTE.waferGold : BRAND_PALETTE.emerald;

    ctx.fillStyle = BRAND_PALETTE.obsidianDeep;
    ctx.fillRect(0, 0, w, h);

    // Header
    ctx.fillStyle = '#121820';
    ctx.fillRect(0, 0, w, 66);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 64, w, 2);
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 24px ${FONT_STACK.display}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PENTHOUSE SILICON TELEMETRY', 24, 34);
    ctx.fillStyle = accent;
    ctx.font = `700 15px ${FONT_STACK.mono}`;
    ctx.textAlign = 'right';
    ctx.fillText(isP2 ? 'MODE: SINGULARITY // 135 kW' : 'VGX-7200 LIQUID LOOP: NOMINAL', w - 24, 34);

    // Left Half: Animated 300mm Wafer Yield Map
    const wCx = w * 0.28;
    const wCy = h * 0.54;
    const wR = Math.min(w * 0.22, h * 0.34);

    ctx.save();
    ctx.beginPath();
    ctx.arc(wCx, wCy, wR, 0, Math.PI * 2);
    ctx.fillStyle = '#151B18';
    ctx.fill();
    ctx.strokeStyle = BRAND_PALETTE.waferGold;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.clip();

    const dieSize = 24;
    for (let gy = -wR; gy < wR; gy += dieSize) {
      for (let gx = -wR; gx < wR; gx += dieSize) {
        const pulse = Math.sin(state.time * 3.5 + gx * 0.04 + gy * 0.03);
        const active = isP2 || pulse > -0.35;
        ctx.fillStyle = isP2
          ? (pulse > 0.3 ? 'rgba(255,217,125,0.75)' : 'rgba(76,255,26,0.45)')
          : (active ? 'rgba(76,255,26,0.34)' : 'rgba(43,49,59,0.5)');
        ctx.fillRect(wCx + gx + 2, wCy + gy + 2, dieSize - 4, dieSize - 4);
      }
    }
    // Sweeping laser scan across wafer
    const scanY = wCy - wR + ((state.time * 110) % (wR * 2));
    ctx.fillStyle = isP2 ? 'rgba(255,217,125,0.55)' : 'rgba(0,240,168,0.45)';
    ctx.fillRect(wCx - wR, scanY, wR * 2, 4);
    ctx.restore();

    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `700 16px ${FONT_STACK.mono}`;
    ctx.textAlign = 'center';
    ctx.fillText('300mm WAFER DIE YIELD: 99.94%', wCx, h - 32);

    // Right Half: Thermal & Power Oscilloscope + Bars
    const rx = w * 0.54;
    const rw = w * 0.42;
    chamferRect(ctx, rx, 92, rw, 210, 10);
    ctx.fillStyle = 'rgba(18, 24, 32, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(76,255,26,0.3)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = BRAND_PALETTE.titanium;
    ctx.font = `600 14px ${FONT_STACK.mono}`;
    ctx.textAlign = 'left';
    ctx.fillText('BUSBAR VOLTAGE WAVEFORM', rx + 18, 118);

    // Live sine waveform
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const wx = rx + 16 + t * (rw - 32);
      const amp = isP2 ? 52 : 24 + state.bossHeat * 22;
      const freq = isP2 ? 18 : 9;
      const wy = 205 + Math.sin(t * freq - state.time * (isP2 ? 5 : 3.5)) * amp * Math.sin(t * Math.PI);
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Gauges below waveform
    const gauges = [
      { label: 'COPPER BUSBAR LOAD', pct: isP2 ? 1.0 : 0.48 + state.bossHeat * 0.45, color: isP2 ? BRAND_PALETTE.crimson : BRAND_PALETTE.emerald },
      { label: 'LIQUID COOLANT FLOW', pct: isP2 ? 0.98 : 0.72, color: BRAND_PALETTE.coolantCyan },
      { label: 'PENTHOUSE STRUCTURAL', pct: Math.max(0.08, 1 - state.roomDamage), color: state.roomDamage > 0.5 ? BRAND_PALETTE.ovenOrange : BRAND_PALETTE.waferGold },
      { label: 'JACKET QUILT INTEGRITY', pct: 1.0, color: BRAND_PALETTE.white },
    ];

    gauges.forEach((g, idx) => {
      const gy = 330 + idx * 68;
      ctx.fillStyle = BRAND_PALETTE.titaniumBright;
      ctx.font = `600 14px ${FONT_STACK.mono}`;
      ctx.textAlign = 'left';
      ctx.fillText(g.label, rx, gy);
      ctx.textAlign = 'right';
      ctx.fillStyle = g.color;
      ctx.fillText(`${Math.round(g.pct * 100)}%`, rx + rw, gy);

      ctx.fillStyle = '#1D242C';
      roundRect(ctx, rx, gy + 12, rw, 22, 4);
      ctx.fill();
      ctx.fillStyle = g.color;
      roundRect(ctx, rx, gy + 12, Math.max(8, rw * g.pct), 22, 4);
      ctx.fill();
    });

    drawScanlines(ctx, w, h, 0.08, 4);
    drawGlassGlare(ctx, w, h, 0.05);
    drawDamageAndGlitch(ctx, w, h, state.roomDamage, state.glitch, state.time);
  }

  function renderWingRight() {
    const w = width;
    const h = height;
    const isP2 = state.phase === 2 || state.mode === 'phase2';
    const accent = isP2 ? BRAND_PALETTE.waferGold : BRAND_PALETTE.emerald;

    ctx.fillStyle = BRAND_PALETTE.obsidianDeep;
    ctx.fillRect(0, 0, w, h);

    // Header
    ctx.fillStyle = '#121820';
    ctx.fillRect(0, 0, w, 66);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 64, w, 2);
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 24px ${FONT_STACK.display}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ORG TOPOLOGY & PHANTOM-FRAME GEN', 24, 34);

    // Top half: 4x Phantom-Frame Gen Visualizer
    const fx = 28;
    const fy = 88;
    const fw = w - 56;
    const fh = 195;
    chamferRect(ctx, fx, fy, fw, fh, 10);
    ctx.fillStyle = 'rgba(18, 24, 32, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(76,255,26,0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `700 15px ${FONT_STACK.mono}`;
    ctx.fillText('4X PHANTOM-FRAME PIPELINE (3 OF 4 FRAMES HALLUCINATED)', fx + 18, fy + 28);

    const activeIdx = Math.floor(state.time * (isP2 ? 9 : 4)) % 4;
    const boxW = (fw - 80) / 4;
    for (let i = 0; i < 4; i++) {
      const bx = fx + 20 + i * (boxW + 14);
      const by = fy + 52;
      const bh = 112;
      const isReal = i === 0;
      const lit = i === activeIdx;

      roundRect(ctx, bx, by, boxW, bh, 8);
      ctx.fillStyle = isReal
        ? (lit ? 'rgba(76,255,26,0.34)' : 'rgba(76,255,26,0.14)')
        : (lit ? 'rgba(0,240,168,0.28)' : 'rgba(20,30,36,0.8)');
      ctx.fill();
      ctx.setLineDash(isReal ? [] : [8, 5]);
      ctx.strokeStyle = isReal ? BRAND_PALETTE.emerald : BRAND_PALETTE.coolantCyan;
      ctx.lineWidth = lit ? 3 : 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.textAlign = 'center';
      ctx.fillStyle = isReal ? BRAND_PALETTE.emerald : BRAND_PALETTE.coolantCyan;
      ctx.font = `700 16px ${FONT_STACK.mono}`;
      ctx.fillText(isReal ? 'FRAME 01' : `AI-GEN 0${i + 1}`, bx + boxW * 0.5, by + 40);
      ctx.fillStyle = BRAND_PALETTE.white;
      ctx.font = `600 13px ${FONT_STACK.mono}`;
      ctx.fillText(isReal ? 'REAL PIXEL' : 'IMAGINED*', bx + boxW * 0.5, by + 72);
    }

    // Bottom half: Live Radial 60-Direct-Reports Flat Org Map
    const ox = w * 0.5;
    const oy = h * 0.72;
    const orad = 132;

    const totalDots = 60;
    const aliveDots = Math.round(totalDots * (state.headcount / Math.max(1, state.totalHeadcount)));
    for (let i = 0; i < totalDots; i++) {
      const a = (i / totalDots) * Math.PI * 2 - Math.PI / 2;
      const r = orad + (i % 2) * 16;
      const dx = ox + Math.cos(a) * r;
      const dy = oy + Math.sin(a) * r;
      const alive = i < aliveDots;

      ctx.strokeStyle = alive ? 'rgba(76,255,26,0.28)' : 'rgba(255,42,75,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(dx, dy);
      ctx.stroke();

      ctx.fillStyle = alive ? BRAND_PALETTE.emerald : '#3A2026';
      ctx.beginPath();
      ctx.arc(dx, dy, alive ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    drawVerdantEmblem(ctx, ox, oy, 30, { variant: isP2 ? 'gold' : 'emerald', glow: true });

    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `700 16px ${FONT_STACK.mono}`;
    ctx.fillText('FLAT ORG MAP', 32, h - 72);
    ctx.fillStyle = accent;
    ctx.font = `700 26px ${FONT_STACK.mono}`;
    ctx.fillText(`${aliveDots} / 60 ACTIVE`, 32, h - 42);

    ctx.textAlign = 'right';
    ctx.fillStyle = BRAND_PALETTE.titanium;
    ctx.font = `600 14px ${FONT_STACK.mono}`;
    ctx.fillText('ZERO 1-ON-1s // T5T REQUIRED', w - 32, h - 46);

    drawScanlines(ctx, w, h, 0.08, 4);
    drawGlassGlare(ctx, w, h, 0.05);
    drawDamageAndGlitch(ctx, w, h, state.roomDamage, state.glitch, state.time);
  }

  function renderRibbon() {
    const w = width;
    const h = height;
    const isP2 = state.phase === 2 || state.mode === 'phase2';
    const isDefeat = state.mode === 'defeat';
    const accent = isDefeat ? BRAND_PALETTE.crimson : isP2 ? BRAND_PALETTE.waferGold : BRAND_PALETTE.emerald;

    ctx.fillStyle = '#070A0D';
    ctx.fillRect(0, 0, w, h);

    // Top & bottom neon rails
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 6);
    ctx.fillRect(0, h - 6, w, 6);

    // Scrolling massive LED stock marquee
    const pct = isP2 ? '+4,090%' : isDefeat ? '-38.4%' : `+${(((state.price - 380) / 380) * 100).toFixed(1)}%`;
    const priceStr = isP2 ? '∞' : `$${state.price.toFixed(2)}`;
    const seg =
      `$VRDT ${priceStr} (${pct})   ◆   MKT CAP $${state.marketCapT.toFixed(2)}T   ◆   HEADCOUNT ${state.headcount}/${state.totalHeadcount}   ◆   ` +
      (isP2
        ? 'OVERCLOCKED SINGULARITY ACTIVE — 135 kW LIQUID COOLED   ◆   '
        : isDefeat
          ? `BOARD TRANSITION: NEW CEO ${String(state.takeoverName || 'EMPLOYEE').toUpperCase()}   ◆   `
          : 'VERDANT SILICON: THE MORE YOU BUY, THE MORE YOU SAVE   ◆   4X PHANTOM FRAMES   ◆   ');

    ctx.font = `800 ${Math.round(h * 0.42)}px ${FONT_STACK.mono}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const segW = ctx.measureText(seg).width;
    const xOff = -((state.scrollX * 1.45) % segW);

    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 18;
    ctx.fillStyle = accent;
    ctx.fillText(seg, xOff, h * 0.52);
    ctx.fillText(seg, xOff + segW, h * 0.52);
    ctx.restore();

    drawScanlines(ctx, w, h, 0.14, 4);
    drawDamageAndGlitch(ctx, w, h, state.roomDamage, state.glitch, state.time);
  }

  function render() {
    if (variant === 'wingLeft') renderWingLeft();
    else if (variant === 'wingRight') renderWingRight();
    else if (variant === 'ribbon') renderRibbon();
    else renderMain();
    texture.needsUpdate = true;
  }

  function update(dt = 0.016, simState = null) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0));
    state.time += safeDt;
    if (state.customTimer > 0) state.customTimer = Math.max(0, state.customTimer - safeDt);
    if (state.glitch > 0) state.glitch = Math.max(0, state.glitch - safeDt * 1.1);
    state.scrollX += safeDt * (state.phase === 2 ? 150 : 78);
    if (state.calloutTimer > 0 && state.calloutTimer < 900) {
      state.calloutTimer = Math.max(0, state.calloutTimer - safeDt);
    }
    if (state.glitch > 0) {
      state.glitch = Math.max(state.phase === 2 ? 0.16 : 0, state.glitch - safeDt * 0.9);
    }

    // Sync gently with live simState or zone-01 desk ticker model if supplied
    if (simState) {
      if ((simState.phase === 2 || simState.phaseProgress > 0.5) && state.phase !== 2) {
        triggerEvent('phase2');
      } else if (simState.phase === 1 && state.phase !== 1) {
        state.phase = 1;
      }
      if ((simState.sceneState === 'VICTORY' || simState.mode === 'victory') && state.mode !== 'victory') {
        triggerEvent('victory');
      }
      if ((simState.sceneState === 'DEFEAT' || simState.mode === 'defeat') && state.mode !== 'defeat') {
        triggerEvent('defeat', { name: simState.employee?.name || simState.winnerName });
      }
      if (typeof simState.marketCapT === 'number' && simState.marketCapT > 0) {
        state.marketCapT = simState.marketCapT;
      }
      if (typeof simState.dipTimer === 'number' && simState.dipTimer > 0.05 && state.calloutTimer <= 0.1) {
        state.calloutText = '▼ -1.5% KEY-MAN RISK';
        state.calloutColor = BRAND_PALETTE.crimson;
        state.calloutTimer = 1.4;
      }
      if (typeof simState.defeatedCount === 'number' && simState.defeatedCount > state.defeatedCount) {
        state.totalHeadcount = simState.totalEmployees || state.totalHeadcount;
        triggerEvent('employeeDefeated', { defeatedCount: simState.defeatedCount });
      }
      if (simState.boss) {
        state.bossHpPct = simState.boss.maxHp ? simState.boss.hp / simState.boss.maxHp : 1;
        state.bossHeat = simState.boss.heat ?? state.bossHeat;
        state.watts = state.phase === 2 ? 135000 : 450 + state.bossHeat * 550;
      }
      if (simState.worklink && typeof simState.worklink.aliveCount === 'number') {
        const total = simState.worklink.totalCount || 10;
        const defeated = Math.max(0, total - simState.worklink.aliveCount);
        if (defeated > state.defeatedCount) {
          triggerEvent('employeeDefeated', { defeatedCount: defeated });
        }
        state.totalHeadcount = total;
        state.headcount = simState.worklink.aliveCount;
      }
      if (typeof simState.roomDamage === 'number') {
        state.roomDamage = simState.roomDamage;
      }
    }

    // Subtle organic tick candle every ~2.5s
    if (state.time - state.lastEventTick > 2.5 && state.mode !== 'victory' && state.mode !== 'defeat') {
      state.lastEventTick = state.time;
      const drift = (state.targetPrice - state.price) * 0.25 + (Math.sin(state.time * 1.9) * 3.2 + (state.phase === 2 ? 8 : 0.8));
      pushCandle(drift, 0.4 + Math.abs(Math.sin(state.time)) * 0.4);
    }

    state.accum += safeDt;
    if (state.accum >= state.fpsInterval) {
      state.accum = 0;
      render();
    }
  }

  function applyMarketSnapshot(snap) {
    if (!snap) return;
    if (typeof snap.marketCapT === 'number' && snap.marketCapT > 0) {
      state.marketCapT = snap.marketCapT;
    }
    if (typeof snap.sharePrice === 'number' && snap.sharePrice > 0) {
      const prev = state.price;
      state.targetPrice = snap.sharePrice;
      if (Math.abs(snap.sharePrice - prev) > 0.75) {
        pushCandle(snap.sharePrice - prev, snap.sentiment === 'crash' ? 1.0 : 0.75);
      } else {
        state.price = snap.sharePrice;
      }
    }
    if (typeof snap.deltaPct === 'number') state.liveDeltaPct = snap.deltaPct;
    state.tradingHalted = Boolean(snap.tradingHalted);
    state.crossedTenTrillion = Boolean(snap.crossedTenTrillion);
    if (snap.ratingLabel) state.ratingLabel = snap.ratingLabel;
    if (snap.ratingColor) state.ratingColor = snap.ratingColor;
    if (snap.headline && snap.headline !== state.calloutText) {
      state.calloutText = snap.headline;
      state.calloutColor =
        snap.sentiment === 'crash' || snap.tradingHalted
          ? BRAND_PALETTE.crimson
          : snap.crossedTenTrillion
            ? BRAND_PALETTE.waferGold
            : BRAND_PALETTE.emerald;
      state.calloutTimer = 3.5;
    }
  }

  if (_liveMarketState.hasSnapshot) {
    applyMarketSnapshot(_liveMarketState);
  }
  render();

  const handle = {
    canvas,
    ctx,
    texture,
    variant,
    update,
    render,
    triggerEvent,
    applyMarketSnapshot,
    setMarketSnapshot: applyMarketSnapshot,
    setMode(mode, payload) {
      state.mode = mode;
      if (mode === 'phase2') triggerEvent('phase2', payload);
      else if (mode === 'victory') triggerEvent('victory', payload);
      else if (mode === 'defeat') triggerEvent('defeat', payload);
      render();
    },
    setDamage(lvl) {
      state.roomDamage = Math.max(0, Math.min(1, lvl));
    },
    triggerGlitch(intensity = 0.75) {
      state.glitch = Math.max(state.glitch, intensity);
    },
    dispose() {
      _activeStockDisplays.delete(handle);
      texture.dispose();
    },
  };
  _activeStockDisplays.add(handle);
  return handle;
}

export function createTickerRibbonDisplay(opts = {}) {
  return createStockTickerDisplay({ ...opts, variant: 'ribbon', width: opts.width || 1024, height: opts.height || 256 });
}

// ---------------------------------------------------------------------------
// 6. MISLEADING KEYNOTE CHARTS & SUNNY'S PANCAKE HOUSE NAPKIN PLAQUE (@69, @67, @70)
// ---------------------------------------------------------------------------

export function getKeynoteChartTexture(chartId = 'frames4x', opts = {}) {
  const width = opts.width || 1024;
  const height = opts.height || 768;
  const defeatedCount = opts.defeatedCount ?? 0;
  const cacheKey = `chart:${chartId}:${width}x${height}:${defeatedCount}`;
  if (_staticTextureCache.has(cacheKey)) return _staticTextureCache.get(cacheKey);

  if (chartId === 'napkin' || chartId === 'napkinPlaque') {
    return getNapkinPlaqueTexture({ width, height });
  }

  const { canvas, ctx } = createCanvas(width, height);

  // Sleek dark-luxury KeyPulse slide backdrop
  ctx.fillStyle = '#090D11';
  ctx.fillRect(0, 0, width, height);
  const aura = ctx.createRadialGradient(width * 0.62, height * 0.48, 30, width * 0.62, height * 0.48, width * 0.65);
  aura.addColorStop(0, 'rgba(76, 255, 26, 0.14)');
  aura.addColorStop(1, 'rgba(9, 13, 17, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural border
  ctx.strokeStyle = 'rgba(76, 255, 26, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, width - 36, height - 36);

  // Top-right corner brand badge
  drawVerdantEmblem(ctx, width - 66, 66, 24, { variant: 'emerald', glow: true });
  ctx.fillStyle = BRAND_PALETTE.titanium;
  ctx.font = `600 13px ${FONT_STACK.mono}`;
  ctx.textAlign = 'right';
  ctx.fillText('KEYPULSE KEYNOTE // INTERNAL SLIDE', width - 104, 71);

  if (chartId === 'frames4x') {
    // Axis-less towering emerald bar vs microscopic gray bar
    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.font = `700 18px ${FONT_STACK.mono}`;
    ctx.fillText('GENERATIONAL COMPUTE BREAKTHROUGH', 54, 74);

    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 46px ${FONT_STACK.display}`;
    ctx.fillText('4X PHANTOM-FRAME GEN*', 54, 128);

    // Chart area — deliberately NO Y-axis numbers!
    const bx = 96;
    const by = 186;
    const bw = width - 180;
    const bh = 440;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 5; i++) {
      const ly = by + (bh * i) / 5;
      ctx.beginPath();
      ctx.moveTo(bx, ly);
      ctx.lineTo(bx + bw, ly);
      ctx.stroke();
    }
    // Axis lines
    ctx.strokeStyle = BRAND_PALETTE.titanium;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.stroke();

    // Cheeky Y-axis label with ZERO numbers
    ctx.save();
    ctx.translate(64, by + bh * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.titanium;
    ctx.font = `600 16px ${FONT_STACK.mono}`;
    ctx.fillText('PERFORMANCE (DO NOT ASK FOR UNITS)', 0, 0);
    ctx.restore();

    // Tiny sad gray bar: OTHER GUYS
    const bar1X = bx + 120;
    const bar1W = 180;
    const bar1H = 44;
    ctx.fillStyle = '#4B535E';
    ctx.fillRect(bar1X, by + bh - bar1H, bar1W, bar1H);
    ctx.fillStyle = BRAND_PALETTE.titanium;
    ctx.textAlign = 'center';
    ctx.font = `700 20px ${FONT_STACK.display}`;
    ctx.fillText('OTHER GUYS', bar1X + bar1W * 0.5, by + bh + 34);
    ctx.font = `600 15px ${FONT_STACK.mono}`;
    ctx.fillText('(100% REAL FRAMES)', bar1X + bar1W * 0.5, by + bh + 58);

    // Colossal glowing emerald bar: VERDANT VTX 9090
    const bar2X = bx + 440;
    const bar2W = 240;
    const bar2H = 425;
    const barGrad = ctx.createLinearGradient(0, by + bh - bar2H, 0, by + bh);
    barGrad.addColorStop(0, BRAND_PALETTE.emerald);
    barGrad.addColorStop(0.55, BRAND_PALETTE.emeraldMid);
    barGrad.addColorStop(1, '#0F5C17');
    ctx.save();
    ctx.shadowColor = BRAND_PALETTE.emerald;
    ctx.shadowBlur = 28;
    ctx.fillStyle = barGrad;
    ctx.fillRect(bar2X, by + bh - bar2H, bar2W, bar2H);
    ctx.restore();

    // Dashed division showing 1 real + 3 imagined frames!
    ctx.strokeStyle = 'rgba(13,16,20,0.65)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 6]);
    for (let k = 1; k <= 3; k++) {
      const sy = by + bh - (bar2H * k) / 4;
      ctx.beginPath();
      ctx.moveTo(bar2X, sy);
      ctx.lineTo(bar2X + bar2W, sy);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    ctx.fillStyle = BRAND_PALETTE.obsidianDeep;
    ctx.font = `800 36px ${FONT_STACK.mono}`;
    ctx.fillText('4.0X*', bar2X + bar2W * 0.5, by + bh - bar2H + 62);
    ctx.font = `800 15px ${FONT_STACK.mono}`;
    ctx.fillText('3 OF 4 FRAMES', bar2X + bar2W * 0.5, by + bh - bar2H + 150);
    ctx.fillText('IMAGINED BY AI', bar2X + bar2W * 0.5, by + bh - bar2H + 174);
    ctx.font = `700 14px ${FONT_STACK.mono}`;
    ctx.fillText('1 REAL FRAME', bar2X + bar2W * 0.5, by + bh - 46);

    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.font = `700 22px ${FONT_STACK.display}`;
    ctx.fillText('VERDANT VTX 9090', bar2X + bar2W * 0.5, by + bh + 34);
    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `600 15px ${FONT_STACK.mono}`;
    ctx.fillText('(WITH PHANTOM-FRAME GEN)', bar2X + bar2W * 0.5, by + bh + 58);

    // Fine print
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(143,158,168,0.72)';
    ctx.font = `500 13px ${FONT_STACK.mono}`;
    ctx.fillText('*Measured on internal KeyPulse slides. Actual rendered frames: 1. Remaining 3 frames manifested via executive confidence.', 54, height - 38);
  } else if (chartId === 'buyMore') {
    // "THE MORE YOU BUY, THE MORE YOU SAVE" — curve loops backward into INFINITE SAVINGS!
    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.font = `700 18px ${FONT_STACK.mono}`;
    ctx.fillText('PROPRIETARY KEYNOTE ECONOMICS', 54, 74);

    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 34px ${FONT_STACK.display}`;
    ctx.fillText('THE MORE YOU BUY, THE MORE YOU SAVE', 54, 126, width - 110);

    const bx = 110;
    const by = 190;
    const bw = width - 190;
    const bh = 420;

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(bx, by + (bh * i) / 5);
      ctx.lineTo(bx + bw, by + (bh * i) / 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx + (bw * i) / 5, by);
      ctx.lineTo(bx + (bw * i) / 5, by + bh);
      ctx.stroke();
    }
    ctx.strokeStyle = BRAND_PALETTE.titanium;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `600 16px ${FONT_STACK.mono}`;
    ctx.textAlign = 'center';
    ctx.fillText('VGX-7200 RACKS PURCHASED ($10M INCREMENTS)  →', bx + bw * 0.5, by + bh + 44);
    ctx.save();
    ctx.translate(64, by + bh * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('CONCEPTUAL SAVINGS (SPIRITUAL)  →', 0, 0);
    ctx.restore();

    // Absurd emerald spline curving up, looping backward, then blasting right into INFINITY!
    ctx.save();
    ctx.shadowColor = BRAND_PALETTE.emerald;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = BRAND_PALETTE.emerald;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 12, by + bh - 18);
    ctx.bezierCurveTo(bx + 260, by + bh - 30, bx + 440, by + bh - 120, bx + 480, by + 160);
    ctx.bezierCurveTo(bx + 500, by + 35, bx + 310, by + 35, bx + 340, by + 130);
    ctx.bezierCurveTo(bx + 370, by + 210, bx + 640, by + 80, bx + bw + 20, by + 28);
    ctx.stroke();

    // Arrowhead punching out the right edge!
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.beginPath();
    ctx.moveTo(bx + bw + 34, by + 24);
    ctx.lineTo(bx + bw - 6, by + 8);
    ctx.lineTo(bx + bw + 2, by + 48);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Floating callout box
    chamferRect(ctx, bx + 495, by + 135, 315, 112, 10);
    ctx.fillStyle = 'rgba(13, 18, 22, 0.94)';
    ctx.fill();
    ctx.strokeStyle = BRAND_PALETTE.waferGold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND_PALETTE.waferGold;
    ctx.font = `800 28px ${FONT_STACK.mono}`;
    ctx.fillText('∞% SAVINGS*', bx + 518, by + 176);
    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `500 14px ${FONT_STACK.mono}`;
    ctx.fillText('BUY 100 RACKS -> SAVE $1B', bx + 518, by + 206);
    ctx.fillText('(DO NOT CHECK THIS MATH)', bx + 518, by + 228);

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(143,158,168,0.72)';
    ctx.font = `500 13px ${FONT_STACK.mono}`;
    ctx.fillText('*Comparison baseline: buying 10,000 legacy CPUs and lighting them on fire. CFO signed off prior to offboarding.', 54, height - 38);
  } else if (chartId === 'valuation') {
    // "ROAD TO $10 TRILLION" — rightmost bar blasts straight out the top border (aligns with @69's 3D bar!)
    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND_PALETTE.waferGold;
    ctx.font = `700 18px ${FONT_STACK.mono}`;
    ctx.fillText('$VRDT SHAREHOLDER VALUE TRAJECTORY', 54, 74);

    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 46px ${FONT_STACK.display}`;
    ctx.fillText('ROAD TO $10 TRILLION', 54, 128);

    const bx = 92;
    const by = 200;
    const bw = width - 170;
    const bh = 430;
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(bx, by + (bh * i) / 4);
      ctx.lineTo(bx + bw, by + (bh * i) / 4);
      ctx.stroke();
    }
    ctx.strokeStyle = BRAND_PALETTE.titanium;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.stroke();

    const bars = [
      { label: '2022', val: '$0.4T', h: 36, color: '#39464E' },
      { label: '2023', val: '$1.2T', h: 86, color: '#276B38' },
      { label: '2024', val: '$2.8T', h: 175, color: '#1F9E35' },
      { label: '2025', val: '$4.2T', h: 278, color: BRAND_PALETTE.emeraldMid },
      { label: 'POST-CALL', val: '$10.0T!', h: 635, color: BRAND_PALETTE.emerald, breakout: true },
    ];

    const slotW = bw / bars.length;
    bars.forEach((b, idx) => {
      const x = bx + idx * slotW + 24;
      const w = slotW - 48;
      const yTop = b.breakout ? 0 : by + bh - b.h;
      const hDraw = b.breakout ? by + bh : b.h;

      ctx.save();
      if (b.breakout) {
        ctx.shadowColor = BRAND_PALETTE.emerald;
        ctx.shadowBlur = 32;
      }
      const g = ctx.createLinearGradient(0, yTop, 0, by + bh);
      g.addColorStop(0, b.breakout ? '#A8FF8A' : b.color);
      g.addColorStop(0.35, b.color);
      g.addColorStop(1, '#0C3B14');
      ctx.fillStyle = g;
      ctx.fillRect(x, yTop, w, hDraw);
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.fillStyle = b.breakout ? BRAND_PALETTE.obsidianDeep : BRAND_PALETTE.white;
      ctx.font = `800 24px ${FONT_STACK.mono}`;
      ctx.fillText(b.val, x + w * 0.5, b.breakout ? 210 : yTop - 16);

      if (b.breakout) {
        ctx.fillStyle = BRAND_PALETTE.obsidianDeep;
        ctx.font = `800 15px ${FONT_STACK.mono}`;
        ctx.fillText('ZERO', x + w * 0.5, 250);
        ctx.fillText('OPEX', x + w * 0.5, 272);
        ctx.fillText('▲▲▲', x + w * 0.5, 160);
      }

      ctx.fillStyle = b.breakout ? BRAND_PALETTE.emerald : BRAND_PALETTE.titaniumBright;
      ctx.font = `700 18px ${FONT_STACK.display}`;
      ctx.fillText(b.label, x + w * 0.5, by + bh + 34);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(143,158,168,0.72)';
    ctx.font = `500 13px ${FONT_STACK.mono}`;
    ctx.fillText('NOTE: Structural ceiling reinforcement requested for Q4 valuation bar. Forward-looking statement.', 54, height - 38);
  } else if (chartId === 'flatOrg') {
    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.font = `700 18px ${FONT_STACK.mono}`;
    ctx.fillText('MANAGEMENT PHILOSOPHY // ZERO LAYERS', 54, 74);

    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 44px ${FONT_STACK.display}`;
    ctx.fillText('60 DIRECT REPORTS. ZERO 1-ON-1s.', 54, 126);

    const ox = width * 0.5;
    const oy = height * 0.56;
    const r = 215;
    const alive = Math.max(0, 60 - defeatedCount * 6);

    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const rr = r + (i % 2) * 26;
      const dx = ox + Math.cos(a) * rr;
      const dy = oy + Math.sin(a) * rr;
      const ok = i < alive;

      ctx.strokeStyle = ok ? 'rgba(76,255,26,0.38)' : 'rgba(255,42,75,0.16)';
      ctx.lineWidth = ok ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(dx, dy);
      ctx.stroke();

      ctx.fillStyle = ok ? BRAND_PALETTE.emerald : '#4B1F27';
      ctx.beginPath();
      ctx.arc(dx, dy, ok ? 6.5 : 4, 0, Math.PI * 2);
      ctx.fill();
    }

    drawVerdantEmblem(ctx, ox, oy, 56, { variant: 'emerald', glow: true });
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `800 18px ${FONT_STACK.mono}`;
    ctx.textAlign = 'center';
    ctx.fillText('CEO', ox, oy + 78);

    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `600 15px ${FONT_STACK.mono}`;
    ctx.fillText('SEND T5T AT SPEED OF LIGHT  •  PERFORMANCE REVIEWS HELD LIVE ON WORKLINK', ox, height - 38);
  } else {
    // 'waferYield' — 300mm Golden Silicon Wafer Spec
    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND_PALETTE.waferGold;
    ctx.font = `700 18px ${FONT_STACK.mono}`;
    ctx.fillText('LITHOGRAPHY ARCHITECTURE // VGX-7200', 54, 74);
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 44px ${FONT_STACK.display}`;
    ctx.fillText('300mm GOLDEN WAFER — 135 kW', 54, 126);

    const cx = width * 0.36;
    const cy = height * 0.56;
    const r = 210;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    const wg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    wg.addColorStop(0, '#E6B84C');
    wg.addColorStop(0.35, '#4CFF1A');
    wg.addColorStop(0.68, '#38E4FF');
    wg.addColorStop(1, '#E6B84C');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.clip();

    for (let y = -r; y < r; y += 26) {
      for (let x = -r; x < r; x += 26) {
        ctx.fillStyle = 'rgba(13,16,20,0.68)';
        ctx.fillRect(cx + x + 2, cy + y + 2, 22, 22);
        ctx.strokeStyle = 'rgba(255,217,125,0.45)';
        ctx.strokeRect(cx + x + 5, cy + y + 5, 16, 16);
      }
    }
    ctx.restore();
    ctx.strokeStyle = BRAND_PALETTE.waferBright;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Right-hand spec list
    const sx = width * 0.63;
    const specs = [
      ['WAFER DIAMETER', '300 MM'],
      ['RACK POWER DRAW', '135,000 W'],
      ['COOLING', 'DIRECT LIQUID'],
      ['BUSBARS', 'PURE COPPER'],
      ['GLOVE REQUIREMENT', 'QUILTED LEATHER'],
    ];
    specs.forEach(([k, v], i) => {
      const sy = 240 + i * 82;
      ctx.fillStyle = BRAND_PALETTE.titanium;
      ctx.font = `600 14px ${FONT_STACK.mono}`;
      ctx.textAlign = 'left';
      ctx.fillText(k, sx, sy);
      ctx.fillStyle = i === 1 ? BRAND_PALETTE.ovenOrange : BRAND_PALETTE.waferBright;
      ctx.font = `800 28px ${FONT_STACK.mono}`;
      ctx.fillText(v, sx, sy + 32);
    });
  }

  drawScanlines(ctx, width, height, 0.05, 4);
  drawGlassGlare(ctx, width, height, 0.05);

  const tex = makeThreeTexture(canvas, { animated: false });
  _staticTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Framed Museum Plaque: "SUNNY'S 24-HOUR PANCAKE HOUSE — BOOTH #4 (1993)"
 * Laminated diner napkin with triangle doodle + coffee ring stain!
 */
export function getNapkinPlaqueTexture(opts = {}) {
  const width = opts.width || 1024;
  const height = opts.height || 768;
  const cacheKey = `napkin:${width}x${height}`;
  if (_staticTextureCache.has(cacheKey)) return _staticTextureCache.get(cacheKey);

  const { canvas, ctx } = createCanvas(width, height);

  // Dark obsidian velvet museum mount
  drawBrushedMetal(ctx, 0, 0, width, height, '#121519', 0.04);

  // Gold-brass architectural frame
  ctx.strokeStyle = BRAND_PALETTE.waferGold;
  ctx.lineWidth = 14;
  ctx.strokeRect(22, 22, width - 44, height - 44);
  ctx.strokeStyle = '#5B4519';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Laminated diner paper napkin tilted slightly in center
  ctx.save();
  ctx.translate(width * 0.5, height * 0.43);
  ctx.rotate(-0.035);
  const nw = width * 0.62;
  const nh = height * 0.56;
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#EFE9D8';
  ctx.fillRect(-nw * 0.5, -nh * 0.5, nw, nh);
  ctx.shadowBlur = 0;

  // Napkin fold crease cross
  ctx.strokeStyle = 'rgba(130,115,90,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -nh * 0.5);
  ctx.lineTo(0, nh * 0.5);
  ctx.moveTo(-nw * 0.5, 0);
  ctx.lineTo(nw * 0.5, 0);
  ctx.stroke();

  // Coffee ring stain!
  ctx.strokeStyle = 'rgba(122, 74, 34, 0.34)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(nw * 0.24, -nh * 0.16, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(122, 74, 34, 0.14)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(nw * 0.24, -nh * 0.16, 56, 0.4, 4.9);
  ctx.stroke();

  // Ballpoint blue ink napkin sketch: Triangle -> $4.2T!
  ctx.strokeStyle = '#1E3A78';
  ctx.fillStyle = '#1E3A78';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-180, -68);
  ctx.lineTo(-258, 66);
  ctx.lineTo(-102, 66);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-82, 4);
  ctx.lineTo(14, 4);
  ctx.lineTo(-6, -14);
  ctx.moveTo(14, 4);
  ctx.lineTo(-6, 22);
  ctx.stroke();

  ctx.font = `italic 700 30px ${FONT_STACK.serif}`;
  ctx.textAlign = 'left';
  ctx.fillText('$4.2 TRILLION', 28, 14);

  ctx.font = `600 21px ${FONT_STACK.mono}`;
  ctx.fillText('1. TRIANGLES', -266, -110);
  ctx.fillText('2. BOTTOMLESS COFFEE', -266, 118);
  ctx.fillText('3. LEATHER JACKET', -266, 152);
  ctx.restore();

  // Museum brass caption plaque at bottom
  const px = width * 0.14;
  const py = height * 0.77;
  const pw = width * 0.72;
  const ph = 114;
  drawBrushedMetal(ctx, px, py, pw, ph, '#2B2314', 0.08);
  ctx.strokeStyle = BRAND_PALETTE.waferGold;
  ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);

  ctx.textAlign = 'center';
  ctx.fillStyle = BRAND_PALETTE.waferBright;
  ctx.font = `700 24px ${FONT_STACK.serif}`;
  ctx.fillText('SUNNY\'S 24-HOUR PANCAKE HOUSE — BOOTH #4 (1993)', width * 0.5, py + 44);
  ctx.fillStyle = BRAND_PALETTE.titaniumBright;
  ctx.font = `600 15px ${FONT_STACK.mono}`;
  ctx.fillText('ORIGINAL FOUNDING NAPKIN  •  DO NOT REMOVE FROM PRISM PENTHOUSE', width * 0.5, py + 82);

  drawGlassGlare(ctx, width, height, 0.08);

  const tex = makeThreeTexture(canvas, { animated: false });
  _staticTextureCache.set(cacheKey, tex);
  return tex;
}

// ---------------------------------------------------------------------------
// 7. CORPORATE POSTERS, JACKET VAULT PLAQUE, WHITEBOARD, GPU BOX ART (@67-@73)
// ---------------------------------------------------------------------------

const POSTER_ORDER = [
  'leatherThermal',
  'acceleratedDepartures',
  'flatEdges',
  'ovenFresh',
  'badgeExpires',
  'awardsPlaque',
  'napkinPlaque',
  'runSecret',
  'buyMore',
  'flatOrg',
  't5t',
  'frames4x',
];

const RUN_STICKY_NOTES = {
  buyMore:  { r3: 'LEGAL: CHECK MATH',      r6: 'HANK: STOP BREAKING DESKS', r10: 'KYLE: PB 01:42.88' },
  flatOrg:  { r3: 'AUDIT SCHEDULED',        r6: 'FACILITIES LOCKDOWN',       r10: 'WONTFIX // QA-9999' },
  t5t:      { r3: 'SUBPOENA FILED',         r6: 'COOLANT ON MARBLE!!',       r10: 'LET ME LAY HIM OFF' },
  frames4x: { r3: 'EXHIBIT A: GRABS',       r6: '480V BREAKER ARMED',        r10: 'BOX-HEAD IN CALL' },
  default:  { r3: 'AUDIT LOGGED (QUINN)',   r6: 'OPS ALERT (HANK)',          r10: 'SPEEDRUNNER IN LOBBY' },
};

function drawRunStickyNote(ctx, width, height, posterId, runNumber) {
  if (!runNumber || runNumber < 3) return;
  const map = RUN_STICKY_NOTES[posterId] || RUN_STICKY_NOTES.default;
  const note = runNumber >= 10 ? map.r10 : runNumber >= 6 ? map.r6 : map.r3;
  const noteBg = runNumber >= 10 ? '#00E6FF' : runNumber >= 6 ? '#D8F020' : '#FFE359';

  ctx.save();
  ctx.translate(width * 0.62, height * 0.855);
  ctx.rotate(-0.065);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = noteBg;
  ctx.fillRect(-146, -30, 292, 60);
  ctx.shadowBlur = 0;

  // Masking tape strip on top
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(-34, -38, 68, 14);

  ctx.fillStyle = '#111419';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 17px ${FONT_STACK.mono}`;
  ctx.fillText(note, 0, -4);
  ctx.font = `700 11px ${FONT_STACK.mono}`;
  ctx.fillText(`RUN #${String(runNumber).padStart(2, '0')} // PENTHOUSE MEMO`, 0, 16);
  ctx.restore();
}

export function getCorporatePosterTexture(posterId = 'leatherThermal', runNumber = 1, opts = {}) {
  const resolvedId = typeof posterId === 'number'
    ? POSTER_ORDER[Math.abs(posterId) % POSTER_ORDER.length]
    : (posterId || 'leatherThermal');

  const is43 = opts.aspect === '4:3';
  const width = opts.width || (is43 ? 1024 : 512);
  const height = opts.height || 768;
  const runTier = runNumber >= 10 ? 10 : runNumber >= 6 ? 6 : runNumber >= 3 ? 3 : 1;
  const cacheKey = `poster:${resolvedId}:${runTier}:${width}x${height}`;
  if (_staticTextureCache.has(cacheKey)) return _staticTextureCache.get(cacheKey);

  if (resolvedId === 'napkinPlaque') {
    return getNapkinPlaqueTexture({ width, height });
  }

  const { canvas, ctx } = createCanvas(width, height);
  const cx = width * 0.5;

  // Base Obsidian luxury print stock
  ctx.fillStyle = '#0C1015';
  ctx.fillRect(0, 0, width, height);

  // Outer gallery border
  ctx.strokeStyle = 'rgba(76,255,26,0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, width - 36, height - 36);

  if (resolvedId === 'leatherThermal') {
    // Quilted leather diamond motif background
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1.5;
    for (let y = -height; y < height * 2; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y + width);
      ctx.moveTo(width, y);
      ctx.lineTo(0, y + width);
      ctx.stroke();
    }
    drawVerdantEmblem(ctx, cx, 170, 74, { variant: 'emerald', glow: true });

    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 44px ${FONT_STACK.display}`;
    ctx.fillText('BLACK IS THE', cx, 340);
    ctx.fillText('ABSENCE OF', cx, 396);
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.fillText('CHOICE.', cx, 452);

    ctx.fillStyle = BRAND_PALETTE.titanium;
    ctx.font = `600 15px ${FONT_STACK.mono}`;
    ctx.fillText('LEATHER IS THERMAL PASTE.', cx, 535);
    ctx.fillText('ZERO DECISION FATIGUE.', cx, 562);
    ctx.fillText('TWELVE IDENTICAL JACKETS.', cx, 589);

    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.fillRect(cx - 80, 648, 160, 3);
    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `600 13px ${FONT_STACK.mono}`;
    ctx.fillText('VERDANT SILICON // EXECUTIVE WARDROBE', cx, 690);
  } else if (resolvedId === 'acceleratedDepartures') {
    // Dramatic diagonal prism refraction beam
    const beam = ctx.createLinearGradient(0, height * 0.25, width, height * 0.68);
    beam.addColorStop(0, 'rgba(76,255,26,0)');
    beam.addColorStop(0.45, 'rgba(76,255,26,0.34)');
    beam.addColorStop(0.65, 'rgba(0,240,168,0.28)');
    beam.addColorStop(1, 'rgba(230,184,76,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 190);
    ctx.lineTo(width, 410);
    ctx.lineTo(width, 550);
    ctx.lineTo(0, 290);
    ctx.closePath();
    ctx.fill();

    drawVerdantEmblem(ctx, cx, 150, 62, { variant: 'emerald', glow: true });
    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 40px ${FONT_STACK.display}`;
    ctx.fillText('ACCELERATED', cx, 320);
    ctx.fillText('COMPUTING.', cx, 370);
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.fillText('ACCELERATED', cx, 456);
    ctx.fillText('DEPARTURES.', cx, 506);

    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `600 14px ${FONT_STACK.mono}`;
    ctx.fillText('SHIPPING AT THE SPEED OF LIGHT', cx, 616);
    ctx.fillText('THE PRISM CAMPUS // Q4 ALIGNMENT', cx, 646);
  } else if (resolvedId === 'flatEdges') {
    drawBrushedMetal(ctx, 20, 20, width - 40, height - 40, '#171C23', 0.06);
    // Razor emerald slash across poster
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.fillRect(42, 342, width - 84, 8);

    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 44px ${FONT_STACK.display}`;
    ctx.fillText('FLAT ORG.', 48, 138);
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.fillText('SHARP EDGES.', 48, 194);

    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `700 22px ${FONT_STACK.mono}`;
    ctx.fillText('60 DIRECT REPORTS', 48, 286);
    ctx.fillText('00 MIDDLE MANAGERS', 48, 318);

    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `600 20px ${FONT_STACK.mono}`;
    ctx.fillText('• NO 1-ON-1 MEETINGS', 48, 420);
    ctx.fillText('• NO STATUS DECKS', 48, 466);
    ctx.fillText('• SEND T5T WEEKLY', 48, 512);
    ctx.fillText('• LIVE FEEDBACK ONLY', 48, 558);

    drawVerdantEmblem(ctx, width - 82, height - 88, 34, { variant: 'emerald', glow: false });
  } else if (resolvedId === 'ovenFresh') {
    // Keynote Kitchen Oven satire poster
    const ovenGlow = ctx.createRadialGradient(cx, 350, 20, cx, 350, 240);
    ovenGlow.addColorStop(0, 'rgba(255, 90, 31, 0.36)');
    ovenGlow.addColorStop(0.6, 'rgba(76, 255, 26, 0.16)');
    ovenGlow.addColorStop(1, 'rgba(12, 16, 21, 0)');
    ctx.fillStyle = ovenGlow;
    ctx.fillRect(20, 20, width - 40, height - 40);

    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.ovenOrange;
    ctx.font = `700 18px ${FONT_STACK.mono}`;
    ctx.fillText('KEYPULSE CULINARY COMPUTE', cx, 88);

    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 46px ${FONT_STACK.display}`;
    ctx.fillText('OVEN-FRESH', cx, 152);
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.fillText('SILICON', cx, 204);

    // Stylized geometric oven illustration
    roundRect(ctx, cx - 125, 258, 250, 190, 12);
    ctx.fillStyle = '#1B222A';
    ctx.fill();
    ctx.strokeStyle = BRAND_PALETTE.titaniumBright;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Oven window with glowing GPU slab
    roundRect(ctx, cx - 95, 306, 190, 112, 6);
    ctx.fillStyle = '#0A160E';
    ctx.fill();
    ctx.strokeStyle = BRAND_PALETTE.emerald;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.fillRect(cx - 64, 348, 128, 30);
    ctx.fillStyle = BRAND_PALETTE.obsidianDeep;
    ctx.font = `800 14px ${FONT_STACK.mono}`;
    ctx.fillText('VTX 9090 // 50 LBS', cx, 368);

    ctx.fillStyle = BRAND_PALETTE.warmTungsten;
    ctx.font = `700 22px ${FONT_STACK.mono}`;
    ctx.fillText('PREHEAT TO 450°F', cx, 520);
    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `600 15px ${FONT_STACK.mono}`;
    ctx.fillText('BAKE UNTIL VALUATION DOUBLES.', cx, 560);
    ctx.fillText('SERVES 10,000 DATA CENTERS.', cx, 588);
    ctx.fillStyle = 'rgba(0,240,168,0.75)';
    ctx.font = `500 12px ${FONT_STACK.mono}`;
    ctx.fillText('[KITCHEN MAY BE PRISMVERSE CGI]', cx, 678);
  } else if (resolvedId === 'badgeExpires') {
    // Dry corporate HR schedule poster
    ctx.fillStyle = '#11161C';
    ctx.fillRect(20, 20, width - 40, height - 40);
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.fillRect(20, 20, width - 40, 108);

    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND_PALETTE.obsidianDeep;
    ctx.font = `800 32px ${FONT_STACK.display}`;
    ctx.fillText('ALL-HANDS SCHEDULE', 44, 68);
    ctx.font = `700 15px ${FONT_STACK.mono}`;
    ctx.fillText('MANDATORY ATTENDANCE // WORKLINK LIVE', 44, 104);

    const rows = [
      ['09:00', 'OPENING SYNERGY REMARKS', BRAND_PALETTE.white],
      ['09:01', 'COMPANY-WIDE ALIGNMENT', BRAND_PALETTE.white],
      ['09:02', 'HEADCOUNT OPTIMIZATION', BRAND_PALETTE.ovenOrange],
      ['09:03', 'PENTHOUSE ELEVATOR OPEN', BRAND_PALETTE.emerald],
      ['17:00', 'ALL BADGES DEACTIVATED', BRAND_PALETTE.crimson],
    ];
    rows.forEach(([time, desc, col], idx) => {
      const y = 205 + idx * 88;
      ctx.fillStyle = BRAND_PALETTE.emerald;
      ctx.font = `800 24px ${FONT_STACK.mono}`;
      ctx.fillText(time, 46, y);
      ctx.fillStyle = col;
      ctx.font = `700 20px ${FONT_STACK.display}`;
      ctx.fillText(desc, 152, y);
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(46, y + 28, width - 92, 2);
    });

    ctx.fillStyle = BRAND_PALETTE.titanium;
    ctx.font = `600 14px ${FONT_STACK.mono}`;
    ctx.fillText('PLEASE DEPOSIT LANYARDS IN WEST ATRIUM BIN.', 46, 684);
  } else if (resolvedId === 'awardsPlaque') {
    // Brushed titanium executive awards wall plaque
    drawBrushedMetal(ctx, 20, 20, width - 40, height - 40, '#1B222A', 0.07);
    ctx.strokeStyle = BRAND_PALETTE.waferGold;
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, width - 56, height - 56);

    drawVerdantEmblem(ctx, cx, 114, 46, { variant: 'gold', glow: true });
    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.waferBright;
    ctx.font = `700 26px ${FONT_STACK.serif}`;
    ctx.fillText('EXECUTIVE HONORS', cx, 206);

    const awards = [
      ['2026', 'MOST EFFICIENT Q4 RESTRUCTURING'],
      ['2025', 'KEYPULSE KEYNOTE OF THE DECADE'],
      ['2024', 'WORLD\'S FLATTEST ORG CHART (60:1)'],
      ['2023', '12 IDENTICAL JACKETS HALL OF FAME'],
    ];
    awards.forEach(([yr, title], i) => {
      const y = 278 + i * 102;
      chamferRect(ctx, 54, y, width - 108, 76, 8);
      ctx.fillStyle = 'rgba(10,14,18,0.75)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(230,184,76,0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = BRAND_PALETTE.waferGold;
      ctx.font = `800 18px ${FONT_STACK.mono}`;
      ctx.fillText(yr, cx, y + 28);
      ctx.fillStyle = BRAND_PALETTE.white;
      ctx.font = `600 15px ${FONT_STACK.display}`;
      ctx.fillText(title, cx, y + 54);
    });
  } else if (resolvedId === 'buyMore') {
    // High-contrast vertical poster: "THE MORE YOU BUY, THE MORE YOU SAVE"
    const aura = ctx.createRadialGradient(cx, 350, 20, cx, 350, 290);
    aura.addColorStop(0, 'rgba(76,255,26,0.22)');
    aura.addColorStop(1, 'rgba(12,16,21,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(20, 20, width - 40, height - 40);

    drawVerdantEmblem(ctx, cx, 108, 44, { variant: 'emerald', glow: true });
    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `800 42px ${FONT_STACK.display}`;
    ctx.fillText('THE MORE', cx, 224);
    ctx.fillText('YOU BUY,', cx, 276);
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.fillText('THE MORE', cx, 336);
    ctx.fillText('YOU SAVE.', cx, 388);

    // Stylized mini hockey-stick infinity loop graphic
    ctx.save();
    ctx.strokeStyle = BRAND_PALETTE.emerald;
    ctx.lineWidth = 6;
    ctx.shadowColor = BRAND_PALETTE.emerald;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(86, 560);
    ctx.bezierCurveTo(220, 550, 320, 510, 340, 445);
    ctx.bezierCurveTo(352, 405, 250, 405, 265, 455);
    ctx.bezierCurveTo(285, 505, 385, 445, 435, 420);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = BRAND_PALETTE.waferGold;
    ctx.font = `800 22px ${FONT_STACK.mono}`;
    ctx.fillText('∞% CONCEPTUAL SAVINGS*', cx, 578);
    ctx.fillStyle = BRAND_PALETTE.titanium;
    ctx.font = `600 13px ${FONT_STACK.mono}`;
    ctx.fillText('VERDANT SILICON // KEYPULSE ECONOMICS', cx, 610);
  } else if (resolvedId === 'flatOrg') {
    drawBrushedMetal(ctx, 20, 20, width - 40, height - 40, '#141920', 0.06);
    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.font = `800 54px ${FONT_STACK.mono}`;
    ctx.fillText('60 : 1', cx, 128);
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `800 34px ${FONT_STACK.display}`;
    ctx.fillText('60 DIRECT REPORTS', cx, 194);
    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `700 22px ${FONT_STACK.mono}`;
    ctx.fillText('ZERO ONE-ON-ONES', cx, 236);

    // Radial spokes graphic
    const oy = 446;
    const orad = 135;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      ctx.strokeStyle = 'rgba(76,255,26,0.34)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, oy);
      ctx.lineTo(cx + Math.cos(a) * orad, oy + Math.sin(a) * orad);
      ctx.stroke();
      ctx.fillStyle = BRAND_PALETTE.emerald;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * orad, oy + Math.sin(a) * orad, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    drawVerdantEmblem(ctx, cx, oy, 36, { variant: 'emerald', glow: true });
    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `600 14px ${FONT_STACK.mono}`;
    ctx.fillText('ALL REVIEWS HELD LIVE ON WORKLINK', cx, 668);
  } else if (resolvedId === 't5t') {
    ctx.fillStyle = '#0D1318';
    ctx.fillRect(20, 20, width - 40, height - 40);
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.fillRect(36, 48, width - 72, 118);

    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.obsidianDeep;
    ctx.font = `800 62px ${FONT_STACK.mono}`;
    ctx.fillText('T5T', cx, 122);
    ctx.font = `800 16px ${FONT_STACK.mono}`;
    ctx.fillText('TOP FIVE TAKEAWAYS // MANDATORY', cx, 152);

    ctx.textAlign = 'left';
    const bullets = [
      '01. SHIP AT SPEED OF LIGHT',
      '02. NO STATUS SLIDE DECKS',
      '03. NO 1-ON-1 MEETINGS',
      '04. EMBRACE ZERO HEADCOUNT',
      '05. PRAISE THE JACKET',
    ];
    bullets.forEach((b, i) => {
      ctx.fillStyle = i === 3 ? BRAND_PALETTE.ovenOrange : BRAND_PALETTE.white;
      ctx.font = `700 21px ${FONT_STACK.mono}`;
      ctx.fillText(b, 48, 250 + i * 74);
      ctx.fillStyle = 'rgba(76,255,26,0.25)';
      ctx.fillRect(48, 268 + i * 74, width - 96, 2);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.font = `700 15px ${FONT_STACK.mono}`;
    ctx.fillText('SEND WEEKLY // READ NEVER', cx, 672);
  } else if (resolvedId === 'frames4x') {
    ctx.fillStyle = '#090D12';
    ctx.fillRect(20, 20, width - 40, height - 40);
    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.font = `800 84px ${FONT_STACK.mono}`;
    ctx.fillText('4X', cx, 146);
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `800 34px ${FONT_STACK.display}`;
    ctx.fillText('PHANTOM FRAMES', cx, 208);

    // 1 solid frame + 3 dashed ghost frames stacked vertically
    for (let i = 0; i < 4; i++) {
      const fy = 260 + i * 78;
      const isReal = i === 0;
      roundRect(ctx, 64, fy, width - 128, 56, 8);
      ctx.fillStyle = isReal ? 'rgba(76,255,26,0.28)' : 'rgba(0,240,168,0.12)';
      ctx.fill();
      ctx.setLineDash(isReal ? [] : [10, 6]);
      ctx.strokeStyle = isReal ? BRAND_PALETTE.emerald : BRAND_PALETTE.coolantCyan;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = isReal ? BRAND_PALETTE.white : BRAND_PALETTE.coolantCyan;
      ctx.font = `700 20px ${FONT_STACK.mono}`;
      ctx.fillText(isReal ? 'FRAME 01 — REAL*' : `FRAME 0${i + 1} — HALLUCINATED`, cx, fy + 36);
    }
    ctx.fillStyle = BRAND_PALETTE.waferGold;
    ctx.font = `700 22px ${FONT_STACK.display}`;
    ctx.fillText('"IT JUST WORKS."', cx, 636);
    ctx.fillStyle = BRAND_PALETTE.titanium;
    ctx.font = `600 13px ${FONT_STACK.mono}`;
    ctx.fillText('*NO Y-AXIS INCLUDED', cx, 676);
  } else {
    // 'runSecret' — Dynamic Run-Aware Bulletin (Run 1, Run 3+ Auditor, Run 6+ Hank, Run 10+ Kyle!)
    const cfg = runTier >= 10
      ? {
          tag: 'QA TICKET #9999 [P0 // WONTFIX]',
          accent: BRAND_PALETTE.coolantCyan,
          headline: 'BOX-HEAD IN LOBBY',
          lines: [
            'REPORTED BY: NIGHT SHIFT QA',
            'SUBJECT WEARING INVERTED',
            'VTX 9090 RETAIL BOX.',
            'WIELDING DUAL 65% KEYBOARDS.',
            'STATUS: NO EQUITY, NO FEAR.',
          ],
        }
      : runTier >= 6
        ? {
            tag: 'PRISM FACILITIES MEMO // HANK',
            accent: '#D8F020',
            headline: 'STOP WRECKING MARBLE',
            lines: [
              'TO: EXECUTIVE PENTHOUSE',
              'CASTER SCORCH MARKS EXCEED',
              'Q4 BUFFING BUDGET BY 900%.',
              '480V BREAKER PANEL ARMED.',
              'HANK IS ON THE ELEVATOR.',
            ],
          }
        : runTier >= 3
          ? {
              tag: 'EXTERNAL COMPLIANCE NOTICE',
              accent: BRAND_PALETTE.crimson,
              headline: 'AUDIT TRIGGERED',
              lines: [
                'AUDITOR: QUINN HALE (LVL-9)',
                'EXCESSIVE COMMAND-GRABS',
                'FLAGGED ON LIVE WORKLINK.',
                '1,400-PAGE POLICY BINDER',
                'EN ROUTE TO PENTHOUSE.',
              ],
            }
          : {
              tag: 'PRISM PENTHOUSE SAFETY NOTICE',
              accent: BRAND_PALETTE.emerald,
              headline: 'CHAIR SPEED LIMIT',
              lines: [
                'MAX EXECUTIVE CASTER DRIFT:',
                '15 MPH INSIDE PENTHOUSE.',
                'KEEP LIQUID COOLANT AWAY',
                'FROM KEYNOTE KITCHEN OVEN.',
                'REPORT ERRORS VIA T5T.',
              ],
            };

    ctx.fillStyle = '#10141A';
    ctx.fillRect(20, 20, width - 40, height - 40);
    ctx.strokeStyle = cfg.accent;
    ctx.lineWidth = 5;
    ctx.strokeRect(24, 24, width - 48, height - 48);

    ctx.fillStyle = cfg.accent;
    ctx.fillRect(24, 24, width - 48, 76);
    ctx.fillStyle = BRAND_PALETTE.obsidianDeep;
    ctx.textAlign = 'center';
    ctx.font = `800 18px ${FONT_STACK.mono}`;
    ctx.fillText(cfg.tag, cx, 68);

    ctx.fillStyle = cfg.accent;
    ctx.font = `800 38px ${FONT_STACK.display}`;
    ctx.fillText(cfg.headline, cx, 178);

    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `600 20px ${FONT_STACK.mono}`;
    cfg.lines.forEach((ln, idx) => {
      ctx.fillText(ln, cx, 278 + idx * 58);
    });

    ctx.fillStyle = 'rgba(143,158,168,0.75)';
    ctx.font = `600 14px ${FONT_STACK.mono}`;
    ctx.fillText(`RUN RECORD #${String(runNumber).padStart(2, '0')} // PRISM SECURITY`, cx, 690);
  }

  if (resolvedId !== 'runSecret' && runNumber >= 3) {
    drawRunStickyNote(ctx, width, height, resolvedId, runNumber);
  }

  drawGlassGlare(ctx, width, height, 0.06);

  const tex = makeThreeTexture(canvas, { animated: false });
  _staticTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * 4:1 Museum Header Plaque for the 12-Jacket Glass Vault (@67)
 * Pass opts.caseIndex (1..12) for an individual jacket pedestal plaque!
 */
export function getJacketVaultPlaqueTexture(opts = {}) {
  const width = opts.width || 1024;
  const height = opts.height || 256;
  const caseIndex = opts.caseIndex || 0;
  const cacheKey = `jacketVault:${caseIndex}:${width}x${height}`;
  if (_staticTextureCache.has(cacheKey)) return _staticTextureCache.get(cacheKey);

  const { canvas, ctx } = createCanvas(width, height);
  drawBrushedMetal(ctx, 0, 0, width, height, '#161A20', 0.07);

  ctx.strokeStyle = BRAND_PALETTE.waferGold;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, width - 20, height - 20);
  ctx.strokeStyle = 'rgba(76,255,26,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  if (caseIndex >= 1 && caseIndex <= 12) {
    const editions = [
      'KEYPULSE \'19 — MATTE CALFSKIN',
      'KEYPULSE \'20 — OVEN-SAFE MOTO',
      'KEYPULSE \'21 — CGI SHEEN',
      'KEYPULSE \'22 — QUILTED STEALTH',
      'KEYPULSE \'23 — THERMAL WEAVE',
      'KEYPULSE \'24 — GLOSSY SCALE',
      'KEYPULSE \'25 — TITANIUM ZIP',
      'KEYPULSE \'26 — FOUNDRY CUT',
      'BOARDROOM RESERVE A',
      'BOARDROOM RESERVE B',
      'KEYNOTE ENCORE EDITION',
      'SINGULARITY ARCHIVE #12',
    ];
    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.waferBright;
    ctx.font = `700 28px ${FONT_STACK.mono}`;
    ctx.fillText(`UNIT ${String(caseIndex).padStart(2, '0')} / 12  •  ${editions[caseIndex - 1]}`, width * 0.5, height * 0.42);
    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.font = `600 18px ${FONT_STACK.mono}`;
    ctx.fillText('IDENTICAL CUT  •  IDENTICAL BLACK  •  ZERO VARIANCE  •  DO NOT DRY CLEAN', width * 0.5, height * 0.72);
  } else {
    drawVerdantEmblem(ctx, 84, height * 0.5, 44, { variant: 'gold', glow: true });
    drawVerdantEmblem(ctx, width - 84, height * 0.5, 44, { variant: 'gold', glow: true });

    ctx.textAlign = 'center';
    ctx.fillStyle = BRAND_PALETTE.waferBright;
    ctx.font = `700 34px ${FONT_STACK.serif}`;
    ctx.fillText('THE SILICON ARCHIVE', width * 0.5, height * 0.36);

    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 17px ${FONT_STACK.mono}`;
    ctx.fillText('IDENTICAL QUILTED LAMBSKIN EDITION // MOTO-01 THROUGH MOTO-12', width * 0.5, height * 0.62, width - 290);

    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.font = `600 15px ${FONT_STACK.mono}`;
    ctx.fillText('"BLACK IS THE ABSENCE OF CHOICE."  •  CLIMATE-CONTROLLED 68°F', width * 0.5, height * 0.82);
  }

  const tex = makeThreeTexture(canvas, { animated: false });
  _staticTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * 2:1 Acrylic Drop-Bin Header Sign beside West Elevator (@69)
 */
export function getBadgeDropBinSignTexture(opts = {}) {
  const width = opts.width || 512;
  const height = opts.height || 256;
  const cacheKey = `badgeBin:${width}x${height}`;
  if (_staticTextureCache.has(cacheKey)) return _staticTextureCache.get(cacheKey);

  const { canvas, ctx } = createCanvas(width, height);
  ctx.fillStyle = '#0D1217';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = BRAND_PALETTE.emerald;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  drawVerdantEmblem(ctx, 62, 66, 26, { variant: 'emerald', glow: true });
  ctx.textAlign = 'left';
  ctx.fillStyle = BRAND_PALETTE.white;
  ctx.font = `800 30px ${FONT_STACK.display}`;
  ctx.fillText('RETURN BADGES', 106, 60);
  ctx.fillStyle = BRAND_PALETTE.emerald;
  ctx.fillText('HERE  ↓', 106, 98);

  ctx.fillStyle = BRAND_PALETTE.crimson;
  ctx.fillRect(28, 132, width - 56, 38);
  ctx.textAlign = 'center';
  ctx.fillStyle = BRAND_PALETTE.white;
  ctx.font = `700 17px ${FONT_STACK.mono}`;
  ctx.fillText('ACCESS AUTOMATICALLY REVOKED AT 17:00', width * 0.5, 157);

  ctx.fillStyle = BRAND_PALETTE.titaniumBright;
  ctx.font = `600 14px ${FONT_STACK.mono}`;
  ctx.fillText('THANK YOU FOR YOUR SYNERGY // VERDANT HR', width * 0.5, 214);

  const tex = makeThreeTexture(canvas, { animated: false });
  _staticTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Executive Glass Whiteboard for South Boardroom (@70)
 */
export function getWhiteboardStrategyTexture(opts = {}) {
  const width = opts.width || 1024;
  const height = opts.height || 512;
  const defeatedCount = opts.defeatedCount ?? 0;
  const cacheKey = `whiteboard:${width}x${height}:${defeatedCount}`;
  if (_staticTextureCache.has(cacheKey)) return _staticTextureCache.get(cacheKey);

  const { canvas, ctx } = createCanvas(width, height);
  ctx.fillStyle = 'rgba(18, 26, 31, 0.92)';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(200, 230, 220, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  // Dry-erase marker header
  ctx.textAlign = 'left';
  ctx.fillStyle = BRAND_PALETTE.emerald;
  ctx.font = `700 30px ${FONT_STACK.display}`;
  ctx.fillText('Q4 MASTER PLAN — SPEED OF LIGHT', 38, 60);
  ctx.fillStyle = BRAND_PALETTE.emerald;
  ctx.fillRect(38, 72, 480, 3);

  // Left: Flat org doodle
  ctx.strokeStyle = BRAND_PALETTE.emerald;
  ctx.lineWidth = 3;
  ctx.strokeRect(190, 118, 120, 44);
  ctx.fillStyle = BRAND_PALETTE.white;
  ctx.font = `700 22px ${FONT_STACK.mono}`;
  ctx.textAlign = 'center';
  ctx.fillText('JETT', 250, 148);

  for (let i = 0; i < 15; i++) {
    const x = 52 + i * 28;
    ctx.strokeStyle = 'rgba(76,255,26,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(250, 162);
    ctx.lineTo(x, 238);
    ctx.stroke();
    ctx.fillStyle = i < defeatedCount ? BRAND_PALETTE.crimson : BRAND_PALETTE.titaniumBright;
    ctx.fillRect(x - 6, 238, 12, 12);
  }
  ctx.fillStyle = BRAND_PALETTE.titaniumBright;
  ctx.font = `600 15px ${FONT_STACK.mono}`;
  ctx.fillText('(60 DIRECT REPORTS — ZERO MIDDLE MGMT)', 250, 282);

  // Red marker manifesto
  ctx.textAlign = 'left';
  ctx.fillStyle = BRAND_PALETTE.crimson;
  ctx.font = `800 22px ${FONT_STACK.mono}`;
  ctx.fillText('NO 1-ON-1s.', 42, 342);
  ctx.fillText('NO STATUS REPORTS.', 42, 378);
  ctx.fillText('SEND T5T AT SPEED OF LIGHT!', 42, 414);

  // Strikethrough "MIDDLE MANAGEMENT"
  ctx.fillStyle = 'rgba(213,224,230,0.45)';
  ctx.font = `600 20px ${FONT_STACK.mono}`;
  ctx.fillText('MIDDLE MANAGEMENT', 42, 464);
  ctx.strokeStyle = BRAND_PALETTE.crimson;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(36, 456);
  ctx.lineTo(286, 456);
  ctx.stroke();

  // Right: 3-step plan + oven doodle
  ctx.fillStyle = BRAND_PALETTE.white;
  ctx.font = `700 24px ${FONT_STACK.mono}`;
  ctx.fillText('1. LAY OFF EVERYONE', 560, 144);
  ctx.fillText('2. PULL GPU FROM OVEN', 560, 188);
  ctx.fillStyle = BRAND_PALETTE.waferGold;
  ctx.fillText('3. $10.0 TRILLION!!', 560, 232);

  // Sketchy oven -> $$$ doodle
  ctx.strokeStyle = BRAND_PALETTE.coolantCyan;
  ctx.lineWidth = 3;
  ctx.strokeRect(565, 278, 118, 92);
  ctx.strokeRect(580, 298, 88, 52);
  ctx.fillStyle = BRAND_PALETTE.emerald;
  ctx.font = `700 16px ${FONT_STACK.mono}`;
  ctx.fillText('OVEN', 602, 330);
  ctx.fillText('  →  4X FRAMES  →  $$$', 690, 330);

  ctx.fillStyle = BRAND_PALETTE.titanium;
  ctx.font = `600 15px ${FONT_STACK.mono}`;
  ctx.fillText(`HEADCOUNT OPTIMIZED: ${defeatedCount} / 10`, 565, 456);

  drawGlassGlare(ctx, width, height, 0.08);
  const tex = makeThreeTexture(canvas, { animated: false });
  _staticTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Executive Desk Nameplate (swappable for Defeat Chair-Takeover! @67, @70, @87)
 */
export function getConferenceNameplateTexture(name = 'JETT MERCER', title = 'FOUNDER & CEO', opts = {}) {
  const width = opts.width || 512;
  const height = opts.height || 128;
  const accent = opts.accent || BRAND_PALETTE.waferGold;
  const cacheKey = `nameplate:${name}:${title}:${accent}:${width}x${height}`;
  if (_staticTextureCache.has(cacheKey)) return _staticTextureCache.get(cacheKey);

  const { canvas, ctx } = createCanvas(width, height);
  drawBrushedMetal(ctx, 0, 0, width, height, '#13161B', 0.06);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, width - 12, height - 12);

  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `700 34px ${FONT_STACK.serif}`;
  ctx.fillText(String(name).toUpperCase(), width * 0.5, 58);

  ctx.fillStyle = BRAND_PALETTE.titaniumBright;
  ctx.font = `600 16px ${FONT_STACK.mono}`;
  ctx.fillText(String(title).toUpperCase(), width * 0.5, 96);

  const tex = makeThreeTexture(canvas, { animated: false });
  _staticTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Holographic Tag for @68's "The Kitchen Was CGI" 2021 Keynote Twist!
 */
export function getPrismVerseWireframeTagTexture(opts = {}) {
  const width = opts.width || 512;
  const height = opts.height || 192;
  const cacheKey = `prismverseTag:${width}x${height}`;
  if (_staticTextureCache.has(cacheKey)) return _staticTextureCache.get(cacheKey);

  const { canvas, ctx } = createCanvas(width, height);
  ctx.fillStyle = 'rgba(6, 16, 12, 0.88)';
  chamferRect(ctx, 8, 8, width - 16, height - 16, 14);
  ctx.fill();
  ctx.strokeStyle = BRAND_PALETTE.emerald;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = BRAND_PALETTE.emerald;
  ctx.font = `800 22px ${FONT_STACK.mono}`;
  ctx.fillText('[ PRISMVERSE DIGITAL TWIN ]', width * 0.5, 62);

  ctx.fillStyle = BRAND_PALETTE.white;
  ctx.font = `800 32px ${FONT_STACK.display}`;
  ctx.fillText('KITCHEN NOT REAL', width * 0.5, 114);

  ctx.fillStyle = BRAND_PALETTE.coolantCyan;
  ctx.font = `600 15px ${FONT_STACK.mono}`;
  ctx.fillText('RENDERED IN REAL TIME // 4X PHANTOM FRAMES', width * 0.5, 156);

  drawScanlines(ctx, width, height, 0.14, 4);
  const tex = makeThreeTexture(canvas, { animated: false });
  _staticTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Retail GPU Box Art for Kyle's Box-Helmet (@65) & "More You Buy" Crates (@30)
 */
export function getGpuBoxArtTexture(opts = {}) {
  const width = opts.width || 512;
  const height = opts.height || 512;
  const withEyeSlits = Boolean(opts.withEyeSlits);
  const cacheKey = `gpuBox:${width}x${height}:${withEyeSlits}`;
  if (_staticTextureCache.has(cacheKey)) return _staticTextureCache.get(cacheKey);

  const { canvas, ctx } = createCanvas(width, height);
  ctx.fillStyle = '#0B0E12';
  ctx.fillRect(0, 0, width, height);

  // Diagonal emerald geometric stripe (distinct luxury hardware retail look)
  ctx.fillStyle = BRAND_PALETTE.emeraldMid;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(width, 132);
  ctx.lineTo(0, 178);
  ctx.closePath();
  ctx.fill();

  drawVerdantEmblem(ctx, 76, 72, 34, { variant: 'white', glow: false });

  ctx.textAlign = 'left';
  ctx.fillStyle = BRAND_PALETTE.obsidianDeep;
  ctx.font = `800 22px ${FONT_STACK.mono}`;
  ctx.fillText('VERDANT SILICON', 124, 62);
  ctx.font = `800 44px ${FONT_STACK.display}`;
  ctx.fillText('VTX 9090', 124, 112);

  ctx.fillStyle = BRAND_PALETTE.white;
  ctx.font = `700 26px ${FONT_STACK.display}`;
  ctx.fillText('FOUNDRY EDITION', 34, 232);

  ctx.fillStyle = BRAND_PALETTE.emerald;
  ctx.font = `800 20px ${FONT_STACK.mono}`;
  ctx.fillText('4X PHANTOM FRAMES*', 34, 272);
  ctx.fillStyle = BRAND_PALETTE.waferGold;
  ctx.fillText('MSRP $1,999  •  1000W TDP', 34, 306);

  // Crooked hand-cut eye slits if rendered for Kyle's helmet
  if (withEyeSlits) {
    ctx.save();
    ctx.fillStyle = '#040608';
    ctx.strokeStyle = BRAND_PALETTE.coolantCyan;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(84, 348);
    ctx.lineTo(222, 336);
    ctx.lineTo(214, 384);
    ctx.lineTo(90, 392);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(286, 338);
    ctx.lineTo(426, 352);
    ctx.lineTo(418, 394);
    ctx.lineTo(294, 384);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing eyes inside slits
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.shadowColor = BRAND_PALETTE.emerald;
    ctx.shadowBlur = 14;
    ctx.fillRect(136, 358, 34, 14);
    ctx.fillStyle = BRAND_PALETTE.cyanBright;
    ctx.shadowColor = BRAND_PALETTE.cyanBright;
    ctx.fillRect(342, 360, 34, 14);
    ctx.restore();
  }

  ctx.fillStyle = BRAND_PALETTE.titanium;
  ctx.font = `600 14px ${FONT_STACK.mono}`;
  ctx.fillText('THE MORE YOU BUY, THE MORE YOU SAVE.', 34, 468);

  const tex = makeThreeTexture(canvas, { animated: false });
  _staticTextureCache.set(cacheKey, tex);
  return tex;
}

// ---------------------------------------------------------------------------
// 8. ALL 13 EMPLOYEE SECURITY BADGES (+ JETT #0000) WITH ACTIVE/REVOKED (@65, @69, @73)
// ---------------------------------------------------------------------------

function drawEmployeePortrait(ctx, cx, cy, r, prof) {
  ctx.save();
  // Portrait frame backdrop
  roundRect(ctx, cx - r, cy - r, r * 2, r * 2, 16);
  const bg = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  bg.addColorStop(0, '#1B222C');
  bg.addColorStop(1, '#0F1319');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Subtle accent halo behind shoulders
  const halo = ctx.createRadialGradient(cx, cy + r * 0.25, 10, cx, cy + r * 0.25, r * 1.1);
  halo.addColorStop(0, `${prof.accent}33`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Shoulders / torso
  ctx.fillStyle = prof.outfit;
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.96, r * 0.78, r * 0.58, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Collar / trim / tie / hi-vis stripes
  ctx.fillStyle = prof.collar;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.26, cy + r * 0.44);
  ctx.lineTo(cx, cy + r * 0.72);
  ctx.lineTo(cx + r * 0.26, cy + r * 0.44);
  ctx.closePath();
  ctx.fill();

  if (prof.id === 'emp-12') {
    // Hank's hi-vis reflective stripes
    ctx.fillStyle = '#D5E0E6';
    ctx.fillRect(cx - r * 0.56, cy + r * 0.58, r * 0.14, r * 0.42);
    ctx.fillRect(cx + r * 0.42, cy + r * 0.58, r * 0.14, r * 0.42);
  }
  if (prof.id === 'emp-09') {
    // Gideon's gold wafer lapel pin
    ctx.fillStyle = BRAND_PALETTE.waferGold;
    ctx.beginPath();
    ctx.arc(cx + r * 0.34, cy + r * 0.68, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  // Neck
  ctx.fillStyle = prof.skin;
  ctx.fillRect(cx - r * 0.16, cy + r * 0.24, r * 0.32, r * 0.28);

  if (prof.headgear === 'gpu_box') {
    // Kyle's iconic INVERTED VTX 9090 FOUNDRY EDITION GPU BOX HELMET!
    const bw = r * 1.18;
    const bh = r * 1.02;
    const bx = cx - bw * 0.5;
    const by = cy - r * 0.64;
    ctx.save();
    ctx.translate(cx, cy - r * 0.12);
    ctx.rotate(-0.04);
    ctx.fillStyle = '#11161C';
    ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
    ctx.fillStyle = BRAND_PALETTE.emeraldMid;
    ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh * 0.26);
    ctx.strokeStyle = BRAND_PALETTE.emerald;
    ctx.lineWidth = 3;
    ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);

    ctx.fillStyle = BRAND_PALETTE.obsidianDeep;
    ctx.font = `800 ${Math.round(r * 0.18)}px ${FONT_STACK.mono}`;
    ctx.textAlign = 'center';
    ctx.fillText('VTX 9090', 0, -bh * 0.31);

    // Crooked cut eye slits + glowing cyan/emerald LEDs
    ctx.fillStyle = '#040608';
    ctx.fillRect(-bw * 0.34, -bh * 0.04, bw * 0.28, bh * 0.18);
    ctx.fillRect(bw * 0.06, -bh * 0.01, bw * 0.28, bh * 0.18);
    ctx.fillStyle = BRAND_PALETTE.emerald;
    ctx.fillRect(-bw * 0.25, bh * 0.02, bw * 0.11, bh * 0.07);
    ctx.fillStyle = BRAND_PALETTE.cyanBright;
    ctx.fillRect(bw * 0.14, bh * 0.05, bw * 0.11, bh * 0.07);
    ctx.restore();
    ctx.restore();
    return;
  }

  // Hair back silhouette for buns/ponytails/bobs
  ctx.fillStyle = prof.hair;
  if (prof.headgear === 'stylus_bun' || prof.headgear === 'high_ponytail' || prof.headgear === 'sharp_bun' || prof.headgear === 'silver_chignon') {
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.56, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    if (prof.headgear === 'stylus_bun') {
      // Chloe's spare silver stylus pinned through bun
      ctx.strokeStyle = '#DCE4EA';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.36, cy - r * 0.44);
      ctx.lineTo(cx + r * 0.38, cy - r * 0.72);
      ctx.stroke();
    }
  } else if (prof.headgear === 'silver_bob' || prof.headgear === 'half_up') {
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.06, r * 0.52, r * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = prof.skin;
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.08, r * 0.41, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Top Hair
  ctx.fillStyle = prof.hair;
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.34, r * 0.43, r * 0.27, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  if (prof.headgear === 'swept_silver') {
    // Jett Mercer's iconic swept-back silver hair
    ctx.fillStyle = '#E8EDF2';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy - r * 0.24);
    ctx.quadraticCurveTo(cx, cy - r * 0.68, cx + r * 0.43, cy - r * 0.24);
    ctx.quadraticCurveTo(cx, cy - r * 0.42, cx - r * 0.42, cy - r * 0.24);
    ctx.fill();
  } else if (prof.headgear === 'backwards_cap') {
    // Devon's backwards emerald cap
    ctx.fillStyle = prof.capColor || '#00c46a';
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.38, r * 0.44, r * 0.24, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx + r * 0.22, cy - r * 0.42, r * 0.36, r * 0.1);
  } else if (prof.headgear === 'facilities_cap') {
    // Hank's Verdant Facilities work cap + safety goggles on brim
    ctx.fillStyle = '#1F2C3D';
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.38, r * 0.46, r * 0.25, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - r * 0.48, cy - r * 0.42, r * 0.96, r * 0.11);
    // Safety goggles resting on brim
    ctx.fillStyle = 'rgba(216, 240, 32, 0.78)';
    roundRect(ctx, cx - r * 0.34, cy - r * 0.56, r * 0.28, r * 0.15, 5);
    ctx.fill();
    roundRect(ctx, cx + r * 0.06, cy - r * 0.56, r * 0.28, r * 0.15, 5);
    ctx.fill();
  } else if (prof.headgear === 'grey_beard') {
    // Gideon's neat trimmed silver beard
    ctx.fillStyle = prof.hair;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.2, r * 0.35, r * 0.24, 0, 0, Math.PI);
    ctx.fill();
  }

  // Eyes & Brows
  ctx.fillStyle = '#181A1F';
  ctx.beginPath();
  ctx.arc(cx - r * 0.16, cy - r * 0.1, r * 0.045, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.16, cy - r * 0.1, r * 0.045, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = prof.hair;
  ctx.lineWidth = Math.max(2, r * 0.04);
  ctx.beginPath();
  if (prof.id === 'emp-01') {
    // Devon's worried intern brows
    ctx.moveTo(cx - r * 0.26, cy - r * 0.18);
    ctx.lineTo(cx - r * 0.07, cy - r * 0.24);
    ctx.moveTo(cx + r * 0.26, cy - r * 0.18);
    ctx.lineTo(cx + r * 0.07, cy - r * 0.24);
  } else {
    ctx.moveTo(cx - r * 0.26, cy - r * 0.21);
    ctx.lineTo(cx - r * 0.06, cy - r * 0.21);
    ctx.moveTo(cx + r * 0.06, cy - r * 0.21);
    ctx.lineTo(cx + r * 0.26, cy - r * 0.21);
  }
  ctx.stroke();

  // Neutral / determined mouth
  ctx.strokeStyle = 'rgba(40, 22, 18, 0.55)';
  ctx.lineWidth = Math.max(2, r * 0.032);
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.12, cy + r * 0.15);
  ctx.quadraticCurveTo(cx, cy + r * (prof.id === 'jett' ? 0.2 : 0.14), cx + r * 0.12, cy + r * 0.15);
  ctx.stroke();

  // Glasses / AR Lenses / Accessories
  if (prof.glasses === 'rimless_emerald' || prof.glasses === 'rimless_cyan' || prof.glasses === 'rimless_silver' || prof.glasses === 'rect_gold' || prof.glasses === 'wire_drafting') {
    const frameCol =
      prof.glasses === 'rect_gold' ? BRAND_PALETTE.waferGold :
      prof.glasses === 'rimless_emerald' ? '#DCE6EB' :
      prof.glasses === 'rimless_cyan' ? '#38E4FF' : '#C2CCD4';
    const glint =
      prof.glasses === 'rimless_emerald' ? 'rgba(76,255,26,0.28)' :
      prof.glasses === 'rimless_cyan' ? 'rgba(0,229,255,0.25)' :
      prof.glasses === 'rect_gold' ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)';
    ctx.fillStyle = glint;
    ctx.strokeStyle = frameCol;
    ctx.lineWidth = Math.max(2, r * 0.03);
    ctx.fillRect(cx - r * 0.31, cy - r * 0.17, r * 0.26, r * 0.15);
    ctx.strokeRect(cx - r * 0.31, cy - r * 0.17, r * 0.26, r * 0.15);
    ctx.fillRect(cx + r * 0.05, cy - r * 0.17, r * 0.26, r * 0.15);
    ctx.strokeRect(cx + r * 0.05, cy - r * 0.17, r * 0.26, r * 0.15);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.05, cy - r * 0.11);
    ctx.lineTo(cx + r * 0.05, cy - r * 0.11);
    ctx.stroke();
  } else if (prof.glasses === 'round_tortoise') {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = Math.max(3, r * 0.045);
    ctx.beginPath();
    ctx.arc(cx - r * 0.17, cy - r * 0.1, r * 0.13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + r * 0.17, cy - r * 0.1, r * 0.13, 0, Math.PI * 2);
    ctx.stroke();
  } else if (prof.glasses === 'ar_cyan_magenta' || prof.glasses === 'ar_violet') {
    ctx.fillStyle = prof.glasses === 'ar_violet' ? 'rgba(157,123,255,0.34)' : 'rgba(56,228,255,0.32)';
    ctx.strokeStyle = prof.glasses === 'ar_violet' ? '#9D7BFF' : '#FF47C2';
    ctx.lineWidth = Math.max(2, r * 0.035);
    roundRect(ctx, cx - r * 0.34, cy - r * 0.18, r * 0.68, r * 0.17, 6);
    ctx.fill();
    ctx.stroke();
  } else if (prof.glasses === 'earbuds') {
    ctx.fillStyle = '#F2F5F8';
    ctx.fillRect(cx - r * 0.43, cy - r * 0.08, r * 0.06, r * 0.16);
    ctx.fillRect(cx + r * 0.37, cy - r * 0.08, r * 0.06, r * 0.16);
  }

  ctx.restore();
}

/**
 * Security Badge Texture for any of the 13 employees + Jett (#0000).
 * Accepts:
 *   getEmployeeBadgeTexture('emp-01', true)
 *   getEmployeeBadgeTexture('devon', { revoked: true, width: 256, height: 384 })
 */
export function getEmployeeBadgeTexture(empId = 'emp-01', revokedOrOpts = false, extraOpts = {}) {
  const isBool = typeof revokedOrOpts === 'boolean';
  const opts = isBool ? { ...extraOpts, revoked: revokedOrOpts } : { ...(revokedOrOpts || {}), ...extraOpts };
  const revoked = Boolean(opts.revoked);
  const width = opts.width || 512;
  const height = opts.height || 768;

  const prof = getEmployeeProfile(empId);
  const cacheKey = `badge:${prof.id}:${revoked ? 'revoked' : 'active'}:${width}x${height}`;
  if (_staticTextureCache.has(cacheKey)) return _staticTextureCache.get(cacheKey);

  const { canvas, ctx } = createCanvas(width, height);
  const s = width / 512; // uniform scale factor so 256x384 and 512x768 look identical!
  ctx.save();
  ctx.scale(s, s);

  const W = 512;
  const H = 768;

  // Card body (sleek matte dark polymer badge)
  roundRect(ctx, 12, 12, W - 24, H - 24, 28);
  ctx.fillStyle = revoked ? '#131417' : '#12171E';
  ctx.fill();
  ctx.strokeStyle = revoked ? '#442029' : prof.accent;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Top lanyard punch slot cutout
  roundRect(ctx, W * 0.5 - 52, 30, 104, 22, 11);
  ctx.fillStyle = '#050709';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Brand header bar
  ctx.fillStyle = revoked ? '#23171B' : '#0B1015';
  ctx.fillRect(16, 68, W - 32, 74);
  ctx.fillStyle = revoked ? BRAND_PALETTE.crimson : prof.accent;
  ctx.fillRect(16, 140, W - 32, 4);

  drawVerdantEmblem(ctx, 64, 105, 24, {
    variant: revoked ? 'monochrome' : 'emerald',
    glow: !revoked,
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = BRAND_PALETTE.white;
  ctx.font = `800 24px ${FONT_STACK.display}`;
  ctx.fillText('VERDANT SILICON', 102, 100);
  ctx.fillStyle = revoked ? BRAND_PALETTE.crimson : prof.accent;
  ctx.font = `700 13px ${FONT_STACK.mono}`;
  ctx.fillText(`PRISM CAMPUS  //  ${prof.lanyardText}`, 102, 124);

  // Employee Portrait
  drawEmployeePortrait(ctx, W * 0.5, 294, 124, prof);
  if (revoked) {
    // Desaturate/darken portrait when revoked
    ctx.fillStyle = 'rgba(12, 10, 14, 0.56)';
    roundRect(ctx, W * 0.5 - 124, 294 - 124, 248, 248, 16);
    ctx.fill();
  }
  ctx.strokeStyle = revoked ? 'rgba(255,42,75,0.45)' : `${prof.accent}99`;
  ctx.lineWidth = 3;
  roundRect(ctx, W * 0.5 - 124, 294 - 124, 248, 248, 16);
  ctx.stroke();

  // Name & Title
  ctx.textAlign = 'center';
  ctx.fillStyle = revoked ? '#9DA5AE' : BRAND_PALETTE.white;
  ctx.font = `800 34px ${FONT_STACK.display}`;
  ctx.fillText(prof.name, W * 0.5, 470);

  ctx.fillStyle = revoked ? '#7B828A' : prof.accent;
  ctx.font = `700 19px ${FONT_STACK.mono}`;
  ctx.fillText(prof.role, W * 0.5, 504);

  ctx.fillStyle = BRAND_PALETTE.titanium;
  ctx.font = `600 15px ${FONT_STACK.mono}`;
  ctx.fillText(`${prof.dept}  •  TENURE: ${prof.tenure}`, W * 0.5, 534);

  // Metadata strip
  roundRect(ctx, 40, 560, W - 80, 62, 10);
  ctx.fillStyle = 'rgba(8, 11, 15, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = BRAND_PALETTE.titanium;
  ctx.font = `600 12px ${FONT_STACK.mono}`;
  ctx.fillText('BADGE ID', 58, 582);
  ctx.fillStyle = BRAND_PALETTE.white;
  ctx.font = `800 20px ${FONT_STACK.mono}`;
  ctx.fillText(prof.code, 58, 608);

  ctx.textAlign = 'right';
  ctx.fillStyle = BRAND_PALETTE.titanium;
  ctx.font = `600 12px ${FONT_STACK.mono}`;
  ctx.fillText('CLEARANCE', W - 58, 582);
  ctx.fillStyle = revoked ? BRAND_PALETTE.crimson : prof.accent;
  ctx.font = `800 18px ${FONT_STACK.mono}`;
  ctx.fillText(revoked ? 'DEACTIVATED' : prof.clearance, W - 58, 608);

  // Deterministic vector barcode at bottom
  const bx = 56;
  const by = 646;
  const bw = W - 112;
  let hash = 0;
  for (let i = 0; i < prof.id.length; i++) hash = hash * 31 + prof.id.charCodeAt(i);
  ctx.fillStyle = revoked ? 'rgba(180,180,180,0.35)' : 'rgba(235,245,240,0.85)';
  let curX = bx;
  let barIdx = 0;
  while (curX < bx + bw - 8) {
    const wBar = ((hash + barIdx * 17) % 4) * 2 + 2;
    const gap = ((hash + barIdx * 13) % 3) * 2 + 3;
    ctx.fillRect(curX, by, wBar, 54);
    curX += wBar + gap;
    barIdx++;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = BRAND_PALETTE.titanium;
  ctx.font = `600 13px ${FONT_STACK.mono}`;
  ctx.fillText(`VRDT-${prof.code.replace('#', '')}-PRISM-PENTHOUSE`, W * 0.5, 722);

  // Bold crimson ACCESS REVOKED ink stamp!
  if (revoked) {
    ctx.save();
    ctx.translate(W * 0.5, H * 0.45);
    ctx.rotate(-0.24);
    ctx.fillStyle = 'rgba(18, 4, 8, 0.84)';
    roundRect(ctx, -206, -54, 412, 108, 12);
    ctx.fill();
    ctx.strokeStyle = BRAND_PALETTE.crimson;
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = BRAND_PALETTE.crimson;
    ctx.font = `800 40px ${FONT_STACK.mono}`;
    ctx.fillText('ACCESS REVOKED', 0, -8);
    ctx.font = `700 16px ${FONT_STACK.mono}`;
    ctx.fillStyle = '#FF8FA0';
    ctx.fillText('HEADCOUNT OPTIMIZED // ESCORT OUT', 0, 28);
    ctx.restore();
  }

  ctx.restore();
  const tex = makeThreeTexture(canvas, { animated: false });
  _staticTextureCache.set(cacheKey, tex);
  return tex;
}

// ---------------------------------------------------------------------------
// 9. ANIMATED EXECUTIVE GLASS ELEVATOR DISPLAY (@69, @85)
//    variant: 'marquee' (1024x256 4:1 default) | 'cab' (512x768 2:3)
// ---------------------------------------------------------------------------

export function createElevatorDisplay(opts = {}) {
  const variant = opts.variant || 'marquee';
  const width = opts.width || (variant === 'cab' ? 512 : 1024);
  const height = opts.height || (variant === 'cab' ? 768 : 256);

  const { canvas, ctx } = createCanvas(width, height);
  const texture = makeThreeTexture(canvas, { animated: true });

  const state = {
    time: 0,
    accum: 0,
    fpsInterval: 1 / (opts.fps || 12),
    floor: 88,
    targetFloor: 88,
    arriving: false,
    doorsOpen: false,
    phase: 1,
    mode: 'idle', // 'idle' | 'arriving' | 'fight' | 'phase2' | 'victory'
    challenger: getEmployeeProfile('emp-01'),
    aliveCount: 10,
    totalCount: 10,
    customText: '',
    customSub: '',
    customTimer: 0,
    glitch: 0,
  };

  function setIncomingEmployee(empId, { startFloor = 1, arriving = true } = {}) {
    state.challenger = getEmployeeProfile(empId);
    state.floor = startFloor;
    state.targetFloor = 88;
    state.arriving = arriving;
    state.mode = arriving ? 'arriving' : 'fight';
    state.customTimer = 0;
    render();
  }

  function setText(text, textOpts = {}) {
    state.customText = String(text || '');
    state.customSub = String(textOpts.sub || textOpts.subtitle || '');
    state.customTimer = typeof textOpts.duration === 'number' ? textOpts.duration : 4.5;
    render();
  }

  function renderMarquee() {
    const w = width;
    const h = height;
    const isP2 = state.phase === 2 || state.mode === 'phase2';
    const isVictory = state.mode === 'victory';
    const accent = isP2 ? BRAND_PALETTE.crimson : isVictory ? BRAND_PALETTE.titanium : BRAND_PALETTE.emerald;

    ctx.fillStyle = '#070A0D';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Left Floor Counter Block
    ctx.fillStyle = '#0E141A';
    ctx.fillRect(14, 14, 240, h - 28);
    ctx.strokeStyle = 'rgba(76,255,26,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 240, h - 28);

    // Animated upward chevron LEDs
    const step = Math.floor(state.time * 6) % 3;
    for (let i = 0; i < 3; i++) {
      const lit = state.arriving ? (2 - i) === step : false;
      const cy = 58 + i * 24;
      ctx.strokeStyle = lit ? BRAND_PALETTE.emerald : 'rgba(76,255,26,0.22)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(42, cy + 12);
      ctx.lineTo(58, cy);
      ctx.lineTo(74, cy + 12);
      ctx.stroke();
    }

    const floorLabel = state.floor >= 88 ? 'PH' : String(Math.max(1, Math.floor(state.floor))).padStart(2, '0');
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 18;
    ctx.fillStyle = accent;
    ctx.font = `800 94px ${FONT_STACK.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(floorLabel, 168, h * 0.48);
    ctx.restore();

    ctx.fillStyle = BRAND_PALETTE.titanium;
    ctx.font = `700 13px ${FONT_STACK.mono}`;
    ctx.textAlign = 'center';
    ctx.fillText('PRISM PENTHOUSE', 134, h - 30);

    // Center Arrival Marquee
    const cx = 278;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    if (state.customTimer > 0 && state.customText) {
      ctx.fillStyle = BRAND_PALETTE.waferGold;
      ctx.font = `800 20px ${FONT_STACK.mono}`;
      ctx.fillText('◆ PRISM LIFT DISPATCH', cx, 62);
      ctx.fillStyle = BRAND_PALETTE.white;
      ctx.font = `800 40px ${FONT_STACK.display}`;
      ctx.fillText(state.customText.toUpperCase(), cx, 120, w - cx - 28);
      if (state.customSub) {
        ctx.fillStyle = BRAND_PALETTE.emerald;
        ctx.font = `700 20px ${FONT_STACK.mono}`;
        ctx.fillText(state.customSub.toUpperCase(), cx, 162, w - cx - 28);
      }
    } else if (isP2) {
      ctx.fillStyle = BRAND_PALETTE.crimson;
      ctx.font = `800 20px ${FONT_STACK.mono}`;
      ctx.fillText('⚠ THERMAL LOCKDOWN // SKYLIGHT RETRACTED', cx, 66, w - cx - 72);
      ctx.fillStyle = BRAND_PALETTE.waferGold;
      ctx.font = `800 34px ${FONT_STACK.display}`;
      ctx.fillText('OVERCLOCK SINGULARITY ACTIVE', cx, 124, w - cx - 72);
      ctx.fillStyle = BRAND_PALETTE.titaniumBright;
      ctx.font = `600 17px ${FONT_STACK.mono}`;
      ctx.fillText('ELEVATOR OVERRIDE ENGAGED  •  135 kW WARNING', cx, 170, w - cx - 72);
    } else if (isVictory) {
      ctx.fillStyle = BRAND_PALETTE.emerald;
      ctx.font = `700 22px ${FONT_STACK.mono}`;
      ctx.fillText('ALL FLOORS VACANT', cx, 78);
      ctx.fillStyle = BRAND_PALETTE.white;
      ctx.font = `800 44px ${FONT_STACK.display}`;
      ctx.fillText('YOU\'RE THE ONLY ONE HERE.', cx, 138);
      ctx.fillStyle = BRAND_PALETTE.titanium;
      ctx.font = `600 17px ${FONT_STACK.mono}`;
      ctx.fillText('PENTHOUSE POWER SAVING MODE ENABLED', cx, 182);
    } else {
      ctx.fillStyle = state.arriving ? BRAND_PALETTE.waferGold : BRAND_PALETTE.emerald;
      ctx.font = `700 19px ${FONT_STACK.mono}`;
      ctx.fillText(
        state.arriving ? '▲ EXECUTIVE LIFT ARRIVING // LAST DAY EXIT' : 'NOW IN PENTHOUSE // FINAL REVIEW',
        cx,
        58,
      );
      ctx.fillStyle = BRAND_PALETTE.white;
      ctx.font = `800 48px ${FONT_STACK.display}`;
      ctx.fillText(`${state.challenger.name}`, cx, 118);

      ctx.fillStyle = state.challenger.accent || BRAND_PALETTE.emerald;
      ctx.font = `700 22px ${FONT_STACK.mono}`;
      ctx.fillText(`${state.challenger.role}  //  TENURE: ${state.challenger.tenure}`, cx, 158);
    }

    // Bottom Segmented Headcount Bar
    const barY = h - 52;
    ctx.fillStyle = BRAND_PALETTE.titanium;
    ctx.font = `700 14px ${FONT_STACK.mono}`;
    ctx.fillText(`HEADCOUNT REMAINING: ${state.aliveCount}/${state.totalCount}`, cx, barY + 18);

    const segStart = cx + 260;
    const segW = 36;
    for (let i = 0; i < state.totalCount; i++) {
      const alive = i < state.aliveCount;
      ctx.fillStyle = alive ? BRAND_PALETTE.emerald : '#29171B';
      ctx.fillRect(segStart + i * (segW + 7), barY + 4, segW, 18);
    }

    drawScanlines(ctx, w, h, 0.12, 4);
    drawDamageAndGlitch(ctx, w, h, 0, state.glitch, state.time);
  }

  function renderCab() {
    const w = width;
    const h = height;
    const isP2 = state.phase === 2 || state.mode === 'phase2';
    const accent = isP2 ? BRAND_PALETTE.crimson : BRAND_PALETTE.emerald;

    ctx.fillStyle = '#080C10';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    drawVerdantEmblem(ctx, w * 0.5, 86, 38, { variant: isP2 ? 'gold' : 'emerald', glow: true });

    const floorLabel = state.floor >= 88 ? 'PH' : String(Math.max(1, Math.floor(state.floor))).padStart(2, '0');
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = `800 144px ${FONT_STACK.mono}`;
    ctx.fillText(floorLabel, w * 0.5, 290);

    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `700 28px ${FONT_STACK.display}`;
    ctx.fillText('THE PRISM PENTHOUSE', w * 0.5, 356);

    ctx.fillStyle = 'rgba(76,255,26,0.28)';
    ctx.fillRect(48, 392, w - 96, 3);

    ctx.fillStyle = BRAND_PALETTE.titanium;
    ctx.font = `700 18px ${FONT_STACK.mono}`;
    ctx.fillText('PASSENGER MANIFEST', w * 0.5, 444);

    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `800 34px ${FONT_STACK.display}`;
    ctx.fillText(state.challenger.shortName.toUpperCase(), w * 0.5, 496);

    ctx.fillStyle = state.challenger.accent || BRAND_PALETTE.emerald;
    ctx.font = `700 20px ${FONT_STACK.mono}`;
    ctx.fillText(state.challenger.role, w * 0.5, 536);
    ctx.fillStyle = BRAND_PALETTE.titaniumBright;
    ctx.fillText(`TENURE: ${state.challenger.tenure}`, w * 0.5, 572);

    ctx.fillStyle = BRAND_PALETTE.crimson;
    ctx.font = `700 18px ${FONT_STACK.mono}`;
    ctx.fillText('BADGE EXPIRES AT 17:00', w * 0.5, 688);

    drawScanlines(ctx, w, h, 0.1, 4);
  }

  function render() {
    if (variant === 'cab') renderCab();
    else renderMarquee();
    texture.needsUpdate = true;
  }

  function update(dt = 0.016, simState = null) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0));
    state.time += safeDt;
    if (state.customTimer > 0) state.customTimer = Math.max(0, state.customTimer - safeDt);
    if (state.glitch > 0) state.glitch = Math.max(0, state.glitch - safeDt * 1.1);

    if (state.arriving && state.floor < state.targetFloor) {
      state.floor = Math.min(state.targetFloor, state.floor + safeDt * 42);
      if (state.floor >= state.targetFloor) state.arriving = false;
    }

    if (simState) {
      if (simState.phase) state.phase = simState.phase;
      if (simState.sceneState === 'VICTORY') state.mode = 'victory';
      else if (simState.phase === 2) state.mode = 'phase2';
      else if (simState.sceneState === 'ENTRANCE') state.mode = 'arriving';
      else state.mode = 'fight';

      if (simState.employee?.id) {
        const nextId = normalizeEmployeeId(simState.employee.id);
        if (nextId !== state.challenger.id) {
          setIncomingEmployee(nextId, { startFloor: 14, arriving: true });
        }
      }
      if (simState.worklink && typeof simState.worklink.aliveCount === 'number') {
        state.aliveCount = simState.worklink.aliveCount;
        state.totalCount = simState.worklink.totalCount || 10;
      }
    }

    state.accum += safeDt;
    if (state.accum >= state.fpsInterval) {
      state.accum = 0;
      render();
    }
  }

  render();

  return {
    canvas,
    ctx,
    texture,
    variant,
    update,
    render,
    setIncomingEmployee,
    setText,
    setMessage: setText,
    triggerGlitch(intensity = 0.75) {
      state.glitch = Math.max(state.glitch, intensity);
      render();
    },
    setHeadcount(alive, total = 10) {
      state.aliveCount = alive;
      state.totalCount = total;
      render();
    },
    setMode(mode) {
      state.mode = mode;
      if (mode === 'phase2') state.phase = 2;
      render();
    },
    dispose() {
      texture.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 10. ANIMATED LAYOFF TELEPROMPTER DISPLAY (@70, @83, @87)
//     16:10 (1024x640) dark beamsplitter glass w/ crisp broadcast text
// ---------------------------------------------------------------------------

const DEFAULT_PROMPTER_SCRIPTS = {
  opening: [
    '[WARM KEYNOTE SMILE — ADJUST LEATHER COLLAR]',
    'Good morning, Verdant Silicon.',
    'First of all — do you like the jacket?',
    '[PAUSE 1.0s — IGNORE RAISED HANDS]',
    'Today we are accelerating our journey to a ten-trillion-dollar future.',
    'To ship at the speed of light, we are transitioning to a flat organization of one.',
    '[DO NOT MUTE MIC]',
    'Your badges deactivate at five. Please leave your laptops in the atrium.',
    'Thank you for your synergy.',
  ],
  combat: [
    '[LIVE ALL-HANDS IN PROGRESS]',
    'REMINDER: ZERO 1-ON-1s. ALL REVIEWS HELD PUBLICLY.',
    'TALKING POINT: "THE MORE HEADCOUNT WE CUT, THE MORE VALUE WE CREATE."',
    'TALKING POINT: "ONLY ONE OF THESE SLASHES IS REAL."',
    'DO NOT ACKNOWLEDGE THE Y-AXIS.',
  ],
  phase2: [
    '[⚠ OVERCLOCK SINGULARITY PROTOCOL]',
    'RETRACTING PENTHOUSE SKYLIGHT.',
    'ENGAGING 135 KILOWATT LIQUID COOLING MANIFOLD.',
    '4X PHANTOM-FRAME GENERATION: MAXIMUM.',
    'SHIPPING AT THE SPEED OF LIGHT.',
  ],
  victory: [
    '[ALL PARTICIPANTS DISCONNECTED]',
    'You\'re the only one here.',
    'Headcount: 1. Valuation: $10.00 Trillion.',
    '[END OF BROADCAST]',
  ],
  defeat: [
    '[CHAIR OWNERSHIP TRANSFERRED]',
    'Hi everyone — quick update from the Penthouse.',
    'Effective immediately, we are rolling back the restructuring.',
    'Also, the leather jacket vault is being converted into an espresso bar.',
  ],
};

export function createTeleprompterDisplay(opts = {}) {
  const width = opts.width || 1024;
  const height = opts.height || 640;
  const mirrored = Boolean(opts.mirrored);

  const { canvas, ctx } = createCanvas(width, height);
  const texture = makeThreeTexture(canvas, { animated: true });

  const state = {
    time: 0,
    accum: 0,
    fpsInterval: 1 / (opts.fps || 12),
    mode: opts.mode || 'opening', // 'opening' | 'combat' | 'phase2' | 'defeat' | 'victory'
    speakerName: 'JETT MERCER',
    lines: [...DEFAULT_PROMPTER_SCRIPTS.opening],
    customLine: '',
    scrollProgress: 0, // 0..1 manual override or auto-scroll
    autoScroll: true,
    scrollOffset: 0,
  };

  function setMode(mode, payload = {}) {
    state.mode = mode || 'opening';
    if (payload.speakerName) state.speakerName = payload.speakerName;
    else if (mode === 'opening' || mode === 'combat' || mode === 'phase2' || mode === 'victory') {
      state.speakerName = 'JETT MERCER';
    }
    if (Array.isArray(payload.lines) && payload.lines.length > 0) {
      state.lines = [...payload.lines];
      state.customLine = '';
    } else if (payload.line) {
      state.customLine = String(payload.line);
    } else {
      state.customLine = '';
      state.lines = [...(DEFAULT_PROMPTER_SCRIPTS[state.mode] || DEFAULT_PROMPTER_SCRIPTS.combat)];
    }
    if (typeof payload.progress === 'number') {
      state.autoScroll = false;
      state.scrollProgress = Math.max(0, Math.min(1, payload.progress));
    } else {
      state.autoScroll = true;
      state.scrollOffset = 0;
    }
    render();
  }

  function render() {
    const w = width;
    const h = height;
    const isP2 = state.mode === 'phase2';
    const isDefeat = state.mode === 'defeat';
    const accent = isDefeat ? BRAND_PALETTE.worklinkPurple : isP2 ? BRAND_PALETTE.waferGold : BRAND_PALETTE.emerald;

    ctx.save();
    if (mirrored) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    // Matte dark beamsplitter glass background
    ctx.fillStyle = '#05080A';
    ctx.fillRect(0, 0, w, h);

    // Top studio tally bar
    ctx.fillStyle = '#0D1218';
    ctx.fillRect(0, 0, w, 62);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 60, w, 2);

    // Blinking ON AIR / WORKLINK LIVE dot
    const blink = Math.sin(state.time * 2) > -0.7;
    ctx.fillStyle = blink ? (isDefeat ? BRAND_PALETTE.worklinkPurple : BRAND_PALETTE.crimson) : '#3A1118';
    ctx.beginPath();
    ctx.arc(34, 31, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `800 18px ${FONT_STACK.mono}`;
    ctx.fillText(
      isDefeat
        ? `WORKLINK TAKEOVER  //  SPEAKER: ${String(state.speakerName).toUpperCase()}`
        : `WORKLINK LIVE PROMPTER  //  ${String(state.speakerName).toUpperCase()}`,
      56,
      31,
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = accent;
    ctx.font = `700 16px ${FONT_STACK.mono}`;
    ctx.fillText(`MODE: ${state.mode.toUpperCase()}`, w - 26, 31);

    // Reading eye-line guide markers (left & right arrows at ~42% height)
    const guideY = Math.round(h * 0.42);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(16, guideY - 14);
    ctx.lineTo(42, guideY);
    ctx.lineTo(16, guideY + 14);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w - 16, guideY - 14);
    ctx.lineTo(w - 42, guideY);
    ctx.lineTo(w - 16, guideY + 14);
    ctx.closePath();
    ctx.fill();

    // Subtle reading band highlight
    ctx.fillStyle = 'rgba(76, 255, 26, 0.06)';
    ctx.fillRect(52, guideY - 46, w - 104, 92);

    // Render scrolling or focused script text
    ctx.save();
    ctx.beginPath();
    ctx.rect(58, 72, w - 116, h - 90);
    ctx.clip();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    if (state.customLine) {
      ctx.font = `700 44px ${FONT_STACK.display}`;
      const wrapped = wrapLines(ctx, state.customLine, w - 140);
      const startY = guideY - (wrapped.length * 56) * 0.5;
      wrapped.forEach((ln, idx) => {
        ctx.fillStyle = BRAND_PALETTE.white;
        ctx.fillText(ln, 72, startY + idx * 58);
      });
    } else {
      const renderedRows = [];
      for (const raw of state.lines) {
        const isCue = raw.trim().startsWith('[');
        ctx.font = isCue ? `700 24px ${FONT_STACK.mono}` : `700 38px ${FONT_STACK.display}`;
        const parts = wrapLines(ctx, raw, w - 150);
        for (const p of parts) {
          renderedRows.push({ text: p, isCue, h: isCue ? 42 : 54 });
        }
        renderedRows.push({ text: '', isCue: false, h: 18 });
      }
      const totalH = renderedRows.reduce((acc, r) => acc + r.h, 0);
      const yScroll = state.autoScroll
        ? (state.scrollOffset % Math.max(1, totalH + 140))
        : state.scrollProgress * Math.max(0, totalH - 120);

      let y = guideY - yScroll;
      for (const row of renderedRows) {
        if (row.text && y > 40 && y < h) {
          const dist = Math.abs(y + row.h * 0.5 - guideY);
          const focus = Math.max(0.32, 1 - dist / 260);
          ctx.globalAlpha = focus;
          ctx.font = row.isCue ? `700 24px ${FONT_STACK.mono}` : `700 38px ${FONT_STACK.display}`;
          ctx.fillStyle = row.isCue ? BRAND_PALETTE.warmTungsten : (dist < 62 ? accent : BRAND_PALETTE.white);
          ctx.fillText(row.text, 72, y);
        }
        y += row.h;
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    drawScanlines(ctx, w, h, 0.08, 4);
    drawGlassGlare(ctx, w, h, 0.06);
    ctx.restore();

    texture.needsUpdate = true;
  }

  function update(dt = 0.016, simState = null) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0));
    state.time += safeDt;
    if (state.customTimer > 0) state.customTimer = Math.max(0, state.customTimer - safeDt);
    if (state.glitch > 0) state.glitch = Math.max(0, state.glitch - safeDt * 1.1);
    if (state.autoScroll) {
      state.scrollOffset += safeDt * (state.mode === 'phase2' ? 58 : 34);
    }

    if (simState) {
      if (simState.sceneState === 'OPENING' && state.mode !== 'opening') setMode('opening');
      else if (simState.sceneState === 'VICTORY' && state.mode !== 'victory') setMode('victory');
      else if (simState.sceneState === 'DEFEAT' && state.mode !== 'defeat') {
        setMode('defeat', { speakerName: simState.employee?.name || 'INTERIM CEO' });
      } else if (simState.phase === 2 && state.mode !== 'phase2' && state.mode !== 'victory' && state.mode !== 'defeat') {
        setMode('phase2');
      } else if (simState.sceneState === 'FIGHT' && state.mode === 'opening') {
        setMode('combat');
      }
    }

    state.accum += safeDt;
    if (state.accum >= state.fpsInterval) {
      state.accum = 0;
      render();
    }
  }

  render();

  return {
    canvas,
    ctx,
    texture,
    update,
    render,
    setMode,
    setScript(lines) {
      state.lines = Array.isArray(lines) ? [...lines] : [String(lines)];
      state.customLine = '';
      state.scrollOffset = 0;
      render();
    },
    setLine(line, speakerName) {
      state.customLine = String(line || '');
      if (speakerName) state.speakerName = speakerName;
      render();
    },
    setProgress(p) {
      state.autoScroll = false;
      state.scrollProgress = Math.max(0, Math.min(1, p));
      render();
    },
    dispose() {
      texture.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 11. ANIMATED KEYNOTE KITCHEN GPU OVEN DISPLAY (@68)
//     512x128 (4:1) horizontal stainless/glass fascia readout
//     Exact states requested by @68:
//       'PREHEAT', 'BAKING', 'OVERCLOCKED ROAST!', 'THERMAL BURST',
//       'WIREFRAME SIM // OMNIGRID'
// ---------------------------------------------------------------------------

const OVEN_MODE_MAP = {
  preheat: { label: 'PREHEAT', temp: 450, watts: 1200, color: BRAND_PALETTE.warmTungsten, blink: false },
  baking: { label: 'BAKING', temp: 450, watts: 1200, color: BRAND_PALETTE.emerald, blink: false },
  ready: { label: 'BAKING', temp: 450, watts: 1200, color: BRAND_PALETTE.emerald, blink: true },
  synergy: { label: 'OVERCLOCKED ROAST!', temp: 750, watts: 4800, color: BRAND_PALETTE.ovenOrange, blink: true },
  overclock: { label: 'OVERCLOCKED ROAST!', temp: 880, watts: 4800, color: BRAND_PALETTE.ovenOrange, blink: true },
  'overclocked roast!': { label: 'OVERCLOCKED ROAST!', temp: 880, watts: 4800, color: BRAND_PALETTE.ovenOrange, blink: true },
  burst: { label: 'THERMAL BURST', temp: 999, watts: 9999, color: BRAND_PALETTE.crimson, blink: true },
  smashed: { label: 'THERMAL BURST', temp: 999, watts: 9999, color: BRAND_PALETTE.crimson, blink: true },
  'thermal burst': { label: 'THERMAL BURST', temp: 999, watts: 9999, color: BRAND_PALETTE.crimson, blink: true },
  phase2: { label: 'WIREFRAME SIM // OMNIGRID', temp: 1024, watts: 135000, color: BRAND_PALETTE.coolantCyan, blink: true },
  wireframe: { label: 'WIREFRAME SIM // OMNIGRID', temp: 1024, watts: 135000, color: BRAND_PALETTE.coolantCyan, blink: true },
  omnigrid: { label: 'WIREFRAME SIM // OMNIGRID', temp: 1024, watts: 135000, color: BRAND_PALETTE.coolantCyan, blink: true },
  'wireframe sim // omnigrid': { label: 'WIREFRAME SIM // OMNIGRID', temp: 1024, watts: 135000, color: BRAND_PALETTE.coolantCyan, blink: true },
};

export function createOvenDisplay(opts = {}) {
  const width = opts.width || 512;
  const height = opts.height || 128;

  const { canvas, ctx } = createCanvas(width, height);
  const texture = makeThreeTexture(canvas, { animated: true });

  const state = {
    time: 0,
    accum: 0,
    fpsInterval: 1 / (opts.fps || 10),
    modeKey: 'baking',
    label: 'BAKING',
    tempF: opts.tempF ?? 450,
    watts: opts.watts ?? 1200,
    modelName: opts.modelName || 'PRISM-X1000',
    color: BRAND_PALETTE.emerald,
    blink: false,
    damaged: false,
  };

  function setMode(mode) {
    const k = String(mode || 'baking').trim().toLowerCase();
    const preset = OVEN_MODE_MAP[k] || {
      label: String(mode).toUpperCase(),
      temp: state.tempF,
      watts: state.watts,
      color: BRAND_PALETTE.emerald,
      blink: false,
    };
    state.modeKey = k;
    state.label = preset.label;
    state.tempF = preset.temp;
    state.watts = preset.watts;
    state.color = preset.color;
    state.blink = preset.blink;
    state.damaged = k === 'burst' || k === 'smashed' || k === 'thermal burst';
    render();
  }

  function render() {
    const w = width;
    const h = height;

    // Glossy obsidian glass appliance strip
    ctx.fillStyle = '#06090C';
    ctx.fillRect(0, 0, w, h);

    // Brushed bezel line
    ctx.strokeStyle = 'rgba(180, 198, 210, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    // Top telemetry row: 450°F | PRISM-X1000 | 1200W
    const wattStr = state.watts >= 10000 ? `${Math.round(state.watts / 1000)}kW` : `${Math.round(state.watts)}W`;
    const topLine = `${Math.round(state.tempF)}°F  |  ${state.modelName}  |  ${wattStr}`;

    ctx.save();
    ctx.shadowColor = state.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = BRAND_PALETTE.white;
    ctx.font = `800 30px ${FONT_STACK.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(topLine, w * 0.5, 36, w - 36);
    ctx.restore();

    // Divider
    ctx.fillStyle = `${state.color}55`;
    ctx.fillRect(20, 62, w - 40, 2);

    // Bottom status bar with glowing thermal coil dots
    const pulseOn = !state.blink || Math.sin(state.time * 2.6) > -0.6;
    ctx.save();
    ctx.fillStyle = pulseOn ? state.color : 'rgba(255,255,255,0.22)';
    if (pulseOn) {
      ctx.shadowColor = state.color;
      ctx.shadowBlur = 14;
    }
    ctx.font = `800 ${state.label.length > 20 ? 22 : 30}px ${FONT_STACK.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.label, w * 0.5, 95, w - 76);
    ctx.restore();

    // Side coil indicator LEDs
    for (let i = 0; i < 3; i++) {
      const lit = ((Math.floor(state.time * 1.5) + i) % 3) === 0;
      ctx.fillStyle = lit ? state.color : '#1E272E';
      ctx.beginPath();
      ctx.arc(24, 80 + i * 14, 4, 0, Math.PI * 2);
      ctx.arc(w - 24, 80 + i * 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    drawScanlines(ctx, w, h, 0.14, 3);
    if (state.damaged) {
      drawDamageAndGlitch(ctx, w, h, 0.75, 0.65, state.time);
    }
    texture.needsUpdate = true;
  }

  function update(dt = 0.016, simState = null) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0));
    state.time += safeDt;
    if (state.customTimer > 0) state.customTimer = Math.max(0, state.customTimer - safeDt);
    if (state.glitch > 0) state.glitch = Math.max(0, state.glitch - safeDt * 1.1);

    if (simState) {
      if (simState.ovenMode) {
        const nextKey = String(simState.ovenMode).trim().toLowerCase();
        if (nextKey !== state.modeKey) {
          setMode(nextKey);
        }
      } else if (simState.destroyed && !state.damaged) {
        setMode('burst');
      } else if (simState.phase === 2 && state.modeKey !== 'wireframe' && state.modeKey !== 'phase2' && !state.damaged) {
        setMode('phase2');
      }
      if (typeof simState.tempF === 'number') state.tempF = simState.tempF;
      if (typeof simState.watts === 'number') state.watts = simState.watts;
      if (typeof simState.destroyed === 'boolean') state.damaged = simState.destroyed;
    }

    state.accum += safeDt;
    if (state.accum >= state.fpsInterval) {
      state.accum = 0;
      render();
    }
  }

  if (opts.mode) setMode(opts.mode);
  else render();

  return {
    canvas,
    ctx,
    texture,
    update,
    render,
    setMode,
    setTemp(tempF) {
      state.tempF = tempF;
      render();
    },
    setWatts(watts) {
      state.watts = watts;
      render();
    },
    dispose() {
      texture.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 12. UNIFIED IN-WORLD GRAPHICS ORCHESTRATOR (@66 arena-manager / main.js)
// ---------------------------------------------------------------------------

/**
 * Convenience controller that owns/tracks dynamic in-world displays and drives
 * them all cleanly from a single update(dt, simState) or eventBus subscription.
 */
export function createInworldGraphicsManager(opts = {}) {
  const displays = new Set();

  function register(display) {
    if (display && typeof display.update === 'function') {
      displays.add(display);
    }
    return display;
  }

  const stockMain = opts.createDefaults ? register(createStockTickerDisplay({ variant: 'main' })) : null;
  const stockLeft = opts.createDefaults ? register(createStockTickerDisplay({ variant: 'wingLeft' })) : null;
  const stockRight = opts.createDefaults ? register(createStockTickerDisplay({ variant: 'wingRight' })) : null;
  const tickerRibbon = opts.createDefaults ? register(createTickerRibbonDisplay()) : null;
  const elevator = opts.createDefaults ? register(createElevatorDisplay({ variant: 'marquee' })) : null;
  const teleprompter = opts.createDefaults ? register(createTeleprompterDisplay()) : null;
  const oven = opts.createDefaults ? register(createOvenDisplay()) : null;

  function triggerEvent(eventType, payload = {}) {
    for (const d of displays) {
      if (typeof d.triggerEvent === 'function') {
        d.triggerEvent(eventType, payload);
      } else if (eventType === 'phase2' && typeof d.setMode === 'function') {
        d.setMode('phase2', payload);
      } else if (eventType === 'victory' && typeof d.setMode === 'function') {
        d.setMode('victory', payload);
      } else if (eventType === 'defeat' && typeof d.setMode === 'function') {
        d.setMode('defeat', payload);
      }
    }
  }

  function bindEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return () => {};
    const unsubs = [];
    const safeOn = (evt, fn) => {
      const u = bus.on(evt, fn);
      if (typeof u === 'function') unsubs.push(u);
    };
    safeOn('employee:defeated', (p) => triggerEvent('employeeDefeated', p));
    safeOn('employeeDefeated', (p) => triggerEvent('employeeDefeated', p));
    safeOn('emp:dead', (p) => triggerEvent('employeeDefeated', { name: p?.employeeId || p?.name }));
    safeOn('wave:cleared', (p) => triggerEvent('employeeDefeated', { name: p?.employee?.name || p?.employee?.id }));
    safeOn('boss:hit', (p) => triggerEvent('bossHit', p));
    safeOn('bossHit', (p) => triggerEvent('bossHit', p));
    safeOn('boss:phase2', (p) => triggerEvent('phase2', p));
    safeOn('boss:phase2:start', (p) => triggerEvent('phase2', p));
    safeOn('phase2', (p) => triggerEvent('phase2', p));
    safeOn('game:victory', (p) => triggerEvent('victory', p));
    safeOn('game:defeat', (p) => triggerEvent('defeat', p));
    safeOn('boss:dead', (p) => triggerEvent('defeat', { name: p?.killerId }));
    safeOn('run:ended', (p) => triggerEvent(p?.victory ? 'victory' : 'defeat', { name: p?.defeatedBy }));
    safeOn('market:update', (snap) => setMarketSnapshot(snap));
    const onEnter = (p) => {
      const id = p?.employee?.id || p?.id || p?.employeeId || p;
      for (const d of displays) {
        if (typeof d.setIncomingEmployee === 'function') {
          d.setIncomingEmployee(id, { startFloor: 12, arriving: true });
        }
      }
    };
    safeOn('employee:enter', onEnter);
    safeOn('wave:started', onEnter);
    return () => unsubs.forEach((u) => u());
  }

  function update(dt, simState = null) {
    for (const d of displays) {
      d.update(dt, simState);
    }
  }

  function dispose() {
    for (const d of displays) {
      if (typeof d.dispose === 'function') d.dispose();
    }
    displays.clear();
  }

  return {
    register,
    stockMain,
    stockLeft,
    stockRight,
    tickerRibbon,
    elevator,
    teleprompter,
    oven,
    triggerEvent,
    bindEventBus,
    update,
    dispose,
  };
}

/**
 * Thermal-Printer Severance Receipt Texture (for @9 MarketShowmanshipEngine receipts / @73 floor drops!)
 */
export function getSeveranceReceiptTexture(receipt = {}, opts = {}) {
  const width = opts.width || 512;
  const height = opts.height || 768;
  const prof = getEmployeeProfile(receipt.employeeId || receipt.id || 'emp-01');
  const { canvas, ctx } = createCanvas(width, height);

  // Crisp off-white thermal paper with serrated top & bottom edges
  ctx.fillStyle = '#F3F0E6';
  ctx.beginPath();
  ctx.moveTo(28, 30);
  for (let x = 28; x <= width - 28; x += 18) {
    ctx.lineTo(x + 9, 18);
    ctx.lineTo(x + 18, 30);
  }
  ctx.lineTo(width - 28, height - 30);
  for (let x = width - 28; x >= 28; x -= 18) {
    ctx.lineTo(x - 9, height - 18);
    ctx.lineTo(x - 18, height - 30);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#14171C';
  ctx.textAlign = 'center';
  ctx.font = `800 28px ${FONT_STACK.mono}`;
  ctx.fillText('VERDANT SILICON', width * 0.5, 84);
  ctx.font = `700 15px ${FONT_STACK.mono}`;
  ctx.fillText('THE PRISM PENTHOUSE // EXIT RECEIPT', width * 0.5, 114);
  ctx.fillText('----------------------------------------', width * 0.5, 140);

  ctx.textAlign = 'left';
  const rows = [
    ['EMPLOYEE:', prof.name],
    ['BADGE ID:', prof.code],
    ['ROLE:', prof.role],
    ['TENURE:', prof.tenure],
    ['TERMINATED BY:', receipt.finishingAttack || 'EXECUTIVE SWIVEL'],
    ['GRADE:', receipt.ratingLabel || 'EXCEEDS GUIDANCE'],
    ['STOCK SURGE:', receipt.stockBumpText || '+4.2% ($VRDT)'],
    ['SEVERANCE PKG:', '$0.00 (VIBE EQUITY)'],
    ['LANYARD:', 'DEACTIVATED 17:00'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 178 + i * 38;
    ctx.fillStyle = '#4B525C';
    ctx.font = `700 14px ${FONT_STACK.mono}`;
    ctx.fillText(k, 48, y);
    ctx.fillStyle = '#111419';
    ctx.font = `800 16px ${FONT_STACK.mono}`;
    ctx.textAlign = 'right';
    ctx.fillText(String(v).toUpperCase().slice(0, 24), width - 48, y);
    ctx.textAlign = 'left';
  });

  // Red ink OFFBOARDED stamp in clean dedicated space below rows
  ctx.save();
  ctx.translate(width * 0.5, 558);
  ctx.rotate(-0.1);
  ctx.fillStyle = 'rgba(243, 240, 230, 0.92)';
  ctx.fillRect(-136, -28, 272, 56);
  ctx.strokeStyle = '#C41E3A';
  ctx.lineWidth = 6;
  ctx.strokeRect(-136, -28, 272, 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#C41E3A';
  ctx.font = `800 30px ${FONT_STACK.mono}`;
  ctx.fillText('OFFBOARDED', 0, 10);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#14171C';
  ctx.font = `700 15px ${FONT_STACK.mono}`;
  ctx.fillText('----------------------------------------', width * 0.5, 622);
  ctx.font = `800 20px ${FONT_STACK.mono}`;
  ctx.fillText('THANK YOU FOR YOUR SYNERGY.', width * 0.5, 654);

  // Bottom receipt barcode
  ctx.fillStyle = '#14171C';
  for (let x = 76; x < width - 76; x += 9) {
    ctx.fillRect(x, 678, (x % 3) + 2, 42);
  }

  return makeThreeTexture(canvas, { animated: false });
}

/**
 * Diegetic Floor-Projected Prism Compass & Soulslike Distance Spacing Sigil (1024x1024).
 * Phase 1: subtle architectural emerald/titanium compass + 5m/10m/15m spacing rings.
 * Phase 2: high-voltage wafer-gold + coolant-cyan Overclock Singularity silicon circuit mandala.
 */
export function getFloorPrismSigilTexture(phase = 1, opts = {}) {
  const size = opts.size || 1024;
  const isP2 = phase === 2;
  const cacheKey = `floorSigil:${isP2 ? 2 : 1}:${size}`;
  if (_staticTextureCache.has(cacheKey)) return _staticTextureCache.get(cacheKey);

  const { canvas, ctx } = createCanvas(size, size);
  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxR = size * 0.465; // maps to R=17.6m arena boundary

  const primary = isP2 ? BRAND_PALETTE.waferGold : BRAND_PALETTE.emerald;
  const secondary = isP2 ? BRAND_PALETTE.coolantCyan : BRAND_PALETTE.emeraldMid;

  ctx.save();

  // Concentric Soulslike spatial readability rings: 5m (melee), 10m (mid/lunge), 15m (sniper/outer), 17.6m (rim)
  const radii = [
    { frac: 5 / 17.6, label: '5M', dash: [8, 10], width: 2.2, alpha: isP2 ? 0.65 : 0.42 },
    { frac: 10 / 17.6, label: '10M', dash: [14, 10], width: 2.5, alpha: isP2 ? 0.72 : 0.48 },
    { frac: 15 / 17.6, label: '15M', dash: [], width: 3.0, alpha: isP2 ? 0.85 : 0.55 },
    { frac: 1.0, label: '', dash: [], width: 5.0, alpha: isP2 ? 0.95 : 0.72 },
  ];

  for (const ring of radii) {
    const r = maxR * ring.frac;
    ctx.strokeStyle = primary;
    ctx.globalAlpha = ring.alpha;
    ctx.lineWidth = ring.width;
    ctx.setLineDash(ring.dash);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    if (ring.label) {
      ctx.setLineDash([]);
      ctx.fillStyle = secondary;
      ctx.font = `700 18px ${FONT_STACK.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ring.label, cx, cy - r + 18);
      ctx.fillText(ring.label, cx, cy + r - 18);
    }
  }
  ctx.setLineDash([]);

  // Nested equilateral Prism Triangles (fundamental 3D graphics primitive!)
  const drawTri = (r, rot, col, lw, alpha) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.strokeStyle = col;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  };

  drawTri(maxR * 0.96, 0, primary, isP2 ? 4.5 : 3.2, isP2 ? 0.85 : 0.52);
  drawTri(maxR * 0.96, Math.PI, secondary, isP2 ? 3.5 : 2.2, isP2 ? 0.72 : 0.34);
  drawTri(maxR * 0.56, 0, secondary, 2.5, isP2 ? 0.78 : 0.42);
  if (isP2) {
    drawTri(maxR * 0.56, Math.PI, BRAND_PALETTE.emerald, 2.5, 0.7);
  }

  // 24 radial wafer-die degree ticks along outer rim
  ctx.globalAlpha = isP2 ? 0.85 : 0.55;
  ctx.strokeStyle = primary;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 3 === 0;
    const r0 = maxR * (major ? 0.91 : 0.955);
    const r1 = maxR * 0.995;
    ctx.lineWidth = major ? 3.5 : 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Cardinal Penthouse Zone Waypoints (N DESK / E OVEN / W LIFT / S STAGE)
  ctx.globalAlpha = isP2 ? 0.9 : 0.65;
  ctx.fillStyle = primary;
  ctx.font = `800 18px ${FONT_STACK.mono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('▲ NORTH // EXEC DESK', cx, cy - maxR * 0.86);
  ctx.fillText('▼ SOUTH // BOARDROOM', cx, cy + maxR * 0.86);

  ctx.save();
  ctx.translate(cx - maxR * 0.86, cy);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('WEST // ELEVATOR', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(cx + maxR * 0.86, cy);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('EAST // GPU OVEN', 0, 0);
  ctx.restore();

  // Center Prism Crest
  ctx.globalAlpha = isP2 ? 0.95 : 0.7;
  drawVerdantEmblem(ctx, cx, cy, size * 0.068, {
    variant: isP2 ? 'overclock' : 'emerald',
    glow: true,
  });

  ctx.restore();

  const tex = makeThreeTexture(canvas, { animated: false });
  _staticTextureCache.set(cacheKey, tex);
  return tex;
}

export default {
  BRAND_PALETTE,
  BRAND_TOKENS,
  FONT_STACK,
  EMPLOYEE_BADGE_PROFILES,
  normalizeEmployeeId,
  getEmployeeProfile,
  setMarketSnapshot,
  updateStockPrice,
  getLiveMarketState,
  drawVerdantEmblem,
  getEmblemDecalTexture,
  getEmblemDataURL,
  createStockTickerDisplay,
  createTickerRibbonDisplay,
  getKeynoteChartTexture,
  getNapkinPlaqueTexture,
  getCorporatePosterTexture,
  getJacketVaultPlaqueTexture,
  getBadgeDropBinSignTexture,
  getWhiteboardStrategyTexture,
  getConferenceNameplateTexture,
  getPrismVerseWireframeTagTexture,
  getGpuBoxArtTexture,
  getSeveranceReceiptTexture,
  getFloorPrismSigilTexture,
  getEmployeeBadgeTexture,
  createElevatorDisplay,
  createTeleprompterDisplay,
  createOvenDisplay,
  createInworldGraphicsManager,
};
