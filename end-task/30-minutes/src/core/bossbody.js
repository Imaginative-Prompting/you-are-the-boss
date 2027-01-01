// Puts the boss together: form 1 = the CEO on his chair (skeleton + head + body + animator), form 2 = PAPERCLYPSE.
// Shape: {root, j, sockets, chair, wheels, pose(), play(), update(), flinch(), expression(), talk(), flash(), setDamage(), setGlow()}
import * as THREE from 'three';
import { createCEORig } from '../boss/ceo/rig.js';

const soft = async (p) => { try { return await import(p); } catch (e) { console.warn('[bossbody]', p, e.message); return null; } };
const headless = typeof document === 'undefined';
const mods = {};
export const bossBodyReady = (async () => {
  if (headless) return;
  [mods.head, mods.body, mods.anim, mods.clip] = await Promise.all([
    soft('../boss/ceo/head.js'), soft('../boss/ceo/body.js'), soft('../boss/ceo/anim.js'), soft('../boss/clip/index.js')]);
})();
await bossBodyReady;

const V = new THREE.Vector3();
const add = (c, o, k) => { c.r += o.r * k; c.g += o.g * k; c.b += o.b * k; };
function socket(parent, x, y, z) { const o = new THREE.Object3D(); o.position.set(x, y, z); (parent || new THREE.Object3D()).add(o); return o; }

export function createBossBody(G, phase = 1) {
  if (phase === 2) {
    const clip = !headless && mods.clip && mods.clip.createPaperclypse;
    if (clip) { try { return finish(G, clip(G), 2); } catch (e) { console.error('[bossbody] clip', e); } }
    return finish(G, headless ? bare() : greyClip(), 2);
  }
  const rig = createCEORig();
  const b = { root: rig.group, j: rig.j, rig, wheels: rig.wheels, chair: rig.j.chair, man: rig.j.man, scale: rig.scale, parts: {} };
  if (headless) return finish(G, b, 1);
  try { rig.group.updateMatrixWorld(true); } catch (e) { void e; }
  if (mods.body && mods.body.dressCEO) { try { b.parts.body = mods.body.dressCEO(rig, G); } catch (e) { console.error('[bossbody] body', e); greyBody(rig); } } else greyBody(rig);
  if (mods.head && mods.head.buildHead) { try { b.head = b.parts.head = mods.head.buildHead(rig, G); } catch (e) { console.error('[bossbody] head', e); } }
  if (mods.anim) { try { b.anim = mods.anim.CeoAnimator ? new mods.anim.CeoAnimator(rig, b.head, b) : mods.anim.createCEOAnim ? mods.anim.createCEOAnim(rig, b) : null; } catch (e) { console.error('[bossbody] anim', e); } }
  b.screen = b.parts.body && b.parts.body.screen;
  return finish(G, b, 1);
}

