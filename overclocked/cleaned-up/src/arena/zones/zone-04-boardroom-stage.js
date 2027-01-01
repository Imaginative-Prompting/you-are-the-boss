/**
 * src/arena/zones/zone-04-boardroom-stage.js
 * THE PRISM PENTHOUSE — ZONE 04 (SOUTH): THE BOARDROOM STAGE
 * Owner: Session 70 (@arena)
 *
 * Spatial Bounds (locked to notes/arena-spec.md & src/arena/arena-layout.js):
 *   South (+Z): Z = +17.2 .. +23.4, X = -9.5 .. +9.5, Y = 0 .. 4.8 (clean sightlines!)
 *   Clean combat circle R < 16.8m completely unobstructed.
 *
 * Features:
 *   1. 30ft (9.2m) Cantilevered Obsidian & Emerald PCB-Inlay Conference Table on an
 *      asymmetric brushed-titanium monolith pedestal with warm walnut acoustic belly,
 *      10 individual seat LED status bars that dim as each employee is defeated,
 *      multi-stage combat fracture, and a Phase 2 hydraulic split revealing a roaring
 *      copper-busbar liquid-cooling heatsink trench.
 *   2. 10 Two-Part Executive Physics Chairs (separate chrome 5-star caster bases +
 *      independently spinning leather shells) that physically roll, swivel violently,
 *      collide with each other/table/walls, spark off chrome casters, and telekinetically
 *      levitate & scatter during the Phase 2 Overclock transformation.
 *   3. Layoff Teleprompter Rig & Twin Live-Tracking PTZ WorkLink Broadcast Cameras:
 *      angled triple-wing beamsplitter glass scrolling the layoff speech / live combat
 *      spin prompts / Phase 2 overload / takeover copy + backlit studio cue marquee
 *      (ON AIR / [APPLAUSE] / [BUY MORE] / [OFF THE RECORD]) + twin motorized PTZ
 *      cameras that physically track the Boss and current Employee in real time.
 *   4. Huge Frameless Smoked-Glass "Ultra-Flat Org Chart" Whiteboard (1 giant JETT box
 *      wired to 60 tiny DIRECT REPORTS with red-marker T5T scrawl & live red X's per KO)
 *      + KeyPulse All-Hands Press Backdrop with Run 1-10 secret sticky-note escalation.
 *   5. Pooled rigid-body tabletop props (laptops, gooseneck mics, water carafes) +
 *      shattered obsidian/glass debris + caster sparks + Phase 2 rising cooling embers.
 *
 * Performance Budget:
 *   <= 13 draw calls, < 13,000 triangles, 0 extra real Three.js lights, 0 per-frame GC.
 *   100% Native ESM (.js), zero remote URLs, zero trademarks.
 */

// ---------------------------------------------------------------------------
// GEOMETRY MERGING & TEXTURE HELPERS (Zero external addon dependencies)
// ---------------------------------------------------------------------------

/**
 * Merges an array of { geo, matrix?, uvRect?: [u0, v0, u1, v1] } into one indexed-free
 * BufferGeometry with consistent position, normal, and uv attributes.
 * Disposes temporary cloned/non-indexed intermediates automatically.
 */
function mergePartGeometries(THREE, parts) {
  const expanded = [];
  let totalVerts = 0;

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part || !part.geo) continue;
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone();
    if (part.matrix) {
      g.applyMatrix4(part.matrix);
    }
    if (!g.attributes.normal) {
      g.computeVertexNormals();
    }
    const pos = g.attributes.position;
    if (!pos) {
      g.dispose();
      continue;
    }
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
    }
    if (part.uvRect) {
      const [u0, v0, u1, v1] = part.uvRect;
      const du = u1 - u0;
      const dv = v1 - v0;
      const uv = g.attributes.uv;
      for (let v = 0; v < uv.count; v++) {
        uv.setXY(v, u0 + uv.getX(v) * du, v0 + uv.getY(v) * dv);
      }
    }
    expanded.push(g);
    totalVerts += pos.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let offset = 0;
  for (let i = 0; i < expanded.length; i++) {
    const g = expanded[i];
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const u = g.attributes.uv.array;
    const count = g.attributes.position.count;
    positions.set(p, offset * 3);
    normals.set(n, offset * 3);
    uvs.set(u, offset * 2);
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

function makeMatrix(THREE, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
  return m;
}

function pickMaterial(materials, keys, fallbackFactory) {
  if (materials) {
    for (let i = 0; i < keys.length; i++) {
      const mat = materials[keys[i]];
      if (mat && mat.isMaterial) return mat;
    }
  }
  return fallbackFactory();
}

function createCanvas2D(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

function drawVerdantPrismEmblem(ctx2d, cx, cy, r, accent = '#4cff1a') {
  ctx2d.save();
  ctx2d.translate(cx, cy);
  // Outer hexagonal wafer outline
  ctx2d.strokeStyle = 'rgba(230, 184, 76, 0.55)';
  ctx2d.lineWidth = Math.max(1.5, r * 0.045);
  ctx2d.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx2d.moveTo(px, py);
    else ctx2d.lineTo(px, py);
  }
  ctx2d.closePath();
  ctx2d.stroke();

  // Sharp equilateral Verdant Prism core (fundamental 3D primitive)
  ctx2d.strokeStyle = accent;
  ctx2d.lineWidth = Math.max(2, r * 0.08);
  ctx2d.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
    const px = Math.cos(a) * r * 0.72;
    const py = Math.sin(a) * r * 0.72;
    if (i === 0) ctx2d.moveTo(px, py);
    else ctx2d.lineTo(px, py);
  }
  ctx2d.closePath();
  ctx2d.stroke();

  // Inner inverted facet triangle
  ctx2d.fillStyle = 'rgba(76, 255, 26, 0.22)';
  ctx2d.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 2;
    const px = Math.cos(a) * r * 0.36;
    const py = Math.sin(a) * r * 0.36;
    if (i === 0) ctx2d.moveTo(px, py);
    else ctx2d.lineTo(px, py);
  }
  ctx2d.closePath();
  ctx2d.fill();
  ctx2d.restore();
}

// ---------------------------------------------------------------------------
// PROCEDURAL PBR TABLETOP TEXTURE (Obsidian Marble + Emerald Silicon PCB)
// ---------------------------------------------------------------------------

function createTabletopTextures(THREE) {
  const w = 1024;
  const h = 512;
  const diffCanvas = createCanvas2D(w, h);
  const emCanvas = createCanvas2D(w, h);
  const roughCanvas = createCanvas2D(w, h);

  if (!diffCanvas || !emCanvas || !roughCanvas) {
    return { diffuseMap: null, emissiveMap: null, roughnessMap: null, ownedTextures: [] };
  }

  const dc = diffCanvas.getContext('2d');
  const ec = emCanvas.getContext('2d');
  const rc = roughCanvas.getContext('2d');

  // 1. Deep polished obsidian marble base
  const bgGrad = dc.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#0a0d12');
  bgGrad.addColorStop(0.5, '#11161d');
  bgGrad.addColorStop(1, '#090c10');
  dc.fillStyle = bgGrad;
  dc.fillRect(0, 0, w, h);

  rc.fillStyle = '#2d2d2d'; // ~0.18 low roughness (glossy stone)
  rc.fillRect(0, 0, w, h);

  ec.fillStyle = '#000000';
  ec.fillRect(0, 0, w, h);

  // Subtle deterministic marble mineral veins
  let seed = 42070;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let v = 0; v < 46; v++) {
    const startX = rand() * w;
    const startY = rand() * h;
    const isGoldVein = v % 9 === 0;
    dc.strokeStyle = isGoldVein ? 'rgba(205, 168, 86, 0.14)' : 'rgba(130, 155, 178, 0.10)';
    dc.lineWidth = 0.7 + rand() * 2.2;
    rc.strokeStyle = 'rgba(95, 95, 95, 0.35)';
    rc.lineWidth = dc.lineWidth * 1.4;

    dc.beginPath();
    rc.beginPath();
    let x = startX;
    let y = startY;
    dc.moveTo(x, y);
    rc.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      x += (rand() - 0.35) * 95;
      y += (rand() - 0.5) * 44;
      dc.lineTo(x, y);
      rc.lineTo(x, y);
    }
    dc.stroke();
    rc.stroke();
  }

  // Brushed titanium bevel border framing the leaf
  dc.strokeStyle = '#3c4552';
  dc.lineWidth = 14;
  dc.strokeRect(7, 7, w - 14, h - 14);
  rc.strokeStyle = '#555555';
  rc.lineWidth = 14;
  rc.strokeRect(7, 7, w - 14, h - 14);

  // Geometric triangular silicon-wafer inlay runner near seam edge (top edge of leaf = center seam!)
  dc.strokeStyle = 'rgba(54, 210, 96, 0.35)';
  dc.lineWidth = 2;
  ec.strokeStyle = '#38ff5a';
  ec.lineWidth = 2.5;

  // Main parallel busbar traces along the seam
  for (let lane = 0; lane < 4; lane++) {
    const y = 34 + lane * 14;
    dc.beginPath();
    dc.moveTo(36, y);
    dc.lineTo(w - 36, y);
    dc.stroke();

    ec.globalAlpha = lane === 0 ? 0.95 : 0.42;
    ec.beginPath();
    ec.moveTo(36, y);
    ec.lineTo(w - 36, y);
    ec.stroke();
  }

  // Diagonal 60-degree prism PCB traces fanning out to the 5 seat touch-consoles on this leaf
  ec.globalAlpha = 0.78;
  const seatXs = [130, 315, 512, 709, 894];
  for (let i = 0; i < seatXs.length; i++) {
    const sx = seatXs[i];
    // Trace branches
    for (let b = -1; b <= 1; b++) {
      const ox = sx + b * 24;
      dc.beginPath();
      dc.moveTo(ox, 48);
      dc.lineTo(ox + b * 18, 175);
      dc.lineTo(ox + b * 18, 370);
      dc.stroke();

      ec.beginPath();
      ec.moveTo(ox, 48);
      ec.lineTo(ox + b * 18, 175);
      ec.lineTo(ox + b * 18, 370);
      ec.stroke();
    }

    // Sleek recessed seat console pad
    dc.fillStyle = '#090d11';
    dc.fillRect(sx - 56, 368, 112, 84);
    dc.strokeStyle = 'rgba(220, 186, 94, 0.5)';
    dc.lineWidth = 2;
    dc.strokeRect(sx - 56, 368, 112, 84);

    rc.fillStyle = '#141414'; // glass touch-pad mirror finish
    rc.fillRect(sx - 56, 368, 112, 84);

    // Micro emerald console reticle
    ec.strokeStyle = '#38ff5a';
    ec.globalAlpha = 0.55;
    ec.strokeRect(sx - 46, 378, 92, 64);

    // Subtle etched seat number
    dc.fillStyle = 'rgba(170, 215, 185, 0.55)';
    dc.font = '600 18px monospace';
    dc.textAlign = 'center';
    dc.fillText(`NODE 0${i + 1}`, sx, 416);
  }

  // Subtle etched triangular tessellation watermark across center
  dc.strokeStyle = 'rgba(76, 255, 26, 0.08)';
  dc.lineWidth = 1.5;
  const step = 64;
  for (let gx = 48; gx < w - 48; gx += step) {
    dc.beginPath();
    dc.moveTo(gx, 96);
    dc.lineTo(gx + step * 0.5, 196);
    dc.lineTo(gx + step, 96);
    dc.stroke();
  }

  const diffuseMap = new THREE.CanvasTexture(diffCanvas);
  diffuseMap.colorSpace = THREE.SRGBColorSpace;
  diffuseMap.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);

  return {
    diffuseMap,
    emissiveMap,
    roughnessMap,
    ownedTextures: [diffuseMap, emissiveMap, roughnessMap],
  };
}

// ---------------------------------------------------------------------------
// LIVE TELEPROMPTER & STUDIO CUE SIGN DYNAMIC CANVAS (1024x512)
// Top 78% (v: 0.22..1.0): Beamsplitter Teleprompter + Confidence Wings
// Bottom 22% (v: 0.0..0.22): Illuminated ON AIR / [APPLAUSE] Studio Cue Sign
// ---------------------------------------------------------------------------

const LAYOFF_SCRIPT_LINES = [
  'VERDANT SILICON — Q4 MANDATORY ALL-HANDS',
  '----------------------------------------',
  'GOOD MORNING, VERDANT SILICON.',
  'FIRST OF ALL — DO YOU LIKE THE JACKET?',
  'TO REACH A $10T VALUATION,',
  'EFFECTIVE IMMEDIATELY,',
  'I AM LAYING OFF THE ENTIRE COMPANY.',
  '[PAUSE 1.2s — WARM EXECUTIVE NOD]',
  'THE MORE HEADCOUNT WE TRIM,',
  'THE MORE VALUE WE CREATE.',
  'I HAVE SIXTY DIRECT REPORTS',
  'AND ZERO ONE-ON-ONES.',
  'PLEASE TURN IN YOUR BADGES AT THE ELEVATOR.',
  'OH — LOOKS LIKE SOMEONE BROUGHT THEIRS UP.',
];

const COMBAT_TELEPROMPTER_PROMPTS = [
  { tag: 'KEYNOTE POISE', l1: 'DO NOT BREAK EYE CONTACT', l2: 'WITH THE MAIN CAMERA.' },
  { tag: 'FINANCIAL SPIN', l1: 'THE MORE YOU CUT,', l2: 'THE MORE YOU SAVE.' },
  { tag: 'SLIDE 04 NOTE', l1: 'CONFIRM ZERO NUMBERS ON', l2: 'THE HOCKEY-STICK Y-AXIS.' },
  { tag: 'ORG PROTOCOL', l1: 'REMIND STAFF: NO 1-ON-1s.', l2: 'SEND T5T AT SPEED OF LIGHT.' },
  { tag: 'PHYSICAL AI', l1: 'CASTER MOMENTUM = PROGRESS.', l2: 'KEEP SPINNING ON BRAND.' },
];

