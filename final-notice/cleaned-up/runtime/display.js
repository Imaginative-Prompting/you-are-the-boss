import * as THREE from 'three';

const modes = ['Auto', 'Quality', 'Performance'];
const preference = 'clean.halcyon.graphics.v1';
const fullHD = 1920 * 1080;

// The HUD and meeting chrome always draw at the browser's native resolution.
export function display(canvas, ctx, query) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, alpha: false, powerPreference: 'high-performance'
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111626);
  const camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.06, 620);
  camera.position.set(-2.2, 3.4, 10.2);
  camera.lookAt(0, 1, 0);

  const fixed = Number(query.get('dpr'));
  const forced = query.get('graphics')?.toLowerCase();
  let mode = 'Auto';
  try {
    const saved = localStorage.getItem(preference);
    if (modes.includes(saved)) mode = saved;
  } catch {}
  mode = modes.find(value => value.toLowerCase() === forced) ?? mode;

  let scale = 1, elapsed = 0, frames = 0, good = 0, patience = 4, raised = false, held = 0, long = false;
  const graphics = {
    get mode() { return mode; },
    cycle(direction = 1) {
      const step = direction < 0 ? -1 : 1;
      mode = modes[(modes.indexOf(mode) + step + modes.length) % modes.length];
      scale = 1;
      elapsed = frames = good = 0;
      patience = 4;
      raised = false;
      if (!forced) {
        try { localStorage.setItem(preference, mode); } catch {}
      }
      ctx.emit('graphics', { mode });
      resize();
      return mode;
    }
  };
  function resolution(width, height) {
    if (fixed > 0) return Math.min(2, fixed);
    const base = Math.sqrt(fullHD / (width * height));
    if (mode === 'Quality') {
      // A little supersampling on 1080p panels also helps the fine gold trim.
      return Math.min(2, Math.max(4/3, devicePixelRatio), base * 4/3);
    }
    if (ctx.photo?.active) return Math.min(2, base);
    if (mode === 'Performance') return Math.min(1, base * 2/3);
    return Math.min(1.5, devicePixelRatio, base) * scale;
  }
  function resize() {
    const width = Math.max(1, window.innerWidth), height = Math.max(1, window.innerHeight);
    const dpr = resolution(width, height);
    renderer.setDrawingBufferSize(width, height, dpr);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const size = { width, height, dpr };
    Object.assign(ctx, size);
    ctx.emit('resize', size);
  }
  function adapt(dt) {
    if (fixed > 0 || ctx.photo?.active || mode !== 'Auto' || ctx.state.paused) return;
    // A single long frame is a hitch or a tab that was away, not a slow computer.
    const lone = dt > .25 && !long;
    long = dt > .25;
    if (lone) return;
    // Sustained slow frames lower the scene resolution. Require several
    // fast windows to restore it, avoiding reallocations around short bursts.
    elapsed += Math.min(dt, 0.08);
    frames++;
    if (elapsed < 2.4 || frames < 50) return;
    const fps = frames / elapsed;
    const prior = scale;
    // A step up that held for a quarter of a minute was right.
    if (raised && fps >= 45 && ++held > 6) {
      patience = 4;
      raised = false;
    }
    if (fps < 45) {
      // A step up that didn't hold is not worth trying again every few
      // seconds: each change of size is itself a small hitch.
      if (raised) patience = Math.min(64, patience * 4);
      raised = false;
      scale = Math.max(0.7, scale - 0.15);
      good = 0;
    } else if (fps >= 57 && scale < 1) {
      if (++good >= patience) {
        scale = Math.min(1, scale + 0.15);
        raised = true;
        held = 0;
        good = 0;
      }
    } else good = 0;
    if (Math.abs(prior - scale) > .01) resize();
    elapsed = frames = 0;
  }
  return { renderer, scene, camera, canvas, graphics, resize, adapt };
}
