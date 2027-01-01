// NO FREEZES (S99). Compiling a shader the moment it is first seen stops the whole game, and a hundred of them one by one is what a loading
// screen is made of. Here nobody ever waits for one:
//   · at the start everything the title shows is handed to the driver at once (it compiles in parallel), and only that is waited for
//   · everything else in the scene, hidden or parked under the floor, follows in the background, a few per frame
//   · whatever turns up later is left out of the picture for the few frames its shader takes, instead of holding the picture up
// G.warmup = {pending, ready, add(obj)}
import * as THREE from 'three';
let G, R, on = false, rbd, waiting = [], total = 0, done = 0, scanT = 0;
const known = new WeakMap();
const mats = o => Array.isArray(o.material) ? o.material : [o.material];
const drawable = o => (o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material && o.geometry;
// the things about an object (not its material) that make three.js build another shader
function kind(o, g) {
  const a = g.attributes || {}, m = g.morphAttributes || {};
  return (o.isInstancedMesh ? 1 : 0) | (o.isSkinnedMesh ? 2 : 0) | (o.receiveShadow ? 4 : 0) | (a.color ? 8 : 0) | (a.tangent ? 16 : 0) | (o.instanceColor ? 32 : 0) | (a.uv1 ? 64 : 0)
    | (o.isPoints ? 128 : 0) | (o.isBatchedMesh ? 256 : 0) | (m.position ? 512 : 0) | (a.normal ? 1024 : 0) | (o.isSprite ? 2048 : 0) | (a.color && a.color.itemSize === 4 ? 4096 : 0) | (m.normal ? 8192 : 0);
}
// see-through and two-sided = three.js builds two shaders and draws everything twice. For unlit planes (glows, trails, papers, screens) that changes nothing you could see
const once = m => { if (m.isMeshBasicMaterial && m.transparent && m.side === 2 && !m.forceSinglePass) m.forceSinglePass = true; };
const book = m => { let k = known.get(m); if (!k) { known.set(m, k = new Map()); once(m); } return k; };
const programs = m => { const P = R.properties.get(m).programs; return P && P.size ? [...P.values()] : null; };
const linked = m => { const p = programs(m); return !p || p.every(x => x.isReady()); };

function pass(m, o, g) {
  const k = book(m), id = kind(o, g), s = k.get(id);
  if (s === 2) return true;
  if (s === 1) { if (!linked(m)) return false; k.set(id, 2); done++; return true; }
  if (s === undefined) { if (!k.size && programs(m) && linked(m)) { k.set(id, 2); return true; } push({ m, o, k, id }, true); }
  return false;
}
function push(q, first) { q.k.set(q.id, 0); total++; if (first) waiting.unshift(q); else waiting.push(q); }
function issue(q) {                                       // hand it to the driver, don't look at the result
  if (q.k.get(q.id) !== 0) return;
  const rt = R.getRenderTarget(), main = G.gfx?.pipe?.targets?.().main; if (main) R.setRenderTarget(main);
  try { R.compile(q.o, G.camera, G.scene); } catch (e) { console.warn('[warmup]', q.m.name || q.m.type, e.message); }
  if (main) R.setRenderTarget(rt); q.k.set(q.id, 1);
}
function issueAll(l) {                                    // the same for many: three.js looks for all lamps of the room at every call
  l = l.filter(q => q.k.get(q.id) === 0); if (!l.length) return; const each = f => { for (const q of l) f(q.o); };
  const rt = R.getRenderTarget(), main = G.gfx?.pipe?.targets?.().main; if (main) R.setRenderTarget(main);
  try { R.compile({ traverse: each, traverseVisible() {} }, G.camera, G.scene); for (const q of l) q.k.set(q.id, 1); } catch (e) { for (const q of l) issue(q); }
  if (main) R.setRenderTarget(rt);
}
function collect(root, all) {                             // [what is in view now, what is hidden or parked]
  const now = [], later = [];
  const walk = (o, vis) => {
    vis = vis && o.visible;
    if (drawable(o)) { const v = vis && o.matrixWorld.elements[13] > -15; for (const m of mats(o)) { if (!m) continue; const k = book(m), id = kind(o, o.geometry); if (k.has(id)) continue; if (!v && !all) continue; k.set(id, 0); total++; (v ? now : later).push({ m, o, k, id }); } }
    for (const c of o.children) walk(c, vis);
  };
  walk(root, true); return [now, later];
}
const nap = ms => new Promise(r => setTimeout(r, ms));

// ---- THE REHEARSAL (S9). A shader that is compiled is still not ready: the graphics driver builds the last part the moment something is really drawn,
// and pictures and shapes go to the graphics chip only then, too. So while the loading bar is up, everything the game can show is drawn once, into a
// corner of a few pixels nobody sees: the room with all that is hidden in it, both bodies, the kits of all attacks, everybody who will come through the door.
const LAYER = 29, bar = k => { try { G.progress?.(k); } catch (e) { /* only a bar */ } };
const loose = [];                                         // asked for before the room was there (G.gfx.prewarm): built with the others, in the right light
const builders = [];                                      // G.warmup.kit(() => Object3D | null): built and drawn while loading, whoever it belongs to
const films = [];                                         // G.warmup.film(() => draws something of its own): run once without drawing, so that all its shaders compile side by side, then for real
function dry(f) { const r = R.render; R.render = function (s, c) { try { return this.compile(s, c); } catch (e) { return undefined; } }; try { f(); } catch (e) { console.warn('[rehearsal] film', e.message); } finally { R.render = r; } }
let lastNap = 0; const breathe = async () => { if (performance.now() - lastNap > 40) { await nap(0); lastNap = performance.now(); } };

// tiny copies of the real targets: what the driver builds depends on their kind (colours, depth, samples), not on their size
let minis = null; const like = t => { const x = t.texture, r = new THREE.WebGLRenderTarget(16, 8, { type: x.type, format: x.format, internalFormat: x.internalFormat, colorSpace: x.colorSpace, samples: t.samples, depthBuffer: t.depthBuffer, stencilBuffer: t.stencilBuffer, generateMipmaps: false, minFilter: x.minFilter, magFilter: x.magFilter });
  if (t.depthTexture) { r.depthTexture = new THREE.DepthTexture(16, 8, t.depthTexture.type); r.depthTexture.format = t.depthTexture.format; } return r; };
function targets(cam) {
  if (minis) return minis; const pipe = G.gfx.pipe, l = [pipe.targets().main];
  if (pipe.renderFeed) { const set = R.setRenderTarget; let first = null; R.setRenderTarget = function (t, ...a) { if (t && !first) first = t; return set.call(this, t, ...a); }; try { pipe.renderFeed(new THREE.Scene(), cam, true); } catch (e) { console.warn('[rehearsal] feed', e.message); } finally { R.setRenderTarget = set; } if (first) l.push(first); }
  return minis = [...l.map(like), new THREE.WebGLRenderTarget(16, 8, { samples: 0 })];   // the last one: the opening looks at the call in his glasses, a plain 8-bit picture
}
const hid = [], lit = [], still = () => {};
function drawOnce(part, cam, ts, shadows) {
  const undo = [], set = (o, k, v) => { const w = o[k]; if (w === v) return; o[k] = v; undo.push(() => { o[k] = w; }); };
  const sm = R.shadowMap, au = sm.autoUpdate, rt = R.getRenderTarget(), ma = G.scene.matrixWorldAutoUpdate;
  try {
    for (const o of hid) o.visible = true;
    for (const o of part) {
      const g = o.geometry; o.layers.enable(LAYER); set(o, 'frustumCulled', false); if (Object.hasOwn(o, 'onBeforeRender')) set(o, 'onBeforeRender', still);
      if (o.isInstancedMesh && !o.count) set(o, 'count', 1); if (g.isInstancedBufferGeometry && !g.instanceCount) set(g, 'instanceCount', 1); if (g.drawRange.count === 0) set(g.drawRange, 'count', 3);
      for (const m of mats(o)) if (m) set(m, 'visible', true);
    }
    sm.autoUpdate = false; sm.needsUpdate = !!shadows; G.scene.matrixWorldAutoUpdate = false;
    for (const t of ts) { R.setRenderTarget(t); R.render(G.scene, cam); }
  } catch (e) { console.warn('[rehearsal]', e.message); }
  finally { G.scene.matrixWorldAutoUpdate = ma; sm.autoUpdate = au; sm.needsUpdate = false; for (const o of part) o.layers.disable(LAYER); for (const o of hid) o.visible = false; for (const f of undo.reverse()) f(); R.setRenderTarget(rt); }
}
// the graphics chip works behind the page: at most two slices are on their way at a time, so that it always has something to do and the page (and the bar) is never held up
const fence = gl => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return f; };
async function landed(gl, f) { const t = performance.now(); if (!f) return; while (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t < 1500) await nap(2); gl.deleteSync(f); }
// what the driver builds for: shader x layout of the shape x blending. One of each sort is enough for that, the others only have to get their shapes and pictures over there
function sort(o) {
  const at = o.geometry.attributes || {}; let s = (o.isInstancedMesh ? 'i' : '') + (o.isPoints ? 'p' : o.isLine ? 'l' : 'm') + (o.castShadow ? 'c' : '');
  for (const k in at) { const a = at[k]; s += k + a.itemSize + (a.normalized ? 'n' : '') + (a.isInterleavedBufferAttribute ? 'x' + a.data.stride : '') + (a.array || a.data?.array)?.constructor?.name?.[0]; }
  for (const m of mats(o)) if (m) s += '|' + (programs(m) || []).map(p => p.id).join() + '.' + m.blending + m.transparent + m.side + m.colorWrite + m.wireframe + !!m.forceSinglePass;
  return s;
}
// The work is one list, the most urgent first. While the bar is up it goes through as much of it as fits into its time, the rest follows behind the title and
// the opening, a crumb per picture (behind()), never in a fight.
let job = null, end = 0;
function plan(roots) {                                    // roots: [[object, 1 = before the title | 2 = behind it], …], the first one that names an object has it
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, .1, 400); cam.position.set(0, 3, 12); cam.lookAt(0, 1, 0); cam.updateMatrixWorld(); cam.layers.set(LAYER);
  const kinds = new Set(), had = new Set(), one = [null, [], [], []], more = [null, [], [], []];
  const take = (o, n) => { if (!drawable(o) || had.has(o)) return; had.add(o); const k = sort(o); if (kinds.has(k)) more[n].push(o); else { kinds.add(k); one[n].push(o); } };
  G.scene.traverseVisible(o => take(o, 1)); const seen = one[1].slice(); for (const [r, n] of roots) r?.traverse?.(o => take(o, n));
  const t = targets(cam), main = [t[0]], plain = [t[t.length - 1]], feed = t.length > 2 ? [t[1]] : null, L = [];
  const seg = (list, ts, cap, shadows) => { if (list.length && ts) L.push({ list, ts, cap, shadows }); };
  seg(one[1], main, 24, true); seg(more[1], main, 160, false); seg(one[1], feed, 32, false); for (const fn of films) L.push({ fn, list: [] }); seg(seen, plain, 32, false); const first = L.length;
  seg(one[2], main, 24, true); seg(more[2], main, 60, false); seg(one[2], feed, 32, false);
  return job = { cam, L, first, s: 0, i: 0, n: 8, sum: L.slice(0, first).reduce((a, q) => a + q.list.length, 0), did: 0, air: [], sizes: L.map(q => q.list.length) };
}
function slice(most) {                                    // draws the next few; how many: as many as fit into the time (ms) this computer took for the last ones
  const q = job.L[job.s]; if (!q) return false; if (q.fn) { job.s++; job.i = 0; try { q.fn(); } catch (e) { console.warn('[rehearsal] film', e.message); } job.air.push(fence(R.getContext())); return true; } const gl = R.getContext(), t = performance.now(), n = Math.min(q.cap, job.n), part = q.list.slice(job.i, job.i + n).filter(o => o.parent && o.geometry && mats(o).every(m => !m || linked(m)));
  lit.length = hid.length = 0; G.scene.traverseVisible(o => { if (o.isLight === true) lit.push(o); }); G.scene.traverse(o => { if (!o.visible && !o.isLight) hid.push(o); }); for (const o of lit) o.layers.enable(LAYER);
  try { if (part.length) drawOnce(part, job.cam, q.ts, q.shadows); } finally { for (const o of lit) o.layers.disable(LAYER); hid.length = lit.length = 0; if (q.shadows) G.gfx.shadows?.drop?.(); }
  job.air.push(fence(gl)); job.i += n; job.did += n; if (job.i >= q.list.length) { job.s++; job.i = 0; job.n = Math.max(2, job.n >> 1); }
  const ms = performance.now() - t; worst = Math.max(worst, ms); if (ms > most) job.n = Math.max(1, job.n >> 1); else if (ms < most * .4 && most > 20) job.n = Math.min(240, job.n * 2); job.sent = performance.now(); return true;
}
async function drawFirst(from, to) {
  const gl = R.getContext(); while (job.s < job.first && performance.now() < end) { if (!slice(50)) break; bar(from + (to - from) * Math.min(1, job.did / job.sum)); if (job.air.length > 2) await landed(gl, job.air.shift()); await breathe(); }
  while (job.air.length) await landed(gl, job.air.shift()); job.n = 2; G.gfx.shadows?.drop?.(); return job.s >= job.first;
}
let wait = 0, clean = null;                               // clean(): the cast goes home, whoever comes through the door now is the real one
function behind(raw) {
  const sc = G.director?.id || G.sceneNow?.id || G.sceneNow, calm = G.state === 'title' || (G.state === 'scene' && /^(intro|prejoin)/.test(String(sc)));
  if (!calm || (wait -= raw) > 0) return; const gl = R.getContext(), f = job.air[0];
  if (f) {                                                // how long did the graphics chip take for the last crumb? The game that is running goes first: smaller ones and a longer rest
    if (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED) return; gl.deleteSync(f); job.air.shift(); const ms = performance.now() - job.sent;
    if (ms > 70) { job.n = Math.max(1, job.n >> 1); wait = .1; return; } if (ms < 40) job.n = Math.min(8, job.n + 1);
  }
  const h = G.warmup.hold; if (h && performance.now() - h < 4000) return;   // somebody wants to read a picture back: no new crumb until they have it
  if (adopt(1)) return; job.n = Math.min(job.n, 8); wait = .03; const t = performance.now(); if (!slice(9)) { clean?.(); return; } D2.ms = Math.round((D2.ms || 0) + performance.now() - t); D2.n = (D2.n || 0) + 1; D2.left = job.L.slice(job.s).reduce((a, q) => a + q.list.length, 0) - job.i;
}
const D2 = {};
let worst = 0;

