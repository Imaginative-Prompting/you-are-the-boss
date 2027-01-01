import * as THREE from 'three';
import { BOSS_PHASE, WORLD } from '../../contracts/constants.js';
import { VFX_PALETTE } from './vfx-shaders.js';

/**
 * Poster-Quality Procedural Atmosphere & Diegetic Boss Aura Pack (3 draw calls total!).
 * Owned by @16 (src/render/shaders/penthouse-atmosphere.js), auto-hosted by VFXManager.
 *
 * Includes:
 *  1. Volumetric Cathedral Skylight God-Rays (1 draw call, Fresnel edge-faded, P1 moonlight -> P2 Singularity aurora)
 *  2. Reactive Prism Penthouse Floor Circuit Ripple (1 draw call, pulses outward from every heavy slam / Overclock / P2)
 *  3. Diegetic Boss Ground Mandala & Overclock Ring (1 draw call, subtly tracks chair in P1 -> golden-emerald 300mm wafer mandala in P2!)
 */
export class PenthouseAtmosphere {
  constructor(parent, options = {}) {
    this.parent = parent;
    this.arenaRadius = options.arenaRadius ?? WORLD.ARENA_RADIUS;
    this.time = 0;
    this.phaseBlend = 0;
    this.emptyingRatio = 0;
    this.overclock = 0;
    this.throttled = 0;
    this.pulseAge = 99.0;
    this.pulseStrength = 0;

    this.group = new THREE.Group();
    this.group.name = 'vfx-penthouse-atmosphere';
    parent.add(this.group);

    this._initGodRays();
    this._initFloorRipple();
    this._initBossMandala();
  }