function finish(G, b, phase) {
  const j = b.j || (b.j = {});
  b.phase = phase;
  if (!b.sockets) b.sockets = {
    handL: j.gripL || socket(j.handL || b.root, 0, 0, 0), handR: j.gripR || socket(j.handR || b.root, 0, 0, 0),
    mouth: socket(j.head || b.root, 0, .06, .16), eyes: socket(j.head || b.root, 0, .155, .15), chest: socket(j.chest || b.root, 0, .1, .15),
    back: socket(j.chest || b.root, 0, .1, -.25), overhead: socket(b.root, 0, 3.8, 0), floor: socket(b.root, 0, .02, 0) };
  b.socketPos = b.socketPos || ((n, out = new THREE.Vector3()) => (b.sockets[n] || b.root).getWorldPosition(out));
  const mats = new Set(), ownUpdate = b.update && b.update.bind(b), own = { pose: b.pose, play: b.play, flinch: b.flinch, flash: b.flash, expression: b.expression, talk: b.talk, setDamage: b.setDamage, setGlow: b.setGlow };
  const collect = () => b.root.traverse(o => { if (o.isMesh && o.material) for (const m of [].concat(o.material)) if (m.emissive && !m.userData.noFlash) { if (!m.userData.e0) m.userData.e0 = { c: m.emissive.clone(), i: m.emissiveIntensity }; mats.add(m); } });
  if (!headless) { collect(); b.root.traverse(o => { if (o.isMesh) { o.castShadow = o.userData.noShadow ? false : true; o.receiveShadow = true; } }); }
  let flash = 0, glow = 0; const glowC = new THREE.Color(0x2b6bff), W = new THREE.Color(1, .95, .85);
  b.loco = { vx: 0, vz: 0, yawRate: 0 };
  b.setLoco = (l) => Object.assign(b.loco, l);
  const A = b.anim;
  const tw = new Map(); // fallback pose tweens when there is no animator
  b.pose = own.pose ? own.pose.bind(b) : (p, time = .2, ease) => {
    if (A && A.pose) return A.pose(p, time, typeof ease === 'string' ? { ease } : ease);
    if (p && typeof p === 'object') for (const k in p) if (j[k]) tw.set(k, { from: j[k].rotation.toArray().slice(0, 3), to: p[k], t: 0, d: Math.max(.01, time) });
  };
  b.play = own.play ? own.play.bind(b) : (n, t) => { if (A && A.play) return A.play(n, typeof t === 'number' ? { windup: t * .4, active: t * .15, recover: t * .45 } : t); };
  b.flinch = own.flinch ? own.flinch.bind(b) : (dir, power = 1) => { if (A) { if (A.flinch) A.flinch(dir, power); else if (A.hit) A.hit(dir ? dir.x || 0 : 0, dir ? dir.z || 0 : 1, power); } b.head && b.head.expression('hurt', .5); };
  b.stagger = (x, z, s = 1) => { if (A && A.stagger) A.stagger(x, z, s); else b.flinch(V.set(x, 0, z).clone(), s); b.head && b.head.expression('shock', .8); };
  b.expression = own.expression ? own.expression.bind(b) : (n, s) => b.head && b.head.expression(n, s);
  b.talk = own.talk ? own.talk.bind(b) : (k) => b.head && b.head.talk(k);
  b.setDamage = own.setDamage ? own.setDamage.bind(b) : (k) => b.head && b.head.setDamage(k);
  b.flash = (a = 1) => { flash = Math.max(flash, a); own.flash && own.flash.call(b, a); };
  b.setGlow = (a, c) => { glow = a; if (c !== undefined) glowC.set(c); own.setGlow && own.setGlow.call(b, a, c); };
  b.look = b.look || ((v) => { A && A.look && A.look(v); b.head && b.head.lookAt(v); });
  b.update = (dt, t) => {
    const boss = G && G.boss;
    if (boss && boss.vel && boss.root === b.root) {
      const c = Math.cos(boss.yaw || 0), s = Math.sin(boss.yaw || 0);
      b.loco.vx = boss.vel.x * c - boss.vel.z * s; b.loco.vz = boss.vel.x * s + boss.vel.z * c;
      if (boss.yawRate !== undefined) b.loco.yawRate = boss.yawRate;
    }
    for (const [k, w] of tw) { w.t += dt; const f = Math.min(1, w.t / w.d), e = 1 - (1 - f) ** 3; j[k].rotation.set(w.from[0] + (w.to[0] - w.from[0]) * e, w.from[1] + (w.to[1] - w.from[1]) * e, w.from[2] + (w.to[2] - w.from[2]) * e); if (f >= 1) tw.delete(k); }
    if (ownUpdate) ownUpdate(dt, t);
    if (A && A.setLoco) A.setLoco(b.loco);
    if (A && A.update) { try { A.update(dt, A.setLoco ? t : { vel: b.loco, yawVel: b.loco.yawRate, target: G && G.emp && G.emp.pos, hp: boss ? boss.hp / boss.maxHp : 1, state: boss && boss.state }); } catch (e) { if (!b._ae) { b._ae = 1; console.error('[bossbody] anim', e); } } }
    if (b.parts) { b.parts.body && b.parts.body.update && b.parts.body.update(dt, b.loco); }
    if (b.head) { if (G && G.emp && G.emp.pos) b.head.lookAt(V.set(G.emp.pos.x, 1.4, G.emp.pos.z)); b.head.update(dt); }
    if (flash > 0 || glow > 0 || b._lit) {
      b._lit = flash > .001 || glow > .001;
      for (const m of mats) { const e = m.userData.e0; m.emissive.copy(e.c).multiplyScalar(e.i); m.emissiveIntensity = 1; if (glow) add(m.emissive, glowC, glow * .8); if (flash) add(m.emissive, W, flash * .9); if (!b._lit) { m.emissive.copy(e.c); m.emissiveIntensity = e.i; } }
      flash = Math.max(0, flash - dt * 7);
    }
  };
  b.recollect = collect;
  return b;
}

function bare() { const root = new THREE.Group(), j = {}; for (const n of ['hips', 'spine', 'chest', 'neck', 'head', 'handL', 'handR']) { j[n] = new THREE.Object3D(); root.add(j[n]); } return { root, j }; }

function greyBody(rig) {
  const m = new THREE.MeshStandardMaterial({ color: 0x2f4a78, roughness: .8 }), k = new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: .4 }), sk = new THREE.MeshStandardMaterial({ color: 0xe3b594, roughness: .6 });
  const cap = (p, r, l, mat, down = 1) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 14), mat); o.position.y = -l / 2 * down; p.add(o); return o; };
  const { j } = rig;
  cap(j.spine, .15, .34, m, -1).scale.z = .75; cap(j.hips, .15, .08, k, 0);
  for (const S of ['L', 'R']) { cap(j['upper' + S], .06, .33, m); cap(j['fore' + S], .05, .3, m); cap(j['hand' + S], .04, .1, sk); cap(j['thigh' + S], .085, .48, k); cap(j['shin' + S], .06, .5, k); cap(j['foot' + S], .05, .12, k); }
  const st = new THREE.Mesh(new THREE.BoxGeometry(.6, .1, .6), k); j.seat.add(st);
  const bk = new THREE.Mesh(new THREE.BoxGeometry(.6, .9, .1), k); bk.position.y = .5; j.back.add(bk);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .5), k); p.position.y = .32; j.base.add(p);
  for (const w of rig.wheels) { const c = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), k); w.wheel.add(c); const s = new THREE.Mesh(new THREE.BoxGeometry(.06, .05, .42), k); s.position.set(-w.position.x / 2, .05, -w.position.z / 2); s.lookAt(0, .05, 0); s.position.set(w.position.x / 2, .1, w.position.z / 2); s.rotation.y = Math.atan2(w.position.x, w.position.z); j.base.add(s); }
}
function greyClip() {
  const root = new THREE.Group(), j = {}; const pts = [[0, 0, -2], [0, 2.8, -1], [0, 4.2, .2], [0, 3.2, 1.2], [0, 1.4, .8], [0, .8, -.4], [0, 2, -.8]].map(p => new THREE.Vector3(...p));
  const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, .22, 14), new THREE.MeshStandardMaterial({ color: 0xcfd6e2, metalness: 1, roughness: .15 }));
  root.add(o); for (const n of ['hips', 'spine', 'chest', 'neck', 'head', 'handL', 'handR']) { j[n] = new THREE.Object3D(); root.add(j[n]); } j.head.position.set(0, 3.9, .8); return { root, j };
}
