/**
 * Maren Lindqvist (Employee #10 — Co-Founder & Fellow, Badge #001, 16 yrs)
 * Bespoke 3D Spectacle VFX Module
 * Owner: Session 61 (@employees)
 *
 * Pure render-layer Three.js module (NEVER imported by headless src/sim/).
 * Zero external assets, zero real trademarks, 0 draw calls when any other
 * employee is active (root.visible = false), and <= 9 draw calls peak while
 * Maren is active!
 *
 * Signature Poster-Quality Spectacle Elements:
 *  1. Co-Founder Override Floor Power-Bus Surge (`visualFlags.overrideSurge`):
 *     Jagged emerald-gold busbar lightning conduit shooting across the Prism
 *     Penthouse marble floor from Maren's planted Prototype Twin-Spear straight
 *     into Jett Mercer's executive chair + vertical thermal-limiter discharge!
 *  2. Dual-Lance Split Shockwave (`weaponMode: 'coupled' -> 'split'`):
 *     Twin counter-rotating emerald-cooled & copper-overvolted plasma rings +
 *     28 pooled silicon busbar shards (1 InstancedMesh draw call) erupting as
 *     her REV-0 Die-Breaker snaps apart into Dual-Lances!
 *  3. Muscle-Memory Over-Read Expose Reticle (`visualFlags.overReadExposed`):
 *     Unmistakable amber-gold counter-punish floor ring around Maren when the
 *     player successfully conditions + delays/feints her cadence!
 *  4. Run 8+ Rev-1.0 Wafer-Aegis Hex Reflect Shield (`visualFlags.waferAegisReflect`):
 *     Shimmering iridescent golden-emerald hexagonal wafer prism barrier flaring
 *     in front of Maren as she deflects repeated ranged projectiles!
 *  5. Floating Holographic Schematic Callout Stamp (`[REV-0 // LIMITER PULLED]`,
 *     `[DUAL-LANCES ONLINE]`, `[OVER-READ EXPOSED]`, `[WAFER-AEGIS REFLECT]`).
 *
 * Integration (3 lines in src/main.js or extras-hub.js):
 *   import { MarenSpectacleVFX } from './employees/maren-spectacle-vfx.js';
 *   const marenVfx = new MarenSpectacleVFX(THREE, scene, eventBus);
 *   marenVfx.update(dt, simState.employee, simState.boss);
 */

const MAX_SHARDS = 28;
const ARC_SEGMENTS = 12;

function isMarenId(id) {
  if (!id) return false;
  const norm = String(id).toLowerCase().replace(/-/g, '_');
  return norm === 'emp_10_maren' || norm === 'emp_10' || norm.includes('maren') || norm === '10';
}

