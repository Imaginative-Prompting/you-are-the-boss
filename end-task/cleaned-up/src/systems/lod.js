// LEVEL OF DETAIL BY PIXEL (s12). The boss man is 160,000 triangles, an employee 80,000, and every frame draws them into the picture, the shadow and the
// call's live camera. Most of these triangles are smaller than one pixel. Here vertices that lie closer together than a pixel become ONE: the same
// vertices, materials, bones and normals, only a shorter list of triangles. Which list is used follows from how big a pixel is at that distance, so
// nobody can see it. The shadow has pixels of 2 cm and always takes a coarse list.
//   G.lod.begin(camera, heightInPixels) … render … G.lod.end()      main picture and live camera do that by themselves
//   G.lod.add(root) looks for big meshes below root (boss and employees are found by themselves) · G.lod.flush() builds everything now · G.lod.stats()
import * as THREE from 'three';

const STEPS = [.003, .0048, .0077, .0123, .021], DARK = .03, MIN = 1200;       // metres in the world; DARK: for the shadow (the thin parts of chair and gear, session 7's batches: .012, or their shadow gets holes)
const ERR = 1.2;                                                               // pixels between two vertices that become one: nothing moves by more than half of that
let K = new Int32Array(0), mask = 0;
const table = n => { let c = 1024; while (c < n * 2) c *= 2; if (K.length < c) K = new Int32Array(c); K.fill(-1, 0, c); mask = c - 1; };
const mix = (a, b, c) => { let h = Math.imul(a, 0x9E3779B1), q = Math.imul(b, 0x85EBCA77); h ^= (q << 13) | (q >>> 19); q = Math.imul(c, 0xC2B2AE3D); h ^= (q << 7) | (q >>> 25); h ^= h >>> 16; h = Math.imul(h, 0x7FEB352D); h ^= h >>> 15; return h & 0x7fffffff; };

