// THE LAST BLOW. Every employee: impact frame, their badge tears off and tumbles through the lens, they burst into their own pink slip,
// what stays is a cardboard box. The last one on the ladder leaves through the window, by golden parachute. The night guard just says good night. (s82)
import * as THREE from 'three';
import { place, makeBadge, makeBox, Shards, makeParachute, makeTower, objOf, jointsOf } from './win/kit.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
const LIMP = { shL: [-1.1, .2, 1.15], shR: [-1.35, -.2, -1.0], elL: [-.7, 0, 0], elR: [-.4, 0, 0], hipL: [-.95, 0, .12], hipR: [-.35, 0, -.14], knL: [1.1, 0, 0], knR: [.5, 0, 0], head: [-.5, .2, .1], chest: [-.35, .1, 0], spine: [-.2, 0, 0] };
export function limp(e) { const j = jointsOf(e), a = {}; for (const k in LIMP) if (j[k]) a[k] = [j[k].rotation.x, j[k].rotation.y, j[k].rotation.z]; return (k, t = 0) => { for (const n in a) { const f = LIMP[n], w = Math.sin(t * 9 + n.length * 2) * .22 * k; j[n].rotation.set(mix(a[n][0], f[0] + w, k), mix(a[n][1], f[1], k), mix(a[n][2], f[2] + w * .6, k)); } }; }
/** two frames of negative: the picture itself takes the hit */
export function negative(G, S, ms = 70) { const c = G.renderer && G.renderer.domElement; if (!c) return; c.style.filter = 'invert(1) grayscale(1) contrast(1.7)'; const off = () => { c.style.filter = ''; }; setTimeout(off, ms); S.end(off); }
/** pins something in front of the lens */
const _d = V(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export function lens(G, o, x, y, z, rx = 0, ry = 0, rz = 0) { const c = G.camera; _d.set(x, y, -z).applyQuaternion(c.quaternion).add(c.position); o.position.copy(_d); _e.set(rx, ry, rz); _q.setFromEuler(_e); o.quaternion.copy(c.quaternion).multiply(_q); }

/** Is anything between the lens and what it's about? Furniture by its circle and height, as the fight's own camera measures it. 0 = a clear view. */
const _b3 = new THREE.Box3();
export function blocked(G, c, pts) {
  const A = G.arena || {}, hx = (A.hx || 18) - .7, hz = (A.hz || 13) - 1.1; let bad = 0;
  if (Math.abs(c.x) > hx) bad += 6 + Math.abs(c.x) - hx; if (Math.abs(c.z) > hz) bad += 6 + Math.abs(c.z) - hz;
  for (const s of A.solids || []) {
    if (!s || s.gone) continue; const p = s.prop && s.prop.obj ? s.prop : null; if (p && (p.broken || !p.obj.visible)) continue; const r = (s.r || 1) + .25; let top = s.fixed ? 3 : 1.7;
    if (p) { if (p._top === undefined) try { _b3.setFromObject(p.obj); p._top = isFinite(_b3.max.y) ? clamp(_b3.max.y, 0, 4.2) : 1.2; } catch (e) { p._top = 1.2; } top = p._top; }
    if (Math.hypot(c.x - s.x, c.z - s.z) < r + .5 && c.y < top + .4) { bad += 4; continue; }
    for (const q of pts) { const dx = q.x - c.x, dz = q.z - c.z, f = ((s.x - c.x) * dx + (s.z - c.z) * dz) / (dx * dx + dz * dz || 1); if (f <= 0 || f > .93) continue;
      if (Math.hypot(c.x + dx * f - s.x, c.z + dz * f - s.z) < r && c.y + (q.y - c.y) * f < top + .1) bad += 1; }
  }
  return bad;
}
/** the first of these places with a clear view, or the one with the least in the way */
export function clearest(G, list, pts) { let best = null, b = 1e9; for (const o of list) { const k = blocked(G, o.p, typeof pts === 'function' ? pts(o) : pts); if (k < b - .01) { b = k; best = o; if (!k) break; } } return best; }

/** where to look so that head and body stay in the picture, beside the badge and not behind it (bs: which side the badge is on, 1 = right) */
function keeps(G, e, bs, off = .62) {
  const J = jointsOf(e), root = objOf(e), hp = V(), hh = V(), at = (n, o) => { const q = J[n]; if (!q) return o.set(root.position.x, root.position.y + (n === 'head' ? 1.6 : .95), root.position.z); q.updateWorldMatrix(true, false); return o.setFromMatrixPosition(q.matrixWorld); };
  return () => { at('hips', hp); at('head', hh); hh.lerp(hp, .42); const sx = hh.x - G.camera.position.x, sz = hh.z - G.camera.position.z, l = Math.hypot(sx, sz) || 1; return hh.set(hh.x - sz / l * off * bs, hh.y - .05, hh.z + sx / l * off * bs); };
}
/** the ID photo is taken standing straight, hands down and empty: it's about the face (an umbrella stood in front of Kevin's) */
function portrait(T, e) {
  if (!T || !T.photo || (T.photos && T.photos[e.def.id])) return; const j = jointsOf(e), rig = e.rig || {}, was = [], off = [];
  try {
    for (const n of ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'handL', 'handR']) { const o = j[n]; if (!o || !o.rotation) continue; was.push([o, o.rotation.x, o.rotation.y, o.rotation.z]); const el = n[0] === 'e' && n[1] === 'l'; o.rotation.set(el ? -.2 : 0, 0, n === 'shL' ? .12 : n === 'shR' ? -.12 : 0); }
    for (const n of ['gripR', 'gripL']) if (rig[n] && rig[n].visible) { rig[n].visible = false; off.push(rig[n]); }
    T.photo(e);
  } catch (x) { console.warn('[photo]', x.message); }
  for (const [o, x, y, z] of was) o.rotation.set(x, y, z); for (const o of off) o.visible = true;
}
let shards, chute, tower;
export const getTower = () => tower || (tower = makeTower());
/** builds the glass, the golden parachute, the tower, a badge and a box ahead of time, so the first last blow doesn't wait for a shader */
export function warm(G) {
  const g = new THREE.Group(); g.name = 'warm:lastblow'; g.position.y = -60; g.visible = false;
  shards = shards || new Shards(560); shards.mesh.count = 1; chute = chute || makeParachute(); const bd = makeBadge({ id: 'warm', name: 'x', title: 'x' }), bx = makeBox({ id: 'warm', name: 'x' });
  g.add(shards.mesh, chute, getTower(), bd, bx); G.scene.add(g); try { G.warmup && G.warmup.add && G.warmup.add(g); } catch (e) { void e; } return g;
}

