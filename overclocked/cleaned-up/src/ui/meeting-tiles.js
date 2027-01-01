/**
 * WorkLink Animated Procedural Webcam Portraits & Participant Tiles
 * Owner: Session 76 (@meeting)
 *
 * 1:1 enterprise video-call dark-mode participant tiles with rich procedural
 * Canvas2D illustrated webcam portraits for all 13 employees (10 roster + 3 secrets)
 * plus Jett Mercer P1/P2 self-view, live reactions, raised-hand queue rings,
 * defeat disconnect-to-dark transitions, solo "You're the only one here." state,
 * cached avatar snapshots for chat/badges/menus, and a fast 2D composite hook
 * for the in-world 3D North Jumbotron LED wall.
 *
 * Pure Native ESM (.js) — zero external dependencies, zero network calls.
 */

// ---------------------------------------------------------------------------
// Palette Constants (1:1 dark-mode video-call chrome, synced w/ art-direction
// bible & visual-fidelity-spec)
// ---------------------------------------------------------------------------
export const WORKLINK_TILE_THEME = Object.freeze({
  bgChrome: '#1f1f1f',
  stageMatte: '#141414',
  tileSurface: '#262626',
  tileGutter: '#292828',
  tileDark: '#181818',
  avatarDark: '#383838',
  borderSubtle: 'rgba(255, 255, 255, 0.08)',
  speakerBorder: '#7f85f5',
  speakerGlow: 'rgba(127, 133, 245, 0.36)',
  handBorder: '#f2c811',
  handIcon: '#fdbb34',
  handPillBg: '#3f3f3f',
  fightingBorder: '#4cff1a',
  fightingGlow: 'rgba(76, 255, 26, 0.32)',
  learningBorder: '#c084fc',
  takeoverBorder: '#f59e0b',
  namePillBg: 'rgba(30, 30, 30, 0.80)',
  textPrimary: '#ffffff',
  textSecondary: '#d6d6d6',
  textMuted: '#767676',
  leaveCrimson: '#c4314b',
  verdantEmerald: '#4cff1a',
  verdantCyan: '#00f0a8',
});

// ---------------------------------------------------------------------------
// Canonical 13 Employees + Jett Self-View (100% synced w/ employee-appearance-bible)
// ---------------------------------------------------------------------------
export const EMPLOYEE_PORTRAIT_IDS = Object.freeze([
  'emp-01-devon',
  'emp-02-chloe',
  'emp-03-marcus',
  'emp-04-priya',
  'emp-05-toby',
  'emp-06-elena',
  'emp-07-darius',
  'emp-08-sora',
  'emp-09-gideon',
  'emp-10-maren',
  'emp-11-auditor',
  'emp-12-hank',
  'emp-13-kyle',
]);

export const MAIN_ROSTER_IDS = Object.freeze(EMPLOYEE_PORTRAIT_IDS.slice(0, 10));
export const SECRET_ROSTER_IDS = Object.freeze(EMPLOYEE_PORTRAIT_IDS.slice(10));

export const EMPLOYEE_PORTRAITS = Object.freeze({
  'emp-01-devon': {
    id: 'emp-01-devon',
    order: 1,
    name: 'Devon',
    fullName: 'Devon Park',
    role: 'Summer Intern',
    tenure: '2 wks',
    initials: 'DP',
    isSecret: false,
    accentColor: '#00c46a',
    skin: '#d8a684',
    skinShadow: '#b47d5b',
    blush: 'rgba(218, 118, 96, 0.24)',
    hair: '#3b2a20',
    hairStyle: 'messy_cap',
    capColor: '#00c46a',
    capTrim: '#141a1e',
    eyeColor: '#483426',
    glasses: 'none',
    outfitStyle: 'hoodie',
    outfitPrimary: '#23282e',
    outfitSecondary: '#00c46a',
    lanyardColor: '#d4f536',
    propKind: 'cold_brew',
    bgTheme: 'intern_nook',
    seed: 101,
  },
  'emp-02-chloe': {
    id: 'emp-02-chloe',
    order: 2,
    name: 'Chloe',
    fullName: 'Chloe Bennett',
    role: 'UX Designer',
    tenure: '4 mos',
    initials: 'CB',
    isSecret: false,
    accentColor: '#67e8f9',
    skin: '#e8bfa0',
    skinShadow: '#c29273',
    blush: 'rgba(228, 134, 120, 0.24)',
    hair: '#4a2820',
    hairStyle: 'high_bun_stylus',
    eyeColor: '#56786b',
    glasses: 'round_tortoise',
    glassesColor: '#6b4423',
    outfitStyle: 'mockneck',
    outfitPrimary: '#d9ddd4',
    outfitSecondary: '#8da399',
    lanyardColor: '#00c46a',
    propKind: 'matcha',
    bgTheme: 'ux_studio',
    seed: 202,
  },
  'emp-03-marcus': {
    id: 'emp-03-marcus',
    order: 3,
    name: 'Marcus',
    fullName: 'Marcus Vance',
    role: 'Growth Hacker',
    tenure: '11 mos',
    initials: 'MV',
    isSecret: false,
    accentColor: '#fbbf24',
    skin: '#c48a62',
    skinShadow: '#9b6440',
    blush: 'rgba(204, 108, 78, 0.20)',
    hair: '#3a281d',
    hairStyle: 'undercut',
    eyeColor: '#3e2b1d',
    glasses: 'none',
    earbuds: true,
    ringLightEyes: true,
    outfitStyle: 'fleece_vest',
    outfitPrimary: '#1b263b',
    outfitSecondary: '#e5edf5',
    lanyardColor: '#f59e0b',
    propKind: 'shaker',
    bgTheme: 'growth_whiteboard',
    seed: 303,
  },
  'emp-04-priya': {
    id: 'emp-04-priya',
    order: 4,
    name: 'Priya',
    fullName: 'Priya Nair',
    role: 'DevOps Engineer',
    tenure: '2 yrs',
    initials: 'PN',
    isSecret: false,
    accentColor: '#2dd4bf',
    skin: '#8d5b3e',
    skinShadow: '#663c24',
    blush: 'rgba(170, 82, 62, 0.20)',
    hair: '#15161a',
    hairStyle: 'ponytail_bun',
    eyeColor: '#261a14',
    glasses: 'none',
    neckHeadset: true,
    outfitStyle: 'sre_hoodie',
    outfitPrimary: '#282c34',
    outfitSecondary: '#2dd4bf',
    lanyardColor: '#00c46a',
    propKind: 'thermos_teal',
    bgTheme: 'noc_racks',
    seed: 404,
  },
  'emp-05-toby': {
    id: 'emp-05-toby',
    order: 5,
    name: 'Toby',
    fullName: 'Toby Brooks',
    role: 'Product Manager',
    tenure: '3.5 yrs',
    initials: 'TB',
    isSecret: false,
    accentColor: '#60a5fa',
    skin: '#e5b898',
    skinShadow: '#be8e6e',
    blush: 'rgba(218, 126, 108, 0.22)',
    hair: '#6a4c36',
    hairStyle: 'side_part',
    eyeColor: '#4b6880',
    glasses: 'none',
    earpiece: true,
    outfitStyle: 'sweater_collar',
    outfitPrimary: '#2b3a4d',
    outfitSecondary: '#edf1f5',
    lanyardColor: '#00c46a',
    propKind: 'tumbler',
    bgTheme: 'kanban_glass',
    seed: 505,
  },
  'emp-06-elena': {
    id: 'emp-06-elena',
    order: 6,
    name: 'Elena',
    fullName: 'Elena Novak',
    role: 'Sr. Graphics Eng',
    tenure: '5 yrs',
    initials: 'EN',
    isSecret: false,
    accentColor: '#22d3ee',
    skin: '#dfb295',
    skinShadow: '#b7886c',
    blush: 'rgba(216, 122, 114, 0.22)',
    hair: '#241b19',
    hairStyle: 'half_up',
    eyeColor: '#3d332c',
    glasses: 'ar_wireframe',
    glassesColor: '#22d3ee',
    outfitStyle: 'bomber',
    outfitPrimary: '#191d24',
    outfitSecondary: '#d946ef',
    lanyardColor: '#22d3ee',
    propKind: 'espresso_chrome',
    bgTheme: 'render_lab',
    seed: 606,
  },
  'emp-07-darius': {
    id: 'emp-07-darius',
    order: 7,
    name: 'Darius',
    fullName: 'Darius Grant',
    role: 'Staff Security',
    tenure: '7 yrs',
    initials: 'DG',
    isSecret: false,
    accentColor: '#38bdf8',
    skin: '#6b442a',
    skinShadow: '#492b17',
    blush: 'rgba(130, 62, 42, 0.18)',
    hair: '#111216',
    hairStyle: 'slick_back',
    eyeColor: '#221812',
    glasses: 'rimless_cyan',
    glassesColor: '#7dd3fc',
    outfitStyle: 'tactical_zip',
    outfitPrimary: '#16191f',
    outfitSecondary: '#38bdf8',
    lanyardColor: '#38bdf8',
    propKind: 'canteen_cyan',
    bgTheme: 'soc_terminals',
    seed: 707,
  },
  'emp-08-sora': {
    id: 'emp-08-sora',
    order: 8,
    name: 'Sora',
    fullName: 'Sora Takahashi',
    role: 'Principal ML',
    tenure: '9 yrs',
    initials: 'ST',
    isSecret: false,
    accentColor: '#c084fc',
    skin: '#e8c7b0',
    skinShadow: '#c19c83',
    blush: 'rgba(218, 134, 130, 0.20)',
    hair: '#1c1e28',
    hairStreak: '#aeb6c8',
    hairStyle: 'sleek_bob',
    eyeColor: '#312b3a',
    glasses: 'ar_violet',
    glassesColor: '#c084fc',
    outfitStyle: 'asymmetric_coat',
    outfitPrimary: '#1e1d29',
    outfitSecondary: '#a855f7',
    lanyardColor: '#c084fc',
    propKind: 'vial_holo',
    bgTheme: 'ml_compute',
    seed: 808,
  },
  'emp-09-gideon': {
    id: 'emp-09-gideon',
    order: 9,
    name: 'Gideon',
    fullName: 'Gideon Shaw',
    role: 'Distinguished Arch',
    tenure: '12 yrs',
    initials: 'GS',
    isSecret: false,
    accentColor: '#e6b84c',
    skin: '#c99778',
    skinShadow: '#9e6f52',
    blush: 'rgba(196, 112, 86, 0.18)',
    hair: '#8f959e',
    hairStyle: 'architect_beard',
    beard: true,
    eyeColor: '#48525c',
    glasses: 'wire_drafting',
    glassesColor: '#d0d6dc',
    outfitStyle: 'cardigan_pin',
    outfitPrimary: '#2c3038',
    outfitSecondary: '#4e5968',
    lanyardColor: '#c8cdd6',
    propKind: 'thermos_steel',
    bgTheme: 'wafer_study',
    seed: 909,
  },
  'emp-10-maren': {
    id: 'emp-10-maren',
    order: 10,
    name: 'Maren',
    fullName: 'Maren Lindqvist',
    role: 'Co-Founder #001',
    tenure: '16 yrs',
    initials: 'ML',
    isSecret: false,
    accentColor: '#4cff1a',
    skin: '#ddb094',
    skinShadow: '#b4876b',
    blush: 'rgba(208, 124, 108, 0.20)',
    hair: '#3b3d44',
    hairStreak: '#cfd5de',
    hairStyle: 'sharp_bun',
    eyeColor: '#3a4b44',
    glasses: 'rimless_titanium',
    glassesColor: '#d6dce4',
    outfitStyle: 'founder_coat',
    outfitPrimary: '#14171c',
    outfitSecondary: '#9ba4b2',
    lanyardColor: '#28d800',
    propKind: 'thermos_brass',
    bgTheme: 'founder_corner',
    seed: 1010,
  },
  'emp-11-auditor': {
    id: 'emp-11-auditor',
    order: 11,
    name: 'Quinn',
    fullName: 'Quinn Hale',
    role: 'Compliance Auditor',
    tenure: 'External Audit',
    initials: 'QH',
    isSecret: true,
    accentColor: '#ef4444',
    skin: '#e4baa0',
    skinShadow: '#bc9075',
    blush: 'rgba(204, 120, 110, 0.16)',
    hair: '#565a63',
    hairStyle: 'chignon',
    eyeColor: '#484d56',
    glasses: 'gold_audit',
    glassesColor: '#e5be63',
    outfitStyle: 'audit_blazer',
    outfitPrimary: '#202228',
    outfitSecondary: '#c81e3a',
    lanyardColor: '#c81e3a',
    propKind: 'clipboard',
    bgTheme: 'audit_room',
    seed: 1111,
  },
  'emp-12-hank': {
    id: 'emp-12-hank',
    order: 12,
    name: 'Hank',
    fullName: 'Hank Kowalski',
    role: 'Building Ops',
    tenure: '18 yrs',
    initials: 'HK',
    isSecret: true,
    accentColor: '#d8f020',
    skin: '#cf9b7c',
    skinShadow: '#a47052',
    blush: 'rgba(198, 114, 92, 0.22)',
    hair: '#6d655e',
    hairStyle: 'facilities_cap',
    capColor: '#354354',
    stubble: true,
    eyeColor: '#4d574c',
    glasses: 'goggles_on_brim',
    outfitStyle: 'hivis_vest',
    outfitPrimary: '#d8f020',
    outfitSecondary: '#1f2c3d',
    lanyardColor: '#cbd5e1',
    propKind: 'thermos_dented',
    bgTheme: 'basement_breaker',
    seed: 1212,
  },
  'emp-13-kyle': {
    id: 'emp-13-kyle',
    order: 13,
    name: 'Kyle',
    fullName: 'Kyle Briggs',
    role: 'QA Night Shift',
    tenure: 'Contractor',
    initials: 'KB',
    isSecret: true,
    accentColor: '#00f0a8',
    skin: '#e2b99b',
    skinShadow: '#b98d6e',
    blush: 'rgba(210, 120, 100, 0.18)',
    hair: '#222428',
    hairStyle: 'gpu_box_helmet',
    eyeColor: '#00f0a8',
    glasses: 'none',
    outfitStyle: 'qa_tee',
    outfitPrimary: '#2c3036',
    outfitSecondary: '#00f0a8',
    lanyardColor: '#d8f020',
    propKind: 'energy_can',
    bgTheme: 'qa_bench',
    seed: 1313,
  },
  jett: {
    id: 'jett',
    order: 0,
    name: 'Jett Mercer',
    fullName: 'Jett Mercer (You)',
    role: 'Founder & CEO',
    tenure: 'Organizer',
    initials: 'JM',
    isSecret: false,
    isSelf: true,
    accentColor: '#4cff1a',
    skin: '#d9a88a',
    skinShadow: '#af7d5f',
    blush: 'rgba(202, 112, 92, 0.18)',
    hair: '#dce0e6',
    hairStyle: 'swept_silver',
    eyeColor: '#3a342e',
    glasses: 'rimless_titanium',
    glassesColor: '#d0d8e0',
    outfitStyle: 'leather_biker',
    outfitPrimary: '#111317',
    outfitSecondary: '#2d333d',
    lanyardColor: null,
    propKind: 'none',
    bgTheme: 'penthouse_exec',
    seed: 777,
  },
});

// ---------------------------------------------------------------------------
// Flexible Employee ID Normalization (handles emp-01-devon, emp_01, devon, 1, etc.)
// ---------------------------------------------------------------------------
const ID_ALIAS_MAP = new Map();
(() => {
  const register = (alias, canonical) => ID_ALIAS_MAP.set(String(alias).toLowerCase().trim(), canonical);
  for (const [canonical, meta] of Object.entries(EMPLOYEE_PORTRAITS)) {
    register(canonical, canonical);
    register(canonical.replace(/-/g, '_'), canonical);
    register(meta.name, canonical);
    register(meta.fullName, canonical);
    if (meta.order > 0) {
      const pad = String(meta.order).padStart(2, '0');
      register(String(meta.order), canonical);
      register(`emp-${pad}`, canonical);
      register(`emp_${pad}`, canonical);
      register(`emp${pad}`, canonical);
      register(`emp_${pad}_${meta.name.toLowerCase()}`, canonical);
      register(`emp-${pad}-${meta.name.toLowerCase()}`, canonical);
    }
  }
  register('quinn', 'emp-11-auditor');
  register('quinn hale', 'emp-11-auditor');
  register('emp-11-quinn', 'emp-11-auditor');
  register('emp_11_quinn', 'emp-11-auditor');
  register('auditor', 'emp-11-auditor');
  register('compliance', 'emp-11-auditor');
  register('vera', 'emp-11-auditor');
  register('hank', 'emp-12-hank');
  register('building_ops', 'emp-12-hank');
  register('kyle', 'emp-13-kyle');
  register('boxhead', 'emp-13-kyle');
  register('qa', 'emp-13-kyle');
  register('boss', 'jett');
  register('mercer', 'jett');
  register('jett-mercer', 'jett');
  register('jett_mercer', 'jett');
  register('ceo', 'jett');
  register('self', 'jett');
})();

export function normalizeEmployeeId(rawId) {
  if (rawId == null) return null;
  if (typeof rawId === 'object') {
    return normalizeEmployeeId(rawId.id ?? rawId.employeeId ?? rawId.order ?? rawId.name);
  }
  const key = String(rawId).toLowerCase().trim();
  if (ID_ALIAS_MAP.has(key)) return ID_ALIAS_MAP.get(key);
  const numMatch = key.match(/(\d{1,2})/);
  if (numMatch) {
    const n = Number(numMatch[1]);
    if (n >= 1 && n <= 13) return EMPLOYEE_PORTRAIT_IDS[n - 1];
  }
  for (const [alias, canonical] of ID_ALIAS_MAP.entries()) {
    if (alias.length >= 4 && key.includes(alias)) return canonical;
  }
  return null;
}

export function getEmployeePortraitMeta(rawId) {
  const id = normalizeEmployeeId(rawId);
  if (!id || !EMPLOYEE_PORTRAITS[id]) return null;
  const p = EMPLOYEE_PORTRAITS[id];
  return {
    id: p.id,
    order: p.order,
    name: p.name,
    fullName: p.fullName,
    role: p.role,
    tenure: p.tenure,
    initials: p.initials,
    accentColor: p.accentColor,
    isSecret: Boolean(p.isSecret),
  };
}

// ---------------------------------------------------------------------------
// Deterministic Hash & Drawing Primitives
// ---------------------------------------------------------------------------
function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function createCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// ---------------------------------------------------------------------------
// Pre-baked Rich Office Backgrounds (cached once per character -> super fast!)
// ---------------------------------------------------------------------------
const BG_W = 240;
const BG_H = 135;
const bgCache = new Map();

function getCachedBackground(profile, isTakeover = false) {
  const key = isTakeover ? 'penthouse_takeover' : profile.bgTheme;
  if (bgCache.has(key)) return bgCache.get(key);
  const canvas = createCanvas(BG_W, BG_H);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  paintOfficeBackground(ctx, BG_W, BG_H, key, profile.seed || 42);
  bgCache.set(key, canvas);
  return canvas;
}

