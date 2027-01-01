// MINIMIZE (heavy/b). He folds himself into the taskbar. The taskbar slides over the floor, his button blinks, and it blinks under YOU.
// Tap: comes up after .75 s. Hold: he stays down there and you steer the button with the stick (max 2.1 s). RESTORE hits, MAXIMIZE hits whoever rolled away.
// Question it asks: ROLLED AWAY. The first blow is easy to leave, the window that opens after it is as big as the roll.
import * as THREE from 'three';
import { kit } from './_kit.js';

const R = 3.1, R2 = 6.6, NOW = '#ff2d55', CY = '#bfe6ff';
let V = null;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => v < a ? a : v > b ? b : v, out = k => 1 - (1 - k) ** 3;
function barTexture() {
  return kit.once('minibar', () => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 96; const g = c.getContext('2d');
    const bev = (x, y, w, h, up, f = '#c3c3c3') => { g.fillStyle = f; g.fillRect(x, y, w, h); g.fillStyle = up ? '#fff' : '#404040'; g.fillRect(x, y, w, 4); g.fillRect(x, y, 4, h); g.fillStyle = up ? '#303030' : '#fff'; g.fillRect(x, y + h - 4, w, 4); g.fillRect(x + w - 4, y, 4, h); };
    bev(0, 0, 2048, 96, true); g.textBaseline = 'middle'; g.fillStyle = '#000';
    const btn = (x, w, t, up = true, bold) => { bev(x, 12, w, 72, up, up ? '#c3c3c3' : '#dcdcdc'); g.fillStyle = '#000'; g.font = `${bold ? 700 : 500} 38px ${kit.FONT}`; g.fillText(t, x + 20, 50, w - 32); };
    btn(12, 170, 'Begin', true, true); btn(200, 330, 'Layoffs_FINAL.xls'); btn(540, 330, 'Goodbye all.doc'); btn(1190, 330, 'Severance (empty)'); btn(1530, 250, 'Untitled plan');
    bev(1800, 12, 236, 72, false); g.fillStyle = '#000'; g.font = `500 42px ${kit.FONT}`; g.fillText('4:59 PM', 1836, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  });
}
function view(G) {
  if (V || kit.headless || G.headless) return V;
  const root = new THREE.Group(); root.name = 'minimize'; root.visible = false; G.scene.add(root);
  // the taskbar, as wide as the room, and his button on it
  const T = barTexture(), bar = new THREE.Mesh(new THREE.BoxGeometry(35, .12, 1.65), [0, 1, 2, 3, 4, 5].map(i => i === 2 ? kit.once('minibarM', () => new THREE.MeshStandardMaterial({ map: T, emissiveMap: T, emissive: 0xffffff, emissiveIntensity: .5, roughness: .5 })) : kit.mat.grey)); bar.position.y = .02; root.add(bar);
  const bw = 4.4, btnT = kit.winTexture({ w: 4.4, h: 1.25, title: '', body: 'PAPERCLYPSE', fill: '#e6e6e6', b: 1 });
  const btnM = new THREE.MeshBasicMaterial({ color: 0xffffff }); btnM.map = kit.once('minibtn', () => { const c = document.createElement('canvas'); c.width = 704; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#0a32c8'; g.fillRect(0, 0, 704, 200); g.fillStyle = '#000'; g.fillRect(0, 0, 704, 10); g.fillRect(0, 0, 10, 200); g.fillStyle = '#fff'; g.fillRect(0, 190, 704, 10); g.fillRect(694, 0, 10, 200); g.strokeStyle = '#fff'; g.lineWidth = 13; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(66, 74); g.lineTo(66, 132); g.arc(92, 132, 26, Math.PI, 0, true); g.lineTo(118, 62); g.arc(99, 62, 19, 0, Math.PI, true); g.lineTo(80, 126); g.stroke(); g.fillStyle = '#fff'; g.font = `600 82px ${kit.FONT}`; g.textBaseline = 'middle'; g.fillText('PAPERCLYPSE', 158, 104, 520); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  void btnT; const btn = new THREE.Mesh(new THREE.BoxGeometry(bw, .2, 1.35), [kit.mat.navy, kit.mat.navy, btnM, kit.mat.navy, kit.mat.navy, kit.mat.navy]); btn.position.y = .08; root.add(btn);
  // the zoom rectangles: how a window used to say where it's going
  const fr = []; const edge = (x, y, w, h) => { const b = new THREE.BoxGeometry(w, h, .03); b.translate(x, y, 0); fr.push(b); }; edge(0, .5, 1, .02); edge(0, -.5, 1, .02); edge(-.5, 0, .02, 1); edge(.5, 0, .02, 1); edge(0, .455, 1, .07);
  const frame = mergeBoxes(fr), NR = 12; const rects = new THREE.InstancedMesh(frame, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.7, 2.6), transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false }), NR); rects.frustumCulled = false; root.add(rects);
  // coming up: four windows burst open like a hatch, wire thorns shoot out between them
  const hatch = []; const W = [['RESTORE', 'Your boss is back.', ['OK']], ['HOLIDAY REQUEST', 'Denied.', ['Accept', 'Accept']], ['PERFORMANCE', 'Not enough.', ['Close']], ['EXIT INTERVIEW', 'Please stand still.', ['Yes']]];
  for (let i = 0; i < 4; i++) { const p = new THREE.Group(), w = kit.win({ w: 4, h: 3, title: W[i][0], body: W[i][1], buttons: W[i][2], icon: i === 0 ? 'x' : i === 2 ? '!' : '' }); w.position.y = 1.5; p.add(w); p.rotation.order = 'YXZ'; p.rotation.y = i * Math.PI / 2 + Math.PI / 4; root.add(p); hatch.push(p); }
  const NT = 16, thornG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0, .35, .06], [0, .7, .2], [0, 1, .46]].map(p => new THREE.Vector3(...p))), 14, .032, 8); { const pa = thornG.attributes.position, n = 9; for (let r = 0; r <= 14; r++) { const k = 1 - (r / 14) ** 2.2; const cx = [0, 0, 0]; for (let j = 0; j < n - 1; j++) { cx[0] += pa.getX(r * n + j); cx[1] += pa.getY(r * n + j); cx[2] += pa.getZ(r * n + j); } cx.forEach((v, q) => cx[q] = v / (n - 1)); for (let j = 0; j < n; j++) { const i = r * n + j; pa.setXYZ(i, lerp(cx[0], pa.getX(i), k), lerp(cx[1], pa.getY(i), k), lerp(cx[2], pa.getZ(i), k)); } } thornG.computeVertexNormals(); }
  const thorns = new THREE.InstancedMesh(thornG, kit.mat.chrome, NT); thorns.castShadow = true; thorns.frustumCulled = false; root.add(thorns); const ts = []; for (let i = 0; i < NT; i++) ts.push({ a: i / NT * 6.283 + (i % 3) * .12, h: 2.6 + (i * 7 % 5) * .75, r: 1 + (i % 2) * .75 });
  // MAXIMIZE: the frame runs outwards, title bar in front, and takes the floor with it
  const max = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, f: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 p; uniform float k,f; void main(){ float d=length(p); float e=abs(d-k); float line=smoothstep(.028,.0,e); float body=step(d,k)*smoothstep(k-.42,k,d); vec2 c=floor(p*46.); float dith=step(.5,fract((c.x+c.y)*.5)); float bar=step(d,k-.03)*step(k-.12,d); vec3 col=vec3(.10,.36,1.6)*body*(.35+.65*dith)+vec3(.25,.6,2.)*bar+vec3(1.9,2.2,2.6)*line; gl_FragColor=vec4(col*f,1.); }' })); max.position.y = .06; max.frustumCulled = false; root.add(max);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x01030c })); hole.position.y = .045; root.add(hole);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = new THREE.Vector3(), O = new THREE.Vector3();
  V = { root, t: 0, on: 0, x: 0, z: 0, fx: 0, fz: 0, fy: 0, zoom: 9, zoomDir: 1, barK: 0, barGoal: 0, up: 9, maxT: 9, blink: 0,
    step(dt) {
      V.on -= dt; V.t += dt; V.barK += (V.barGoal - V.barK) * Math.min(1, dt * 14);
      bar.visible = btn.visible = V.barK > .02; bar.position.z = V.z; bar.scale.set(1, 1, Math.max(.01, V.barK)); btn.position.x = V.x; btn.position.z = V.z; btn.scale.set(V.barK, 1, Math.max(.01, V.barK)); const bl = .75 + .65 * (Math.sin(V.t * (10 + V.blink * 34)) > 0 ? 1 : 0); btnM.color.setRGB(bl, bl, bl * 1.15); btn.position.y = .08 + V.blink * .05 * Math.sin(V.t * 60);
      V.zoom += dt; for (let i = 0; i < NR; i++) { let k = V.zoom * 3.1 - i * .055; const vis = k > 0 && k < 1.15 && V.zoom < 1; k = clamp(k, 0, 1); if (V.zoomDir < 0) k = 1 - k; const e = k * k * (3 - 2 * k); O.set(lerp(V.fx, V.x, e), lerp(2.5, .12, e), lerp(V.fz, V.z, e)); Q.setFromEuler(E.set(-Math.PI / 2 * e, V.yaw * (1 - e), 0)); S.set(lerp(4.2, bw, e), lerp(5, 1.35, e), 1); if (!vis) S.setScalar(0); M.compose(O, Q, S); rects.setMatrixAt(i, M); } rects.instanceMatrix.needsUpdate = true;
      V.up += dt; const u = V.up, o = u < 2.2; const op = u < .16 ? out(u / .16) : 1, cl = clamp((u - 1.25) / .5, 0, 1);
      for (let i = 0; i < 4; i++) { const h = hatch[i]; h.visible = o; if (!o) continue; const a = h.rotation.y, d = 1.35 + op * .55; h.position.set(V.x + Math.sin(a) * d, .02 - cl * 3.2, V.z + Math.cos(a) * d); h.rotation.x = lerp(-1.5, .62 + Math.sin(u * 26 + i) * .11 * Math.exp(-u * 5), op); h.scale.setScalar(.3 + .7 * op); }
      thorns.visible = o; if (o) { for (let i = 0; i < NT; i++) { const q = ts[i], g = clamp((u - i % 4 * .016) / .11, 0, 1), s = out(g) * (1 - clamp((u - .95) / .4, 0, 1)); Q.setFromEuler(E.set(.12 + .2 * (i % 2), q.a, 0)); M.compose(O.set(V.x + Math.sin(q.a) * q.r, 0, V.z + Math.cos(q.a) * q.r), Q, S.set(1.6, q.h * s, 2.2)); thorns.setMatrixAt(i, M); } thorns.instanceMatrix.needsUpdate = true; }
      hole.visible = o; hole.position.x = V.x; hole.position.z = V.z; hole.scale.setScalar(Math.max(.01, 1.9 * op * (1 - cl)));
      V.maxT += dt; max.visible = V.maxT < .75; if (max.visible) { const k = clamp(V.maxT / .2, 0, 1); max.position.x = V.x; max.position.z = V.z; max.scale.setScalar(R2 * 1.02); max.material.uniforms.k.value = lerp(.42, .98, out(k)); max.material.uniforms.f.value = V.maxT < .2 ? 1 : clamp(1 - (V.maxT - .2) / .5, 0, 1); }
      root.visible = V.on > 0 || V.barK > .02 || o || max.visible;
    } };
  G.systems.push({ id: 'minimize-view', update(G, dt) { if (dt > 0 && (root.visible || V.on > 0)) V.step(Math.min(.05, dt)); } });
  return V;
}
function mergeBoxes(list) { // tiny merge, no import needed
  const pos = [], nor = [], idx = []; let o = 0; for (const g of list) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const i of g.index.array) idx.push(i + o); o += g.attributes.position.count; g.dispose(); }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setIndex(idx); return m;
}

