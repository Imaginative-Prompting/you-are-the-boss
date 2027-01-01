// LOSS (s83): the picture hangs, somebody clicks End Task, and whoever beat you moves into your chair.
// Everything he owned is too big for them: the chair, the glasses, the camera height. Same framing and same first words as the opening.
//   full   first loss ever            ~14 s
//   mid    first loss to this person   ~7 s   (their announcement is new)
//   short  you know them               ~3.5 s
import * as THREE from 'three';
import * as ANN from '../data/announcements.js';
import { clearest } from './kill.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const soft = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const out3 = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const DESK = { x: 0, z: -9.25, yaw: Math.PI };           // where the boss sits when the game opens (src/scenes/intro.js)
const LIFT = .68;                                        // how far they have to pump the seat to reach his webcam
const SPOT = { x: 0, z: -3.4 };                          // where the empty chair ends up spinning

// ------------------------------------------------------------------ things
/** shares geometry + material, never touches userData, leaves out what `cut` says */
function cloneTree(o, cut) {
  if (cut && cut(o)) return null;
  let c;
  if (o.isInstancedMesh) { c = new THREE.InstancedMesh(o.geometry, o.material, o.count); c.instanceMatrix.copy(o.instanceMatrix); if (o.instanceColor) c.instanceColor = o.instanceColor; }
  else if (o.isSkinnedMesh) return null;
  else if (o.isMesh) c = new THREE.Mesh(o.geometry, o.material);
  else if (o.isLight || o.isSprite || o.isPoints) return null;
  else c = new THREE.Object3D();
  c.name = o.name; c.visible = o.visible; c.castShadow = o.castShadow; c.receiveShadow = o.receiveShadow; c.renderOrder = o.renderOrder;
  c.rotation.order = o.rotation.order; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale);
  c.userData.keep = true; c.frustumCulled = o.frustumCulled;
  for (const k of o.children) { const kc = cloneTree(k, cut); kc && c.add(kc); }
  return c;
}

let GL = null;
/** big square frames, thick, brown: the most famous glasses in software */
function makeGlasses() {
  if (!GL) {
    const frame = new THREE.MeshPhysicalMaterial({ color: 0x3a2114, roughness: .22, metalness: .05, clearcoat: 1, clearcoatRoughness: .15 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xdfeaff, roughness: .03, metalness: 0, transparent: true, opacity: .26, clearcoat: 1, envMapIntensity: 2.4, side: THREE.DoubleSide, depthWrite: false });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc9a35a, metalness: 1, roughness: .25 });
    const rr = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r * .8); s.quadraticCurveTo(w, h, w - r * .8, h); s.lineTo(-w + r * .8, h); s.quadraticCurveTo(-w, h, -w, h - r * .8); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
    const o = rr(.036, .030, .014), hole = rr(.0305, .0245, .011); o.holes.push(hole);
    const ring = new THREE.ExtrudeGeometry(o, { depth: .006, bevelEnabled: true, bevelSize: .0014, bevelThickness: .0014, bevelSegments: 3, curveSegments: 10 });
    const lens = new THREE.ShapeGeometry(hole, 10);
    GL = { frame, glass, gold, ring, lens, bar: new THREE.CapsuleGeometry(.0028, .012, 4, 8), arm: new THREE.BoxGeometry(.004, .0075, .118), tip: new THREE.BoxGeometry(.004, .008, .04), hinge: new THREE.BoxGeometry(.005, .006, .008) };
  }
  const g = new THREE.Group(); g.name = 'glasses';
  const M = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.userData.keep = true; m.castShadow = mat !== GL.glass; g.add(m); return m; };
  for (const s of [-1, 1]) {
    M(GL.ring, GL.frame, s * .042, 0, 0, 0, s * .1); M(GL.lens, GL.glass, s * .042, 0, .003, 0, s * .1);
    M(GL.hinge, GL.gold, s * .080, .014, -.002);
    M(GL.arm, GL.frame, s * .0815, .014, -.062, 0, 0, 0); M(GL.tip, GL.frame, s * .0805, .003, -.134, -.55, 0, 0);
  }
  M(GL.bar, GL.frame, 0, .010, .003, 0, 0, Math.PI / 2);
  return g;
}

let SH = null;
/** the light he used to sit in: a soft shaft, no real light, so nothing has to recompile */
function makeShaft() {
  if (!SH) {
    SH = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 1 } },
      vertexShader: 'varying vec3 p;varying vec3 n;varying vec3 v;void main(){p=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
      fragmentShader: 'uniform float t,a;varying vec3 p;varying vec3 n;varying vec3 v;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.2);float h=smoothstep(0.,.5,p.y/8.+.5)*.75+.25;float d=.86+.14*sin(p.x*7.+t*.4+sin(p.y*1.7-t*.23)*2.);gl_FragColor=vec4(vec3(.62,.76,1.)*e*h*d*.17*a,1.);}' });
    SH.toneMapped = false;
  }
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 2.7, 8.6, 48, 1, true), SH); m.position.y = 4.3; m.renderOrder = 8; m.castShadow = false; m.frustumCulled = false; return m;
}

// ------------------------------------------------------------------ people
const SIT = { hips: [-.10, 0, 0], spine: [.06, 0, 0], chest: [.04, 0, 0], neck: [.02, 0, 0], head: [.02, 0, 0], hipL: [-1.46, 0, .16], hipR: [-1.46, 0, -.16], knL: [1.28, 0, 0], knR: [1.28, 0, 0], ftL: [.35, 0, 0], ftR: [.35, 0, 0],
  shL: [-.42, 0, .86], shR: [-.42, 0, -.86], elL: [-.95, 0, -.25], elR: [-.95, 0, .25], handL: [.2, 0, 0], handR: [.2, 0, 0] };
const LEAN = { ...SIT, hips: [.10, 0, 0], spine: [.20, 0, 0], chest: [.16, 0, 0], neck: [-.12, 0, 0], head: [-.16, 0, 0], shL: [-.75, 0, .5], shR: [-.75, 0, -.5], elL: [-1.35, 0, -.5], elR: [-1.35, 0, .5] };
const SPREAD = { ...SIT, chest: [-.08, 0, 0], head: [-.05, 0, 0], shL: [-.75, 0, 1.15], shR: [-.75, 0, -1.15], elL: [-.55, 0, 0], elR: [-.55, 0, 0], handL: [-.5, 0, 0], handR: [-.5, 0, 0] };
const READ = { ...SIT, neck: [.18, 0, 0], head: [.20, 0, 0], shL: [-.82, 0, .16], elL: [-1.35, 0, -.35], handL: [-.25, 0, 0] };
const HAND_ON = { hips: [0, .25, 0], spine: [.03, .1, 0], chest: [.02, .12, 0], head: [.16, -.2, 0], shR: [-.35, 0, -.22], elR: [-.3, 0, 0], shL: [-1.35, 0, .2], elL: [-.18, 0, 0], handL: [-.3, 0, 0], hipL: [-.12, 0, .05], hipR: [.1, 0, -.05], knL: [.08, 0, 0], knR: [.1, 0, 0] };
const HOLD_GL = { spine: [.03, 0, 0], chest: [.05, 0, 0], neck: [.16, 0, 0], head: [.22, 0, 0], shL: [-.95, 0, -.1], elL: [-1.35, 0, -.45], shR: [-.95, 0, .1], elR: [-1.35, 0, .45], handL: [-.2, 0, 0], handR: [-.2, 0, 0], hipL: [-.03, 0, .06], hipR: [.03, 0, -.06], knL: [.04, 0, 0], knR: [.04, 0, 0] };
const PUT_ON = { ...HOLD_GL, neck: [-.04, 0, 0], head: [-.10, 0, 0], chest: [-.04, 0, 0], shL: [-1.55, 0, .22], elL: [-1.95, 0, -.62], shR: [-1.55, 0, -.22], elR: [-1.95, 0, .62] };
const JN = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'handL', 'shR', 'elR', 'handR', 'hipL', 'knL', 'ftL', 'hipR', 'knR', 'ftR'];

