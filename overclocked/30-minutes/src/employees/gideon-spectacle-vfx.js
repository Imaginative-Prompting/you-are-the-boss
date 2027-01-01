/**
 * Gideon Shaw (Emp #09 — Distinguished Architect, 12 yrs)
 * Bespoke 3D Lithography & Fake-Heal Spectacle VFX Module
 * Owner: Session 60 (@employees)
 *
 * Pure render-layer ES Module (ZERO top-level Three.js or DOM imports!).
 * Safe to import in Node 24 headless tests & browser WebGL2 alike.
 * Budget: <= 7 pooled draw calls while Gideon is active; 0 draw calls (root.visible=false)
 * for all other employees! Zero external assets, zero real trademarks, zero per-frame GC.
 *
 * Signature 3D Visual Spectacles:
 *  1. Die-Split Lithography Floor Blueprint Projector (15m etched golden-emerald 3nm
 *     die-grid strip + Run 5+ Rev2 Twin Crossing Blueprint Beams at +/-0.22 rad!).
 *  2. Marble Floor-Embed Silicon Fissure Decal + 48-Instance Pooled Silicon-Spark
 *     Fountain (1 InstancedMesh DC) telegraphing Gideon's micro_recovery window!
 *  3. Readable Fake-Heal Bait Hip-Blade Glint Star (amber-gold 4-point optical glint
 *     behind Gideon's hip with NO heal steam) + Explosive Golden Shard Shatter on Bluff Called!
 *  4. Bus-Bar Poise Anchor Hexagonal Copper Shield orbiting Gideon during Tape-Out Lock.
 *  5. Phase-2 Overclocked Wafer Diffraction Floor Halo & Run-5 Rev2 Gold Circuit Ring.
 *  6. Floating Holographic Foundry Callout Stamps ([THERMOS EMPTY], [BLUFF CALLED! +25%],
 *     [WAFER EMBEDDED], [BUS-BAR SHATTERED], [THERMAL SPEC EXCEEDED]).
 *
 * Integration (3 lines in src/systems/extras-hub.js or src/main.js):
 *   import { createGideonSpectacleVFX } from './employees/gideon-spectacle-vfx.js';
 *   const gideonVfx = createGideonSpectacleVFX(THREE, scene, eventBus);
 *   gideonVfx.update(dt, simState.employee, simState.boss, frameEvents);
 */

const MAX_SPARKS = 48;
const SPARK_PALETTE = [0xf5c542, 0x22e58b, 0xffe484, 0x38e4ff, 0xd4af37, 0x10b981];

function isGideonId(idOrEmp) {
  if (!idOrEmp) return false;
  if (typeof idOrEmp === 'object') {
    if (idOrEmp.index === 9 || idOrEmp.order === 9) return true;
    return isGideonId(idOrEmp.id || idOrEmp.slug || idOrEmp.shortId || idOrEmp.name);
  }
  const norm = String(idOrEmp).toLowerCase().replace(/-/g, '_');
  return norm === 'emp_09_gideon' || norm === 'emp_09' || norm.includes('gideon') || norm === '9';
}

function makeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(THREE, canvas) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  if ('colorSpace' in tex && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural 128x512 golden-emerald photolithography blueprint trace texture
 * (oriented lengthwise along V / +Z so rails, 3nm die cells & center cleave laser
 * project straight down the 15m Die-Split Wave vector!).
 */
function makeBlueprintFloorTexture(THREE) {
  const c = makeCanvas(128, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 128, 512);

  // Longitudinal emerald-gold beam envelope fading cleanly at near & far tips
  const bg = ctx.createLinearGradient(0, 512, 0, 0);
  bg.addColorStop(0.0, 'rgba(34, 229, 139, 0.04)');
  bg.addColorStop(0.12, 'rgba(34, 229, 139, 0.36)');
  bg.addColorStop(0.60, 'rgba(245, 197, 66, 0.40)');
  bg.addColorStop(0.90, 'rgba(34, 229, 139, 0.20)');
  bg.addColorStop(1.0, 'rgba(34, 229, 139, 0.0)');
  ctx.fillStyle = bg;
  ctx.fillRect(14, 0, 100, 512);

  // Outer precision titanium-gold rail lines running full 15m length
  ctx.strokeStyle = 'rgba(245, 197, 66, 0.92)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(18, 10);
  ctx.lineTo(18, 502);
  ctx.moveTo(110, 10);
  ctx.lineTo(110, 502);
  ctx.stroke();

  // Etched 3nm silicon die-grid cells
  ctx.strokeStyle = 'rgba(34, 229, 139, 0.72)';
  ctx.lineWidth = 1.5;
  for (let y = 24; y < 496; y += 32) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(110, y);
    ctx.stroke();
  }
  for (let x = 36; x < 110; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x, 500);
    ctx.stroke();
  }

  // Center lithography cleave laser core + alignment fiducial crosshairs
  ctx.strokeStyle = 'rgba(255, 240, 170, 0.96)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 12);
  ctx.lineTo(64, 496);
  ctx.stroke();

  ctx.strokeStyle = '#ffe580';
  ctx.lineWidth = 2;
  for (let y = 64; y <= 448; y += 96) {
    ctx.beginPath();
    ctx.moveTo(54, y);
    ctx.lineTo(74, y);
    ctx.moveTo(64, y - 10);
    ctx.lineTo(64, y + 10);
    ctx.stroke();
    ctx.strokeRect(50, y - 14, 28, 28);
  }

  // Forward chevron ticks pointing toward target
  ctx.strokeStyle = 'rgba(255, 236, 153, 0.90)';
  ctx.lineWidth = 2.5;
  for (let y = 112; y <= 400; y += 96) {
    ctx.beginPath();
    ctx.moveTo(32, y + 14);
    ctx.lineTo(64, y - 4);
    ctx.lineTo(96, y + 14);
    ctx.stroke();
  }

  return finalizeTexture(THREE, c);
}

/**
 * Procedural 256x256 glowing marble floor-embed silicon fracture decal.
 */
function makeEmbedFissureTexture(THREE) {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 256);

  // Radial molten gold-emerald wafer heat core
  const rad = ctx.createRadialGradient(128, 128, 8, 128, 128, 118);
  rad.addColorStop(0.0, 'rgba(255, 244, 180, 0.95)');
  rad.addColorStop(0.28, 'rgba(245, 197, 66, 0.65)');
  rad.addColorStop(0.60, 'rgba(34, 229, 139, 0.28)');
  rad.addColorStop(1.0, 'rgba(16, 185, 129, 0.0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);

  // Deep central blade-embed slot
  ctx.fillStyle = '#fff9d6';
  ctx.fillRect(122, 54, 12, 148);
  ctx.strokeStyle = '#22e58b';
  ctx.lineWidth = 3;
  ctx.strokeRect(120, 52, 16, 152);

  // Deterministic geometric marble fracture cracks (angular silicon cleavage lines)
  const rays = [
    [[128, 128], [166, 98], [212, 82]],
    [[128, 128], [92, 92], [44, 72]],
    [[128, 128], [174, 150], [220, 178]],
    [[128, 128], [86, 158], [40, 192]],
    [[128, 86], [156, 52], [180, 32]],
    [[128, 172], [100, 206], [76, 232]],
  ];
  ctx.strokeStyle = 'rgba(255, 226, 122, 0.92)';
  ctx.lineWidth = 2.6;
  for (const poly of rays) {
    ctx.beginPath();
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
    ctx.stroke();
  }

  return finalizeTexture(THREE, c);
}

/**
 * Procedural 128x128 4-point amber-emerald optical glint star for Fake-Heal Bait tell.
 */
