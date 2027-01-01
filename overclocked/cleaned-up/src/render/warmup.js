/**
 * Builds and draws everything once while the game is still loading.
 *
 * A graphics program is built when its material is first drawn, and the picture stands still until it is
 * ready. So every material in the scene, hidden or not, is compiled here in small slices (in parallel
 * where the browser can), then drawn once into a corner of the real picture target, so that geometry,
 * textures and driver state are on the graphics chip before the title appears.
 */
import * as THREE from 'three';

const WARM_LAYER = 5;
const frame = () =>
  new Promise((r) => {
    let done = false;
    const go = () => {
      if (!done) {
        done = true;
        r();
      }
    };
    requestAnimationFrame(go);
    setTimeout(go, 60); // hidden tab
  });

function drawables(root, out = []) {
  root.traverse((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material || !o.geometry) return;
    if (o.layers.mask === 0) return; // drawn by a batch
    out.push(o);
  });
  return out;
}

/** One entry per distinct program-relevant combination would be ideal; one per material and kind of mesh is close. */
function distinct(list) {
  const seen = new Set();
  const out = [];
  for (const o of list) {
    const m = Array.isArray(o.material) ? o.material.map((x) => x?.uuid).join() : o.material.uuid;
    const g = o.geometry.attributes || {};
    const k = `${m}|${o.isInstancedMesh ? 1 : 0}${o.isInstancedMesh && o.instanceColor ? 1 : 0}${o.isSkinnedMesh ? 1 : 0}${o.receiveShadow ? 1 : 0}${g.tangent ? 1 : 0}${g.color ? g.color.itemSize : 0}|${o.geometry.uuid}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(o);
  }
  return out;
}

/**
 * An empty pool (sparks, crates, particles nobody has thrown yet) isn't drawn at all, and then the graphics chip
 * still has to get ready for it the first time something is in it. So every one shows a single piece for the warm-up.
 * @returns {() => void} puts it back
 */
function neverEmpty(o) {
  const undo = [];
  const set = (obj, key, value) => {
    const was = obj[key];
    obj[key] = value;
    undo.push(() => {
      obj[key] = was;
    });
  };
  if (o.isInstancedMesh && o.count === 0) set(o, 'count', 1);
  const g = o.geometry;
  if (g.isInstancedBufferGeometry && g.instanceCount === 0) set(g, 'instanceCount', 1);
  if (g.drawRange && g.drawRange.count === 0) set(g.drawRange, 'count', 3);
  for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && m.visible === false) set(m, 'visible', true);
  return () => {
    for (let i = undo.length - 1; i >= 0; i--) undo[i]();
  };
}

/** Programs stay alive even when the last material using them is thrown away (next employee, next scene). */
export function keepPrograms(webgl) {
  for (const p of webgl.info.programs || []) {
    if (!p._kept) {
      p._kept = true;
      p.usedTimes += 1;
    }
  }
}

/**
 * @param {object} o
 * @param {THREE.WebGLRenderer} o.webgl
 * @param {THREE.WebGLRenderTarget} o.target   the target the scene is really drawn into (format and samples matter)
 * @param {THREE.WebGLRenderTarget[]} [o.also]  other targets the same things are drawn into, like the call's camera
 * @param {THREE.Scene} o.scene
 * @param {THREE.Camera} o.camera
 * @param {THREE.Object3D} [o.root]            only this part of the scene
 * @param {(done:number)=>void} [o.onProgress] 0..1
 * @param {number} [o.budgetMs]                work per slice before the page gets to breathe
 */
export async function warmUp({ webgl, target, scene, camera, root = scene, also = [], onProgress = null, budgetMs = 24, maxWaitMs = 12000, maxTotalMs = 25000 }) {
  const started = performance.now();
  const targets = [target, ...also.filter(Boolean)];
  // Instanced meshes get their colors at the first setColorAt, and with them another program: give them white now
  root.traverse((o) => {
    if (o.isInstancedMesh && !o.instanceColor && o.instanceMatrix && !o.userData.warmAsIs) {
      o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count * 3).fill(1), 3);
      o.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
  });
  const list = distinct(drawables(root));
  const total = Math.max(1, list.length);
  scene.updateMatrixWorld();
  const auto = scene.matrixWorldAutoUpdate;
  const before = { target: webgl.getRenderTarget() };

  // 1. hand every material to the compiler
  const materials = new Set();
  for (let i = 0; i < list.length; ) {
    const slice = [];
    const t = performance.now();
    webgl.setRenderTarget(target);
    do {
      slice.length = 0;
      for (let k = 0; k < 4 && i < list.length; k++) slice.push(list[i++]);
      const part = { traverse: (f) => slice.forEach(f), traverseVisible: () => {} };
      try {
        webgl.compile(part, camera, scene).forEach((m) => materials.add(m));
      } catch (err) {
        console.warn('[warmup] compile', err);
      }
    } while (i < list.length && performance.now() - t < budgetMs);
    webgl.setRenderTarget(before.target);
    onProgress?.(0.35 * (i / total));
    await frame();
  }

  // 2. wait until the driver is done (parallel where it can)
  const pending = new Set(materials);
  const count = Math.max(1, pending.size);
  const parallel = webgl.extensions.has('KHR_parallel_shader_compile');
  const askDriver = () => {
    for (const m of pending) {
      const p = webgl.properties.get(m).currentProgram;
      if (!p || p.isReady()) pending.delete(m);
    }
  };
  if (parallel) askDriver();
  while (parallel && pending.size && performance.now() - started < maxWaitMs) {
    onProgress?.(0.35 + 0.4 * (1 - pending.size / count));
    await frame();
    askDriver();
  }

  // 3. draw everything once into a corner of the picture. What the driver hasn't finished by now comes later.
  const isReady = (o) => (Array.isArray(o.material) ? o.material : [o.material]).every((m) => !m || !pending.has(m));
  const later = parallel ? list.filter((o) => !isReady(o)) : [];
  const now = later.length ? list.filter(isReady) : list;
  const lights = [];
  const hidden = [];
  const culled = [];
  const cam = camera.clone();
  cam.layers.set(WARM_LAYER);
  cam.updateMatrixWorld();
  const old = targets.map((t) => [t.scissor.clone(), t.scissorTest]);
  const draw = (slice) => {
    lights.length = 0;
    hidden.length = 0;
    scene.traverse((o) => {
      if (o.isLight) lights.push([o, o.layers.mask]);
      if (!o.visible) hidden.push(o);
    });
    for (const [l] of lights) l.layers.enable(WARM_LAYER);
    for (const o of hidden) o.visible = true;
    const refill = slice.map(neverEmpty);
    for (const o of slice) {
      o.layers.enable(WARM_LAYER);
      if (o.frustumCulled) {
        o.frustumCulled = false;
        culled.push(o);
      }
    }
    scene.matrixWorldAutoUpdate = false;
    targets.forEach((t, i) => {
      t.scissor.set(0, 0, 4, 4);
      t.scissorTest = true;
      try {
        webgl.setRenderTarget(t);
        webgl.render(scene, cam);
      } catch (err) {
        console.warn('[warmup] draw', err);
      }
      t.scissor.copy(old[i][0]);
      t.scissorTest = old[i][1];
    });
    scene.matrixWorldAutoUpdate = auto;
    webgl.setRenderTarget(before.target);
    for (const o of culled) o.frustumCulled = true;
    culled.length = 0;
    for (const o of slice) o.layers.disable(WARM_LAYER);
    for (let i = refill.length - 1; i >= 0; i--) refill[i]();
    for (const o of hidden) o.visible = false;
    for (const [l, mask] of lights) l.layers.mask = mask;
  };
  let size = 6;
  const compiled = Math.round(performance.now() - started);
  let drawn = 0;
  while (drawn < now.length) {
    const t = performance.now();
    if (t - started > maxTotalMs) break; // a very slow computer: let them play
    draw(now.slice(drawn, drawn + size));
    drawn += size;
    const ms = performance.now() - t;
    size = ms > budgetMs * 1.5 ? Math.max(2, size >> 1) : Math.min(48, size + 6);
    onProgress?.(0.75 + 0.24 * Math.min(1, drawn / now.length));
    await frame();
  }
  later.push(...now.slice(drawn));

  // The graphics chip may still be busy with all that: the title comes when it has caught up
  const gl = webgl.getContext();
  const fence = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  while (fence && performance.now() - started < maxTotalMs) {
    const state = gl.clientWaitSync(fence, 0, 0);
    if (state !== gl.TIMEOUT_EXPIRED) break;
    await frame();
  }
  if (fence) gl.deleteSync(fence);

  if (later.length) finishLater().catch((err) => console.warn('[warmup] later', err));
  async function finishLater() {
    const end = performance.now() + 120000;
    while (later.length && performance.now() < end) {
      await new Promise((r) => setTimeout(r, 150));
      askDriver();
      const slice = [];
      for (let i = 0; i < later.length && slice.length < 4; ) {
        if (isReady(later[i])) slice.push(later.splice(i, 1)[0]);
        else i++;
      }
      if (!slice.length) continue;
      draw(slice);
      webgl.shadowMap.needsUpdate = true; // the next picture draws its own shadows again
    }
    keepPrograms(webgl);
  }

  keepPrograms(webgl);
  return { objects: list.length, later: later.length, materials: materials.size, programs: webgl.info.programs?.length || 0, compileMs: compiled, ms: Math.round(performance.now() - started) };
}
