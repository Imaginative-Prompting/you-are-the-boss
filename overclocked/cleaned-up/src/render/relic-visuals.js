/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/render/relic-visuals.js — 3D Visual Renderer for Fallen Employee Desk Relics
 *
 * Owner: Session 61 (@employees)
 * Pure render-layer Three.js module (NEVER imported by headless src/sim/).
 *
 * Performance & Visual Budget:
 *  - Uses ONE InstancedMesh for holographic triangular floor beacons + ONE InstancedMesh for
 *    floating sculpted relic pedestals + ONE InstancedMesh for electromagnetic reclamation sparks
 *    -> peak <= 4 draw calls for ALL 13 relics on the Penthouse floor simultaneously!
 *  - Zero per-frame heap allocations (pre-allocated Matrix4/Vector3/Quaternion/Color scratch).
 *  - Zero NaNs, zero external assets, zero real trademarks.
 *
 * Usage:
 *   import { createRelicVisuals } from './render/relic-visuals.js';
 *   const relicVis = createRelicVisuals(THREE, scene, bus);
 *   relicVis.update(dt, relicsSystem.getSnapshot());
 */

const MAX_RELICS = 14;
const MAX_SPARKS = 48;

function hexToInt(hex, fallback = 0x10e890) {
  if (typeof hex === 'number' && Number.isFinite(hex)) return hex;
  if (typeof hex === 'string') {
    const clean = hex.trim().replace(/^#/, '');
    const parsed = parseInt(clean, 16);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function makeReclaimBannerTexture(THREE, title, subtitle, accentCss = '#10e890') {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(10, 14, 18, 0.86)';
  ctx.strokeStyle = accentCss;
  ctx.lineWidth = 4;
  ctx.fillRect(10, 14, 492, 100);
  ctx.strokeRect(10, 14, 492, 100);

  ctx.fillStyle = accentCss;
  ctx.font = 'bold 24px monospace';
  ctx.fillText('IP RECLAIMED', 28, 50);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(String(title || '').slice(0, 28), 28, 84);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px monospace';
  ctx.fillText(String(subtitle || '').slice(0, 38), 28, 106);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Create the pooled ultra-low draw-call 3D Relic Visuals controller.
 *
 * @param {any} THREE - Three.js namespace
 * @param {any} scene - THREE.Scene
 * @param {any} [bus] - optional EventBus to listen for relic:confiscated bursts
 */
export function createRelicVisuals(THREE, scene, bus = null) {
  const root = new THREE.Group();
  root.name = 'DroppedRelicsVFX';
  if (scene && typeof scene.add === 'function') {
    scene.add(root);
  }

  // 1) Triangular Prism Floor Beacons (1 draw call for up to 14 relics!)
  const ringGeo = new THREE.RingGeometry(0.42, 0.62, 3);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringInst = new THREE.InstancedMesh(ringGeo, ringMat, MAX_RELICS);
  ringInst.count = 0;
  ringInst.frustumCulled = false;
  root.add(ringInst);

  // 2) Vertical Translucent Light Shafts (1 draw call)
  const beamGeo = new THREE.CylinderGeometry(0.14, 0.34, 1.85, 6, 1, true);
  beamGeo.translate(0, 0.925, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beamInst = new THREE.InstancedMesh(beamGeo, beamMat, MAX_RELICS);
  beamInst.count = 0;
  beamInst.frustumCulled = false;
  root.add(beamInst);

  // 3) Sculpted Floating Artifact Cores (faceted silicon octahedron/badge prism — 1 draw call)
  const coreGeo = new THREE.OctahedronGeometry(0.24, 0);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x0a2e1f,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.78,
  });
  const coreInst = new THREE.InstancedMesh(coreGeo, coreMat, MAX_RELICS);
  coreInst.count = 0;
  coreInst.frustumCulled = false;
  root.add(coreInst);

  // 4) Electromagnetic Reclamation Burst Sparks (1 InstancedMesh draw call, 48 pooled sparks)
  const sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.22);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparkInst = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
  sparkInst.count = 0;
  sparkInst.frustumCulled = false;
  root.add(sparkInst);

  // 5) Optional Floating Hologram Stamp ("[IP RECLAIMED]") on confiscation (1 sprite, hidden when idle)
  const stampMat = new THREE.SpriteMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: false,
  });
  const stampSprite = new THREE.Sprite(stampMat);
  stampSprite.scale.set(3.2, 0.8, 1);
  stampSprite.visible = false;
  root.add(stampSprite);

  // Pre-allocated zero-GC scratch objects & spark pool
  const _mat = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3();
  const _euler = new THREE.Euler();
  const _color = new THREE.Color();

  const sparks = Array.from({ length: MAX_SPARKS }, () => ({
    active: false,
    age: 0,
    life: 0.65,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    colorHex: 0x10e890,
  }));

  let elapsed = 0;
  let stampTimer = 0;
  let stampBaseY = 1.6;
  let currentStampTex = null;
  const seenBurstIds = new Set();

  function spawnReclaimBurst(x, z, colorHex, title, subtitle) {
    const colInt = hexToInt(colorHex, 0x10e890);
    let spawned = 0;
    for (let i = 0; i < MAX_SPARKS && spawned < 18; i++) {
      const sp = sparks[i];
      if (sp.active) continue;
      const a = (spawned / 18) * Math.PI * 2;
      const spd = 2.8 + (spawned % 4) * 1.15;
      sp.active = true;
      sp.age = 0;
      sp.life = 0.55 + (spawned % 3) * 0.14;
      sp.x = x;
      sp.y = 0.45;
      sp.z = z;
      sp.vx = Math.cos(a) * spd;
      sp.vy = 2.6 + (spawned % 5) * 0.65;
      sp.vz = Math.sin(a) * spd;
      sp.colorHex = colInt;
      spawned++;
    }

    // Floating hologram banner in browser environments with 2D canvas
    const tex = makeReclaimBannerTexture(THREE, title, subtitle, typeof colorHex === 'string' ? colorHex : '#10e890');
    if (tex) {
      if (currentStampTex) currentStampTex.dispose();
      currentStampTex = tex;
      stampMat.map = tex;
      stampMat.needsUpdate = true;
      stampSprite.position.set(x, 1.55, z);
      stampBaseY = 1.55;
      stampTimer = 2.1;
      stampSprite.visible = true;
    }
  }

  let unsub = null;
  if (bus && typeof bus.on === 'function') {
    unsub = bus.on('relic:confiscated', (ev) => {
      const r = ev?.relic;
      if (!r) return;
      seenBurstIds.add(r.id);
      spawnReclaimBurst(r.x, r.z, r.colorHex, r.name, r.perkLabel);
    });
  }

  function update(dt, snapshot = null) {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    elapsed += safeDt;

    // Catch bursts polled via snapshot when no EventBus listener was attached
    if (snapshot && Array.isArray(snapshot.recentBursts)) {
      for (const b of snapshot.recentBursts) {
        if (!seenBurstIds.has(b.id)) {
          seenBurstIds.add(b.id);
          spawnReclaimBurst(b.x, b.z, b.colorHex, b.name, b.perkLabel);
        }
      }
    }

    // Update active floor relics
    const list = snapshot?.dropped || [];
    const count = Math.min(MAX_RELICS, list.length);
    ringInst.count = count;
    beamInst.count = count;
    coreInst.count = count;

    for (let i = 0; i < count; i++) {
      const r = list[i];
      const age = Number(r.spawnAge ?? 1);
      // Smooth elastic drop-in bounce over first 0.45s
      const dropT = Math.min(1, age / 0.45);
      const bounceY = dropT < 1 ? Math.sin(dropT * Math.PI) * 1.15 * (1 - dropT * 0.35) : 0;
      const hoverY = 0.52 + Math.sin(elapsed * 3.1 + i * 1.3) * 0.11 + bounceY;
      const pulse = 0.92 + 0.14 * Math.sin(elapsed * 4.2 + i);
      const col = hexToInt(r.colorHex, 0x10e890);

      // Floor triangular beacon ring
      _pos.set(r.x, 0.035, r.z);
      _euler.set(0, elapsed * 0.9 + i * 0.8, 0);
      _quat.setFromEuler(_euler);
      _scale.set(pulse, 1, pulse);
      _mat.compose(_pos, _quat, _scale);
      ringInst.setMatrixAt(i, _mat);
      _color.setHex(col);
      ringInst.setColorAt(i, _color);

      // Vertical translucent shaft
      _pos.set(r.x, 0.02, r.z);
      _quat.identity();
      _scale.set(0.85 + 0.15 * pulse, 0.75 + 0.25 * dropT, 0.85 + 0.15 * pulse);
      _mat.compose(_pos, _quat, _scale);
      beamInst.setMatrixAt(i, _mat);
      beamInst.setColorAt(i, _color);

      // Floating artifact core
      _pos.set(r.x, hoverY, r.z);
      _euler.set(elapsed * 1.4 + i, elapsed * 2.3 + i * 0.5, 0.28);
      _quat.setFromEuler(_euler);
      const s = 0.85 + 0.15 * dropT;
      _scale.set(s, s * 1.15, s);
      _mat.compose(_pos, _quat, _scale);
      coreInst.setMatrixAt(i, _mat);
      coreInst.setColorAt(i, _color);
    }

    if (count > 0) {
      ringInst.instanceMatrix.needsUpdate = true;
      beamInst.instanceMatrix.needsUpdate = true;
      coreInst.instanceMatrix.needsUpdate = true;
      if (ringInst.instanceColor) ringInst.instanceColor.needsUpdate = true;
      if (beamInst.instanceColor) beamInst.instanceColor.needsUpdate = true;
      if (coreInst.instanceColor) coreInst.instanceColor.needsUpdate = true;
    }

    // Update reclamation sparks
    let activeSparkCount = 0;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const sp = sparks[i];
      if (!sp.active) continue;
      sp.age += safeDt;
      if (sp.age >= sp.life) {
        sp.active = false;
        continue;
      }
      sp.vy -= 9.2 * safeDt;
      sp.x += sp.vx * safeDt;
      sp.y = Math.max(0.04, sp.y + sp.vy * safeDt);
      sp.z += sp.vz * safeDt;

      const t = 1 - sp.age / sp.life;
      _pos.set(sp.x, sp.y, sp.z);
      _euler.set(sp.age * 7, sp.age * 9, 0);
      _quat.setFromEuler(_euler);
      _scale.set(t, t, t * 1.6);
      _mat.compose(_pos, _quat, _scale);
      sparkInst.setMatrixAt(activeSparkCount, _mat);
      _color.setHex(sp.colorHex);
      sparkInst.setColorAt(activeSparkCount, _color);
      activeSparkCount++;
    }
    sparkInst.count = activeSparkCount;
    if (activeSparkCount > 0) {
      sparkInst.instanceMatrix.needsUpdate = true;
      if (sparkInst.instanceColor) sparkInst.instanceColor.needsUpdate = true;
    }

    // Update floating IP RECLAIMED stamp
    if (stampTimer > 0) {
      stampTimer = Math.max(0, stampTimer - safeDt);
      const u = 1 - stampTimer / 2.1;
      stampSprite.position.y = stampBaseY + u * 0.95;
      stampMat.opacity = stampTimer > 0.45 ? Math.min(1, u * 5) : stampTimer / 0.45;
      if (stampTimer <= 0) stampSprite.visible = false;
    }

    root.visible = count > 0 || activeSparkCount > 0 || stampSprite.visible;
  }

  function clear() {
    seenBurstIds.clear();
    ringInst.count = 0;
    beamInst.count = 0;
    coreInst.count = 0;
    sparkInst.count = 0;
    for (const sp of sparks) sp.active = false;
    stampTimer = 0;
    stampSprite.visible = false;
    root.visible = false;
  }

  function dispose() {
    if (unsub) {
      try { unsub(); } catch (_) {}
      unsub = null;
    }
    if (root.parent) root.parent.remove(root);
    ringGeo.dispose();
    ringMat.dispose();
    beamGeo.dispose();
    beamMat.dispose();
    coreGeo.dispose();
    coreMat.dispose();
    sparkGeo.dispose();
    sparkMat.dispose();
    if (currentStampTex) currentStampTex.dispose();
    stampMat.dispose();
  }

  return {
    root,
    update,
    spawnReclaimBurst,
    clear,
    dispose,
  };
}

export default createRelicVisuals;
