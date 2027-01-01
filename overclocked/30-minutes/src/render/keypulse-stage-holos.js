/**
 * src/render/keypulse-stage-holos.js
 * Attack-Reactive 3D KeyPulse Holographic Stage Projections for The Prism Penthouse.
 *
 * Owner: Session 81 (@meeting / In-world Graphics)
 * Powered by: src/ui/inworld-graphics.js
 *
 * Features (strict <= 6 draw calls, < 750 triangles, zero per-frame allocations):
 *  1. 360° Overhead $VRDT Holo-Ticker Sky-Ring (y=9.8m, r=17.1m) — live-reactive
 *     to KOs, boss hits, Phase 2 Overclock tilt/gold overdrive, victory crawl & defeat halt.
 *  2. Diegetic Floor-Projected Prism Compass & 5m/10m/15m Soulslike Spacing Sigil
 *     (y=0.016m, subtle P1 architectural sheen -> rotating P2 wafer-gold overclock mandala).
 *  3. Dual Attack-Reactive KeyPulse Holographic Keynote Billboards (NE & NW upper gallery)
 *     that INSTANTLY flash the matching satirical keynote slide when Jett executes each move
 *     ("ROAD TO $10T", "MORE YOU BUY", "4X PHANTOM FRAMES", "60 DIRECT REPORTS", "OVEN-FRESH", etc.).
 *  4. Rising Holographic Thermal Severance Receipt Printer — materializes mid-air at the KO
 *     location whenever an employee is defeated, drifting upward with an emerald scanline shimmer.
 *  5. Floating Executive Desk Holographic Nameplate Crest — swaps dynamically from
 *     "JETT MERCER // FOUNDER & CEO" to "<WINNER> // INTERIM CEO" during Defeat Chair-Takeover!
 *
 * Pure Native ESM (.js). Zero external assets, zero forbidden trademarks.
 */

import * as DEFAULT_THREE from 'three';
import * as defaultInworldGraphics from '../ui/inworld-graphics.js';
import { EVENTS } from '../contracts/events.js';

/** Maps boss attack IDs (both hyphen & underscore styles) to matching keynote visual slides */
function resolveSlideForAttack(attackId) {
  const id = String(attackId || '').toLowerCase();
  if (!id) return null;
  if (id.includes('hockey') || id.includes('skybeam') || id.includes('stock')) {
    return { kind: 'chart', id: 'valuation', side: 0 };
  }
  if (id.includes('buy') || id.includes('barrage') || id.includes('crate')) {
    return { kind: 'chart', id: 'buyMore', side: 1 };
  }
  if (id.includes('frame') || id.includes('prism') || id.includes('laser')) {
    return { kind: 'chart', id: 'frames4x', side: 0 };
  }
  if (id.includes('flat') || id.includes('pink') || id.includes('grab') || id.includes('reorg')) {
    return { kind: 'chart', id: 'flatOrg', side: 1 };
  }
  if (id.includes('oven') || id.includes('coolant') || id.includes('thermal')) {
    return { kind: 'poster', id: 'ovenFresh', side: 0 };
  }
  if (id.includes('wafer') || id.includes('halo') || id.includes('rack') || id.includes('monolith') || id.includes('fan')) {
    return { kind: 'chart', id: 'waferYield', side: 1 };
  }
  if (id.includes('quake') || id.includes('supernova') || id.includes('drift') || id.includes('cleave')) {
    return { kind: 'chart', id: 'napkin', side: 0 };
  }
  return { kind: 'chart', id: 'frames4x', side: 0 };
}

/**
 * Create the 3D KeyPulse Holographic Stage Projection Controller.
 * @param {object} [opts]
 * @param {any} [opts.THREE]
 * @param {any} [opts.scene]
 * @param {any} [opts.bus]
 * @param {any} [opts.inworldGraphics]
 * @param {number} [opts.runNumber]
 */