// somebody is built or sent away without the game hearing of it: no word, no sound, no entry in the save
function quiet(f) {
  const w = { save: G.save, state: G.state, say: G.say, sfx: G.sfx }, emit = G.bus.emit;
  try { G.save = JSON.parse(JSON.stringify(w.save)); G.state = 'fight'; G.say = G.sfx = () => null; G.bus.emit = () => {}; f(); } catch (e) { console.warn('[rehearsal]', e.message); } finally { Object.assign(G, w); G.bus.emit = emit; }
}

// every shader is asked for its inputs once, all in a row: between two pictures each question would wait for the graphics chip. And it is kept (usedTimes): whoever
// leaves again (the cast) doesn't take their shaders along
function adopt(max) { let n = 0; for (const p of R.info.programs || []) { if (p.kept || !p.isReady()) continue; p.kept = 1; p.usedTimes++; try { p.getUniforms(); p.getAttributes(); } catch (e) { /* it says so when it is drawn */ } if (++n >= max) break; } return n; }

async function compileAll(roots, from, to) {
  const all = waiting.splice(0); for (const r of roots) { const [a, b] = collect(r, true); all.push(...a, ...b); }
  for (let i = 0; i < all.length; i += 40) { issueAll(all.slice(i, i + 40)); await breathe(); }
  let left = all; const t0 = performance.now(), busy = () => (R.info.programs || []).filter(p => !p.isReady()).length;   // busy(): also the ones the faces and the films asked for
  while (performance.now() - t0 < 9000 && performance.now() < end) {
    left = left.filter(q => !linked(q.m)); const b = left.length || busy(); if (!b) break;
    bar(from + (to - from) * .8 * (1 - Math.min(1, b / Math.max(1, all.length)))); await nap(24);
  }
  while (adopt(6)) { bar(from + (to - from) * .9); await breathe(); }
  return all.length;
}