  // --------------------------------------------------------------------------
  // 1. VOLUMETRIC SKYLIGHT GOD-RAYS (1 DRAW CALL, INSTANCED FRUSTRUM CONES)
  // --------------------------------------------------------------------------
  _initGodRays() {
    const SHAFT_COUNT = 7;
    const baseGeo = new THREE.CylinderGeometry(1.05, 3.6, 14.4, 20, 1, true);
    baseGeo.translate(0, -7.2, 0); // hangs cleanly from skylight (y=14.4) down to floor (y=0.0)

    this.rayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPhaseBlend: { value: 0 },
        uOpacity: { value: 0.14 },
        uColorP1: { value: new THREE.Color(0x52ffb8) },
        uColorP2: { value: new THREE.Color(VFX_PALETTE.GOLD) },
        uAccentP2: { value: new THREE.Color(VFX_PALETTE.EMERALD) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying float vInstanceSeed;

        void main() {
          vUv = uv;
          #ifdef USE_INSTANCING
            vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
            mat3 instRot = mat3(instanceMatrix);
            vNormalView = normalize(normalMatrix * (instRot * normal));
            vInstanceSeed = fract(sin(float(gl_InstanceID) * 91.7) * 43758.5);
          #else
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vNormalView = normalize(normalMatrix * normal);
            vInstanceSeed = 0.5;
          #endif
          vec4 mvPos = viewMatrix * worldPos;
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhaseBlend;
        uniform float uOpacity;
        uniform vec3 uColorP1;
        uniform vec3 uColorP2;
        uniform vec3 uAccentP2;

        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying float vInstanceSeed;

        void main() {
          // Soft grazing-angle fade so volumetric cones NEVER show hard cylinder silhouettes!
          float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
          float softEdge = pow(ndotv, 1.85);

          // Fade cleanly near floor (vUv.y=0) and ceiling (vUv.y=1)
          float vertFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.65, vUv.y);

          // Subtle shimmering dust bands & Phase 2 aurora curtains drifting through shaft
          float shimmer = 0.72 + 0.28 * mix(sin(vUv.x * 18.849 + uTime * 0.5 + vInstanceSeed * 12.0), sin(vUv.x * 18.849 + uTime * 1.6 + vInstanceSeed * 12.0), uPhaseBlend);
          float dustBand = 0.8 + 0.2 * mix(sin(vUv.y * 14.0 - uTime * 0.7 + vInstanceSeed * 6.0), sin(vUv.y * 14.0 - uTime * 2.1 + vInstanceSeed * 6.0), uPhaseBlend);

          vec3 colP2 = mix(uAccentP2, uColorP2, 0.35 + 0.35 * sin(vUv.y * 5.0 - uTime * 1.2 + vInstanceSeed * 6.28));
          vec3 col = mix(uColorP1, colP2, uPhaseBlend);

          float intensity = mix(1.0, 1.75, uPhaseBlend);
          float alpha = softEdge * vertFade * shimmer * dustBand * uOpacity * mix(1.0, 1.45, uPhaseBlend);
          if (alpha < 0.002) discard;
          gl_FragColor = vec4(col * intensity, clamp(alpha, 0.0, 0.42));
        }
      `,
    });

    this.rayMesh = new THREE.InstancedMesh(baseGeo, this.rayMat, SHAFT_COUNT);
    this.rayMesh.frustumCulled = false;
    this.rayMesh.renderOrder = 12;

    const dummy = new THREE.Object3D();
    const layout = [
      { x: 0, y: 14.4, z: -2.0, rx: 0.12, rz: 0.05, sx: 1.25, sz: 1.25 },
      { x: -8.5, y: 14.3, z: -6.5, rx: 0.15, rz: -0.12, sx: 0.9, sz: 0.9 },
      { x: 9.0, y: 14.3, z: -5.5, rx: 0.14, rz: 0.14, sx: 0.92, sz: 0.92 },
      { x: -9.5, y: 14.3, z: 6.0, rx: -0.12, rz: -0.15, sx: 0.85, sz: 0.85 },
      { x: 8.5, y: 14.3, z: 7.0, rx: -0.14, rz: 0.12, sx: 0.88, sz: 0.88 },
      { x: 0.0, y: 14.4, z: -13.5, rx: 0.18, rz: 0.0, sx: 1.1, sz: 1.1 }, // hero rim over Exec Desk
      { x: 0.0, y: 14.4, z: 10.5, rx: -0.15, rz: 0.0, sx: 1.0, sz: 1.0 },  // stage spotlight
    ];
    for (let i = 0; i < SHAFT_COUNT; i++) {
      const s = layout[i];
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(s.rx, i * 0.8, s.rz);
      dummy.scale.set(s.sx, 1.0, s.sz);
      dummy.updateMatrix();
      this.rayMesh.setMatrixAt(i, dummy.matrix);
    }
    this.rayMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.rayMesh);
    this._rayGeo = baseGeo;
  }

  // --------------------------------------------------------------------------
  // 2. REACTIVE TRIANGULAR FLOOR CIRCUIT PULSE (1 DRAW CALL)
  // --------------------------------------------------------------------------
  _initFloorRipple() {
    const size = this.arenaRadius * 2.15;
    this._floorGeo = new THREE.PlaneGeometry(size, size);
    this._floorGeo.rotateX(-Math.PI / 2);

    this.floorMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      uniforms: {
        uTime: { value: 0 },
        uPhaseBlend: { value: 0 },
        uOverclock: { value: 0 },
        uBossPos: { value: new THREE.Vector2(0, -4.5) },
        uPulseOrigin: { value: new THREE.Vector2(0, 0) },
        uPulseAge: { value: 99.0 },
        uPulseStrength: { value: 0.0 },
        uPulseColor: { value: new THREE.Color(VFX_PALETTE.EMERALD) },
        uArenaRadius: { value: this.arenaRadius },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhaseBlend;
        uniform float uOverclock;
        uniform vec2 uBossPos;
        uniform vec2 uPulseOrigin;
        uniform float uPulseAge;
        uniform float uPulseStrength;
        uniform vec3 uPulseColor;
        uniform float uArenaRadius;

        varying vec3 vWorldPos;

        // Crisp equilateral triangular Prism Campus inlay lattice!
        // A line is never thinner than the picture point that has to show it, only fainter: no shimmer when the camera moves
        float triGrid(vec2 p) {
          vec2 q = p * 0.42;
          vec3 u = vec3(q.y, q.x * 0.8660254 + q.y * 0.5, q.x * 0.8660254 - q.y * 0.5);
          vec3 ux = dFdx(u);
          vec3 uy = dFdy(u);
          vec3 d = abs(fract(u) - 0.5);
          vec3 e = max(vec3(0.036), 0.012 + sqrt(ux * ux + uy * uy));
          vec3 l = (1.0 - smoothstep(vec3(0.012), e, d)) * (0.048 / (0.012 + e));
          return max(l.x, max(l.y, l.z));
        }

        void main() {
          vec2 xz = vWorldPos.xz;
          float grid = triGrid(xz); // before anything is discarded: it looks at the neighbouring picture points
          float arenaDist = length(xz);
          float arenaMask = 1.0 - smoothstep(uArenaRadius - 0.8, uArenaRadius + 0.2, arenaDist);
          if (arenaMask <= 0.005) discard;
          if (grid <= 0.004) discard;

          // Subtle outer arena perimeter ring glow (helps players read wall boundary!)
          float rimWarning = smoothstep(uArenaRadius - 2.6, uArenaRadius - 0.2, arenaDist) * 0.42;

          // Boss proximity energy bleed into the triangular floor circuits
          float dBoss = length(xz - uBossPos);
          float bossAura = exp(-dBoss * dBoss * 0.045) * (0.14 + uPhaseBlend * 0.34 + uOverclock * 0.28);

          // Expanding shock-ripple through the floor triangles on heavy slams/parries/Phase 2!
          float dPulse = length(xz - uPulseOrigin);
          float waveR = uPulseAge * 18.0;
          float waveBand = exp(-abs(dPulse - waveR) * 0.7) * exp(-uPulseAge * 2.1) * uPulseStrength;

          // Phase 2 slow breathing superheat vein across entire penthouse floor
          float p2Breathe = uPhaseBlend * (0.09 + 0.06 * sin(arenaDist * 0.7 - uTime * 2.6));

          vec3 baseCol = mix(vec3(0.08, 0.95, 0.50), vec3(0.95, 0.76, 0.24), uPhaseBlend * 0.35 + uOverclock * 0.3);
          vec3 col = mix(baseCol, uPulseColor * 2.2, clamp(waveBand * 1.4, 0.0, 1.0));
          float energy = (rimWarning + bossAura + waveBand * 1.85 + p2Breathe) * grid * arenaMask;

          if (energy < 0.006) discard;
          gl_FragColor = vec4(col * (1.2 + waveBand * 1.6), clamp(energy, 0.0, 0.85));
        }
      `,
    });

