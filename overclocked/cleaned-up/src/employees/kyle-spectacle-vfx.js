/**
 * Kyle Briggs (Secret C — Night-Shift QA "Box-Head Speedrunner")
 * Bespoke 3D Spectacle VFX Module
 * Owner: Session 64 (@employees)
 *
 * Pure render-layer Three.js module (NEVER imported by headless src/sim/).
 * Zero external assets, zero real trademarks, ~6 total draw calls while Kyle
 * is active, and 0 draw calls (root.visible = false) for all other employees!
 *
 * Signature Spectacle Elements:
 *  1. Physical Tumbling VTX 9090 Foundry Edition GPU-Box Helmet Pop (<=30% HP):
 *     Launches off Kyle's head with parabolic gravity, 3-axis spin & marble floor
 *     bounces, resting on the penthouse floor for the remainder of the duel!
 *  2. 48-Instance Bouncing 3D RGB Mechanical Keycaps (1 InstancedMesh draw call):
 *     Erupts on Keycap Scatter, Ctrl+Alt+Del Macro Flurry, Spacebar Repro Slam,
 *     and Helmet Pop — skittering across obsidian marble with cycling neon glow.
 *  3. Diegetic 3D QA Debug Collider Wireframe Glitch:
 *     Briefly flickers green QA collision-box & axis crosshairs around Kyle when
 *     caught Off-Script (WorkLink feint), rude-bow-interrupted, or helmet-popped.
 *  4. Holographic QA Ticket / Speedrun Split World Stamps:
 *     [GLHF // SPLITS LIVE], [P0 BUG // NO BOW DETECTED], [RUN DEAD // MARATHON],
 *     [REGRESSION // PATCH NOTES?], [ANY% P2 SKIP // SPLIT VALID], [BOX POPPED!].
 *  5. Subtle Diegetic Shoulder Split-Timer Badge (emerald GOLD -> crimson LOSS).
 *
 * Integration (3 lines in src/main.js or src/render/run-mutators-vfx.js):
 *   import { KyleSpectacleVFX } from './employees/kyle-spectacle-vfx.js';
 *   const kyleVfx = new KyleSpectacleVFX(THREE, scene, eventBus);
 *   kyleVfx.update(dt, simState.employee, simState.boss);
 */

const MAX_KEYCAPS = 48;
const KEYCAP_PALETTE = [0x00f5b8, 0x00d8ff, 0xff4dd2, 0xffe038, 0x38ff7a, 0x5c9eff];

function isKyleId(id) {
  if (!id) return false;
  const norm = String(id).toLowerCase().replace(/-/g, '_');
  return norm === 'emp_13_kyle' || norm === 'emp_13' || norm.includes('kyle') || norm === '13';
}

