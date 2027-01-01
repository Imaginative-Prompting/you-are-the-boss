/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * 3D North Arena-Screen WorkLink Jumbotron LED Wall (`src/render/jumbotron-wall.js`)
 * Owner: Session 2 (Art & Cinematics Director)
 *
 * Monumental curved 14.2m x 6.2m architectural LED wall mounted on the North wall of
 * The Prism Penthouse (Z = -21.95, Y = 5.85..12.05, cleanly above Zone 01 Exec Desk &
 * Jacket Vault and anchored below Zone 05 ceiling soffit).
 *
 * Composites GPU-directly (zero readPixels stalls):
 *   1) Live secondary cinematic broadcastCamera RenderTarget (@12 / @14) in the 72% left stage
 *   2) Pixel-accurate 1:1 dark-mode WorkLink meeting chrome (@75 / @76 / @77 + rich built-in
 *      fallbacks) in the top control bar, 28% right participant tile grid, and live chat ticker
 *   3) Full Victory ("You're the only one here.") and Defeat Takeover states + P2 overclock glitch!
 *
 * Budget: 4 draw calls, ~1,100 triangles, 0 extra Three.js lights. Native ESM (.js).
 */

import * as THREE from 'three';

const DEFAULT_ROSTER = [
  { id: 'emp-01-devon', name: 'Devon Park', initials: 'DP', hue: 176 },
  { id: 'emp-02-chloe', name: 'Chloe Bennett', initials: 'CB', hue: 340 },
  { id: 'emp-03-marcus', name: 'Marcus Vance', initials: 'MV', hue: 42 },
  { id: 'emp-04-priya', name: 'Priya Nair', initials: 'PN', hue: 199 },
  { id: 'emp-05-toby', name: 'Toby Brooks', initials: 'TB', hue: 256 },
  { id: 'emp-06-elena', name: 'Elena Novak', initials: 'EN', hue: 158 },
  { id: 'emp-07-darius', name: 'Darius Grant', initials: 'DG', hue: 348 },
  { id: 'emp-08-sora', name: 'Sora Takahashi', initials: 'ST', hue: 270 },
  { id: 'emp-09-gideon', name: 'Gideon Shaw', initials: 'GS', hue: 38 },
  { id: 'emp-10-maren', name: 'Maren Lindqvist', initials: 'ML', hue: 48 },
];

const CHROME_W = 1024;
const CHROME_H = 448;

// Normalized UV bounds of the live 3D broadcast camera stage inside the 1024x448 WorkLink canvas
// (top bar = 44px, left margin = 10px, stage width = 716px, bottom ticker = 42px)
const STAGE_PX = Object.freeze({
  x: 10,
  y: 52,
  w: 716,
  h: 386,
});

const STAGE_UV = Object.freeze({
  minX: STAGE_PX.x / CHROME_W,
  maxX: (STAGE_PX.x + STAGE_PX.w) / CHROME_W,
  // Canvas Y=0 is top -> WebGL UV v=1 is top
  minY: 1.0 - (STAGE_PX.y + STAGE_PX.h) / CHROME_H,
  maxY: 1.0 - STAGE_PX.y / CHROME_H,
});

