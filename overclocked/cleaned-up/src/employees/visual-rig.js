/**
 * src/employees/visual-rig.js
 * Owner: Session 65 (@65) — Dept 6: Employees
 *
 * Triple-A stylized procedural 3D employee character builder, bespoke outfits & weapons
 * for all 13 Verdant Silicon employees, procedural animation & secondary motion,
 * unmistakable Soulslike combat tells (stamina exhaustion, espresso-flask healing,
 * fake-heal bait, dodge afterimages, parry glints, guard-break shatters, Phase 2 shock,
 * Acting CEO nemesis aura), Chair-Takeover seated pose, and deployable props.
 *
 * Coordinate contract: 1u = 1m, Y-up, feet at y = 0, local forward +Z.
 * Rendering contract: PBR MeshStandardMaterial / MeshPhysicalMaterial under ACESFilmic + IBL.
 */

import * as THREE from 'three';
import { batchStaticSubtree } from '../render/mesh-batcher.js';
import { levelSkinNormals } from '../boss/skin-normals.js';

// ============================================================================
// 1. CANONICAL 13-EMPLOYEE APPEARANCE & PALETTE TABLE
//    Synced 1:1 with @76 (WorkLink portraits), @81 (badges), and @52-@64 (roster).
// ============================================================================

export const EMPLOYEE_APPEARANCES = Object.freeze({
  'emp-01': {
    id: 'emp-01',
    slug: 'emp-01-devon',
    index: 1,
    name: 'Devon',
    title: 'Summer Intern',
    tenure: '2 weeks',
    badgeNumber: '#9482',
    badgeLabel: 'INTERN / TEMP',
    height: 1.72,
    shoulderScale: 0.94,
    build: 'lean',
    skin: 0xd8a684,
    hair: 0x3b2a20,
    hairStyle: 'backwards_cap',
    capColor: 0x00c46a,
    glasses: 'none',
    outfitStyle: 'hoodie',
    primary: 0x262d35,
    secondary: 0x9a8b74,
    accent: 0x10e87a,
    lanyardColor: 0xe6f222,
    shoeColor: 0xe4e8ed,
    weaponClass: 'whip',
    weaponId: 'lanyard_whip',
    offhandId: 'none',
    flaskId: 'cold_brew_cup',
    trailColor: 0x1aff88,
    ghostColor: 0x6bffb8,
    backProp: 'swag_backpack',
    hipProp: 'none',
    neckProp: 'none',
  },
  'emp-02': {
    id: 'emp-02',
    slug: 'emp-02-chloe',
    index: 2,
    name: 'Chloe',
    title: 'UX Designer',
    tenure: '4 months',
    badgeNumber: '#8814',
    badgeLabel: 'DESIGN SYS',
    height: 1.70,
    shoulderScale: 0.90,
    build: 'lean',
    skin: 0xe8bfa0,
    hair: 0x4a2820,
    hairStyle: 'stylus_bun',
    glasses: 'round_tortoise',
    outfitStyle: 'cropped_sweater',
    primary: 0xd8ddd2,
    secondary: 0x282c34,
    accent: 0x00e5ff,
    lanyardColor: 0x10d884,
    shoeColor: 0xedece6,
    weaponClass: 'rapier_buckler',
    weaponId: 'stylus_rapier',
    offhandId: 'tablet_buckler',
    flaskId: 'matcha_cup',
    trailColor: 0x00e5ff,
    ghostColor: 0x70f4ff,
    backProp: 'none',
    hipProp: 'none',
    neckProp: 'none',
  },
  'emp-03': {
    id: 'emp-03',
    slug: 'emp-03-marcus',
    index: 3,
    name: 'Marcus',
    title: 'Growth Hacker',
    tenure: '11 months',
    badgeNumber: '#7701',
    badgeLabel: 'GROWTH // 10X',
    height: 1.78,
    shoulderScale: 1.02,
    build: 'athletic',
    skin: 0xc48a62,
    hair: 0x3a281d,
    hairStyle: 'undercut_earbuds',
    glasses: 'none',
    outfitStyle: 'fleece_vest',
    primary: 0x1e2b42,
    shirtColor: 0x7690aa,
    secondary: 0x232830,
    accent: 0xb8ff1a,
    accentAlt: 0xffa61a,
    lanyardColor: 0x84ff22,
    shoeColor: 0xb8ff1a,
    weaponClass: 'dual_daggers',
    weaponId: 'kpi_dash_blades',
    offhandId: 'kpi_dash_blade_left',
    flaskId: 'shaker_bottle',
    trailColor: 0xffaa1a,
    trailColorL: 0x39ff7a,
    ghostColor: 0xc8ff3b,
    backProp: 'none',
    hipProp: 'smartwatch',
    neckProp: 'none',
  },
  'emp-04': {
    id: 'emp-04',
    slug: 'emp-04-priya',
    index: 4,
    name: 'Priya',
    title: 'DevOps Engineer',
    tenure: '2 years',
    badgeNumber: '#6140',
    badgeLabel: 'SRE // ON-CALL',
    height: 1.72,
    shoulderScale: 0.95,
    build: 'athletic',
    skin: 0x8d5b3e,
    hair: 0x181a20,
    hairStyle: 'high_ponytail',
    glasses: 'none',
    outfitStyle: 'hoodie',
    primary: 0x2e343e,
    secondary: 0x38414b,
    accent: 0x00e0a0,
    lanyardColor: 0x18d87a,
    shoeColor: 0x22262c,
    weaponClass: 'polearm',
    weaponId: 'server_halberd',
    offhandId: 'none',
    flaskId: 'uptime_thermos',
    trailColor: 0x14f0b8,
    ghostColor: 0x36ffd2,
    backProp: 'none',
    hipProp: 'pager',
    neckProp: 'headset',
  },
  'emp-05': {
    id: 'emp-05',
    slug: 'emp-05-toby',
    index: 5,
    name: 'Toby',
    title: 'Product Manager',
    tenure: '3.5 years',
    badgeNumber: '#4912',
    badgeLabel: 'PM // ROADMAP',
    height: 1.78,
    shoulderScale: 1.04,
    build: 'stocky',
    skin: 0xe5b898,
    hair: 0x6a4c36,
    hairStyle: 'side_part_earpiece',
    glasses: 'none',
    outfitStyle: 'crewneck_collar',
    primary: 0x334760,
    shirtColor: 0xeef2f6,
    secondary: 0xb5a285,
    accent: 0x26e878,
    lanyardColor: 0x18c868,
    shoeColor: 0xf0f2f5,
    weaponClass: 'greatshield_spear',
    weaponId: 'sprint_spear',
    offhandId: 'roadmap_greatshield',
    flaskId: 'insulated_tumbler',
    trailColor: 0x32ff88,
    ghostColor: 0x90ffc0,
    backProp: 'none',
    hipProp: 'none',
    neckProp: 'none',
  },
  'emp-06': {
    id: 'emp-06',
    slug: 'emp-06-elena',
    index: 6,
    name: 'Elena',
    title: 'Sr. Graphics Eng',
    tenure: '5 years',
    badgeNumber: '#3308',
    badgeLabel: 'GRAPHICS // KERNEL',
    height: 1.74,
    shoulderScale: 0.94,
    build: 'athletic',
    skin: 0xdfb295,
    hair: 0x241b19,
    hairStyle: 'angled_bob',
    glasses: 'ar_wireframe',
    outfitStyle: 'tech_bomber',
    primary: 0x222834,
    secondary: 0x1c212b,
    accent: 0x00f0c8,
    accentAlt: 0xff4d94,
    lanyardColor: 0x00e6d2,
    shoeColor: 0x28303d,
    weaponClass: 'dual_blades',
    weaponId: 'shader_blade_fragment',
    offhandId: 'shader_blade_vertex',
    flaskId: 'gpubench_canister',
    trailColor: 0xff5599,
    trailColorL: 0x00f5c8,
    ghostColor: 0x00f0ff,
    ghostWireframe: true,
    backProp: 'none',
    hipProp: 'none',
    neckProp: 'none',
  },
  'emp-07': {
    id: 'emp-07',
    slug: 'emp-07-darius',
    index: 7,
    name: 'Darius',
    title: 'Staff Security',
    tenure: '7 years',
    badgeNumber: '#09811',
    badgeLabel: 'SEC // ZERO-TRUST',
    height: 1.80,
    shoulderScale: 1.04,
    build: 'athletic',
    skin: 0x6b442a,
    hair: 0x16181e,
    hairStyle: 'slicked_back',
    glasses: 'rimless_blue',
    outfitStyle: 'tactical_zip',
    primary: 0x1d222b,
    secondary: 0x252b36,
    accent: 0x00e5ff,
    lanyardColor: 0x00d8ff,
    shoeColor: 0x1a1e25,
    weaponClass: 'katana',
    weaponId: 'zerotrust_katana',
    offhandId: 'none',
    flaskId: 'encrypted_canteen',
    trailColor: 0x00e8ff,
    ghostColor: 0x4df0ff,
    backProp: 'none',
    hipProp: 'katana_scabbard',
    neckProp: 'crypto_key_fob',
  },
  'emp-08': {
    id: 'emp-08',
    slug: 'emp-08-sora',
    index: 8,
    name: 'Sora',
    title: 'Principal ML',
    tenure: '9 years',
    badgeNumber: '#1402',
    badgeLabel: 'ML // PRINCIPAL',
    height: 1.75,
    shoulderScale: 0.94,
    build: 'lean',
    skin: 0xe8c7b0,
    hair: 0x232634,
    hairStreak: 0xc8d2e8,
    hairStyle: 'chin_bob',
    glasses: 'ar_violet',
    outfitStyle: 'long_coat',
    primary: 0x262538,
    lapelColor: 0x9b6dff,
    secondary: 0x1e202c,
    accent: 0xa46bff,
    accentAlt: 0x00f0e0,
    lanyardColor: 0x9d68ff,
    shoeColor: 0x222230,
    weaponClass: 'scythe',
    weaponId: 'gradient_scythe',
    offhandId: 'none',
    flaskId: 'holo_vial',
    trailColor: 0xaa66ff,
    ghostColor: 0x7b6dff,
    ghostWireframe: true,
    backProp: 'telemetry_motes',
    hipProp: 'none',
    neckProp: 'none',
  },
  'emp-09': {
    id: 'emp-09',
    slug: 'emp-09-gideon',
    index: 9,
    name: 'Gideon',
    title: 'Distinguished Arch',
    tenure: '12 years',
    badgeNumber: '#01104',
    badgeLabel: '12 YR // ARCH',
    height: 1.80,
    shoulderScale: 1.06,
    build: 'tall',
    skin: 0xc99778,
    hair: 0x9aa2ad,
    hairStyle: 'silver_beard',
    glasses: 'wire_drafting',
    outfitStyle: 'architect_cardigan',
    primary: 0x353b46,
    shirtColor: 0x627082,
    secondary: 0x262a33,
    accent: 0xe8bd4a,
    accentAlt: 0x38ff7a,
    lanyardColor: 0xc4ccd6,
    shoeColor: 0x24262b,
    weaponClass: 'greatsword',
    weaponId: 'wafer_greatsword',
    offhandId: 'none',
    flaskId: 'steel_thermos',
    trailColor: 0xf2c94c,
    ghostColor: 0xffdf7a,
    backProp: 'none',
    hipProp: 'none',
    neckProp: 'wafer_pin',
  },
  'emp-10': {
    id: 'emp-10',
    slug: 'emp-10-maren',
    index: 10,
    name: 'Maren',
    title: 'Co-Founder & Fellow',
    tenure: '16 years',
    badgeNumber: '#001',
    badgeLabel: 'REV 0.1 // #001',
    height: 1.78,
    shoulderScale: 0.98,
    build: 'tall',
    skin: 0xddb094,
    hair: 0x454852,
    hairStreak: 0xd8dee8,
    hairStyle: 'sharp_bun',
    glasses: 'rimless_titanium',
    outfitStyle: 'founder_coat',
    primary: 0xdce2ea,
    shirtColor: 0x1e242e,
    lapelColor: 0x232a34,
    secondary: 0x1b212a,
    accent: 0x3cff7a,
    accentAlt: 0xe8b84c,
    lanyardColor: 0x28e878,
    shoeColor: 0x1e222a,
    weaponClass: 'twin_spear',
    weaponId: 'prototype_twin_spear',
    offhandId: 'maren_split_lance',
    flaskId: 'brass_thermos',
    trailColor: 0x3cff7a,
    trailColorL: 0xff8c38,
    ghostColor: 0x6bffa8,
    backProp: 'none',
    hipProp: 'none',
    neckProp: 'none',
  },
  'emp-11': {
    id: 'emp-11',
    slug: 'emp-11-auditor',
    index: 11,
    name: 'Quinn Hale',
    title: 'Compliance Auditor',
    tenure: 'External',
    badgeNumber: 'AUD-09',
    badgeLabel: 'EXTERNAL AUDIT',
    height: 1.77,
    shoulderScale: 0.98,
    build: 'tall',
    skin: 0xe4baa0,
    hair: 0x636872,
    hairStyle: 'chignon',
    glasses: 'rect_gold',
    outfitStyle: 'audit_blazer',
    primary: 0x282b33,
    lapelColor: 0xd42240,
    secondary: 0x1d2026,
    accent: 0xff2848,
    accentAlt: 0xf0be48,
    lanyardColor: 0xe0203c,
    shoeColor: 0x1b1d22,
    weaponClass: 'hammer_chain',
    weaponId: 'policy_hammer',
    offhandId: 'red_tape_chains',
    flaskId: 'decaf_thermos',
    trailColor: 0xff3050,
    trailColorL: 0xff1a38,
    ghostColor: 0xff5a74,
    backProp: 'none',
    hipProp: 'clipboard_holster',
    neckProp: 'crimson_tie',
  },
  'emp-12': {
    id: 'emp-12',
    slug: 'emp-12-hank',
    index: 12,
    name: 'Hank',
    title: 'Building Ops',
    tenure: '18 years',
    badgeNumber: '#0088',
    badgeLabel: 'OPS // 18 YR',
    height: 1.82,
    shoulderScale: 1.15,
    build: 'stocky',
    skin: 0xcf9b7c,
    hair: 0x6d655e,
    hairStyle: 'facilities_cap_goggles',
    capColor: 0x2d3a4a,
    glasses: 'none',
    outfitStyle: 'hivis_coveralls',
    primary: 0xdff224,
    shirtColor: 0x26354a,
    secondary: 0x243245,
    accent: 0xffb824,
    accentAlt: 0x32f0ff,
    lanyardColor: 0xf0b820,
    shoeColor: 0x3c2c20,
    weaponClass: 'buffer_shield',
    weaponId: 'floor_buffer_hammer',
    offhandId: 'breaker_shield',
    flaskId: 'facility_thermos',
    trailColor: 0xffc830,
    ghostColor: 0xffda60,
    backProp: 'none',
    hipProp: 'tool_belt',
    neckProp: 'none',
  },
  'emp-13': {
    id: 'emp-13',
    slug: 'emp-13-kyle',
    index: 13,
    name: 'Kyle',
    title: 'QA Speedrunner',
    tenure: 'Contractor',
    badgeNumber: 'QA-ANY%',
    badgeLabel: 'CONTRACTOR',
    height: 1.75,
    shoulderScale: 0.96,
    build: 'lean',
    skin: 0xe2b99b,
    hair: 0x332820,
    hairStyle: 'gpu_box_helmet',
    glasses: 'none',
    outfitStyle: 'qa_shorts_tee',
    primary: 0x323842,
    secondary: 0xa49478,
    accent: 0x34ff6e,
    accentAlt: 0x00e8ff,
    lanyardColor: 0xc8ff28,
    shoeColor: 0x3a404a,
    weaponClass: 'dual_keyboards',
    weaponId: 'rgb_keyboard_right',
    offhandId: 'rgb_keyboard_left',
    flaskId: 'crunch_can',
    trailColor: 0x38ff80,
    trailColorL: 0x00e5ff,
    ghostColor: 0x34ff8a,
    backProp: 'none',
    hipProp: 'split_timer',
    neckProp: 'none',
  },
});

const NAME_ALIAS_MAP = {
  devon: 'emp-01', intern: 'emp-01',
  chloe: 'emp-02', ux: 'emp-02',
  marcus: 'emp-03', growth: 'emp-03',
  priya: 'emp-04', devops: 'emp-04', sre: 'emp-04',
  toby: 'emp-05', pm: 'emp-05',
  elena: 'emp-06', graphics: 'emp-06',
  darius: 'emp-07', security: 'emp-07',
  sora: 'emp-08', ml: 'emp-08',
  gideon: 'emp-09', architect: 'emp-09',
  maren: 'emp-10', cofounder: 'emp-10', fellow: 'emp-10',
  quinn: 'emp-11', vera: 'emp-11', auditor: 'emp-11', compliance: 'emp-11',
  hank: 'emp-12', ops: 'emp-12', facilities: 'emp-12',
  kyle: 'emp-13', qa: 'emp-13', boxhead: 'emp-13', speedrunner: 'emp-13',
};

export function resolveEmployeeId(idOrDef) {
  if (!idOrDef) return 'emp-01';
  if (typeof idOrDef === 'number') {
    const idx = Math.max(1, Math.min(13, Math.round(idOrDef)));
    return `emp-${String(idx).padStart(2, '0')}`;
  }
  if (typeof idOrDef === 'object') {
    if (typeof idOrDef.index === 'number' && idOrDef.index >= 1 && idOrDef.index <= 13) {
      return `emp-${String(Math.round(idOrDef.index)).padStart(2, '0')}`;
    }
    if (idOrDef.id) return resolveEmployeeId(idOrDef.id);
    if (idOrDef.name) return resolveEmployeeId(idOrDef.name);
    return 'emp-01';
  }
  const raw = String(idOrDef).trim().toLowerCase();
  const numMatch = raw.match(/emp[-_]?0?(\d{1,2})/);
  if (numMatch) {
    const idx = Math.max(1, Math.min(13, parseInt(numMatch[1], 10)));
    return `emp-${String(idx).padStart(2, '0')}`;
  }
  for (const [alias, canonical] of Object.entries(NAME_ALIAS_MAP)) {
    if (raw.includes(alias)) return canonical;
  }
  const parsed = parseInt(raw, 10);
  if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 13) {
    return `emp-${String(parsed).padStart(2, '0')}`;
  }
  return 'emp-01';
}

// ============================================================================
// 2. PROCEDURAL PBR CANVAS TEXTURE CACHE (ZERO EXTERNAL ASSETS, ZERO PLASTIC)
// ============================================================================

let _sharedTex = null;

function makeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) {
    const noop = () => {};
    const stubCtx = {
      fillStyle: '#808080',
      strokeStyle: '#808080',
      lineWidth: 1,
      font: '12px sans-serif',
      fillRect: noop,
      strokeRect: noop,
      fillText: noop,
      beginPath: noop,
      moveTo: noop,
      lineTo: noop,
      arc: noop,
      bezierCurveTo: noop,
      fill: noop,
      stroke: noop,
      save: noop,
      restore: noop,
      translate: noop,
      rotate: noop,
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
    };
    return [{ width: w, height: h, _isStub: true }, stubCtx];
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function finalizeTexture(canvas, srgb = true, repeatX = 1, repeatY = 1) {
  if (canvas && canvas._isStub) {
    const data = new Uint8Array([160, 160, 160, 255]);
    const dt = new THREE.DataTexture(data, 1, 1);
    dt.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    dt.needsUpdate = true;
    return dt;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function getSharedTextures() {
  if (_sharedTex) return _sharedTex;

  // 1) Woven Fabric Micro-Bump & Roughness
  const [fabC, fabCtx] = makeCanvas(128, 128);
  fabCtx.fillStyle = '#808080';
  fabCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const parity = ((x >> 2) + (y >> 2)) & 1;
      fabCtx.fillStyle = parity ? '#9d9d9d' : '#646464';
      fabCtx.fillRect(x, y, 3, 3);
      fabCtx.fillStyle = parity ? '#565656' : '#aeaeae';
      fabCtx.fillRect(x + 3, y, 1, 4);
    }
  }
  const fabricBump = finalizeTexture(fabC, false, 4, 4);

  // 2) Brushed Titanium / Aluminum Anisotropic Bump
  const [metC, metCtx] = makeCanvas(128, 128);
  metCtx.fillStyle = '#808080';
  metCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y++) {
    const v = 105 + ((y * 37) % 46);
    metCtx.fillStyle = `rgb(${v},${v},${v})`;
    metCtx.fillRect(0, y, 128, 1);
  }
  const metalBrushed = finalizeTexture(metC, false, 2, 2);

  // 3) Iridescent 300mm Silicon Wafer Die-Grid (Gideon + Maren)
  const [wafC, wafCtx] = makeCanvas(256, 256);
  const wg = wafCtx.createLinearGradient(0, 0, 256, 256);
  wg.addColorStop(0.0, '#d9a834');
  wg.addColorStop(0.32, '#f5d76e');
  wg.addColorStop(0.55, '#3ef28a');
  wg.addColorStop(0.78, '#38e4ff');
  wg.addColorStop(1.0, '#e0ac3a');
  wafCtx.fillStyle = wg;
  wafCtx.fillRect(0, 0, 256, 256);
  wafCtx.strokeStyle = 'rgba(12, 22, 18, 0.55)';
  wafCtx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 16) {
    wafCtx.beginPath(); wafCtx.moveTo(i, 0); wafCtx.lineTo(i, 256); wafCtx.stroke();
    wafCtx.beginPath(); wafCtx.moveTo(0, i); wafCtx.lineTo(256, i); wafCtx.stroke();
  }
  wafCtx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let y = 4; y < 256; y += 32) {
    for (let x = 4; x < 256; x += 32) {
      wafCtx.fillRect(x, y, 8, 8);
    }
  }
  const waferAlbedo = finalizeTexture(wafC, true, 1, 1);

  // 4) Toby's Q4 Roadmap Greatshield Texture
  const [rmC, rmCtx] = makeCanvas(256, 512);
  rmCtx.fillStyle = '#18212c';
  rmCtx.fillRect(0, 0, 256, 512);
  rmCtx.strokeStyle = '#38f590';
  rmCtx.lineWidth = 6;
  rmCtx.strokeRect(8, 8, 240, 496);
  rmCtx.fillStyle = '#243446';
  rmCtx.fillRect(14, 14, 228, 62);
  rmCtx.fillStyle = '#4cff94';
  rmCtx.font = 'bold 26px sans-serif';
  rmCtx.fillText('Q4 ROADMAP', 38, 54);
  const cols = ['Q1', 'Q2', 'Q3', 'Q4'];
  rmCtx.font = 'bold 16px monospace';
  cols.forEach((lbl, idx) => {
    const cx = 24 + idx * 54;
    rmCtx.fillStyle = '#8aa0b8';
    rmCtx.fillText(lbl, cx + 12, 102);
    rmCtx.strokeStyle = 'rgba(138,160,184,0.22)';
    rmCtx.lineWidth = 1;
    rmCtx.beginPath(); rmCtx.moveTo(cx, 84); rmCtx.lineTo(cx, 480); rmCtx.stroke();
  });
  const bars = [
    { y: 125, x: 24, w: 120, c: '#28e882', t: 'ALIGNMENT' },
    { y: 175, x: 56, w: 150, c: '#ffb824', t: 'SYNERGY' },
    { y: 225, x: 38, w: 175, c: '#00d8ff', t: 'AI PIVOT' },
    { y: 275, x: 84, w: 140, c: '#ff4868', t: 'BLOCKED' },
    { y: 325, x: 30, w: 196, c: '#38ff90', t: 'SHIP IT' },
    { y: 375, x: 64, w: 145, c: '#ffb824', t: 'OKR SYNC' },
    { y: 425, x: 24, w: 205, c: '#66f2ff', t: 'SCALE 10X' },
  ];
  bars.forEach((b) => {
    rmCtx.fillStyle = b.c;
    rmCtx.fillRect(b.x, b.y, b.w, 28);
    rmCtx.fillStyle = '#0d1218';
    rmCtx.font = 'bold 14px sans-serif';
    rmCtx.fillText(b.t, b.x + 8, b.y + 19);
  });
  const roadmapShield = finalizeTexture(rmC, true, 1, 1);

  // 5) Chloe's Artboard Slate Tablet Buckler (Normal + Low Battery)
  const [tabC, tabCtx] = makeCanvas(256, 256);
  tabCtx.fillStyle = '#121a24';
  tabCtx.fillRect(0, 0, 256, 256);
  tabCtx.strokeStyle = 'rgba(0, 230, 255, 0.25)';
  tabCtx.lineWidth = 1;
  for (let i = 16; i < 256; i += 24) {
    tabCtx.beginPath(); tabCtx.moveTo(i, 0); tabCtx.lineTo(i, 256); tabCtx.stroke();
    tabCtx.beginPath(); tabCtx.moveTo(0, i); tabCtx.lineTo(256, i); tabCtx.stroke();
  }
  tabCtx.strokeStyle = '#00f0ff';
  tabCtx.lineWidth = 4;
  tabCtx.strokeRect(26, 32, 204, 192);
  tabCtx.beginPath();
  tabCtx.moveTo(46, 195);
  tabCtx.bezierCurveTo(60, 50, 195, 210, 210, 65);
  tabCtx.strokeStyle = '#38ff90';
  tabCtx.lineWidth = 5;
  tabCtx.stroke();
  tabCtx.fillStyle = '#ffffff';
  [[26, 32], [230, 32], [26, 224], [230, 224], [128, 128]].forEach(([hx, hy]) => {
    tabCtx.fillRect(hx - 6, hy - 6, 12, 12);
  });
  const tabletScreen = finalizeTexture(tabC, true, 1, 1);

  const [tabLC, tabLCtx] = makeCanvas(256, 256);
  tabLCtx.fillStyle = '#220b10';
  tabLCtx.fillRect(0, 0, 256, 256);
  tabLCtx.strokeStyle = '#ff3048';
  tabLCtx.lineWidth = 8;
  tabLCtx.strokeRect(16, 16, 224, 224);
  tabLCtx.fillStyle = '#ff3048';
  tabLCtx.font = 'bold 26px monospace';
  tabLCtx.fillText('LOW BATTERY', 38, 118);
  tabLCtx.font = 'bold 20px monospace';
  tabLCtx.fillText('2% // SAVE NOW', 44, 158);
  const tabletLowBat = finalizeTexture(tabLC, true, 1, 1);

  // 6) Hank's 480V Main-Panel Breaker Shield
  const [brkC, brkCtx] = makeCanvas(256, 384);
  brkCtx.fillStyle = '#2b313a';
  brkCtx.fillRect(0, 0, 256, 384);
  // HV hazard border top & bottom
  for (let i = -64; i < 320; i += 24) {
    brkCtx.fillStyle = '#f2be1a';
    brkCtx.beginPath();
    brkCtx.moveTo(i, 0); brkCtx.lineTo(i + 12, 0); brkCtx.lineTo(i - 8, 28); brkCtx.lineTo(i - 20, 28);
    brkCtx.fill();
    brkCtx.beginPath();
    brkCtx.moveTo(i, 356); brkCtx.lineTo(i + 12, 356); brkCtx.lineTo(i - 8, 384); brkCtx.lineTo(i - 20, 384);
    brkCtx.fill();
  }
  brkCtx.fillStyle = '#181d24';
  brkCtx.fillRect(22, 42, 212, 296);
  brkCtx.fillStyle = '#f5c222';
  brkCtx.font = 'bold 26px monospace';
  brkCtx.fillText('480V MAIN', 54, 78);
  brkCtx.fillStyle = '#b4c0ce';
  brkCtx.font = 'bold 14px monospace';
  brkCtx.fillText('DANGER HIGH VOLTAGE', 44, 102);
  for (let r = 0; r < 6; r++) {
    const y = 122 + r * 34;
    brkCtx.fillStyle = '#3a424d';
    brkCtx.fillRect(36, y, 184, 24);
    brkCtx.fillStyle = '#101418';
    brkCtx.fillRect(96, y + 4, 64, 16);
    brkCtx.fillStyle = '#d8e0e8';
    brkCtx.font = 'bold 13px monospace';
    brkCtx.fillText(`B${r + 1}`, 44, y + 17);
  }
  const breakerPanel = finalizeTexture(brkC, true, 1, 1);

  // 7) Kyle's Inverted GPU Retail Box Helmet ("VTX 9090 FOUNDRY EDITION — 4X PHANTOM FRAMES")
  const [boxC, boxCtx] = makeCanvas(512, 512);
  boxCtx.fillStyle = '#13181d';
  boxCtx.fillRect(0, 0, 512, 512);
  // Diagonal verdant emerald racing stripes
  boxCtx.fillStyle = '#24d858';
  boxCtx.beginPath();
  boxCtx.moveTo(0, 0); boxCtx.lineTo(512, 0); boxCtx.lineTo(512, 118); boxCtx.lineTo(0, 74);
  boxCtx.fill();
  boxCtx.fillStyle = '#0c1014';
  boxCtx.font = 'bold 34px sans-serif';
  boxCtx.fillText('VERDANT SILICON', 24, 52);
  boxCtx.fillStyle = '#e8f5ee';
  boxCtx.font = 'bold 46px sans-serif';
  boxCtx.fillText('VTX 9090', 28, 178);
  boxCtx.fillStyle = '#38ff7a';
  boxCtx.font = 'bold 26px monospace';
  boxCtx.fillText('FOUNDRY EDITION', 28, 218);
  // Hand-cut crooked eye slits (dark interior + rough cardboard tear rim)
  boxCtx.strokeStyle = '#9c7c52';
  boxCtx.lineWidth = 6;
  boxCtx.fillStyle = '#050708';
  boxCtx.save();
  boxCtx.translate(155, 290); boxCtx.rotate(-0.08);
  boxCtx.fillRect(-52, -24, 104, 48); boxCtx.strokeRect(-52, -24, 104, 48);
  boxCtx.restore();
  boxCtx.save();
  boxCtx.translate(352, 286); boxCtx.rotate(0.06);
  boxCtx.fillRect(-52, -24, 104, 48); boxCtx.strokeRect(-52, -24, 104, 48);
  boxCtx.restore();
  // Bottom spec badge
  boxCtx.fillStyle = '#1d272e';
  boxCtx.fillRect(24, 386, 464, 96);
  boxCtx.strokeStyle = '#38ff7a';
  boxCtx.lineWidth = 4;
  boxCtx.strokeRect(24, 386, 464, 96);
  boxCtx.fillStyle = '#38ff7a';
  boxCtx.font = 'bold 30px monospace';
  boxCtx.fillText('4X PHANTOM FRAMES', 52, 430);
  boxCtx.fillStyle = '#c8d8e4';
  boxCtx.font = 'bold 20px monospace';
  boxCtx.fillText('QA SAMPLE // DO NOT RETAIL', 68, 464);
  const gpuBoxArt = finalizeTexture(boxC, true, 1, 1);

  // 8) Kyle's 65% RGB Mechanical Keyboard Keycap Grid
  const [kbC, kbCtx] = makeCanvas(256, 128);
  kbCtx.fillStyle = '#15181e';
  kbCtx.fillRect(0, 0, 256, 128);
  const rgbRow = ['#00f5ff', '#38ff7a', '#ff4dd2', '#ffe038', '#4d94ff'];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 14; c++) {
      const x = 10 + c * 17;
      const y = 12 + r * 21;
      const w = (r === 4 && c >= 4 && c <= 9) ? 100 : 14;
      if (r === 4 && c > 4 && c <= 9) continue;
      kbCtx.fillStyle = rgbRow[(r + c) % rgbRow.length];
      kbCtx.fillRect(x - 1, y - 1, w + 2, 17);
      kbCtx.fillStyle = '#1e232c';
      kbCtx.fillRect(x + 1, y + 1, w - 2, 13);
    }
  }
  const mechKeyboard = finalizeTexture(kbC, true, 1, 1);

  // 9) Quinn Hale's Policy Binder & Red-Tape Texture
  const [polC, polCtx] = makeCanvas(256, 256);
  polCtx.fillStyle = '#5a1422';
  polCtx.fillRect(0, 0, 256, 256);
  polCtx.strokeStyle = '#e8bd4a';
  polCtx.lineWidth = 8;
  polCtx.strokeRect(14, 14, 228, 228);
  polCtx.fillStyle = '#f2d272';
  polCtx.font = 'bold 26px serif';
  polCtx.fillText('COMPLIANCE', 38, 92);
  polCtx.fillText('POLICY', 72, 128);
  polCtx.font = 'bold 18px monospace';
  polCtx.fillText('VOL. IV // 1400 PP', 32, 174);
  polCtx.fillStyle = '#ff3048';
  polCtx.fillRect(42, 194, 172, 30);
  polCtx.fillStyle = '#ffffff';
  polCtx.font = 'bold 18px monospace';
  polCtx.fillText('VIOLATION', 74, 215);
  const policyBinder = finalizeTexture(polC, true, 1, 1);

  const [rtC, rtCtx] = makeCanvas(256, 64);
  rtCtx.fillStyle = '#d41836';
  rtCtx.fillRect(0, 0, 256, 64);
  rtCtx.fillStyle = '#ffffff';
  rtCtx.font = 'bold 22px monospace';
  rtCtx.fillText('CEASE & DESIST // AUDIT', 6, 40);
  const redTape = finalizeTexture(rtC, true, 4, 1);

  // 10) Hank's Wet Floor Sign
  const [wfC, wfCtx] = makeCanvas(128, 256);
  wfCtx.fillStyle = '#f0c418';
  wfCtx.fillRect(0, 0, 128, 256);
  wfCtx.strokeStyle = '#14161a';
  wfCtx.lineWidth = 8;
  wfCtx.strokeRect(8, 8, 112, 240);
  wfCtx.fillStyle = '#14161a';
  wfCtx.font = 'bold 22px sans-serif';
  wfCtx.fillText('WET', 38, 72);
  wfCtx.fillText('FLOOR', 24, 102);
  wfCtx.font = 'bold 16px monospace';
  wfCtx.fillText('DO NOT', 30, 168);
  wfCtx.fillText('ROLL', 40, 192);
  const wetFloorSign = finalizeTexture(wfC, true, 1, 1);

  // 11) Soft Contact Shadow & Radial Glow Disc
  const [shC, shCtx] = makeCanvas(128, 128);
  const sg = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sg.addColorStop(0.0, 'rgba(0,0,0,0.65)');
  sg.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  sg.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  shCtx.fillStyle = sg;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(shC, true, 1, 1);

  const [glC, glCtx] = makeCanvas(64, 64);
  const gg = glCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  gg.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  gg.addColorStop(0.4, 'rgba(255,255,255,0.65)');
  gg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  glCtx.fillStyle = gg;
  glCtx.fillRect(0, 0, 64, 64);
  const glowDisc = finalizeTexture(glC, true, 1, 1);

  _sharedTex = {
    fabricBump,
    metalBrushed,
    waferAlbedo,
    roadmapShield,
    tabletScreen,
    tabletLowBat,
    breakerPanel,
    gpuBoxArt,
    mechKeyboard,
    policyBinder,
    redTape,
    wetFloorSign,
    contactShadow,
    glowDisc,
  };
  return _sharedTex;
}

function createBadgeTexture(app, revoked = false) {
  const [c, ctx] = makeCanvas(128, 192);
  ctx.fillStyle = '#f2f5f8';
  ctx.fillRect(0, 0, 128, 192);
  const accentHex = '#' + app.accent.toString(16).padStart(6, '0');
  ctx.fillStyle = '#141a20';
  ctx.fillRect(0, 0, 128, 44);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 44, 128, 10);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('VERDANT', 14, 28);
  // Mini silhouette portrait
  ctx.fillStyle = '#d4dce6';
  ctx.fillRect(28, 66, 72, 62);
  ctx.fillStyle = '#' + app.skin.toString(16).padStart(6, '0');
  ctx.beginPath(); ctx.arc(64, 92, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#' + app.primary.toString(16).padStart(6, '0');
  ctx.fillRect(42, 108, 44, 20);
  // Name & badge
  ctx.fillStyle = '#12161c';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(app.name.slice(0, 11).toUpperCase(), 12, 152);
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#4a5568';
  ctx.fillText(app.badgeNumber, 12, 174);
  if (revoked) {
    ctx.save();
    ctx.translate(64, 102);
    ctx.rotate(-0.38);
    ctx.strokeStyle = '#dc1e38';
    ctx.lineWidth = 6;
    ctx.strokeRect(-54, -22, 108, 44);
    ctx.fillStyle = 'rgba(220,30,56,0.18)';
    ctx.fillRect(-54, -22, 108, 44);
    ctx.fillStyle = '#dc1e38';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('REVOKED', -44, 7);
    ctx.restore();
  }
  return finalizeTexture(c, true, 1, 1);
}

// ============================================================================
// 3. MATERIAL HELPERS & SCULPTED GEOMETRY FACTORIES
// ============================================================================

let _activeMatPool = null;

function _pooledMat(key, factory) {
  if (!_activeMatPool) return factory();
  let m = _activeMatPool.get(key);
  if (!m) {
    m = factory();
    _activeMatPool.set(key, m);
  }
  return m;
}

function makeClothMat(color, roughness = 0.72, metalness = 0.06, emissive = 0x000000, emissiveIntensity = 0, unique = false) {
  const build = () => {
    const tex = getSharedTextures();
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      bumpMap: tex.fabricBump,
      bumpScale: 0.008,
      emissive,
      emissiveIntensity,
    });
  };
  return unique ? build() : _pooledMat(`c:${color}:${roughness}:${metalness}:${emissive}:${emissiveIntensity}`, build);
}

function makeMetalMat(color, roughness = 0.26, metalness = 0.88, emissive = 0x000000, emissiveIntensity = 0, unique = false) {
  const build = () => {
    const tex = getSharedTextures();
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      bumpMap: tex.metalBrushed,
      bumpScale: 0.004,
      emissive,
      emissiveIntensity,
    });
  };
  return unique ? build() : _pooledMat(`m:${color}:${roughness}:${metalness}:${emissive}:${emissiveIntensity}`, build);
}

function makeSkinMat(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.56,
    metalness: 0.02,
  });
}

function makeEmissiveMat(color, intensity = 1.6, transparent = false, opacity = 1.0, unique = false) {
  const build = () => new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.22,
    metalness: 0.2,
    transparent,
    opacity,
  });
  return unique ? build() : _pooledMat(`e:${color}:${intensity}:${transparent}:${opacity}`, build);
}

/**
 * A cap of hair (or cloth) whose edge is higher over the forehead than at the temples and the neck, so that forehead,
 * eyebrows and eyes stay free. front / side / back: how far down it reaches there, as a share of half a turn from the top.
 */
function hairCapWithHairline(radius, around, down, front, side, back) {
  const geo = new THREE.SphereGeometry(radius, around, down, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const phi = uv.getX(i) * Math.PI * 2;
    const x = -Math.cos(phi);
    const z = Math.sin(phi); // +1 is where the face looks
    const toFace = Math.min(1, Math.max(0, (z - 0.25) / 0.5));
    const toNeck = Math.min(1, Math.max(0, -z));
    const edge = side + (front - side) * toFace * toFace * (3 - 2 * toFace) + (back - side) * toNeck;
    const theta = (1 - uv.getY(i)) * Math.PI * edge;
    const r = Math.sin(theta);
    nor.setXYZ(i, x * r, Math.cos(theta), z * r);
    pos.setXYZ(i, x * r * radius, Math.cos(theta) * radius, z * r * radius);
  }
  return geo;
}

function createSculptedTorsoGeometry(style, shoulderScale) {
  // LatheGeometry contoured executive torso (waist -> chest -> neck collar)
  const w = 0.165 * shoulderScale;
  const c = 0.215 * shoulderScale;
  let pts;
  if (style === 'hoodie') {
    pts = [
      new THREE.Vector2(0.01, 0.00),
      new THREE.Vector2(w * 1.15, 0.02),
      new THREE.Vector2(w * 1.12, 0.18),
      new THREE.Vector2(c * 1.08, 0.38),
      new THREE.Vector2(c * 1.02, 0.49),
      new THREE.Vector2(0.085, 0.52),
      new THREE.Vector2(0.01, 0.52),
    ];
  } else if (style === 'long_coat' || style === 'founder_coat' || style === 'audit_blazer') {
    pts = [
      new THREE.Vector2(0.01, 0.00),
      new THREE.Vector2(w * 0.96, 0.02),
      new THREE.Vector2(w * 0.90, 0.16),
      new THREE.Vector2(c * 1.04, 0.40),
      new THREE.Vector2(c * 1.06, 0.49),
      new THREE.Vector2(0.075, 0.53),
      new THREE.Vector2(0.01, 0.53),
    ];
  } else {
    pts = [
      new THREE.Vector2(0.01, 0.00),
      new THREE.Vector2(w * 0.98, 0.02),
      new THREE.Vector2(w * 0.94, 0.18),
      new THREE.Vector2(c * 1.02, 0.40),
      new THREE.Vector2(c * 0.98, 0.49),
      new THREE.Vector2(0.075, 0.52),
      new THREE.Vector2(0.01, 0.52),
    ];
  }
  const geo = new THREE.LatheGeometry(pts, 14);
  geo.scale(1.0, 1.0, 0.66); // realistic front-to-back chest depth
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 4. HEAD, HAIR, GLASSES & BESPOKE ACCESSORIES BUILDER
// ============================================================================

function buildHeadAndHair(headGroup, app, refs, mats) {
  // Kyle's iconic inverted VTX 9090 Foundry Edition GPU retail box helmet!
  // Also builds his sculpted QA speedrunner head + glowing glasses UNDERNEATH so when
  // visualFlags.boxKnockedOff triggers at <=30% HP, the box pops cleanly to reveal his face!
  if (app.hairStyle === 'gpu_box_helmet') {
    const tex = getSharedTextures();
    // 1) Underlying sculpted speedrunner head + tousled hair + glowing cyan/emerald glasses
    const underHead = new THREE.Group();
    const uCranium = new THREE.SphereGeometry(0.102, 14, 12);
    uCranium.scale(0.92, 1.10, 0.96);
    const uHeadMesh = new THREE.Mesh(uCranium, mats.skin);
    uHeadMesh.position.set(0, 0.112, 0);
    const uHairMat = makeClothMat(app.hair, 0.78, 0.04);
    const uHair = new THREE.Mesh(new THREE.SphereGeometry(0.108, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), uHairMat);
    uHair.position.set(0, 0.122, -0.005);
    const uGlassMat = makeEmissiveMat(0x28ff9c, 2.0, true, 0.72);
    const uLensL = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.006), uGlassMat);
    uLensL.position.set(0.032, 0.120, 0.098);
    const uLensR = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.006), uGlassMat);
    uLensR.position.set(-0.032, 0.120, 0.098);
    underHead.add(uHeadMesh, uHair, uLensL, uLensR);
    headGroup.add(underHead);
    refs.kyleUnderHead = underHead;

    // 2) Inverted GPU Retail Box Helmet (exact eye-slit alignment at local y = -0.020 & bottom flaps at y = -0.175!)
    const boxW = 0.29;
    const boxH = 0.31;
    const boxD = 0.27;
    const boxMatFront = new THREE.MeshStandardMaterial({
      map: tex.gpuBoxArt,
      roughness: 0.55,
      metalness: 0.08,
    });
    const boxMatSide = makeClothMat(0x161c22, 0.65, 0.05);
    const boxMatTop = makeClothMat(0x22cc54, 0.58, 0.05);
    const boxGeo = new THREE.BoxGeometry(boxW, boxH, boxD);
    // Order: +x, -x, +y, -y, +z(front!), -z
    const boxMesh = new THREE.Mesh(boxGeo, [
      boxMatSide, boxMatSide, boxMatTop, boxMatSide, boxMatFront, boxMatSide,
    ]);
    boxMesh.position.set(0, 0.135, 0.005);
    boxMesh.rotation.z = 0.06; // signature slight speedrunner tilt!
    boxMesh.castShadow = true;
    boxMesh.userData.noBatch = true;
    headGroup.add(boxMesh);
    refs.gpuBoxMesh = boxMesh;

    // Glowing cyan/emerald LED eyes aligned inside the crooked hand-cut eye slits (y = -0.020!)
    const eyeMat = makeEmissiveMat(0x24ff9c, 2.4, false, 1.0, true);
    const eyeGeo = new THREE.BoxGeometry(0.036, 0.014, 0.012);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(0.056, -0.018, 0.138);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(-0.056, -0.022, 0.138);
    boxMesh.add(eyeL, eyeR);
    refs.eyeMat = eyeMat;

    // Cardboard neck flaps hanging from the bottom rim (y = -0.175!)
    const flapMat = makeClothMat(0x8d6e46, 0.85, 0.0);
    const flapGeo = new THREE.BoxGeometry(0.11, 0.06, 0.01);
    [-1, 1].forEach((side) => {
      const f = new THREE.Mesh(flapGeo, flapMat);
      f.position.set(side * 0.105, -0.175, 0.02);
      f.rotation.z = side * 0.34;
      boxMesh.add(f);
    });
    return;
  }

  // Sculpted stylized human head (slightly elongated oval cranium + jaw)
  const skinMat = mats.skin;
  const craniumGeo = new THREE.SphereGeometry(0.108, 16, 14);
  craniumGeo.scale(0.92, 1.12, 0.98);
  // The light comes almost straight from above: without this the lower face is far darker than the neck (as with the boss)
  levelSkinNormals(craniumGeo, { hairline: 0.055, crown: 0.105, down: 0.17, up: 0.5, tilt: 0.04 });
  const headMesh = new THREE.Mesh(craniumGeo, skinMat);
  headMesh.position.set(0, 0.115, 0);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Subtle nose ridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.036, 5), skinMat);
  nose.position.set(0, 0.104, 0.103);
  nose.rotation.x = Math.PI * 0.42;
  headGroup.add(nose);

  // Expressive Eyes & Eyebrow Arcs (flat on headGroup so scleras/irises batch into 1 DC each!)
  const scleraMat = makeClothMat(0xf4f6fa, 0.3, 0.02);
  const irisMat = makeEmissiveMat(app.accent, 0.35);
  const browMat = makeClothMat(app.hair, 0.8, 0.02);
  const eyeGeo = new THREE.SphereGeometry(0.014, 8, 8);
  const irisGeo = new THREE.SphereGeometry(0.0085, 8, 8);
  const browGeo = new THREE.BoxGeometry(0.034, 0.008, 0.012);

  [-1, 1].forEach((s) => {
    const sc = new THREE.Mesh(eyeGeo, scleraMat);
    sc.position.set(s * 0.034, 0.122, 0.091);
    const ir = new THREE.Mesh(irisGeo, irisMat);
    ir.position.set(s * 0.034, 0.122, 0.100);
    headGroup.add(sc, ir);
  });

  const browL = new THREE.Mesh(browGeo, browMat);
  browL.position.set(0.035, 0.144, 0.094);
  const browR = new THREE.Mesh(browGeo, browMat);
  browR.position.set(-0.035, 0.144, 0.094);

  headGroup.add(browL, browR);
  refs.browL = browL;
  refs.browR = browR;
  refs.eyeMat = irisMat;

  // Hair material (pooled so all hair pieces on head batch into 1 DC!)
  const hairMat = makeClothMat(app.hair, 0.72, 0.08);
  const streakMat = app.hairStreak
    ? makeClothMat(app.hairStreak, 0.62, 0.12)
    : hairMat;

  // Base hair cap
  const hairCapGeo = hairCapWithHairline(0.114, 28, 12, 0.44, 0.56, 0.62);
  hairCapGeo.scale(0.95, 1.08, 1.02);
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(0, 0.122, -0.006);
  hairCap.rotation.x = -0.18;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Bespoke hairstyles & headgear
  switch (app.hairStyle) {
    case 'backwards_cap': {
      // Devon: emerald backwards cap + messy front locks
      const capMat = makeClothMat(app.capColor || 0x00c46a, 0.7, 0.05);
      const dome = new THREE.Mesh(hairCapWithHairline(0.118, 28, 10, 0.43, 0.52, 0.52), capMat);
      dome.position.set(0, 0.132, -0.004);
      dome.rotation.x = -0.12;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.014, 0.115), capMat);
      brim.position.set(0, 0.145, -0.125);
      brim.rotation.x = 0.12;
      headGroup.add(dome, brim);
      // Messy front fringe
      for (let i = -2; i <= 2; i++) {
        const lock = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.055, 5), hairMat);
        lock.position.set(i * 0.026, 0.172, 0.088);
        lock.rotation.set(0.85, 0, i * -0.18);
        headGroup.add(lock);
      }
      break;
    }
    case 'stylus_bun': {
      // Chloe: high auburn bun pinned with spare silver stylus!
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), hairMat);
      bun.position.set(0, 0.235, -0.048);
      headGroup.add(bun);
      const pinStylus = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.003, 0.19, 8), makeMetalMat(0xdce4ee, 0.2, 0.92));
      pinStylus.position.set(0, 0.236, -0.048);
      pinStylus.rotation.z = 1.18;
      const pinTip = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.022, 6), makeEmissiveMat(0x00e5ff, 1.8));
      pinTip.position.y = 0.102;
      pinStylus.add(pinTip);
      headGroup.add(pinStylus);
      break;
    }
    case 'undercut_earbuds': {
      // Marcus: high styled swept quiff + oversized white wireless earbuds
      const quiff = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.068, 0.17), hairMat);
      quiff.position.set(0, 0.215, 0.015);
      quiff.rotation.x = -0.14;
      headGroup.add(quiff);
      const budMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.1, emissive: 0x223344, emissiveIntensity: 0.2 });
      [-1, 1].forEach((s) => {
        const bud = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.024, 4, 6), budMat);
        bud.position.set(s * 0.106, 0.102, 0.005);
        bud.rotation.z = s * 0.22;
        headGroup.add(bud);
      });
      break;
    }
    case 'high_ponytail': {
      // Priya: articulated bouncing high ponytail!
      const ponyPivot = new THREE.Group();
      ponyPivot.position.set(0, 0.195, -0.095);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.16, 6, 10), hairMat);
      tail.position.set(0, -0.085, -0.028);
      tail.rotation.x = 0.28;
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 12), makeEmissiveMat(app.accent, 0.9));
      ponyPivot.add(tie, tail);
      headGroup.add(ponyPivot);
      refs.ponytail = ponyPivot;
      break;
    }
    case 'side_part_earpiece': {
      // Toby: neat side part + single-ear comms earpiece
      const part = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), hairMat);
      part.scale.set(1.2, 0.55, 1.3);
      part.position.set(0.015, 0.206, 0.01);
      headGroup.add(part);
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.028, 0.044), makeMetalMat(0x28303a, 0.3, 0.8));
      ep.position.set(0.106, 0.114, 0.014);
      const epLed = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), makeEmissiveMat(0x26e878, 2.0));
      epLed.position.set(0.009, 0, 0.016);
      ep.add(epLed);
      headGroup.add(ep);
      break;
    }
    case 'angled_bob':
    case 'chin_bob': {
      // Elena & Sora: sleek chin-length angled bob panels
      [-1, 1].forEach((s) => {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.165, 0.145), s === 1 ? streakMat : hairMat);
        panel.position.set(s * 0.096, 0.095, -0.008);
        panel.rotation.z = s * -0.10;
        headGroup.add(panel);
      });
      const backBob = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.155, 0.046), hairMat);
      backBob.position.set(0, 0.095, -0.092);
      headGroup.add(backBob);
      break;
    }
    case 'slicked_back': {
      // Darius: sharp slicked-back profile
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.052, 0.19), hairMat);
      crest.position.set(0, 0.208, -0.012);
      crest.rotation.x = -0.12;
      headGroup.add(crest);
      break;
    }
    case 'silver_beard': {
      // Gideon: neat silver hair + sculpted trimmed executive beard!
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 8), hairMat);
      top.scale.set(1.12, 0.58, 1.18);
      top.position.set(0, 0.204, -0.004);
      const beard = new THREE.Mesh(new THREE.SphereGeometry(0.094, 12, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), hairMat);
      beard.scale.set(0.96, 1.05, 1.04);
      beard.position.set(0, 0.088, 0.018);
      headGroup.add(top, beard);
      break;
    }
    case 'sharp_bun':
    case 'chignon': {
      // Maren & Quinn Hale: sleek pulled-back bun/chignon
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), streakMat);
      bun.position.set(0, 0.155, -0.112);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.006, 6, 12), makeMetalMat(app.accent, 0.2, 0.9));
      ring.position.set(0, 0.155, -0.096);
      headGroup.add(bun, ring);
      break;
    }
    case 'facilities_cap_goggles': {
      // Hank: weathered VERDANT FACILITIES cap + flip-down safety goggles!
      const capMat = makeClothMat(app.capColor || 0x2d3a4a, 0.8, 0.04);
      const dome = new THREE.Mesh(hairCapWithHairline(0.12, 28, 10, 0.45, 0.52, 0.52), capMat);
      dome.position.set(0, 0.138, -0.002);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.014, 0.115), capMat);
      brim.position.set(0, 0.152, 0.122);
      brim.rotation.x = 0.06;
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.028, 0.01), makeEmissiveMat(0x28e878, 0.8));
      badge.position.set(0, 0.184, 0.112);
      headGroup.add(dome, brim, badge);

      // Articulated Safety Goggles (rest on brim in P1, pull down over eyes in P2!)
      const goggleGroup = new THREE.Group();
      goggleGroup.position.set(0, 0.175, 0.105);
      const gFrameMat = makeMetalMat(0xf0b820, 0.35, 0.5);
      const gLensMat = new THREE.MeshPhysicalMaterial({
        color: 0x90f5ff, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.6, // no transmission: it draws the whole room twice
        emissive: 0x00c8ff, emissiveIntensity: 0.25,
      });
      [-0.036, 0.036].forEach((gx) => {
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 12), gFrameMat);
        rim.rotation.x = Math.PI * 0.5;
        rim.position.x = gx;
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.025, 12), gLensMat);
        lens.rotation.x = Math.PI * 0.5;
        lens.position.x = gx;
        goggleGroup.add(rim, lens);
      });
      headGroup.add(goggleGroup);
      refs.hankGoggles = goggleGroup;
      break;
    }
    default:
      break;
  }

  // Bespoke Glasses / AR Visors
  if (app.glasses && app.glasses !== 'none') {
    const glassesGroup = new THREE.Group();
    glassesGroup.position.set(0, 0.122, 0.104);
    let frameColor = 0xc8d2de;
    let lensColor = 0xd8f4ff;
    let lensEmissive = 0x000000;
    let lensEmissiveInt = 0.0;
    let isRound = false;

    if (app.glasses === 'round_tortoise') { frameColor = 0x6b4423; isRound = true; }
    else if (app.glasses === 'ar_wireframe') { frameColor = 0x1a222c; lensColor = 0x00f0ff; lensEmissive = 0x00f0c8; lensEmissiveInt = 0.85; }
    else if (app.glasses === 'rimless_blue') { frameColor = 0xa0b4cc; lensColor = 0x80e5ff; lensEmissive = 0x00c8ff; lensEmissiveInt = 0.35; }
    else if (app.glasses === 'ar_violet') { frameColor = 0x352c4a; lensColor = 0xb884ff; lensEmissive = 0x9b64ff; lensEmissiveInt = 0.7; }
    else if (app.glasses === 'wire_drafting') { frameColor = 0xd4b054; isRound = true; }
    else if (app.glasses === 'rect_gold') { frameColor = 0xe8c052; lensColor = 0xffffff; lensEmissive = 0xffffff; lensEmissiveInt = 0.18; }

    const fMat = makeMetalMat(frameColor, 0.24, 0.88);
    const lMat = new THREE.MeshStandardMaterial({
      color: lensColor,
      emissive: lensEmissive,
      emissiveIntensity: lensEmissiveInt,
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: 0.42,
    });
    refs.glassesLensMat = lMat;

    [-0.036, 0.036].forEach((gx) => {
      if (isRound) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0038, 6, 16), fMat);
        rim.position.x = gx;
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 14), lMat);
        lens.position.set(gx, 0, 0.001);
        glassesGroup.add(rim, lens);
      } else {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.028, 0.005), lMat);
        lens.position.x = gx;
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.005, 0.008), fMat);
        topBar.position.set(gx, 0.015, 0.001);
        glassesGroup.add(lens, topBar);
      }
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.005, 0.006), fMat);
    bridge.position.set(0, 0.006, 0.001);
    glassesGroup.add(bridge);
    headGroup.add(glassesGroup);
    refs.glassesGroup = glassesGroup;
  }
}

