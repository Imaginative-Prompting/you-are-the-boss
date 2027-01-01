import * as THREE from 'three';
import { VFX_PALETTE } from './vfx-shaders.js';

/**
 * Diegetic 3D World-Space Employee Tactical Status Ring & Heal Beacon (2 draw calls total, 0 when hidden).
 * Owned by @16 (src/render/shaders/tactical-rings-vfx.js), auto-hosted by VFXManager.
 *
 * Solves instant 10-second combat readability in 3D space:
 *  - Shows Employee live stamina arc around their feet (cyan -> amber -> flashing crimson when EXHAUSTED!)
 *  - Flares a radiant golden countdown ring + vertical beacon column the instant they sip an Espresso Flask
 *    so the Boss can immediately snipe them from across the Penthouse for a HEAL_INTERCEPT!
 *  - Pulses a WorkLink cyan hexagonal adaptation ring whenever the watching call teaches them your pattern!
 */
export class TacticalRingsVFX {
  constructor(parent) {
    this.parent = parent;
    this.time = 0;
    this.adaptPulse = 0;

    this.group = new THREE.Group();
    this.group.name = 'vfx-tactical-rings';
    parent.add(this.group);

    // 1. Employee Ground Status Ring (1 draw call)
    this._ringGeo = new THREE.PlaneGeometry(2.8, 2.8);
    this._ringGeo.rotateX(-Math.PI / 2);

    this.ringMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      uniforms: {
        uTime: { value: 0 },
        uStamina: { value: 1.0 },
        uExhausted: { value: 0.0 },
        uHealing: { value: 0.0 },
        uHealProgress: { value: 0.0 },
        uAdaptPulse: { value: 0.0 },
        uInvuln: { value: 0.0 },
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
        uniform float uStamina;
        uniform float uExhausted;
        uniform float uHealing;
        uniform float uHealProgress;
        uniform float uAdaptPulse;
        uniform float uInvuln;
        varying vec2 vUv;

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.x, p.y); // [-PI..PI]
          float normA = (ang + 3.14159265) / 6.2831853; // [0..1]

          // Subtle inner lock-on bracket ring (4 crisp corners)
          float innerRing = smoothstep(0.032, 0.0, abs(r - 0.50));
          float cornerMask = step(0.55, abs(cos(ang * 2.0)));
          float lockBrackets = innerRing * cornerMask * 0.55;

          // Live Stamina radial gauge ring at r = 0.68
          float stamBand = smoothstep(0.048, 0.0, abs(r - 0.68));
          float stamTrack = stamBand * 0.16;
          float stamFill = stamBand * (1.0 - smoothstep(uStamina - 0.015, uStamina + 0.015, normA));

          vec3 stamCol = mix(vec3(1.0, 0.52, 0.12), vec3(0.08, 0.90, 1.0), smoothstep(0.2, 0.65, uStamina));
          vec3 col = vec3(0.10, 1.0, 0.48) * lockBrackets + stamCol * (stamTrack + stamFill * 0.95);
          float alpha = lockBrackets + stamTrack + stamFill * 0.85;

          // EXHAUSTED STATE: urgent pulsing crimson break ring + radial hazard wedges ("PUNISH NOW!")
          if (uExhausted > 0.01) {
            float flash = 0.55 + 0.45 * sin(uTime * 22.0);
            float exRing = smoothstep(0.06, 0.0, abs(r - 0.82)) * (0.65 + 0.35 * step(0.0, sin(ang * 12.0 - uTime * 8.0)));
            float exFill = (1.0 - smoothstep(0.45, 0.82, r)) * 0.22 * flash;
            col = mix(col, vec3(1.0, 0.14, 0.26) * 2.4, clamp(uExhausted * (exRing + exFill + 0.35), 0.0, 1.0));
            alpha = max(alpha, (exRing * 1.15 + exFill) * uExhausted * flash);
          }

          // ESPRESSO HEALING STATE: radiant molten-gold countdown ring ("SNIPE THEM!")
          if (uHealing > 0.01) {
            float healOuter = smoothstep(0.055, 0.0, abs(r - 0.90));
            float healProg = smoothstep(0.05, 0.0, abs(r - mix(0.90, 0.32, clamp(uHealProgress, 0.0, 1.0))));
            float healGlow = (healOuter * 0.95 + healProg * 1.35) * uHealing;
            col += vec3(1.0, 0.80, 0.24) * 2.6 * healGlow;
            alpha = max(alpha, healGlow);
          }

          // WORKLINK ADAPTATION PULSE: crisp cyan expanding outer ring
          if (uAdaptPulse > 0.01) {
            float adaptR = mix(0.42, 0.98, 1.0 - uAdaptPulse);
            float adaptRing = smoothstep(0.055, 0.0, abs(r - adaptR)) * uAdaptPulse;
            col += vec3(0.08, 0.92, 1.0) * 2.5 * adaptRing;
            alpha = max(alpha, adaptRing);
          }

          // DODGE I-FRAME RING: brief bright silver-cyan flash during roll invulnerability
          if (uInvuln > 0.01) {
            float iRing = smoothstep(0.045, 0.0, abs(r - 0.58)) * uInvuln;
            col += vec3(0.75, 0.96, 1.0) * 2.2 * iRing;
            alpha = max(alpha, iRing * 0.9);
          }

          if (alpha < 0.008) discard;
          gl_FragColor = vec4(col * 1.35, clamp(alpha, 0.0, 0.95));
        }
      `,
    });

    this.ringMesh = new THREE.Mesh(this._ringGeo, this.ringMat);
    this.ringMesh.position.y = 0.028;
    this.ringMesh.visible = false;
    this.ringMesh.frustumCulled = false;
    this.ringMesh.renderOrder = 5;
    this.group.add(this.ringMesh);

    // 2. Vertical Espresso Heal Beacon Column (0 draw calls unless employee is actively healing!)
    this._beaconGeo = new THREE.CylinderGeometry(0.55, 0.85, 5.2, 16, 1, true);
    this._beaconGeo.translate(0, 2.6, 0);

    this.beaconMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
        uColor: { value: new THREE.Color(VFX_PALETTE.GOLD) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIntensity;
        uniform vec3 uColor;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.5);
          float vertFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float spiral = 0.55 + 0.45 * sin(vUv.x * 18.849 - vUv.y * 12.0 + uTime * 9.0);
          float a = (fresnel * 0.85 + 0.2) * vertFade * spiral * uIntensity;
          if (a < 0.005) discard;
          gl_FragColor = vec4(uColor * 2.4, clamp(a, 0.0, 0.75));
        }
      `,
    });

    this.beaconMesh = new THREE.Mesh(this._beaconGeo, this.beaconMat);
    this.beaconMesh.visible = false;
    this.beaconMesh.frustumCulled = false;
    this.beaconMesh.renderOrder = 15;
    this.group.add(this.beaconMesh);
  }

  triggerAdaptPulse() {
    this.adaptPulse = 1.0;
  }

  update(dt, simState = null) {
    const step = Math.min(Math.max(dt, 0), 0.05);
    this.time += step;
    this.adaptPulse = Math.max(0, this.adaptPulse - step * 1.4);

    const emp = simState?.employee ?? null;
    if (!emp || emp.actionState === 'DEAD' || (emp.hp !== undefined && emp.hp <= 0)) {
      this.ringMesh.visible = false;
      this.beaconMesh.visible = false;
      return;
    }

    const px = Number(emp.x ?? 0);
    const pz = Number(emp.z ?? 0);
    const maxStam = Math.max(1, Number(emp.maxStamina ?? 100));
    const stamRatio = Math.max(0, Math.min(1, Number(emp.stamina ?? maxStam) / maxStam));
    const isExhausted = Boolean(emp.isExhausted || emp.actionState === 'EXHAUSTED');
    const isHealing = Boolean(emp.isHealing || emp.actionState === 'HEALING');
    const isInvuln = Boolean(emp.isInvulnerable || emp.actionState === 'DODGE_ROLL');

    this.ringMesh.visible = true;
    this.ringMesh.position.set(px, 0.028, pz);

    const u = this.ringMat.uniforms;
    u.uTime.value = this.time;
    u.uStamina.value = stamRatio;
    u.uExhausted.value = isExhausted ? 1.0 : 0.0;
    u.uHealing.value = isHealing ? 1.0 : 0.0;
    u.uHealProgress.value = Number(emp.healProgress ?? 0);
    u.uAdaptPulse.value = this.adaptPulse;
    u.uInvuln.value = isInvuln ? 1.0 : 0.0;

    if (isHealing) {
      this.beaconMesh.visible = true;
      this.beaconMesh.position.set(px, 0.04, pz);
      this.beaconMat.uniforms.uTime.value = this.time;
      this.beaconMat.uniforms.uIntensity.value = 0.72 + 0.28 * Math.sin(this.time * 12.0);
    } else {
      this.beaconMesh.visible = false;
    }
  }

  reset() {
    this.adaptPulse = 0;
    this.ringMesh.visible = false;
    this.beaconMesh.visible = false;
  }

  dispose() {
    this.parent.remove(this.group);
    this._ringGeo.dispose();
    this.ringMat.dispose();
    this._beaconGeo.dispose();
    this.beaconMat.dispose();
  }
}
