// HALF HEALTH. The picture hangs, the blue screen eats the room, he falls apart, only the glasses are left -
// and then a wire comes out of the floor and bends itself into the most helpful thing in the world.
import * as THREE from 'three';
import { BlueWave } from './bluewave.js';
import { sweep } from '../scenes/lose.js';
import { BendWire, makeGlasses, makeDissolve, bodyClipper, grabFrame, BOXES, helpBubble } from './xfkit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const tryDo = f => { try { return f(); } catch (e) { console.warn('[transform]', e && e.message); } };

/** everything the change leaves behind, also when it is skipped */
export function finalState(G) {
  const b = G.boss; G.flags.bossRootFree = false; G.flags.holdBody = false;
  if (b && b.phase !== 2) tryDo(() => b.setPhase(2));
  tryDo(() => b.showBody && b.showBody(2));
  if (b && b.root) b.root.visible = true;
  if (G.emp && G.emp.root) G.emp.root.visible = true;
  tryDo(() => { const M = G.bossBodies && G.bossBodies[1]; M && M.setGlow && M.setGlow(0); M && M.pose && M.pose('idle', .01); });   // the next employee meets him as he was: no glow, no spread arms
  tryDo(() => world(G, 1)); tryDo(() => { const B = G.bossBodies && G.bossBodies[2]; B && B.form && B.form(1); B && B.eyes && B.eyes(1); B && B.clip && (B.clip.faceOn(true), B.clip.tieOn(true)); });
  G.bus.emit('xf_done', {});
}
/** 0 = the office, 1 = inside the machine */
function world(G, k) { const o = G.osworld || (G.room && G.room.osworld); if (!o) return; if (o.set) o.set(k); else if (o.setMix) o.setMix(k); else if (o.setK) o.setK(k); }

/** where the two stand for the camera: close to where they fought, never against a wall */
function stage(G, move) {
  const b = G.boss, e = G.emp;
  const B = V(clamp(b.pos.x, -5, 5), 0, clamp(b.pos.z, -3, 2.5));
  let dx = e ? e.pos.x - b.pos.x : Math.sin(b.yaw), dz = e ? e.pos.z - b.pos.z : Math.cos(b.yaw); const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  const D = 5.3, ex = clamp(B.x + dx * D, -13, 13), ez = clamp(B.z + dz * D, -9.5, 9.5);
  const E = V(ex, 0, ez), F = E.clone().sub(B).setY(0).normalize(), L = V(F.z, 0, -F.x), yaw = Math.atan2(F.x, F.z);
  E.addScaledVector(L, 1.5); E.x = clamp(E.x, -14, 14); E.z = clamp(E.z, -10.5, 10.5);   // a step to the side: every camera looks past the employee at him, and nobody (or their handbook) stands in front of what it's about
  if (move) {
    b.pos.x = B.x; b.pos.z = B.z; b.vel && (b.vel.x = b.vel.z = 0); b.yaw = b.seatYaw = b.heading = yaw;
    if (e) { e.pos.x = E.x; e.pos.z = E.z; e.y = 0; e.yaw = Math.atan2(B.x - E.x, B.z - E.z); if (e.vel) e.vel.x = e.vel.z = 0; if (e.root) { e.root.position.set(E.x, 0, E.z); e.root.rotation.y = e.yaw; } }
  }
  return { B, E, F, L, yaw, at: (f, l, y) => V(clamp(B.x + F.x * f + L.x * l, -16.2, 16.2), y, clamp(B.z + F.z * f + L.z * l, -12.4, 12.4)) };
}
const empPlay = (e, ...names) => { if (!e) return; for (const n of names) { const r = tryDo(() => { if (e.anim && e.anim.has && !e.anim.has(n)) return false; (e.play || (e.anim && e.anim.play && e.anim.play.bind(e.anim)))?.(n, .5); return true; }); if (r) return; } };
// the fight sim stands still during the scene: keep the employee breathing and reacting
const keepEmp = (G, S) => { const e = G.emp; if (!e || !e.anim || !e.anim.update) return; const st = { vel: { x: 0, z: 0 }, yaw: 0, facing: 0, state: 'idle', sprint: false, block: false, t: 0, emp: e, stamina: 1, hp: 1 };
  S.par((function* () { while (true) { st.yaw = st.facing = e.yaw; st.t += S.dt; if (G.emp === e) tryDo(() => { e.anim.update(S.dt, st); e.rig && e.rig.update && e.rig.update(S.dt); }); yield; } })()); };