// ============================================================================
// 5. OUTFIT OVERLAYS, LANYARD & BESPOKE PROPS
// ============================================================================

function buildOutfitAndProps(bones, app, refs, mats, options) {
  const chest = bones.chest;
  const pelvis = bones.pelvis;
  const s = app.shoulderScale;

  // Outfit-specific silhouettes (coat tails, lapels, vests, hoodie hood, hi-vis stripes)
  if (app.outfitStyle === 'hoodie') {
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.044, 8, 14, Math.PI * 1.15), mats.primary);
    hood.position.set(0, 0.48, -0.05);
    hood.rotation.set(0.45, Math.PI * 0.92, 0);
    chest.add(hood);
    // Emerald hoodie drawstrings
    const strMat = makeEmissiveMat(app.accent, 0.6);
    [-0.036, 0.036].forEach((sx) => {
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 5), strMat);
      str.position.set(sx, 0.40, 0.135);
      chest.add(str);
    });
  } else if (app.outfitStyle === 'fleece_vest') {
    // Marcus: crisp rolled-sleeve shirt collar + quilted vest ridge bars
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.102, 0.06, 10), makeClothMat(app.shirtColor || 0x7690aa));
    collar.position.set(0, 0.50, 0);
    chest.add(collar);
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.46, 0.012), makeEmissiveMat(app.accent, 0.7));
    zip.position.set(0, 0.25, 0.142);
    chest.add(zip);
  } else if (app.outfitStyle === 'crewneck_collar') {
    // Toby: crisp white shirt collar peeking above navy sweater
    const wCollar = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.02, 6, 12), makeClothMat(0xf0f4f8, 0.65));
    wCollar.position.set(0, 0.50, 0.008);
    wCollar.rotation.x = Math.PI * 0.5;
    chest.add(wCollar);
  } else if (app.outfitStyle === 'tech_bomber' || app.outfitStyle === 'tactical_zip') {
    // Elena & Darius: glowing high-tech seam piping along shoulders & collar!
    const pipeMat = makeEmissiveMat(app.accent, 1.4);
    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.01, 6, 14), pipeMat);
    collarRing.position.set(0, 0.505, 0);
    collarRing.rotation.x = Math.PI * 0.5;
    chest.add(collarRing);
    [-1, 1].forEach((side) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.36, 0.016), pipeMat);
      stripe.position.set(side * 0.15 * s, 0.28, 0.115);
      stripe.rotation.z = side * -0.14;
      chest.add(stripe);
    });
  } else if (app.outfitStyle === 'long_coat' || app.outfitStyle === 'founder_coat' || app.outfitStyle === 'audit_blazer') {
    // Sora, Maren, Quinn Hale: dramatic tailored lapels + animated flowing coat tail skirt!
    const lapelMat = app.lapelColor ? makeClothMat(app.lapelColor, 0.45, 0.25) : makeMetalMat(0xd0d8e2, 0.3, 0.7);
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.26, 0.018), lapelMat);
      lapel.position.set(side * 0.058, 0.37, 0.132);
      lapel.rotation.z = side * -0.24;
      chest.add(lapel);
    });
    // Articulated coat tail behind pelvis (swings dynamically with speed!)
    const coatTail = new THREE.Group();
    coatTail.position.set(0, -0.02, -0.095);
    const tailLen = app.outfitStyle === 'audit_blazer' ? 0.30 : 0.52;
    const backFlap = new THREE.Mesh(new THREE.BoxGeometry(0.34 * s, tailLen, 0.026), mats.primary);
    backFlap.position.set(0, -tailLen * 0.5, 0);
    backFlap.castShadow = true;
    const trimBar = new THREE.Mesh(new THREE.BoxGeometry(0.345 * s, 0.024, 0.03), makeEmissiveMat(app.accent, 1.0));
    trimBar.position.set(0, -tailLen + 0.02, 0);
    coatTail.add(backFlap, trimBar);
    pelvis.add(coatTail);
    refs.coatTail = coatTail;
  } else if (app.outfitStyle === 'hivis_coveralls') {
    // Hank: bright reflective silver safety stripes on hi-vis neon vest!
    const reflMat = makeMetalMat(0xe8f2ff, 0.14, 0.95, 0x88b4cc, 0.35);
    [0.14, 0.30].forEach((ry) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.205 * s, 0.205 * s, 0.042, 14, 1, true), reflMat);
      band.scale.set(1.0, 1.0, 0.69);
      band.position.y = ry;
      chest.add(band);
    });
  } else if (app.outfitStyle === 'architect_cardigan') {
    // Gideon: inner slate shirt V + gold lapel pin
    const innerV = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.02), makeClothMat(app.shirtColor || 0x627082));
    innerV.position.set(0, 0.38, 0.128);
    chest.add(innerV);
  }

  // Neck props
  if (app.neckProp === 'headset') {
    // Priya's SRE headset draped around neck
    const hsMat = makeMetalMat(0x1f242c, 0.35, 0.7);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.012, 6, 12, Math.PI * 1.4), hsMat);
    band.position.set(0, 0.49, 0.01);
    band.rotation.x = Math.PI * 0.42;
    [-0.088, 0.088].forEach((ex) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.024, 10), hsMat);
      cup.rotation.z = Math.PI * 0.5;
      cup.position.set(ex, 0.47, 0.07);
      chest.add(cup);
    });
    chest.add(band);
  } else if (app.neckProp === 'crimson_tie') {
    // Quinn Hale's razor-sharp crimson tie
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.28, 0.014), makeClothMat(0xc81834, 0.45, 0.1));
    tie.position.set(0, 0.33, 0.142);
    chest.add(tie);
  } else if (app.neckProp === 'wafer_pin') {
    // Gideon's 12-year iridescent silicon wafer lapel pin
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 12), new THREE.MeshStandardMaterial({
      map: getSharedTextures().waferAlbedo, roughness: 0.2, metalness: 0.85, emissive: 0xe8bd4a, emissiveIntensity: 0.4,
    }));
    pin.rotation.x = Math.PI * 0.5;
    pin.position.set(0.075, 0.39, 0.145);
    chest.add(pin);
  }

  // Back props
  if (app.backProp === 'swag_backpack') {
    // Devon's bulging Onboarding Swag Backpack + rolled emerald welcome poster!
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.15), makeClothMat(0x1f2832, 0.78));
    pack.position.set(0, 0.28, -0.17);
    pack.castShadow = true;
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.05), makeClothMat(0x2d3a46, 0.75));
    pocket.position.set(0, -0.08, -0.09);
    const poster = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 10), makeEmissiveMat(0x20e878, 0.55));
    poster.position.set(0.11, 0.17, -0.02);
    poster.rotation.z = -0.28;
    pack.add(pocket, poster);
    chest.add(pack);
    refs.swagBackpack = pack;
  } else if (app.backProp === 'telemetry_motes') {
    // Sora's 3 orbiting ML WorkLink confidence telemetry motes — SINGLE 1-DC InstancedMesh!
    const motePivot = new THREE.Group();
    motePivot.position.set(0, 0.42, 0);
    const moteGeo = new THREE.OctahedronGeometry(0.042, 0);
    const moteMat = makeEmissiveMat(0xa46bff, 2.0, false, 1.0, true);
    const moteInst = new THREE.InstancedMesh(moteGeo, moteMat, 3);
    moteInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    moteInst.frustumCulled = false;
    motePivot.add(moteInst);
    chest.add(motePivot);
    refs.motePivot = motePivot;
    refs.telemetryMoteInst = moteInst;
    refs.telemetryMoteMat = moteMat;
  }

  // Hip props
  if (app.hipProp === 'pager') {
    // Priya's blinking on-call hip pager (flashes bright crimson during pager_stun!)
    const pager = new THREE.Group();
    pager.position.set(-0.185 * s, 0.04, 0.04);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, 0.032), makeMetalMat(0x1a1e24, 0.4, 0.6));
    const ledMat = makeEmissiveMat(0x00ff99, 1.4);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.012), ledMat);
    led.position.set(0, 0.012, 0.016);
    pager.add(body, led);
    pelvis.add(pager);
    refs.pagerLedMat = ledMat;
    refs.pagerGroup = pager;
  } else if (app.hipProp === 'katana_scabbard') {
    // Darius's magnetic matte-carbon scabbard on left hip
    const scabbard = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.045, 0.96), makeMetalMat(0x181c24, 0.3, 0.78));
    scabbard.position.set(0.19 * s, 0.02, -0.06);
    scabbard.rotation.set(0.32, 0.14, 0);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.012, 0.88), makeEmissiveMat(0x00e5ff, 1.5));
    strip.position.y = 0.024;
    scabbard.add(strip);
    pelvis.add(scabbard);
  } else if (app.hipProp === 'clipboard_holster') {
    // Quinn Hale's leather legal clipboard holster
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.22, 0.16), makeClothMat(0x4a241c, 0.65));
    board.position.set(0.19 * s, -0.02, 0.02);
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.13), new THREE.MeshStandardMaterial({ color: 0xf4f0e0, roughness: 0.9 }));
    board.add(paper);
    pelvis.add(board);
    refs.clipboardProp = board;
  } else if (app.hipProp === 'tool_belt') {
    // Hank's heavy leather tool belt + brass master keyring + walkie-talkie
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215 * s, 0.215 * s, 0.065, 14), makeClothMat(0x4a301e, 0.7));
    belt.scale.set(1, 1, 0.72);
    belt.position.y = 0.02;
    const keyring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 6, 12), makeMetalMat(0xf0c238, 0.25, 0.92));
    keyring.position.set(0.21 * s, -0.04, 0.06);
    const radio = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.042), makeMetalMat(0x1b2026, 0.4, 0.5));
    radio.position.set(-0.21 * s, 0.02, 0.04);
    pelvis.add(belt, keyring, radio);
  } else if (app.hipProp === 'split_timer') {
    // Kyle's clipped speedrun split-timer stopwatch on hip
    const timer = new THREE.Group();
    timer.position.set(-0.185 * s, 0.02, 0.06);
    const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.072, 0.026), makeMetalMat(0x20262e, 0.35, 0.7));
    const screenMat = makeEmissiveMat(0x28ff78, 1.8);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.034, 0.01), screenMat);
    screen.position.set(0, 0.008, 0.014);
    timer.add(caseMesh, screen);
    pelvis.add(timer);
    refs.splitTimerMat = screenMat;
  }

  // Swinging Pendulum Verdant Silicon Lanyard & Badge
  const lanyardPivot = new THREE.Group();
  lanyardPivot.position.set(0, 0.47, 0.135);
  const strapMat = makeEmissiveMat(app.lanyardColor, 0.45);
  const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.21, 0.005), strapMat);
  strapL.position.set(-0.026, -0.10, 0);
  strapL.rotation.z = -0.14;
  const strapR = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.21, 0.005), strapMat);
  strapR.position.set(0.026, -0.10, 0);
  strapR.rotation.z = 0.14;
  const badgeTex = (options && typeof options.getBadgeTexture === 'function')
    ? options.getBadgeTexture(app.id, false)
    : createBadgeTexture(app, false);
  const badgeMat = new THREE.MeshStandardMaterial({
    map: badgeTex,
    roughness: 0.32,
    metalness: 0.15,
    emissive: app.accent,
    emissiveIntensity: 0.12,
  });
  const badgeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.105, 0.008), badgeMat);
  badgeMesh.position.set(0, -0.24, 0.005);
  lanyardPivot.add(strapL, strapR, badgeMesh);
  if (app.neckProp === 'crypto_key_fob') {
    const keyFob = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.048, 0.008), makeEmissiveMat(0x00f0ff, 2.0));
    keyFob.position.set(0.046, -0.22, 0.006);
    lanyardPivot.add(keyFob);
  }
  chest.add(lanyardPivot);
  refs.lanyardPivot = lanyardPivot;
  refs.badgeMesh = badgeMesh;
  refs.badgeMat = badgeMat;

  // Acting CEO Nemesis Visual Upgrade (hidden until visualFlags.isActingCeo === true!)
  const nemesisGroup = new THREE.Group();
  nemesisGroup.visible = false;
  const crownGeo = new THREE.TorusGeometry(0.115, 0.01, 6, 6);
  const crownMat = makeEmissiveMat(0xffd24c, 2.4);
  const crown = new THREE.Mesh(crownGeo, crownMat);
  crown.position.set(0, 0.31, 0);
  crown.rotation.x = Math.PI * 0.5;
  bones.head.add(nemesisGroup);
  nemesisGroup.add(crown);
  refs.nemesisCrown = nemesisGroup;

  // Bespoke Flask / Beverage Prop (attached to left hand, visible during heal / fake_heal!)
  const flaskGroup = buildFlaskProp(app);
  flaskGroup.visible = false;
  bones.handL.add(flaskGroup);
  refs.flaskGroup = flaskGroup;

  // Devon's emergency Smartphone prop (for Phase 2 Shock recording!)
  if (app.id === 'emp-01') {
    const phone = new THREE.Group();
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.135, 0.012), makeMetalMat(0x181c22, 0.25, 0.85));
    const pScr = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.118, 0.005), makeEmissiveMat(0x44f0ff, 1.8));
    pScr.position.z = 0.006;
    phone.add(pBody, pScr);
    phone.position.set(0, 0.06, 0.05);
    phone.visible = false;
    bones.handL.add(phone);
    refs.devonPhone = phone;
  }
}

function buildFlaskProp(app) {
  const g = new THREE.Group();
  g.position.set(0.02, 0.03, 0.06);
  const isCup = app.flaskId === 'cold_brew_cup' || app.flaskId === 'matcha_cup';
  const isCan = app.flaskId === 'crunch_can';
  if (isCup) {
    const cupMat = new THREE.MeshStandardMaterial({
      color: app.flaskId === 'matcha_cup' ? 0x90e898 : 0xc69868,
      roughness: 0.25,
      metalness: 0.05,
      emissive: app.flaskId === 'matcha_cup' ? 0x38ff7a : 0xffaa30,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.88,
    });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.032, 0.14, 12), cupMat);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.016, 12), new THREE.MeshStandardMaterial({ color: 0xf4f8fa, roughness: 0.3 }));
    lid.position.y = 0.072;
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.11, 6), makeEmissiveMat(0x18f078, 1.2));
    straw.position.set(0.008, 0.11, 0);
    straw.rotation.z = -0.14;
    g.add(cup, lid, straw);
  } else if (isCan) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.135, 12), makeMetalMat(0x28ff6a, 0.22, 0.82, 0x18e058, 0.7));
    g.add(can);
  } else {
    const color = app.flaskId === 'brass_thermos' ? 0xd4a448
      : app.flaskId === 'insulated_tumbler' ? 0x5aa888
      : app.flaskId === 'holo_vial' ? 0xb484ff
      : 0x38424d;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.040, 0.18, 12), makeMetalMat(color, 0.28, 0.82, 0xffaa28, 0.45));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.045, 12), makeMetalMat(0xd8e0e8, 0.22, 0.9));
    cap.position.y = 0.105;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.006, 6, 14), makeEmissiveMat(0xffb830, 2.0));
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.035;
    g.add(body, cap, ring);
  }
  return g;
}

// ============================================================================
// 6. ALL 13 BESPOKE WEAPON SYSTEMS (WITH BLADE BASE/TIP TRAIL MARKERS!)
// ============================================================================

function addTrailMarkers(parent, basePos, tipPos) {
  const base = new THREE.Object3D();
  base.position.copy(basePos);
  const tip = new THREE.Object3D();
  tip.position.copy(tipPos);
  parent.add(base, tip);
  return { base, tip };
}

