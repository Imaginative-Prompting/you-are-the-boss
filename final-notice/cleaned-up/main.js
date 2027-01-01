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

// The title answers from the moment it can be seen, not before.
const early = ['keydown', 'pointerdown', 'mousedown', 'click'];
const ignore = event => event.stopImmediatePropagation();
for (const type of early) window.addEventListener(type, ignore, true);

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
    progress(.4 + .12 * (i+1) / entries.length);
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
  // Timers are slowed down in a tab nobody looks at. Messages are not.
  const channel = new MessageChannel();
  const breathe = (ms = 0) => new Promise(resolve => {
    if (ms && !document.hidden) return setTimeout(resolve, ms);
    channel.port1.onmessage = resolve;
    channel.port2.postMessage(0);
  });
  // Build and draw once whatever any scene of the game will show: every
  // attack, both forms and everybody on the call. Whatever is first made in
  // the middle of a duel costs a visible hitch. What the title shows is ready
  // before it comes up. A slow computer does the rest while the title and the
  // opening run, a few objects at a time, and never during a fight.
  const patience = 6000;
  let onStage = () => false;
  // The screen gets a picture between two steps, so nothing ever stands still.
  const picture = () => new Promise(resolve => {
    if (document.hidden) return breathe().then(resolve);
    requestAnimationFrame(() => resolve());
    setTimeout(resolve, 250);
  });
  async function rehearse() {
    const begin = performance.now();
    const { staff, art, arena, fx } = systems;
    const drawables = [];
    let left = 0;
    try {
      // Whoever a slow computer leaves out gets dressed before their entrance.
      for (let i = 0; performance.now() < begin + patience * .3 && staff?.rehearse?.(i); i++) {
        progress(.52 + .01 * i);
        await picture();
      }
      art?.rehearse?.();
      fx?.prepare?.();
      scene.traverse(o => { if (o.geometry && o.material) drawables.push(o); });
      stats.castMs = Math.round(performance.now() - begin);
      const shown = new Set(), kinds = new Set(), rank = new Map();
      // The title has nobody from the call in it, and only the first form.
      const later = [ctx.staffRoot, ctx.bossRig?.seraph].filter(o => o?.visible);
      for (const o of later) o.visible = false;
      scene.traverseVisible(o => shown.add(o));
      for (const o of later) o.visible = true;
      drawables.sort((a, b) => shown.has(b) - shown.has(a));
      // The first of its kind makes the driver finish a shader. Its twins
      // only have to be handed over.
      for (const o of drawables) {
        const m = [].concat(o.material)[0];
        const kind = [m.type, m.customProgramCacheKey(), m.vertexShader, m.fragmentShader, m.side, m.blending, m.transparent,
          m.vertexColors, m.flatShading, !!m.map, !!m.normalMap, !!m.alphaMap, m.alphaTest > 0, o.type, o.castShadow,
          o.receiveShadow, !!o.instanceColor, Object.keys(o.geometry.attributes)].join('|');
        rank.set(o, (shown.has(o) ? 0 : 2) + kinds.has(kind));
        kinds.add(kind);
      }
      drawables.sort((a, b) => rank.get(a) - rank.get(b));
      const all = left = drawables.length;
      // Everything the title shows compiles side by side, before the rest.
      const title = drawables.filter(o => shown.has(o)), built = [];
      for (let i = 0; i < title.length; i += 40) {
        built.push(compile(title.slice(i, i + 40)).then(() => progress(.6 + .1 * built.length * 40 / title.length)));
        await picture();
      }
      await Promise.all(built);
      stats.programsMs = Math.round(performance.now() - begin);
      const more = steps(drawables, title.length);
      while (left && (shown.has(drawables[0]) || performance.now() < begin + patience)) {
        left = await more();
        progress(.7 + .28 * (1 - left / all));
      }
      stats.rehearsed = all - left + '/' + all;
      const prior = renderer.getRenderTarget();
      arena?.rehearse?.();
      fx?.rehearse?.();
      renderer.setRenderTarget(prior);
      await settled();
      if (left) backstage(steps(drawables, 0, 4), drawables.slice());
    } finally {
      // Whatever happens, nobody stays behind in the office.
      staff?.rehearsed?.();
      stats.rehearseMs = Math.round(performance.now() - begin);
    }
  }
  // Match the scene pass's output color space to reuse its GPU programs. The
  // driver compiles beside the running picture. Don't wait for it forever.
  function compile(some) {
    const batch = new THREE.Group(), prior = renderer.getRenderTarget();
    batch.children.push(...some);
    renderer.setRenderTarget(systems.fx?.target ?? null);
    const built = renderer.compileAsync(batch, camera, scene);
    renderer.setRenderTarget(prior);
    return Promise.race([built, breathe(8000)]);
  }
  // One step: draw a few that are compiled, wait for the graphics chip, show
  // a picture. Quick computers take more at a time. Behind the bar the fixed
  // cost of a step counts, on the title a smooth picture does.
  function steps(drawables, compiled, size = 12) {
    return async () => {
      if (!compiled) {
        const group = drawables.slice(0, Math.max(16, size));
        await compile(group);
        compiled = group.length;
        if (onStage()) return drawables.length;
      }
      const from = performance.now(), some = drawables.splice(0, Math.min(size, compiled));
      compiled -= some.length;
      drawHidden(some, systems.fx?.target ?? null);
      await settled();
      const took = performance.now() - from;
      const [short, long, least] = ctx.ready ? [50, 200, 3] : [150, 800, 8];
      size = took < short ? Math.min(96, size * 2) : took > long ? Math.max(least, size >> 1) : size;
      await picture();
      return drawables.length;
    };
  }
  // The second half, while somebody looks at the title, the opening, an
  // entrance, a menu or the results. It stops for as long as there's a
  // fight, a last blow or a change of form.
  const calm = { menu: 0, pause: 0, intro: 0, enter: 0, defeat: 5, win: 7 };
  let helping = false;
  async function backstage(more, rest) {
    onStage = () => !(ctx.state.modeTime >= calm[ctx.state.mode]);
    try {
      // First all of it compiles, for whoever skips straight to the fight.
      helping = true;
      for (let i = 0; i < rest.length; i += 24) {
        compile(rest.slice(i, i + 24));
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      for (let left = 1; left;) {
        await new Promise(resolve => setTimeout(resolve, onStage() ? 500 : 60));
        helping = !onStage();
        if (helping) left = await more();
      }
      stats.backstageMs = Math.round(performance.now() - start);
    } catch (error) { report('rehearsal', error); }
    helping = false;
  }
  // Draws a few objects where nobody sees them: nothing hidden, everything
  // else left out. All of it is put back before the next picture.
  function drawHidden(some, target) {
    const undo = [];
    const set = (object, key, value) => {
      const was = object[key];
      if (was === value) return;
      undo.push(() => { object[key] = was; });
      object[key] = value;
    };
    const layer = 31, mask = camera.layers.mask, prior = renderer.getRenderTarget();
    // The number of lights is part of every shader. Hidden ones stay out.
    const lit = [];
    scene.traverseVisible(o => { if (o.isLight) lit.push(o); });
    try {
      for (const o of some) {
        let top = o;
        for (let up = o; up; up = up.parent) { set(up, 'visible', true); top = up; }
        // Employees wait outside the office until it's their turn.
        if (top !== scene) {
          scene.add(top);
          undo.push(() => top.removeFromParent());
        }
        set(o, 'frustumCulled', false);
        if (o.isInstancedMesh && !o.count) set(o, 'count', 1);
        const g = o.geometry;
        if (!g.drawRange.count) set(g.drawRange, 'count', 3);
        if (g.isInstancedBufferGeometry && !g.instanceCount) set(g, 'instanceCount', 1);
        o.layers.enable(layer);
      }
      for (const light of lit) light.layers.enable(layer);
      camera.layers.set(layer);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(prior);
      camera.layers.mask = mask;
      for (const o of some) o.layers.disable(layer);
      for (const light of lit) light.layers.disable(layer);
      while (undo.length) undo.pop()();
    }
  }
  // Resolves when the graphics chip has really finished what it was given.
  async function settled() {
    const gl = renderer.getContext();
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const from = performance.now();
    while (fence && performance.now() - from < 4000) {
      await breathe(4);
      if (gl.clientWaitSync(fence, 0, 0) !== gl.TIMEOUT_EXPIRED) break;
    }
    if (fence) gl.deleteSync(fence);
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
    // What is built on the side doesn't count as a slow picture.
    if (stats.frame > 20 && !helping) ctx.adapt(rawDt);
    renderer.info.reset();
    let t = profile ? performance.now() : 0;
    for (const [key, system] of updates) {
      try { system.update(key === 'flow' ? timelineDt : dt); }
      catch (error) { report(key + ' update', error); }
      if (profile) t = time(key, t);
    }
    if (!stats.frame) {
      stats.firstUpdateMs = Math.round(performance.now() - start) - stats.assetsMs;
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
  if (!query.has('cold')) {
    try { await rehearse(); }
    catch (error) { report('rehearsal', error); }
  }
  frame(performance.now());
  stats.loadMs = Math.round(performance.now() - start);
  progress(1);
  ctx.ready = true;
  for (const type of early) window.removeEventListener(type, ignore, true);
  previous = 0;
  joining.remove();
  requestAnimationFrame(tick);
}

boot().catch(failed);
