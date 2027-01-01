/**
 * Marcus Vance (Employee #03 — Growth Hacker, 11 mos)
 * Bespoke 3D Spectacle VFX Module ("10x Viral Funnel FX")
 * Owner: Session 54 (@employees)
 *
 * Pure render-layer module (receives THREE via constructor — ZERO top-level Three.js or DOM imports!).
 * Zero external assets, zero real trademarks, <= 7 draw calls while Marcus is active,
 * and 0 draw calls (root.visible = false) for all other employees.
 *
 * Signature Spectacle Elements:
 *  1. 5-Chevron Holographic Floor Lunge Runway (1 InstancedMesh DC):
 *     - Variant A ('viral_lunge'): blazing straight neon-amber >>> runway along his linear vector.
 *     - Variant B ('funnel_cross_dash'): snaps electric emerald (#00f5a0) & physically bends along
 *       his 42-degree curved zigzag jink arc!
 *     - Burn-Rate Crunch ('burn_rate_double_lunge'): molten crimson-orange wide overload chevrons!
 *     - Clickbait Feint (Run 2+): glitch-flickers amber -> cyan as he side-hops!
 *  2. Variant-B Pivot Holographic Funnel Ring Shockwave (1 DC):
 *     Expands dynamically around Marcus the instant he tilts & pivots from Variant A -> Variant B.
 *  3. 32-Instance Sneaker Skid Sparks & Growth Motes (1 InstancedMesh DC):
 *     Blazing heel sparks on dash launches, marble skid showers during whiffed lunge overshoot
 *     recovery (crystal-clear Boss Grab/Cleave cue!), and rising molten embers in Q4 Burn-Rate Crunch.
 *  4. 4-Ghost Holographic Dash Afterimages (1 InstancedMesh DC):
 *     Trailing amber/emerald translucent speed silhouettes along his actual 18.5-20 m/s lunge path.
 *  5. 429 Rate-Limited Exhaustion Ground Ring (1 DC):
 *     Sputtering crimson warning ring around his sneakers when his lunge addiction hits 0 stamina.
 *  6. Diegetic Holographic KPI Stamp Billboard (1 DC, procedural CanvasTexture):
 *     Live satirical stamps: [BOUNCE RATE -> VAR B], [Q4 BURN RATE], [429 RATE LIMITED],
 *     [CLICKBAIT!], [ZERO-FRICTION CONV], [SHAKER SPILLED!], [ACTING CEO // 400%].
 *
 * Integration (3 lines in extras-hub.js or main.js):
 *   import { MarcusFunnelVFX } from './employees/marcus-funnel-vfx.js';
 *   const marcusVfx = new MarcusFunnelVFX(THREE, scene, eventBus);
 *   marcusVfx.update(dt, simState.employee, simState.boss, frameEvents);
 */

const CHEVRON_COUNT = 5;
const SPARK_COUNT = 32;
const GHOST_COUNT = 4;

const COLOR_VAR_A = 0xffaa22;
const COLOR_VAR_B = 0x00f5a0;
const COLOR_BURN = 0xff5a1f;
const COLOR_FEINT = 0x00e5ff;
const COLOR_EXHAUST = 0xff2a4b;

export function isMarcusEmployee(empOrId) {
  if (!empOrId) return false;
  const raw =
    typeof empOrId === 'object'
      ? empOrId.id || empOrId.canonicalId || empOrId.slug || empOrId.name || empOrId.index
      : empOrId;
  if (raw === 3 || raw === '3') return true;
  const norm = String(raw || '').toLowerCase().replace(/-/g, '_');
  return norm === 'emp_03_marcus' || norm === 'emp_03' || norm.includes('marcus');
}

function createChevronGeometry(THREE) {
  // Crisp flat arrow-chevron mesh (>>>) lying on XZ floor, pointing +Z!
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.42);
  shape.lineTo(0.46, -0.14);
  shape.lineTo(0.32, -0.28);
  shape.lineTo(0, 0.1);
  shape.lineTo(-0.32, -0.28);
  shape.lineTo(-0.46, -0.14);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createStampCanvas() {
  if (typeof document === 'undefined' || !document.createElement) return null;
  try {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 112;
    return c;
  } catch {
    return null;
  }
}