/** the winner as an actor: joints are set by hand on top of whatever the animator does */
function actor(G, S, e) {
  let rig = e && (e.rig || (e.body && e.body.j ? e.body : null)); const root = e ? (e.root || (rig && rig.root)) : null;
  if (!rig || !rig.j || !root) return null;
  const j = rig.j, cur = {}, from = {}, to = {}; let k = 1, d = .01, ez = soft;
  for (const n of JN) { const r = j[n] ? j[n].rotation : { x: 0, y: 0, z: 0 }; cur[n] = [r.x, r.y, r.z]; from[n] = cur[n].slice(); to[n] = cur[n].slice(); }
  const rest = (rig.rest && rig.rest.hipsY) || .95; const s = (rig.rest && rig.rest.scale) || 1;
  const A = { rig, root, j, rest, s, hy: rest, extra: null, walk: 0, ph: 0, legs: 0, t: 0, visible(v) { root.visible = v; },
    pose(p, t = .2, e2) { for (const n of JN) { from[n] = cur[n].slice(); to[n] = (p[n] || [0, 0, 0]).slice(); } k = 0; d = Math.max(.001, t); ez = e2 || soft; if (t <= 0) { k = 1; for (const n of JN) cur[n] = to[n].slice(); } },
    at(x, y, z, yaw) { root.position.set(x, y, z); if (yaw !== undefined) root.rotation.set(0, yaw, 0); if (e.pos && e.pos.set) { e.pos.set(x, 0, z); if (yaw !== undefined) e.yaw = yaw; } },
    update(dt) {
      A.t += dt; try { rig.update && rig.update(dt); } catch (err) { if (!A.bad) { A.bad = 1; console.warn('lose rig', err.message); } }
      k = Math.min(1, k + dt / d); const q = ez(k), w = A.walk;
      if (w) A.ph += dt * w * 5.2;
      const sn = Math.sin(A.ph), cs = Math.cos(A.ph), br = Math.sin(A.t * 2.1) * .02;
      for (const n of JN) { const c = cur[n], f = from[n], g = to[n]; for (let i = 0; i < 3; i++) c[i] = f[i] + (g[i] - f[i]) * q;
        let x = c[0], y = c[1], z = c[2];
        if (w) { if (n === 'hipL') x += -sn * .52; else if (n === 'hipR') x += sn * .52; else if (n === 'knL') x += .12 + Math.max(0, cs) * .85; else if (n === 'knR') x += .12 + Math.max(0, -cs) * .85; else if (n === 'shL') x += sn * .42; else if (n === 'shR') x += -sn * .42; else if (n === 'hips') { y += sn * .09; z += cs * .03; } else if (n === 'chest') y -= sn * .14; else if (n === 'elL' || n === 'elR') x -= .28; }
        if (A.legs) { const a = Math.sin(A.t * 3.3) * .30 * A.legs; if (n === 'knL') x += a - .1; else if (n === 'knR') x += -a - .1; }      // feet that don't reach the floor
        if (n === 'chest') x += br; if (n === 'head' && A.nod) x += A.nod;
        if (j[n]) j[n].rotation.set(x, y, z);
      }
      if (j.hips) j.hips.position.set(0, A.hy + (w ? Math.abs(cs) * .028 : 0), 0);
      A.extra && A.extra(dt);
    } };
  return A;
}

// ------------------------------------------------------------------ "is not responding"
const HANG = `
.lz{position:absolute;inset:0;font-family:"PanefulUI",Arimo,Geneva,Tahoma,sans-serif;color:#000}
.lz .veil{position:absolute;inset:0;background:rgba(246,247,250,.58);-webkit-backdrop-filter:saturate(.12) brightness(1.18);backdrop-filter:saturate(.12) brightness(1.18)}
.lz .bar95{position:absolute;left:0;right:0;top:0;height:4.4vh;background:linear-gradient(90deg,#7d7f86,#b9bbc2);color:#e9e9ee;font-weight:700;font-size:2.1vh;display:flex;align-items:center;padding:0 1vh;gap:1vh;box-shadow:inset 0 .25vh 0 #dfdfdf,inset .25vh 0 0 #dfdfdf,inset 0 -.25vh 0 #6b6b6b}
.lz .bar95 i{width:2.5vh;height:2.5vh;display:block}.lz .bar95 span{flex:1}
.lz .bar95 u,.lz .dlg u{text-decoration:none;width:2.7vh;height:2.5vh;line-height:2.2vh;text-align:center;background:#c3c3c3;color:#000;font-weight:900;font-size:1.8vh;box-shadow:inset -.2vh -.2vh 0 #404040,inset .2vh .2vh 0 #fff}
.lz .dlg{position:absolute;left:50%;top:52%;width:62vh;margin-left:-31vh;background:#c3c3c3;padding:.4vh;box-shadow:inset -.25vh -.25vh 0 #0a0a0a,inset .25vh .25vh 0 #dfdfdf,inset -.5vh -.5vh 0 #808080,inset .5vh .5vh 0 #fff,0 2.2vh 7vh rgba(0,0,0,.45)}
.lz .dlg h4{margin:.35vh;padding:.55vh .8vh;background:linear-gradient(90deg,#06067e,#1c7fce);color:#fff;font-size:2.05vh;display:flex;align-items:center}.lz .dlg h4 span{flex:1}
.lz .dlg .in{display:flex;gap:2.4vh;padding:2.4vh 2.6vh 1.4vh;font-size:2.15vh;line-height:1.42}.lz .dlg .in svg{width:6.4vh;height:6.4vh;flex:none}
.lz .dlg b{font-weight:700}
.lz .dlg .bt{display:flex;justify-content:flex-end;gap:1.4vh;padding:.8vh 2.2vh 2.2vh}
.lz .dlg .bt div{min-width:17vh;text-align:center;font-size:2.1vh;padding:.9vh 0;background:#c3c3c3;box-shadow:inset -.25vh -.25vh 0 #0a0a0a,inset .25vh .25vh 0 #fff,inset -.5vh -.5vh 0 #808080}
.lz .dlg .bt .e{outline:.18vh solid #000}
.lz .dlg .bt .e.dn{box-shadow:inset .25vh .25vh 0 #0a0a0a,inset .5vh .5vh 0 #808080;padding:1.1vh 0 .7vh .3vh}
.lz .cur{position:absolute;left:0;top:0;width:4.2vh;height:4.2vh;filter:drop-shadow(.3vh .4vh 0 rgba(0,0,0,.35))}`;
const ICON = `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#d40000" stroke="#600" stroke-width="1"/><path d="M10 10l12 12M22 10L10 22" stroke="#fff" stroke-width="4" stroke-linecap="square"/></svg>`;
const PANE = `<i><svg viewBox="0 0 20 20" width="100%" height="100%"><rect x="1" y="1" width="18" height="18" fill="#fff" stroke="#444"/><path d="M10 1v18M1 10h18" stroke="#444" stroke-width="2"/><rect x="2.5" y="2.5" width="6.4" height="6.4" fill="#8fb4d8"/><rect x="11.2" y="11.2" width="6.4" height="6.4" fill="#8fb4d8"/></svg></i>`;
const CURS = `<svg class="cur" viewBox="0 0 16 16"><path d="M2 1v12l3.2-3 2 4.6 2-.9-2-4.5h4.4z" fill="#fff" stroke="#000" stroke-width="1" stroke-linejoin="round"/></svg>`;
const WHY = [
  ['This CEO is not responding.', 'If you end it now, all unsaved shareholder value will be lost.'],
  ['This CEO is not responding.', 'It is waiting for somebody else to do it.'],
  ['This CEO has performed an illegal operation.', 'Several, in fact. Legal has asked us not to list them.'],
  ['This CEO is still not responding.', 'Have you tried replacing it?'],
  ['This CEO has stopped working.', 'Accounting would like to know when it started.'],
  ['This CEO is not responding.', 'It is the first quiet minute this company has had since 1995.'],
];

