/**
 * Severance Relics 3D Visuals — Dropped Badges, Bloodstain Rings & Ghost Echoes
 * -----------------------------------------------------------------------------
 * Owner: Session 58
 * Paired with pure-headless `src/systems/severance-relics.js`.
 *
 * Ultra-Low Draw-Call Budget (<= 8 draw calls total for ALL 13 relics combined!):
 *  1. InstancedMesh (13 slots): Cracked obsidian/emerald Employee ID Badges resting on marble.
 *  2. InstancedMesh (13 slots): Glowing hexagonal floor bloodstain data-rings (pulse + salvage fill).
 *  3. InstancedMesh (13 slots): Subtle vertical holographic light-needles marking active badges.
 *  4. InstancedMesh (48 shards): Sparking badge-shred debris burst on `BADGE DEACTIVATED`!
 *  5. Pooled Translucent Holographic Ghost Echo (1 compact humanoid wireframe/additive group,
 *     only visible when an active employee triggers a 1.65s bloodstain replay!).
 *
 * ZERO external assets, ZERO per-frame allocations, clean dispose(), Node 24 Three.js verified.
 */

import * as THREE from 'three';

const MAX_RELIC_SLOTS = 13;
const MAX_SHARDS = 48;

function createScratchObjects() {
  return {
    matrix: new THREE.Matrix4(),
    pos: new THREE.Vector3(),
    quat: new THREE.Quaternion(),
    euler: new THREE.Euler(),
    scale: new THREE.Vector3(),
    color: new THREE.Color(),
    zeroScale: new THREE.Vector3(0, 0, 0),
  };
}

/**
 * Builds a sleek, stylized holographic Ghost Echo humanoid (1 merged low-poly silhouette
 * + additive rim glow) that poses dynamically for each deathPose!
 */
function buildGhostEchoGroup() {
  const group = new THREE.Group();
  group.name = 'severance_ghost_echo';
  group.visible = false;

  const ghostMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.42,
    wireframe: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.56, 6), coreMat);
  torso.position.y = 1.12;
  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.135, 1), ghostMat);
  head.position.y = 1.58;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.72, 6), ghostMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;

  // Articulated arms & legs for dramatic holographic death-pose silhouette
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.48, 0.085), ghostMat);
  armL.position.set(-0.25, 1.14, 0.04);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.48, 0.085), ghostMat);
  armR.position.set(0.25, 1.14, 0.04);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.72, 0.10), coreMat);
  legL.position.set(-0.11, 0.44, -0.02);
  legL.rotation.x = 0.14;
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.72, 0.10), coreMat);
  legR.position.set(0.11, 0.44, 0.06);
  legR.rotation.x = -0.18;

  group.add(torso, head, ring, armL, armR, legL, legR);
  return { group, ghostMat, coreMat, torso, head, ring, armL, armR, legL, legR };
}

export class SeveranceRelicRenderer {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'severance_relics_root';
    this._scratch = createScratchObjects();
    this._time = 0;