function* regular(G, S) {
  const e = S.data.emp, b = G.boss, T = G.trophies, root = objOf(e), i = S.data.index || 0, first = S.first; S.blend = .5;
  const P = e.pos.clone(); P.y = 0; let d = P.clone().sub(V(b.pos.x, 0, b.pos.z)); if (d.lengthSq() < .04) d.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)); d.normalize();
  const A = G.arena, toMid = V(-P.x, 0, -P.z).normalize(), room = clamp(Math.min(d.x > 0 ? (A.hx - P.x) / d.x : d.x < 0 ? (-A.hx - P.x) / d.x : 99, d.z > 0 ? (A.hz - P.z) / d.z : d.z < 0 ? (-A.hz - P.z) / d.z : 99), 0, 9);
  const L = Math.min(4.6, Math.max(.6, room - .6)), r = V(d.z, 0, -d.x); if (r.dot(toMid) < 0) r.negate(); const E = P.clone().addScaledVector(d, L);
  portrait(T, e); const badge = S.add(T ? T.badge(e) : makeBadge(e.def)); badge.scale.setScalar(.5); badge.visible = false;
  const go = limp(e), y0 = root.position.y, yaw = Math.atan2(-d.x, -d.z); root.rotation.order = 'YXZ';
  negative(G, S, 75); S.sfx('last_blow', { vol: 1 }); S.shake(.9, .4); G.input && G.input.rumble && G.input.rumble(1, .35);
  // the flight: very slow at first (you see their face), then real speed
  let K = 0; S.par((function* () { while (K < 1) { const k = K; root.position.set(P.x + d.x * L * k, y0 + Math.sin(Math.min(1, k * 1.12) * Math.PI) * 1.75 + k * .25, P.z + d.z * L * k); root.rotation.set(-k * 1.45, yaw, Math.sin(k * 5) * .16); go(Math.min(1, .25 + k * 2.2), S.t); yield; } })());
  // shot 1: from the boss's side, so that one sees the face of whoever flies away. Low, high, close or far by turns; the badge always comes in on the other side of the picture
  const R0 = V(-d.z, 0, d.x), v = i % 4, [ca, cb, cy, cf, cr] = [[-2.0, 2.8, 1.25, 40, -5], [-2.2, 2.5, 1.8, 40, 4], [-1.8, 2.6, 2.9, 41, 5], [-3.0, 3.6, 1.5, 31, -3]][v];
  const spots = []; for (const [m, back] of [[1, 1], [.85, .6], [1.1, .1]]) for (const sd of [-1, 1]) spots.push({ sd, p: P.clone().addScaledVector(d, ca * back).addScaledVector(R0, cb * m * sd).setY(cy) });
  const cam = clearest(G, spots, [P.clone().setY(1), P.clone().addScaledVector(d, 1.6).setY(1.6)]), bs = -cam.sd; cam.p.x = clamp(cam.p.x, -A.hx + .5, A.hx - .5); cam.p.z = clamp(cam.p.z, -A.hz + .9, A.hz - .9);
  S.shot({ p: cam.p, l: keeps(G, e, bs), fov: cf, roll: cr, to: { p: cam.p.clone().addScaledVector(d, .7).setY(cy + .75), fov: cf - 3, roll: cr * -.3 }, dur: first ? 1.15 : .8, ease: 'out', hand: .35 });
  yield* S.tw(.09, k => { K = k * .05; });
  badge.visible = true; const D1 = first ? .95 : .6; let hit = 0;
  S.tween(D1, k => { K = .05 + k * .34; }, 'lin');
  S.tween(D1, (k, q) => { const s = 1 - Math.pow(1 - Math.min(1, q * 1.5), 3); lens(G, badge, bs * mix(-.2, .15, s), mix(-.42, .085, s), mix(1.7, .5, s), mix(2.4, .06, s) + q * .1, bs * (mix(-5, -.24, s) + q * .16), bs * mix(-2.2, .12, s)); if (q > .6 && !hit) { hit = 1; badge.userData.stamp(); S.shake(.35, .2); S.sfx('stamp-slam', { vol: .9 }); } const p = hit ? Math.max(0, 1 - (q - .6) * 9) : 0; badge.scale.setScalar(.5 * (1 + p * .16)); }, 'lin');
  yield D1;
  // shot 2: from behind the chair, where the player sits. They burst into paper, the box drops.
  badge.visible = false; const bp = V(b.pos.x, 0, b.pos.z), end2 = V(P.x + d.x * L * .79, 1.6, P.z + d.z * L * .79);
  const seat2 = clearest(G, [[4.6, 2.1], [3.9, 2.7], [4.6, -2.1], [3.0, 3.3], [3.9, -2.7], [2.2, 3.7], [3.0, -3.3], [1.2, 4.0], [1.2, -4.0], [.2, 4.3], [.2, -4.3]].map(([bk, sd]) => ({ sd, p: bp.clone().addScaledVector(d, -bk).addScaledVector(R0, sd).setY(2.3) })), [end2]), c2 = seat2.p;      // he sits on the left: what the call has to say comes in on the right
  c2.x = clamp(c2.x, -A.hx + .5, A.hx - .5); c2.z = clamp(c2.z, -A.hz + .9, A.hz - .9);
  S.shot({ p: c2, l: V(E.x, 1.5, E.z), fov: 46, to: { p: c2.clone().addScaledVector(d, .8), fov: 42 }, dur: 1.2, ease: 'out', hand: .4 });
  yield* S.tw(.17, k => { K = .39 + k * .4; }, 'lin');
  K = 2; const M = root.position.clone(); M.y += .9; root.visible = false;
  T && T.slips.burst(M, first ? 110 : 90, { spread: .5, speed: 6.4, up: 5, dir: d }); G.fx.spawn('paper', M, { n: 24 }); G.fx.spawn('burst', M, { color: 0xffc0d0, size: 1.4 }); S.sfx('paper-burst', { vol: 1 }); S.shake(.5, .3);
  T && T.dropBox(e.def, clamp(E.x - d.x * .7, -A.hx + .8, A.hx - .8), clamp(E.z - d.z * .7, -A.hz + .8, A.hz - .8), M.y + .3, d.x * .8, d.z * .8);
  if (T) T.hang(e);
  const ti = S.title('ACCESS REVOKED', { sub: `${e.def.name}`, style: 'souls', low: true, dur: first ? 2.4 : 1.9, in: .1 }); S.end(() => { try { ti && ti.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); setTimeout(() => ti && ti.remove(), 170); } catch (x) { void x; } });      // it goes with the picture: the next one's name comes right after
  yield first ? 1.1 : .75;
}

