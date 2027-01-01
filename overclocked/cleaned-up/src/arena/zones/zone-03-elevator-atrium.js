/**
 * src/arena/zones/zone-03-elevator-atrium.js
 * WEST ZONE 03 — THE GLASS EXECUTIVE ELEVATOR ATRIUM, AWARDS GALLERY & HOCKEY-STICK CHARTS (V2 AAA PASS)
 *
 * Owner: Session 69 (@arena)
 * Coordinates: West (-X), X = -17.5..-24.2, Z = -8.0..+8.0, Y = 0..13.6 (elevator tower) / 0..6.6 (wings)
 * Clean combat circle R < 16.8m remains 100% obstacle-free.
 *
 * Draw-call budget: EXACTLY 14 draw calls total (~10k tris) via static geometry batching,
 * InstancedMesh, and single-draw-call dynamic gallery atlas (charts + Booth #4 napkin + plaques + 14 badges).
 * Zero external assets, zero real trademarks, zero per-frame GC allocations, headless-Node safe on import.
 *
 * Supports BOTH:
 *  - arena-spec.md (`export function createZone(ctx)`)
 *  - contracts/arena.js (`export default { id, name, props, createZone, buildVisuals(ctx) }`)
 */

import * as DEFAULT_THREE from 'three';

export const ZONE_ID = 'zone-03-elevator-atrium';
export const ZONE_NAME = 'Glass Executive Elevator Atrium & Awards Gallery';

/**
 * Pure-sim destructible descriptors (compatible with contracts/arena.js & arena-layout.js).
 * Zero Three.js / DOM dependencies so headless Node imports stay clean.
 */
export const ZONE_PROPS = Object.freeze([
  {
    id: 'west-awards-pedestals',
    zoneId: ZONE_ID,
    kind: 'glass_case',
    x: -18.4,
    y: 0,
    z: -4.6,
    radius: 2.1,
    height: 2.2,
    maxHp: 85,
    blocksMovement: false,
    interactiveEffect: 'glass_shatter',
  },
  {
    id: 'west-hockey-charts',
    zoneId: ZONE_ID,
    kind: 'poster',
    x: -18.4,
    y: 0,
    z: 4.6,
    radius: 2.1,
    height: 4.2,
    maxHp: 85,
    blocksMovement: false,
    interactiveEffect: 'glass_shatter',
  },
  {
    id: 'west-badge-bin',
    zoneId: ZONE_ID,
    kind: 'glass_case',
    x: -18.25,
    y: 0,
    z: 3.04,
    radius: 0.9,
    height: 1.35,
    maxHp: 45,
    blocksMovement: false,
    interactiveEffect: 'glass_shatter',
  },
  {
    id: 'west-napkin-shrine',
    zoneId: ZONE_ID,
    kind: 'poster',
    x: -20.8,
    y: 2.6,
    z: -5.4,
    radius: 1.5,
    height: 2.0,
    maxHp: 65,
    blocksMovement: false,
    interactiveEffect: 'glass_shatter',
  },
]);

// ============================================================================
// EXACT CONCAVE CIRCULAR ARC COORDINATE HELPER (CENTER = (0,0,0), WEST = -X)
// ============================================================================
/**
 * Computes exact concave circular frame around West (-X) facing arena center (0,0,0).
 * theta = 0 -> pure West (-R, 0)
 * theta < 0 -> NW wing (-X, -Z)
 * theta > 0 -> SW wing (-X, +Z)
 *
 * Returns:
 *  - x, z: world position on radius R
 *  - nx, nz: unit inward normal pointing straight toward (0,0)
 *  - rx, rz: unit tangential RIGHT vector as seen by a viewer standing at (0,0) looking West
 *  - boxRy: Three.js Y-rotation aligning local +X with (nx, nz) and local -Z with (rx, rz)
 *  - quadRy: Three.js Y-rotation aligning local +Z with (nx, nz) and local +X with (rx, rz)
 */
function arcFrame(R, theta) {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return {
    R,
    theta,
    x: -R * c,
    z: R * s,
    nx: c,
    nz: -s,
    rx: -s,
    rz: -c,
    boxRy: theta,
    quadRy: Math.PI * 0.5 + theta,
  };
}

function arcOffset(frame, localOut, localRight) {
  return {
    x: frame.x + frame.nx * localOut + frame.rx * localRight,
    z: frame.z + frame.nz * localOut + frame.rz * localRight,
  };
}

// ============================================================================
// LIGHTWEIGHT PURE-JS GEOMETRY MERGER (ZERO ADDON IMPORT RISK)
// ============================================================================