function buildWeaponsForEmployee(app, bones, refs) {
  const tex = getSharedTextures();
  const rSock = bones.weaponSocketR;
  const lSock = bones.weaponSocketL;

  switch (app.id) {
    case 'emp-01': {
      // Devon: Retractable 3-Segment Neon-Emerald Lanyard Whip + Heavy Glowing Badge Buckle
      const whipRoot = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.14, 10), makeMetalMat(0x28323c, 0.35, 0.7));
      handle.rotation.x = Math.PI * 0.5;
      whipRoot.add(handle);

      const segs = [];
      const cordMat = makeEmissiveMat(0x18ff7a, 1.5);
      let prev = whipRoot;
      for (let i = 0; i < 3; i++) {
        const segPivot = new THREE.Group();
        segPivot.position.set(0, 0, i === 0 ? 0.07 : 0.44);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.44, 6), cordMat);
        cord.rotation.x = Math.PI * 0.5;
        cord.position.z = 0.22;
        segPivot.add(cord);
        prev.add(segPivot);
        segs.push(segPivot);
        prev = segPivot;
      }
      // Oversized glowing INTERN / TEMP carabiner badge weight at tip
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 0.19), makeEmissiveMat(0xe8ff28, 1.4));
      buckle.position.z = 0.46;
      const clip = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 10), makeMetalMat(0xdce6f0, 0.2, 0.92));
      clip.position.z = 0.35;
      prev.add(clip, buckle);
      rSock.add(whipRoot);
      refs.whipSegments = segs;
      refs.trailR = addTrailMarkers(prev, new THREE.Vector3(0, 0, 0.10), new THREE.Vector3(0, 0, 0.55));
      break;
    }

    case 'emp-02': {
      // Chloe: Right = 'Bezier Foil' Stylus Rapier (nib shifts cyan->amber->crimson on greed!)
      const foil = new THREE.Group();
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.22, 10), makeMetalMat(0x283038, 0.3, 0.8));
      grip.rotation.x = Math.PI * 0.5;
      const guard = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.01, 6, 14), makeMetalMat(0xdce4ee, 0.2, 0.92));
      guard.position.z = 0.11;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.024, 1.05, 10), makeMetalMat(0xe2e8f0, 0.22, 0.9));
      shaft.rotation.x = Math.PI * 0.5;
      shaft.position.z = 0.64;
      const nibMat = makeEmissiveMat(0x00e5ff, 2.2);
      const nib = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.18, 8), nibMat);
      nib.rotation.x = Math.PI * 0.5;
      nib.position.z = 1.24;
      // Floating Bezier anchor squares along blade
      const anchorGeo = new THREE.BoxGeometry(0.032, 0.032, 0.032);
      const a1 = new THREE.Mesh(anchorGeo, nibMat);
      a1.position.set(0, 0.05, 0.72);
      const a2 = new THREE.Mesh(anchorGeo, nibMat);
      a2.position.set(0, -0.05, 0.98);
      foil.add(grip, guard, shaft, nib, a1, a2);
      rSock.add(foil);
      refs.chloeNibMat = nibMat;
      refs.chloeAnchors = [a1, a2];
      refs.trailR = addTrailMarkers(foil, new THREE.Vector3(0, 0, 0.55), new THREE.Vector3(0, 0, 1.32));

      // Left = 'Artboard Slate' Tablet Buckler
      const buckler = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.028), makeMetalMat(0x28303a, 0.28, 0.85));
      const scrMat = new THREE.MeshStandardMaterial({
        map: tex.tabletScreen,
        emissive: 0x00e5ff,
        emissiveMap: tex.tabletScreen,
        emissiveIntensity: 0.9,
        roughness: 0.15,
        metalness: 0.1,
      });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.48), scrMat);
      scr.position.z = 0.016;
      buckler.add(frame, scr);
      buckler.position.set(0.06, 0.02, 0.10);
      buckler.rotation.y = Math.PI * 0.45;
      lSock.add(buckler);
      refs.tabletScrMat = scrMat;
      refs.shieldGroup = buckler;
      break;
    }

    case 'emp-03': {
      // Marcus: Twin Angled 'KPI Growth-Arrow' Dash Blades (amber right, holo-green left)
      const buildArrowBlade = (color) => {
        const g = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8), makeMetalMat(0x1f252e, 0.3, 0.8));
        hilt.rotation.x = Math.PI * 0.5;
        // Hockey-stick chevron shaft + glowing arrow head
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.075, 0.58), makeMetalMat(0x2a3442, 0.25, 0.88));
        shaft.position.set(0, 0.03, 0.35);
        shaft.rotation.x = -0.14;
        const edgeMat = makeEmissiveMat(color, 2.0);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.025, 0.62), edgeMat);
        edge.position.set(0, 0.072, 0.36);
        edge.rotation.x = -0.14;
        const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.22, 4), edgeMat);
        arrowHead.rotation.x = Math.PI * 0.45;
        arrowHead.scale.set(0.35, 1.0, 1.0);
        arrowHead.position.set(0, 0.08, 0.72);
        g.add(hilt, shaft, edge, arrowHead);
        return { g, edgeMat };
      };
      const rightB = buildArrowBlade(0xffaa1a);
      const leftB = buildArrowBlade(0x38ff7a);
      rSock.add(rightB.g);
      lSock.add(leftB.g);
      refs.trailR = addTrailMarkers(rightB.g, new THREE.Vector3(0, 0.02, 0.22), new THREE.Vector3(0, 0.08, 0.84));
      refs.trailL = addTrailMarkers(leftB.g, new THREE.Vector3(0, 0.02, 0.22), new THREE.Vector3(0, 0.08, 0.84));
      break;
    }

    case 'emp-04': {
      // Priya: 1U Server-Rack Halberd (aluminum rails, copper/emerald blade head, blinking LEDs, cyan fiber)
      const halb = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.05, 10), makeMetalMat(0xc4cdd8, 0.28, 0.88));
      pole.rotation.x = Math.PI * 0.5;
      pole.position.z = 0.45;
      // 1U Server Chassis Axe Head
      const bladeBox = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.34, 0.46), makeMetalMat(0x28303a, 0.25, 0.85));
      bladeBox.position.set(0, 0.14, 1.24);
      const copperEdge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.38, 0.12), makeMetalMat(0xdc8238, 0.22, 0.92, 0x20f0a0, 0.65));
      copperEdge.position.set(0, 0.14, 1.46);
      const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.32, 4), makeEmissiveMat(0x14f0b8, 1.8));
      spearTip.rotation.x = Math.PI * 0.5;
      spearTip.position.set(0, 0, 1.62);
      // Status LEDs on server blade
      const ledMat = makeEmissiveMat(0x28ff78, 2.4);
      for (let i = 0; i < 4; i++) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.022), ledMat);
        led.position.set(0, 0.04 + i * 0.068, 1.12);
        halb.add(led);
      }
      // Coiled cyan fiber cable around shaft
      const cable = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 6, 12), makeEmissiveMat(0x00e5ff, 1.4));
      cable.position.set(0, 0, 0.85);
      halb.add(pole, bladeBox, copperEdge, spearTip, cable);
      rSock.add(halb);
      refs.serverLedMat = ledMat;
      refs.trailR = addTrailMarkers(halb, new THREE.Vector3(0, 0, 1.0), new THREE.Vector3(0, 0.14, 1.74));
      break;
    }

    case 'emp-05': {
      // Toby: Right = Telescoping 'Sprint Spear' (extends during shield_poke!)
      const spear = new THREE.Group();
      const baseShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 1.15, 10), makeMetalMat(0xb8c4d2, 0.25, 0.88));
      baseShaft.rotation.x = Math.PI * 0.5;
      baseShaft.position.z = 0.28;
      const telePart = new THREE.Group();
      const innerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.85, 8), makeMetalMat(0xe2e8f0, 0.2, 0.92));
      innerShaft.rotation.x = Math.PI * 0.5;
      innerShaft.position.z = 1.08;
      const laserTip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.28, 6), makeEmissiveMat(0x28ff78, 2.2));
      laserTip.rotation.x = Math.PI * 0.5;
      laserTip.position.z = 1.62;
      telePart.add(innerShaft, laserTip);
      spear.add(baseShaft, telePart);
      rSock.add(spear);
      refs.sprintSpearTele = telePart;
      refs.trailR = addTrailMarkers(telePart, new THREE.Vector3(0, 0, 0.95), new THREE.Vector3(0, 0, 1.75));

      // Left = Massive Curved Frosted-Glass & Aluminum 'Q4 Roadmap Greatshield' + 4 physical neon sticky notes!
      const shield = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.32, 0.065), makeMetalMat(0x98a6b8, 0.28, 0.82));
      const faceMat = new THREE.MeshStandardMaterial({
        map: tex.roadmapShield,
        emissive: 0x24e878,
        emissiveMap: tex.roadmapShield,
        emissiveIntensity: 0.55,
        roughness: 0.22,
        metalness: 0.2,
      });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.70, 1.24), faceMat);
      face.position.z = 0.035;
      shield.add(body, face);

      // 6 Neon Sticky Notes in a SINGLE 1-DC InstancedMesh (synced 1:1 to shieldStickyNotes 0..6!)
      const noteColors = [0xffee38, 0xff5288, 0x38ff88, 0x44e8ff, 0xffaa28, 0xd888ff];
      const notePositions = [[-0.22, 0.38], [0.20, 0.24], [-0.21, 0.02], [0.21, -0.10], [-0.18, -0.32], [0.20, -0.44]];
      const noteInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.125, 0.125, 0.008),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x383838, emissiveIntensity: 0.45, roughness: 0.45 }),
        6
      );
      noteInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      noteInst.frustumCulled = false;
      const noteData = noteColors.map((col, idx) => {
        noteInst.setColorAt(idx, new THREE.Color(col));
        const homePos = new THREE.Vector3(notePositions[idx][0], notePositions[idx][1], 0.044);
        const homeRotZ = (idx - 2.5) * 0.09;
        const m = new THREE.Matrix4().compose(homePos, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, homeRotZ)), new THREE.Vector3(1, 1, 1));
        noteInst.setMatrixAt(idx, m);
        return { homePos, pos: homePos.clone(), homeRotZ, rx: 0, ry: 0, vel: new THREE.Vector3() };
      });
      if (noteInst.instanceColor) noteInst.instanceColor.needsUpdate = true;
      noteInst.instanceMatrix.needsUpdate = true;
      shield.add(noteInst);
      refs.stickyNoteInst = noteInst;
      refs.stickyNoteData = noteData;
      shield.position.set(0.12, -0.05, 0.18);
      shield.rotation.y = 0.28;
      lSock.add(shield);
      refs.shieldGroup = shield;
      break;
    }

    case 'emp-06': {
      // Elena: Dual Shader Twinblades (Right = FRAGMENT magenta-amber; Left = VERTEX cyan wireframe)
      const makeTwinblade = (edgeColor, guardColor, wireframeOverlay) => {
        const g = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.20, 8), makeMetalMat(0x202630, 0.3, 0.85));
        hilt.rotation.x = Math.PI * 0.5;
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.032, 0.04), makeMetalMat(guardColor, 0.24, 0.9));
        guard.position.z = 0.10;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.068, 0.78), makeMetalMat(0x1f2630, 0.16, 0.92));
        blade.position.set(0, 0.01, 0.49);
        const edgeMat = makeEmissiveMat(edgeColor, 2.2);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.024, 0.82), edgeMat);
        edge.position.set(0, 0.044, 0.50);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.18, 4), edgeMat);
        tip.scale.set(0.28, 1, 1);
        tip.rotation.x = Math.PI * 0.5;
        tip.position.set(0, 0.02, 0.96);
        g.add(hilt, guard, blade, edge, tip);
        if (wireframeOverlay) {
          const wf = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.80), new THREE.MeshBasicMaterial({ color: edgeColor, wireframe: true }));
          wf.position.copy(blade.position);
          g.add(wf);
        }
        return { g, edgeMat };
      };
      const frag = makeTwinblade(0xff4d94, 0xd87a3c, false);
      const vert = makeTwinblade(0x00f5c8, 0x00e0d0, true);
      rSock.add(frag.g);
      lSock.add(vert.g);
      refs.elenaBladeMats = [frag.edgeMat, vert.edgeMat];
      refs.trailR = addTrailMarkers(frag.g, new THREE.Vector3(0, 0, 0.18), new THREE.Vector3(0, 0.02, 1.04));
      refs.trailL = addTrailMarkers(vert.g, new THREE.Vector3(0, 0, 0.18), new THREE.Vector3(0, 0.02, 1.04));
      break;
    }

    case 'emp-07': {
      // Darius: Zero-Trust Katana ('TLS-1.3 Blade') — sleek matte-black carbon + glowing cyan hash spine
      const kat = new THREE.Group();
      const tsuka = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.28, 8), makeClothMat(0x181c22, 0.8));
      tsuka.rotation.x = Math.PI * 0.5;
      const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.014, 6), makeMetalMat(0x28323e, 0.22, 0.92, 0x00e5ff, 0.5));
      tsuba.rotation.x = Math.PI * 0.5;
      tsuba.position.z = 0.14;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.044, 1.06), makeMetalMat(0x171b22, 0.16, 0.95));
      blade.position.set(0, 0.008, 0.68);
      const hashEdge = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.014, 1.08), makeEmissiveMat(0x00f0ff, 2.3));
      hashEdge.position.set(0, 0.032, 0.69);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.14, 4), makeEmissiveMat(0x88f8ff, 2.0));
      tip.scale.set(0.3, 1, 1);
      tip.rotation.x = Math.PI * 0.5;
      tip.position.set(0, 0.015, 1.26);
      kat.add(tsuka, tsuba, blade, hashEdge, tip);
      rSock.add(kat);
      refs.katanaEdgeMat = hashEdge.material;
      refs.trailR = addTrailMarkers(kat, new THREE.Vector3(0, 0, 0.24), new THREE.Vector3(0, 0.02, 1.32));
      break;
    }

    case 'emp-08': {
      // Sora: Gradient Scythe (obsidian polearm + curved loss-curve crystal-plasma blade shifting violet->cyan->crimson)
      const scy = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 2.15, 10), makeMetalMat(0x20222e, 0.25, 0.88));
      shaft.rotation.x = Math.PI * 0.5;
      shaft.position.z = 0.55;
      const collar = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), makeMetalMat(0xd0d8e8, 0.2, 0.95));
      collar.position.z = 1.56;
      const bladeMat = makeEmissiveMat(0xa46bff, 2.1);
      // Curved descending loss-curve scythe arc (3 tapered segments forming razor crescent)
      const segA = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.36, 0.13), bladeMat);
      segA.position.set(0, 0.18, 1.52);
      segA.rotation.x = -0.35;
      const segB = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.40, 0.10), bladeMat);
      segB.position.set(0, 0.44, 1.32);
      segB.rotation.x = -0.92;
      const segC = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.36, 4), bladeMat);
      segC.scale.set(0.32, 1, 1);
      segC.position.set(0, 0.56, 0.98);
      segC.rotation.x = -1.68;
      scy.add(shaft, collar, segA, segB, segC);
      rSock.add(scy);
      refs.scytheBladeMat = bladeMat;
      refs.trailR = addTrailMarkers(scy, new THREE.Vector3(0, 0.12, 1.48), new THREE.Vector3(0, 0.56, 0.88));
      break;
    }

    case 'emp-09': {
      // Gideon: Colossal 300mm Wafer Greatsword ('Tape-Out') — split iridescent silicon wafer on titanium bus-bar spine!
      const gs = new THREE.Group();
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.42, 10), makeClothMat(0x242830, 0.8));
      grip.rotation.x = Math.PI * 0.5;
      grip.position.z = -0.04;
      const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.046, 0), makeMetalMat(0xe8bd4a, 0.22, 0.92));
      pommel.position.z = -0.26;
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.065), makeMetalMat(0xc4ccd6, 0.24, 0.92));
      cross.position.z = 0.18;
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.065, 1.48), makeMetalMat(0x2b323c, 0.22, 0.92));
      spine.position.z = 0.94;
      const waferMat = new THREE.MeshStandardMaterial({
        map: tex.waferAlbedo,
        roughness: 0.18,
        metalness: 0.86,
        emissive: 0x38ff7a,
        emissiveIntensity: 0.42,
      });
      const bladePlate = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.24, 1.44), waferMat);
      bladePlate.position.z = 0.96;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 4), waferMat);
      tip.scale.set(0.18, 1, 1);
      tip.rotation.x = Math.PI * 0.5;
      tip.position.z = 1.82;
      const traceMat = makeEmissiveMat(0x38ff7a, 1.9);
      const traceLine = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.022, 1.54), traceMat);
      traceLine.position.z = 0.98;
      gs.add(grip, pommel, cross, spine, bladePlate, tip, traceLine);
      rSock.add(gs);
      refs.gideonTraceMat = traceMat;
      refs.trailR = addTrailMarkers(gs, new THREE.Vector3(0, 0, 0.30), new THREE.Vector3(0, 0, 1.95));
      break;
    }

    case 'emp-10': {
      // Maren: 'REV-0 Die-Breaker' Prototype Twin-Spear — LIVE COUPLED <-> SPLIT DUAL-LANCES!
      const buildHalfLance = (tipColor, isRearCoupled) => {
        const g = new THREE.Group();
        const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.92, 10), makeMetalMat(0x28303a, 0.22, 0.92));
        bus.rotation.x = Math.PI * 0.5;
        bus.position.z = 0.46;
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.84, 8), makeMetalMat(0xdc8238, 0.2, 0.94));
        pipe.rotation.x = Math.PI * 0.5;
        pipe.position.set(0, 0.024, 0.48);
        const bladeMat = makeEmissiveMat(tipColor, 2.2);
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.48, 4), bladeMat);
        blade.scale.set(0.36, 1, 1);
        blade.rotation.x = Math.PI * 0.5;
        blade.position.z = 1.14;
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.01, 6, 12), makeMetalMat(0xe8bd4a, 0.2, 0.95));
        collar.position.z = 0.88;
        g.add(bus, pipe, blade, collar);
        if (isRearCoupled) {
          g.rotation.y = Math.PI;
        }
        return { g, bladeMat };
      };

      // Mode 1: Coupled Twin-Spear in Right Hand (front emerald + rear copper)
      const coupledRoot = new THREE.Group();
      const frontEmerald = buildHalfLance(0x38ff7a, false);
      const rearCopper = buildHalfLance(0xff8c38, true);
      const coupler = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.16, 10), makeMetalMat(0xe8bd4a, 0.22, 0.95, 0x38ff7a, 0.6));
      coupler.rotation.x = Math.PI * 0.5;
      coupledRoot.add(frontEmerald.g, rearCopper.g, coupler);
      rSock.add(coupledRoot);

      // Mode 2: Split Dual-Lances (Right = Copper Overvolted, Left = Emerald Cooled!)
      const splitRight = buildHalfLance(0xff8c38, false);
      splitRight.g.visible = false;
      rSock.add(splitRight.g);

      const splitLeft = buildHalfLance(0x38ff7a, false);
      splitLeft.g.visible = false;
      lSock.add(splitLeft.g);

      refs.marenCoupled = coupledRoot;
      refs.marenSplitR = splitRight.g;
      refs.marenSplitL = splitLeft.g;
      refs.weaponMode = 'coupled';
      refs.trailR = addTrailMarkers(rSock, new THREE.Vector3(0, 0, 0.65), new THREE.Vector3(0, 0, 1.38));
      refs.trailL = addTrailMarkers(splitLeft.g, new THREE.Vector3(0, 0, 0.65), new THREE.Vector3(0, 0, 1.38));
      break;
    }

    case 'emp-11': {
      // Quinn Hale: Right = 'The Policy Hammer' (1,400-page burgundy binder gavel!)
      const ham = new THREE.Group();
      const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.48, 10), makeClothMat(0x522618, 0.45, 0.15));
      haft.rotation.x = Math.PI * 0.5;
      haft.position.z = 0.52;
      const brassBand = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 10), makeMetalMat(0xe8bd4a, 0.22, 0.92));
      brassBand.rotation.x = Math.PI * 0.5;
      brassBand.position.z = 1.12;
      const binderMat = new THREE.MeshStandardMaterial({
        map: tex.policyBinder,
        roughness: 0.42,
        metalness: 0.18,
      });
      const pagesMat = new THREE.MeshStandardMaterial({ color: 0xf4efe0, roughness: 0.85 });
      const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.34), [
        binderMat, binderMat, pagesMat, pagesMat, binderMat, binderMat,
      ]);
      headBox.position.z = 1.24;
      const stampGlow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 6, 16), makeEmissiveMat(0xff2040, 2.0));
      stampGlow.position.set(0, 0.235, 1.24);
      stampGlow.rotation.x = Math.PI * 0.5;
      ham.add(haft, brassBand, headBox, stampGlow);
      rSock.add(ham);
      refs.trailR = addTrailMarkers(ham, new THREE.Vector3(0, -0.18, 1.15), new THREE.Vector3(0, 0.24, 1.38));

      // Left = 'Red-Tape Chains' spool + dangling crimson caution ribbons!
      const spool = new THREE.Group();
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 8, 16), new THREE.MeshStandardMaterial({
        map: tex.redTape, emissive: 0xff1e38, emissiveIntensity: 1.1, roughness: 0.35,
      }));
      const tailRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.008, 0.65), new THREE.MeshStandardMaterial({
        map: tex.redTape, emissive: 0xff1e38, emissiveIntensity: 1.2, roughness: 0.35,
      }));
      tailRibbon.position.set(0, -0.04, 0.34);
      spool.add(coil, tailRibbon);
      lSock.add(spool);
      refs.redTapeSpool = spool;
      refs.trailL = addTrailMarkers(spool, new THREE.Vector3(0, 0, 0.08), new THREE.Vector3(0, -0.04, 0.66));
      break;
    }

    case 'emp-12': {
      // Hank: Right = 'Rotary Floor Buffer Hammer' (continuously spinning brass/emerald scrub disc!)
      const buf = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 1.56, 10), makeMetalMat(0xc8d2de, 0.28, 0.88));
      pole.rotation.x = Math.PI * 0.5;
      pole.position.z = 0.54;
      const tGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8), makeMetalMat(0x28303a, 0.4, 0.6));
      tGrip.rotation.z = Math.PI * 0.5;
      tGrip.position.z = -0.22;
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 12), makeMetalMat(0x2a3442, 0.32, 0.82));
      motor.position.set(0, 0.09, 1.32);
      const discGroup = new THREE.Group();
      discGroup.position.set(0, -0.02, 1.32);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.065, 18), makeMetalMat(0xdca638, 0.24, 0.90));
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.032, 18), makeEmissiveMat(0x24f078, 1.2));
      pad.position.y = -0.04;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.075, 0.05), makeMetalMat(0x222830, 0.3, 0.8));
      discGroup.add(disc, pad, spoke);
      buf.add(pole, tGrip, motor, discGroup);
      rSock.add(buf);
      refs.bufferDisc = discGroup;
      refs.trailR = addTrailMarkers(buf, new THREE.Vector3(0, 0, 1.0), new THREE.Vector3(0, 0, 1.66));

      // Left = '480V Main-Panel Breaker Shield' with 6 live toggle LEDs in a SINGLE 1-DC InstancedMesh!
      const brk = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.96, 0.11), makeMetalMat(0x323a44, 0.38, 0.82));
      const panelFace = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.90), new THREE.MeshStandardMaterial({
        map: tex.breakerPanel, roughness: 0.35, metalness: 0.4,
      }));
      panelFace.position.z = 0.057;
      brk.add(box, panelFace);
      const ledInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.11, 0.032, 0.02),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
        6
      );
      const ledMat4 = new THREE.Matrix4();
      for (let i = 0; i < 6; i++) {
        ledMat4.makeTranslation(0.14, 0.22 - i * 0.095, 0.062);
        ledInst.setMatrixAt(i, ledMat4);
        ledInst.setColorAt(i, new THREE.Color(0x553310));
      }
      if (ledInst.instanceColor) ledInst.instanceColor.needsUpdate = true;
      ledInst.instanceMatrix.needsUpdate = true;
      brk.add(ledInst);
      refs.breakerLedInst = ledInst;
      brk.position.set(0.12, -0.02, 0.16);
      brk.rotation.y = 0.30;
      lSock.add(brk);
      refs.shieldGroup = brk;
      break;
    }

    case 'emp-13': {
      // Kyle: Dual 65% RGB Mechanical Keyboards + whipping coiled aviator cables!
      const buildKeyboard = (stripColor) => {
        const g = new THREE.Group();
        const deck = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.036, 0.48), makeMetalMat(0x1b2028, 0.24, 0.9));
        deck.position.z = 0.20;
        const keysMat = new THREE.MeshStandardMaterial({
          map: tex.mechKeyboard,
          emissive: stripColor,
          emissiveMap: tex.mechKeyboard,
          emissiveIntensity: 1.4,
          roughness: 0.3,
          metalness: 0.2,
        });
        const keys = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.44), keysMat);
        keys.rotation.x = -Math.PI * 0.5;
        keys.position.set(0, 0.02, 0.20);
        const rgbStripMat = makeEmissiveMat(stripColor, 2.2);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 0.49), rgbStripMat);
        strip.position.set(0, -0.014, 0.20);
        // Whipping coiled aviator cable trailing from rear!
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 8), makeClothMat(0x28ff80, 0.5));
        cable.rotation.x = Math.PI * 0.5;
        cable.position.set(0, 0, -0.18);
        g.add(deck, keys, strip, cable);
        return { g, keysMat, rgbStripMat, cable };
      };
      const kbR = buildKeyboard(0x38ff7a);
      const kbL = buildKeyboard(0x00e5ff);
      rSock.add(kbR.g);
      lSock.add(kbL.g);
      refs.kyleKeyboards = [kbR, kbL];
      refs.trailR = addTrailMarkers(kbR.g, new THREE.Vector3(0, 0, 0.02), new THREE.Vector3(0, 0, 0.48));
      refs.trailL = addTrailMarkers(kbL.g, new THREE.Vector3(0, 0, 0.02), new THREE.Vector3(0, 0, 0.48));
      break;
    }

    default:
      break;
  }
}

