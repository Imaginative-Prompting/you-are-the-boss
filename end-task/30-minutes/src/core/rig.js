// RIG (s52): the shared human skeleton. Zero pose = standing upright, arms hanging down, all rotations 0, axes = world axes.
// Faces +Z, +X = the character's LEFT. Euler order: limbs XZY (x swing, z sideways, y twist), spine/head YXZ.
// rig.root (feet) · rig.j.{hips spine chest neck head shL elL handL shR elR handR hipL knL ftL hipR knR ftR}
// slots: rig.gripR rig.gripL (handle at origin, blade +Y, edge +Z) rig.back rig.headTop rig.belt rig.face
// rig.dress(look) (see src/emp/human.js) · rig.pose(nameOrObj,time,ease) · rig.play(anim,time,opts) · rig.update(dt)
// rig.curl('R'|'L', 0..1) · rig.mood(name) · rig.face$({blink,mouth,smile,brow,lookX,lookY}) · rig.flash(color,amount) · rig.dispose()
import * as THREE from 'three';
let humanMod = null, animMod = null, ready = null;
export function loadRigParts() {            // main.js / anybody may await this; createRig works before too (dresses itself when ready)
  if (!ready) ready = Promise.all([
    import('../emp/human.js').then(m => { humanMod = m; }).catch(e => console.warn('rig: no human.js', e.message)),
    import('./anim.js').then(m => { animMod = m; }).catch(e => console.warn('rig: no anim.js', e.message)),
  ]);
  return ready;
}
await loadRigParts();
export const JOINTS = ['hips','spine','chest','neck','head','shL','elL','handL','shR','elR','handR','hipL','knL','ftL','hipR','knR','ftR'];
const UPPER = { hips:1, spine:1, chest:1, neck:1, head:1 };

// proportions in metres for a 1.75 m person; scaled by height
export function proportions(o = {}) {
  const s = (o.height || 1.75) / 1.75, fem = o.fem || 0, b = (o.build == null ? .4 : o.build);
  const sw = (.182 - .024 * fem + .022 * b) * s;
  return { s, fem, build: b, hipsY: .95 * s, spine: .11 * s, chest: .17 * s, neck: .235 * s, head: .078 * s, sw, shY: .168 * s,
    up: .275 * s, fore: .245 * s, hipX: (.092 + .006 * fem + .008 * b) * s, hipY: -.045 * s, thigh: .425 * s, shin: .4 * s, ankle: .08 * s };
}