function createTeleprompterRenderer(THREE, inworldGraphics) {
  const W = 1024;
  const H = 512;
  const canvas = createCanvas2D(W, H);
  if (!canvas) {
    return { texture: null, redraw() {}, externalDisplay: null, dispose() {} };
  }
  const ctx2d = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  // Optional seamless hook into @81's src/ui/inworld-graphics.js
  let externalDisplay = null;
  try {
    if (inworldGraphics && typeof inworldGraphics.createTeleprompterDisplay === 'function') {
      externalDisplay = inworldGraphics.createTeleprompterDisplay();
    }
  } catch {
    externalDisplay = null;
  }

  function redraw(uiState) {
    const {
      mode,
      phase,
      phaseProgress,
      elapsed,
      scrollProgress,
      empName,
      defeatedCount,
      totalEmployees,
      bossHpRatio,
      stockPrice,
      destroyed,
      cueLabel,
      cueColor,
      cueFlash,
      customLines,
      speakerName,
      runNumber,
    } = uiState;

    // ------------------------------------------------------------------
    // TOP REGION (y: 0..392): Beamsplitter Teleprompter Glass
    // ------------------------------------------------------------------
    ctx2d.fillStyle = phase === 2 || phaseProgress > 0.55 ? '#04120a' : '#05090e';
    ctx2d.fillRect(0, 0, W, 396);

    // Subtle CRT / beamsplitter phosphor scanlines
    ctx2d.fillStyle = 'rgba(76, 255, 26, 0.035)';
    for (let y = 0; y < 396; y += 6) {
      ctx2d.fillRect(0, y, W, 2);
    }

    // Header status strip
    const isP2 = phase === 2 || phaseProgress > 0.55;
    const isDefeat = mode === 'defeat';
    const isVictory = mode === 'victory';
    const accent = isDefeat
      ? '#ff3b5c'
      : isP2
        ? '#4cff1a'
        : destroyed
          ? '#ff9d2e'
          : '#38f27c';

    ctx2d.fillStyle = 'rgba(14, 22, 28, 0.92)';
    ctx2d.fillRect(0, 0, W, 52);
    ctx2d.fillStyle = accent;
    ctx2d.fillRect(0, 50, W, 2);

    ctx2d.font = '700 20px monospace';
    ctx2d.textAlign = 'left';
    ctx2d.fillStyle = accent;
    const headerLeft = isP2
      ? '● WORKLINK OVERCLOCK // 135kW SINGULARITY FEED'
      : isDefeat
        ? `● HOST TRANSFERRED // SPEAKER: ${(speakerName || empName || 'NEW CEO').toUpperCase()}`
        : isVictory
          ? '● WORKLINK CALL ENDED // 0 PARTICIPANTS'
          : `● KEYPULSE TELEPROMPTER // RUN #${runNumber}`;
    ctx2d.fillText(headerLeft, 24, 33);

    ctx2d.textAlign = 'right';
    ctx2d.fillStyle = '#e6b84c';
    const valTrillions = (4.2 + defeatedCount * 0.58).toFixed(2);
    const tickerStr = stockPrice
      ? `$VRDT $${Number(stockPrice).toFixed(2)}  |  $${valTrillions}T`
      : `$VRDT $${valTrillions}T`;
    ctx2d.fillText(tickerStr, W - 24, 33);

    const isOpening = mode === 'opening' || mode === 'layoff' || mode === 'menu';
    // If @81 supplied a live external teleprompter canvas during opening, blend it cleanly
    let drewExternal = false;
    if (externalDisplay && externalDisplay.canvas && isOpening && !customLines) {
      try {
        ctx2d.save();
        ctx2d.globalAlpha = 0.92;
        ctx2d.drawImage(externalDisplay.canvas, 18, 60, W - 36, 326);
        ctx2d.restore();
        drewExternal = true;
      } catch {
        drewExternal = false;
      }
    }

    if (!drewExternal) {
      ctx2d.save();
      ctx2d.beginPath();
      ctx2d.rect(20, 56, W - 40, 332);
      ctx2d.clip();

      if (isOpening) {
        const lines = customLines && customLines.length ? customLines : LAYOFF_SCRIPT_LINES;
        const lineH = 44;
        const totalScroll = Math.max(0, lines.length * lineH - 220);
        const autoFrac = (elapsed * 0.055) % 1;
        const frac = scrollProgress >= 0 ? Math.min(1, Math.max(0, scrollProgress)) : autoFrac;
        const offsetY = 128 - frac * totalScroll;

        // Current-line reading guide arrows
        ctx2d.fillStyle = 'rgba(76, 255, 26, 0.14)';
        ctx2d.fillRect(24, 152, W - 48, 46);
        ctx2d.fillStyle = '#4cff1a';
        ctx2d.font = '700 26px monospace';
        ctx2d.textAlign = 'left';
        ctx2d.fillText('▶', 30, 184);
        ctx2d.textAlign = 'right';
        ctx2d.fillText('◀', W - 30, 184);

        ctx2d.textAlign = 'center';
        for (let i = 0; i < lines.length; i++) {
          const y = offsetY + i * lineH;
          if (y < 40 || y > 410) continue;
          const distFromFocus = Math.abs(y - 182);
          const isFocus = distFromFocus < 24;
          ctx2d.font = isFocus ? '700 32px sans-serif' : '600 26px sans-serif';
          ctx2d.fillStyle = isFocus
            ? '#eafff0'
            : lines[i].startsWith('[')
              ? '#e6b84c'
              : 'rgba(130, 240, 160, 0.62)';
          ctx2d.fillText(lines[i], W * 0.5, y);
        }
      } else if (isVictory) {
        ctx2d.textAlign = 'center';
        ctx2d.fillStyle = '#9ea8b4';
        ctx2d.font = '600 24px monospace';
        ctx2d.fillText('ALL-HANDS CALL CONCLUDED', W * 0.5, 138);
        ctx2d.fillStyle = '#ffffff';
        ctx2d.font = '700 44px sans-serif';
        ctx2d.fillText("You're the only one here.", W * 0.5, 212);
        ctx2d.fillStyle = '#4cff1a';
        ctx2d.font = '600 24px monospace';
        ctx2d.fillText('HEADCOUNT: 1   //   VALUATION: $10.00T   //   IT JUST WORKS.', W * 0.5, 286);
      } else if (isDefeat) {
        ctx2d.textAlign = 'center';
        ctx2d.fillStyle = '#ff4d6d';
        ctx2d.font = '700 26px monospace';
        ctx2d.fillText('EXECUTIVE CHAIR REASSIGNED', W * 0.5, 122);
        ctx2d.fillStyle = '#ffffff';
        ctx2d.font = '700 38px sans-serif';
        const lines = customLines && customLines.length
          ? customLines
          : [
              `NEW CHAIR: ${(speakerName || empName || 'INTERIM CEO').toUpperCase()}`,
              '"EFFECTIVE IMMEDIATELY, WE ARE',
              'RE-HIRING EVERYONE EXCEPT JETT."',
            ];
        for (let i = 0; i < Math.min(3, lines.length); i++) {
          ctx2d.fillText(lines[i], W * 0.5, 188 + i * 54);
        }
      } else if (isP2) {
        ctx2d.textAlign = 'center';
        const pulse = 0.75 + 0.25 * Math.sin(elapsed * 3.5);
        ctx2d.fillStyle = `rgba(76, 255, 26, ${pulse.toFixed(2)})`;
        ctx2d.font = '800 38px monospace';
        ctx2d.fillText('!! THERMAL LIMIT EXCEEDED — 135 kW !!', W * 0.5, 132);
        ctx2d.fillStyle = '#eafff0';
        ctx2d.font = '700 32px sans-serif';
        ctx2d.fillText('MERCER, OVERCLOCKED SINGULARITY', W * 0.5, 198);
        ctx2d.fillStyle = '#e6b84c';
        ctx2d.font = '600 24px monospace';
        ctx2d.fillText('COPPER BUSBARS: HOT  |  4X PHANTOM FRAMES: ON', W * 0.5, 262);
        ctx2d.fillStyle = '#7dff9e';
        ctx2d.font = '600 22px monospace';
        ctx2d.fillText(
          `REMAINING CALL ATTENDEES: ${Math.max(0, totalEmployees - defeatedCount)} / ${totalEmployees}`,
          W * 0.5,
          324
        );
      } else {
        // Active Phase 1 combat spin prompts reacting to Boss HP & current Employee
        const promptIdx = Math.floor(elapsed / 6.5) % COMBAT_TELEPROMPTER_PROMPTS.length;
        const prompt = COMBAT_TELEPROMPTER_PROMPTS[promptIdx];
        ctx2d.textAlign = 'center';
        ctx2d.fillStyle = bossHpRatio < 0.65 ? '#ffaa33' : '#e6b84c';
        ctx2d.font = '700 22px monospace';
        const topNote = bossHpRatio < 0.62
          ? '[PR ALERT] STOCK VOLATILITY — DO NOT ACKNOWLEDGE STAGGER'
          : `[PROMPT: ${prompt.tag}]  //  CALL ATTENDEES: ${Math.max(0, totalEmployees - defeatedCount)} LEFT`;
        ctx2d.fillText(topNote, W * 0.5, 114);

        ctx2d.fillStyle = '#ecfff2';
        ctx2d.font = '700 38px sans-serif';
        ctx2d.fillText(prompt.l1, W * 0.5, 186);
        ctx2d.fillText(prompt.l2, W * 0.5, 240);

        ctx2d.fillStyle = '#4cff1a';
        ctx2d.font = '600 24px monospace';
        const targetLabel = empName
          ? `LIVE PERFORMANCE REVIEW: ${String(empName).toUpperCase()}`
          : 'STANDING BY FOR NEXT DIRECT REPORT...';
        ctx2d.fillText(targetLabel, W * 0.5, 326);
      }

      // Cracked glass + signal glitch lines when teleprompter has been smashed!
      if (destroyed) {
        ctx2d.strokeStyle = 'rgba(200, 255, 230, 0.85)';
        ctx2d.lineWidth = 2.5;
        const cx = W * 0.56;
        const cy = 210;
        const rays = [
          [-260, -140], [-320, 40], [-140, 170], [80, 175],
          [270, 95], [310, -85], [120, -155], [-40, -165],
        ];
        for (let i = 0; i < rays.length; i++) {
          ctx2d.beginPath();
          ctx2d.moveTo(cx, cy);
          ctx2d.lineTo(cx + rays[i][0] * 0.45, cy + rays[i][1] * 0.52);
          ctx2d.lineTo(cx + rays[i][0], cy + rays[i][1]);
          ctx2d.stroke();
        }
        // Glitch scan-bar tear
        const tearY = 70 + ((elapsed * 180) % 280);
        ctx2d.fillStyle = 'rgba(76, 255, 26, 0.28)';
        ctx2d.fillRect(24, tearY, W - 48, 14);
        ctx2d.fillStyle = 'rgba(255, 50, 80, 0.22)';
        ctx2d.fillRect(24, tearY + 14, W - 48, 6);
      }

      ctx2d.restore();
    }

    // Divider line
    ctx2d.fillStyle = '#161b22';
    ctx2d.fillRect(0, 396, W, 8);

    // ------------------------------------------------------------------
    // BOTTOM REGION (y: 404..512): Illuminated Studio Broadcast Cue Sign
    // ------------------------------------------------------------------
    ctx2d.fillStyle = '#090b0f';
    ctx2d.fillRect(0, 404, W, 108);

    const flashGlow = cueFlash > 0 ? 0.86 + 0.12 * Math.sin(elapsed * 5) : 0.88 + 0.12 * Math.sin(elapsed * 3.5);
    const signColor = cueColor || (isP2 ? '#4cff1a' : '#ff2a4b');

    // Outer recessed neon frame
    ctx2d.strokeStyle = signColor;
    ctx2d.globalAlpha = flashGlow;
    ctx2d.lineWidth = 5;
    ctx2d.strokeRect(22, 414, W - 44, 88);

    // Subtle lightbox fill
    ctx2d.fillStyle = signColor;
    ctx2d.globalAlpha = 0.16 * flashGlow;
    ctx2d.fillRect(24, 416, W - 48, 84);

    // Crisp backlit studio cue text
    ctx2d.globalAlpha = flashGlow;
    ctx2d.fillStyle = signColor;
    ctx2d.font = '800 46px monospace';
    ctx2d.textAlign = 'center';
    const label = cueLabel || (isP2 ? '⚡ 135kW OVERCLOCK LIVE ⚡' : '● ON AIR — WORKLINK');
    ctx2d.fillText(label, W * 0.5, 474);
    ctx2d.globalAlpha = 1;

    texture.needsUpdate = true;
  }

  return {
    texture,
    redraw,
    externalDisplay,
    dispose() {
      texture.dispose();
      if (externalDisplay && typeof externalDisplay.dispose === 'function') {
        try { externalDisplay.dispose(); } catch {}
      }
    },
  };
}

// ---------------------------------------------------------------------------
// GLASS FLAT-ORG WHITEBOARD (Left Half) + KEYPULSE PRESS WALL (Right Half)
// Single 1024x512 CanvasTexture atlas -> BOTH hero flanking walls in 1 draw call!
// ---------------------------------------------------------------------------

function createWhiteboardAndPressRenderer(THREE, inworldGraphics) {
  const W = 1024;
  const H = 512;
  const canvas = createCanvas2D(W, H);
  if (!canvas) {
    return { texture: null, redraw() {}, dispose() {} };
  }
  const ctx2d = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  function drawCrackOverlay(ox, oy, w, h, seedShift) {
    ctx2d.save();
    ctx2d.strokeStyle = 'rgba(215, 250, 240, 0.85)';
    ctx2d.lineWidth = 2.4;
    const cx = ox + w * (0.45 + seedShift * 0.1);
    const cy = oy + h * 0.48;
    const dirs = [
      [-190, -180], [-220, -25], [-170, 175], [-20, 210],
      [165, 190], [220, 35], [185, -165], [15, -210],
    ];
    for (let i = 0; i < dirs.length; i++) {
      const [dx, dy] = dirs[i];
      ctx2d.beginPath();
      ctx2d.moveTo(cx, cy);
      ctx2d.lineTo(cx + dx * 0.42, cy + dy * 0.56);
      ctx2d.lineTo(cx + dx, cy + dy);
      ctx2d.stroke();
    }
    ctx2d.beginPath();
    ctx2d.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx2d.stroke();
    ctx2d.beginPath();
    ctx2d.arc(cx, cy, 86, 0.4, 5.2);
    ctx2d.stroke();
    ctx2d.restore();
  }

  function redraw({ defeatedCount, totalEmployees, phase, runNumber, wbBroken, pressBroken }) {
    const isP2 = phase === 2;

    // ==================================================================
    // LEFT HALF (x: 0..512): ULTRA-FLAT ORG CHART GLASS WHITEBOARD
    // ==================================================================
    const bgL = ctx2d.createLinearGradient(0, 0, 512, 512);
    bgL.addColorStop(0, '#0a1016');
    bgL.addColorStop(1, '#101822');
    ctx2d.fillStyle = bgL;
    ctx2d.fillRect(0, 0, 512, 512);

    // Subtle frosted architectural dot-grid
    ctx2d.fillStyle = 'rgba(120, 170, 150, 0.14)';
    for (let gx = 24; gx < 496; gx += 24) {
      for (let gy = 24; gy < 496; gy += 24) {
        ctx2d.fillRect(gx, gy, 2, 2);
      }
    }

    // Header (clean spacing between title and live direct-report counter!)
    ctx2d.fillStyle = '#4cff1a';
    ctx2d.font = '700 15px monospace';
    ctx2d.textAlign = 'left';
    ctx2d.fillText('ULTRA-FLAT ORG CHART // V4.2', 22, 34);

    const remainingReports = Math.max(0, 60 - defeatedCount * 6);
    ctx2d.textAlign = 'right';
    ctx2d.fillStyle = remainingReports === 0 ? '#ff3b5c' : '#e6b84c';
    ctx2d.fillText(`DIRECTS: ${remainingReports}/60`, 490, 34);

    // Top Giant CEO Box ("JETT")
    const ceoX = 256;
    const ceoY = 86;
    ctx2d.fillStyle = isP2 ? 'rgba(76, 255, 26, 0.30)' : 'rgba(76, 255, 26, 0.18)';
    ctx2d.strokeStyle = '#4cff1a';
    ctx2d.lineWidth = 3;
    ctx2d.fillRect(ceoX - 88, ceoY - 26, 176, 52);
    ctx2d.strokeRect(ceoX - 88, ceoY - 26, 176, 52);

    ctx2d.fillStyle = '#ffffff';
    ctx2d.font = '800 22px sans-serif';
    ctx2d.textAlign = 'center';
    ctx2d.fillText('JETT MERCER', ceoX, ceoY - 2);
    ctx2d.fillStyle = '#7dff9e';
    ctx2d.font = '600 12px monospace';
    ctx2d.fillText(isP2 ? 'OVERCLOCKED SINGULARITY' : 'FOUNDER & CEO', ceoX, ceoY + 17);

    // 60 DIRECT REPORTS (5 rows x 12 columns of tiny boxes wired straight to JETT!)
    const cols = 12;
    const rows = 5;
    const startX = 30;
    const startY = 204;
    const cellW = 38;
    const cellH = 38;
    const boxW = 28;
    const boxH = 18;
    const crossedCount = Math.min(60, defeatedCount * 6);

    // Draw all 60 direct lines first (absurdly dense flat-org fan!)
    ctx2d.lineWidth = 0.85;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const bx = startX + c * cellW + boxW * 0.5;
        const by = startY + r * cellH;
        const isCut = idx < crossedCount;
        ctx2d.strokeStyle = isCut ? 'rgba(255, 55, 85, 0.22)' : 'rgba(76, 255, 26, 0.34)';
        ctx2d.beginPath();
        ctx2d.moveTo(ceoX, ceoY + 26);
        ctx2d.lineTo(bx, by);
        ctx2d.stroke();
      }
    }

    // Draw the 60 tiny report boxes (+ red dry-erase X on cut reports!)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const bx = startX + c * cellW;
        const by = startY + r * cellH;
        const isCut = idx < crossedCount;
        ctx2d.fillStyle = isCut ? '#1c0f14' : '#132229';
        ctx2d.fillRect(bx, by, boxW, boxH);
        ctx2d.strokeStyle = isCut ? '#7a2030' : '#43b868';
        ctx2d.lineWidth = 1.2;
        ctx2d.strokeRect(bx, by, boxW, boxH);

        if (isCut) {
          ctx2d.strokeStyle = '#ff2a4b';
          ctx2d.lineWidth = 2;
          ctx2d.beginPath();
          ctx2d.moveTo(bx + 3, by + 3);
          ctx2d.lineTo(bx + boxW - 3, by + boxH - 3);
          ctx2d.moveTo(bx + boxW - 3, by + 3);
          ctx2d.lineTo(bx + 3, by + boxH - 3);
          ctx2d.stroke();
        }
      }
    }

    // Bold Crimson Dry-Erase Marker Scrawl (from notes/research-ceo-parody.md!)
    ctx2d.save();
    ctx2d.translate(256, 434);
    ctx2d.rotate(-0.045);
    ctx2d.fillStyle = '#ff3658';
    ctx2d.font = '800 22px sans-serif';
    ctx2d.textAlign = 'center';
    ctx2d.fillText('NO 1-ON-1s.  NO STATUS REPORTS.', 0, -10);
    ctx2d.font = '800 21px sans-serif';
    ctx2d.fillText('SEND T5T AT SPEED OF LIGHT!', 0, 22);
    // Marker underline swoosh
    ctx2d.strokeStyle = '#ff3658';
    ctx2d.lineWidth = 3;
    ctx2d.beginPath();
    ctx2d.moveTo(-195, 32);
    ctx2d.quadraticCurveTo(0, 24, 195, 34);
    ctx2d.stroke();
    ctx2d.restore();

    if (wbBroken) {
      drawCrackOverlay(0, 0, 512, 512, 0.3);
    }

    // ==================================================================
    // RIGHT HALF (x: 512..1024): KEYPULSE ALL-HANDS PRESS BACKDROP
    // ==================================================================
    const bgR = ctx2d.createLinearGradient(512, 0, 1024, 512);
    bgR.addColorStop(0, '#090c11');
    bgR.addColorStop(0.5, '#0d141a');
    bgR.addColorStop(1, '#080a0e');
    ctx2d.fillStyle = bgR;
    ctx2d.fillRect(512, 0, 512, 512);

    // Subtle geometric triangular architectural watermark pattern
    ctx2d.strokeStyle = isP2 ? 'rgba(76, 255, 26, 0.16)' : 'rgba(76, 255, 26, 0.08)';
    ctx2d.lineWidth = 1.5;
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 6; col++) {
        const tx = 532 + col * 82;
        const ty = 26 + row * 82;
        ctx2d.beginPath();
        ctx2d.moveTo(tx + 40, ty);
        ctx2d.lineTo(tx, ty + 70);
        ctx2d.lineTo(tx + 80, ty + 70);
        ctx2d.closePath();
        ctx2d.stroke();
      }
    }

    // Hero Verdant Silicon Emblem (prefers @81's helper if present!)
    const emblemCX = 768;
    const emblemCY = 148;
    let usedExternalEmblem = false;
    if (inworldGraphics && typeof inworldGraphics.drawVerdantEmblem === 'function') {
      try {
        inworldGraphics.drawVerdantEmblem(ctx2d, emblemCX, emblemCY, 74, { glow: true });
        usedExternalEmblem = true;
      } catch {
        usedExternalEmblem = false;
      }
    }
    if (!usedExternalEmblem) {
      drawVerdantPrismEmblem(ctx2d, emblemCX, emblemCY, 74, isP2 ? '#6bff38' : '#4cff1a');
    }

    // Crisp Brand Typography
    ctx2d.textAlign = 'center';
    ctx2d.fillStyle = '#f2f7f4';
    ctx2d.font = '800 34px sans-serif';
    ctx2d.fillText('VERDANT SILICON', 768, 272);

    ctx2d.fillStyle = '#4cff1a';
    ctx2d.font = '700 18px monospace';
    ctx2d.fillText('KEYPULSE // THE LAST ALL-HANDS', 768, 306);

    const valT = (4.2 + defeatedCount * 0.58).toFixed(2);
    ctx2d.fillStyle = '#e6b84c';
    ctx2d.font = '700 26px monospace';
    ctx2d.fillText(`$VRDT   $${valT}T`, 768, 358);

    ctx2d.fillStyle = 'rgba(205, 220, 232, 0.72)';
    ctx2d.font = '600 16px sans-serif';
    ctx2d.fillText('"THE MORE YOU TRIM, THE MORE YOU GROW."', 768, 404);

    // Subtle Run 1-10 Secret Escalation Sticky Notes / Tape!
    if (runNumber >= 10) {
      // Run 10+: Kyle from QA sticky note!
      ctx2d.save();
      ctx2d.translate(918, 108);
      ctx2d.rotate(0.11);
      ctx2d.fillStyle = '#ff38b8';
      ctx2d.fillRect(-74, -56, 148, 112);
      ctx2d.fillStyle = '#120512';
      ctx2d.font = '800 13px monospace';
      ctx2d.textAlign = 'center';
      ctx2d.fillText('KYLE (QA):', 0, -28);
      ctx2d.font = '700 12px sans-serif';
      ctx2d.fillText('FOUND CHAIR', 0, -4);
      ctx2d.fillText('EXPLOIT. COMING', 0, 16);
      ctx2d.fillText('UP NOW.', 0, 36);
      ctx2d.restore();
    } else if (runNumber >= 6) {
      // Run 6-9: Hank Building Ops caution tape!
      ctx2d.save();
      ctx2d.translate(888, 102);
      ctx2d.rotate(0.18);
      ctx2d.fillStyle = '#ff921a';
      ctx2d.fillRect(-108, -22, 216, 44);
      ctx2d.fillStyle = '#140c04';
      ctx2d.font = '800 13px monospace';
      ctx2d.textAlign = 'center';
      ctx2d.fillText('HANK (OPS): $420K TABLE', 0, -3);
      ctx2d.fillText('STOP DRIFTING INTO IT!', 0, 15);
      ctx2d.restore();
    } else if (runNumber >= 3) {
      // Run 3-5: Compliance Auditor yellow sticky note!
      ctx2d.save();
      ctx2d.translate(922, 112);
      ctx2d.rotate(-0.09);
      ctx2d.fillStyle = '#f5dc42';
      ctx2d.fillRect(-74, -54, 148, 108);
      ctx2d.fillStyle = '#1d1906';
      ctx2d.font = '800 12px monospace';
      ctx2d.textAlign = 'center';
      ctx2d.fillText('COMPLIANCE:', 0, -24);
      ctx2d.font = '700 12px sans-serif';
      ctx2d.fillText('STOP GRABBING', 0, -2);
      ctx2d.fillText('STAFF LIVE ON', 0, 16);
      ctx2d.fillText('WORKLINK.', 0, 34);
      ctx2d.restore();
    }

    // Bottom architectural accent bar
    ctx2d.fillStyle = '#4cff1a';
    ctx2d.fillRect(542, 464, 452, 4);
    ctx2d.fillStyle = 'rgba(160, 185, 200, 0.55)';
    ctx2d.font = '600 13px monospace';
    ctx2d.textAlign = 'center';
    ctx2d.fillText(`THE PRISM PENTHOUSE  |  BROADCAST STAGE 04  |  ATTENDEES: ${Math.max(0, totalEmployees - defeatedCount)}`, 768, 492);

    if (pressBroken) {
      drawCrackOverlay(512, 0, 512, 512, -0.4);
    }

    texture.needsUpdate = true;
  }

  return {
    texture,
    redraw,
    dispose() {
      texture.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// GEOMETRY BUILDERS (High-craft, crisp bevels, low triangle count)
// ---------------------------------------------------------------------------

function buildTableLeafGeometry(THREE, length, thickness, depth) {
  // Sculpted chamfered architectural wing-leaf (trapezoidal tapered executive ends!)
  // Top face sits at +thickness/2, bottom at -thickness/2; seam edge is along -Z, outer edge +Z.
  const hw = length * 0.5;
  const taper = 0.42; // elegant 45-degree Silicon Valley architectural bevel on outer corners
  const hd = depth * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw - taper, hd);
  shape.lineTo(-hw + taper, hd);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.02,
    bevelSegments: 2,
  });

  // ExtrudeGeometry builds in XY (+Z extrusion). Rotate +PI/2 around X so shape Y -> +Z, extrusion -> -Y
  geo.rotateX(Math.PI * 0.5);
  geo.translate(0, thickness * 0.5, 0);

  // Remap planar top-down UVs cleanly to [0..1] x [0..1] so our 1024x512 PCB marble map aligns edge-to-edge!
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const pz = pos.getZ(i);
    const u = Math.max(0, Math.min(1, (px + hw) / length));
    // v = 1 near seam (-hd), v = 0 near outer seat edge (+hd) -> matches createTabletopTextures!
    const v = Math.max(0, Math.min(1, 1 - (pz + hd) / depth));
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function buildChairGeometries(THREE) {
  // Part A: Brushed Chrome 5-Star Caster Base + Column + Spine Bar
  const baseParts = [];
  const colGeo = new THREE.CylinderGeometry(0.036, 0.044, 0.34, 8);
  baseParts.push({ geo: colGeo, matrix: makeMatrix(THREE, 0, 0.27, 0) });

  // Under-seat tilt housing & chrome spine rib up the rear of the backrest
  const tiltBox = new THREE.BoxGeometry(0.24, 0.08, 0.26);
  const spineBar = new THREE.BoxGeometry(0.055, 0.62, 0.038);
  baseParts.push({ geo: tiltBox, matrix: makeMatrix(THREE, 0, 0.45, -0.02) });
  baseParts.push({ geo: spineBar, matrix: makeMatrix(THREE, 0, 0.78, -0.275, -0.13, 0, 0) });

  // 5 radial chrome caster spokes + caster wheels flush on Y = 0
  const legGeo = new THREE.BoxGeometry(0.042, 0.032, 0.34);
  const wheelGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.036, 8);
  for (let i = 0; i < 5; i++) {
    const ang = (i * Math.PI * 2) / 5;
    const dx = Math.sin(ang);
    const dz = Math.cos(ang);
    baseParts.push({
      geo: legGeo,
      matrix: makeMatrix(THREE, dx * 0.17, 0.085, dz * 0.17, 0.16, ang, 0),
    });
    baseParts.push({
      geo: wheelGeo,
      matrix: makeMatrix(THREE, dx * 0.32, 0.032, dz * 0.32, 0, ang, Math.PI * 0.5),
    });
  }
  const baseGeo = mergePartGeometries(THREE, baseParts);
  colGeo.dispose();
  tiltBox.dispose();
  spineBar.dispose();
  legGeo.dispose();
  wheelGeo.dispose();

  // Part B: Independently-Swiveling Sculpted Leather Executive Shell + Ribbed Back + Armrests
  const shellParts = [];
  const seatMain = new THREE.BoxGeometry(0.54, 0.075, 0.50);
  const seatLip = new THREE.BoxGeometry(0.52, 0.06, 0.10);
  const backLower = new THREE.BoxGeometry(0.50, 0.36, 0.068);
  const backUpper = new THREE.BoxGeometry(0.45, 0.28, 0.064);
  const headrest = new THREE.BoxGeometry(0.32, 0.13, 0.065);
  const lumbarRib = new THREE.BoxGeometry(0.44, 0.045, 0.028);
  const sideBolster = new THREE.BoxGeometry(0.055, 0.56, 0.085);
  const armPost = new THREE.BoxGeometry(0.038, 0.22, 0.05);
  const armTop = new THREE.BoxGeometry(0.065, 0.032, 0.34);

  // Seat cushion & waterfall front edge
  shellParts.push({ geo: seatMain, matrix: makeMatrix(THREE, 0, 0.51, 0.02, -0.04, 0, 0) });
  shellParts.push({ geo: seatLip, matrix: makeMatrix(THREE, 0, 0.495, 0.28, 0.35, 0, 0) });
  // Ergonomic angled backrest (faces +Z forward) + 3 executive quilted ribs + low sculpted headrest
  shellParts.push({ geo: backLower, matrix: makeMatrix(THREE, 0, 0.72, -0.22, -0.14, 0, 0) });
  shellParts.push({ geo: backUpper, matrix: makeMatrix(THREE, 0, 1.00, -0.265, -0.10, 0, 0) });
  shellParts.push({ geo: headrest, matrix: makeMatrix(THREE, 0, 1.155, -0.265, 0.08, 0, 0) });
  shellParts.push({ geo: lumbarRib, matrix: makeMatrix(THREE, 0, 0.67, -0.185, -0.14, 0, 0) });
  shellParts.push({ geo: lumbarRib, matrix: makeMatrix(THREE, 0, 0.81, -0.205, -0.14, 0, 0) });
  shellParts.push({ geo: lumbarRib, matrix: makeMatrix(THREE, 0, 0.95, -0.225, -0.10, 0, 0) });
  // Sculpted side bolsters
  shellParts.push({ geo: sideBolster, matrix: makeMatrix(THREE, -0.245, 0.82, -0.20, -0.12, 0.16, 0) });
  shellParts.push({ geo: sideBolster, matrix: makeMatrix(THREE, 0.245, 0.82, -0.20, -0.12, -0.16, 0) });
  // Sleek executive armrests
  shellParts.push({ geo: armPost, matrix: makeMatrix(THREE, -0.285, 0.61, 0.02) });
  shellParts.push({ geo: armPost, matrix: makeMatrix(THREE, 0.285, 0.61, 0.02) });
  shellParts.push({ geo: armTop, matrix: makeMatrix(THREE, -0.285, 0.725, 0.04) });
  shellParts.push({ geo: armTop, matrix: makeMatrix(THREE, 0.285, 0.725, 0.04) });

  const shellGeo = mergePartGeometries(THREE, shellParts);
  seatMain.dispose();
  seatLip.dispose();
  backLower.dispose();
  backUpper.dispose();
  headrest.dispose();
  lumbarRib.dispose();
  sideBolster.dispose();
  armPost.dispose();
  armTop.dispose();

  return { baseGeo, shellGeo };
}