const JUMBOTRON_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const JUMBOTRON_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uChromeTex;
  uniform sampler2D uBroadcastTex;
  uniform float uHasBroadcast;
  uniform float uTime;
  uniform float uPhase2;
  uniform float uGlitch;
  uniform float uImpactFlash;
  uniform float uSoloMode;
  uniform vec4 uStageUv; // (minX, minY, maxX, maxY)

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  void main() {
    vec2 uv = vUv;

    // Subtle Phase 2 / impact horizontal LED scan glitch
    float glitchAmt = uGlitch * 0.022;
    if (glitchAmt > 0.0005) {
      float band = floor(uv.y * 28.0 + uTime * 1.5); // the bands scroll, they no longer jump 22 times a second
      float n = hash11(band);
      if (n > 0.72) {
        uv.x += (n - 0.86) * glitchAmt * 3.2;
      }
    }

    vec4 chrome = texture2D(uChromeTex, clamp(uv, 0.001, 0.999));

    // Check if inside the 72% live broadcast stage cutout
    bool inStage =
      uv.x >= uStageUv.x && uv.x <= uStageUv.z &&
      uv.y >= uStageUv.y && uv.y <= uStageUv.w;

    vec3 stageColor = vec3(0.055, 0.065, 0.075);
    if (inStage && uSoloMode < 0.5) {
      vec2 sUv = vec2(
        (uv.x - uStageUv.x) / max(0.001, uStageUv.z - uStageUv.x),
        (uv.y - uStageUv.y) / max(0.001, uStageUv.w - uStageUv.y)
      );

      if (uHasBroadcast > 0.5) {
        // Subtle RGB chromatic split during P2 / impact glitch
        float ca = glitchAmt * 0.65;
        float r = texture2D(uBroadcastTex, clamp(sUv + vec2(ca, 0.0), 0.002, 0.998)).r;
        float g = texture2D(uBroadcastTex, clamp(sUv, 0.002, 0.998)).g;
        float b = texture2D(uBroadcastTex, clamp(sUv - vec2(ca, 0.0), 0.002, 0.998)).b;
        stageColor = vec3(r, g, b);
        // Subtle broadcast contrast punch & gentle edge vignette
        vec2 dv = sUv - 0.5;
        float vig = 1.0 - dot(dv, dv) * 0.38;
        stageColor *= vig * 1.06;
      } else {
        // Stylish live-signal standby fallback grid (never flat black/pink!)
        vec2 grid = abs(fract(sUv * vec2(16.0, 9.0) - 0.5) - 0.5) / 0.04;
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);
        float sweep = 0.5 + 0.5 * sin(sUv.y * 12.0 - uTime * 2.5);
        stageColor = vec3(0.04, 0.08, 0.06) + vec3(0.05, 0.28, 0.12) * line * 0.45 + vec3(0.0, 0.08, 0.04) * sweep;
      }
    }

    // Composite WorkLink chrome over live broadcast stage using chrome alpha
    vec3 col = mix(stageColor, chrome.rgb, chrome.a);

    // Physical stadium LED micro-pitch & horizontal scanline texture
    // The fine lines fade out where they are finer than a pixel, otherwise they shimmer when the camera moves
    float scanY = 1.0 - 0.035 * clamp(1.0 - fwidth(vUv.y) * 448.0, 0.0, 1.0) * (1.0 - sin(vUv.y * 448.0 * 3.14159));
    float pitchX = 1.0 - 0.02 * clamp(1.0 - fwidth(vUv.x) * 1024.0, 0.0, 1.0) * (1.0 - sin(vUv.x * 1024.0 * 3.14159));
    col *= scanY * pitchX;

    // Phase 2 emerald overdrive rim tint + impact flash
    float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float edgeGlow = smoothstep(0.05, 0.0, edgeDist);
    vec3 p2Tint = vec3(0.18, 1.0, 0.52);
    col += p2Tint * edgeGlow * (0.06 + uPhase2 * 0.28);
    col += mix(vec3(0.25, 1.0, 0.45), vec3(1.0, 0.95, 0.8), 0.35) * uImpactFlash * 0.28;

    // Subtle glass-panel Fresnel reflection so it feels physically mounted in the penthouse
    float fresnel = pow(1.0 - max(dot(normalize(vWorldNormal), normalize(vViewDir)), 0.0), 3.0);
    vec3 reflectTint = mix(vec3(0.12, 0.18, 0.22), vec3(0.08, 0.36, 0.22), uPhase2);
    col += reflectTint * fresnel * 0.35;

    // Gentle brightness boost so the LED wall reads crisply under ACES Filmic without blowing bloom
    float gain = mix(1.12, 0.78, uSoloMode);
    gl_FragColor = vec4(col * gain, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createCurvedPanelGeometry(width, height, curveRadius, segX = 28, segY = 2) {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const theta = x / curveRadius;
    const cx = Math.sin(theta) * curveRadius;
    const cz = (1.0 - Math.cos(theta)) * curveRadius; // curves gently forward (+Z) at edges toward arena!
    pos.setX(i, cx);
    pos.setZ(i, cz);
  }
  geo.computeVertexNormals();
  return geo;
}

function createCurvedFrameBoxGeometry(width, height, depth, curveRadius, segX = 28) {
  const geo = new THREE.BoxGeometry(width, height, depth, segX, 1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const theta = x / curveRadius;
    const cx = Math.sin(theta) * (curveRadius - z);
    const cz = (1.0 - Math.cos(theta)) * curveRadius + z * Math.cos(theta);
    pos.setX(i, cx);
    pos.setZ(i, cz);
  }
  geo.computeVertexNormals();
  return geo;
}

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Create the 3D North Pokemon-Stadium WorkLink Jumbotron Wall.
 * @param {object} [opts]
 * @param {number} [opts.width=14.2]
 * @param {number} [opts.height=6.2]
 * @param {number} [opts.curveRadius=26.0]
 * @param {[number, number, number]} [opts.position=[0, 8.95, -21.95]]
 * @param {THREE.Texture|null} [opts.broadcastTexture]
 * @param {object|null} [opts.worklinkShell] Optional @75 WorkLinkShell
 * @param {object|null} [opts.meetingTiles]  Optional @76 MeetingTilesController
 * @param {object|null} [opts.meetingChat]   Optional @77 MeetingChatController
 */