export default {
  id: 'lose', max: 40, canSkip: true,

  * run(G, S) {
    const e = S.data.emp || G.emp, id = e && e.def && e.def.id, boss = G.boss, bp = boss && boss.pos ? V(boss.pos.x, 0, boss.pos.z) : V(0, 0, 0), byaw = (boss && boss.yaw) || 0;
    const seenIt = (G.save && G.save.announced && G.save.announced[id]) || 0;
    let a = null; try { a = (ANN.announcementFor || ANN.default.announcementFor)(id, G); } catch (err) { console.warn('lose: no announcement', err.message); }
    const mode = S.data.mode || (S.first ? 'full' : (a ? a.first : !seenIt) ? 'mid' : 'short');
    const lines = normal(a, mode), nLoss = (G.save && G.save.losses) || 1;
    S.blend = 0; S.bars(false);
    G.flags.lostTo = id; G.bus.emit('lose:start', { emp: e, mode });
    // they know this one: a tap is enough to be back in the fight (but not the button they were still hammering when it happened)
    if (mode === 'short') S.par((function* () {
      let armed = false; const D = G.director; const pad = () => { try { for (const p of navigator.getGamepads()) if (p && p.buttons && (p.buttons[0].pressed || p.buttons[9].pressed)) return true; } catch (err) { void err; } return false; };
      for (;;) { const down = !!(D && D._kb) || pad(); if (!down && S.t > .45) armed = true; if (armed && down) { D.skip(); return; } yield; }
    })());

    // ---------------------------------------------------------------- 1. the picture hangs
    const ep = e && e.pos ? V(e.pos.x, 0, e.pos.z) : V(bp.x, 0, bp.z + 3), side = V(ep.z - bp.z, 0, -(ep.x - bp.x)); if (side.lengthSq() < .01) side.set(1, 0, 0); side.normalize();
    const mid = bp.clone().lerp(ep, Math.min(.42, 1.1 / Math.max(.1, bp.distanceTo(ep)))), room = c => { c.x = clamp(c.x, -15.8, 15.8); c.z = clamp(c.z, -12.2, 12.2); return c; };
    if (Math.abs(mid.x + side.x * 5) > 15.5 || Math.abs(mid.z + side.z * 5) > 12) side.negate();
    const from = clearest(G, [1, -1].flatMap(g => [[5.6, 1.0], [4.7, 1.2]].map(([o, h]) => ({ g, o, h, p: room(mid.clone().addScaledVector(side, o * g).setY(h)) }))), [bp.clone().setY(1.4), bp.clone().setY(2.4), ep.clone().setY(1.4)]);      // no furniture between us and him
    const c0 = from.p, c1 = room(mid.clone().addScaledVector(side, (from.o - .6) * from.g).setY(from.h + .15));
    S.shot({ p: c0, l: mid.clone().setY(1.75), fov: 40, roll: 3, to: { p: c1, roll: 1.5 }, dur: 3, hand: 0, ease: 'lin' });
    try { G.audio && G.audio.hang && (G.audio.hang(true, .07), S.at(.3, () => G.audio.hang(false))); } catch (err) { void err; }
    S.end(() => { try { G.audio && G.audio.hang && G.audio.hang(false); } catch (err) { void err; } });
    const why = nLoss <= 1 ? WHY[0] : WHY[(nLoss - 1) % WHY.length];
    const ui = S.dom(`<style>${HANG}</style><div class="lz"><div class="veil"></div><div class="bar95">${PANE}<span>Will Portcullis, Chief Executive Officer (Not Responding)</span><u>_</u><u>□</u><u>×</u></div>
      <div class="dlg" style="opacity:0"><h4><span>End Task - Will Portcullis</span><u>×</u></h4><div class="in">${ICON}<div><b>${why[0]}</b><br>${why[1]}</div></div><div class="bt"><div class="e">End Task</div><div class="w">Wait</div></div></div>${CURS}</div>`);
    if (ui) ui.querySelector('.cur').style.opacity = 0;
    // the stage is built while the picture hangs anyway
    yield;
    const st = stage(G, S, e, boss, bp, byaw);
    if (ui) {
      const dlg = ui.querySelector('.dlg'), cur = ui.querySelector('.cur'), btn = ui.querySelector('.e'), wb = ui.querySelector('.w');
      yield mode === 'full' ? .32 : .1; dlg.style.opacity = 1; S.sfx('error', { vol: 1 });
      const R = btn.getBoundingClientRect(), Q = wb.getBoundingClientRect(), W = innerWidth, H = innerHeight;
      const end = [R.left + R.width * .55, R.top + R.height * .5], wait = [Q.left + Q.width * .4, Q.top + Q.height * .55], start = [W * .86, H * .97], put = (x, y) => { cur.style.transform = `translate(${x}px,${y}px)`; };
      put(...start); cur.style.opacity = 1;
      if (mode === 'full') { yield .2; yield* S.tw(.38, k => put(lerp(start[0], wait[0], k), lerp(start[1], wait[1], k) - Math.sin(k * Math.PI) * 60), 'inOut'); yield .24; yield* S.tw(.2, k => put(lerp(wait[0], end[0], k), lerp(wait[1], end[1], k)), 'inOut'); yield .1; }
      else yield* S.tw(.24, k => put(lerp(start[0], end[0], k), lerp(start[1], end[1], k) - Math.sin(k * Math.PI) * 40), 'inOut');
      btn.classList.add('dn'); S.sfx('mouse_click', { vol: 1.3 }); yield .085; ui.remove();
    } else yield .5;

    // ---------------------------------------------------------------- 2. task ended
    G.bus.emit('lose:topple', {}); S.sfx('lose_topple', { vol: 1 }); S.shake(1, .5);
    if (e && e.rig && e.rig.mood) e.rig.mood('focus');
    // from the side: the chair, him on his way out of it, the floor he lands on. On whichever side nothing stands in between
    const fall = st.fallDir, across = V(-fall.z, 0, fall.x), half = bp.clone().addScaledVector(fall, st.man ? 1.15 : 0), seats = [], mids = [bp.clone().setY(1.5), half.clone().setY(1.2), bp.clone().addScaledVector(fall, st.man ? 2.3 : 0).setY(.6)];
    const sides = [-1, 1].sort((u, v) => { const f = w => { const q = half.clone().addScaledVector(across, 5 * w); return Math.hypot(q.x / 18, q.z / 13); }; return f(u) - f(v); });
    for (const [along, off, h] of [[.3, 5.2, .8], [.9, 4.8, .85], [-.6, 5.2, .9], [1.7, 4.6, 1], [.4, 4.2, 1.5], [.4, 3.8, 2.3]]) for (const sd of sides) seats.push({ p: half.clone().addScaledVector(fall, along).addScaledVector(across, off * sd).setY(h) });
    const low = clearest(G, seats, mids).p, eye = V(0, 0, 0); low.x = clamp(low.x, -16.8, 16.8); low.z = clamp(low.z, -11.4, 11.4);
    S.shot({ p: low, l: () => { const q = st.lookFall(); return eye.set(lerp(half.x, q.x, .45), st.man ? lerp(1.45, .5, st.fallK) : 1.4, lerp(half.z, q.z, .45)); }, fov: 45, roll: -3, to: { roll: 1.5, fov: 40 }, dur: 1.5, hand: .35, ease: 'out' });
    st.topple(mode === 'full' ? 1.25 : .85);
    if (mode !== 'short') S.title('EXECUTIVE FELLED', { style: 'win', low: true, dur: mode === 'full' ? 1.8 : 1.3, in: .1 });   // the hero's banner. You are what it is about.
    S.sfx('braam', { vol: .55, rate: .8 });
    yield mode === 'full' ? 1.45 : mode === 'mid' ? 1.0 : .7;      // long enough to see him land

    if (mode === 'full') {
      // -------------------------------------------------------------- 3. his glasses, very close
      S.sfx('lose_glasses', { vol: 1 });
      st.dropGlasses();
      S.shot({ p: [SPOT.x + 1.02, .115, SPOT.z + 1.75], l: () => st.gl.getWorldPosition(st.v).setY(st.v.y * .7 + .03), fov: 26, roll: 5, to: { p: [SPOT.x + .92, .10, SPOT.z + 1.62], roll: 2 }, dur: 1.5, hand: .35, dof: { dist: .75, blur: 1 } });
      yield 1.12;

      // -------------------------------------------------------------- 4. an empty chair in front of a wall of faces
      G.bus.emit('lose:cheer', { emp: e }); cheer(G); S.sfx('lose_cheer', { vol: .55 }); S.sfx('lose_spin', { vol: .9 });
      st.spinAlone(); S.bars(true);
      S.shot({ p: [SPOT.x + .55, .52, SPOT.z + 6.3], l: [SPOT.x, 1.75, SPOT.z], fov: 38, roll: 0, to: { p: [SPOT.x + .2, .62, SPOT.z + 5.2] }, dur: 3, hand: .3, ease: 'lin' });
      if (st.A) st.walkIn();
      yield 1.8;

      // -------------------------------------------------------------- 5. they fit. sort of
      S.shot({ p: () => st.face([.42, -.16, .95]), l: () => st.face([0, .03, 0]), fov: 30, roll: -3, to: { p: () => st.face([.22, -.12, .74]), roll: 0 }, dur: 1.5, hand: .3, dof: { dist: .85, blur: .8 } });
      st.takeGlasses(); yield .34; st.putOn(); yield .28; S.sfx('china', { vol: .8, rate: 1.5 }); st.glint(); yield 1.0;      // hands down again: the face, with his glasses on it
    } else { st.wearGlasses(); }

    // ---------------------------------------------------------------- 6. the webcam, exactly where it was this morning
    S.bars(false); st.toDesk(mode);
    S.shot({ p: [0, 2.52, -12.3], l: () => [0, 2.78 + Math.min(0, st.lift - LIFT) * .7 - (st.sits() ? 0 : .3), -9.25], damp: 7, fov: 37, to: { p: [0, 2.56, -11.95], fov: 34 }, dur: 7, hand: .12, dof: .55 });   // the same numbers as shot 2 of the opening, once they're up: until then the lens goes down with the chair, so that the face stays in the picture
    G.bus.emit('newCEO', { emp: e, id, chat: a && a.chat, mode });
    for (const l of lines) { try { const f = G.empVoice && G.empVoice.find && G.empVoice.find(id, l.t); if (f && f.dur) l.d = f.dur + .12; } catch (err) { void err; } }
    const say = (l, extra) => { const o = { dur: l.d + .25, ...extra }; if (l.vo) o.voice = l.vo; S.say(id || 'employee', l.t, { name: (e && e.def && e.def.name) || 'New CEO', ...o }); try { e.rig.talk && e.rig.talk(Math.max(.5, l.d - .15)); } catch (err) { void err; } };
    const others = ((G.meeting && G.meeting.people) || []).filter(p => p && p.id !== 'boss' && p.id !== id && p.status !== 'left').map(p => p.id); let ci = 0;
    const reply = (n, d0) => { const list = (a && a.chat) || []; for (let q = 0; q < n && ci < list.length; q++, ci++) { const m = list[ci]; let w = m.who; if (w === 'any' || (others.length && !others.includes(w))) w = others.length ? others[(ci * 5 + nLoss) % others.length] : 'any'; try { typeof G.chat === 'function' && G.chat(w, m.text, { delay: d0 + q * .55 }); } catch (err) { void err; } } };
    const faces = (what, sec) => { try { const T = G.tiles || (G.meeting && G.meeting.tiles); T && T.act && T.act('all', what, sec); } catch (err) { void err; } };
    if (mode === 'full') yield* st.hopOn(true); else if (mode === 'mid') yield .3;
    let i = 0;
    if (mode !== 'short') { say(lines[0]); i = 1; yield* st.pumpUp(Math.max(.9, lines[0].d - .1)); G.bus.emit('lose:silence', {}); yield .12; }
    else { st.risen(); st.villain(); yield .16; }
    for (; i < lines.length; i++) {
      const l = lines[i], last = i === lines.length - 1; let used = 0;
      if (last && mode !== 'short' && i > 1) {            // over their shoulder: the party stops. The last line already starts over the faces
        st.peek = .36;      // from behind, his chair would hide them completely
        S.shot({ p: [-.2, 3.0, -4.5], l: [3.2, 3.7, -13.8], fov: 34, to: { p: [-.35, 3.0, -4.9] }, dur: 2.2, hand: .25, dof: 0 });      // whoever sits there now, from behind, and the faces they're talking to
        faces('shock', 2.6); reply(2, .05); G.bus.emit('lose:silence', {}); yield .5; say(l); used = Math.min(.8, l.d * .4); yield used; st.peek = 0;
        S.shot({ p: [.32, 2.5, -12.2], l: [.05, 2.72, -9.25], fov: 34, to: { p: [.2, 2.58, -11.5], l: [0, 2.76, -9.25], fov: 31 }, dur: 4.4, hand: .14, dof: .8 });   // shot 6 of the opening
        st.act(l.act, last);
      } else { st.act(l.act, last); say(l); }
      yield Math.max(.2, l.d - used) + (last ? .12 : .06);
      if (last) {
        const rb = e && e.rig && e.rig.robot && e.rig.robot.s; if (rb) { rb.frozen = true; S.sfx('remote_freeze', { vol: .8 }); yield .7; }
        st.lookIntoLens(); yield mode === 'short' ? .3 : .6;
      }
    }
    if (mode !== 'short') reply(2, 0);
    S.sfx('ui_leave', { vol: 1 }); S.fade(1, 0, '#000'); yield .06;
  },

  skip(G, S) { void S; try { G.bus.emit('newCEO', { emp: G.emp, id: G.emp && G.emp.def && G.emp.def.id, skipped: true }); } catch (e) { void e; } },

  // the picture inside the end screen ("... is the organizer now"): whoever beat you, live, in your chair in front of your webcam. Watched or skipped,
  // it's the same picture. endscreens.js starts it when the screen opens and ends it before anything else begins.
  desk: {
    id: 'lose_desk', canSkip: false,
    * run(G, S) {
      const e = G.emp, b = G.boss; S.blend = 0; S.bars(false);
      if (e && b) {
        const st = stage(G, S, e, b, V(b.pos.x, 0, b.pos.z), b.yaw || 0);
        st.toDesk('short'); st.risen(); st.act('lean', true);
        S.shot({ p: [0, 2.56, -11.95], l: [0, 2.80, -9.25], fov: 36, dur: 60, hand: .12, dof: .55, quiet: true });
        for (let i = 0; ; i++) { yield 4.5; st.act(['spread', 'lean', 'sit'][i % 3], false); }
      }
      for (;;) yield 1;
    },
  },
};