    this.floorMesh = new THREE.Mesh(this._floorGeo, this.floorMat);
    this.floorMesh.position.y = 0.012;
    this.floorMesh.frustumCulled = false;
    this.floorMesh.renderOrder = 2;
    this.group.add(this.floorMesh);
  }

  // --------------------------------------------------------------------------
  // 3. DIEGETIC BOSS GROUND MANDALA / OVERCLOCK RING (1 DRAW CALL)
  // --------------------------------------------------------------------------
  _initBossMandala() {
    this._mandalaGeo = new THREE.PlaneGeometry(5.6, 5.6);
    this._mandalaGeo.rotateX(-Math.PI / 2);
    this._mandalaGeo.rotateY(Math.PI); // align UV.y = 1 with +Z so forward aim chevron matches boss.yaw!

    this.mandalaMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      uniforms: {
        uTime: { value: 0 },
        uPhaseBlend: { value: 0 },
        uOverclock: { value: 0 },
        uThrottled: { value: 0 },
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
        uniform float uPhaseBlend;
        uniform float uOverclock;
        uniform float uThrottled;
        varying vec2 vUv;

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);

          // Crisp wafer-ring circles
          float outerR = smoothstep(0.032, 0.0, abs(r - 0.86));
          float midR = smoothstep(0.024, 0.0, abs(r - 0.62));
          float ticks = smoothstep(0.028, 0.0, abs(r - 0.74)) * step(0.35, sin(ang * 18.0 + uTime * 1.8));

          // Rotating sacred-geometry silicon die grid inside mandala (Phase 2 centerpiece!)
          float c = cos(uTime * 0.45);
          float s = sin(uTime * 0.45);
          vec2 rp = mat2(c, -s, s, c) * p;
          vec2 die = abs(fract(rp * 4.0) - 0.5);
          float dieGrid = (1.0 - smoothstep(0.025, 0.055, min(die.x, die.y))) * (1.0 - smoothstep(0.56, 0.61, r));

          // Inscribed spinning triangle
          float tri1 = smoothstep(0.03, 0.0, abs(r - (0.45 / max(0.35, cos(mod(ang + uTime * 0.7, 2.0944) - 1.0472)))));

          float visibility = max(uPhaseBlend * 0.82, max(uOverclock * 0.62, uThrottled * 0.85));
          // Subtle executive under-chair emerald ring + crisp forward aim chevron (along +Z / p.y > 0)
          float p1BaseRing = smoothstep(0.035, 0.0, abs(r - 0.46)) * 0.26;
          float aimChevron = smoothstep(0.055, 0.0, abs(p.y - (0.58 - abs(p.x) * 0.72)))
                           * step(abs(p.x), 0.18) * step(0.42, p.y) * 0.72;

          float shape = p1BaseRing + aimChevron + (outerR * 0.9 + midR * 0.65 + ticks * 0.7 + dieGrid * 0.35 * uPhaseBlend + tri1 * 0.55 * uPhaseBlend) * visibility;
          if (shape < 0.008) discard;

          vec3 colEmerald = vec3(0.10, 1.0, 0.48);
          vec3 colGold = vec3(1.0, 0.78, 0.25);
          vec3 colThrottle = vec3(1.0, 0.22, 0.16);

          vec3 col = mix(colEmerald, colGold, clamp(uPhaseBlend * 0.5 + uOverclock * 0.6, 0.0, 1.0));
          col = mix(col, colThrottle, uThrottled);

          float pulse = 0.88 + 0.12 * sin(uTime * 4.0);
          gl_FragColor = vec4(col * (1.55 + uPhaseBlend * 0.8) * pulse, clamp(shape, 0.0, 0.92));
        }
      `,
    });

    this.mandalaMesh = new THREE.Mesh(this._mandalaGeo, this.mandalaMat);
    this.mandalaMesh.position.y = 0.022;
    this.mandalaMesh.frustumCulled = false;
    this.mandalaMesh.renderOrder = 4;
    this.group.add(this.mandalaMesh);
  }

  /** Progressive office emptying mood (0 = full call, 1 = "You're the only one here.") */
  setOfficeEmptying(ratio) {
    this.emptyingRatio = Math.max(0, Math.min(1, Number(ratio) || 0));
  }

  /** Fires a dramatic triangular floor circuit ripple from any 3D impact point! */
  triggerFloorPulse(x, z, color = VFX_PALETTE.EMERALD, strength = 1.0) {
    if (this.pulseAge < 0.6 && this.pulseStrength > 0.3) return; // the last ring is still bright: it isn't cut off for a new one
    this.floorMat.uniforms.uPulseOrigin.value.set(Number(x || 0), Number(z || 0));
    this.floorMat.uniforms.uPulseColor.value.set(color);
    this.pulseAge = 0;
    this.pulseStrength = Math.min(1.6, Math.max(this.pulseStrength * 0.5, strength));
  }

  update(dt, simState = null, phase = BOSS_PHASE.PHASE_1) {
    const step = Math.min(Math.max(dt, 0), 0.05);
    this.time += step;

    const targetPhase = (simState?.boss?.phase === BOSS_PHASE.PHASE_2 || phase === BOSS_PHASE.PHASE_2) ? 1.0 : 0.0;
    this.phaseBlend += (targetPhase - this.phaseBlend) * Math.min(1, step * 2.2);

    const boss = simState?.boss;
    const heat = Number(boss?.overclock ?? boss?.heat ?? 0);
    const targetOc = heat >= 70 ? Math.min(1, (heat - 70) / 30) : 0;
    this.overclock += (targetOc - this.overclock) * Math.min(1, step * 5.0);

    const isThrottled = Boolean(boss?.throttledTimer > 0 || boss?.actionState === 'STAGGERED');
    this.throttled += ((isThrottled ? 1 : 0) - this.throttled) * Math.min(1, step * 6.0);

    this.pulseAge += step;
    if (this.pulseAge > 3.0) this.pulseStrength = 0;

    // Update God-Rays (cool & narrow toward solemn cathedral solitude as office empties)
    this.rayMat.uniforms.uTime.value = this.time;
    this.rayMat.uniforms.uPhaseBlend.value = this.phaseBlend;
    this.rayMat.uniforms.uOpacity.value = 0.14 * (1.0 - this.emptyingRatio * 0.42);

    // Update Floor Circuit Pulse
    this.floorMat.uniforms.uTime.value = this.time;
    this.floorMat.uniforms.uPhaseBlend.value = this.phaseBlend;
    this.floorMat.uniforms.uOverclock.value = this.overclock;
    this.floorMat.uniforms.uPulseAge.value = this.pulseAge;
    this.floorMat.uniforms.uPulseStrength.value = this.pulseStrength * Math.min(1, this.pulseAge / 0.08);
    if (boss) {
      this.floorMat.uniforms.uBossPos.value.set(boss.x || 0, boss.z || 0);
      this.mandalaMesh.position.set(boss.x || 0, 0.022, boss.z || 0);
      this.mandalaMesh.rotation.y = Number(boss.yaw || 0);
    }

    // Update Boss Ground Mandala
    this.mandalaMat.uniforms.uTime.value = this.time;
    this.mandalaMat.uniforms.uPhaseBlend.value = this.phaseBlend;
    this.mandalaMat.uniforms.uOverclock.value = this.overclock;
    this.mandalaMat.uniforms.uThrottled.value = this.throttled;
  }

  reset() {
    this.pulseAge = 99.0;
    this.pulseStrength = 0;
    this.overclock = 0;
    this.throttled = 0;
  }

  dispose() {
    this.parent.remove(this.group);
    this._rayGeo.dispose();
    this.rayMat.dispose();
    this._floorGeo.dispose();
    this.floorMat.dispose();
    this._mandalaGeo.dispose();
    this.mandalaMat.dispose();
  }
}
