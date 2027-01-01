import * as THREE from 'three';
import { BOSS_PHASE, EMP_ACTION_STATE } from '../../contracts/constants.js';
import { VFX_PALETTE, createHologramGhostMaterial, createTrailMaterial } from './vfx-shaders.js';

const _vPos = new THREE.Vector3();

/**
 * Creates a clean single-draw-call stylized human silhouette geometry (head + torso + stance)
 * for Employee Dodge I-Frame Hologram Afterimage Ghosts.
 */
function createSilhouetteGeometry() {
  // Simple merged faceted humanoid capsule/prism silhouette (low poly, ~110 tris, 1 draw call)
  const parts = [];
  const addPart = (geo, tx, ty, tz, sx = 1, sy = 1, sz = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.scale(sx, sy, sz);
    g.translate(tx, ty, tz);
    parts.push(g);
    geo.dispose();
  };

  addPart(new THREE.CylinderGeometry(0.18, 0.24, 0.72, 10), 0, 1.08, 0);        // torso
  addPart(new THREE.SphereGeometry(0.145, 10, 8), 0, 1.62, 0.04);              // head (leaning forward into roll)
  addPart(new THREE.CylinderGeometry(0.14, 0.16, 0.65, 8), 0, 0.42, -0.05);    // legs/stride
  addPart(new THREE.BoxGeometry(0.56, 0.16, 0.22), 0, 1.36, 0.02);             // shoulders

  let totalVerts = 0;
  for (const p of parts) totalVerts += p.attributes.position.count;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let offset = 0;
  for (const p of parts) {
    positions.set(p.attributes.position.array, offset * 3);
    normals.set(p.attributes.normal.array, offset * 3);
    offset += p.attributes.position.count;
    p.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return merged;
}

/**
 * Custom GLSL Razor Crescent Slash Arc ShaderMaterial.
 * Renders sweeping action-RPG melee slash waves in 3D space.
 */
function createSlashArcMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uSweepDir: { value: 1.0 },
      uColor: { value: new THREE.Color(VFX_PALETTE.EMERALD) },
      uEdgeColor: { value: new THREE.Color(VFX_PALETTE.WHITE_GOLD) },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform float uSweepDir;
      uniform vec3 uColor;
      uniform vec3 uEdgeColor;
      uniform float uOpacity;
      varying vec2 vUv;

      float h21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 41.2);
        return fract(p.x * p.y);
      }
      float n2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
          mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        // vUv.x = angular position along arc [0..1], vUv.y = radial [0=inner .. 1=outer blade edge]
        float u = uSweepDir > 0.0 ? vUv.x : (1.0 - vUv.x);
        float prog = clamp(uProgress, 0.0, 1.0);

        // Sweeping crescent head races across arc in first 45% of lifetime, tail dissolves behind it
        float head = clamp(prog * 2.15, 0.0, 1.15);
        float tail = clamp((prog - 0.14) * 1.45, 0.0, 1.05);

        float inArc = smoothstep(tail - 0.12, tail + 0.08, u) * (1.0 - smoothstep(head - 0.06, head + 0.02, u));
        if (inArc < 0.005) discard;

        // Taper radial thickness cleanly at crescent tips
        float tipTaper = sin(clamp((u - tail) / max(0.08, head - tail), 0.0, 1.0) * 3.14159);
        float bladeProfile = smoothstep(0.08, 0.45, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        float hotRazor = smoothstep(0.74, 0.94, vUv.y) * (0.65 + 0.35 * tipTaper);

        // High-energy silicon streak noise
        float streak = n2(vec2(u * 14.0 - uTime * 8.0, vUv.y * 6.0));
        float dissolve = smoothstep(prog * 0.65, prog * 0.65 + 0.35, streak + 0.35);

        vec3 col = mix(uColor, uEdgeColor, clamp(hotRazor * 1.25 + (1.0 - prog) * 0.25, 0.0, 1.0));
        col *= (1.8 + hotRazor * 2.1);

        float fade = 1.0 - smoothstep(0.62, 1.0, prog);
        float alpha = inArc * tipTaper * bladeProfile * dissolve * fade * uOpacity;
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Custom GLSL Horizontal Anamorphic Margit Hold-Delay Gleam Billboard Material.
 */
function createAnamorphicGleamMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uCharge: { value: 0 },
      uColor: { value: new THREE.Color(VFX_PALETTE.GOLD) },
      uAccent: { value: new THREE.Color(VFX_PALETTE.EMERALD) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uCharge;
      uniform vec3 uColor;
      uniform vec3 uAccent;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        // Signature cinema anamorphic horizontal streak + tight vertical cross + rotating iris
        float streakH = exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 1.7);
        float streakV = exp(-abs(p.x) * 18.0) * exp(-abs(p.y) * 4.5) * 0.65;
        float core = exp(-r * 6.0) * 1.4;
        float ringR = mix(0.88, 0.16, clamp(uCharge, 0.0, 1.0));
        float convergeRing = smoothstep(0.06, 0.0, abs(r - ringR)) * 0.85;

        float pulse = 0.95 + 0.05 * sin(uTime * 8.0);
        float shape = (streakH + streakV + core + convergeRing) * uCharge * pulse;
        if (shape < 0.008) discard;

        vec3 col = mix(uAccent, uColor, clamp(core + streakH * 0.5 + uCharge * 0.3, 0.0, 1.0)) * 1.8;
        gl_FragColor = vec4(col, clamp(shape, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Curved crescent-arc geometry spanning angle [-halfArc .. +halfArc] centered along +Z!
 * UV.x = [0..1] across sweep angle, UV.y = [0..1] from innerRadius -> outerRadius.
 */
function createSlashArcGeometry(innerR = 0.45, outerR = 1.0, arcAngle = Math.PI * 1.15, segs = 28) {
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const uvs = new Float32Array((segs + 1) * 2 * 2);
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const ang = -arcAngle * 0.5 + t * arcAngle;
    const sx = Math.sin(ang);
    const cz = Math.cos(ang);

    const v0 = i * 2;
    positions[v0 * 3] = sx * innerR;
    positions[v0 * 3 + 1] = 0;
    positions[v0 * 3 + 2] = cz * innerR;

    positions[(v0 + 1) * 3] = sx * outerR;
    positions[(v0 + 1) * 3 + 1] = 0;
    positions[(v0 + 1) * 3 + 2] = cz * outerR;

    uvs[v0 * 2] = t;
    uvs[v0 * 2 + 1] = 0;
    uvs[(v0 + 1) * 2] = t;
    uvs[(v0 + 1) * 2 + 1] = 1;

    if (i < segs) {
      const a = v0;
      const b = v0 + 1;
      const c = v0 + 2;
      const d = v0 + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Lightweight pooled motion ribbon (used for twin Chair Caster Drift trails in P1 & Seraph Wingtip Contrails in P2).
 */
class MotionRibbon {
  constructor(parent, maxPts = 18, color = VFX_PALETTE.EMERALD) {
    this.maxPts = maxPts;
    this.fadeTime = 0.34;
    this.pts = [];
    this.positions = new Float32Array(maxPts * 2 * 3);
    this.uvs = new Float32Array(maxPts * 2 * 2);
    const indices = [];
    for (let i = 0; i < maxPts - 1; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    this.geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage);
    this.uvAttr = new THREE.BufferAttribute(this.uvs, 2).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', this.posAttr);
    this.geo.setAttribute('uv', this.uvAttr);
    this.geo.setIndex(indices);
    this.geo.setDrawRange(0, 0);

    this.mat = createTrailMaterial({ color, edgeColor: VFX_PALETTE.WHITE_GOLD, opacity: 0.82, intensity: 2.0 });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 17;
    parent.add(this.mesh);
  }

  push(ax, ay, az, bx, by, bz) {
    this.pts.unshift({ ax, ay, az, bx, by, bz, age: 0 });
    if (this.pts.length > this.maxPts) this.pts.pop();
  }

  update(dt, time, color) {
    this.mat.uniforms.uTime.value = time;
    if (color !== undefined) this.mat.uniforms.uColor.value.set(color);
    for (let i = this.pts.length - 1; i >= 0; i--) {
      this.pts[i].age += dt;
      if (this.pts[i].age >= this.fadeTime) this.pts.splice(i, 1);
    }
    const n = this.pts.length;
    if (n < 2) {
      this.mesh.visible = false;
      this.geo.setDrawRange(0, 0);
      return;
    }
    this.mesh.visible = true;
    for (let i = 0; i < n; i++) {
      const p = this.pts[i];
      const pi = i * 6;
      this.positions[pi] = p.ax; this.positions[pi + 1] = p.ay; this.positions[pi + 2] = p.az;
      this.positions[pi + 3] = p.bx; this.positions[pi + 4] = p.by; this.positions[pi + 5] = p.bz;
      const u = Math.min(1, Math.max(i / (n - 1), p.age / this.fadeTime));
      const ui = i * 4;
      this.uvs[ui] = u; this.uvs[ui + 1] = 0;
      this.uvs[ui + 2] = u; this.uvs[ui + 3] = 1;
    }
    this.posAttr.needsUpdate = true;
    this.uvAttr.needsUpdate = true;
    this.geo.setDrawRange(0, (n - 1) * 6);
  }

  clear() {
    this.pts.length = 0;
    this.mesh.visible = false;
    this.geo.setDrawRange(0, 0);
  }

  dispose() {
    this.mesh.parent?.remove(this.mesh);
    this.geo.dispose();
    this.mat.dispose();
  }
}

/**
 * Boss & Employee Motion VFX Suite (0 draw calls when idle!).
 * Auto-hosted by VFXManager:
 *  - Volumetric 3D Boss Crescent Slash Arcs on every active melee/cleave/halberd swing
 *  - Employee Dodge I-Frame Hologram Afterimage Ghosts (crystal-clear dodge readability!)
 *  - Margit Hold-Delay Anamorphic Weapon Gleam (builds tension while holding delayed swings!)
 *  - Twin Chair Caster Drift Ribbons (P1) / Silicon Seraph Wingtip Contrails (P2)
 */
export class BossMotionVFX {
  constructor(parent) {
    this.parent = parent;
    this.time = 0;
    this._ribbonTimer = 0;
    this._ghostCooldown = 0;
    this._lastAttackKey = '';
    this._lastStage = '';
    this._wasHoldingDelay = false;

    this.group = new THREE.Group();
    this.group.name = 'vfx-boss-motion';
    parent.add(this.group);

    // 1. Pooled Volumetric Crescent Slash Arcs (0 draw calls when idle)
    this._slashGeo = createSlashArcGeometry(0.42, 1.0, Math.PI * 1.18, 28);
    this.slashes = [];
    for (let i = 0; i < 6; i++) {
      const mat = createSlashArcMaterial();
      const mesh = new THREE.Mesh(this._slashGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 21;
      this.group.add(mesh);
      this.slashes.push({ active: false, mesh, mat, age: 0, duration: 0.34 });
    }

    // 2. Pooled Employee Dodge I-Frame Hologram Ghosts (0 draw calls when idle)
    this._ghostGeo = createSilhouetteGeometry();
    this.ghosts = [];
    for (let i = 0; i < 8; i++) {
      const mat = createHologramGhostMaterial({ color: VFX_PALETTE.CYAN, rimColor: VFX_PALETTE.WHITE_GOLD, opacity: 0.65, glitch: 0.45 });
      const mesh = new THREE.Mesh(this._ghostGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 19;
      this.group.add(mesh);
      this.ghosts.push({ active: false, mesh, mat, age: 0, duration: 0.36 });
    }

    // 3. Margit Hold-Delay Anamorphic Weapon Gleam Billboard (0 draw calls when idle)
    this._gleamGeo = new THREE.PlaneGeometry(1, 1);
    this.gleamMat = createAnamorphicGleamMaterial();
    this.gleamMesh = new THREE.Mesh(this._gleamGeo, this.gleamMat);
    this.gleamMesh.visible = false;
    this.gleamMesh.frustumCulled = false;
    this.gleamMesh.renderOrder = 26;
    this.group.add(this.gleamMesh);

    // 4. Twin Chair Caster Drift / Phase 2 Seraph Wingtip Contrail Ribbons (0 draw calls when stationary)
    this.ribbonL = new MotionRibbon(this.group, 18, VFX_PALETTE.EMERALD);
    this.ribbonR = new MotionRibbon(this.group, 18, VFX_PALETTE.EMERALD);
  }

  /** Spawns a sweeping 3D HDR crescent slash arc aligned to boss yaw. */
  spawnSlashArc(opts = {}) {
    let slot = null;
    for (let i = 0; i < this.slashes.length; i++) {
      if (!this.slashes[i].active) {
        slot = this.slashes[i];
        break;
      }
    }
    if (!slot) slot = this.slashes[0];

    slot.active = true;
    slot.age = 0;
    slot.duration = Math.max(0.18, Number(opts.duration ?? 0.34));

    const r = Number(opts.radius ?? 4.6);
    slot.mesh.position.set(Number(opts.x ?? 0), Number(opts.y ?? 1.25), Number(opts.z ?? 0));
    slot.mesh.rotation.order = 'YXZ';
    slot.mesh.rotation.set(Number(opts.tiltX ?? 0.08), Number(opts.yaw ?? 0), Number(opts.tiltZ ?? 0.22));
    slot.mesh.scale.set(r, 1, r);

    slot.mat.uniforms.uProgress.value = 0;
    slot.mat.uniforms.uSweepDir.value = opts.reverse ? -1.0 : 1.0;
    slot.mat.uniforms.uColor.value.set(opts.color ?? VFX_PALETTE.EMERALD);
    slot.mat.uniforms.uEdgeColor.value.set(opts.edgeColor ?? VFX_PALETTE.WHITE_GOLD);
    slot.mat.uniforms.uOpacity.value = Number(opts.opacity ?? 0.96);
    slot.mesh.visible = true;
  }

  /** Spawns a translucent cyan-white holographic silhouette at an employee's dodge position. */
  spawnDodgeGhost(x, y, z, yaw = 0, color = VFX_PALETTE.CYAN) {
    let slot = null;
    for (let i = 0; i < this.ghosts.length; i++) {
      if (!this.ghosts[i].active) {
        slot = this.ghosts[i];
        break;
      }
    }
    if (!slot) slot = this.ghosts[0];

    slot.active = true;
    slot.age = 0;
    slot.duration = 0.36;
    slot.mesh.position.set(Number(x || 0), Number(y || 0), Number(z || 0));
    slot.mesh.rotation.set(0.18, Number(yaw || 0), 0);
    slot.mat.uniforms.uColor.value.set(color);
    slot.mat.uniforms.uOpacity.value = 0; // swells in update(): a roll leaves one every 85 ms, at full strength at once that's a strobe
    slot.mesh.visible = true;
  }

  update(dt, camera = null, simState = null, vfx = null) {
    const step = Math.min(Math.max(dt, 0), 0.05);
    this.time += step;

    // 1. Update Slash Arcs
    for (let i = 0; i < this.slashes.length; i++) {
      const s = this.slashes[i];
      if (!s.active) continue;
      s.age += step;
      const p = Math.min(1, s.age / s.duration);
      s.mat.uniforms.uTime.value = this.time;
      s.mat.uniforms.uProgress.value = p;
      if (p >= 1) {
        s.active = false;
        s.mesh.visible = false;
      }
    }

    // 2. Update Dodge Hologram Ghosts
    for (let i = 0; i < this.ghosts.length; i++) {
      const g = this.ghosts[i];
      if (!g.active) continue;
      g.age += step;
      const p = Math.min(1, g.age / g.duration);
      g.mat.uniforms.uTime.value = this.time;
      g.mat.uniforms.uOpacity.value = 0.72 * Math.min(1, g.age / 0.08) * Math.pow(1 - p, 1.5);
      if (p >= 1) {
        g.active = false;
        g.mesh.visible = false;
      }
    }

    const boss = simState?.boss ?? null;
    const emp = simState?.employee ?? null;

    // 3. Auto-trigger Slash Arcs on Boss ACTIVE transition + Margit Hold-Delay Anamorphic Gleam!
    if (boss) {
      const atk = boss.activeAttack;
      const isP2 = boss.phase === BOSS_PHASE.PHASE_2;
      const key = atk ? `${atk.attackId}:${atk.comboStep || 0}` : '';
      const stage = atk?.stage || '';

      if (atk && stage === 'ACTIVE' && (key !== this._lastAttackKey || this._lastStage !== 'ACTIVE')) {
        const idLow = String(atk.attackId || '').toLowerCase();
        const isMeleeish = idLow.includes('combo') || idLow.includes('cleave') || idLow.includes('judgment')
          || idLow.includes('frame_gen') || idLow.includes('blink') || idLow.includes('oven') || idLow.includes('drift');
        if (isMeleeish) {
          const rev = ((atk.comboStep || 0) % 2) === 1;
          const col = isP2 ? VFX_PALETTE.GOLD : VFX_PALETTE.EMERALD;
          this.spawnSlashArc({
            x: boss.x,
            y: (boss.y || 0) + (isP2 ? 1.65 : 1.18),
            z: boss.z,
            yaw: boss.yaw,
            radius: isP2 ? 6.4 : 4.6,
            tiltX: isP2 ? 0.12 : 0.05,
            tiltZ: rev ? -0.28 : 0.28,
            reverse: rev,
            color: col,
            duration: isP2 ? 0.42 : 0.32,
          });
          // Phase 2 twin cross-crescent echo!
          if (isP2) {
            this.spawnSlashArc({
              x: boss.x,
              y: (boss.y || 0) + 1.8,
              z: boss.z,
              yaw: boss.yaw,
              radius: 5.8,
              tiltX: -0.1,
              tiltZ: rev ? 0.32 : -0.32,
              reverse: !rev,
              color: VFX_PALETTE.EMERALD,
              duration: 0.48,
              opacity: 0.78,
            });
          }
        }
        // If player just released a held delay, fire crisp release glint!
        if (this._wasHoldingDelay && vfx) {
          vfx.spawnReleaseGlint({ x: boss.x, y: (boss.y || 0) + 1.6, z: boss.z }, VFX_PALETTE.GOLD);
        }
      }

      // Margit Hold-Delay Anamorphic Gleam
      const holdSec = atk && stage === 'WINDUP' ? Number(atk.delayHeldSec || 0) : 0;
      const isHolding = holdSec > 0.04;
      if (isHolding) {
        const charge = Math.min(1, holdSec / 0.55);
        const sinY = Math.sin(boss.yaw || 0);
        const cosY = Math.cos(boss.yaw || 0);
        _vPos.set(boss.x + sinY * 0.65, (boss.y || 0) + (isP2 ? 2.2 : 1.62), boss.z + cosY * 0.65);
        this.gleamMesh.position.copy(_vPos);
        if (camera) this.gleamMesh.quaternion.copy(camera.quaternion);
        const sc = 1.6 + charge * 2.8;
        this.gleamMesh.scale.set(sc * 1.65, sc, 1);
        this.gleamMat.uniforms.uTime.value = this.time;
        this._gleamCharge = 0.25 + charge * 0.85;
        this.gleamMat.uniforms.uColor.value.set(isP2 ? VFX_PALETTE.GOLD : VFX_PALETTE.WHITE_GOLD);
        this.gleamMat.uniforms.uAccent.value.set(VFX_PALETTE.EMERALD);
      }
      // It swells over a few pictures and fades after the blow is let go, seven meters of light don't vanish in one picture
      this._gleamShown = isHolding ? Math.min(1, (this._gleamShown || 0) + step * 9) : Math.max(0, (this._gleamShown || 0) - step * 4.5);
      this.gleamMat.uniforms.uCharge.value = (this._gleamCharge || 0) * this._gleamShown;
      this.gleamMesh.visible = this._gleamShown > 0.01;
      this._wasHoldingDelay = isHolding;
      this._lastAttackKey = key;
      this._lastStage = stage;

      // 4. Twin Chair Caster Drift Ribbons (P1) / Seraph Wingtip Contrails (P2)
      this._ribbonTimer += step;
      const speed = Math.hypot(boss.vx || 0, boss.vz || 0);
      const angSpd = Math.abs(boss.angularVel || 0);
      if (this._ribbonTimer >= 0.022) {
        this._ribbonTimer = 0;
        const sinY = Math.sin(boss.yaw || 0);
        const cosY = Math.cos(boss.yaw || 0);
        if (!isP2 && (speed > 2.9 || angSpd > 2.8)) {
          // Left & right executive chair caster tracks
          const lx = boss.x - cosY * 0.36;
          const lz = boss.z + sinY * 0.36;
          const rx = boss.x + cosY * 0.36;
          const rz = boss.z - sinY * 0.36;
          this.ribbonL.push(lx - cosY * 0.07, 0.04, lz + sinY * 0.07, lx + cosY * 0.07, 0.04, lz - sinY * 0.07);
          this.ribbonR.push(rx - cosY * 0.07, 0.04, rz + sinY * 0.07, rx + cosY * 0.07, 0.04, rz - sinY * 0.07);
        } else if (isP2 && (speed > 1.8 || angSpd > 1.8)) {
          // Silicon Seraph outer GPU wingtip plasma contrails!
          const wy = (boss.y || 0.6) + 1.85;
          const lx = boss.x - cosY * 2.35 - sinY * 0.35;
          const lz = boss.z + sinY * 2.35 - cosY * 0.35;
          const rx = boss.x + cosY * 2.35 - sinY * 0.35;
          const rz = boss.z - sinY * 2.35 - cosY * 0.35;
          this.ribbonL.push(lx, wy - 0.16, lz, lx, wy + 0.16, lz);
          this.ribbonR.push(rx, wy - 0.16, rz, rx, wy + 0.16, rz);
        }
      }
      const ribCol = isP2 ? VFX_PALETTE.GOLD : VFX_PALETTE.EMERALD;
      this.ribbonL.update(step, this.time, ribCol);
      this.ribbonR.update(step, this.time, ribCol);
    } else {
      this.gleamMesh.visible = false;
      this.ribbonL.update(step, this.time);
      this.ribbonR.update(step, this.time);
    }

    // 5. Auto-spawn Employee Dodge I-Frame Hologram Afterimages!
    this._ghostCooldown = Math.max(0, this._ghostCooldown - step);
    if (emp && (emp.actionState === EMP_ACTION_STATE.DODGE_ROLL || emp.isInvulnerable) && this._ghostCooldown <= 0) {
      this._ghostCooldown = 0.085;
      this.spawnDodgeGhost(emp.x, emp.y || 0, emp.z, emp.yaw || 0, VFX_PALETTE.CYAN);
    }
  }

  reset() {
    for (const s of this.slashes) {
      s.active = false;
      s.mesh.visible = false;
    }
    for (const g of this.ghosts) {
      g.active = false;
      g.mesh.visible = false;
    }
    this.gleamMesh.visible = false;
    this.ribbonL.clear();
    this.ribbonR.clear();
    this._lastAttackKey = '';
    this._lastStage = '';
    this._wasHoldingDelay = false;
  }

  dispose() {
    this.parent.remove(this.group);
    this._slashGeo.dispose();
    for (const s of this.slashes) s.mat.dispose();
    this._ghostGeo.dispose();
    for (const g of this.ghosts) g.mat.dispose();
    this._gleamGeo.dispose();
    this.gleamMat.dispose();
    this.ribbonL.dispose();
    this.ribbonR.dispose();
  }
}