export function createRig(G, o = {}) {
  const root = new THREE.Group(); root.name = 'rig';
  const j = {}, rig = { root, group: root, j, kind: o.kind || 'human', opts: o, rest: {}, meshes: [], springs: [], G };
  const mk = (name, parent) => { const b = new THREE.Bone(); b.name = name; b.rotation.order = UPPER[name] ? 'YXZ' : 'XZY'; j[name] = b; (parent || root).add(b); return b; };
  mk('hips'); mk('spine', j.hips); mk('chest', j.spine); mk('neck', j.chest); mk('head', j.neck);
  for (const S of ['L', 'R']) {
    mk('sh' + S, j.chest); mk('el' + S, j['sh' + S]); mk('hand' + S, j['el' + S]);
    mk('hip' + S, j.hips); mk('kn' + S, j['hip' + S]); mk('ft' + S, j['kn' + S]);
    // fingers: two rows + thumb, driven by rig.curl
    const f1 = new THREE.Bone(), f2 = new THREE.Bone(), th = new THREE.Bone(); f1.name = 'f1' + S; f2.name = 'f2' + S; th.name = 'th' + S;
    j['hand' + S].add(f1); f1.add(f2); j['hand' + S].add(th); rig['f1' + S] = f1; rig['f2' + S] = f2; rig['th' + S] = th;
    const g = new THREE.Object3D(); g.name = 'grip' + S; g.rotation.x = Math.PI / 2; j['hand' + S].add(g); rig['grip' + S] = g;
  }
  const slot = (n, p) => { const x = new THREE.Object3D(); x.name = n; p.add(x); rig[n] = x; return x; };
  slot('back', j.chest); slot('headTop', j.head); slot('belt', j.hips); slot('face', j.head);
  rig.jaw = new THREE.Bone(); rig.jaw.name = 'jaw'; j.head.add(rig.jaw);

  rig.setProportions = (p) => {
    const P = rig.P = proportions(p), s = P.s; rig.scale = s; rig.height = 1.75 * s;
    j.hips.position.set(0, P.hipsY, 0); j.spine.position.set(0, P.spine, 0); j.chest.position.set(0, P.chest, 0);
    j.neck.position.set(0, P.neck, -.012 * s); j.head.position.set(0, P.head, .014 * s);
    for (const [S, d] of [['L', 1], ['R', -1]]) {
      j['sh' + S].position.set(d * P.sw, P.shY, -.012 * s); j['el' + S].position.set(0, -P.up, 0); j['hand' + S].position.set(0, -P.fore, 0);
      j['hip' + S].position.set(d * P.hipX, P.hipY, 0); j['kn' + S].position.set(0, -P.thigh, 0); j['ft' + S].position.set(0, -P.shin, -.008 * s);
      rig['f1' + S].position.set(0, -.088 * s, 0); rig['f2' + S].position.set(0, -.042 * s, 0); rig['th' + S].position.set(-d * .006 * s, -.03 * s, .026 * s);
      rig['grip' + S].position.set(-d * .03 * s, -.083 * s, .004 * s);
    }
    rig.back.position.set(0, .08 * s, -.14 * s); rig.headTop.position.set(0, .235 * s, -.005 * s); rig.belt.position.set(0, .06 * s, .13 * s); rig.face.position.set(0, .095 * s, .11 * s);
    rig.jaw.position.set(0, .055 * s, .012 * s);
    rig.rest.hipsY = P.hipsY; rig.rest.scale = s;
  };
  rig.setProportions(o);

  // ---- fingers
  const curlT = { L: .28, R: .28 }, curlN = { L: .28, R: .28 };
  rig.curl = (S, k) => { curlT[S] = k; };
  const setCurl = (S, k) => { const d = S === 'L' ? 1 : -1; rig['f1' + S].rotation.z = -d * k * 1.5; rig['f2' + S].rotation.z = -d * k * 1.75; rig['th' + S].rotation.set(-.25 + k * .5, 0, -d * (.05 + k * .75)); };
  setCurl('L', .28); setCurl('R', .28);

  // ---- dress: sculpted body, clothes, hair, face (human.js). Headless: only the skeleton.
  rig.look = null; rig.faceCtl = null;
  rig.dress = (look = {}) => {
    rig.look = { ...(rig.look || {}), ...look };
    rig.setProportions(rig.look);
    if (G && G.headless || typeof document === 'undefined' || !humanMod) return rig;
    rig.undress();
    try { humanMod.buildHuman(rig, rig.look, G); } catch (e) { console.error('rig.dress', e); }
    return rig;
  };
  rig.undress = () => { for (const m of rig.meshes) { m.parent && m.parent.remove(m); if (m.geometry && !m.userData.shared) m.geometry.dispose(); } rig.meshes.length = 0; rig.springs.length = 0; rig.faceCtl = null; };
  rig.dispose = () => { rig.undress(); root.parent && root.parent.remove(root); };
  rig.setVisible = (v) => { for (const m of rig.meshes) m.visible = v; };
  let fl = 0; const flC = new THREE.Color();
  rig.flash = (color = '#fff', amt = 1) => { fl = amt; flC.set(color); };

  // ---- face
  const F = rig.expr = { blink: 0, mouth: 0, smile: 0, brow: 0, lookX: 0, lookY: 0 }, FT = { smile: 0, brow: 0, blink: 0, mouth: 0, lookX: 0, lookY: 0 };
  const MOODS = { calm: { smile: .1, brow: 0, blink: 0 }, angry: { smile: -.6, brow: -1, blink: .18 }, scared: { smile: -.7, brow: 1, blink: -.25, mouth: .25 }, pain: { smile: -.9, brow: -.6, blink: .85, mouth: .55 },
    smug: { smile: .9, brow: .25, blink: .35 }, tired: { smile: -.25, brow: .3, blink: .5, mouth: .22 }, happy: { smile: 1, brow: .4, blink: .1, mouth: .2 }, focus: { smile: -.15, brow: -.55, blink: .12 } };
  rig.mood = (name) => { const m = MOODS[name] || MOODS.calm; FT.smile = m.smile; FT.brow = m.brow; FT.blink = m.blink; FT.mouth = m.mouth || 0; rig.moodName = name; };
  rig.setFace = (o) => { Object.assign(FT, o); };
  rig.talk = (sec = 1.2) => { talk = sec; };
  let talk = 0, bt = 1 + Math.random() * 3, time = Math.random() * 100;

  // ---- animator
  let an = null;
  if (animMod && animMod.createAnimator) { try { an = animMod.createAnimator(rig, G); } catch (e) { console.error('rig: animator', e); } }
  // fallback pose blender, so that everything works without anim.js
  const from = {}, to = {}; let pk = 1, pd = .001;
  const fb = {
    pose(p, t = .15) { if (typeof p === 'string') p = (animMod && animMod.POSES && animMod.POSES[p]) || {}; for (const n of JOINTS) { const r = j[n].rotation; from[n] = [r.x, r.y, r.z]; to[n] = p[n] || [0, 0, 0]; } from.pos = j.hips.position.toArray(); to.pos = p.pos ? [p.pos[0], rig.rest.hipsY + p.pos[1], p.pos[2]] : [0, rig.rest.hipsY, 0]; pk = 0; pd = Math.max(.001, t); },
    play() {}, update(dt) { if (pk >= 1) return; pk = Math.min(1, pk + dt / pd); const e = pk * pk * (3 - 2 * pk); for (const n of JOINTS) { const a = from[n], b = to[n]; if (a) j[n].rotation.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e); } if (from.pos) j.hips.position.set(from.pos[0] + (to.pos[0] - from.pos[0]) * e, from.pos[1] + (to.pos[1] - from.pos[1]) * e, from.pos[2] + (to.pos[2] - from.pos[2]) * e); },
  };
  rig.anim = an || fb;
  rig.pose = (p, t, e) => (rig.anim.pose || fb.pose)(p, t, e);
  rig.play = (n, t, o2) => (rig.anim.play || fb.play)(n, t, o2);

  rig.update = (dt) => {
    if (rig.anim.update) rig.anim.update(dt);
    if (G && G.headless) return;
    time += dt;
    for (const S of ['L', 'R']) if (Math.abs(curlT[S] - curlN[S]) > .002) { curlN[S] += (curlT[S] - curlN[S]) * Math.min(1, dt * 16); setCurl(S, curlN[S]); }
    bt -= dt; let bl = 0; if (bt < .14) bl = 1 - Math.abs(bt - .07) / .07; if (bt <= 0) bt = 1.4 + Math.random() * 3.6;
    const k = Math.min(1, dt * 10);
    F.smile += (FT.smile - F.smile) * k; F.brow += (FT.brow - F.brow) * k; F.lookX += (FT.lookX - F.lookX) * Math.min(1, dt * 18); F.lookY += (FT.lookY - F.lookY) * Math.min(1, dt * 18);
    let m = FT.mouth; if (talk > 0) { talk -= dt; m = Math.max(m, .25 + .5 * Math.abs(Math.sin(time * 13)) * (.6 + .4 * Math.sin(time * 5.3))); }
    F.mouth += (m - F.mouth) * Math.min(1, dt * 22); F.blink = Math.max(Math.max(0, bl), FT.blink);
    if (FT.blink < 0) F.blink = Math.max(FT.blink, bl > 0 ? bl : FT.blink);
    if (rig.faceCtl) rig.faceCtl(F, dt);
    if (rig.springs.length && dt > 0) humanMod.updateSprings(rig, Math.min(dt, .033));
    if (fl > 0 || rig._fl) { fl = Math.max(0, fl - dt * 7); rig._fl = fl > 0; for (const mm of rig.meshes) { const mt = mm.material; if (mt && mt.emissive && mt.userData.fl) { mt.emissive.copy(flC); mt.emissiveIntensity = fl * 1.6; } } }
  };
  if (o.look) rig.dress(o.look);
  return rig;
}