export class MarcusFunnelVFX {
  constructor(THREE, scene, eventBus = null) {
    this.THREE = THREE;
    this.scene = scene || null;
    this.eventBus = eventBus || null;
    this._unsubs = [];
    this._disposed = false;
    this._geos = [];
    this._mats = [];
    this._textures = [];

    // Pre-allocated scratch math objects (ZERO per-frame GC!)
    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();
    this._tmpVec = new THREE.Vector3();

    this.root = new THREE.Group();
    this.root.name = 'marcus_funnel_vfx_root';
    this.root.visible = false;
    if (this.scene && typeof this.scene.add === 'function') {
      this.scene.add(this.root);
    }

    // Internal animation state
    this._time = 0;
    this._prevVariantB = false;
    this._prevBurnRate = false;
    this._prevExhausted = false;
    this._prevState = 'idle';
    this._pivotPulse = 0; // 0..1 expanding Variant B funnel shockwave
    this._ghostEmitTimer = 0;
    this._ghostCursor = 0;
    this._sparkCursor = 0;
    this._stampTimer = 0;
    this._stampDuration = 1.6;
    this._stampText = '';
    this._stampAccent = '#ffaa22';

    // 1. 5-Chevron Floor Lunge Runway (1 InstancedMesh DC)
    const chevGeo = createChevronGeometry(THREE);
    const chevMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._geos.push(chevGeo);
    this._mats.push(chevMat);
    this.chevronMesh = new THREE.InstancedMesh(chevGeo, chevMat, CHEVRON_COUNT);
    this.chevronMesh.frustumCulled = false;
    this.chevronMesh.visible = false;
    this.chevronMesh.name = 'marcus_lunge_chevrons';
    this.root.add(this.chevronMesh);

    // 2. Variant-B Pivot Holographic Funnel Ring Shockwave (1 DC)
    const pivotGeo = new THREE.RingGeometry(0.65, 1.05, 32);
    pivotGeo.rotateX(-Math.PI / 2);
    this.pivotMat = new THREE.MeshBasicMaterial({
      color: COLOR_VAR_B,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._geos.push(pivotGeo);
    this._mats.push(this.pivotMat);
    this.pivotRing = new THREE.Mesh(pivotGeo, this.pivotMat);
    this.pivotRing.position.y = 0.04;
    this.pivotRing.visible = false;
    this.pivotRing.name = 'marcus_variant_b_pivot_ring';
    this.root.add(this.pivotRing);

    // 3. 32-Instance Sneaker Skid Sparks & Burn-Rate Embers (1 InstancedMesh DC)
    const sparkGeo = new THREE.BoxGeometry(0.055, 0.055, 0.16);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._geos.push(sparkGeo);
    this._mats.push(sparkMat);
    this.sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
    this.sparkMesh.frustumCulled = false;
    this.sparkMesh.name = 'marcus_skid_sparks';
    this.root.add(this.sparkMesh);

    this._sparks = Array.from({ length: SPARK_COUNT }, () => ({
      active: false,
      life: 0,
      maxLife: 0.4,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      color: COLOR_VAR_A,
      scale: 1,
    }));

    // 4. 4-Ghost Holographic Dash Afterimages (1 InstancedMesh DC)
    const ghostGeo = new THREE.CapsuleGeometry(0.24, 0.92, 4, 8);
    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.34,
      wireframe: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._geos.push(ghostGeo);
    this._mats.push(ghostMat);
    this.ghostMesh = new THREE.InstancedMesh(ghostGeo, ghostMat, GHOST_COUNT);
    this.ghostMesh.frustumCulled = false;
    this.ghostMesh.name = 'marcus_dash_ghosts';
    this.root.add(this.ghostMesh);

    this._ghosts = Array.from({ length: GHOST_COUNT }, () => ({
      active: false,
      life: 0,
      maxLife: 0.36,
      x: 0,
      y: -10,
      z: 0,
      yaw: 0,
      lean: 0.35,
      color: COLOR_VAR_A,
    }));

    // 5. 429 Rate-Limited Exhaustion Ground Ring (1 DC)
    const exhGeo = new THREE.RingGeometry(0.72, 0.96, 18);
    exhGeo.rotateX(-Math.PI / 2);
    this.exhaustMat = new THREE.MeshBasicMaterial({
      color: COLOR_EXHAUST,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._geos.push(exhGeo);
    this._mats.push(this.exhaustMat);
    this.exhaustRing = new THREE.Mesh(exhGeo, this.exhaustMat);
    this.exhaustRing.position.y = 0.03;
    this.exhaustRing.visible = false;
    this.exhaustRing.name = 'marcus_rate_limit_ring';
    this.root.add(this.exhaustRing);

    // 6. Diegetic Holographic KPI Stamp Billboard (1 Sprite DC)
    this._stampCanvas = createStampCanvas();
    this._stampCtx = this._stampCanvas ? this._stampCanvas.getContext('2d') : null;
    if (this._stampCanvas && this._stampCtx) {
      this._stampTexture = new THREE.CanvasTexture(this._stampCanvas);
      if ('SRGBColorSpace' in THREE && 'colorSpace' in this._stampTexture) {
        this._stampTexture.colorSpace = THREE.SRGBColorSpace;
      }
      this._textures.push(this._stampTexture);
      this.stampMat = new THREE.SpriteMaterial({
        map: this._stampTexture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
      });
    } else {
      this.stampMat = new THREE.SpriteMaterial({
        color: COLOR_VAR_A,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
    }
    this._mats.push(this.stampMat);
    this.stampSprite = new THREE.Sprite(this.stampMat);
    this.stampSprite.scale.set(2.3, 0.5, 1);
    this.stampSprite.visible = false;
    this.stampSprite.name = 'marcus_kpi_stamp';
    this.root.add(this.stampSprite);

    // Initialize hidden matrices cleanly so zero NaNs ever exist
    this._hideAllInstances();
    this._bindEvents();
  }

  _hideAllInstances() {
    this._dummy.position.set(0, -100, 0);
    this._dummy.rotation.set(0, 0, 0);
    this._dummy.scale.set(0.0001, 0.0001, 0.0001);
    this._dummy.updateMatrix();
    for (let i = 0; i < CHEVRON_COUNT; i++) this.chevronMesh.setMatrixAt(i, this._dummy.matrix);
    for (let i = 0; i < SPARK_COUNT; i++) this.sparkMesh.setMatrixAt(i, this._dummy.matrix);
    for (let i = 0; i < GHOST_COUNT; i++) this.ghostMesh.setMatrixAt(i, this._dummy.matrix);
    this.chevronMesh.instanceMatrix.needsUpdate = true;
    this.sparkMesh.instanceMatrix.needsUpdate = true;
    this.ghostMesh.instanceMatrix.needsUpdate = true;
  }

  _bindEvents() {
    if (!this.eventBus || typeof this.eventBus.on !== 'function') return;
    const on = (evName, fn) => {
      const off = this.eventBus.on(evName, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    on('employee:state', (ev) => {
      if (!ev || !isMarcusEmployee(ev.employeeId || ev.employeeName)) return;
      if (ev.subtype === 'variant_b_pivot') {
        this.triggerPivotShockwave(ev.x || 0, ev.z || 0);
        this.showStamp('BOUNCE RATE! -> VARIANT B', '#00f5a0', 2.0);
      } else if (ev.subtype === 'burn_rate_crunch') {
        this.showStamp('Q4 BURN RATE // 0 RUNWAY', '#ff5a1f', 2.1);
      } else if (ev.subtype === 'exhausted') {
        this.showStamp('429 RATE LIMITED', '#ff2a4b', 1.5);
      } else if (ev.subtype === 'heal_cancelled') {
        this.showStamp('SHAKER SPILLED! -$40', '#ffaa22', 1.7);
      }
    });

    on('employee_callout', (ev) => {
      if (!ev || !isMarcusEmployee(ev.employeeId || ev.speaker)) return;
      if (ev.category === 'clickbait_feint') {
        this.showStamp('CLICKBAIT! MADE YOU SWING', '#00e5ff', 1.4);
      } else if (ev.category === 'conversion_streak') {
        this.showStamp('ZERO-FRICTION CONVERSION!', '#ffd166', 1.6);
      } else if (ev.category === 'variant_b_pivot') {
        this.showStamp('BOUNCE RATE! -> VARIANT B', '#00f5a0', 2.0);
      } else if (ev.category === 'shaker_interrupted') {
        this.showStamp('SHAKER SPILLED! -$40', '#ffaa22', 1.7);
      }
    });
  }

  showStamp(text, accentHex = '#ffaa22', duration = 1.6) {
    this._stampText = String(text || '');
    this._stampAccent = accentHex;
    this._stampDuration = Math.max(0.5, duration);
    this._stampTimer = this._stampDuration;
    this.stampSprite.visible = true;

    if (this._stampCtx && this._stampCanvas && this._stampTexture) {
      const ctx = this._stampCtx;
      const w = this._stampCanvas.width;
      const h = this._stampCanvas.height;
      ctx.clearRect(0, 0, w, h);

      // Sleek dark holographic corporate badge pill
      ctx.fillStyle = 'rgba(13, 18, 26, 0.86)';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(12, 16, w - 24, h - 32, 16) : ctx.rect(12, 16, w - 24, h - 32);
      ctx.fill();

      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = accentHex;
      ctx.fillRect(26, 30, 8, h - 60);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 26px monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(this._stampText.slice(0, 30), 48, h / 2);
      this._stampTexture.needsUpdate = true;
    }
  }

  triggerPivotShockwave(x, z) {
    this._pivotPulse = 1.0;
    this.pivotRing.position.set(x, 0.05, z);
    this.pivotRing.visible = true;
    this._spawnSparkBurst(x, 0.35, z, 12, COLOR_VAR_B, 4.8);
  }

  _spawnSparkBurst(x, y, z, count, colorHex, speed = 3.5, dirX = 0, dirZ = 0) {
    for (let i = 0; i < count; i++) {
      const sp = this._sparks[this._sparkCursor];
      this._sparkCursor = (this._sparkCursor + 1) % SPARK_COUNT;
      const ang = ((this._sparkCursor * 137.5) % 360) * (Math.PI / 180);
      const spd = speed * (0.55 + ((i * 29) % 10) * 0.06);
      sp.active = true;
      sp.maxLife = 0.28 + ((i * 17) % 10) * 0.025;
      sp.life = sp.maxLife;
      sp.x = x + (Math.cos(ang) * 0.16);
      sp.y = y;
      sp.z = z + (Math.sin(ang) * 0.16);
      sp.vx = Math.cos(ang) * spd + dirX;
      sp.vy = 1.2 + ((i * 31) % 10) * 0.22;
      sp.vz = Math.sin(ang) * spd + dirZ;
      sp.color = colorHex;
      sp.scale = 0.8 + ((i * 13) % 5) * 0.16;
    }
  }

  _spawnGhost(x, z, yaw, colorHex) {
    const g = this._ghosts[this._ghostCursor];
    this._ghostCursor = (this._ghostCursor + 1) % GHOST_COUNT;
    g.active = true;
    g.maxLife = 0.34;
    g.life = g.maxLife;
    g.x = x;
    g.y = 0.92;
    g.z = z;
    g.yaw = yaw;
    g.lean = 0.36;
    g.color = colorHex;
  }

  reset() {
    this._prevVariantB = false;
    this._prevBurnRate = false;
    this._prevExhausted = false;
    this._prevState = 'idle';
    this._pivotPulse = 0;
    this._stampTimer = 0;
    this.pivotRing.visible = false;
    this.exhaustRing.visible = false;
    this.chevronMesh.visible = false;
    this.stampSprite.visible = false;
    for (const sp of this._sparks) sp.active = false;
    for (const g of this._ghosts) g.active = false;
    this._hideAllInstances();
  }

  update(dt = 1 / 60, empState = null, bossState = null, frameEvents = null) {
    if (this._disposed) return;
    const safeDt = Math.max(0.001, Math.min(0.1, Number(dt) || 1 / 60));

    if (!empState || !isMarcusEmployee(empState)) {
      if (this.root.visible) {
        this.root.visible = false;
        this.reset();
      }
      return;
    }

    this.root.visible = true;
    this._time += safeDt;

    const ex = Number(empState.x ?? empState.pos?.x ?? 0);
    const ez = Number(empState.z ?? empState.pos?.z ?? 0);
    const eyaw = Number(empState.yaw ?? empState.rotationY ?? 0);
    const vf = empState.visualFlags || {};
    const custom = empState.custom || empState.customState || {};

    // Process optional per-frame events directly if caller passes frameEvents instead of eventBus
    if (Array.isArray(frameEvents)) {
      for (let i = 0; i < frameEvents.length; i++) {
        const ev = frameEvents[i];
        if (!ev) continue;
        if (ev.subtype === 'variant_b_pivot' || ev.category === 'variant_b_pivot') {
          this.triggerPivotShockwave(ex, ez);
          this.showStamp('BOUNCE RATE! -> VARIANT B', '#00f5a0', 2.0);
        } else if (ev.subtype === 'burn_rate_crunch' || ev.category === 'burn_rate_crunch') {
          this.showStamp('Q4 BURN RATE // 0 RUNWAY', '#ff5a1f', 2.1);
        } else if (ev.category === 'clickbait_feint') {
          this.showStamp('CLICKBAIT! MADE YOU SWING', '#00e5ff', 1.4);
        }
      }
    }

    // Detect state flips directly from visualFlags too (fault-tolerant even without events!)
    const isVariantB = Boolean(vf.variantBActive || custom.abVariant === 'B');
    const isBurnRate = Boolean(vf.burnRateAura || custom.burnRateTriggered);
    const isExhausted = Boolean(empState.isExhausted || vf.exhausted || empState.state === 'exhausted');

    if (isVariantB && !this._prevVariantB) {
      this.triggerPivotShockwave(ex, ez);
      this.showStamp('BOUNCE RATE! -> VARIANT B', '#00f5a0', 2.0);
    }
    if (isBurnRate && !this._prevBurnRate) {
      this.showStamp('Q4 BURN RATE // 0 RUNWAY', '#ff5a1f', 2.1);
    }
    if (isExhausted && !this._prevExhausted) {
      this.showStamp('429 RATE LIMITED', '#ff2a4b', 1.5);
    }
    this._prevVariantB = isVariantB;
    this._prevBurnRate = isBurnRate;
    this._prevExhausted = isExhausted;

    // 1. Update 5-Chevron Floor Lunge Runway!
    const activeAtk = empState.state === 'attack' ? empState.activeAttack : null;
    const atkId = activeAtk ? activeAtk.id : empState.activeMoveId || null;
    const isLungeAtk =
      atkId === 'viral_lunge' ||
      atkId === 'funnel_cross_dash' ||
      atkId === 'burn_rate_double_lunge' ||
      atkId === 'clickbait_feint';

    const elapsed = Number(empState.moveElapsed ?? empState.animTime ?? 0);
    const windup = activeAtk ? activeAtk.windup || 0.4 : 0.4;
    const activeEnd = activeAtk ? windup + (activeAtk.active || 0.24) : 0.64;

    if (isLungeAtk && elapsed < activeEnd + 0.08) {
      this.chevronMesh.visible = true;
      const isCurved = atkId === 'funnel_cross_dash';
      const isFeint = atkId === 'clickbait_feint';
      const isBurn = atkId === 'burn_rate_double_lunge';
      const curveSign = custom.curveSign || 1;
      const baseHex = isFeint
        ? Math.sin(this._time * 36) > 0
          ? COLOR_VAR_A
          : COLOR_FEINT
        : isBurn
          ? COLOR_BURN
          : isCurved
            ? COLOR_VAR_B
            : COLOR_VAR_A;

      const fx = Math.sin(eyaw);
      const fz = Math.cos(eyaw);
      const rx = fz * curveSign;
      const rz = -fx * curveSign;
      const pulseIdx = (this._time * 14) % CHEVRON_COUNT;

      for (let i = 0; i < CHEVRON_COUNT; i++) {
        const tNorm = (i + 1) / CHEVRON_COUNT;
        const forwardDist = 1.2 + i * 1.45;
        // Variant B physically bows the chevron runway 42-deg sideways before bending back to Jett!
        const lateralArc = isCurved ? Math.sin(tNorm * Math.PI) * 2.15 : 0;
        const cx = ex + fx * forwardDist + rx * lateralArc;
        const cz = ez + fz * forwardDist + rz * lateralArc;
        const bendYaw = isCurved ? eyaw + Math.cos(tNorm * Math.PI) * 0.55 * curveSign : eyaw;
        const beat = 1 + Math.max(0, 1 - Math.abs(pulseIdx - i)) * 0.42;

        this._dummy.position.set(cx, 0.045, cz);
        this._dummy.rotation.set(0, bendYaw, 0);
        this._dummy.scale.set(
          (isBurn ? 1.35 : 1.0) * beat,
          1,
          (isBurn ? 1.3 : 1.0) * beat
        );
        this._dummy.updateMatrix();
        this.chevronMesh.setMatrixAt(i, this._dummy.matrix);
        this._tmpColor.setHex(baseHex).multiplyScalar(0.55 + beat * 0.45);
        this.chevronMesh.setColorAt(i, this._tmpColor);
      }
      this.chevronMesh.instanceMatrix.needsUpdate = true;
      if (this.chevronMesh.instanceColor) this.chevronMesh.instanceColor.needsUpdate = true;
    } else {
      this.chevronMesh.visible = false;
    }

    // 2. Emit Sneaker Skid Sparks during whiffed lunge overshoot recovery & Burn-Rate embers!
    const inSkidRecovery = isLungeAtk && elapsed >= activeEnd && empState.state === 'attack';
    if (inSkidRecovery) {
      this._spawnSparkBurst(
        ex,
        0.1,
        ez,
        2,
        isVariantB ? COLOR_VAR_B : COLOR_VAR_A,
        2.6,
        -(empState.vx || 0) * 0.3,
        -(empState.vz || 0) * 0.3
      );
    } else if (isBurnRate && Math.sin(this._time * 24) > 0.7) {
      this._spawnSparkBurst(ex, 0.25, ez, 1, COLOR_BURN, 1.4);
    }

    // 3. Emit Holographic Dash Afterimage Ghosts during high-speed lunge bursts!
    const inDashBurst =
      (isLungeAtk && elapsed >= windup * 0.6 && elapsed <= activeEnd) ||
      empState.state === 'roll';
    if (inDashBurst) {
      this._ghostEmitTimer -= safeDt;
      if (this._ghostEmitTimer <= 0) {
        this._ghostEmitTimer = 0.065;
        const gCol = isBurnRate ? COLOR_BURN : isVariantB ? COLOR_VAR_B : COLOR_VAR_A;
        this._spawnGhost(ex, ez, eyaw, gCol);
      }
    }

    // Update active sparks
    let anySparkChanged = false;
    for (let i = 0; i < SPARK_COUNT; i++) {
      const sp = this._sparks[i];
      if (!sp.active) continue;
      anySparkChanged = true;
      sp.life -= safeDt;
      if (sp.life <= 0) {
        sp.active = false;
        this._dummy.position.set(0, -100, 0);
        this._dummy.scale.set(0.0001, 0.0001, 0.0001);
        this._dummy.updateMatrix();
        this.sparkMesh.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      sp.vy -= 9.5 * safeDt;
      sp.x += sp.vx * safeDt;
      sp.y += sp.vy * safeDt;
      sp.z += sp.vz * safeDt;
      if (sp.y < 0.04) {
        sp.y = 0.04;
        sp.vy = Math.abs(sp.vy) * 0.35;
        sp.vx *= 0.72;
        sp.vz *= 0.72;
      }
      const frac = sp.life / sp.maxLife;
      this._dummy.position.set(sp.x, sp.y, sp.z);
      this._dummy.rotation.set(0, Math.atan2(sp.vx, sp.vz), 0);
      this._dummy.scale.set(sp.scale * frac, sp.scale * frac, sp.scale * (0.6 + frac * 1.1));
      this._dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this._dummy.matrix);
      this._tmpColor.setHex(sp.color);
      this.sparkMesh.setColorAt(i, this._tmpColor);
    }
    if (anySparkChanged) {
      this.sparkMesh.instanceMatrix.needsUpdate = true;
      if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
    }

    // Update dash ghosts
    let anyGhostChanged = false;
    for (let i = 0; i < GHOST_COUNT; i++) {
      const g = this._ghosts[i];
      if (!g.active) continue;
      anyGhostChanged = true;
      g.life -= safeDt;
      if (g.life <= 0) {
        g.active = false;
        this._dummy.position.set(0, -100, 0);
        this._dummy.scale.set(0.0001, 0.0001, 0.0001);
        this._dummy.updateMatrix();
        this.ghostMesh.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      const frac = g.life / g.maxLife;
      this._dummy.position.set(g.x, g.y, g.z);
      this._dummy.rotation.set(g.lean, g.yaw, 0);
      this._dummy.scale.set(0.85 * frac + 0.25, 0.95, 0.85 * frac + 0.25);
      this._dummy.updateMatrix();
      this.ghostMesh.setMatrixAt(i, this._dummy.matrix);
      this._tmpColor.setHex(g.color).multiplyScalar(frac);
      this.ghostMesh.setColorAt(i, this._tmpColor);
    }
    if (anyGhostChanged) {
      this.ghostMesh.instanceMatrix.needsUpdate = true;
      if (this.ghostMesh.instanceColor) this.ghostMesh.instanceColor.needsUpdate = true;
    }

    // 4. Update Variant-B Pivot Shockwave Ring
    if (this._pivotPulse > 0) {
      this._pivotPulse = Math.max(0, this._pivotPulse - safeDt * 1.45);
      const prog = 1 - this._pivotPulse;
      const scale = 0.8 + prog * 4.4;
      this.pivotRing.scale.set(scale, 1, scale);
      this.pivotMat.opacity = this._pivotPulse * 0.85;
      this.pivotRing.visible = this._pivotPulse > 0.01;
    }

    // 5. Update 429 Rate-Limited Exhaustion Ground Ring
    if (isExhausted) {
      this.exhaustRing.visible = true;
      this.exhaustRing.position.set(ex, 0.035, ez);
      this.exhaustRing.rotation.y = this._time * 2.2;
      const pulse = 0.95 + Math.sin(this._time * 16) * 0.08;
      this.exhaustRing.scale.set(pulse, 1, pulse);
      this.exhaustMat.opacity = 0.45 + Math.abs(Math.sin(this._time * 14)) * 0.45;
    } else {
      this.exhaustRing.visible = false;
    }

    // 6. Update Floating Holographic KPI Stamp Billboard
    if (this._stampTimer > 0) {
      this._stampTimer = Math.max(0, this._stampTimer - safeDt);
      const fadeIn = Math.min(1, (this._stampDuration - this._stampTimer) / 0.14);
      const fadeOut = Math.min(1, this._stampTimer / 0.35);
      this.stampSprite.visible = this._stampTimer > 0.01;
      this.stampSprite.position.set(ex, 2.32 + (1 - this._stampTimer / this._stampDuration) * 0.28, ez);
      this.stampMat.opacity = fadeIn * fadeOut * 0.95;
    } else {
      this.stampSprite.visible = false;
    }

    this._prevState = empState.state || 'idle';
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    for (const off of this._unsubs) {
      try { off(); } catch { /* noop */ }
    }
    this._unsubs = [];
    if (this.scene && typeof this.scene.remove === 'function') {
      this.scene.remove(this.root);
    }
    for (const g of this._geos) g.dispose();
    for (const m of this._mats) m.dispose();
    for (const tex of this._textures) tex.dispose();
    this._geos = [];
    this._mats = [];
    this._textures = [];
  }
}

export default MarcusFunnelVFX;