function makeBaitGlintTexture(THREE) {
  const c = makeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 128, 128);

  // Soft amber-gold halo
  const rg = ctx.createRadialGradient(64, 64, 4, 64, 64, 56);
  rg.addColorStop(0.0, 'rgba(255, 252, 224, 1.0)');
  rg.addColorStop(0.25, 'rgba(245, 197, 66, 0.85)');
  rg.addColorStop(0.55, 'rgba(34, 229, 139, 0.35)');
  rg.addColorStop(1.0, 'rgba(34, 229, 139, 0.0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 128, 128);

  // Crisp 4-point anime/soulslike glint star (reads instantly as blade-ready trap!)
  ctx.fillStyle = '#fff9d6';
  ctx.beginPath();
  ctx.moveTo(64, 4);
  ctx.lineTo(72, 56);
  ctx.lineTo(124, 64);
  ctx.lineTo(72, 72);
  ctx.lineTo(64, 124);
  ctx.lineTo(56, 72);
  ctx.lineTo(4, 64);
  ctx.lineTo(56, 56);
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(THREE, c);
}

/**
 * Procedural 256x256 iridescent silicon wafer floor diffraction ring (P2 Overclock / Rev2).
 */
function makeWaferHaloTexture(THREE) {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(245, 197, 66, 0.88)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(34, 229, 139, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.stroke();

  // Radial wafer sector ticks
  ctx.strokeStyle = 'rgba(255, 228, 132, 0.80)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96);
    ctx.lineTo(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114);
    ctx.stroke();
  }

  return finalizeTexture(THREE, c);
}

function paintStampCanvas(canvas, title, subtitle, accentHex) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Sleek obsidian-brass architectural card
  ctx.fillStyle = 'rgba(13, 18, 24, 0.88)';
  ctx.fillRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  // Corner silicon die brackets
  ctx.fillStyle = accentHex;
  ctx.fillRect(8, 8, 18, 10);
  ctx.fillRect(canvas.width - 26, canvas.height - 18, 18, 10);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, canvas.width / 2, 54);

  ctx.fillStyle = '#e5eef5';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(subtitle, canvas.width / 2, 92);
}

export class GideonSpectacleVFX {
  /**
   * @param {any} THREE - Three.js namespace passed in (zero top-level import!)
   * @param {any} scene - THREE.Scene
   * @param {any} [eventBus] - optional EventBus for instant event reactions
   */
  constructor(THREE, scene, eventBus = null) {
    this.THREE = THREE;
    this.scene = scene;
    this.eventBus = eventBus;
    this.active = false;
    this.elapsed = 0;

    this.root = new THREE.Group();
    this.root.name = 'GideonSpectacleVFX';
    this.root.visible = false;
    if (scene && typeof scene.add === 'function') {
      scene.add(this.root);
    }

    // Reusable scratch math objects (ZERO per-frame GC!)
    this._mat4 = new THREE.Matrix4();
    this._pos = new THREE.Vector3();
    this._quat = new THREE.Quaternion();
    this._euler = new THREE.Euler();
    this._scale = new THREE.Vector3();
    this._color = new THREE.Color();

    // Deterministic visual spark seed (no Math.random() needed!)
    this._seed = 0x60f09a1;
    this._unsubs = [];
    this._disposables = [];

    this._buildBlueprintProjector();
    this._buildEmbedFissure();
    this._buildSparkPool();
    this._buildBaitGlint();
    this._buildPoiseBusbarShield();
    this._buildWaferHalo();
    this._buildStampSprite();

    this._prevFakeHeal = false;
    this._prevEmbedded = false;
    this._prevPoise = false;
    this._embedFade = 0;
    this._stampTimer = 0;
    this._stampDuration = 1.65;
    this._lastEmpPos = { x: 0, z: 0 };

    if (eventBus && typeof eventBus.on === 'function') {
      this._attachEventBus(eventBus);
    }
  }

  _rand() {
    this._seed = ((this._seed * 1664525 + 1013904223) >>> 0);
    return this._seed / 4294967296;
  }

  _track(obj) {
    if (obj) this._disposables.push(obj);
    return obj;
  }

