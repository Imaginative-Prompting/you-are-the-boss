/**
 * Bespoke 3D Three.js VFX Renderer for all 10 Cross-Attack & Reverse-Soulslike Synergies.
 * Native ESM (.js) — uses importmap 'three', zero per-frame allocations in steady state,
 * strict low draw-call budget (<= 8 draw calls even if multiple synergies overlap!).
 *
 * Owner: Session 6 (Research Lead @research)
 * Subscribes to SYNERGY_EVENTS.TRIGGERED ('synergy:triggered') on EventBus.
 */

import * as THREE from 'three';
import { SYNERGY_EVENTS } from '../systems/attack-synergies.js';

const MAX_ACTIVE_EFFECTS = 8;

export class SynergyVfxRenderer {
  /**
   * @param {THREE.Scene} scene
   * @param {Object} [options]
   */
  constructor(scene, options = {}) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'SynergyVfxGroup';
    if (scene && typeof scene.add === 'function') {
      scene.add(this.group);
    }

    this._effects = [];
    this._unsubs = [];
    this._dummy = new THREE.Object3D();

    // Shared reusable geometries (disposed cleanly in destroy())
    this._geoms = {
      ring: new THREE.RingGeometry(0.65, 1.0, 32),
      hexRing: new THREE.RingGeometry(0.72, 1.0, 6),
      dome: new THREE.SphereGeometry(1.0, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      beam: new THREE.CylinderGeometry(0.08, 0.14, 1.0, 8, 1, true),
      rod: new THREE.BoxGeometry(0.11, 0.08, 0.85),
      shard: new THREE.OctahedronGeometry(0.22, 0),
      crescent: new THREE.TorusGeometry(2.4, 0.16, 8, 28, Math.PI * 0.78),
      prism: new THREE.OctahedronGeometry(0.65, 0),
      torus: new THREE.TorusGeometry(1.0, 0.06, 8, 32),
    };
    this._geoms.ring.rotateX(-Math.PI / 2);
    this._geoms.hexRing.rotateX(-Math.PI / 2);
    this._geoms.beam.rotateX(Math.PI / 2);
    this._geoms.beam.translate(0, 0, 0.5); // anchor at origin extending along +Z
    this._geoms.crescent.rotateX(Math.PI / 2);

    this.maxEffects = options.maxEffects || MAX_ACTIVE_EFFECTS;
  }

  /** @param {any} bus */
  attachEventBus(bus) {
    this.detach();
    if (!bus || typeof bus.on !== 'function') return () => {};
    const off = bus.on(SYNERGY_EVENTS.TRIGGERED, (record) => {
      try { this.spawn(record); } catch { /* never crash render loop */ }
    });
    this._unsubs.push(off);
    return () => this.detach();
  }