function buildPtzCameraHeadGeometry(THREE) {
  const parts = [];
  const body = new THREE.BoxGeometry(0.28, 0.24, 0.44);
  const yokeL = new THREE.BoxGeometry(0.04, 0.26, 0.10);
  const lensBarrel = new THREE.CylinderGeometry(0.082, 0.095, 0.28, 12);
  const matteBox = new THREE.BoxGeometry(0.24, 0.17, 0.11);
  const topHandle = new THREE.BoxGeometry(0.06, 0.05, 0.28);

  parts.push({ geo: body, matrix: makeMatrix(THREE, 0, 0, 0) });
  parts.push({ geo: yokeL, matrix: makeMatrix(THREE, -0.17, -0.04, 0) });
  parts.push({ geo: yokeL, matrix: makeMatrix(THREE, 0.17, -0.04, 0) });
  // Lens points along +Z in local head space so lookAt points lens directly at target!
  parts.push({ geo: lensBarrel, matrix: makeMatrix(THREE, 0, 0, 0.30, Math.PI * 0.5, 0, 0) });
  parts.push({ geo: matteBox, matrix: makeMatrix(THREE, 0, 0, 0.45) });
  parts.push({ geo: topHandle, matrix: makeMatrix(THREE, 0, 0.15, -0.02) });

  const geo = mergePartGeometries(THREE, parts);
  body.dispose();
  yokeL.dispose();
  lensBarrel.dispose();
  matteBox.dispose();
  topHandle.dispose();
  return geo;
}

// ---------------------------------------------------------------------------
// ZONE 04 FACTORY
// ---------------------------------------------------------------------------