  _buildBlueprintProjector() {
    const THREE = this.THREE;
    const tex = this._track(makeBlueprintFloorTexture(THREE));
    const centerGeo = this._track(new THREE.PlaneGeometry(1.9, 14.5));
    centerGeo.rotateX(-Math.PI / 2);
    centerGeo.translate(0, 0.036, 7.6);

    const wingGeo = this._track(new THREE.PlaneGeometry(1.35, 13.5));
    wingGeo.rotateX(-Math.PI / 2);
    wingGeo.translate(0, 0.034, 7.2);

    const mat = this._track(
      new THREE.MeshBasicMaterial({
        map: tex || null,
        color: 0x22e58b,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      })
    );

    // Primary center lithography trace + 2 Run-5 Rev2 cross wings (kept hidden unless Rev2!)
    this.blueprintGroup = new THREE.Group();
    this.blueprintGroup.visible = false;

    this.blueprintCenter = new THREE.Mesh(centerGeo, mat);
    this.blueprintLeft = new THREE.Mesh(wingGeo, mat);
    this.blueprintRight = new THREE.Mesh(wingGeo, mat);
    this.blueprintLeft.rotation.y = -0.26;
    this.blueprintRight.rotation.y = 0.26;
    this.blueprintLeft.visible = false;
    this.blueprintRight.visible = false;

    this.blueprintGroup.add(this.blueprintCenter, this.blueprintLeft, this.blueprintRight);
    this.blueprintMat = mat;
    this.root.add(this.blueprintGroup);
  }

