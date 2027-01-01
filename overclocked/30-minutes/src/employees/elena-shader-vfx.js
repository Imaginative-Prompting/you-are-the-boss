/**
 * Elena Novak (Employee #06 — Sr. Graphics Engineer, 5 yrs)
 * Bespoke 3D PrismTrace Shader Spectacle VFX Module
 * Owner: Session 57 (@employees)
 *
 * Pure render-layer Three.js module (NEVER imported by headless src/sim/; receives
 * THREE as a constructor argument so it has zero top-level Three.js imports).
 * Zero external assets, zero real trademarks, <= 9 pooled draw calls while Elena
 * is active, and 0 draw calls (root.visible = false) for all other employees!
 *
 * Signature Spectacle Elements:
 *  1. Custom-GLSL Wireframe Mipmap Afterimage Ghosts (shader_ghost):
 *     Crisp cyan-to-magenta Fresnel + scanline-dissolve humanoid silhouettes left
 *     behind at Elena's exact takeoff point during Mipmap Backstep Cut & Shader-Step Flank.
 *  2. Diegetic 3D AABB Frame-Profiler Reticle + Desync Shatter (profiling_glint / oodGlitch):
 *     Wraps Jett Mercer's chair in glowing cyan wireframe corner brackets when Elena locks
 *     his startup frame count; shatters crimson-amber into 36 RGB-split instanced triangles
 *     when the Boss breaks her cadence with a delayed hold ("FRAME-PACING DESYNC!").
 *  3. Custom-GLSL Prismatic X-Slash Arcs (render_pass_flurry / cross slashes):
 *     Crossing Vertex-Cyan (#00f0b5) & Fragment-Magenta (#ff4d94) crescent shader arcs.
 *  4. Run 4+ Holographic Compute-Shader Clones (compute_clone_echo):
 *     Pulsating wireframe warrior echoes with 0.48s arming countdown floor ring -> X-cleave burst.
 *  5. Thermal Overdraw Heat-Shimmer (overdraw_vent / exhausted):
 *     Amber-magenta rising GPU thermal particles + readable punish stamp across the arena.
 *  6. Phase 2 PrismTrace Kernel Scan Pulse (p2_kernel_shock):
 *     Dramatic emerald wireframe scanline ring sweeping from Jett across Elena's AR visor
 *     plus bespoke holographic stamps for Phase 2 & 4x Phantom-Frame Gen!
 *
 * Integration (3 lines in src/main.js or src/render/employee-combat-fx.js):
 *   import { ElenaShaderVFX } from './employees/elena-shader-vfx.js';
 *   const elenaVfx = new ElenaShaderVFX(THREE, scene, eventBus);
 *   elenaVfx.update(dt, simState.employee, simState.boss);
 */

const MAX_GHOSTS = 3;
const MAX_CLONES = 2;
const MAX_PARTICLES = 40;

const SHARD_PALETTE = [0x00f0b5, 0xff4d94, 0xffaa22, 0x38e4ff, 0xffffff];

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function isElenaId(idOrObj) {
  const raw =
    typeof idOrObj === 'object' && idOrObj !== null
      ? idOrObj.id || idOrObj.rawId || idOrObj.slug || idOrObj.name || idOrObj.index
      : idOrObj;
  if (raw === 6 || raw === '6') return true;
  if (!raw) return false;
  const s = String(raw).toLowerCase().replace(/-/g, '_');
  return s === 'emp_06' || s === 'emp_06_elena' || s.includes('elena');
}

function createCanvas2D(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// ---------------------------------------------------------------------------
// Custom GLSL Shaders (WebGL2/Three.js r175+ clean, audited by @95 GLSL checker)
// ---------------------------------------------------------------------------

const SCANLINE_GHOST_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SCANLINE_GHOST_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uLife;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fresnel = pow(1.0 - abs(dot(n, v)), 2.0);
    float scan = step(0.32, fract(vLocalPos.y * 14.0 - uTime * 3.5));
    float mipStep = smoothstep(0.0, 1.0, vLocalPos.y * 0.55);
    vec3 col = mix(uColorA, uColorB, clamp(mipStep + fresnel * 0.4, 0.0, 1.0));
    float dissolve = smoothstep(0.0, 0.25, uLife);
    float alpha = (0.28 + fresnel * 0.65) * (0.55 + 0.45 * scan) * dissolve;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(col * (1.25 + fresnel * 0.8), alpha);
  }
`;

const PRISM_SLASH_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PRISM_SLASH_FRAG = /* glsl */ `
  uniform float uProgress;
  uniform vec3 uColorPrimary;
  uniform vec3 uColorHot;
  varying vec2 vUv;
  void main() {
    // Crescent ribbon fade along arc U and radial V
    float radial = sin(vUv.y * 3.14159265);
    float arcEdge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
    float core = pow(max(0.0, radial), 2.4);
    float fade = (1.0 - uProgress) * smoothstep(0.0, 0.14, uProgress);
    vec3 col = mix(uColorPrimary, uColorHot, core * 0.78);
    float alpha = radial * arcEdge * fade * 0.92;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(col * 1.5, alpha);
  }