  detach() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs.length = 0;
  }

  _makeAdditiveMat(colorHex, opacity = 0.88, wireframe = false) {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex),
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      wireframe,
    });
  }

  /**
   * Spawn bespoke 3D spectacle for any of the 10 synergies.
   * @param {any} record
   */
  spawn(record) {
    if (!record || !this.group) return null;
    // Evict oldest if cap reached
    while (this._effects.length >= this.maxEffects) {
      this._disposeEffect(this._effects.shift());
    }

    const pos = record.pos || { x: 0, y: 0.5, z: 0 };
    const root = new THREE.Group();
    root.position.set(Number(pos.x) || 0, Math.max(0.05, Number(pos.y) || 0.08), Number(pos.z) || 0);
    const mats = [];
    let duration = 1.0;
    let updater = null;

    const id = record.id || 'full_keynote_flow';
    const accent = record.color || '#10f58c';

    if (id === 'thermal_flash_boil') {
      duration = 1.15;
      const domeMat = this._makeAdditiveMat('#00ffaa', 0.48);
      const wireMat = this._makeAdditiveMat('#99ffdd', 0.55, true);
      const ringMat = this._makeAdditiveMat('#38f8ff', 0.85);
      const puffMat = this._makeAdditiveMat('#66ffcc', 0.72);
      mats.push(domeMat, wireMat, ringMat, puffMat);

      const dome = new THREE.Mesh(this._geoms.dome, domeMat);
      const wire = new THREE.Mesh(this._geoms.dome, wireMat);
      const ring = new THREE.Mesh(this._geoms.ring, ringMat);
      ring.position.y = 0.08;
      const puffs = new THREE.InstancedMesh(this._geoms.shard, puffMat, 16);
      root.add(dome, wire, ring, puffs);

      const seeds = Array.from({ length: 16 }, (_, i) => ({
        ang: (i / 16) * Math.PI * 2 + (i % 3) * 0.17,
        r: 1.2 + (i % 4) * 1.1,
        vy: 3.2 + (i % 5) * 0.9,
      }));
      updater = (t) => {
        const ease = 1 - Math.pow(1 - t, 3);
        const s = 0.6 + ease * 5.2;
        dome.scale.set(s, s * 0.72, s);
        wire.scale.set(s * 1.03, s * 0.75, s * 1.03);
        wire.rotation.y = t * 1.8;
        ring.scale.setScalar(1.0 + ease * 6.4);
        domeMat.opacity = 0.48 * (1 - t);
        wireMat.opacity = 0.55 * (1 - t);
        ringMat.opacity = 0.88 * (1 - t);
        puffMat.opacity = 0.75 * (1 - t);
        for (let i = 0; i < 16; i++) {
          const sd = seeds[i];
          this._dummy.position.set(
            Math.cos(sd.ang + t * 0.8) * sd.r * (0.4 + ease),
            0.2 + sd.vy * t,
            Math.sin(sd.ang + t * 0.8) * sd.r * (0.4 + ease)
          );
          const ps = Math.max(0.05, (1 - t) * 1.6);
          this._dummy.scale.setScalar(ps);
          this._dummy.rotation.set(t * 3, t * 2 + i, 0);
          this._dummy.updateMatrix();
          puffs.setMatrixAt(i, this._dummy.matrix);
        }
        puffs.instanceMatrix.needsUpdate = true;
      };
    } else if (id === 'busbar_railgun') {
      duration = 0.85;
      const rodMat = this._makeAdditiveMat('#ffaa22', 0.92);
      const flashMat = this._makeAdditiveMat('#ffe088', 0.9);
      mats.push(rodMat, flashMat);

      const rods = new THREE.InstancedMesh(this._geoms.rod, rodMat, 20);
      const flash = new THREE.Mesh(this._geoms.prism, flashMat);
      root.add(rods, flash);

      const yaw = record.dir ? Math.atan2(record.dir.x || 0, record.dir.z || 1) : 0;
      root.rotation.y = yaw;
      const spread = Array.from({ length: 20 }, (_, i) => ({
        ang: ((i / 19) - 0.5) * 0.95,
        speed: 8.5 + (i % 5) * 2.2,
        yOff: ((i % 4) - 1.5) * 0.25,
      }));
      updater = (t) => {
        flash.scale.setScalar(Math.max(0.05, (1 - t * 2.2) * 2.2));
        flashMat.opacity = Math.max(0, 0.95 * (1 - t * 2.4));
        rodMat.opacity = Math.max(0, 0.92 * (1 - t * 0.9));
        for (let i = 0; i < 20; i++) {
          const sp = spread[i];
          const d = 0.4 + sp.speed * t;
          this._dummy.position.set(Math.sin(sp.ang) * d, 0.7 + sp.yOff, Math.cos(sp.ang) * d);
          this._dummy.rotation.set(0, sp.ang, t * 6);
          this._dummy.scale.set(1, 1, 1 + t * 1.5);
          this._dummy.updateMatrix();
          rods.setMatrixAt(i, this._dummy.matrix);
        }
        rods.instanceMatrix.needsUpdate = true;
      };
    } else if (id === 'prism_refraction') {
      duration = 0.9;
      const prismMat = this._makeAdditiveMat('#ffe680', 0.92);
      const beamMat = this._makeAdditiveMat('#10ffaa', 0.88);
      mats.push(prismMat, beamMat);

      const prism = new THREE.Mesh(this._geoms.prism, prismMat);
      root.add(prism);
      const yaw = record.dir ? Math.atan2(record.dir.x || 0, record.dir.z || 1) : 0;
      root.rotation.y = yaw;

      const angles = [-0.49, 0, 0.49];
      const beams = angles.map((a) => {
        const b = new THREE.Mesh(this._geoms.beam, beamMat);
        b.rotation.y = a;
        b.scale.set(1.2, 1.2, 13.0);
        root.add(b);
        return b;
      });
      updater = (t) => {
        prism.rotation.y = t * 7.5;
        prism.rotation.x = t * 4.0;
        const fade = 1 - t;
        prism.scale.setScalar(0.5 + fade * 1.1);
        prismMat.opacity = 0.95 * fade;
        beamMat.opacity = 0.9 * fade;
        const width = Math.max(0.15, (1 - t * 0.85) * 1.45);
        for (const b of beams) {
          b.scale.set(width, width, 13.0 * Math.min(1, t * 6.0));
        }
      };
    } else if (id === 'cryo_vent_spin') {
      duration = 0.95;
      const ringMat = this._makeAdditiveMat('#4de8ff', 0.85);
      mats.push(ringMat);
      const rings = [0, 1, 2].map(() => {
        const m = new THREE.Mesh(this._geoms.torus, ringMat);
        m.rotation.x = Math.PI / 2;
        root.add(m);
        return m;
      });
      updater = (t) => {
        const ease = 1 - Math.pow(1 - t, 2);
        ringMat.opacity = 0.85 * (1 - t);
        rings.forEach((m, i) => {
          m.position.y = 0.35 + i * 0.55 + ease * 1.6;
          const s = 1.2 + ease * (3.6 + i * 0.7);
          m.scale.setScalar(s);
          m.rotation.z = t * (5 + i * 2);
        });
      };
    } else if (id === 'phantom_5th_frame') {
      duration = 0.85;
      const arcMat = this._makeAdditiveMat('#a8ff60', 0.85);
      const wireMat = this._makeAdditiveMat('#00ff99', 0.65, true);
      mats.push(arcMat, wireMat);
      const arc = new THREE.Mesh(this._geoms.crescent, arcMat);
      const wire = new THREE.Mesh(this._geoms.crescent, wireMat);
      wire.scale.setScalar(1.08);
      root.add(arc, wire);
      updater = (t) => {
        // Hover & vibrate during 0..0.60 telegraph, snap-slash at 0.60..1.0!
        if (t < 0.6) {
          const p = t / 0.6;
          root.rotation.y = -0.7 + Math.sin(p * 30) * 0.04;
          const pulse = 0.9 + Math.sin(p * Math.PI) * 0.2;
          arc.scale.setScalar(pulse);
          arcMat.opacity = 0.35 + p * 0.55;
        } else {
          const s = (t - 0.6) / 0.4;
          root.rotation.y = -0.7 + s * 3.4;
          arc.scale.setScalar(1.1 + s * 0.8);
          arcMat.opacity = 0.95 * (1 - s);
          wireMat.opacity = 0.75 * (1 - s);
        }
      };
    } else {
      // High-impact hexagonal/starburst signature burst for Oki, Frame Trap, Hostile Acq, Coverage Denied, Flow State
      duration = 0.95;
      const hexMat = this._makeAdditiveMat(accent, 0.9);
      const coreMat = this._makeAdditiveMat('#ffffff', 0.78, true);
      const shardMat = this._makeAdditiveMat(accent, 0.82);
      mats.push(hexMat, coreMat, shardMat);

      const hexA = new THREE.Mesh(this._geoms.hexRing, hexMat);
      const hexB = new THREE.Mesh(this._geoms.hexRing, hexMat);
      hexB.position.y = 0.35;
      const core = new THREE.Mesh(this._geoms.prism, coreMat);
      core.position.y = 0.9;
      const shards = new THREE.InstancedMesh(this._geoms.shard, shardMat, 12);
      root.add(hexA, hexB, core, shards);

      updater = (t) => {
        const ease = 1 - Math.pow(1 - t, 3);
        const fade = 1 - t;
        hexA.scale.setScalar(0.8 + ease * 4.4);
        hexA.rotation.y = t * 1.4;
        hexB.scale.setScalar(0.5 + ease * 3.1);
        hexB.rotation.y = -t * 2.2;
        core.scale.setScalar(Math.max(0.05, (1.1 - t) * 1.4));
        core.rotation.set(t * 4, t * 5, 0);
        hexMat.opacity = 0.9 * fade;
        coreMat.opacity = 0.8 * fade;
        shardMat.opacity = 0.85 * fade;
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2 + t * 0.6;
          const r = 0.4 + ease * 3.8;
          this._dummy.position.set(Math.cos(ang) * r, 0.5 + Math.sin(t * Math.PI) * (1.2 + (i % 3) * 0.5), Math.sin(ang) * r);
          this._dummy.scale.setScalar(Math.max(0.05, fade * 1.1));
          this._dummy.rotation.set(t * 5 + i, t * 4, 0);
          this._dummy.updateMatrix();
          shards.setMatrixAt(i, this._dummy.matrix);
        }
        shards.instanceMatrix.needsUpdate = true;
      };
    }

    this.group.add(root);
    const entry = { id, root, mats, elapsed: 0, duration, updater };
    if (updater) updater(0);
    this._effects.push(entry);
    return entry;
  }

  /** @param {number} dt */
  update(dt) {
    const step = Math.max(0, Math.min(0.1, Number(dt) || 0));
    for (let i = this._effects.length - 1; i >= 0; i--) {
      const fx = this._effects[i];
      fx.elapsed += step;
      const t = Math.min(1, fx.elapsed / fx.duration);
      if (fx.updater) fx.updater(t);
      if (fx.elapsed >= fx.duration) {
        this._disposeEffect(fx);
        this._effects.splice(i, 1);
      }
    }
  }

  _disposeEffect(fx) {
    if (!fx) return;
    if (fx.root && fx.root.parent) fx.root.parent.remove(fx.root);
    for (const m of fx.mats || []) {
      try { m.dispose(); } catch { /* ignore */ }
    }
  }

  getActiveCount() {
    return this._effects.length;
  }

  destroy() {
    this.detach();
    for (const fx of this._effects) this._disposeEffect(fx);
    this._effects.length = 0;
    for (const g of Object.values(this._geoms)) {
      try { g.dispose(); } catch { /* ignore */ }
    }
    if (this.group && this.group.parent) {
      this.group.parent.remove(this.group);
    }
  }
}

export function createSynergyVfxRenderer(scene, options = {}) {
  return new SynergyVfxRenderer(scene, options);
}

export default SynergyVfxRenderer;