// one list of triangles in which everything closer than eps (local units) is one vertex. No vertex is moved or made: the one nearest to the middle stands for all
const seq = n => { const a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; return a; }, list = geo => geo.index ? geo.index.array : seq(geo.attributes.position.count), size = geo => geo.index ? geo.index.count : geo.attributes.position.count;
export function cluster(geo, eps, src = list(geo), piece = null, size1 = null) {   // piece/size1: a batch, every piece in its own coordinates and size
  const p = geo.attributes.position, nr = geo.attributes.normal, uv = geo.attributes.uv, N = p.count, P = p.array, S = p.itemSize, NA = nr?.array, NS = nr?.itemSize || 3, U = uv?.array, US = uv?.itemSize || 2, inv = 1 / eps;
  // seams: vertices at exactly the same place (another uv, another normal) must go to the same place again, or the skin tears
  let dup = geo.userData._dup, part = geo.userData._part;
  if (!dup) {
    dup = geo.userData._dup = new Uint8Array(N); table(N); part = geo.userData._part = seq(N); const find = i => { while (part[i] !== i) i = part[i] = part[part[i]]; return i; };
    for (let i = 0; i < N; i++) { const x = P[i * S], y = P[i * S + 1], z = P[i * S + 2]; let h = mix(Math.round(x * 1e5), Math.round(y * 1e5), Math.round(z * 1e5)) & mask; for (;;) { const q = K[h]; if (q < 0) { K[h] = i; break; } if (P[q * S] === x && P[q * S + 1] === y && P[q * S + 2] === z) { dup[i] = dup[q] = 1; part[find(i)] = find(q); break; } h = (h + 1) & mask; } }
    for (let i = 0; i < src.length; i += 3) { const a = find(src[i]); part[find(src[i + 1])] = a; part[find(src[i + 2])] = find(a); } for (let i = 0; i < N; i++) part[i] = find(i);   // what hangs together
  }
  const space = new Int32Array(N), group = new Int32Array(N), X = new Int32Array(N), Y = new Int32Array(N), Z = new Int32Array(N), T = new Int32Array(N), sum = [], n = [], first = [], gf = []; let ns = 0, ng = 0;
  table(N);
  for (let i = 0; i < N; i++) {
    const o = piece ? piece[i * 4] : 0, f0 = size1 ? inv * size1[o] : inv, x = X[i] = Math.round(P[i * S] * f0) + o * 100003, y = Y[i] = Math.round(P[i * S + 1] * f0), z = Z[i] = Math.round(P[i * S + 2] * f0); let h = mix(x, y, z) & mask;
    for (;;) { const q = K[h]; if (q < 0) { K[h] = ns; first.push(i); sum.push(0, 0, 0); n.push(0); space[i] = ns++; break; } const f = first[q]; if (X[f] === x && Y[f] === y && Z[f] === z) { space[i] = q; break; } h = (h + 1) & mask; }
    const s = space[i], w = dup[i] ? 1 : 1e-3; sum[s * 3] += P[i * S] * w; sum[s * 3 + 1] += P[i * S + 1] * w; sum[s * 3 + 2] += P[i * S + 2] * w; n[s] += w;
  }
  // two sides of a thin cloth and the two ends of a texture stay apart
  table(N);
  for (let i = 0; i < N; i++) {
    const t = T[i] = (NA ? (NA[i * NS] < 0 ? 1 : 0) | (NA[i * NS + 1] < 0 ? 2 : 0) | (NA[i * NS + 2] < 0 ? 4 : 0) : 0) | (U ? ((Math.round(U[i * US] * 1.5) & 255) << 3) | ((Math.round(U[i * US + 1] * 1.5) & 255) << 11) : 0), s = space[i]; let h = mix(s, t, 7) & mask;
    for (;;) { const q = K[h]; if (q < 0) { K[h] = ng; gf.push(i); group[i] = ng++; break; } const f = gf[q]; if (space[f] === s && T[f] === t) { group[i] = q; break; } h = (h + 1) & mask; }
  }
  const rep = new Int32Array(ng).fill(-1), best = new Float32Array(ng).fill(Infinity);
  for (let i = 0; i < N; i++) { const g = group[i], s = space[i], a = P[i * S] - sum[s * 3] / n[s], b = P[i * S + 1] - sum[s * 3 + 1] / n[s], c = P[i * S + 2] - sum[s * 3 + 2] / n[s], d = (a * a + b * b + c * c) * (dup[i] ? 1e-4 : 1); if (d < best[g]) { best[g] = d; rep[g] = i; } }
  // a shaft, a wire, a frame thinner than a pixel would fall in on itself and be gone: whatever loses more than a fifth of its skin stays as it is
  const was = new Float64Array(N), now = new Float64Array(N), area = (a, b, c) => { a *= S; b *= S; c *= S; const x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2], j = y * w - z * v, k = z * u - x * w, l = x * v - y * u; return Math.sqrt(j * j + k * k + l * l); };
  for (let i = 0; i < src.length; i += 3) { const q = part[src[i]]; was[q] += area(src[i], src[i + 1], src[i + 2]); now[q] += area(rep[group[src[i]]], rep[group[src[i + 1]]], rep[group[src[i + 2]]]); }
  const out = new (N > 65535 ? Uint32Array : Uint16Array)(src.length); let m = 0;
  for (let i = 0; i < src.length; i += 3) { const q = part[src[i]], thin = now[q] < was[q] * .8, a = thin ? src[i] : rep[group[src[i]]], b = thin ? src[i + 1] : rep[group[src[i + 1]]], c = thin ? src[i + 2] : rep[group[src[i + 2]]]; if (a === b || b === c || a === c) continue; out[m] = a; out[m + 1] = b; out[m + 2] = c; m += 3; }
  return out.slice(0, m);
}
// the boss's hair: strands of 8 rings with 4 corners. Coarser = without the underside (it lies on the next strand), then fewer rings, then a flat ribbon
const RINGS = [[0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 3, 5, 7], [0, 2, 5, 7], [0, 2, 4, 7], [0, 3, 7]];
function strands(geo, level) {
  const n = geo.attributes.position.count / 32, R = RINGS[level], C = level < 3 ? [0, 1, 2] : [0, 2], out = [];
  for (let s = 0; s < n; s++) for (let i = 1; i < R.length; i++) for (let c = 1; c < C.length; c++) { const a = s * 32 + R[i - 1] * 4 + C[c - 1], e = s * 32 + R[i - 1] * 4 + C[c], A = s * 32 + R[i] * 4 + C[c - 1], E = s * 32 + R[i] * 4 + C[c]; out.push(a, e, A, e, E, A); }
  return n * 32 > 65535 ? new Uint32Array(out) : new Uint16Array(out);
}

