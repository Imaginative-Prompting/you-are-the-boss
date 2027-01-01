// NO FREEZES (S99). Compiling a shader the moment it is first seen stops the whole game, and a hundred of them one by one is what a loading
// screen is made of. Here nobody ever waits for one:
//   · at the start everything the title shows is handed to the driver at once (it compiles in parallel), and only that is waited for
//   · everything else in the scene, hidden or parked under the floor, follows in the background, a few per frame
//   · whatever turns up later is left out of the picture for the few frames its shader takes, instead of holding the picture up
// G.warmup = {pending, ready, add(obj)}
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

async function warm() {
  const t0 = performance.now(); on = true; G.scene.updateMatrixWorld(true);
  const [now, later] = collect(G.scene, true);
  let t = performance.now(); for (const q of now) { issue(q); if (performance.now() - t > 14) { await nap(0); t = performance.now(); } }
  const t1 = performance.now(); let left = now;
  while (left.length && performance.now() - t0 < 9000) { left = left.filter(q => !linked(q.m)); if (left.length) await nap(24); }
  waiting.push(...later); const t2 = performance.now();
  try { G.gfx.pipe ? G.gfx.pipe.render(G.scene, G.camera, .001) : R.render(G.scene, G.camera); } catch (e) { G.err('warm', e); }
  (G.boot || (G.boot = {})).warm_detail = { title: now.length, later: later.length, issue: Math.round(t1 - t0), link: Math.round(t2 - t1), first: Math.round(performance.now() - t2), late: left.length };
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
    G.warmup = { get pending() { return waiting.length; }, get total() { return total; }, get done() { return done; }, add(o) { const [a, b] = collect(o, true); waiting.push(...a, ...b); } };
  },
  late(g, dt, raw) {
    if (!on) return;
    const calm = G.state !== 'fight'; scanT += raw || 0;
    // attack kits, employees and props that were built since: found here while they are still hidden, so their first use is ready
    if (scanT > (calm ? .6 : 2.5) && !waiting.length) { scanT = 0; const [a, b] = collect(G.scene, true); waiting.push(...a, ...b); }
    if (!waiting.length) return;
    // on the title and in scenes there is time; in a fight one or two per frame
    const t = performance.now(), max = calm ? 7 : 2.5; let n = calm ? 8 : 2;
    while (waiting.length && n-- > 0 && performance.now() - t < max) issue(waiting.shift());
  },
};