const quietWorld = (G, S) => { keepEmp(G, S); // threats and telegraphs of the last attack are gone in the scene
  tryDo(() => G.combat && G.combat.reset && G.combat.reset()); };

// the frozen picture lies UNDER the display: one has to see that hang too, and its bars and tiles leave like the cards of a won game (systems/hud.js)
const frozen = S => { const cv = S.dom('<canvas width="1280" height="720" style="width:100%;height:100%;display:block"></canvas>')?.firstElementChild, ui = cv && document.getElementById('ui'); if (ui) ui.insertBefore(cv.parentElement, ui.firstChild); return cv; };

/* ================================================================== the whole scene, once */
export function* full(G, S) {
  const b = G.boss, e = G.emp, B1 = G.bossBodies && G.bossBodies[1], B2 = G.bossBodies && G.bossBodies[2];
  quietWorld(G, S);
  S.blend = 1.1;
  const R = G.renderer, tidy = f => S.end(f);
  // ------------------------------------------------------ 0.0 the game hangs
  let shotOf = null; grabFrame(G).then(c => { shotOf = c; });
  S.shake(.7, .25);
  yield; yield; let guard = 0; while (!shotOf && guard++ < 6) yield;
  const cv = frozen(S), x = cv && cv.getContext('2d');
  if (x && shotOf) x.drawImage(shotOf, 0, 0);
  G.sfx('xf-freeze', { vol: .55 });
  const st = stage(G, true), { at, B, E } = st;
  // behind the frozen picture everything for the scene is built and compiled, nobody sees the hitch
  const wave = new BlueWave(G, B.clone().setY(.4)); wave.radius = -5; tidy(() => wave.dispose());
  S.par((function* () { while (true) { wave.update(S.dt); yield; } })());
  for (const r of [B1 && B1.root, B2 && B2.root, e && e.root]) r && r.traverse(o => wave.keep.add(o));
  const wire = new BendWire(G, { scale: .67, rad: .15 }); wire.rise = 0; wire.build(); wire.mesh.position.copy(B); wire.mesh.rotation.y = st.yaw; wire.mesh.visible = false; S.add(wire.mesh);
  const gl = makeGlasses(G, 2.1); gl.visible = false; S.add(gl);
  gl.traverse(o => wave.keep.add(o)); wire.mesh.traverse(o => wave.keep.add(o));
  let clip = null; tryDo(() => { clip = bodyClipper(G, B1.root); tidy(() => clip.off()); });
  tryDo(() => { const w = makeDissolve(G, B1.root, { n: 8 }); G.scene.add(w); gl.visible = wire.mesh.visible = true; gl.position.copy(B).setY(-3); const rt = R.getRenderTarget(); try { R.setRenderTarget(G.gfx?.pipe?.targets?.().main ?? rt); for (const o of [B1.root, w, gl, wire.mesh]) R.compile(o, G.camera, G.scene); } finally { R.setRenderTarget(rt); gl.visible = wire.mesh.visible = false; G.scene.remove(w); w.geometry.dispose(); } });
  // whatever wasn't built while loading is built in the background, behind the frozen picture: he stays out of the drawing until his own is ready, so nothing waits for it
  let late = 0; tryDo(() => { if (!R.compile || !B1) return; const ok = () => { let k = true; for (const r of [B1.root, gl, wire.mesh]) r.traverse(o => { for (const m of [].concat(o.material || [])) for (const q of R.properties.get(m).programs?.values() || []) if (!q.isReady()) k = false; }); return k; }; if (!ok()) { const v = B1.root.visible; B1.root.visible = false; late = 1; S.par((function* () { while (late < 3 && !ok()) { late += S.dt; yield; } B1.root.visible = v; late = 0; })()); } });
  yield .5; while (late) yield;
  // error boxes: three of them, then the last one is dragged across the picture and leaves itself everywhere
  if (x) {
    const bx = BOXES(); let n = 0; G.sfx('xf-errors', { vol: .8 });
    const put = (i, X, Y) => { x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowOffsetX = 5; x.shadowOffsetY = 6; x.drawImage(bx[i], X, Y); };
    put(0, 380, 262); yield .2; put(1, 210, 118); yield .15; put(3, 590, 432); yield .12; put(2, 96, 470); yield .1;
    x.shadowColor = 'transparent';
    let t = 0; const path = q => [380 + Math.sin(q * 7.2) * 430 * Math.min(1, q * 2.4) + q * 60, 262 + Math.sin(q * 11.3 + .3) * 270 * Math.min(1, q * 2.4)];
    while (t < .72) { const m = Math.min(74, Math.floor(Math.pow(t / .7, 1.5) * 74)); while (n < m) { n++; const [X, Y] = path(n / 74); x.drawImage(bx[n % 23 === 0 ? 1 : 0], X, Y); } t += S.dt; yield; }
  } else yield 1;
  // ------------------------------------------------------ 2.0 the wave
  if (B1) { b.showBody && b.showBody(1); }
  G.flags.holdBody = true; tidy(() => { G.flags.holdBody = false; });
  tryDo(() => B1.pose({ chest: [-.5, 0, 0], spine: [-.25, 0, 0], head: [-.55, 0, 0], upperL: [-.35, 0, 1.35], upperR: [-.35, 0, -1.35], foreL: [-.25, 0, 0], foreR: [-.25, 0, 0], shake: 1, look: 0 }, .16));
  tryDo(() => B1.expression && B1.expression('shock', 2)); tryDo(() => B1.setGlow && B1.setGlow(.5, 0x2b5bff));
  empPlay(e, 'guard', 'block', 'idle');
  S.bars(true);
  if (cv) cv.parentElement.remove();
  tryDo(() => G.look.go('bsod', .5));
  G.flash('#6d8bff', .8, .12); S.shake(1, .7); G.sfx('xf-wave', { vol: 1 }); G.bus.emit('xf_wave', {});
  S.shot({ p: at(10.4, -1.5, 1.15), l: at(0, .5, 1.95), fov: 33, to: { p: at(9.4, -1.15, 1.2), l: at(0, .35, 2.3), fov: 30, roll: -2 }, dur: 1.9, ease: 'out', hand: 1.4, dof: 0 });
  S.tween(1.9, k => { wave.radius = -1.2 + k * 25; }, k => Math.pow(k, 1.7));
  yield .1;
  G.say && tryDo(() => S.say('boss', 'Have you tried turning me off and on aga\u2014 aga\u2014 aga\u2014', { voice: 'crash', dur: 2.4 }));
  yield .52; S.shake(.8, 1.2);
  empPlay(e, 'stagger', 'hurt', 'flinch', 'roll');
  yield 1.05;
  // ------------------------------------------------------ 3.9 he comes apart
  S.tween(1.4, k => { wave.radius = 24 + k * 40; });
  let dis = null;
  tryDo(() => { dis = makeDissolve(G, B1.root, { n: 5600, size: .062 }); S.add(dis); wave.keep.add(dis); });
  const fy = 2.86;
  S.shot({ p: at(3.1, -.75, 3.45), l: at(.1, .05, 2.45), fov: 38, roll: 4, to: { p: at(2.6, .35, 3.4), l: at(.1, 0, 2.75), fov: 33, roll: -3 }, dur: 1.75, ease: 'soft', hand: 1.6, dof: .5 });
  G.sfx('xf-dissolve', { vol: .9 });
  gl.position.copy(at(.44, 0, fy)); gl.rotation.set(0, st.yaw, 0);
  if (dis) {
    const u = dis.userData.u, y0 = dis.userData.y0, y1 = dis.userData.y1; u.uDur.value = 1.25;
    S.par((function* () { let t = 0; while (t < 4) { t += S.dt; u.uT.value = t; clip && clip.set(y0 + (y1 - y0) * clamp(t / 1.25, 0, 1.03)); if (t > .98) gl.visible = true; if (t > 1.3 && B1.root.visible) B1.root.visible = false; yield; } dis.visible = false; })());
  } else S.at(1.1, () => { B1 && (B1.root.visible = false); gl.visible = true; });
  yield 1.42;
  // ------------------------------------------------------ 5.4 the glasses
  const land = at(.95, 0, 0); let gy = 1.5, vy = 0, rx = -.25, rs = 1.5, hit = 0;
  const ry = st.yaw + .22; gl.position.set(land.x, gy, land.z);
  S.shot({ p: at(2.0, -.36, .13), l: () => V(gl.position.x, Math.max(.09, gl.position.y * .85), gl.position.z), fov: 31, to: { p: at(1.62, -.2, .085), fov: 28 }, dur: 2.0, hand: .4, dof: .75, near: .02 });
  const clear = at(1.45, -.15, 0); S.par((function* () { let t = 0; while (t < 2) { t += S.dt; sweep(G, clear.x, clear.z, 1.25); yield; } })());      // a slab of the floor lay in front of half the glasses
  tryDo(() => G.bossVoice.stop(.03)); G.sfx('xf-glasses', { vol: 1 }); G.bus.emit('xf_glasses', {});
  const rest = gl.userData.halfH;
  S.par((function* () { // slow fall, two bounces, the frame settles
    let t = 0, bl = 0; while (hit < 9) {
      const d = S.dt * (hit ? .8 : 1.05); t += S.dt; vy -= 11 * d; gy += vy * d; rx += rs * d;
      if (gy < rest) { gy = rest; hit++; vy = Math.abs(vy) * (hit === 1 ? .34 : .28); rs = hit === 1 ? -1.7 : rs * -.5; if (hit === 1) { S.shake(.25, .15); G.fx.spawn('sparks', V(land.x, .05, land.z), { n: 10, scale: .5 }); } if (vy < .35) hit = 9; }
      gl.position.y = gy; gl.rotation.set(rx, ry, hit ? Math.sin(t * 22) * .05 / (1 + hit * 2) : t * .5 - .2, 'YXZ'); yield;
    }
    const r0 = gl.rotation.x, z0 = gl.rotation.z; let q = 0; while (q < 1) { q = Math.min(1, q + S.dt * 7); gl.rotation.x = r0 * (1 - q) + .06 * q; gl.rotation.z = z0 * (1 - q); gl.position.y = rest + .001; yield; }
    while (gl.visible) { bl += S.dt; gl.userData.screen((bl * 2.2) % 1 < .55); yield; }
  })());
  yield 1.62;
  // ------------------------------------------------------ 7.0 the wire
  const boom = (p, s = 1) => { G.fx.spawn('sparks', p, { n: 60, scale: 1.6 * s }); G.fx.spawn('slam', p, { scale: s, r: 3 * s }); };
  wire.mesh.visible = true; if (B1) B1.root.visible = false;
  S.shot({ p: at(3.3, -1.5, .22), l: at(0, 0, 1.3), fov: 44, to: { p: at(3.7, -1.7, .2), l: at(0, 0, 6.8), fov: 52, roll: 5 }, dur: .75, ease: 'out', hand: 2, dof: .2 });
  G.sfx('xf-spear', { vol: 1 }); S.shake(1, .5); G.bus.emit('xf_spear', {}); boom(at(0, 0, .05), 1.2);
  S.tween(.3, k => { wire.rise = k; wire.build(); }, 'out');
  yield .3; wobble(S, wire, .05); yield .42;
  const bend = function* (i, dur, after) {
    G.sfx('xf-bend' + (i + 1), { vol: 1 }); yield .12;
    yield* S.tw(dur, k => { wire.k[i] = k; wire.build(); }, k => k * k * k);
    const w = wire.mesh.localToWorld(wire.elbow[i].clone()); boom(w, 1); G.sfx('xf-bend' + (i + 1) + '-hit', { vol: 0 }); S.shake(1.1, .45); G.flash('#dfe8ff', .55, .08); G.bus.emit('xf_bend', { i });
    let t = 0; while (t < after) { t += S.dt; wire.k[i] = 1 + Math.sin(t * 46) * .035 * Math.exp(-t * 9); wire.build(); yield; } wire.k[i] = 1; wire.build();
  };
  // first bend: the whole mast comes down towards us
  S.shot({ p: at(1.5, 7.4, .5), l: at(0, 0, 4.4), fov: 52, to: { p: at(1.4, 6.8, .7), l: at(0, .6, 3.4), fov: 47, roll: -4 }, dur: .75, ease: 'in', hand: 1.6, dof: 0 });
  yield* bend(0, .3, .22);
  // second: over the head of the employee
  S.shot({ p: at(9.6, -2.3, .9), l: at(0, .4, 4.2), fov: 50, to: { p: at(9.0, -1.9, .95), l: at(0, .3, 3.7), fov: 43, roll: -3 }, dur: .75, ease: 'out', hand: 1.6, dof: 0 });
  yield* bend(1, .28, .2);
  // third: it is a paperclip
  S.shot({ p: at(10.6, -.95, .95), l: at(0, .35, 2.5), fov: 43, to: { p: at(9.8, -.75, .9), l: at(0, .3, 2.3), fov: 37 }, dur: 1.5, ease: 'out', hand: .8, dof: 0 });
  yield* bend(2, .3, .85);
  // ------------------------------------------------------ 10.6 power off
  G.sfx('xf-poweroff', { vol: 1 });
  const off = S.dom('<i style="position:absolute;left:0;right:0;top:0;height:0;background:#000"></i><i style="position:absolute;left:0;right:0;bottom:0;height:0;background:#000"></i><b style="position:absolute;left:50%;top:50%;height:3px;width:100%;background:#eaf2ff;box-shadow:0 0 40px 12px #8fb4ff;transform:translate(-50%,-50%) scaleX(1);opacity:0"></b>');
  if (off) { const [a, c, l] = off.children; yield* S.tw(.16, k => { a.style.height = c.style.height = 50 * k + '%'; l.style.opacity = k; }, 'in'); yield* S.tw(.16, k => { l.style.transform = `translate(-50%,-50%) scaleX(${1 - k * .988})`; }, 'in'); l.style.cssText = 'position:absolute;left:50%;top:50%;width:14px;height:14px;border-radius:50%;background:#eaf2ff;box-shadow:0 0 34px 10px #8fb4ff;transform:translate(-50%,-50%)'; S.tween(.55, k => { l.style.opacity = 1 - k * k * .8; l.style.transform = `translate(-50%,-50%) scale(${1.15 - k * .8})`; }); }   // the point of light an old screen leaves behind: never a completely black picture
  // in the dark: the real thing takes the place of the wire
  wire.mesh.visible = false; gl.visible = false; if (dis) dis.visible = false; clip && clip.off();
  tryDo(() => b.showBody(2)); b.yaw = b.seatYaw = b.heading = st.yaw; tryDo(() => G.look.go('os', .05)); tryDo(() => G.audio.setSpace('os', .3));   // the phase itself changes when he may move again
  tryDo(() => { B2.root.position.copy(B); B2.root.rotation.set(0, st.yaw, 0); B2.form && B2.form(1); B2.eyes && B2.eyes(0); });
  wave.alpha = 0; world(G, 1); G.bus.emit('xf_world', {});
  if (!(G.osworld || (G.room && G.room.osworld))) { wave.alpha = 1; wave.u.uGain.value = .5; tryDo(() => B2.root.traverse(o => wave.keep.add(o))); tryDo(() => e.root.traverse(o => wave.keep.add(o))); S.tween(9, k => { wave.u.uGain.value = .5 * (1 - k) + .12; }); }
  yield .4;
  // ------------------------------------------------------ 11.5 eyes
  const head = () => { const o = B2 && ((B2.j && B2.j.head) || B2.root); const v = V(0, 0, 0); if (o) { o.updateWorldMatrix(true, false); v.setFromMatrixPosition(o.matrixWorld); } if (v.y < 1.5) v.y = 4; return v; };
  if (off) off.style.background = 'none';
  const h0 = head(), hf = h0.clone().sub(B).dot(st.F);
  const lids = off && S.dom('<i style="position:absolute;inset:0;background:#000"></i>'); if (off) { off.children[0].style.height = off.children[1].style.height = 0; off.children[2].style.display = 'none'; }
  // a wire without a face - then his glasses come up from the floor, grow, and click on
  const C2 = B2 && B2.clip; tryDo(() => { C2.faceOn(false); B2.eyes(0); }); tryDo(() => C2.pose('idle', .01));
  S.shot({ p: at(hf + 3.7, -.8, Math.max(.4, h0.y - .8)), l: at(hf, 0, h0.y + .1), fov: 46, roll: -4, to: { p: at(hf + 3.3, .25, Math.max(.4, h0.y - .4)), fov: 44, roll: 2 }, dur: 2.2, hand: .8, dof: .15 });
  const lid = lids && lids.firstElementChild; if (lid) { yield .05; lid.style.opacity = .5; yield .05; lid.style.opacity = .9; yield .07; lid.style.opacity = .12; } G.bus.emit('xf_eyes', {});
  const GS = 14.4 * ((C2 && C2.face && C2.face.scale.x) || 1), gA = V(0, 0, 0), gB = V(0, 0, 0), gm = gl.userData.lens; gl.visible = true; gm.emissiveIntensity = 1.1;
  yield* S.tw(.62, k => { gB.copy(head()).addScaledVector(st.F, .34); gA.copy(gB).addScaledVector(st.L, 1.3).addScaledVector(st.F, .8); gA.y -= 2.4; gl.position.lerpVectors(gA, gB, k); gl.scale.setScalar(2.1 + (GS - 2.1) * k * k); gl.rotation.set((1 - k) * -1.5, st.yaw + (1 - k) * 3.6, (1 - k) * .5, 'YXZ'); }, 'inOut');
  gl.visible = false; tryDo(() => { C2.faceOn(true); C2.tieOn(true); C2.ring(1); C2.glint(); }); G.sfx('xf-eyes', { vol: 1 }); G.sfx('xf-bend1', { vol: .5, rate: 1.7 }); S.shake(.5, .3); G.flash('#bcd4ff', .5, .1); G.fx.spawn('sparks', head(), { n: 24 });
  if (lid) lid.style.opacity = 0;
  yield .16; tryDo(() => B2.eyes(1)); tryDo(() => C2.mood && C2.mood(-.3));
  G.sfx('xf-reboot', { vol: .9 }); G.bus.emit('xf_reveal', {});
  yield .95;
  // ------------------------------------------------------ 12.8 it wants to help
  const bub = helpBubble(); S.add(bub); wave.keep.add(bub);
  let bk = 0; const hy = clamp(h0.y, 2.6, 5.2);
  const cam2 = { p: at(10.6, -1.5, .6), l: at(1.0, .1, hy * .72 + .72) };      // the employee stands on the other side of him: what the bubble says stays free, below the black bar
  S.shot({ ...cam2, fov: 41, to: { p: at(9.9, -1.1, .8), l: at(1.0, .1, hy * .76 + .14), fov: 38 }, dur: 3.2, ease: 'out', hand: .9, dof: 0 });
  tryDo(() => B2.play && B2.play('taunt', 1.6));
  S.par((function* () { let t = 0; while (bub.parent) { t += S.dt; const h = head(); bk = Math.min(1, t * 5); const s = 2.75 * (bk < 1 ? 1 + 2.7 * Math.pow(bk - 1, 3) + 1.7 * Math.pow(bk - 1, 2) : 1); bub.position.copy(h).addScaledVector(st.L, -1.7).add(V(0, -.85, 0)); bub.scale.setScalar(Math.max(.001, s)); bub.quaternion.copy(G.camera.quaternion); bub.userData.draw(Math.min(1, t / 1.15), t > 2.2 ? 1 : t > 1.7 ? 0 : -1); yield; } })());
  S.say('clip', 'It looks like you\u2019re trying to kill your boss.', { voice: 'clip_trying', name: '', nosub: true });
  yield 1.55; empPlay(e, 'shrug', 'taunt'); yield .6;
  G.sfx('ui_click', { vol: .8 });
  yield .35;
  // ------------------------------------------------------ 15.3 no
  bub.parent && bub.parent.remove(bub);
  G.sfx('xf-roar', { vol: 1 }); tryDo(() => B2.play && B2.play('roar', 1.2)); tryDo(() => B2.pose && B2.pose('roar', .2));
  const h1 = head(), hf1 = h1.clone().sub(B).dot(st.F);
  S.shot({ p: at(hf1 + 5.2, -1.1, .7), l: head, fov: 46, roll: 5, to: { p: at(hf1 + 4.2, -.8, .9), fov: 54, roll: -4 }, dur: 1.4, ease: 'out', hand: 2.4, dof: 0 });
  S.shake(1.3, 1.1); G.flash('#ffffff', .5, .1); tryDo(() => G.gfx && G.gfx.fx && G.gfx.fx.radial && G.gfx.fx.radial(.5, .6, .6, .8));
  S.title('PAPERCLYPSE', { sub: 'THE HELPFUL', style: 'souls', dur: 2.7, low: true });
  empPlay(e, 'stagger', 'hurt');
  yield 1.35;
  finalState(G);
}
function wobble(S, wire, a) { S.par((function* () { let t = 0; while (t < .5) { t += S.dt; wire.mesh.rotation.z = Math.sin(t * 60) * a * Math.exp(-t * 9); yield; } wire.mesh.rotation.z = 0; })()); }

