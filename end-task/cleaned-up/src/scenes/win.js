// THE ENDING. He won. Nobody moves any more, so the motion sensors think nobody is there. (s82)
// 1 the room without them · 2 'Any questions?' · 3 the lights give up on him, row by row, he waves them back · 4 'You're the only one here.' · 5 one lit window in a dark tower · 6 a paperclip
import * as THREE from 'three';
import { place, jointsOf, objOf } from './win/kit.js';
import { getTower, outside } from './kill.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k;
const rows = (G, v) => { const n = G.room && G.room.lightRows || 0; for (let i = 0; i < n; i++) try { G.room.lightRow(i, v); } catch (e) { void e; } };

/** takes the light out of the whole room, not only out of the panels. Works on top of whatever the look department sets each frame. */
function dimmer(G) {
  const L = [], sc = G.scene, wall = G.room?.office?.lights?.screen; sc.traverse(o => { if (o.isLight) L.push({ o, b: o.intensity, s: o.intensity, c: o === wall ? .1 : .88 }); });      /* the call goes on shining: it's all the light he has left */ let eb = sc.environmentIntensity ?? 1, es = eb;
  const D = { k: 0, goal: 0, apply(dt) { D.k += (D.goal - D.k) * Math.min(1, dt * 18); for (const l of L) { if (Math.abs(l.o.intensity - l.s) > 1e-5) l.b = l.o.intensity; l.s = l.o.intensity = l.b * (1 - l.c * D.k); } if (Math.abs((sc.environmentIntensity ?? 1) - es) > 1e-5) eb = sc.environmentIntensity; es = sc.environmentIntensity = eb * (1 - .78 * D.k); },
    off() { for (const l of L) l.o.intensity = l.b; sc.environmentIntensity = eb; } }; return D;
}

/** the ordinary, desk-sized one. It has been watching. */
function littleClip() {
  const o = new THREE.Group(), P = [[.0, .0, 0], [0, .1, 0], [.012, .125, 0], [.036, .13, 0], [.05, .11, 0], [.05, .02, 0], [.042, .002, 0], [.024, .0, 0], [.013, .014, 0], [.013, .092, 0], [.02, .102, 0], [.03, .102, 0], [.037, .092, 0], [.037, .035, 0]].map(p => V(p[0] - .025, p[1], p[2]));
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe9eef6, metalness: 1, roughness: .12, emissive: 0x2b49a8, emissiveIntensity: .25 });
  const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'catmullrom', .35), 140, .0036, 12), chrome); w.castShadow = true; o.add(w);
  const eyes = o.userData.eyes = new THREE.Group();
  const W = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .12, emissive: 0xffffff, emissiveIntensity: .35 }), K = new THREE.MeshStandardMaterial({ color: 0x05060a, roughness: .05 }), D = new THREE.MeshStandardMaterial({ color: 0x15181f, roughness: .4 });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(.0125, 24, 16), W); e.position.set(s * .0145, 0, .006); e.scale.z = .5;
    const p = new THREE.Mesh(new THREE.SphereGeometry(.0058, 16, 12), K); p.position.set(s * .0145, 0, .0112); p.scale.z = .45;
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(.0016, .016, 4, 8), D); b.position.set(s * .0155, .0185, .008); b.rotation.z = Math.PI / 2 + s * .22; eyes.add(e, p, b);
  }
  eyes.position.set(0, .1, .004); o.add(eyes); return o;
}

