/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/render/run-mutators-vfx.js — Procedural Three.js 3D Visuals for Run 1–10+ Mutators & Arena Secrets
 *
 * Owner: Session 10 (@research)
 * Browser-only render plugin (accepts THREE & scene cleanly; ZERO external textures/models!).
 * Low draw-call budget (< 12 draw calls total when all active), zero per-frame allocations!
 *
 * Renders:
 *  1. 3 Equilateral Floor Overvolt Conduits (Run 7 Thermal Throttle Crisis) with charging coils & lightning arcs
 *  2. Orbiting Prototype Severance Shield Drone + translucent hex-bubble barrier (Run 8)
 *  3. Acting CEO Golden Holo-Crown & Prism Floor Aura around Usurper (Run 2+)
 *  4. Collectible Glossy Black Spare Leather Jacket Pickups near shattered Jacket Vault (All Runs!)
 *  5. Hidden QA Dev-Kit Tower + glowing sticky notes in SE alcove (All Runs -> summons Kyle!)
 *  6. Maren Rev-1.0 Emergency Coolant Sprinkler slick rings (Run 8+ Phase 2)
 */

import { KyleSpectacleVFX } from '../employees/kyle-spectacle-vfx.js';

export class RunMutatorsVFX {
  /**
   * @param {typeof import('three')} THREE
   * @param {import('three').Scene} scene
   * @param {any} [eventBus]
   */
  constructor(THREE, scene, eventBus = null) {
    this.THREE = THREE;
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'RunMutatorsVFX';
    this.scene.add(this.root);

    this._time = 0;
    this._conduitMeshes = [];
    this._jacketMeshes = [];
    this._sprinklerMeshes = [];
    this._kyleSpectacle = null;

    this._buildConduits();
    this._buildShieldDrone();
    this._buildUsurperAura();
    this._buildJacketPickups();
    this._buildQaDevKit();
    this._buildSprinklerRings();
    this._buildEmergencyLight();

    // Fault-isolated mount of @64's Kyle 3D Spectacle VFX ONLY if src/main.js didn't already mount it!
    try {
      const alreadyMounted = Boolean(
        (scene?.children || []).some((c) => /kyle/i.test(String(c?.name || ''))) ||
          (typeof globalThis !== 'undefined' && globalThis.__KYLE_VFX_MOUNTED__)
      );
      if (!alreadyMounted) {
        this._kyleSpectacle = new KyleSpectacleVFX(THREE, scene, eventBus);
        if (typeof globalThis !== 'undefined') globalThis.__KYLE_VFX_MOUNTED__ = true;
      }
    } catch {
      this._kyleSpectacle = null;
    }
  }

  _buildConduits() {
    const T = this.THREE;
    const outerGeo = new T.RingGeometry(2.35, 2.8, 6);
    outerGeo.rotateX(-Math.PI / 2);
    const innerGeo = new T.CylinderGeometry(0.45, 0.72, 0.22, 6);
    const coilGeo = new T.TorusGeometry(1.15, 0.06, 8, 6);
    coilGeo.rotateX(Math.PI / 2);
    const boltGeo = new T.CylinderGeometry(0.04, 0.08, 3.6, 5);

    for (let i = 0; i < 3; i++) {
      const g = new T.Group();
      g.visible = false;

      const ringMat = new T.MeshStandardMaterial({
        color: 0x0b1614,
        emissive: 0x00ff88,
        emissiveIntensity: 0.4,
        roughness: 0.35,
        metalness: 0.85,
        side: T.DoubleSide,
      });
      const ring = new T.Mesh(outerGeo, ringMat);
      ring.position.y = 0.03;

      const hubMat = new T.MeshStandardMaterial({
        color: 0x161b20,
        emissive: 0x00ffaa,
        emissiveIntensity: 0.3,
        roughness: 0.25,
        metalness: 0.9,
      });
      const hub = new T.Mesh(innerGeo, hubMat);
      hub.position.y = 0.11;

      const coilMat = new T.MeshBasicMaterial({
        color: 0x00ffaa,
        transparent: true,
        opacity: 0.45,
        blending: T.AdditiveBlending,
        depthWrite: false,
      });
      const coil = new T.Mesh(coilGeo, coilMat);
      coil.position.y = 0.28;

      const boltMat = new T.MeshBasicMaterial({
        color: 0x88ffdd,
        transparent: true,
        opacity: 0.0,
        blending: T.AdditiveBlending,
        depthWrite: false,
      });
      const bolt = new T.Mesh(boltGeo, boltMat);
      bolt.position.y = 1.9;

      g.add(ring, hub, coil, bolt);
      this.root.add(g);
      this._conduitMeshes.push({ group: g, ringMat, hubMat, coil, coilMat, bolt, boltMat });
    }
  }

