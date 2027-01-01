import * as THREE from 'three';
import { display } from './runtime/display.js';

// Fetch concurrently. Initialisation follows dependency order: flow and
// combat create the state, the room supplies light, then the actors are built.
const modules = {
  flow: './flow.js',
  combat: './combat/index.js',
  arena: './arena/index.js',
  boss: './boss/index.js',
  staff: './staff/index.js',
  attacks: './attacks/view.js',
  art: './art/index.js',
  cinema: './cinema/index.js',
  fx: './fx/index.js',
  meeting: './meeting/index.js',
  audio: './audio/index.js',
  ui: './ui/index.js'
};

// On every frame the camera needs the final actor poses and architecture
// must use that same camera to cut away occluding walls.
const updateOrder = [
  'flow', 'combat', 'boss', 'staff', 'attacks', 'art', 'cinema',
  'arena', 'fx', 'meeting', 'audio', 'ui'
];

const joining = document.querySelector('#joining');
let loaded = 0;
const progress = amount => {
  loaded = Math.max(loaded, amount);
  document.querySelector('#joining-bar').style.transform = 'scaleX(' + loaded + ')';
};
function failed(error) {
  console.error(error);
  if (window.game) window.game.startupError = String(error);
  const graphicsIssue = /WebGL|graphics context/i.test(String(error));
  const status = document.querySelector('#joining-status');
  status.textContent = graphicsIssue
    ? 'The office needs WebGL 2. Enable hardware acceleration and refresh.'
    : 'Connection interrupted. Refresh to rejoin the meeting.';
}

const query = new URLSearchParams(location.search);
const profile = query.has('profile');
const skipped = new Set((query.get('omit') || '').split(','));
const systems = Object.create(null);
const listeners = new Map();
const errors = [];
const reported = new Set();
const stats = { frame: 0, calls: 0, triangles: 0, ms: {}, initMs: {} };
function report(name, error) {
  const message = name + ': ' + error;
  if (reported.has(message)) return;
  reported.add(message);
  errors.push(message);
  console.error('[Final Notice] ' + name, error);
}

function on(type, callback) {
  if (!listeners.has(type)) listeners.set(type, new Set());
  const handlers = listeners.get(type);
  handlers.add(callback);
  return () => handlers.delete(callback);
}
function emit(type, data = {}) {
  const handlers = listeners.get(type);
  if (!handlers) return;
  for (const handle of handlers) {
    try { handle(data); }
    catch (error) { report('event ' + type, error); }
  }
}

const root = document.getElementById('ui');
const ctx = window.game = {
  THREE, root, systems, on, emit, stats, errors, ready: false, state: {},
  action(type, data = {}) { return systems.flow?.action(type, data); }
};

