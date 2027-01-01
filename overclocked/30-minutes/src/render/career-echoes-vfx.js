/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/render/career-echoes-vfx.js — 3D Holographic Death Echoes ("Exit Interview Bloodstains"),
 * Persistent Penthouse Desk Trophies & Live Leather Jacket Prestige Material Finishes
 *
 * Owner: Session 10 (@research)
 * Browser-only procedural Three.js renderer (< 10 draw calls total; zero external textures/models!).
 */

export class CareerEchoesVFX {
  /**
   * @param {typeof import('three')} THREE
   * @param {import('three').Scene} scene
   */
  constructor(THREE, scene) {
    this.THREE = THREE;
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'CareerEchoesVFX';
    this.scene.add(this.root);

    this._time = 0;
    this._echoViews = [];
    this._trophyViews = new Map();
    this._lastJacketId = '';

    this._buildEchoPool();
    this._buildTrophies();
  }

  _buildEchoPool() {
    const T = this.THREE;
    const ringGeo = new T.RingGeometry(0.65, 0.92, 6);
    ringGeo.rotateX(-Math.PI / 2);
    const prismGeo = new T.ConeGeometry(0.24, 0.65, 3);
    const spireGeo = new T.CylinderGeometry(0.03, 0.14, 1.5, 6);

    for (let i = 0; i < 5; i++) {
      const g = new T.Group();
      g.visible = false;

      const ringMat = new T.MeshBasicMaterial({
        color: 0x00ffaa,
        transparent: true,
        opacity: 0.55,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new T.Mesh(ringGeo, ringMat);
      ring.position.y = 0.04;

      const holoMat = new T.MeshBasicMaterial({
        color: 0x38f8c4,
        wireframe: true,
        transparent: true,
        opacity: 0.48,
        blending: T.AdditiveBlending,
        depthWrite: false,
      });
      const prism = new T.Mesh(prismGeo, holoMat);
      prism.position.y = 1.05;
      prism.rotation.z = Math.PI;

      const spire = new T.Mesh(spireGeo, holoMat);
      spire.position.y = 0.75;

      g.add(ring, prism, spire);
      this.root.add(g);
      this._echoViews.push({ group: g, ring, ringMat, prism, spire, holoMat });
    }
  }

  _buildTrophies() {
    const T = this.THREE;
    const pedGeo = new T.CylinderGeometry(0.55, 0.68, 0.95, 6);
    const pedMat = new T.MeshStandardMaterial({
      color: 0x101418,
      metalness: 0.82,
      roughness: 0.25,
    });

    const makePedestal = (id) => {
      const g = new T.Group();
      g.visible = false;
      const ped = new T.Mesh(pedGeo, pedMat);
      ped.position.y = 0.475;
      g.add(ped);
      this.root.add(g);
      return g;
    };

    // 1. Quinn Hale Trophy: Golden Policy Gavel + Snapped Red Tape Ring
    const quinnG = makePedestal('trophy_quinn_gavel');
    const gavelHead = new T.Mesh(
      new T.CylinderGeometry(0.14, 0.14, 0.46, 12),
      new T.MeshStandardMaterial({ color: 0xffd700, metalness: 0.9, roughness: 0.2 })
    );
    gavelHead.rotation.z = Math.PI / 2;
    gavelHead.position.set(0, 1.24, 0);
    const tapeRing = new T.Mesh(
      new T.TorusGeometry(0.32, 0.04, 6, 18, Math.PI * 1.4),
      new T.MeshBasicMaterial({ color: 0xff3b4e })
    );
    tapeRing.rotation.x = Math.PI / 2;
    tapeRing.position.y = 1.02;
    quinnG.add(gavelHead, tapeRing);
    this._trophyViews.set('trophy_quinn_gavel', { group: quinnG, spinner: gavelHead });

    // 2. Hank Trophy: Gleaming Wet-Floor Emerald Prism Cone
    const hankG = makePedestal('trophy_hank_cone');
    const cone = new T.Mesh(
      new T.ConeGeometry(0.28, 0.68, 4),
      new T.MeshStandardMaterial({ color: 0x00ff88, emissive: 0x00aa55, emissiveIntensity: 0.7, roughness: 0.18, metalness: 0.35 })
    );
    cone.position.y = 1.32;
    hankG.add(cone);
    this._trophyViews.set('trophy_hank_cone', { group: hankG, spinner: cone });

    // 3. Kyle Trophy: Inverted VTX-9090 Cardboard GPU Box on Acrylic Plinth
    const kyleG = makePedestal('trophy_kyle_box');
    const box = new T.Mesh(
      new T.BoxGeometry(0.56, 0.48, 0.56),
      new T.MeshStandardMaterial({ color: 0x162b20, emissive: 0x00ff88, emissiveIntensity: 0.45, roughness: 0.6, metalness: 0.15 })
    );
    box.position.y = 1.28;
    const stripe = new T.Mesh(
      new T.BoxGeometry(0.58, 0.12, 0.58),
      new T.MeshBasicMaterial({ color: 0x00ff88 })
    );
    stripe.position.y = 1.28;
    const boxWrap = new T.Group();
    boxWrap.add(box, stripe);
    kyleG.add(boxWrap);
    this._trophyViews.set('trophy_kyle_box', { group: kyleG, spinner: boxWrap });

    // 4. Victory Trophy: Floating $10.0T Golden Silicon Wafer Obelisk
    const winG = makePedestal('trophy_ten_trillion_wafer');
    const wafer = new T.Mesh(
      new T.CylinderGeometry(0.46, 0.46, 0.05, 24),
      new T.MeshStandardMaterial({ color: 0xffd700, emissive: 0xffaa00, emissiveIntensity: 0.85, metalness: 0.96, roughness: 0.12 })
    );
    wafer.rotation.x = Math.PI / 2;
    wafer.position.y = 1.55;
    winG.add(wafer);
    this._trophyViews.set('trophy_ten_trillion_wafer', { group: winG, spinner: wafer });
  }

  /**
   * Subtly apply an unlocked Leather Jacket prestige finish to Jett Mercer's Phase 1 model & chair.
   */
  applyJacketFinish(p1Root, finish) {
    if (!p1Root || !finish || finish.id === this._lastJacketId) return;
    this._lastJacketId = finish.id;
    p1Root.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mat = obj.material;
      const name = String(obj.name || mat.name || '').toLowerCase();
      // Target dark leather torso/sleeve materials without overwriting skin, hair, or glasses
      const isDarkLeather =
        name.includes('jacket') ||
        name.includes('leather') ||
        name.includes('sleeve') ||
        name.includes('torso') ||
        (mat.color && mat.color.r < 0.14 && mat.color.g < 0.14 && mat.color.b < 0.16 && (mat.roughness ?? 0.5) < 0.55);
      if (isDarkLeather && mat.isMeshStandardMaterial) {
        mat.color.setHex(finish.leatherHex);
        if (mat.emissive) {
          mat.emissive.setHex(finish.emissiveHex);
          mat.emissiveIntensity = finish.emissiveIntensity;
        }
        mat.roughness = finish.roughness;
        mat.metalness = finish.metalness;
        mat.needsUpdate = true;
      }
    });
  }