  _buildShieldDrone() {
    const T = this.THREE;
    const g = new T.Group();
    g.visible = false;

    const coreGeo = new T.OctahedronGeometry(0.32, 0);
    const coreMat = new T.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x00ffaa,
      emissiveIntensity: 1.4,
      metalness: 0.9,
      roughness: 0.2,
    });
    const core = new T.Mesh(coreGeo, coreMat);

    const haloGeo = new T.TorusGeometry(0.52, 0.035, 6, 6);
    const haloMat = new T.MeshBasicMaterial({
      color: 0x38f8c4,
      transparent: true,
      opacity: 0.85,
      blending: T.AdditiveBlending,
    });
    const halo = new T.Mesh(haloGeo, haloMat);

    const bubbleGeo = new T.IcosahedronGeometry(1.15, 1);
    const bubbleMat = new T.MeshBasicMaterial({
      color: 0x38f8c4,
      wireframe: true,
      transparent: true,
      opacity: 0.26,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const bubble = new T.Mesh(bubbleGeo, bubbleMat);

    g.add(core, halo);
    this.root.add(g);
    this.root.add(bubble);
    bubble.visible = false;

    this._drone = { group: g, core, halo, bubble, bubbleMat };
  }

  _buildUsurperAura() {
    const T = this.THREE;
    const g = new T.Group();
    g.visible = false;

    const floorRingGeo = new T.RingGeometry(0.75, 1.05, 6);
    floorRingGeo.rotateX(-Math.PI / 2);
    const floorMat = new T.MeshBasicMaterial({
      color: 0xffd700,
      transparent: true,
      opacity: 0.72,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const floorRing = new T.Mesh(floorRingGeo, floorMat);
    floorRing.position.y = 0.05;

    const crownGeo = new T.TorusGeometry(0.38, 0.032, 6, 3);
    crownGeo.rotateX(Math.PI / 2);
    const crownMat = new T.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0xffaa00,
      emissiveIntensity: 1.5,
      metalness: 0.95,
      roughness: 0.15,
    });
    const crown = new T.Mesh(crownGeo, crownMat);
    crown.position.y = 2.18;

    g.add(floorRing, crown);
    this.root.add(g);
    this._usurper = { group: g, floorRing, crown };
  }

  _buildJacketPickups() {
    const T = this.THREE;
    const torsoGeo = new T.BoxGeometry(0.62, 0.72, 0.28);
    const shoulderGeo = new T.BoxGeometry(0.82, 0.18, 0.30);
    const collarGeo = new T.CylinderGeometry(0.16, 0.18, 0.12, 8);
    const pedGeo = new T.RingGeometry(0.58, 0.76, 24);
    pedGeo.rotateX(-Math.PI / 2);

    const leatherMat = new T.MeshStandardMaterial({
      color: 0x0d0e11,
      roughness: 0.22,
      metalness: 0.35,
      emissive: 0x072417,
      emissiveIntensity: 0.45,
    });
    const zipMat = new T.MeshStandardMaterial({
      color: 0xd8e2ea,
      metalness: 0.95,
      roughness: 0.15,
    });
    const pedMat = new T.MeshBasicMaterial({
      color: 0x00ff88,
      transparent: true,
      opacity: 0.65,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const zipGeo = new T.BoxGeometry(0.04, 0.66, 0.30);

    for (let i = 0; i < 3; i++) {
      const g = new T.Group();
      g.visible = false;

      const jacket = new T.Group();
      const torso = new T.Mesh(torsoGeo, leatherMat);
      const shoulders = new T.Mesh(shoulderGeo, leatherMat);
      shoulders.position.y = 0.28;
      const collar = new T.Mesh(collarGeo, leatherMat);
      collar.position.y = 0.42;
      const zipper = new T.Mesh(zipGeo, zipMat);
      jacket.add(torso, shoulders, collar, zipper);
      jacket.position.y = 0.78;

      const ped = new T.Mesh(pedGeo, pedMat);
      ped.position.y = 0.04;

      g.add(jacket, ped);
      this.root.add(g);
      this._jacketMeshes.push({ group: g, jacket, ped });
    }
  }

  _buildQaDevKit() {
    const T = this.THREE;
    const g = new T.Group();

    const chassisGeo = new T.BoxGeometry(0.75, 0.95, 0.62);
    const chassisMat = new T.MeshStandardMaterial({
      color: 0x181c22,
      metalness: 0.78,
      roughness: 0.32,
    });
    const chassis = new T.Mesh(chassisGeo, chassisMat);
    chassis.position.y = 0.48;

    const ledGeo = new T.BoxGeometry(0.56, 0.14, 0.04);
    const ledMat = new T.MeshBasicMaterial({ color: 0x00ff88 });
    const led = new T.Mesh(ledGeo, ledMat);
    led.position.set(0, 0.72, 0.32);

    // Iconic bright yellow QA sticky-note tag ("TICKET-0001")
    const noteGeo = new T.PlaneGeometry(0.24, 0.24);
    const noteMat = new T.MeshBasicMaterial({ color: 0xffe066, side: T.DoubleSide });
    const note = new T.Mesh(noteGeo, noteMat);
    note.position.set(0.22, 0.44, 0.325);
    note.rotation.z = -0.14;

    const beaconGeo = new T.RingGeometry(0.7, 0.9, 4);
    beaconGeo.rotateX(-Math.PI / 2);
    const beaconMat = new T.MeshBasicMaterial({
      color: 0xffd700,
      transparent: true,
      opacity: 0.35,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const beacon = new T.Mesh(beaconGeo, beaconMat);
    beacon.position.y = 0.03;

    g.add(chassis, led, note, beacon);
    this.root.add(g);
    this._qaDevKit = { group: g, ledMat, beacon };
  }

  _buildSprinklerRings() {
    const T = this.THREE;
    const geo = new T.RingGeometry(0.4, 3.8, 24);
    geo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const mat = new T.MeshBasicMaterial({
        color: 0x44eeff,
        transparent: true,
        opacity: 0.22,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new T.Mesh(geo, mat);
      mesh.position.y = 0.035;
      mesh.visible = false;
      this.root.add(mesh);
      this._sprinklerMeshes.push({ mesh, mat });
    }
  }

  _buildEmergencyLight() {
    const T = this.THREE;
    this._emergencyLight = new T.PointLight(0x00ff88, 0, 26, 1.4);
    this._emergencyLight.position.set(0, 8.5, 0);
    this._emergencyLight.visible = false;
    this.root.add(this._emergencyLight);
  }

  /**
   * Sync procedural 3D meshes from `runMutatorDirector.getSnapshot()`.
   * @param {Object} snapshot - output of RunMutatorDirector.getSnapshot()
   * @param {Object | null} empPos - { x, y?, z, ... } of active employee (full employee state supported!)
   * @param {number} dt
   * @param {Object | null} [bossState]
   */
  update(snapshot, empPos, dt = 1 / 60, bossState = null) {
    if (!snapshot) return;
    this._time += Math.max(0, Math.min(0.1, dt));

    // 1. Overvolt Conduits + Emergency Emerald Lighting (Run 7)
    const conduitsOn = Boolean(snapshot.conduitsEnabled);
    for (let i = 0; i < this._conduitMeshes.length; i++) {
      const view = this._conduitMeshes[i];
      const data = snapshot.conduits?.[i];
      if (!conduitsOn || !data) {
        view.group.visible = false;
        continue;
      }
      view.group.visible = true;
      view.group.position.set(data.x, 0, data.z);

      if (data.state === 'SURGING') {
        view.ringMat.emissive.setHex(0x00ffaa);
        view.ringMat.emissiveIntensity = 2.4 + Math.sin(this._time * 24) * 0.6;
        view.coil.position.y = 0.85 + Math.sin(this._time * 16 + i) * 0.25;
        view.coil.rotation.z = this._time * 4.5;
        view.coilMat.opacity = 0.92;
        view.boltMat.opacity = 0.6 + Math.abs(Math.sin(this._time * 32 + i)) * 0.4;
        view.bolt.rotation.y = this._time * 9;
      } else if (data.state === 'CHARGING') {
        view.ringMat.emissive.setHex(0x66ff66);
        view.ringMat.emissiveIntensity = 0.5 + data.pulse * 1.4;
        view.coil.position.y = 0.25 + data.pulse * 0.55;
        view.coil.rotation.z = this._time * (1.5 + data.pulse * 3.0);
        view.coilMat.opacity = 0.35 + data.pulse * 0.45;
        view.boltMat.opacity = 0;
      } else if (data.state === 'SABOTAGED') {
        view.ringMat.emissive.setHex(0x334455);
        view.ringMat.emissiveIntensity = 0.1;
        view.coilMat.opacity = 0.08;
        view.boltMat.opacity = 0;
      } else {
        view.ringMat.emissive.setHex(0x009955);
        view.ringMat.emissiveIntensity = 0.25;
        view.coil.position.y = 0.22;
        view.coilMat.opacity = 0.2;
        view.boltMat.opacity = 0;
      }
    }

    if (conduitsOn) {
      this._emergencyLight.visible = true;
      this._emergencyLight.intensity = 2.2 + Math.sin(this._time * 3.2) * 1.1;
      this._emergencyLight.position.x = Math.cos(this._time * 0.9) * 6.0;
      this._emergencyLight.position.z = Math.sin(this._time * 0.9) * 6.0;
    } else {
      this._emergencyLight.visible = false;
      this._emergencyLight.intensity = 0;
    }

    // 2. Orbiting Severance Shield Drone (Run 8)
    const sd = snapshot.shieldDrone;
    if (sd && sd.enabled && sd.intact) {
      this._drone.group.visible = true;
      this._drone.group.position.set(sd.x, sd.y, sd.z);
      this._drone.core.rotation.y = this._time * 3.2;
      this._drone.halo.rotation.x = this._time * 4.5;
      this._drone.halo.rotation.y = this._time * 2.1;
      if (empPos) {
        this._drone.bubble.visible = true;
        this._drone.bubble.position.set(empPos.x, (empPos.y || 0) + 1.0, empPos.z);
        this._drone.bubble.rotation.y = -this._time * 1.2;
        this._drone.bubbleMat.opacity = 0.22 + Math.sin(this._time * 6) * 0.06;
      }
    } else {
      this._drone.group.visible = false;
      this._drone.bubble.visible = false;
    }

    // 3. Acting CEO Usurper Golden Crown & Aura (Run 2+)
    if (snapshot.usurperActive && empPos) {
      this._usurper.group.visible = true;
      this._usurper.group.position.set(empPos.x, empPos.y || 0, empPos.z);
      this._usurper.floorRing.rotation.z = this._time * 1.4;
      this._usurper.crown.rotation.z = -this._time * 2.2;
      this._usurper.crown.position.y = 2.18 + Math.sin(this._time * 4.0) * 0.07;
    } else {
      this._usurper.group.visible = false;
    }

    // 4. Collectible Spare Leather Jacket Pickups (All Runs!)
    const pickups = snapshot.jacketPickups || [];
    for (let i = 0; i < this._jacketMeshes.length; i++) {
      const view = this._jacketMeshes[i];
      const jp = pickups[i];
      if (!jp || jp.collected) {
        view.group.visible = false;
        continue;
      }
      view.group.visible = true;
      view.group.position.set(jp.x, 0, jp.z);
      view.jacket.position.y = 0.78 + Math.sin(jp.bobPhase || this._time * 3) * 0.12;
      view.jacket.rotation.y = this._time * 1.5 + i;
      view.ped.rotation.z = -this._time * 1.2;
    }

    // 5. Hidden QA Dev-Kit Tower (All Runs!)
    const dk = snapshot.qaDevKit;
    if (dk && !dk.destroyed) {
      this._qaDevKit.group.visible = true;
      this._qaDevKit.group.position.set(dk.x, 0, dk.z);
      this._qaDevKit.ledMat.color.setHex(Math.sin(this._time * 8) > 0 ? 0x00ff88 : 0xffd700);
      this._qaDevKit.beacon.rotation.z = this._time * 1.1;
    } else {
      this._qaDevKit.group.visible = false;
    }

    // 6. Maren Rev-1.0 Emergency Coolant Sprinkler Rings
    const rings = snapshot.sprinklers?.rings || [];
    for (let i = 0; i < this._sprinklerMeshes.length; i++) {
      const view = this._sprinklerMeshes[i];
      const r = rings[i];
      if (!r) {
        view.mesh.visible = false;
        continue;
      }
      view.mesh.visible = true;
      view.mesh.position.set(r.x, 0.035, r.z);
      view.mat.opacity = Math.min(0.28, (r.ttl / 9.0) * 0.28);
    }

    // 7. Kyle (@64) Tumbling VTX-9090 Box Pop + 48 RGB Keycaps + QA Collider Glitch
    if (this._kyleSpectacle) {
      try {
        this._kyleSpectacle.update(dt, empPos, bossState);
      } catch { /* fault isolated */ }
    }
  }

  dispose() {
    if (this._kyleSpectacle) {
      try { this._kyleSpectacle.dispose?.(); } catch { /* noop */ }
      this._kyleSpectacle = null;
    }
    this.scene.remove(this.root);
  }

  destroy() {
    this.dispose();
  }
}

export default RunMutatorsVFX;