/** broken bits lying around a place: out of the picture (a brick in front of his glasses) */
export function sweep(G, x, z, r) {
  try { for (const n of ['fx-debris', 'destruction']) { const g = G.scene.getObjectByName(n); g && g.traverse(o => { if (!o.isInstancedMesh || !o.count) return; const a = o.instanceMatrix.array; let any = false;
    for (let i = 0; i < o.count; i++) { const k = i * 16, dx = a[k + 12] - x, dz = a[k + 14] - z; if (dx * dx + dz * dz < r * r && a[k + 13] < 1.2) { a.fill(0, k, k + 11); any = true; } } if (any) o.instanceMatrix.needsUpdate = true; }); } } catch (err) { console.warn('lose sweep', err.message); }
}

const cheer = G => { try { const T = G.meeting && G.meeting.tiles; T && T.act && T.act('all', 'cheer', 5); } catch (err) { void err; } };

/** whatever shape the writers hand over → [{t, d, act, vo}] */
function normal(a, mode) {
  const est = t => Math.max(.9, .45 + t.length * .058);
  let L = [];
  if (a && Array.isArray(a.lines)) L = a.lines.map(l => typeof l === 'string' ? { t: l } : { ...l });
  else if (a) { if (mode !== 'short') L.push({ t: a.opener || ANN.OPENER || 'Can everyone hear me? Good.' }); L.push({ t: a.text, vo: a.voice }); }
  if (!L.length) L = [{ t: 'Can everyone hear me? Good.' }, { t: 'You are all still fired.' }];
  if (mode !== 'short' && L.length < 2) L.unshift({ t: ANN.OPENER || 'Can everyone hear me? Good.' });
  if (mode === 'short') L = [L[L.length - 1]];
  const acts = ['sit', 'read', 'look', 'lean', 'spread'];
  L.forEach((l, i) => { l.d = l.d || est(l.t); if (!l.act) l.act = i === 0 ? 'sit' : i === L.length - 1 ? 'lean' : acts[(i + l.t.length) % acts.length]; });
  return L;
}