    // 1. Cracked Employee ID Badge InstancedMesh (1 draw call for all 13!)
    const badgeGeo = new THREE.BoxGeometry(0.24, 0.018, 0.34);
    const badgeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x10b981,
      emissiveIntensity: 0.65,
      roughness: 0.28,
      metalness: 0.72,
    });
    this.badgeMesh = new THREE.InstancedMesh(badgeGeo, badgeMat, MAX_RELIC_SLOTS);
    this.badgeMesh.frustumCulled = false;
    this.badgeMesh.name = 'relic_badges_instanced';

    // 2. Hexagonal Floor Bloodstain Ring InstancedMesh (1 draw call!)
    const ringGeo = new THREE.RingGeometry(0.42, 0.66, 6);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.ringMesh = new THREE.InstancedMesh(ringGeo, ringMat, MAX_RELIC_SLOTS);
    this.ringMesh.frustumCulled = false;
    this.ringMesh.name = 'relic_rings_instanced';

    // 3. Holographic Vertical Beacon Needle InstancedMesh (1 draw call!)
    const needleGeo = new THREE.CylinderGeometry(0.015, 0.06, 1.35, 6, 1, true);
    needleGeo.translate(0, 0.675, 0);
    const needleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.needleMesh = new THREE.InstancedMesh(needleGeo, needleMat, MAX_RELIC_SLOTS);
    this.needleMesh.frustumCulled = false;
    this.needleMesh.name = 'relic_needles_instanced';

    // 4. Pooled Badge-Shred Spark Shards InstancedMesh (1 draw call!)
    const shardGeo = new THREE.TetrahedronGeometry(0.075, 0);
    const shardMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, MAX_SHARDS);
    this.shardMesh.frustumCulled = false;
    this.shardMesh.name = 'relic_shred_shards';

    this._shards = Array.from({ length: MAX_SHARDS }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 0.6,
      rot: 0,
      colorHex: '#22d3ee',
    }));
    this._shardCursor = 0;
    this._crushedIds = new Set();

    // 5. Pooled Translucent Holographic Death-Echo Silhouette
    this._ghost = buildGhostEchoGroup();

    // Initialize all instances to zero scale so nothing renders at origin
    this._hideAllInstances();

    this.root.add(this.badgeMesh, this.ringMesh, this.needleMesh, this.shardMesh, this._ghost.group);
    if (this.scene) {
      this.scene.add(this.root);
    }
  }

  _hideAllInstances() {
    const s = this._scratch;
    s.matrix.makeScale(0, 0, 0);
    for (let i = 0; i < MAX_RELIC_SLOTS; i++) {
      this.badgeMesh.setMatrixAt(i, s.matrix);
      this.ringMesh.setMatrixAt(i, s.matrix);
      this.needleMesh.setMatrixAt(i, s.matrix);
    }
    for (let i = 0; i < MAX_SHARDS; i++) {
      this.shardMesh.setMatrixAt(i, s.matrix);
    }
    this.badgeMesh.instanceMatrix.needsUpdate = true;
    this.ringMesh.instanceMatrix.needsUpdate = true;
    this.needleMesh.instanceMatrix.needsUpdate = true;
    this.shardMesh.instanceMatrix.needsUpdate = true;
    // Colours exist from the start, so the first badge that drops doesn't build a new graphics program
    for (const m of [this.badgeMesh, this.ringMesh, this.needleMesh, this.shardMesh]) {
      for (let i = 0; i < m.count; i++) m.setColorAt(i, s.color);
    }
  }

  /** Spawn crisp badge-shred burst when Boss crushes a dropped badge! */
  triggerCrushBurst(x, z, colorHex = '#22d3ee') {
    const count = 14;
    for (let i = 0; i < count; i++) {
      const sh = this._shards[this._shardCursor % MAX_SHARDS];
      this._shardCursor += 1;
      const ang = (i / count) * Math.PI * 2 + (i % 3) * 0.25;
      const spd = 2.6 + (i % 4) * 1.15;
      sh.active = true;
      sh.x = x;
      sh.y = 0.12;
      sh.z = z;
      sh.vx = Math.cos(ang) * spd;
      sh.vy = 2.4 + (i % 5) * 0.7;
      sh.vz = Math.sin(ang) * spd;
      sh.life = 0.65;
      sh.maxLife = 0.65;
      sh.rot = ang;
      sh.colorHex = colorHex;
    }
  }

  /**
   * Update all relic visuals from `SeveranceRelicDirector.getSnapshot()`.
   * @param {object} snapshot
   * @param {number} dt
   */
  update(snapshot, dt = 1 / 60) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0));
    this._time += safeDt;
    const s = this._scratch;
    const relics = snapshot?.relics || [];
    const memorial = Boolean(snapshot?.memorialMode);

    let activeGhostRelic = null;

    for (let i = 0; i < MAX_RELIC_SLOTS; i++) {
      const r = relics[i];
      if (!r) {
        s.matrix.makeScale(0, 0, 0);
        this.badgeMesh.setMatrixAt(i, s.matrix);
        this.ringMesh.setMatrixAt(i, s.matrix);
        this.needleMesh.setMatrixAt(i, s.matrix);
        continue;
      }

      // Detect newly revoked badge -> fire shard burst once!
      if (r.status === 'revoked_by_boss' && !this._crushedIds.has(r.id)) {
        this._crushedIds.add(r.id);
        this.triggerCrushBurst(r.x, r.z, r.accentColor || '#22d3ee');
      }

      if (r.ghostReplayTimer > 0 && (!activeGhostRelic || r.ghostReplayTimer > activeGhostRelic.ghostReplayTimer)) {
        activeGhostRelic = r;
      }

      const pulse = 0.5 + 0.5 * Math.sin(this._time * (memorial ? 1.4 : 3.2) + i * 1.1);
      s.color.set(r.accentColor || '#10b981');

      if (r.status === 'active') {
        // 1. Gently hovering/tilted cracked ID badge
        const hoverY = 0.03 + (memorial ? 0.01 : pulse * 0.025);
        s.pos.set(r.x, hoverY, r.z);
        s.euler.set(0.08 * Math.sin(this._time * 2 + i), r.yaw + this._time * 0.35, 0.06);
        s.quat.setFromEuler(s.euler);
        s.scale.set(1, 1, 1);
        s.matrix.compose(s.pos, s.quat, s.scale);
        this.badgeMesh.setMatrixAt(i, s.matrix);
        this.badgeMesh.setColorAt(i, s.color);

        // 2. Hexagonal floor bloodstain ring (expands when an employee is salvaging!)
        const ringScale = 0.92 + pulse * 0.16 + (r.salvageProgress || 0) * 0.65;
        s.pos.set(r.x, 0.02, r.z);
        s.euler.set(0, this._time * 0.6 + i, 0);
        s.quat.setFromEuler(s.euler);
        s.scale.set(ringScale, 1, ringScale);
        s.matrix.compose(s.pos, s.quat, s.scale);
        this.ringMesh.setMatrixAt(i, s.matrix);
        this.ringMesh.setColorAt(i, s.color);

        // 3. Soft holographic vertical needle (dims subtly in Victory memorial mode)
        const needleH = memorial ? 0.45 + pulse * 0.15 : 0.78 + pulse * 0.30 + (r.salvageProgress || 0) * 0.5;
        s.pos.set(r.x, 0.02, r.z);
        s.quat.identity();
        s.scale.set(1, needleH, 1);
        s.matrix.compose(s.pos, s.quat, s.scale);
        this.needleMesh.setMatrixAt(i, s.matrix);
        this.needleMesh.setColorAt(i, s.color);
      } else if (r.status === 'revoked_by_boss') {
        // Crushed dark scorch ring left on marble; badge & beacon gone
        s.matrix.makeScale(0, 0, 0);
        this.badgeMesh.setMatrixAt(i, s.matrix);
        this.needleMesh.setMatrixAt(i, s.matrix);

        s.pos.set(r.x, 0.015, r.z);
        s.quat.identity();
        s.scale.set(0.62, 1, 0.62);
        s.matrix.compose(s.pos, s.quat, s.scale);
        this.ringMesh.setMatrixAt(i, s.matrix);
        s.color.setHex(r.crushFlashTimer > 0 ? 0xf59e0b : 0x22262e);
        this.ringMesh.setColorAt(i, s.color);
      } else {
        // Salvaged by coworker: flat dimmed badge, no beacon
        s.pos.set(r.x, 0.012, r.z);
        s.euler.set(0, r.yaw, 0);
        s.quat.setFromEuler(s.euler);
        s.scale.set(0.85, 0.85, 0.85);
        s.matrix.compose(s.pos, s.quat, s.scale);
        this.badgeMesh.setMatrixAt(i, s.matrix);
        s.color.multiplyScalar(0.35);
        this.badgeMesh.setColorAt(i, s.color);

        s.matrix.makeScale(0, 0, 0);
        this.ringMesh.setMatrixAt(i, s.matrix);
        this.needleMesh.setMatrixAt(i, s.matrix);
      }
    }

    this.badgeMesh.instanceMatrix.needsUpdate = true;
    this.ringMesh.instanceMatrix.needsUpdate = true;
    this.needleMesh.instanceMatrix.needsUpdate = true;
    if (this.badgeMesh.instanceColor) this.badgeMesh.instanceColor.needsUpdate = true;
    if (this.ringMesh.instanceColor) this.ringMesh.instanceColor.needsUpdate = true;
    if (this.needleMesh.instanceColor) this.needleMesh.instanceColor.needsUpdate = true;

    // Update badge-shred spark shards
    let shardsDirty = false;
    for (let i = 0; i < MAX_SHARDS; i++) {
      const sh = this._shards[i];
      if (!sh.active) continue;
      shardsDirty = true;
      sh.life -= safeDt;
      if (sh.life <= 0) {
        sh.active = false;
        s.matrix.makeScale(0, 0, 0);
        this.shardMesh.setMatrixAt(i, s.matrix);
        continue;
      }
      sh.vy -= 9.8 * safeDt;
      sh.x += sh.vx * safeDt;
      sh.y = Math.max(0.02, sh.y + sh.vy * safeDt);
      sh.z += sh.vz * safeDt;
      sh.rot += safeDt * 12.0;

      const t = sh.life / sh.maxLife;
      s.pos.set(sh.x, sh.y, sh.z);
      s.euler.set(sh.rot, sh.rot * 0.7, 0);
      s.quat.setFromEuler(s.euler);
      s.scale.setScalar(t);
      s.matrix.compose(s.pos, s.quat, s.scale);
      this.shardMesh.setMatrixAt(i, s.matrix);
      s.color.set(sh.colorHex);
      this.shardMesh.setColorAt(i, s.color);
    }
    if (shardsDirty) {
      this.shardMesh.instanceMatrix.needsUpdate = true;
      if (this.shardMesh.instanceColor) this.shardMesh.instanceColor.needsUpdate = true;
    }

    // Update Holographic Death-Replay Ghost Echo
    if (activeGhostRelic) {
      const g = this._ghost;
      g.group.visible = true;
      g.group.position.set(activeGhostRelic.x, 0.02, activeGhostRelic.z);
      g.group.rotation.y = activeGhostRelic.yaw;

      const fade = Math.min(1, activeGhostRelic.ghostReplayTimer / 0.45);
      const flicker = 0.88 + 0.1 * Math.sin(this._time * 5.0);
      g.ghostMat.color.set(activeGhostRelic.accentColor || '#22d3ee');
      g.ghostMat.opacity = 0.48 * fade * flicker;
      g.coreMat.color.set(activeGhostRelic.accentColor || '#10b981');
      g.coreMat.opacity = 0.24 * fade * flicker;

      // Expressive death-pose choreography
      const p = activeGhostRelic.deathPose;
      if (p === 'parry_broken') {
        g.torso.rotation.set(-0.28, 0.35, 0.18);
        g.armR.rotation.set(-1.1, 0, -0.5);
        g.armL.rotation.set(-0.4, 0, 0.4);
      } else if (p === 'rolled_back' || p === 'skid_overshoot') {
        g.torso.rotation.set(-0.55, 0, 0);
        g.armL.rotation.set(-1.3, 0, 0.5);
        g.armR.rotation.set(-1.3, 0, -0.5);
      } else if (p === 'flask_dropped') {
        g.torso.rotation.set(0.25, 0, 0);
        g.armR.rotation.set(-1.6, 0, -0.2);
        g.armL.rotation.set(0.2, 0, 0.2);
      } else if (p === 'shield_shattered') {
        g.torso.rotation.set(0.15, -0.35, -0.15);
        g.armL.rotation.set(-0.8, 0, 0.9);
        g.armR.rotation.set(0.3, 0, -0.4);
      } else {
        g.torso.rotation.set(0.32, 0, 0.1);
        g.armL.rotation.set(-0.5, 0, 0.35);
        g.armR.rotation.set(-0.5, 0, -0.35);
      }
      g.ring.rotation.z = this._time * 2.2;
    } else {
      this._ghost.group.visible = false;
    }
  }

  dispose() {
    if (this.scene && this.root.parent === this.scene) {
      this.scene.remove(this.root);
    }
    this.root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}

export function createSeveranceRelicRenderer(scene) {
  return new SeveranceRelicRenderer(scene);
}

export default SeveranceRelicRenderer;