export function createJumbotronWall(opts = {}) {
  const width = opts.width ?? 14.2;
  const height = opts.height ?? 6.2;
  const curveRadius = opts.curveRadius ?? 26.0;
  const position = opts.position ?? [0, 8.95, -21.95];

  const group = new THREE.Group();
  group.name = 'WorkLinkJumbotronWall';
  group.position.set(position[0], position[1], position[2]);

  // 1. Offscreen 2D canvas for crisp 1:1 WorkLink Dark-Mode Chrome (top bar + right tiles + chat)
  const chromeCanvas = document.createElement('canvas');
  chromeCanvas.width = CHROME_W;
  chromeCanvas.height = CHROME_H;
  const chromeCtx = chromeCanvas.getContext('2d');

  const chromeTex = new THREE.CanvasTexture(chromeCanvas);
  chromeTex.colorSpace = THREE.SRGBColorSpace;
  chromeTex.minFilter = THREE.LinearMipmapLinearFilter;
  chromeTex.magFilter = THREE.LinearFilter;
  chromeTex.generateMipmaps = true;
  chromeTex.anisotropy = 8;

  // Placeholder 1x1 black texture until live broadcast RenderTarget binds
  const dummyBroadcast = new THREE.DataTexture(new Uint8Array([10, 14, 16, 255]), 1, 1);
  dummyBroadcast.needsUpdate = true;

  // 2. Curved obsidian-titanium architectural chassis (1 draw call)
  const chassisGeo = createCurvedFrameBoxGeometry(width + 0.52, height + 0.52, 0.34, curveRadius, 28);
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x15191f,
    metalness: 0.85,
    roughness: 0.28,
  });
  const chassisMesh = new THREE.Mesh(chassisGeo, chassisMat);
  chassisMesh.position.z = -0.19;
  chassisMesh.castShadow = false;
  chassisMesh.receiveShadow = false;
  group.add(chassisMesh);

  // 3. Top & bottom glowing emerald accent trims (1 draw call via merged/single curved bar pair)
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x0b1610,
    emissive: new THREE.Color(0x36e618),
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.4,
  });
  const topTrimGeo = createCurvedFrameBoxGeometry(width + 0.46, 0.085, 0.09, curveRadius, 24);
  const topTrim = new THREE.Mesh(topTrimGeo, trimMat);
  topTrim.position.set(0, height * 0.5 + 0.25, 0.0);
  group.add(topTrim);

  const botTrim = new THREE.Mesh(topTrimGeo, trimMat);
  botTrim.position.set(0, -(height * 0.5 + 0.25), 0.0);
  group.add(botTrim);

  // 4. Curved Live LED Screen Surface (1 draw call — custom GLSL shader)
  const screenGeo = createCurvedPanelGeometry(width, height, curveRadius, 28, 2);
  const screenUniforms = {
    uChromeTex: { value: chromeTex },
    uBroadcastTex: { value: opts.broadcastTexture || dummyBroadcast },
    uHasBroadcast: { value: opts.broadcastTexture ? 1.0 : 0.0 },
    uTime: { value: 0.0 },
    uPhase2: { value: 0.0 },
    uGlitch: { value: 0.0 },
    uImpactFlash: { value: 0.0 },
    uSoloMode: { value: 0.0 },
    uStageUv: { value: new THREE.Vector4(STAGE_UV.minX, STAGE_UV.minY, STAGE_UV.maxX, STAGE_UV.maxY) },
  };
  const screenMat = new THREE.ShaderMaterial({
    vertexShader: JUMBOTRON_VERTEX_SHADER,
    fragmentShader: JUMBOTRON_FRAGMENT_SHADER,
    uniforms: screenUniforms,
    toneMapped: true,
  });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = 0.02;
  screenMesh.name = 'WorkLinkJumbotronScreen';
  group.add(screenMesh);

  // Internal runtime state
  let worklinkShell = opts.worklinkShell || null;
  let meetingTiles = opts.meetingTiles || null;
  let meetingChat = opts.meetingChat || null;

  let elapsed = 0;
  let redrawAccum = 99; // force immediate draw on frame 0
  let phase2Target = 0;
  let phase2Current = 0;
  let glitchTimer = 0;
  let impactFlash = 0;
  let flashShown = 0; // swells over a few pictures
  let soloMode = false;
  let takeoverInfo = null; // { name, role, quote }
  let meetingTitle = 'All-Hands: Strategic Restructuring';
  let activeCamLabel = 'CAM 01 · HERO LOW';
  let activeSpeakerId = 'boss';
  let activeFighterId = 'emp-01-devon';
  let nextUpId = 'emp-02-chloe';
  let defeatedIds = new Set();
  let bannerText = '';
  let bannerTimer = 0;
  let stockPrice = 420.69;
  let stockDelta = '+4.2%';
  let recentChats = [
    { sender: 'Priya Nair', time: '09:01', text: 'Did he just invite all 10,000 of us to a 15-minute sync?' },
    { sender: 'Toby Brooks', time: '09:01', text: 'Notice there are still no numbers on the Y-axis.' },
  ];

  function drawTopBar(ctx, aliveCount) {
    // 1:1 WorkLink dark-mode top bar (#1f1f1f)
    ctx.fillStyle = '#1f1f1f';
    ctx.fillRect(0, 0, CHROME_W, 44);
    ctx.fillStyle = '#333333';
    ctx.fillRect(0, 43, CHROME_W, 1);

    // Left: WorkLink geometric prism-link icon + Title + Shield + Timer
    ctx.save();
    ctx.translate(16, 12);
    ctx.fillStyle = '#6264a7';
    drawRoundedRect(ctx, 0, 0, 20, 20, 4);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.lineTo(16, 15);
    ctx.lineTo(4, 15);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 13px Inter, -apple-system, sans-serif';
    ctx.fillText(meetingTitle, 44, 21);

    // Live recording red dot + timer
    const recPulse = 0.65 + 0.35 * Math.sin(elapsed * 4.5);
    ctx.fillStyle = `rgba(218, 54, 72, ${recPulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(48, 33, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#bdbdbd';
    ctx.font = '500 11px JetBrains Mono, monospace';
    ctx.fillText(`${formatTimer(elapsed)}  ·  $VRDT $${stockPrice.toFixed(2)} (${stockDelta})`, 58, 37);

    // Right: Crisp WorkLink dark-mode control strip (original enterprise call icons)
    const items = [
      { label: 'Chat', badge: null },
      { label: 'People', badge: String(Math.max(1, aliveCount + 1)) },
      { label: 'Raise', badge: null },
      { label: 'React', badge: null },
      { label: 'View', badge: null },
      { label: 'Rooms', badge: null },
      { label: 'Apps', badge: null },
      { label: 'More', badge: null },
    ];

    let rx = 504;
    ctx.textAlign = 'center';
    for (const it of items) {
      // Minimal monochrome icon placeholder
      ctx.strokeStyle = '#d8d8d8';
      ctx.lineWidth = 1.4;
      if (it.label === 'Chat') {
        drawRoundedRect(ctx, rx - 7, 7, 14, 10, 3);
        ctx.stroke();
      } else if (it.label === 'People') {
        ctx.beginPath();
        ctx.arc(rx, 10, 3.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rx, 18, 6, Math.PI, 0);
        ctx.stroke();
      } else if (it.label === 'Raise') {
        ctx.beginPath();
        ctx.moveTo(rx - 4, 17);
        ctx.lineTo(rx - 4, 9);
        ctx.moveTo(rx, 17);
        ctx.lineTo(rx, 7);
        ctx.moveTo(rx + 4, 17);
        ctx.lineTo(rx + 4, 10);
        ctx.stroke();
      } else if (it.label === 'React') {
        ctx.beginPath();
        ctx.arc(rx, 12, 6, 0, Math.PI * 2);
        ctx.stroke();
      } else if (it.label === 'View') {
        ctx.strokeRect(rx - 6, 7, 12, 10);
        ctx.beginPath();
        ctx.moveTo(rx, 7);
        ctx.lineTo(rx, 17);
        ctx.stroke();
      } else if (it.label === 'Rooms') {
        ctx.strokeRect(rx - 6, 8, 9, 8);
        ctx.strokeRect(rx - 1, 10, 7, 7);
      } else if (it.label === 'Apps') {
        drawRoundedRect(ctx, rx - 6, 7, 12, 11, 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#d8d8d8';
        ctx.beginPath();
        ctx.arc(rx - 4, 12, 1.3, 0, Math.PI * 2);
        ctx.arc(rx, 12, 1.3, 0, Math.PI * 2);
        ctx.arc(rx + 4, 12, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      if (it.badge) {
        ctx.fillStyle = '#4c52b5';
        drawRoundedRect(ctx, rx + 5, 4, 17, 11, 5);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 9px Inter, sans-serif';
        ctx.fillText(it.badge, rx + 13.5, 12.5);
      }

      ctx.fillStyle = '#c8c8c8';
      ctx.font = '500 9.5px Inter, sans-serif';
      ctx.fillText(it.label, rx, 34);
      rx += 40;
    }

    // Divider
    ctx.fillStyle = '#3d3d3d';
    ctx.fillRect(rx - 12, 9, 1, 26);

    // Camera / Mic / Share
    const media = ['Cam', 'Mic', 'Share'];
    let mx = rx + 12;
    for (const m of media) {
      ctx.fillStyle = m === 'Share' ? '#7f85f5' : '#e0e0e0';
      drawRoundedRect(ctx, mx - 7, 7, 14, 11, 2.5);
      ctx.fill();
      ctx.fillStyle = m === 'Share' ? '#a7acff' : '#c8c8c8';
      ctx.font = '500 9.5px Inter, sans-serif';
      ctx.fillText(m, mx, 34);
      mx += 38;
    }

    // Crimson Leave pill (#c4314b) with crisp white hang-up phone icon + Leave label
    ctx.fillStyle = '#c4314b';
    drawRoundedRect(ctx, 938, 8, 74, 28, 5);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(956, 24, 6, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px Inter, sans-serif';
    ctx.fillText('Leave', 986, 26);
    ctx.textAlign = 'left';
  }

  function drawFallbackTiles(ctx, x, y, w, h) {
    const cols = 2;
    const rows = 4;
    const gap = 6;
    const tw = Math.floor((w - gap * (cols - 1)) / cols);
    const th = Math.floor((h - gap * (rows - 1)) / rows);

    const visible = DEFAULT_ROSTER.slice(0, 8);
    visible.forEach((emp, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const tx = x + col * (tw + gap);
      const ty = y + row * (th + gap);

      const isDefeated = defeatedIds.has(emp.id);
      const isFighting = emp.id === activeFighterId && !isDefeated;
      const isNext = emp.id === nextUpId && !isDefeated;
      const isSpeaking = emp.id === activeSpeakerId && !isDefeated;

      // Tile surface
      ctx.save();
      drawRoundedRect(ctx, tx, ty, tw, th, 6);
      ctx.fillStyle = isDefeated ? '#161616' : `hsl(${emp.hue}, 18%, 17%)`;
      ctx.fill();

      // Portrait / Initials circle
      const cx = tx + tw * 0.5;
      const cy = ty + th * 0.44;
      const r = Math.min(tw, th) * 0.25;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = isDefeated ? '#2c2c2c' : `hsl(${emp.hue}, 42%, 34%)`;
      ctx.fill();

      if (isNext) {
        ctx.strokeStyle = '#f2c811';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.fillStyle = isDefeated ? '#666666' : '#ffffff';
      ctx.font = '700 15px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(emp.initials, cx, cy + 5.5);

      // Phase 2 green screen reflection on alive tiles
      if (!isDefeated && phase2Current > 0.25) {
        ctx.fillStyle = `rgba(76, 255, 26, ${(phase2Current * 0.14).toFixed(2)})`;
        drawRoundedRect(ctx, tx, ty, tw, th, 6);
        ctx.fill();
      }

      // Active speaker / fighting border (#7f85f5 or emerald)
      if (isFighting || isSpeaking) {
        ctx.strokeStyle = isFighting ? '#4cff1a' : '#7f85f5';
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, tx + 1, ty + 1, tw - 2, th - 2, 6);
        ctx.stroke();
      }

      // Raised hand badge on next-up challenger (matches enterprise queue badge!)
      if (isNext) {
        ctx.fillStyle = '#3f3f3f';
        drawRoundedRect(ctx, tx + tw - 40, ty + 5, 34, 16, 4);
        ctx.fill();
        ctx.fillStyle = '#f2c811';
        ctx.font = '700 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('1 ✋', tx + tw - 23, ty + 16);
      } else if (isFighting) {
        ctx.fillStyle = 'rgba(20, 42, 24, 0.92)';
        drawRoundedRect(ctx, tx + tw - 44, ty + 5, 38, 15, 3);
        ctx.fill();
        ctx.fillStyle = '#4cff1a';
        ctx.font = '700 8.5px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('IN RM', tx + tw - 25, ty + 15);
      }

      // Bottom-left dark translucent name pill
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(20, 20, 22, 0.86)';
      drawRoundedRect(ctx, tx + 4, ty + th - 21, tw - 8, 16, 3);
      ctx.fill();
      ctx.fillStyle = isDefeated ? '#7a7a7a' : '#ffffff';
      ctx.font = '600 10.5px Inter, sans-serif';
      const label = isDefeated ? `${emp.name.split(' ')[0]} · Left` : emp.name;
      ctx.fillText(label.slice(0, 16), tx + 8, ty + th - 9.5);
      ctx.restore();
    });
  }

  function drawChatTicker(ctx, x, y, w, h) {
    ctx.fillStyle = '#242424';
    drawRoundedRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = '#383838';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#a8a8a8';
    ctx.font = '700 10px Inter, sans-serif';
    ctx.fillText('MEETING CHAT', x + 10, y + 16);

    if (soloMode) {
      ctx.fillStyle = '#6f6f6f';
      ctx.font = 'italic 10.5px Inter, sans-serif';
      ctx.fillText('Everyone else has left the meeting.', x + 10, y + 48);
      ctx.fillStyle = '#555555';
      ctx.font = '400 9.5px Inter, sans-serif';
      ctx.fillText('Chat is quiet.', x + 10, y + 66);
      return;
    }

    let msgs = recentChats;
    if (meetingChat?.getRecentMessages) {
      try {
        const live = meetingChat.getRecentMessages(3);
        if (Array.isArray(live) && live.length > 0) msgs = live;
      } catch (_) {}
    }

    let cy = y + 32;
    const shown = msgs.slice(-3);
    for (const m of shown) {
      const sender = m.senderName || m.sender || 'Attendee';
      const text = m.text || '';
      ctx.fillStyle = '#9aa0ff';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.fillText(sender, x + 10, cy);
      ctx.fillStyle = '#e5e5e5';
      ctx.font = '400 10px Inter, sans-serif';
      const maxChars = 36;
      const line = text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
      ctx.fillText(line, x + 10, cy + 13);
      cy += 29;
      if (cy > y + h - 8) break;
    }
  }

  function drawStageOverlays(ctx) {
    // Stage frame border
    ctx.strokeStyle = phase2Current > 0.35 ? '#4cff1a' : '#333333';
    ctx.lineWidth = phase2Current > 0.35 ? 2 : 1.5;
    drawRoundedRect(ctx, STAGE_PX.x, STAGE_PX.y, STAGE_PX.w, STAGE_PX.h, 6);
    ctx.stroke();

    if (soloMode) {
      // VICTORY: Full WorkLink dark empty-meeting center stage!
      ctx.fillStyle = '#141414';
      drawRoundedRect(ctx, STAGE_PX.x + 1, STAGE_PX.y + 1, STAGE_PX.w - 2, STAGE_PX.h - 2, 5);
      ctx.fill();

      // Subtle avatar ring for Jett alone
      const cx = STAGE_PX.x + STAGE_PX.w * 0.5;
      const cy = STAGE_PX.y + STAGE_PX.h * 0.43;
      ctx.fillStyle = '#24292e';
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3b4248';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#d4dde4';
      ctx.font = '700 22px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('JM', cx, cy + 8);

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 24px Inter, sans-serif';
      ctx.fillText("You're the only one here.", cx, cy + 78);

      ctx.fillStyle = '#9a9a9a';
      ctx.font = '400 13px Inter, sans-serif';
      ctx.fillText('Waiting for others to join…', cx, cy + 104);
      ctx.textAlign = 'left';
      return;
    }

    // Live Broadcast Tally Pill (top-left of stage)
    ctx.fillStyle = 'rgba(18, 20, 24, 0.82)';
    drawRoundedRect(ctx, STAGE_PX.x + 12, STAGE_PX.y + 12, 204, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#ff3648';
    ctx.beginPath();
    ctx.arc(STAGE_PX.x + 24, STAGE_PX.y + 24, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px JetBrains Mono, monospace';
    ctx.fillText(`LIVE · ${activeCamLabel}`, STAGE_PX.x + 34, STAGE_PX.y + 28);

    // Floating WorkLink notification toast (top-center of stage, matches $MEETING/3!)
    const activeBanner =
      takeoverInfo
        ? `NEW ORGANIZER: ${takeoverInfo.name.toUpperCase()} (${takeoverInfo.role})`
        : bannerTimer > 0
          ? bannerText
          : phase2Current > 0.5
            ? 'THERMAL WARNING: PRISM PENTHOUSE OVERCLOCK DETECTED'
            : '';

    if (activeBanner) {
      const bw = Math.min(STAGE_PX.w - 60, Math.max(300, activeBanner.length * 7.8 + 40));
      const bx = STAGE_PX.x + (STAGE_PX.w - bw) * 0.5;
      const by = STAGE_PX.y + 14;
      ctx.fillStyle = 'rgba(32, 32, 36, 0.92)';
      drawRoundedRect(ctx, bx, by, bw, 30, 6);
      ctx.fill();
      ctx.strokeStyle = phase2Current > 0.5 ? 'rgba(76,255,26,0.55)' : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = phase2Current > 0.5 ? '#6dff4a' : '#ffffff';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(activeBanner, bx + bw * 0.5, by + 19);
      ctx.textAlign = 'left';
    }

    // Bottom-left Presenter Tag Pill inside stage
    const presenter = takeoverInfo
      ? `${takeoverInfo.name} · Interim CEO (Organizer)`
      : phase2Current > 0.5
        ? 'Mercer, Overclocked Singularity (Organizer)'
        : 'Jett Mercer · CEO (Organizer)';
    ctx.fillStyle = 'rgba(24, 24, 24, 0.82)';
    drawRoundedRect(ctx, STAGE_PX.x + 12, STAGE_PX.y + STAGE_PX.h - 32, 290, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillText(presenter, STAGE_PX.x + 20, STAGE_PX.y + STAGE_PX.h - 17);
  }

  function redrawChrome() {
    const ctx = chromeCtx;
    ctx.clearRect(0, 0, CHROME_W, CHROME_H);

    // Opaque WorkLink dark window surround (#1f1f1f / #181818)
    ctx.fillStyle = '#19191b';
    ctx.fillRect(0, 0, CHROME_W, CHROME_H);

    // Punch transparent window for live GPU broadcast stage (unless soloMode covers it!)
    if (!soloMode) {
      ctx.clearRect(STAGE_PX.x, STAGE_PX.y, STAGE_PX.w, STAGE_PX.h);
    }

    // Delegate full chrome to @75 if available, otherwise draw pixel-accurate built-in chrome
    const aliveCount = soloMode ? 0 : Math.max(0, DEFAULT_ROSTER.length - defeatedIds.size);
    drawTopBar(ctx, aliveCount);

    // Right 28% column (x: 736..1014, y: 52..438) -> Top 264px participant tiles + Bottom 114px live chat
    const rightX = 736;
    const rightW = CHROME_W - rightX - 10;
    const tilesH = 264;
    const chatY = 52 + tilesH + 8;
    const chatH = CHROME_H - chatY - 10;

    if (soloMode) {
      // Dark empty participant column
      ctx.fillStyle = '#181818';
      drawRoundedRect(ctx, rightX, 52, rightW, tilesH, 6);
      ctx.fill();
      ctx.fillStyle = '#6f6f6f';
      ctx.font = '500 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('All attendees have left', rightX + rightW * 0.5, 52 + tilesH * 0.5);
      ctx.textAlign = 'left';
    } else if (meetingTiles?.drawTilesToCanvas) {
      try {
        meetingTiles.drawTilesToCanvas(ctx, rightX, 52, rightW, tilesH, {
          cols: 2,
          maxTiles: 8,
          includeSelfView: false,
          showOverflow: true,
        });
      } catch (_) {
        drawFallbackTiles(ctx, rightX, 52, rightW, tilesH);
      }
    } else {
      drawFallbackTiles(ctx, rightX, 52, rightW, tilesH);
    }

    drawChatTicker(ctx, rightX, chatY, rightW, chatH);
    drawStageOverlays(ctx);

    chromeTex.needsUpdate = true;
  }

  // Initial crisp frame
  redrawChrome();

  const api = {
    group,
    screenMesh,
    chromeCanvas,

    setBroadcastTexture(tex) {
      if (tex) {
        screenUniforms.uBroadcastTex.value = tex;
        screenUniforms.uHasBroadcast.value = 1.0;
      } else {
        screenUniforms.uBroadcastTex.value = dummyBroadcast;
        screenUniforms.uHasBroadcast.value = 0.0;
      }
    },

    bindUI({ worklinkShell: wl, meetingTiles: mt, meetingChat: mc } = {}) {
      if (wl) worklinkShell = wl;
      if (mt) meetingTiles = mt;
      if (mc) meetingChat = mc;
      redrawAccum = 99;
    },

    setCamLabel(label) {
      if (label && label !== activeCamLabel) {
        activeCamLabel = String(label);
        redrawAccum = 99;
      }
    },

    setMeetingTitle(title) {
      if (title) {
        meetingTitle = String(title);
        redrawAccum = 99;
      }
    },

    showBanner(text, duration = 4.0) {
      bannerText = String(text || '');
      bannerTimer = Math.max(0.5, duration);
      redrawAccum = 99;
    },

    pushChat(sender, text) {
      recentChats.push({ sender, text });
      if (recentChats.length > 6) recentChats.shift();
      redrawAccum = 99;
    },

    markEmployeeDefeated(empId) {
      if (empId) defeatedIds.add(String(empId));
      stockPrice = +(stockPrice * 1.042).toFixed(2);
      stockDelta = `+${(4.2 * Math.max(1, defeatedIds.size)).toFixed(1)}%`;
      glitchTimer = Math.max(glitchTimer, 0.28);
      redrawAccum = 99;
    },

    setActiveFighter(empId, nextIdOrObj) {
      activeFighterId = empId || null;
      if (typeof nextIdOrObj === 'string') {
        nextUpId = nextIdOrObj;
      } else if (nextIdOrObj && typeof nextIdOrObj === 'object' && nextIdOrObj.nextId) {
        nextUpId = nextIdOrObj.nextId;
      } else if (activeFighterId) {
        const idx = DEFAULT_ROSTER.findIndex((e) => e.id === activeFighterId);
        if (idx >= 0 && idx + 1 < DEFAULT_ROSTER.length) {
          nextUpId = DEFAULT_ROSTER[idx + 1].id;
        }
      }
      redrawAccum = 99;
    },

    triggerGlitch(duration = 0.55) {
      glitchTimer = Math.max(glitchTimer, duration);
    },

    triggerImpactFlash(amount = 0.8) {
      impactFlash = Math.min(1.0, Math.max(impactFlash, amount));
    },

    setSoloVictory(active) {
      soloMode = Boolean(active);
      takeoverInfo = null;
      screenUniforms.uSoloMode.value = soloMode ? 1.0 : 0.0;
      redrawAccum = 99;
    },

    setTakeover(info) {
      if (!info) {
        takeoverInfo = null;
      } else if (typeof info === 'string') {
        takeoverInfo = { name: info, role: 'Interim CEO' };
      } else {
        takeoverInfo = {
          name: info.name || info.fullName || 'Interim CEO',
          role: info.role || info.title || 'Interim CEO',
        };
      }
      soloMode = false;
      screenUniforms.uSoloMode.value = 0.0;
      redrawAccum = 99;
    },

    updateWorkLinkChrome(worklinkState = {}) {
      if (!worklinkState) return;
      if (worklinkState.title) meetingTitle = String(worklinkState.title);
      if (worklinkState.activeFighterId) activeFighterId = worklinkState.activeFighterId;
      if (worklinkState.nextUpId !== undefined) nextUpId = worklinkState.nextUpId;
      if (worklinkState.soloMode !== undefined) {
        soloMode = Boolean(worklinkState.soloMode);
        screenUniforms.uSoloMode.value = soloMode ? 1.0 : 0.0;
      }
      if (worklinkState.bannerText) {
        bannerText = String(worklinkState.bannerText);
        bannerTimer = Math.max(bannerTimer, 3.0);
      }
      redrawAccum = 99;
    },

    reset() {
      defeatedIds.clear();
      soloMode = false;
      takeoverInfo = null;
      phase2Target = 0;
      phase2Current = 0;
      glitchTimer = 0;
      impactFlash = 0;
      stockPrice = 420.69;
      stockDelta = '+4.2%';
      screenUniforms.uSoloMode.value = 0.0;
      redrawAccum = 99;
    },

    /**
     * Update shader animations & throttled 2D chrome canvas (8 Hz).
     * @param {number} dt
     * @param {object} [state]
     */
    update(dt, state = {}) {
      const clampedDt = Math.min(0.1, Math.max(0, dt || 0));
      elapsed += clampedDt;

      // Sync from shared arena/game state if provided
      if (state.phaseProgress !== undefined) {
        phase2Target = state.phaseProgress;
      } else if (state.phase !== undefined) {
        phase2Target = state.phase >= 2 ? 1 : 0;
      }
      if (state.broadcastMeta?.camId && state.broadcastMeta?.label) {
        activeCamLabel = `${state.broadcastMeta.camId} · ${state.broadcastMeta.label}`;
      }
      if (state.empId && state.empId !== activeFighterId) {
        activeFighterId = state.empId;
      }
      if (state.mode === 'victory' && !soloMode) {
        soloMode = true;
        screenUniforms.uSoloMode.value = 1.0;
        redrawAccum = 99;
      } else if (state.mode && state.mode !== 'victory' && soloMode) {
        soloMode = false;
        screenUniforms.uSoloMode.value = 0.0;
        redrawAccum = 99;
      }
      if (state.stockPrice) stockPrice = state.stockPrice;

      phase2Current += (phase2Target - phase2Current) * Math.min(1, clampedDt * 4.0);
      glitchTimer = Math.max(0, glitchTimer - clampedDt);
      impactFlash = Math.max(0, impactFlash - clampedDt * 2.2);
      flashShown = impactFlash > flashShown ? Math.min(impactFlash, flashShown + clampedDt * 6) : impactFlash;
      if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - clampedDt);

      // Shader uniforms
      screenUniforms.uTime.value = elapsed;
      screenUniforms.uPhase2.value = phase2Current;
      screenUniforms.uGlitch.value = Math.min(1.0, glitchTimer * 1.8);
      screenUniforms.uImpactFlash.value = flashShown;

      // Trim bezel glow reacts to Phase 1 -> Phase 2 -> Victory
      if (soloMode) {
        trimMat.emissive.setHex(0x283430);
        trimMat.emissiveIntensity = 0.35;
      } else if (phase2Current > 0.3) {
        trimMat.emissive.setHex(0x00f59b);
        trimMat.emissiveIntensity = 1.6 + Math.sin(elapsed * 2.5) * 0.25 + flashShown * 0.7;
      } else {
        trimMat.emissive.setHex(0x36e618);
        trimMat.emissiveIntensity = 1.15 + flashShown * 0.5;
      }

      // Throttled 8Hz 2D chrome redraw (zero GPU stalls, crisp live timer/tiles/chat)
      redrawAccum += clampedDt;
      if (redrawAccum >= 0.125) {
        redrawAccum = 0;
        redrawChrome();
      }
    },

    dispose() {
      chassisGeo.dispose();
      chassisMat.dispose();
      topTrimGeo.dispose();
      trimMat.dispose();
      screenGeo.dispose();
      screenMat.dispose();
      chromeTex.dispose();
      dummyBroadcast.dispose();
    },
  };

  return api;
}

export default createJumbotronWall;