  _buildEmbedFissure() {
    const THREE = this.THREE;
    const tex = this._track(makeEmbedFissureTexture(THREE));
    const geo = this._track(new THREE.CircleGeometry(1.55, 16));
    geo.rotateX(-Math.PI / 2);

    this.fissureMat = this._track(
      new THREE.MeshBasicMaterial({
        map: tex || null,
        color: 0xffe484,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );

    this.fissureMesh = new THREE.Mesh(geo, this.fissureMat);
    this.fissureMesh.position.y = 0.025;
    this.fissureMesh.visible = false;
    this.root.add(this.fissureMesh);
  }

  _buildSparkPool() {
    const THREE = this.THREE;
    // Beveled diamond silicon shard geometry (low poly, razor-sharp silhouette)
    const geo = this._track(new THREE.OctahedronGeometry(0.065, 0));
    geo.scale(1.6, 0.35, 0.85);
    const mat = this._track(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );

    this.sparkMesh = new THREE.InstancedMesh(geo, mat, MAX_SPARKS);
    this.sparkMesh.frustumCulled = false;
    this.sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.sparks = [];
    for (let i = 0; i < MAX_SPARKS; i++) {
      this.sparks.push({
        alive: false,
        life: 0,
        maxLife: 0.6,
        x: 0, y: -10, z: 0,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        vrx: 0, vry: 0, vrz: 0,
        size: 1.0,
      });
      this._scale.set(0, 0, 0);
      this._mat4.compose(this._pos.set(0, -10, 0), this._quat.identity(), this._scale);
      this.sparkMesh.setMatrixAt(i, this._mat4);
      this._color.setHex(SPARK_PALETTE[i % SPARK_PALETTE.length]);
      if (typeof this.sparkMesh.setColorAt === 'function') {
        this.sparkMesh.setColorAt(i, this._color);
      }
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
    if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
    this.sparkMesh.visible = false;
    this.root.add(this.sparkMesh);
  }

  _buildBaitGlint() {
    const THREE = this.THREE;
    const tex = this._track(makeBaitGlintTexture(THREE));
    const mat = this._track(
      new THREE.SpriteMaterial({
        map: tex || null,
        color: 0xffe066,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.baitGlint = new THREE.Sprite(mat);
    this.baitGlint.scale.set(0.95, 0.95, 1);
    this.baitGlint.visible = false;
    this.baitGlintMat = mat;
    this.root.add(this.baitGlint);
  }

  _buildPoiseBusbarShield() {
    const THREE = this.THREE;
    // Sleek double-tier tilted hexagonal copper-gold busbar poise cage framing Gideon's arms!
    const geo = this._track(new THREE.TorusGeometry(0.96, 0.032, 6, 6));
    this.poiseMat = this._track(
      new THREE.MeshBasicMaterial({
        color: 0xf5c542,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.poiseCage = new THREE.Group();
    this.poiseRingA = new THREE.Mesh(geo, this.poiseMat);
    this.poiseRingA.rotation.x = Math.PI * 0.5 + 0.22;
    this.poiseRingB = new THREE.Mesh(geo, this.poiseMat);
    this.poiseRingB.rotation.x = Math.PI * 0.5 - 0.22;
    this.poiseRingB.rotation.z = Math.PI / 6;
    this.poiseCage.add(this.poiseRingA, this.poiseRingB);
    this.poiseCage.position.y = 1.16;
    this.poiseCage.visible = false;
    this.root.add(this.poiseCage);
  }

  _buildWaferHalo() {
    const THREE = this.THREE;
    const tex = this._track(makeWaferHaloTexture(THREE));
    // Sculpted annular wafer diffraction ring (clean circular silhouette, zero blocky square corners!)
    const geo = this._track(new THREE.RingGeometry(0.86, 1.18, 24));
    geo.rotateX(-Math.PI / 2);
    this.haloMat = this._track(
      new THREE.MeshBasicMaterial({
        map: tex || null,
        color: 0xf5c542,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    this.haloMesh = new THREE.Mesh(geo, this.haloMat);
    this.haloMesh.position.y = 0.03;
    this.haloMesh.visible = false;
    this.root.add(this.haloMesh);
  }

  _buildStampSprite() {
    const THREE = this.THREE;
    this._stampCanvas = makeCanvas(512, 128);
    this._stampTex = this._track(finalizeTexture(THREE, this._stampCanvas));
    this.stampMat = this._track(
      new THREE.SpriteMaterial({
        map: this._stampTex || null,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );
    this.stampSprite = new THREE.Sprite(this.stampMat);
    this.stampSprite.scale.set(2.8, 0.7, 1);
    this.stampSprite.visible = false;
    this.root.add(this.stampSprite);
  }

  _attachEventBus(bus) {
    const on = (type, fn) => {
      try {
        const unsub = bus.on(type, fn);
        if (typeof unsub === 'function') this._unsubs.push(unsub);
      } catch (_) { /* ignore */ }
    };

    on('combat:fake_heal_punished', (ev) => {
      if (ev && !isGideonId(ev.employeeId || ev.employeeName)) return;
      this.triggerBluffCalled(this._lastEmpPos.x, this._lastEmpPos.z);
    });
    on('employee:state', (ev) => {
      if (!ev || !isGideonId(ev.employeeId || ev.employeeName)) return;
      this._handleEmployeeStateEvent(ev);
    });
  }

  _handleEmployeeStateEvent(ev) {
    const x = Number.isFinite(ev.x) ? ev.x : this._lastEmpPos.x;
    const z = Number.isFinite(ev.z) ? ev.z : this._lastEmpPos.z;
    if (ev.subtype === 'fake_heal_bait' && ev.detail?.phase === 'triggered') {
      this.showStamp('THERMOS EMPTY', 'BRANCH PREDICTED // BAIT TRIGGERED', '#22e58b', x, z);
      this.burstSparks(x, 1.0, z, 14, 5.2, 0x22e58b);
    } else if (ev.subtype === 'fake_heal_bluff_called') {
      this.triggerBluffCalled(x, z);
    } else if (ev.subtype === 'embed_punished') {
      this.showStamp('WAFER EMBEDDED', 'MICRO-RECOVERY PUNISH!', '#f5c542', x, z);
      this.burstSparks(x, 0.25, z, 22, 6.5, 0xf5c542);
    } else if (ev.subtype === 'poise_trade_shattered') {
      this.showStamp('BUS-BAR SHATTERED', 'HYPER-ARMOR BROKEN!', '#ff5c5c', x, z);
      this.burstSparks(x, 1.15, z, 28, 7.5, 0xffaa33);
    } else if (ev.subtype === 'phase2_shock') {
      this.showStamp('THERMAL SPEC EXCEEDED', 'OVERCLOCKING 300MM WAFER', '#38e4ff', x, z);
    }
  }

  triggerBluffCalled(x, z) {
    this.showStamp('BLUFF CALLED!', 'FAKE-HEAL PUNISHED // +25%', '#ffe066', x, z);
    this.burstSparks(x, 1.15, z, 32, 8.2, 0xffe066);
  }

  showStamp(title, subtitle, accentHex, x, z) {
    paintStampCanvas(this._stampCanvas, title, subtitle, accentHex);
    if (this._stampTex) this._stampTex.needsUpdate = true;
    this._stampTimer = this._stampDuration;
    this.stampSprite.position.set(x, 2.55, z);
    this.stampSprite.visible = true;
    this.stampMat.opacity = 1.0;
  }

  burstSparks(x, y, z, count = 16, speed = 5.5, tintHex = null) {
    let spawned = 0;
    for (let i = 0; i < MAX_SPARKS && spawned < count; i++) {
      const sp = this.sparks[i];
      if (sp.alive) continue;
      const a = this._rand() * Math.PI * 2;
      const spd = speed * (0.45 + this._rand() * 0.75);
      sp.alive = true;
      sp.life = 0;
      sp.maxLife = 0.42 + this._rand() * 0.45;
      sp.x = x + (this._rand() - 0.5) * 0.35;
      sp.y = y + this._rand() * 0.25;
      sp.z = z + (this._rand() - 0.5) * 0.35;
      sp.vx = Math.cos(a) * spd;
      sp.vy = 2.6 + this._rand() * 4.4;
      sp.vz = Math.sin(a) * spd;
      sp.rx = this._rand() * Math.PI;
      sp.ry = this._rand() * Math.PI;
      sp.rz = this._rand() * Math.PI;
      sp.vrx = (this._rand() - 0.5) * 14;
      sp.vry = (this._rand() - 0.5) * 14;
      sp.vrz = (this._rand() - 0.5) * 14;
      sp.size = 0.7 + this._rand() * 0.9;
      if (tintHex !== null && typeof this.sparkMesh.setColorAt === 'function') {
        this._color.setHex(spawned % 3 === 0 ? 0x22e58b : tintHex);
        this.sparkMesh.setColorAt(i, this._color);
      }
      spawned++;
    }
    if (spawned > 0) {
      this.sparkMesh.visible = true;
      if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
    }
  }

  /**
   * Update Gideon's bespoke 3D spectacle VFX each render frame.
   * Zero draw calls when Gideon is not the active employee!
   */
  update(dt, empState, bossState = null, frameEvents = null) {
    const safeDt = Math.min(0.05, Math.max(0, Number(dt) || 0));
    this.elapsed += safeDt;

    const isGideon = isGideonId(empState);
    if (!isGideon) {
      if (this.active) this.reset();
      return;
    }

    this.active = true;
    this.root.visible = true;

    const ex = Number(empState.x) || 0;
    const ez = Number(empState.z) || 0;
    const yaw = Number(empState.yaw) || 0;
    this._lastEmpPos.x = ex;
    this._lastEmpPos.z = ez;

    const vf = empState.visualFlags || {};

    // Process optional direct frameEvents array (even if eventBus wasn't attached)
    if (Array.isArray(frameEvents)) {
      for (const ev of frameEvents) {
        if (!ev) continue;
        if (ev.type === 'combat:fake_heal_punished') {
          this.triggerBluffCalled(ex, ez);
        } else if (ev.type === 'employee:state' && isGideonId(ev.employeeId || empState)) {
          this._handleEmployeeStateEvent(ev);
        }
      }
    }

    // 1. Die-Split Lithography Floor Blueprint Projector (plus Run 5+ Twin Cross Wings!)
    const showBlueprint = Boolean(vf.blueprintTraceActive || vf.customState === 'blueprint_trace');
    if (showBlueprint) {
      const traceYaw = Number.isFinite(vf.blueprintTraceAngle) ? vf.blueprintTraceAngle : yaw;
      this.blueprintGroup.visible = true;
      this.blueprintGroup.position.set(ex, 0, ez);
      this.blueprintGroup.rotation.y = traceYaw;
      const isTwin = empState.activeAttack?.id === 'twin_litho_cross' || Boolean(vf.rev2GoldCircuit);
      this.blueprintLeft.visible = isTwin;
      this.blueprintRight.visible = isTwin;
      const pulse = 0.62 + 0.30 * Math.sin(this.elapsed * 22.0);
      this.blueprintMat.opacity = Math.min(0.95, pulse);
    } else if (this.blueprintGroup.visible) {
      this.blueprintMat.opacity = Math.max(0, this.blueprintMat.opacity - safeDt * 4.5);
      if (this.blueprintMat.opacity <= 0.01) {
        this.blueprintGroup.visible = false;
      }
    }

    // 2. Marble Floor-Embed Silicon Fissure & Spark Fountain (micro_recovery window!)
    const embedded = Boolean(vf.bladeEmbedded || vf.embedSparks || vf.customState === 'wafer_floor_embed');
    if (embedded && !this._prevEmbedded) {
      // Plant fissure 1.65m in front of Gideon where the 300mm Wafer Greatsword embeds!
      const fx = ex + Math.sin(yaw) * 1.65;
      const fz = ez + Math.cos(yaw) * 1.65;
      this.fissureMesh.position.set(fx, 0.025, fz);
      this.fissureMesh.rotation.y = yaw;
      this.fissureMesh.visible = true;
      this._embedFade = 3.2;
      this.burstSparks(fx, 0.12, fz, 18, 4.8, 0xf5c542);
    } else if (embedded && this._rand() < safeDt * 18) {
      // Subtle ongoing extraction sparks while prying the wafer free!
      const fx = this.fissureMesh.position.x;
      const fz = this.fissureMesh.position.z;
      this.burstSparks(fx, 0.08, fz, 2, 2.8, 0x22e58b);
    }
    this._prevEmbedded = embedded;

    if (this._embedFade > 0) {
      this._embedFade = Math.max(0, this._embedFade - safeDt);
      this.fissureMat.opacity = Math.min(0.92, this._embedFade * 0.45);
      if (this._embedFade <= 0.01) this.fissureMesh.visible = false;
    }

    // 3. Readable Fake-Heal Bait Hip-Blade Optical Glint Star (NO heal steam!)
    const fakeBait = Boolean(
      empState.state === 'fake_heal' ||
      vf.fakeHealBait ||
      vf.fakeHealFeint ||
      vf.customState === 'fake_heal_bait'
    );
    if (fakeBait) {
      // Position behind Gideon's right hip where his 300mm blade tip waits ready!
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      const backX = -Math.sin(yaw);
      const backZ = -Math.cos(yaw);
      this.baitGlint.position.set(
        ex + rightX * 0.48 + backX * 0.35,
        0.95,
        ez + rightZ * 0.48 + backZ * 0.35
      );
      const starPulse = 0.72 + 0.42 * Math.sin(this.elapsed * 26.0);
      this.baitGlint.scale.set(starPulse, starPulse, 1);
      this.baitGlintMat.opacity = 0.92;
      this.baitGlint.visible = true;
    } else {
      this.baitGlint.visible = false;
      this.baitGlintMat.opacity = 0;
    }
    this._prevFakeHeal = fakeBait;

    // 4. Bus-Bar Poise Anchor Double-Tier Hexagonal Copper Shield
    const poiseActive = Boolean(vf.hyperArmor || vf.customState === 'poise_anchor');
    if (poiseActive) {
      this.poiseCage.visible = true;
      this.poiseCage.position.set(ex, 1.16, ez);
      this.poiseCage.rotation.y = this.elapsed * 2.4;
      this.poiseMat.opacity = 0.68 + 0.22 * Math.sin(this.elapsed * 18.0);
      if (!this._prevPoise) {
        this.burstSparks(ex, 1.1, ez, 10, 3.6, 0xd4af37);
      }
    } else {
      this.poiseCage.visible = false;
      this.poiseMat.opacity = 0;
    }
    this._prevPoise = poiseActive;

    // 5. Phase-2 Overclocked Wafer Diffraction Halo / Run-5 Rev2 Gold Circuit Ring
    const overclockHalo = Boolean(vf.waferOverclocked || vf.rev2GoldCircuit || bossState?.phase === 2);
    if (overclockHalo && empState.state !== 'dead') {
      this.haloMesh.visible = true;
      this.haloMesh.position.set(ex, 0.03, ez);
      this.haloMesh.rotation.y = this.elapsed * 0.85;
      this.haloMat.color.setHex(vf.rev2GoldCircuit ? 0xf5c542 : 0x22e58b);
      this.haloMat.opacity = 0.36 + 0.14 * Math.sin(this.elapsed * 4.5);
    } else {
      this.haloMesh.visible = false;
    }

    // 6. Floating Architectural Callout Stamp
    if (this._stampTimer > 0) {
      this._stampTimer = Math.max(0, this._stampTimer - safeDt);
      this.stampSprite.position.x = ex;
      this.stampSprite.position.z = ez;
      this.stampSprite.position.y += safeDt * 0.28;
      const frac = this._stampTimer / this._stampDuration;
      this.stampMat.opacity = frac < 0.25 ? frac / 0.25 : 1.0;
      if (this._stampTimer <= 0.01) this.stampSprite.visible = false;
    }

    // 7. Step pooled 48-instance silicon sparks with gravity & obsidian marble floor bounces
    let anyAlive = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const sp = this.sparks[i];
      if (!sp.alive) continue;
      sp.life += safeDt;
      if (sp.life >= sp.maxLife) {
        sp.alive = false;
        this._scale.set(0, 0, 0);
        this._mat4.compose(this._pos.set(0, -10, 0), this._quat.identity(), this._scale);
        this.sparkMesh.setMatrixAt(i, this._mat4);
        continue;
      }
      anyAlive = true;
      sp.vy -= 14.5 * safeDt;
      sp.x += sp.vx * safeDt;
      sp.y += sp.vy * safeDt;
      sp.z += sp.vz * safeDt;
      if (sp.y < 0.03) {
        sp.y = 0.03;
        sp.vy = Math.abs(sp.vy) * 0.42;
        sp.vx *= 0.78;
        sp.vz *= 0.78;
      }
      sp.rx += sp.vrx * safeDt;
      sp.ry += sp.vry * safeDt;
      sp.rz += sp.vrz * safeDt;
      const fade = 1 - sp.life / sp.maxLife;
      const sc = sp.size * fade;
      this._pos.set(sp.x, sp.y, sp.z);
      this._euler.set(sp.rx, sp.ry, sp.rz);
      this._quat.setFromEuler(this._euler);
      this._scale.set(sc, sc, sc);
      this._mat4.compose(this._pos, this._quat, this._scale);
      this.sparkMesh.setMatrixAt(i, this._mat4);
    }
    if (anyAlive || this.sparkMesh.visible) {
      this.sparkMesh.instanceMatrix.needsUpdate = true;
      if (!anyAlive) this.sparkMesh.visible = false;
    }
  }

  reset() {
    this.active = false;
    this.root.visible = false;
    this.blueprintGroup.visible = false;
    this.blueprintMat.opacity = 0;
    this.fissureMesh.visible = false;
    this.fissureMat.opacity = 0;
    this.baitGlint.visible = false;
    this.poiseCage.visible = false;
    this.haloMesh.visible = false;
    this.stampSprite.visible = false;
    this.sparkMesh.visible = false;
    this._embedFade = 0;
    this._stampTimer = 0;
    this._prevFakeHeal = false;
    this._prevEmbedded = false;
    this._prevPoise = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      this.sparks[i].alive = false;
      this._scale.set(0, 0, 0);
      this._mat4.compose(this._pos.set(0, -10, 0), this._quat.identity(), this._scale);
      this.sparkMesh.setMatrixAt(i, this._mat4);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const u of this._unsubs) {
      try { u(); } catch (_) { /* ignore */ }
    }
    this._unsubs.length = 0;
    if (this.scene && typeof this.scene.remove === 'function') {
      this.scene.remove(this.root);
    }
    for (const d of this._disposables) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
    this._disposables.length = 0;
  }
}

export function createGideonSpectacleVFX(THREE, scene, eventBus = null) {
  return new GideonSpectacleVFX(THREE, scene, eventBus);
}

export default GideonSpectacleVFX;