export function createZone(ctx = {}) {
  const {
    THREE,
    materials = {},
    inworldGraphics = null,
    emit = null,
  } = ctx;

  if (!THREE) {
    throw new Error('zone-04-boardroom-stage: ctx.THREE is required');
  }

  const group = new THREE.Group();
  group.name = 'zone-04-boardroom-stage';

  // Track owned disposable GPU resources (never dispose shared materials from @74!)
  const ownedGeometries = [];
  const ownedMaterials = [];
  const ownedTextures = [];
  const trackGeo = (g) => { ownedGeometries.push(g); return g; };
  const trackMat = (m) => { ownedMaterials.push(m); return m; };

  // -------------------------------------------------------------------------
  // SHARED PBR MATERIALS (Seamless @74 integration + AAA standalone fallbacks)
  // -------------------------------------------------------------------------
  const obsidianMat = pickMaterial(materials, ['obsidianMarble', 'anodizedObsidian', 'darkTitanium'], () =>
    trackMat(new THREE.MeshStandardMaterial({
      color: 0x11151c,
      roughness: 0.24,
      metalness: 0.22,
    }))
  );

  const titaniumMat = pickMaterial(materials, ['brushedTitanium', 'darkTitanium', 'serverRackMetal'], () =>
    trackMat(new THREE.MeshStandardMaterial({
      color: 0x3b434f,
      roughness: 0.28,
      metalness: 0.88,
    }))
  );

  const chromeMat = pickMaterial(materials, ['chrome', 'chromeSteel', 'brushedTitanium'], () =>
    trackMat(new THREE.MeshStandardMaterial({
      color: 0xb8c4d2,
      roughness: 0.16,
      metalness: 0.94,
    }))
  );

  const walnutMat = pickMaterial(materials, ['darkWalnut'], () =>
    trackMat(new THREE.MeshStandardMaterial({
      color: 0x3a2417,
      roughness: 0.44,
      metalness: 0.08,
    }))
  );

  const copperMat = pickMaterial(materials, ['copperHeatpipe', 'brushedBrass'], () =>
    trackMat(new THREE.MeshStandardMaterial({
      color: 0xd4783c,
      roughness: 0.22,
      metalness: 0.92,
      emissive: 0x260d02,
      emissiveIntensity: 0.3,
    }))
  );

  const leatherMat = pickMaterial(materials, ['quiltedLeather', 'smoothLeather', 'matteCharcoal', 'acousticCharcoal'], () =>
    trackMat(new THREE.MeshStandardMaterial({
      color: 0x171a20,
      roughness: 0.36,
      metalness: 0.12,
    }))
  );

  // -------------------------------------------------------------------------
  // SPATIAL CONSTANTS (Locked to South Z = +17.2 .. +23.4, Y <= 4.8)
  // -------------------------------------------------------------------------
  const TABLE_Z = 20.35;
  const TABLE_LEN = 9.2; // 30.2 ft!
  const TABLE_HALF_LEN = TABLE_LEN * 0.5;
  const TABLE_Y = 0.86;
  const LEAF_DEPTH = 0.92;
  const LEAF_THICK = 0.105;
  const TELE_Z = 17.55;
  const WB_X = 6.25;
  const WB_Z = 20.95;
  const WB_ANGLE = 0.44; // positive ry -> front normal (-sin, 0, -cos) aims inward from +X toward arena center!
  const PRESS_X = -6.25;
  const PRESS_Z = 20.95;
  const PRESS_ANGLE = -0.44; // negative ry -> front normal aims inward from -X toward arena center!
  const TOWER_X = 7.45;
  const TOWER_Z = 17.85;

  // =========================================================================
  // DRAW CALL 1: STATIC OBSIDIAN ARCHITECTURE (Curved Dais, Pedestal, Conduits)
  // =========================================================================
  {
    const parts = [];
    // Sculpted trapezoidal/curved architectural boardroom dais hugging R <= 23.4m glass wall!
    const buildTrapezoidPlinth = (frontHalfW, rearHalfW, zFront, zRear, height) => {
      const sh = new THREE.Shape();
      sh.moveTo(-frontHalfW, zFront);
      sh.lineTo(frontHalfW, zFront);
      sh.lineTo(rearHalfW, zRear);
      sh.lineTo(-rearHalfW, zRear);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: height, bevelEnabled: false });
      // ExtrudeGeometry builds in XY (+Z extrusion). Rotate +PI/2 around X -> Y becomes +Z, extrusion becomes -Y
      g.rotateX(Math.PI * 0.5);
      g.translate(0, height, 0);
      return g;
    };
    const daisBot = buildTrapezoidPlinth(7.5, 5.1, 18.95, 23.10, 0.06);
    const daisTop = buildTrapezoidPlinth(7.0, 4.75, 19.22, 22.85, 0.06);
    const pedBase = new THREE.BoxGeometry(2.85, 0.16, 1.35);
    const pedCore = new THREE.BoxGeometry(2.35, 0.58, 0.96);
    const teleBase = new THREE.BoxGeometry(2.55, 0.12, 0.84);
    const conduitCenter = new THREE.BoxGeometry(0.28, 0.035, 2.35);
    const conduitWing = new THREE.BoxGeometry(7.2, 0.032, 0.18);
    const wbPlinth = new THREE.BoxGeometry(3.45, 0.16, 0.52);
    const credenzaBase = new THREE.BoxGeometry(7.6, 0.62, 0.48);

    // Stepped curved-trapezoid executive boardroom dais (front edge Z = 18.95, outer corner r = 23.38m < 24.0m!)
    parts.push({ geo: daisBot, matrix: makeMatrix(THREE, 0, 0.0, 0) });
    parts.push({ geo: daisTop, matrix: makeMatrix(THREE, 0, 0.06, 0) });

    // Asymmetric offset monolith pedestal base (offset X = -1.75 so East +X cantilevers 6.3m!)
    parts.push({ geo: pedBase, matrix: makeMatrix(THREE, -1.75, 0.20, TABLE_Z) });
    parts.push({ geo: pedCore, matrix: makeMatrix(THREE, -1.75, 0.51, TABLE_Z) });

    // Low executive obsidian architectural credenza along South rear edge (Z = 22.85, r <= 23.2m)
    parts.push({ geo: credenzaBase, matrix: makeMatrix(THREE, 0, 0.43, 22.82) });

    // Layoff teleprompter low obsidian base plinth + flat reflection LCD housing tray + optical rear hood
    const teleTray = new THREE.BoxGeometry(2.04, 0.07, 0.56);
    const teleRearHood = new THREE.BoxGeometry(2.06, 0.58, 0.06);
    const teleCheek = new THREE.BoxGeometry(0.055, 0.78, 0.56);
    const wingBack = new THREE.BoxGeometry(0.82, 0.62, 0.05);
    parts.push({ geo: teleBase, matrix: makeMatrix(THREE, 0, 0.06, TELE_Z) });
    parts.push({ geo: teleTray, matrix: makeMatrix(THREE, 0, 0.94, TELE_Z - 0.08) });
    parts.push({ geo: teleRearHood, matrix: makeMatrix(THREE, 0, 1.48, TELE_Z + 0.30, -0.12, 0, 0) });
    parts.push({ geo: teleCheek, matrix: makeMatrix(THREE, -1.01, 1.33, TELE_Z + 0.04) });
    parts.push({ geo: teleCheek, matrix: makeMatrix(THREE, 1.01, 1.33, TELE_Z + 0.04) });
    // Sleek angled confidence monitor backing bezels (seated cleanly 4cm behind the glowing screens!)
    parts.push({ geo: wingBack, matrix: makeMatrix(THREE, -1.38, 1.24, TELE_Z - 0.11, 0.36, Math.PI - 0.42, 0) });
    parts.push({ geo: wingBack, matrix: makeMatrix(THREE, 1.38, 1.24, TELE_Z - 0.11, 0.36, Math.PI + 0.42, 0) });

    // Floor fiber-optic broadcast cable conduits connecting teleprompter -> dais & towers
    parts.push({ geo: conduitCenter, matrix: makeMatrix(THREE, 0, 0.018, 18.85) });
    parts.push({ geo: conduitWing, matrix: makeMatrix(THREE, -3.7, 0.016, 17.72, 0, -0.04, 0) });
    parts.push({ geo: conduitWing, matrix: makeMatrix(THREE, 3.7, 0.016, 17.72, 0, 0.04, 0) });

    // Flanking glass whiteboard & press backdrop obsidian floor plinths (curved inward!)
    parts.push({ geo: wbPlinth, matrix: makeMatrix(THREE, WB_X, 0.18, WB_Z, 0, WB_ANGLE, 0) });
    parts.push({ geo: wbPlinth, matrix: makeMatrix(THREE, PRESS_X, 0.18, PRESS_Z, 0, PRESS_ANGLE, 0) });

    const geo = trackGeo(mergePartGeometries(THREE, parts));
    daisBot.dispose(); daisTop.dispose(); pedBase.dispose(); pedCore.dispose(); credenzaBase.dispose();
    teleBase.dispose(); teleTray.dispose(); teleRearHood.dispose(); teleCheek.dispose(); wingBack.dispose();
    conduitCenter.dispose(); conduitWing.dispose(); wbPlinth.dispose();

    const mesh = new THREE.Mesh(geo, obsidianMat);
    mesh.name = 'z04-static-obsidian';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // =========================================================================
  // DRAW CALL 2: STATIC BRUSHED TITANIUM (Cantilever Truss, Towers, Frames)
  // =========================================================================
  {
    const parts = [];
    // Sculptural asymmetric diagonal cantilever truss beams anchoring the 30ft table
    const trussMain = new THREE.BoxGeometry(6.8, 0.14, 0.42);
    const trussDiag = new THREE.BoxGeometry(3.9, 0.12, 0.36);
    const pedFin = new THREE.BoxGeometry(0.08, 0.66, 1.18);
    const daisTrim = new THREE.BoxGeometry(13.8, 0.04, 0.06);
    const credHeader = new THREE.BoxGeometry(7.9, 0.11, 0.36);
    const credPillar = new THREE.BoxGeometry(0.14, 2.25, 0.28);

    parts.push({ geo: trussMain, matrix: makeMatrix(THREE, 0.35, 0.68, TABLE_Z) });
    parts.push({ geo: trussDiag, matrix: makeMatrix(THREE, 0.35, 0.44, TABLE_Z, 0, 0, 0.19) });
    for (let f = 0; f < 5; f++) {
      parts.push({ geo: pedFin, matrix: makeMatrix(THREE, -2.85 + f * 0.55, 0.46, TABLE_Z) });
    }
    parts.push({ geo: daisTrim, matrix: makeMatrix(THREE, 0, 0.12, 19.22) });
    parts.push({ geo: daisTrim, matrix: makeMatrix(THREE, 0, 0.06, 18.95) });
    // Angled brushed-titanium side trim rails hugging the trapezoidal dais flanks
    const daisSideTrim = new THREE.BoxGeometry(0.06, 0.045, 4.35);
    parts.push({ geo: daisSideTrim, matrix: makeMatrix(THREE, -5.92, 0.12, 21.02, 0, 0.54, 0) });
    parts.push({ geo: daisSideTrim, matrix: makeMatrix(THREE, 5.92, 0.12, 21.02, 0, -0.54, 0) });

    // Architectural brushed-titanium pavilion frame capping the rear luxury walnut screen (Y = 2.38m -> unobstructed skyline above!)
    parts.push({ geo: credHeader, matrix: makeMatrix(THREE, 0, 2.38, 22.84) });
    parts.push({ geo: credHeader, matrix: makeMatrix(THREE, 0, 0.75, 22.84) });
    parts.push({ geo: credPillar, matrix: makeMatrix(THREE, -3.88, 1.25, 22.84) });
    parts.push({ geo: credPillar, matrix: makeMatrix(THREE, 3.88, 1.25, 22.84) });
    // Sculpted recessed holographic emitter ring seated in the center of the 30ft table spine
    const holoEmitterRing = new THREE.CylinderGeometry(0.46, 0.56, 0.09, 6);
    parts.push({ geo: holoEmitterRing, matrix: makeMatrix(THREE, 0, 0.83, TABLE_Z) });
    // Triangular prism architectural fin caps atop the flanking glass-wall posts (Penthouse signature motif!)
    const prismCap = new THREE.ConeGeometry(0.11, 0.22, 3);
    for (const cfg of [
      { x: WB_X, z: WB_Z, a: WB_ANGLE },
      { x: PRESS_X, z: PRESS_Z, a: PRESS_ANGLE },
    ]) {
      const cos = Math.cos(cfg.a);
      const sin = Math.sin(cfg.a);
      parts.push({ geo: prismCap, matrix: makeMatrix(THREE, cfg.x - cos * 1.65, 2.86, cfg.z + sin * 1.65, 0, cfg.a, 0) });
      parts.push({ geo: prismCap, matrix: makeMatrix(THREE, cfg.x + cos * 1.65, 2.86, cfg.z - sin * 1.65, 0, cfg.a, 0) });
    }

    // Teleprompter hydraulic boom uprights, extended confidence-wing arms & cue-sign frame
    const teleLeg = new THREE.BoxGeometry(0.11, 1.18, 0.14);
    const teleCross = new THREE.BoxGeometry(3.38, 0.085, 0.14);
    const teleCueFrame = new THREE.BoxGeometry(1.74, 0.05, 0.14);
    const teleCuePost = new THREE.BoxGeometry(0.055, 0.34, 0.08);
    parts.push({ geo: teleLeg, matrix: makeMatrix(THREE, -0.92, 0.66, TELE_Z + 0.08, 0.18, 0, 0) });
    parts.push({ geo: teleLeg, matrix: makeMatrix(THREE, 0.92, 0.66, TELE_Z + 0.08, 0.18, 0, 0) });
    parts.push({ geo: teleCross, matrix: makeMatrix(THREE, 0, 0.98, TELE_Z + 0.02) });
    parts.push({ geo: teleCueFrame, matrix: makeMatrix(THREE, 0, 2.01, TELE_Z + 0.08) });
    parts.push({ geo: teleCueFrame, matrix: makeMatrix(THREE, 0, 1.75, TELE_Z + 0.08) });
    parts.push({ geo: teleCuePost, matrix: makeMatrix(THREE, -0.84, 1.88, TELE_Z + 0.08) });
    parts.push({ geo: teleCuePost, matrix: makeMatrix(THREE, 0.84, 1.88, TELE_Z + 0.08) });

    // Twin PTZ Broadcast Camera & Key-Light Studio Tripod Towers (West & East)
    const mastGeo = new THREE.CylinderGeometry(0.055, 0.075, 3.35, 8);
    const tripodLeg = new THREE.BoxGeometry(0.055, 1.22, 0.055);
    const tripodCollar = new THREE.CylinderGeometry(0.12, 0.13, 0.14, 10);
    const softboxHousing = new THREE.BoxGeometry(1.12, 0.68, 0.18);
    const barnDoorH = new THREE.BoxGeometry(1.12, 0.03, 0.28);
    const ptzMount = new THREE.CylinderGeometry(0.16, 0.18, 0.10, 10);

    for (const side of [-1, 1]) {
      const tx = side * TOWER_X;
      const yawToCenter = Math.atan2(-tx, -TOWER_Z);
      parts.push({ geo: mastGeo, matrix: makeMatrix(THREE, tx, 1.72, TOWER_Z) });
      parts.push({ geo: tripodCollar, matrix: makeMatrix(THREE, tx, 1.05, TOWER_Z) });
      // 3 properly splayed cinema tripod legs widening DOWNWARD from collar (Y=1.05) to floor feet (Y=0)!
      for (let l = 0; l < 3; l++) {
        const la = (l * Math.PI * 2) / 3 + 0.4;
        const footX = tx + Math.cos(la) * 0.56;
        const footZ = TOWER_Z + Math.sin(la) * 0.56;
        const topVec = new THREE.Vector3(tx + Math.cos(la) * 0.08, 1.04, TOWER_Z + Math.sin(la) * 0.08);
        const botVec = new THREE.Vector3(footX, 0.02, footZ);
        const midVec = topVec.clone().add(botVec).multiplyScalar(0.5);
        const legDir = botVec.clone().sub(topVec).normalize();
        const legQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), legDir);
        const legMat = new THREE.Matrix4().compose(midVec, legQuat, new THREE.Vector3(1, 1, 1));
        parts.push({ geo: tripodLeg, matrix: legMat });
      }
      // PTZ gimbal deck at Y = 2.42
      parts.push({ geo: ptzMount, matrix: makeMatrix(THREE, tx, 2.42, TOWER_Z) });
      // Overhead cinema key-light softbox housing aimed down into the boardroom stage (Y = 3.26)
      parts.push({
        geo: softboxHousing,
        matrix: makeMatrix(THREE, tx, 3.26, TOWER_Z, 0.26, yawToCenter, 0),
      });
      parts.push({
        geo: barnDoorH,
        matrix: makeMatrix(THREE, tx - side * 0.05, 3.60, TOWER_Z - 0.14, 0.05, yawToCenter, 0),
      });
    }

    // Frameless Titanium Floor Clamps & Side Mullions for Whiteboard (East) & Press Wall (West)
    const postGeo = new THREE.BoxGeometry(0.09, 2.42, 0.11);
    const railGeo = new THREE.BoxGeometry(3.36, 0.08, 0.12);
    for (const cfg of [
      { x: WB_X, z: WB_Z, a: WB_ANGLE },
      { x: PRESS_X, z: PRESS_Z, a: PRESS_ANGLE },
    ]) {
      const cos = Math.cos(cfg.a);
      const sin = Math.sin(cfg.a);
      parts.push({ geo: postGeo, matrix: makeMatrix(THREE, cfg.x - cos * 1.65, 1.48, cfg.z + sin * 1.65, 0, cfg.a, 0) });
      parts.push({ geo: postGeo, matrix: makeMatrix(THREE, cfg.x + cos * 1.65, 1.48, cfg.z - sin * 1.65, 0, cfg.a, 0) });
      parts.push({ geo: railGeo, matrix: makeMatrix(THREE, cfg.x, 0.72, cfg.z, 0, cfg.a, 0) });
      parts.push({ geo: railGeo, matrix: makeMatrix(THREE, cfg.x, 2.74, cfg.z, 0, cfg.a, 0) });
    }

    const geo = trackGeo(mergePartGeometries(THREE, parts));
    trussMain.dispose(); trussDiag.dispose(); pedFin.dispose(); daisTrim.dispose(); daisSideTrim.dispose();
    credHeader.dispose(); credPillar.dispose(); holoEmitterRing.dispose(); prismCap.dispose();
    teleLeg.dispose(); teleCross.dispose(); teleCueFrame.dispose(); teleCuePost.dispose();
    mastGeo.dispose(); tripodLeg.dispose(); tripodCollar.dispose(); softboxHousing.dispose(); barnDoorH.dispose();
    ptzMount.dispose(); postGeo.dispose(); railGeo.dispose();

    const mesh = new THREE.Mesh(geo, titaniumMat);
    mesh.name = 'z04-static-titanium';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // =========================================================================
  // DRAW CALL 3: WARM DARK WALNUT LUXURY ACCENTS (Belly Slats & Pavilion Screen)
  // =========================================================================
  {
    const parts = [];
    // Sculpted dark-walnut acoustic slatted underside belly of the 30ft table
    const bellySlat = new THREE.BoxGeometry(8.5, 0.045, 0.14);
    for (let s = -2; s <= 2; s++) {
      parts.push({ geo: bellySlat, matrix: makeMatrix(THREE, 0, 0.75, TABLE_Z + s * 0.26) });
    }
    // Warm luxury architectural walnut louver screen inside the rear titanium pavilion frame (Y = 0.78..2.32m)
    const louverGeo = new THREE.BoxGeometry(0.11, 1.54, 0.18);
    for (let i = -7; i <= 7; i++) {
      parts.push({ geo: louverGeo, matrix: makeMatrix(THREE, i * 0.48, 1.56, 22.84, 0, 0.26, 0) });
    }

    const geo = trackGeo(mergePartGeometries(THREE, parts));
    bellySlat.dispose();
    louverGeo.dispose();

    const mesh = new THREE.Mesh(geo, walnutMat);
    mesh.name = 'z04-static-walnut';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // =========================================================================
  // DRAW CALL 4: EXPOSED COPPER LIQUID-COOLING BUSBARS (Phase 2 Split Core!)
  // =========================================================================
  {
    const parts = [];
    const busbarLong = new THREE.CylinderGeometry(0.036, 0.036, 8.6, 8);
    const manifoldFin = new THREE.BoxGeometry(0.06, 0.14, 0.48);
    const couplerRing = new THREE.CylinderGeometry(0.065, 0.065, 0.09, 8);

    // 4 thick polished copper busbars running the entire 30ft internal trench!
    const offsets = [-0.18, -0.06, 0.06, 0.18];
    for (let i = 0; i < offsets.length; i++) {
      parts.push({
        geo: busbarLong,
        matrix: makeMatrix(THREE, 0, 0.795, TABLE_Z + offsets[i], 0, 0, Math.PI * 0.5),
      });
    }
    // Skived heatsink cross-fins along the 30ft copper core
    for (let x = -4.0; x <= 4.0; x += 0.40) {
      parts.push({ geo: manifoldFin, matrix: makeMatrix(THREE, x, 0.78, TABLE_Z) });
    }
    // Quick-disconnect collars
    for (const cx of [-3.2, -1.1, 1.1, 3.2]) {
      parts.push({ geo: couplerRing, matrix: makeMatrix(THREE, cx, 0.795, TABLE_Z - 0.06, 0, 0, Math.PI * 0.5) });
      parts.push({ geo: couplerRing, matrix: makeMatrix(THREE, cx, 0.795, TABLE_Z + 0.06, 0, 0, Math.PI * 0.5) });
    }
    // Executive Golden Stock-Market Bell perched on the rear obsidian credenza ("$VRDT RING THE BELL!")
    const bellStand = new THREE.CylinderGeometry(0.14, 0.17, 0.05, 10);
    const bellDome = new THREE.CylinderGeometry(0.04, 0.13, 0.19, 10);
    parts.push({ geo: bellStand, matrix: makeMatrix(THREE, -2.85, 0.78, 22.74) });
    parts.push({ geo: bellDome, matrix: makeMatrix(THREE, -2.85, 0.90, 22.74) });

    const geo = trackGeo(mergePartGeometries(THREE, parts));
    busbarLong.dispose();
    manifoldFin.dispose();
    couplerRing.dispose();
    bellStand.dispose();
    bellDome.dispose();

    const mesh = new THREE.Mesh(geo, copperMat);
    mesh.name = 'z04-copper-busbars';
    group.add(mesh);
  }

  // =========================================================================
  // DRAW CALL 5: 30FT CANTILEVERED TABLE LEAVES (InstancedMesh x 2 Leaves!)
  // Splits apart hydraulically in Phase 2 + fractures/tilts on heavy damage!
  // =========================================================================
  const tabletopTex = createTabletopTextures(THREE);
  ownedTextures.push(...tabletopTex.ownedTextures);

  const tableLeafMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tabletopTex.diffuseMap,
    roughnessMap: tabletopTex.roughnessMap,
    roughness: 0.75, // modulated by dark roughnessMap -> ~0.14 glossy obsidian
    metalness: 0.28,
    emissive: 0x3cff58,
    emissiveMap: tabletopTex.emissiveMap,
    emissiveIntensity: 0.75,
  }));

  const tableLeafGeo = trackGeo(buildTableLeafGeometry(THREE, TABLE_LEN, LEAF_THICK, LEAF_DEPTH));
  const tableLeavesMesh = new THREE.InstancedMesh(tableLeafGeo, tableLeafMat, 2);
  tableLeavesMesh.name = 'z04-table-leaves';
  tableLeavesMesh.castShadow = true;
  tableLeavesMesh.receiveShadow = true;
  group.add(tableLeavesMesh);

  // =========================================================================
  // DRAW CALLS 6 & 7: 10 EXECUTIVE PHYSICS CHAIRS (2 InstancedMeshes!)
  // Independent chrome 5-star rolling base + freely spinning leather shell!
  // =========================================================================
  const chairGeos = buildChairGeometries(THREE);
  trackGeo(chairGeos.baseGeo);
  trackGeo(chairGeos.shellGeo);

  const CHAIR_COUNT = 10;
  const chairBasesMesh = new THREE.InstancedMesh(chairGeos.baseGeo, chromeMat, CHAIR_COUNT);
  chairBasesMesh.name = 'z04-chair-bases';
  chairBasesMesh.castShadow = true;
  chairBasesMesh.receiveShadow = true;
  group.add(chairBasesMesh);

  const chairShellsMesh = new THREE.InstancedMesh(chairGeos.shellGeo, leatherMat, CHAIR_COUNT);
  chairShellsMesh.name = 'z04-chair-shells';
  chairShellsMesh.castShadow = true;
  chairShellsMesh.receiveShadow = true;
  group.add(chairShellsMesh);

  // Initial home transforms for all 10 chairs (clear of center teleprompter aisle!)
  const CHAIR_HOMES = [
    // Front West flank (indices 0, 1 -> synced with 'south-chairs-west')
    { x: -4.15, z: 18.08, yaw: 0.16, onDais: false },
    { x: -2.15, z: 18.62, yaw: -0.10, onDais: false },
    // Front East flank (indices 2, 3 -> synced with 'south-chairs-east')
    { x: 2.15, z: 18.62, yaw: 0.12, onDais: false },
    { x: 4.15, z: 18.08, yaw: -0.22, onDais: false },
    // Rear Row (indices 4..7 on dais facing North -Z toward arena)
    { x: -3.60, z: 22.02, yaw: Math.PI + 0.14, onDais: true },
    { x: -1.20, z: 22.08, yaw: Math.PI - 0.08, onDais: true },
    { x: 1.20, z: 22.08, yaw: Math.PI + 0.06, onDais: true },
    { x: 3.60, z: 22.02, yaw: Math.PI - 0.18, onDais: true },
    // Executive Wing End-Caps (indices 8, 9)
    { x: -5.32, z: 20.35, yaw: Math.PI * 0.5 + 0.08, onDais: true },
    { x: 5.32, z: 20.35, yaw: -Math.PI * 0.5 - 0.12, onDais: true },
  ];

  const chairs = CHAIR_HOMES.map((h, idx) => ({
    index: idx,
    homeX: h.x,
    homeZ: h.z,
    homeYaw: h.yaw,
    x: h.x,
    y: h.onDais ? 0.12 : 0.0,
    z: h.z,
    vx: 0,
    vy: 0,
    vz: 0,
    baseYaw: h.yaw,
    baseYawVel: 0,
    shellSpin: 0,
    shellSpinVel: 0,
    tiltX: 0,
    tiltZ: 0,
    tiltVelX: 0,
    tiltVelZ: 0,
    toppled: false,
    sparkAccum: 0,
    blastGrace: 0,
  }));

  // =========================================================================
  // DRAW CALL 8: TWIN LIVE-TRACKING PTZ BROADCAST CAMERA HEADS (Instanced x 2)
  // =========================================================================
  const ptzHeadGeo = trackGeo(buildPtzCameraHeadGeometry(THREE));
  const ptzMat = pickMaterial(materials, ['darkTitanium', 'anodizedObsidian', 'matteCharcoal'], () =>
    trackMat(new THREE.MeshStandardMaterial({
      color: 0x1a1f27,
      roughness: 0.34,
      metalness: 0.72,
    }))
  );
  const ptzCamerasMesh = new THREE.InstancedMesh(ptzHeadGeo, ptzMat, 2);
  ptzCamerasMesh.name = 'z04-ptz-cameras';
  ptzCamerasMesh.castShadow = true;
  group.add(ptzCamerasMesh);

  const ptzState = [
    { x: -TOWER_X, y: 2.58, z: TOWER_Z, yaw: Math.PI, pitch: -0.06, broken: false, droop: 0 },
    { x: TOWER_X, y: 2.58, z: TOWER_Z, yaw: Math.PI, pitch: -0.06, broken: false, droop: 0 },
  ];

  // =========================================================================
  // DRAW CALL 9: TELEPROMPTER TRIPLE-WING GLASS + STUDIO CUE MARQUEE
  // Single merged UV-mapped dynamic CanvasTexture mesh!
  // =========================================================================
  const teleRenderer = createTeleprompterRenderer(THREE, inworldGraphics);
  const teleMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: teleRenderer.texture,
    emissive: 0xffffff,
    emissiveMap: teleRenderer.texture,
    emissiveIntensity: 1.25,
    roughness: 0.10,
    metalness: 0.18,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
  }));

  let teleMesh;
  {
    const parts = [];
    // Main center angled beamsplitter pane (faces North -Z toward Boss!)
    const mainPane = new THREE.PlaneGeometry(1.98, 0.88);
    // Left & right angled confidence monitors
    const wingPane = new THREE.PlaneGeometry(0.76, 0.56);
    // Top backlit studio broadcast cue sign (ON AIR / [APPLAUSE])
    const cueBar = new THREE.PlaneGeometry(1.62, 0.22);

    // Note: rotateY(PI) makes PlaneGeometry (+Z front) face North (-Z)!
    // UV v: 0.22..1.0 maps to top 78% of canvas (teleprompter glass)
    parts.push({
      geo: mainPane,
      matrix: makeMatrix(THREE, 0, 1.34, 0, 0.42, Math.PI, 0),
      uvRect: [0.02, 0.23, 0.98, 0.99],
    });
    parts.push({
      geo: wingPane,
      matrix: makeMatrix(THREE, -1.36, 1.24, -0.18, 0.36, Math.PI - 0.42, 0),
      uvRect: [0.02, 0.23, 0.98, 0.99],
    });
    parts.push({
      geo: wingPane,
      matrix: makeMatrix(THREE, 1.36, 1.24, -0.18, 0.36, Math.PI + 0.42, 0),
      uvRect: [0.02, 0.23, 0.98, 0.99],
    });
    // UV v: 0.0..0.21 maps to bottom 22% of canvas (studio cue marquee!)
    parts.push({
      geo: cueBar,
      matrix: makeMatrix(THREE, 0, 1.88, 0.06, 0.06, Math.PI, 0),
      uvRect: [0.01, 0.01, 0.99, 0.205],
    });

    const geo = trackGeo(mergePartGeometries(THREE, parts));
    mainPane.dispose();
    wingPane.dispose();
    cueBar.dispose();

    teleMesh = new THREE.Mesh(geo, teleMat);
    teleMesh.name = 'z04-teleprompter-and-cue';
    teleMesh.position.set(0, 0, TELE_Z);
    group.add(teleMesh);
  }

  // =========================================================================
  // DRAW CALL 10: FLAT-ORG GLASS WHITEBOARD + KEYPULSE PRESS BACKDROP (1 Mesh!)
  // =========================================================================
  const panelRenderer = createWhiteboardAndPressRenderer(THREE, inworldGraphics);
  const panelMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: panelRenderer.texture,
    emissive: 0xffffff,
    emissiveMap: panelRenderer.texture,
    emissiveIntensity: 0.78,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  }));

  let glassPanelsMesh;
  {
    const parts = [];
    const pane = new THREE.PlaneGeometry(3.22, 1.94);
    // East Flank: Ultra-Flat Org Chart Whiteboard (left half of atlas: u 0..0.5, angled inward!)
    parts.push({
      geo: pane,
      matrix: makeMatrix(THREE, WB_X, 1.73, WB_Z, 0, Math.PI + WB_ANGLE, 0),
      uvRect: [0.0, 0.0, 0.5, 1.0],
    });
    // West Flank: KeyPulse All-Hands Press Backdrop (right half of atlas: u 0.5..1.0, angled inward!)
    parts.push({
      geo: pane,
      matrix: makeMatrix(THREE, PRESS_X, 1.73, PRESS_Z, 0, Math.PI + PRESS_ANGLE, 0),
      uvRect: [0.5, 0.0, 1.0, 1.0],
    });

    const geo = trackGeo(mergePartGeometries(THREE, parts));
    pane.dispose();

    glassPanelsMesh = new THREE.Mesh(geo, panelMat);
    glassPanelsMesh.name = 'z04-whiteboard-and-press';
    group.add(glassPanelsMesh);
  }

  // =========================================================================
  // DRAW CALL 11: DYNAMIC PER-INSTANCE EMISSIVE ACCENTS (InstancedMesh x 24!)
  //   0..9   : 10 Executive Seat Status LEDs (green -> fighting amber -> dark!)
  //   10..11 : 2 Red LIVE Tally LEDs on the tracking PTZ Cameras
  //   12..13 : 2 Cinema Softbox Diffuser Light Panels
  //   14..17 : Cantilever Table Underglow + Dais Edge Pulse Strips
  //   18..21 : Phase 2 Split-Table Heatsink Energy Core Bars (roar in P2!)
  //   22..23 : Whiteboard & Press Wall Top Edge-Light Strips
  // =========================================================================
  const EMISSIVE_COUNT = 24;
  const unitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const emissiveInstMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  }));
  const emissiveMesh = new THREE.InstancedMesh(unitBoxGeo, emissiveInstMat, EMISSIVE_COUNT);
  emissiveMesh.name = 'z04-emissive-accents';
  group.add(emissiveMesh);

  // =========================================================================
  // DRAW CALL 12: DYNAMIC RIGID-BODY PROPS, SHARDS, SPARKS & P2 EMBERS (96 inst!)
  //   0..9   : 10 sleek executive silver laptops on the 30ft table
  //   10..19 : 10 chrome gooseneck boardroom microphones
  //   20..25 : 6 architectural glass water carafes
  //   26..69 : 44 pooled obsidian/glass shatter shards (triggered on impact/destroy)
  //   70..95 : 26 pooled caster sparks & Phase 2 rising cooling embers
  // =========================================================================
  const PROP_COUNT = 26;
  const SHARD_START = 26;
  const SHARD_COUNT = 44;
  const SPARK_START = 70;
  const SPARK_COUNT = 26;
  const TOTAL_DEBRIS = PROP_COUNT + SHARD_COUNT + SPARK_COUNT; // 96

  const debrisGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const debrisMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.65,
  }));
  const debrisMesh = new THREE.InstancedMesh(debrisGeo, debrisMat, TOTAL_DEBRIS);
  debrisMesh.name = 'z04-props-and-debris';
  debrisMesh.castShadow = false;
  debrisMesh.receiveShadow = true;
  group.add(debrisMesh);

  const debrisItems = [];
  for (let i = 0; i < TOTAL_DEBRIS; i++) {
    debrisItems.push({
      active: false,
      kind: i < 10 ? 'laptop' : i < 20 ? 'mic' : i < 26 ? 'carafe' : i < SPARK_START ? 'shard' : 'spark',
      x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      vrx: 0, vry: 0, vrz: 0,
      sx: 0.001, sy: 0.001, sz: 0.001,
      homeX: 0, homeY: 0, homeZ: 0, homeRy: 0,
      settled: true,
      life: 0,
      maxLife: 1,
      colorHex: 0x9aa6b4,
    });
  }

  // Place initial tabletop props neatly at the 10 executive seats
  const seatXsWorld = [-3.8, -2.0, 0.0, 2.0, 3.8];
  for (let i = 0; i < 10; i++) {
    const isFront = i < 5;
    const col = i % 5;
    const px = seatXsWorld[col];
    const pz = TABLE_Z + (isFront ? -0.62 : 0.62);

    // Laptop
    const lap = debrisItems[i];
    lap.active = true;
    lap.homeX = lap.x = px + (isFront ? -0.14 : 0.14);
    lap.homeY = lap.y = TABLE_Y + 0.068;
    lap.homeZ = lap.z = pz;
    lap.homeRy = lap.ry = isFront ? 0.08 : Math.PI - 0.08;
    lap.sx = 0.34; lap.sy = 0.022; lap.sz = 0.24;
    lap.colorHex = 0x7b8896;

    // Gooseneck executive mic base/stem
    const mic = debrisItems[10 + i];
    mic.active = true;
    mic.homeX = mic.x = px + (isFront ? 0.24 : -0.24);
    mic.homeY = mic.y = TABLE_Y + 0.12;
    mic.homeZ = mic.z = pz + (isFront ? 0.12 : -0.12);
    mic.homeRy = mic.ry = 0;
    mic.sx = 0.045; mic.sy = 0.17; mic.sz = 0.045;
    mic.colorHex = 0x262d36;
  }
  // 6 sleek water carafes down the center-flanks
  const carafeXs = [-3.0, -1.0, 1.0, 3.0, -4.1, 4.1];
  for (let i = 0; i < 6; i++) {
    const c = debrisItems[20 + i];
    c.active = true;
    c.homeX = c.x = carafeXs[i];
    c.homeY = c.y = TABLE_Y + 0.14;
    c.homeZ = c.z = TABLE_Z + (i % 2 === 0 ? -0.28 : 0.28);
    c.homeRy = c.ry = i * 0.5;
    c.sx = 0.085; c.sy = 0.22; c.sz = 0.085;
    c.colorHex = 0x8ad9c2;
  }

  // =========================================================================
  // DRAW CALL 13: VOLUMETRIC BROADCAST KEY-LIGHT CONES & P2 TRENCH GLOW
  // Soft Fresnel + axial-feathered GLSL shader — zero hard cone edges!
  // =========================================================================
  const volUniforms = {
    uColor: { value: new THREE.Color(0xffe8c8) },
    uOpacity: { value: 0.085 },
  };
  const volMat = trackMat(new THREE.ShaderMaterial({
    uniforms: volUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        // Smooth radial edge softness (zero harsh silhouette edges!)
        float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
        float edgeSoft = pow(max(0.0, ndv), 2.1);
        // Smooth axial fade from lamp head (v=1) to soft floor falloff (v=0)
        float axialFade = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        float a = uOpacity * edgeSoft * axialFade;
        if (a < 0.002) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  let volMesh;
  {
    const parts = [];
    const coneGeo = new THREE.ConeGeometry(1.9, 4.4, 12, 1, true);
    // Point cinema key-light cones tightly onto our South Boardroom Stage & Teleprompter (strictly R >= 17.2m!)
    for (const side of [-1, 1]) {
      const tx = side * TOWER_X;
      const aimX = side * 3.4;
      const aimZ = 18.0;
      const dx = aimX - tx;
      const dy = 0.6 - 3.22;
      const dz = aimZ - TOWER_Z;
      const mx = tx + dx * 0.5;
      const my = 3.22 + dy * 0.5;
      const mz = TOWER_Z + dz * 0.5;
      const dir = new THREE.Vector3(dx, dy, dz).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(mx, my, mz), q, new THREE.Vector3(1, 1, 1));
      parts.push({ geo: coneGeo, matrix: m });
    }
    // Subtle upward phosphor glow sheet inside the 30ft table's Phase 2 heatsink trench
    const trenchSheet = new THREE.PlaneGeometry(8.6, 0.72);
    parts.push({
      geo: trenchSheet,
      matrix: makeMatrix(THREE, 0, TABLE_Y + 0.08, TABLE_Z, -Math.PI * 0.5, 0, 0),
    });

    const geo = trackGeo(mergePartGeometries(THREE, parts));
    coneGeo.dispose();
    trenchSheet.dispose();

    volMesh = new THREE.Mesh(geo, volMat);
    volMesh.name = 'z04-volumetric-glow';
    group.add(volMesh);
  }

  // =========================================================================
  // DRAW CALL 14: CUSTOM GLSL HOLOGRAPHIC BOARDROOM PRISM PROJECTOR
  // Floating translucent Verdant Silicon hologram over the 30ft conference
  // table: Fresnel rim + phosphor scanlines + hit glitch + Phase 2 vortex!
  // =========================================================================
  const holoUniforms = {
    uTime: { value: 0 },
    uPhase: { value: 0 },
    uGlitch: { value: 0 },
    uSurge: { value: 0 },
    uBroken: { value: 0 },
    uVictory: { value: 0 },
  };
  const holoMat = trackMat(new THREE.ShaderMaterial({
    uniforms: holoUniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      uniform float uGlitch;
      uniform float uBroken;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vec3 p = position;
        // Subtle horizontal holographic glitch jitter on boss damage or broken table
        float glitchAmt = max(uGlitch, uBroken * 0.45);
        float slice = step(0.86, sin(p.y * 28.0 + uTime * 4.0));
        p.x += slice * glitchAmt * 0.16 * sin(uTime * 5.0 + p.y * 12.0);
        // Breathing Phase 2 overclock expansion
        float breath = 1.0 + uPhase * 0.12 * sin(uTime * 6.0 + p.y * 4.0);
        p.xz *= breath;
        vLocalPos = p;
        vec4 worldPos = modelMatrix * vec4(p, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      uniform float uGlitch;
      uniform float uSurge;
      uniform float uBroken;
      uniform float uVictory;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
        float fresnel = pow(max(0.0, 1.0 - ndv), 2.2);
        float scan = 0.58 + 0.42 * sin(vLocalPos.y * 44.0 - uTime * 5.0);
        float band = smoothstep(0.68, 1.0, sin(vLocalPos.y * 8.0 - uTime * 3.2));

        vec3 p1Emerald = vec3(0.24, 0.98, 0.42);
        vec3 goldAccent = vec3(0.95, 0.78, 0.34);
        vec3 p2Cyan = vec3(0.06, 0.96, 0.78);
        vec3 glitchRed = vec3(1.0, 0.18, 0.32);

        vec3 baseCol = mix(p1Emerald, goldAccent, band * 0.45);
        baseCol = mix(baseCol, p2Cyan, uPhase * 0.48);
        baseCol = mix(baseCol, glitchRed, clamp(uGlitch * 0.9, 0.0, 0.92));

        float brokenFlicker = uBroken > 0.5 ? (0.84 + 0.12 * sin(uTime * 3.0)) : 1.0;
        float vicDim = mix(1.0, 0.28, uVictory);
        float intensity = (0.34 + fresnel * 1.15 + uSurge * 0.75 + uPhase * 0.45) * scan * brokenFlicker * vicDim;
        float alpha = clamp((0.18 + fresnel * 0.62 + band * 0.14 + uPhase * 0.15) * brokenFlicker * vicDim, 0.0, 0.88);
        gl_FragColor = vec4(baseCol * intensity, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  }));

  let holoPrismMesh;
  {
    const parts = [];
    // Core geometric equilateral prism octahedron + outer wireframe-like angled hex collar + twin data rings
    const corePrism = new THREE.OctahedronGeometry(0.46, 0);
    const outerTriFrame = new THREE.TorusGeometry(0.76, 0.022, 6, 3);
    const innerWaferRing = new THREE.TorusGeometry(0.62, 0.016, 6, 6);
    const orbitRing = new THREE.TorusGeometry(0.92, 0.014, 6, 18);

    parts.push({ geo: corePrism, matrix: makeMatrix(THREE, 0, 0, 0, 0, 0, 0, 0.92, 1.35, 0.92) });
    parts.push({ geo: outerTriFrame, matrix: makeMatrix(THREE, 0, 0.04, 0, 0, 0, 0) });
    parts.push({ geo: outerTriFrame, matrix: makeMatrix(THREE, 0, -0.04, 0, 0, Math.PI * 0.5, Math.PI) });
    parts.push({ geo: innerWaferRing, matrix: makeMatrix(THREE, 0, 0, 0, Math.PI * 0.5, 0, 0) });
    parts.push({ geo: orbitRing, matrix: makeMatrix(THREE, 0, 0, 0, 1.18, 0.35, 0) });

    const geo = trackGeo(mergePartGeometries(THREE, parts));
    corePrism.dispose(); outerTriFrame.dispose(); innerWaferRing.dispose(); orbitRing.dispose();

    holoPrismMesh = new THREE.Mesh(geo, holoMat);
    holoPrismMesh.name = 'z04-holo-prism';
    holoPrismMesh.position.set(0, 1.56, TABLE_Z);
    group.add(holoPrismMesh);
  }

  // -------------------------------------------------------------------------
  // RUNTIME STATE & SCRATCH ALLOCATIONS (ZERO PER-FRAME GC!)
  // -------------------------------------------------------------------------
  const _mat4 = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _scale = new THREE.Vector3();
  const _color = new THREE.Color();
  const _targetVec = new THREE.Vector3();
  const _upVec = new THREE.Vector3(0, 1, 0);
  const _lookMat = new THREE.Matrix4();

  const runtime = {
    elapsed: 0,
    phase: 1,
    phaseProgress: 0,
    p2ScatterTriggered: false,
    defeatedCount: 0,
    totalEmployees: 10,
    runNumber: 1,
    mode: 'combat',
    empName: '',
    empIndex: -1,
    bossHpRatio: 1,
    stockPrice: 420.69,
    scrollProgress: -1,
    customLines: null,
    speakerName: null,

    // Table fracture & hydraulic split state
    tableSplit: 0,
    tableBroken: false,
    tableTiltRecoil: 0,
    tableTiltVel: 0,
    tableEastSag: 0,

    // Teleprompter & cue sign state
    teleBroken: false,
    teleTiltZ: 0,
    teleTiltX: 0,
    cueLabel: '● ON AIR — WORKLINK',
    cueColor: '#ff2a4b',
    cueTimer: 0,
    teleRedrawAccum: 0,

    // Glass wall fracture states
    wbBroken: false,
    pressBroken: false,
    panelDirty: true,

    // Seat LED statuses ('active' | 'fighting' | 'defeated')
    seatStatus: Array.from({ length: 10 }, () => 'active'),

    // Hologram & unexpected reactive Easter egg telemetry
    holoGlitch: 0,
    holoSurge: 0,
    victoryBlend: 0,
    quorumDissolved: false,
    chairStrikeCooldown: 0,

    // Ring buffer cursors for shards & sparks
    shardCursor: 0,
    sparkCursor: 0,
  };

  // -------------------------------------------------------------------------
  // SPAWNERS FOR SHARDS & SPARKS (Zero allocation!)
  // -------------------------------------------------------------------------
  function spawnShards(cx, cy, cz, count, colorHex, power = 1.0) {
    for (let i = 0; i < count; i++) {
      const slot = SHARD_START + (runtime.shardCursor % SHARD_COUNT);
      runtime.shardCursor++;
      const d = debrisItems[slot];
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + (runtime.elapsed * 3.7 + i * 1.13) % 1.0;
      const spd = (2.4 + ((i * 37) % 10) * 0.42) * power;
      d.active = true;
      d.settled = false;
      d.x = cx + Math.cos(ang) * 0.35;
      d.y = Math.max(0.25, cy + ((i * 19) % 10) * 0.08);
      d.z = cz + Math.sin(ang) * 0.35;
      d.vx = Math.cos(ang) * spd;
      d.vy = (2.6 + ((i * 23) % 10) * 0.35) * Math.min(1.8, power);
      d.vz = Math.sin(ang) * spd - 1.2 * power; // bias slightly into arena view
      d.rx = i * 0.7;
      d.ry = ang;
      d.rz = i * 1.3;
      d.vrx = (i % 2 === 0 ? 1 : -1) * (6 + (i % 5) * 2.2);
      d.vry = (i % 3 === 0 ? 1 : -1) * (5 + (i % 4) * 2.5);
      d.vrz = 4 + (i % 6) * 1.8;
      d.sx = 0.14 + (i % 4) * 0.065;
      d.sy = 0.03 + (i % 3) * 0.018;
      d.sz = 0.12 + (i % 5) * 0.055;
      d.life = 14.0;
      d.maxLife = 14.0;
      d.colorHex = colorHex;
    }
  }

  function spawnSparks(cx, cy, cz, count, colorHex = 0xffe08a, power = 1.0, riseOnly = false) {
    for (let i = 0; i < count; i++) {
      const slot = SPARK_START + (runtime.sparkCursor % SPARK_COUNT);
      runtime.sparkCursor++;
      const d = debrisItems[slot];
      const ang = ((runtime.sparkCursor * 1.6180339) % 1) * Math.PI * 2;
      const spd = (riseOnly ? 0.6 : 3.2 + (i % 5) * 0.9) * power;
      d.active = true;
      d.settled = false;
      d.x = cx + Math.cos(ang) * (riseOnly ? 3.8 * Math.sin(ang * 3) : 0.18);
      d.y = Math.max(0.05, cy);
      d.z = cz + Math.sin(ang) * (riseOnly ? 0.35 : 0.18);
      d.vx = Math.cos(ang) * spd;
      d.vy = riseOnly ? 1.8 + (i % 4) * 0.65 : (2.0 + (i % 4) * 0.85) * power;
      d.vz = Math.sin(ang) * spd;
      d.rx = 0; d.ry = ang; d.rz = 0;
      d.vrx = 8; d.vry = 12; d.vrz = 6;
      d.sx = riseOnly ? 0.05 : 0.035;
      d.sy = riseOnly ? 0.16 : 0.035;
      d.sz = riseOnly ? 0.05 : 0.14;
      d.life = riseOnly ? 1.45 : 0.55 + (i % 4) * 0.12;
      d.maxLife = d.life;
      d.colorHex = colorHex;
    }
  }

  function triggerCueSign(label, durationSec = 4.2, colorHex = '#4cff1a') {
    runtime.cueLabel = label;
    runtime.cueColor = colorHex;
    runtime.cueTimer = Math.max(0.5, durationSec);
    runtime.teleRedrawAccum = 99;
  }

  // -------------------------------------------------------------------------
  // PHYSICS IMPULSE ROUTERS (Chairs & Tabletop Props)
  // -------------------------------------------------------------------------
  function applyBlastToChairsAndProps(ox, oz, radius, power = 1.0, dirX = 0, dirZ = 0) {
    const reach = Math.max(2.0, radius + 2.8);
    const reachSq = reach * reach;

    for (let i = 0; i < CHAIR_COUNT; i++) {
      const ch = chairs[i];
      if (ch.blastGrace > 0) continue; // prevent same-frame multi-prop blast stacking!
      const dx = ch.x - ox;
      const dz = ch.z - oz;
      const dSq = dx * dx + dz * dz;
      if (dSq > reachSq) continue;
      const dist = Math.sqrt(dSq) || 0.1;
      const falloff = 1 - Math.min(1, dist / reach);
      const nx = dx / dist;
      const nz = dz / dist;
      const clampedPow = Math.min(1.6, Math.max(0.2, power));
      const push = (4.4 + 6.8 * falloff) * clampedPow;

      ch.vx += (nx * 0.78 + dirX * 0.35) * push;
      ch.vz += (nz * 0.78 + dirZ * 0.35) * push;
      const horizSpd = Math.hypot(ch.vx, ch.vz);
      if (horizSpd > 11.5) {
        ch.vx = (ch.vx / horizSpd) * 11.5;
        ch.vz = (ch.vz / horizSpd) * 11.5;
      }
      ch.vy = Math.min(3.1, ch.vy + (0.7 + 1.55 * falloff) * clampedPow);
      ch.shellSpinVel = Math.max(-22, Math.min(22, ch.shellSpinVel + (i % 2 === 0 ? 1 : -1) * (9.0 + 9.5 * falloff) * clampedPow));
      ch.baseYawVel = Math.max(-8, Math.min(8, ch.baseYawVel + (i % 2 === 0 ? -1 : 1) * (2.2 + 3.4 * falloff) * clampedPow));
      ch.tiltVelX += nz * 4.6 * falloff * clampedPow;
      ch.tiltVelZ += -nx * 4.6 * falloff * clampedPow;
      ch.blastGrace = 0.10;
      if (clampedPow * falloff > 0.72) {
        ch.toppled = true;
      }
      spawnSparks(ch.x, ch.y + 0.06, ch.z, 3, 0xffd778, Math.min(1.3, clampedPow));
    }

    // Launch nearby tabletop laptops, mics, and water carafes!
    const propReachSq = (radius + 3.8) * (radius + 3.8);
    for (let i = 0; i < PROP_COUNT; i++) {
      const p = debrisItems[i];
      if (!p.active) continue;
      const dx = p.x - ox;
      const dz = p.z - oz;
      const dSq = dx * dx + dz * dz;
      if (dSq > propReachSq) continue;
      const dist = Math.sqrt(dSq) || 0.1;
      const falloff = Math.max(0.2, 1 - dist / (radius + 3.8));
      p.settled = false;
      p.vx += (dx / dist) * (3.2 + 5.0 * falloff) * power + dirX * 2.0 * power;
      p.vz += (dz / dist) * (3.2 + 5.0 * falloff) * power + dirZ * 2.0 * power;
      p.vy += (2.4 + 3.6 * falloff) * Math.min(1.6, power);
      p.vrx += (i % 2 === 0 ? 1 : -1) * (5 + 6 * falloff);
      p.vry += (i % 3 === 0 ? -1 : 1) * (6 + 5 * falloff);
      p.vrz += 4.5 * falloff;
    }
  }

  // -------------------------------------------------------------------------
  // DESTRUCTIBLES (Matches exact canonical IDs in src/arena/arena-layout.js!)
  // -------------------------------------------------------------------------
  const destructibles = [
    {
      id: 'south-boardroom-table',
      x: 0,
      z: 18.8,
      radius: 3.6,
      maxHp: 200,
      hp: 200,
      destroyed: false,
      onDamage(dmg, hitPos, dir) {
        runtime.tableTiltVel += Math.min(1.2, dmg * 0.015);
        const hx = hitPos ? hitPos.x : 0;
        const hz = hitPos ? hitPos.z : TABLE_Z;
        applyBlastToChairsAndProps(hx, hz, 4.6, Math.min(1.4, 0.55 + dmg / 65), dir?.x || 0, dir?.z || 0);
        spawnSparks(hx, TABLE_Y + 0.06, hz, 5, 0x4cff1a, 1.0);
      },
      onDestroy(hitPos, dir) {
        this.destroyed = true;
        runtime.tableBroken = true;
        runtime.tableTiltVel = 1.9;
        const hx = hitPos ? hitPos.x : 2.2;
        const hz = hitPos ? hitPos.z : TABLE_Z;
        applyBlastToChairsAndProps(hx, hz, 7.2, 1.55, dir?.x || 0, dir?.z || -0.5);
        spawnShards(1.8, TABLE_Y + 0.1, TABLE_Z, 16, 0x1a242c, 1.35);
        spawnSparks(1.8, TABLE_Y + 0.1, TABLE_Z, 12, 0x4cff1a, 1.4);
        triggerCueSign('[FACILITIES NOTIFIED]', 5.5, '#ff9d2e');
        if (emit) emit('arena:propDestroyed', { id: this.id, zoneId: 'zone-04-boardroom-stage', kind: 'table' });
      },
    },
    {
      id: 'south-teleprompter',
      x: 0,
      z: TELE_Z,
      radius: 1.4,
      maxHp: 55,
      hp: 55,
      destroyed: false,
      onDamage(dmg) {
        runtime.teleTiltX = Math.min(0.035, runtime.teleTiltX + dmg * 0.0005);
        spawnSparks(0, 1.35, TELE_Z, 4, 0x4cff1a, 0.9);
      },
      onDestroy(hitPos, dir) {
        this.destroyed = true;
        runtime.teleBroken = true;
        // Keep glass seated cleanly inside its optical frame (cracked + glitching, zero frame-clipping!)
        runtime.teleTiltZ = (dir && dir.x >= 0 ? -1 : 1) * 0.045;
        runtime.teleTiltX = 0.04;
        spawnShards(0, 1.35, TELE_Z, 12, 0x9cf7d2, 1.15);
        spawnSparks(0, 1.42, TELE_Z, 10, 0x4cff1a, 1.25);
        triggerCueSign('[OFF THE RECORD]', 6.5, '#ff9d2e');
        if (emit) emit('arena:propDestroyed', { id: this.id, zoneId: 'zone-04-boardroom-stage', kind: 'glass' });
      },
    },
    {
      id: 'south-chairs-west',
      x: -4.2,
      z: 17.4,
      radius: 1.8,
      maxHp: 45,
      hp: 45,
      destroyed: false,
      onDamage(dmg, hitPos, dir) {
        applyBlastToChairsAndProps(-4.0, 18.0, 3.6, Math.min(1.4, 0.65 + dmg / 40), dir?.x || 0, dir?.z || 0);
      },
      onDestroy(hitPos, dir) {
        this.destroyed = true;
        applyBlastToChairsAndProps(-4.0, 18.0, 5.2, 1.5, dir?.x || 0.3, dir?.z || -0.6);
        spawnSparks(-4.0, 0.2, 18.0, 8, 0xffd778, 1.25);
        if (emit) emit('arena:propDestroyed', { id: this.id, zoneId: 'zone-04-boardroom-stage', kind: 'chair' });
      },
    },
    {
      id: 'south-chairs-east',
      x: 4.2,
      z: 17.4,
      radius: 1.8,
      maxHp: 45,
      hp: 45,
      destroyed: false,
      onDamage(dmg, hitPos, dir) {
        applyBlastToChairsAndProps(4.0, 18.0, 3.6, Math.min(1.4, 0.65 + dmg / 40), dir?.x || 0, dir?.z || 0);
      },
      onDestroy(hitPos, dir) {
        this.destroyed = true;
        applyBlastToChairsAndProps(4.0, 18.0, 5.2, 1.5, dir?.x || -0.3, dir?.z || -0.6);
        spawnSparks(4.0, 0.2, 18.0, 8, 0xffd778, 1.25);
        if (emit) emit('arena:propDestroyed', { id: this.id, zoneId: 'zone-04-boardroom-stage', kind: 'chair' });
      },
    },
    // Bonus secondary destructibles for extra spectacle when slamming into the South flanks!
    {
      id: 'south-flat-org-whiteboard',
      x: WB_X,
      z: WB_Z,
      radius: 2.0,
      maxHp: 75,
      hp: 75,
      destroyed: false,
      onDamage() {
        spawnSparks(WB_X, 1.6, WB_Z - 0.3, 4, 0x7effc0, 0.9);
      },
      onDestroy() {
        this.destroyed = true;
        runtime.wbBroken = true;
        runtime.panelDirty = true;
        spawnShards(WB_X, 1.75, WB_Z - 0.3, 16, 0xa8ffe0, 1.25);
        triggerCueSign('[FLAT ORG: FLATTER]', 4.5, '#ff3658');
        if (emit) emit('arena:propDestroyed', { id: this.id, zoneId: 'zone-04-boardroom-stage', kind: 'glass' });
      },
    },
    {
      id: 'south-press-backdrop',
      x: PRESS_X,
      z: PRESS_Z,
      radius: 2.0,
      maxHp: 75,
      hp: 75,
      destroyed: false,
      onDamage() {
        spawnSparks(PRESS_X, 1.6, PRESS_Z - 0.3, 4, 0x4cff1a, 0.9);
      },
      onDestroy() {
        this.destroyed = true;
        runtime.pressBroken = true;
        runtime.panelDirty = true;
        spawnShards(PRESS_X, 1.75, PRESS_Z - 0.3, 14, 0x6bff9e, 1.2);
        if (emit) emit('arena:propDestroyed', { id: this.id, zoneId: 'zone-04-boardroom-stage', kind: 'glass' });
      },
    },
    {
      id: 'south-camera-tower-west',
      x: -TOWER_X,
      z: TOWER_Z,
      radius: 1.3,
      maxHp: 70,
      hp: 70,
      destroyed: false,
      onDamage() {
        spawnSparks(-TOWER_X, 2.5, TOWER_Z, 5, 0xffd778, 0.9);
      },
      onDestroy() {
        this.destroyed = true;
        ptzState[0].broken = true;
        spawnSparks(-TOWER_X, 2.8, TOWER_Z, 12, 0xff5a2b, 1.35);
        triggerCueSign('[CAM 01 SIGNAL LOST]', 4.0, '#ff3b5c');
        if (emit) emit('arena:propDestroyed', { id: this.id, zoneId: 'zone-04-boardroom-stage', kind: 'metal' });
      },
    },
    {
      id: 'south-camera-tower-east',
      x: TOWER_X,
      z: TOWER_Z,
      radius: 1.3,
      maxHp: 70,
      hp: 70,
      destroyed: false,
      onDamage() {
        spawnSparks(TOWER_X, 2.5, TOWER_Z, 5, 0xffd778, 0.9);
      },
      onDestroy() {
        this.destroyed = true;
        ptzState[1].broken = true;
        spawnSparks(TOWER_X, 2.8, TOWER_Z, 12, 0xff5a2b, 1.35);
        triggerCueSign('[CAM 02 SIGNAL LOST]', 4.0, '#ff3b5c');
        if (emit) emit('arena:propDestroyed', { id: this.id, zoneId: 'zone-04-boardroom-stage', kind: 'metal' });
      },
    },
  ];

  // -------------------------------------------------------------------------
  // INSTANCE MATRIX UPDATERS (Pre-allocated scratch, zero GC)
  // -------------------------------------------------------------------------
  function updateTableLeaves(dt) {
    // Smoothly open table leaves in Phase 2 to reveal the roaring copper heatsink trench!
    const targetSplit = runtime.phase === 2 ? 0.44 : runtime.phaseProgress * 0.44;
    runtime.tableSplit += (targetSplit - runtime.tableSplit) * Math.min(1, dt * 4.5);

    // Damped spring recoil on impact
    runtime.tableTiltRecoil += runtime.tableTiltVel * dt;
    runtime.tableTiltVel += (-runtime.tableTiltRecoil * 26.0 - runtime.tableTiltVel * 6.5) * dt;
    if (runtime.tableBroken) {
      runtime.tableEastSag += (0.09 - runtime.tableEastSag) * Math.min(1, dt * 5.0);
    } else {
      runtime.tableEastSag *= Math.max(0, 1 - dt * 5.0);
    }

    const halfGap = LEAF_DEPTH * 0.5 + 0.04 + runtime.tableSplit;

    // Instance 0: North Leaf (facing arena center -Z, seam on its +Z edge)
    _euler.set(runtime.tableTiltRecoil * 0.04, Math.PI, -runtime.tableEastSag);
    _quat.setFromEuler(_euler);
    _pos.set(0, TABLE_Y - runtime.tableEastSag * 1.4, TABLE_Z - halfGap);
    _scale.set(1, 1, 1);
    _mat4.compose(_pos, _quat, _scale);
    tableLeavesMesh.setMatrixAt(0, _mat4);

    // Instance 1: South Leaf (seam on its -Z edge)
    _euler.set(-runtime.tableTiltRecoil * 0.04, 0, runtime.tableEastSag * 0.55);
    _quat.setFromEuler(_euler);
    _pos.set(0, TABLE_Y - runtime.tableEastSag * 0.7, TABLE_Z + halfGap);
    _scale.set(1, 1, 1);
    _mat4.compose(_pos, _quat, _scale);
    tableLeavesMesh.setMatrixAt(1, _mat4);

    tableLeavesMesh.instanceMatrix.needsUpdate = true;

    // Pulse tabletop PCB traces intensely in Phase 2
    const p2Boost = runtime.phase === 2 ? 1.0 : runtime.phaseProgress;
    tableLeafMat.emissiveIntensity = 0.55 + p2Boost * 1.45 + 0.22 * Math.sin(runtime.elapsed * 3.0);
  }

  function updateChairsPhysics(dt, state) {
    const p2 = runtime.phaseProgress;
    const levitating = p2 > 0.18 && p2 < 0.72 && !runtime.p2ScatterTriggered;

    // One-shot dramatic Phase 2 radial shockwave scatter at peak ascension!
    if (p2 >= 0.72 && !runtime.p2ScatterTriggered) {
      runtime.p2ScatterTriggered = true;
      applyBlastToChairsAndProps(0, TABLE_Z - 1.5, 11.5, 1.45, 0, 0.25);
      triggerCueSign('⚡ 135kW SINGULARITY LIVE ⚡', 6.0, '#4cff1a');
    }

    if (runtime.chairStrikeCooldown > 0) {
      runtime.chairStrikeCooldown = Math.max(0, runtime.chairStrikeCooldown - dt);
    }

    let toppledTotal = 0;

    // Gentle proximity bump when Boss or Employee rolls right past a chair
    const bossPos = state && state.bossPos;
    const empPos = state && state.empPos;

    for (let i = 0; i < CHAIR_COUNT; i++) {
      const ch = chairs[i];
      if (ch.blastGrace > 0) ch.blastGrace = Math.max(0, ch.blastGrace - dt);
      if (ch.toppled) toppledTotal++;

      if (levitating) {
        // Eerie telekinetic overclock float & rattle!
        const targetY = 0.65 + 0.18 * Math.sin(runtime.elapsed * 7.0 + i * 1.3);
        ch.y += (targetY - ch.y) * Math.min(1, dt * 6.0);
        ch.shellSpinVel = 9.0 * (i % 2 === 0 ? 1 : -1);
        ch.tiltX = 0.22 * Math.sin(runtime.elapsed * 9.5 + i);
        ch.tiltZ = 0.22 * Math.cos(runtime.elapsed * 8.2 + i);
      } else {
        // Proximity interaction with Boss (radius 1.45m) & Employee (radius 1.05m)
        if (bossPos) {
          const dx = ch.x - bossPos.x;
          const dz = ch.z - bossPos.z;
          const dSq = dx * dx + dz * dz;
          if (dSq < 2.25 && dSq > 0.0001) {
            const d = Math.sqrt(dSq);
            const push = (1.5 - d) * 14.0 * dt;
            ch.vx += (dx / d) * push * 5.2;
            ch.vz += (dz / d) * push * 5.2;
            ch.shellSpinVel += (i % 2 === 0 ? 1 : -1) * push * 9.0;
          }
        }
        if (empPos) {
          const dx = ch.x - empPos.x;
          const dz = ch.z - empPos.z;
          const dSq = dx * dx + dz * dz;
          const chSpeed = Math.hypot(ch.vx, ch.vz);
          // Chair Bowling Strike! A fast-launched executive chair clips the employee!
          if (dSq < 1.45 && chSpeed > 4.0 && runtime.chairStrikeCooldown <= 0) {
            runtime.chairStrikeCooldown = 2.4;
            runtime.holoSurge = Math.min(1.2, runtime.holoSurge + 0.85);
            spawnSparks(ch.x, 0.7, ch.z, 8, 0xe6b84c, 1.25);
            triggerCueSign('[CHAIR BOWLING — STRIKE!]', 3.8, '#e6b84c');
            if (emit) {
              emit('arena:chairStrike', {
                zoneId: 'zone-04-boardroom-stage',
                chairIndex: ch.index,
                x: ch.x,
                z: ch.z,
                speed: chSpeed,
              });
            }
          } else if (dSq < 1.25 && dSq > 0.0001) {
            const d = Math.sqrt(dSq);
            const push = (1.12 - d) * 10.0 * dt;
            ch.vx += (dx / d) * push * 3.8;
            ch.vz += (dz / d) * push * 3.8;
            ch.shellSpinVel += (i % 2 === 0 ? -1 : 1) * push * 6.5;
          }
        }

        // Integrate linear velocity & gravity
        ch.x += ch.vx * dt;
        ch.z += ch.vz * dt;
        ch.vy -= 18.5 * dt;
        ch.y += ch.vy * dt;

        // Ground height: dais (Y = 0.12) vs main penthouse floor (Y = 0)
        const onDais = Math.abs(ch.x) < 7.2 && ch.z > 19.15 && ch.z < 23.0;
        const floorY = onDais ? 0.12 : 0.0;
        if (ch.y <= floorY) {
          ch.y = floorY;
          if (ch.vy < -1.8) {
            ch.vy = -ch.vy * 0.25;
            spawnSparks(ch.x, floorY + 0.04, ch.z, 2, 0xffd778, 0.7);
          } else {
            ch.vy = 0;
          }
        }

        // Rolling caster friction (smooth glide, settles quickly inside combat center!)
        const speed = Math.hypot(ch.vx, ch.vz);
        const rFromCenter = Math.hypot(ch.x, ch.z);
        const drag = rFromCenter < 15.0 ? 3.8 : 2.1;
        const damp = Math.exp(-drag * dt);
        ch.vx *= damp;
        ch.vz *= damp;

        // Caster sparks while skidding fast!
        if (speed > 3.0 && ch.y <= floorY + 0.04) {
          ch.sparkAccum += dt * speed;
          if (ch.sparkAccum > 0.48) {
            ch.sparkAccum = 0;
            spawnSparks(ch.x, floorY + 0.04, ch.z, 1, 0xffe28a, 0.65);
          }
        }

        // Soft containment inside outer glass wall (R = 23.1m) + keep clear of direct table pedestal
        if (rFromCenter > 23.1) {
          const inv = 23.1 / rFromCenter;
          ch.x *= inv;
          ch.z *= inv;
          const nx = -ch.x / 23.1;
          const nz = -ch.z / 23.1;
          const dot = ch.vx * nx + ch.vz * nz;
          if (dot < 0) {
            ch.vx -= 1.45 * dot * nx;
            ch.vz -= 1.45 * dot * nz;
          }
        }

        // Keep out of asymmetric table monolith pedestal core (X in -3.2..-0.3, Z in 19.7..21.0)
        if (ch.x > -3.25 && ch.x < -0.25 && ch.z > 19.65 && ch.z < 21.05) {
          if (ch.z < TABLE_Z) {
            ch.z = 19.64;
            ch.vz = -Math.abs(ch.vz) * 0.5;
          } else {
            ch.z = 21.06;
            ch.vz = Math.abs(ch.vz) * 0.5;
          }
        }

        // Tilt / topple spring recovery or settled side-lay
        if (ch.toppled) {
          const targetTilt = 1.28;
          const curMag = Math.hypot(ch.tiltX, ch.tiltZ);
          if (curMag < 0.05) ch.tiltX = 0.2;
          const scaleT = targetTilt / Math.max(0.05, Math.hypot(ch.tiltX, ch.tiltZ));
          ch.tiltX += (ch.tiltX * scaleT - ch.tiltX) * Math.min(1, dt * 5.0);
          ch.tiltZ += (ch.tiltZ * scaleT - ch.tiltZ) * Math.min(1, dt * 5.0);
        } else {
          ch.tiltX += ch.tiltVelX * dt;
          ch.tiltZ += ch.tiltVelZ * dt;
          ch.tiltVelX += (-ch.tiltX * 22.0 - ch.tiltVelX * 5.0) * dt;
          ch.tiltVelZ += (-ch.tiltZ * 22.0 - ch.tiltVelZ * 5.0) * dt;
          ch.tiltX = Math.max(-0.55, Math.min(0.55, ch.tiltX));
          ch.tiltZ = Math.max(-0.55, Math.min(0.55, ch.tiltZ));
        }
      }

      // Independent swivel rotation of base vs upper leather shell!
      ch.baseYaw += ch.baseYawVel * dt;
      ch.baseYawVel *= Math.exp(-3.4 * dt);
      ch.shellSpin += ch.shellSpinVel * dt;
      ch.shellSpinVel *= Math.exp(-1.45 * dt); // ball-bearing chair keeps spinning long after impact!
    }

    // Chair-to-chair elastic bounce (10 chairs -> 45 cheap pairs!)
    const minDist = 0.86;
    const minDistSq = minDist * minDist;
    for (let i = 0; i < CHAIR_COUNT; i++) {
      const a = chairs[i];
      for (let j = i + 1; j < CHAIR_COUNT; j++) {
        const b = chairs[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDistSq && dSq > 0.00001) {
          const d = Math.sqrt(dSq);
          const nx = dx / d;
          const nz = dz / d;
          const overlap = (minDist - d) * 0.5;
          a.x -= nx * overlap;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.z += nz * overlap;
          const relVn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
          if (relVn < 0) {
            const imp = -relVn * 0.78;
            a.vx -= imp * nx;
            a.vz -= imp * nz;
            b.vx += imp * nx;
            b.vz += imp * nz;
            a.shellSpinVel += imp * 2.2;
            b.shellSpinVel -= imp * 2.2;
          }
        }
      }
    }

    // Write both InstancedMeshes
    for (let i = 0; i < CHAIR_COUNT; i++) {
      const ch = chairs[i];
      const toppleLift = ch.toppled ? 0.24 : 0.0;

      // Base matrix
      _euler.set(ch.tiltX, ch.baseYaw, ch.tiltZ);
      _quat.setFromEuler(_euler);
      _pos.set(ch.x, ch.y + toppleLift, ch.z);
      _scale.set(1, 1, 1);
      _mat4.compose(_pos, _quat, _scale);
      chairBasesMesh.setMatrixAt(i, _mat4);

      // Shell matrix (shares tilt & position, adds independent ball-bearing shellSpin!)
      _euler.set(ch.tiltX, ch.baseYaw + ch.shellSpin, ch.tiltZ);
      _quat.setFromEuler(_euler);
      _mat4.compose(_pos, _quat, _scale);
      chairShellsMesh.setMatrixAt(i, _mat4);
    }

    // Secret Reactive Easter Egg: Dissolving the Boardroom Quorum!
    if (!runtime.quorumDissolved && (toppledTotal >= 8 || (runtime.tableBroken && runtime.teleBroken && runtime.wbBroken))) {
      runtime.quorumDissolved = true;
      runtime.holoSurge = 1.4;
      spawnSparks(0, TABLE_Y + 0.25, TABLE_Z, 18, 0x4cff80, 1.5, true);
      triggerCueSign('[BOARD QUORUM: DISSOLVED]', 6.0, '#e6b84c');
      if (emit) {
        emit('arena:easter_egg_triggered', {
          id: 'boardroom_quorum_dissolved',
          title: 'Hostile Quorum Dissolution',
          zoneId: 'zone-04-boardroom-stage',
        });
      }
    }

    chairBasesMesh.instanceMatrix.needsUpdate = true;
    chairShellsMesh.instanceMatrix.needsUpdate = true;
  }

  function updatePtzCameras(dt, state) {
    const bossPos = (state && state.bossPos) || { x: 0, y: 1.3, z: -2 };
    const empPos = (state && state.empPos) || { x: 0, y: 1.2, z: 6 };
    const isP2Transition = runtime.phaseProgress > 0.08 && runtime.phaseProgress < 0.92;

    for (let i = 0; i < 2; i++) {
      const cam = ptzState[i];
      if (cam.broken) {
        cam.droop += (0.85 - cam.droop) * Math.min(1, dt * 5.0);
        _euler.set(cam.droop, cam.yaw + 0.15 * Math.sin(runtime.elapsed * 14 + i), 0.22 * (i === 0 ? 1 : -1));
        _quat.setFromEuler(_euler);
        _pos.set(cam.x, cam.y, cam.z);
        _scale.set(1, 1, 1);
        _mat4.compose(_pos, _quat, _scale);
        ptzCamerasMesh.setMatrixAt(i, _mat4);
        continue;
      }

      // West camera tracks Boss; East camera tracks current Employee (or Boss in victory / Phase 2 sky!)
      if (isP2Transition) {
        _targetVec.set(
          bossPos.x + Math.sin(runtime.elapsed * 5.5 + i * 3) * 3.0,
          (bossPos.y || 1.2) + 2.8,
          bossPos.z
        );
      } else if (i === 0 || runtime.mode === 'victory' || runtime.mode === 'opening') {
        _targetVec.set(bossPos.x, (bossPos.y || 0) + 1.45, bossPos.z);
      } else {
        _targetVec.set(empPos.x, (empPos.y || 0) + 1.3, empPos.z);
      }

      const dx = _targetVec.x - cam.x;
      const dy = _targetVec.y - cam.y;
      const dz = _targetVec.z - cam.z;
      const horiz = Math.hypot(dx, dz) || 0.001;
      const desiredYaw = Math.atan2(dx, dz);
      const desiredPitch = -Math.atan2(dy, horiz);

      // Smooth motorized PTZ gimbal slew with shortest angular wrap
      let dYaw = desiredYaw - cam.yaw;
      dYaw = Number.isFinite(dYaw) ? dYaw - Math.PI * 2 * Math.round(dYaw / (Math.PI * 2)) : 0;
      cam.yaw += dYaw * Math.min(1, dt * 5.5);
      cam.pitch += (desiredPitch - cam.pitch) * Math.min(1, dt * 5.5);

      _euler.set(cam.pitch, cam.yaw, 0);
      _quat.setFromEuler(_euler);
      _pos.set(cam.x, cam.y, cam.z);
      _scale.set(1, 1, 1);
      _mat4.compose(_pos, _quat, _scale);
      ptzCamerasMesh.setMatrixAt(i, _mat4);
    }

    ptzCamerasMesh.instanceMatrix.needsUpdate = true;
  }

  function updateEmissiveAccents() {
    const t = runtime.elapsed;
    const isP2 = runtime.phase === 2 || runtime.phaseProgress > 0.5;
    const p2 = Math.max(runtime.phase === 2 ? 1 : 0, runtime.phaseProgress);
    const dimFactor = runtime.mode === 'victory' ? 0.14 : Math.max(0.28, 1.0 - (runtime.defeatedCount / Math.max(1, runtime.totalEmployees)) * 0.55);

    // 0..9: 10 Executive Seat Status LED Bars along the 30ft table edges!
    const halfGap = LEAF_DEPTH * 0.5 + 0.04 + runtime.tableSplit;
    for (let i = 0; i < 10; i++) {
      const isFront = i < 5;
      const col = i % 5;
      const sx = seatXsWorld[col];
      const sz = TABLE_Z + (isFront ? -(halfGap + LEAF_DEPTH * 0.48) : (halfGap + LEAF_DEPTH * 0.48));
      const status = runtime.seatStatus[i];

      _pos.set(sx, TABLE_Y + 0.02, sz);
      _quat.identity();
      _scale.set(0.62, 0.022, 0.032);
      _mat4.compose(_pos, _quat, _scale);
      emissiveMesh.setMatrixAt(i, _mat4);

      if (status === 'defeated') {
        _color.setHex(0x0b0f12); // went dark!
      } else if (status === 'fighting') {
        const pulse = 0.75 + 0.25 * Math.sin(t * 3.5);
        _color.setRGB(1.0 * pulse, 0.28 * pulse, 0.12 * pulse);
      } else {
        const g = (0.78 + 0.22 * Math.sin(t * 2.2 + i * 0.6)) * (isP2 ? 1.25 : 0.95);
        _color.setRGB(0.14 * g, 0.95 * g, 0.36 * g);
      }
      emissiveMesh.setColorAt(i, _color);
    }

    // 10..11: Red LIVE Tally LEDs riding directly on top of the 2 tracking PTZ cameras!
    for (let i = 0; i < 2; i++) {
      const cam = ptzState[i];
      _euler.set(cam.broken ? cam.droop : cam.pitch, cam.yaw, 0);
      _quat.setFromEuler(_euler);
      _pos.set(cam.x, cam.y + 0.19, cam.z);
      _scale.set(0.18, 0.038, 0.06);
      _mat4.compose(_pos, _quat, _scale);
      emissiveMesh.setMatrixAt(10 + i, _mat4);

      if (cam.broken) {
        const sos = 0.5 + 0.3 * Math.sin(t * 3.5 + i);
        _color.setRGB(1.0 * sos, 0.08 * sos, 0.08 * sos);
      } else {
        const blink = isP2 ? (0.8 + 0.2 * Math.sin(t * 4 + i)) : (0.75 + 0.25 * Math.sin(t * 3.0));
        _color.setRGB(1.0 * blink, 0.09 * blink, 0.18 * blink);
      }
      emissiveMesh.setColorAt(10 + i, _color);
    }

    // 12..13: Cinema Key-Light Softbox Diffuser Panels on the West & East Towers
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const tx = side * TOWER_X;
      const yawToCenter = Math.atan2(-tx, -TOWER_Z);
      _euler.set(0.28, yawToCenter, 0);
      _quat.setFromEuler(_euler);
      _pos.set(tx - side * 0.04, 3.24, TOWER_Z - 0.10);
      _scale.set(1.02, 0.58, 0.04);
      _mat4.compose(_pos, _quat, _scale);
      emissiveMesh.setMatrixAt(12 + i, _mat4);

      if (ptzState[i].broken) {
        const flick = 0.16 + 0.08 * Math.sin(t * 3 + i * 2);
        _color.setRGB(0.9 * flick, 0.55 * flick, 0.2 * flick);
      } else if (isP2) {
        const surge = 0.85 + 0.15 * Math.sin(t * 3.5 + i);
        _color.setRGB(0.22 * surge, 1.0 * surge, 0.35 * surge);
      } else {
        _color.setRGB(1.0 * dimFactor, 0.93 * dimFactor, 0.82 * dimFactor);
      }
      emissiveMesh.setColorAt(12 + i, _color);
    }

    // 14..17: Cantilever Table Underglow + Dais Front Fiber Trim
    const underCoords = [
      [0, 0.71, TABLE_Z - 0.52, 8.8, 0.025, 0.035],
      [0, 0.71, TABLE_Z + 0.52, 8.8, 0.025, 0.035],
      [0, 0.135, 19.26, 14.2, 0.022, 0.035],
      [0, 0.028, 18.85, 0.07, 0.025, 2.25],
    ];
    for (let k = 0; k < 4; k++) {
      const u = underCoords[k];
      _pos.set(u[0], u[1], u[2]);
      _quat.identity();
      _scale.set(u[3], u[4], u[5]);
      _mat4.compose(_pos, _quat, _scale);
      emissiveMesh.setMatrixAt(14 + k, _mat4);
      const pulse = (0.55 + 0.25 * Math.sin(t * 3.2 + k)) * (isP2 ? 1.45 : dimFactor);
      _color.setRGB(0.12 * pulse, 0.96 * pulse, 0.34 * pulse);
      emissiveMesh.setColorAt(14 + k, _color);
    }

    // 18..21: Phase 2 Roaring Liquid-Cooling Heatsink Energy Bars inside Split Table Core!
    for (let k = 0; k < 4; k++) {
      const zOff = (k - 1.5) * 0.14;
      const coreVis = Math.max(0.05, p2);
      _pos.set(0, 0.815 + p2 * 0.03, TABLE_Z + zOff);
      _quat.identity();
      _scale.set(8.5, 0.024 + p2 * 0.04, 0.045 + p2 * 0.05);
      _mat4.compose(_pos, _quat, _scale);
      emissiveMesh.setMatrixAt(18 + k, _mat4);

      const wave = 0.8 + 0.2 * Math.sin(t * 4 + k * 1.4);
      _color.setRGB(0.08 * coreVis * wave, 1.0 * coreVis * wave, (0.42 + 0.38 * p2) * coreVis * wave);
      emissiveMesh.setColorAt(18 + k, _color);
    }

    // 22..23: Top Edge-Lit Strips for Whiteboard (East) & Press Wall (West)
    const wallSpecs = [
      { x: WB_X, z: WB_Z, a: WB_ANGLE, broken: runtime.wbBroken },
      { x: PRESS_X, z: PRESS_Z, a: PRESS_ANGLE, broken: runtime.pressBroken },
    ];
    for (let k = 0; k < 2; k++) {
      const w = wallSpecs[k];
      _euler.set(0, w.a, 0);
      _quat.setFromEuler(_euler);
      _pos.set(w.x, 2.71, w.z);
      _scale.set(3.26, 0.035, 0.05);
      _mat4.compose(_pos, _quat, _scale);
      emissiveMesh.setMatrixAt(22 + k, _mat4);
      const glow = w.broken
        ? (0.2 + 0.08 * Math.sin(t * 3 + k))
        : (0.68 + 0.18 * Math.sin(t * 2.0 + k)) * dimFactor;
      _color.setRGB(0.18 * glow, 0.96 * glow, 0.42 * glow);
      emissiveMesh.setColorAt(22 + k, _color);
    }

    emissiveMesh.instanceMatrix.needsUpdate = true;
    if (emissiveMesh.instanceColor) emissiveMesh.instanceColor.needsUpdate = true;
  }

  function updateDebrisAndSparks(dt) {
    // Emit rising emerald ionized cooling embers from split table trench in Phase 2!
    if ((runtime.phase === 2 || runtime.phaseProgress > 0.55) && Math.sin(runtime.elapsed * 26) > 0.7) {
      spawnSparks(0, TABLE_Y + 0.08, TABLE_Z, 1, 0x4cff80, 1.0, true);
    }

    for (let i = 0; i < TOTAL_DEBRIS; i++) {
      const d = debrisItems[i];
      if (!d.active) {
        _pos.set(0, -50, 0);
        _quat.identity();
        _scale.set(0.0001, 0.0001, 0.0001);
        _mat4.compose(_pos, _quat, _scale);
        debrisMesh.setMatrixAt(i, _mat4);
        continue;
      }

      const isSpark = d.kind === 'spark';
      const isShard = d.kind === 'shard';

      if (isSpark || isShard) {
        d.life -= dt;
        if (d.life <= 0) {
          d.active = false;
          _pos.set(0, -50, 0);
          _quat.identity();
          _scale.set(0.0001, 0.0001, 0.0001);
          _mat4.compose(_pos, _quat, _scale);
          debrisMesh.setMatrixAt(i, _mat4);
          continue;
        }
      }

      if (!d.settled) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        d.rx += d.vrx * dt;
        d.ry += d.vry * dt;
        d.rz += d.vrz * dt;

        // Rising embers float gently upward; rigid debris falls under gravity
        if (isSpark && d.colorHex === 0x4cff80) {
          d.vx += Math.sin(runtime.elapsed * 4 + i) * 0.4 * dt;
        } else {
          d.vy -= 17.5 * dt;
        }

        const onDais = Math.abs(d.x) < 7.2 && d.z > 19.15 && d.z < 23.0;
        const floorY = (onDais ? 0.12 : 0.0) + d.sy * 0.5;
        if (d.y <= floorY) {
          d.y = floorY;
          if (Math.abs(d.vy) > 1.2) {
            d.vy = -d.vy * 0.34;
            d.vx *= 0.72;
            d.vz *= 0.72;
            d.vrx *= 0.65;
            d.vry *= 0.65;
            d.vrz *= 0.65;
          } else {
            d.vy = 0;
            d.vx *= Math.exp(-5.0 * dt);
            d.vz *= Math.exp(-5.0 * dt);
            d.vrx *= 0.5;
            d.vry *= 0.5;
            d.vrz *= 0.5;
            if (Math.hypot(d.vx, d.vz) < 0.08) {
              d.settled = true;
              d.rx = 0;
              d.rz = 0;
            }
          }
        }
      } else if (i < PROP_COUNT && runtime.tableSplit > 0.05) {
        // Keep intact seated props tracking the widening split table leaves!
        const sign = d.homeZ < TABLE_Z ? -1 : 1;
        d.z = d.homeZ + sign * runtime.tableSplit;
      }

      const fade = isSpark ? Math.max(0.05, d.life / d.maxLife) : isShard && d.life < 2.0 ? d.life * 0.5 : 1.0;
      _pos.set(d.x, d.y, d.z);
      _euler.set(d.rx, d.ry, d.rz);
      _quat.setFromEuler(_euler);
      _scale.set(d.sx * fade, d.sy * fade, d.sz * fade);
      _mat4.compose(_pos, _quat, _scale);
      debrisMesh.setMatrixAt(i, _mat4);
      _color.setHex(d.colorHex);
      debrisMesh.setColorAt(i, _color);
    }

    debrisMesh.instanceMatrix.needsUpdate = true;
    if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;
  }

  function updateAtmosphere(dt = 0.016) {
    const isP2 = runtime.phase === 2 || runtime.phaseProgress > 0.5;
    const p2 = Math.max(runtime.phase === 2 ? 1 : 0, runtime.phaseProgress);
    const brokenTowers = (ptzState[0].broken ? 1 : 0) + (ptzState[1].broken ? 1 : 0);

    if (runtime.mode === 'victory' || runtime.victoryBlend > 0.5) {
      volUniforms.uColor.value.setHex(0x1f3a2a);
      volUniforms.uOpacity.value = 0.03;
    } else if (isP2) {
      volUniforms.uColor.value.setHex(0x4cff38);
      volUniforms.uOpacity.value = 0.14 + 0.06 * p2 + 0.015 * Math.sin(runtime.elapsed * 2.5);
    } else {
      volUniforms.uColor.value.setHex(0xffe8c8);
      volUniforms.uOpacity.value = Math.max(0.02, 0.105 - brokenTowers * 0.04);
    }

    // Subtle teleprompter broken sag (seated cleanly inside optical frame!)
    teleMesh.rotation.z += (runtime.teleTiltZ - teleMesh.rotation.z) * 0.15;
    teleMesh.rotation.x += (runtime.teleTiltX - teleMesh.rotation.x) * 0.15;

    // Drive floating GLSL Holographic Boardroom Prism above the 30ft conference table!
    runtime.holoGlitch = Math.max(0, runtime.holoGlitch - dt * 1.8);
    runtime.holoSurge = Math.max(0, runtime.holoSurge - dt * 1.1);
    holoUniforms.uTime.value = runtime.elapsed;
    holoUniforms.uPhase.value = p2;
    holoUniforms.uGlitch.value = runtime.holoGlitch;
    holoUniforms.uSurge.value = runtime.holoSurge;
    holoUniforms.uBroken.value = runtime.tableBroken ? 1.0 : 0.0;
    holoUniforms.uVictory.value = runtime.mode === 'victory' ? 1.0 : runtime.victoryBlend;

    const targetHoloY = 1.56 + p2 * 0.58 + Math.sin(runtime.elapsed * 2.0) * (0.08 + p2 * 0.05);
    const targetHoloScale = 1.0 + p2 * 0.44 + runtime.holoSurge * 0.18;
    holoPrismMesh.position.set(0, targetHoloY, TABLE_Z);
    holoPrismMesh.scale.setScalar(targetHoloScale);
    holoPrismMesh.rotation.y += dt * (0.55 + p2 * 1.65);
    holoPrismMesh.rotation.z = runtime.tableBroken ? 0.22 + Math.sin(runtime.elapsed * 13) * 0.05 : Math.sin(runtime.elapsed * 0.9) * 0.06;
  }

  // Initial synchronous layout & canvas paint so frame 0 is already AAA poster-ready!
  updateTableLeaves(0.016);
  updateChairsPhysics(0.016, null);
  updatePtzCameras(0.016, null);
  updateEmissiveAccents();
  updateDebrisAndSparks(0.016);
  updateAtmosphere();
  teleRenderer.redraw({
    ...runtime,
    cueFlash: 0,
  });
  panelRenderer.redraw(runtime);
  runtime.panelDirty = false;

  // -------------------------------------------------------------------------
  // CINEMATIC & BROADCAST ANCHORS (Merged into arenaManager.getAnchors())
  // -------------------------------------------------------------------------
  const anchors = {
    boardroomTableCenter: { pos: [0, 1.0, TABLE_Z], lookAt: [0, 1.2, 0] },
    teleprompterStand: { pos: [0, 1.45, TELE_Z], lookAt: [0, 1.5, -19.0] },
    teleprompterClose: { pos: [1.35, 1.62, 15.6], lookAt: [0, 1.32, TELE_Z] },
    boardroomStageHero: { pos: [0, 3.1, 11.2], lookAt: [0, 1.15, TABLE_Z] },
    ptzCameraWest: { pos: [-TOWER_X, 2.58, TOWER_Z], lookAt: [0, 1.4, 0] },
    ptzCameraEast: { pos: [TOWER_X, 2.58, TOWER_Z], lookAt: [0, 1.4, 0] },
    flatOrgWhiteboard: { pos: [4.2, 1.85, 17.5], lookAt: [WB_X, 1.72, WB_Z] },
    pressBackdrop: { pos: [-4.2, 1.85, 17.5], lookAt: [PRESS_X, 1.72, PRESS_Z] },
  };

  // -------------------------------------------------------------------------
  // PUBLIC HOOKS (For @82-@87 Cinematics, @32/@37 Attacks, @14 Camera, @95 QA)
  // -------------------------------------------------------------------------
  const hooks = {
    setTeleprompterMode(mode, payload = {}) {
      const normalized = mode === 'layoff' ? 'opening' : (mode || 'combat');
      runtime.mode = normalized;
      if (payload.speakerName !== undefined) runtime.speakerName = payload.speakerName;
      if (payload.lines !== undefined) runtime.customLines = payload.lines;
      if (typeof payload.scrollProgress === 'number') runtime.scrollProgress = payload.scrollProgress;
      if (teleRenderer.externalDisplay && typeof teleRenderer.externalDisplay.setMode === 'function') {
        try {
          teleRenderer.externalDisplay.setMode(normalized, {
            speakerName: runtime.speakerName || undefined,
            lines: runtime.customLines || undefined,
            progress: runtime.scrollProgress >= 0 ? runtime.scrollProgress : undefined,
          });
        } catch {}
      }
      runtime.teleRedrawAccum = 99;
    },
    setSpeechScroll(progress01) {
      const p = Math.max(0, Math.min(1, progress01));
      runtime.scrollProgress = p;
      if (teleRenderer.externalDisplay && typeof teleRenderer.externalDisplay.setProgress === 'function') {
        try { teleRenderer.externalDisplay.setProgress(p); } catch {}
      }
      runtime.teleRedrawAccum = 99;
    },
    setPhase2Progress(progress01) {
      const p = Math.max(0, Math.min(1, progress01));
      runtime.phaseProgress = p;
      if (p >= 0.5) runtime.phase = 2;
      else if (p <= 0.01) {
        runtime.phase = 1;
        runtime.p2ScatterTriggered = false;
      }
      runtime.panelDirty = true;
      runtime.teleRedrawAccum = 99;
    },
    setDefeatedCount(count) {
      const n = Math.max(0, Math.min(10, Number(count) || 0));
      runtime.defeatedCount = n;
      for (let i = 0; i < 10; i++) {
        if (i < n) runtime.seatStatus[i] = 'defeated';
        else if (i === n && runtime.mode === 'combat') runtime.seatStatus[i] = 'fighting';
        else runtime.seatStatus[i] = 'active';
      }
      runtime.panelDirty = true;
      runtime.teleRedrawAccum = 99;
    },
    setVictoryMode(enabledOrBlend = true) {
      const blend = typeof enabledOrBlend === 'number' ? Math.max(0, Math.min(1, enabledOrBlend)) : (enabledOrBlend ? 1 : 0);
      runtime.victoryBlend = blend;
      if (blend > 0.25) {
        runtime.mode = 'victory';
        runtime.defeatedCount = runtime.totalEmployees;
        for (let i = 0; i < 10; i++) runtime.seatStatus[i] = 'defeated';
        triggerCueSign('CALL ENDED — 0 ATTENDEES', 12.0, '#7b8b9c');
        hooks.setTeleprompterMode('victory');
      } else {
        runtime.mode = 'combat';
      }
      runtime.panelDirty = true;
      runtime.teleRedrawAccum = 99;
    },
    setDefeatMode(enabledOrBlend = true, winnerInfo = {}) {
      const on = typeof enabledOrBlend === 'number' ? enabledOrBlend > 0.25 : Boolean(enabledOrBlend);
      if (on) {
        const name = typeof winnerInfo === 'string' ? winnerInfo : (winnerInfo?.name || runtime.empName || 'NEW CEO');
        const lines = Array.isArray(winnerInfo?.lines) ? winnerInfo.lines : null;
        triggerCueSign(`NEW CHAIR: ${String(name).toUpperCase()}`, 12.0, '#7b83eb');
        hooks.setTeleprompterMode('defeat', { speakerName: name, lines });
      } else {
        runtime.mode = 'combat';
      }
      runtime.panelDirty = true;
      runtime.teleRedrawAccum = 99;
    },
    setHoloGlitch(intensity = 0.85) {
      runtime.holoGlitch = Math.max(runtime.holoGlitch, Math.min(1.5, intensity));
    },
    triggerApplauseSign(label, durationSec = 4.0, colorHex = '#4cff1a') {
      triggerCueSign(label, durationSec, colorHex);
    },
    pulseTableShockwave(originX = 0, originZ = 16.5, power = 1.25) {
      runtime.tableTiltVel += 1.4 * power;
      applyBlastToChairsAndProps(originX, originZ, 8.5, power, 0, 0.35);
    },
    setSeatStatus(index, status) {
      if (index >= 0 && index < 10) {
        runtime.seatStatus[index] = status;
      }
    },
    getChairStates() {
      return chairs.map((c) => ({
        index: c.index,
        x: c.x,
        y: c.y,
        z: c.z,
        speed: Math.hypot(c.vx, c.vz),
        toppled: c.toppled,
      }));
    },
    getStats() {
      let drawCalls = 0;
      let triangles = 0;
      group.traverse((obj) => {
        if (!obj.isMesh || !obj.geometry) return;
        drawCalls++;
        const pos = obj.geometry.attributes.position;
        const idx = obj.geometry.index;
        const baseTris = idx ? idx.count / 3 : pos ? pos.count / 3 : 0;
        const mult = obj.isInstancedMesh ? obj.count : 1;
        triangles += Math.round(baseTris * mult);
      });
      return { id: 'zone-04-boardroom-stage', drawCalls, triangles };
    },
  };

  // -------------------------------------------------------------------------
  // LIFECYCLE CALLBACKS (Unified ArenaZone Plugin Contract)
  // -------------------------------------------------------------------------
  function update(dt, state = {}) {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    runtime.elapsed = typeof state.elapsed === 'number' ? state.elapsed : runtime.elapsed + clampedDt;

    if (typeof state.phase === 'number') runtime.phase = state.phase;
    if (typeof state.phaseProgress === 'number') runtime.phaseProgress = state.phaseProgress;
    if (typeof state.bossHpRatio === 'number') runtime.bossHpRatio = state.bossHpRatio;
    if (typeof state.stockPrice === 'number') runtime.stockPrice = state.stockPrice;
    if (state.mode) runtime.mode = state.mode;
    if (state.empName !== undefined && state.empName !== runtime.empName) {
      runtime.empName = state.empName;
      runtime.teleRedrawAccum = 99;
    }
    if (typeof state.defeatedCount === 'number' && state.defeatedCount !== runtime.defeatedCount) {
      runtime.defeatedCount = state.defeatedCount;
      for (let i = 0; i < 10; i++) {
        if (i < runtime.defeatedCount) runtime.seatStatus[i] = 'defeated';
        else if (i === runtime.defeatedCount && runtime.mode === 'combat') runtime.seatStatus[i] = 'fighting';
        else runtime.seatStatus[i] = 'active';
      }
      runtime.panelDirty = true;
      runtime.teleRedrawAccum = 99;
    }
    if (typeof state.totalEmployees === 'number') runtime.totalEmployees = state.totalEmployees;
    if (typeof state.runNumber === 'number' && state.runNumber !== runtime.runNumber) {
      runtime.runNumber = state.runNumber;
      runtime.panelDirty = true;
    }

    // Update optional @81 external teleprompter canvas if hooked
    if (teleRenderer.externalDisplay && typeof teleRenderer.externalDisplay.update === 'function') {
      try {
        teleRenderer.externalDisplay.update(clampedDt, state);
      } catch {
        // fallback stays active automatically
      }
    }

    // Decay temporary studio cue sign flash back to live default
    if (runtime.cueTimer > 0) {
      runtime.cueTimer -= clampedDt;
      if (runtime.cueTimer <= 0) {
        runtime.cueLabel = runtime.phase === 2 ? '⚡ 135kW OVERCLOCK LIVE ⚡' : '● ON AIR — WORKLINK';
        runtime.cueColor = runtime.phase === 2 ? '#4cff1a' : '#ff2a4b';
        runtime.teleRedrawAccum = 99;
      }
    }

    updateTableLeaves(clampedDt);
    updateChairsPhysics(clampedDt, state);
    updatePtzCameras(clampedDt, state);
    updateEmissiveAccents();
    updateDebrisAndSparks(clampedDt);
    updateAtmosphere(clampedDt);

    // Throttle live teleprompter canvas redraw to ~12Hz for ultra-low CPU cost
    runtime.teleRedrawAccum += clampedDt;
    // In a plain fight only the ON AIR sign breathes slowly: four times a second looks the same as twelve
    const teleCalm = runtime.phase !== 2 && runtime.cueTimer <= 0 && !runtime.teleBroken && !['opening', 'layoff', 'menu'].includes(runtime.mode);
    if (runtime.teleRedrawAccum >= (teleCalm ? 0.25 : 0.12)) {
      runtime.teleRedrawAccum = 0;
      teleRenderer.redraw({
        ...runtime,
        destroyed: runtime.teleBroken,
        cueFlash: runtime.cueTimer,
      });
    }

    if (runtime.panelDirty) {
      runtime.panelDirty = false;
      runtime.panelPhase = runtime.phase;
      panelRenderer.redraw(runtime);
    }
  }

  function onPhaseChange(phase, progress = phase === 2 ? 1 : 0) {
    // Called for every picture of the change: the big wall only shows which form it is, the teleprompter has its own beat
    if (runtime.panelPhase !== phase) {
      runtime.panelPhase = phase;
      runtime.panelDirty = true;
      runtime.teleRedrawAccum = 99;
    }
    runtime.phase = phase;
    runtime.phaseProgress = progress;
    if (phase === 2) {
      triggerCueSign('⚡ 135kW OVERCLOCK LIVE ⚡', 5.0, '#4cff1a');
    }
  }

  function onEmployeeArrive(empInfo = {}) {
    if (empInfo.name) runtime.empName = empInfo.name;
    const idx = typeof empInfo.index === 'number' ? empInfo.index : runtime.defeatedCount;
    runtime.empIndex = idx;
    for (let i = 0; i < 10; i++) {
      if (i < runtime.defeatedCount) runtime.seatStatus[i] = 'defeated';
      else if (i === idx) runtime.seatStatus[i] = 'fighting';
      else runtime.seatStatus[i] = 'active';
    }
    triggerCueSign(`[REVIEW: ${(empInfo.name || 'STAFF').toUpperCase()}]`, 3.6, '#e6b84c');
    runtime.teleRedrawAccum = 99;
  }

  function onEmployeeDefeated(empInfo = {}, defeatedCount = runtime.defeatedCount + 1) {
    runtime.defeatedCount = defeatedCount;
    const idx = typeof empInfo.index === 'number' ? empInfo.index : defeatedCount - 1;
    if (idx >= 0 && idx < 10) {
      runtime.seatStatus[idx] = 'defeated';
    }
    runtime.panelDirty = true;
    runtime.holoSurge = 1.25;
    const cues = [
      '[APPLAUSE — STOCK +4.2%]',
      '[HOLD FOR INVESTORS]',
      '[THE MORE YOU CUT...]',
      '[SEVERANCE DELIVERED]',
      '[SYNERGY ACHIEVED]',
    ];
    triggerCueSign(cues[defeatedCount % cues.length], 4.2, '#4cff1a');
  }

  function onImpact(evt = {}) {
    const x = typeof evt.x === 'number' ? evt.x : 0;
    const z = typeof evt.z === 'number' ? evt.z : 0;
    const radius = typeof evt.radius === 'number' ? evt.radius : 4.0;
    const power = typeof evt.power === 'number' ? evt.power : 1.0;

    // Only disturb Zone 04 when impact reaches the South hemisphere (Z > 9m) or is a room-wide quake!
    const isRoomQuake = radius >= 12.0 || evt.kind === 'quake' || evt.kind === 'supernova';
    if (!isRoomQuake && z + radius < 13.5) return;

    const scaledPower = isRoomQuake ? Math.min(1.3, power * 0.85) : power;
    applyBlastToChairsAndProps(x, z, radius, scaledPower, evt.dirX || 0, evt.dirZ || 0);
    runtime.tableTiltVel += Math.min(1.4, scaledPower * 0.55);

    // Route impact damage into our bonus flank destructibles (and primary ones if not pre-handled)
    const impactDmg = evt.damage > 0 ? evt.damage : 28 * power;
    if (impactDmg > 0) {
      const startIdx = evt.destructiblesHandled ? 4 : 0;
      for (let i = startIdx; i < destructibles.length; i++) {
        const d = destructibles[i];
        if (d.destroyed) continue;
        // Primary 4 IDs (0..3) are mirrored by arena-manager's simArena; avoid double damage if caller already routed
        if (i < 4 && !evt.damage) continue;
        const dist = Math.hypot(d.x - x, d.z - z);
        if (dist <= radius + d.radius) {
          d.hp = Math.max(0, d.hp - impactDmg);
          if (d.hp <= 0) {
            d.onDestroy({ x, y: evt.y || 0.8, z }, { x: evt.dirX || 0, z: evt.dirZ || 0 });
          } else {
            d.onDamage(impactDmg, { x, y: evt.y || 0.8, z }, { x: evt.dirX || 0, z: evt.dirZ || 0 });
          }
        }
      }
    }
  }

  function onBossHit(dmg = 10) {
    runtime.holoGlitch = Math.min(1.2, runtime.holoGlitch + 0.55 + dmg * 0.006);
    if (dmg >= 18) {
      triggerCueSign('[PR: KEY-MAN VOLATILITY]', 2.8, '#ffaa33');
    }
  }

  function onRunChange(runNumber = 1) {
    runtime.runNumber = runNumber;
    runtime.panelDirty = true;
    runtime.teleRedrawAccum = 99;
  }

  function reset(opts = {}) {
    if (typeof opts.runNumber === 'number') runtime.runNumber = opts.runNumber;
    runtime.phase = 1;
    runtime.phaseProgress = 0;
    runtime.p2ScatterTriggered = false;
    runtime.tableSplit = 0;
    runtime.tableTiltRecoil = 0;
    runtime.tableTiltVel = 0;
    runtime.scrollProgress = -1;
    runtime.customLines = null;
    runtime.speakerName = null;
    runtime.cueTimer = 0;
    runtime.cueLabel = '● ON AIR — WORKLINK';
    runtime.cueColor = '#ff2a4b';
    runtime.holoGlitch = 0;
    runtime.holoSurge = 0;
    runtime.victoryBlend = 0;
    runtime.chairStrikeCooldown = 0;

    if (!opts.keepScars) {
      runtime.quorumDissolved = false;
      runtime.defeatedCount = 0;
      runtime.tableBroken = false;
      runtime.tableEastSag = 0;
      runtime.teleBroken = false;
      runtime.teleTiltZ = 0;
      runtime.teleTiltX = 0;
      runtime.wbBroken = false;
      runtime.pressBroken = false;
      for (let i = 0; i < 10; i++) runtime.seatStatus[i] = 'active';
      for (let i = 0; i < 2; i++) {
        ptzState[i].broken = false;
        ptzState[i].droop = 0;
      }
      for (let i = 0; i < destructibles.length; i++) {
        destructibles[i].hp = destructibles[i].maxHp;
        destructibles[i].destroyed = false;
      }
      for (let i = 0; i < CHAIR_COUNT; i++) {
        const ch = chairs[i];
        const h = CHAIR_HOMES[i];
        ch.x = h.x; ch.z = h.z; ch.y = h.onDais ? 0.12 : 0.0;
        ch.vx = ch.vy = ch.vz = 0;
        ch.baseYaw = h.yaw; ch.baseYawVel = 0;
        ch.shellSpin = 0; ch.shellSpinVel = 0;
        ch.tiltX = ch.tiltZ = ch.tiltVelX = ch.tiltVelZ = 0;
        ch.toppled = false;
      }
      for (let i = 0; i < TOTAL_DEBRIS; i++) {
        const d = debrisItems[i];
        if (i < PROP_COUNT) {
          d.active = true;
          d.settled = true;
          d.x = d.homeX; d.y = d.homeY; d.z = d.homeZ;
          d.rx = 0; d.ry = d.homeRy; d.rz = 0;
          d.vx = d.vy = d.vz = d.vrx = d.vry = d.vrz = 0;
        } else {
          d.active = false;
          d.life = 0;
        }
      }
    }

    runtime.panelDirty = true;
    runtime.teleRedrawAccum = 99;
    update(0.016, { phase: 1, phaseProgress: 0, defeatedCount: runtime.defeatedCount, runNumber: runtime.runNumber });
  }

  function dispose() {
    for (let i = 0; i < ownedGeometries.length; i++) ownedGeometries[i].dispose();
    for (let i = 0; i < ownedMaterials.length; i++) ownedMaterials[i].dispose();
    for (let i = 0; i < ownedTextures.length; i++) ownedTextures[i].dispose();
    teleRenderer.dispose();
    panelRenderer.dispose();
  }

  return {
    id: 'zone-04-boardroom-stage',
    group,
    destructibles,
    anchors,
    hooks,
    // Convenience top-level aliases matching sibling zones (@71, @72, @73)
    setPhase2Progress: hooks.setPhase2Progress,
    setDefeatedCount: hooks.setDefeatedCount,
    setVictoryMode: hooks.setVictoryMode,
    setDefeatMode: hooks.setDefeatMode,
    setTeleprompterMode: hooks.setTeleprompterMode,
    setSpeechScroll: hooks.setSpeechScroll,
    triggerApplauseSign: hooks.triggerApplauseSign,
    pulseTableShockwave: hooks.pulseTableShockwave,
    getStats: hooks.getStats,
    update,
    onPhaseChange,
    onEmployeeArrive,
    onEmployeeDefeated,
    onImpact,
    onBossHit,
    onRunChange,
    reset,
    dispose,
  };
}

export default createZone;