async function warm() {
  const D = (G.boot || (G.boot = {})).warm_detail = {}; let l = performance.now(); const mark = k => { const t = performance.now(); D[k] = Math.round(t - l); l = t; };
  on = true; G.scene.updateMatrixWorld(true);
  // 1 -- the kits of the attacks of both forms, and whatever else asked for it
  const box = new THREE.Group(); box.name = 'rehearsal'; box.position.y = -60; G.scene.add(box);
  const kit = f => { try { const o = f(); if (o && o.isObject3D && !o.parent) box.add(o); } catch (e) { console.warn('[rehearsal] kit', e.message); } };
  for (const o of loose.splice(0)) if (!o.parent) box.add(o);
  end = performance.now() + 9000; const kits = [...(G.warmup.kits ? G.warmup.kits() : []), ...builders]; let i = 0;
  for (const f of kits) { kit(f); bar(.62 + .06 * ++i / kits.length); await breathe(); } D.kits = kits.length; mark('build');
  // 1b -- everybody who can come through the door, as they come in (their bodies are carved on background threads, systems/people.js). Nobody speaks, nothing is counted.
  const cast = [], sets = [], before = new Set(G.scene.children); if (G.employees && !G.q?.nocast) try {
    const { createEmployee } = await import('../core/ai.js'); const t = performance.now(), n0 = Math.max(1, G.people?.left || 1);
    while (G.people?.left > 0 && performance.now() - t < 5000) { bar(.68 + .06 * (1 - G.people.left / n0)); await nap(30); } mark('carve');
    for (const d of G.employees) { quiet(() => { const e = createEmployee(G, d); cast.push(e); if (e.root && !e.root.parent) box.add(e.root); if (e.root && G.batch) sets.push(G.batch([e.root], { name: 'batches:rehearsal', mover: true })); }); await nap(0); }
  } catch (e) { console.warn('[rehearsal] cast', e.message); } D.cast = cast.length; mark('dress');
  // 1c -- the change at half health
  let change = null; try { change = await import('../cine/rehearse_change.js'); change.sharpen(G); change.props(G, box); } catch (e) { console.warn('[rehearsal] change', e.message); } mark('change');
  try { await G.lod?.warm?.([G.boss?.body?.root, ...cast.map(e => e.root)], breathe); } catch (e) { console.warn('[rehearsal] lod', e.message); } mark('lod');   // everybody's coarser lists, or the first fight builds them
  // 2 -- everything goes to the driver at once, it compiles side by side; then everything is drawn once
  const T = G.meeting?.tiles, faces = T?.warm ? (G.meeting.people?.length || 9) : 0;   // the faces in the call: everybody who will be watching has one before the title is there
  for (let f = 0; f < faces; f++) { let more = true; dry(() => { more = T.warm(); }); bar(.755 + .005 * f / faces); await breathe(); if (!more) break; } for (const f of films) { dry(f); await breathe(); } mark('faces');
  D.shaders = await compileAll([G.scene], .76, .82); mark('compile');
  for (const o of [...G.scene.children]) if (!before.has(o) && o !== box && !o.isLight) box.add(o); box.visible = false;   // nobody sees them waiting
  try {
    const B2 = G.bossBodies?.[2]?.root, os = G.room?.osworld?.group || G.room?.osworld?.root; plan([[cast[0]?.root, 1], [change?.box, 1], [B2, 1], [os, 1], [G.batches?.clip?.group, 1], [cast[1]?.root, 2], [G.scene, 2]]);
    D.sizes = job.sizes; end = Math.max(end, performance.now() + 4000); D.fits = await drawFirst(.82, .95);
  } catch (e) { console.warn('[rehearsal] draw', e.message); job = null; } mark('draw');
  for (let f = 0; faces && f < faces * 3; f++) { let more = false; try { more = T.warm(); } catch (e) { console.warn('[rehearsal] faces', e.message); } bar(.95 + .03 * f / (faces * 3)); await breathe(); if (!more) break; } await landed(R.getContext(), fence(R.getContext())); mark('films'); D.longest = Math.round(worst);
  clean = () => { clean = null; job = null; for (const b of sets) try { b.dispose(); } catch (e) { void e; } for (const e of cast) quiet(() => e.remove?.()); for (const o of [...box.children]) box.remove(o); G.scene.remove(box); D.behind = D2; };
  const spawn = G.spawnEmployee; G.spawnEmployee = i => { if (clean) clean(); return spawn(i); }; if (!job) clean();
  // 3 -- the blue wave, the reflections of the room, the passes only scenes use, then the first real picture
  try { change?.wave(G); change?.relax(G); } catch (e) { console.warn('[rehearsal] wave', e.message); } await landed(R.getContext(), fence(R.getContext())); mark('wave');
  try { const st = G.state; G.state = 'title'; G.ready = true; try { G.room?.office?.bakeEnv?.(G); } finally { G.state = st; G.ready = false; } } catch (e) { console.warn('[rehearsal] env', e.message); } await landed(R.getContext(), fence(R.getContext())); mark('env');
  try { const g = G.gfx.pipe.grade, d = g.dofAmount; g.dofAmount = .5; G.gfx.pipe.render(G.scene, G.camera, .001); g.dofAmount = d; G.gfx.pipe.render(G.scene, G.camera, .001); } catch (e) { G.err('warm', e); }
  await landed(R.getContext(), fence(R.getContext())); mark('first'); bar(1);
}