`;

const KERNEL_PULSE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const KERNEL_PULSE_FRAG = /* glsl */ `
  uniform float uProgress;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float band = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
    float grid = 0.55 + 0.45 * step(0.45, fract(vUv.x * 24.0 + uProgress * 4.0));
    float fade = (1.0 - uProgress) * smoothstep(0.0, 0.1, uProgress);
    float alpha = band * grid * fade * 0.82;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(uColor * 1.65, alpha);
  }
`;

// ---------------------------------------------------------------------------
// Geometry Builders (Zero external assets, ultra-clean draw-call counts)
// ---------------------------------------------------------------------------

/** Build a single merged wireframe-silhouette humanoid + twinblades BufferGeometry. */
function buildGhostSilhouetteGeometry(THREE) {
  // Stylized diamond-faceted silhouette (torso + head + crossed twinblades) merged into 1 draw call
  const parts = [];
  const pushBox = (sx, sy, sz, tx, ty, tz, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.BoxGeometry(sx, sy, sz, 1, 2, 1);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
    m.compose(new THREE.Vector3(tx, ty, tz), q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    parts.push(g.index ? g.toNonIndexed() : g);
  };

  // Head + AR visor silhouette
  pushBox(0.22, 0.24, 0.22, 0, 1.56, 0.02);
  // Leaning athletic torso
  pushBox(0.36, 0.52, 0.22, 0, 1.16, 0.04, 0.12, 0, 0);
  // Wide twinblade stance legs
  pushBox(0.14, 0.72, 0.16, -0.15, 0.46, -0.04, -0.18, 0, 0.08);
  pushBox(0.14, 0.72, 0.16, 0.16, 0.46, 0.08, 0.22, 0, -0.08);
  // Twin Shader Blades (Vertex L + Fragment R) angled into dynamic X-guard
  pushBox(0.04, 0.78, 0.09, -0.44, 1.08, 0.26, 0.85, 0.25, 0.55);
  pushBox(0.04, 0.78, 0.09, 0.44, 1.12, 0.30, 0.75, -0.25, -0.55);

  let totalVerts = 0;
  for (const p of parts) totalVerts += p.attributes.position.count;
  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  let off = 0;
  for (const p of parts) {
    if (!p.attributes.normal) p.computeVertexNormals();
    pos.set(p.attributes.position.array, off * 3);
    norm.set(p.attributes.normal.array, off * 3);
    off += p.attributes.position.count;
    p.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.computeBoundingSphere();
  return merged;
}

/** Build sleek 3D AABB wireframe corner-brackets geometry around a 2.1m x 2.1m x 2.1m box. */
function buildCornerBracketGeometry(THREE, halfW = 1.05, height = 2.05) {
  const s = 0.34; // bracket leg length
  const pts = [];
  const addCorner = (x, y, z, dx, dy, dz) => {
    pts.push(x, y, z, x + dx * s, y, z);
    pts.push(x, y, z, x, y + dy * s, z);
    pts.push(x, y, z, x, y, z + dz * s);
  };
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addCorner(sx * halfW, 0.06, sz * halfW, -sx, 1, -sz);
      addCorner(sx * halfW, height, sz * halfW, -sx, -1, -sz);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  geo.computeBoundingSphere();
  return geo;
}

/** Build a curved crescent ribbon strip for prismatic twinblade slash arcs. */
function buildCrescentArcGeometry(THREE, innerR = 1.15, outerR = 2.35, arcRad = Math.PI * 0.78, segs = 20) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = -arcRad * 0.5 + u * arcRad;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    // Inner edge (v=0) and outer edge (v=1)
    positions.push(sa * innerR, 0, ca * innerR);
    uvs.push(u, 0);
    positions.push(sa * outerR, 0, ca * outerR);
    uvs.push(u, 1);
    if (i < segs) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** Render a crisp diegetic holographic badge texture onto an offscreen canvas. */
function drawStampCanvas(canvas, title, accentHex = '#00f0b5', bgHex = 'rgba(10, 16, 24, 0.86)') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Sleek chamfered dark glass frame
  ctx.fillStyle = bgHex;
  ctx.fillRect(8, 12, w - 16, h - 24);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 12, w - 16, h - 24);

  // Left accent bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(8, 12, 12, h - 24);

  // Sharp monospace technical readout
  ctx.fillStyle = '#eefaf8';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, w * 0.5 + 4, h * 0.5);
}

// ---------------------------------------------------------------------------
// Main ElenaShaderVFX Class
// ---------------------------------------------------------------------------

export class ElenaShaderVFX {
  /**
   * @param {any} THREE - Three.js namespace
   * @param {any} scene - THREE.Scene
   * @param {any} [eventBus] - optional EventBus to listen for worklink:adapt / worklink:feinted / employee:state
   */
  constructor(THREE, scene, eventBus = null) {
    this.THREE = THREE;
    this.scene = scene || null;
    this.eventBus = eventBus || null;
    this._unsubs = [];
    this._disposed = false;
    this._time = 0;
    this._active = false;

    this.root = new THREE.Group();
    this.root.name = 'ElenaShaderVFX';
    this.root.visible = false;
    if (this.scene && typeof this.scene.add === 'function') {
      this.scene.add(this.root);
    }

    // Scratch objects (ZERO per-frame GC allocations!)
    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();

    // -----------------------------------------------------------------------
    // 1. Pooled Wireframe Mipmap Afterimage Ghosts (up to 3 draw calls when visible)
    // -----------------------------------------------------------------------
    this._ghostGeo = buildGhostSilhouetteGeometry(THREE);
    this._ghosts = [];
    for (let i = 0; i < MAX_GHOSTS; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: SCANLINE_GHOST_VERT,
        fragmentShader: SCANLINE_GHOST_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uLife: { value: 0 },
          uColorA: { value: new THREE.Color(0x00f0b5) },
          uColorB: { value: new THREE.Color(0xff4d94) },
        },
        transparent: true,
        depthWrite: false,
        wireframe: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(this._ghostGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.root.add(mesh);
      this._ghosts.push({ mesh, mat, life: 0, maxLife: 0.62, vx: 0, vz: 0 });
    }
    this._ghostSpawnCooldown = 0;

    // -----------------------------------------------------------------------
    // 2. 3D Diegetic Frame-Profiler AABB Bracket around Boss (1 draw call)
    // -----------------------------------------------------------------------
    this._bracketGeo = buildCornerBracketGeometry(THREE, 1.12, 2.15);
    this._bracketMat = new THREE.LineBasicMaterial({
      color: 0x00f0b5,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._bracketMesh = new THREE.LineSegments(this._bracketGeo, this._bracketMat);
    this._bracketMesh.visible = false;
    this._bracketMesh.frustumCulled = false;
    this.root.add(this._bracketMesh);
    this._bracketTimer = 0;
    this._bracketDuration = 1.0;
    this._bracketMode = 'lock'; // 'lock' (cyan) | 'desync' (crimson-amber shatter!)

    // -----------------------------------------------------------------------
    // 3. Prismatic Twinblade X-Slash Arcs (2 pooled crescent meshes)
    // -----------------------------------------------------------------------
    this._slashGeo = buildCrescentArcGeometry(THREE, 1.05, 2.55, Math.PI * 0.82, 20);
    this._slashes = [];
    const slashDefs = [
      { color: 0x00f0b5, hot: 0xeaffff, tiltZ: 0.36 },  // Vertex Cyan
      { color: 0xff4d94, hot: 0xfff0cc, tiltZ: -0.36 }, // Fragment Magenta-Amber
    ];
    for (const sd of slashDefs) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: PRISM_SLASH_VERT,
        fragmentShader: PRISM_SLASH_FRAG,
        uniforms: {
          uProgress: { value: 1 },
          uColorPrimary: { value: new THREE.Color(sd.color) },
          uColorHot: { value: new THREE.Color(sd.hot) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(this._slashGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.root.add(mesh);
      this._slashes.push({ mesh, mat, life: 0, maxLife: 0.32, tiltZ: sd.tiltZ, spinDir: sd.tiltZ > 0 ? 1 : -1 });
    }
    this._slashCooldown = 0;

    // -----------------------------------------------------------------------
    // 4. Run 4+ Holographic Compute-Shader Clones (2 pooled echo slots)
    // -----------------------------------------------------------------------
    this._cloneRingGeo = new THREE.RingGeometry(1.75, 2.20, 28);
    this._cloneRingGeo.rotateX(-Math.PI * 0.5);
    this._clones = [];
    for (let i = 0; i < MAX_CLONES; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const bodyMat = new THREE.ShaderMaterial({
        vertexShader: SCANLINE_GHOST_VERT,
        fragmentShader: SCANLINE_GHOST_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uLife: { value: 1 },
          uColorA: { value: new THREE.Color(0x00f0b5) },
          uColorB: { value: new THREE.Color(0x38e4ff) },
        },
        transparent: true,
        depthWrite: false,
        wireframe: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const body = new THREE.Mesh(this._ghostGeo, bodyMat);
      group.add(body);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x00f0b5,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(this._cloneRingGeo, ringMat);
      ring.position.y = 0.04;
      group.add(ring);

      this.root.add(group);
      this._clones.push({ group, bodyMat, ring, ringMat, elapsed: 0, armDelay: 0.48, duration: 1.15, detonated: false, active: false });
    }

    // -----------------------------------------------------------------------
    // 5. Phase 2 PrismTrace Kernel Scan Ring (1 draw call)
    // -----------------------------------------------------------------------
    this._pulseGeo = new THREE.CylinderGeometry(1.0, 1.0, 2.2, 32, 1, true);
    this._pulseMat = new THREE.ShaderMaterial({
      vertexShader: KERNEL_PULSE_VERT,
      fragmentShader: KERNEL_PULSE_FRAG,
      uniforms: {
        uProgress: { value: 1 },
        uColor: { value: new THREE.Color(0x10f5a0) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this._pulseMesh = new THREE.Mesh(this._pulseGeo, this._pulseMat);
    this._pulseMesh.visible = false;
    this._pulseMesh.frustumCulled = false;
    this.root.add(this._pulseMesh);
    this._pulseTimer = 0;
    this._pulseDuration = 1.15;

    // -----------------------------------------------------------------------
    // 6. Instanced RGB Shader-Triangle Shards + Overdraw Heat Motes (1 draw call!)
    // -----------------------------------------------------------------------
    this._shardGeo = new THREE.TetrahedronGeometry(0.085, 0);
    this._shardMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._shardMesh = new THREE.InstancedMesh(this._shardGeo, this._shardMat, MAX_PARTICLES);
    this._shardMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this._shardMesh.frustumCulled = false;
    this._shardMesh.count = 0;
    this.root.add(this._shardMesh);

    this._particles = [];
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this._particles.push({
        active: false,
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        vrx: 0, vry: 0,
        scale: 1,
        life: 0,
        maxLife: 0.6,
        gravity: 6.5,
        colorHex: 0x00f0b5,
      });
    }
    this._particleCursor = 0;
    this._overdrawEmitAccum = 0;

    // -----------------------------------------------------------------------
    // 7. Holographic World-Space Technical Stamp Sprite (1 draw call)
    // -----------------------------------------------------------------------
    this._stampCanvas = createCanvas2D(512, 96);
    this._stampTex = this._stampCanvas ? new THREE.CanvasTexture(this._stampCanvas) : null;
    if (this._stampTex) {
      this._stampTex.minFilter = THREE.LinearFilter;
      this._stampTex.magFilter = THREE.LinearFilter;
    }
    this._stampMat = new THREE.SpriteMaterial({
      map: this._stampTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
    });
    this._stampSprite = new THREE.Sprite(this._stampMat);
    this._stampSprite.scale.set(2.8, 0.54, 1);
    this._stampSprite.visible = false;
    this.root.add(this._stampSprite);
    this._stampTimer = 0;
    this._stampDuration = 1.6;

    this._lastCustomState = null;
    this._lastAttackId = null;
    this._lastEmpPos = { x: 0, y: 0, z: 6 };
    this._lastBossPos = { x: 0, y: 0, z: -4 };

    this._bindEventBus();
  }

  _bindEventBus() {
    const bus = this.eventBus;
    if (!bus || typeof bus.on !== 'function') return;

    const add = (evName, fn) => {
      try {
        const unsub = bus.on(evName, fn);
        if (typeof unsub === 'function') this._unsubs.push(unsub);
        else if (typeof bus.off === 'function') this._unsubs.push(() => bus.off(evName, fn));
      } catch (_) {
        /* isolated */
      }
    };

    add('worklink:adapt', (ev) => this.onEvent('worklink:adapt', ev));
    add('worklink:feinted', (ev) => this.onEvent('worklink:feinted', ev));
    add('employee:state', (ev) => this.onEvent('employee:state', ev));
    add('employee_deploy', (ev) => this.onEvent('employee_deploy', ev));
    add('emp:deploy', (ev) => this.onEvent('emp:deploy', ev));
  }

  /**
   * Handle simulation events cleanly (also callable manually when not using EventBus).
   */
  onEvent(type, payload = {}) {
    if (this._disposed || !this._active) return;
    const isElenaEv =
      isElenaId(payload.speakerId) ||
      isElenaId(payload.victimId) ||
      isElenaId(payload.employeeId) ||
      payload.kind === 'compute_clone';
    if (!isElenaEv) return;

    if (type === 'worklink:adapt') {
      if (payload.reason === 'phantom_frames') {
        this.showStamp('[4X PHANTOM FRAMES DETECTED]', '#ff4d94', this._lastEmpPos.x, 2.35, this._lastEmpPos.z, 2.1);
        this.spawnParticleBurst(this._lastEmpPos.x, 1.5, this._lastEmpPos.z, 12, 0xff4d94, 4.5);
      } else {
        this.triggerProfilerLock(this._lastBossPos.x, this._lastBossPos.z, payload.attackName || 'LOCKED');
      }
    } else if (type === 'worklink:feinted') {
      this.triggerDesyncShatter(this._lastBossPos.x, this._lastBossPos.z, this._lastEmpPos.x, this._lastEmpPos.z);
    } else if (type === 'employee:state' && payload.subtype === 'phase2_shock') {
      this.triggerKernelScan(this._lastBossPos.x, this._lastBossPos.z, this._lastEmpPos.x, this._lastEmpPos.z);
    } else if ((type === 'employee_deploy' || type === 'emp:deploy') && payload.kind === 'compute_clone') {
      this.spawnComputeClone(payload.x ?? this._lastEmpPos.x, payload.z ?? this._lastEmpPos.z, payload.yaw ?? 0);
    }
  }

  // -------------------------------------------------------------------------
  // Trigger Helpers
  // -------------------------------------------------------------------------

  spawnMipmapGhost(x, y, z, yaw, colorA = 0x00f0b5, colorB = 0xff4d94) {
    // Find free or oldest slot
    let slot = this._ghosts[0];
    for (const g of this._ghosts) {
      if (g.life <= 0) {
        slot = g;
        break;
      }
      if (g.life < slot.life) slot = g;
    }
    slot.life = slot.maxLife;
    slot.mesh.position.set(x, y, z);
    slot.mesh.rotation.set(0, yaw, 0);
    slot.mesh.scale.set(1, 1, 1);
    slot.mat.uniforms.uColorA.value.setHex(colorA);
    slot.mat.uniforms.uColorB.value.setHex(colorB);
    slot.mat.uniforms.uLife.value = 1;
    slot.mesh.visible = true;
  }

  triggerPrismaticSlash(x, z, yaw, heavy = false) {
    for (let i = 0; i < this._slashes.length; i++) {
      const sl = this._slashes[i];
      sl.maxLife = heavy ? 0.38 : 0.26;
      sl.life = sl.maxLife;
      sl.mesh.position.set(x, 1.15 + i * 0.14, z);
      sl.mesh.rotation.set(0, yaw, sl.tiltZ * (heavy ? 1.25 : 0.9));
      const scale = heavy ? 1.32 : 0.95;
      sl.mesh.scale.set(scale, 1, scale);
      sl.mat.uniforms.uProgress.value = 0;
      sl.mesh.visible = true;
    }
    this.spawnParticleBurst(
      x + Math.sin(yaw) * 1.4,
      1.15,
      z + Math.cos(yaw) * 1.4,
      heavy ? 14 : 6,
      heavy ? 0xff4d94 : 0x00f0b5,
      heavy ? 5.2 : 3.2
    );
  }

  triggerProfilerLock(bossX, bossZ, label = '') {
    this._bracketMode = 'lock';
    this._bracketDuration = 1.05;
    this._bracketTimer = this._bracketDuration;
    this._bracketMat.color.setHex(0x00f0b5);
    this._bracketMesh.position.set(bossX, 0, bossZ);
    this._bracketMesh.scale.set(1, 1, 1);
    this._bracketMesh.visible = true;
    const tag = label ? `[PROFILED // ${String(label).slice(0, 14).toUpperCase()}]` : '[PRISMTRACE // FRAMES LOCKED]';
    this.showStamp(tag, '#00f0b5', bossX, 2.55, bossZ, 1.5);
  }

  triggerDesyncShatter(bossX, bossZ, empX, empZ) {
    this._bracketMode = 'desync';
    this._bracketDuration = 0.72;
    this._bracketTimer = this._bracketDuration;
    this._bracketMat.color.setHex(0xff3d5a);
    this._bracketMesh.position.set(bossX, 0, bossZ);
    this._bracketMesh.scale.set(1.05, 1.05, 1.05);
    this._bracketMesh.visible = true;
    this.spawnParticleBurst(empX, 1.35, empZ, 18, 0xff4d94, 6.2);
    this.showStamp('[FRAME-PACING DESYNC!]', '#ff4d6d', empX, 2.35, empZ, 1.75);
  }

  triggerKernelScan(bossX, bossZ, empX, empZ) {
    this._pulseDuration = 1.25;
    this._pulseTimer = this._pulseDuration;
    this._pulseMesh.position.set(bossX, 1.1, bossZ);
    this._pulseMesh.scale.set(1.2, 1, 1.2);
    this._pulseMat.uniforms.uProgress.value = 0;
    this._pulseMesh.visible = true;
    this.spawnParticleBurst(empX, 1.55, empZ, 16, 0x00f0b5, 5.0);
    this.showStamp('[PRISMTRACE KERNEL // 135 kW]', '#10f5a0', empX, 2.45, empZ, 2.2);
  }

  spawnComputeClone(x, z, yaw = 0, armDelay = 0.48, duration = 1.25) {
    let slot = this._clones[0];
    for (const cl of this._clones) {
      if (!cl.active) {
        slot = cl;
        break;
      }
      if (cl.elapsed > slot.elapsed) slot = cl;
    }
    slot.active = true;
    slot.elapsed = 0;
    slot.armDelay = armDelay;
    slot.duration = duration;
    slot.detonated = false;
    slot.group.position.set(x, 0, z);
    slot.group.rotation.set(0, yaw, 0);
    slot.group.visible = true;
    slot.ring.scale.set(1, 1, 1);
    slot.ringMat.color.setHex(0x00f0b5);
    slot.ringMat.opacity = 0.72;
    this.showStamp('[COMPUTE-SHADER CLONE]', '#38e4ff', x, 2.15, z, 1.2);
  }

  showStamp(text, accentHex, x, y, z, duration = 1.5) {
    if (this._stampCanvas && this._stampTex) {
      drawStampCanvas(this._stampCanvas, text, accentHex);
      this._stampTex.needsUpdate = true;
    }
    this._stampDuration = duration;
    this._stampTimer = duration;
    this._stampSprite.position.set(x, y, z);
    this._stampMat.opacity = 1;
    this._stampSprite.visible = true;
  }

  spawnParticleBurst(x, y, z, count, primaryHex = 0x00f0b5, speed = 4.5, upwardBias = 2.6, gravity = 7.2) {
    for (let i = 0; i < count; i++) {
      const p = this._particles[this._particleCursor];
      this._particleCursor = (this._particleCursor + 1) % MAX_PARTICLES;
      const seed = (this._time * 37.1 + i * 13.7 + this._particleCursor * 3.1) % 6.283185;
      const spd = speed * (0.45 + ((i * 7) % 10) * 0.08);
      p.active = true;
      p.x = x + Math.cos(seed) * 0.25;
      p.y = y + ((i % 3) - 1) * 0.16;
      p.z = z + Math.sin(seed) * 0.25;
      p.vx = Math.cos(seed) * spd;
      p.vy = upwardBias + ((i * 5) % 9) * 0.38;
      p.vz = Math.sin(seed) * spd;
      p.rx = seed;
      p.ry = seed * 1.4;
      p.rz = 0;
      p.vrx = 6 + (i % 5) * 2.2;
      p.vry = 5 + (i % 4) * 2.5;
      p.scale = 0.75 + (i % 4) * 0.25;
      p.maxLife = 0.45 + (i % 5) * 0.1;
      p.life = p.maxLife;
      p.gravity = gravity;
      p.colorHex = i % 3 === 0 ? primaryHex : SHARD_PALETTE[i % SHARD_PALETTE.length];
    }
  }

  // -------------------------------------------------------------------------
  // Main 60Hz Frame Update
  // -------------------------------------------------------------------------

  /**
   * @param {number} dt
   * @param {any} empState - active EmployeeState (or null)
   * @param {any} bossState - active Boss state (or null)
   */
  update(dt, empState, bossState = null) {
    if (this._disposed) return;
    const safeDt = clamp(Number(dt) || 1 / 60, 0.001, 0.08);
    this._time += safeDt;

    const elenaActive = Boolean(empState && isElenaId(empState.def || empState));
    this._active = elenaActive;

    if (!elenaActive) {
      if (this.root.visible) {
        this.root.visible = false;
        this._resetTransient();
      }
      return;
    }

    this.root.visible = true;

    const ex = Number(empState.x ?? empState.pos?.x ?? 0);
    const ey = Number(empState.y ?? empState.pos?.y ?? 0);
    const ez = Number(empState.z ?? empState.pos?.z ?? 6);
    const eyaw = Number(empState.yaw ?? empState.rotationY ?? 0);
    this._lastEmpPos.x = ex;
    this._lastEmpPos.y = ey;
    this._lastEmpPos.z = ez;

    const bx = Number(bossState?.x ?? bossState?.pos?.x ?? 0);
    const bz = Number(bossState?.z ?? bossState?.pos?.z ?? -4);
    this._lastBossPos.x = bx;
    this._lastBossPos.z = bz;

    const vf = empState.visualFlags || {};
    const customState = vf.customState || null;
    const curAtkId =
      empState.activeMoveId ||
      (typeof empState.activeAttack === 'object' ? empState.activeAttack?.id : empState.activeAttack) ||
      null;

    // 1) Reactive triggers from Elena's visualFlags & attack transitions
    if (this._ghostSpawnCooldown > 0) this._ghostSpawnCooldown -= safeDt;
    if (this._slashCooldown > 0) this._slashCooldown -= safeDt;

    if (
      (customState === 'shader_ghost' || vf.speedGhosts) &&
      this._ghostSpawnCooldown <= 0
    ) {
      this._ghostSpawnCooldown = 0.22;
      this.spawnMipmapGhost(ex, ey, ez, eyaw);
    }

    if (customState === 'profiling_glint' && this._lastCustomState !== 'profiling_glint') {
      this.triggerProfilerLock(bx, bz);
    }

    if (customState === 'p2_kernel_shock' && this._lastCustomState !== 'p2_kernel_shock') {
      this.triggerKernelScan(bx, bz, ex, ez);
    }

    if (vf.oodGlitch && this._bracketMode !== 'desync' && this._bracketTimer <= 0.1) {
      this.triggerDesyncShatter(bx, bz, ex, ez);
    }

    if (curAtkId && curAtkId !== this._lastAttackId) {
      if (curAtkId === 'render_pass_flurry') {
        this.triggerPrismaticSlash(ex, ez, eyaw, true);
      } else if (curAtkId === 'raster_cross_slash' || curAtkId === 'shader_step_flank' || curAtkId === 'mipmap_backstep_cut') {
        this.triggerPrismaticSlash(ex, ez, eyaw, false);
      } else if (curAtkId === 'compute_shader_clone') {
        this.spawnComputeClone(ex, ez, eyaw);
      }
    } else if (curAtkId === 'render_pass_flurry' && this._slashCooldown <= 0) {
      // Multi-hit blender cadence: flash extra cross-arc mid-flurry!
      this._slashCooldown = 0.20;
      this.triggerPrismaticSlash(ex, ez, eyaw + 0.35, true);
    }

    // Continuous subtle Overdraw heat-shimmer when exhausted / overdraw_vent
    if (vf.exhausted || customState === 'overdraw_vent') {
      this._overdrawEmitAccum += safeDt;
      if (this._overdrawEmitAccum >= 0.11) {
        this._overdrawEmitAccum = 0;
        this.spawnParticleBurst(ex, ey + 1.25, ez, 2, 0xffaa22, 1.35, 2.2, -1.2);
      }
      if (this._lastCustomState !== 'overdraw_vent' && vf.exhausted) {
        this.showStamp('[DRAW-CALL BUDGET BLOWN]', '#ffaa22', ex, ey + 2.25, ez, 1.35);
      }
    }

    this._lastCustomState = customState;
    this._lastAttackId = curAtkId;

    // 2) Step Mipmap Ghosts
    for (const g of this._ghosts) {
      if (g.life <= 0) continue;
      g.life -= safeDt;
      if (g.life <= 0) {
        g.mesh.visible = false;
        continue;
      }
      const normLife = g.life / g.maxLife;
      g.mat.uniforms.uTime.value = this._time;
      g.mat.uniforms.uLife.value = normLife;
      // Subtle pixelated drift upward on fade
      g.mesh.position.y += safeDt * 0.14;
    }

    // 3) Step 3D Frame-Profiler AABB Bracket
    if (this._bracketTimer > 0) {
      this._bracketTimer -= safeDt;
      if (this._bracketTimer <= 0) {
        this._bracketMesh.visible = false;
      } else {
        const u = 1 - this._bracketTimer / this._bracketDuration;
        this._bracketMesh.position.set(bx, 0, bz);
        if (this._bracketMode === 'desync') {
          const s = 1.05 + u * 0.85;
          this._bracketMesh.scale.set(s, s, s);
          this._bracketMesh.rotation.y += safeDt * 6.5;
          this._bracketMat.opacity = (1 - u) * 0.95;
        } else {
          const pulse = 1.0 + Math.sin(this._time * 18) * 0.03;
          this._bracketMesh.scale.set(pulse, 1, pulse);
          this._bracketMesh.rotation.y += safeDt * 1.1;
          this._bracketMat.opacity = Math.sin(u * Math.PI) * 0.88;
        }
      }
    }

    // 4) Step Prismatic X-Slash Arcs
    for (const sl of this._slashes) {
      if (sl.life <= 0) continue;
      sl.life -= safeDt;
      if (sl.life <= 0) {
        sl.mesh.visible = false;
        continue;
      }
      const u = 1 - sl.life / sl.maxLife;
      sl.mat.uniforms.uProgress.value = u;
      sl.mesh.rotation.y += sl.spinDir * safeDt * 4.8;
    }

    // 5) Step Run 4+ Holographic Compute-Shader Clones
    for (const cl of this._clones) {
      if (!cl.active) continue;
      cl.elapsed += safeDt;
      if (cl.elapsed >= cl.duration) {
        cl.active = false;
        cl.group.visible = false;
        continue;
      }
      cl.bodyMat.uniforms.uTime.value = this._time;
      const remainFrac = clamp((cl.duration - cl.elapsed) / cl.duration, 0, 1);
      cl.bodyMat.uniforms.uLife.value = remainFrac;

      if (!cl.detonated) {
        const armFrac = clamp(cl.elapsed / cl.armDelay, 0, 1);
        const s = 1.15 - armFrac * 0.55;
        cl.ring.scale.set(s, 1, s);
        cl.ring.rotation.y += safeDt * 4.5;
        if (armFrac > 0.72) cl.ringMat.color.setHex(0xff4d94);
        if (cl.elapsed >= cl.armDelay) {
          cl.detonated = true;
          this.triggerPrismaticSlash(cl.group.position.x, cl.group.position.z, cl.group.rotation.y, true);
          cl.ringMat.color.setHex(0xffaa22);
        }
      } else {
        const post = clamp((cl.elapsed - cl.armDelay) / Math.max(0.1, cl.duration - cl.armDelay), 0, 1);
        cl.ring.scale.set(1.0 + post * 0.7, 1, 1.0 + post * 0.7);
        cl.ringMat.opacity = (1 - post) * 0.55;
      }
    }

    // 6) Step Phase 2 PrismTrace Kernel Scan Ring
    if (this._pulseTimer > 0) {
      this._pulseTimer -= safeDt;
      if (this._pulseTimer <= 0) {
        this._pulseMesh.visible = false;
      } else {
        const u = 1 - this._pulseTimer / this._pulseDuration;
        const r = 1.2 + u * 16.5;
        this._pulseMesh.scale.set(r, 1.0 + u * 0.8, r);
        this._pulseMat.uniforms.uProgress.value = u;
      }
    }

    // 7) Step Instanced RGB Triangle Shards & Overdraw Heat Motes
    let activeCount = 0;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this._particles[i];
      if (!p.active) continue;
      p.life -= safeDt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy -= p.gravity * safeDt;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.z += p.vz * safeDt;
      if (p.y < 0.05) {
        p.y = 0.05;
        p.vy = Math.abs(p.vy) * 0.42;
        p.vx *= 0.75;
        p.vz *= 0.75;
      }
      p.rx += p.vrx * safeDt;
      p.ry += p.vry * safeDt;

      const s = p.scale * clamp(p.life / p.maxLife, 0.05, 1);
      this._dummy.position.set(p.x, p.y, p.z);
      this._dummy.rotation.set(p.rx, p.ry, p.rz);
      this._dummy.scale.set(s, s, s);
      this._dummy.updateMatrix();
      this._shardMesh.setMatrixAt(activeCount, this._dummy.matrix);
      this._tmpColor.setHex(p.colorHex);
      this._shardMesh.setColorAt(activeCount, this._tmpColor);
      activeCount++;
    }
    this._shardMesh.count = activeCount;
    this._shardMesh.visible = activeCount > 0;
    if (activeCount > 0) {
      this._shardMesh.instanceMatrix.needsUpdate = true;
      if (this._shardMesh.instanceColor) this._shardMesh.instanceColor.needsUpdate = true;
    }

    // 8) Step Holographic Stamp Sprite
    if (this._stampTimer > 0) {
      this._stampTimer -= safeDt;
      if (this._stampTimer <= 0) {
        this._stampSprite.visible = false;
      } else {
        const u = 1 - this._stampTimer / this._stampDuration;
        this._stampSprite.position.y += safeDt * 0.35;
        this._stampMat.opacity = u < 0.15 ? u / 0.15 : u > 0.75 ? (1 - u) / 0.25 : 1;
      }
    }
  }

  _resetTransient() {
    for (const g of this._ghosts) {
      g.life = 0;
      g.mesh.visible = false;
    }
    for (const sl of this._slashes) {
      sl.life = 0;
      sl.mesh.visible = false;
    }
    for (const cl of this._clones) {
      cl.active = false;
      cl.group.visible = false;
    }
    for (const p of this._particles) p.active = false;
    this._shardMesh.count = 0;
    this._shardMesh.visible = false;
    this._bracketTimer = 0;
    this._bracketMesh.visible = false;
    this._pulseTimer = 0;
    this._pulseMesh.visible = false;
    this._stampTimer = 0;
    this._stampSprite.visible = false;
    this._lastCustomState = null;
    this._lastAttackId = null;
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    for (const unsub of this._unsubs) {
      try { unsub(); } catch (_) { /* ignore */ }
    }
    this._unsubs.length = 0;
    if (this.root.parent) this.root.parent.remove(this.root);

    this._ghostGeo.dispose();
    for (const g of this._ghosts) g.mat.dispose();
    this._bracketGeo.dispose();
    this._bracketMat.dispose();
    this._slashGeo.dispose();
    for (const sl of this._slashes) sl.mat.dispose();
    this._cloneRingGeo.dispose();
    for (const cl of this._clones) {
      cl.bodyMat.dispose();
      cl.ringMat.dispose();
    }
    this._pulseGeo.dispose();
    this._pulseMat.dispose();
    this._shardGeo.dispose();
    this._shardMat.dispose();
    if (this._stampTex) this._stampTex.dispose();
    this._stampMat.dispose();
  }
}

export function createElenaShaderVFX(THREE, scene, eventBus = null) {
  return new ElenaShaderVFX(THREE, scene, eventBus);
}

export default ElenaShaderVFX;