// ============================================================================
// 7. WORLD-SPACE RIBBON TRAIL, DODGE GHOSTS, TELLS & PARTICLES (ZERO-GC!)
// ============================================================================

const TRAIL_SEGS = 14;

class WeaponRibbonTrail {
  constructor(colorHex) {
    this.positions = new Float32Array((TRAIL_SEGS + 1) * 2 * 3);
    this.colors = new Float32Array((TRAIL_SEGS + 1) * 2 * 3);
    this.indices = [];
    for (let i = 0; i < TRAIL_SEGS; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      this.indices.push(a, b, c, b, d, c);
    }
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.geo.setIndex(this.indices);
    this.mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;

    this.color = new THREE.Color(colorHex);
    this.historyBase = Array.from({ length: TRAIL_SEGS + 1 }, () => new THREE.Vector3());
    this.historyTip = Array.from({ length: TRAIL_SEGS + 1 }, () => new THREE.Vector3());
    this.activeCount = 0;
    this._tmpBase = new THREE.Vector3();
    this._tmpTip = new THREE.Vector3();
  }

  setColor(hex) {
    this.color.setHex(hex);
  }

  reset() {
    this.activeCount = 0;
    this.mesh.visible = false;
  }

  update(markers, active, rootInverseMatrix) {
    if (!markers) return;
    if (active) {
      markers.base.getWorldPosition(this._tmpBase);
      markers.tip.getWorldPosition(this._tmpTip);
      // Express in rig-parent space (or world space if trail lives in root's parent; we keep trail in local group? Better: transform to local group space!)
      if (rootInverseMatrix) {
        this._tmpBase.applyMatrix4(rootInverseMatrix);
        this._tmpTip.applyMatrix4(rootInverseMatrix);
      }
      if (this.activeCount === 0) {
        for (let i = 0; i <= TRAIL_SEGS; i++) {
          this.historyBase[i].copy(this._tmpBase);
          this.historyTip[i].copy(this._tmpTip);
        }
        this.activeCount = 2;
      } else {
        for (let i = TRAIL_SEGS; i > 0; i--) {
          this.historyBase[i].copy(this.historyBase[i - 1]);
          this.historyTip[i].copy(this.historyTip[i - 1]);
        }
        this.historyBase[0].copy(this._tmpBase);
        this.historyTip[0].copy(this._tmpTip);
        if (this.activeCount <= TRAIL_SEGS) this.activeCount++;
      }
    } else if (this.activeCount > 0) {
      // Collapse smoothly
      for (let i = TRAIL_SEGS; i > 0; i--) {
        this.historyBase[i].copy(this.historyBase[i - 1]);
        this.historyTip[i].copy(this.historyTip[i - 1]);
      }
      this.activeCount = Math.max(0, this.activeCount - 2);
    }

    if (this.activeCount < 2) {
      this.mesh.visible = false;
      return;
    }

    this.mesh.visible = true;
    const pos = this.positions;
    const col = this.colors;
    const r = this.color.r;
    const g = this.color.g;
    const b = this.color.b;

    for (let i = 0; i <= TRAIL_SEGS; i++) {
      const fade = Math.max(0, 1 - i / Math.max(2, this.activeCount));
      const baseFade = fade * 0.45;
      const idx = i * 6;
      const pb = this.historyBase[i];
      const pt = this.historyTip[i];
      pos[idx] = pb.x; pos[idx + 1] = pb.y; pos[idx + 2] = pb.z;
      pos[idx + 3] = pt.x; pos[idx + 4] = pt.y; pos[idx + 5] = pt.z;

      col[idx] = r * baseFade; col[idx + 1] = g * baseFade; col[idx + 2] = b * baseFade;
      col[idx + 3] = r * fade; col[idx + 4] = g * fade; col[idx + 5] = b * fade;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}

function buildVisualTellsSystem(rootGroup, app, refs) {
  const tex = getSharedTextures();

  // 1) Soft Contact Shadow Decal under feet (grounds character cleanly on obsidian marble)
  const shadowDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: tex.contactShadow, transparent: true, depthWrite: false, opacity: 0.72 })
  );
  shadowDecal.rotation.x = -Math.PI * 0.5;
  shadowDecal.position.y = 0.015;
  shadowDecal.userData.noBatch = true;
  rootGroup.add(shadowDecal);
  refs.shadowDecal = shadowDecal;

  // 2) Tactical Footing & State Ring (changes color for Normal / Exhausted Red / Heal Gold / Guard Cyan)
  const ringMat = new THREE.MeshBasicMaterial({
    color: app.accent,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const footingRing = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.56, 28), ringMat);
  footingRing.rotation.x = -Math.PI * 0.5;
  footingRing.position.y = 0.025;
  footingRing.userData.noBatch = true;
  rootGroup.add(footingRing);
  refs.footingRing = footingRing;
  refs.footingRingMat = ringMat;

  // 3) UNMISTAKABLE HEAL BEACON (Vertical golden-amber pillar + pulsing floor sigil + 1-DC InstancedMesh spirals!)
  const healBeacon = new THREE.Group();
  healBeacon.visible = false;
  const pillarMat = new THREE.MeshBasicMaterial({
    color: 0xffc238,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.62, 2.8, 16, 1, true), pillarMat);
  pillar.position.y = 1.4;
  const healRingMat = new THREE.MeshBasicMaterial({
    color: 0xffd858,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const healSigil = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.78, 28), healRingMat);
  healSigil.rotation.x = -Math.PI * 0.5;
  healSigil.position.y = 0.04;

  // 8 rising golden espresso sparkles batched in a SINGLE 1-draw-call InstancedMesh!
  const sparkGeo = new THREE.PlaneGeometry(0.15, 0.15);
  const sparkMat = new THREE.MeshBasicMaterial({
    map: tex.glowDisc, color: 0xffe066, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const healSparksInst = new THREE.InstancedMesh(sparkGeo, sparkMat, 8);
  healSparksInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  healSparksInst.frustumCulled = false;
  healBeacon.add(pillar, healSigil, healSparksInst);
  rootGroup.add(healBeacon);
  refs.healBeacon = healBeacon;
  refs.healPillarMat = pillarMat;
  refs.healSparksInst = healSparksInst;

  // 4) STAMINA EXHAUSTION STEAM / SWEAT PUFFS — SINGLE 1-draw-call InstancedMesh (12 puffs!)
  const steamGeo = new THREE.SphereGeometry(0.055, 6, 6);
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xeaf2ff,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const steamInst = new THREE.InstancedMesh(steamGeo, steamMat, 12);
  steamInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  steamInst.frustumCulled = false;
  steamInst.visible = false;
  const steamData = Array.from({ length: 12 }, (_, i) => ({
    active: false,
    life: 0,
    maxLife: 0.7,
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    tint: new THREE.Color(i % 3 === 0 ? 0xff7050 : 0xdce8f8),
  }));
  steamData.forEach((d, i) => steamInst.setColorAt(i, d.tint));
  if (steamInst.instanceColor) steamInst.instanceColor.needsUpdate = true;
  rootGroup.add(steamInst);
  refs.steamInst = steamInst;
  refs.steamData = steamData;
  refs.steamTimer = 0;

  // 5) GUARD BARRIER SHIMMER & 4-POINT STAR PARRY GLINT
  const barrierMat = new THREE.MeshBasicMaterial({
    color: app.id === 'emp-05' ? 0x38ff88 : 0x44f0ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    wireframe: true,
    side: THREE.DoubleSide,
  });
  const guardBarrier = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.45, 6, 2, true, -Math.PI * 0.42, Math.PI * 0.84), barrierMat);
  guardBarrier.position.set(0, 0.96, 0.25);
  guardBarrier.visible = false;
  rootGroup.add(guardBarrier);
  refs.guardBarrier = guardBarrier;
  refs.guardBarrierMat = barrierMat;

  // 4-point star parry glint / counter flash
  const glintGroup = new THREE.Group();
  glintGroup.position.set(0, 1.24, 0.42);
  glintGroup.visible = false;
  const glintMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const spikeA = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.09), glintMat);
  const spikeB = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.85), glintMat);
  const coreStar = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), new THREE.MeshBasicMaterial({
    map: tex.glowDisc, color: 0x80f8ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  }));
  glintGroup.add(spikeA, spikeB, coreStar);
  rootGroup.add(glintGroup);
  refs.parryGlint = glintGroup;
  refs.parryGlintMat = glintMat;

  // 6) ACTION BURST RING (for Parry Success, Guard Break, Parry Whiff, Citation Stamp, Override Surge)
  const burstRingMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const burstRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.52, 6), burstRingMat);
  burstRing.rotation.x = -Math.PI * 0.5;
  burstRing.position.y = 0.08;
  burstRing.visible = false;
  rootGroup.add(burstRing);
  refs.burstRing = burstRing;
  refs.burstRingMat = burstRingMat;
  refs.burstTimer = 0;

  // 7) QUINN HALE RED-TAPE TETHER / MAREN OVERRIDE SURGE BEAM
  if (app.id === 'emp-11' || app.id === 'emp-10') {
    const beamMat = new THREE.MeshBasicMaterial({
      color: app.id === 'emp-11' ? 0xff2040 : 0x38ff7a,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), beamMat);
    beam.visible = false;
    rootGroup.add(beam);
    refs.tetherBeam = beam;
    refs.tetherBeamMat = beamMat;
  }

  // 8) POOLED DODGE AFTERIMAGE GHOSTS (4 single-mesh capsule silhouettes = ultra-low DC!)
  const ghostGroup = new THREE.Group();
  const ghosts = [];
  const sharedGhostGeo = new THREE.CapsuleGeometry(0.20, 1.05, 4, 8);
  sharedGhostGeo.translate(0, 0.96, 0);
  for (let i = 0; i < 4; i++) {
    const gMat = new THREE.MeshBasicMaterial({
      color: app.ghostColor || 0x80f8ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      wireframe: Boolean(app.ghostWireframe),
    });
    const ghost = new THREE.Mesh(sharedGhostGeo, gMat);
    ghost.visible = false;
    ghost.userData = { life: 0, maxLife: 0.32, worldPos: new THREE.Vector3(), worldYaw: 0, mat: gMat };
    ghostGroup.add(ghost);
    ghosts.push(ghost);
  }
  rootGroup.add(ghostGroup);
  refs.ghosts = ghosts;
  refs.ghostTimer = 0;

  // 9) DYNAMIC RIBBON WEAPON TRAILS (Right + optional Left)
  refs.ribbonR = new WeaponRibbonTrail(app.trailColor || app.accent);
  rootGroup.add(refs.ribbonR.mesh);
  if (refs.trailL) {
    refs.ribbonL = new WeaponRibbonTrail(app.trailColorL || app.accentAlt || app.accent);
    rootGroup.add(refs.ribbonL.mesh);
  }
}

// ============================================================================
// 8. MAIN FACTORY: createEmployeeRig(employeeIdOrDef, options)
// ============================================================================

const _tmpV1 = new THREE.Vector3();
const _tmpV2 = new THREE.Vector3();
const _tmpMat4 = new THREE.Matrix4();
const _tmpInstMat = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _tmpColor = new THREE.Color();