let G = null, on = true, depth = 0, live = null; const items = new Set(), faces = new WeakMap(), books = new WeakMap(), jobs = [], swapped = [];
// the lists of one geometry, shared by everybody who wears it
function bookOf(geo, scale, hair, batch) {
  let b = books.get(geo); if (b) return b;
  b = { geo, levels: STEPS.map(() => null), done: 0, shadow: null, index: geo.index, tris: size(geo) / 3, last: size(geo) }; books.set(geo, b);
  const morph = !!geo.morphAttributes?.position?.length, piece = batch ? geo.attributes.skinIndex.array : null, size1 = batch ? batch.src.map(q => (q.mesh.matrixWorld.getMaxScaleOnAxis() || 1) * Math.min(Math.abs(q.ix), Math.abs(q.iy), Math.abs(q.iz))) : null;
  const thin = (eps, l) => hair ? strands(geo, l) : cluster(geo, eps / scale, undefined, piece, size1);
  // the shadow first: it saves the most
  const job = f => { f.book = b; jobs.push(f); };
  job(() => { const ix = thin(batch ? .012 : DARK, 3); if (ix.length < b.last * .9) b.shadow = new THREE.BufferAttribute(ix, 1); });
  for (let l = 0; l < STEPS.length; l++) job(() => {
    const ix = thin(STEPS[l], l); b.done++;
    if (ix.length > b.last * .9) { b.levels[l] = l ? b.levels[l - 1] : null; return; }
    const at = new THREE.BufferAttribute(ix, 1); b.last = ix.length;
    if (morph) { b.levels[l] = { index: at }; return; }                       // a face with expressions keeps its geometry (its shapes would be uploaded again), only the list changes
    const g = new THREE.BufferGeometry(); g.attributes = geo.attributes; g.setIndex(at); g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; g.userData = geo.userData; b.levels[l] = { index: at, geo: g };
  });
  geo.addEventListener('dispose', () => { for (const l of new Set(b.levels)) l?.geo?.dispose(); });
  return b;
}
const heavy = o => o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.geometry?.attributes?.position && size(o.geometry) >= MIN * 3 && !o.geometry.attributes.position.isInterleavedBufferAttribute && o.geometry.attributes.position.usage !== THREE.DynamicDrawUsage && !o.geometry.groups.length && (o.isSkinnedMesh || o.userData.lod || o.name === 'hair' || o.name === 'face' || !o.geometry.index) && !Object.hasOwn(o.layers, 'test');   // 'test': session 7's batch draws it
function add(root, set = items) {
  if (!root) return; const have = new Set(); for (const i of set) have.add(i.mesh);
  root.updateWorldMatrix(true, true);
  root.traverse(o => {
    if (have.has(o) || !heavy(o)) return;
    const s = o.userData.batch ? 1 : o.matrixWorld.getMaxScaleOnAxis() || 1, vn = o.geometry.attributes.position.count, hair = o.name === 'hair' && vn % 32 === 0 && o.geometry.index?.count === vn / 32 * 7 * 4 * 6;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const it = { mesh: o, root, base: o.geometry, book: bookOf(o.geometry, s, hair, o.userData.batch), lv: -1, now: null, keep: null, sc: s, metal: (o.material.metalness || 0) > .5 };   // metal mirrors with every normal it has: a coarser star base turns white and fat, so only its shadow is coarser
     set.add(it); o.userData.lod = 1;
    if (o.userData.lodHook) { o.userData.lodHook.it = it; return; }
    const hook = { it }; Object.defineProperty(o.userData, 'lodHook', { value: hook, configurable: true }); /* not listed: whoever clones the mesh copies userData as JSON, and this one runs in a circle */ const b0 = o.onBeforeShadow, a0 = o.onAfterShadow;
    o.onBeforeShadow = function (r, ob, c, sc, geo, dm, gr) { b0.call(this, r, ob, c, sc, geo, dm, gr); const q = hook.it; if (on && q.book.shadow && (geo === q.base || (q.now && q.now.geo === geo))) { q.keep = { i: geo.index }; geo.index = q.book.shadow; } };
    o.onAfterShadow = function (r, ob, c, sc, geo, dm, gr) { const q = hook.it; if (q.keep) { geo.index = q.keep.i; q.keep = null; } a0.call(this, r, ob, c, sc, geo, dm, gr); };
  });
}
function begin(cam, height, set = items) {
  if (!on || depth++) return; live = set;
  const W = cam !== G.camera && set === items && G.room?.osworld; if (W && W.small && W.group.visible) for (const [m, g] of W.small) { swapped.push(m, m.geometry); m.geometry = g; }   // the blue world in the live picture
  const k = 2 * Math.tan((cam.fov || 50) * Math.PI / 360) / (cam.zoom || 1) / Math.max(1, height), e = cam.matrixWorld.elements, main = cam === G.camera;
  for (const it of set) {
    const m = it.mesh, g = m.geometry; if (g !== it.base) { set.delete(it); continue; } if (it.metal) continue;                                       // somebody gave it another body
    const s = it.base.boundingSphere, q = m.isSkinnedMesh && m.skeleton?.bones[0] ? m.skeleton.bones[0].matrixWorld.elements : m.matrixWorld.elements;
    const d = Math.max(.05, Math.hypot(q[12] - e[12], q[13] - e[13], q[14] - e[14]) - (m.userData.batch ? 1.1 : Math.min(1.1, s.radius * it.sc * .6))), want = d * k * ERR;
    let l = -1; while (l + 1 < STEPS.length && STEPS[l + 1] * (main && l + 1 > it.lv ? 1.08 : 1) <= want) l++; if (main) it.lv = l;      // 8 % of play, so that it never flips to and fro
    const L = l < 0 ? null : it.book.levels[Math.min(l, it.book.done - 1)]; if (!L) continue;
    it.now = L; if (L.geo) m.geometry = L.geo; else g.index = L.index;
  }
}
function end() {
  if (!depth) return; depth--; if (depth) return; while (swapped.length) { const g = swapped.pop(); swapped.pop().geometry = g; }
  for (const it of live) if (it.now) { if (it.now.geo) { if (it.mesh.geometry === it.now.geo) it.mesh.geometry = it.base; } else it.base.index = it.book.index; it.now = null; }
}
// ms: how long it may take now. mine: only for those who are in the room
function flush(ms = 1e9, mine = false) {
  if (!jobs.length) return 0; const t = performance.now(), now = mine ? new Set([...items].map(i => i.book)) : null;
  for (let i = 0; i < jobs.length && performance.now() - t < ms;) { if (now && !now.has(jobs[i].book)) { i++; continue; } const [f] = jobs.splice(i, 1); try { f(); } catch (e) { G?.err?.('lod', e); } }
  return jobs.length;
}
// while the game is loading (session 9's rehearsal calls it with the boss, Kevin and all the others): the first two at once, the others behind title and opening
async function warm(roots, pause) {
  const [boss, first, ...rest] = roots; for (const r of [boss, first]) if (r) { try { add(r, new Set()); } catch (e) { G?.err?.('lod', e); } while (flush(12)) await pause(); }
  for (const r of rest) if (r) { try { add(r, new Set()); } catch (e) { G?.err?.('lod', e); } await pause(); }
}