// ------------------------------------------------------------------ the stage: chair, man, glasses, winner
function stage(G, S, e, boss, bp, byaw) {
  const st = { v: V(0, 0, 0), t: 0, A: actor(G, S, e) }, A = st.A, v2 = V(0, 0, 0);
  const body = boss && boss.body, bRoot = (boss && (boss.root || (body && body.root))) || null, bj = (body && body.j) || (boss && boss.j) || {};
  const form1 = !!(bj.seat && bj.base && bj.hips);
  const hidden = []; const hide = o => { if (o && o.visible) { o.visible = false; hidden.push(o); } };
  let made = null, src = form1 ? bRoot : null;
  if (!form1) { try { const bv = (G.systems || []).find(x => x.bodies && x.bodies[1]); made = bv ? bv.bodies[1] : null; } catch (err) { void err; } src = made && made.root;
    // the blue light of the change only leaves his materials when that body is updated, and it hasn't been since: his green leather chair would be blue plastic
    try { if (made && made.setGlow && made.update) { made.setGlow(0); made.update(.3); made.update(.01); } } catch (err) { void err; } }
  if (!src && CB) { try { made = CB(G, 1); src = made.root; } catch (err) { console.warn('lose chair', err.message); } }

  // the chair, without anybody in it
  const chair = new THREE.Group(); chair.name = 'emptyChair'; S.add(chair); chair.userData.keep = true;
  const inner = src ? cloneTree(src, o => o.name === 'hips') : null;
  if (inner) { inner.position.set(0, 0, 0); inner.quaternion.identity(); inner.visible = true; chair.add(inner); }
  const seat = inner && inner.getObjectByName('seat'), seatY0 = seat ? seat.position.y : .62, scl = src ? (src.getObjectByName('root') || src).scale.y || 1.72 : 1.72;
  if (seat) seat.rotation.set(0, 0, 0);
  const seatTop = (seatY0 + .06) * scl; st.lift = 0;
  chair.position.set(bp.x, 0, bp.z); chair.rotation.y = byaw; st.chair = chair;
  st.setLift = m => { st.lift = m; if (seat) seat.position.y = seatY0 + m / scl; };

  // the man, without his chair (form 1: his own body, thrown out of it), or what is left of the paperclip (form 2)
  st.fallDir = V(-Math.sin(byaw), 0, -Math.cos(byaw));
  if (e && e.pos) { const d = V(bp.x - e.pos.x, 0, bp.z - e.pos.z); if (d.lengthSq() > .05) st.fallDir.copy(d.normalize()); }
  if (Math.abs(bp.x + st.fallDir.x * 5) > 16 || Math.abs(bp.z + st.fallDir.z * 5) > 12.4) st.fallDir.negate();
  let srcGl = null; if (bRoot) bRoot.traverse(o => { if (o.name === 'glasses' && !srcGl) srcGl = o; });
  if (form1) {
    const man = bj.man || bj.hips.parent, inv = new THREE.Matrix4(), M0 = new THREE.Matrix4(), M = new THREE.Matrix4(), T = new THREE.Matrix4(), keep = [man.position.clone(), man.quaternion.clone(), man.scale.clone()];
    bRoot.updateWorldMatrix(true, true); inv.copy(man.parent.matrixWorld).invert(); M0.copy(man.matrixWorld);
    st.p0 = bj.hips.getWorldPosition(V(0, 0, 0)); st.manPos = st.p0.clone(); st.mj = bj; st.man = man;
    st.setMan = (pos, q) => { st.manPos.copy(pos); M.makeRotationFromQuaternion(q).setPosition(pos.x, pos.y, pos.z).multiply(T.makeTranslation(-st.p0.x, -st.p0.y, -st.p0.z)).multiply(M0).premultiply(inv).decompose(man.position, man.quaternion, man.scale); };
    S.end(() => { man.position.copy(keep[0]); man.quaternion.copy(keep[1]); man.scale.copy(keep[2]); man.visible = true; });
    if (bj.chair) hide(bj.chair); else for (const n of ['base', 'back', 'armrestL', 'armrestR']) hide(bj[n]);
    if (srcGl) hide(srcGl);
  } else if (bRoot) { st.clip = bRoot; st.clipS = bRoot.scale.x; chair.visible = false; }
  S.end(() => { for (const o of hidden) o.visible = true; if (st.clip) { st.clip.scale.setScalar(st.clipS); st.clip.rotation.set(0, st.clip.rotation.y, 0); st.clip.position.y = 0; st.clip.visible = !G.boss || G.boss.phase === 2; } if (gl.parent) gl.parent.remove(gl); if (A) { A.root.scale.setScalar(1); } });

  let gl = null; if (HEAD && HEAD.buildGlasses) { try { gl = HEAD.buildGlasses({}); gl.traverse(o => { o.userData.keep = true; }); st.lens = gl.userData && gl.userData.lensMat && gl.userData.lensMat.uniforms; } catch (err) { console.warn('lose glasses', err.message); gl = null; } }
  if (!gl) gl = srcGl && form1 ? cloneTree(srcGl) : makeGlasses(); st.gl = gl; gl.name = 'glassesFree'; gl.visible = true;
  // whatever they were made for, in the hand they are .165 m * 1.5 wide: far too big for anybody normal
  { const g0 = new THREE.Group(); g0.add(gl); gl.position.set(0, 0, 0); gl.quaternion.identity(); gl.scale.setScalar(1); const box = new THREE.Box3().setFromObject(g0), sz = box.getSize(V(0, 0, 0)), c = box.getCenter(V(0, 0, 0)); g0.remove(gl); st.glK = .232 / Math.max(.02, sz.x); st.glC = V(c.x, c.y, box.max.z); }
  const G2 = new THREE.Group(); G2.add(gl); gl.scale.setScalar(st.glK); gl.position.set(-st.glC.x * st.glK, -st.glC.y * st.glK, -st.glC.z * st.glK); st.gl = G2; S.add(G2); G2.userData.keep = true; G2.visible = false;

  const shaft = makeShaft(); shaft.visible = false; S.add(shaft); st.shaft = shaft;
  const glint = new THREE.Sprite(glintMat()); glint.renderOrder = 50; glint.userData.keep = true; S.add(glint);
  st.dust = makeDust(); S.add(st.dust); st.dust.visible = false;

  const run = []; const go = (d, f, done) => { const r = { t: 0, d, f, done }; run.push(r); return r; };
  let spin = 0, spinV = 0, seated = false, wear = false;
  // every frame, before the camera
  S.par((function* () { for (;;) { const dt = S.dt; st.t += dt; SH.uniforms.t.value = st.t;
    for (let i = 0; i < run.length; i++) { const r = run[i]; r.t += dt; const k = clamp(r.t / r.d, 0, 1); r.f(k, dt); if (k >= 1) { run.splice(i--, 1); r.done && r.done(); } }
    if (spinV) { spin += spinV * dt; if (seat) seat.rotation.y = spin; else chair.rotation.y = spin; }
    if (A) { if (seated) { const y = seatTop + st.lift + (st.peek || 0); A.root.position.set(chair.position.x, 0, chair.position.z); A.hy = y + .085 * A.s; const f = .16; A.root.position.x += Math.sin(st.yaw) * f; A.root.position.z += Math.cos(st.yaw) * f; A.root.rotation.y = st.yaw; if (seat) { seat.rotation.y = st.yaw - chair.rotation.y; } } A.update(dt); }
    if (wear && A) { A.j.head.updateWorldMatrix(true, false); }
    if (st.dust.visible) st.dust.material.uniforms.t.value = st.t; if (st.glow) st.glow();
    yield; } })());

  // -- 2
  st.fallK = 0; st.lookFall = () => st.man ? v2.copy(st.manPos).setY(Math.max(.55, st.manPos.y * .9 + .2) + .95 * (1 - st.fallK)) : v2.set(bp.x, 1.2, bp.z);
  st.topple = d => {
    { const w = G.room && G.room.osworld; if (w && w.k > 0 && w.set) { const k0 = w.k; go(d * .8, k => { try { w.set(k0 * (1 - k)); } catch (err) { void err; } }); } }
    if (st.man) {
      const p0 = st.p0.clone(), np = V(0, 0, 0), ax = V(st.fallDir.z, 0, -st.fallDir.x), q = new THREE.Quaternion(), J = st.mj, base = {}; for (const n of ['upperL', 'upperR', 'foreL', 'foreR', 'thighL', 'thighR', 'shinL', 'shinR', 'head', 'spine']) if (J[n]) base[n] = [J[n].rotation.x, J[n].rotation.y, J[n].rotation.z];
      const mix = (n, x, y, z, k) => { if (J[n]) J[n].rotation.set(lerp(base[n][0], x, k), lerp(base[n][1], y, k), lerp(base[n][2], z, k)); };
      let hit = false;
      go(d, k => {
        const f = clamp(k / .62, 0, 1), up = Math.sin(Math.min(1, f * 1.05) * Math.PI) * .55, y = lerp(p0.y, .34, f * f) + up * (1 - f * .4);
        np.set(p0.x + st.fallDir.x * 2.3 * out3(k), y + (k > .62 ? Math.sin(clamp((k - .62) / .2, 0, 1) * Math.PI) * .12 : 0), p0.z + st.fallDir.z * 2.3 * out3(k));
        st.fallK = soft(f); q.setFromAxisAngle(ax, lerp(0, 1.52, soft(f))); st.setMan(np, q);
        const w = Math.sin(k * 22) * .3 * (1 - k), a = soft(k / .3);
        mix('upperL', -2.7 + w, 0, .7, a); mix('upperR', -2.4 - w, 0, -.8, a); mix('foreL', -.5, 0, 0, a); mix('foreR', -.3, 0, 0, a);
        mix('thighL', -1.1 - w, 0, .3, a); mix('thighR', -.55 + w, 0, -.3, a); mix('shinL', .7, 0, 0, a); mix('shinR', .35, 0, 0, a); mix('head', -.45, .25, .1, a);
        if (!hit && k > .6) { hit = true; S.shake(.45, .3); try { G.fx.spawn('dust', np.clone().setY(.1), { scale: 2 }); G.fx.spawn('impact', np.clone().setY(.1), { scale: 1.4 }); } catch (err) { void err; } G.bus.emit('lose:thud', {}); }
      });
      const c0 = chair.position.clone(); spinV = 9; go(d * 1.2, k => { chair.position.set(c0.x - st.fallDir.x * -.9 * out3(k), 0, c0.z - st.fallDir.z * -.9 * out3(k)); spinV = lerp(9, 4, k); chair.rotation.z = Math.sin(k * 14) * .12 * (1 - k); });
      // the glasses leave him first, straight at the camera
      G2.visible = true; const g0 = p0.clone().setY(p0.y + 1.1), k0 = 2.1; G2.scale.setScalar(k0);
      go(d * .95, k => { G2.position.set(g0.x + st.fallDir.x * 4.1 * k + st.fallDir.z * .85 * k, g0.y + 1.5 * k - 3.1 * k * k, g0.z + st.fallDir.z * 4.1 * k - st.fallDir.x * .85 * k); G2.rotation.set(k * 5.2, k * 3.4, k * 2.2); });
    } else if (st.clip) {
      const y0 = st.clip.position.y, s0 = st.clipS;
      try { body.defeat && body.defeat(1); } catch (err) { void err; }
      go(d, k => { const a = soft(k); st.clip.scale.set(s0 * lerp(1, .02, a), s0 * lerp(1, .02, a), s0 * lerp(1, .02, a)); st.clip.position.y = y0 + Math.sin(k * Math.PI) * 1.6; st.clip.rotation.x = k * 9; st.clip.rotation.z = k * 5; }, () => { st.clip.visible = false; S.sfx('clip-tap', { vol: 1, rate: 1.4 }); });
    }
  };
  st.office = () => { const w = G.room && G.room.osworld; try { if (w && w.k > 0 && w.set) w.set(0); } catch (err) { void err; } };
  // furniture that stands between the camera and the empty chair is out of the picture (and back afterwards)
  st.clear = () => { try { for (const p of (Array.isArray(G.props) ? G.props : [])) { const o = p && p.obj; if (!o || !o.visible || p.broken) continue; const x = p.x ?? o.position.x, z = p.z ?? o.position.z, r = p.r || .8; if (z > SPOT.z - 2.6 - r && z < SPOT.z + 7.4 + r && Math.abs(x - SPOT.x - .3) < 2.3 + r) hide(o); } } catch (err) { console.warn('lose props', err.message); } };
  // -- 3
  st.dropGlasses = () => { st.office(); run.length = 0; st.clear();
    if (st.man) st.man.visible = false; if (st.clip) st.clip.visible = false; chair.visible = true;
    chair.position.set(SPOT.x, 0, SPOT.z); chair.rotation.set(0, 1.03, 0); spinV = 3.4; sweep(G, SPOT.x + .85, SPOT.z + 1.35, 1.5); shaft.visible = true; shaft.position.set(SPOT.x, 4.3, SPOT.z); st.dust.visible = true; st.dust.position.set(SPOT.x, 0, SPOT.z);
    if (A) A.visible(false);
    const X = SPOT.x + .72, Z = SPOT.z + 1.05; G2.scale.setScalar(1.32); G2.visible = true; st.floorGl = [X, Z];
    go(1.0, k => { // three bounces, then it rocks
      const t = k * 1.0; let y = 0; const B = [[0, .36, .62], [.36, .66, .13], [.66, .84, .035]]; for (const [a, b, h] of B) if (t >= a && t < b) { const q = (t - a) / (b - a); y = a === 0 ? h * (1 - q * q) : h * 4 * q * (1 - q); }
      const r = Math.max(0, 1 - t / .84), rk = Math.sin(t * 34) * .06 * Math.max(0, t - .36) * (1 - t);
      G2.position.set(X + r * .16, y + .088, Z - r * .22); G2.rotation.set(-.12 + r * 4.6, .55 + r * 2.4, rk + r * 3.2);
    });
  };
  // -- 4
  st.spinAlone = () => {
    chair.visible = true; spinV = 2.7;
    go(3, k => { if (!st.stopped) spinV = lerp(2.7, 1.5, k); });
  };
  st.walkIn = () => {
    A.visible(true); A.root.scale.setScalar(1); A.pose({ spine: [.05, 0, 0], head: [.06, .1, 0], shL: [-.05, 0, .1], shR: [-.05, 0, -.1] }, 0); A.walk = 1.05; A.hy = A.rest; const from = V(SPOT.x + 1.35, 0, SPOT.z + 4.3), to2 = V(SPOT.x + .92, 0, SPOT.z + .72);
    try { A.rig.mood && A.rig.mood('calm'); } catch (err) { void err; }
    const yaw = Math.atan2(to2.x - from.x, to2.z - from.z);
    go(1.32, k => { A.at(lerp(from.x, to2.x, k), 0, lerp(from.z, to2.z, k), yaw); }, () => {
      A.walk = 0; A.pose(HAND_ON, .16, out3); st.stopped = true; G.bus.emit('lose:stop', {});
      go(.12, k => { spinV = 2 * (1 - k); }, () => { spinV = 0; go(.35, k => { if (seat) seat.rotation.y = spin + Math.sin(k * 9) * .07 * (1 - k); }); });
      go(.5, k => { A.root.rotation.y = lerp(yaw, yaw + .5, soft(k)); });
    });
  };
  // -- 5
  const grips = on => { const r = A && A.rig; if (r) for (const n of ['gripR', 'gripL']) if (r[n]) r[n].visible = on; };      // nobody puts glasses on with a golf club in the way
  S.end(() => grips(true));
  st.face = off => { if (!A) return v2.set(SPOT.x + off[0], 1.6 + off[1], SPOT.z + 1 + off[2]); const h = A.j.head; h.updateWorldMatrix(true, false); const w = h.getWorldPosition(st.v), y = A.root.rotation.y, s = Math.sin(y), c = Math.cos(y); return v2.set(w.x + c * off[0] + s * off[2], w.y + .09 + off[1], w.z - s * off[0] + c * off[2]).clone(); };
  const inHands = k => { if (!A) return; A.j.handL.updateWorldMatrix(true, false); A.j.handR.updateWorldMatrix(true, false); const a = A.j.handL.getWorldPosition(V(0, 0, 0)), b = A.j.handR.getWorldPosition(V(0, 0, 0)); a.add(b).multiplyScalar(.5); void k; return a; };
  st.takeGlasses = () => {
    run.length = 0; spinV = 0; if (!A) return; grips(false); A.walk = 0; A.at(SPOT.x + .5, 0, SPOT.z + 1.55, Math.PI * .08); A.hy = A.rest; A.pose(HOLD_GL, 0); G2.visible = true; G2.scale.setScalar(1);
    st.hold = true; A.extra = () => { if (!st.hold) return; const m = inHands(); const y = A.root.rotation.y; G2.position.set(m.x + Math.sin(y) * .07, m.y + .035, m.z + Math.cos(y) * .07); G2.rotation.set(.5 - st.up * .5, y, 0); }; st.up = 0;
  };
  const HEADP = () => ({ p: [0, .101 * A.s, .134 * A.s], r: [.04, 0, 0] });      // eyes are at y .104, z .094: these rest on the tip of the nose
  st.wearGlasses = () => { if (!A) return; st.hold = false; A.extra = null; A.j.head.add(G2); const h = HEADP(); G2.position.set(...h.p); G2.rotation.set(...h.r); G2.scale.setScalar(1); G2.visible = true; wear = true; };
  st.putOn = () => { if (!A) return; A.pose(PUT_ON, .26); go(.27, k => { st.up = k; }, () => { st.wearGlasses(); try { A.rig.mood && A.rig.mood('smug'); } catch (err) { void err; } A.pose({ ...HOLD_GL, neck: [-.06, 0, 0], head: [-.1, -.12, .05], shL: [-.1, 0, .12], shR: [-.1, 0, -.12], elL: [-.3, 0, 0], elR: [-.3, 0, 0] }, .26); }); };
  st.glare = k => { if (st.lens && st.lens.glare) st.lens.glare.value = k; };
  st.glint = (keep) => { go(keep ? .32 : .5, k => { st.glare(keep ? k * k : Math.sin(k * Math.PI) * .9); G2.getWorldPosition(st.v); const y = A ? A.root.rotation.y + (wear ? 0 : 0) : 0; glint.position.set(st.v.x + Math.cos(y) * .06 + Math.sin(y) * .05, st.v.y + .03, st.v.z - Math.sin(y) * .06 + Math.cos(y) * .05); const s = Math.sin(k * Math.PI); glint.material.opacity = s; glint.scale.setScalar(.05 + .32 * s); glint.material.rotation = k * .8; }); };
  // -- 6
  // the call is bright: it lights the face in front of it. On top of whatever the room gives that lamp, and given back at the end
  const lamp = G.room && G.room.office && G.room.office.lights && G.room.office.lights.screen; let lit = false, base = 0, mine = -1;
  const glow = () => { if (!lit || !lamp) return; if (Math.abs(lamp.intensity - mine) > .001) base = lamp.intensity; mine = lamp.intensity = Math.max(base, Math.min(base * 2, 115)); };
  st.glow = glow; S.end(() => { if (lit && lamp && Math.abs(lamp.intensity - mine) < .001) lamp.intensity = base; lit = false; });
  st.toDesk = mode => { st.office(); lit = true; if (mode !== 'full') st.clear(); st.short = mode === 'short';
    st.shaft.visible = false; st.dust.visible = false; if (st.man) st.man.visible = false; if (st.clip) st.clip.visible = false; chair.visible = true;
    spinV = 0; run.length = 0; glint.material.opacity = 0; chair.position.set(DESK.x, 0, DESK.z); chair.rotation.set(0, DESK.yaw, 0); if (seat) seat.rotation.y = 0; st.yaw = DESK.yaw; st.setLift(0);
    if (!A) return; grips(false); if (!wear) st.wearGlasses(); A.visible(true); A.walk = 0; A.root.scale.setScalar(1);
    if (mode !== 'full') { seated = true; A.legs = 1; A.pose(SIT, 0); if (mode === 'mid') st.setLift(-.52); }
    else { A.at(DESK.x + 1.5, 0, DESK.z + .5, -Math.PI * .62); A.pose({}, 0); }
    try { A.rig.mood && A.rig.mood('smug'); } catch (err) { void err; }
  };
  st.hopOn = function* (full) {
    if (!A) { yield .5; return; }
    // comes in from the side, hops, lands, and the chair gives way
    A.walk = 1.2; const x0 = DESK.x + 1.9, z0 = DESK.z + .62, x1 = DESK.x + .62, z1 = DESK.z - .25, y0 = Math.atan2(x1 - x0, z1 - z0);
    yield* S.tw(full ? .42 : .26, k => A.at(lerp(x0, x1, k), 0, lerp(z0, z1, k), y0), 'lin');
    A.walk = 0; A.pose(SIT, .3); S.sfx('lose_sit', { vol: 1 });
    const hy0 = A.rest, hy1 = seatTop + .085 * A.s;
    yield* S.tw(.34, k => { A.at(lerp(x1, DESK.x, k), 0, lerp(z1, DESK.z - .16, k), y0 + (DESK.yaw - (y0 < 0 ? y0 + Math.PI * 2 : y0)) * k); A.hy = lerp(hy0, hy1, k) + Math.sin(k * Math.PI) * .32; }, 'soft');
    seated = true; A.legs = 1; S.shake(.25, .25); st.yaw = DESK.yaw;
    go(.4, k => { if (inner) inner.rotation.z = Math.sin(k * 16) * .035 * (1 - k); });
    yield .12;
    yield* S.tw(full ? .82 : .5, k => st.setLift(-.52 * k), 'lin');     // pssshhh: out of the picture
    yield full ? .26 : .08;
  };
  st.pumpUp = function* (d) { // pump, pump, pump: back into it
    const n = 3, each = d * .82 / n; for (let i = 0; i < n; i++) { S.sfx('valve', { vol: .5, rate: 1.5 + i * .18 }), S.sfx('chair-creak', { vol: .7, rate: 1.2 + i * .1 }); const a = st.lift, b = -.52 + (.52 + LIFT) * (i + 1) / n; const y = A ? A.nod || 0 : 0; void y; yield* S.tw(each * .62, k => { st.setLift(lerp(a, b, k)); if (A) A.nod = Math.sin(k * Math.PI) * .1; }, 'back'); yield each * .38; }
    if (A) A.nod = 0;
  };
  st.risen = () => { st.setLift(LIFT); };
  st.sits = () => seated;
  st.villain = () => { st.yaw = 0; if (A) A.pose(SPREAD, 0); S.sfx('chair_turn', { vol: .8 }); go(.62, k => { st.yaw = Math.PI * (1 - out3(k)) + DESK.yaw; }, () => { st.yaw = DESK.yaw; }); };
  st.act = (name, last) => {
    if (!A) return; const P = { read: READ, lean: LEAN, spread: SPREAD, look: SIT, sit: SIT }[name] || (last ? LEAN : SIT);
    if (name === 'spin' && !st.short) { A.pose(SPREAD, .2); const y = DESK.yaw; go(1.15, k => { st.yaw = y + Math.PI * 2 * soft(k); }, () => { st.yaw = y; A.pose(LEAN, .3); }); return; }
    A.pose(P, .32); if (st.short) return; const y = DESK.yaw; go(.5, k => { st.yaw = y + Math.sin(k * Math.PI) * (name === 'spread' ? .16 : .07); });
  };
  st.lookIntoLens = () => { if (!A) return; A.pose(LEAN, .3); st.glint(true); };
  return st;
}
let CB = null, HEAD = null;
if (typeof document !== 'undefined') { import('../core/bossbody.js').then(m => { CB = m.createBossBody; }).catch(() => {}); import('../boss/ceo/head.js').then(m => { HEAD = m; }).catch(() => {}); }

