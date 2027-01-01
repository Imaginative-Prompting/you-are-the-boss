/**
 * Builds, once, everything the game otherwise builds at the moment it is first needed: the props of the
 * scenes, the breaking chair, thrown and dropped things, combined-attack effects. It all goes into one hidden
 * group so the warm-up (warmup.js) can compile and draw it while the game is still loading. Afterwards the
 * group is thrown away again; its graphics programs stay.
 */
import * as THREE from 'three';

const nap = () => new Promise((r) => setTimeout(r, 0));
const noop = () => {};

/** Which winners' desk props to build: together they use every kind of material the thirteen of them have. */
export const DEFEAT_PROFILES = [1, 2, 6];

/**
 * Some signs get their picture only when they are first shown, and a material with a picture is another program
 * than one without. A white pixel from the start gives the same colour and the right program.
 */
export function givePlaceholderMaps(scene) {
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  white.colorSpace = THREE.SRGBColorSpace;
  white.needsUpdate = true;
  let n = 0;
  scene.traverse((o) => {
    if (o.isSprite && o.material && !o.material.map) {
      o.material.map = white;
      o.material.needsUpdate = true;
      n++;
    }
  });
  return n;
}

export async function buildLazyRigs({ scene, chair = null, vfx = null, cinematicsCtx = null, defeatProfiles = DEFEAT_PROFILES, onStep = null } = {}) {
  const root = new THREE.Group();
  root.name = 'WarmupHall';
  root.visible = false;
  const report = { ms: {}, errors: [] };
  const undo = [];
  const own = []; // groups whose materials belong to nobody else

  const step = async (name, fn) => {
    const group = new THREE.Group();
    group.name = `warmup-${name}`;
    root.add(group);
    const t = performance.now();
    try {
      await fn(group);
    } catch (err) {
      report.errors.push(`${name}: ${err?.message || err}`);
    }
    report.ms[name] = Math.round(performance.now() - t);
    onStep?.(name, group);
    await nap();
  };

  // The chair falls apart at half health: its pieces are made on the spot. Borrow them, then put it together again.
  if (chair?.setShatterProgress && chair?.resetChair && chair.group) {
    await step('chair', (group) => {
      const before = new Set();
      chair.group.traverse((o) => before.add(o));
      chair.setShatterProgress(0.5);
      const pairs = [];
      chair.group.traverse((o) => {
        if (!before.has(o) && o.isMesh) pairs.push(o);
      });
      chair.resetChair();
      for (const o of pairs) {
        const m = new THREE.Mesh(o.geometry, o.material);
        m.castShadow = o.castShadow;
        m.receiveShadow = o.receiveShadow;
        group.add(m);
      }
    });
  }

  // Thrown discs, crates, cubes, racks, pillars, halos: one mesh per shared material
  if (vfx?._simMats && vfx?._simGeos) {
    await step('projectiles', (group) => {
      for (const k of Object.keys(vfx._simMats)) {
        if (vfx._simGeos[k]) group.add(new THREE.Mesh(vfx._simGeos[k], vfx._simMats[k]));
      }
      // A puddle gets a material of its own each time
      const puddle = vfx._createSimEntityMesh?.({ visualTag: 'coolant_puddle', radius: 1 }, true);
      if (puddle?.mesh) {
        const holder = new THREE.Group();
        holder.add(puddle.mesh);
        group.add(holder);
        own.push(holder);
      }
    });
  }

  await step('deployables', async (group) => {
    const mod = await import('./employee-deployables-vfx.js');
    const fx = (mod.createEmployeeDeployablesVFX || mod.default)(THREE, group);
    const kinds = ['red_tape_seal', 'fresh_wax_strip', 'wet_floor_pylon', 'chaff_smoke', 'compute_clone'];
    kinds.forEach((kind, i) => fx.handleEvent({ type: 'employee_deploy', kind, id: `warm-${kind}`, x: i, z: 0 }));
    own.push(group);
    undo.push(() => fx.dispose());
  });

  await step('synergies', async (group) => {
    const mod = await import('./synergy-vfx.js');
    const fx = mod.createSynergyVfxRenderer(group, { maxEffects: 12 });
    for (const id of ['thermal_flash_boil', 'busbar_railgun', 'prism_refraction', 'cryo_vent_spin', 'phantom_5th_frame', 'full_keynote_flow']) {
      fx.spawn({ id, pos: { x: 0, y: 0.5, z: 0 }, target: { x: 2, y: 0.5, z: 2 }, dir: { x: 0, z: 1 } });
    }
    own.push(group);
    undo.push(() => fx.destroy());
  });

  await step('opening', async (group) => {
    const mod = await import('../cinematics/opening-vfx.js');
    const fx = mod.createOpeningVFX(THREE, group, { runNumber: 1 });
    own.push(group);
    undo.push(() => fx.dispose());
  });

  // The change at half health keeps its own effects for good, in the real scene
  if (cinematicsCtx) {
    await step('phase2', async () => {
      const mod = await import('../cinematics/scene-phase2.js');
      const fx = mod.prewarmPhase2?.(cinematicsCtx);
      if (fx) {
        fx.show();
        undo.push(() => fx.reset());
      }
    });
  }

  const defeat = await import('../cinematics/defeat-props.js').catch(() => null);
  for (const n of defeat ? defeatProfiles : []) {
    await step(`defeat-${n}`, (group) => {
      const fx = defeat.createDefeatPropsRig(THREE, group, { profile: defeat.resolveTakeoverProfile(n), fromPhase2: n % 2 === 0, lossesToEmp: 1, runStats: {} });
      own.push(group);
      undo.push(() => fx.dispose());
    });
  }

  // The badge and lanyard that fall when somebody is beaten stay in the scene for good
  await step('fight-beats', async () => {
    const mod = await import('../cinematics/scene-fight-beats.js');
    const rig = mod.getFightBeatRig?.(THREE, scene);
    rig?.configureBadge?.({ name: 'Devon', role: 'Intern', accentHex: '#00e676' });
  });

  await step('victory', async (group) => {
    const mod = await import('../cinematics/scene-victory.js');
    if (!mod.VictoryAtmosphereRig) return;
    const fx = new mod.VictoryAtmosphereRig();
    fx.attach({ THREE, scene: group }, { kyle: true });
    own.push(group);
    undo.push(() => fx.dispose());
  });

  // These are copies. The real ones are made again later exactly as they are here, with or without colours of their own
  for (const g of own) g.traverse((o) => { if (o.isInstancedMesh) o.userData.warmAsIs = true; });
  scene.add(root);
  report.placeholders = givePlaceholderMaps(scene);
  return {
    root,
    report,
    dispose() {
      // A material that is thrown away takes its shader text with it, and the next one like it would be built
      // again. So these materials are let go without being told; geometry and textures are really freed.
      for (const g of own) {
        g.traverse((o) => {
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) m.dispose = noop;
        });
      }
      for (const u of undo) {
        try {
          u();
        } catch {
          /* the game goes on without it */
        }
      }
      if (root.parent) root.parent.remove(root);
    },
  };
}

export default buildLazyRigs;
