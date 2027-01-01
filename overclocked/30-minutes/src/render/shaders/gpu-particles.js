import * as THREE from 'three';

/**
 * Sprite shape indices for the additive GPU particle pool.
 */
export const PARTICLE_STYLE = Object.freeze({
  ORB: 0,
  SPARK: 1,
  HEX: 2,
  STAR: 3,
  RING: 4,
});

const _tmpColor = new THREE.Color();
const _tmpColorEnd = new THREE.Color();

/**
 * High-performance, zero-GC GPU-instanced particle system (3 draw calls total):
 *  1. Additive glowing sparks, velocity-stretched streaks, embers, hex data motes, star glints (up to 2048)
 *  2. Alpha-blended volumetric smoke, espresso steam, coolant mist, obsidian dust (up to 512)
 *  3. Tumbling 3D faceted shards (chrome, obsidian marble, emerald glass, golden silicon wafers) (up to 512)
 */
export class GPUParticleSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.maxGlow = options.maxGlow ?? 2048;
    this.maxSmoke = options.maxSmoke ?? 512;
    this.maxShards = options.maxShards ?? 512;
    this.time = 0;

    this.group = new THREE.Group();
    this.group.name = 'vfx-gpu-particles';
    this.group.frustumCulled = false;
    scene.add(this.group);

    this._initGlowPool(this.maxGlow);
    this._initSmokePool(this.maxSmoke);
    this._initShardPool(this.maxShards);
  }

  // --------------------------------------------------------------------------
  // LAYER 1: ADDITIVE GLOW / SPARK / STREAK / HEX / STAR POOL (1 DRAW CALL)
  // --------------------------------------------------------------------------
  _initGlowPool(cap) {
    const base = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.attributes.position = base.attributes.position;
    geo.attributes.uv = base.attributes.uv;
    base.dispose();

    const pos = new Float32Array(cap * 3);
    const vel = new Float32Array(cap * 3);
    const colA = new Float32Array(cap * 3);
    const colB = new Float32Array(cap * 3);
    // lifeInfo: x=age, y=maxLife, z=sizeStart, w=sizeEnd
    const lifeInfo = new Float32Array(cap * 4);
    // extra: x=style(0..4), y=stretch(0..1), z=intensity, w=rot/seed
    const extra = new Float32Array(cap * 4);

    // CPU physics arrays
    const phys = new Float32Array(cap * 4); // x=gravity, y=drag, z=bounce, w=turbulence

    // Hide all initially
    for (let i = 0; i < cap; i++) {
      lifeInfo[i * 4 + 1] = 0;
    }

    const posAttr = new THREE.InstancedBufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
    const velAttr = new THREE.InstancedBufferAttribute(vel, 3).setUsage(THREE.DynamicDrawUsage);
    const colAAttr = new THREE.InstancedBufferAttribute(colA, 3).setUsage(THREE.DynamicDrawUsage);
    const colBAttr = new THREE.InstancedBufferAttribute(colB, 3).setUsage(THREE.DynamicDrawUsage);
    const lifeAttr = new THREE.InstancedBufferAttribute(lifeInfo, 4).setUsage(THREE.DynamicDrawUsage);
    const extraAttr = new THREE.InstancedBufferAttribute(extra, 4).setUsage(THREE.DynamicDrawUsage);

    geo.setAttribute('aPos', posAttr);
    geo.setAttribute('aVel', velAttr);
    geo.setAttribute('aColA', colAAttr);
    geo.setAttribute('aColB', colBAttr);
    geo.setAttribute('aLife', lifeAttr);
    geo.setAttribute('aExtra', extraAttr);
    geo.instanceCount = 0;

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aPos;
        attribute vec3 aVel;
        attribute vec3 aColA;
        attribute vec3 aColB;
        attribute vec4 aLife;
        attribute vec4 aExtra;

        varying vec2 vUv;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vStyle;
        varying float vSeed;

        void main() {
          vUv = uv;
          float age = aLife.x;
          float maxLife = aLife.y;
          if (maxLife <= 0.0 || age >= maxLife) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            vAlpha = 0.0;
            vColor = vec3(0.0);
            vStyle = 0.0;
            vSeed = 0.0;
            return;
          }

          float t = clamp(age / maxLife, 0.0, 1.0);
          float size = mix(aLife.z, aLife.w, t);
          vStyle = aExtra.x;
          float stretchFactor = aExtra.y;
          float intensity = aExtra.z;
          vSeed = aExtra.w;

          // Smooth fade-in and crisp fade-out
          float fadeIn = smoothstep(0.0, 0.08, t);
          float fadeOut = 1.0 - smoothstep(0.52, 1.0, t);
          vAlpha = fadeIn * fadeOut;
          vColor = mix(aColA, aColB, pow(t, 0.75)) * intensity;

          // Camera-space billboard + velocity-aligned stretching for sparks/streaks!
          vec4 mvCenter = viewMatrix * vec4(aPos, 1.0);
          vec2 quad = position.xy;

          if (stretchFactor > 0.01) {
            vec3 velView = (viewMatrix * vec4(aVel, 0.0)).xyz;
            float vLen = length(velView.xy);
            vec2 dir = vLen > 0.001 ? (velView.xy / vLen) : vec2(0.0, 1.0);
            vec2 perp = vec2(-dir.y, dir.x);
            float streakLen = size * (1.0 + clamp(vLen * 0.28, 0.0, 5.5) * stretchFactor);
            float streakWidth = size * mix(1.0, 0.32, clamp(stretchFactor, 0.0, 1.0));
            mvCenter.xy += dir * (quad.y * streakLen) + perp * (quad.x * streakWidth);
          } else {
            float ang = vSeed * 6.28318 + age * (1.2 + fract(vSeed * 13.7) * 2.0);
            float c = cos(ang);
            float s = sin(ang);
            vec2 rQuad = vec2(quad.x * c - quad.y * s, quad.x * s + quad.y * c);
            mvCenter.xy += rQuad * size;
          }

          gl_Position = projectionMatrix * mvCenter;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vStyle;
        varying float vSeed;

        void main() {
          if (vAlpha <= 0.004) discard;
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;

          float mask = 0.0;
          if (vStyle < 0.5) {
            // 0: Soft hot-core orb
            mask = exp(-r * r * 4.5);
          } else if (vStyle < 1.5) {
            // 1: Razor spark streak
            float core = exp(-abs(p.x) * 4.5) * exp(-abs(p.y) * 2.2);
            mask = core * smoothstep(1.0, 0.4, r);
          } else if (vStyle < 2.5) {
            // 2: Verdant silicon hex-chip glyph
            vec2 ap = abs(p);
            float hexD = max(ap.x * 0.866025 + ap.y * 0.5, ap.y);
            float fill = (1.0 - smoothstep(0.68, 0.82, hexD)) * 0.45;
            float rim = smoothstep(0.58, 0.72, hexD) * (1.0 - smoothstep(0.76, 0.88, hexD)) * 1.4;
            mask = fill + rim;
          } else if (vStyle < 3.5) {
            // 3: Crisp 4-point star glint
            float sx = exp(-abs(p.y) * 10.0) * exp(-abs(p.x) * 2.5);
            float sy = exp(-abs(p.x) * 10.0) * exp(-abs(p.y) * 2.5);
            float c = exp(-r * 5.0);
            mask = clamp(sx + sy + c, 0.0, 1.5);
          } else {
            // 4: Expanding micro-ring spark
            mask = smoothstep(0.24, 0.0, abs(r - 0.65)) * 1.25;
          }

          float a = clamp(mask * vAlpha, 0.0, 1.0);
          if (a < 0.005) discard;
          gl_FragColor = vec4(vColor * mask, a);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 20;
    this.group.add(mesh);

    this.glow = {
      cap,
      count: 0,
      pos, vel, colA, colB, lifeInfo, extra, phys,
      posAttr, velAttr, colAAttr, colBAttr, lifeAttr, extraAttr,
      geo, mat, mesh,
    };
  }

  // --------------------------------------------------------------------------
  // LAYER 2: ALPHA-BLENDED SMOKE / MIST / STEAM POOL (1 DRAW CALL)
  // --------------------------------------------------------------------------
  _initSmokePool(cap) {
    const base = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.attributes.position = base.attributes.position;
    geo.attributes.uv = base.attributes.uv;
    base.dispose();

    const pos = new Float32Array(cap * 3);
    const vel = new Float32Array(cap * 3);
    const colA = new Float32Array(cap * 3);
    const lifeInfo = new Float32Array(cap * 4); // age, maxLife, sizeStart, sizeEnd
    const extra = new Float32Array(cap * 4); // opacity, rotSpeed, seed, drag

    const posAttr = new THREE.InstancedBufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
    const colAAttr = new THREE.InstancedBufferAttribute(colA, 3).setUsage(THREE.DynamicDrawUsage);
    const lifeAttr = new THREE.InstancedBufferAttribute(lifeInfo, 4).setUsage(THREE.DynamicDrawUsage);
    const extraAttr = new THREE.InstancedBufferAttribute(extra, 4).setUsage(THREE.DynamicDrawUsage);

    geo.setAttribute('aPos', posAttr);
    geo.setAttribute('aColA', colAAttr);
    geo.setAttribute('aLife', lifeAttr);
    geo.setAttribute('aExtra', extraAttr);
    geo.instanceCount = 0;

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aPos;
        attribute vec3 aColA;
        attribute vec4 aLife;
        attribute vec4 aExtra;

        varying vec2 vUv;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vSeed;

        void main() {
          vUv = uv;
          float age = aLife.x;
          float maxLife = aLife.y;
          if (maxLife <= 0.0 || age >= maxLife) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            vAlpha = 0.0;
            vColor = vec3(0.0);
            vSeed = 0.0;
            return;
          }
          float t = clamp(age / maxLife, 0.0, 1.0);
          float size = mix(aLife.z, aLife.w, pow(t, 0.65));
          vAlpha = smoothstep(0.0, 0.16, t) * (1.0 - smoothstep(0.45, 1.0, t)) * aExtra.x;
          vColor = aColA;
          vSeed = aExtra.z;

          float ang = vSeed * 6.28318 + age * aExtra.y;
          float c = cos(ang);
          float s = sin(ang);
          vec2 quad = vec2(position.x * c - position.y * s, position.x * s + position.y * c) * size;

          vec4 mvCenter = viewMatrix * vec4(aPos, 1.0);
          mvCenter.xy += quad;
          gl_Position = projectionMatrix * mvCenter;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vSeed;

        float h21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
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
          if (vAlpha <= 0.004) discard;
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;

          float puff = n2(vUv * 3.5 + vec2(vSeed * 19.3, vSeed * 7.1)) * 0.65
                     + n2(vUv * 7.0 - vec2(vSeed * 11.1, vSeed * 5.7)) * 0.35;
          float shape = smoothstep(1.0, 0.18, r + (puff - 0.5) * 0.45);
          float a = shape * vAlpha;
          if (a < 0.005) discard;

          // Subtle top-lit rim shading inside the puff
          vec3 col = vColor * (0.72 + 0.38 * (1.0 - p.y * 0.5) * puff);
          gl_FragColor = vec4(col, clamp(a, 0.0, 0.85));
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 16;
    this.group.add(mesh);

    this.smoke = {
      cap,
      count: 0,
      pos, vel, colA, lifeInfo, extra,
      posAttr, colAAttr, lifeAttr, extraAttr,
      geo, mat, mesh,
    };
  }

  // --------------------------------------------------------------------------
  // LAYER 3: 3D TUMBLING SHARDS (CHROME / GLASS / MARBLE / SILICON) (1 DRAW CALL)
  // --------------------------------------------------------------------------
  _initShardPool(cap) {
    // Low-poly asymmetric faceted crystal/shard prism (12 tris per shard)
    const base = new THREE.OctahedronGeometry(0.5, 0);
    base.scale(0.55, 1.35, 0.25);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.attributes.position = base.attributes.position;
    geo.attributes.normal = base.attributes.normal;
    base.dispose();

    const pos = new Float32Array(cap * 3);
    const rot = new Float32Array(cap * 3); // euler xyz
    const colA = new Float32Array(cap * 3);
    const lifeInfo = new Float32Array(cap * 4); // age, maxLife, scale, emissiveBoost

    // CPU physics
    const vel = new Float32Array(cap * 3);
    const angVel = new Float32Array(cap * 3);
    const phys = new Float32Array(cap * 2); // gravity, bounce

    const posAttr = new THREE.InstancedBufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
    const rotAttr = new THREE.InstancedBufferAttribute(rot, 3).setUsage(THREE.DynamicDrawUsage);
    const colAAttr = new THREE.InstancedBufferAttribute(colA, 3).setUsage(THREE.DynamicDrawUsage);
    const lifeAttr = new THREE.InstancedBufferAttribute(lifeInfo, 4).setUsage(THREE.DynamicDrawUsage);

    geo.setAttribute('aPos', posAttr);
    geo.setAttribute('aRot', rotAttr);
    geo.setAttribute('aColA', colAAttr);
    geo.setAttribute('aLife', lifeAttr);
    geo.instanceCount = 0;

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      vertexShader: /* glsl */ `
        attribute vec3 aPos;
        attribute vec3 aRot;
        attribute vec3 aColA;
        attribute vec4 aLife;

        varying vec3 vNormalWorld;
        varying vec3 vColor;
        varying float vEmissive;
        varying float vAlpha;

        mat3 eulerMat(vec3 r) {
          float cx = cos(r.x), sx = sin(r.x);
          float cy = cos(r.y), sy = sin(r.y);
          float cz = cos(r.z), sz = sin(r.z);
          mat3 mx = mat3(1.0, 0.0, 0.0, 0.0, cx, -sx, 0.0, sx, cx);
          mat3 my = mat3(cy, 0.0, sy, 0.0, 1.0, 0.0, -sy, 0.0, cy);
          mat3 mz = mat3(cz, -sz, 0.0, sz, cz, 0.0, 0.0, 0.0, 1.0);
          return my * mx * mz;
        }

        void main() {
          float age = aLife.x;
          float maxLife = aLife.y;
          if (maxLife <= 0.0 || age >= maxLife) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            vAlpha = 0.0;
            vColor = vec3(0.0);
            vEmissive = 0.0;
            vNormalWorld = vec3(0.0, 1.0, 0.0);
            return;
          }

          float t = clamp(age / maxLife, 0.0, 1.0);
          float shrink = 1.0 - smoothstep(0.7, 1.0, t);
          mat3 rm = eulerMat(aRot);
          vec3 worldPos = aPos + (rm * position) * (aLife.z * shrink);
          vNormalWorld = normalize(rm * normal);
          vColor = aColA;
          vEmissive = aLife.w;
          vAlpha = shrink;

          gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vNormalWorld;
        varying vec3 vColor;
        varying float vEmissive;
        varying float vAlpha;

        void main() {
          if (vAlpha <= 0.01) discard;
          vec3 n = normalize(vNormalWorld);
          float key = max(dot(n, normalize(vec3(0.4, 0.9, 0.35))), 0.0);
          float rim = max(dot(n, normalize(vec3(-0.6, 0.3, -0.7))), 0.0);
          vec3 lit = vColor * (0.28 + key * 0.95 + rim * 0.45) + vColor * vEmissive;
          gl_FragColor = vec4(lit, vAlpha);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 14;
    this.group.add(mesh);

    this.shards = {
      cap,
      count: 0,
      pos, rot, colA, lifeInfo, vel, angVel, phys,
      posAttr, rotAttr, colAAttr, lifeAttr,
      geo, mat, mesh,
    };
  }

  // --------------------------------------------------------------------------
  // ZERO-GC SPAWN METHODS
  // --------------------------------------------------------------------------

  spawnGlow(opts) {
    const p = this.glow;
    const idx = p.count < p.cap ? p.count++ : Math.floor(Math.random() * p.cap);
    const i3 = idx * 3;
    const i4 = idx * 4;

    p.pos[i3] = opts.x ?? 0;
    p.pos[i3 + 1] = opts.y ?? 0;
    p.pos[i3 + 2] = opts.z ?? 0;

    p.vel[i3] = opts.vx ?? 0;
    p.vel[i3 + 1] = opts.vy ?? 0;
    p.vel[i3 + 2] = opts.vz ?? 0;

    _tmpColor.set(opts.color ?? 0x1aff7a);
    _tmpColorEnd.set(opts.colorEnd ?? opts.color ?? 0x067a3e);
    p.colA[i3] = _tmpColor.r;
    p.colA[i3 + 1] = _tmpColor.g;
    p.colA[i3 + 2] = _tmpColor.b;
    p.colB[i3] = _tmpColorEnd.r;
    p.colB[i3 + 1] = _tmpColorEnd.g;
    p.colB[i3 + 2] = _tmpColorEnd.b;

    p.lifeInfo[i4] = 0;
    p.lifeInfo[i4 + 1] = opts.life ?? 0.6;
    p.lifeInfo[i4 + 2] = opts.size ?? 0.25;
    p.lifeInfo[i4 + 3] = opts.sizeEnd ?? 0.03;

    p.extra[i4] = opts.style ?? PARTICLE_STYLE.SPARK;
    p.extra[i4 + 1] = opts.stretch ?? 0.0;
    p.extra[i4 + 2] = opts.intensity ?? 2.2;
    p.extra[i4 + 3] = Math.random();

    p.phys[i4] = opts.gravity ?? -9.8;
    p.phys[i4 + 1] = opts.drag ?? 1.8;
    p.phys[i4 + 2] = opts.bounce ?? 0.45;
    p.phys[i4 + 3] = opts.turbulence ?? 0.0;
  }

  spawnSmoke(opts) {
    const p = this.smoke;
    const idx = p.count < p.cap ? p.count++ : Math.floor(Math.random() * p.cap);
    const i3 = idx * 3;
    const i4 = idx * 4;

    p.pos[i3] = opts.x ?? 0;
    p.pos[i3 + 1] = opts.y ?? 0;
    p.pos[i3 + 2] = opts.z ?? 0;

    p.vel[i3] = opts.vx ?? 0;
    p.vel[i3 + 1] = opts.vy ?? 0.8;
    p.vel[i3 + 2] = opts.vz ?? 0;

    _tmpColor.set(opts.color ?? 0x26353a);
    p.colA[i3] = _tmpColor.r;
    p.colA[i3 + 1] = _tmpColor.g;
    p.colA[i3 + 2] = _tmpColor.b;

    p.lifeInfo[i4] = 0;
    p.lifeInfo[i4 + 1] = opts.life ?? 1.1;
    p.lifeInfo[i4 + 2] = opts.size ?? 0.6;
    p.lifeInfo[i4 + 3] = opts.sizeEnd ?? 2.2;

    p.extra[i4] = opts.opacity ?? 0.42;
    p.extra[i4 + 1] = opts.rotSpeed ?? ((Math.random() - 0.5) * 1.4);
    p.extra[i4 + 2] = Math.random();
    p.extra[i4 + 3] = opts.drag ?? 2.2;
  }

  spawnShard(opts) {
    const p = this.shards;
    const idx = p.count < p.cap ? p.count++ : Math.floor(Math.random() * p.cap);
    const i2 = idx * 2;
    const i3 = idx * 3;
    const i4 = idx * 4;

    p.pos[i3] = opts.x ?? 0;
    p.pos[i3 + 1] = opts.y ?? 0.5;
    p.pos[i3 + 2] = opts.z ?? 0;

    p.rot[i3] = Math.random() * 6.28;
    p.rot[i3 + 1] = Math.random() * 6.28;
    p.rot[i3 + 2] = Math.random() * 6.28;

    p.vel[i3] = opts.vx ?? 0;
    p.vel[i3 + 1] = opts.vy ?? 4.0;
    p.vel[i3 + 2] = opts.vz ?? 0;

    const spin = opts.spin ?? 9.0;
    p.angVel[i3] = (Math.random() - 0.5) * spin;
    p.angVel[i3 + 1] = (Math.random() - 0.5) * spin;
    p.angVel[i3 + 2] = (Math.random() - 0.5) * spin;

    _tmpColor.set(opts.color ?? 0x8ea4a8);
    p.colA[i3] = _tmpColor.r;
    p.colA[i3 + 1] = _tmpColor.g;
    p.colA[i3 + 2] = _tmpColor.b;

    p.lifeInfo[i4] = 0;
    p.lifeInfo[i4 + 1] = opts.life ?? 1.4;
    p.lifeInfo[i4 + 2] = opts.scale ?? 0.22;
    p.lifeInfo[i4 + 3] = opts.emissive ?? 0.2;

    p.phys[i2] = opts.gravity ?? -18.0;
    p.phys[i2 + 1] = opts.bounce ?? 0.42;
  }

  // --------------------------------------------------------------------------
  // FRAME UPDATE (COMPACT SWAP-REMOVE FOR MINIMAL GPU INSTANCE COUNT)
  // --------------------------------------------------------------------------
  update(dt) {
    const step = Math.min(dt, 0.05);
    this.time += step;
    this._updateGlow(step);
    this._updateSmoke(step);
    this._updateShards(step);
  }

  _updateGlow(dt) {
    const p = this.glow;
    p.mat.uniforms.uTime.value = this.time;
    let i = 0;
    while (i < p.count) {
      const i4 = i * 4;
      const age = p.lifeInfo[i4] + dt;
      if (age >= p.lifeInfo[i4 + 1]) {
        // Swap with last active particle
        const last = p.count - 1;
        if (i !== last) {
          const l3 = last * 3;
          const l4 = last * 4;
          const i3 = i * 3;
          p.pos[i3] = p.pos[l3]; p.pos[i3 + 1] = p.pos[l3 + 1]; p.pos[i3 + 2] = p.pos[l3 + 2];
          p.vel[i3] = p.vel[l3]; p.vel[i3 + 1] = p.vel[l3 + 1]; p.vel[i3 + 2] = p.vel[l3 + 2];
          p.colA[i3] = p.colA[l3]; p.colA[i3 + 1] = p.colA[l3 + 1]; p.colA[i3 + 2] = p.colA[l3 + 2];
          p.colB[i3] = p.colB[l3]; p.colB[i3 + 1] = p.colB[l3 + 1]; p.colB[i3 + 2] = p.colB[l3 + 2];
          p.lifeInfo[i4] = p.lifeInfo[l4]; p.lifeInfo[i4 + 1] = p.lifeInfo[l4 + 1];
          p.lifeInfo[i4 + 2] = p.lifeInfo[l4 + 2]; p.lifeInfo[i4 + 3] = p.lifeInfo[l4 + 3];
          p.extra[i4] = p.extra[l4]; p.extra[i4 + 1] = p.extra[l4 + 1];
          p.extra[i4 + 2] = p.extra[l4 + 2]; p.extra[i4 + 3] = p.extra[l4 + 3];
          p.phys[i4] = p.phys[l4]; p.phys[i4 + 1] = p.phys[l4 + 1];
          p.phys[i4 + 2] = p.phys[l4 + 2]; p.phys[i4 + 3] = p.phys[l4 + 3];
        }
        p.count--;
        continue;
      }

      p.lifeInfo[i4] = age;
      const i3 = i * 3;
      const grav = p.phys[i4];
      const drag = Math.max(0, 1 - p.phys[i4 + 1] * dt);
      const bounce = p.phys[i4 + 2];
      const turb = p.phys[i4 + 3];

      let vx = p.vel[i3] * drag;
      let vy = (p.vel[i3 + 1] + grav * dt) * drag;
      let vz = p.vel[i3 + 2] * drag;

      if (turb > 0.001) {
        const seed = p.extra[i4 + 3] * 19.0 + this.time * 2.4;
        vx += Math.sin(seed + p.pos[i3 + 1] * 1.4) * turb * dt;
        vz += Math.cos(seed * 1.3 + p.pos[i3] * 1.4) * turb * dt;
      }

      let nx = p.pos[i3] + vx * dt;
      let ny = p.pos[i3 + 1] + vy * dt;
      let nz = p.pos[i3 + 2] + vz * dt;

      if (ny < 0.025 && vy < 0 && bounce > 0) {
        ny = 0.025;
        vy = -vy * bounce;
        vx *= 0.78;
        vz *= 0.78;
      }

      p.pos[i3] = nx; p.pos[i3 + 1] = ny; p.pos[i3 + 2] = nz;
      p.vel[i3] = vx; p.vel[i3 + 1] = vy; p.vel[i3 + 2] = vz;
      i++;
    }

    p.geo.instanceCount = p.count;
    if (p.count > 0) {
      p.posAttr.needsUpdate = true;
      p.velAttr.needsUpdate = true;
      p.colAAttr.needsUpdate = true;
      p.colBAttr.needsUpdate = true;
      p.lifeAttr.needsUpdate = true;
      p.extraAttr.needsUpdate = true;
    }
  }

  _updateSmoke(dt) {
    const p = this.smoke;
    let i = 0;
    while (i < p.count) {
      const i4 = i * 4;
      const age = p.lifeInfo[i4] + dt;
      if (age >= p.lifeInfo[i4 + 1]) {
        const last = p.count - 1;
        if (i !== last) {
          const l3 = last * 3;
          const l4 = last * 4;
          const i3 = i * 3;
          p.pos[i3] = p.pos[l3]; p.pos[i3 + 1] = p.pos[l3 + 1]; p.pos[i3 + 2] = p.pos[l3 + 2];
          p.vel[i3] = p.vel[l3]; p.vel[i3 + 1] = p.vel[l3 + 1]; p.vel[i3 + 2] = p.vel[l3 + 2];
          p.colA[i3] = p.colA[l3]; p.colA[i3 + 1] = p.colA[l3 + 1]; p.colA[i3 + 2] = p.colA[l3 + 2];
          p.lifeInfo[i4] = p.lifeInfo[l4]; p.lifeInfo[i4 + 1] = p.lifeInfo[l4 + 1];
          p.lifeInfo[i4 + 2] = p.lifeInfo[l4 + 2]; p.lifeInfo[i4 + 3] = p.lifeInfo[l4 + 3];
          p.extra[i4] = p.extra[l4]; p.extra[i4 + 1] = p.extra[l4 + 1];
          p.extra[i4 + 2] = p.extra[l4 + 2]; p.extra[i4 + 3] = p.extra[l4 + 3];
        }
        p.count--;
        continue;
      }

      p.lifeInfo[i4] = age;
      const i3 = i * 3;
      const drag = Math.max(0, 1 - p.extra[i4 + 3] * dt);
      p.vel[i3] *= drag;
      p.vel[i3 + 1] = p.vel[i3 + 1] * drag + 0.35 * dt; // gentle thermal buoyancy
      p.vel[i3 + 2] *= drag;

      p.pos[i3] += p.vel[i3] * dt;
      p.pos[i3 + 1] = Math.max(0.15, p.pos[i3 + 1] + p.vel[i3 + 1] * dt);
      p.pos[i3 + 2] += p.vel[i3 + 2] * dt;
      i++;
    }

    p.geo.instanceCount = p.count;
    if (p.count > 0) {
      p.posAttr.needsUpdate = true;
      p.colAAttr.needsUpdate = true;
      p.lifeAttr.needsUpdate = true;
      p.extraAttr.needsUpdate = true;
    }
  }

  _updateShards(dt) {
    const p = this.shards;
    let i = 0;
    while (i < p.count) {
      const i4 = i * 4;
      const age = p.lifeInfo[i4] + dt;
      if (age >= p.lifeInfo[i4 + 1]) {
        const last = p.count - 1;
        if (i !== last) {
          const l2 = last * 2;
          const l3 = last * 3;
          const l4 = last * 4;
          const i2 = i * 2;
          const i3 = i * 3;
          p.pos[i3] = p.pos[l3]; p.pos[i3 + 1] = p.pos[l3 + 1]; p.pos[i3 + 2] = p.pos[l3 + 2];
          p.rot[i3] = p.rot[l3]; p.rot[i3 + 1] = p.rot[l3 + 1]; p.rot[i3 + 2] = p.rot[l3 + 2];
          p.vel[i3] = p.vel[l3]; p.vel[i3 + 1] = p.vel[l3 + 1]; p.vel[i3 + 2] = p.vel[l3 + 2];
          p.angVel[i3] = p.angVel[l3]; p.angVel[i3 + 1] = p.angVel[l3 + 1]; p.angVel[i3 + 2] = p.angVel[l3 + 2];
          p.colA[i3] = p.colA[l3]; p.colA[i3 + 1] = p.colA[l3 + 1]; p.colA[i3 + 2] = p.colA[l3 + 2];
          p.lifeInfo[i4] = p.lifeInfo[l4]; p.lifeInfo[i4 + 1] = p.lifeInfo[l4 + 1];
          p.lifeInfo[i4 + 2] = p.lifeInfo[l4 + 2]; p.lifeInfo[i4 + 3] = p.lifeInfo[l4 + 3];
          p.phys[i2] = p.phys[l2]; p.phys[i2 + 1] = p.phys[l2 + 1];
        }
        p.count--;
        continue;
      }

      p.lifeInfo[i4] = age;
      const i2 = i * 2;
      const i3 = i * 3;
      const grav = p.phys[i2];
      const bounce = p.phys[i2 + 1];

      p.vel[i3 + 1] += grav * dt;
      let nx = p.pos[i3] + p.vel[i3] * dt;
      let ny = p.pos[i3 + 1] + p.vel[i3 + 1] * dt;
      let nz = p.pos[i3 + 2] + p.vel[i3 + 2] * dt;

      if (ny < 0.05) {
        ny = 0.05;
        if (Math.abs(p.vel[i3 + 1]) > 0.6) {
          p.vel[i3 + 1] = -p.vel[i3 + 1] * bounce;
          p.vel[i3] *= 0.72;
          p.vel[i3 + 2] *= 0.72;
          p.angVel[i3] *= 0.7;
          p.angVel[i3 + 1] *= 0.7;
          p.angVel[i3 + 2] *= 0.7;
        } else {
          p.vel[i3 + 1] = 0;
          p.vel[i3] *= 0.85;
          p.vel[i3 + 2] *= 0.85;
          p.angVel[i3] *= 0.8;
          p.angVel[i3 + 1] *= 0.8;
          p.angVel[i3 + 2] *= 0.8;
        }
      }

      p.pos[i3] = nx; p.pos[i3 + 1] = ny; p.pos[i3 + 2] = nz;
      p.rot[i3] += p.angVel[i3] * dt;
      p.rot[i3 + 1] += p.angVel[i3 + 1] * dt;
      p.rot[i3 + 2] += p.angVel[i3 + 2] * dt;
      i++;
    }

    p.geo.instanceCount = p.count;
    if (p.count > 0) {
      p.posAttr.needsUpdate = true;
      p.rotAttr.needsUpdate = true;
      p.colAAttr.needsUpdate = true;
      p.lifeAttr.needsUpdate = true;
    }
  }

  clear() {
    this.glow.count = 0;
    this.glow.geo.instanceCount = 0;
    this.smoke.count = 0;
    this.smoke.geo.instanceCount = 0;
    this.shards.count = 0;
    this.shards.geo.instanceCount = 0;
  }

  dispose() {
    this.scene.remove(this.group);
    this.glow.geo.dispose();
    this.glow.mat.dispose();
    this.smoke.geo.dispose();
    this.smoke.mat.dispose();
    this.shards.geo.dispose();
    this.shards.mat.dispose();
  }
}