const glintMat = () => new THREE.SpriteMaterial({ map: glintTex(), blending: THREE.AdditiveBlending, depthTest: false, transparent: true, opacity: 0, color: 0xffffff });
/** what only this scene has (the glasses on their own, the shaft of light, the dust, the glint): built and drawn once while the game loads (systems/recap.js
 *  hands it over), so that losing for the first time doesn't stop the picture */
export function things(G) {
  const g = new THREE.Group(); g.add(makeShaft(), makeDust(), new THREE.Sprite(glintMat()));
  // the empty chair: on its own it needs other shaders than as a part of him (render/batch.js), and without them it is missing when it is first shown
  try { const B = G && G.bossBodies && G.bossBodies[1], c = B && B.root ? cloneTree(B.root, o => o.name === 'hips') : null; if (c) { c.visible = true; g.add(c); } } catch (err) { void err; }
  try { if (HEAD && HEAD.buildGlasses) g.add(HEAD.buildGlasses({})); } catch (err) { void err; }
  return g;
}

let gT = null;
function glintTex() {
  if (gT) return gT; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) { const L = i % 2 ? 30 : 62; const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(160,200,255,0)'); x.fillStyle = g; for (const s of [0, Math.PI]) { x.save(); x.rotate(i * Math.PI / 4 + s); x.beginPath(); x.moveTo(0, -3); x.lineTo(L, 0); x.lineTo(0, 3); x.fill(); x.restore(); } }
  const r = x.createRadialGradient(0, 0, 0, 0, 0, 22); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(-30, -30, 60, 60);
  gT = new THREE.CanvasTexture(c); return gT;
}
let dG = null;
function makeDust() {
  if (!dG) { const n = 160, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 2.1; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = Math.random() * 6; p[i * 3 + 2] = Math.sin(a) * r; s[i] = Math.random(); }
    dG = new THREE.BufferGeometry(); dG.setAttribute('position', new THREE.BufferAttribute(p, 3)); dG.setAttribute('s', new THREE.BufferAttribute(s, 1));
    dG.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
      vertexShader: 'attribute float s;uniform float t;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*(.05+s*.08),6.);p.x+=sin(t*.3+s*40.)*.2;p.z+=cos(t*.23+s*70.)*.2;a=(.35+.65*s)*smoothstep(0.,.5,p.y);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=(6.+10.*s)/max(.4,-q.z)*2.2;gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.8,.9,1.)*a*.55*smoothstep(1.,.1,d),1.);}' }); }
  const m = new THREE.Points(dG, dG.mat); m.frustumCulled = false; m.userData.keep = true; return m;
}