function damp(current, target, lambda, dt) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function createEmployeeRig(employeeIdOrDef, options = {}) {
  const canonicalId = resolveEmployeeId(employeeIdOrDef);
  const baseApp = EMPLOYEE_APPEARANCES[canonicalId] || EMPLOYEE_APPEARANCES['emp-01'];

  // Allow roster visual overrides cleanly without breaking our curated silhouettes
  const visualOverride = (employeeIdOrDef && typeof employeeIdOrDef === 'object' && employeeIdOrDef.visual)
    ? employeeIdOrDef.visual
    : null;
  const app = { ...baseApp };
  if (visualOverride && typeof visualOverride.height === 'number') {
    app.height = THREE.MathUtils.clamp(visualOverride.height, 1.65, 1.92);
  }

  const root = new THREE.Group();
  root.name = `employee_rig_${app.id}`;

  // Scale whole rig cleanly to target height (base rig built at 1.75m)
  const heightScale = app.height / 1.75;
  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(heightScale);
  root.add(bodyRoot);

  // Per-rig materials (unique=true so hit-flash / hyper-armor never leaks across instances!)
  const primaryMat = makeClothMat(app.primary, 0.72, 0.08, 0, 0, true);
  const mats = {
    skin: makeSkinMat(app.skin),
    primary: primaryMat,
    secondary: makeClothMat(app.secondary, 0.76, 0.05, 0, 0, true),
    sleeve: app.shirtColor ? makeClothMat(app.shirtColor, 0.70, 0.06, 0, 0, true) : primaryMat,
    shoe: makeClothMat(app.shoeColor || 0x22262e, 0.55, 0.14, 0, 0, true),
    accent: makeEmissiveMat(app.accent, 0.9, false, 1.0, true),
  };
  const flashableMats = Array.from(new Set([mats.skin, mats.primary, mats.secondary, mats.sleeve, mats.shoe]));
  const baseEmissives = flashableMats.map((m) => ({
    color: m.emissive.clone(),
    intensity: m.emissiveIntensity,
  }));

  // Enable per-rig static material pool so identical static metal/cloth/emissive parts batch into 1 DC!
  _activeMatPool = new Map();
  let pelvis, spine, chest, neck, head, armL, armR, legL, legR, bones, refs;
  try {
  // --- HIERARCHICAL SKELETON ---
  pelvis = new THREE.Group();
  pelvis.position.set(0, 0.90, 0);
  bodyRoot.add(pelvis);

  const pelvisMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155 * app.shoulderScale, 0.145 * app.shoulderScale, 0.20, 12),
    mats.secondary
  );
  pelvisMesh.scale.set(1.0, 1.0, 0.72);
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  spine = new THREE.Group();
  spine.position.set(0, 0.07, 0);
  pelvis.add(spine);

  chest = new THREE.Group();
  chest.position.set(0, 0.02, 0);
  spine.add(chest);

  const torsoMesh = new THREE.Mesh(createSculptedTorsoGeometry(app.outfitStyle, app.shoulderScale), mats.primary);
  torsoMesh.castShadow = true;
  chest.add(torsoMesh);

  neck = new THREE.Group();
  neck.position.set(0, 0.51, 0);
  chest.add(neck);

  head = new THREE.Group();
  head.position.set(0, 0.07, 0);
  neck.add(head);
  // Neck cylinder lives under head so neck + cranium + nose merge into 1 DC!
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.10, 10), mats.skin);
  neckMesh.position.y = -0.025;
  neckMesh.castShadow = true;
  head.add(neckMesh);

  // Arms (L = +X, R = -X in +Z forward space!) — sculpted anatomical shoulders + zero elbow gaps!
  const buildArm = (side) => {
    const s = side; // +1 = Left, -1 = Right
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.195 * app.shoulderScale, 0.435, 0);
    chest.add(shoulder);

    const upperArm = new THREE.Group();
    shoulder.add(upperArm);
    // Anatomical ellipsoid deltoid inside upperArm (merges w/ upperMesh when same cloth!)
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.062 * app.shoulderScale, 10, 8), mats.primary);
    deltoid.scale.set(0.84, 1.04, 0.84);
    deltoid.castShadow = true;
    upperArm.add(deltoid);

    const upperMat = app.outfitStyle === 'qa_shorts_tee' ? mats.skin : mats.sleeve;
    const upperMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.048 * app.shoulderScale, 0.23, 6, 10), upperMat);
    upperMesh.position.y = -0.145;
    upperMesh.castShadow = true;
    upperArm.add(upperMesh);

    if (app.outfitStyle === 'qa_shorts_tee') {
      const tSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.054, 0.15, 10), mats.primary);
      tSleeve.position.y = -0.06;
      tSleeve.castShadow = true;
      upperArm.add(tSleeve);
    }

    const foreArm = new THREE.Group();
    foreArm.position.set(0, -0.28, 0);
    upperArm.add(foreArm);
    const foreMat = (app.outfitStyle === 'fleece_vest' || app.outfitStyle === 'qa_shorts_tee' || app.outfitStyle === 'tech_bomber')
      ? mats.skin : mats.sleeve;
    // Sculpted elbow joint sphere + forearm + hand baked on foreArm so skin arms merge into 1 DC!
    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.044 * app.shoulderScale, 8, 8), foreMat);
    elbowJoint.castShadow = true;
    const foreMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.042 * app.shoulderScale, 0.22, 6, 10), foreMat);
    foreMesh.position.y = -0.135;
    foreMesh.castShadow = true;
    const handMat = app.id === 'emp-12' ? makeClothMat(0x282e36, 0.65) : mats.skin; // Hank wears insulated gloves!
    const handMesh = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), handMat);
    handMesh.scale.set(0.85, 1.05, 1.15);
    handMesh.position.y = -0.26;
    handMesh.castShadow = true;
    foreArm.add(elbowJoint, foreMesh, handMesh);

    // Elena's forearm shader-debug cuff band / Marcus's glowing smartwatch
    if (app.id === 'emp-06' || (app.id === 'emp-03' && side === 1)) {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.042, 10), makeEmissiveMat(app.accent, 1.8));
      cuff.position.y = -0.22;
      cuff.castShadow = true;
      foreArm.add(cuff);
    }

    const hand = new THREE.Group();
    hand.position.set(0, -0.26, 0);
    foreArm.add(hand);

    const weaponSocket = new THREE.Group();
    weaponSocket.position.set(0, -0.02, 0.02);
    hand.add(weaponSocket);

    return { shoulder, upperArm, foreArm, hand, weaponSocket };
  };

  armL = buildArm(1);
  armR = buildArm(-1);

  // Legs (L = +X, R = -X) — overlapping hip/thigh/knee/shin + knee joint spheres = ZERO gaps!
  const buildLeg = (side) => {
    const s = side;
    const hip = new THREE.Group();
    hip.position.set(s * 0.105 * app.shoulderScale, -0.03, 0);
    pelvis.add(hip);

    const thigh = new THREE.Group();
    hip.add(thigh);
    const isShorts = app.outfitStyle === 'qa_shorts_tee';
    const hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.072 * app.shoulderScale, 8, 8), mats.secondary);
    hipBall.position.y = -0.02;
    hipBall.castShadow = true;
    thigh.add(hipBall);

    const thighMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.070 * app.shoulderScale, isShorts ? 0.25 : 0.34, 6, 10),
      mats.secondary
    );
    thighMesh.position.y = isShorts ? -0.17 : -0.21;
    thighMesh.castShadow = true;
    thigh.add(thighMesh);

    if (isShorts) {
      const bareThigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.056 * app.shoulderScale, 0.16, 6, 10), mats.skin);
      bareThigh.position.y = -0.34;
      bareThigh.castShadow = true;
      thigh.add(bareThigh);
    }

    const shin = new THREE.Group();
    shin.position.set(0, -0.42, 0);
    thigh.add(shin);
    const shinMat = isShorts ? mats.skin : mats.secondary;
    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.056 * app.shoulderScale, 8, 8), shinMat);
    kneeJoint.castShadow = true;
    const shinMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.054 * app.shoulderScale, 0.33, 6, 10),
      shinMat
    );
    shinMesh.position.y = -0.205;
    shinMesh.castShadow = true;
    const shoeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.078, 0.215), mats.shoe);
    shoeMesh.position.set(0, -0.395, 0.045);
    shoeMesh.castShadow = true;
    shin.add(kneeJoint, shinMesh, shoeMesh);

    const foot = new THREE.Group();
    foot.position.set(0, -0.41, 0);
    shin.add(foot);

    return { hip, thigh, shin, foot };
  };

  legL = buildLeg(1);
  legR = buildLeg(-1);

  bones = {
    root,
    bodyRoot,
    pelvis,
    spine,
    chest,
    neck,
    head,
    shoulderL: armL.shoulder,
    shoulderR: armR.shoulder,
    upperArmL: armL.upperArm,
    upperArmR: armR.upperArm,
    foreArmL: armL.foreArm,
    foreArmR: armR.foreArm,
    handL: armL.hand,
    handR: armR.hand,
    weaponSocketL: armL.weaponSocket,
    weaponSocketR: armR.weaponSocket,
    hipL: legL.hip,
    hipR: legR.hip,
    thighL: legL.thigh,
    thighR: legR.thigh,
    shinL: legL.shin,
    shinR: legR.shin,
    footL: legL.foot,
    footR: legR.foot,
  };

  refs = {};
  buildHeadAndHair(head, app, refs, mats);
  buildOutfitAndProps(bones, app, refs, mats, options);
  buildWeaponsForEmployee(app, bones, refs);
  buildVisualTellsSystem(root, app, refs);
  } finally {
    _activeMatPool = null;
  }

  // Unify shadow flags on bodyRoot solid meshes so batchStaticSubtree merges ALL matching sibling parts!
  bodyRoot.traverse((obj) => {
    if (obj.isMesh && !obj.isInstancedMesh) {
      obj.castShadow = true;
      obj.receiveShadow = false;
    }
  });

  // --- DRAW-CALL OPTIMIZATION (@2 mesh-batcher.js): merge static sibling meshes per bone! ---
  const keepObjects = [
    root, bodyRoot, pelvis, spine, chest, head,
    armL.upperArm, armR.upperArm, armL.foreArm, armR.foreArm,
    armL.hand, armR.hand, armL.weaponSocket, armR.weaponSocket,
    legL.thigh, legR.thigh, legL.shin, legR.shin,
    refs.browL, refs.browR,
    refs.ponytail, refs.coatTail, refs.hankGoggles, refs.gpuBoxMesh, refs.kyleUnderHead,
    refs.lanyardPivot, refs.badgeMesh, refs.nemesisCrown, refs.flaskGroup, refs.devonPhone,
    refs.sprintSpearTele, refs.shieldGroup, refs.marenCoupled, refs.marenSplitR, refs.marenSplitL,
    refs.bufferDisc, refs.redTapeSpool, refs.motePivot, refs.pagerGroup, refs.clipboardProp,
    refs.stickyNoteInst, refs.breakerLedInst, refs.telemetryMoteInst,
    ...(refs.whipSegments || []),
    ...(refs.chloeAnchors || []),
    ...(refs.kyleKeyboards ? refs.kyleKeyboards.map((k) => k.cable) : []),
  ].filter(Boolean);

  try {
    batchStaticSubtree(bodyRoot, { keepObjects, deepStatic: true });
  } catch {
    // Fault-tolerant: rig renders identically even if batching is skipped
  }

  // Apply heroic weapon-class ready stance right on Frame 0 (poster-quality, zero floor clip!)
  function applyHeroIdlePose() {
    pelvis.position.set(0, 0.90, 0);
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set(0.05, 0, 0);
    head.rotation.set(0, 0, 0);
    legL.thigh.rotation.set(-0.04, 0, 0.03);
    legR.thigh.rotation.set(0.05, 0, -0.03);
    legL.shin.rotation.set(0.06, 0, 0);
    legR.shin.rotation.set(0.04, 0, 0);

    if (app.weaponClass === 'greatshield_spear' || app.weaponClass === 'buffer_shield') {
      armL.upperArm.rotation.set(-0.16, 0, -0.10);
      armL.foreArm.rotation.set(-0.20, 0, 0);
      armR.upperArm.rotation.set(-0.14, 0, -0.16);
      armR.foreArm.rotation.set(-0.18, 0, 0);
    } else if (app.weaponClass === 'greatsword') {
      armR.upperArm.rotation.set(-0.08, 0, -0.18);
      armR.foreArm.rotation.set(-0.12, 0, 0);
      armL.upperArm.rotation.set(-0.26, 0, 0.14);
      armL.foreArm.rotation.set(-0.34, 0, 0);
    } else if (app.weaponClass === 'dual_blades' || app.weaponClass === 'dual_daggers' || app.weaponClass === 'dual_keyboards') {
      spine.rotation.x = 0.08;
      armR.upperArm.rotation.set(-0.42, 0, -0.22);
      armR.foreArm.rotation.set(-0.48, 0, 0);
      armL.upperArm.rotation.set(-0.42, 0, 0.22);
      armL.foreArm.rotation.set(-0.48, 0, 0);
    } else if (app.weaponClass === 'twin_spear' || app.weaponClass === 'polearm' || app.weaponClass === 'scythe') {
      armR.upperArm.rotation.set(-0.18, 0, -0.18);
      armR.foreArm.rotation.set(-0.18, 0, 0);
      armL.upperArm.rotation.set(-0.32, 0, 0.16);
      armL.foreArm.rotation.set(-0.38, 0, 0);
    } else if (app.weaponClass === 'rapier_buckler' || app.weaponClass === 'hammer_chain') {
      armL.upperArm.rotation.set(-0.48, 0, -0.10);
      armL.foreArm.rotation.set(-0.48, 0, 0);
      armR.upperArm.rotation.set(-0.24, 0, -0.18);
      armR.foreArm.rotation.set(-0.28, 0, 0);
    } else {
      armR.upperArm.rotation.set(-0.28, 0, -0.16);
      armR.foreArm.rotation.set(-0.32, 0, 0);
      armL.upperArm.rotation.set(-0.22, 0, 0.12);
      armL.foreArm.rotation.set(-0.28, 0, 0);
    }
  }
  applyHeroIdlePose();

  // --- INTERNAL RUNTIME ANIMATION STATE ---
  const anim = {
    time: 0,
    walkPhase: 0,
    hitFlashTimer: 0,
    knockPitch: 0,
    knockRoll: 0,
    phase2ShockTimer: 0,
    parryFlashTimer: 0,
    parryFlashColor: 0x00f5ff,
    guardBreakScatter: 0,
    prevYaw: 0,
    prevX: 0,
    prevZ: 0,
    lanyardVelX: 0,
    lanyardVelZ: 0,
    tetherTarget: null,
    seatedMode: false,
    defeatedTime: 0,
    badgeDropped: false,
    p2Seen: false,
  };

  // --- HELPER: TRIGGER BURST RING ---
  function triggerBurst(colorHex, duration = 0.45) {
    refs.burstRingMat.color.setHex(colorHex);
    refs.burstRing.visible = true;
    refs.burstTimer = duration;
    refs.burstDuration = duration;
  }

  // --- PUBLIC API METHODS ---
  function setWeaponMode(mode) {
    if (app.id !== 'emp-10' || !refs.marenCoupled) return;
    const isSplit = mode === 'split';
    refs.weaponMode = isSplit ? 'split' : 'coupled';
    refs.marenCoupled.visible = !isSplit;
    refs.marenSplitR.visible = isSplit;
    refs.marenSplitL.visible = isSplit;
    if (isSplit) triggerBurst(0x38ff7a, 0.55);
  }

  function setTetherTarget(worldPosOrNull) {
    anim.tetherTarget = worldPosOrNull ? new THREE.Vector3(worldPosOrNull.x, worldPosOrNull.y ?? 0.9, worldPosOrNull.z) : null;
  }

  function setBadgeRevoked(revoked) {
    if (!refs.badgeMat) return;
    const oldMap = refs.badgeMat.map;
    refs.badgeMat.map = (options && typeof options.getBadgeTexture === 'function')
      ? options.getBadgeTexture(app.id, revoked)
      : createBadgeTexture(app, revoked);
    refs.badgeMat.needsUpdate = true;
    if (oldMap && oldMap !== refs.badgeMat.map) oldMap.dispose();
  }

  function triggerHitFlash(damage = 80, knockDir = null) {
    anim.hitFlashTimer = 0.3;
    const strength = THREE.MathUtils.clamp(damage / 110, 0.35, 1.2);
    anim.knockPitch = -0.35 * strength;
    anim.knockRoll = (knockDir && typeof knockDir.x === 'number' ? Math.sign(knockDir.x) : 1) * 0.18 * strength;
    triggerBurst(0xdfe8ee, 0.36);
  }

  function triggerParryFlash(success = true) {
    anim.parryFlashTimer = success ? 0.36 : 0.48;
    anim.parryFlashColor = success ? 0x00f5ff : 0xff941a; // Cyan ACCESS DENIED vs Amber AUTH TIMEOUT!
    triggerBurst(anim.parryFlashColor, success ? 0.42 : 0.55);
  }

  function triggerGuardBreak() {
    anim.guardBreakScatter = 1.6;
    triggerBurst(0xff5520, 0.65);
    if (refs.stickyNoteData) {
      refs.stickyNoteData.forEach((n, i) => {
        n.vel.set((i % 2 === 0 ? -1 : 1) * (1.2 + i * 0.25), 1.6 + i * 0.22, 1.4 + i * 0.18);
      });
    }
  }

  function triggerPhase2Shock(duration = 1.6) {
    anim.phase2ShockTimer = duration;
    anim.p2Seen = true;
    if (app.id === 'emp-10') setWeaponMode('split');
    triggerBurst(0x38ff7a, 0.6);
  }

  function triggerFinisherCollapse() {
    anim.defeatedTime = Math.max(anim.defeatedTime, 0.01);
    setBadgeRevoked(true);
  }

  function setEntrancePose(progress = 0) {
    // @85 Elevator arrival walk-in & weapon flourish (progress: 0..1)
    anim.seatedMode = false;
    if (refs.shadowDecal) refs.shadowDecal.visible = true;
    const p = THREE.MathUtils.clamp(progress, 0, 1);
    const step = Math.sin(p * Math.PI * 4);
    pelvis.position.set(0, 0.90 + Math.abs(step) * 0.03, 0);
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set(0.06, 0, 0);
    legL.thigh.rotation.x = step * 0.45 * (1 - p * 0.7);
    legR.thigh.rotation.x = -step * 0.45 * (1 - p * 0.7);
    legL.shin.rotation.x = Math.max(0, -step) * 0.4;
    legR.shin.rotation.x = Math.max(0, step) * 0.4;
    // Confident weapon draw on final 35%
    const draw = THREE.MathUtils.smoothstep(p, 0.55, 1.0);
    armR.upperArm.rotation.set(-0.65 * draw, 0, -0.25 * draw);
    armR.foreArm.rotation.set(-0.55 * draw, 0, 0);
    armL.upperArm.rotation.set(-0.35 * draw, 0, 0.2 * draw);
    armL.foreArm.rotation.set(-0.4 * draw, 0, 0);
    head.rotation.set(-0.06 * draw, 0, 0);
  }

  function setTakeoverPose(chairSeatPos, chairFacingYaw = 0, talkingAmplitude = 0) {
    // @87 Defeat Chair-Takeover Cinematic: cleanly seats ANY of the 13 employees RIGHT ON Mercer's cushion!
    anim.seatedMode = true;
    if (chairSeatPos) {
      root.position.set(chairSeatPos.x, chairSeatPos.y, chairSeatPos.z);
    }
    root.rotation.set(0, chairFacingYaw, 0);

    // Hide combat rings/shadows/trails/beacons cleanly during takeover speech
    if (refs.shadowDecal) refs.shadowDecal.visible = false;
    refs.footingRing.visible = false;
    refs.healBeacon.visible = false;
    refs.guardBarrier.visible = false;
    refs.parryGlint.visible = false;
    if (refs.steamInst) refs.steamInst.visible = false;
    refs.ribbonR.reset();
    if (refs.ribbonL) refs.ribbonL.reset();
    refs.ghosts.forEach((g) => { g.visible = false; }); // the afterimages of the last dodge: they'd stand around the speaker for the whole speech
    if (refs.flaskGroup) refs.flaskGroup.visible = false;

    const talk = THREE.MathUtils.clamp(talkingAmplitude, 0, 1);
    const t = anim.time;
    anim.time += 1 / 60;

    // chairSeatPos is already at chair cushion height (either chair.seatMount local y=0 OR world y=0.48),
    // so pelvis rests right on the leather cushion at y = 0.11!
    pelvis.position.set(0, 0.11, -0.02);
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set(-0.10 + talk * 0.06, Math.sin(t * 1.4) * 0.04, 0);
    head.rotation.set(0.04 + Math.sin(t * 8.5) * 0.07 * talk, Math.sin(t * 1.8) * 0.12, Math.sin(t * 3.1) * 0.04 * talk);

    // Thighs forward 90°, knees bent 90° down to footrest
    legL.thigh.rotation.set(-1.48, 0.08, 0.06);
    legR.thigh.rotation.set(-1.48, -0.08, -0.06);
    legL.shin.rotation.set(1.42, 0, 0);
    legR.shin.rotation.set(1.42, 0, 0);

    // Arms relaxed on executive armrests, right hand gesturing cleanly while speaking!
    armL.upperArm.rotation.set(-0.48, 0, 0.24);
    armL.foreArm.rotation.set(-0.92, 0, -0.14);
    armR.upperArm.rotation.set(-0.56 - talk * 0.32, 0, -0.24);
    armR.foreArm.rotation.set(-0.98 - Math.sin(t * 6.0) * 0.22 * talk, 0, 0.12);

    // Tuck weapons/shields out of the desk camera frame during takeover announcement
    if (refs.shieldGroup) refs.shieldGroup.visible = false;
  }

  // Mutable visualFlags mirror (cinematics like @84 scene-phase2.js may set rig.visualFlags.weaponMode = 'split')
  const rigVisualFlags = {
    weaponMode: app.id === 'emp-10' ? 'coupled' : 'default',
    overrideSurge: false,
    bracePose: false,
    boxKnockedOff: false,
  };

  function triggerHelmetPop() {
    rigVisualFlags.boxKnockedOff = true;
    if (refs.gpuBoxMesh) refs.gpuBoxMesh.visible = false;
    triggerBurst(0x34ff8a, 0.45);
  }

  function setPose(poseNameOrX, optsOrY, zArg, yawArg) {
    // Supports BOTH numeric setPose(x, y, z, yaw) from @83 AND named cinematic poses from @84/@85!
    if (typeof poseNameOrX === 'number') {
      root.position.set(poseNameOrX, optsOrY ?? 0, zArg ?? 0);
      if (typeof yawArg === 'number') root.rotation.y = yawArg;
      return;
    }
    const poseName = String(poseNameOrX || 'combat_ready').toLowerCase();
    const opts = (optsOrY && typeof optsOrY === 'object') ? optsOrY : {};
    if (opts.weaponMode) setWeaponMode(opts.weaponMode);
    if (typeof opts.overrideSurge === 'boolean') rigVisualFlags.overrideSurge = opts.overrideSurge;
    if (typeof opts.bracePose === 'boolean') rigVisualFlags.bracePose = opts.bracePose;

    anim.seatedMode = false;
    if (refs.shadowDecal) refs.shadowDecal.visible = true;
    if (refs.shieldGroup) refs.shieldGroup.visible = true;

    if (poseName === 'maren_override_cast') {
      pelvis.position.set(0, 0.78, 0);
      spine.rotation.set(0.32, -0.18, 0);
      armR.upperArm.rotation.set(-1.35, 0, -0.12);
      armR.foreArm.rotation.set(-0.25, 0, 0);
      armL.upperArm.rotation.set(-1.25, 0, 0.18);
      armL.foreArm.rotation.set(-0.35, 0, 0);
      triggerBurst(0x38ff7a, 0.75);
    } else if (poseName === 'maren_brace_split' || poseName === 'shield_blast') {
      if (poseName === 'maren_brace_split') setWeaponMode('split');
      triggerPhase2Shock(1.2);
      pelvis.position.set(0, 0.80, 0);
      spine.rotation.set(-0.22, 0, 0);
      armL.upperArm.rotation.set(-1.75, 0, -0.28);
      armL.foreArm.rotation.set(-1.25, 0, 0);
      armR.upperArm.rotation.set(-0.75, 0, -0.45);
    } else if (poseName === 'kyle_speedrun_nod') {
      pelvis.position.set(0, 0.88, 0);
      spine.rotation.set(0.14, 0, 0);
      head.rotation.set(0.28, 0, 0.08);
    } else if (poseName === 'elevator_step_out') {
      setEntrancePose(0.55);
    } else if (poseName === 'finisher_collapse') {
      triggerFinisherCollapse();
      pelvis.position.set(0, 0.28, 0);
      pelvis.rotation.set(1.15, 0, 0.22);
    } else {
      // 'combat_ready'
      pelvis.position.set(0, 0.90, 0);
      pelvis.rotation.set(0, 0, 0);
      spine.rotation.set(0.08, 0, 0);
      head.rotation.set(0, 0, 0);
      legL.thigh.rotation.set(0, 0, 0);
      legR.thigh.rotation.set(0, 0, 0);
      legL.shin.rotation.set(0.08, 0, 0);
      legR.shin.rotation.set(0.08, 0, 0);
    }
  }

  function attachExternalWeapon(weaponBundle) {
    // Optional drop-in hook for @54 src/employees/weapon-models.js!
    if (!weaponBundle) return;
    if (weaponBundle.mainHand || weaponBundle.rightMesh) {
      while (bones.weaponSocketR.children.length) bones.weaponSocketR.remove(bones.weaponSocketR.children[0]);
      bones.weaponSocketR.add(weaponBundle.mainHand || weaponBundle.rightMesh);
    }
    if (weaponBundle.offHand || weaponBundle.leftMesh) {
      while (bones.weaponSocketL.children.length) bones.weaponSocketL.remove(bones.weaponSocketL.children[0]);
      bones.weaponSocketL.add(weaponBundle.offHand || weaponBundle.leftMesh);
    }
    refs.externalWeapon = weaponBundle;
  }

  // --- MAIN 60HZ PROCEDURAL ANIMATION & VISUAL TELLS UPDATE ---
  // Supports BOTH update(simState, dt, context) AND update(dt, simState, context)!
  function update(arg1 = {}, arg2 = 1 / 60, context = {}) {
    const simState = (typeof arg1 === 'number') ? (arg2 || {}) : (arg1 || {});
    const rawDt = (typeof arg1 === 'number') ? arg1 : arg2;
    const safeDt = Math.min(Math.max(rawDt || 1 / 60, 0.001), 0.1);
    anim.time += safeDt;
    anim.seatedMode = false;
    if (refs.shadowDecal) refs.shadowDecal.visible = true;
    refs.footingRing.visible = true;
    if (refs.shieldGroup) refs.shieldGroup.visible = true;

    // 1) Sync world transform (supports flat x/y/z/yaw OR pos/rotationY; respects localTransformOnly)
    const sx = simState.x ?? simState.pos?.x ?? root.position.x;
    const sy = simState.y ?? simState.pos?.y ?? 0;
    const sz = simState.z ?? simState.pos?.z ?? root.position.z;
    const syaw = simState.yaw ?? simState.rotationY ?? root.rotation.y;

    if (!options.localTransformOnly) {
      root.position.set(sx, sy, sz);
      root.rotation.y = syaw;
    }

    const vx = simState.vx ?? simState.vel?.x ?? (sx - anim.prevX) / safeDt;
    const vz = simState.vz ?? simState.vel?.z ?? (sz - anim.prevZ) / safeDt;
    const horizSpeed = Math.hypot(vx, vz);
    const yawRate = (syaw - anim.prevYaw) / safeDt;
    anim.prevX = sx;
    anim.prevZ = sz;
    anim.prevYaw = syaw;

    // Transform world velocity into character local space (+Z forward, +X left)
    const cosY = Math.cos(syaw);
    const sinY = Math.sin(syaw);
    const localForwardSpeed = vx * sinY + vz * cosY;
    const localSideSpeed = vx * cosY - vz * sinY;

    // 2) Extract combat & visual flags gracefully (handles BOTH ai-brain lowercase & main.js UPPERCASE enums!)
    // (the engine's snapshot carries the brain's own word for it, "attack" or "roll", in rawState)
    const rawState = simState.rawState || simState.state || simState.actionState || 'idle';
    const state = String(rawState).toLowerCase();
    const vf = simState.visualFlags || rigVisualFlags;
    const animState = String(simState.animState || vf.customState || state).toLowerCase();
    const animTime = simState.animTime ?? simState.stateTimer ?? simState.dodgeTimer ?? 0;

    const maxHp = simState.maxHp || 100;
    const hpRatio = THREE.MathUtils.clamp((simState.hp ?? maxHp) / maxHp, 0, 1);
    const maxStam = simState.maxStamina || 100;
    const stamRatio = THREE.MathUtils.clamp((simState.stamina ?? maxStam) / maxStam, 0, 1);

    const isDead = state === 'dead' || state === 'defeated' || (simState.hp !== undefined && simState.hp <= 0);
    const isExhausted = Boolean(simState.isExhausted || vf.exhausted || state === 'exhausted' || animState === 'exhausted_pant' || (stamRatio < 0.14 && !isDead));
    const isHealing = Boolean(simState.isHealing || vf.healing || state === 'heal' || state === 'healing' || animState === 'flask_heal');
    const isFakeHeal = Boolean(state === 'fake_heal' || animState === 'fake_heal_bait' || vf.fakeHealBait || vf.fakeHealFeint);
    const isRolling = Boolean(state === 'roll' || state === 'dodge' || state === 'dodge_roll' || state === 'blink' || animState === 'fat_roll' || animState === 'blink' || (simState.isInvulnerable && !simState.activeAttack && !state.startsWith('attack')));
    const isBlocking = Boolean(simState.isBlocking || vf.blocking || state === 'block' || state === 'guard' || animState === 'greatshield_guard' || animState === 'breaker_guard');
    const isParrying = Boolean(simState.isParrying || vf.parryStance || state === 'parry' || animState === 'parry_stance');
    const isGuardBroken = Boolean(simState.isGuardBroken || vf.guardBroken || state === 'guard_broken' || animState === 'guard_broken');
    const isStaggered = Boolean(state === 'staggered' || state === 'stagger' || animState === 'pager_stun' || animState === 'ood_glitch' || animState === 'panel_short_circuit');
    const isGrabbed = Boolean(simState.isGrabbed || state === 'grabbed');
    const isAttacking = Boolean(state === 'attack' || state === 'attacking' || simState.activeAttack);
    const isBowing = Boolean(animState === 'bow' || vf.bowing || (state === 'intro' && vf.bowAtStart));
    const isPhase2Shock = Boolean(state === 'phase2_shock' || vf.phase2Shock || vf.bracePose || anim.phase2ShockTimer > 0);
    const isActingCeo = Boolean(simState.isActingCeo || vf.isActingCeo || vf.actingCeo || vf.actingCeoAura);
    const isHyperArmor = Boolean(vf.hyperArmor);

    if (anim.phase2ShockTimer > 0) anim.phase2ShockTimer = Math.max(0, anim.phase2ShockTimer - safeDt);
    if ((context.bossPhase ?? context.bossPos?.phase) === 2) anim.p2Seen = true;

    // Auto-handle special employee visualFlags
    const wantWeaponMode = vf.weaponMode || rigVisualFlags.weaponMode;
    if (app.id === 'emp-10' && wantWeaponMode && wantWeaponMode !== refs.weaponMode) {
      setWeaponMode(wantWeaponMode);
    }
    if (refs.nemesisCrown) {
      refs.nemesisCrown.visible = isActingCeo && !isDead;
      if (isActingCeo) refs.nemesisCrown.rotation.y += safeDt * 2.2;
    }
    if (vf.parrySuccess && anim.parryFlashTimer <= 0) triggerParryFlash(true);
    if (vf.parryWhiff && anim.parryFlashTimer <= 0) triggerParryFlash(false);
    if (vf.guardCounterGlint && anim.parryFlashTimer <= 0) {
      anim.parryFlashTimer = 0.34;
      anim.parryFlashColor = 0xffc428; // Unmistakable golden-amber Guard-Counter chime!
      triggerBurst(0xffc428, 0.36);
    }
    if (vf.tetherTarget) setTetherTarget(vf.tetherTarget);
    else if ((vf.tethersBoss || vf.overrideSurge) && context.bossPos) setTetherTarget(context.bossPos);
    else if (vf.tethersBoss === false && !vf.overrideSurge) anim.tetherTarget = null;
    if (refs.externalWeapon?.update) {
      try { refs.externalWeapon.update(safeDt, simState, context); } catch {}
    }

    // 3) Target Joint Angles (smoothly damped for silky Triple-A animation!)
    let pelY = 0.90;
    let pelPitch = 0, pelRoll = 0, pelYaw = 0;
    let spPitch = 0.08, spYaw = 0, spRoll = 0;
    let hdPitch = 0, hdYaw = 0, hdRoll = 0;
    let uArmLPitch = -0.35, uArmLRoll = 0.18, fArmLPitch = -0.45;
    let uArmRPitch = -0.42, uArmRRoll = -0.22, fArmRPitch = -0.52;
    let thLPitch = 0, thRPitch = 0, shLPitch = 0.08, shRPitch = 0.08;
    let trailActiveR = false;
    let trailActiveL = false;

    // Weapon-class idle stance refinements
    if (app.weaponClass === 'greatshield_spear' || app.weaponClass === 'buffer_shield') {
      uArmLPitch = -0.95; uArmLRoll = -0.18; fArmLPitch = -0.65;
      uArmRPitch = -0.55; uArmRRoll = -0.25; fArmRPitch = -0.55;
    } else if (app.weaponClass === 'greatsword') {
      uArmRPitch = -1.45; uArmRRoll = -0.15; fArmRPitch = -0.85; // rested over shoulder!
      uArmLPitch = -0.55; fArmLPitch = -0.45;
    } else if (app.weaponClass === 'katana') {
      uArmRPitch = -0.68; uArmRRoll = -0.12; fArmRPitch = -0.65;
      uArmLPitch = -0.45; fArmLPitch = -0.55;
    } else if (app.weaponClass === 'dual_blades' || app.weaponClass === 'dual_daggers' || app.weaponClass === 'dual_keyboards') {
      uArmRPitch = -0.72; uArmRRoll = -0.35; fArmRPitch = -0.78;
      uArmLPitch = -0.72; uArmLRoll = 0.35; fArmLPitch = -0.78;
    }

    // Idle breathing cadence
    const breath = Math.sin(anim.time * (isExhausted ? 7.5 : 2.6));
    pelY += breath * (isExhausted ? 0.028 : 0.012);

    // --- LOCOMOTION STRIDE ---
    if (!isDead && !isGrabbed && horizSpeed > 0.35) {
      const strideRate = THREE.MathUtils.clamp(horizSpeed * 1.45, 5, 16);
      anim.walkPhase += safeDt * strideRate;
      const swing = Math.sin(anim.walkPhase);
      const liftL = Math.max(0, Math.cos(anim.walkPhase));
      const liftR = Math.max(0, -Math.cos(anim.walkPhase));
      const speedNorm = THREE.MathUtils.clamp(horizSpeed / 7.5, 0.25, 1.0);

      thLPitch = swing * 0.72 * speedNorm;
      thRPitch = -swing * 0.72 * speedNorm;
      shLPitch = liftL * 0.75 * speedNorm + 0.12;
      shRPitch = liftR * 0.75 * speedNorm + 0.12;
      pelY += Math.abs(Math.cos(anim.walkPhase)) * 0.045 * speedNorm - 0.03 * speedNorm;
      spPitch += THREE.MathUtils.clamp(localForwardSpeed * 0.038, -0.14, 0.32);
      spRoll += THREE.MathUtils.clamp(-localSideSpeed * 0.03, -0.18, 0.18);
      spYaw += swing * 0.12 * speedNorm;
    }

    // --- STATE OVERRIDES (Priority order: Dead > Grabbed > GuardBreak/Stagger > Phase2Shock > Roll > Heal/FakeHeal > Attack > Parry/Block > Bow > Exhausted) ---
    if (isDead) {
      anim.defeatedTime += safeDt;
      const fall = THREE.MathUtils.smoothstep(anim.defeatedTime, 0, 0.75);
      pelY = THREE.MathUtils.lerp(0.85, 0.14, fall);
      pelPitch = fall * 1.42;
      pelRoll = fall * 0.32;
      spPitch = fall * 0.25;
      uArmLPitch = -0.3 + fall * 0.9;
      uArmRPitch = -0.3 + fall * 0.7;
      uArmLRoll = 0.65 * fall;
      uArmRRoll = -0.75 * fall;
      thLPitch = -0.35 * fall;
      thRPitch = -0.15 * fall;
      if (!anim.badgeDropped && anim.defeatedTime > 0.25) {
        anim.badgeDropped = true;
        setBadgeRevoked(true);
      }
    } else if (isGrabbed) {
      // Suspended struggling limbs!
      const flail = Math.sin(anim.time * 22);
      pelY = 0.95;
      spPitch = -0.22;
      hdPitch = -0.15 + Math.sin(anim.time * 16) * 0.18;
      uArmLPitch = -2.2 + flail * 0.35;
      uArmRPitch = -2.2 - flail * 0.35;
      uArmLRoll = 0.45;
      uArmRRoll = -0.45;
      thLPitch = 0.35 + flail * 0.42;
      thRPitch = 0.35 - flail * 0.42;
      shLPitch = 0.55;
      shRPitch = 0.55;
    } else if (isGuardBroken || isStaggered) {
      // Massive readable punish stagger!
      if (animState === 'pager_stun' && app.id === 'emp-04') {
        // Priya checks her blinking red hip pager in confusion!
        pelY = 0.84;
        spPitch = 0.26;
        hdPitch = 0.48;
        hdYaw = -0.42;
        uArmLPitch = -0.55; uArmLRoll = -0.35; fArmLPitch = -1.1;
        uArmRPitch = -0.25; uArmRRoll = -0.35;
      } else {
        // Guard-broken: drops low, arms flung wide open, chest exposed!
        pelY = isGuardBroken ? 0.62 : 0.80;
        spPitch = isGuardBroken ? 0.32 : -0.26;
        hdPitch = isGuardBroken ? 0.38 : -0.28;
        uArmLPitch = -0.55; uArmLRoll = 1.25; fArmLPitch = -0.25;
        uArmRPitch = -0.55; uArmRRoll = -1.25; fArmRPitch = -0.25;
        thLPitch = isGuardBroken ? -0.95 : 0.12;
        shLPitch = isGuardBroken ? 1.55 : 0.2;
        thRPitch = isGuardBroken ? -0.35 : -0.12;
        shRPitch = isGuardBroken ? 0.95 : 0.2;
      }
    } else if (isPhase2Shock) {
      // Bespoke Phase 2 Reactions!
      pelY = 0.82;
      spPitch = -0.24;
      hdPitch = -0.32; // looking UP at the levitating 6-wing Seraph!
      if (app.id === 'emp-01' && refs.devonPhone) {
        // Devon whips out smartphone to record Mercer!
        uArmLPitch = -1.65; uArmLRoll = -0.15; fArmLPitch = -0.45;
        uArmRPitch = -0.30; uArmRRoll = -0.40;
      } else if (app.id === 'emp-02') {
        // Chloe frantically pinch-zooms her tablet in disbelief!
        uArmLPitch = -1.25; uArmLRoll = -0.25; fArmLPitch = -0.85;
        uArmRPitch = -1.15; uArmRRoll = 0.32; fArmRPitch = -0.95 + Math.sin(anim.time * 20) * 0.18;
      } else {
        // Shield eyes / brace against emerald glare!
        uArmLPitch = -1.85; uArmLRoll = -0.35; fArmLPitch = -1.35;
        uArmRPitch = -0.75; uArmRRoll = -0.55; fArmRPitch = -0.55;
      }
    } else if (isRolling) {
      // Tucked Soulslike Dodge Roll / Fat-Roll / Blink
      // One somersault over the roll's real length (0.60 to 0.73 s), then up out of the crouch: that is the
      // moment in which he can be caught. A blink is a low dash, nobody turns head over heels in it.
      const rollDur = simState.rollDuration > 0 ? simState.rollDuration : 0.62;
      const rollT = simState.rollElapsed > 0 ? simState.rollElapsed : animTime;
      const isHeavyRoll = animState === 'fat_roll' || app.id === 'emp-05';
      if (state === 'blink' || animState.startsWith('blink')) {
        pelY = 0.70;
        spPitch = 0.46;
        thLPitch = -0.85; thRPitch = 0.50;
        shLPitch = 1.05; shRPitch = 0.45;
        uArmLPitch = 0.55; fArmLPitch = -0.35;
        uArmRPitch = 0.45; fArmRPitch = -0.40;
      } else {
        const u = THREE.MathUtils.clamp(rollT / (rollDur * 0.84), 0, 1);
        const up = THREE.MathUtils.smoothstep(rollT / rollDur, 0.76, 1);
        const tuck = 1 - up;
        pelY = THREE.MathUtils.lerp(0.44 + Math.sin(u * Math.PI) * (isHeavyRoll ? 0.14 : 0.24), 0.70, up);
        pelPitch = u * Math.PI * 2;
        spPitch = 0.38 + 0.34 * tuck;
        thLPitch = -0.55 - 0.70 * tuck; thRPitch = -0.15 - 1.10 * tuck;
        shLPitch = 0.75 + 0.90 * tuck; shRPitch = 0.60 + 1.05 * tuck;
        uArmLPitch = -0.45 - 0.65 * tuck; fArmLPitch = -0.55 - 0.65 * tuck;
        uArmRPitch = -0.45 - 0.65 * tuck; fArmRPitch = -0.55 - 0.65 * tuck;
      }
    } else if (isHealing || isFakeHeal) {
      // REAL ESPRESSO HEAL vs GIDEON/MAREN FAKE-HEAL BAIT!
      pelY = 0.86;
      if (isFakeHeal && !isHealing) {
        // Crooked 1-hand flask raise, NO beacon, weapon cocked behind hip!
        spPitch = 0.14;
        spYaw = -0.38;
        hdPitch = -0.05;
        uArmLPitch = -1.45; uArmLRoll = -0.22; fArmLPitch = -1.15;
        uArmRPitch = 0.35; uArmRRoll = -0.38; fArmRPitch = -0.85; // weapon poised to snap-counter!
      } else {
        // Full unmistakable chug pose — head tilted back, flask pressed to mouth!
        spPitch = -0.14;
        hdPitch = -0.38 + Math.sin(anim.time * 10) * 0.06;
        uArmLPitch = -1.95; uArmLRoll = -0.38; fArmLPitch = -1.45;
        // Two-hand hold for Gideon/Devon, relaxed weapon drop for others
        uArmRPitch = (app.id === 'emp-09' || app.id === 'emp-01') ? -1.55 : -0.22;
        uArmRRoll = (app.id === 'emp-09' || app.id === 'emp-01') ? 0.28 : -0.32;
        fArmRPitch = (app.id === 'emp-09' || app.id === 'emp-01') ? -1.25 : -0.35;
      }
    } else if (isAttacking) {
      // Dynamic Attack Windup -> Snappy Active Slash/Thrust -> Recovery
      const atk = simState.activeAttack || {};
      const windup = atk.windup || 0.28;
      const active = atk.active || 0.16;
      const recovery = atk.recovery || 0.32;
      const t = simState.moveElapsed ?? animTime;
      const kind = atk.kind || 'light';

      if (t < windup) {
        // Coiled anticipation telegraph!
        const w = THREE.MathUtils.clamp(t / Math.max(0.05, windup), 0, 1);
        const coil = THREE.MathUtils.smoothstep(w, 0, 1);
        if (kind === 'heavy' || animState === 'vault_slam' || animState === 'rotary_rev_slam') {
          pelY = 0.86 + (animState === 'vault_slam' ? Math.sin(coil * Math.PI) * 0.85 : 0);
          spPitch = -0.24 * coil;
          spYaw = -0.55 * coil;
          uArmRPitch = -2.55 * coil; uArmRRoll = -0.25; fArmRPitch = -0.35;
          uArmLPitch = -1.95 * coil; uArmLRoll = 0.22;
        } else if (kind === 'lunge' || animState === 'shield_poke' || animState === 'iaido_draw') {
          // Sprinter low crouch / iaido crouch!
          pelY = 0.72;
          spPitch = 0.42 * coil;
          spYaw = -0.68 * coil;
          uArmRPitch = 0.35 * coil; fArmRPitch = -1.1;
          uArmLPitch = -0.85; fArmLPitch = -0.75;
        } else {
          spPitch = 0.16 * coil;
          spYaw = -0.62 * coil;
          uArmRPitch = -1.45 * coil; uArmRRoll = -0.55 * coil; fArmRPitch = -0.65;
        }
      } else if (t < windup + active) {
        // Snappy Active Swing / Thrust + LIVE WEAPON RIBBON TRAILS!
        const a = THREE.MathUtils.clamp((t - windup) / Math.max(0.04, active), 0, 1);
        trailActiveR = true;
        if (refs.ribbonL && (app.weaponClass === 'dual_blades' || app.weaponClass === 'dual_daggers' || app.weaponClass === 'dual_keyboards' || refs.weaponMode === 'split' || app.id === 'emp-11')) {
          trailActiveL = true;
        }
        if (kind === 'heavy' || animState === 'vault_slam' || animState === 'rotary_rev_slam') {
          pelY = 0.76;
          spPitch = THREE.MathUtils.lerp(-0.24, 0.56, a);
          spYaw = THREE.MathUtils.lerp(-0.55, 0.42, a);
          uArmRPitch = THREE.MathUtils.lerp(-2.55, -0.22, a);
          fArmRPitch = -0.18;
          uArmLPitch = THREE.MathUtils.lerp(-1.95, -0.30, a);
        } else if (kind === 'lunge' || animState === 'shield_poke') {
          pelY = 0.78;
          spPitch = 0.38;
          spYaw = THREE.MathUtils.lerp(-0.5, 0.65, a);
          uArmRPitch = -1.48; uArmRRoll = 0.08; fArmRPitch = -0.06; // Full forward spear/dagger thrust!
          if (trailActiveL) { uArmLPitch = -1.45; fArmLPitch = -0.08; }
        } else {
          // Crisp horizontal cleave / dual flurry
          const sweep = Math.sin(a * Math.PI);
          spPitch = 0.24;
          spYaw = THREE.MathUtils.lerp(-0.62, 0.85, a);
          uArmRPitch = -1.22; uArmRRoll = THREE.MathUtils.lerp(-0.85, 0.58, a); fArmRPitch = -0.20;
          if (trailActiveL) {
            uArmLPitch = -1.22; uArmLRoll = THREE.MathUtils.lerp(0.85, -0.58, a); fArmLPitch = -0.20;
          }
          pelY = 0.82 - sweep * 0.05;
        }
      } else {
        // Committed Recovery Follow-through (clearly readable boss punish window!)
        const rec = THREE.MathUtils.clamp((t - windup - active) / Math.max(0.08, recovery), 0, 1);
        const hold = 1 - rec;
        spPitch = 0.34 * hold;
        spYaw = 0.58 * hold;
        uArmRPitch = -0.55 - 0.35 * hold;
        uArmRRoll = 0.38 * hold;
        fArmRPitch = -0.28;
        // Chloe greed_escalation: drops buckler guard and leans recklessly forward!
        if (app.id === 'emp-02' && (vf.greedLevel || 0) > 0.45) {
          spPitch += 0.26 * hold;
          uArmLPitch = 0.25; uArmLRoll = 0.55;
        }
      }
    } else if (isParrying || isBlocking) {
      // Crisp Guard / Parry Stance
      pelY = 0.82;
      spPitch = 0.18;
      if (isParrying) {
        // Blade angled diagonally across chest + bright star glint!
        spYaw = -0.28;
        uArmRPitch = -1.45; uArmRRoll = 0.42; fArmRPitch = -0.95;
        uArmLPitch = -1.25; uArmLRoll = -0.32; fArmLPitch = -0.85;
      } else {
        // Shield wall / Buckler / Breaker guard
        spYaw = 0.22;
        uArmLPitch = -1.35; uArmLRoll = -0.42; fArmLPitch = -0.95;
        uArmRPitch = -0.85; uArmRRoll = -0.18; fArmRPitch = -0.65;
      }
    } else if (isBowing) {
      // Kyle's polite 1.1s speedrunner bow emote!
      pelY = 0.86;
      spPitch = 0.62;
      hdPitch = 0.32;
      uArmLPitch = -0.12; uArmLRoll = 0.08; fArmLPitch = -0.18;
      uArmRPitch = -0.12; uArmRRoll = -0.08; fArmRPitch = -0.18;
    } else if (isExhausted) {
      // UNMISTAKABLE STAMINA-EXHAUSTED PANTING TELL!
      if (app.id === 'emp-10') {
        // Maren stays composed — upright slight knee bend, shoulders heaving
        pelY = 0.80 + breath * 0.025;
        spPitch = 0.28 + breath * 0.05;
        hdPitch = 0.18;
      } else {
        // Hunched way over, hands near knees / weapon drooping to marble floor!
        pelY = 0.72 + breath * 0.03;
        spPitch = 0.68 + breath * 0.08;
        hdPitch = 0.38 - breath * 0.06;
        uArmLPitch = -0.58; uArmLRoll = 0.14; fArmLPitch = -0.25;
        uArmRPitch = -0.42; uArmRRoll = -0.22; fArmRPitch = -0.18;
        thLPitch = -0.35; shLPitch = 0.58;
        thRPitch = -0.30; shRPitch = 0.52;
      }
    }

    // Apply hit knockback impulse decay
    if (Math.abs(anim.knockPitch) > 0.002 || Math.abs(anim.knockRoll) > 0.002) {
      spPitch += anim.knockPitch;
      spRoll += anim.knockRoll;
      anim.knockPitch = damp(anim.knockPitch, 0, 12, safeDt);
      anim.knockRoll = damp(anim.knockRoll, 0, 12, safeDt);
    }

    // Smoothly damp skeleton bones (faster snap during rolls/attacks!)
    const snap = isRolling || isAttacking ? 24 : 14;
    pelvis.position.y = damp(pelvis.position.y, pelY, snap, safeDt);
    if (!isRolling && pelvis.rotation.x > Math.PI) pelvis.rotation.x -= Math.PI * 2; // a full turn is upright again
    pelvis.rotation.x = isRolling ? pelPitch : damp(pelvis.rotation.x, pelPitch, snap, safeDt);
    pelvis.rotation.z = damp(pelvis.rotation.z, pelRoll, snap, safeDt);
    pelvis.rotation.y = damp(pelvis.rotation.y, pelYaw, snap, safeDt);

    spine.rotation.x = damp(spine.rotation.x, spPitch, snap, safeDt);
    spine.rotation.y = damp(spine.rotation.y, spYaw, snap, safeDt);
    spine.rotation.z = damp(spine.rotation.z, spRoll, snap, safeDt);

    head.rotation.x = damp(head.rotation.x, hdPitch, snap, safeDt);
    head.rotation.y = damp(head.rotation.y, hdYaw, snap, safeDt);
    head.rotation.z = damp(head.rotation.z, hdRoll, snap, safeDt);

    armL.upperArm.rotation.x = damp(armL.upperArm.rotation.x, uArmLPitch, snap, safeDt);
    armL.upperArm.rotation.z = damp(armL.upperArm.rotation.z, uArmLRoll, snap, safeDt);
    armL.foreArm.rotation.x = damp(armL.foreArm.rotation.x, fArmLPitch, snap, safeDt);

    armR.upperArm.rotation.x = damp(armR.upperArm.rotation.x, uArmRPitch, snap, safeDt);
    armR.upperArm.rotation.z = damp(armR.upperArm.rotation.z, uArmRRoll, snap, safeDt);
    armR.foreArm.rotation.x = damp(armR.foreArm.rotation.x, fArmRPitch, snap, safeDt);

    legL.thigh.rotation.x = damp(legL.thigh.rotation.x, thLPitch, snap, safeDt);
    legR.thigh.rotation.x = damp(legR.thigh.rotation.x, thRPitch, snap, safeDt);
    legL.shin.rotation.x = damp(legL.shin.rotation.x, shLPitch, snap, safeDt);
    legR.shin.rotation.x = damp(legR.shin.rotation.x, shRPitch, snap, safeDt);

    // 4) Expressive Brows & Bespoke Employee Micro-Animations!
    if (refs.browL && refs.browR) {
      const shock = isPhase2Shock || isGrabbed ? 1 : 0;
      const angry = isAttacking ? 1 : 0;
      refs.browL.position.y = 0.144 + shock * 0.012 - (isExhausted ? 0.005 : 0);
      refs.browR.position.y = 0.144 + shock * 0.012 - (isExhausted ? 0.005 : 0);
      refs.browL.rotation.z = shock * 0.25 - angry * 0.22;
      refs.browR.rotation.z = -shock * 0.25 + angry * 0.22;
    }

    // Secondary physics: Lanyard pendulum, ponytail, coat tail
    if (refs.lanyardPivot) {
      const targetLanX = THREE.MathUtils.clamp(-localForwardSpeed * 0.065 + (isExhausted ? 0.55 : 0), -0.5, 0.85);
      const targetLanZ = THREE.MathUtils.clamp(localSideSpeed * 0.07 + yawRate * 0.08, -0.55, 0.55);
      refs.lanyardPivot.rotation.x = damp(refs.lanyardPivot.rotation.x, targetLanX, 9, safeDt);
      refs.lanyardPivot.rotation.z = damp(refs.lanyardPivot.rotation.z, targetLanZ, 9, safeDt);
    }
    if (refs.ponytail) {
      refs.ponytail.rotation.x = damp(refs.ponytail.rotation.x, 0.28 + horizSpeed * 0.08, 10, safeDt);
      refs.ponytail.rotation.z = damp(refs.ponytail.rotation.z, Math.sin(anim.walkPhase) * 0.16, 10, safeDt);
    }
    if (refs.coatTail) {
      refs.coatTail.rotation.x = damp(refs.coatTail.rotation.x, 0.08 + horizSpeed * 0.095 + (isPhase2Shock ? 0.42 : 0), 9, safeDt);
    }

    // Bespoke employee props & dynamic states
    if (refs.flaskGroup) refs.flaskGroup.visible = (isHealing || isFakeHeal) && !isDead;
    if (refs.devonPhone) refs.devonPhone.visible = isPhase2Shock && !isDead;

    // Devon: whip articulation (extends taut on attack, limps/tangles when exhausted!)
    if (refs.whipSegments) {
      const whipFreq = isAttacking ? 18 : 4;
      const whipAmp = isAttacking ? 0.08 : (isExhausted ? 0.42 : 0.18);
      refs.whipSegments.forEach((seg, idx) => {
        seg.rotation.x = (isExhausted ? 0.32 : 0.08) + Math.sin(anim.time * whipFreq - idx * 0.7) * whipAmp;
        seg.rotation.y = Math.cos(anim.time * whipFreq * 0.8 - idx * 0.5) * whipAmp * 0.7;
      });
    }

    // Chloe: greed_escalation nib & trail color shift (cyan -> amber -> crimson) + LOW BATTERY tablet!
    if (refs.chloeNibMat) {
      const greed = THREE.MathUtils.clamp(vf.greedLevel ?? 0, 0, 1);
      const colHex = greed > 0.65 ? 0xff2848 : greed > 0.3 ? 0xffaa18 : 0x00e5ff;
      refs.chloeNibMat.color.setHex(colHex);
      refs.chloeNibMat.emissive.setHex(colHex);
      refs.ribbonR.setColor(colHex);
      refs.chloeAnchors?.forEach((a, i) => { a.rotation.y += safeDt * (3 + i * 2); a.rotation.x += safeDt * 2; });
    }
    if (refs.tabletScrMat) {
      const tex = getSharedTextures();
      const wantLow = isExhausted || isGuardBroken;
      if (wantLow && refs.tabletScrMat.map !== tex.tabletLowBat) {
        refs.tabletScrMat.map = tex.tabletLowBat;
        refs.tabletScrMat.emissive.setHex(0xff3048);
        refs.tabletScrMat.needsUpdate = true;
      } else if (!wantLow && refs.tabletScrMat.map !== tex.tabletScreen) {
        refs.tabletScrMat.map = tex.tabletScreen;
        refs.tabletScrMat.emissive.setHex(0x00e5ff);
        refs.tabletScrMat.needsUpdate = true;
      }
    }

    // Priya: blinking red hip pager during pager_stun / alert-fatigue!
    if (refs.pagerLedMat) {
      const pagerAlert = Boolean(vf.pagerFlash || animState === 'pager_stun');
      const blink = 0.6 + 0.4 * Math.sin(anim.time * (pagerAlert ? 7 : 3));
      refs.pagerLedMat.color.setHex(pagerAlert ? 0xff1e38 : 0x00ff99);
      refs.pagerLedMat.emissive.setHex(pagerAlert ? 0xff1e38 : 0x00ff99);
      refs.pagerLedMat.emissiveIntensity = blink * (pagerAlert ? 3.6 : 1.5);
    }

    // Toby: telescoping Sprint Spear + 6 live sticky notes synced to vf.shieldStickyNotes!
    if (refs.sprintSpearTele) {
      const ext = (isAttacking && (animState === 'shield_poke' || simState.activeAttack?.kind === 'lunge')) ? 0.45 : 0;
      refs.sprintSpearTele.position.z = damp(refs.sprintSpearTele.position.z, ext, 22, safeDt);
    }
    if (refs.stickyNoteInst && refs.stickyNoteData) {
      const noteCount = typeof vf.shieldStickyNotes === 'number' ? vf.shieldStickyNotes : refs.stickyNoteData.length;
      const eTmp = new THREE.Euler();
      if (anim.guardBreakScatter > 0) {
        anim.guardBreakScatter = Math.max(0, anim.guardBreakScatter - safeDt);
        refs.stickyNoteData.forEach((n, idx) => {
          n.pos.addScaledVector(n.vel, safeDt);
          n.vel.y -= 4.5 * safeDt;
          n.rx += safeDt * 7;
          n.ry += safeDt * 5;
          eTmp.set(n.rx, n.ry, n.homeRotZ);
          _tmpQuat.setFromEuler(eTmp);
          _tmpScale.setScalar(1);
          _tmpInstMat.compose(n.pos, _tmpQuat, _tmpScale);
          refs.stickyNoteInst.setMatrixAt(idx, _tmpInstMat);
        });
      } else {
        refs.stickyNoteData.forEach((n, idx) => {
          n.pos.lerp(n.homePos, safeDt * 6);
          n.rx = damp(n.rx, 0, 8, safeDt);
          n.ry = damp(n.ry, 0, 8, safeDt);
          eTmp.set(n.rx, n.ry, n.homeRotZ);
          _tmpQuat.setFromEuler(eTmp);
          _tmpScale.setScalar(idx < noteCount ? 1 : 0.0001);
          _tmpInstMat.compose(n.pos, _tmpQuat, _tmpScale);
          refs.stickyNoteInst.setMatrixAt(idx, _tmpInstMat);
        });
      }
      refs.stickyNoteInst.instanceMatrix.needsUpdate = true;
    }

    // Gideon: Wafer Greatsword copper-emerald overclock & fake-heal tip glint!
    if (refs.gideonTraceMat) {
      const overclock = Boolean(vf.waferOverclocked || vf.rev2GoldCircuit || isFakeHeal);
      const colHex = vf.waferOverclocked ? 0xff9428 : vf.rev2GoldCircuit ? 0xffd24c : 0x38ff7a;
      refs.gideonTraceMat.color.setHex(colHex);
      refs.gideonTraceMat.emissive.setHex(colHex);
      refs.gideonTraceMat.emissiveIntensity = overclock ? (2.6 + Math.sin(anim.time * 5) * 0.5) : 1.7;
    }

    // Elena: AR visor profiling glint & blade shimmer
    if (app.id === 'emp-06' && refs.glassesLensMat) {
      const prof = Boolean(vf.profilingGlint);
      refs.glassesLensMat.emissiveIntensity = prof ? 3.4 : (isExhausted ? 0.2 : 0.9);
    }

    // Sora: Gradient Scythe shifts violet -> cyan with WorkLink confidence, crimson on OOD glitch! + 3 orbiting motes
    if (refs.scytheBladeMat) {
      const conf = THREE.MathUtils.clamp(vf.confidenceLevel ?? vf.worklinkConfidence ?? vf.confidence ?? 0, 0, 1);
      if (vf.oodGlitch || animState === 'ood_glitch') {
        const flick = Math.sin(anim.time * 7) > 0 ? 0xff2848 : 0xff6a30;
        refs.scytheBladeMat.color.setHex(flick);
        refs.scytheBladeMat.emissive.setHex(flick);
        refs.ribbonR.setColor(flick);
      } else {
        _tmpColor.setHex(0xa46bff).lerp(new THREE.Color(0x00f5ff), conf);
        refs.scytheBladeMat.color.copy(_tmpColor);
        refs.scytheBladeMat.emissive.copy(_tmpColor);
        refs.ribbonR.setColor(_tmpColor.getHex());
      }
      if (refs.telemetryMoteInst) {
        const orbR = 0.42 + conf * 0.14;
        const orbSpd = 2.0 + conf * 3.5;
        refs.telemetryMoteMat.color.copy(refs.scytheBladeMat.color);
        refs.telemetryMoteMat.emissive.copy(refs.scytheBladeMat.emissive);
        const eTmp = new THREE.Euler();
        _tmpScale.setScalar(1);
        for (let i = 0; i < 3; i++) {
          const ang = anim.time * orbSpd + (i * Math.PI * 2) / 3;
          _tmpV1.set(Math.cos(ang) * orbR, Math.sin(ang * 1.5) * 0.14 + 0.18, Math.sin(ang) * orbR - 0.12);
          eTmp.set(0, anim.time * 4 + i, 0);
          _tmpQuat.setFromEuler(eTmp);
          _tmpInstMat.compose(_tmpV1, _tmpQuat, _tmpScale);
          refs.telemetryMoteInst.setMatrixAt(i, _tmpInstMat);
        }
        refs.telemetryMoteInst.instanceMatrix.needsUpdate = true;
      }
    }

    // Hank: Rotary Floor Buffer disc spinning + 480V Breaker Shield 6 live LEDs (1-DC InstancedMesh) + P2 goggles!
    if (refs.bufferDisc) {
      const rpm = isExhausted ? 1.5 : (isAttacking ? 26 : 9);
      refs.bufferDisc.rotation.y += safeDt * rpm;
    }
    if (refs.breakerLedInst) {
      const cap = THREE.MathUtils.clamp(vf.shieldCharge ?? vf.capacitorCharge ?? 0, 0, 1);
      for (let idx = 0; idx < 6; idx++) {
        const thresh = (idx + 1) / 6;
        const lit = cap >= thresh - 0.08;
        _tmpColor.setHex(lit ? (cap > 0.78 ? 0x38f4ff : 0xffbe28) : 0x382814);
        refs.breakerLedInst.setColorAt(idx, _tmpColor);
      }
      if (refs.breakerLedInst.instanceColor) refs.breakerLedInst.instanceColor.needsUpdate = true;
    }
    if (refs.hankGoggles) {
      // Smoothly pull safety goggles from cap brim down over eyes once Phase 2 starts!
      const targetY = anim.p2Seen ? 0.122 : 0.175;
      const targetZ = anim.p2Seen ? 0.108 : 0.105;
      refs.hankGoggles.position.y = damp(refs.hankGoggles.position.y, targetY, 8, safeDt);
      refs.hankGoggles.position.z = damp(refs.hankGoggles.position.z, targetZ, 8, safeDt);
    }

    // Kyle: cycling RGB mechanical keyboards + boxKnockedOff face reveal + startled box-tilt & split-timer!
    if (refs.kyleKeyboards) {
      const hue = (anim.time * 0.45) % 1;
      _tmpColor.setHSL(hue, 0.95, 0.58);
      refs.kyleKeyboards.forEach((kb, i) => {
        const c = i === 0 ? _tmpColor : _tmpColor.clone().offsetHSL(0.35, 0, 0);
        kb.rgbStripMat.emissive.copy(c);
        kb.rgbStripMat.emissiveIntensity = isExhausted ? 0.35 : 2.2;
        kb.keysMat.emissive.copy(c);
        kb.keysMat.emissiveIntensity = isExhausted ? 0.25 : 1.5;
        kb.cable.rotation.y = Math.sin(anim.time * 10 + i) * (0.25 + horizSpeed * 0.06);
      });
    }
    if (refs.gpuBoxMesh) {
      const popped = Boolean(vf.boxKnockedOff || rigVisualFlags.boxKnockedOff);
      refs.gpuBoxMesh.visible = !popped;
      if (refs.splitTimerMat) {
        const broken = Boolean(vf.noHitBroken || (vf.noHitStreak === false && hpRatio < 0.99));
        refs.gpuBoxMesh.rotation.z = damp(refs.gpuBoxMesh.rotation.z, broken ? -0.14 : 0.06, 10, safeDt);
        refs.splitTimerMat.color.setHex(broken ? 0xff2840 : 0x28ff78);
        refs.splitTimerMat.emissive.setHex(broken ? 0xff2840 : 0x28ff78);
      }
    }

    // Quinn Hale / Maren: Live Tether / Override Surge Energy Beam!
    if (refs.tetherBeam) {
      if (anim.tetherTarget && !isDead) {
        refs.tetherBeam.visible = true;
        _tmpV1.set(0.25, 1.05, 0.25); // local start near left hand
        _tmpV2.copy(anim.tetherTarget);
        root.worldToLocal(_tmpV2);
        const dist = _tmpV1.distanceTo(_tmpV2);
        refs.tetherBeam.position.copy(_tmpV1).add(_tmpV2).multiplyScalar(0.5);
        refs.tetherBeam.scale.set(1, Math.max(0.05, dist), 1);
        refs.tetherBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), _tmpV2.clone().sub(_tmpV1).normalize());
        refs.tetherBeamMat.opacity = 0.72 + Math.sin(anim.time * 6) * 0.14;
      } else {
        refs.tetherBeam.visible = false;
      }
    }

    // 5) UNMISTAKABLE COMBAT TELLS UPDATE
    // (a) Footing Ring color & pulse: it glides from one state into the next (blocking on and off made it blink)
    const glide = 1 - Math.exp(-safeDt * 10);
    if (isDead) {
      refs.footingRing.visible = false;
    } else {
      let hex = app.accent, op = 0.30, sc = 1.0;
      if (isHealing) { hex = 0xffc830; op = 0.85; sc = 1.0 + Math.sin(anim.time * 5) * 0.08; }
      else if (isExhausted || isGuardBroken) { hex = 0xff2c38; op = 0.76 + Math.sin(anim.time * 5) * 0.12; sc = 1.0 + Math.sin(anim.time * 5) * 0.04; }
      else if (isParrying || isBlocking) { hex = 0x38f2ff; op = 0.68; sc = 1.06; }
      else if (isActingCeo) { hex = 0xffd24c; op = 0.55; sc = 1.05; }
      refs.footingRingMat.color.lerp(_tmpColor.setHex(hex), glide);
      refs.footingRingMat.opacity += (op - refs.footingRingMat.opacity) * glide;
      refs.footingRing.scale.setScalar(refs.footingRing.scale.x + (sc - refs.footingRing.scale.x) * glide);
    }

    // (b) Healing Beacon (ONLY on REAL heal — NEVER on fake_heal so players can read the bait!)
    anim.healShown = isDead ? 0 : (anim.healShown || 0) + ((isHealing ? 1 : 0) - (anim.healShown || 0)) * glide;
    refs.healBeacon.visible = anim.healShown > 0.02;
    if (refs.healBeacon.visible && refs.healSparksInst) {
      refs.healPillarMat.opacity = (0.28 + Math.sin(anim.time * 4) * 0.07) * anim.healShown;
      _tmpQuat.identity();
      for (let i = 0; i < 8; i++) {
        const ph = (anim.time * 2.2 + (i / 8) * Math.PI * 2) % (Math.PI * 2);
        const h = (ph / (Math.PI * 2)) * 2.2;
        const rad = 0.48 - h * 0.08;
        const sc = Math.max(0.01, (1.0 - h / 2.6) * anim.healShown);
        _tmpV1.set(Math.cos(ph * 2.5) * rad, 0.15 + h, Math.sin(ph * 2.5) * rad);
        _tmpScale.setScalar(sc);
        _tmpInstMat.compose(_tmpV1, _tmpQuat, _tmpScale);
        refs.healSparksInst.setMatrixAt(i, _tmpInstMat);
      }
      refs.healSparksInst.instanceMatrix.needsUpdate = true;
    }

    // (c) Stamina Exhaustion Steam / Sweat Puffs (1-DC InstancedMesh!)
    if (isExhausted && !isDead) {
      refs.steamTimer += safeDt;
      if (refs.steamTimer > 0.085) {
        refs.steamTimer = 0;
        const slot = refs.steamData.find((p) => !p.active);
        if (slot) {
          slot.active = true;
          slot.x = (Math.random() - 0.5) * 0.38;
          slot.y = 1.15 + Math.random() * 0.35;
          slot.z = (Math.random() - 0.5) * 0.24;
          slot.life = 0;
          slot.maxLife = 0.55 + Math.random() * 0.25;
          slot.vx = (Math.random() - 0.5) * 0.55;
          slot.vy = 0.75 + Math.random() * 0.55;
          slot.vz = (Math.random() - 0.5) * 0.55;
        }
      }
    }
    let anySteam = false;
    _tmpQuat.identity();
    for (let i = 0; i < refs.steamData.length; i++) {
      const p = refs.steamData[i];
      if (!p.active) {
        _tmpV1.set(0, -10, 0);
        _tmpScale.setScalar(0.0001);
        _tmpInstMat.compose(_tmpV1, _tmpQuat, _tmpScale);
        refs.steamInst.setMatrixAt(i, _tmpInstMat);
        continue;
      }
      p.life += safeDt;
      const u = p.life / p.maxLife;
      if (u >= 1) {
        p.active = false;
        _tmpV1.set(0, -10, 0);
        _tmpScale.setScalar(0.0001);
        _tmpInstMat.compose(_tmpV1, _tmpQuat, _tmpScale);
        refs.steamInst.setMatrixAt(i, _tmpInstMat);
        continue;
      }
      anySteam = true;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.z += p.vz * safeDt;
      const sc = (0.6 + u * 1.4) * (1 - u * 0.65);
      _tmpV1.set(p.x, p.y, p.z);
      _tmpScale.setScalar(Math.max(0.01, sc));
      _tmpInstMat.compose(_tmpV1, _tmpQuat, _tmpScale);
      refs.steamInst.setMatrixAt(i, _tmpInstMat);
    }
    refs.steamInst.visible = anySteam;
    if (anySteam) refs.steamInst.instanceMatrix.needsUpdate = true;

    // (d) Guard Barrier & 4-Point Star Parry Glint
    const barrierWant = isDead ? 0 : isParrying ? 0.55 : isBlocking ? 0.32 : 0;
    refs.guardBarrierMat.opacity = isDead ? 0 : refs.guardBarrierMat.opacity + (barrierWant - refs.guardBarrierMat.opacity) * glide;
    refs.guardBarrier.visible = refs.guardBarrierMat.opacity > 0.01;
    if (refs.guardBarrier.visible) {
      refs.guardBarrier.rotation.y = Math.sin(anim.time * 4) * 0.08;
    }

    if (anim.parryFlashTimer > 0) anim.parryFlashTimer = Math.max(0, anim.parryFlashTimer - safeDt);
    const showGlint = (isParrying || anim.parryFlashTimer > 0 || Boolean(vf.parryGlint || vf.guardCounterGlint)) && !isDead;
    refs.parryGlint.visible = showGlint;
    if (showGlint) {
      const col = anim.parryFlashTimer > 0 ? anim.parryFlashColor : (vf.guardCounterGlint ? 0xffc428 : 0xffffff);
      refs.parryGlintMat.color.setHex(col);
      const sc = anim.parryFlashTimer > 0 ? 1.55 : (0.95 + Math.sin(anim.time * 7) * 0.14);
      refs.parryGlint.scale.setScalar(sc);
      refs.parryGlint.rotation.z += safeDt * 6;
    }

    // (e) Expanding Burst Ring
    if (refs.burstTimer > 0) {
      refs.burstTimer = Math.max(0, refs.burstTimer - safeDt);
      const u = 1 - refs.burstTimer / Math.max(0.05, refs.burstDuration || 0.4);
      refs.burstRing.scale.setScalar(0.7 + u * 2.8);
      refs.burstRingMat.opacity = Math.min(1, u * 6) * (1 - u) * 0.72;
      if (refs.burstTimer <= 0) refs.burstRing.visible = false;
    }

    // (f) Hit glow: up over four pictures, down over many, and the next blow goes on from where it is (never white, dark, white)
    if (anim.hitFlashTimer > 0) {
      anim.hitFlashTimer = Math.max(0, anim.hitFlashTimer - safeDt);
      const want = anim.hitFlashTimer / 0.3;
      anim.hitGlow = want > (anim.hitGlow || 0) ? Math.min(want, (anim.hitGlow || 0) + safeDt * 14) : want;
      const f = anim.hitGlow * 0.74;
      flashableMats.forEach((m, i) => {
        m.emissive.setHex(0xffffff);
        m.emissiveIntensity = f * 1.45;
        if (anim.hitFlashTimer <= 0) {
          anim.hitGlow = 0;
          m.emissive.copy(baseEmissives[i].color);
          m.emissiveIntensity = baseEmissives[i].intensity;
        }
      });
    } else if (isHyperArmor && !isDead) {
      const pulse = 0.62 + Math.sin(anim.time * 6) * 0.15;
      mats.primary.emissive.setHex(0xffb020);
      mats.primary.emissiveIntensity = pulse;
      mats.sleeve.emissive.setHex(0xffb020);
      mats.sleeve.emissiveIntensity = pulse * 0.8;
    } else if (mats.primary.emissiveIntensity !== baseEmissives[1].intensity) {
      mats.primary.emissive.copy(baseEmissives[1].color);
      mats.primary.emissiveIntensity = baseEmissives[1].intensity;
      mats.sleeve.emissive.copy(baseEmissives[3].color);
      mats.sleeve.emissiveIntensity = baseEmissives[3].intensity;
    }

    // (g) Pooled Dodge / Dash / Blink Afterimage Ghosts (world-anchored inside local group via inverse transform!)
    root.updateMatrixWorld(true);
    _tmpMat4.copy(root.matrixWorld).invert();

    const wantGhost = (isRolling || vf.speedGhosts || Boolean(vf.blinkGhost)) && !isDead;
    if (wantGhost) {
      refs.ghostTimer += safeDt;
      if (refs.ghostTimer >= 0.065) {
        refs.ghostTimer = 0;
        const gSlot = refs.ghosts.find((g) => !g.visible);
        if (gSlot) {
          gSlot.visible = true;
          gSlot.userData.life = 0;
          if (vf.blinkGhost && typeof vf.blinkGhost.x === 'number') {
            gSlot.userData.worldPos.set(vf.blinkGhost.x, 0, vf.blinkGhost.z);
            gSlot.userData.worldYaw = vf.blinkGhost.yaw ?? syaw;
          } else {
            gSlot.userData.worldPos.set(sx, sy, sz);
            gSlot.userData.worldYaw = syaw;
          }
        }
      }
    }
    refs.ghosts.forEach((g) => {
      if (!g.visible) return;
      g.userData.life += safeDt;
      const u = g.userData.life / g.userData.maxLife;
      if (u >= 1) {
        g.visible = false;
        return;
      }
      _tmpV1.copy(g.userData.worldPos).applyMatrix4(_tmpMat4);
      g.position.copy(_tmpV1);
      g.rotation.y = g.userData.worldYaw - syaw;
      g.userData.mat.opacity = (1 - u) * 0.42;
    });

    // (h) Dynamic Ribbon Weapon Trails
    refs.ribbonR.update(refs.trailR, trailActiveR && !isDead, _tmpMat4);
    if (refs.ribbonL && refs.trailL) {
      refs.ribbonL.update(refs.trailL, trailActiveL && !isDead, _tmpMat4);
    }
  }

  function dispose() {
    refs.ribbonR?.dispose();
    refs.ribbonL?.dispose();
    root.traverse((obj) => {
      if (obj.isMesh) {
        if (obj.geometry) obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else if (obj.material) obj.material.dispose();
      }
    });
  }

  return {
    id: app.id,
    appearance: app,
    group: root,
    bones,
    refs,
    visualFlags: rigVisualFlags,
    flask: refs.flaskGroup,
    exhaustRing: refs.footingRing,
    update,
    setPose,
    setTakeoverPose,
    setEntrancePose,
    setWeaponMode,
    setTetherTarget,
    setBadgeRevoked,
    triggerHitFlash,
    triggerParryFlash,
    triggerGuardBreak,
    triggerPhase2Shock,
    triggerFinisherCollapse,
    triggerHelmetPop,
    attachExternalWeapon,
    dispose,
  };
}