function mergeGeometries(THREE, geometries) {
  let totalVerts = 0;
  const nonIndexed = [];
  for (let i = 0; i < geometries.length; i++) {
    const src = geometries[i];
    if (!src) continue;
    const g = src.index ? src.toNonIndexed() : src;
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position;
    if (!pos || pos.count === 0) continue;
    totalVerts += pos.count;
    nonIndexed.push({ g, owned: g !== src, src });
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let offset = 0;
  for (let i = 0; i < nonIndexed.length; i++) {
    const { g, owned, src } = nonIndexed[i];
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const count = pos.count;

    positions.set(pos.array, offset * 3);
    if (norm) normals.set(norm.array, offset * 3);
    if (uv) uvs.set(uv.array, offset * 2);
    offset += count;
    if (owned) g.dispose();
    if (src && src !== g) src.dispose();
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
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

function makeTransformedCyl(THREE, rt, rb, h, segs, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.CylinderGeometry(rt, rb, h, segs);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

// ============================================================================
// MATERIAL RESOLVER & CANVAS HELPERS
// ============================================================================

function resolveMat(materials, keys, fallbackFn) {
  if (materials && typeof materials === 'object') {
    for (let i = 0; i < keys.length; i++) {
      const m = materials[keys[i]];
      if (m && m.isMaterial) return m;
    }
  }
  return fallbackFn();
}

function createCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function drawVerdantPrism(ctx, cx, cy, r, stroke = '#4CFF1A', fill = 'rgba(76, 255, 26, 0.14)') {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(2, r * 0.11);
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    const x = cx + Math.cos(a) * (r * 0.45);
    const y = cy + Math.sin(a) * (r * 0.45);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.lineWidth = Math.max(1.2, r * 0.06);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// PROCEDURAL TEXTURE GENERATORS
// ============================================================================

/**
 * Procedural backlit etched Verdant Prism geometric light-diffuser wall inside the elevator cab!
 * Creates an iconic glowing architectural backdrop behind every silhouetted employee arrival.
 */
function createCabBacklightTexture(THREE) {
  const canvas = createCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  // Deep radial vignette glowing brightest at silhouette eye/torso height
  const rg = ctx.createRadialGradient(256, 230, 18, 256, 240, 290);
  rg.addColorStop(0.0, '#E8FFF0');
  rg.addColorStop(0.32, '#7AFF6B');
  rg.addColorStop(0.68, '#1B6E24');
  rg.addColorStop(1.0, '#07140C');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 512, 512);

  // Architectural frosted vertical glass refraction flutes
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(x, 0, 6, 512);
  }

  // Concentric etched Verdant equilateral prism chevrons framing passenger silhouette!
  for (let i = 0; i < 4; i++) {
    const r = 72 + i * 52;
    drawVerdantPrism(ctx, 256, 252, r, `rgba(255, 255, 255, ${0.42 - i * 0.08})`, null);
  }

  // Subtle horizontal precision tick lines
  ctx.strokeStyle = 'rgba(230, 255, 240, 0.18)';
  ctx.lineWidth = 1.5;
  for (let y = 36; y < 480; y += 44) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(488, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural etched 300mm golden silicon wafer die-grid texture (makes the wafer trophy gleam!)
 */
function createWaferDieTexture(THREE) {
  const canvas = createCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  // Iridescent golden silicon metallic base
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0.0, '#D49E32');
  g.addColorStop(0.28, '#F6DA7B');
  g.addColorStop(0.52, '#C8E67A');
  g.addColorStop(0.75, '#F0C55A');
  g.addColorStop(1.0, '#B58024');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Precision lithography die grid cells
  ctx.strokeStyle = 'rgba(48, 34, 8, 0.42)';
  ctx.lineWidth = 2;
  const step = 32;
  for (let x = 0; x <= 512; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
  }
  for (let y = 0; y <= 512; y += step) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }
  // Micro-circuit highlights inside alternating dies
  for (let x = 0; x < 512; x += step) {
    for (let y = 0; y < 512; y += step) {
      ctx.fillStyle = ((x + y) / step) % 2 === 0
        ? 'rgba(255, 250, 210, 0.22)'
        : 'rgba(80, 255, 160, 0.14)';
      ctx.fillRect(x + 4, y + 4, step - 8, step - 8);
      ctx.fillStyle = 'rgba(30, 22, 6, 0.22)';
      ctx.fillRect(x + 10, y + 10, step - 20, step - 20);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createEtchedDoorTexture(THREE) {
  const canvas = createCanvas(512, 1024);
  if (!canvas) return { map: null, canvas: null, draw: () => {} };
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function draw(cracked = false, p2 = 0) {
    ctx.clearRect(0, 0, 512, 1024);

    // Subtle smoked architectural glass fill
    const grad = ctx.createLinearGradient(0, 0, 512, 1024);
    grad.addColorStop(0, 'rgba(18, 26, 34, 0.44)');
    grad.addColorStop(0.5, 'rgba(12, 20, 26, 0.30)');
    grad.addColorStop(1, 'rgba(16, 30, 24, 0.50)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 1024);

    // Brushed titanium door frame stiles (outer left, top, bottom, sleek meeting seal right)
    ctx.fillStyle = 'rgba(42, 50, 62, 0.97)';
    ctx.fillRect(0, 0, 40, 1024);       // outer stile
    ctx.fillRect(0, 0, 512, 36);        // top rail
    ctx.fillRect(0, 982, 512, 42);      // bottom kickplate
    ctx.fillStyle = 'rgba(88, 102, 118, 0.94)';
    ctx.fillRect(496, 0, 16, 1024);     // center chrome meeting stile

    // Subtle emerald edge accent along meeting edge
    const glowAlpha = 0.5 + p2 * 0.5;
    ctx.fillStyle = p2 > 0.3
      ? `rgba(48, 255, 170, ${glowAlpha})`
      : `rgba(76, 255, 26, ${glowAlpha})`;
    ctx.fillRect(489, 44, 6, 930);

    // Etched frosted executive privacy band at waist height
    ctx.strokeStyle = 'rgba(210, 232, 224, 0.26)';
    ctx.lineWidth = 2;
    for (let y = 436; y <= 564; y += 14) {
      ctx.beginPath();
      ctx.moveTo(52, y);
      ctx.lineTo(482, y);
      ctx.stroke();
    }

    // Half Verdant equilateral prism etched near center seam (right door mirrors Z to unite prism!)
    ctx.save();
    ctx.strokeStyle = p2 > 0.3 ? 'rgba(95, 255, 195, 0.72)' : 'rgba(185, 250, 190, 0.48)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(512, 255);
    ctx.lineTo(270, 585);
    ctx.lineTo(512, 585);
    ctx.stroke();

    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(512, 330);
    ctx.lineTo(352, 542);
    ctx.lineTo(512, 542);
    ctx.stroke();

    // Subtle etched floor text
    ctx.fillStyle = 'rgba(220, 238, 230, 0.42)';
    ctx.font = '700 24px "Space Grotesk", Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('PRISM', 474, 626);
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText('EXEC EXPRESS // FL 88', 474, 650);
    ctx.restore();

    // Diagonal glass specular reflection streak
    const streak = ctx.createLinearGradient(55, 110, 425, 730);
    streak.addColorStop(0, 'rgba(255,255,255,0.0)');
    streak.addColorStop(0.45, 'rgba(215,245,255,0.09)');
    streak.addColorStop(0.55, 'rgba(255,255,255,0.16)');
    streak.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = streak;
    ctx.fillRect(42, 38, 446, 942);

    if (cracked) {
      ctx.save();
      const ix = 320;
      const iy = 520;
      ctx.strokeStyle = 'rgba(225, 255, 238, 0.78)';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 11; i++) {
        const ang = (i / 11) * Math.PI * 2 + 0.2;
        const len = 88 + (i % 3) * 65;
        ctx.beginPath();
        ctx.moveTo(ix, iy);
        ctx.lineTo(ix + Math.cos(ang) * len * 0.5, iy + Math.sin(ang) * len * 0.5);
        ctx.lineTo(ix + Math.cos(ang + 0.14) * len, iy + Math.sin(ang + 0.14) * len);
        ctx.stroke();
      }
      for (let r = 24; r <= 90; r += 30) {
        ctx.beginPath();
        ctx.arc(ix, iy, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(210, 255, 230, 0.36)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    tex.needsUpdate = true;
  }

  draw(false, 0);
  return { map: tex, canvas, draw };
}

function createFxSpriteTexture(THREE) {
  const canvas = createCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
  g.addColorStop(0.28, 'rgba(255, 255, 255, 0.45)');
  g.addColorStop(0.65, 'rgba(255, 255, 255, 0.12)');
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMarqueeDisplay(THREE, inworldGraphics) {
  // Prefer @81's shared animated elevator display if present and provides a valid CanvasTexture!
  if (inworldGraphics && typeof inworldGraphics.createElevatorDisplay === 'function') {
    try {
      const ext = inworldGraphics.createElevatorDisplay({ variant: 'marquee' });
      if (ext && ext.texture) {
        return {
          external: ext,
          texture: ext.texture,
          data: { floorText: 'FL 88', dirty: false },
          update(dt, state) {
            if (typeof ext.update === 'function') ext.update(dt, state);
          },
          setIncomingEmployee(empInfo, opts) {
            if (typeof ext.setIncomingEmployee === 'function') {
              ext.setIncomingEmployee(empInfo?.id || 'emp-01', opts || { startFloor: 68, arriving: true });
            }
          },
          setCustom(text, opts) {
            if (typeof ext.setText === 'function') ext.setText(text, opts);
            else if (typeof ext.setMessage === 'function') ext.setMessage(text, opts);
          },
          triggerGlitch(text, dur) {
            if (typeof ext.glitch === 'function') ext.glitch(text, dur);
            else if (typeof ext.setText === 'function') ext.setText(text, { color: '#FF324C' });
          },
          dispose() {
            if (typeof ext.dispose === 'function') ext.dispose();
          },
        };
      }
    } catch (_) {
      // Fall through cleanly to built-in crisp OLED marquee
    }
  }

  const canvas = createCanvas(1024, 256);
  if (!canvas) {
    return {
      external: null,
      texture: null,
      data: { floorText: 'FL 88', dirty: false },
      update: () => {},
      setIncomingEmployee: () => {},
      setCustom: () => {},
      triggerGlitch: () => {},
      dispose: () => {},
    };
  }
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const data = {
    floorText: 'FL 88',
    arrow: '▲',
    headline: 'THE PRISM PENTHOUSE',
    subtext: 'EXECUTIVE EXPRESS  •  ALL-HANDS IN PROGRESS',
    accent: '#4CFF1A',
    remaining: 10,
    total: 10,
    phase: 1,
    glitchTimer: 0,
    glitchText: '',
    customTimer: 0,
    dirty: true,
    lastRedraw: -1,
  };

  function redraw(elapsed = 0) {
    const w = 1024;
    const h = 256;
    ctx.fillStyle = '#070A0D';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);

    const activeAccent = data.glitchTimer > 0
      ? '#FF3B4E'
      : data.phase === 2
        ? '#30FFB0'
        : data.accent;

    ctx.strokeStyle = 'rgba(130, 150, 165, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = activeAccent;
    ctx.fillRect(8, 8, 220, 5);
    ctx.fillRect(w - 228, h - 13, 220, 5);

    // Left panel: Prism Emblem + Floor Counter
    ctx.fillStyle = 'rgba(16, 24, 30, 0.92)';
    ctx.fillRect(18, 18, 244, h - 36);
    ctx.strokeStyle = activeAccent;
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 244, h - 36);

    drawVerdantPrism(ctx, 64, 128, 30, activeAccent, 'rgba(76,255,26,0.12)');

    ctx.fillStyle = activeAccent;
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(data.arrow, 108, 82);

    ctx.fillStyle = '#F2F7F5';
    ctx.font = '800 54px "Space Grotesk", Inter, system-ui, sans-serif';
    ctx.fillText(data.floorText, 104, 152);

    ctx.fillStyle = 'rgba(180, 200, 195, 0.72)';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText('VERDANT HQ', 106, 198);

    // Center panel: Main Marquee Headline & Subtext
    const mainText = data.glitchTimer > 0 ? data.glitchText : data.headline;
    const subText = data.glitchTimer > 0
      ? 'WARNING: STRUCTURAL VIBRATION DETECTED'
      : data.subtext;

    ctx.fillStyle = activeAccent;
    ctx.font = '700 19px "JetBrains Mono", monospace';
    ctx.fillText(
      data.phase === 2 ? '▲ OVERCLOCK SINGULARITY PROTOCOL ▲' : 'WORKLINK EXPRESS LIFT  //  LIVE TELEMETRY',
      286,
      62,
    );

    ctx.fillStyle = '#F6FAF8';
    ctx.font = '800 44px "Space Grotesk", Inter, system-ui, sans-serif';
    ctx.fillText(mainText.slice(0, 26), 286, 134);

    ctx.fillStyle = 'rgba(205, 222, 218, 0.85)';
    ctx.font = '600 22px Inter, system-ui, sans-serif';
    ctx.fillText(subText.slice(0, 48), 286, 194);

    // Right panel: Live Headcount Pips
    const rx = 856;
    ctx.fillStyle = 'rgba(14, 20, 26, 0.9)';
    ctx.fillRect(rx, 24, 146, h - 48);
    ctx.strokeStyle = 'rgba(120, 140, 150, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx, 24, 146, h - 48);

    ctx.fillStyle = 'rgba(175, 195, 190, 0.8)';
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HEADCOUNT', rx + 73, 52);

    ctx.fillStyle = data.remaining === 0 ? '#FFB56B' : activeAccent;
    ctx.font = '800 50px "Space Grotesk", Inter, system-ui, sans-serif';
    ctx.fillText(String(data.remaining), rx + 73, 114);

    const total = Math.max(1, data.total);
    const barW = 9;
    const gap = 3;
    const startX = rx + 73 - ((total * barW + (total - 1) * gap) * 0.5);
    for (let i = 0; i < total; i++) {
      const alive = i < data.remaining;
      ctx.fillStyle = alive ? activeAccent : 'rgba(60, 72, 78, 0.55)';
      ctx.fillRect(startX + i * (barW + gap), 138, barW, 44);
    }

    ctx.fillStyle = 'rgba(170, 190, 185, 0.68)';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(data.remaining === 0 ? 'ONLY YOU' : 'REMAINING', rx + 73, 212);

    if (data.phase === 2 || data.glitchTimer > 0) {
      const scanX = ((elapsed * 420) % (w + 180)) - 90;
      const sg = ctx.createLinearGradient(scanX - 70, 0, scanX + 70, 0);
      sg.addColorStop(0, 'rgba(48, 255, 176, 0)');
      sg.addColorStop(0.5, data.glitchTimer > 0 ? 'rgba(255, 59, 78, 0.25)' : 'rgba(48, 255, 176, 0.22)');
      sg.addColorStop(1, 'rgba(48, 255, 176, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(10, 10, w - 20, h - 20);
    }

    texture.needsUpdate = true;
    data.dirty = false;
  }

  redraw(0);

  return {
    external: null,
    texture,
    data,
    setIncomingEmployee() {},
    setCustom(text, opts = {}) {
      if (typeof text === 'string' && text.length > 0) data.headline = text;
      if (opts.subtext !== undefined) data.subtext = opts.subtext;
      if (opts.floor !== undefined) data.floorText = opts.floor;
      if (opts.arrow !== undefined) data.arrow = opts.arrow;
      if (opts.color !== undefined) data.accent = opts.color;
      if (opts.duration !== undefined) data.customTimer = opts.duration;
      data.dirty = true;
    },
    triggerGlitch(text, dur = 1.4) {
      data.glitchText = text || 'ERROR: FLAT ORG OVERFLOW';
      data.glitchTimer = dur;
      data.dirty = true;
    },
    update(dt, state = {}) {
      if (data.glitchTimer > 0) {
        data.glitchTimer = Math.max(0, data.glitchTimer - dt);
        data.dirty = true;
      }
      if (data.customTimer > 0) {
        data.customTimer = Math.max(0, data.customTimer - dt);
      }
      const rem = Math.max(0, (state.totalEmployees || 10) - (state.defeatedCount || 0));
      if (rem !== data.remaining) {
        data.remaining = rem;
        data.total = state.totalEmployees || 10;
        data.dirty = true;
      }
      const ph = state.phase === 2 ? 2 : 1;
      if (ph !== data.phase) {
        data.phase = ph;
        if (ph === 2) {
          data.headline = 'OVERCLOCK LOCKDOWN';
          data.subtext = '135 kW SINGULARITY  •  NO EXIT';
          data.floorText = '135kW';
          data.arrow = '◆';
        } else {
          data.floorText = 'FL 88';
          data.arrow = '▲';
        }
        data.dirty = true;
      }
      if (state.mode === 'victory' && data.headline !== 'CAPACITY: 1 (YOU)') {
        data.headline = 'CAPACITY: 1 (YOU)';
        data.subtext = 'WAITING FOR PASSENGERS... 0';
        data.accent = '#FFB56B';
        data.dirty = true;
      }
      const elapsed = state.elapsed || 0;
      const shouldPulseRedraw = (data.phase === 2 || data.glitchTimer > 0) && (elapsed - data.lastRedraw > 0.08);
      if (data.dirty || shouldPulseRedraw) {
        data.lastRedraw = elapsed;
        redraw(elapsed);
      }
    },
    dispose() {
      texture.dispose();
    },
  };
}

/**
 * Master 2048x1024 dynamic gallery texture atlas:
 *  - Top-left    (0..680,    0..512): Chart 1 ("THE MORE YOU BUY, THE MORE YOU SAVE")
 *  - Top-mid     (680..1360, 0..512): Chart 2 ("4X PHANTOM-FRAME GEN 1000X*")
 *  - Top-right   (1360..2048,0..512): Chart 3 (LIVE "HEADCOUNT OPTIMIZATION SYNERGY")
 *  - Bot-left    (0..768,  512..1024): Sunny's 24-Hour Pancake House Booth #4 Napkin Shrine (+ PrismVerse secret!)
 *  - Bot-mid-top (768..1280,512..768): 5 Museum Plaques + Badge Drop-Bin Sign
 *  - Bot-right-t (1280..2048,512..768): Gallery Wall Header Frieze
 *  - Bot-strip   (768..2048,768..1024): 13 Revoked Employee Badges (98x256 slots)
 */
function createGalleryAtlas(THREE, inworldGraphics) {
  const canvas = createCanvas(2048, 1024);
  if (!canvas) {
    return {
      texture: null,
      state: {
        defeatedCount: 0,
        totalEmployees: 10,
        phase: 1,
        bossHitFlash: 0,
        chartCracks: [false, false, false],
        napkinCracked: false,
        prismVerseRevealed: false,
        runNumber: 1,
      },
      redrawChart: () => {},
      redrawLiveChart: () => {},
      redrawNapkin: () => {},
      stampBadge: () => {},
      dispose: () => {},
    };
  }
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const state = {
    defeatedCount: 0,
    totalEmployees: 10,
    phase: 1,
    bossHitFlash: 0,
    chartCracks: [false, false, false],
    napkinCracked: false,
    prismVerseRevealed: false,
    runNumber: 1,
  };

  function drawCrackOverlay(x, y, w, h) {
    ctx.save();
    const cx = x + w * 0.56;
    const cy = y + h * 0.44;
    ctx.strokeStyle = 'rgba(225, 255, 238, 0.78)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3;
      const r = 65 + (i % 3) * 75;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45);
      ctx.lineTo(cx + Math.cos(a + 0.16) * r, cy + Math.sin(a + 0.16) * r);
      ctx.stroke();
    }
    ctx.restore();
  }

  function tryBlitExternalChart(id, x, y, w, h) {
    if (!inworldGraphics || typeof inworldGraphics.getKeynoteChartTexture !== 'function') return false;
    try {
      const extTex = inworldGraphics.getKeynoteChartTexture(id);
      const img = extTex && extTex.image ? extTex.image : extTex;
      if (img && (img.width > 0 || img.naturalWidth > 0)) {
        ctx.drawImage(img, x, y, w, h);
        return true;
      }
    } catch (_) {
      return false;
    }
    return false;
  }

  function drawChart1BuyMore() {
    const x = 0, y = 0, w = 680, h = 512;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    if (!tryBlitExternalChart('buyMore', x, y, w, h)) {
      const bg = ctx.createLinearGradient(x, y, x, y + h);
      bg.addColorStop(0, '#091016');
      bg.addColorStop(1, '#05080B');
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = 'rgba(76, 255, 26, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = x + 48; gx < x + w; gx += 48) {
        ctx.beginPath(); ctx.moveTo(gx, y + 90); ctx.lineTo(gx, y + h - 55); ctx.stroke();
      }
      for (let gy = y + 100; gy < y + h - 55; gy += 44) {
        ctx.beginPath(); ctx.moveTo(x + 48, gy); ctx.lineTo(x + w - 34, gy); ctx.stroke();
      }

      drawVerdantPrism(ctx, x + 52, y + 50, 22);
      ctx.fillStyle = '#4CFF1A';
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText('KEYPULSE KEYNOTE  //  SLIDE 01', x + 88, y + 46);

      ctx.fillStyle = '#F2F7F5';
      ctx.font = '800 30px "Space Grotesk", Inter, sans-serif';
      ctx.fillText('THE MORE YOU BUY,', x + 88, y + 80);
      ctx.fillStyle = '#4CFF1A';
      ctx.fillText('THE MORE YOU SAVE', x + 88, y + 112);

      // Axis-less Y arrow (ZERO Y-axis numbers!)
      ctx.strokeStyle = 'rgba(200, 220, 215, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 76, y + 432);
      ctx.lineTo(x + 76, y + 148);
      ctx.moveTo(x + 76, y + 432);
      ctx.lineTo(x + 630, y + 432);
      ctx.stroke();

      ctx.save();
      ctx.translate(x + 54, y + 310);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = 'rgba(180, 200, 195, 0.72)';
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText('SAVINGS (NO SCALE) ↑', 0, 0);
      ctx.restore();

      // Tiny pitiful bar: OTHER GUYS (LEFT side)
      ctx.fillStyle = '#48525E';
      ctx.fillRect(x + 152, y + 408, 128, 24);
      ctx.fillStyle = '#9BA6B2';
      ctx.font = '700 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OTHER GUYS', x + 216, y + 458);
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillText('1x', x + 216, y + 398);

      // Colossal glowing neon emerald bar on RIGHT side shooting straight off top edge (aligned with 3D protruding bar!)
      const barGrad = ctx.createLinearGradient(x + 410, y + 432, x + 410, y);
      barGrad.addColorStop(0, '#169600');
      barGrad.addColorStop(0.55, '#4CFF1A');
      barGrad.addColorStop(1, '#C4FF8A');
      ctx.fillStyle = barGrad;
      ctx.fillRect(x + 392, y, 162, 432);

      // Subtle radiant fracture burst at top frame exit point
      ctx.strokeStyle = 'rgba(210, 255, 180, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 370, y + 22); ctx.lineTo(x + 392, y + 2);
      ctx.moveTo(x + 576, y + 22); ctx.lineTo(x + 554, y + 2);
      ctx.stroke();

      ctx.fillStyle = '#061206';
      ctx.font = '900 44px "Space Grotesk", Inter, sans-serif';
      ctx.fillText('∞%', x + 473, y + 235);
      ctx.font = '800 19px "JetBrains Mono", monospace';
      ctx.fillText('SAVED*', x + 473, y + 266);

      ctx.fillStyle = '#4CFF1A';
      ctx.font = '800 20px Inter, sans-serif';
      ctx.fillText('VERDANT VTX 9090', x + 473, y + 458);

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(155, 175, 170, 0.55)';
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillText('*Measured with 4x Phantom-Frame Gen on internal keynote slides. Zero Y-axis provided.', x + 26, y + 494);
    }

    if (state.chartCracks[0]) drawCrackOverlay(x, y, w, h);
    ctx.restore();
  }

  function drawChart2Frames4x() {
    const x = 680, y = 0, w = 680, h = 512;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    if (!tryBlitExternalChart('frames4x', x, y, w, h)) {
      const bg = ctx.createLinearGradient(x, y, x, y + h);
      bg.addColorStop(0, '#0A0F15');
      bg.addColorStop(1, '#06090D');
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = 'rgba(76, 255, 26, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = x + 64; gx < x + w - 24; gx += 58) {
        ctx.beginPath(); ctx.moveTo(gx, y + 115); ctx.lineTo(gx, y + 432); ctx.stroke();
      }
      for (let gy = y + 125; gy < y + 432; gy += 52) {
        ctx.beginPath(); ctx.moveTo(x + 64, gy); ctx.lineTo(x + w - 24, gy); ctx.stroke();
      }

      drawVerdantPrism(ctx, x + 52, y + 50, 22);
      ctx.fillStyle = '#4CFF1A';
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText('4X PHANTOM-FRAME GEN', x + 88, y + 46);
      ctx.fillStyle = '#F2F7F5';
      ctx.font = '800 32px "Space Grotesk", Inter, sans-serif';
      ctx.fillText('1,000X* COMPUTE UPLIFT', x + 88, y + 86);

      ctx.strokeStyle = 'rgba(195, 215, 210, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 80, y + 124);
      ctx.lineTo(x + 80, y + 432);
      ctx.lineTo(x + 640, y + 432);
      ctx.stroke();

      ctx.fillStyle = 'rgba(170, 190, 188, 0.68)';
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText('99.4%', x + 72, y + 432);
      ctx.fillText('99.6%', x + 72, y + 332);
      ctx.fillText('YES', x + 72, y + 232);
      ctx.fillText('WOW', x + 72, y + 136);
      ctx.textAlign = 'left';

      // Gradient fill under curve
      const areaG = ctx.createLinearGradient(x, y + 120, x, y + 432);
      areaG.addColorStop(0, 'rgba(76, 255, 26, 0.28)');
      areaG.addColorStop(1, 'rgba(76, 255, 26, 0.02)');
      ctx.fillStyle = areaG;
      ctx.beginPath();
      ctx.moveTo(x + 92, y + 432);
      ctx.lineTo(x + 92, y + 418);
      ctx.lineTo(x + 335, y + 402);
      ctx.lineTo(x + 445, y + 365);
      ctx.quadraticCurveTo(x + 530, y + 310, x + 572, y + 115);
      ctx.lineTo(x + 572, y + 432);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#4CFF1A';
      ctx.lineWidth = 8;
      ctx.shadowColor = '#4CFF1A';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(x + 92, y + 418);
      ctx.lineTo(x + 210, y + 412);
      ctx.lineTo(x + 335, y + 402);
      ctx.lineTo(x + 445, y + 365);
      ctx.quadraticCurveTo(x + 530, y + 310, x + 572, y + 115);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#B8FF7A';
      ctx.beginPath();
      ctx.arc(x + 572, y + 120, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(18, 42, 22, 0.92)';
      ctx.strokeStyle = '#4CFF1A';
      ctx.lineWidth = 2;
      ctx.fillRect(x + 150, y + 154, 336, 98);
      ctx.strokeRect(x + 150, y + 154, 336, 98);

      ctx.fillStyle = '#4CFF1A';
      ctx.font = '800 22px "Space Grotesk", Inter, sans-serif';
      ctx.fillText('1 REAL FRAME + 3 FAKE', x + 170, y + 194);
      ctx.fillStyle = '#D4E6DC';
      ctx.font = '600 16px Inter, sans-serif';
      ctx.fillText('"You literally can\'t tell the difference!"', x + 170, y + 228);

      ctx.fillStyle = 'rgba(155, 175, 170, 0.55)';
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillText('*Benchmark conducted in PrismVerse with 999 hallucinated frames. Latency omitted.', x + 26, y + 494);
    }

    if (state.chartCracks[1]) drawCrackOverlay(x, y, w, h);
    ctx.restore();
  }

  function drawChart3LiveHeadcount() {
    const x = 1360, y = 0, w = 688, h = 512;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const p2 = state.phase === 2;
    const bg = ctx.createLinearGradient(x, y, x, y + h);
    bg.addColorStop(0, p2 ? '#041C18' : '#090F14');
    bg.addColorStop(1, '#05080B');
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    const accent = p2 ? '#30FFB0' : '#4CFF1A';
    const killed = Math.min(state.totalEmployees, Math.max(0, state.defeatedCount));
    const ratio = state.totalEmployees > 0 ? killed / state.totalEmployees : 0;
    const marketCap = (4.2 + ratio * 5.8 - (state.bossHitFlash > 0 ? 0.14 : 0)).toFixed(2);
    const remaining = Math.max(0, state.totalEmployees - killed);

    drawVerdantPrism(ctx, x + 52, y + 50, 22, accent);
    ctx.fillStyle = accent;
    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.fillText(
      p2 ? 'OVERCLOCK SINGULARITY  //  135 kW' : 'LIVE TELEMETRY  //  $VRDT ALL-HANDS',
      x + 88,
      y + 44,
    );

    ctx.fillStyle = '#F2F7F5';
    ctx.font = '800 28px "Space Grotesk", Inter, sans-serif';
    ctx.fillText(
      p2 ? 'THERMAL LIMIT: IGNORED' : 'HEADCOUNT OPTIMIZATION',
      x + 88,
      y + 80,
    );

    ctx.fillStyle = state.bossHitFlash > 0 ? 'rgba(220, 38, 68, 0.28)' : 'rgba(76, 255, 26, 0.16)';
    ctx.strokeStyle = state.bossHitFlash > 0 ? '#FF3B4E' : accent;
    ctx.lineWidth = 2;
    ctx.fillRect(x + 498, y + 22, 166, 68);
    ctx.strokeRect(x + 498, y + 22, 166, 68);

    ctx.fillStyle = state.bossHitFlash > 0 ? '#FF5A6E' : accent;
    ctx.font = '800 32px "Space Grotesk", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`$${marketCap}T`, x + 581, y + 60);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(state.bossHitFlash > 0 ? 'KEY-MAN RISK!' : '$VRDT CAP', x + 581, y + 80);
    ctx.textAlign = 'left';

    const gx0 = x + 68, gy0 = y + 124, gw = 582, gh = 292;
    ctx.strokeStyle = 'rgba(76, 255, 26, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const px = gx0 + (i / 10) * gw;
      ctx.beginPath(); ctx.moveTo(px, gy0); ctx.lineTo(px, gy0 + gh); ctx.stroke();
    }
    for (let j = 0; j <= 4; j++) {
      const py = gy0 + (j / 4) * gh;
      ctx.beginPath(); ctx.moveTo(gx0, py); ctx.lineTo(gx0 + gw, py); ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(195, 215, 210, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(gx0, gy0);
    ctx.lineTo(gx0, gy0 + gh);
    ctx.lineTo(gx0 + gw, gy0 + gh);
    ctx.stroke();

    // Crimson ACTIVE HEADCOUNT descending staircase
    ctx.strokeStyle = '#FF3855';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i <= killed; i++) {
      const px = gx0 + (i / Math.max(1, state.totalEmployees)) * gw;
      const py = gy0 + (i / Math.max(1, state.totalEmployees)) * (gh - 18) + 12;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Emerald $VRDT VALUATION skyrocketing curve
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    for (let i = 0; i <= killed; i++) {
      const t = i / Math.max(1, state.totalEmployees);
      const px = gx0 + t * gw;
      const py = gy0 + gh - 16 - Math.pow(t, 1.35) * (gh - 30);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    const curX = gx0 + ratio * gw;
    const curValY = gy0 + gh - 16 - Math.pow(ratio, 1.35) * (gh - 30);
    const curHeadY = gy0 + ratio * (gh - 18) + 12;
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(curX, curValY, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FF3855';
    ctx.beginPath(); ctx.arc(curX, curHeadY, 8, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = accent;
    ctx.fillRect(x + 70, y + 442, 18, 18);
    ctx.fillStyle = '#E6F2EC';
    ctx.font = '700 18px Inter, sans-serif';
    ctx.fillText(`$VRDT VALUATION ($${marketCap}T)`, x + 98, y + 458);

    ctx.fillStyle = '#FF3855';
    ctx.fillRect(x + 410, y + 442, 18, 18);
    ctx.fillStyle = '#E6F2EC';
    ctx.fillText(`STAFF LEFT: ${remaining}`, x + 438, y + 458);

    ctx.fillStyle = 'rgba(155, 175, 170, 0.58)';
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText('"The more headcount we cut, the more value we create!" — Live Wall Feed', x + 28, y + 494);

    if (state.chartCracks[2]) drawCrackOverlay(x, y, w, h);
    ctx.restore();
  }

  function drawNapkinShrine() {
    const x = 0, y = 512, w = 768, h = 512;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    if (state.prismVerseRevealed) {
      ctx.fillStyle = '#03120B';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#4CFF1A';
      ctx.lineWidth = 2;
      for (let gx = x; gx <= x + w; gx += 32) {
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
      }
      for (let gy = y; gy <= y + h; gy += 32) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(4, 18, 10, 0.88)';
      ctx.fillRect(x + 44, y + 86, w - 88, 336);
      ctx.strokeStyle = '#4CFF1A';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 44, y + 86, w - 88, 336);

      ctx.fillStyle = '#4CFF1A';
      ctx.textAlign = 'center';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText('[ PRISMVERSE DIGITAL TWIN — WIREFRAME MODE ]', x + w / 2, y + 150);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 38px "Space Grotesk", Inter, sans-serif';
      ctx.fillText('SURPRISE: THIS ENTIRE ATRIUM', x + w / 2, y + 230);
      ctx.fillText('WAS RENDERED IN REAL TIME!', x + w / 2, y + 280);
      ctx.fillStyle = '#8CFFB0';
      ctx.font = '600 22px Inter, sans-serif';
      ctx.fillText('NONE OF THOSE TROPHIES WERE EVEN REAL.', x + w / 2, y + 344);
      ctx.textAlign = 'left';
      ctx.restore();
      return;
    }

    const bg = ctx.createRadialGradient(x + w * 0.5, y + h * 0.44, 40, x + w * 0.5, y + h * 0.44, 420);
    bg.addColorStop(0, '#1E242C');
    bg.addColorStop(1, '#0A0D11');
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = '#C99E48';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 22, y + 20, w - 44, h - 40);
    ctx.strokeStyle = 'rgba(201, 158, 72, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 32, y + 30, w - 64, h - 60);

    // Slightly tilted cream laminated diner napkin!
    ctx.save();
    ctx.translate(x + 384, y + 224);
    ctx.rotate(-0.042);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(-220, -148, 448, 304);

    ctx.fillStyle = '#F4ECD6';
    ctx.fillRect(-226, -154, 452, 308);
    // Embossed diner napkin border + quarter-fold creases
    ctx.strokeStyle = 'rgba(165, 148, 115, 0.48)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-210, -138, 420, 276);
    ctx.beginPath();
    ctx.moveTo(0, -154); ctx.lineTo(0, 154);
    ctx.moveTo(-226, 0); ctx.lineTo(226, 0);
    ctx.strokeStyle = 'rgba(155, 138, 108, 0.28)';
    ctx.stroke();

    // Realistic sepia coffee mug ring stain + tiny droplet
    ctx.strokeStyle = 'rgba(128, 78, 34, 0.38)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(140, -68, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(110, 62, 24, 0.24)';
    ctx.beginPath(); ctx.arc(143, -65, 48, 0.4, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = 'rgba(120, 72, 28, 0.28)';
    ctx.beginPath(); ctx.arc(92, -112, 6, 0, Math.PI * 2); ctx.fill();

    // Blue ballpoint pen doodle: equilateral triangle + arrows!
    ctx.strokeStyle = '#1D428A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-98, -88);
    ctx.lineTo(-162, 30);
    ctx.lineTo(-34, 30);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#1D428A';
    ctx.font = 'italic 700 22px Georgia, serif';
    ctx.fillText('3D = TRIANGLES!', -178, 66);

    ctx.beginPath();
    ctx.moveTo(-18, -22);
    ctx.quadraticCurveTo(38, -42, 72, -16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(58, -26);
    ctx.lineTo(74, -15);
    ctx.lineTo(57, -5);
    ctx.stroke();

    ctx.font = '700 28px Georgia, serif';
    ctx.fillText('$4.2 TRILLION', 12, 22);
    ctx.font = 'italic 600 18px Georgia, serif';
    ctx.fillText('Bottomless Coffee ($1.49)', -188, 114);
    ctx.fillText('→ Zero 1-on-1s', 48, 114);
    ctx.restore();

    // Engraved brass museum plaque at bottom
    const pg = ctx.createLinearGradient(x + 86, y + 408, x + 682, y + 474);
    pg.addColorStop(0, '#9E7732');
    pg.addColorStop(0.5, '#E8C56E');
    pg.addColorStop(1, '#8D6728');
    ctx.fillStyle = pg;
    ctx.fillRect(x + 86, y + 406, 596, 68);
    ctx.strokeStyle = '#3B280D';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 92, y + 412, 584, 56);

    ctx.fillStyle = '#1A1206';
    ctx.textAlign = 'center';
    ctx.font = '800 21px "Cinzel", Georgia, serif';
    ctx.fillText("SUNNY'S 24-HOUR PANCAKE HOUSE  •  BOOTH #4 (1993)", x + 384, y + 438);
    ctx.font = '700 14px Inter, sans-serif';
    ctx.fillText('ORIGINAL FOUNDING NAPKIN  —  ARCHIVAL EXHIBIT #001', x + 384, y + 460);
    ctx.textAlign = 'left';

    if (state.napkinCracked) drawCrackOverlay(x, y, w, h);
    ctx.restore();
  }

  function drawStaticPlaquesAndHeaders() {
    const px = 768, py = 512;
    ctx.fillStyle = '#11151B';
    ctx.fillRect(px, py, 512, 256);

    const plaques = [
      ['300MM GOLDEN WAFER', 'PURE LITHOGRAPHY • KEYPULSE'],
      ['FLATTEST ORG PYRAMID', '60 DIRECTS • 0 MIDDLE MGMT'],
      ['4X PHANTOM PRISM', '3 AI FRAMES PER 1 REAL'],
      ['BUY MORE MONOLITH', 'EXPONENTIAL KEYNOTE MATH'],
      ['$4.2T OBELISK', 'HEADCOUNT OPTIMIZED'],
    ];
    for (let i = 0; i < 5; i++) {
      const rx = px + 8 + (i % 2) * 250;
      const ry = py + 8 + Math.floor(i / 2) * 80;
      ctx.fillStyle = '#181E26';
      ctx.fillRect(rx, ry, 242, 70);
      ctx.strokeStyle = '#C99E48';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 2, ry + 2, 238, 66);
      ctx.fillStyle = '#E8C56E';
      ctx.font = '800 16px "Space Grotesk", Inter, sans-serif';
      ctx.fillText(plaques[i][0], rx + 12, ry + 30);
      ctx.fillStyle = '#B8C4CC';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText(plaques[i][1], rx + 12, ry + 52);
    }

    // Slot #6: Badge Drop-Bin Sign
    const bx = px + 258, by = py + 168;
    ctx.fillStyle = '#09140E';
    ctx.fillRect(bx, by, 242, 78);
    ctx.strokeStyle = '#4CFF1A';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx + 2, by + 2, 238, 74);
    ctx.fillStyle = '#4CFF1A';
    ctx.font = '800 16px "Space Grotesk", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FINAL DAY — RETURN', bx + 121, by + 30);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 17px "Space Grotesk", Inter, sans-serif';
    ctx.fillText('ACCESS BADGES HERE ▼', bx + 121, by + 56);
    ctx.textAlign = 'left';

    // Region 7 (1280..2048, 512..768): Gallery Header Frieze
    const hx = 1280, hy = 512, hw = 768, hh = 256;
    ctx.fillStyle = '#0B0F14';
    ctx.fillRect(hx, hy, hw, hh);
    ctx.fillStyle = '#4CFF1A';
    ctx.fillRect(hx, hy + hh - 8, hw, 8);
    ctx.fillRect(hx, hy, hw, 4);

    drawVerdantPrism(ctx, hx + 68, hy + 128, 34);
    ctx.fillStyle = '#E8C56E';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('VERDANT SILICON  //  THE PRISM PENTHOUSE', hx + 124, hy + 96);
    ctx.fillStyle = '#F4F8F6';
    ctx.font = '800 38px "Cinzel", "Space Grotesk", serif';
    ctx.fillText('UNPRECEDENTED MILESTONES', hx + 124, hy + 156);
    ctx.fillStyle = 'rgba(180, 200, 195, 0.72)';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('SPEED OF LIGHT EXECUTION  •  ZERO ONE-ON-ONES', hx + 124, hy + 202);
  }

  function stampBadgeSlot(slotIndex, empInfo) {
    const idx = Math.max(0, Math.min(12, slotIndex));
    const sx = 768 + idx * 98;
    const sy = 768;
    const sw = 96;
    const sh = 250;

    let usedExt = false;
    if (inworldGraphics && typeof inworldGraphics.getEmployeeBadgeTexture === 'function' && empInfo && empInfo.id) {
      try {
        const extTex = inworldGraphics.getEmployeeBadgeTexture(empInfo.id, true);
        const img = extTex && extTex.image ? extTex.image : extTex;
        if (img && (img.width > 0 || img.naturalWidth > 0)) {
          ctx.drawImage(img, sx, sy, sw, sh);
          usedExt = true;
        }
      } catch (_) {
        usedExt = false;
      }
    }

    if (!usedExt) {
      ctx.save();
      ctx.fillStyle = '#E8ECF0';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.fillStyle = '#0D1419';
      ctx.fillRect(sx, sy, sw, 42);
      ctx.fillStyle = '#4CFF1A';
      ctx.fillRect(sx, sy + 38, sw, 5);
      ctx.fillStyle = '#25303B';
      ctx.fillRect(sx + 14, sy + 56, sw - 28, 74);
      ctx.fillStyle = '#738291';
      ctx.beginPath();
      ctx.arc(sx + sw * 0.5, sy + 82, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(sx + 26, sy + 102, sw - 52, 28);

      const label = (empInfo && empInfo.name ? empInfo.name : `EMP #${idx + 1}`).toUpperCase();
      ctx.fillStyle = '#11161C';
      ctx.font = '800 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label.slice(0, 10), sx + sw * 0.5, sy + 154);

      ctx.fillStyle = '#4A5562';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText('VERDANT', sx + sw * 0.5, sy + 174);

      ctx.fillStyle = '#181E24';
      for (let b = 0; b < 14; b++) {
        ctx.fillRect(sx + 12 + b * 5, sy + 206, (b % 3 === 0) ? 3 : 1.5, 28);
      }

      ctx.translate(sx + sw * 0.5, sy + 128);
      ctx.rotate(-0.48);
      ctx.strokeStyle = '#D91E36';
      ctx.lineWidth = 3;
      ctx.strokeRect(-42, -14, 84, 28);
      ctx.fillStyle = 'rgba(217, 30, 54, 0.18)';
      ctx.fillRect(-42, -14, 84, 28);
      ctx.fillStyle = '#D91E36';
      ctx.font = '900 14px "Space Grotesk", Inter, sans-serif';
      ctx.fillText('REVOKED', 0, 5);
      ctx.restore();
    }
    texture.needsUpdate = true;
  }

  drawChart1BuyMore();
  drawChart2Frames4x();
  drawChart3LiveHeadcount();
  drawNapkinShrine();
  drawStaticPlaquesAndHeaders();
  for (let i = 0; i < 13; i++) stampBadgeSlot(i, { name: `STAFF ${i + 1}` });
  texture.needsUpdate = true;

  return {
    texture,
    state,
    redrawChart(idx) {
      if (idx === 0) drawChart1BuyMore();
      else if (idx === 1) drawChart2Frames4x();
      else drawChart3LiveHeadcount();
      texture.needsUpdate = true;
    },
    redrawLiveChart(defeatedCount, totalEmployees, phase, bossHitFlash) {
      state.defeatedCount = defeatedCount;
      state.totalEmployees = totalEmployees;
      state.phase = phase;
      state.bossHitFlash = bossHitFlash;
      drawChart3LiveHeadcount();
      texture.needsUpdate = true;
    },
    redrawNapkin(cracked, prismVerseRevealed) {
      state.napkinCracked = cracked;
      state.prismVerseRevealed = prismVerseRevealed;
      drawNapkinShrine();
      texture.needsUpdate = true;
    },
    stampBadge: stampBadgeSlot,
    dispose() {
      texture.dispose();
    },
  };
}

// ============================================================================
// DYNAMIC QUAD BUFFER BUILDER (1 DRAW CALL FOR CHARTS, SHRINE, PLAQUES & BADGES!)
// ============================================================================

function createDynamicQuadAtlasMesh(THREE, atlasTexture) {
  // Capacity: 3 Charts + 1 Napkin Shrine + 1 Header Frieze + 5 Trophy Plaques + 1 Badge Sign + 14 Badges = 25 quads
  const MAX_QUADS = 25;
  const positions = new Float32Array(MAX_QUADS * 6 * 3);
  const normals = new Float32Array(MAX_QUADS * 6 * 3);
  const uvs = new Float32Array(MAX_QUADS * 6 * 2);
  for (let q = 0; q < MAX_QUADS * 6; q++) {
    positions[q * 3 + 0] = -20.0;
    positions[q * 3 + 1] = 1.0;
    positions[q * 3 + 2] = 0.0;
    normals[q * 3 + 0] = 1.0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const mat = new THREE.MeshStandardMaterial({
    map: atlasTexture,
    emissiveMap: atlasTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.76,
    roughness: 0.22,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'z03-gallery-charts-napkin-badges';
  mesh.frustumCulled = false;

  const _v0 = new THREE.Vector3();
  const _v1 = new THREE.Vector3();
  const _v2 = new THREE.Vector3();
  const _v3 = new THREE.Vector3();
  const _n = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const _e = new THREE.Euler();

  function writeQuad(slot, cx, cy, cz, w, h, rx, ry, rz, u0, v0, u1, v1) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    _e.set(rx, ry, rz, 'YXZ');
    _q.setFromEuler(_e);

    _v0.set(-hw, -hh, 0).applyQuaternion(_q);
    _v1.set(hw, -hh, 0).applyQuaternion(_q);
    _v2.set(hw, hh, 0).applyQuaternion(_q);
    _v3.set(-hw, hh, 0).applyQuaternion(_q);
    _n.set(0, 0, 1).applyQuaternion(_q);

    _v0.x += cx; _v0.y += cy; _v0.z += cz;
    _v1.x += cx; _v1.y += cy; _v1.z += cz;
    _v2.x += cx; _v2.y += cy; _v2.z += cz;
    _v3.x += cx; _v3.y += cy; _v3.z += cz;

    const pBase = slot * 18;
    const uBase = slot * 12;

    positions[pBase + 0] = _v0.x; positions[pBase + 1] = _v0.y; positions[pBase + 2] = _v0.z;
    positions[pBase + 3] = _v1.x; positions[pBase + 4] = _v1.y; positions[pBase + 5] = _v1.z;
    positions[pBase + 6] = _v2.x; positions[pBase + 7] = _v2.y; positions[pBase + 8] = _v2.z;

    positions[pBase + 9] = _v0.x; positions[pBase + 10] = _v0.y; positions[pBase + 11] = _v0.z;
    positions[pBase + 12] = _v2.x; positions[pBase + 13] = _v2.y; positions[pBase + 14] = _v2.z;
    positions[pBase + 15] = _v3.x; positions[pBase + 16] = _v3.y; positions[pBase + 17] = _v3.z;

    for (let k = 0; k < 6; k++) {
      normals[pBase + k * 3 + 0] = _n.x;
      normals[pBase + k * 3 + 1] = _n.y;
      normals[pBase + k * 3 + 2] = _n.z;
    }

    uvs[uBase + 0] = u0; uvs[uBase + 1] = v0;
    uvs[uBase + 2] = u1; uvs[uBase + 3] = v0;
    uvs[uBase + 4] = u1; uvs[uBase + 5] = v1;

    uvs[uBase + 6] = u0; uvs[uBase + 7] = v0;
    uvs[uBase + 8] = u1; uvs[uBase + 9] = v1;
    uvs[uBase + 10] = u0; uvs[uBase + 11] = v1;

    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
    geo.attributes.uv.needsUpdate = true;
  }

  function hideQuad(slot) {
    const pBase = slot * 18;
    for (let k = 0; k < 6; k++) {
      positions[pBase + k * 3 + 0] = -20.0;
      positions[pBase + k * 3 + 1] = 1.0;
      positions[pBase + k * 3 + 2] = 0.0;
    }
    geo.attributes.position.needsUpdate = true;
  }

  return { mesh, geo, mat, writeQuad, hideQuad };
}

function canvasRectToUv(x, y, w, h, cw = 2048, ch = 1024) {
  return [x / cw, 1 - (y + h) / ch, (x + w) / cw, 1 - y / ch];
}

// ============================================================================
// MAIN ZONE FACTORY — ZONE 03: GLASS EXECUTIVE ELEVATOR ATRIUM (WEST)
// ============================================================================

export function createZone(ctx = {}) {
  const THREE = ctx.THREE || DEFAULT_THREE;
  const materials = ctx.materials || {};
  const inworldGraphics = ctx.inworldGraphics || null;
  const emit = typeof ctx.emit === 'function' ? ctx.emit : () => {};

  const group = new THREE.Group();
  group.name = ZONE_ID;

  const ownedGeos = [];
  const ownedMats = [];
  const ownedTextures = [];

  // --------------------------------------------------------------------------
  // 1. RESOLVE SHARED @74 PBR MATERIALS (WITH RICH PROCEDURAL FALLBACKS)
  // --------------------------------------------------------------------------
  const matObsidian = resolveMat(materials, ['obsidianMarble', 'obsidianFloorTile', 'anodizedObsidian'], () => {
    const m = new THREE.MeshStandardMaterial({ color: 0x0f1318, roughness: 0.24, metalness: 0.16 });
    ownedMats.push(m);
    return m;
  });

  const matTitanium = resolveMat(materials, ['brushedTitanium', 'darkTitanium', 'chromeSteel', 'chrome'], () => {
    const m = new THREE.MeshStandardMaterial({ color: 0x3b434f, roughness: 0.28, metalness: 0.88 });
    ownedMats.push(m);
    return m;
  });

  const matWalnut = resolveMat(materials, ['darkWalnut'], () => {
    const m = new THREE.MeshStandardMaterial({ color: 0x3c2518, roughness: 0.56, metalness: 0.06 });
    ownedMats.push(m);
    return m;
  });

  const matGlass = resolveMat(materials, ['architecturalGlass', 'vaultGlass'], () => {
    const m = new THREE.MeshStandardMaterial({
      color: 0x18262e,
      roughness: 0.08,
      metalness: 0.22,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    ownedMats.push(m);
    return m;
  });

  const baseEmerald = resolveMat(materials, ['emeraldEmissive', 'emeraldGlowSubtle'], () => null);
  const matEmeraldTrim = baseEmerald
    ? baseEmerald.clone()
    : new THREE.MeshStandardMaterial({
        color: 0x208018,
        emissive: new THREE.Color(0x4cff1a),
        emissiveIntensity: 1.5,
        roughness: 0.22,
        metalness: 0.2,
      });
  ownedMats.push(matEmeraldTrim);

  // Iridescent golden silicon wafer / brass hero trophy material (enhanced w/ etched die-grid!)
  const waferTex = createWaferDieTexture(THREE);
  if (waferTex) ownedTextures.push(waferTex);
  const matGoldBase = resolveMat(materials, ['goldenWafer', 'siliconWafer', 'brushedBrass'], () => {
    const m = new THREE.MeshPhysicalMaterial({
      color: 0xe6b84c,
      roughness: 0.16,
      metalness: 0.92,
      iridescence: 0.9,
      iridescenceIOR: 1.4,
      emissive: new THREE.Color(0x4a3208),
      emissiveIntensity: 0.28,
    });
    ownedMats.push(m);
    return m;
  });
  const matGoldInstanced = matGoldBase.clone();
  if (waferTex && !matGoldInstanced.map) matGoldInstanced.map = waferTex;
  ownedMats.push(matGoldInstanced);

  const matEmeraldCrystal = new THREE.MeshStandardMaterial({
    color: 0x22cc55,
    emissive: new THREE.Color(0x38ff2a),
    emissiveIntensity: 1.4,
    roughness: 0.14,
    metalness: 0.38,
  });
  ownedMats.push(matEmeraldCrystal);

  const matVitrineGlass = new THREE.MeshStandardMaterial({
    color: 0xa6dcd2,
    roughness: 0.06,
    metalness: 0.25,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  ownedMats.push(matVitrineGlass);

  // --------------------------------------------------------------------------
  // 2. STATIC ARCHITECTURAL SHELL (5 MERGED DRAW CALLS: OBSIDIAN, TITANIUM, WALNUT, GLASS, EMISSIVE)
  // --------------------------------------------------------------------------
  const obsidianParts = [];
  const titaniumParts = [];
  const walnutParts = [];
  const glassParts = [];
  const emissiveParts = [];

  // -- 2A. ELEVATOR PORTAL, CHAMFERED PIERS, TRIANGULAR PRISM CREST & FLOOR THRESHOLD --
  obsidianParts.push(makeTransformedBox(THREE, 1.55, 0.012, 4.3, -18.3, 0.006, 0));
  titaniumParts.push(makeTransformedBox(THREE, 0.16, 0.014, 3.7, -18.82, 0.007, 0)); // brushed doorway sill track
  emissiveParts.push(makeTransformedBox(THREE, 0.07, 0.015, 3.6, -18.62, 0.008, 0));
  emissiveParts.push(makeTransformedBox(THREE, 1.05, 0.015, 0.06, -18.08, 0.008, -1.96));
  emissiveParts.push(makeTransformedBox(THREE, 1.05, 0.015, 0.06, -18.08, 0.008, 1.96));

  // Flanking monumental sculpted portal piers (stepped obsidian + angled chamfer + titanium fins)
  for (const s of [-1, 1]) {
    obsidianParts.push(makeTransformedBox(THREE, 1.18, 6.2, 0.86, -19.05, 3.1, s * 2.18));
    // Sculpted chamfered architectural pilaster rib on inner/outer pier face
    obsidianParts.push(makeTransformedBox(THREE, 0.34, 6.2, 0.34, -18.52, 3.1, s * 2.18, 0, Math.PI * 0.25, 0));
    titaniumParts.push(makeTransformedBox(THREE, 0.16, 6.32, 0.14, -18.42, 3.16, s * 1.78));
    titaniumParts.push(makeTransformedBox(THREE, 0.12, 6.25, 0.16, -18.42, 3.12, s * 2.58));
    // Horizontal recessed titanium collar rings climbing each pier
    for (const ry of [1.2, 2.6, 4.0]) {
      titaniumParts.push(makeTransformedBox(THREE, 1.24, 0.06, 0.94, -19.04, ry, s * 2.18));
    }
    // Glowing emerald triangular chevron accents on portal pier front faces
    emissiveParts.push(makeTransformedBox(THREE, 0.06, 0.38, 0.06, -18.36, 2.15, s * 2.18, 0.55, 0, 0));
    emissiveParts.push(makeTransformedBox(THREE, 0.06, 0.38, 0.06, -18.36, 2.15, s * 2.18, -0.55, 0, 0));
  }

  // Cantilevered portal lintel & marquee housing header (Y = 4.05..5.65)
  obsidianParts.push(makeTransformedBox(THREE, 1.48, 1.62, 5.28, -19.15, 4.86, 0));
  titaniumParts.push(makeTransformedBox(THREE, 0.20, 0.12, 5.36, -18.44, 4.06, 0));
  titaniumParts.push(makeTransformedBox(THREE, 0.20, 0.14, 5.36, -18.44, 5.65, 0));
  titaniumParts.push(makeTransformedBox(THREE, 0.24, 0.14, 6.4, -18.82, 4.02, 0));

  // SCULPTED TRIANGULAR VERDANT PRISM CREST CROWNING THE ELEVATOR PORTAL (Y = 5.75..6.85)
  titaniumParts.push(makeTransformedBox(THREE, 0.16, 1.38, 0.12, -18.48, 6.28, -0.38, 0.54, 0, 0));
  titaniumParts.push(makeTransformedBox(THREE, 0.16, 1.38, 0.12, -18.48, 6.28, 0.38, -0.54, 0, 0));
  titaniumParts.push(makeTransformedBox(THREE, 0.16, 0.12, 1.56, -18.48, 5.74, 0));
  emissiveParts.push(makeTransformedBox(THREE, 0.08, 1.18, 0.07, -18.40, 6.26, -0.32, 0.54, 0, 0));
  emissiveParts.push(makeTransformedBox(THREE, 0.08, 1.18, 0.07, -18.40, 6.26, 0.32, -0.54, 0, 0));
  emissiveParts.push(makeTransformedBox(THREE, 0.08, 0.07, 1.28, -18.40, 5.80, 0));

  // Twin floor-to-ceiling vertical emerald fiber-optic columns framing the glass elevator tower!
  emissiveParts.push(makeTransformedBox(THREE, 0.10, 13.4, 0.10, -18.44, 6.72, -2.42));
  emissiveParts.push(makeTransformedBox(THREE, 0.10, 13.4, 0.10, -18.44, 6.72, 2.42));
  emissiveParts.push(makeTransformedBox(THREE, 0.08, 18.8, 0.08, -23.45, 3.95, -1.65));
  emissiveParts.push(makeTransformedBox(THREE, 0.08, 18.8, 0.08, -23.45, 3.95, 1.65));

  // -- 2B. DOUBLE-HEIGHT PANORAMIC GLASS ELEVATOR SHAFT TOWER (Y = -5.5..13.55) --
  const shaftCols = [
    [-19.05, -2.35],
    [-19.05, 2.35],
    [-23.65, -2.35],
    [-23.65, 2.35],
  ];
  for (let i = 0; i < shaftCols.length; i++) {
    const [sx, sz] = shaftCols[i];
    titaniumParts.push(makeTransformedBox(THREE, 0.34, 19.1, 0.34, sx, 4.0, sz));
  }
  // Horizontal titanium shaft ring transoms + skylight collar
  const transomYs = [5.75, 8.45, 11.1, 13.45];
  for (let i = 0; i < transomYs.length; i++) {
    const ty = transomYs[i];
    titaniumParts.push(makeTransformedBox(THREE, 0.24, 0.24, 4.9, -19.05, ty, 0));
    titaniumParts.push(makeTransformedBox(THREE, 0.24, 0.24, 4.9, -23.65, ty, 0));
    titaniumParts.push(makeTransformedBox(THREE, 4.8, 0.24, 0.24, -21.35, ty, -2.35));
    titaniumParts.push(makeTransformedBox(THREE, 4.8, 0.24, 0.24, -21.35, ty, 2.35));
  }
  // Diagonal triangular architectural X-bracing on upper glass elevator tower (Prism motif!)
  for (const by of [7.1, 9.78, 12.28]) {
    titaniumParts.push(makeTransformedBox(THREE, 0.08, 0.08, 5.15, -19.05, by, 0, 0.50, 0, 0));
    titaniumParts.push(makeTransformedBox(THREE, 0.08, 0.08, 5.15, -19.05, by, 0, -0.50, 0, 0));
  }
  // Overhead Traction Winch Motor Beam Housing at top of glass shaft (Y = 12.6m)
  obsidianParts.push(makeTransformedBox(THREE, 2.2, 0.85, 3.2, -21.35, 12.65, 0));
  titaniumParts.push(makeTransformedBox(THREE, 4.4, 0.22, 0.26, -21.35, 12.15, -1.1));
  titaniumParts.push(makeTransformedBox(THREE, 4.4, 0.22, 0.26, -21.35, 12.15, 1.1));
  emissiveParts.push(makeTransformedBox(THREE, 0.06, 0.16, 2.8, -20.22, 12.65, 0));

  // Interior guide rails & braided vertical traction cables descending from winch to cab
  titaniumParts.push(makeTransformedBox(THREE, 0.12, 18.8, 0.18, -21.35, 3.9, -2.18));
  titaniumParts.push(makeTransformedBox(THREE, 0.12, 18.8, 0.18, -21.35, 3.9, 2.18));
  for (const cz of [-0.62, -0.48, 0.48, 0.62]) {
    titaniumParts.push(makeTransformedCyl(THREE, 0.02, 0.02, 12.6, 6, -21.2, 6.3, cz));
  }
  // Panoramic shaft glass panels
  glassParts.push(makeTransformedBox(THREE, 0.08, 7.7, 4.5, -19.05, 9.6, 0));
  glassParts.push(makeTransformedBox(THREE, 4.45, 13.4, 0.08, -21.35, 6.75, -2.35));
  glassParts.push(makeTransformedBox(THREE, 4.45, 13.4, 0.08, -21.35, 6.75, 2.35));
  glassParts.push(makeTransformedBox(THREE, 0.08, 13.4, 4.5, -23.65, 6.75, 0));
  obsidianParts.push(makeTransformedBox(THREE, 4.8, 0.18, 4.9, -21.35, -5.45, 0));

  // -- 2C. ELEVATOR CALL KIOSK & "RETURN ACCESS BADGES HERE" DROP-BIN --
  obsidianParts.push(makeTransformedBox(THREE, 0.34, 1.38, 0.30, -18.55, 0.69, 2.12));
  titaniumParts.push(makeTransformedBox(THREE, 0.38, 0.06, 0.34, -18.55, 1.39, 2.12));
  emissiveParts.push(makeTransformedBox(THREE, 0.04, 0.08, 0.08, -18.37, 1.18, 2.12, Math.PI * 0.25, 0, 0));
  emissiveParts.push(makeTransformedBox(THREE, 0.04, 0.08, 0.08, -18.37, 1.03, 2.12, Math.PI * 0.25, 0, 0));

  // Badge Drop-Bin pedestal (X=-18.25, Z=+3.04 — 100% clear of south elevator pier!)
  obsidianParts.push(makeTransformedBox(THREE, 0.72, 0.64, 0.72, -18.25, 0.32, 3.04));
  titaniumParts.push(makeTransformedBox(THREE, 0.76, 0.05, 0.76, -18.25, 0.65, 3.04));
  titaniumParts.push(makeTransformedBox(THREE, 0.68, 0.04, 0.04, -18.25, 1.29, 2.72));
  titaniumParts.push(makeTransformedBox(THREE, 0.68, 0.04, 0.04, -18.25, 1.29, 3.36));
  glassParts.push(makeTransformedBox(THREE, 0.04, 0.62, 0.64, -17.93, 0.98, 3.04));
  glassParts.push(makeTransformedBox(THREE, 0.04, 0.62, 0.64, -18.57, 0.98, 3.04));
  glassParts.push(makeTransformedBox(THREE, 0.64, 0.62, 0.04, -18.25, 0.98, 2.72));
  glassParts.push(makeTransformedBox(THREE, 0.64, 0.62, 0.04, -18.25, 0.98, 3.36));
  obsidianParts.push(makeTransformedBox(THREE, 0.08, 0.44, 0.68, -18.60, 1.48, 3.04));

  // -- 2D. ANALYTICAL CONCAVE CURVED GALLERY WINGS (NW AWARDS & SW CHARTS) --
  // Both wings sweep along exact circle R_WALL = 22.35m around (0,0,0), strictly inside |Z| <= 7.85!
  const R_WALL = 22.35;
  const wingAngles = [
    // NW Awards Wing (theta < 0)
    -0.145, -0.205, -0.265, -0.322,
    // SW Charts Wing (theta > 0)
    0.145, 0.205, 0.265, 0.322,
  ];
  const segWidth = 1.44;

  for (let i = 0; i < wingAngles.length; i++) {
    const f = arcFrame(R_WALL, wingAngles[i]);
    // Curved obsidian backing wall
    obsidianParts.push(makeTransformedBox(THREE, 0.40, 6.2, segWidth, f.x, 3.1, f.z, 0, f.boxRy, 0));
    // Brushed titanium baseboard
    const baseP = arcOffset(f, 0.12, 0);
    titaniumParts.push(makeTransformedBox(THREE, 0.50, 0.22, segWidth + 0.04, baseP.x, 0.11, baseP.z, 0, f.boxRy, 0));
    // Cantilevered architectural soffit canopy overhang (valance housing museum spotlights!)
    const soffitP = arcOffset(f, 0.85, 0);
    obsidianParts.push(makeTransformedBox(THREE, 1.95, 0.34, segWidth + 0.08, soffitP.x, 6.08, soffitP.z, 0, f.boxRy, 0));
    titaniumParts.push(makeTransformedBox(THREE, 2.02, 0.08, segWidth + 0.10, soffitP.x, 5.89, soffitP.z, 0, f.boxRy, 0));
    // Warm architectural walnut ceiling baffle under soffit
    const baffleP = arcOffset(f, 0.72, 0);
    walnutParts.push(makeTransformedBox(THREE, 1.35, 0.06, segWidth - 0.12, baffleP.x, 5.86, baffleP.z, 0, f.boxRy, 0));

    // Recessed floor-cove & soffit-edge emerald LED strips
    const floorLed = arcOffset(f, 0.36, 0);
    const topLed = arcOffset(f, 1.76, 0);
    emissiveParts.push(makeTransformedBox(THREE, 0.06, 0.05, segWidth - 0.06, floorLed.x, 0.24, floorLed.z, 0, f.boxRy, 0));
    emissiveParts.push(makeTransformedBox(THREE, 0.06, 0.05, segWidth - 0.06, topLed.x, 5.88, topLed.z, 0, f.boxRy, 0));

    // Biophilic Silicon Valley Warm Fluted Dark Walnut vertical acoustic slats (4 crisp flutes per facet!)
    for (let sIdx = -1.5; sIdx <= 1.5; sIdx += 1.0) {
      const slatP = arcOffset(f, 0.24, sIdx * 0.33);
      walnutParts.push(makeTransformedBox(THREE, 0.12, 5.52, 0.14, slatP.x, 3.02, slatP.z, 0, f.boxRy, 0));
    }

    // Angled overhead museum track-light spot housing under every soffit facet!
    const lampP = arcOffset(f, 1.48, 0);
    titaniumParts.push(makeTransformedCyl(THREE, 0.09, 0.11, 0.26, 10, lampP.x, 5.66, lampP.z, 0, f.boxRy, -0.35));
    emissiveParts.push(makeTransformedCyl(THREE, 0.08, 0.08, 0.04, 10, lampP.x - f.nx * 0.05, 5.54, lampP.z - f.nz * 0.05, 0, f.boxRy, -0.35));
  }

  // -- 2E. NW AWARDS GALLERY: 5 SCULPTED STEPPED MUSEUM PEDESTALS ALONG CONCAVE ARC R = 19.85m --
  const pedestalAngles = [-0.162, -0.212, -0.262, -0.312, -0.360];
  const pedestalIds = ['wafer', 'flatOrg', 'fakeFrames', 'buyMore', 'valuation'];
  const pedestalHeights = [1.18, 1.06, 1.16, 1.10, 1.22];
  const pedestalSpecs = pedestalAngles.map((theta, idx) => {
    const f = arcFrame(19.85, theta);
    return { id: pedestalIds[idx], frame: f, x: f.x, z: f.z, boxRy: f.boxRy, quadRy: f.quadRy, h: pedestalHeights[idx] };
  });

  for (let i = 0; i < pedestalSpecs.length; i++) {
    const p = pedestalSpecs[i];
    obsidianParts.push(makeTransformedBox(THREE, 0.88, 0.14, 0.88, p.x, 0.07, p.z, 0, p.boxRy, 0));
    obsidianParts.push(makeTransformedBox(THREE, 0.68, p.h - 0.14, 0.68, p.x, 0.14 + (p.h - 0.14) * 0.5, p.z, 0, p.boxRy, 0));
    titaniumParts.push(makeTransformedBox(THREE, 0.76, 0.06, 0.76, p.x, p.h + 0.03, p.z, 0, p.boxRy, 0));
    emissiveParts.push(makeTransformedBox(THREE, 0.72, 0.03, 0.72, p.x, p.h - 0.01, p.z, 0, p.boxRy, 0));
  }

  // -- 2F. NW HERO WALL SHRINE (SUNNY'S BOOTH #4) & SW 3 FRAMED HOCKEY-STICK CHARTS --
  // Exact concave circular placement at R = 21.65m (cleanly in front of R_WALL = 22.35m walnut slats!)
  const napkinFrame = arcFrame(21.62, -0.240);
  const napkinBody = {
    frame: napkinFrame,
    baseX: napkinFrame.x,
    baseY: 3.36,
    baseZ: napkinFrame.z,
    baseRy: napkinFrame.quadRy,
    w: 2.34,
    h: 1.56,
    x: napkinFrame.x,
    y: 3.36,
    z: napkinFrame.z,
    rx: 0,
    ry: napkinFrame.quadRy,
    rz: 0,
    damaged: false,
    destroyed: false,
  };

  // Sculpted mitered shadowbox housing for Sunny's Booth #4 Napkin Shrine (merged into titanium/obsidian!)
  {
    const nf = napkinFrame;
    const hw = napkinBody.w * 0.5 + 0.05;
    const hh = napkinBody.h * 0.5 + 0.05;
    const backP = arcOffset(nf, -0.10, 0);
    obsidianParts.push(makeTransformedBox(THREE, 0.14, napkinBody.h + 0.14, napkinBody.w + 0.14, backP.x, napkinBody.baseY, backP.z, 0, nf.boxRy, 0));
    const railP = arcOffset(nf, 0.02, 0);
    titaniumParts.push(makeTransformedBox(THREE, 0.10, 0.09, napkinBody.w + 0.18, railP.x, napkinBody.baseY + hh, railP.z, 0, nf.boxRy, 0));
    titaniumParts.push(makeTransformedBox(THREE, 0.10, 0.09, napkinBody.w + 0.18, railP.x, napkinBody.baseY - hh, railP.z, 0, nf.boxRy, 0));
    const leftP = arcOffset(nf, 0.02, -hw);
    const rightP = arcOffset(nf, 0.02, hw);
    titaniumParts.push(makeTransformedBox(THREE, 0.10, napkinBody.h + 0.18, 0.09, leftP.x, napkinBody.baseY, leftP.z, 0, nf.boxRy, 0));
    titaniumParts.push(makeTransformedBox(THREE, 0.10, napkinBody.h + 0.18, 0.09, rightP.x, napkinBody.baseY, rightP.z, 0, nf.boxRy, 0));
  }

  // 3 Concave Backlit Hockey-Stick Charts along SW arc (R = 21.62m, evenly spaced with crisp gaps!)
  const chartAngles = [0.165, 0.252, 0.338];
  const chartIds = ['buyMore', 'frames4x', 'headcount'];
  const chartSpecs = chartAngles.map((theta, idx) => {
    const f = arcFrame(21.62, theta);
    return {
      id: chartIds[idx],
      frame: f,
      x: f.x,
      y: 3.06,
      z: f.z,
      ry: f.quadRy,
      boxRy: f.boxRy,
      w: 1.82,
      h: 1.38,
    };
  });

  // Sculpted cantilevered titanium shadowbox frames + brackets for all 3 SW Charts!
  for (let i = 0; i < chartSpecs.length; i++) {
    const c = chartSpecs[i];
    const cf = c.frame;
    const hw = c.w * 0.5 + 0.04;
    const hh = c.h * 0.5 + 0.04;
    // Cantilevered wall brackets connecting shadowbox to R_WALL = 22.35
    const brkP = arcOffset(cf, -0.40, 0);
    titaniumParts.push(makeTransformedBox(THREE, 0.72, 0.09, 0.10, brkP.x, c.y + 0.45, brkP.z, 0, cf.boxRy, 0));
    titaniumParts.push(makeTransformedBox(THREE, 0.72, 0.09, 0.10, brkP.x, c.y - 0.45, brkP.z, 0, cf.boxRy, 0));
    // Recessed obsidian lightbox housing behind canvas
    const boxP = arcOffset(cf, -0.09, 0);
    obsidianParts.push(makeTransformedBox(THREE, 0.14, c.h + 0.12, c.w + 0.12, boxP.x, c.y, boxP.z, 0, cf.boxRy, 0));
    // Mitered brushed-titanium bezel rails (NOTE: Chart #1 leaves a shattered top-right breakout slot for the 3D bar!)
    const rimP = arcOffset(cf, 0.02, 0);
    if (i === 0) {
      // Split top rail around the 3D protruding bar on the viewer's RIGHT side!
      const topLeftP = arcOffset(cf, 0.02, -0.34);
      titaniumParts.push(makeTransformedBox(THREE, 0.09, 0.08, 1.14, topLeftP.x, c.y + hh, topLeftP.z, 0, cf.boxRy, 0));
      const topRightStub = arcOffset(cf, 0.02, 0.78);
      titaniumParts.push(makeTransformedBox(THREE, 0.09, 0.08, 0.28, topRightStub.x, c.y + hh, topRightStub.z, 0, cf.boxRy, 0));
    } else {
      titaniumParts.push(makeTransformedBox(THREE, 0.09, 0.08, c.w + 0.16, rimP.x, c.y + hh, rimP.z, 0, cf.boxRy, 0));
    }
    titaniumParts.push(makeTransformedBox(THREE, 0.09, 0.08, c.w + 0.16, rimP.x, c.y - hh, rimP.z, 0, cf.boxRy, 0));
    const lP = arcOffset(cf, 0.02, -hw);
    const rP = arcOffset(cf, 0.02, hw);
    titaniumParts.push(makeTransformedBox(THREE, 0.09, c.h + 0.16, 0.08, lP.x, c.y, lP.z, 0, cf.boxRy, 0));
    titaniumParts.push(makeTransformedBox(THREE, 0.09, c.h + 0.16, 0.08, rP.x, c.y, rP.z, 0, cf.boxRy, 0));
    // Glowing emerald bottom edge accent under each chart
    emissiveParts.push(makeTransformedBox(THREE, 0.05, 0.03, c.w - 0.04, rimP.x, c.y - hh - 0.05, rimP.z, 0, cf.boxRy, 0));
  }

  // Merge all 5 static architectural layers into 5 ultra-lean draw calls!
  const geoObsidian = mergeGeometries(THREE, obsidianParts);
  const geoTitanium = mergeGeometries(THREE, titaniumParts);
  const geoWalnut = mergeGeometries(THREE, walnutParts);
  const geoGlass = mergeGeometries(THREE, glassParts);
  const geoEmissive = mergeGeometries(THREE, emissiveParts);
  ownedGeos.push(geoObsidian, geoTitanium, geoWalnut, geoGlass, geoEmissive);

  const meshObsidian = new THREE.Mesh(geoObsidian, matObsidian);
  meshObsidian.name = 'z03-obsidian-shell';
  meshObsidian.receiveShadow = true;
  meshObsidian.castShadow = true;

  const meshTitanium = new THREE.Mesh(geoTitanium, matTitanium);
  meshTitanium.name = 'z03-titanium-structure';
  meshTitanium.receiveShadow = true;
  meshTitanium.castShadow = true;

  const meshWalnut = new THREE.Mesh(geoWalnut, matWalnut);
  meshWalnut.name = 'z03-walnut-slats';
  meshWalnut.receiveShadow = true;

  const meshGlass = new THREE.Mesh(geoGlass, matGlass);
  meshGlass.name = 'z03-shaft-glass';
  const meshEmissive = new THREE.Mesh(geoEmissive, matEmeraldTrim);
  meshEmissive.name = 'z03-emerald-conduits';

  group.add(meshObsidian, meshTitanium, meshWalnut, meshGlass, meshEmissive); // DC 1..5

  // --------------------------------------------------------------------------
  // 3. ANIMATED PANORAMIC ELEVATOR CAB + ETCHED PRISM BACKLIGHT WALL (DC 6 & DC 7)
  // --------------------------------------------------------------------------
  const cabGroup = new THREE.Group();
  cabGroup.name = 'z03-cab-group';
  cabGroup.position.set(-21.2, 0, 0);

  const cabParts = [];
  // Floor deck + beveled riser sill
  cabParts.push(makeTransformedBox(THREE, 3.25, 0.12, 3.85, 0, 0.04, 0));
  // Ceiling canopy frame + recessed triangular dome halo bezel
  cabParts.push(makeTransformedBox(THREE, 3.25, 0.18, 3.85, 0, 4.08, 0));
  cabParts.push(makeTransformedCyl(THREE, 1.05, 1.15, 0.08, 3, 0, 3.96, 0, 0, Math.PI * 0.5, 0));
  // 4 sleek cab corner mullions + corner gussets
  cabParts.push(makeTransformedBox(THREE, 0.14, 4.0, 0.14, 1.54, 2.06, -1.84));
  cabParts.push(makeTransformedBox(THREE, 0.14, 4.0, 0.14, 1.54, 2.06, 1.84));
  cabParts.push(makeTransformedBox(THREE, 0.14, 4.0, 0.14, -1.54, 2.06, -1.84));
  cabParts.push(makeTransformedBox(THREE, 0.14, 4.0, 0.14, -1.54, 2.06, 1.84));
  // Interior brushed-chrome handrails
  cabParts.push(makeTransformedCyl(THREE, 0.032, 0.032, 2.8, 8, 0, 1.05, -1.72, 0, 0, Math.PI / 2));
  cabParts.push(makeTransformedCyl(THREE, 0.032, 0.032, 2.8, 8, 0, 1.05, 1.72, 0, 0, Math.PI / 2));
  cabParts.push(makeTransformedCyl(THREE, 0.032, 0.032, 3.2, 8, -1.36, 1.05, 0, Math.PI / 2, 0, 0));
  // Interior executive floor-selector control console beside right doorframe
  cabParts.push(makeTransformedBox(THREE, 0.24, 1.15, 0.08, 1.24, 1.35, 1.78));
  // Overhead hydraulic cable hitch yoke
  cabParts.push(makeTransformedBox(THREE, 0.72, 0.36, 1.52, 0, 4.30, 0));

  const geoCab = mergeGeometries(THREE, cabParts);
  ownedGeos.push(geoCab);
  const meshCab = new THREE.Mesh(geoCab, matTitanium); // DC 6
  meshCab.name = 'z03-elevator-cab';
  cabGroup.add(meshCab);

  // Full-height luminous etched-prism silhouette backlight wall inside rear of cab
  const cabBackTex = createCabBacklightTexture(THREE);
  if (cabBackTex) ownedTextures.push(cabBackTex);
  const geoBacklight = new THREE.BoxGeometry(0.08, 3.72, 3.36);
  ownedGeos.push(geoBacklight);
  const matBacklight = new THREE.MeshStandardMaterial({
    color: 0x0e2418,
    map: cabBackTex,
    emissiveMap: cabBackTex,
    emissive: new THREE.Color(0x4cff1a),
    emissiveIntensity: 1.3,
    roughness: 0.22,
    metalness: 0.1,
  });
  ownedMats.push(matBacklight);
  const meshBacklight = new THREE.Mesh(geoBacklight, matBacklight); // DC 7
  meshBacklight.name = 'z03-cab-backlight';
  meshBacklight.position.set(-1.46, 2.04, 0);
  cabGroup.add(meshBacklight);

  group.add(cabGroup);

  // --------------------------------------------------------------------------
  // 4. INSTANCED SLIDING ETCHED GLASS DOORS + COUNTERWEIGHT (DC 8)
  // --------------------------------------------------------------------------
  const doorTexCtrl = createEtchedDoorTexture(THREE);
  if (doorTexCtrl.map) ownedTextures.push(doorTexCtrl.map);

  const geoDoorLeaf = new THREE.BoxGeometry(0.09, 3.96, 1.66);
  ownedGeos.push(geoDoorLeaf);
  const matDoor = new THREE.MeshStandardMaterial({
    map: doorTexCtrl.map,
    emissiveMap: doorTexCtrl.map,
    emissive: new THREE.Color(0x8effaa),
    emissiveIntensity: 0.24,
    roughness: 0.10,
    metalness: 0.28,
    transparent: true,
    opacity: 0.92,
  });
  ownedMats.push(matDoor);

  const doorsInstanced = new THREE.InstancedMesh(geoDoorLeaf, matDoor, 3); // DC 8
  doorsInstanced.name = 'z03-sliding-doors';
  doorsInstanced.frustumCulled = false;
  group.add(doorsInstanced);

  // --------------------------------------------------------------------------
  // 5. OVERHEAD LIVE 4:1 DIGITAL ELEVATOR MARQUEE (DC 9)
  // --------------------------------------------------------------------------
  const marqueeCtrl = createMarqueeDisplay(THREE, inworldGraphics);
  const geoMarquee = new THREE.PlaneGeometry(4.4, 1.1);
  ownedGeos.push(geoMarquee);
  const matMarquee = new THREE.MeshStandardMaterial({
    map: marqueeCtrl.texture,
    emissiveMap: marqueeCtrl.texture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.1,
  });
  ownedMats.push(matMarquee);
  const meshMarquee = new THREE.Mesh(geoMarquee, matMarquee); // DC 9
  meshMarquee.name = 'z03-elevator-marquee';
  meshMarquee.position.set(-18.30, 4.86, 0);
  meshMarquee.rotation.y = Math.PI / 2;
  group.add(meshMarquee);

  // --------------------------------------------------------------------------
  // 6. DYNAMIC GALLERY ATLAS MESH (DC 10: 3 CHARTS + NAPKIN + HEADER + 5 PLAQUES + SIGN + 14 BADGES)
  // --------------------------------------------------------------------------
  const galleryAtlas = createGalleryAtlas(THREE, inworldGraphics);
  const galleryQuads = createDynamicQuadAtlasMesh(THREE, galleryAtlas.texture); // DC 10
  ownedGeos.push(galleryQuads.geo);
  ownedMats.push(galleryQuads.mat);
  group.add(galleryQuads.mesh);

  const UV_CHART_1 = canvasRectToUv(0, 0, 680, 512);
  const UV_CHART_2 = canvasRectToUv(680, 0, 680, 512);
  const UV_CHART_3 = canvasRectToUv(1360, 0, 688, 512);
  const UV_NAPKIN = canvasRectToUv(0, 512, 768, 512);
  const UV_HEADER = canvasRectToUv(1280, 512, 768, 256);
  const UV_BADGE_SIGN = canvasRectToUv(768 + 258, 512 + 168, 242, 78);
  const UV_PLAQUES = [];
  for (let i = 0; i < 5; i++) {
    UV_PLAQUES.push(canvasRectToUv(768 + 8 + (i % 2) * 250, 512 + 8 + Math.floor(i / 2) * 80, 242, 70));
  }
  const UV_BADGES = [];
  for (let i = 0; i < 13; i++) {
    UV_BADGES.push(canvasRectToUv(768 + i * 98, 768, 96, 250));
  }

  const chartBodies = chartSpecs.map((c, idx) => ({
    idx,
    baseX: c.x,
    baseY: c.y,
    baseZ: c.z,
    baseRy: c.ry,
    w: c.w,
    h: c.h,
    uv: idx === 0 ? UV_CHART_1 : idx === 1 ? UV_CHART_2 : UV_CHART_3,
    x: c.x,
    y: c.y,
    z: c.z,
    rx: 0,
    ry: c.ry,
    rz: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    vrz: 0,
    vrx: 0,
    damaged: false,
    destroyed: false,
    detached: false,
  }));

  const headerFrame = arcFrame(21.48, -0.240);

  function syncStaticGalleryQuads() {
    for (let i = 0; i < chartBodies.length; i++) {
      const b = chartBodies[i];
      galleryQuads.writeQuad(i, b.x, b.y, b.z, b.w, b.h, b.rx, b.ry, b.rz, b.uv[0], b.uv[1], b.uv[2], b.uv[3]);
    }
    galleryQuads.writeQuad(
      3,
      napkinBody.x, napkinBody.y, napkinBody.z,
      napkinBody.w, napkinBody.h,
      napkinBody.rx, napkinBody.ry, napkinBody.rz,
      UV_NAPKIN[0], UV_NAPKIN[1], UV_NAPKIN[2], UV_NAPKIN[3],
    );
    galleryQuads.writeQuad(
      4,
      headerFrame.x, 5.18, headerFrame.z,
      3.75, 0.96,
      0, headerFrame.quadRy, 0,
      UV_HEADER[0], UV_HEADER[1], UV_HEADER[2], UV_HEADER[3],
    );
    for (let i = 0; i < pedestalSpecs.length; i++) {
      const p = pedestalSpecs[i];
      const plq = arcOffset(p.frame, 0.36, 0);
      const uv = UV_PLAQUES[i];
      galleryQuads.writeQuad(5 + i, plq.x, 0.72, plq.z, 0.56, 0.20, -0.18, p.quadRy, 0, uv[0], uv[1], uv[2], uv[3]);
    }
    galleryQuads.writeQuad(
      10,
      -18.53, 1.48, 3.04,
      0.66, 0.39,
      0, Math.PI / 2, 0,
      UV_BADGE_SIGN[0], UV_BADGE_SIGN[1], UV_BADGE_SIGN[2], UV_BADGE_SIGN[3],
    );
  }
  syncStaticGalleryQuads();

  const MAX_BADGES = 14;
  const badgeBodies = [];
  for (let i = 0; i < MAX_BADGES; i++) {
    badgeBodies.push({
      active: false,
      slot: 11 + i,
      uv: UV_BADGES[i % 13],
      x: -18.25,
      y: 0.72,
      z: 3.04,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: -Math.PI * 0.5,
      ry: 0,
      rz: 0,
      vrx: 0,
      vry: 0,
      vrz: 0,
      resting: true,
    });
    galleryQuads.hideQuad(11 + i);
  }

  // --------------------------------------------------------------------------
  // 7. INSTANCED GOLD/WAFER TROPHIES, STANCHIONS & OVERHEAD WINCH SHEAVES (DC 11)
  // --------------------------------------------------------------------------
  const geoGoldUnit = new THREE.CylinderGeometry(0.5, 0.5, 1.0, 28);
  ownedGeos.push(geoGoldUnit);

  // Instances (18 pure gleaming golden hero cylindrical/disc elements — ZERO square frame hacks!):
  // 0: Oversized 300mm Golden Silicon Wafer (etched die-grid!)
  // 1..2: 4x Phantom-Frame Gyroscope Gimbal Rings
  // 3..6: "More You Buy" 4 Stepped Exponential Golden Columns
  // 7..9: 3 Executive Gold Stanchion Posts (curved cleanly along SW gallery arc!)
  // 10..12: 3 Stanchion Weighted Bases
  // 13..15: 3 Stanchion Finial Caps
  // 16..17: 2 Spinning Overhead Elevator Traction Winch Sheaves at Y = 12.2m!
  const GOLD_COUNT = 18;
  const goldInstanced = new THREE.InstancedMesh(geoGoldUnit, matGoldInstanced, GOLD_COUNT); // DC 11
  goldInstanced.name = 'z03-gold-trophies-stanchions-sheaves';
  goldInstanced.castShadow = true;
  goldInstanced.frustumCulled = false;
  group.add(goldInstanced);

  const goldProps = [];
  function makeGoldProp(x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, groupTag = 'static') {
    const p = {
      baseX: x, baseY: y, baseZ: z,
      x, y, z,
      sx, sy, sz,
      baseRx: rx, baseRy: ry, baseRz: rz,
      rx, ry, rz,
      vx: 0, vy: 0, vz: 0,
      vrx: 0, vry: 0, vrz: 0,
      loose: false,
      groupTag,
    };
    goldProps.push(p);
    return p;
  }

  // 0: Oversized 300mm Golden Silicon Wafer Monolith (Pedestal 0 — angled broadside toward player!)
  const p0 = pedestalSpecs[0];
  makeGoldProp(p0.x, p0.h + 0.62, p0.z, 0.84, 0.036, 0.84, 0.22, p0.boxRy, Math.PI * 0.44, 'trophy-wafer');
  // 1..2: 4x Phantom-Frame Gimbal Rings (Pedestal 2)
  const p2 = pedestalSpecs[2];
  makeGoldProp(p2.x, p2.h + 0.58, p2.z, 0.64, 0.038, 0.64, Math.PI * 0.5, 0, 0, 'trophy-gyro');
  makeGoldProp(p2.x, p2.h + 0.58, p2.z, 0.52, 0.038, 0.52, 0, 0, Math.PI * 0.5, 'trophy-gyro');
  // 3..6: "More You Buy" Exponential Stepped Golden Monolith (Pedestal 3)
  const p3 = pedestalSpecs[3];
  const barHs = [0.16, 0.34, 0.60, 0.98];
  for (let i = 0; i < 4; i++) {
    const bp = arcOffset(p3.frame, 0, (i - 1.5) * 0.14);
    makeGoldProp(bp.x, p3.h + 0.06 + barHs[i] * 0.5, bp.z, 0.11, barHs[i], 0.11, 0, p3.boxRy, 0, 'trophy-buymore');
  }
  // 7..15: 3 Knockable Executive Gold Stanchions neatly following the concave SW Charts arc (R = 19.35m)
  const stanchionFrames = chartAngles.map((theta) => arcFrame(19.35, theta));
  for (let i = 0; i < 3; i++) {
    const sf = stanchionFrames[i];
    makeGoldProp(sf.x, 0.52, sf.z, 0.055, 0.98, 0.055, 0, sf.boxRy, 0, `stanchion-${i}`);
  }
  for (let i = 0; i < 3; i++) {
    const sf = stanchionFrames[i];
    makeGoldProp(sf.x, 0.03, sf.z, 0.34, 0.06, 0.34, 0, sf.boxRy, 0, `stanchion-base-${i}`);
  }
  for (let i = 0; i < 3; i++) {
    const sf = stanchionFrames[i];
    makeGoldProp(sf.x, 1.04, sf.z, 0.11, 0.11, 0.11, 0, sf.boxRy, 0, `stanchion-cap-${i}`);
  }
  // 16..17: Twin Spinning Overhead Traction Winch Sheaves inside top of glass elevator shaft!
  makeGoldProp(-21.25, 12.18, -0.55, 0.92, 0.16, 0.92, Math.PI * 0.5, 0, 0, 'winch-sheave');
  makeGoldProp(-21.25, 12.18, 0.55, 0.92, 0.16, 0.92, Math.PI * 0.5, 0, 0, 'winch-sheave');

  // --------------------------------------------------------------------------
  // 8. INSTANCED FACETED HEXAGONAL EMERALD CRYSTALS, 3D PROTRUDING BAR & P2 LASERS (DC 12)
  // --------------------------------------------------------------------------
  // 6-sided faceted crystal prism geometry gives jewel-like emerald specular edges!
  const geoEmeraldUnit = new THREE.CylinderGeometry(0.46, 0.52, 1.0, 6);
  ownedGeos.push(geoEmeraldUnit);

  // Instances:
  // 0: 3D PROTRUDING EMERALD BAR BURSTING STRAIGHT UP OUT OF THE RIGHT SIDE OF CHART #1!!
  // 1: 1cm "Flattest Org Pyramid" hilariously thin hexagonal crystal pancake (Pedestal 1)
  // 2: "4X Phantom-Frame Gen" rotated crystal core (Pedestal 2)
  // 3: "$4.2T Valuation" towering hexagonal emerald crystal obelisk (Pedestal 4)
  // 4..11: 8 Crisscrossing Phase 2 Overclock Containment Laser Beams across Elevator Doors!
  const EMERALD_COUNT = 12;
  const emeraldInstanced = new THREE.InstancedMesh(geoEmeraldUnit, matEmeraldCrystal, EMERALD_COUNT); // DC 12
  emeraldInstanced.name = 'z03-emerald-trophies-bar-lasers';
  emeraldInstanced.frustumCulled = false;
  group.add(emeraldInstanced);

  // Exact alignment of 3D protruding bar directly over the right-hand VERDANT bar of Chart #1!
  const c0 = chartSpecs[0];
  const barPos = arcOffset(c0.frame, 0.08, 0.36); // localRight = +0.36 -> viewer's RIGHT side (VERDANT bar!)
  const emeraldProps = [
    {
      baseX: barPos.x, baseY: c0.y + c0.h * 0.5 + 0.62, baseZ: barPos.z,
      x: barPos.x, y: c0.y + c0.h * 0.5 + 0.62, z: barPos.z,
      sx: 0.24, sy: 1.88, sz: 0.44,
      baseRx: 0, baseRy: c0.boxRy, baseRz: 0,
      rx: 0, ry: c0.boxRy, rz: 0,
      vx: 0, vy: 0, vz: 0, vrx: 0, vry: 0, vrz: 0,
      loose: false,
      tag: 'protruding-bar',
    },
    {
      baseX: pedestalSpecs[1].x, baseY: pedestalSpecs[1].h + 0.078, baseZ: pedestalSpecs[1].z,
      x: pedestalSpecs[1].x, y: pedestalSpecs[1].h + 0.078, z: pedestalSpecs[1].z,
      sx: 0.52, sy: 0.026, sz: 0.52,
      baseRx: 0, baseRy: pedestalSpecs[1].boxRy, baseRz: 0,
      rx: 0, ry: pedestalSpecs[1].boxRy, rz: 0,
      vx: 0, vy: 0, vz: 0, vrx: 0, vry: 0, vrz: 0,
      loose: false,
      tag: 'trophy-flatorg',
    },
    {
      baseX: pedestalSpecs[2].x, baseY: pedestalSpecs[2].h + 0.58, baseZ: pedestalSpecs[2].z,
      x: pedestalSpecs[2].x, y: pedestalSpecs[2].h + 0.58, z: pedestalSpecs[2].z,
      sx: 0.28, sy: 0.34, sz: 0.28,
      baseRx: 0.78, baseRy: 0.78, baseRz: 0,
      rx: 0.78, ry: 0.78, rz: 0,
      vx: 0, vy: 0, vz: 0, vrx: 0, vry: 0, vrz: 0,
      loose: false,
      tag: 'trophy-prism',
    },
    {
      baseX: pedestalSpecs[4].x, baseY: pedestalSpecs[4].h + 0.58, baseZ: pedestalSpecs[4].z,
      x: pedestalSpecs[4].x, y: pedestalSpecs[4].h + 0.58, z: pedestalSpecs[4].z,
      sx: 0.28, sy: 1.08, sz: 0.28,
      baseRx: 0, baseRy: pedestalSpecs[4].boxRy, baseRz: 0,
      rx: 0, ry: pedestalSpecs[4].boxRy, rz: 0,
      vx: 0, vy: 0, vz: 0, vrx: 0, vry: 0, vrz: 0,
      loose: false,
      tag: 'trophy-obelisk',
    },
  ];
  // 4..11: 8 Phase 2 Containment Laser Beams spanning Z across the elevator doorway!
  // Cylinder axis is Y, so rotateX(Math.PI/2 + tilt) aligns length along Z!
  for (let i = 0; i < 8; i++) {
    const beamRx = Math.PI * 0.5 + (i >= 4 ? (i % 2 === 0 ? 0.52 : -0.52) : 0);
    emeraldProps.push({
      baseX: -18.70, baseY: 0.55 + (i % 4) * 0.92, baseZ: 0,
      x: -18.70, y: 0.55 + (i % 4) * 0.92, z: 0,
      sx: 0.045, sy: 3.45, sz: 0.045,
      baseRx: beamRx, baseRy: 0, baseRz: 0,
      rx: beamRx, ry: 0, rz: 0,
      vx: 0, vy: 0, vz: 0, vrx: 0, vry: 0, vrz: 0,
      loose: false,
      tag: 'p2-laser',
    });
  }

  // --------------------------------------------------------------------------
  // 9. INSTANCED GLASS VITRINES (5) + POOLED SHATTERING GLASS SHARDS (64) (DC 13)
  // --------------------------------------------------------------------------
  const SHARD_COUNT = 64;
  const VITRINE_COUNT = 5;
  const geoShardUnit = new THREE.BoxGeometry(1, 1, 1);
  ownedGeos.push(geoShardUnit);

  const vitrineShardInstanced = new THREE.InstancedMesh(
    geoShardUnit,
    matVitrineGlass,
    VITRINE_COUNT + SHARD_COUNT,
  ); // DC 13
  vitrineShardInstanced.name = 'z03-vitrines-and-shards';
  vitrineShardInstanced.frustumCulled = false;
  group.add(vitrineShardInstanced);

  const vitrines = pedestalSpecs.map((p) => ({
    x: p.x,
    y: p.h + 0.62,
    z: p.z,
    ry: p.boxRy,
    sx: 0.68,
    sy: 1.20,
    sz: 0.68,
    intact: true,
  }));

  const shards = [];
  for (let i = 0; i < SHARD_COUNT; i++) {
    shards.push({
      active: false,
      life: 0,
      x: -20, y: 1, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      vrx: 0, vry: 0, vrz: 0,
      sx: 0.14, sy: 0.22, sz: 0.025,
    });
  }
  let nextShardCursor = 0;

  function spawnGlassBurst(ox, oy, oz, count = 14, dirX = 1, dirZ = 0, power = 1.0) {
    for (let i = 0; i < count; i++) {
      const s = shards[nextShardCursor];
      nextShardCursor = (nextShardCursor + 1) % SHARD_COUNT;
      s.active = true;
      s.life = 9.0 + (i % 5);
      s.x = ox + (Math.random() - 0.5) * 0.7;
      s.y = Math.max(0.25, oy + (Math.random() - 0.3) * 0.9);
      s.z = oz + (Math.random() - 0.5) * 0.7;
      const spread = 2.8 + Math.random() * 5.2 * power;
      s.vx = dirX * spread + (Math.random() - 0.35) * 4.5;
      s.vy = 2.2 + Math.random() * 4.6 * power;
      s.vz = dirZ * spread + (Math.random() - 0.5) * 4.8;
      s.rx = Math.random() * 6.28;
      s.ry = Math.random() * 6.28;
      s.rz = Math.random() * 6.28;
      s.vrx = (Math.random() - 0.5) * 14;
      s.vry = (Math.random() - 0.5) * 14;
      s.vrz = (Math.random() - 0.5) * 14;
      s.sx = 0.08 + Math.random() * 0.16;
      s.sy = 0.10 + Math.random() * 0.24;
      s.sz = 0.018;
    }
  }

  // --------------------------------------------------------------------------
  // 10. INSTANCED ADDITIVE VOLUMETRIC CONES, DOOR GOD-RAY, MIST & SPARKS (DC 14)
  // --------------------------------------------------------------------------
  const fxTex = createFxSpriteTexture(THREE);
  if (fxTex) ownedTextures.push(fxTex);

  const geoFxPlane = new THREE.PlaneGeometry(1, 1);
  ownedGeos.push(geoFxPlane);
  const matFx = new THREE.MeshBasicMaterial({
    map: fxTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  ownedMats.push(matFx);

  const VOL_COUNT = 9;
  const PARTICLE_COUNT = 40;
  const fxInstanced = new THREE.InstancedMesh(geoFxPlane, matFx, VOL_COUNT + PARTICLE_COUNT); // DC 14
  fxInstanced.name = 'z03-volumetric-mist-sparks';
  fxInstanced.frustumCulled = false;
  group.add(fxInstanced);

  const particles = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      active: false,
      kind: 'mist',
      life: 0,
      maxLife: 1,
      x: -20, y: 1, z: 0,
      vx: 0, vy: 0, vz: 0,
      size: 1,
      color: new THREE.Color(0x4cff1a),
    });
  }
  let nextParticleCursor = 0;

  function spawnParticle(kind, x, y, z, vx, vy, vz, size, life, hexColor) {
    const p = particles[nextParticleCursor];
    nextParticleCursor = (nextParticleCursor + 1) % PARTICLE_COUNT;
    p.active = true;
    p.kind = kind;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.size = size;
    p.life = life;
    p.maxLife = life;
    p.color.setHex(hexColor);
  }

  function spawnSparkBurst(x, y, z, count = 10, hexColor = 0xffcc55) {
    for (let i = 0; i < count; i++) {
      spawnParticle(
        'spark',
        x + (Math.random() - 0.5) * 0.4,
        y + (Math.random() - 0.5) * 0.4,
        z + (Math.random() - 0.5) * 0.4,
        1.5 + Math.random() * 4.5,
        1.8 + Math.random() * 4.2,
        (Math.random() - 0.5) * 5.0,
        0.22 + Math.random() * 0.25,
        0.45 + Math.random() * 0.45,
        hexColor,
      );
    }
  }

  // --------------------------------------------------------------------------
  // 11. ELEVATOR, BACKLIGHT, BADGE BIN & DESTRUCTION STATE
  // --------------------------------------------------------------------------
  const elev = {
    cabY: 0,
    cabTargetY: 0,
    prevCabY: 0,
    sheaveAngle: 0,
    ascending: false,
    ascendElapsed: 0,
    ascendDuration: 1.15,
    startFloor: 72,
    targetFloor: 88,
    doorOpen: 0,
    doorTarget: 0,
    doorSpeed: 1 / 0.65,
    autoOpenOnArrive: false,
    flickerTimer: 0,
    doorCracked: false,
    backlightIntensity: 1.3,
    backlightColor: new THREE.Color(0x4cff1a),
    backlightTargetColor: new THREE.Color(0x4cff1a),
    kyleRgbMode: false,
    auditorStrobeMode: false,
    phase: 1,
    phaseProgress: 0,
    defeatedCount: 0,
    totalEmployees: 10,
    runNumber: 1,
    bossHitFlash: 0,
    secretEmitted: false,
    badgeCount: 0,
    badgeBinBroken: false,
    emberSpawnAcc: 0,
    lastElapsed: 0,
    lastOpenTimestamp: -10,
    lastCustomMarqueeAt: -10,
    lastCustomBacklightAt: -10,
    mode: 'combat',
  };

  function setBacklight(intensity = 1.4, hexColor = 0x4cff1a, _internal = false) {
    elev.backlightIntensity = Math.max(0.05, Number(intensity) || 1.3);
    if (typeof hexColor === 'number') {
      elev.backlightTargetColor.setHex(hexColor);
    } else if (typeof hexColor === 'string') {
      elev.backlightTargetColor.set(hexColor);
    }
    elev.backlightColor.copy(elev.backlightTargetColor);
    matBacklight.emissive.copy(elev.backlightColor);
    matBacklight.emissiveIntensity = elev.backlightIntensity;
    if (!_internal) elev.lastCustomBacklightAt = elev.lastElapsed;
  }

  function pulseMist(hexColor = 0x7affb0, intensity = 1.0) {
    let col = elev.backlightColor.getHex();
    if (typeof hexColor === 'number') {
      col = hexColor;
    } else if (typeof hexColor === 'string' && hexColor.length > 0) {
      _tmpColor.set(hexColor);
      col = _tmpColor.getHex();
    }
    const count = Math.min(16, Math.max(6, Math.round(11 * (Number(intensity) || 1.0))));
    for (let i = 0; i < count; i++) {
      spawnParticle(
        'mist',
        -18.85 + Math.random() * 0.35,
        0.35 + Math.random() * 2.1,
        (Math.random() - 0.5) * 2.7,
        2.1 + Math.random() * 2.4 * intensity,
        -0.18 + Math.random() * 0.45,
        (Math.random() - 0.5) * 1.4,
        1.45 + Math.random() * 1.35,
        1.15 + Math.random() * 0.85,
        col,
      );
    }
  }

  function openDoors(durationSec = 0.65) {
    const dur = Math.max(0.15, Number(durationSec) || 0.65);
    // If cab is still ascending when cinematics opens the doors, finish seating cab cleanly at Y=0!
    if (elev.ascending) {
      elev.ascendDuration = Math.min(elev.ascendDuration, elev.ascendElapsed + 0.12);
    } else {
      elev.cabTargetY = 0;
    }
    elev.doorTarget = 1;
    elev.doorSpeed = 1 / dur;
    pulseMist(elev.backlightColor.getHex(), 1.0);
  }

  function closeDoors(durationSec = 0.65) {
    const dur = Math.max(0.15, Number(durationSec) || 0.65);
    elev.doorTarget = 0;
    elev.doorSpeed = 1 / dur;
  }

  function triggerDoorFlicker(durationSec = 1.2) {
    elev.flickerTimer = Math.max(elev.flickerTimer, Number(durationSec) || 1.2);
  }

  function configureEmployeeTheme(empInfo, respectRecentOverrides = false) {
    const keepBacklight = respectRecentOverrides && (elev.lastElapsed - elev.lastCustomBacklightAt < 1.2);
    const keepMarquee = respectRecentOverrides && (elev.lastElapsed - elev.lastCustomMarqueeAt < 1.2);
    elev.kyleRgbMode = false;
    elev.auditorStrobeMode = false;
    const id = String(empInfo?.id || '').toLowerCase();
    const name = String(empInfo?.name || 'VISITOR').toUpperCase();
    const role = String(empInfo?.title || empInfo?.role || 'FORMER EMPLOYEE').toUpperCase();
    const tenure = empInfo?.tenure ? ` • ${String(empInfo.tenure).toUpperCase()}` : '';

    if (id.includes('auditor') || id.includes('quinn') || id.includes('11')) {
      elev.auditorStrobeMode = true;
      if (!keepBacklight) setBacklight(2.2, 0xff2644, true);
      triggerDoorFlicker(1.4);
      if (!keepMarquee) {
        marqueeCtrl.setCustom(`AUDIT: ${name}`, {
          subtext: `FL 13 LEGAL OVERRIDE${tenure}`,
          floor: 'FL 13',
          color: '#FF324C',
        });
      }
    } else if (id.includes('hank') || id.includes('12')) {
      if (!keepBacklight) setBacklight(1.9, 0xffa62b, true);
      triggerDoorFlicker(0.9);
      if (!keepMarquee) {
        marqueeCtrl.setCustom(`OPS: ${name}`, {
          subtext: `FREIGHT ELEVATOR OVERRIDE${tenure}`,
          floor: 'OPS',
          color: '#FFB545',
        });
      }
    } else if (id.includes('kyle') || id.includes('13')) {
      elev.kyleRgbMode = true;
      if (!keepBacklight) setBacklight(2.1, 0x38e4ff, true);
      if (!keepMarquee) {
        marqueeCtrl.setCustom(`QA: ${name}`, {
          subtext: `QA BASEMENT EXPRESS [SPEEDRUN PB]`,
          floor: 'FL B2',
          color: '#38E4FF',
        });
      }
    } else if (id.includes('maren') || id.includes('10')) {
      if (!keepBacklight) setBacklight(2.4, 0xf2d16b, true);
      triggerDoorFlicker(1.6);
      if (!keepMarquee) {
        marqueeCtrl.setCustom(`${name}  [FOUNDER #001]`, {
          subtext: `${role}${tenure}  •  EXECUTIVE OVERRIDE`,
          floor: 'FL 88',
          color: '#F2D16B',
        });
      }
    } else {
      if (!keepBacklight) setBacklight(1.45, 0x4cff1a, true);
      if (!keepMarquee) {
        marqueeCtrl.setCustom(`ARRIVING: ${name}`, {
          subtext: `${role}${tenure}`,
          floor: 'FL 88',
          color: '#4CFF1A',
        });
      }
    }
  }

  function summonElevator(empInfo) {
    configureEmployeeTheme(empInfo, false);
    if (typeof marqueeCtrl.setIncomingEmployee === 'function') {
      marqueeCtrl.setIncomingEmployee(empInfo, { startFloor: 78, arriving: true });
    }
    // Brisk 0.30s dramatic final arrival into Floor 88 so cab is seated cleanly before @85 steps out!
    elev.cabY = -1.8;
    elev.prevCabY = -1.8;
    elev.cabTargetY = 0;
    elev.ascending = true;
    elev.ascendElapsed = 0;
    elev.ascendDuration = 0.30;
    elev.doorOpen = 0;
    elev.doorTarget = 0;
    elev.autoOpenOnArrive = true;
    elev.lastOpenTimestamp = elev.lastElapsed;
  }

  function openElevator(empInfo, durationSec = 0.65) {
    if (empInfo) {
      configureEmployeeTheme(empInfo, true);
      if (typeof marqueeCtrl.setIncomingEmployee === 'function' && (elev.lastElapsed - elev.lastCustomMarqueeAt >= 1.2)) {
        marqueeCtrl.setIncomingEmployee(empInfo, { startFloor: 88, arriving: false });
      }
    }
    if (!elev.ascending) {
      elev.cabY = 0;
      elev.cabTargetY = 0;
    }
    elev.lastOpenTimestamp = elev.lastElapsed;
    openDoors(durationSec);
  }

  function dropEmployeeBadge(empInfo) {
    if (elev.badgeCount >= MAX_BADGES) return;
    const idx = elev.badgeCount;
    elev.badgeCount++;
    galleryAtlas.stampBadge(idx % 13, empInfo);

    const b = badgeBodies[idx];
    b.active = true;
    b.resting = false;
    if (elev.badgeBinBroken) {
      b.x = -18.25 + (Math.random() - 0.5) * 0.6;
      b.y = 1.35;
      b.z = 3.04 + (Math.random() - 0.5) * 0.6;
      b.vx = 1.4 + Math.random() * 2.0;
      b.vy = 1.2;
      b.vz = (Math.random() - 0.5) * 2.2;
    } else {
      b.x = -18.25 + (Math.random() - 0.5) * 0.34;
      b.y = 1.38;
      b.z = 3.04 + (Math.random() - 0.5) * 0.34;
      b.vx = (Math.random() - 0.5) * 0.25;
      b.vy = -0.35;
      b.vz = (Math.random() - 0.5) * 0.25;
    }
    b.rx = -Math.PI * 0.5 + (Math.random() - 0.5) * 0.4;
    b.ry = Math.random() * Math.PI * 2;
    b.rz = (Math.random() - 0.5) * 0.4;
    b.vrx = (Math.random() - 0.5) * 6;
    b.vry = (Math.random() - 0.5) * 8;
    b.vrz = (Math.random() - 0.5) * 6;
  }

  // --------------------------------------------------------------------------
  // 12. DESTRUCTIBLE HANDLERS
  // --------------------------------------------------------------------------
  function launchProp(p, dirX, dirZ, power = 1.0) {
    p.loose = true;
    const push = 3.2 + Math.random() * 3.8 * power;
    p.vx = Math.max(1.2, dirX * push) + (Math.random() - 0.25) * 2.4;
    p.vy = 2.6 + Math.random() * 3.4 * power;
    p.vz = dirZ * push + (Math.random() - 0.5) * 3.2;
    p.vrx = (Math.random() - 0.5) * 9;
    p.vry = (Math.random() - 0.5) * 11;
    p.vrz = (Math.random() - 0.5) * 9;
  }

  function checkGalleryVandalSecret() {
    if (elev.secretEmitted) return;
    let allBroken = true;
    for (let i = 0; i < destructibles.length; i++) {
      if (!destructibles[i].destroyed) {
        allBroken = false;
        break;
      }
    }
    if (allBroken) {
      elev.secretEmitted = true;
      galleryAtlas.redrawNapkin(true, true);
      marqueeCtrl.triggerGlitch('PRISMVERSE: ATRIUM WAS CGI', 3.0);
      emit('arena:secretTriggered', {
        id: 'keynote-vandal',
        zoneId: ZONE_ID,
        title: 'Audit This Gallery',
        message: 'PrismVerse Digital Twin wireframe revealed behind Booth #4 napkin!',
      });
    }
  }

  const destructibles = [
    {
      id: 'west-awards-pedestals',
      x: -18.4,
      z: -4.6,
      radius: 2.1,
      maxHp: 85,
      hp: 85,
      destroyed: false,
      onDamage(dmg, hitPos, dir) {
        const dx = (dir && dir.x) || 1;
        const dz = (dir && dir.z) || 0;
        spawnGlassBurst(hitPos?.x ?? -19.0, 1.8, hitPos?.z ?? -5.2, 8, dx, dz, 0.8);
        spawnSparkBurst(hitPos?.x ?? -19.0, 1.6, hitPos?.z ?? -5.2, 6, 0xffd266);
        const ratio = Math.max(0, this.hp / this.maxHp);
        const targetBroken = Math.floor((1 - ratio) * VITRINE_COUNT);
        for (let i = 0; i < targetBroken && i < VITRINE_COUNT; i++) {
          if (vitrines[i].intact) {
            vitrines[i].intact = false;
            spawnGlassBurst(vitrines[i].x, vitrines[i].y, vitrines[i].z, 10, dx, dz, 1.0);
          }
        }
      },
      onDestroy(hitPos, dir) {
        const dx = (dir && dir.x) || 1;
        const dz = (dir && dir.z) || 0;
        for (let i = 0; i < VITRINE_COUNT; i++) {
          if (vitrines[i].intact) {
            vitrines[i].intact = false;
            spawnGlassBurst(vitrines[i].x, vitrines[i].y, vitrines[i].z, 10, dx, dz, 1.2);
          }
        }
        for (let i = 0; i <= 6; i++) launchProp(goldProps[i], dx, dz, 1.25);
        for (let i = 1; i <= 3; i++) launchProp(emeraldProps[i], dx, dz, 1.2);
        spawnSparkBurst(-19.1, 1.8, -5.4, 14, 0xffd266);
        emit('arena:propDestroyed', { id: this.id, zoneId: ZONE_ID, x: this.x, z: this.z });
        checkGalleryVandalSecret();
      },
    },
    {
      id: 'west-hockey-charts',
      x: -18.4,
      z: 4.6,
      radius: 2.1,
      maxHp: 85,
      hp: 85,
      destroyed: false,
      onDamage(dmg, hitPos, dir) {
        const dx = (dir && dir.x) || 1;
        const dz = (dir && dir.z) || 0;
        spawnGlassBurst(hitPos?.x ?? -20.5, 2.8, hitPos?.z ?? 5.4, 8, dx, dz, 0.85);
        spawnSparkBurst(hitPos?.x ?? -20.5, 2.8, hitPos?.z ?? 5.4, 8, 0x4cff1a);
        for (let i = 0; i < chartBodies.length; i++) {
          if (!chartBodies[i].damaged) {
            chartBodies[i].damaged = true;
            chartBodies[i].rz = (i % 2 === 0 ? 1 : -1) * 0.14;
            galleryAtlas.state.chartCracks[i] = true;
            galleryAtlas.redrawChart(i);
          }
        }
        for (let i = 7; i <= 15; i++) {
          if (!goldProps[i].loose) launchProp(goldProps[i], dx, dz, 0.9);
        }
        syncStaticGalleryQuads();
      },
      onDestroy(hitPos, dir) {
        const dx = (dir && dir.x) || 1;
        const dz = (dir && dir.z) || 0;
        launchProp(emeraldProps[0], dx, dz, 1.4);
        for (let i = 0; i < chartBodies.length; i++) {
          const b = chartBodies[i];
          b.damaged = true;
          b.destroyed = true;
          b.detached = true;
          b.vx = 1.6 + Math.random() * 1.8;
          b.vy = 0.8 + Math.random() * 1.2;
          b.vz = (Math.random() - 0.5) * 1.8;
          b.vrz = (i % 2 === 0 ? 1 : -1) * 2.2;
          b.vrx = 1.6;
          galleryAtlas.state.chartCracks[i] = true;
          galleryAtlas.redrawChart(i);
          spawnGlassBurst(b.x, b.y, b.z, 10, dx, dz, 1.15);
        }
        for (let i = 7; i <= 15; i++) launchProp(goldProps[i], dx, dz, 1.0);
        spawnSparkBurst(-20.6, 3.0, 5.4, 16, 0x4cff1a);
        emit('arena:propDestroyed', { id: this.id, zoneId: ZONE_ID, x: this.x, z: this.z });
        checkGalleryVandalSecret();
      },
    },
    {
      id: 'west-badge-bin',
      x: -18.25,
      z: 3.04,
      radius: 0.95,
      maxHp: 45,
      hp: 45,
      destroyed: false,
      onDamage(dmg, hitPos, dir) {
        spawnGlassBurst(-18.25, 1.0, 3.04, 6, (dir?.x) || 1, (dir?.z) || 0, 0.7);
      },
      onDestroy(hitPos, dir) {
        elev.badgeBinBroken = true;
        const dx = (dir && dir.x) || 1;
        const dz = (dir && dir.z) || 0;
        spawnGlassBurst(-18.25, 1.0, 3.04, 14, dx, dz, 1.2);
        for (let i = 0; i < MAX_BADGES; i++) {
          const b = badgeBodies[i];
          if (!b.active) continue;
          b.resting = false;
          b.vx = Math.max(1.8, dx * 4.5) + (Math.random() - 0.2) * 3.8;
          b.vy = 2.6 + Math.random() * 3.6;
          b.vz = dz * 3.5 + (Math.random() - 0.5) * 4.2;
          b.vrx = (Math.random() - 0.5) * 14;
          b.vry = (Math.random() - 0.5) * 14;
          b.vrz = (Math.random() - 0.5) * 14;
        }
        emit('arena:propDestroyed', { id: this.id, zoneId: ZONE_ID, x: this.x, z: this.z });
        checkGalleryVandalSecret();
      },
    },
    {
      id: 'west-napkin-shrine',
      x: -20.8,
      z: -5.4,
      radius: 1.6,
      maxHp: 65,
      hp: 65,
      destroyed: false,
      onDamage(dmg, hitPos, dir) {
        napkinBody.damaged = true;
        napkinBody.rz = -0.11;
        galleryAtlas.redrawNapkin(true, elev.secretEmitted);
        syncStaticGalleryQuads();
        spawnGlassBurst(-21.2, 3.3, -5.4, 8, (dir?.x) || 1, (dir?.z) || 0, 0.9);
      },
      onDestroy(hitPos, dir) {
        napkinBody.destroyed = true;
        napkinBody.rz = -0.26;
        napkinBody.y = napkinBody.baseY - 0.22;
        galleryAtlas.redrawNapkin(true, elev.secretEmitted);
        syncStaticGalleryQuads();
        spawnGlassBurst(-21.2, 3.3, -5.4, 12, (dir?.x) || 1, (dir?.z) || 0, 1.1);
        spawnSparkBurst(-21.2, 3.3, -5.4, 10, 0xffd266);
        emit('arena:propDestroyed', { id: this.id, zoneId: ZONE_ID, x: this.x, z: this.z });
        checkGalleryVandalSecret();
      },
    },
  ];

  function findDestructible(id) {
    if (id === 'award_pedestal_1') return destructibles[0];
    if (id === 'award_pedestal_2') return destructibles[1];
    for (let i = 0; i < destructibles.length; i++) {
      if (destructibles[i].id === id) return destructibles[i];
    }
    return null;
  }

  function applyDestructibleDamage(d, dmg, hitPos, dir) {
    if (!d || d.destroyed) return;
    d.hp = Math.max(0, d.hp - Math.max(1, dmg));
    if (d.hp <= 0) {
      d.destroyed = true;
      d.onDestroy(hitPos, dir);
    } else {
      d.onDamage(dmg, hitPos, dir);
    }
  }

  // --------------------------------------------------------------------------
  // 13. ZERO-GC SCRATCH OBJECTS & PER-FRAME UPDATE
  // --------------------------------------------------------------------------
  const _mat4 = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _euler = new THREE.Euler();
  const _scale = new THREE.Vector3();
  const _color = new THREE.Color();
  const _tmpColor = new THREE.Color();

  function stepRigidBody(b, dt, floorY = 0.08) {
    if (!b.loose) return;
    b.vy -= 14.5 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.rx += b.vrx * dt;
    b.ry += b.vry * dt;
    b.rz += b.vrz * dt;

    if (b.y <= floorY) {
      b.y = floorY;
      b.vy = Math.abs(b.vy) > 1.1 ? -b.vy * 0.34 : 0;
      b.vx *= Math.max(0, 1 - 4.2 * dt);
      b.vz *= Math.max(0, 1 - 4.2 * dt);
      b.vrx *= Math.max(0, 1 - 5.0 * dt);
      b.vry *= Math.max(0, 1 - 4.5 * dt);
      b.vrz *= Math.max(0, 1 - 5.0 * dt);
    }
    const rSq = b.x * b.x + b.z * b.z;
    if (rSq > 22.8 * 22.8) {
      const invR = 22.8 / Math.sqrt(rSq);
      b.x *= invR;
      b.z *= invR;
      b.vx *= -0.4;
      b.vz *= -0.4;
    }
  }

  function update(dtRaw, state = {}) {
    const dt = Math.min(0.05, Math.max(0, dtRaw || 0));
    const elapsed = (state && typeof state.elapsed === 'number')
      ? state.elapsed
      : (elev.lastElapsed + dt);
    elev.lastElapsed = elapsed;

    if (state) {
      if (typeof state.phase === 'number') elev.phase = state.phase;
      if (typeof state.phaseProgress === 'number') elev.phaseProgress = state.phaseProgress;
      else elev.phaseProgress = elev.phase === 2 ? 1 : 0;
      if (typeof state.defeatedCount === 'number' && state.defeatedCount !== elev.defeatedCount) {
        elev.defeatedCount = state.defeatedCount;
        galleryAtlas.redrawLiveChart(elev.defeatedCount, state.totalEmployees || elev.totalEmployees, elev.phase, elev.bossHitFlash);
      }
      if (typeof state.totalEmployees === 'number') elev.totalEmployees = state.totalEmployees;
      if (typeof state.mode === 'string') elev.mode = state.mode;
    }

    const p2 = elev.phaseProgress;

    if (elev.bossHitFlash > 0) {
      elev.bossHitFlash = Math.max(0, elev.bossHitFlash - dt);
      if (elev.bossHitFlash === 0) {
        galleryAtlas.redrawLiveChart(elev.defeatedCount, elev.totalEmployees, elev.phase, 0);
      }
    }

    // 2. Elevator Cab Ascent + Spinning Traction Winch Sheaves + Counterweight
    elev.prevCabY = elev.cabY;
    if (elev.ascending) {
      elev.ascendElapsed += dt;
      const t = Math.min(1, elev.ascendElapsed / elev.ascendDuration);
      const ease = 1 - Math.pow(1 - t, 3);
      elev.cabY = -1.8 * (1 - ease) + Math.sin(t * Math.PI) * 0.06;
      const curFl = Math.round(elev.startFloor + (elev.targetFloor - elev.startFloor) * ease);
      if (!marqueeCtrl.external && elev.phase !== 2 && !elev.kyleRgbMode && !elev.auditorStrobeMode) {
        const flStr = `FL ${curFl}`;
        if (marqueeCtrl.data.floorText !== flStr) {
          marqueeCtrl.data.floorText = flStr;
          marqueeCtrl.data.dirty = true;
        }
      }
      if (t >= 1) {
        elev.ascending = false;
        elev.cabY = 0;
        if (elev.autoOpenOnArrive) {
          elev.autoOpenOnArrive = false;
          openDoors(0.65);
        }
      }
    } else {
      elev.cabY += (elev.cabTargetY - elev.cabY) * Math.min(1, dt * 8);
    }
    cabGroup.position.y = elev.cabY;
    // Spin overhead winch sheaves in physical proportion to cab motion (+ slow idle hum in P2!)
    elev.sheaveAngle += (elev.cabY - elev.prevCabY) * 2.15 + p2 * dt * 2.5;

    // 3. Sliding Glass Doors + Opposing Shaft Counterweight (DC 8)
    if (elev.doorOpen !== elev.doorTarget) {
      const step = elev.doorSpeed * dt;
      if (elev.doorOpen < elev.doorTarget) elev.doorOpen = Math.min(elev.doorTarget, elev.doorOpen + step);
      else elev.doorOpen = Math.max(elev.doorTarget, elev.doorOpen - step);
    }
    const doorEase = elev.doorOpen * elev.doorOpen * (3 - 2 * elev.doorOpen);
    const doorShift = doorEase * 1.54;
    const jitter = elev.flickerTimer > 0 ? Math.sin(elapsed * 20) * 0.012 : 0;

    // Mirror doors cleanly so the two etched half-prisms unite at Z=0 center seam!
    _pos.set(-18.82, 1.98, -0.83 - doorShift + jitter);
    _euler.set(0, 0, 0);
    _quat.setFromEuler(_euler);
    _scale.set(1, 1, -1);
    _mat4.compose(_pos, _quat, _scale);
    doorsInstanced.setMatrixAt(0, _mat4);

    _pos.set(-18.82, 1.98, 0.83 + doorShift - jitter);
    _scale.set(1, 1, 1);
    _mat4.compose(_pos, _quat, _scale);
    doorsInstanced.setMatrixAt(1, _mat4);

    const cwY = 5.4 - elev.cabY * 0.85;
    _pos.set(-23.38, cwY, 0);
    _scale.set(2.2, 0.56, 1.32);
    _mat4.compose(_pos, _quat, _scale);
    doorsInstanced.setMatrixAt(2, _mat4);
    doorsInstanced.instanceMatrix.needsUpdate = true;

    // 4. Backlight & Emissive Architectural Mood
    if (elev.flickerTimer > 0) elev.flickerTimer = Math.max(0, elev.flickerTimer - dt);
    const flickerMul = elev.flickerTimer > 0
      ? 1 - 0.3 * Math.min(1, elev.flickerTimer * 2.5) * (0.5 + 0.5 * Math.sin(elapsed * 8))
      : 1.0;

    if (elev.kyleRgbMode) {
      _color.setHSL((elapsed * 0.55) % 1, 0.95, 0.55);
      matBacklight.emissive.copy(_color);
      matBacklight.emissiveIntensity = elev.backlightIntensity * flickerMul;
    } else if (elev.auditorStrobeMode) {
      const pulse = 0.6 + 0.25 * Math.sin(elapsed * 4.5);
      matBacklight.emissive.setHex(0xff203c);
      matBacklight.emissiveIntensity = (0.9 + pulse * 1.9) * flickerMul;
    } else if (p2 > 0.05) {
      _tmpColor.setHex(0x28ffb8);
      _color.setHex(0x4cff1a).lerp(_tmpColor, p2);
      matBacklight.emissive.copy(_color);
      matBacklight.emissiveIntensity = (elev.backlightIntensity + p2 * (1.1 + 0.25 * Math.sin(elapsed * 3))) * flickerMul;
    } else {
      matBacklight.emissive.copy(elev.backlightColor);
      matBacklight.emissiveIntensity = elev.backlightIntensity * flickerMul;
    }

    const victoryDim = elev.mode === 'victory' ? 0.32 : 1.0;
    matEmeraldTrim.emissive.setHex(p2 > 0.2 ? 0x30ffb0 : 0x4cff1a);
    matEmeraldTrim.emissiveIntensity = (1.15 + p2 * (1.45 + 0.3 * Math.sin(elapsed * 3))) * victoryDim * flickerMul;

    marqueeCtrl.update(dt, {
      elapsed,
      phase: elev.phase,
      defeatedCount: elev.defeatedCount,
      totalEmployees: elev.totalEmployees,
      mode: elev.mode,
    });

    // 5. Detached Charts & Revoked Employee Badges inside Dynamic Gallery Mesh (DC 10)
    for (let i = 0; i < chartBodies.length; i++) {
      const b = chartBodies[i];
      if (!b.detached) continue;
      if (b.y > 0.95 || Math.abs(b.vy) > 0.05 || Math.abs(b.vx) > 0.05) {
        b.vy -= 13.5 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.rz += b.vrz * dt;
        b.rx += b.vrx * dt;
        if (b.y <= 0.85) {
          b.y = 0.85;
          b.vy = -b.vy * 0.22;
          b.vx *= 0.72;
          b.vz *= 0.72;
          b.vrz *= 0.65;
          b.vrx *= 0.65;
          if (Math.abs(b.vy) < 0.15) {
            b.vy = 0; b.vx = 0; b.vz = 0; b.vrz = 0; b.vrx = 0;
          }
        }
        galleryQuads.writeQuad(i, b.x, b.y, b.z, b.w, b.h, b.rx, b.ry, b.rz, b.uv[0], b.uv[1], b.uv[2], b.uv[3]);
      }
    }

    for (let i = 0; i < MAX_BADGES; i++) {
      const b = badgeBodies[i];
      if (!b.active || b.resting) continue;
      const floorLevel = elev.badgeBinBroken ? 0.025 : (0.69 + i * 0.024);
      b.vy -= 11.5 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.rx += b.vrx * dt;
      b.ry += b.vry * dt;
      b.rz += b.vrz * dt;
      if (!elev.badgeBinBroken) {
        b.x = Math.max(-18.50, Math.min(-18.00, b.x));
        b.z = Math.max(2.79, Math.min(3.29, b.z));
      }
      if (b.y <= floorLevel) {
        b.y = floorLevel;
        b.vy = Math.abs(b.vy) > 0.8 ? -b.vy * 0.25 : 0;
        b.vx *= Math.max(0, 1 - 6.0 * dt);
        b.vz *= Math.max(0, 1 - 6.0 * dt);
        b.rx += (-Math.PI * 0.5 - b.rx) * Math.min(1, dt * 10);
        b.vrx *= 0.7; b.vry *= 0.7; b.vrz *= 0.7;
        if (b.vy === 0 && Math.abs(b.vx) < 0.04 && Math.abs(b.vz) < 0.04) b.resting = true;
      }
      galleryQuads.writeQuad(b.slot, b.x, b.y, b.z, 0.16, 0.24, b.rx, b.ry, b.rz, b.uv[0], b.uv[1], b.uv[2], b.uv[3]);
    }

    // 6. Animate Gold Trophies, Gimbal Rings, Stanchions & Spinning Overhead Winch Sheaves (DC 11)
    const levLift = p2 * 0.55;
    const spinBoost = 1 + p2 * 3.2;
    for (let i = 0; i < goldProps.length; i++) {
      const g = goldProps[i];
      if (g.loose) {
        stepRigidBody(g, dt, Math.max(0.05, Math.min(g.sx, g.sy) * 0.5));
      } else {
        if (i === 0) {
          g.y = g.baseY + Math.sin(elapsed * 2.1) * 0.07 + levLift;
          g.ry = g.baseRy + elapsed * 1.15 * spinBoost;
        } else if (i === 1) {
          g.y = g.baseY + Math.sin(elapsed * 2.4 + 0.5) * 0.05 + levLift;
          g.rx = elapsed * 1.4 * spinBoost;
          g.ry = elapsed * 0.9 * spinBoost;
        } else if (i === 2) {
          g.y = g.baseY + Math.sin(elapsed * 2.4 + 0.5) * 0.05 + levLift;
          g.ry = -elapsed * 1.6 * spinBoost;
          g.rz = elapsed * 1.1 * spinBoost;
        } else if (i >= 3 && i <= 6 && p2 > 0.05) {
          g.y = g.baseY + levLift * 0.6 + Math.sin(elapsed * 3.0 + i) * 0.06 * p2;
        } else if (g.groupTag === 'winch-sheave') {
          g.rz = elev.sheaveAngle;
        }
      }
      _pos.set(g.x, g.y, g.z);
      _euler.set(g.rx, g.ry, g.rz);
      _quat.setFromEuler(_euler);
      _scale.set(g.sx, g.sy, g.sz);
      _mat4.compose(_pos, _quat, _scale);
      goldInstanced.setMatrixAt(i, _mat4);
    }
    goldInstanced.instanceMatrix.needsUpdate = true;

    // 7. Animate Emerald Crystals, 3D Protruding Bar & Phase 2 Lockdown Lasers (DC 12)
    const lockActive = p2 > 0.15 && elev.doorOpen < 0.25;
    matEmeraldCrystal.emissive.setHex(p2 > 0.25 ? 0x30ffb0 : 0x3cff22);
    matEmeraldCrystal.emissiveIntensity = 1.25 + p2 * (1.2 + 0.3 * Math.sin(elapsed * 3)) + elev.defeatedCount * 0.06;

    for (let i = 0; i < emeraldProps.length; i++) {
      const e = emeraldProps[i];
      if (e.tag === 'p2-laser') {
        if (lockActive) {
          const beamPulse = (0.8 + 0.15 * Math.sin(elapsed * 4 + i)) * p2;
          _pos.set(e.baseX, e.baseY, e.baseZ);
          _euler.set(e.rx, e.ry, e.rz);
          _quat.setFromEuler(_euler);
          _scale.set(e.sx * beamPulse, e.sy, e.sz * beamPulse);
        } else {
          _pos.set(-20.0, 1.0, 0);
          _quat.identity();
          _scale.set(0, 0, 0);
        }
        _mat4.compose(_pos, _quat, _scale);
        emeraldInstanced.setMatrixAt(i, _mat4);
        continue;
      }

      if (e.loose) {
        stepRigidBody(e, dt, 0.14);
      } else if (e.tag === 'trophy-prism') {
        e.y = e.baseY + Math.sin(elapsed * 2.4 + 0.5) * 0.05 + levLift;
        e.ry = elapsed * 1.9 * spinBoost;
        e.rx = 0.78 + Math.sin(elapsed * 1.4) * 0.25;
      } else if (e.tag === 'trophy-obelisk') {
        e.y = e.baseY + levLift * 0.5 + Math.sin(elapsed * 1.8) * 0.04;
        e.ry = e.baseRy + elapsed * 0.35 * spinBoost;
      } else if (e.tag === 'trophy-flatorg') {
        e.y = e.baseY + levLift * 0.35;
      } else if (e.tag === 'protruding-bar') {
        const breathe = 1 + Math.sin(elapsed * 3.0) * 0.022 + elev.defeatedCount * 0.025;
        e.sy = 1.88 * breathe;
        // Bottom starts neatly inside top third of Chart #1 and thrusts skyward through shattered rail!
        e.y = c0.y + c0.h * 0.25 + e.sy * 0.5;
      }
      _pos.set(e.x, e.y, e.z);
      _euler.set(e.rx, e.ry, e.rz);
      _quat.setFromEuler(_euler);
      _scale.set(e.sx, e.sy, e.sz);
      _mat4.compose(_pos, _quat, _scale);
      emeraldInstanced.setMatrixAt(i, _mat4);
    }
    emeraldInstanced.instanceMatrix.needsUpdate = true;

    // 8. Glass Vitrines (5) + Pooled Shattering Glass Shards (64) (DC 13)
    for (let i = 0; i < VITRINE_COUNT; i++) {
      const v = vitrines[i];
      if (v.intact) {
        _pos.set(v.x, v.y, v.z);
        _euler.set(0, v.ry, 0);
        _quat.setFromEuler(_euler);
        _scale.set(v.sx, v.sy, v.sz);
      } else {
        _pos.set(-20.0, 1.0, 0);
        _quat.identity();
        _scale.set(0, 0, 0);
      }
      _mat4.compose(_pos, _quat, _scale);
      vitrineShardInstanced.setMatrixAt(i, _mat4);
    }
    for (let i = 0; i < SHARD_COUNT; i++) {
      const s = shards[i];
      if (!s.active) {
        _pos.set(-20.0, 1.0, 0);
        _quat.identity();
        _scale.set(0, 0, 0);
      } else {
        s.life -= dt;
        if (s.life <= 0) {
          s.active = false;
          _pos.set(-20.0, 1.0, 0);
          _quat.identity();
          _scale.set(0, 0, 0);
        } else {
          s.vy -= 15.0 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.z += s.vz * dt;
          s.rx += s.vrx * dt;
          s.ry += s.vry * dt;
          s.rz += s.vrz * dt;
          if (s.y <= 0.02) {
            s.y = 0.02;
            s.vy = Math.abs(s.vy) > 1.0 ? -s.vy * 0.28 : 0;
            s.vx *= Math.max(0, 1 - 5.5 * dt);
            s.vz *= Math.max(0, 1 - 5.5 * dt);
            s.vrx *= 0.82; s.vry *= 0.82; s.vrz *= 0.82;
          }
          const fade = Math.min(1, s.life * 0.8);
          _pos.set(s.x, s.y, s.z);
          _euler.set(s.rx, s.ry, s.rz);
          _quat.setFromEuler(_euler);
          _scale.set(s.sx * fade, s.sy * fade, s.sz);
        }
      }
      _mat4.compose(_pos, _quat, _scale);
      vitrineShardInstanced.setMatrixAt(VITRINE_COUNT + i, _mat4);
    }
    vitrineShardInstanced.instanceMatrix.needsUpdate = true;

    // 9. Volumetric Spot Cones, Doorway God-Ray, Mist & Sparks / P2 Embers (DC 14)
    if (p2 > 0.25) {
      elev.emberSpawnAcc += dt * (8 + p2 * 10);
      while (elev.emberSpawnAcc >= 1) {
        elev.emberSpawnAcc -= 1;
        spawnParticle(
          'ember',
          -18.8 - Math.random() * 2.8,
          0.25 + Math.random() * 1.4,
          (Math.random() - 0.5) * 12.0,
          (Math.random() - 0.3) * 0.6,
          1.4 + Math.random() * 2.2,
          (Math.random() - 0.5) * 0.6,
          0.18 + Math.random() * 0.24,
          1.5 + Math.random() * 1.4,
          0x38ffaa,
        );
      }
    }

    for (let i = 0; i < 5; i++) {
      const p = pedestalSpecs[i];
      const spotOn = elev.mode !== 'victory' && (i * 2 < (elev.totalEmployees - elev.defeatedCount) || p2 > 0.2);
      if (spotOn) {
        _pos.set(p.x, 3.08, p.z);
        _euler.set(0, p.quadRy, 0);
        _quat.setFromEuler(_euler);
        _scale.set(1.48, 5.0, 1);
        _color.setHex(p2 > 0.25 ? 0x22c880 : 0xd8a862).multiplyScalar(0.32 + p2 * 0.25);
      } else {
        _pos.set(-20.0, 1.0, 0);
        _quat.identity();
        _scale.set(0, 0, 0);
        _color.setHex(0x000000);
      }
      _mat4.compose(_pos, _quat, _scale);
      fxInstanced.setMatrixAt(i, _mat4);
      fxInstanced.setColorAt(i, _color);
    }

    for (let i = 0; i < 3; i++) {
      const c = chartBodies[i];
      const on = !c.destroyed && elev.mode !== 'victory';
      if (on) {
        _pos.set(c.baseX, c.baseY, c.baseZ);
        _euler.set(0, c.baseRy, 0);
        _quat.setFromEuler(_euler);
        _scale.set(c.w * 1.24, c.h * 1.28, 1);
        _color.setHex(p2 > 0.25 ? 0x22ff9a : 0x3cff1a).multiplyScalar(0.28 + p2 * 0.2);
      } else {
        _pos.set(-20.0, 1.0, 0);
        _quat.identity();
        _scale.set(0, 0, 0);
        _color.setHex(0x000000);
      }
      _mat4.compose(_pos, _quat, _scale);
      fxInstanced.setMatrixAt(5 + i, _mat4);
      fxInstanced.setColorAt(5 + i, _color);
    }

    const doorRayStrength = Math.max(0.22, doorEase * 1.15) * flickerMul;
    _pos.set(-18.25 + doorEase * 0.65, 2.05, 0);
    _euler.set(0, Math.PI / 2, 0);
    _quat.setFromEuler(_euler);
    _scale.set(3.8 + doorEase * 1.3, 4.3, 1);
    _mat4.compose(_pos, _quat, _scale);
    fxInstanced.setMatrixAt(8, _mat4);
    _color.copy(matBacklight.emissive).multiplyScalar(0.42 * doorRayStrength);
    fxInstanced.setColorAt(8, _color);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const pt = particles[i];
      const idx = VOL_COUNT + i;
      if (!pt.active) {
        _pos.set(-20.0, 1.0, 0);
        _quat.identity();
        _scale.set(0, 0, 0);
        _color.setHex(0x000000);
      } else {
        pt.life -= dt;
        if (pt.life <= 0) {
          pt.active = false;
          _pos.set(-20.0, 1.0, 0);
          _quat.identity();
          _scale.set(0, 0, 0);
          _color.setHex(0x000000);
        } else {
          if (pt.kind === 'spark') pt.vy -= 12.0 * dt;
          else if (pt.kind === 'mist') {
            pt.vx *= Math.max(0, 1 - 1.4 * dt);
            pt.vz *= Math.max(0, 1 - 1.2 * dt);
            pt.size += dt * 0.85;
          }
          pt.x += pt.vx * dt;
          pt.y = Math.max(0.08, pt.y + pt.vy * dt);
          pt.z += pt.vz * dt;

          const normLife = pt.life / pt.maxLife;
          const alpha = pt.kind === 'mist'
            ? Math.sin(normLife * Math.PI) * 0.45
            : normLife * 0.92;
          _pos.set(pt.x, pt.y, pt.z);
          _euler.set(0, Math.PI / 2, elapsed * (pt.kind === 'spark' ? 4 : 0.4));
          _quat.setFromEuler(_euler);
          const sc = pt.kind === 'spark' ? pt.size : pt.size * (0.65 + (1 - normLife) * 0.65);
          _scale.set(sc, sc, 1);
          _color.copy(pt.color).multiplyScalar(alpha);
        }
      }
      _mat4.compose(_pos, _quat, _scale);
      fxInstanced.setMatrixAt(idx, _mat4);
      fxInstanced.setColorAt(idx, _color);
    }

    fxInstanced.instanceMatrix.needsUpdate = true;
    if (fxInstanced.instanceColor) fxInstanced.instanceColor.needsUpdate = true;
  }

  update(0.016, { elapsed: 0, phase: 1, phaseProgress: 0, defeatedCount: 0, totalEmployees: 10 });

  // --------------------------------------------------------------------------
  // 14. LIFECYCLE CALLBACKS & PUBLIC API HOOKS
  // --------------------------------------------------------------------------
  function onPhaseChange(phase, progress = phase === 2 ? 1 : 0) {
    elev.phase = phase === 2 ? 2 : 1;
    elev.phaseProgress = Math.max(0, Math.min(1, progress));
    if (elev.phase === 2 && elev.doorOpen > 0.1) closeDoors(0.45);
    // The change into the second form calls this twice for every picture. Both paintings are large and go to the graphics
    // chip whole (a PC managed 12 pictures a second), so they're only painted again when something on them is different:
    // the doors in sixteen steps, the chart when the form changes.
    const doorStep = Math.round(elev.phaseProgress * 16);
    if (doorStep !== elev.doorStepPainted || elev.doorCracked !== elev.doorCrackPainted) {
      elev.doorStepPainted = doorStep;
      elev.doorCrackPainted = elev.doorCracked;
      doorTexCtrl.draw(elev.doorCracked, elev.phaseProgress);
    }
    if (galleryAtlas.state.phase !== elev.phase) {
      galleryAtlas.redrawLiveChart(elev.defeatedCount, elev.totalEmployees, elev.phase, elev.bossHitFlash);
    }
  }

  function onEmployeeArrive(empInfo) {
    // Coordinate cleanly if arena-manager already called openElevator() in the exact same tick!
    if (elev.lastElapsed - elev.lastOpenTimestamp < 0.05 && elev.doorTarget === 1) {
      configureEmployeeTheme(empInfo);
      return;
    }
    summonElevator(empInfo);
  }

  function onEmployeeDefeated(empInfoOrCount, defeatedCountOrTotal) {
    let empInfo = null;
    if (typeof empInfoOrCount === 'number') {
      elev.defeatedCount = empInfoOrCount;
      if (typeof defeatedCountOrTotal === 'number') elev.totalEmployees = defeatedCountOrTotal;
      empInfo = { name: `EMPLOYEE #${empInfoOrCount}` };
    } else {
      empInfo = empInfoOrCount;
      elev.defeatedCount = typeof defeatedCountOrTotal === 'number'
        ? defeatedCountOrTotal
        : (elev.defeatedCount + 1);
    }
    dropEmployeeBadge(empInfo);
    galleryAtlas.redrawLiveChart(elev.defeatedCount, elev.totalEmployees, elev.phase, 0);
  }

  function onImpact(evt) {
    if (!evt) return;
    const x = Number(evt.x) || 0;
    const z = Number(evt.z) || 0;
    const radius = Math.max(0.5, Number(evt.radius) || 2.0);
    const power = Math.max(0.3, Number(evt.power) || 1.0);
    const dmg = Number(evt.damage) || (power * 38);
    const dir = { x: Number(evt.dirX) || 1, z: Number(evt.dirZ) || 0 };

    if (x > -13.5) return;

    const elevDist = Math.hypot(x - (-18.6), z);
    if (elevDist <= radius + 2.2) {
      spawnSparkBurst(-18.65, 2.0, Math.max(-1.6, Math.min(1.6, z)), 10, 0x7affb0);
      if (!elev.doorCracked && power >= 0.8) {
        elev.doorCracked = true;
        elev.doorStepPainted = -1;
        doorTexCtrl.draw(true, elev.phaseProgress);
        spawnGlassBurst(-18.65, 2.1, z * 0.4, 10, 1, 0, 0.9);
      }
      marqueeCtrl.triggerGlitch(
        elev.phase === 2 ? 'OVERCLOCK CONTAINMENT STRAIN' : 'ERROR: FLAT ORG OVERFLOW',
        1.5,
      );
      triggerDoorFlicker(0.75);
    }

    for (let i = 0; i < destructibles.length; i++) {
      const d = destructibles[i];
      if (d.destroyed) continue;
      const dist = Math.hypot(d.x - x, d.z - z);
      if (dist <= radius + d.radius) {
        applyDestructibleDamage(d, dmg, { x, y: evt.y || 1.2, z }, dir);
      }
    }
  }

  function onBossHit(dmg) {
    if (dmg > 0) {
      elev.bossHitFlash = 1.4;
      galleryAtlas.redrawLiveChart(elev.defeatedCount, elev.totalEmployees, elev.phase, elev.bossHitFlash);
    }
  }

  function onRunChange(runNumber) {
    elev.runNumber = Math.max(1, Number(runNumber) || 1);
    galleryAtlas.state.runNumber = elev.runNumber;
  }

  function reset(opts = {}) {
    if (typeof opts.runNumber === 'number') elev.runNumber = opts.runNumber;
    const keepScars = Boolean(opts.keepScars);

    elev.phase = 1;
    elev.phaseProgress = 0;
    elev.cabY = 0;
    elev.prevCabY = 0;
    elev.cabTargetY = 0;
    elev.ascending = false;
    elev.doorOpen = 0;
    elev.doorTarget = 0;
    elev.flickerTimer = 0;
    elev.kyleRgbMode = false;
    elev.auditorStrobeMode = false;
    elev.bossHitFlash = 0;
    elev.mode = 'combat';
    setBacklight(1.3, 0x4cff1a);

    if (!keepScars) {
      elev.defeatedCount = 0;
      elev.doorCracked = false;
      elev.secretEmitted = false;
      elev.badgeBinBroken = false;
      elev.badgeCount = 0;
      elev.doorStepPainted = -1;
      doorTexCtrl.draw(false, 0);

      for (let i = 0; i < destructibles.length; i++) {
        destructibles[i].hp = destructibles[i].maxHp;
        destructibles[i].destroyed = false;
      }
      for (let i = 0; i < VITRINE_COUNT; i++) vitrines[i].intact = true;
      for (let i = 0; i < SHARD_COUNT; i++) shards[i].active = false;
      for (let i = 0; i < PARTICLE_COUNT; i++) particles[i].active = false;
      for (let i = 0; i < MAX_BADGES; i++) {
        badgeBodies[i].active = false;
        badgeBodies[i].resting = true;
        galleryQuads.hideQuad(badgeBodies[i].slot);
      }
      for (let i = 0; i < goldProps.length; i++) {
        const g = goldProps[i];
        g.loose = false;
        g.x = g.baseX; g.y = g.baseY; g.z = g.baseZ;
        g.rx = g.baseRx; g.ry = g.baseRy; g.rz = g.baseRz;
        g.vx = g.vy = g.vz = g.vrx = g.vry = g.vrz = 0;
      }
      for (let i = 0; i < emeraldProps.length; i++) {
        const e = emeraldProps[i];
        e.loose = false;
        e.x = e.baseX; e.y = e.baseY; e.z = e.baseZ;
        e.rx = e.baseRx; e.ry = e.baseRy; e.rz = e.baseRz;
        e.vx = e.vy = e.vz = e.vrx = e.vry = e.vrz = 0;
      }
      for (let i = 0; i < chartBodies.length; i++) {
        const b = chartBodies[i];
        b.x = b.baseX; b.y = b.baseY; b.z = b.baseZ;
        b.rx = 0; b.ry = b.baseRy; b.rz = 0;
        b.vx = b.vy = b.vz = b.vrz = b.vrx = 0;
        b.damaged = false; b.destroyed = false; b.detached = false;
        galleryAtlas.state.chartCracks[i] = false;
        galleryAtlas.redrawChart(i);
      }
      napkinBody.x = napkinBody.baseX;
      napkinBody.y = napkinBody.baseY;
      napkinBody.z = napkinBody.baseZ;
      napkinBody.rz = 0;
      napkinBody.damaged = false;
      napkinBody.destroyed = false;
      galleryAtlas.redrawNapkin(false, false);
      syncStaticGalleryQuads();
    }

    galleryAtlas.redrawLiveChart(elev.defeatedCount, elev.totalEmployees, 1, 0);
    marqueeCtrl.setCustom('THE PRISM PENTHOUSE', {
      subtext: 'EXECUTIVE EXPRESS  •  ALL-HANDS IN PROGRESS',
      floor: 'FL 88',
      arrow: '▲',
      color: '#4CFF1A',
    });
    update(0.016, { elapsed: 0, phase: 1, phaseProgress: 0, defeatedCount: elev.defeatedCount, totalEmployees: elev.totalEmployees });
  }

  function dispose() {
    for (let i = 0; i < ownedGeos.length; i++) ownedGeos[i].dispose();
    for (let i = 0; i < ownedMats.length; i++) ownedMats[i].dispose();
    for (let i = 0; i < ownedTextures.length; i++) ownedTextures[i].dispose();
    marqueeCtrl.dispose();
    galleryAtlas.dispose();
  }

  const anchors = {
    elevatorInside: { pos: [-20.8, 0.05, 0], yaw: Math.PI * 0.5, lookAt: [0, 1.5, 0] },
    elevatorDoor: { pos: [-17.5, 0, 0], yaw: Math.PI * 0.5, lookAt: [0, 1.5, 0] },
    elevatorSpawn: { pos: [-17.5, 0, 0], yaw: Math.PI * 0.5, lookAt: [0, 1.5, 0] },
    elevatorExit: { pos: [-14.2, 0, 0], yaw: Math.PI * 0.5, lookAt: [0, 1.4, -6.0] },
    elevatorCamera: { pos: [-11.5, 2.35, 3.6], lookAt: [-19.4, 2.2, 0], fov: 42 },
    elevatorWideCamera: { pos: [-9.2, 3.2, -5.2], lookAt: [-20.0, 2.5, 0], fov: 46 },
    awardsWallCamera: { pos: [-13.6, 2.35, -4.8], lookAt: [-20.6, 2.25, -5.4], fov: 45 },
    chartsGalleryCamera: { pos: [-13.6, 2.45, 5.1], lookAt: [-20.6, 2.85, 5.6], fov: 45 },
  };

  const hooks = {
    summonElevator,
    openElevator,
    openDoors,
    closeElevator: closeDoors,
    closeDoors,
    setMarquee: (text, opts) => {
      elev.lastCustomMarqueeAt = elev.lastElapsed;
      marqueeCtrl.setCustom(text, opts);
    },
    getSpawnPoint: () => ({ x: -17.5, y: 0, z: 0, pos: [-17.5, 0, 0], facingYaw: Math.PI * 0.5 }),
    getCabInteriorPoint: () => ({ x: -20.8, y: 0.05, z: 0, pos: [-20.8, 0.05, 0], facingYaw: Math.PI * 0.5 }),
    getCameraAnchor: () => ({
      pos: [-11.5, 2.35, 3.6],
      target: [-19.4, 2.2, 0],
      lookAt: [-19.4, 2.2, 0],
      fov: 42,
    }),
    setBacklight,
    pulseMist,
    triggerDoorFlicker,
    dropEmployeeBadge,
    getElevatorState: () => ({
      cabY: elev.cabY,
      doorOpen: elev.doorOpen,
      phase: elev.phase,
      defeatedCount: elev.defeatedCount,
      badgeCount: elev.badgeCount,
      secretTriggered: elev.secretEmitted,
    }),
    getDrawCallEstimate: () => 14,
  };

  return {
    id: ZONE_ID,
    name: ZONE_NAME,
    group,
    destructibles,
    anchors,
    hooks,
    ...hooks,
    update,
    onPhaseChange,
    onPhase2: (active) => onPhaseChange(active ? 2 : 1, active ? 1 : 0),
    onEmployeeArrive,
    onEmployeeDefeated,
    onImpact,
    onPropDamaged: (ev) => {
      const d = findDestructible(ev?.id || ev?.propId);
      if (d) applyDestructibleDamage(d, ev.damage || 25, ev.pos || ev, ev.dir);
    },
    onPropDestroyed: (ev) => {
      const d = findDestructible(ev?.id || ev?.propId);
      if (d && !d.destroyed) applyDestructibleDamage(d, d.maxHp + 10, ev.pos || ev, ev.dir);
    },
    onBossHit,
    onRunChange,
    reset,
    dispose,
  };
}

export default {
  id: ZONE_ID,
  name: ZONE_NAME,
  props: ZONE_PROPS,
  createZone,
  buildVisuals(ctx) {
    return createZone(ctx);
  },
};