function drawBokeh(ctx, seed, count, w, h, palette) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const bx = hash01(seed + i * 7.3) * w;
    const by = hash01(seed + i * 13.7) * h * 0.78;
    const r = 6 + hash01(seed + i * 21.1) * 18;
    const col = palette[i % palette.length];
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function paintOfficeBackground(ctx, w, h, theme, seed) {
  ctx.save();
  if (theme === 'intern_nook') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#302b28');
    g.addColorStop(1, '#1d1f24');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Warm dorm/desk lamp glow top-left
    const lamp = ctx.createRadialGradient(34, 24, 2, 34, 24, 92);
    lamp.addColorStop(0, 'rgba(255, 206, 138, 0.45)');
    lamp.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, w, h);
    // Crooked corporate "SYNERGY" poster on right wall
    ctx.save();
    ctx.translate(182, 46);
    ctx.rotate(0.08);
    ctx.fillStyle = '#e7ece8';
    ctx.fillRect(-26, -32, 52, 64);
    ctx.fillStyle = '#182420';
    ctx.fillRect(-22, -26, 44, 34);
    ctx.strokeStyle = '#00c46a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.lineTo(-4, -8);
    ctx.lineTo(14, -20);
    ctx.stroke();
    ctx.fillStyle = '#2d3748';
    ctx.font = 'bold 6px sans-serif';
    ctx.fillText('SYNERGY', -18, 22);
    ctx.restore();
    // Shelf with welcome tote on left
    ctx.fillStyle = '#473c35';
    ctx.fillRect(10, 74, 62, 5);
    ctx.fillStyle = '#00a85a';
    ctx.fillRect(18, 52, 22, 22);
    drawBokeh(ctx, seed, 6, w, h, ['rgba(255,214,150,0.16)', 'rgba(0,196,106,0.12)']);
  } else if (theme === 'ux_studio') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3b3936');
    g.addColorStop(1, '#26282b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Pastel Pantone swatches on left wall
    const swatches = ['#f4a261', '#e9c46a', '#2a9d8f', '#8ecae6', '#f28482', '#b8c0ff'];
    for (let i = 0; i < swatches.length; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      ctx.fillStyle = '#f2f0eb';
      ctx.fillRect(14 + col * 19, 18 + row * 24, 15, 20);
      ctx.fillStyle = swatches[i];
      ctx.fillRect(15.5 + col * 19, 19.5 + row * 24, 12, 13);
    }
    // Birch shelf + ceramic vase right
    ctx.fillStyle = '#a98968';
    ctx.fillRect(166, 68, 66, 4);
    ctx.fillStyle = '#dcd7ce';
    ctx.beginPath();
    ctx.ellipse(202, 56, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pendant glow
    const warm = ctx.createRadialGradient(188, 14, 2, 188, 14, 72);
    warm.addColorStop(0, 'rgba(255, 222, 173, 0.38)');
    warm.addColorStop(1, 'rgba(255, 222, 173, 0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, w, h);
    drawBokeh(ctx, seed, 7, w, h, ['rgba(255,220,175,0.14)', 'rgba(103,232,249,0.10)']);
  } else if (theme === 'growth_whiteboard') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#232934');
    g.addColorStop(1, '#181c24');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Standing whiteboard frame background (actual board drawn dynamically so it can tip on P2!)
    ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.fillRect(0, 0, w, 4);
    // Cool LED wall strip on left
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.fillRect(8, 12, 3, 108);
    drawBokeh(ctx, seed, 7, w, h, ['rgba(251,191,36,0.14)', 'rgba(56,189,248,0.14)']);
  } else if (theme === 'noc_racks') {
    ctx.fillStyle = '#12161c';
    ctx.fillRect(0, 0, w, h);
    // Server rack cabinets on left
    ctx.fillStyle = '#1a2029';
    ctx.fillRect(10, 12, 54, 118);
    ctx.strokeStyle = '#2d3748';
    ctx.lineWidth = 1;
    for (let y = 18; y < 122; y += 12) {
      ctx.fillStyle = '#141920';
      ctx.fillRect(14, y, 46, 9);
      ctx.strokeRect(14, y, 46, 9);
    }
    // Uptime monitor glow on right
    ctx.fillStyle = '#0e171f';
    ctx.fillRect(160, 22, 68, 46);
    ctx.strokeStyle = '#263645';
    ctx.strokeRect(160, 22, 68, 46);
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(164, 52);
    ctx.lineTo(176, 48);
    ctx.lineTo(188, 50);
    ctx.lineTo(198, 34);
    ctx.lineTo(212, 42);
    ctx.lineTo(224, 30);
    ctx.stroke();
    drawBokeh(ctx, seed, 8, w, h, ['rgba(45,212,191,0.16)', 'rgba(76,255,26,0.10)']);
  } else if (theme === 'kanban_glass') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#2c343d');
    g.addColorStop(1, '#1d2229');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Frosted glass office mullion
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(14, 10, 96, 102);
    ctx.strokeStyle = '#47525e';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 10, 96, 102);
    // Colorful sticky notes (Kanban Q4 Roadmap)
    const notes = ['#fde047', '#60a5fa', '#fb7185', '#4ade80', '#fde047', '#fb923c'];
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = notes[i % notes.length];
      ctx.fillRect(22 + (i % 3) * 28, 22 + Math.floor(i / 3) * 22, 20, 14);
    }
    // Fiddle-leaf plant silhouette on right
    ctx.fillStyle = '#1f3a2e';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(208 + (i % 2) * 12, 44 + i * 16, 14, 7, (i % 2 ? 0.4 : -0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    drawBokeh(ctx, seed, 5, w, h, ['rgba(255,240,210,0.12)', 'rgba(96,165,250,0.10)']);
  } else if (theme === 'render_lab') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#141522');
    g.addColorStop(1, '#1e1628');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Wireframe monitor left
    ctx.fillStyle = '#0d111a';
    ctx.fillRect(12, 26, 62, 42);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(43, 32);
    ctx.lineTo(24, 60);
    ctx.lineTo(62, 60);
    ctx.closePath();
    ctx.moveTo(43, 32);
    ctx.lineTo(43, 60);
    ctx.stroke();
    // Normal-map rainbow sphere monitor right
    ctx.fillStyle = '#11101d';
    ctx.fillRect(168, 24, 58, 42);
    const ng = ctx.createRadialGradient(192, 40, 2, 197, 45, 16);
    ng.addColorStop(0, '#67e8f9');
    ng.addColorStop(0.55, '#a855f7');
    ng.addColorStop(1, '#ec4899');
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.arc(197, 45, 14, 0, Math.PI * 2);
    ctx.fill();
    drawBokeh(ctx, seed, 8, w, h, ['rgba(34,211,238,0.18)', 'rgba(217,70,239,0.18)']);
  } else if (theme === 'soc_terminals') {
    ctx.fillStyle = '#0f1318';
    ctx.fillRect(0, 0, w, h);
    // Acoustic diamond foam tiles
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 24) {
      for (let y = 0; y < h; y += 24) {
        ctx.strokeRect(x + 2, y + 2, 20, 20);
      }
    }
    // Dual dark terminal screens
    ctx.fillStyle = '#091015';
    ctx.fillRect(14, 24, 58, 42);
    ctx.fillRect(168, 22, 60, 44);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(18, 30 + i * 5.5, 22 + ((i * 13) % 28), 2);
      ctx.fillRect(172, 28 + i * 5.5, 18 + ((i * 17) % 34), 2);
    }
    drawBokeh(ctx, seed, 6, w, h, ['rgba(56,189,248,0.16)', 'rgba(16,185,129,0.12)']);
  } else if (theme === 'ml_compute') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#191426');
    g.addColorStop(1, '#111622');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Loss curve glass display
    ctx.fillStyle = 'rgba(168, 85, 247, 0.10)';
    ctx.fillRect(16, 18, 72, 48);
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, 24);
    ctx.quadraticCurveTo(36, 56, 84, 58);
    ctx.stroke();
    // Telemetry matrix dots right
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = (r + c) % 3 === 0 ? 'rgba(34,211,238,0.45)' : 'rgba(192,132,252,0.28)';
        ctx.fillRect(170 + c * 9, 24 + r * 9, 5, 5);
      }
    }
    drawBokeh(ctx, seed, 9, w, h, ['rgba(192,132,252,0.18)', 'rgba(34,211,238,0.14)']);
  } else if (theme === 'wafer_study') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#2d231c');
    g.addColorStop(1, '#1b1715');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Walnut wood vertical slat hints
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = 0; x < w; x += 18) ctx.fillRect(x, 0, 2, h);
    // Framed 300mm golden silicon wafer on left wall
    ctx.fillStyle = '#18191e';
    ctx.fillRect(14, 16, 54, 54);
    ctx.strokeStyle = '#a8894c';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 16, 54, 54);
    const wg = ctx.createLinearGradient(22, 24, 60, 62);
    wg.addColorStop(0, '#f3d478');
    wg.addColorStop(0.5, '#c99738');
    wg.addColorStop(1, '#58c980');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(41, 43, 18, 0, Math.PI * 2);
    ctx.fill();
    // Vintage green oscilloscope right
    ctx.fillStyle = '#1e2422';
    ctx.fillRect(172, 46, 54, 34);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = 0; x <= 44; x += 4) {
      const sy = 63 + Math.sin(x * 0.45) * 7;
      if (x === 0) ctx.moveTo(177 + x, sy);
      else ctx.lineTo(177 + x, sy);
    }
    ctx.stroke();
    drawBokeh(ctx, seed, 6, w, h, ['rgba(255,196,120,0.18)', 'rgba(230,184,76,0.14)']);
  } else if (theme === 'founder_corner') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1e2936');
    g.addColorStop(0.6, '#2e3a48');
    g.addColorStop(1, '#1a2026');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Dusk horizon + Silicon Valley hills through tall glass
    ctx.fillStyle = 'rgba(255, 178, 108, 0.22)';
    ctx.fillRect(0, 56, w, 26);
    ctx.fillStyle = '#18212b';
    ctx.beginPath();
    ctx.moveTo(0, 88);
    ctx.quadraticCurveTo(60, 64, 130, 78);
    ctx.quadraticCurveTo(190, 60, w, 82);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    // Sleek window mullions
    ctx.fillStyle = '#101419';
    ctx.fillRect(68, 0, 5, h);
    ctx.fillRect(172, 0, 5, h);
    // Framed REV 0.1 wafer plaque
    ctx.fillStyle = '#12181d';
    ctx.fillRect(184, 22, 44, 32);
    ctx.strokeStyle = '#4cff1a';
    ctx.lineWidth = 1;
    ctx.strokeRect(184, 22, 44, 32);
    drawBokeh(ctx, seed, 6, w, h, ['rgba(255,190,120,0.16)', 'rgba(76,255,26,0.10)']);
  } else if (theme === 'audit_room') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2d3138');
    g.addColorStop(1, '#1f2228');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Sterile fluorescent ceiling bar
    ctx.fillStyle = 'rgba(235, 245, 255, 0.42)';
    ctx.fillRect(62, 4, 116, 4);
    // Red-tabbed compliance binders shelf on left
    ctx.fillStyle = '#1a1c21';
    ctx.fillRect(10, 26, 62, 74);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2b2e36' : '#24272f';
      ctx.fillRect(14 + i * 9, 32, 7, 30);
      ctx.fillStyle = '#c81e3a';
      ctx.fillRect(14 + i * 9, 38, 7, 4);
      ctx.fillStyle = '#2b2e36';
      ctx.fillRect(14 + i * 9, 68, 7, 28);
      ctx.fillStyle = '#e5be63';
      ctx.fillRect(14 + i * 9, 74, 7, 3);
    }
    // Geometric compliance seal on right wall
    ctx.strokeStyle = 'rgba(200, 30, 58, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(198, 46, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(220, 224, 232, 0.5)';
    ctx.font = 'bold 6px sans-serif';
    ctx.fillText('SEC 404', 184, 48);
  } else if (theme === 'basement_breaker') {
    // Concrete basement mechanical room
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#25292c');
    g.addColorStop(1, '#171a1d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Copper conduits overhead
    ctx.fillStyle = '#8b573c';
    ctx.fillRect(0, 14, w, 4);
    ctx.fillStyle = '#5c6670';
    ctx.fillRect(0, 22, w, 3);
    // Industrial 480V Breaker Panel B-4 on right
    ctx.fillStyle = '#363d45';
    ctx.fillRect(172, 30, 54, 76);
    ctx.strokeStyle = '#535e6b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(172, 30, 54, 76);
    // Caution stripe header
    ctx.fillStyle = '#d8f020';
    ctx.fillRect(176, 35, 46, 9);
    ctx.fillStyle = '#181a1d';
    ctx.font = 'bold 6px monospace';
    ctx.fillText('480V B-4', 182, 42);
    // Breaker switches
    for (let r = 0; r < 5; r++) {
      ctx.fillStyle = '#1b1f24';
      ctx.fillRect(180, 50 + r * 10, 14, 6);
      ctx.fillRect(202, 50 + r * 10, 14, 6);
    }
    // Concrete block lines left
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let y = 32; y < h; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(160, y);
      ctx.stroke();
    }
  } else if (theme === 'qa_bench') {
    ctx.fillStyle = '#0c1014';
    ctx.fillRect(0, 0, w, h);
    // Open-air GPU test benches left & right
    ctx.fillStyle = '#151c22';
    ctx.fillRect(10, 48, 60, 44);
    ctx.fillRect(172, 44, 58, 48);
    // Glowing green test rig LEDs
    ctx.fillStyle = 'rgba(0, 240, 168, 0.22)';
    ctx.fillRect(14, 52, 52, 8);
    ctx.fillStyle = '#00f0a8';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(16 + i * 8, 55, 4, 2);
    }
    // Frametime telemetry monitor right
    ctx.fillStyle = '#0b141a';
    ctx.fillRect(176, 16, 52, 32);
    ctx.strokeStyle = '#4cff1a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(179, 36);
    ctx.lineTo(188, 35);
    ctx.lineTo(196, 24);
    ctx.lineTo(205, 36);
    ctx.lineTo(216, 35);
    ctx.lineTo(225, 29);
    ctx.stroke();
    drawBokeh(ctx, seed, 8, w, h, ['rgba(0,240,168,0.18)', 'rgba(76,255,26,0.15)']);
  } else {
    // penthouse_exec / penthouse_takeover — Dark Luxury Prism Penthouse!
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0d1117');
    g.addColorStop(0.55, '#151a22');
    g.addColorStop(1, '#0b0e12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Warm tungsten architectural cove light
    const warm = ctx.createRadialGradient(w * 0.22, 18, 4, w * 0.22, 18, 110);
    warm.addColorStop(0, 'rgba(255, 181, 107, 0.34)');
    warm.addColorStop(1, 'rgba(255, 181, 107, 0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, w, h);
    // Glowing emerald Verdant prism lines & curved $VRDT ticker glow
    ctx.strokeStyle = 'rgba(76, 255, 26, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(165, 20);
    ctx.lineTo(195, 72);
    ctx.lineTo(225, 20);
    ctx.closePath();
    ctx.stroke();
    // Illuminated Leather Jacket Vault silhouette on left
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(14, 24, 52, 74);
    ctx.strokeStyle = 'rgba(255, 195, 120, 0.25)';
    ctx.strokeRect(14, 24, 52, 74);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#111419';
      ctx.fillRect(19 + i * 11, 34, 8, 46);
    }
    drawBokeh(ctx, seed, 8, w, h, ['rgba(76,255,26,0.16)', 'rgba(255,181,107,0.16)']);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Core Procedural Portrait Painter (Richly Shaded Animated Webcam Frame)
// ---------------------------------------------------------------------------
function drawChairSilhouette(ctx, cx, cy, sway, isExecutive = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sway);
  if (isExecutive) {
    // Sculpted executive obsidian leather chair headrest w/ emerald spine strip
    ctx.fillStyle = '#161a20';
    roundRectPath(ctx, -40, -18, 80, 96, 16);
    ctx.fill();
    ctx.strokeStyle = '#333b47';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Signature Verdant emerald spine accent
    ctx.fillStyle = '#4cff1a';
    ctx.fillRect(-2, -12, 4, 28);
  } else {
    // Mesh ergonomic office chair headrest/backrest
    ctx.fillStyle = '#1b1f26';
    roundRectPath(ctx, -34, -6, 68, 84, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawKyleBoxOnChair(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy + 12);
  ctx.rotate(-0.04);
  // Neatly placed inverted GPU retail cardboard box resting on the empty chair
  ctx.fillStyle = '#19221e';
  roundRectPath(ctx, -22, -20, 44, 34, 3);
  ctx.fill();
  ctx.strokeStyle = '#2d4437';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Emerald stripe
  ctx.fillStyle = 'rgba(0, 240, 168, 0.32)';
  ctx.fillRect(-21, -8, 42, 6);
  // Crooked cut-out eye slits (now dark!)
  ctx.fillStyle = '#080a0c';
  ctx.fillRect(-12, -14, 9, 4);
  ctx.fillRect(4, -15, 9, 4);
  ctx.restore();
}

function drawWebcamPortrait(ctx, w, h, profile, anim, opts = {}) {
  const isTakeover = Boolean(opts.isTakeover);
  const isActingCeo = Boolean(opts.isActingCeo);
  const isEmptyDesk = Boolean(anim.emptyDesk);
  const bossPhase = opts.bossPhase || 1;
  const t = anim.time || 0;
  const seed = profile.seed || 1;

  // 1. Pre-baked office background (Takeover OR Acting CEO Nemesis sits in Jett's Penthouse!)
  const bg = getCachedBackground(profile, isTakeover || isActingCeo);
  if (bg) {
    ctx.drawImage(bg, 0, 0, w, h);
  } else {
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Dynamic room props (whiteboard, flickering lights, server LEDs, P2 wings)
  const sx = w / BG_W;
  const sy = h / BG_H;
  ctx.save();
  ctx.scale(sx, sy);

  const isPenthouseBg = isTakeover || isActingCeo;
  if (!isPenthouseBg && profile.bgTheme === 'growth_whiteboard') {
    // Marcus's "10x / FUNNEL" whiteboard (tips over on Phase 2 shock!)
    const tipAngle = anim.phase2Intensity > 0.05 ? anim.phase2Intensity * 0.42 : 0;
    ctx.save();
    ctx.translate(186, 62);
    ctx.rotate(tipAngle);
    ctx.fillStyle = '#e7edf2';
    ctx.fillRect(-38, -42, 76, 56);
    ctx.strokeStyle = '#6c7785';
    ctx.lineWidth = 2;
    ctx.strokeRect(-38, -42, 76, 56);
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30, 4);
    ctx.quadraticCurveTo(-8, 2, 26, -30);
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 7px sans-serif';
    ctx.fillText('10x FUNNEL', -30, -28);
    ctx.restore();
  } else if (!isPenthouseBg && profile.bgTheme === 'noc_racks') {
    // Blinking Priya server LEDs (red alert strobe in P2!)
    const alert = anim.phase2Intensity > 0.1;
    for (let i = 0; i < 8; i++) {
      const blink = Math.sin(t * (alert ? 3 : 2) + i * 1.9) > 0;
      ctx.fillStyle = alert ? (blink ? '#ff2a4b' : '#4cff1a') : (blink ? '#2dd4bf' : '#fbbf24');
      ctx.fillRect(17, 21 + i * 12, 3, 2);
      ctx.fillRect(23, 21 + i * 12, 3, 2);
    }
  } else if (!isPenthouseBg && profile.bgTheme === 'basement_breaker') {
    // Hank's flickering fluorescent ceiling light & 480V breaker LEDs
    const flickWave = 0; // his ceiling light is dim, it no longer flickers
    const dim = (flickWave > 0.78 || anim.phase2Intensity > 0.15) ? 0.35 : 0.92;
    ctx.fillStyle = `rgba(225, 248, 255, ${0.42 * dim})`;
    ctx.fillRect(46, 3, 148, 4);
    // Breaker LEDs
    for (let r = 0; r < 5; r++) {
      const tripped = anim.phase2Intensity > 0.1 && r === 2;
      ctx.fillStyle = tripped ? '#ff2a4b' : '#4cff1a';
      ctx.fillRect(196, 52 + r * 10, 3, 3);
    }
    if (anim.phase2Intensity > 0.1) {
      // Tiny spark flash at breaker B-4
      ctx.fillStyle = `rgba(130, 255, 210, ${(0.4 + 0.2 * Math.sin(t * 4)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(198, 74, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (profile.id === 'jett' && bossPhase === 2) {
    // Phase 2 Jett Overclocked Singularity: emerald aurora + iridescent 300mm silicon-wafer halo + symmetrical 6-wing GPU radiator array!
    const ag = ctx.createRadialGradient(BG_W * 0.5, BG_H * 0.44, 8, BG_W * 0.5, BG_H * 0.44, 132);
    ag.addColorStop(0, 'rgba(76, 255, 26, 0.40)');
    ag.addColorStop(0.5, 'rgba(0, 240, 168, 0.18)');
    ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ag;
    ctx.fillRect(0, 0, BG_W, BG_H);

    // Rotating golden iridescent 300mm silicon-wafer halo behind Jett's head
    ctx.save();
    ctx.translate(BG_W * 0.5, 56);
    ctx.rotate(t * 0.55);
    const hg = ctx.createLinearGradient(-38, -38, 38, 38);
    hg.addColorStop(0, '#f3d478');
    hg.addColorStop(0.45, '#4cff1a');
    hg.addColorStop(0.75, '#38e4ff');
    hg.addColorStop(1, '#e6b84c');
    ctx.strokeStyle = hg;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230, 184, 76, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Symmetrical 3 pairs (6 total) articulated GPU-fin radiator wings (mirrored cleanly via scale(side, 1)!)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(BG_W * 0.5 + side * 24, 88 - i * 17);
        ctx.scale(side, 1);
        ctx.rotate(-0.28 - i * 0.23 + Math.sin(t * 3.2 + i) * 0.045);
        const wLen = 68 - i * 8;
        // Obsidian aluminum heatsink blade
        ctx.fillStyle = '#121819';
        roundRectPath(ctx, 0, -6.5, wLen, 13, 2.5);
        ctx.fill();
        ctx.strokeStyle = '#334145';
        ctx.lineWidth = 1;
        ctx.stroke();
        // Radiator cooling fin notches
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        for (let fx = 14; fx < wLen - 6; fx += 7) {
          ctx.fillRect(fx, -5.5, 1.8, 11);
        }
        // Glowing emerald liquid-coolant conduit + copper heatpipe
        ctx.fillStyle = '#4cff1a';
        ctx.fillRect(6, -2.6, wLen - 10, 2.4);
        ctx.fillStyle = '#d87a3c';
        ctx.fillRect(6, 2.2, wLen - 18, 1.8);
        // Spinning emerald turbo-fan hub near shoulder root
        ctx.fillStyle = '#09120e';
        ctx.beginPath();
        ctx.arc(10, 0, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4cff1a';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 3. Office chair behind character (sways gently when character walks out!)
  const chairSway = isEmptyDesk
    ? Math.sin(t * 2.2 + seed) * 0.055
    : Math.sin(t * 0.9 + seed) * 0.012;
  drawChairSilhouette(ctx, BG_W * 0.5, 92, chairSway, isTakeover || isActingCeo || profile.id === 'jett');

  // If character has stepped away to fight in the penthouse (or walked out)
  const standOffset = anim.standUpProgress || 0;
  if (isEmptyDesk && standOffset >= 0.98) {
    if (profile.id === 'emp-13-kyle' && opts.darkStyle) {
      drawKyleBoxOnChair(ctx, BG_W * 0.5, 92);
    }
    ctx.restore();
    drawWebcamOpticsOverlay(ctx, w, h, anim);
    return;
  }

  // 4. Expressive Character Bust (authentic close webcam framing, richly shaded)
  const cropScale = opts.avatarCrop ? 1.32 : 1.13;
  const breathY = Math.sin(t * 2.1 + seed) * 1.1;
  const leanScale = 1 + (anim.lean || 0) * 0.08;
  const shakeX = anim.shake ? (Math.sin(t * 48) * anim.shake * 2.5) : 0;
  const cx = BG_W * 0.5 + shakeX;
  const cy = (opts.avatarCrop ? 86 : 82) + breathY - standOffset * 92;
  const headTilt = (anim.headTilt || 0) + Math.sin(t * 1.1 + seed * 1.7) * 0.025;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(cropScale * leanScale, cropScale * leanScale);

  // Soft cast drop shadow behind torso
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(2, 34, 48, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  // ---- TORSO / SHOULDERS ----
  drawTorsoAndClothing(ctx, profile, anim, bossPhase, isActingCeo);

  // ---- NECK ----
  ctx.fillStyle = profile.skinShadow;
  ctx.beginPath();
  ctx.moveTo(-10, 4);
  ctx.lineTo(10, 4);
  ctx.lineTo(12, 22);
  ctx.quadraticCurveTo(0, 28, -12, 22);
  ctx.closePath();
  ctx.fill();

  // Subtle neck highlight
  ctx.fillStyle = profile.skin;
  ctx.beginPath();
  ctx.ellipse(-2, 13, 6.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // ---- HEAD GROUP (tilts/nods independently!) ----
  ctx.save();
  ctx.translate(0, -14 + (anim.headY || 0));
  ctx.rotate(headTilt);

  if (profile.hairStyle === 'gpu_box_helmet') {
    drawKyleBoxHelmet(ctx, profile, anim, t);
  } else {
    drawSculptedHeadAndFace(ctx, profile, anim, t, bossPhase);
  }

  // Shimmering floating golden executive crown for Acting CEO Nemesis!
  if (isActingCeo && profile.id !== 'jett') {
    const crownBob = Math.sin(t * 3.4) * 1.4;
    ctx.save();
    ctx.translate(0, -33.5 + crownBob);
    const cg = ctx.createLinearGradient(-11, -6, 11, 4);
    cg.addColorStop(0, '#fef08a');
    cg.addColorStop(0.5, '#f59e0b');
    cg.addColorStop(1, '#fbbf24');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(-11, -5);
    ctx.lineTo(-4.5, -1);
    ctx.lineTo(0, -7);
    ctx.lineTo(4.5, -1);
    ctx.lineTo(11, -5);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    // Tiny emerald prism gem in center of stolen crown
    ctx.fillStyle = '#4cff1a';
    ctx.beginPath();
    ctx.arc(0, 0.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore(); // end head

  // ---- EXPRESSIVE FOREGROUND HANDS / PROPS ----
  drawForegroundHandsAndProps(ctx, profile, anim, t);

  ctx.restore(); // end character transform
  ctx.restore(); // end scale

  // 5. Webcam lens vignette, monitor key-light wash, Phase 2 glare & disconnect glitch
  drawWebcamOpticsOverlay(ctx, w, h, anim);
}

function drawTorsoAndClothing(ctx, p, anim, bossPhase, isActingCeo = false) {
  // Base shoulder curve
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-54, 62);
  ctx.quadraticCurveTo(-48, 22, -20, 16);
  ctx.lineTo(20, 16);
  ctx.quadraticCurveTo(48, 22, 54, 62);
  ctx.closePath();
  ctx.fillStyle = p.outfitPrimary;
  ctx.fill();

  // Directional soft shading over shoulders
  const sg = ctx.createLinearGradient(-46, 16, 46, 56);
  sg.addColorStop(0, 'rgba(255,255,255,0.12)');
  sg.addColorStop(0.55, 'rgba(0,0,0,0)');
  sg.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = sg;
  ctx.fill();

  if (p.outfitStyle === 'leather_biker') {
    // Jett Mercer's glossy quilted black biker leather jacket (strictly clipped inside jacket silhouette!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-54, 62);
    ctx.quadraticCurveTo(-48, 22, -20, 16);
    ctx.lineTo(20, 16);
    ctx.quadraticCurveTo(48, 22, 54, 62);
    ctx.closePath();
    ctx.clip();

    // Matte black crew-neck tee inside
    ctx.fillStyle = '#090b0e';
    ctx.beginPath();
    ctx.moveTo(-13, 15);
    ctx.quadraticCurveTo(0, 31, 13, 15);
    ctx.lineTo(14, 58);
    ctx.lineTo(-14, 58);
    ctx.closePath();
    ctx.fill();

    // Specular biker leather sheen on shoulders
    const ls = ctx.createLinearGradient(-44, 16, 44, 48);
    ls.addColorStop(0, 'rgba(255,255,255,0.22)');
    ls.addColorStop(0.28, 'rgba(255,255,255,0.04)');
    ls.addColorStop(0.72, 'rgba(255,255,255,0.02)');
    ls.addColorStop(1, bossPhase === 2 ? 'rgba(76,255,26,0.26)' : 'rgba(255,196,130,0.14)');
    ctx.fillStyle = ls;
    ctx.fillRect(-54, 15, 108, 48);

    // Subtle tailored diamond-quilted shoulder yoke stitching
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 0.85;
    for (let i = -42; i <= 34; i += 7) {
      if (i > -13 && i < 8) continue;
      ctx.beginPath();
      ctx.moveTo(i, 19);
      ctx.lineTo(i + 7, 34);
      ctx.moveTo(i + 7, 19);
      ctx.lineTo(i, 34);
      ctx.stroke();
    }
    // Popped moto collar lapels
    ctx.fillStyle = '#1d222b';
    ctx.beginPath();
    ctx.moveTo(-15, 14);
    ctx.lineTo(-24, 29);
    ctx.lineTo(-12, 34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(15, 14);
    ctx.lineTo(24, 29);
    ctx.lineTo(12, 34);
    ctx.closePath();
    ctx.fill();
    // Asymmetric metallic zipper + diagonal chest pocket zip
    ctx.strokeStyle = bossPhase === 2 ? '#4cff1a' : '#c0cad8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(11, 20);
    ctx.lineTo(13, 58);
    ctx.stroke();
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-31, 37);
    ctx.lineTo(-18, 40);
    ctx.stroke();
    // Metallic collar snaps
    ctx.fillStyle = '#dce4ee';
    ctx.beginPath();
    ctx.arc(-18, 25, 1.5, 0, Math.PI * 2);
    ctx.arc(18, 25, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (p.outfitStyle === 'fleece_vest') {
    // Marcus: sleeveless quilted slate/navy tech-bro vest over crisp rolled Oxford
    ctx.fillStyle = p.outfitSecondary;
    ctx.beginPath();
    ctx.moveTo(-54, 62);
    ctx.quadraticCurveTo(-48, 24, -26, 18);
    ctx.lineTo(-26, 62);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(54, 62);
    ctx.quadraticCurveTo(48, 24, 26, 18);
    ctx.lineTo(26, 62);
    ctx.closePath();
    ctx.fill();
    // Crisp Oxford V-collar
    ctx.fillStyle = '#f0f4f8';
    ctx.beginPath();
    ctx.moveTo(-12, 16);
    ctx.lineTo(0, 32);
    ctx.lineTo(12, 16);
    ctx.closePath();
    ctx.fill();
    // Horizontal vest baffles + zip
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    for (let y = 28; y < 56; y += 9) {
      ctx.beginPath();
      ctx.moveTo(-26, y);
      ctx.lineTo(26, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(0, 62);
    ctx.stroke();
  } else if (p.outfitStyle === 'hivis_vest') {
    // Hank: neon hi-vis safety vest w/ reflective silver stripes over dark navy coveralls!
    ctx.fillStyle = p.outfitSecondary;
    ctx.beginPath();
    ctx.moveTo(-54, 62);
    ctx.quadraticCurveTo(-48, 22, -28, 17);
    ctx.lineTo(-26, 62);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(54, 62);
    ctx.quadraticCurveTo(48, 22, 28, 17);
    ctx.lineTo(26, 62);
    ctx.closePath();
    ctx.fill();
    // Navy V-neck undershirt
    ctx.fillStyle = '#182330';
    ctx.beginPath();
    ctx.moveTo(-12, 16);
    ctx.lineTo(0, 34);
    ctx.lineTo(12, 16);
    ctx.closePath();
    ctx.fill();
    // Bright silver reflective stripes
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-26, 40, 52, 5);
    ctx.fillRect(-22, 18, 5, 22);
    ctx.fillRect(17, 18, 5, 22);
  } else if (p.outfitStyle === 'audit_blazer') {
    // Quinn Hale: charcoal double-breasted blazer w/ crisp crimson tie & lapel stripe
    ctx.fillStyle = '#eef0f4';
    ctx.beginPath();
    ctx.moveTo(-10, 16);
    ctx.lineTo(0, 38);
    ctx.lineTo(10, 16);
    ctx.closePath();
    ctx.fill();
    // Crimson tie
    ctx.fillStyle = p.outfitSecondary;
    ctx.beginPath();
    ctx.moveTo(-3, 20);
    ctx.lineTo(3, 20);
    ctx.lineTo(5, 48);
    ctx.lineTo(0, 56);
    ctx.lineTo(-5, 48);
    ctx.closePath();
    ctx.fill();
    // Sharp crimson lapel pinstripe
    ctx.strokeStyle = p.outfitSecondary;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, 17);
    ctx.lineTo(-7, 42);
    ctx.moveTo(14, 17);
    ctx.lineTo(7, 42);
    ctx.stroke();
  } else if (p.outfitStyle === 'sweater_collar' || p.outfitStyle === 'cardigan_pin') {
    // Crisp white/slate shirt collar peeking out
    ctx.fillStyle = p.outfitSecondary;
    ctx.beginPath();
    ctx.moveTo(-13, 15);
    ctx.lineTo(-4, 28);
    ctx.lineTo(4, 28);
    ctx.lineTo(13, 15);
    ctx.closePath();
    ctx.fill();
    if (p.outfitStyle === 'cardigan_pin') {
      // Gideon's golden silicon-wafer lapel pin!
      ctx.fillStyle = '#e6b84c';
      ctx.beginPath();
      ctx.arc(17, 32, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
  } else if (p.outfitStyle === 'hoodie' || p.outfitStyle === 'sre_hoodie') {
    // Hoodie collar & drawstrings
    ctx.strokeStyle = p.outfitSecondary;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 18, 14, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.strokeStyle = '#d4d8df';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-7, 24);
    ctx.lineTo(-8, 44);
    ctx.moveTo(7, 24);
    ctx.lineTo(8, 44);
    ctx.stroke();
  } else if (p.outfitStyle === 'founder_coat' || p.outfitStyle === 'asymmetric_coat' || p.outfitStyle === 'bomber') {
    // High collar & luminous trim piping
    ctx.fillStyle = '#0d0f14';
    ctx.fillRect(-11, 11, 22, 16);
    ctx.strokeStyle = p.outfitSecondary;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, 15);
    ctx.lineTo(-10, 48);
    ctx.moveTo(14, 15);
    ctx.lineTo(10, 48);
    ctx.stroke();
  }

  // Draped neck headset for Priya
  if (p.neckHeadset) {
    ctx.strokeStyle = '#111419';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 17, 15, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.fillStyle = '#363c48';
    ctx.beginPath();
    ctx.ellipse(-14, 24, 4.5, 6, 0.2, 0, Math.PI * 2);
    ctx.ellipse(14, 24, 4.5, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lanyard strap + ID badge
  if (p.lanyardColor) {
    ctx.strokeStyle = p.lanyardColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-11, 16);
    ctx.lineTo(-2, 46);
    ctx.lineTo(11, 16);
    ctx.stroke();
    // Tiny hanging ID card
    ctx.fillStyle = '#eef2f6';
    roundRectPath(ctx, -6.5, 45, 13, 10, 1.5);
    ctx.fill();
    ctx.fillStyle = p.lanyardColor;
    ctx.fillRect(-5.5, 46, 11, 2.5);
  }

  // Acting CEO Nemesis Easter Egg: stolen oversized black quilted leather moto-jacket lapels & collar snaps over their outfit!
  if (isActingCeo && p.id !== 'jett') {
    ctx.fillStyle = '#111419';
    ctx.beginPath();
    ctx.moveTo(-18, 15);
    ctx.lineTo(-34, 24);
    ctx.lineTo(-28, 56);
    ctx.lineTo(-14, 56);
    ctx.lineTo(-13, 30);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(18, 15);
    ctx.lineTo(34, 24);
    ctx.lineTo(28, 56);
    ctx.lineTo(14, 56);
    ctx.lineTo(13, 30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d4dce6';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(15, 22);
    ctx.lineTo(16, 56);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(-21, 24, 1.5, 0, Math.PI * 2);
    ctx.arc(21, 24, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSculptedHeadAndFace(ctx, p, anim, t, bossPhase) {
  // Back hair volume layer (for long/bun/bob/half-up styles)
  ctx.save();
  ctx.fillStyle = p.hair;
  if (p.hairStyle === 'high_bun_stylus') {
    ctx.beginPath();
    ctx.arc(0, -29, 11, 0, Math.PI * 2);
    ctx.fill();
    // Silver stylus pin piercing the bun!
    ctx.strokeStyle = '#d4dce6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-17, -25);
    ctx.lineTo(17, -34);
    ctx.stroke();
  } else if (p.hairStyle === 'ponytail_bun' || p.hairStyle === 'sharp_bun' || p.hairStyle === 'chignon') {
    ctx.beginPath();
    ctx.arc(0, p.hairStyle === 'chignon' ? -24 : -28, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.hairStyle === 'half_up') {
    // Elena: flowing dark espresso hair cascading behind ears down to shoulders (clear of chin!)
    ctx.beginPath();
    ctx.moveTo(-19, -12);
    ctx.bezierCurveTo(-25, 4, -27, 22, -23, 35);
    ctx.lineTo(-11, 35);
    ctx.quadraticCurveTo(-13, 18, -14, 4);
    ctx.lineTo(14, 4);
    ctx.quadraticCurveTo(13, 18, 11, 35);
    ctx.lineTo(23, 35);
    ctx.bezierCurveTo(27, 22, 25, 4, 19, -12);
    ctx.closePath();
    ctx.fill();
    // Subtle iridescent cyan/magenta hair rim-light on side locks
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-21, 6);
    ctx.quadraticCurveTo(-24, 20, -21, 32);
    ctx.stroke();
  } else if (p.hairStyle === 'sleek_bob') {
    // Sora: sleek chin-length bob framing jawline neatly on left & right
    ctx.beginPath();
    ctx.moveTo(-21, -10);
    ctx.bezierCurveTo(-24, 4, -22, 18, -14, 21);
    ctx.lineTo(-10, 14);
    ctx.lineTo(10, 14);
    ctx.lineTo(14, 21);
    ctx.bezierCurveTo(22, 18, 24, 4, 21, -10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Ears with subtle inner concha shadow
  ctx.fillStyle = p.skinShadow;
  ctx.beginPath();
  ctx.ellipse(-18.2, 0, 3.4, 5.5, -0.08, 0, Math.PI * 2);
  ctx.ellipse(18.2, 0, 3.4, 5.5, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.ellipse(-17.8, -0.3, 2.1, 3.8, -0.08, 0, Math.PI * 2);
  ctx.ellipse(17.8, -0.3, 2.1, 3.8, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Wireless earbuds (Marcus) or PM earpiece (Toby)
  if (p.earbuds) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(-18.5, 1, 2.6, 0, Math.PI * 2);
    ctx.arc(18.5, 1, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-19.8, 2, 2.2, 6);
    ctx.fillRect(17.6, 2, 2.2, 6);
  } else if (p.earpiece) {
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(18.5, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(18, 2);
    ctx.lineTo(12, 9);
    ctx.stroke();
  }

  // Sculpted head silhouette (individual jawlines per character!)
  const strongJaw = p.id === 'jett' || p.id === 'emp-12-hank' || p.id === 'emp-07-darius' || p.id === 'emp-09-gideon';
  const refinedJaw = p.id === 'emp-02-chloe' || p.id === 'emp-06-elena' || p.id === 'emp-08-sora' || p.id === 'emp-10-maren' || p.id === 'emp-11-auditor';
  const jawW = strongJaw ? 14.5 : refinedJaw ? 10.5 : 12.2;
  const chinY = strongJaw ? 24.8 : refinedJaw ? 23.4 : 24.0;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.bezierCurveTo(16.2, -24, 19.6, -11, 18.2, 3);
  ctx.bezierCurveTo(17.5, 14.5, jawW, chinY - 1.2, 0, chinY);
  ctx.bezierCurveTo(-jawW, chinY - 1.2, -17.5, 14.5, -18.2, 3);
  ctx.bezierCurveTo(-19.6, -11, -16.2, -24, 0, -24);
  ctx.closePath();

  // Rich monitor key-light facial gradient
  const fg = ctx.createRadialGradient(-6, -6, 3, 0, 2, 27);
  fg.addColorStop(0, p.skin);
  fg.addColorStop(0.75, p.skin);
  fg.addColorStop(1, p.skinShadow);
  ctx.fillStyle = fg;
  ctx.fill();

  // Soft cheek subsurface warmth
  ctx.fillStyle = p.blush;
  ctx.beginPath();
  ctx.ellipse(-9, 5, 5.5, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(9, 5, 5.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rim highlight on jaw edge (emerald during Phase 2!)
  ctx.strokeStyle = anim.phase2Intensity > 0.1
    ? `rgba(76, 255, 26, ${0.45 * anim.phase2Intensity})`
    : 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-1, 1, 18.2, Math.PI * 0.65, Math.PI * 1.28);
  ctx.stroke();

  // Stubble or trimmed beard (Gideon / Hank)
  if (p.beard) {
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.moveTo(-16.5, 5);
    ctx.quadraticCurveTo(-14, 23, 0, 25);
    ctx.quadraticCurveTo(14, 23, 16.5, 5);
    ctx.quadraticCurveTo(10, 14, 0, 15);
    ctx.quadraticCurveTo(-10, 14, -16.5, 5);
    ctx.closePath();
    ctx.fill();
  } else if (p.stubble) {
    ctx.fillStyle = 'rgba(72, 62, 56, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 15, 13, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- EYES ----
  const blink = anim.blinkAmount || 0;
  const eyeScaleY = clamp(1 - blink, 0.08, 1) * (anim.wideEyes ? 1.25 : anim.wince ? 0.22 : 1.0);
  const lookX = clamp(anim.lookX || 0, -2.2, 2.2);
  const lookY = clamp(anim.lookY || 0, -1.5, 1.5);

  for (const side of [-1, 1]) {
    const ex = side * 7.2;
    const ey = -2.2;
    ctx.save();
    ctx.translate(ex, ey);
    if (anim.wince) {
      // Tightly squeezed wincing eyes (> <)
      ctx.strokeStyle = '#251a15';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-side * 3.2, -2.4);
      ctx.lineTo(side * 2.2, 0);
      ctx.lineTo(-side * 3.2, 2.4);
      ctx.stroke();
    } else {
      ctx.scale(1, eyeScaleY);
      // Sclera
      ctx.fillStyle = '#f4f6f8';
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.8, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Iris & pupil
      ctx.fillStyle = p.eyeColor;
      ctx.beginPath();
      ctx.arc(lookX * 0.55, lookY * 0.45, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0e1013';
      ctx.beginPath();
      ctx.arc(lookX * 0.65, lookY * 0.5, 1.05, 0, Math.PI * 2);
      ctx.fill();
      // Catchlight (or Marcus's ring-light halo!)
      if (p.ringLightEyes) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.arc(lookX * 0.5, lookY * 0.4, 1.3, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(lookX * 0.4 - 0.8, lookY * 0.3 - 0.8, 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      // Upper lash line
      ctx.strokeStyle = '#1e1714';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(0, 0.5, 3.9, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- EYEBROWS ----
  const browLift = (anim.browLift || 0) * 3.2;
  const browFurrow = (anim.browFurrow || 0) * 2.8 + (p.id === 'emp-12-hank' ? (anim.scowlLevel || 0.35) * 2.2 : 0);
  ctx.strokeStyle = p.hair === '#dce0e6' ? '#9ba3af' : p.hair;
  ctx.lineWidth = p.id === 'emp-12-hank' ? 2.4 : 1.7;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 3.6, -7.2 - browLift + browFurrow);
    ctx.quadraticCurveTo(side * 7.5, -8.8 - browLift, side * 11.4, -7.0 - browLift * 0.5 - browFurrow * 0.35);
    ctx.stroke();
  }

  // ---- SUBTLE NOSE ----
  ctx.strokeStyle = p.skinShadow;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(0.4, -1.2);
  ctx.lineTo(1.2, 5.4);
  ctx.quadraticCurveTo(0, 7.2, -2.0, 5.8);
  ctx.stroke();

  // ---- EXPRESSIVE MOUTH ----
  const mouthOpen = clamp(anim.mouthOpen || 0, 0, 1);
  const smile = anim.smile || 0;
  ctx.save();
  ctx.translate(0, 12.6);
  if (mouthOpen > 0.14) {
    // Open mouth (shock gasp / speaking / shouting)
    const mw = anim.jawDrop ? 5.6 : 4.8 + mouthOpen * 1.8;
    const mh = anim.jawDrop ? 5.8 : 1.8 + mouthOpen * 3.6;
    ctx.fillStyle = '#3a1418';
    ctx.beginPath();
    ctx.ellipse(0, 0.8, mw, mh, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle upper teeth gleam + lower lip shadow
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(-mw * 0.65, 0.8 - mh * 0.82, mw * 1.3, Math.min(2.1, mh * 0.55));
    ctx.strokeStyle = 'rgba(130, 56, 52, 0.55)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(0, 0.8, mw, mh, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else {
    // Sculpted closed lips (upper lip subtle tint + mouth line + soft chin crease)
    const curve = smile * 3.5 - (anim.frown || 0) * 3.2 - (p.id === 'emp-12-hank' ? 1.8 : 0);
    ctx.fillStyle = 'rgba(148, 72, 68, 0.28)';
    ctx.beginPath();
    ctx.moveTo(-5.0, 0.4);
    ctx.quadraticCurveTo(0, -1.5, 5.0, 0.4);
    ctx.quadraticCurveTo(0, 2.2 + curve * 0.65, -5.0, 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6f3b35';
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5.0, 0.4);
    ctx.quadraticCurveTo(0, 0.7 + curve, 5.0, 0.4);
    ctx.stroke();
    // Subtle lower-lip highlight shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-2.6, 2.6 + Math.max(0, curve * 0.35));
    ctx.quadraticCurveTo(0, 3.2 + Math.max(0, curve * 0.35), 2.6, 2.6 + Math.max(0, curve * 0.35));
    ctx.stroke();
  }
  ctx.restore();

  // ---- FRONT HAIR / HATS ----
  drawFrontHairAndHeadgear(ctx, p, anim, bossPhase);

  // ---- GLASSES & LENS GLINTS ----
  drawGlasses(ctx, p, anim, t, bossPhase);

  ctx.restore(); // end head clipping/scope
}

function drawFrontHairAndHeadgear(ctx, p, anim, bossPhase) {
  ctx.save();
  if (p.hairStyle === 'swept_silver') {
    // Jett Mercer's iconic sculpted swept-back silver-white executive hair!
    const lift = bossPhase === 2 ? -3.0 : 0;
    const hg = ctx.createLinearGradient(-16, -30 + lift, 18, -6);
    hg.addColorStop(0, bossPhase === 2 ? '#ffffff' : '#eef2f7');
    hg.addColorStop(0.55, bossPhase === 2 ? '#d7f9e5' : '#cdd4de');
    hg.addColorStop(1, '#9aa3b2');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-19.2, -3.5);
    // Sculpted silver temple sideburns
    ctx.lineTo(-17.4, -12.5);
    ctx.quadraticCurveTo(-13, -17.5, -5.5, -16.2);
    ctx.quadraticCurveTo(3.5, -18.8, 12.5, -16.2);
    ctx.quadraticCurveTo(16.8, -14.8, 17.8, -11.5);
    ctx.lineTo(19.2, -3.5);
    // Volumetric swept-back executive crown wave (distinct layers, never a swim-cap!)
    ctx.bezierCurveTo(22.2, -14, 19.5, -24 + lift, 9.5, -28.5 + lift);
    ctx.bezierCurveTo(2.5, -31.5 + lift, -6.5, -31 + lift, -13.5, -26.5 + lift);
    ctx.bezierCurveTo(-21.2, -21.5 + lift, -21.8, -12.5, -19.2, -3.5);
    ctx.closePath();
    ctx.fill();
    // Layered silver swept hair locks & studio sheen
    ctx.strokeStyle = bossPhase === 2 ? 'rgba(76, 255, 26, 0.72)' : 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-13, -18.5 + lift);
    ctx.bezierCurveTo(-4, -26.5 + lift, 6, -27.5 + lift, 14.5, -20.5 + lift);
    ctx.moveTo(-8, -16.5 + lift);
    ctx.bezierCurveTo(0, -23.5 + lift, 9, -23.5 + lift, 15.8, -16.5 + lift);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110, 122, 142, 0.45)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-15, -15 + lift * 0.4);
    ctx.quadraticCurveTo(-4, -21 + lift, 8, -19 + lift);
    ctx.stroke();
  } else if (p.hairStyle === 'messy_cap') {
    // Devon: messy bangs + backwards emerald cap!
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.moveTo(-19, -8);
    ctx.lineTo(-14, -17);
    ctx.lineTo(-8, -11);
    ctx.lineTo(-1, -16);
    ctx.lineTo(6, -11);
    ctx.lineTo(13, -16);
    ctx.lineTo(19, -8);
    ctx.lineTo(16, -21);
    ctx.lineTo(-16, -21);
    ctx.closePath();
    ctx.fill();
    // Backwards emerald cap dome & side brim peek
    ctx.fillStyle = p.capColor;
    ctx.beginPath();
    ctx.arc(0, -14, 19, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0e281d';
    ctx.fillRect(-19, -15.5, 38, 3);
    // Rear cap strap peeking at side
    ctx.fillStyle = p.capColor;
    ctx.fillRect(15, -16, 8, 4.5);
  } else if (p.hairStyle === 'facilities_cap') {
    // Hank: weathered FACILITIES cap + safety goggles on brim (drop down on P2!)
    ctx.fillStyle = p.hair;
    ctx.fillRect(-19, -12, 4, 10);
    ctx.fillRect(15, -12, 4, 10);
    ctx.fillStyle = p.capColor;
    ctx.beginPath();
    ctx.arc(0, -13, 19.5, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    // Cap bill
    ctx.fillStyle = '#232d39';
    ctx.beginPath();
    ctx.ellipse(0, -13.5, 22, 4.2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // Subtle 'OPS' patch
    ctx.fillStyle = '#d8f020';
    ctx.fillRect(-7, -23, 14, 5.5);
    // Safety goggles (normally on brim; drop down over eyes during Phase 2!)
    const gy = anim.phase2Intensity > 0.2 ? -2.2 : -18.5;
    ctx.fillStyle = 'rgba(205, 245, 255, 0.45)';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, -14, gy - 3.6, 12, 7.2, 3);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 2, gy - 3.6, 12, 7.2, 3);
    ctx.fill();
    ctx.stroke();
  } else {
    // Sculpted modern bangs / parted / sleek hair top
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.moveTo(-19.5, -4);
    ctx.bezierCurveTo(-21, -24, -10, -28, 0, -27.5);
    ctx.bezierCurveTo(10, -28, 21, -24, 19.5, -4);
    if (p.hairStyle === 'undercut') {
      ctx.bezierCurveTo(14, -15, 4, -17, -4, -14);
      ctx.bezierCurveTo(-11, -17, -17, -12, -19.5, -4);
    } else if (p.hairStyle === 'side_part' || p.hairStyle === 'architect_beard') {
      ctx.bezierCurveTo(15, -14, 6, -15, -6, -18);
      ctx.bezierCurveTo(-13, -15, -17, -10, -19.5, -4);
    } else {
      ctx.bezierCurveTo(14, -15, 4, -16, 0, -17);
      ctx.bezierCurveTo(-4, -16, -14, -15, -19.5, -4);
    }
    ctx.closePath();
    ctx.fill();

    // Silver streak accent curved smoothly inside temple hair (Sora / Maren)
    if (p.hairStreak) {
      ctx.strokeStyle = p.hairStreak;
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (p.hairStyle === 'sleek_bob') {
        ctx.moveTo(-8, -22);
        ctx.quadraticCurveTo(-15, -16, -16.5, -5);
      } else {
        ctx.moveTo(-7, -23.5);
        ctx.quadraticCurveTo(-14, -19, -17.2, -9.5);
      }
      ctx.stroke();
    }

    // Natural hair crown highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -14, 14, Math.PI * 1.18, Math.PI * 1.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGlasses(ctx, p, anim, t, bossPhase) {
  if (!p.glasses || p.glasses === 'none' || p.glasses === 'goggles_on_brim') return;
  ctx.save();
  const learningGlow = anim.learning ? 0.65 : 0;
  const auditFlash = p.glasses === 'gold_audit' && (anim.learning || anim.shock || anim.phase2Intensity > 0.15);

  if (p.glasses === 'round_tortoise') {
    ctx.strokeStyle = p.glassesColor;
    ctx.lineWidth = 1.8;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * 7.4, -2.0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-2.2, -2.2);
    ctx.lineTo(2.2, -2.2);
    ctx.stroke();
  } else {
    // Sleek rectangular / rimless / AR glasses
    const isRimless = p.glasses.startsWith('rimless');
    const isAR = p.glasses.startsWith('ar_');
    const tint = auditFlash
      ? 'rgba(255, 255, 255, 0.88)'
      : isAR
        ? (p.glasses === 'ar_violet' ? 'rgba(192, 132, 252, 0.26)' : 'rgba(34, 211, 238, 0.24)')
        : (bossPhase === 2 && p.id === 'jett')
          ? 'rgba(76, 255, 26, 0.34)'
          : learningGlow > 0
            ? 'rgba(76, 255, 26, 0.28)'
            : 'rgba(210, 235, 255, 0.12)';

    ctx.strokeStyle = p.glassesColor || '#d0d8e0';
    ctx.lineWidth = isRimless ? 1.0 : 1.5;
    ctx.fillStyle = tint;
    for (const side of [-1, 1]) {
      const lx = side < 0 ? -13.2 : 2.2;
      roundRectPath(ctx, lx, -5.8, 11, 7.4, 2);
      ctx.fill();
      if (!isRimless || anim.learning || p.glasses === 'gold_audit') {
        ctx.stroke();
      } else {
        // Subtle top-only rimless titanium accent
        ctx.beginPath();
        ctx.moveTo(lx, -5.4);
        ctx.lineTo(lx + 11, -5.4);
        ctx.stroke();
      }
      // Diagonal monitor reflection sweep
      if (!auditFlash) {
        const sweep = ((t * 0.7 + p.seed) % 2.4);
        if (sweep < 1.0 || anim.learning) {
          ctx.strokeStyle = anim.phase2Intensity > 0.1
            ? 'rgba(76, 255, 26, 0.75)'
            : 'rgba(255, 255, 255, 0.50)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(lx + 2, -4.6);
          ctx.lineTo(lx + 5.5, 0.4);
          ctx.stroke();
          ctx.strokeStyle = p.glassesColor || '#d0d8e0';
          ctx.lineWidth = isRimless ? 1.0 : 1.5;
        }
      }
    }
    // Bridge
    ctx.beginPath();
    ctx.moveTo(-2.2, -3.2);
    ctx.lineTo(2.2, -3.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawKyleBoxHelmet(ctx, p, anim, t) {
  ctx.save();
  // Speedrunner awe tilts the box upward on Phase 2!
  const aweTilt = anim.phase2Intensity > 0.1 ? -0.14 * anim.phase2Intensity : 0.04;
  ctx.rotate(aweTilt);
  ctx.translate(0, -2);

  // Cheap office headset headband stretched awkwardly OVER the cardboard box!
  ctx.strokeStyle = '#20242a';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-26, 2);
  ctx.lineTo(-26, -24);
  ctx.quadraticCurveTo(0, -32, 26, -24);
  ctx.lineTo(26, 2);
  ctx.stroke();
  // Earcups jammed onto cardboard sides
  ctx.fillStyle = '#181c22';
  roundRectPath(ctx, -29, -6, 6, 14, 2);
  ctx.fill();
  roundRectPath(ctx, 23, -6, 6, 14, 2);
  ctx.fill();

  // Inverted Verdant Silicon VTX 9090 GPU Retail Box!
  const bg = ctx.createLinearGradient(-23, -24, 23, 20);
  bg.addColorStop(0, '#202b26');
  bg.addColorStop(0.5, '#151b19');
  bg.addColorStop(1, '#0e1312');
  ctx.fillStyle = bg;
  roundRectPath(ctx, -23, -24, 46, 44, 3);
  ctx.fill();
  ctx.strokeStyle = '#3c4d44';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Cardboard flaps sticking out slightly at neck
  ctx.fillStyle = '#5c4b3a';
  ctx.beginPath();
  ctx.moveTo(-23, 18);
  ctx.lineTo(-27, 24);
  ctx.lineTo(-10, 21);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(23, 18);
  ctx.lineTo(27, 24);
  ctx.lineTo(10, 21);
  ctx.closePath();
  ctx.fill();

  // Signature Verdant emerald box stripe & upside-down "VTX 9090" print
  ctx.fillStyle = '#00d97e';
  ctx.fillRect(-22, 6, 44, 7.5);
  ctx.fillStyle = '#0c1511';
  ctx.font = 'bold 6.5px monospace';
  ctx.fillText('VTX 9090', -17, 12);

  // Two crooked hand-cut jagged eye slits with glowing cyan/green eyes inside!
  ctx.fillStyle = '#050809';
  ctx.beginPath();
  ctx.moveTo(-16, -9);
  ctx.lineTo(-4, -11);
  ctx.lineTo(-3, -3);
  ctx.lineTo(-15, -2);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(4, -10);
  ctx.lineTo(16, -8);
  ctx.lineTo(15, -1);
  ctx.lineTo(3, -3);
  ctx.closePath();
  ctx.fill();

  // Glowing speedrunner LED eyes inside slits (pulse excitedly on speak/P2!)
  const eyeGlow = anim.speaking || anim.phase2Intensity > 0.1 ? 1.0 : 0.72 + Math.sin(t * 4) * 0.18;
  const lookX = clamp(anim.lookX || 0, -2, 2);
  ctx.fillStyle = anim.phase2Intensity > 0.1
    ? `rgba(253, 224, 71, ${eyeGlow})`
    : `rgba(0, 240, 168, ${eyeGlow})`;
  ctx.beginPath();
  ctx.arc(-9.5 + lookX * 0.6, -6.4, 2.4, 0, Math.PI * 2);
  ctx.arc(9.8 + lookX * 0.6, -5.6, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Cheap boom mic awkwardly taped near the cardboard front
  ctx.strokeStyle = '#333a44';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-25, 3);
  ctx.quadraticCurveTo(-18, 16, -4, 16);
  ctx.stroke();
  ctx.fillStyle = '#111418';
  ctx.beginPath();
  ctx.ellipse(-3, 16, 3, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny "GOLD SPLIT / PB PACE" sticker pops onto box corner on Phase 2!
  if (anim.phase2Intensity > 0.12) {
    ctx.save();
    ctx.translate(14, -19);
    ctx.rotate(0.14);
    ctx.fillStyle = '#facc15';
    roundRectPath(ctx, -15, -5, 30, 10, 2);
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.font = 'bold 5.2px monospace';
    ctx.fillText('PB PACE!', -12.5, 2);
    ctx.restore();
  }
  ctx.restore();
}

function drawForegroundHandsAndProps(ctx, p, anim, t) {
  // Shock / Phase 2 hands coming up!
  if (anim.phase2Intensity > 0.15) {
    if (p.id === 'emp-01-devon') {
      // Devon frantically holds up smartphone recording the Silicon Seraph!
      ctx.save();
      ctx.translate(22, 16);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#111827';
      roundRectPath(ctx, -7, -14, 14, 24, 2.5);
      ctx.fill();
      ctx.fillStyle = '#4cff1a';
      ctx.fillRect(-5.5, -11.5, 11, 18);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(3, -9, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (p.id === 'emp-03-marcus') {
      // Marcus's neon cold-brew shaker tips & splashes!
      ctx.save();
      ctx.translate(-24, 22);
      ctx.rotate(-0.85);
      ctx.fillStyle = '#22c55e';
      roundRectPath(ctx, -6, -12, 12, 22, 3);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.fillRect(-6.5, -14, 13, 4);
      // Splash drops
      ctx.fillStyle = 'rgba(134, 239, 172, 0.85)';
      ctx.beginPath();
      ctx.arc(-4, -20, 2.4, 0, Math.PI * 2);
      ctx.arc(3, -24, 1.8, 0, Math.PI * 2);
      ctx.arc(-8, -16, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (p.id !== 'emp-13-kyle' && p.id !== 'jett') {
      // Sculpted forearms + raised open hands framing cheeks/temples in awe & terror!
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        // Raised sleeve forearm coming up from lower shoulder
        ctx.fillStyle = p.outfitPrimary;
        ctx.beginPath();
        ctx.moveTo(36, 56);
        ctx.lineTo(29, 16);
        ctx.lineTo(20, 18);
        ctx.lineTo(23, 56);
        ctx.closePath();
        ctx.fill();
        // Cupped palm + finger silhouette beside cheek
        ctx.fillStyle = p.skin;
        ctx.beginPath();
        ctx.moveTo(20, 18);
        ctx.bezierCurveTo(17, 10, 17, 1, 20.5, -2);
        ctx.bezierCurveTo(23.5, -3.5, 27, -1, 28, 3);
        ctx.bezierCurveTo(30, 8, 29.5, 14, 28.5, 18);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = p.skinShadow;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(21.5, 1);
        ctx.lineTo(21.5, 8);
        ctx.moveTo(24.5, 0.5);
        ctx.lineTo(24.5, 8.5);
        ctx.stroke();
        ctx.restore();
      }
    }
    return;
  }

  if (anim.shock) {
    // Raised hands near mouth/cheeks with visible wrists!
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.fillStyle = p.outfitPrimary;
      ctx.beginPath();
      ctx.moveTo(35, 56);
      ctx.lineTo(26, 22);
      ctx.lineTo(18, 24);
      ctx.lineTo(22, 56);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.moveTo(18, 24);
      ctx.bezierCurveTo(15, 16, 16, 8, 20, 6);
      ctx.bezierCurveTo(24, 5, 27, 9, 26.5, 22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  if (anim.clap) {
    const clapPhase = Math.abs(Math.sin(t * 11 + p.seed));
    const spread = 3 + clapPhase * 8;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.fillStyle = p.outfitPrimary;
      ctx.beginPath();
      ctx.moveTo(32, 56);
      ctx.lineTo(spread + 8, 34);
      ctx.lineTo(spread + 1, 37);
      ctx.lineTo(18, 56);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.ellipse(spread + 3, 28, 4.6, 8.2, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  if (anim.mutedByHost) {
    // Frantically waving forearm + hand pointing at mic while shouting on mute!
    const wave = Math.sin(t * 15 + p.seed) * 4;
    ctx.fillStyle = p.outfitPrimary;
    ctx.beginPath();
    ctx.moveTo(-36, 56);
    ctx.lineTo(-27, 22 + wave * 0.4);
    ctx.lineTo(-19, 24 + wave * 0.4);
    ctx.lineTo(-22, 56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.ellipse(-22, 16 + wave, 5.0, 6.8, 0.25, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (anim.slideGlare > 0.15) {
    // Hand shielding brow above glasses from Jett's blinding axis-less keynote slide!
    ctx.fillStyle = p.outfitPrimary;
    ctx.beginPath();
    ctx.moveTo(36, 56);
    ctx.lineTo(28, -2);
    ctx.lineTo(20, 0);
    ctx.lineTo(24, 56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.skin;
    ctx.strokeStyle = p.skinShadow;
    ctx.lineWidth = 0.8;
    roundRectPath(ctx, -4, -30, 30, 6.8, 3.2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (anim.learning) {
    // Taking notes / pen scribbling live on WorkLink call!
    const scribble = Math.sin(t * 16 + p.seed) * 2.5;
    ctx.save();
    ctx.translate(22, 26);
    ctx.fillStyle = '#e2e8f0';
    roundRectPath(ctx, -8, -6, 16, 20, 2);
    ctx.fill();
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4 + scribble, -1);
    ctx.lineTo(6 + scribble, -11);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (anim.cheer) {
    const bob = Math.sin(t * 12) * 3;
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(24, 14 + bob, 6.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Subtle idle coffee/matcha/thermos sip on calm/watching beats
  if (anim.sipAmount > 0.05 && p.propKind !== 'none' && p.propKind !== 'clipboard') {
    const lift = anim.sipAmount;
    ctx.save();
    ctx.translate(16 - lift * 9, 44 - lift * 24);
    ctx.rotate(-lift * 0.24);
    if (p.propKind === 'cold_brew' || p.propKind === 'matcha') {
      ctx.fillStyle = p.propKind === 'matcha' ? '#86efac' : '#b07b52';
      roundRectPath(ctx, -6, -8, 12, 16, 2);
      ctx.fill();
      ctx.strokeStyle = '#00c46a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(2, -16);
      ctx.stroke();
    } else if (p.propKind === 'shaker') {
      ctx.fillStyle = '#22c55e';
      roundRectPath(ctx, -6, -10, 12, 19, 2.5);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-6.5, -12, 13, 3.5);
    } else {
      ctx.fillStyle = '#334155';
      roundRectPath(ctx, -5.5, -10, 11, 18, 2);
      ctx.fill();
      ctx.fillStyle = p.accentColor;
      ctx.fillRect(-5.5, -4, 11, 2.5);
    }
    ctx.restore();
  }
}

function drawWebcamOpticsOverlay(ctx, w, h, anim) {
  ctx.save();
  // Monitor emerald glare wash during Phase 2 Overclock Singularity!
  if (anim.phase2Intensity > 0.02) {
    const a = anim.phase2Intensity;
    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.08, w * 0.5, h * 0.5, w * 0.72);
    g.addColorStop(0, `rgba(180, 255, 160, ${0.32 * a})`);
    g.addColorStop(0.6, `rgba(76, 255, 26, ${0.22 * a})`);
    g.addColorStop(1, `rgba(0, 240, 168, ${0.14 * a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Electromagnetic surge scanline
    const sy = ((anim.time * 190) % h);
    ctx.fillStyle = `rgba(190, 255, 200, ${0.28 * a})`;
    ctx.fillRect(0, sy, w, 2.5);
  }

  // Blinding keynote slide glare when Jett hits Organizer [2] Share Slide!
  if (anim.slideGlare > 0.02) {
    const a = anim.slideGlare;
    const sg = ctx.createLinearGradient(0, 0, w, h);
    sg.addColorStop(0, `rgba(220, 255, 225, ${0.34 * a})`);
    sg.addColorStop(0.5, `rgba(76, 255, 26, ${0.18 * a})`);
    sg.addColorStop(1, `rgba(255, 255, 255, ${0.22 * a})`);
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);
    // Faint reflected hockey-stick slope across webcam glass!
    ctx.strokeStyle = `rgba(160, 255, 140, ${0.42 * a})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.72);
    ctx.quadraticCurveTo(w * 0.52, h * 0.68, w * 0.84, h * 0.18);
    ctx.stroke();
  }

  // Molten orange flash when GPU Oven explodes in the Penthouse!
  if (anim.ovenFlash > 0.02) {
    ctx.fillStyle = `rgba(255, 108, 36, ${0.38 * anim.ovenFlash})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle webcam optical vignette
  const vg = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.28, w * 0.5, h * 0.5, w * 0.76);
  vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vg.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  // Forced MUTE ALL crimson mic-locked scrim!
  if (anim.mutedByHost) {
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = 'rgba(127, 29, 29, 0.86)';
    roundRectPath(ctx, w * 0.20, h * 0.08, w * 0.60, h * 0.16, 4);
    ctx.fill();
    ctx.fillStyle = '#fecaca';
    ctx.font = `700 ${Math.max(8, Math.round(h * 0.075))}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MUTED BY HOST', w * 0.5, h * 0.16);
  }

  // Live ● REC compliance dot when Organizer [3] Record Meeting is active!
  if (anim.recordingActive && !anim.mutedByHost) {
    const pulse = 0.55 + 0.45 * Math.sin(anim.time * 6);
    ctx.fillStyle = 'rgba(20, 20, 20, 0.75)';
    roundRectPath(ctx, w - 44, h - 22, 38, 16, 4);
    ctx.fill();
    ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.beginPath();
    ctx.arc(w - 35, h - 14, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 8px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('REC', w - 29, h - 13.5);
  }

  // Disconnecting freeze-frame + horizontal chromatic static glitch!
  if (anim.disconnectProgress > 0 && anim.disconnectProgress < 1) {
    const p = anim.disconnectProgress;
    ctx.fillStyle = `rgba(16, 18, 20, ${p * 0.72})`;
    ctx.fillRect(0, 0, w, h);
    // Horizontal tear strips
    for (let i = 0; i < 6; i++) {
      const y = ((i * 29 + Math.floor(p * 42) * 7) % h);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(76, 255, 26, 0.30)' : 'rgba(255, 255, 255, 0.24)';
      ctx.fillRect(0, y, w, 2 + (i % 3));
    }
    ctx.fillStyle = 'rgba(24, 24, 24, 0.85)';
    roundRectPath(ctx, w * 0.18, h * 0.40, w * 0.64, h * 0.22, 4);
    ctx.fill();
    ctx.fillStyle = '#e5e7eb';
    ctx.font = `600 ${Math.max(9, Math.round(h * 0.095))}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Connection lost...', w * 0.5, h * 0.51);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Cached Standalone Circular Avatar DataURL Export (for @77, @79, @80, @81)
// ---------------------------------------------------------------------------
const avatarDataUrlCache = new Map();

export function getEmployeeAvatarDataURL(rawId, size = 64) {
  const id = normalizeEmployeeId(rawId) || 'emp-01-devon';
  const sz = clamp(Math.round(Number(size) || 64), 24, 256);
  const key = `${id}:${sz}`;
  if (avatarDataUrlCache.has(key)) return avatarDataUrlCache.get(key);

  const canvas = createCanvas(sz, sz);
  if (!canvas) return '';
  const ctx = canvas.getContext('2d');
  const profile = EMPLOYEE_PORTRAITS[id] || EMPLOYEE_PORTRAITS['emp-01-devon'];

  // Circular portrait clip matching $MEETING/3-dark-with-side-panel & 6-hand.png
  ctx.save();
  ctx.beginPath();
  ctx.arc(sz * 0.5, sz * 0.5, sz * 0.5, 0, Math.PI * 2);
  ctx.clip();

  // Render crisp headshot crop onto temporary 16:9 frame then center-crop square
  const tmpW = Math.round(sz * 1.45);
  const tmpH = sz;
  const tmp = createCanvas(tmpW, tmpH);
  if (tmp) {
    const tctx = tmp.getContext('2d');
    drawWebcamPortrait(
      tctx,
      tmpW,
      tmpH,
      profile,
      {
        time: profile.seed * 0.13,
        blinkAmount: 0,
        lookX: 0,
        lookY: 0,
        mouthOpen: 0,
        smile: profile.id === 'emp-12-hank' ? -0.35 : 0.2,
        phase2Intensity: 0,
        disconnectProgress: 0,
        sipAmount: 0,
      },
      { avatarCrop: true }
    );
    ctx.drawImage(tmp, (sz - tmpW) * 0.5, 0);
  }
  ctx.restore();

  try {
    const url = canvas.toDataURL('image/png');
    avatarDataUrlCache.set(key, url);
    return url;
  } catch {
    return '';
  }
}

// ---------------------------------------------------------------------------
// Inline Crisp SVGs (1:1 enterprise icons, ZERO copyrighted icon packs)
// ---------------------------------------------------------------------------
const SVG_MIC_MUTED = `<svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true"><path d="M5.5 4.2a2.5 2.5 0 0 1 5 0v3.3c0 .4-.1.8-.3 1.1M5.5 6.8v.7a2.5 2.5 0 0 0 3.7 2.2M3.5 7.5a4.5 4.5 0 0 0 7.1 3.6M8 12v2.2M5.8 14.2h4.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/><path d="M2.2 2.2l11.6 11.6" stroke="#f87171" stroke-width="1.5" stroke-linecap="round"/></svg>`;
const SVG_MIC_LIVE = `<svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true"><rect x="5.5" y="1.8" width="5" height="8" rx="2.5" stroke="currentColor" stroke-width="1.35"/><path d="M3.5 7.6a4.5 4.5 0 0 0 9 0M8 12.1v2.1M5.8 14.2h4.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>`;
const SVG_HAND = `<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M7.2 1.8a.9.9 0 0 1 1.8 0v4.7h.5V2.5a.9.9 0 0 1 1.8 0v4.6h.5V4.4a.85.85 0 0 1 1.7 0v5.1c0 2.7-1.9 4.7-4.7 4.7h-.7c-2.1 0-3.7-1.2-4.5-3.2L2.2 7.8a.9.9 0 0 1 1.55-.9l1.25 1.8V3.2a.9.9 0 0 1 1.8 0v3.3h.4V1.8z"/></svg>`;

// ---------------------------------------------------------------------------
// Scoped Stylesheet Injection (works standalone AND inside @75 WorkLinkShell!)
// ---------------------------------------------------------------------------
function ensureTileStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('wl-tiles-styles')) return;
  const style = document.createElement('style');
  style.id = 'wl-tiles-styles';
  style.textContent = `
.wlt-root {
  position: relative;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  color: #ffffff;
  user-select: none;
  overflow: hidden;
  container-type: inline-size;
}
.wlt-grid {
  display: grid;
  gap: 5px;
  padding: 5px;
  box-sizing: border-box;
  width: 100%;
  align-content: start;
}
/* Compact combat right rail (<= 164px wide) */
.wlt-root[data-layout="rail"] .wlt-grid {
  grid-template-columns: 1fr;
  gap: 5px;
  padding: 2px 0;
}
/* 2-column dark sidebar (like 2-people-beside-shared-screen.png) */
.wlt-root[data-layout="sidebar2"] .wlt-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
  padding: 6px;
}
/* Top horizontal strip (fits cleanly inside .wl-top-gallery 150px height with zero clipping) */
.wlt-root[data-layout="top"] {
  display: flex;
  align-items: stretch;
  gap: 6px;
}
.wlt-root[data-layout="top"] .wlt-grid {
  display: flex;
  flex-wrap: nowrap;
  align-items: stretch;
  justify-content: center;
  gap: 6px;
  padding: 0;
  height: 100%;
  flex: 1 1 auto;
  min-width: 0;
}
.wlt-root[data-layout="top"] .wlt-tile {
  flex: 1 1 0;
  min-width: 0;
  max-width: 204px;
  height: 100%;
  max-height: 114px;
  align-self: center;
  aspect-ratio: auto;
}
.wlt-root[data-layout="top"] .wlt-overflow-row {
  flex-direction: column;
  padding: 0 4px;
  flex-shrink: 0;
}
/* Full gallery grid (Opening call focus) */
.wlt-root[data-layout="grid"] .wlt-grid {
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 6px;
  padding: 8px;
  height: 100%;
  align-content: center;
}
.wlt-root[data-layout="solo"] .wlt-grid {
  opacity: 0.16;
  filter: grayscale(0.9);
  pointer-events: none;
}
@container (max-width: 260px) {
  .wlt-solo-overlay {
    display: none !important;
  }
}

.wlt-tile {
  position: relative;
  aspect-ratio: 16 / 9;
  width: 100%;
  border-radius: 6px;
  overflow: hidden;
  background: #262626;
  border: 1.5px solid rgba(255, 255, 255, 0.08);
  box-sizing: border-box;
  transition: border-color 140ms ease, box-shadow 140ms ease, opacity 260ms ease, transform 220ms ease, background-color 260ms ease;
}
.wlt-tile[data-joining="true"] {
  animation: wlt-join-pop 420ms cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes wlt-join-pop {
  0% { opacity: 0; transform: scale(0.84) translateY(-8px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
.wlt-tile[data-speaking="true"] {
  border-color: #7f85f5;
  box-shadow: 0 0 0 1px rgba(127, 133, 245, 0.45), 0 0 12px rgba(127, 133, 245, 0.25);
}
.wlt-tile[data-hand="true"] {
  border-color: #f2c811;
  box-shadow: 0 0 0 1px rgba(242, 200, 17, 0.55), 0 0 10px rgba(242, 200, 17, 0.22);
}
.wlt-tile[data-state="fighting"] {
  border-color: #4cff1a;
  box-shadow: 0 0 0 1px rgba(76, 255, 26, 0.45), 0 0 12px rgba(76, 255, 26, 0.24);
}
.wlt-tile[data-state="takeover"] {
  border-color: #f59e0b;
  box-shadow: 0 0 0 1.5px rgba(245, 158, 11, 0.65), 0 0 16px rgba(245, 158, 11, 0.3);
}
.wlt-tile[data-learning="true"] {
  border-color: #c084fc;
  box-shadow: 0 0 0 1px rgba(192, 132, 252, 0.5);
}
.wlt-tile[data-baited="true"] {
  border-color: #f59e0b;
  box-shadow: 0 0 0 1px rgba(245, 158, 11, 0.55), 0 0 10px rgba(245, 158, 11, 0.28);
}
.wlt-tile[data-muted-host="true"] {
  border-color: #ef4444;
  box-shadow: 0 0 0 1px rgba(239, 68, 68, 0.5);
}
.wlt-tile[data-acting-ceo="true"] {
  border-color: #f59e0b;
  box-shadow: 0 0 0 1.5px rgba(245, 158, 11, 0.65), 0 0 14px rgba(245, 158, 11, 0.28);
}
.wlt-tile[data-state="dark"],
.wlt-tile[data-state="left"] {
  background: #181818;
  border-color: rgba(255, 255, 255, 0.05);
  box-shadow: none;
}

.wlt-canvas {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.wlt-tile[data-state="dark"] .wlt-canvas,
.wlt-tile[data-state="left"] .wlt-canvas {
  opacity: 0;
  transition: opacity 320ms ease;
}
.wlt-tile[data-kyle-dark="true"] .wlt-canvas {
  opacity: 0.36;
  filter: grayscale(0.82) brightness(0.58);
}

/* Dark/Left desaturated circular initials avatar */
.wlt-dark-layer {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 280ms ease;
  background: radial-gradient(circle at 50% 44%, rgba(42,42,42,0.45), rgba(20,20,20,0.92));
}
.wlt-tile[data-state="dark"] .wlt-dark-layer,
.wlt-tile[data-state="left"] .wlt-dark-layer {
  opacity: 1;
}
.wlt-tile[data-kyle-dark="true"] .wlt-dark-layer {
  background: radial-gradient(circle at 50% 44%, rgba(20,20,20,0.28), rgba(16,16,16,0.72));
}
.wlt-initials-circle {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #383838;
  color: #9e9e9e;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.03em;
  border: 1px solid rgba(255,255,255,0.07);
}
.wlt-dark-sub {
  font-size: 9px;
  color: #767676;
  letter-spacing: 0.02em;
}

/* Bottom-left authentic dark-mode name pill (exact match to 3-dark-with-side-panel.png) */
.wlt-name-pill {
  position: absolute;
  left: 5px;
  bottom: 5px;
  max-width: calc(100% - 10px);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(30, 30, 30, 0.910);
  color: #ffffff;
  font-size: 10.5px;
  font-weight: 500;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.wlt-tile[data-state="dark"] .wlt-name-pill,
.wlt-tile[data-state="left"] .wlt-name-pill {
  color: #767676;
  background: rgba(24, 24, 24, 0.84);
}
.wlt-name-text {
  overflow: hidden;
  text-overflow: ellipsis;
}
.wlt-mic {
  display: inline-flex;
  align-items: center;
  color: #d6d6d6;
  flex-shrink: 0;
}
.wlt-tile[data-speaking="true"] .wlt-mic {
  color: #7f85f5;
}
.wlt-tile[data-state="dark"] .wlt-mic,
.wlt-tile[data-state="left"] .wlt-mic {
  display: none;
}

/* Raised hand queue pill (exact match to 6-hand.png: #3f3f3f pill + gold palm) */
.wlt-hand-pill {
  position: absolute;
  top: 5px;
  right: 5px;
  display: none;
  align-items: center;
  gap: 3px;
  padding: 2px 5px;
  border-radius: 4px;
  background: rgba(63, 63, 63, 0.94);
  border: 1px solid rgba(242, 200, 17, 0.65);
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
}
.wlt-tile[data-hand="true"] .wlt-hand-pill {
  display: inline-flex;
}
.wlt-hand-icon {
  display: inline-flex;
  color: #fdbb34;
}

/* Status micro-badge (LIVE PENTHOUSE / ADAPTED / ORGANIZER / NEW) */
.wlt-status-pill {
  position: absolute;
  top: 5px;
  left: 5px;
  display: none;
  align-items: center;
  gap: 4px;
  padding: 2px 5px;
  border-radius: 3px;
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  line-height: 1;
}
.wlt-tile[data-state="fighting"] .wlt-status-pill {
  display: inline-flex;
  background: rgba(14, 34, 16, 0.88);
  border: 1px solid rgba(76, 255, 26, 0.7);
  color: #7dff5b;
}
.wlt-tile[data-state="takeover"] .wlt-status-pill {
  display: inline-flex;
  background: rgba(58, 36, 8, 0.92);
  border: 1px solid rgba(245, 158, 11, 0.8);
  color: #fcd34d;
}
.wlt-tile[data-learning="true"]:not([data-state="fighting"]) .wlt-status-pill {
  display: inline-flex;
  background: rgba(42, 22, 62, 0.9);
  border: 1px solid rgba(192, 132, 252, 0.75);
  color: #e9d5ff;
}
.wlt-tile[data-baited="true"]:not([data-state="fighting"]) .wlt-status-pill {
  display: inline-flex;
  background: rgba(68, 38, 6, 0.92);
  border: 1px solid rgba(251, 191, 36, 0.85);
  color: #fde68a;
}
.wlt-tile[data-muted-host="true"]:not([data-state="fighting"]) .wlt-status-pill {
  display: inline-flex;
  background: rgba(74, 16, 20, 0.92);
  border: 1px solid rgba(239, 68, 68, 0.82);
  color: #fecaca;
}
.wlt-tile[data-acting-ceo="true"]:not([data-state="fighting"]):not([data-state="takeover"]) .wlt-status-pill {
  display: inline-flex;
  background: rgba(58, 36, 8, 0.92);
  border: 1px solid rgba(245, 158, 11, 0.85);
  color: #fcd34d;
}
.wlt-live-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
  animation: wlt-pulse 2.4s infinite ease-in-out;
}
@keyframes wlt-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.7; }
}

/* Overflow circular avatar row (+N pill matching 2-people-beside-shared-screen.png) */
.wlt-overflow-row {
  display: none;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 4px 4px;
}
.wlt-overflow-row[data-visible="true"] {
  display: flex;
}
.wlt-mini-avatar {
  position: relative;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #333333;
  background-size: cover;
  background-position: center;
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 600;
  color: #d6d6d6;
  flex-shrink: 0;
}
.wlt-mini-avatar[data-hand="true"] {
  border-color: #f2c811;
  box-shadow: 0 0 0 1px rgba(242, 200, 17, 0.55);
}
.wlt-mini-avatar[data-dark="true"] {
  opacity: 0.36;
  filter: grayscale(1);
}
.wlt-overflow-count {
  min-width: 28px;
  height: 28px;
  padding: 0 6px;
  border-radius: 14px;
  background: #383838;
  color: #e5e5e5;
  font-size: 11px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(255,255,255,0.08);
}

/* Solo Victory State ("You're the only one here.") */
.wlt-solo-overlay {
  position: absolute;
  inset: 0;
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 20px;
  background: radial-gradient(circle at 50% 45%, rgba(36, 36, 38, 0.92), rgba(20, 20, 22, 0.97));
  z-index: 6;
}
.wlt-solo-overlay[data-active="true"] {
  display: flex;
  animation: wlt-solo-fade 650ms ease;
}
@keyframes wlt-solo-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
.wlt-solo-avatar {
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: #2f3136;
  border: 2px solid rgba(255, 255, 255, 0.14);
  background-size: cover;
  background-position: center;
  margin-bottom: 14px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.5);
}
.wlt-solo-title {
  font-size: 19px;
  font-weight: 600;
  color: #ffffff;
  letter-spacing: -0.01em;
  margin: 0 0 6px 0;
}
.wlt-solo-sub {
  font-size: 12.5px;
  color: #9e9e9e;
  margin: 0;
}
.wlt-solo-float-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
.wlt-float-emoji {
  position: absolute;
  bottom: 24px;
  font-size: 24px;
  animation: wlt-float-up 2.6s cubic-bezier(0.2, 0.8, 0.3, 1) forwards;
}
@keyframes wlt-float-up {
  0% { opacity: 0; transform: translateY(10px) scale(0.7); }
  18% { opacity: 1; transform: translateY(-18px) scale(1.08); }
  100% { opacity: 0; transform: translateY(-135px) scale(0.95); }
}
`;
  document.head.appendChild(style);
}

// ---------------------------------------------------------------------------
// Per-Participant State & Animation Machine
// ---------------------------------------------------------------------------
function createTileRecord(id, customMeta = null) {
  const base = EMPLOYEE_PORTRAITS[id] || EMPLOYEE_PORTRAITS['emp-01-devon'];
  const fullName = customMeta?.fullName || base.fullName;
  const shortName = customMeta?.name || base.name;
  const role = customMeta?.role || customMeta?.title || base.role;
  const initials = customMeta?.initials || base.initials;
  const seed = base.seed || 42;

  return {
    id,
    profile: { ...base, name: shortName, fullName, role, initials },
    state: 'waiting', // 'waiting' | 'fighting' | 'disconnecting' | 'dark' | 'left' | 'takeover'
    reaction: 'idle', // 'idle' | 'shock' | 'angry' | 'dread' | 'watching' | 'learning' | 'wince' | 'cheer' | 'clap' | 'phase2' | 'stand_up' | 'empty_desk' | 'speaking'
    reactionTimer: 0,
    speaking: false,
    muted: !base.isSelf,
    handRaised: false,
    handQueue: 0,
    joiningTimer: 0,
    disconnectTimer: 0,
    phase2Timer: 0,
    slideTimer: 0,
    ovenTimer: 0,
    mutedByHost: false,
    recordingActive: false,
    isActingCeo: false,
    scowlLevel: id === 'emp-12-hank' ? 0.35 : 0,
    // Smooth animation state
    anim: {
      time: hash01(seed) * 10,
      blinkCooldown: 1.5 + hash01(seed + 3) * 3.5,
      blinkAmount: 0,
      sipCooldown: 4.0 + hash01(seed + 7) * 9.0,
      sipTimer: 0,
      sipAmount: 0,
      lookX: 0,
      lookY: 0,
      targetLookX: 0,
      targetLookY: 0,
      lookTimer: 1 + hash01(seed + 11) * 2.5,
      mouthOpen: 0,
      smile: id === 'emp-12-hank' ? -0.35 : 0.12,
      frown: 0,
      browLift: 0,
      browFurrow: 0,
      headTilt: 0,
      headY: 0,
      lean: 0,
      shake: 0,
      wideEyes: false,
      wince: false,
      jawDrop: false,
      shock: false,
      learning: false,
      clap: false,
      cheer: false,
      speaking: false,
      emptyDesk: false,
      standUpProgress: 0,
      phase2Intensity: 0,
      slideGlare: 0,
      ovenFlash: 0,
      mutedByHost: false,
      recordingActive: false,
      disconnectProgress: 0,
      scowlLevel: id === 'emp-12-hank' ? 0.35 : 0,
    },
    // Offscreen 16:9 backing canvas (used BOTH for DOM tile & 3D Jumbotron composite!)
    canvas: createCanvas(BG_W, BG_H),
    ctx: null,
    dirty: true,
    redrawAccum: hash01(seed + 19) * 0.08,
    // DOM refs when mounted
    el: null,
    domCanvas: null,
    domCtx: null,
    nameEl: null,
    micEl: null,
    handNumEl: null,
    statusTextEl: null,
  };
}

function stepTileAnimation(rec, dt) {
  const a = rec.anim;
  a.time += dt;
  const seed = rec.profile.seed;

  if (rec.joiningTimer > 0) {
    rec.joiningTimer = Math.max(0, rec.joiningTimer - dt);
  }

  // Disconnecting -> Dark transition (0.68s glitch/freeze)
  if (rec.state === 'disconnecting') {
    rec.disconnectTimer += dt;
    a.disconnectProgress = clamp(rec.disconnectTimer / 0.68, 0, 1);
    rec.dirty = true;
    if (rec.disconnectTimer >= 0.68) {
      rec.state = 'dark';
      rec.speaking = false;
      rec.handRaised = false;
      rec.handQueue = 0;
      rec.phase2Timer = 0;
      a.phase2Intensity = 0;
      a.disconnectProgress = 1;
      // Kyle easter egg: leave his box neatly on the empty chair!
      if (rec.id === 'emp-13-kyle') {
        a.emptyDesk = true;
        a.standUpProgress = 1;
      }
      rec.dirty = true;
      return 'settled_dark';
    }
    return 'ticked';
  }

  if (rec.state === 'dark' || rec.state === 'left') {
    // Zero per-frame work once settled dark!
    return 'idle_dark';
  }

  // Decay timed reactions back to watching/idle
  if (rec.reactionTimer > 0) {
    rec.reactionTimer -= dt;
    if (rec.reactionTimer <= 0) {
      rec.reactionTimer = 0;
      if (rec.reaction !== 'empty_desk' && rec.reaction !== 'stand_up') {
        rec.reaction = rec.state === 'fighting' ? 'empty_desk' : 'watching';
      }
    }
  }

  // Phase 2 glare, keynote slide glare & GPU oven flash decay
  if (rec.phase2Timer > 0) {
    rec.phase2Timer = Math.max(0, rec.phase2Timer - dt);
    const targetP2 = clamp(rec.phase2Timer / 1.4, 0, 1);
    a.phase2Intensity = lerp(a.phase2Intensity, targetP2, clamp(dt * 8, 0, 1));
  } else {
    a.phase2Intensity = lerp(a.phase2Intensity, 0, clamp(dt * 4, 0, 1));
  }
  if (rec.slideTimer > 0) {
    rec.slideTimer = Math.max(0, rec.slideTimer - dt);
    a.slideGlare = lerp(a.slideGlare, clamp(rec.slideTimer / 0.8, 0, 1), clamp(dt * 10, 0, 1));
  } else {
    a.slideGlare = lerp(a.slideGlare, 0, clamp(dt * 5, 0, 1));
  }
  if (rec.ovenTimer > 0) {
    rec.ovenTimer = Math.max(0, rec.ovenTimer - dt);
    a.ovenFlash = clamp(rec.ovenTimer / 0.9, 0, 1);
  } else {
    a.ovenFlash = 0;
  }
  a.mutedByHost = Boolean(rec.mutedByHost);
  a.recordingActive = Boolean(rec.recordingActive);

  // Stand-up / empty-desk kinematics
  const wantsEmpty = rec.state === 'fighting' || rec.reaction === 'empty_desk' || rec.reaction === 'stand_up';
  const targetStand = wantsEmpty ? 1 : 0;
  a.standUpProgress = lerp(a.standUpProgress, targetStand, clamp(dt * (wantsEmpty ? 3.8 : 5.0), 0, 1));
  a.emptyDesk = a.standUpProgress > 0.94;

  // Natural blinking
  a.blinkCooldown -= dt;
  if (a.blinkCooldown <= 0) {
    a.blinkAmount = Math.min(1, a.blinkAmount + dt * 15);
    if (a.blinkAmount >= 1) {
      a.blinkCooldown = 2.2 + hash01(seed + Math.floor(a.time * 3)) * 4.2;
    }
  } else if (a.blinkAmount > 0) {
    a.blinkAmount = Math.max(0, a.blinkAmount - dt * 12);
  }

  // Eye tracking (follows fight left/right while watching)
  a.lookTimer -= dt;
  if (a.lookTimer <= 0) {
    a.lookTimer = 0.7 + hash01(seed + Math.floor(a.time * 5)) * 1.9;
    const range = rec.reaction === 'watching' ? 2.0 : 1.0;
    a.targetLookX = (hash01(seed * 3 + Math.floor(a.time * 7)) - 0.5) * 2 * range;
    a.targetLookY = (hash01(seed * 5 + Math.floor(a.time * 4)) - 0.45) * 1.2;
  }
  a.lookX = lerp(a.lookX, a.targetLookX, clamp(dt * 6, 0, 1));
  a.lookY = lerp(a.lookY, a.targetLookY, clamp(dt * 6, 0, 1));

  // Occasional subtle drink sip during calm/watching
  if ((rec.reaction === 'idle' || rec.reaction === 'watching') && !rec.speaking && a.phase2Intensity < 0.05) {
    a.sipCooldown -= dt;
    if (a.sipCooldown <= 0 && a.sipTimer <= 0) {
      a.sipTimer = 1.65;
      a.sipCooldown = 8.5 + hash01(seed + Math.floor(a.time)) * 12;
    }
  }
  if (a.sipTimer > 0) {
    a.sipTimer = Math.max(0, a.sipTimer - dt);
    const p = 1 - a.sipTimer / 1.65;
    a.sipAmount = Math.sin(p * Math.PI);
  } else {
    a.sipAmount = lerp(a.sipAmount, 0, clamp(dt * 6, 0, 1));
  }

  // Facial expression targets driven by reaction + speaking
  const r = rec.reaction;
  let tMouth = 0;
  let tSmile = rec.id === 'emp-12-hank' ? -0.35 : 0.08;
  let tFrown = 0;
  let tBrowLift = 0;
  let tBrowFurrow = 0;
  let tLean = 0;
  let tTilt = 0;
  let tHeadY = 0;
  let shake = 0;

  a.wideEyes = false;
  a.wince = false;
  a.jawDrop = false;
  a.shock = false;
  a.learning = false;
  a.clap = false;
  a.cheer = false;
  a.speaking = rec.speaking;
  a.scowlLevel = rec.scowlLevel;

  if (r === 'phase2' || a.phase2Intensity > 0.25) {
    tMouth = 0.92;
    tBrowLift = 1.15;
    tLean = -0.6;
    tHeadY = -2.2;
    shake = 0.9;
    a.wideEyes = true;
    a.jawDrop = true;
  } else if (r === 'shock') {
    tMouth = 0.82;
    tBrowLift = 1.05;
    tLean = -0.35;
    tHeadY = -1.5;
    shake = 0.45;
    a.wideEyes = true;
    a.jawDrop = true;
    a.shock = true;
  } else if (r === 'angry') {
    tMouth = 0.45 + Math.abs(Math.sin(a.time * 13)) * 0.35;
    tFrown = 0.85;
    tBrowFurrow = 1.0;
    tLean = 0.55;
    shake = 0.3;
  } else if (r === 'dread') {
    tMouth = 0.18;
    tFrown = 0.65;
    tBrowLift = 0.55;
    tLean = -0.25;
    a.wideEyes = true;
  } else if (r === 'wince') {
    tMouth = 0.22;
    tFrown = 0.8;
    tLean = -0.45;
    tTilt = 0.09;
    shake = 0.5;
    a.wince = true;
  } else if (r === 'learning') {
    tSmile = 0.28;
    tBrowFurrow = 0.45;
    tLean = 0.65;
    tTilt = -0.09;
    a.learning = true;
  } else if (r === 'cheer') {
    tMouth = 0.52;
    tSmile = 0.9;
    tBrowLift = 0.5;
    tLean = 0.35;
    a.cheer = true;
  } else if (r === 'clap') {
    tSmile = 0.82;
    tBrowLift = 0.35;
    a.clap = true;
  } else if (r === 'bait_broken') {
    tMouth = 0.72;
    tBrowLift = 1.05;
    tLean = -0.45;
    tTilt = 0.08;
    shake = 0.55;
    a.wideEyes = true;
    a.jawDrop = true;
  } else if (r === 'slide_glare' || a.slideGlare > 0.2) {
    tMouth = 0.16;
    tFrown = 0.72;
    tBrowFurrow = 0.95;
    tLean = -0.35;
    a.wince = true;
  } else if (rec.mutedByHost) {
    // Furious silent yelling behind Organizer's MUTE ALL!
    tMouth = 0.5 + Math.abs(Math.sin(a.time * 16 + seed)) * 0.4;
    tFrown = 0.9;
    tBrowFurrow = 1.0;
    tLean = 0.5;
    shake = 0.35;
  } else if (r === 'watching') {
    // Stiff awkward corporate HR smiles when Organizer [3] ● REC is active!
    if (rec.recordingActive) {
      tSmile = rec.id === 'emp-12-hank' ? 0.08 : 0.78;
      tBrowLift = 0.25;
      tLean = -0.1;
    } else {
      tLean = 0.22;
      tBrowFurrow = 0.2;
    }
  }

  if (rec.speaking) {
    // Organic multi-harmonic speech mouth envelope
    const speechWave =
      0.38 +
      0.34 * Math.sin(a.time * 18.5 + seed) +
      0.24 * Math.sin(a.time * 11.2 + seed * 2);
    tMouth = Math.max(tMouth, clamp(speechWave, 0.16, 0.92));
    tHeadY += Math.sin(a.time * 6.5) * 0.8;
  }

  const k = clamp(dt * 11, 0, 1);
  a.mouthOpen = lerp(a.mouthOpen, tMouth, k);
  a.smile = lerp(a.smile, tSmile, k);
  a.frown = lerp(a.frown, tFrown, k);
  a.browLift = lerp(a.browLift, tBrowLift, k);
  a.browFurrow = lerp(a.browFurrow, tBrowFurrow, k);
  a.lean = lerp(a.lean, tLean, k);
  a.headTilt = lerp(a.headTilt, tTilt, k);
  a.headY = lerp(a.headY, tHeadY, k);
  a.shake = shake;

  // Throttle canvas redraw rate based on activity (~15Hz idle, ~28Hz active!)
  const isActive =
    rec.speaking ||
    a.phase2Intensity > 0.05 ||
    a.shake > 0 ||
    r === 'shock' ||
    r === 'angry' ||
    r === 'clap' ||
    r === 'cheer' ||
    r === 'wince' ||
    (a.standUpProgress > 0.01 && a.standUpProgress < 0.99);
  const interval = isActive ? 1 / 28 : 1 / 14;
  rec.redrawAccum += dt;
  if (rec.redrawAccum >= interval) {
    rec.redrawAccum = 0;
    rec.dirty = true;
  }
  return 'ticked';
}

// ---------------------------------------------------------------------------
// MeetingTilesController
// ---------------------------------------------------------------------------
export class MeetingTilesController {
  /**
   * @param {HTMLElement|null} [containerEl]
   * @param {Object} [opts]
   */
  constructor(containerEl = null, opts = {}) {
    this._container = null;
    this._rootEl = null;
    this._gridEl = null;
    this._overflowEl = null;
    this._soloEl = null;
    this._soloTitleEl = null;
    this._soloSubEl = null;
    this._soloFloatEl = null;

    this._layout = opts.layout || 'rail'; // 'rail' | 'sidebar2' | 'top' | 'grid' | 'solo'
    this._maxVisibleTiles = opts.maxVisibleTiles ?? 6;
    this._showSelfView = Boolean(opts.showSelfView);
    this._bossPhase = 1;
    this._soloActive = false;
    this._soloSubtitle = 'Waiting for others to join...';
    this._takeoverId = null;
    this._actingCeoId = null;
    this._mutedByHost = false;
    this._recordingActive = false;
    this._waveTimers = [];

    /** @type {string[]} */
    this._order = [];
    /** @type {Map<string, any>} */
    this._tiles = new Map();
    /** @type {any} */
    this._selfTile = createTileRecord('jett');
    if (this._selfTile.canvas) this._selfTile.ctx = this._selfTile.canvas.getContext('2d');

    /** @type {Array<() => void>} */
    this._unsubs = [];
    /** @type {Array<number>} */
    this._timers = [];
    this._onAliveCountChange = typeof opts.onAliveCountChange === 'function' ? opts.onAliveCountChange : null;

    // Seed initial 10 main roster employees so the call is immediately populated
    this.setRoster(opts.roster || MAIN_ROSTER_IDS, {
      includeSecrets: Boolean(opts.includeSecrets),
    });

    if (containerEl) {
      this.mount(containerEl, opts);
    }
  }

  // ---- Mount & DOM Lifecycle ----
  mount(containerEl, opts = {}) {
    if (typeof document === 'undefined' || !containerEl) return this;
    ensureTileStyles();

    if (opts.layout) this._layout = opts.layout;
    if (opts.maxVisibleTiles != null) this._maxVisibleTiles = opts.maxVisibleTiles;
    if (opts.showSelfView != null) this._showSelfView = Boolean(opts.showSelfView);

    if (!this._onWindowSize && typeof window !== 'undefined') {
      this._onWindowSize = () => {
        if (this._layout === 'rail' && this._railLimit() !== this._shownRailLimit) this._rebuildDom();
      };
      window.addEventListener('resize', this._onWindowSize);
    }

    this._container = containerEl;
    this._container.innerHTML = '';

    const root = document.createElement('div');
    root.className = 'wlt-root';
    root.dataset.layout = this._soloActive ? 'solo' : this._layout;

    const grid = document.createElement('div');
    grid.className = 'wlt-grid';
    root.appendChild(grid);

    const overflow = document.createElement('div');
    overflow.className = 'wlt-overflow-row';
    overflow.dataset.visible = 'false';
    root.appendChild(overflow);

    // Solo Victory Overlay ("You're the only one here.")
    const solo = document.createElement('div');
    solo.className = 'wlt-solo-overlay';
    solo.dataset.active = this._soloActive ? 'true' : 'false';

    const soloAvatar = document.createElement('div');
    soloAvatar.className = 'wlt-solo-avatar';
    const jettUrl = getEmployeeAvatarDataURL('jett', 96);
    if (jettUrl) soloAvatar.style.backgroundImage = `url("${jettUrl}")`;

    const soloTitle = document.createElement('h3');
    soloTitle.className = 'wlt-solo-title';
    soloTitle.textContent = "You're the only one here.";

    const soloSub = document.createElement('p');
    soloSub.className = 'wlt-solo-sub';
    soloSub.textContent = this._soloSubtitle;

    const soloFloat = document.createElement('div');
    soloFloat.className = 'wlt-solo-float-layer';

    solo.appendChild(soloAvatar);
    solo.appendChild(soloTitle);
    solo.appendChild(soloSub);
    solo.appendChild(soloFloat);
    root.appendChild(solo);

    this._container.appendChild(root);
    this._rootEl = root;
    this._gridEl = grid;
    this._overflowEl = overflow;
    this._soloEl = solo;
    this._soloTitleEl = soloTitle;
    this._soloSubEl = soloSub;
    this._soloFloatEl = soloFloat;

    this._rebuildDom();
    this._renderDirtyTiles(true);
    return this;
  }

  destroy() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs.length = 0;
    for (const tid of this._timers) clearTimeout(tid);
    this._timers.length = 0;
    if (this._rootEl && this._rootEl.parentNode) {
      this._rootEl.parentNode.removeChild(this._rootEl);
    }
    this._rootEl = null;
    this._gridEl = null;
    this._overflowEl = null;
    this._soloEl = null;
  }

  // ---- Roster & Layout Management ----
  setRoster(rosterList = MAIN_ROSTER_IDS, opts = {}) {
    this._order = [];
    this._tiles.clear();
    this._soloActive = false;
    this._takeoverId = null;
    this._actingCeoId = null;
    this._mutedByHost = false;
    this._recordingActive = false;
    this._waveTimers = [];

    const items = Array.isArray(rosterList) && rosterList.length > 0 ? rosterList : MAIN_ROSTER_IDS;
    for (const item of items) {
      const id = normalizeEmployeeId(item);
      if (!id || id === 'jett' || this._tiles.has(id)) continue;
      const rec = createTileRecord(id, typeof item === 'object' ? item : null);
      if (rec.canvas) rec.ctx = rec.canvas.getContext('2d');
      this._tiles.set(id, rec);
      this._order.push(id);
    }
    if (opts.includeSecrets) {
      for (const sid of SECRET_ROSTER_IDS) {
        if (!this._tiles.has(sid)) {
          const rec = createTileRecord(sid);
          if (rec.canvas) rec.ctx = rec.canvas.getContext('2d');
          this._tiles.set(sid, rec);
          this._order.push(sid);
        }
      }
    }
    this._syncSoloDom();
    this._rebuildDom();
    this._renderDirtyTiles(true);
    this._emitAliveCount();
    return this;
  }

  addParticipant(rawId, opts = {}) {
    const id = normalizeEmployeeId(rawId);
    if (!id || id === 'jett') return null;
    if (this._tiles.has(id)) {
      const existing = this._tiles.get(id);
      if (existing.state === 'dark' || existing.state === 'left') {
        existing.state = 'waiting';
        existing.disconnectTimer = 0;
        existing.anim.disconnectProgress = 0;
        existing.anim.emptyDesk = false;
        existing.anim.standUpProgress = 0;
        existing.dirty = true;
      }
      this._rebuildDom();
      this._emitAliveCount();
      return existing;
    }
    const rec = createTileRecord(id, typeof rawId === 'object' ? rawId : null);
    if (rec.canvas) rec.ctx = rec.canvas.getContext('2d');
    if (opts.animateJoin !== false) rec.joiningTimer = 1.2;
    this._tiles.set(id, rec);
    if (opts.prepend) this._order.unshift(id);
    else this._order.push(id);

    if (this._soloActive) this.setSoloState(false);
    this._rebuildDom();
    this._renderDirtyTiles(true);
    this._emitAliveCount();
    return rec;
  }

  setLayout(layout, opts = {}) {
    if (!layout) return this;
    const prev = this._layout;
    this._layout = layout;
    if (opts.maxVisibleTiles != null) this._maxVisibleTiles = opts.maxVisibleTiles;
    if (layout === 'solo') {
      this.setSoloState(true, opts);
      return this;
    }
    if (this._soloActive && opts.keepSolo !== true) {
      this._soloActive = false;
      this._syncSoloDom();
    }
    if (this._rootEl) {
      this._rootEl.dataset.layout = layout;
    }
    if (prev !== layout) {
      this._rebuildDom();
    }
    return this;
  }

  // ---- Per-Tile States, Reactions & Badges ----
  setEmployeeState(rawId, state) {
    const id = normalizeEmployeeId(rawId);
    const rec = id ? this._tiles.get(id) : null;
    if (!rec) return this;

    if (state === 'defeated') {
      return this.markDefeated(id);
    }
    const prev = rec.state;
    rec.state = state;
    if (state === 'fighting') {
      rec.handRaised = false;
      rec.handQueue = 0;
      rec.reaction = 'empty_desk';
      rec.reactionTimer = 0;
      rec.muted = true;
    } else if (state === 'waiting') {
      rec.reaction = 'watching';
      rec.anim.emptyDesk = false;
      rec.anim.standUpProgress = 0;
      rec.anim.disconnectProgress = 0;
    } else if (state === 'dark' || state === 'left') {
      rec.speaking = false;
      rec.handRaised = false;
      rec.handQueue = 0;
      rec.phase2Timer = 0;
      rec.anim.phase2Intensity = 0;
      rec.anim.disconnectProgress = 1;
      if (rec.id === 'emp-13-kyle') {
        rec.anim.emptyDesk = true;
        rec.anim.standUpProgress = 1;
      }
    } else if (state === 'takeover') {
      this._takeoverId = id;
      rec.speaking = true;
      rec.muted = false;
      rec.handRaised = false;
      rec.reaction = 'speaking';
      rec.anim.emptyDesk = false;
      rec.anim.standUpProgress = 0;
    }
    rec.dirty = true;
    this._syncTileDom(rec);
    if (prev !== state) {
      this._rebuildDom();
      this._emitAliveCount();
    }
    return this;
  }

  markDefeated(rawId) {
    const id = normalizeEmployeeId(rawId);
    const rec = id ? this._tiles.get(id) : null;
    if (!rec) return this;
    if (rec.state === 'dark' || rec.state === 'left' || rec.state === 'disconnecting') return this;

    rec.state = 'disconnecting';
    rec.disconnectTimer = 0;
    rec.speaking = false;
    rec.handRaised = false;
    rec.handQueue = 0;
    rec.dirty = true;
    this._syncTileDom(rec);

    // Remaining alive coworkers briefly look unsettled/dread
    for (const other of this._tiles.values()) {
      if (other.id !== id && this._isAliveRecord(other) && other.state !== 'fighting') {
        other.reaction = 'dread';
        other.reactionTimer = 1.9;
        other.dirty = true;
      }
    }
    this._emitAliveCount();
    return this;
  }

  /** Alias requested by @85 (scene-fight-beats.js) */
  darkenTile(rawId) {
    return this.markDefeated(rawId);
  }

  setReaction(targetIdOrAll, reaction, durationMs = 2000) {
    const durSec = durationMs > 0 ? durationMs / 1000 : 0;
    const apply = (rec) => {
      if (!rec || rec.state === 'dark' || rec.state === 'left') return;
      // Preserve takeover winner's CEO speech pose when coworkers clap!
      if (rec.state === 'takeover' && reaction === 'clap') return;
      rec.reaction = reaction || 'idle';
      rec.reactionTimer = durSec;
      if (reaction === 'phase2') rec.phase2Timer = Math.max(rec.phase2Timer, durSec || 3.4);
      if (reaction === 'speaking') rec.speaking = true;
      rec.dirty = true;
      this._syncTileDom(rec);
    };

    if (!targetIdOrAll || targetIdOrAll === 'all' || targetIdOrAll === '*') {
      for (const rec of this._tiles.values()) apply(rec);
      return this;
    }
    if (Array.isArray(targetIdOrAll)) {
      for (const id of targetIdOrAll) {
        const norm = normalizeEmployeeId(id);
        if (norm) apply(this._tiles.get(norm));
      }
      return this;
    }
    const norm = normalizeEmployeeId(targetIdOrAll);
    if (norm === 'jett') {
      apply(this._selfTile);
    } else if (norm) {
      apply(this._tiles.get(norm));
    }
    return this;
  }

  /** Alias requested by @85 / @87 */
  reactTiles(reaction, durationMs = 2000) {
    return this.setReaction('all', reaction, durationMs);
  }

  setSpeaking(rawId, isSpeaking) {
    const id = normalizeEmployeeId(rawId);
    if (!id) return this;
    const rec = id === 'jett' ? this._selfTile : this._tiles.get(id);
    if (!rec) return this;
    if (rec.state === 'dark' || rec.state === 'left') return this;
    rec.speaking = Boolean(isSpeaking);
    if (rec.speaking) rec.muted = false;
    rec.dirty = true;
    this._syncTileDom(rec);
    return this;
  }

  setMuted(rawId, isMuted) {
    const id = normalizeEmployeeId(rawId);
    if (!id) return this;
    const rec = id === 'jett' ? this._selfTile : this._tiles.get(id);
    if (!rec) return this;
    rec.muted = Boolean(isMuted);
    if (rec.muted) rec.speaking = false;
    this._syncTileDom(rec);
    return this;
  }

  setHandRaised(rawId, raised, queueNum = null) {
    const id = normalizeEmployeeId(rawId);
    const rec = id ? this._tiles.get(id) : null;
    if (!rec || rec.state === 'dark' || rec.state === 'left') return this;
    rec.handRaised = Boolean(raised);
    if (rec.handRaised) {
      if (queueNum != null) {
        rec.handQueue = Number(queueNum);
      } else {
        let maxQ = 0;
        for (const r of this._tiles.values()) {
          if (r.handRaised && r.handQueue > maxQ) maxQ = r.handQueue;
        }
        rec.handQueue = maxQ + 1;
      }
    } else {
      rec.handQueue = 0;
    }
    this._syncTileDom(rec);
    this._renderOverflowRow();
    return this;
  }

  setBossPhase(phase) {
    this._bossPhase = phase === 2 ? 2 : 1;
    this._selfTile.dirty = true;
    return this;
  }

  /** Hank's facilities scowl deepens whenever penthouse furniture breaks! */
  notifyFurnitureBroken() {
    const hank = this._tiles.get('emp-12-hank');
    if (hank && this._isAliveRecord(hank)) {
      hank.scowlLevel = Math.min(1.0, hank.scowlLevel + 0.22);
      hank.reaction = 'angry';
      hank.reactionTimer = 2.0;
      hank.dirty = true;
    }
    return this;
  }

  /** Set/clear the Run 2+ Acting CEO Nemesis (stolen biker jacket + floating gold crown + Penthouse bg!) */
  setActingCeo(rawId) {
    const id = rawId ? normalizeEmployeeId(rawId) : null;
    this._actingCeoId = id;
    for (const rec of this._tiles.values()) {
      const was = rec.isActingCeo;
      rec.isActingCeo = Boolean(id && rec.id === id && this._isAliveRecord(rec));
      if (was !== rec.isActingCeo) {
        rec.dirty = true;
        this._syncTileDom(rec);
      }
    }
    this._rebuildDom();
    return this;
  }

  /** Organizer Privilege [1]: MUTE ALL — locks watching mics crimson + frantic silent yelling! */
  setHostMuteAll(active, overrideById = null) {
    this._mutedByHost = Boolean(active);
    const overrider = overrideById ? normalizeEmployeeId(overrideById) : null;
    for (const rec of this._tiles.values()) {
      if (!this._isAliveRecord(rec) || rec.state === 'fighting') continue;
      rec.mutedByHost = this._mutedByHost;
      if (this._mutedByHost) {
        rec.muted = true;
        rec.speaking = false;
        rec.reaction = 'angry';
        rec.reactionTimer = 8.5;
      } else if (overrider && rec.id === overrider) {
        rec.muted = false;
        rec.speaking = true;
        rec.reaction = 'cheer';
        rec.reactionTimer = 2.6;
      } else {
        rec.reaction = 'watching';
        rec.reactionTimer = 0;
      }
      rec.dirty = true;
      this._syncTileDom(rec);
    }
    return this;
  }

  /** Organizer Privilege [2]: SHARE KEYNOTE SLIDE — blinding green-white glare + hockey-stick reflection! */
  triggerSlideGlare(durationMs = 4500) {
    const durSec = durationMs / 1000;
    for (const rec of this._tiles.values()) {
      if (!this._isAliveRecord(rec) || rec.state === 'fighting') continue;
      rec.slideTimer = durSec;
      rec.reaction = 'slide_glare';
      rec.reactionTimer = durSec;
      rec.dirty = true;
      this._syncTileDom(rec);
    }
    return this;
  }

  /** Organizer Privilege [3]: ● REC RECORD MEETING — stiff forced corporate HR smiles + ● REC badge! */
  setRecordingActive(active) {
    this._recordingActive = Boolean(active);
    for (const rec of this._tiles.values()) {
      rec.recordingActive = this._recordingActive;
      rec.dirty = true;
      this._syncTileDom(rec);
    }
    return this;
  }

  /** Flash molten orange across all webcams when the Keynote GPU Oven detonates! */
  triggerOvenFlash(durationMs = 950) {
    const durSec = durationMs / 1000;
    for (const rec of this._tiles.values()) {
      if (!this._isAliveRecord(rec) || rec.state === 'fighting') continue;
      rec.ovenTimer = durSec;
      rec.reaction = 'shock';
      rec.reactionTimer = Math.max(rec.reactionTimer, 1.3);
      rec.dirty = true;
      this._syncTileDom(rec);
    }
    return this;
  }

  // ---- Directed Cinematic Helpers (@83 Opening, @84 Phase 2, @86 Victory, @87 Defeat) ----
  triggerOpeningWave(beat) {
    // Clear previous pending opening-wave staggered timers so repeated calls are 100% idempotent
    for (const tid of this._waveTimers) clearTimeout(tid);
    this._waveTimers.length = 0;
    const alive = this._getAliveRecords();
    if (beat === 'calm') {
      for (const rec of alive) {
        rec.handRaised = false;
        rec.handQueue = 0;
        rec.speaking = false;
        rec.muted = true;
        rec.reaction = 'idle';
        rec.reactionTimer = 0;
        rec.anim.emptyDesk = false;
        rec.anim.standUpProgress = 0;
        rec.dirty = true;
        this._syncTileDom(rec);
      }
    } else if (beat === 'shock') {
      // Cascading jaw-drop shock wave across every webcam tile!
      alive.forEach((rec, i) => {
        const tid = setTimeout(() => {
          if (!this._isAliveRecord(rec)) return;
          rec.reaction = 'shock';
          rec.reactionTimer = 3.2;
          rec.dirty = true;
          this._syncTileDom(rec);
        }, i * 75);
        this._waveTimers.push(tid);
        this._timers.push(tid);
      });
    } else if (beat === 'hands') {
      // Cascading golden WorkLink raised-hand wave ('1 ✋', '2 ✋', '3 ✋'...) + muted revolt!
      alive.forEach((rec, i) => {
        const tid = setTimeout(() => {
          if (!this._isAliveRecord(rec)) return;
          this.setHandRaised(rec.id, true, i + 1);
          rec.reaction = i % 2 === 0 ? 'angry' : 'shock';
          rec.reactionTimer = 3.4;
          rec.dirty = true;
          this._syncTileDom(rec);
        }, i * 95);
        this._waveTimers.push(tid);
        this._timers.push(tid);
      });
    } else if (beat === 'walkout') {
      // First challenger stands up & storms out of frame to the elevator; others visibly react!
      alive.forEach((rec, i) => {
        const tid = setTimeout(() => {
          if (!this._isAliveRecord(rec)) return;
          if (i < 3) {
            rec.reaction = 'stand_up';
            rec.reactionTimer = i === 0 ? 0 : 2.1;
          } else {
            rec.reaction = 'angry';
            rec.reactionTimer = 2.6;
          }
          rec.dirty = true;
          this._syncTileDom(rec);
        }, i * 110);
        this._waveTimers.push(tid);
        this._timers.push(tid);
      });
    } else if (beat === 'settle') {
      // Settle into combat right rail: #1 fighting (empty chair), #2 has 1 ✋ queued!
      alive.forEach((rec, i) => {
        rec.handRaised = i === 1;
        rec.handQueue = i === 1 ? 1 : 0;
        if (i === 0) {
          this.setEmployeeState(rec.id, 'fighting');
        } else {
          rec.reaction = 'watching';
          rec.reactionTimer = 0;
          rec.anim.emptyDesk = false;
          rec.anim.standUpProgress = 0;
          rec.dirty = true;
          this._syncTileDom(rec);
        }
      });
      this.setLayout('rail');
    }
    return this;
  }

  triggerPhase2Shock(durationMs = 4200) {
    const durSec = durationMs / 1000;
    this._bossPhase = 2;
    this._selfTile.dirty = true;
    for (const rec of this._tiles.values()) {
      if (!this._isAliveRecord(rec)) continue;
      rec.phase2Timer = durSec;
      if (rec.state !== 'fighting') {
        rec.reaction = 'phase2';
        rec.reactionTimer = durSec;
      }
      rec.dirty = true;
      this._syncTileDom(rec);
    }
    return this;
  }

  setTakeoverOrganizer(rawId) {
    const id = normalizeEmployeeId(rawId);
    if (!id || !this._tiles.has(id)) return this;
    this._takeoverId = id;
    this._soloActive = false;
    this._syncSoloDom();
    this.setEmployeeState(id, 'takeover');
    // Move winner to front so they're unmistakable in the gallery
    this._order = [id, ...this._order.filter((x) => x !== id)];
    // Surviving coworkers clap / raise hands for the new CEO!
    let handQ = 1;
    for (const rec of this._tiles.values()) {
      if (rec.id !== id && this._isAliveRecord(rec)) {
        rec.reaction = 'clap';
        rec.reactionTimer = 6.0;
        if (handQ <= 3) {
          rec.handRaised = true;
          rec.handQueue = handQ++;
        }
        rec.dirty = true;
        this._syncTileDom(rec);
      }
    }
    this._rebuildDom();
    this._renderDirtyTiles(true);
    return this;
  }

  setSoloState(active, opts = {}) {
    this._soloActive = Boolean(active);
    if (opts.subtitle) this._soloSubtitle = String(opts.subtitle);
    if (this._soloActive) {
      // Ensure every employee tile is visually dark
      for (const rec of this._tiles.values()) {
        if (rec.state !== 'dark' && rec.state !== 'left') {
          rec.state = 'dark';
          rec.speaking = false;
          rec.handRaised = false;
          rec.handQueue = 0;
          rec.anim.disconnectProgress = 1;
          this._syncTileDom(rec);
        }
      }
    }
    this._syncSoloDom();
    if (this._soloActive && opts.spawnSoloReact) {
      this.spawnSoloReaction(opts.emoji || '👍');
    }
    return this;
  }

  spawnSoloReaction(emoji = '👍') {
    if (!this._soloFloatEl || typeof document === 'undefined') return this;
    const span = document.createElement('span');
    span.className = 'wlt-float-emoji';
    span.textContent = emoji;
    span.style.left = `${44 + Math.random() * 14}%`;
    this._soloFloatEl.appendChild(span);
    const tid = setTimeout(() => {
      if (span.parentNode) span.parentNode.removeChild(span);
    }, 2700);
    this._timers.push(tid);
    return this;
  }

  // ---- Accessors & Avatar Snapshot Bridge ----
  getAvatarDataURL(rawId, size = 64) {
    return getEmployeeAvatarDataURL(rawId, size);
  }

  getAliveCount() {
    let count = 0;
    for (const rec of this._tiles.values()) {
      if (this._isAliveRecord(rec)) count++;
    }
    return count;
  }

  getTotalCount() {
    return this._tiles.size;
  }

  getSnapshot() {
    return {
      layout: this._layout,
      soloActive: this._soloActive,
      aliveCount: this.getAliveCount(),
      totalCount: this.getTotalCount(),
      takeoverId: this._takeoverId,
      bossPhase: this._bossPhase,
      tiles: this._order.map((id) => {
        const r = this._tiles.get(id);
        return {
          id,
          name: r.profile.fullName,
          state: r.state,
          reaction: r.reaction,
          speaking: r.speaking,
          handRaised: r.handRaised,
          handQueue: r.handQueue,
        };
      }),
    };
  }

  // ---- Pure-Sim EventBus Auto-Wiring (src/contracts/events.js) ----
  bindEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return this;
    const on = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    on('run:started', (p = {}) => {
      this.setBossPhase(1);
      this.setSoloState(false);
      this.setHostMuteAll(false);
      this.setRecordingActive(false);
      if (Array.isArray(p.rosterIds) && p.rosterIds.length > 0) {
        this.setRoster(p.rosterIds);
      } else {
        this.setRoster(MAIN_ROSTER_IDS);
      }
      const nemId = p.actingCeoId ?? p.nemesisId ?? p.mutators?.actingCeoId ?? p.mutators?.nemesisId;
      if (nemId) this.setActingCeo(nemId);
    });

    on('wave:started', (p = {}) => {
      const activeId = normalizeEmployeeId(p.employee?.id ?? p.employeeId ?? p.employee);
      if (!activeId) return;
      if (!this._tiles.has(activeId)) this.addParticipant(p.employee || activeId, { animateJoin: true });
      if (p.employee?.isActingCeo || p.isActingCeo) this.setActingCeo(activeId);
      // Reset any previous fighting state to waiting if practice switched
      for (const rec of this._tiles.values()) {
        if (rec.state === 'fighting' && rec.id !== activeId) {
          this.setEmployeeState(rec.id, 'waiting');
        }
        if (rec.handRaised) this.setHandRaised(rec.id, false);
      }
      this.setEmployeeState(activeId, 'fighting');
      // Raise '1 ✋' on the next alive challenger in queue!
      const idx = this._order.indexOf(activeId);
      for (let i = idx + 1; i < this._order.length; i++) {
        const next = this._tiles.get(this._order[i]);
        if (next && this._isAliveRecord(next)) {
          this.setHandRaised(next.id, true, 1);
          break;
        }
      }
    });

    on('emp:dead', (p = {}) => {
      const id = normalizeEmployeeId(p.employeeId ?? p.employee);
      if (id) this.markDefeated(id);
    });
    on('wave:cleared', (p = {}) => {
      const id = normalizeEmployeeId(p.employee?.id ?? p.employeeId);
      if (id) this.markDefeated(id);
    });
    on('employee:defeated', (p = {}) => {
      const id = normalizeEmployeeId(p.employeeId ?? p.id ?? p.employee);
      if (id) this.markDefeated(id);
    });

    on('boss:phase2:start', () => this.triggerPhase2Shock(4400));
    on('boss:phase2', () => this.triggerPhase2Shock(4400));

    on('boss:hit', (p = {}) => {
      if ((p.damage || 0) >= 60) this.reactTiles('cheer', 1100);
    });
    on('boss:staggered', () => this.reactTiles('cheer', 1600));
    on('emp:hit', (p = {}) => {
      if ((p.damage || 0) >= 75 || p.isRollCatch || p.isCounter) {
        this.reactTiles('wince', 1100);
      }
    });
    on('emp:heal:interrupted', () => this.reactTiles('wince', 1400));
    on('emp:parry', () => this.reactTiles('cheer', 1600));
    on('emp:exhausted', () => this.reactTiles('dread', 1200));
    on('boss:grab:slam', () => this.reactTiles('shock', 1500));

    // WorkLink Live Call-Learning & Bait-Breaking (@51 / @11)
    const handleLearning = (p = {}) => {
      const spk = normalizeEmployeeId(p.speakerId ?? p.employeeId);
      if (spk && this._tiles.has(spk) && this._tiles.get(spk).state !== 'fighting') {
        this.setReaction(spk, 'learning', 2800);
        if (!this._mutedByHost) {
          this.setSpeaking(spk, true);
          const tid = setTimeout(() => this.setSpeaking(spk, false), 2200);
          this._timers.push(tid);
        }
      } else {
        const next = this._getAliveRecords().find((r) => r.state === 'waiting');
        if (next) this.setReaction(next.id, 'learning', 2400);
      }
    };
    on('worklink:learning', handleLearning);
    on('worklink:adapt', handleLearning);
    on('worklink:observe', (p = {}) => {
      const next = this._getAliveRecords().find((r) => r.state === 'waiting');
      if (next && next.reaction === 'watching') this.setReaction(next.id, 'learning', 1400);
    });
    const handleFeintBreak = (p = {}) => {
      const target = normalizeEmployeeId(p.speakerId ?? p.employeeId);
      if (target && this._tiles.has(target) && this._tiles.get(target).state !== 'fighting') {
        this.setReaction(target, 'bait_broken', 2200);
      } else {
        this.reactTiles('bait_broken', 1800);
      }
    };
    on('worklink:feinted', handleFeintBreak);
    on('ai:baitBroken', handleFeintBreak);

    // WorkLink Organizer Privileges (@7: Mute All / Share Slide / ● REC)
    on('organizer:mute:start', () => this.setHostMuteAll(true));
    on('organizer:mute:override', (p = {}) => this.setHostMuteAll(false, p.employeeId ?? p.speakerId));
    on('organizer:mute:end', () => this.setHostMuteAll(false));
    on('organizer:slide:start', (p = {}) => this.triggerSlideGlare((p.durationSec || 4.5) * 1000));
    on('organizer:slide:end', () => this.triggerSlideGlare(0));
    on('organizer:record:toggled', (p = {}) => this.setRecordingActive(Boolean(p.recording ?? p.active)));

    // Arena Interactive (Keynote GPU Oven blast!)
    on('arena:interactive', () => this.triggerOvenFlash(950));
    on('nemesis:evicted', () => this.setActingCeo(null));

    on('worklink:tile', (p = {}) => {
      const id = normalizeEmployeeId(p.employeeId ?? p.id);
      if (!id) return;
      if (p.status === 'defeated') this.markDefeated(id);
      else if (p.status === 'fighting' || p.status === 'waiting' || p.status === 'dark') {
        this.setEmployeeState(id, p.status);
      } else if (p.status === 'shocked') {
        this.setReaction(id, 'shock', 2200);
      } else if (p.status === 'speaking') {
        this.setSpeaking(id, true);
      }
    });

    on('dialogue:line', (p = {}) => {
      const spk = normalizeEmployeeId(p.speakerId);
      if (!spk) return;
      this.setSpeaking(spk, true);
      const dur = clamp((String(p.text || '').length * 55) + 900, 1200, 4200);
      const tid = setTimeout(() => this.setSpeaking(spk, false), dur);
      this._timers.push(tid);
    });
    on('voice:start', (p = {}) => {
      const spk = normalizeEmployeeId(p.speakerId ?? p.speaker);
      if (spk) this.setSpeaking(spk, true);
    });
    on('voice:end', (p = {}) => {
      const spk = normalizeEmployeeId(p.speakerId ?? p.speaker);
      if (spk) this.setSpeaking(spk, false);
    });

    on('arena:prop:destroyed', () => this.notifyFurnitureBroken());

    on('meta:secret', (p = {}) => {
      const id = normalizeEmployeeId(p.employeeId ?? p.secretId);
      if (id) this.addParticipant(id, { animateJoin: true, prepend: false });
    });

    on('boss:dead', (p = {}) => {
      const killer = normalizeEmployeeId(p.killerId);
      if (killer) this.setTakeoverOrganizer(killer);
    });

    on('run:ended', (p = {}) => {
      if (p.victory) {
        this.setSoloState(true, { spawnSoloReact: true });
      } else if (p.defeatedBy) {
        this.setTakeoverOrganizer(p.defeatedBy);
      }
    });

    return this;
  }

  // ---- Frame Loop ----
  update(dt = 1 / 60) {
    const safeDt = clamp(Number(dt) || 0, 0, 0.1);
    if (safeDt <= 0) return;

    let anySettledDark = false;
    for (const rec of this._tiles.values()) {
      const res = stepTileAnimation(rec, safeDt);
      if (res === 'settled_dark') {
        anySettledDark = true;
        this._syncTileDom(rec);
      }
    }
    if (this._showSelfView || this._soloActive) {
      stepTileAnimation(this._selfTile, safeDt);
    }

    if (anySettledDark) {
      this._rebuildDom();
      this._emitAliveCount();
      if (this.getAliveCount() === 0 && !this._takeoverId) {
        this.setSoloState(true, { spawnSoloReact: false });
      }
    }

    this._renderDirtyTiles(false);
  }

  // ---- 3D North Jumbotron LED Wall Fast 2D Composite Hook (@2 / @75 / @67) ----
  /**
   * Draws a pixel-faithful 1:1 dark-mode participant tile panel onto ANY Canvas2D
   * context (e.g. the 14m x 6.5m 3D North Penthouse Jumbotron texture).
   * Zero duplicate character painting — blits already-rendered offscreen canvases!
   */
  drawTilesToCanvas(ctx, x, y, w, h, opts = {}) {
    if (!ctx || w <= 4 || h <= 4) return;
    // Make sure canvases have at least 1 painted frame even if mount() wasn't called
    this._renderDirtyTiles(false, 4);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // Matte dark chrome panel
    ctx.fillStyle = WORKLINK_TILE_THEME.bgChrome;
    ctx.fillRect(x, y, w, h);

    if (this._soloActive || (this.getAliveCount() === 0 && !this._takeoverId && this._tiles.size > 0)) {
      // Deadpan solo victory state right on the 3D North Wall (proportionally spaced at any resolution!)
      ctx.fillStyle = '#181818';
      ctx.fillRect(x, y, w, h);
      const cx = x + w * 0.5;
      const cy = y + h * 0.48;
      const titleSz = clamp(Math.round(w * 0.056), 11, 24);
      const subSz = clamp(Math.round(w * 0.036), 9, 15);
      const avR = clamp(Math.round(w * 0.085), 14, 28);

      ctx.fillStyle = '#383838';
      ctx.beginPath();
      ctx.arc(cx, cy - titleSz * 1.45, avR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#d6d6d6';
      ctx.font = `600 ${Math.max(10, Math.round(avR * 0.72))}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('JM', cx, cy - titleSz * 1.45);

      ctx.fillStyle = '#ffffff';
      ctx.font = `600 ${titleSz}px Inter, system-ui, sans-serif`;
      ctx.fillText("You're the only one here.", cx, cy + titleSz * 0.35);
      ctx.fillStyle = '#9e9e9e';
      ctx.font = `400 ${subSz}px Inter, system-ui, sans-serif`;
      ctx.fillText(this._soloSubtitle, cx, cy + titleSz * 1.55);
      ctx.restore();
      return;
    }

    const cols = Math.max(1, opts.cols ?? opts.columns ?? (w >= 210 ? 2 : 1));
    const gap = opts.gap ?? 5;
    const pad = opts.pad ?? 6;
    const includeSelf = Boolean(opts.includeSelfView);
    const maxTiles = opts.maxTiles ?? (cols === 2 ? 8 : 5);
    const showOverflow = opts.showOverflow !== false;

    const ordered = this._getPrioritizedRecords();
    const visible = ordered.slice(0, maxTiles);
    const overflow = ordered.slice(maxTiles);

    const overflowH = (showOverflow && overflow.length > 0) ? 34 : 0;
    const selfH = includeSelf ? Math.round((w - pad * 2) * 0.46) : 0;
    const usableH = Math.max(40, h - pad * 2 - overflowH - selfH);
    const rows = Math.max(1, Math.ceil(visible.length / cols));
    const cellW = (w - pad * 2 - gap * (cols - 1)) / cols;
    const cellH = Math.min(cellW * (9 / 16), (usableH - gap * (rows - 1)) / rows);

    for (let i = 0; i < visible.length; i++) {
      const rec = visible[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const tx = x + pad + col * (cellW + gap);
      const ty = y + pad + row * (cellH + gap);
      this._drawSingleTileOnCanvas(ctx, rec, tx, ty, cellW, cellH);
    }

    if (showOverflow && overflow.length > 0) {
      const oy = y + pad + rows * (cellH + gap) + 14;
      const r = 11;
      const showAvatars = Math.min(2, overflow.length);
      const totalItems = showAvatars + 1;
      const originX = x + w * 0.5 - ((totalItems - 1) * 28) * 0.5;
      for (let i = 0; i < showAvatars; i++) {
        const rec = overflow[i];
        const ax = originX + i * 28;
        ctx.fillStyle = rec.state === 'dark' ? '#242424' : '#383838';
        ctx.beginPath();
        ctx.arc(ax, oy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rec.handRaised ? WORKLINK_TILE_THEME.handBorder : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = rec.handRaised ? 1.8 : 1;
        ctx.stroke();
        ctx.fillStyle = rec.state === 'dark' ? '#666' : '#e5e5e5';
        ctx.font = '600 8.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(rec.profile.initials, ax, oy + 0.5);
      }
      // +N overflow pill
      const px = originX + showAvatars * 28;
      ctx.fillStyle = '#383838';
      ctx.beginPath();
      ctx.arc(px, oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 9px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${overflow.length}`, px, oy + 0.5);
    }

    if (includeSelf && selfH > 24) {
      const sy = y + h - pad - selfH;
      this._drawSingleTileOnCanvas(ctx, this._selfTile, x + pad, sy, w - pad * 2, selfH);
    }

    ctx.restore();
  }

  _drawSingleTileOnCanvas(ctx, rec, tx, ty, tw, th) {
    const isDark = rec.state === 'dark' || rec.state === 'left';
    ctx.save();
    roundRectPath(ctx, tx, ty, tw, th, 5);
    ctx.clip();

    if (isDark) {
      ctx.fillStyle = WORKLINK_TILE_THEME.tileDark;
      ctx.fillRect(tx, ty, tw, th);
      // Kyle dark-state Easter egg: faint cardboard box on empty chair
      if (rec.id === 'emp-13-kyle' && rec.canvas) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(rec.canvas, tx, ty, tw, th);
        ctx.restore();
      }
      const cr = Math.min(16, th * 0.25);
      ctx.fillStyle = WORKLINK_TILE_THEME.avatarDark;
      ctx.beginPath();
      ctx.arc(tx + tw * 0.5, ty + th * 0.44, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a8a8a';
      ctx.font = `600 ${Math.max(8, Math.round(cr * 0.72))}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rec.profile.initials, tx + tw * 0.5, ty + th * 0.45);
    } else if (rec.canvas) {
      ctx.drawImage(rec.canvas, tx, ty, tw, th);
    } else {
      ctx.fillStyle = WORKLINK_TILE_THEME.tileSurface;
      ctx.fillRect(tx, ty, tw, th);
    }

    // Bottom-left authentic dark-mode name pill (with muted/live mic glyph matching DOM 1:1!)
    const fontSize = Math.max(8, Math.min(11, Math.round(th * 0.145)));
    ctx.font = `500 ${fontSize}px Inter, system-ui, sans-serif`;
    const label = rec.profile.name;
    const textW = ctx.measureText(label).width;
    const showMic = !isDark;
    const micSpace = showMic ? 13 : 0;
    const pillW = Math.min(tw - 8, textW + 12 + micSpace);
    const pillH = fontSize + 6;
    const pillX = tx + 4;
    const pillY = ty + th - pillH - 4;
    ctx.fillStyle = WORKLINK_TILE_THEME.namePillBg;
    roundRectPath(ctx, pillX, pillY, pillW, pillH, 3);
    ctx.fill();
    ctx.fillStyle = isDark ? WORKLINK_TILE_THEME.textMuted : '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + 5, pillY + pillH * 0.5 + 0.5);
    if (showMic && pillW >= textW + 20) {
      const mx = pillX + pillW - 7;
      const my = pillY + pillH * 0.5;
      ctx.strokeStyle = rec.speaking ? WORKLINK_TILE_THEME.speakerBorder : '#c8c8c8';
      ctx.lineWidth = 1.1;
      roundRectPath(ctx, mx - 1.8, my - 3.6, 3.6, 5.2, 1.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx, my + 2.4);
      ctx.lineTo(mx, my + 4.1);
      ctx.stroke();
      if (!rec.speaking) {
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(mx - 3.4, my - 3.4);
        ctx.lineTo(mx + 3.4, my + 3.4);
        ctx.stroke();
      }
    }

    // Top-right gold raised hand badge ('1 ✋')
    if (rec.handRaised && !isDark) {
      const badge = `${rec.handQueue || 1} ✋`;
      ctx.font = `700 ${Math.max(8, fontSize - 1)}px Inter, system-ui, sans-serif`;
      const bw = ctx.measureText(badge).width + 10;
      const bh = fontSize + 5;
      ctx.fillStyle = 'rgba(63, 63, 63, 0.94)';
      roundRectPath(ctx, tx + tw - bw - 4, ty + 4, bw, bh, 3);
      ctx.fill();
      ctx.fillStyle = WORKLINK_TILE_THEME.handIcon;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, tx + tw - bw * 0.5 - 4, ty + 4 + bh * 0.5);
    }

    // Top-left LIVE / ACTING CEO / BAITED indicator for Jumbotron canvas tiles
    if (rec.state === 'fighting') {
      ctx.fillStyle = 'rgba(14, 34, 16, 0.88)';
      roundRectPath(ctx, tx + 4, ty + 4, 32, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#7dff5b';
      ctx.font = '700 7.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('LIVE', tx + 20, ty + 10.5);
    } else if (!isDark && rec.isActingCeo) {
      ctx.fillStyle = 'rgba(58, 36, 8, 0.92)';
      roundRectPath(ctx, tx + 4, ty + 4, 56, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#fcd34d';
      ctx.font = '700 7px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ACTING CEO', tx + 32, ty + 10.5);
    } else if (!isDark && rec.reaction === 'bait_broken') {
      ctx.fillStyle = 'rgba(68, 38, 6, 0.92)';
      roundRectPath(ctx, tx + 4, ty + 4, 42, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 7px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BAITED!', tx + 25, ty + 10.5);
    }

    ctx.restore();

    // Tile border (active speaker / hand raised / fighting / takeover / actingCeo / mutedByHost / default)
    let stroke = WORKLINK_TILE_THEME.borderSubtle;
    let lw = 1;
    if (rec.state === 'fighting') {
      stroke = WORKLINK_TILE_THEME.fightingBorder;
      lw = 2;
    } else if (rec.state === 'takeover' || (!isDark && rec.isActingCeo)) {
      stroke = WORKLINK_TILE_THEME.takeoverBorder;
      lw = 2;
    } else if (!isDark && rec.mutedByHost) {
      stroke = '#ef4444';
      lw = 2;
    } else if (rec.handRaised && !isDark) {
      stroke = WORKLINK_TILE_THEME.handBorder;
      lw = 2;
    } else if (rec.speaking && !isDark) {
      stroke = WORKLINK_TILE_THEME.speakerBorder;
      lw = 2;
    }
    ctx.save();
    roundRectPath(ctx, tx + 0.5, ty + 0.5, tw - 1, th - 1, 5);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.restore();
  }

  // ---- Internal Helpers ----
  _isAliveRecord(rec) {
    return rec && rec.state !== 'dark' && rec.state !== 'left' && rec.state !== 'disconnecting';
  }

  _getAliveRecords() {
    const out = [];
    for (const id of this._order) {
      const r = this._tiles.get(id);
      if (this._isAliveRecord(r)) out.push(r);
    }
    return out;
  }

  _getPrioritizedRecords() {
    // Active fighter / takeover first, then raised-hand queue, then alive waiting, then dark
    const list = this._order.map((id) => this._tiles.get(id)).filter(Boolean);
    if (this._layout === 'top' || this._layout === 'grid') return list;
    return list.sort((a, b) => {
      const rank = (r) => {
        if (r.state === 'takeover') return 0;
        if (r.state === 'fighting') return 1;
        if (r.state === 'disconnecting') return 2;
        if (r.handRaised) return 3;
        if (r.speaking) return 4;
        if (r.state === 'waiting') return 5;
        return 6;
      };
      const d = rank(a) - rank(b);
      if (d !== 0) return d;
      return a.profile.order - b.profile.order;
    });
  }

  _emitAliveCount() {
    if (this._onAliveCountChange) {
      try {
        this._onAliveCountChange(this.getAliveCount(), this.getTotalCount());
      } catch { /* ignore */ }
    }
  }

  _syncSoloDom() {
    if (this._rootEl) {
      this._rootEl.dataset.layout = this._soloActive ? 'solo' : this._layout;
    }
    if (this._soloEl) {
      this._soloEl.dataset.active = this._soloActive ? 'true' : 'false';
    }
    if (this._soloSubEl) {
      this._soloSubEl.textContent = this._soloSubtitle;
    }
  }

  _createTileElement(rec) {
    const el = document.createElement('div');
    el.className = 'wlt-tile';
    el.dataset.empId = rec.id;

    const c = document.createElement('canvas');
    c.className = 'wlt-canvas';
    c.width = BG_W;
    c.height = BG_H;
    el.appendChild(c);

    const dark = document.createElement('div');
    dark.className = 'wlt-dark-layer';
    const circle = document.createElement('div');
    circle.className = 'wlt-initials-circle';
    circle.textContent = rec.profile.initials;
    const sub = document.createElement('div');
    sub.className = 'wlt-dark-sub';
    sub.textContent = 'Left the meeting';
    dark.appendChild(circle);
    dark.appendChild(sub);
    el.appendChild(dark);

    const statusPill = document.createElement('div');
    statusPill.className = 'wlt-status-pill';
    const dot = document.createElement('span');
    dot.className = 'wlt-live-dot';
    const statusText = document.createElement('span');
    statusPill.appendChild(dot);
    statusPill.appendChild(statusText);
    el.appendChild(statusPill);

    const handPill = document.createElement('div');
    handPill.className = 'wlt-hand-pill';
    const handNum = document.createElement('span');
    handNum.textContent = '1';
    const handIcon = document.createElement('span');
    handIcon.className = 'wlt-hand-icon';
    handIcon.innerHTML = SVG_HAND;
    handPill.appendChild(handNum);
    handPill.appendChild(handIcon);
    el.appendChild(handPill);

    const namePill = document.createElement('div');
    namePill.className = 'wlt-name-pill';
    const nameText = document.createElement('span');
    nameText.className = 'wlt-name-text';
    nameText.textContent = rec.profile.fullName;
    const mic = document.createElement('span');
    mic.className = 'wlt-mic';
    namePill.appendChild(nameText);
    namePill.appendChild(mic);
    el.appendChild(namePill);

    rec.el = el;
    rec.domCanvas = c;
    rec.domCtx = c.getContext('2d');
    rec.nameEl = nameText;
    rec.micEl = mic;
    rec.handNumEl = handNum;
    rec.statusTextEl = statusText;
    this._syncTileDom(rec);
    return el;
  }

  _syncTileDom(rec) {
    if (!rec.el) return;
    const isDark = rec.state === 'dark' || rec.state === 'left';
    rec.el.dataset.state = rec.state;
    rec.el.dataset.speaking = (!isDark && rec.speaking) ? 'true' : 'false';
    rec.el.dataset.hand = (!isDark && rec.handRaised) ? 'true' : 'false';
    rec.el.dataset.learning = (!isDark && rec.reaction === 'learning') ? 'true' : 'false';
    rec.el.dataset.baited = (!isDark && rec.reaction === 'bait_broken') ? 'true' : 'false';
    rec.el.dataset.mutedHost = (!isDark && rec.mutedByHost) ? 'true' : 'false';
    rec.el.dataset.actingCeo = (!isDark && rec.isActingCeo) ? 'true' : 'false';
    rec.el.dataset.joining = rec.joiningTimer > 0 ? 'true' : 'false';
    rec.el.dataset.kyleDark = (isDark && rec.id === 'emp-13-kyle') ? 'true' : 'false';

    if (rec.handNumEl) rec.handNumEl.textContent = String(rec.handQueue || 1);
    if (rec.micEl) {
      rec.micEl.innerHTML = (rec.speaking && !rec.muted && !rec.mutedByHost) ? SVG_MIC_LIVE : SVG_MIC_MUTED;
    }
    if (rec.nameEl) {
      rec.nameEl.textContent =
        this._layout === 'rail'
          ? rec.profile.name
          : rec.state === 'takeover'
            ? `${rec.profile.fullName} (Organizer)`
            : rec.isActingCeo
              ? `${rec.profile.fullName} (Acting CEO)`
              : rec.profile.fullName;
    }
    if (rec.statusTextEl) {
      if (rec.state === 'fighting') rec.statusTextEl.textContent = 'LIVE · PENTHOUSE';
      else if (rec.state === 'takeover') rec.statusTextEl.textContent = 'NEW CEO';
      else if (rec.mutedByHost) rec.statusTextEl.textContent = 'MUTED BY HOST';
      else if (rec.reaction === 'bait_broken') rec.statusTextEl.textContent = 'BAITED!';
      else if (rec.reaction === 'learning') rec.statusTextEl.textContent = 'ADAPTED';
      else if (rec.isActingCeo) rec.statusTextEl.textContent = 'ACTING CEO';
      else rec.statusTextEl.textContent = '';
    }
  }

  /** As many tiles as fit between his camera and the foot of the column; a laptop's window is low. */
  _railLimit() {
    const height = typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 1080;
    return Math.max(3, Math.min(this._maxVisibleTiles, Math.floor((height - 200) / 90)));
  }

  _rebuildDom() {
    if (!this._gridEl) return;
    this._shownRailLimit = this._railLimit();
    const all = this._getPrioritizedRecords();
    const limit =
      this._layout === 'rail'
        ? this._railLimit()
        : this._layout === 'sidebar2'
          ? 8
          : this._layout === 'top'
            ? 10
            : all.length;

    const visible = all.slice(0, limit);
    this._gridEl.innerHTML = '';

    for (const rec of visible) {
      if (!rec.el) this._createTileElement(rec);
      this._syncTileDom(rec);
      this._gridEl.appendChild(rec.el);
      // Immediately copy current backing frame onto newly attached DOM canvas
      if (rec.domCtx && rec.canvas) {
        rec.domCtx.clearRect(0, 0, BG_W, BG_H);
        rec.domCtx.drawImage(rec.canvas, 0, 0);
      }
    }

    if (this._showSelfView && (this._layout === 'sidebar2' || this._layout === 'grid')) {
      if (!this._selfTile.el) this._createTileElement(this._selfTile);
      this._syncTileDom(this._selfTile);
      this._gridEl.appendChild(this._selfTile.el);
    }

    this._renderOverflowRow(all.slice(limit));
  }

  _renderOverflowRow(overflowList = null) {
    if (!this._overflowEl) return;
    const all = this._getPrioritizedRecords();
    const limit =
      this._layout === 'rail'
        ? this._railLimit()
        : this._layout === 'sidebar2'
          ? 8
          : this._layout === 'top'
            ? 10
            : all.length;
    const rest = overflowList || all.slice(limit);

    if (rest.length === 0) {
      this._overflowEl.dataset.visible = 'false';
      this._overflowEl.innerHTML = '';
      return;
    }

    this._overflowEl.dataset.visible = 'true';
    this._overflowEl.innerHTML = '';
    const previewCount = Math.min(2, rest.length);
    for (let i = 0; i < previewCount; i++) {
      const rec = rest[i];
      const av = document.createElement('div');
      av.className = 'wlt-mini-avatar';
      const isDark = rec.state === 'dark' || rec.state === 'left';
      av.dataset.dark = isDark ? 'true' : 'false';
      av.dataset.hand = (!isDark && rec.handRaised) ? 'true' : 'false';
      av.title = `${rec.profile.fullName} — ${rec.profile.role}`;
      if (!isDark) {
        const url = getEmployeeAvatarDataURL(rec.id, 48);
        if (url) av.style.backgroundImage = `url("${url}")`;
        else av.textContent = rec.profile.initials;
      } else {
        av.textContent = rec.profile.initials;
      }
      this._overflowEl.appendChild(av);
    }

    const badge = document.createElement('div');
    badge.className = 'wlt-overflow-count';
    badge.textContent = `+${rest.length}`;
    this._overflowEl.appendChild(badge);
  }

  _renderDirtyTiles(forceAll = false, budget = 4) {
    let drawn = 0;
    const paintOne = (rec) => {
      if (!rec.canvas || !rec.ctx) return;
      if (!forceAll && !rec.dirty) return;
      if (!forceAll && drawn >= budget) return;
      const isDark = rec.state === 'dark' || rec.state === 'left';
      rec.ctx.clearRect(0, 0, BG_W, BG_H);
      drawWebcamPortrait(rec.ctx, BG_W, BG_H, rec.profile, rec.anim, {
        isTakeover: rec.state === 'takeover',
        isActingCeo: rec.isActingCeo,
        bossPhase: this._bossPhase,
        darkStyle: isDark,
      });
      if (rec.domCtx) {
        rec.domCtx.clearRect(0, 0, BG_W, BG_H);
        rec.domCtx.drawImage(rec.canvas, 0, 0);
      }
      rec.dirty = false;
      drawn++;
    };

    for (const id of this._order) {
      const rec = this._tiles.get(id);
      if (rec) paintOne(rec);
    }
    paintOne(this._selfTile);
  }
}

export function createMeetingTiles(containerEl = null, opts = {}) {
  return new MeetingTilesController(containerEl, opts);
}

export default MeetingTilesController;