// ============================================================================
// 9. DEPLOYABLE 3D PROPS FOR EMPLOYEE KITS (@55 Priya, @63 Hank, @62 Quinn, @58 Darius, @57 Elena, @64 Kyle)
// ============================================================================

export function createDeployableProp(type, options = {}) {
  const tex = getSharedTextures();
  const group = new THREE.Group();
  let updateFn = null;

  switch (type) {
    case 'alert_mine': {
      // Priya's Hex Alert Mine puck + amber strobe dome + ground radius ring!
      const radius = options.radius || 2.2;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.09, 6), makeMetalMat(0x28303a, 0.3, 0.85));
      base.position.y = 0.045;
      const domeMat = makeEmissiveMat(0xffa818, 2.4);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), domeMat);
      dome.position.y = 0.09;
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffa818, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.08, radius, 28), ringMat);
      ring.rotation.x = -Math.PI * 0.5;
      ring.position.y = 0.03;
      group.add(base, dome, ring);
      let t = 0;
      updateFn = (dt) => {
        t += dt;
        const pulse = 0.6 + 0.3 * Math.sin(t * 6);
        domeMat.emissiveIntensity = 1.0 + pulse * 3.0;
        ringMat.opacity = 0.25 + pulse * 0.35;
      };
      break;
    }

    case 'fiber_tether':
    case 'red_tape_tether': {
      // Priya's cyan fiber-optic tripwire link OR Quinn Hale's crimson Red-Tape chain beam!
      const isRed = type === 'red_tape_tether';
      const len = options.length || 4.0;
      const beamMat = new THREE.MeshBasicMaterial({
        color: isRed ? 0xff2244 : 0x00f0ff,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(isRed ? 0.03 : 0.018, isRed ? 0.03 : 0.018, len, 6), beamMat);
      beam.rotation.z = Math.PI * 0.5;
      beam.position.y = isRed ? 0.85 : 0.22;
      group.add(beam);
      let t = 0;
      updateFn = (dt) => {
        t += dt;
        beamMat.opacity = 0.7 + 0.16 * Math.sin(t * 6);
      };
      break;
    }

    case 'wet_floor_pylon': {
      // Hank's smashable yellow 'WET FLOOR — DO NOT ROLL' A-frame sign!
      const panelMat = new THREE.MeshStandardMaterial({ map: tex.wetFloorSign, roughness: 0.45, metalness: 0.05 });
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.035), panelMat);
      front.position.set(0, 0.35, 0.14);
      front.rotation.x = -0.32;
      front.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.035), panelMat);
      back.position.set(0, 0.35, -0.14);
      back.rotation.x = 0.32;
      back.castShadow = true;
      group.add(front, back);
      break;
    }

    case 'fresh_wax_strip':
    case 'wax_strip': {
      // Hank's gleaming mirror-polished slippery wax floor decal!
      const w = options.width || 2.2;
      const l = options.length || 4.8;
      const waxMat = new THREE.MeshStandardMaterial({
        color: 0xb8f0ff,
        roughness: 0.04,
        metalness: 0.75,
        emissive: 0x38d8ff,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, l), waxMat);
      plane.rotation.x = -Math.PI * 0.5;
      plane.position.y = 0.02;
      group.add(plane);
      break;
    }

    case 'red_tape_seal': {
      // Quinn Hale's crimson-gold Exhibit A/B/C audit detonation seal!
      const radius = options.radius || 2.6;
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xff2244, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xf0be48, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      const outer = new THREE.Mesh(new THREE.RingGeometry(radius - 0.14, radius, 24), outerMat);
      outer.rotation.x = -Math.PI * 0.5;
      outer.position.y = 0.04;
      const inner = new THREE.Mesh(new THREE.RingGeometry(radius * 0.52, radius * 0.60, 6), innerMat);
      inner.rotation.x = -Math.PI * 0.5;
      inner.position.y = 0.045;
      group.add(outer, inner);
      let t = 0;
      updateFn = (dt) => {
        t += dt;
        inner.rotation.z += dt * 2.2;
        outerMat.opacity = 0.66 + 0.18 * Math.sin(t * 6);
      };
      break;
    }

    case 'chaff_smoke': {
      // Darius's brief cyan digital grid chaff cloud before tactical heal
      const cloudMat = new THREE.MeshBasicMaterial({
        color: 0x00e5ff, wireframe: true, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), cloudMat);
      dome.position.y = 1.1;
      group.add(dome);
      let t = 0;
      updateFn = (dt) => {
        t += dt;
        dome.rotation.y += dt * 1.4;
        dome.scale.setScalar(1 + t * 0.35);
        cloudMat.opacity = Math.max(0, 0.5 - t * 0.28);
      };
      break;
    }

    case 'compute_clone': {
      // Elena's translucent wireframe cyan Compute-Shader decoy hologram (Run 4+)!
      const wfMat = new THREE.MeshBasicMaterial({
        color: 0x00f5d4, wireframe: true, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.20, 1.05, 4, 8), wfMat);
      body.position.y = 0.96;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 6), wfMat);
      ring.rotation.x = -Math.PI * 0.5;
      ring.position.y = 0.04;
      group.add(body, ring);
      let t = 0;
      updateFn = (dt) => {
        t += dt;
        ring.rotation.z += dt * 3.0;
        wfMat.opacity = 0.52 + 0.12 * Math.sin(t * 6);
      };
      break;
    }

    case 'keycap_burst': {
      // Kyle's single-DC InstancedMesh flying RGB mechanical keycap burst!
      const count = 12;
      const capGeo = new THREE.BoxGeometry(0.055, 0.032, 0.055);
      const capMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const inst = new THREE.InstancedMesh(capGeo, capMat, count);
      const palette = [0x00f5ff, 0x38ff7a, 0xff4dd2, 0xffe038];
      const vels = [];
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        vels.push({ x: Math.cos(ang) * (2.2 + (i % 3)), y: 2.2 + (i % 4) * 0.4, z: Math.sin(ang) * (2.2 + (i % 3)), rx: 0, ry: 0, px: 0, py: 0.8, pz: 0 });
        inst.setColorAt(i, new THREE.Color(palette[i % palette.length]));
      }
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      group.add(inst);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      const p = new THREE.Vector3();
      const s = new THREE.Vector3(1, 1, 1);
      updateFn = (dt) => {
        for (let i = 0; i < count; i++) {
          const v = vels[i];
          v.px += v.x * dt;
          v.py = Math.max(0.02, v.py + v.y * dt);
          v.pz += v.z * dt;
          v.y -= 7.5 * dt;
          v.rx += dt * 9;
          v.ry += dt * 7;
          e.set(v.rx, v.ry, 0);
          q.setFromEuler(e);
          p.set(v.px, v.py, v.pz);
          m.compose(p, q, s);
          inst.setMatrixAt(i, m);
        }
        inst.instanceMatrix.needsUpdate = true;
      };
      break;
    }

    case 'kpi_arrow_dart': {
      // Marcus's glowing neon-amber/emerald flying KPI chevron dart!
      const dart = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 4), makeEmissiveMat(0xffaa1a, 2.2));
      dart.rotation.x = Math.PI * 0.5;
      dart.scale.set(0.4, 1, 1);
      dart.position.y = 1.05;
      group.add(dart);
      updateFn = (dt) => { dart.rotation.z += dt * 12; };
      break;
    }

    default: {
      const fallback = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), makeEmissiveMat(0x38ff7a, 1.8));
      fallback.position.y = 0.3;
      group.add(fallback);
      break;
    }
  }

  return {
    group,
    update: updateFn || (() => {}),
    dispose() {
      group.traverse((o) => {
        if (o.isMesh) {
          o.geometry?.dispose();
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material?.dispose();
        }
      });
    },
  };
}

export default {
  EMPLOYEE_APPEARANCES,
  resolveEmployeeId,
  createEmployeeRig,
  createDeployableProp,
};