export default {
  id: 'nofreeze', order: -99,
  init(g) {
    G = g; R = G.renderer; if (G.headless || !R || !R.renderBufferDirect || !R.properties || G.q?.nowarm) return;
    rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (cam, scene, geo, mat, obj, grp) {
      if (on && scene === G.scene && !scene.overrideMaterial && !pass(mat, obj, geo)) return;
      return rbd.call(this, cam, scene, geo, mat, obj, grp);
    };
    if (G.gfx) G.gfx.warm = warm;
    // busy: a crumb is on its way to the graphics chip right now; crumbs: there are more to come; hold = performance.now(): no new one until it is 0 again (4 s at most)
    G.warmup = { hold: 0, get crumbs() { return !!job; }, get busy() { const f = job && G.ready && job.air[0], gl = f && R.getContext(); return !!f && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED; }, get pending() { return waiting.length; }, get total() { return total; }, get done() { return done; }, add(o) { if (!on) { let r = o; while (r.parent) r = r.parent; if (r !== G.scene) loose.push(r); return; } const [a, b] = collect(o, true); waiting.push(...a, ...b); }, kit(f) { builders.push(f); }, film(f) { films.push(f); }, kits: null };
  },
  late(g, dt, raw) {
    if (!on) return; if (job && G.ready) try { behind(raw || 0); } catch (e) { console.warn('[rehearsal] behind', e.message); clean?.(); }
    const calm = G.state !== 'fight'; scanT += raw || 0;
    // attack kits, employees and props that were built since: found here while they are still hidden, so their first use is ready
    if (scanT > (calm ? .6 : 2.5) && !waiting.length) { scanT = 0; const [a, b] = collect(G.scene, true); waiting.push(...a, ...b); }
    if (!waiting.length) return;
    // on the title and in scenes there is time; in a fight one or two per frame
    const t = performance.now(), max = calm ? 7 : 2.5; let n = calm ? 8 : 2;
    while (waiting.length && n-- > 0 && performance.now() - t < max) issue(waiting.shift());
  },
};