function smash(G, S) { shards = shards || new Shards(560); S.add(shards.mesh); shards.smash(19, 4.5, 0, 7.2, 9, 3.0, 0, 11); S.par((function* () { while (true) { shards.update(S.dt); yield; } })()); }

// the last one on the ladder goes through the window. It's the best thing that happened to anybody today.
function* window40(G, S) {
  const e = S.data.emp, b = G.boss, T = G.trophies, root = objOf(e); S.blend = 0; S.bars(true); S.music('stop');
  portrait(T, e); const badge = S.add(T ? T.badge(e) : makeBadge(e.def)); badge.scale.setScalar(.5);
  negative(G, S, 90); S.sfx('last_blow', { vol: 1 }); G.input && G.input.rumble && G.input.rumble(1, .6);
  place(b, 7.5, 0, Math.PI / 2); const go = limp(e); root.rotation.order = 'YXZ'; let K = 0; const set = (x, y, z, rx, rz = 0) => { root.position.set(x, y, z); root.rotation.set(rx, -Math.PI / 2, rz); };
  S.end(() => { badge.visible = false; });
  // 1 · along the arm of the blow, window ahead
  S.shot({ p: [10.3, 1.2, 3.1], l: keeps(G, e, 1), fov: 38, roll: -5, to: { p: [12.2, 1.9, 2.9], roll: 2, fov: 33 }, dur: 1.5, ease: 'out', hand: .35 }); S.shake(.8, .4);      // from a step ahead of the blow: their face, not their back
  S.tween(1.25, (k, q) => { K = q; set(11.2 + q * 4.6, .35 + q * 1.5, 0, -.35 - q * .5, Math.sin(q * 4) * .1); go(Math.min(1, .3 + q * 1.6), S.t); }, 'lin'); let st = 0;
  S.tween(1.25, (k, q) => { const s = 1 - Math.pow(1 - Math.min(1, q * 1.4), 3); lens(G, badge, mix(-.6, .15, s), mix(-.5, .08, s), mix(2, .52, s), mix(2.4, .05, s), mix(-6, -.2, s), mix(-2.2, .12, s)); if (q > .58 && !st) { st = 1; badge.userData.stamp(); S.shake(.4, .25); S.sfx('stamp-slam'); } }, 'lin');
  yield 1.25; badge.visible = false;
  // 2 · outside, 40th floor
  const tw = getTower(); tw.visible = true; S.add(tw); const hideSky = outside(G, true); S.end(() => outside(G, false, hideSky));
  S.shot({ p: [29.5, 2.2, 5.5], l: () => V(Math.max(19, root.position.x), root.position.y + .9, root.position.z), fov: 44, roll: 6, to: { p: [31, .5, 6.5], roll: -7 }, dur: 2.2, ease: 'lin', hand: .6 });
  S.tween(.16, (k, q) => { set(15.8 + q * 3.2, 1.85 + q * .5, 0, -.9); go(1, S.t); }, 'lin'); yield .16;
  try { G.room.window.break(); } catch (x) { void x; } smash(G, S); S.sfx('glass_big', { vol: 1 }); S.sfx('window_smash', { vol: 1 }); S.shake(1, .7); if (T) { T.slips.wind.set(5, .6, 0); T.slips.burst(V(18, 2.5, 0), 120, { spread: 1.6, speed: 7, up: 3, dir: V(1.6, 0, 0) }); S.end(() => T.slips.wind.set(0, 0, 0)); }
  S.rate = .42; S.tween(.62, (k, q) => { set(19 + q * 7.5, 2.35 + q * 1.6 - q * q * 4.2, q * 1.2, -.9 - q * 2.2, q * .7); go(1, S.t * 1.6); }, 'lin'); yield .62; S.rate = 1;
  // 3 · straight down. And then it opens.
  const F = V(27, -8, 1.5); chute = chute || makeParachute(); S.add(chute); chute.visible = false; chute.scale.setScalar(.04);
  S.shot({ p: () => V(F.x - 1.2, F.y + 11.5, F.z + .8), l: () => V(F.x, F.y, F.z), fov: 48, roll: 0, to: { roll: 34, fov: 58 }, dur: 2.6, ease: 'lin', hand: .7 }); S.sfx('wind_fall', { vol: .8 });
  S.par((function* () { let v = 13; while (true) { v = mix(v, chute.visible ? 1.6 : 24, 1 - Math.exp(-(chute.visible ? 5 : 1.2) * S.dt)); F.y -= v * S.dt; F.x += S.dt * 1.3; F.z += S.dt * .5; const s = Math.sin(S.t * 1.3) * .13; if (!chute.visible) set(F.x, F.y, F.z, -1.5 + s, S.t * .9); else { set(F.x, F.y - 1, F.z, .1 + s, s); chute.position.set(F.x, F.y + 3.6, F.z); chute.rotation.set(s, S.t * .12, s * .7); } go(chute.visible ? .35 : 1, S.t * (chute.visible ? .3 : 1.8)); yield; } })());
  yield .72; chute.visible = true; S.sfx('chute_open', { vol: 1 }); S.shake(.5, .3);
  S.tween(.62, k => { const q = Math.max(.04, k); chute.scale.set(q, .35 + .65 * Math.min(1, q), q); }, 'back'); yield 1.15;
  // 4 · from behind him, at the edge. Gold going down into the evening.
  F.set(34, 5.4, -1.6); place(b, 15.6, .4, Math.PI / 2); T && T.slips.burst(V(14, 1, 0), 60, { spread: 3, speed: 2, up: 2.4, dir: V(1.2, 0, 0) });
  S.shot({ p: [8.6, 1.35, 1.9], l: [24, 3.6, -.6], fov: 40, to: { p: [9.6, 1.5, 1.7], l: [24, 3.1, -.6], fov: 36 }, dur: 3, ease: 'soft', hand: .3 });
  yield .85; S.say('boss', 'That was MY parachute.'); yield 2.1;
  root.visible = false; if (T) T.hang(e); S.keepFade = true; S.fade(1, .35, '#000'); yield .4; S.end(() => { S.fade(0, .6); });
}
export function outside(G, on, was) { // from out there the inside sky would stand in the way: hide what is far away
  if (on) { const l = []; for (const o of G.scene.children) if (o.visible && /sky|city|weather|cloud|backdrop/i.test(o.name || '')) { l.push(o); o.visible = false; } return l; } for (const o of was || []) o.visible = true; return null; }