// a face in the call shows head and shoulders: hands, legs and shoes that hang below the picture need not be drawn into it
const PART = { handL: 'handL', handR: 'handR', legs: 'hips', shoes: 'knL' }, gone = [], at = new THREE.Vector3();
function outside(cam, set) {
  cam.updateMatrixWorld(); for (const it of set) { const m = it.mesh, n = PART[m.name]; if (!n || !m.visible || !m.skeleton) continue; it.bone ??= m.skeleton.bones.find(b => b.name === n) || null; if (!it.bone) continue;
    at.setFromMatrixPosition(it.bone.matrixWorld).project(cam); if (at.y < -1.55 || Math.abs(at.x) > 1.6) { m.visible = false; gone.push(m); } }
}
let boss = null, emp = null, scan = 0, wrapped = false;
export default {
  id: 'lod', order: 99,
  init(g) {
    G = g; if (typeof document === 'undefined' || G.headless) return;
    G.lod = { add, begin, end, flush, warm, items, get on() { return on; }, set on(k) { while (depth) end(); on = !!k; }, stats: () => [...items].map(i => [i.mesh.name, i.book.tris, 'L' + i.lv, i.book.levels.map(l => l ? l.index.count / 3 : 0).join('/'), 'S' + (i.book.shadow ? i.book.shadow.count / 3 : 0)].join(' ')) };
    G.bus.on('livecamBefore', c => { if (c?.isCamera) begin(c, 360); }); G.bus.on('livecamAfter', end);
    G.bus.on('tileBefore', d => { if (!d?.root || !d.cam) return; let f = faces.get(d.root); if (!f) faces.set(d.root, f = new Set()); if (!f.t || performance.now() - f.t > 4000) { f.t = performance.now(); add(d.root, f); } begin(d.cam, d.h || 180, f); outside(d.cam, f); }); G.bus.on('tileAfter', () => { while (gone.length) gone.pop().visible = true; end(); });   // the faces in the call
  },
  late(g, dt, raw) {
    if (!G?.lod) return;
    if (!wrapped && G.gfx?.render) { wrapped = true; const r0 = G.gfx.render; G.gfx.render = d => { let h = innerHeight; try { h = G.gfx.pipe?.targets?.().main?.height || h; } catch { /* as big as the window */ } while (depth) end(); begin(G.camera, h); try { r0(d); } finally { end(); } }; }
    const b = G.boss?.body?.root || G.boss?.root, e = G.emp?.rig?.root; scan -= raw ?? dt; const movers = G.batches?.list;
    if (b !== boss || e !== emp || scan < 0) { scan = 1; boss = b; emp = e; for (const it of items) if (!it.mesh.parent || (it.root !== b && it.root !== e && !it.root.isMover)) items.delete(it); add(b); add(e); if (movers) for (const l of movers) for (const m of l.meshes) if (m.userData.mover && m.parent) { m.isMover = true; add(m); } }
    if (jobs.length && G.state !== 'fight') { const t = performance.now(); flush(4, true); const rest = 4 - (performance.now() - t); if (rest > 0) flush(rest); }   // never in a fight (until then the full shape is drawn); first those who are in the room, then everybody else
  },
};