export default {
  id: 'minimize', name: 'Minimize', phase: 2, btn: 'heavy', dir: 'b', cd: 7, move: 0,
  desc: 'He folds into the taskbar and comes up under them. Hold to stay down and steer the button yourself.',
  tip: 'Catches people who roll away: RESTORE hits where they stand, MAXIMIZE where the roll ends. You cannot be hurt down there.',
  *run(G, b, A) {
    const v = view(G), self = this, hx = G.arena.hx - 1, hz = G.arena.hz - 1;
    A.pose('dive', .4); A.sfx('minimize-in'); A.track(1.5);
    if (v) { v.on = 6; v.root.visible = true; v.up = 9; v.maxT = 9; v.zoomDir = 1; v.zoom = -.12; v.fx = b.pos.x; v.fz = b.pos.z; v.x = b.pos.x; v.z = b.pos.z; v.yaw = b.yaw; v.blink = 0; }
    let t = 0; while (t < .42) { t += (yield) || G.dt; b.minimized = clamp(t / .4, 0, 1) ** 2; if (v) { v.fx = b.pos.x; v.fz = b.pos.z; v.barGoal = t > .2 ? 1 : 0; } }
    b.minimized = 1; A.pose('under', .12); A.track(0); A.shake(.2, .15); if (Math.random() < .5) A.say('I will be right with you.');
    // under the floor
    const lock = .34, first = .78, th = A.strike({ shape: 'circle', at: { x: b.pos.x, z: b.pos.z }, r: R, delay: first, dur: .1, dmg: 32, kb: 9, breaks: true, color: CY, fx: 'explosion', sfx: 'minimize-out', group: 'mini', why: 'STOOD STILL',
      onImpact: () => { G.flash && G.flash(CY, .15); A.shake(.7, .4); if (v) { v.up = 0; v.barGoal = 0; } } });
    let sp = 5; t = 0; let locked = 0;
    while (!th.fired && !th.dead) {
      const d = (yield) || G.dt; t += d; b.invuln = .12;
      const holding = A.holding && t < 2.1; if (!locked && holding && t > first - lock) { th.hitAt = G.t + lock; th.endAt = th.hitAt + .1; }
      if (!locked && th.hitAt - G.t <= lock + .001 && !holding) { locked = 1; G.bus.emit('release', { id: self.id, atk: self, held: Math.max(0, t - first + lock) }); }
      if (!locked) {
        const e = A.target, w = b.wish ? b.wish() : { x: 0, z: 0, l: 0 }; sp = Math.min(9.4, sp + 11 * d);
        let dx = 0, dz = 0; if (e) { dx = e.pos.x - b.pos.x; dz = e.pos.z - b.pos.z; } const l = Math.hypot(dx, dz) || 1, k = Math.min(1, l / .6);
        const own = w.l > .2 && holding && t > .4 ? .75 : 0; // on the stick: you steer. Otherwise it finds them by itself
        b.pos.x = clamp(b.pos.x + (dx / l * k * (1 - own) + w.x * own) * sp * d, -hx, hx); b.pos.z = clamp(b.pos.z + (dz / l * k * (1 - own) + w.z * own) * sp * d, -hz, hz);
        th.x = b.pos.x; th.z = b.pos.z;
      }
      if (v) { v.x = b.pos.x; v.z = b.pos.z; v.blink = locked ? 1 : .15; }
      if (b.vel) { b.vel.x = b.vel.z = 0; }
    }
    // RESTORE. Then MAXIMIZE, as far as a roll goes
    b.minimized = 0; b.invuln = .1; A.pose('burst', .16);
    if (v) { v.x = b.pos.x; v.z = b.pos.z; v.blink = 0; }
    A.strike({ shape: 'ring', at: { x: b.pos.x, z: b.pos.z }, r0: R - .2, r: R2, delay: .6, dur: .1, dmg: 18, kb: 8, color: NOW, fx: false, sfx: 'clip-slam', group: 'mini', gap: .3, breaks: true, why: 'ROLLED AWAY', onImpact: () => { if (v) v.maxT = 0; A.shake(.5, .3); } });
    yield .4; A.pose('roar', .2); yield .3;
    A.recover(); A.pose('idle', .6); A.track(.6); yield 1.05;
  },
};