function* ending(G, S) {
  const b = G.boss, T = G.trophies, first = S.first; S.bars(true); S.blend = 0; S.keepFade = true; S.fade(1, 0, '#000');
  if (b.phase !== 1) try { b.setPhase(1); } catch (e) { console.error(e); }
  G.despawn && G.despawn(); S.music('stop'); rows(G, 1); try { G.audio && G.audio.setSpace && G.audio.setSpace('empty'); } catch (e) { void e; }
  const body = b.rig || {}, j = jointsOf(b.rig); let yaw = Math.PI, X = 0, Z = 3.4;
  const put = () => { b.yaw = yaw; b.pos.set(X, 0, Z); b.vel.x = b.vel.z = 0; if (b.seatYaw !== undefined) b.seatYaw = b.heading = yaw; const o = objOf(b) || body.root; if (o) { o.position.set(X, 0, Z); o.rotation.set(0, yaw, 0); } }; put();
  const pose = (p, t) => { try { body.pose && body.pose(p, t); } catch (e) { void e; } };
  const own = {}, dim = dimmer(G); S.end(() => dim.off()); try { G.look && G.look.setTime && G.look.setTime(1); } catch (e) { void e; }
  S.par((function* () { while (true) { dim.apply(S.dt); put(); try { body.update && body.update(S.dt, S.t); } catch (e) { void e; } for (const k in own) if (j[k]) { const q = own[k], r = j[k].rotation; r.set(mix(r.x, q[0], q[3]), mix(r.y, q[1], q[3]), mix(r.z, q[2], q[3])); } yield; } })());
  // no boxes in the room (a test, or a very clean run)? then the ones he remembers
  if (T && T.boxes.length < 4) for (const [i, d] of (G.employees || []).slice(0, 8).entries()) if (!T.boxes.some(q => q.def.id === d.id)) { const a = i * 2.4, o = T.dropBox(d, Math.cos(a) * (4 + i * 1.1), Math.sin(a) * (3.4 + i * .7), 0); o.vy = 0; }
  if (T) { T.slips.wind.set(.5, 0, .1); if (T.slips.n < 60) T.slips.burst(V(6, 2, 0), 150, { spread: 7, speed: 3, up: .4 }); S.end(() => T.slips.wind.set(0, 0, 0)); }
  pose('idle', .01); own.head = [.22, 0, 0, .7]; S.fade(0, 1.4);

  // 1 · high and wide: a man, a chair, the boxes. He rolls towards the only thing that's still on.
  S.sfx('empty_office', { vol: .7 });
  S.shot({ p: [9.5, 7.6, 11.6], l: [0, .8, -1], fov: 46, to: { p: [7.2, 6.6, 10.4], l: [0, 1, -3.4], fov: 42 }, dur: 5, ease: 'soft', hand: .25 });
  yield .9; S.sfx('chair-creak', { vol: .8 }); S.tween(4.4, k => { Z = 3.4 - k * 9.0; X = Math.sin(k * 2.6) * .35; yaw = Math.PI + Math.sin(k * 5) * .1; }, 'inOut'); yield first ? 3.2 : 2;
  // 2 · low, the names on the back of the chair, the dark wall of tiles ahead
  S.shot({ p: () => V(X + 1.0, 1.05, Z + 2.9), l: () => V(X, 2.05, Z - .4), fov: 35, to: { p: () => V(X + .55, 1.35, Z + 3.3) }, dur: 3.2, ease: 'soft', hand: .35 }); yield first ? 2.3 : 1.5;
  // 3 · his face. The sentence every meeting ends with.
  S.tween(.01, () => { yaw = Math.PI; X = 0; Z = -5.6; });
  S.shot({ p: [.75, 2.35, -9.1], l: [0, 2.72, -5.6], fov: 30, to: { p: [.5, 2.45, -8.75], fov: 27 }, dur: 5, ease: 'soft', hand: .3 }); own.head = [.02, 0, 0, .7];
  yield .7; S.say('boss', 'So. Any questions?'); yield 1.9; own.head = [.02, .5, .04, .8]; yield .75; own.head = [.05, -.45, -.04, .8]; yield .8; own.head = [.1, 0, 0, .8];
  // 4 · the motion sensors
  const n = G.room && G.room.lightRows || 5, clack = i => { dim.goal = Math.min(1, dim.goal + 1 / n); try { G.room.lightRow(i, 0); } catch (e) { void e; } S.sfx('light_clack', { vol: 1, pos: V(0, 8, 10 - i * 5) }); S.shake(.06, .12); };
  S.shot({ p: [-2.6, 1.5, -10.6], l: [.8, 2.6, 2], fov: 50, to: { p: [-2.2, 1.6, -10.1], fov: 46 }, dur: 5, ease: 'soft', hand: .3 }); yield .55;
  for (let i = n - 1; i >= 1; i--) { clack(i); yield first ? .38 : .24; } own.head = [-.1, .6, 0, .9]; yield .35; clack(0); yield .8;
  // he waves. It's the only thing that still reacts to him.
  let wave = 1; S.par((function* () { while (wave) { const w = Math.sin(S.t * 11) * .45; own.upperR = [-2.65, 0, -.3 + w, 1]; own.foreR = [-.35, 0, w * .8, 1]; yield; } delete own.upperR; delete own.foreR; })()); yield .6;
  rows(G, 1); dim.goal = 0; S.sfx('light_clack', { vol: 1 }); yield 1.0; wave = 0; pose('idle', .5); own.head = [.12, 0, 0, .8]; yield .75;
  for (let i = n - 1; i >= 0; i--) { clack(i); yield .13; } S.sfx('power-down', { vol: .8 }); yield .55;
  // 5 · him against the screen
  S.shot({ p: [0, 1.5, 1.6], l: [0, 3.0, -9], fov: 40, to: { p: [0, 1.75, 3.6], l: [0, 3.3, -9], fov: 44 }, dur: 6, ease: 'soft', hand: .2 }); yield .7;
  G.bus.emit('win:alone', {}); S.say('call', "You're the only one here.", { name: '', voice: 'boss/call-youre-the-only-one-here', nosub: true, caption: false }); yield 2.6;
  own.head = [.42, 0, 0, .9]; S.tween(3.2, k => { yaw = Math.PI + k * Math.PI * 2; }, 'inOut'); S.sfx('chair_squeak', { vol: .8 }); yield 2.2;
  // 6 · from outside. Every other window in town has somebody in it.
  const tw = getTower(); tw.visible = true; S.add(tw); const hid = outside(G, true); S.end(() => outside(G, false, hid)); const sign = tw.userData.sign; if (sign) sign.visible = true; try { G.room.window.break(); } catch (e) { void e; }
  dim.k = dim.goal = .55;      // one LIT window: from out there it has to be seen that somebody's still in
  S.shot({ p: [25, 5.2, 1.2], l: [0, 3, -5], fov: 40, to: { p: [112, 29, 44], l: [10, 9, -1], fov: 33 }, dur: 6.2, ease: 'inOut', hand: .3 }); S.sfx('wind-high', { vol: .7 }); S.music('ending'); yield 3.6;
  if (sign) { for (const v of [0, 1, 0, 1, 1, 0]) { sign.visible = !!v; yield .07; } S.sfx('neon_out', { vol: .6 }); } yield 1.9;
  G.bus.emit('win:end', {}); S.fade(1, .9, '#000'); yield 1.15; outside(G, false, hid); tw.visible = false;   // the sentence goes out with the picture: on the desk somebody else is talking
  // 7 · something on the desk
  const clip = S.add(littleClip()), E = clip.userData.eyes, D = V(.9, 1.02, -10.95);
  try { const ray = new THREE.Raycaster(V(D.x, 3.2, D.z), V(0, -1, 0)); ray.camera = G.camera; const h = ray.intersectObjects(G.scene.children, true).find(q => q.object.visible && q.point.y > .5 && q.point.y < 2); if (h) D.y = h.point.y; } catch (e) { void e; }
  clip.position.copy(D); clip.rotation.set(-Math.PI / 2, 0, .4); E.visible = false; clip.scale.setScalar(2.2); yaw = Math.PI; X = -.5; Z = -8.6; rows(G, 0); dim.k = dim.goal = 1; own.head = [.5, 0, 0, .9];
  S.shot({ p: [D.x + .5, D.y + .22, D.z - .82], l: [D.x - .02, D.y + .12, D.z], fov: 30, to: { p: [D.x + .38, D.y + .2, D.z - .68] }, dur: 7, ease: 'soft', hand: .25, near: .02 }); S.fade(0, .7); yield 1.3;
  clip.rotation.order = 'YXZ'; S.sfx('clip_tink', { vol: .8 }); S.tween(.42, k => { clip.rotation.set(-Math.PI / 2 * (1 - k), mix(.4, Math.PI - .35, k), 0); }, 'back'); yield .5;
  E.visible = true; E.scale.setScalar(.01); S.tween(.25, k => E.scale.setScalar(Math.max(.01, k)), 'back'); yield .55;
  S.par((function* () { while (true) { yield 1.1 + Math.random(); S.tween(.13, (k, q) => { E.scale.y = Math.max(.06, Math.abs(q * 2 - 1)); }, 'lin'); } })());
  S.par((function* () { while (true) { clip.rotation.z = Math.sin(S.t * 2.2) * .07; clip.scale.y = 2.2 + Math.sin(S.t * 4.4) * .04; yield; } })());
  S.say('clip', "It looks like you're alone. Would you like help with that?", { name: '', voice: 'clip' }); yield 3.6;
  S.say('boss', '...Yes.'); yield 1.25; S.fade(1, .1, '#000'); S.sfx('end_hit', { vol: 1 }); yield .9;
  finish(G, S);
}
function finish(G, S) { // the last picture stays: him, the screen, the dark. The meeting's own end screen goes on top of it.
  const b = G.boss; if (b.phase !== 1) try { b.setPhase(1); } catch (e) { void e; }
  G.despawn && G.despawn(); place(b, 0, -5.6, Math.PI); if (b.seatYaw !== undefined) b.seatYaw = b.heading = Math.PI; rows(G, 0);
  if (S) { S.shot({ p: [0, 1.75, 3.6], l: [0, 3.3, -9], fov: 44, dur: 1, hand: .2 }); S.fade(0, .8); }
  G.bus.emit('win:end', {});
}
export default { id: 'win', canSkip: G => (G.save.wins || 0) > 1, * run(G, S) { yield* ending(G, S); }, skip(G) { finish(G, null); const D = G.director; if (D) { D.fadeTo = 0; D.fadeSp = 3; } } };