function makeMarenStampTexture(THREE, tag, title, colorCss = '#10e890') {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 112);
  ctx.fillStyle = 'rgba(11, 15, 20, 0.88)';
  ctx.strokeStyle = colorCss;
  ctx.lineWidth = 4;
  ctx.fillRect(8, 10, 496, 92);
  ctx.strokeRect(8, 10, 496, 92);

  ctx.fillStyle = colorCss;
  ctx.font = 'bold 20px monospace';
  ctx.fillText(String(tag || 'REV-0 // #001').slice(0, 34), 24, 42);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(String(title || '').slice(0, 28), 24, 80);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export class MarenSpectacleVFX {
  constructor(THREE, scene, eventBus = null) {
    this.THREE = THREE;
    this.scene = scene;
    this.eventBus = eventBus;

    this.root = new THREE.Group();
    this.root.name = 'MarenSpectacleVFX';
    this.root.visible = false;
    if (scene && typeof scene.add === 'function') {
      scene.add(this.root);
    }

    // 1) Co-Founder Override Floor Power-Bus Conduit Arc (Line — 1 draw call)
    const arcPositions = new Float32Array((ARC_SEGMENTS + 1) * 3);
    this._arcGeo = new THREE.BufferGeometry();
    this._arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
    this._arcMat = new THREE.LineBasicMaterial({
      color: 0x38ff9c,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    this._arcLine = new THREE.Line(this._arcGeo, this._arcMat);
    this._arcLine.visible = false;
    this._arcLine.frustumCulled = false;
    this.root.add(this._arcLine);

    // 2) Override Vertical Thermal-Limiter Surge Column (1 draw call)
    this._surgeGeo = new THREE.CylinderGeometry(0.22, 0.85, 5.2, 8, 1, true);
    this._surgeGeo.translate(0, 2.6, 0);
    this._surgeMat = new THREE.MeshBasicMaterial({
      color: 0x10e890,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this._surgeMesh = new THREE.Mesh(this._surgeGeo, this._surgeMat);
    this._surgeMesh.visible = false;
    this.root.add(this._surgeMesh);

    // 3) Dual-Lance Split Twin Plasma Shock-Rings (emerald + copper — 2 draw calls)
    const ringGeo = new THREE.RingGeometry(0.55, 0.88, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this._splitRingGeo = ringGeo;

    this._splitEmeraldMat = new THREE.MeshBasicMaterial({
      color: 0x10e890,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this._splitEmeraldRing = new THREE.Mesh(ringGeo, this._splitEmeraldMat);
    this._splitEmeraldRing.visible = false;
    this.root.add(this._splitEmeraldRing);

    this._splitCopperMat = new THREE.MeshBasicMaterial({
      color: 0xff8c38,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this._splitCopperRing = new THREE.Mesh(ringGeo, this._splitCopperMat);
    this._splitCopperRing.visible = false;
    this.root.add(this._splitCopperRing);

    // 4) Muscle-Memory Over-Read Expose Reticle Ring (amber-gold punish cue — 1 draw call)
    this._exposeGeo = new THREE.RingGeometry(0.95, 1.24, 6);
    this._exposeGeo.rotateX(-Math.PI / 2);
    this._exposeMat = new THREE.MeshBasicMaterial({
      color: 0xffbf36,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this._exposeRing = new THREE.Mesh(this._exposeGeo, this._exposeMat);
    this._exposeRing.visible = false;
    this.root.add(this._exposeRing);

    // 5) Run 8+ Rev-1.0 Wafer-Aegis Hexagonal Reflect Shield (1 draw call)
    this._aegisGeo = new THREE.CircleGeometry(0.95, 6);
    this._aegisMat = new THREE.MeshBasicMaterial({
      color: 0x3cff9a,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this._aegisMesh = new THREE.Mesh(this._aegisGeo, this._aegisMat);
    this._aegisMesh.visible = false;
    this.root.add(this._aegisMesh);

    // 6) Pooled Etched Silicon Shards (1 InstancedMesh draw call for 28 shards!)
    this._shardGeo = new THREE.OctahedronGeometry(0.11, 0);
    this._shardMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this._shardInst = new THREE.InstancedMesh(this._shardGeo, this._shardMat, MAX_SHARDS);
    this._shardInst.count = 0;
    this._shardInst.frustumCulled = false;
    this.root.add(this._shardInst);

    // 7) Floating World Callout Stamp Sprite (1 draw call, hidden when idle)
    this._stampMat = new THREE.SpriteMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
    });
    this._stampSprite = new THREE.Sprite(this._stampMat);
    this._stampSprite.scale.set(3.4, 0.78, 1);
    this._stampSprite.visible = false;
    this.root.add(this._stampSprite);
    this._stampTex = null;

    // Pre-allocated zero-GC scratch & pools
    this._mat = new THREE.Matrix4();
    this._pos = new THREE.Vector3();
    this._quat = new THREE.Quaternion();
    this._scale = new THREE.Vector3();
    this._euler = new THREE.Euler();
    this._color = new THREE.Color();

    this._shards = Array.from({ length: MAX_SHARDS }, () => ({
      active: false,
      age: 0,
      life: 0.8,
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      colorHex: 0x10e890,
    }));

    this._elapsed = 0;
    this._lastWeaponMode = 'coupled';
    this._splitWaveTimer = 0;
    this._overrideArcTimer = 0;
    this._exposeTimer = 0;
    this._aegisTimer = 0;
    this._stampTimer = 0;
    this._stampBaseY = 2.25;
    this._unsubs = [];

    if (eventBus && typeof eventBus.on === 'function') {
      this._unsubs.push(
        eventBus.on('employee_force_phase2', (ev) => {
          if (ev?.reason === 'maren_override' || isMarenId(ev?.employeeId)) {
            this.triggerOverrideSurge();
          }
        })
      );
      this._unsubs.push(
        eventBus.on('relic:path_recognized', (ev) => {
          if (ev?.path === 'clean_severance') {
            this.showStamp('BOOTH #4 // RESPECT', 'CLEAN SEVERANCE', '#10e890');
          } else if (ev?.path === 'hostile_ip_acquisition') {
            this.showStamp('REV-0 // AUDIT', 'HOSTILE IP ACQUISITION', '#ff8c38');
          }
        })
      );
    }
  }

  triggerOverrideSurge(x = 0, z = 0) {
    this._overrideArcTimer = 1.25;
    this._splitWaveTimer = 0.95;
    this._spawnShardBurst(x, z, 0x10e890, 0xff8c38, 22);
    this.showStamp('REV-0 // LIMITER PULLED', 'CO-FOUNDER OVERRIDE', '#10e890', x, z);
  }

  triggerSplitShockwave(x = 0, z = 0) {
    this._splitWaveTimer = 0.85;
    this._spawnShardBurst(x, z, 0x10e890, 0xff8c38, 16);
    this.showStamp('DIE-BREAKER // STANCE II', 'DUAL-LANCES ONLINE', '#ff8c38', x, z);
  }

  showStamp(tag, title, colorCss = '#10e890', x = 0, z = 0) {
    const tex = makeMarenStampTexture(this.THREE, tag, title, colorCss);
    if (!tex) return;
    if (this._stampTex) this._stampTex.dispose();
    this._stampTex = tex;
    this._stampMat.map = tex;
    this._stampMat.needsUpdate = true;
    this._stampSprite.position.set(x, 2.35, z);
    this._stampBaseY = 2.35;
    this._stampTimer = 2.0;
    this._stampSprite.visible = true;
  }

  _spawnShardBurst(x, z, colA, colB, count = 16) {
    let spawned = 0;
    for (let i = 0; i < MAX_SHARDS && spawned < count; i++) {
      const sh = this._shards[i];
      if (sh.active) continue;
      const a = (spawned / count) * Math.PI * 2;
      const spd = 3.2 + (spawned % 4) * 1.4;
      sh.active = true;
      sh.age = 0;
      sh.life = 0.65 + (spawned % 3) * 0.16;
      sh.x = x;
      sh.y = 1.05;
      sh.z = z;
      sh.vx = Math.cos(a) * spd;
      sh.vy = 2.2 + (spawned % 4) * 0.75;
      sh.vz = Math.sin(a) * spd;
      sh.colorHex = spawned % 2 === 0 ? colA : colB;
      spawned++;
    }
  }

  update(dt, empState, bossState = null) {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    this._elapsed += safeDt;

    const empId = empState?.id || empState?.def?.id || empState?.canonicalId || '';
    if (!empState || !isMarenId(empId)) {
      this.root.visible = false;
      this._lastWeaponMode = 'coupled';
      return;
    }

    this.root.visible = true;
    const ex = Number(empState.x ?? 0);
    const ez = Number(empState.z ?? 0);
    const eyaw = Number(empState.yaw ?? 0);
    const bx = Number(bossState?.x ?? bossState?.pos?.x ?? 0);
    const bz = Number(bossState?.z ?? bossState?.pos?.z ?? -4);
    const vf = empState.visualFlags || {};

    // Detect coupled -> split weapon transition cleanly!
    const currentMode = vf.weaponMode || empState.stance || 'coupled';
    if (currentMode === 'split' && this._lastWeaponMode !== 'split') {
      this.triggerSplitShockwave(ex, ez);
    }
    this._lastWeaponMode = currentMode;

    // Trigger visual timers from visualFlags
    if (vf.overrideSurge && this._overrideArcTimer <= 0.1) {
      this.triggerOverrideSurge(ex, ez);
    }
    if (vf.overReadExposed) {
      if (this._exposeTimer <= 0.05) {
        this.showStamp('TIMING MIXUP', 'OVER-READ EXPOSED', '#ffbf36', ex, ez);
      }
      this._exposeTimer = Math.max(this._exposeTimer, 0.45);
    }
    if (vf.waferAegisReflect) {
      if (this._aegisTimer <= 0.05) {
        this.showStamp('REV-1.0 // AEGIS', 'WAFER-AEGIS REFLECT', '#3cff9a', ex, ez);
      }
      this._aegisTimer = Math.max(this._aegisTimer, 0.45);
    }

    // 1) Co-Founder Override Floor Power-Bus Conduit Arc (Maren -> Boss Chair!)
    if (this._overrideArcTimer > 0) {
      this._overrideArcTimer = Math.max(0, this._overrideArcTimer - safeDt);
      const u = this._overrideArcTimer / 1.25;
      const posAttr = this._arcGeo.getAttribute('position');
      const dx = bx - ex;
      const dz = bz - ez;
      const len = Math.max(0.001, Math.hypot(dx, dz));
      const px = -dz / len;
      const pz = dx / len;

      for (let i = 0; i <= ARC_SEGMENTS; i++) {
        const t = i / ARC_SEGMENTS;
        const env = Math.sin(t * Math.PI);
        const zig = Math.sin(t * 24 + this._elapsed * 42) * 0.42 * env;
        const lift = 0.08 + Math.abs(Math.cos(t * 15 - this._elapsed * 30)) * 0.35 * env;
        posAttr.setXYZ(i, ex + dx * t + px * zig, lift, ez + dz * t + pz * zig);
      }
      posAttr.needsUpdate = true;
      this._arcLine.visible = true;
      this._arcMat.opacity = Math.min(1, u * 1.4);

      this._surgeMesh.visible = true;
      this._surgeMesh.position.set(bx, 0.04, bz);
      const surgeScale = 0.65 + (1 - u) * 1.1;
      this._surgeMesh.scale.set(surgeScale, 0.8 + u * 0.5, surgeScale);
      this._surgeMesh.rotation.y += safeDt * 5.2;
      this._surgeMat.opacity = Math.min(0.65, u * 0.75);
    } else {
      this._arcLine.visible = false;
      this._surgeMesh.visible = false;
    }

    // 2) Dual-Lance Split Twin Plasma Shock-Rings
    if (this._splitWaveTimer > 0) {
      this._splitWaveTimer = Math.max(0, this._splitWaveTimer - safeDt);
      const p = 1 - this._splitWaveTimer / 0.85;
      const sE = 0.9 + p * 5.6;
      const sC = 0.6 + p * 4.4;
      this._splitEmeraldRing.visible = true;
      this._splitEmeraldRing.position.set(ex, 0.08, ez);
      this._splitEmeraldRing.scale.set(sE, 1, sE);
      this._splitEmeraldRing.rotation.y += safeDt * 3.2;
      this._splitEmeraldMat.opacity = (1 - p) * 0.85;

      this._splitCopperRing.visible = true;
      this._splitCopperRing.position.set(ex, 0.14, ez);
      this._splitCopperRing.scale.set(sC, 1, sC);
      this._splitCopperRing.rotation.y -= safeDt * 4.0;
      this._splitCopperMat.opacity = (1 - p) * 0.82;
    } else {
      this._splitEmeraldRing.visible = false;
      this._splitCopperRing.visible = false;
    }

    // 3) Muscle-Memory Over-Read Expose Reticle
    if (this._exposeTimer > 0) {
      this._exposeTimer = Math.max(0, this._exposeTimer - safeDt);
      const pulse = 1.0 + Math.sin(this._elapsed * 22) * 0.12;
      this._exposeRing.visible = true;
      this._exposeRing.position.set(ex, 0.07, ez);
      this._exposeRing.rotation.y += safeDt * 3.8;
      this._exposeRing.scale.set(pulse, 1, pulse);
      this._exposeMat.opacity = Math.min(0.88, this._exposeTimer * 2.4);
    } else {
      this._exposeRing.visible = false;
    }

    // 4) Run 8+ Wafer-Aegis Hex Shield
    if (this._aegisTimer > 0) {
      this._aegisTimer = Math.max(0, this._aegisTimer - safeDt);
      this._aegisMesh.visible = true;
      this._aegisMesh.position.set(ex + Math.sin(eyaw) * 0.95, 1.18, ez + Math.cos(eyaw) * 0.95);
      this._aegisMesh.rotation.set(0, eyaw, this._elapsed * 2.6);
      const sc = 0.92 + Math.sin(this._elapsed * 18) * 0.08;
      this._aegisMesh.scale.set(sc, sc, 1);
      this._aegisMat.opacity = Math.min(0.75, this._aegisTimer * 2.2);
    } else {
      this._aegisMesh.visible = false;
    }

    // 5) Pooled Etched Silicon Shards
    let activeShards = 0;
    for (let i = 0; i < MAX_SHARDS; i++) {
      const sh = this._shards[i];
      if (!sh.active) continue;
      sh.age += safeDt;
      if (sh.age >= sh.life) {
        sh.active = false;
        continue;
      }
      sh.vy -= 9.5 * safeDt;
      sh.x += sh.vx * safeDt;
      sh.y = Math.max(0.05, sh.y + sh.vy * safeDt);
      sh.z += sh.vz * safeDt;
      const t = 1 - sh.age / sh.life;
      this._pos.set(sh.x, sh.y, sh.z);
      this._euler.set(sh.age * 8, sh.age * 11, 0);
      this._quat.setFromEuler(this._euler);
      this._scale.set(t * 1.15, t * 0.45, t * 1.65);
      this._mat.compose(this._pos, this._quat, this._scale);
      this._shardInst.setMatrixAt(activeShards, this._mat);
      this._color.setHex(sh.colorHex);
      this._shardInst.setColorAt(activeShards, this._color);
      activeShards++;
    }
    this._shardInst.count = activeShards;
    if (activeShards > 0) {
      this._shardInst.instanceMatrix.needsUpdate = true;
      if (this._shardInst.instanceColor) this._shardInst.instanceColor.needsUpdate = true;
    }

    // 6) Floating Callout Stamp
    if (this._stampTimer > 0) {
      this._stampTimer = Math.max(0, this._stampTimer - safeDt);
      const u = 1 - this._stampTimer / 2.0;
      this._stampSprite.position.set(ex, this._stampBaseY + u * 0.75, ez);
      this._stampMat.opacity = this._stampTimer > 0.4 ? Math.min(1, u * 5) : this._stampTimer / 0.4;
      if (this._stampTimer <= 0) this._stampSprite.visible = false;
    }
  }

  clear() {
    this._overrideArcTimer = 0;
    this._splitWaveTimer = 0;
    this._exposeTimer = 0;
    this._aegisTimer = 0;
    this._stampTimer = 0;
    this._lastWeaponMode = 'coupled';
    this._shardInst.count = 0;
    for (const sh of this._shards) sh.active = false;
    this._arcLine.visible = false;
    this._surgeMesh.visible = false;
    this._splitEmeraldRing.visible = false;
    this._splitCopperRing.visible = false;
    this._exposeRing.visible = false;
    this._aegisMesh.visible = false;
    this._stampSprite.visible = false;
  }

  dispose() {
    while (this._unsubs.length > 0) {
      const off = this._unsubs.pop();
      try { off?.(); } catch (_) {}
    }
    if (this.root.parent) this.root.parent.remove(this.root);
    this._arcGeo.dispose();
    this._arcMat.dispose();
    this._surgeGeo.dispose();
    this._surgeMat.dispose();
    this._splitRingGeo.dispose();
    this._splitEmeraldMat.dispose();
    this._splitCopperMat.dispose();
    this._exposeGeo.dispose();
    this._exposeMat.dispose();
    this._aegisGeo.dispose();
    this._aegisMat.dispose();
    this._shardGeo.dispose();
    this._shardMat.dispose();
    if (this._stampTex) this._stampTex.dispose();
    this._stampMat.dispose();
  }
}

export function createMarenSpectacleVFX(THREE, scene, eventBus = null) {
  return new MarenSpectacleVFX(THREE, scene, eventBus);
}

export default MarenSpectacleVFX;