export function createKeyPulseStageHolos(opts = {}) {
  const THREE = opts.THREE || DEFAULT_THREE;
  const ig = opts.inworldGraphics || defaultInworldGraphics;

  const group = new THREE.Group();
  group.name = 'KeyPulseStageHolos';

  const ownedGeos = [];
  const ownedMats = [];
  const ownedDisplays = [];
  const unsubs = [];

  const trackGeo = (g) => { ownedGeos.push(g); return g; };
  const trackMat = (m) => { ownedMats.push(m); return m; };

  let elapsed = 0;
  let phase = 1;
  let runNumber = opts.runNumber || 1;
  let mode = 'combat'; // 'combat' | 'phase2' | 'victory' | 'defeat'
  let ringSpeedBoost = 0;
  let hitFlashTimer = 0;
  let receiptTimer = 0;
  let receiptBaseY = 1.1;
  let receiptTex = null;

  // -------------------------------------------------------------------------
  // DC 1: 360° Overhead $VRDT Holographic Sky-Ticker Ring (y = 9.8m, r = 17.1m)
  // -------------------------------------------------------------------------
  let ribbonCtrl = null;
  if (ig && typeof ig.createTickerRibbonDisplay === 'function') {
    try {
      ribbonCtrl = ig.createTickerRibbonDisplay({ width: 1024, height: 256, fps: 10 });
      if (ribbonCtrl?.texture) {
        ribbonCtrl.texture.wrapS = THREE.RepeatWrapping;
        ribbonCtrl.texture.wrapT = THREE.ClampToEdgeWrapping;
        ribbonCtrl.texture.repeat.set(3, 1);
        ownedDisplays.push(ribbonCtrl);
      }
    } catch (_) {
      ribbonCtrl = null;
    }
  }

  const ringGeo = trackGeo(new THREE.CylinderGeometry(17.1, 17.1, 1.32, 48, 1, true));
  const ringMat = trackMat(new THREE.MeshBasicMaterial({
    map: ribbonCtrl ? ribbonCtrl.texture : null,
    color: 0xb8ffaa,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }));
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.name = 'KeyPulseHoloTickerRing';
  ringMesh.position.set(0, 9.85, 0);
  ringMesh.renderOrder = 2;
  group.add(ringMesh);

  // -------------------------------------------------------------------------
  // DC 2: Floor-Projected Prism Compass & 5m/10m/15m Soulslike Spacing Sigil
  // -------------------------------------------------------------------------
  const floorTexP1 = ig?.getFloorPrismSigilTexture ? ig.getFloorPrismSigilTexture(1) : null;
  const floorTexP2 = ig?.getFloorPrismSigilTexture ? ig.getFloorPrismSigilTexture(2) : null;

  const floorGeo = trackGeo(new THREE.PlaneGeometry(35.2, 35.2));
  floorGeo.rotateX(-Math.PI * 0.5);
  const floorMat = trackMat(new THREE.MeshBasicMaterial({
    map: floorTexP1,
    color: 0xffffff,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.name = 'KeyPulseFloorPrismSigil';
  floorMesh.position.set(0, 0.016, 0);
  floorMesh.renderOrder = 1;
  group.add(floorMesh);

  // -------------------------------------------------------------------------
  // DC 3 & 4: Dual Attack-Reactive KeyPulse Holographic Keynote Billboards
  // -------------------------------------------------------------------------
  const billboardSpecs = [
    { name: 'KeyPulseHoloSlideNE', pos: [12.6, 6.25, -11.4], defaultChart: 'frames4x' },
    { name: 'KeyPulseHoloSlideNW', pos: [-12.6, 6.25, -11.4], defaultChart: 'buyMore' },
  ];

  const billboards = billboardSpecs.map((spec) => {
    const initTex = ig?.getKeynoteChartTexture ? ig.getKeynoteChartTexture(spec.defaultChart) : null;
    const geo = trackGeo(new THREE.PlaneGeometry(5.6, 4.2));
    const mat = trackMat(new THREE.MeshBasicMaterial({
      map: initTex,
      color: 0xd8ffe0,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = spec.name;
    mesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    mesh.lookAt(0, 2.4, 0);
    mesh.renderOrder = 2;
    group.add(mesh);
    return {
      mesh,
      mat,
      baseY: spec.pos[1],
      flare: 0,
      slideKey: spec.defaultChart,
    };
  });

  // -------------------------------------------------------------------------
  // DC 5: Floating Executive Desk Holographic Nameplate Crest (swaps on Defeat!)
  // -------------------------------------------------------------------------
  const nameplateTexDefault = ig?.getConferenceNameplateTexture
    ? ig.getConferenceNameplateTexture('JETT MERCER', 'FOUNDER & CEO')
    : null;
  const crestGeo = trackGeo(new THREE.PlaneGeometry(3.2, 0.8));
  const crestMat = trackMat(new THREE.MeshBasicMaterial({
    map: nameplateTexDefault,
    color: 0xffffff,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }));
  const crestMesh = new THREE.Mesh(crestGeo, crestMat);
  crestMesh.name = 'KeyPulseExecutiveCrest';
  crestMesh.position.set(0, 3.65, -17.3);
  crestMesh.renderOrder = 2;
  group.add(crestMesh);

  // -------------------------------------------------------------------------
  // DC 6 (visible only while printing): Rising Holographic Severance Receipt
  // -------------------------------------------------------------------------
  const receiptGeo = trackGeo(new THREE.PlaneGeometry(1.15, 1.72));
  const receiptMat = trackMat(new THREE.MeshBasicMaterial({
    map: null,
    color: 0xeafff2,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  }));
  const receiptMesh = new THREE.Mesh(receiptGeo, receiptMat);
  receiptMesh.name = 'KeyPulseSeveranceReceiptHolo';
  receiptMesh.visible = false;
  receiptMesh.renderOrder = 3;
  group.add(receiptMesh);

  // -------------------------------------------------------------------------
  // PUBLIC REACTIVE CONTROLS
  // -------------------------------------------------------------------------
  function setSlide(sideIdx, kind, id) {
    const slot = billboards[sideIdx % billboards.length];
    if (!slot || !ig) return;
    let tex = null;
    try {
      if (kind === 'poster' && typeof ig.getCorporatePosterTexture === 'function') {
        tex = ig.getCorporatePosterTexture(id, runNumber, { aspect: '4:3' });
      } else if (typeof ig.getKeynoteChartTexture === 'function') {
        tex = ig.getKeynoteChartTexture(id);
      }
    } catch (_) {
      tex = null;
    }
    if (tex) {
      slot.mat.map = tex;
      slot.mat.needsUpdate = true;
      slot.flare = 1.0;
      slot.slideKey = `${kind}:${id}`;
    }
  }

  function triggerAttackSlide(attackId) {
    const match = resolveSlideForAttack(attackId);
    if (!match) return;
    setSlide(match.side, match.kind, match.id);
    ringSpeedBoost = Math.max(ringSpeedBoost, 0.14);
  }

  function setPhase(nextPhase) {
    const p = nextPhase === 2 ? 2 : 1;
    if (p === phase) return;
    phase = p;
    mode = p === 2 ? 'phase2' : 'combat';
    if (p === 2) {
      if (floorTexP2) {
        floorMat.map = floorTexP2;
        floorMat.needsUpdate = true;
      }
      ringMat.color.setHex(0xffe082);
      ringSpeedBoost = 0.35;
      ribbonCtrl?.triggerEvent?.('phase2');
      setSlide(0, 'chart', 'valuation');
      setSlide(1, 'chart', 'waferYield');
    } else {
      if (floorTexP1) {
        floorMat.map = floorTexP1;
        floorMat.needsUpdate = true;
      }
      ringMat.color.setHex(0xb8ffaa);
      ribbonCtrl?.setMode?.('combat');
    }
  }

  function setChairOwner(empId, name, title) {
    if (!ig?.getConferenceNameplateTexture) return;
    const isJett = !empId || empId === 'jett';
    const prof = isJett ? { name: 'JETT MERCER', role: 'FOUNDER & CEO' } : ig.getEmployeeProfile(empId);
    const tex = ig.getConferenceNameplateTexture(
      name || prof.name,
      title || (isJett ? 'FOUNDER & CEO' : 'INTERIM CEO'),
      { accent: isJett ? '#E6B84C' : '#FF2A4B' },
    );
    if (tex) {
      crestMat.map = tex;
      crestMat.needsUpdate = true;
    }
  }

  function spawnSeveranceReceipt(receiptData = {}, worldPos = null) {
    if (!ig?.getSeveranceReceiptTexture) return;
    if (receiptTex && typeof receiptTex.dispose === 'function') {
      receiptTex.dispose();
    }
    receiptTex = ig.getSeveranceReceiptTexture(receiptData);
    receiptMat.map = receiptTex;
    receiptMat.needsUpdate = true;

    const px = worldPos?.x ?? -8.5;
    const pz = worldPos?.z ?? -4.0;
    // Clamp inside visible arena perimeter so it never clips through exterior walls
    const dist = Math.hypot(px, pz);
    const scale = dist > 14.5 ? 14.5 / dist : 1;
    receiptBaseY = 1.25;
    receiptMesh.position.set(px * scale, receiptBaseY, pz * scale);
    receiptMesh.lookAt(0, receiptBaseY + 0.6, 0);
    receiptMesh.visible = true;
    receiptTimer = 5.5;
  }

  function setRunNumber(n) {
    runNumber = Math.max(1, Number(n) || 1);
    if (runNumber >= 3) {
      setSlide(1, 'poster', 'runSecret');
    }
  }

  function bindEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return () => {};
    const on = (evt, fn) => {
      const off = bus.on(evt, fn);
      if (typeof off === 'function') unsubs.push(off);
    };

    on(EVENTS.BOSS_ATTACK_WINDUP, (p) => triggerAttackSlide(p?.attackId || p?.id));
    on(EVENTS.BOSS_ATTACK_ACTIVE, (p) => triggerAttackSlide(p?.attackId || p?.id));
    on(EVENTS.BOSS_HIT, (p) => {
      hitFlashTimer = 0.75;
      ribbonCtrl?.triggerEvent?.('bossHit', p);
    });
    on(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, () => setPhase(2));
    on(EVENTS.BOSS_PHASE_SHIFT_COMPLETE, () => setPhase(2));
    on(EVENTS.WAVE_STARTED, (p) => {
      const empId = p?.employee?.id || p?.employeeId;
      if (empId && (String(empId).includes('11') || String(empId).includes('12') || String(empId).includes('13'))) {
        setSlide(0, 'poster', 'runSecret');
      }
      setChairOwner('jett');
      setPhase(1);
    });
    on(EVENTS.EMP_DEAD, (p) => {
      ringSpeedBoost = 0.42;
      ribbonCtrl?.triggerEvent?.('employeeDefeated', { name: p?.employeeId });
      spawnSeveranceReceipt({
        employeeId: p?.employeeId || 'emp-01',
        finishingAttack: p?.killerAttackId || 'EXECUTIVE SWIVEL',
      }, p?.pos);
    });
    on('market:receipt', (r) => {
      spawnSeveranceReceipt(r, null);
    });
    on(EVENTS.RUN_STARTED, (p) => {
      mode = 'combat';
      setPhase(1);
      setChairOwner('jett');
      if (p?.runNumber) setRunNumber(p.runNumber);
    });
    on(EVENTS.RUN_ENDED, (p) => {
      if (p?.victory) {
        mode = 'victory';
        ribbonCtrl?.triggerEvent?.('victory');
      } else {
        mode = 'defeat';
        ribbonCtrl?.triggerEvent?.('defeat', { name: p?.defeatedBy });
        setChairOwner(p?.defeatedBy, p?.defeatedByName, 'INTERIM CEO');
      }
    });
    on(EVENTS.BOSS_DEAD, (p) => {
      mode = 'defeat';
      ribbonCtrl?.triggerEvent?.('defeat', { name: p?.killerId });
      setChairOwner(p?.killerId, null, 'INTERIM CEO');
    });

    return () => {
      while (unsubs.length) {
        const u = unsubs.pop();
        try { u(); } catch (_) {}
      }
    };
  }

  function update(dt = 0.016, simState = null) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0));
    elapsed += safeDt;

    if (simState) {
      if (simState.phase && simState.phase !== phase) setPhase(simState.phase);
      if (simState.sceneState === 'VICTORY' && mode !== 'victory') {
        mode = 'victory';
        ribbonCtrl?.triggerEvent?.('victory');
      } else if (simState.sceneState === 'DEFEAT' && mode !== 'defeat') {
        mode = 'defeat';
        ribbonCtrl?.triggerEvent?.('defeat', { name: simState.employee?.name });
        setChairOwner(simState.employee?.id, simState.employee?.name, 'INTERIM CEO');
      }
    }

    // 1. Update overhead $VRDT holo-ticker sky-ring
    ringSpeedBoost = Math.max(0, ringSpeedBoost - safeDt * 0.45);
    const baseRot = mode === 'victory' ? 0.018 : phase === 2 ? 0.16 : 0.055;
    ringMesh.rotation.y += (baseRot + ringSpeedBoost) * safeDt;
    if (phase === 2) {
      ringMesh.rotation.z = Math.sin(elapsed * 1.1) * 0.048;
      ringMat.opacity = 0.72 + Math.sin(elapsed * 4.5) * 0.12;
    } else {
      ringMesh.rotation.z *= Math.max(0, 1 - safeDt * 4);
      ringMat.opacity = mode === 'victory' ? 0.34 : 0.56;
    }

    if (hitFlashTimer > 0) {
      hitFlashTimer = Math.max(0, hitFlashTimer - safeDt);
      ringMat.color.setHex(hitFlashTimer > 0.1 ? 0xff4c6b : (phase === 2 ? 0xffe082 : 0xb8ffaa));
    }

    ribbonCtrl?.update?.(safeDt, simState);

    // 2. Floor Prism Compass subtle P1 sheen vs rotating P2 Overclock mandala
    if (phase === 2) {
      floorMesh.rotation.y += safeDt * 0.11;
      floorMat.opacity = 0.28 + Math.sin(elapsed * 3.2) * 0.08;
    } else {
      floorMat.opacity = mode === 'victory' ? 0.09 : 0.14;
    }

    // 3. Dual Attack-Reactive Keynote Holo-Billboards gentle hover + flare decay
    for (let i = 0; i < billboards.length; i++) {
      const b = billboards[i];
      if (b.flare > 0) b.flare = Math.max(0, b.flare - safeDt * 0.55);
      b.mesh.position.y = b.baseY + Math.sin(elapsed * 1.4 + i * 2.1) * 0.16;
      const sc = 1 + b.flare * 0.085;
      b.mesh.scale.set(sc, sc, 1);
      b.mat.opacity = (mode === 'victory' ? 0.18 : 0.36) + b.flare * 0.46;
    }

    // 4. Floating Executive Crest gentle float
    crestMesh.position.y = 3.65 + Math.sin(elapsed * 1.8) * 0.07;

    // 5. Rising Severance Receipt animation
    if (receiptTimer > 0) {
      receiptTimer = Math.max(0, receiptTimer - safeDt);
      const life = 1 - receiptTimer / 5.5;
      receiptMesh.position.y = receiptBaseY + life * 2.6;
      receiptMesh.rotation.y += safeDt * 0.45;
      const fadeIn = Math.min(1, life * 6);
      const fadeOut = Math.min(1, receiptTimer * 1.2);
      receiptMat.opacity = 0.88 * fadeIn * fadeOut;
      if (receiptTimer <= 0) {
        receiptMesh.visible = false;
      }
    }
  }

  function dispose() {
    while (unsubs.length) {
      const u = unsubs.pop();
      try { u(); } catch (_) {}
    }
    for (const d of ownedDisplays) {
      try { d.dispose?.(); } catch (_) {}
    }
    if (receiptTex && typeof receiptTex.dispose === 'function') {
      receiptTex.dispose();
    }
    for (const g of ownedGeos) g.dispose();
    for (const m of ownedMats) m.dispose();
    if (group.parent) group.parent.remove(group);
  }

  if (opts.scene && typeof opts.scene.add === 'function') {
    opts.scene.add(group);
  }
  if (opts.bus) {
    bindEventBus(opts.bus);
  }

  return {
    group,
    update,
    bindEventBus,
    setPhase,
    setChairOwner,
    triggerAttackSlide,
    spawnSeveranceReceipt,
    setRunNumber,
    dispose,
  };
}

export default {
  createKeyPulseStageHolos,
};