// a man who was never invited, and never missed a shift
function* guard(G, S) {
  const e = S.data.emp, b = G.boss, T = G.trophies, root = objOf(e), N = (e.rig && e.rig.night) || {}, j = jointsOf(e); S.blend = 0; S.bars(true); S.music('stop'); S.canSkip = true;
  S.sfx('last_blow_soft', { vol: .8 }); S.fade(1, 0, '#000'); if (b.phase !== 1) try { b.setPhase(1); } catch (x) { console.error(x); } try { const w = G.room.osworld; if (w && w.k > 0) { w.set(0); w.heal(); } } catch (x) { void x; } S.fade(0, .5);
  place(b, 0, -1.5, 0); place(e, 0, 4.2, Math.PI); root.rotation.order = 'YXZ'; const base = {}; for (const k in j) if (j[k].rotation) { j[k].rotation.set(0, 0, 0); base[k] = 1; } if (j.hips && e.anim && e.anim.hipRest) j.hips.position.copy(e.anim.hipRest);      // upright, whatever pose the last blow caught him in
  const arms = (a, c = .12) => { j.shL && j.shL.rotation.set(a, 0, c); j.shR && j.shR.rotation.set(a, 0, -c); j.elL && j.elL.rotation.set(-.25, 0, 0); j.elR && j.elR.rotation.set(-.25, 0, 0); }; arms(.05);
  const face = T && T.photo(e);      // for his badge, before he lowers his head
  j.chest && (j.chest.rotation.x = .42); j.head && (j.head.rotation.x = .35);
  // the torch falls and rolls, its light looks for something on the carpet
  const fake = N.torch && N.torch.group ? N.torch.group.clone(true) : new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .34, 14), new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: .8, roughness: .3 })); if (N.torch) { N.torch.group.visible = false; S.end(() => { N.torch.group.visible = true; }); } S.add(fake);
  const [pool, beam] = light(); S.add(pool); S.add(beam); const TP = V(1.5, .09, 3.0); let ang = 2.2; const aim = () => { fake.position.copy(TP); fake.rotation.set(Math.PI / 2, 0, -ang + Math.PI / 2, 'YXZ'); beam.position.copy(TP); beam.rotation.set(0, ang, 0); pool.position.set(TP.x + Math.sin(ang) * 1.9, .012, TP.z + Math.cos(ang) * 1.9); pool.rotation.set(-Math.PI / 2, 0, ang); };
  const doug = S.add(makeBadge({ id: 'nightguard', name: 'DOUG', title: 'Night security · 40 years' }, face)); doug.scale.setScalar(1.5); doug.rotation.set(-Math.PI / 2, 0, .5); doug.position.set(.28, .03, 1.72); aim();
  S.shot({ p: [2.6, .22, 1.2], l: [.4, .25, 2.4], fov: 38, to: { p: [2.2, .2, .9], l: [.35, .12, 1.9] }, dur: 2.6, ease: 'soft', hand: .3 }); S.sfx('torch_drop', { vol: .9 });
  S.tween(1.9, k => { ang = 2.2 + k * 1.72; TP.x = 1.5 + Math.sin(k * 3) * .12; aim(); }, 'inOut'); yield 2.3;
  // the badge. It was on his chest the whole time.
  beam.visible = false;      // seen from above it only bleaches the card
  S.shot({ p: [.6, 1.05, 2.33], l: [.424, .03, 1.98], fov: 30, roll: 8, to: { p: [.56, .84, 2.28], roll: 3 }, dur: 2.2, ease: 'out', hand: .3 }); yield 1.7;      // the card hangs below its strap: look at the card, his name is on it
  beam.visible = true;
  S.shot({ p: [-1.5, 2.5, -4.2], l: [0, 1.75, 4.2], fov: 32, to: { p: [-1.25, 2.45, -3.6] }, dur: 5, ease: 'soft', hand: .3 });
  S.say('boss', 'You... work here?'); S.tween(1, k => { j.chest && (j.chest.rotation.x = .42 - k * .4); j.head && (j.head.rotation.x = .35 - k * .33); }); yield 1.7;
  S.shot({ p: [.9, 1.75, 2.0], l: [0, 1.62, 4.2], fov: 27, to: { p: [.7, 1.72, 2.3] }, dur: 3.4, ease: 'soft', hand: .35 }); yield .25; S.say(e, 'You never asked my name.', { name: 'Doug' }); yield 1.95;
  S.say(e, 'Good night, sir.', { name: 'Doug' }); S.tween(.5, k => { j.shR && j.shR.rotation.set(-2.2 * k, 0, -.35 * k); j.elR && j.elR.rotation.set(-1.5 * k, 0, 0); }); yield 1.35;
  // he walks to the lift like every night
  S.shot({ p: [2.3, 1.55, -6], l: [-1.2, 1.75, 8], fov: 30, to: { p: [2.5, 1.7, -7], fov: 27 }, dur: 5, ease: 'soft', hand: .25 }); /* from the side: straight behind the chair, the boss hid him */ root.rotation.set(0, 0, 0); S.sfx('steps_away', { vol: .7 });
  S.tween(3.6, (k, q) => { const w = q * 3.6 * 5.2; root.position.set(0, Math.abs(Math.sin(w)) * .03, 4.2 + q * 7.8); arms(0); j.shL.rotation.x = Math.sin(w) * .4; j.shR.rotation.x = -Math.sin(w) * .4; j.hipL && (j.hipL.rotation.x = -Math.sin(w) * .45); j.hipR && (j.hipR.rotation.x = Math.sin(w) * .45); j.knL && (j.knL.rotation.x = Math.max(0, Math.cos(w)) * .7); j.knR && (j.knR.rotation.x = Math.max(0, -Math.cos(w)) * .7); }, 'lin');
  yield 2.7; S.fade(1, .8, '#000'); S.keepFade = true; yield .9; root.visible = false; if (T) T.hang(e);
}
let glow; function light() { if (!glow) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,240,205,1)'); g.addColorStop(.5, 'rgba(255,226,170,.55)'); g.addColorStop(1, 'rgba(255,210,140,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); glow = new THREE.CanvasTexture(c); }
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3.6), new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(1.6, 1.4, 1) }));
  const bg = new THREE.ConeGeometry(.62, 3.4, 28, 1, true); bg.translate(0, -1.7, 0); bg.rotateX(-Math.PI / 2); const beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float k;void main(){k=clamp(position.z/3.4,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float k;void main(){gl_FragColor=vec4(vec3(1.,.88,.62)*.2*pow(1.-k,1.6),1.);}' })); return [pool, beam]; }

export default {
  id: 'kill',
  canSkip: (G, d) => !!(d && d.emp && G.save.seen && G.save.seen.kill),
  * run(G, S) {
    const e = S.data.emp; if (!e || !objOf(e)) return; const id = e.def.id, fin = id === 'nightguard' || e.def.finale;
    try { G.boss.stopAttack && G.boss.stopAttack('kill'); } catch (x) { void x; }
    try { G.post && G.post.fx.radial(.5, .5, .3, .15); } catch (x) { void x; }      // the blow jolts the lens for a moment only: whoever flies away here has a face, and it's sharp
    if (fin) yield* guard(G, S);
    else if (e.peaceful) { S.keepFade = true; S.fade(1, .55, '#000'); yield .7; const r = objOf(e); if (r) r.visible = false; if (G.trophies) G.trophies.hang(e); S.end(() => S.fade(0, .5)); }      // it's five o'clock: nobody hits anybody, they just go home
    else if (S.data.last && !G.practice) yield* window40(G, S); else yield* regular(G, S);
  },
  skip(G) { const e = G.emp, T = G.trophies, D = G.director; if (D) { D.fadeTo = 0; D.fadeSp = 3; } if (!e) return; const r = objOf(e); if (r) r.visible = false; if (T) { T.hang(e); if (!e.peaceful && !T.boxes.some(b => b.def.id === e.def.id) && e.def.id !== 'nightguard') T.dropBox(e.def, clamp(e.pos.x, -15, 15), clamp(e.pos.z, -11, 11), .4); } },
};