  /**
   * Sync Death Echo holograms, earned Desk Trophies & equipped Leather Jacket finish.
   * @param {Object} snapshot - CareerEchoesSystem.getSnapshot()
   * @param {import('three').Object3D | null} [p1Root]
   * @param {number} [dt]
   */
  update(snapshot, p1Root = null, dt = 1 / 60) {
    if (!snapshot) return;
    this._time += Math.max(0, Math.min(0.1, dt));

    // 1. Holographic Death Echoes
    const echoes = snapshot.deathEchoes || [];
    for (let i = 0; i < this._echoViews.length; i++) {
      const view = this._echoViews[i];
      const data = echoes[i];
      if (!data) {
        view.group.visible = false;
        continue;
      }
      view.group.visible = true;
      view.group.position.set(data.x, 0, data.z);
      view.ring.rotation.z = this._time * 0.9 + i;
      view.prism.rotation.y = this._time * 1.8 + i;
      view.prism.position.y = 1.05 + Math.sin(this._time * 3.0 + i) * 0.12;
      view.ringMat.opacity = data.claimed ? 0.14 : 0.45 + Math.sin(this._time * 4.0 + i) * 0.15;
      view.holoMat.opacity = data.claimed ? 0.10 : 0.45;
      view.ringMat.color.setHex(data.claimed ? 0x667788 : 0x00ffaa);
    }

    // 2. Permanent Penthouse Desk Trophies
    const unlockedIds = new Set((snapshot.unlockedTrophies || []).map((t) => t.id));
    for (const [id, view] of this._trophyViews.entries()) {
      const meta = (snapshot.unlockedTrophies || []).find((t) => t.id === id);
      if (unlockedIds.has(id) && meta) {
        view.group.visible = true;
        view.group.position.set(meta.pos.x, 0, meta.pos.z);
        view.spinner.rotation.y = this._time * 1.1;
      } else {
        view.group.visible = false;
      }
    }

    // 3. Apply equipped Leather Jacket finish cleanly
    if (p1Root && snapshot.equippedJacket) {
      this.applyJacketFinish(p1Root, snapshot.equippedJacket);
    }
  }

  dispose() {
    this.scene.remove(this.root);
  }

  destroy() {
    this.dispose();
  }
}

export default CareerEchoesVFX;