const entries = Object.entries(modules).filter(([key]) => !skipped.has(key));
async function boot() {
  const start = performance.now();
  let count = 0;
  const loading = entries.map(async ([key, path]) => {
    try { return await import(path); }
    catch (error) { report(key + ' import', error); }
    finally { progress(0.08 + ++count * .32 / entries.length); }
  });

  Object.assign(ctx, display(document.getElementById('game'), ctx, query));
  const {scene, camera, canvas, renderer} = ctx;
  ctx.resize();
  window.addEventListener('resize', ctx.resize);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    if (ctx.state.mode === 'fight') ctx.action('pause');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    ctx.resize();
    emit('restore');
  });
  for (let i = 0; i < entries.length; i++) {
    const [key] = entries[i], mod = await loading[i];
    if (mod) {
      const initAt = performance.now();
      try {
        systems[key] = (await mod.init(ctx)) || {};
      } catch (error) { report(key + ' init', error); }
      stats.initMs[key] = Math.round(performance.now() - initAt);
    }
    if (!systems[key] && (key === 'flow' || key === 'combat' || key === 'ui')) {
      throw new Error('Unable to start ' + key);
    }
    progress(.4 + .55 * (i+1) / entries.length);
  }
  if (systems.arena?.ready) {
    try { await systems.arena.ready; }
    catch (error) { report('room textures', error); }
  }
  const updates = updateOrder
    .filter(key => systems[key]?.update)
    .map(key => [key, systems[key]]);
  ctx.resize();

  let previous = 0, draw = systems.fx?.render?.bind(systems.fx);
  stats.assetsMs = Math.round(performance.now() - start);
  // Queue the visible shader variants together so the driver can compile
  // them in parallel before the first draw. Hidden attacks warm up later.
  function prepareVisible() {
    const begin = performance.now();
    const prior = renderer.getRenderTarget();
    const batch = new THREE.Group();
    scene.traverseVisible(object => {
      if (object.geometry && object.material) batch.children.push(object);
    });
    try {
      renderer.setRenderTarget(systems.fx?.target ?? null);
      renderer.compile(batch, camera, scene);
    } finally { renderer.setRenderTarget(prior); }
    stats.precompileMs = Math.round(performance.now() - begin);
  }
  const time = (key, t) => {
    const now = performance.now(), ms = now - t;
    stats.ms[key] = (stats.ms[key] ?? ms) * .9 + ms * .1;
    return now;
  };
  function frame(timestamp) {
    const rawDt = previous ? Math.max(0, timestamp - previous) * .001 : 1/60;
    const dt = Math.min(.1, rawDt);
    // Keep edited dialogue close to its audio clock during a long GPU frame.
    // The simulation and continuous animation still get the smaller bound.
    const { mode, modeTime } = ctx.state;
    const dialogue = mode === 'intro' || mode === 'win' || mode === 'defeat';
    const timelineDt = dialogue && modeTime > 0 ? Math.min(.35, rawDt) : dt;
    previous = timestamp;
    if (stats.frame > 20) ctx.adapt(rawDt);
    renderer.info.reset();
    let t = profile ? performance.now() : 0;
    for (const [key, system] of updates) {
      try { system.update(key === 'flow' ? timelineDt : dt); }
      catch (error) { report(key + ' update', error); }
      if (profile) t = time(key, t);
    }
    if (!stats.frame) {
      stats.firstUpdateMs = Math.round(performance.now() - start) - stats.assetsMs;
      if (!query.has('cold')) {
        try { prepareVisible(); }
        catch (error) { report('visible shaders', error); }
      }
    }
    emit('beforeRender', {dt});
    if (profile) t = time('beforeRender', t);
    if (draw) {
      try { draw(dt); }
      catch (error) {
        report('post', error);
        renderer.setRenderTarget(null);
        draw = null;
      }
    }
    if (!draw) renderer.render(scene,camera);
    if (profile) t = time('render', t);
    emit('afterRender', {dt});
    if (profile) time('afterRender', t);
    const info = renderer.info;
    stats.calls = info.render.calls;
    stats.triangles = info.render.triangles;
    stats.textures = info.memory.textures;
    stats.geometries = info.memory.geometries;
    stats.programs = info.programs?.length;
    stats.frame++;
  }
  function tick(now) {
    try { frame(now); }
    catch (error) { report('render', error); }
    requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', () => { previous = 0; });
  frame(performance.now());
  stats.loadMs = Math.round(performance.now() - start);
  progress(1);
  ctx.ready = true;
  previous = 0;
  joining.remove();
  requestAnimationFrame(tick);

  // Warm attack and phase-two materials during the first available idle time.
  // Match the scene pass's output color space to reuse its GPU programs.
  function warm() {
    const start = performance.now();
    const prior = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(systems.fx?.target ?? null);
      renderer.compile(scene, camera);
      stats.warmMs = Math.round(performance.now() - start);
    } catch (error) { report('shader warmup', error); }
    finally { renderer.setRenderTarget(prior); }
  }
  if (!query.has('cold')) {
    if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 600 });
    else setTimeout(warm, 100);
  }
}

boot().catch(failed);