function createCanvas2D(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeGpuBoxFrontTexture(THREE) {
  const c = createCanvas2D(512, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#12181e';
  ctx.fillRect(0, 0, 512, 512);

  // Diagonal Verdant emerald racing stripe
  ctx.fillStyle = '#22dc5c';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(512, 0);
  ctx.lineTo(512, 118);
  ctx.lineTo(0, 74);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0b1014';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('VERDANT SILICON', 24, 52);

  ctx.fillStyle = '#eefaf3';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText('VTX 9090', 26, 178);

  ctx.fillStyle = '#38ff7a';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('FOUNDRY EDITION', 28, 218);

  // Hand-cut crooked cardboard eye slits
  ctx.strokeStyle = '#9c7c52';
  ctx.lineWidth = 6;
  ctx.fillStyle = '#040608';
  ctx.save();
  ctx.translate(155, 290);
  ctx.rotate(-0.08);
  ctx.fillRect(-52, -24, 104, 48);
  ctx.strokeRect(-52, -24, 104, 48);
  ctx.restore();

  ctx.save();
  ctx.translate(352, 286);
  ctx.rotate(0.06);
  ctx.fillRect(-52, -24, 104, 48);
  ctx.strokeRect(-52, -24, 104, 48);
  ctx.restore();

  // Bottom QA Sample spec plate
  ctx.fillStyle = '#1b262e';
  ctx.fillRect(24, 386, 464, 96);
  ctx.strokeStyle = '#38ff7a';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 386, 464, 96);

  ctx.fillStyle = '#38ff7a';
  ctx.font = 'bold 30px monospace';
  ctx.fillText('4X PHANTOM FRAMES', 52, 430);
  ctx.fillStyle = '#c8d8e4';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('QA SAMPLE // DO NOT RETAIL', 68, 464);

  const tex = new THREE.CanvasTexture(c);
  if ('colorSpace' in tex && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function drawStampCanvas(canvas, title, subtitle, accentHex) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Dark translucent pill with glowing QA ticket border
  ctx.fillStyle = 'rgba(10, 14, 18, 0.88)';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(12, 12, w - 24, h - 24, 14);
  ctx.fill();
  ctx.stroke();

  // Corner tech ticks
  ctx.fillStyle = accentHex;
  ctx.fillRect(26, 26, 10, h - 52);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 36px monospace';
  ctx.fillText(title, 52, subtitle ? h * 0.39 : h * 0.5);

  if (subtitle) {
    ctx.fillStyle = '#e6f2ec';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(subtitle, 52, h * 0.72);
  }
}

function drawSplitPillCanvas(canvas, timeLabel, isGold, isBoxPopped) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const border = isGold ? '#28ff78' : '#ff3b5c';
  ctx.fillStyle = 'rgba(9, 13, 18, 0.82)';
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(6, 6, w - 12, h - 12, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = border;
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const tag = isBoxPopped ? 'FINAL SPLIT' : isGold ? 'GOLD PACE' : 'MARATHON';
  ctx.fillText(tag, 18, h * 0.32);

  ctx.fillStyle = '#f2fff8';
  ctx.font = 'bold 32px monospace';
  ctx.fillText(timeLabel || '0:00.00', 18, h * 0.70);
}

export class KyleSpectacleVFX {
  /**
   * @param {typeof import('three')} THREE
   * @param {import('three').Scene} scene
   * @param {object} [eventBus]
   */
  constructor(THREE, scene, eventBus = null) {
    this.THREE = THREE;
    this.scene = scene;
    this.eventBus = eventBus;
    this.active = false;
    this.disposed = false;
    this._unsubs = [];

    this.root = new THREE.Group();
    this.root.name = 'kyle_spectacle_vfx';
    this.root.visible = false;
    if (scene && typeof scene.add === 'function') {
      scene.add(this.root);
    }

    // Reusable scratch math (ZERO per-frame GC allocation!)
    this._m4 = new THREE.Matrix4();
    this._pos = new THREE.Vector3();
    this._quat = new THREE.Quaternion();
    this._euler = new THREE.Euler();
    this._scale = new THREE.Vector3();
    this._color = new THREE.Color();

    // Tracking state
    this._time = 0;
    this._lastEmpX = 0;
    this._lastEmpZ = 8;
    this._lastBossX = 0;
    this._lastBossZ = -6;
    this._boxPopped = false;
    this._lastAnimState = '';
    this._lastSplitText = '';
    this._lastSplitGold = true;
    this._lastSplitPopped = false;
    this._wireframeTimer = 0;
    this._wireframeColor = 0x00f5a0;
    this._ringTimer = 0;
    this._ringDuration = 0.65;
    this._ringMaxRadius = 5.5;
    this._stampTimer = 0;
    this._stampDuration = 1.8;

    this._buildTumblingGpuBox();
    this._buildKeycapInstances();
    this._buildQaWireframe();
    this._buildFloorPulseRing();
    this._buildStampSprite();
    this._buildShoulderSplitBadge();
    this._bindEvents();
  }

  _buildTumblingGpuBox() {
    const T = this.THREE;
    const frontTex = makeGpuBoxFrontTexture(T);
    const matFront = new T.MeshStandardMaterial({
      color: 0xffffff,
      map: frontTex,
      roughness: 0.55,
      metalness: 0.08,
    });
    const matSide = new T.MeshStandardMaterial({ color: 0x161c22, roughness: 0.68, metalness: 0.05 });
    const matTop = new T.MeshStandardMaterial({ color: 0x22cc54, roughness: 0.58, metalness: 0.05 });
    const matFlap = new T.MeshStandardMaterial({ color: 0x8d6e46, roughness: 0.88, metalness: 0.0 });

    const boxGeo = new T.BoxGeometry(0.29, 0.31, 0.27);
    const boxMesh = new T.Mesh(boxGeo, [matSide, matSide, matTop, matSide, matFront, matSide]);
    boxMesh.castShadow = true;
    boxMesh.receiveShadow = true;

    const flapGeo = new T.BoxGeometry(0.11, 0.06, 0.01);
    const flapL = new T.Mesh(flapGeo, matFlap);
    flapL.position.set(-0.10, -0.175, 0.02);
    flapL.rotation.z = -0.36;
    const flapR = new T.Mesh(flapGeo, matFlap);
    flapR.position.set(0.10, -0.175, 0.02);
    flapR.rotation.z = 0.36;
    boxMesh.add(flapL, flapR);

    boxMesh.visible = false;
    this.root.add(boxMesh);

    this._gpuBox = {
      mesh: boxMesh,
      tex: frontTex,
      mats: [matFront, matSide, matTop, matFlap],
      geos: [boxGeo, flapGeo],
      active: false,
      settled: false,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
    };
  }

  _buildKeycapInstances() {
    const T = this.THREE;
    // Beveled sculpted keycap (4-sided truncated pyramid)
    const geo = new T.CylinderGeometry(0.024, 0.036, 0.024, 4, 1);
    geo.rotateY(Math.PI / 4);
    const mat = new T.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x18e090,
      emissiveIntensity: 0.85,
      roughness: 0.32,
      metalness: 0.25,
    });
    const inst = new T.InstancedMesh(geo, mat, MAX_KEYCAPS);
    inst.frustumCulled = false;
    inst.count = 0;
    this.root.add(inst);

    this._keycaps = {
      mesh: inst,
      geo,
      mat,
      cursor: 0,
      pool: Array.from({ length: MAX_KEYCAPS }, () => ({
        alive: false,
        age: 0,
        life: 4.5,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rotX: 0,
        rotY: 0,
        rotZ: 0,
        vRotX: 0,
        vRotY: 0,
        vRotZ: 0,
        colorHex: 0x00f5b8,
      })),
    };
  }

  _buildQaWireframe() {
    const T = this.THREE;
    const boxGeo = new T.BoxGeometry(1.12, 1.88, 1.12);
    const edges = new T.EdgesGeometry(boxGeo);
    boxGeo.dispose();
    const mat = new T.LineBasicMaterial({
      color: 0x00ff9c,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const lines = new T.LineSegments(edges, mat);
    lines.position.y = 0.94;
    lines.visible = false;
    this.root.add(lines);
    this._wireframe = { lines, geo: edges, mat };
  }

  _buildFloorPulseRing() {
    const T = this.THREE;
    const geo = new T.RingGeometry(0.82, 1.0, 36);
    geo.rotateX(-Math.PI / 2);
    const mat = new T.MeshBasicMaterial({
      color: 0xffd740,
      transparent: true,
      opacity: 0,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.position.y = 0.05;
    mesh.visible = false;
    this.root.add(mesh);
    this._ring = { mesh, geo, mat };
  }

  _buildStampSprite() {
    const T = this.THREE;
    const canvas = createCanvas2D(640, 144);
    const tex = canvas ? new T.CanvasTexture(canvas) : null;
    if (tex && 'colorSpace' in tex && T.SRGBColorSpace) {
      tex.colorSpace = T.SRGBColorSpace;
    }
    const mat = new T.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
    });
    const sprite = new T.Sprite(mat);
    sprite.scale.set(2.55, 0.58, 1);
    sprite.visible = false;
    this.root.add(sprite);
    this._stamp = { sprite, mat, tex, canvas };
  }

  _buildShoulderSplitBadge() {
    const T = this.THREE;
    const canvas = createCanvas2D(256, 96);
    drawSplitPillCanvas(canvas, '0:00.00', true, false);
    const tex = canvas ? new T.CanvasTexture(canvas) : null;
    if (tex && 'colorSpace' in tex && T.SRGBColorSpace) {
      tex.colorSpace = T.SRGBColorSpace;
    }
    const mat = new T.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const sprite = new T.Sprite(mat);
    sprite.scale.set(1.05, 0.40, 1);
    sprite.visible = false;
    this.root.add(sprite);
    this._splitPill = { sprite, mat, tex, canvas };
  }

  _bindEvents() {
    const bus = this.eventBus;
    if (!bus || typeof bus.on !== 'function') return;

    const sub = (evt, fn) => {
      const off = bus.on(evt, fn);
      if (typeof off === 'function') this._unsubs.push(off);
      else if (typeof bus.off === 'function') this._unsubs.push(() => bus.off(evt, fn));
    };

    sub('kyle_bow_honored', () => {
      if (!this.active) return;
      this.showStamp('[GLHF // SPLITS LIVE]', 'HONORABLE DUEL · GOLD PACE', '#28ff78', 1.6);
      this.triggerRing(this._lastEmpX, this._lastEmpZ, 0x28ff78, 3.8, 0.55);
    });

    sub('kyle_bow_disrespected', () => {
      if (!this.active) return;
      this.showStamp('[P0 BUG // NO BOW]', 'RGB OVERDRIVE ENGAGED', '#ff3b5c', 2.1);
      this.triggerWireframe(0xff3b5c, 1.0);
      this.spawnKeycapBurst(this._lastEmpX, this._lastEmpZ, 16, 1.3);
    });

    sub('kyle_no_hit_broken', (p = {}) => {
      if (!this.active) return;
      const split = p.splitLabel ? `SPLIT ${p.splitLabel}` : 'SWITCHING TO MARATHON STRATS';
      this.showStamp('[RUN DEAD // NO-HIT LOST]', split, '#ff4d6d', 1.9);
      this.triggerWireframe(0xff4d6d, 0.55);
      this.spawnKeycapBurst(this._lastEmpX, this._lastEmpZ, 12, 1.1);
    });

    sub('emp:helmet_pop', (p = {}) => {
      if (!this.active) return;
      this.triggerHelmetPop(p.x ?? this._lastEmpX, p.z ?? this._lastEmpZ);
    });

    sub('employee_force_phase2', (p = {}) => {
      if (!this.active || !isKyleId(p.employeeId)) return;
      this.showStamp('[ANY% P2 SKIP]', 'FORCING PHASE 2 FOR VALID SPLIT', '#ffd740', 2.2);
      this.triggerRing(this._lastEmpX, this._lastEmpZ, 0xffd740, 7.2, 0.85);
      this.spawnKeycapBurst(this._lastEmpX, this._lastEmpZ, 18, 1.4);
    });

    sub('worklink:feinted', (p = {}) => {
      if (!this.active || !isKyleId(p.victimId || p.employeeId)) return;
      this.showStamp('[REGRESSION // OFF-SCRIPT]', 'NOT IN THE PATCH NOTES!', '#ffbb33', 1.5);
      this.triggerWireframe(0xffbb33, 0.75);
    });
  }

  /** Reset all active particles, stamps & physical GPU box for a fresh Kyle duel. */
  reset() {
    this._boxPopped = false;
    this._lastAnimState = '';
    this._wireframeTimer = 0;
    this._ringTimer = 0;
    this._stampTimer = 0;

    this._gpuBox.active = false;
    this._gpuBox.settled = false;
    this._gpuBox.mesh.visible = false;

    this._wireframe.lines.visible = false;
    this._ring.mesh.visible = false;
    this._stamp.sprite.visible = false;

    for (let i = 0; i < MAX_KEYCAPS; i++) {
      this._keycaps.pool[i].alive = false;
    }
    this._keycaps.mesh.count = 0;
  }

  /** Launch the physical tumbling VTX 9090 Foundry Edition GPU retail box off Kyle's head! */
  triggerHelmetPop(x, z) {
    if (this._boxPopped) return;
    this._boxPopped = true;

    const dx = x - this._lastBossX;
    const dz = z - this._lastBossZ;
    const len = Math.max(0.001, Math.hypot(dx, dz));
    const nx = dx / len;
    const nz = dz / len;

    const b = this._gpuBox;
    b.active = true;
    b.settled = false;
    b.mesh.visible = true;
    b.mesh.position.set(x, 1.68, z);
    b.mesh.rotation.set(0.15, Math.atan2(-nx, -nz), 0.08);
    b.vx = nx * 4.4 + nz * 1.4;
    b.vy = 5.2;
    b.vz = nz * 4.4 - nx * 1.4;
    b.rx = 7.5;
    b.ry = 5.2;
    b.rz = -8.4;

    this.showStamp('[VTX-9090 BOX POPPED!]', 'UNMASKED · FINAL SPLIT', '#00f0ff', 2.1);
    this.triggerWireframe(0x00f0ff, 0.75);
    this.triggerRing(x, z, 0x00f0ff, 5.2, 0.65);
    this.spawnKeycapBurst(x, z, 20, 1.35);
  }

  /** Spawn bouncing sculpted 3D RGB mechanical keycaps! */
  spawnKeycapBurst(x, z, count = 14, power = 1.0) {
    const pool = this._keycaps.pool;
    for (let i = 0; i < count; i++) {
      const idx = this._keycaps.cursor % MAX_KEYCAPS;
      this._keycaps.cursor += 1;
      const p = pool[idx];
      const angle = (i / Math.max(1, count)) * Math.PI * 2 + (idx % 7) * 0.19;
      const spd = (2.4 + ((idx * 37) % 100) / 32) * power;
      p.alive = true;
      p.age = 0;
      p.life = 4.2 + ((idx * 17) % 10) * 0.22;
      p.x = x + Math.cos(angle) * 0.35;
      p.y = 1.05 + ((idx % 5) * 0.08);
      p.z = z + Math.sin(angle) * 0.35;
      p.vx = Math.cos(angle) * spd;
      p.vy = (2.8 + ((idx * 23) % 10) * 0.25) * power;
      p.vz = Math.sin(angle) * spd;
      p.rotX = angle;
      p.rotY = angle * 1.3;
      p.rotZ = 0;
      p.vRotX = 8 + (idx % 6) * 2;
      p.vRotY = -6 - (idx % 5) * 2;
      p.vRotZ = 5;
      p.colorHex = KEYCAP_PALETTE[idx % KEYCAP_PALETTE.length];
    }
  }

  triggerWireframe(colorHex = 0x00ff9c, duration = 0.6) {
    this._wireframeColor = colorHex;
    this._wireframeTimer = Math.max(this._wireframeTimer, duration);
    this._wireframe.mat.color.setHex(colorHex);
    this._wireframe.lines.visible = true;
  }

  triggerRing(x, z, colorHex = 0xffd740, maxRadius = 5.5, duration = 0.65) {
    this._ring.mesh.position.set(x, 0.05, z);
    this._ring.mat.color.setHex(colorHex);
    this._ring.mesh.visible = true;
    this._ringMaxRadius = maxRadius;
    this._ringDuration = duration;
    this._ringTimer = duration;
  }

  showStamp(title, subtitle, accentHex = '#28ff78', duration = 1.8) {
    drawStampCanvas(this._stamp.canvas, title, subtitle, accentHex);
    if (this._stamp.tex) this._stamp.tex.needsUpdate = true;
    this._stampDuration = duration;
    this._stampTimer = duration;
    this._stamp.sprite.visible = true;
  }

  /**
   * Call once per rendered frame. Automatically activates only while Kyle is the
   * active employee, keeping 0 draw calls for Employees #1–#12.
   */
  update(dt, empState, bossState = null) {
    if (this.disposed) return;
    const safeDt = Math.min(0.05, Math.max(0, Number(dt) || 0));
    this._time += safeDt;

    const kylePresent = Boolean(empState && isKyleId(empState.id || empState.employeeId));
    if (!kylePresent) {
      if (this.active) {
        this.active = false;
        this.root.visible = false;
        this.reset();
      }
      return;
    }

    if (!this.active) {
      this.active = true;
      this.root.visible = true;
      this.reset();
    }

    const ex = Number(empState.x ?? 0);
    const ez = Number(empState.z ?? 0);
    this._lastEmpX = ex;
    this._lastEmpZ = ez;
    if (bossState) {
      this._lastBossX = Number(bossState.x ?? 0);
      this._lastBossZ = Number(bossState.z ?? 0);
    }

    const vf = empState.visualFlags || {};
    const animState = empState.animState || '';

    // Fallback polling in case events weren't bridged via eventBus
    if (vf.boxKnockedOff && !this._boxPopped) {
      this.triggerHelmetPop(ex, ez);
    }
    if (vf.offScriptGlitch && this._wireframeTimer <= 0.05) {
      this.triggerWireframe(0xffbb33, 0.45);
    }

    // Trigger RGB keycap scatter bursts on signature keyboard attack transitions!
    if (animState !== this._lastAnimState) {
      this._lastAnimState = animState;
      if (animState === 'attack_ranged' || animState === 'ctrl_alt_del' || animState === 'attack_heavy') {
        this.spawnKeycapBurst(ex, ez, animState === 'attack_ranged' ? 16 : 10, 1.05);
      }
    }

    // 1. Update Tumbling Physical VTX 9090 GPU Box
    this._stepGpuBox(safeDt);

    // 2. Update 48 Instanced RGB Mechanical Keycaps
    this._stepKeycaps(safeDt);

    // 3. Update QA Debug Wireframe Collider
    if (this._wireframeTimer > 0) {
      this._wireframeTimer = Math.max(0, this._wireframeTimer - safeDt);
      this._wireframe.lines.visible = this._wireframeTimer > 0;
      const jitter = Math.sin(this._time * 65) * 0.025;
      this._wireframe.lines.position.set(ex + jitter, 0.94, ez);
      this._wireframe.mat.opacity = Math.min(0.9, this._wireframeTimer * 2.2);
    } else {
      this._wireframe.lines.visible = false;
    }

    // 4. Update Expanding Floor Pulse Ring
    if (this._ringTimer > 0) {
      this._ringTimer = Math.max(0, this._ringTimer - safeDt);
      const t = 1 - this._ringTimer / Math.max(0.01, this._ringDuration);
      const r = 0.6 + t * this._ringMaxRadius;
      this._ring.mesh.scale.set(r, 1, r);
      this._ring.mat.opacity = (1 - t) * 0.85;
      this._ring.mesh.visible = this._ringTimer > 0;
    } else {
      this._ring.mesh.visible = false;
    }

    // 5. Update Floating QA Ticket World Stamp
    if (this._stampTimer > 0) {
      this._stampTimer = Math.max(0, this._stampTimer - safeDt);
      const t = 1 - this._stampTimer / Math.max(0.01, this._stampDuration);
      const pop = t < 0.12 ? 0.65 + (t / 0.12) * 0.45 : 1.0 + Math.sin(t * Math.PI) * 0.05;
      this._stamp.sprite.position.set(ex, 2.38 + t * 0.35, ez);
      this._stamp.sprite.scale.set(2.55 * pop, 0.58 * pop, 1);
      this._stamp.mat.opacity = t > 0.72 ? (1 - t) / 0.28 : 0.96;
      this._stamp.sprite.visible = this._stampTimer > 0;
    } else {
      this._stamp.sprite.visible = false;
    }

    // 6. Update Subtle Diegetic Shoulder Split-Timer Pill
    const isDead = empState.state === 'dead' || (empState.hp ?? 1) <= 0;
    if (!isDead) {
      this._splitPill.sprite.visible = true;
      this._splitPill.sprite.position.set(ex + 0.68, 1.88 + Math.sin(this._time * 3.5) * 0.04, ez);
      const timeLabel = vf.splitTimeLabel || '0:00.00';
      const isGold = vf.noHitStreak !== false && !vf.noHitBroken;
      const isPopped = Boolean(vf.boxKnockedOff);
      // Redraw only ~10x/sec or on status flip (near-zero canvas cost!)
      const quantized = timeLabel.slice(0, -1);
      if (quantized !== this._lastSplitText || isGold !== this._lastSplitGold || isPopped !== this._lastSplitPopped) {
        this._lastSplitText = quantized;
        this._lastSplitGold = isGold;
        this._lastSplitPopped = isPopped;
        drawSplitPillCanvas(this._splitPill.canvas, timeLabel, isGold, isPopped);
        if (this._splitPill.tex) this._splitPill.tex.needsUpdate = true;
      }
    } else {
      this._splitPill.sprite.visible = false;
    }
  }

  _stepGpuBox(dt) {
    const b = this._gpuBox;
    if (!b.active || b.settled) return;

    b.vy -= 14.5 * dt;
    b.mesh.position.x += b.vx * dt;
    b.mesh.position.y += b.vy * dt;
    b.mesh.position.z += b.vz * dt;
    b.mesh.rotation.x += b.rx * dt;
    b.mesh.rotation.y += b.ry * dt;
    b.mesh.rotation.z += b.rz * dt;

    // Keep box inside Penthouse arena walls (R = 17.3m)
    const rad = Math.hypot(b.mesh.position.x, b.mesh.position.z);
    if (rad > 17.2) {
      const s = 17.2 / rad;
      b.mesh.position.x *= s;
      b.mesh.position.z *= s;
      b.vx *= -0.5;
      b.vz *= -0.5;
    }

    // Floor bounce on marble
    if (b.mesh.position.y <= 0.155) {
      b.mesh.position.y = 0.155;
      if (Math.abs(b.vy) > 0.65) {
        b.vy = -b.vy * 0.42;
        b.vx *= 0.72;
        b.vz *= 0.72;
        b.rx *= 0.62;
        b.ry *= 0.65;
        b.rz *= 0.62;
      } else {
        b.vy = 0;
        b.vx *= Math.max(0, 1 - 6 * dt);
        b.vz *= Math.max(0, 1 - 6 * dt);
        b.rx *= Math.max(0, 1 - 7 * dt);
        b.ry *= Math.max(0, 1 - 7 * dt);
        b.rz *= Math.max(0, 1 - 7 * dt);
        if (Math.hypot(b.vx, b.vz) < 0.08) {
          b.settled = true;
        }
      }
    }
  }

  _stepKeycaps(dt) {
    const pool = this._keycaps.pool;
    const mesh = this._keycaps.mesh;
    let visibleCount = 0;

    for (let i = 0; i < MAX_KEYCAPS; i++) {
      const p = pool[i];
      if (!p.alive) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.alive = false;
        continue;
      }

      if (p.y > 0.015 || p.vy > 0.05) {
        p.vy -= 16.0 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rotX += p.vRotX * dt;
        p.rotY += p.vRotY * dt;
        p.rotZ += p.vRotZ * dt;

        if (p.y <= 0.015) {
          p.y = 0.015;
          if (Math.abs(p.vy) > 0.8) {
            p.vy = -p.vy * 0.44;
            p.vx *= 0.65;
            p.vz *= 0.65;
            p.vRotX *= 0.5;
            p.vRotY *= 0.5;
          } else {
            p.vy = 0;
            p.vx = 0;
            p.vz = 0;
            p.rotX = 0;
            p.rotZ = 0;
          }
        }
      }

      const fade = p.age > p.life * 0.78 ? Math.max(0.01, (p.life - p.age) / (p.life * 0.22)) : 1.0;
      this._pos.set(p.x, p.y, p.z);
      this._euler.set(p.rotX, p.rotY, p.rotZ);
      this._quat.setFromEuler(this._euler);
      this._scale.setScalar(fade);
      this._m4.compose(this._pos, this._quat, this._scale);
      mesh.setMatrixAt(visibleCount, this._m4);
      this._color.setHex(p.colorHex);
      mesh.setColorAt(visibleCount, this._color);
      visibleCount += 1;
    }

    mesh.count = visibleCount;
    if (visibleCount > 0) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const off of this._unsubs) {
      try { off(); } catch (_) {}
    }
    this._unsubs.length = 0;
    if (this.scene && this.root.parent === this.scene) {
      this.scene.remove(this.root);
    }
    this._gpuBox.geos.forEach((g) => g.dispose());
    this._gpuBox.mats.forEach((m) => m.dispose());
    this._gpuBox.tex?.dispose();
    this._keycaps.geo.dispose();
    this._keycaps.mat.dispose();
    this._wireframe.geo.dispose();
    this._wireframe.mat.dispose();
    this._ring.geo.dispose();
    this._ring.mat.dispose();
    this._stamp.mat.dispose();
    this._stamp.tex?.dispose();
    this._splitPill.mat.dispose();
    this._splitPill.tex?.dispose();
  }
}

export default KyleSpectacleVFX;