/* ================================================================== every time after that: 3.5 seconds */
const HELLO = [['clip_short1', 'It looks like you\u2019re still trying.'], ['clip_short2', 'You didn\u2019t tick \u201cdon\u2019t show this again\u201d.'], ['clip_short3', 'Hi! Me again.'], ['clip_short4', 'I\u2019ve learned from your feedback.']];
export function* short(G, S) {
  const b = G.boss, e = G.emp, B1 = G.bossBodies && G.bossBodies[1], B2 = G.bossBodies && G.bossBodies[2];
  quietWorld(G, S); S.blend = .7;
  let shotOf = null; grabFrame(G).then(c => { shotOf = c; }); yield; yield; let g = 0; while (!shotOf && g++ < 5) yield;
  const cv = frozen(S), x = cv && cv.getContext('2d');
  if (x && shotOf) { x.drawImage(shotOf, 0, 0); const bx = BOXES(), i = (G.save.runs || 0) % 4; for (let k = 0; k < 9; k++) x.drawImage(bx[i], 360 + k * 13, 230 + k * 11); }
  G.sfx('xf-freeze', { vol: .5 });
  const st = stage(G, true), { at, B } = st;
  const wave = new BlueWave(G, B.clone().setY(.4)); wave.radius = -3; S.end(() => wave.dispose()); S.par((function* () { while (true) { wave.update(S.dt); yield; } })());
  G.flags.holdBody = true; S.end(() => { G.flags.holdBody = false; }); b.showBody && b.showBody(1);
  let dis = null; tryDo(() => { dis = makeDissolve(G, B1.root, { n: 3600, size: .07 }); S.add(dis); wave.keep.add(dis); B2.root.traverse(o => wave.keep.add(o)); });
  yield .3;
  cv && cv.parentElement.remove(); S.bars(true);
  tryDo(() => G.look.go('bsod', .25));
  G.flash('#6d8bff', .7, .1); S.shake(1, .6); G.sfx('xf-wave', { vol: .9, rate: 1.35 }); G.sfx('xf-dissolve', { vol: .7, rate: 1.4 }); G.bus.emit('xf_wave', {});
  tryDo(() => B1.pose({ chest: [-.5, 0, 0], head: [-.55, 0, 0], upperL: [-.35, 0, 1.35], upperR: [-.35, 0, -1.35], shake: 1, look: 0 }, .1));
  S.shot({ p: at(8.6, -1.2, 1.05), l: at(0, 0, 2.2), fov: 36, to: { p: at(7.6, -.7, 1.1), l: at(0, 0, 3.1), fov: 41, roll: -3 }, dur: 2.0, ease: 'out', hand: 1.6, dof: 0 });
  S.tween(1.15, k => { wave.radius = -1 + k * 46; }, k => Math.pow(k, 1.5));
  if (dis) { const u = dis.userData.u; u.uDur.value = .3; S.par((function* () { let t = 0; while (t < 3) { t += S.dt; u.uT.value = t; yield; } dis.visible = false; })()); }
  yield .34; B1 && (B1.root.visible = false);
  yield .22;
  tryDo(() => b.showBody(2)); b.yaw = b.seatYaw = b.heading = st.yaw; tryDo(() => G.look.go('os', .4)); tryDo(() => G.audio.setSpace('os', .3));
  tryDo(() => { B2.root.position.copy(B); B2.root.rotation.set(0, st.yaw, 0); B2.form && S.tween(.45, k => B2.form(k), 'out'); B2.eyes && B2.eyes(1); });
  for (const n of ['xf-bend3']) G.sfx(n, { vol: 1 }); G.bus.emit('xf_reveal', {});
  G.fx.spawn('slam', at(0, 0, .05), { scale: 1.4, r: 4 }); S.shake(1.1, .5);
  yield .55; world(G, 1); G.bus.emit('xf_world', {}); wave.alpha = 1; S.tween(.5, k => { wave.alpha = 1 - k; });
  const h = HELLO[Math.floor(Math.random() * HELLO.length)];
  S.say('clip', h[1], { voice: h[0], name: 'Paperclypse', dur: 1.7 });
  G.sfx('xf-roar', { vol: .8, rate: 1.1 }); tryDo(() => B2.play && B2.play('roar', 1)); tryDo(() => B2.pose && B2.pose('roar', .2));
  yield 1.15;
  finalState(G);
}
