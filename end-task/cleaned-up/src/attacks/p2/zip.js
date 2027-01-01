// ZIP (s43). room/f. He compresses the office: two walls of giant zipper teeth slide in and leave a corridor 7 m wide for five seconds.
// The squeeze itself doesn't hurt. Then the slider runs down the middle, waits, and comes BACK. And you're free the whole time:
// a corridor + the lance (light) or the slam (heavy) is why you'd use it. Catches: NOWHERE TO GO, and the slider's way back PANIC ROLLs.
// How a good one beats it: get to the edge, there's 2 m between teeth and slider. Then stay calm in there.
import * as THREE from 'three';
import { kit } from './_kit.js';

const HALF = 3.55, OUT = 15, LEN = 40, PITCH = .62, N = 64, SW = 2.9;
const LINES = ['Let me compress this for you.', 'We are making the office smaller. And the team.', 'You are now 94 percent smaller.', 'Less space. More synergy.'];
let V = null;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, out3 = k => 1 - (1 - k) ** 3, _m = new THREE.Matrix4();

function view(G) {
  if (V || G.headless || kit.headless) return V;
  const root = new THREE.Group(); root.name = 'zip'; root.visible = false; G.scene.add(root);
  // one tooth: a bar with a bulb, like on a jacket, 1.5 m long
  const shape = new THREE.Shape([[-.7, -.17], [.35, -.17], [.5, -.26], [.86, -.2], [.95, 0], [.86, .2], [.5, .26], [.35, .17], [-.7, .17]].map(p => new THREE.Vector2(...p)));
  const tooth = new THREE.ExtrudeGeometry(shape, { depth: .5, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }).rotateX(-Math.PI / 2);   // lies flat, +X points inwards
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe6edfa, metalness: 1, roughness: .15, envMapIntensity: 1.6, emissive: 0x2458ff, emissiveIntensity: .3 });
  const wallU = { uT: { value: 0 }, uK: { value: 0 } };
  const wallM = new THREE.ShaderMaterial({ uniforms: wallU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vU; uniform float uT,uK; float h(float n){return fract(sin(n*91.7)*4731.3);}
      void main(){ float x=vU.x*${LEN.toFixed(1)}; float a=floor(x*5.), b=floor(x*17.); float r=h(a), q=h(b+7.);
        vec3 c=r<.3?vec3(.0,.42,.45):r<.55?vec3(.62,.64,.68):r<.75?vec3(.02,.05,.6):r<.88?vec3(.95,.95,.72):vec3(.05,.25,1.); c*=.55+.6*q;            // the whole office, squashed to a barcode
        float top=.35+.6*h(a+31.)+.05*sin(uT*3.+a); float al=smoothstep(top,top-.45,vU.y)*(.86-.4*vU.y); float edge=smoothstep(.05,.0,vU.y)*2.2;
        c=c*1.25+vec3(.35,.65,1.)*edge; al=max(al,edge*.6); float run=smoothstep(.985,1.,sin(x*.7-uT*9.)); c+=run*vec3(.5,.8,1.); gl_FragColor=vec4(c,al*uK); }` });
  const sides = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(), t = new THREE.InstancedMesh(tooth, chrome, N); t.frustumCulled = false; t.castShadow = true;
    for (let i = 0; i < N; i++) { _m.makeRotationY(s > 0 ? Math.PI : 0); _m.setPosition(0, .02, -LEN / 2 + (i + (s > 0 ? .5 : 0)) * PITCH); t.setMatrixAt(i, _m); }
    const w = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 4.2).rotateY(Math.PI / 2), wallM); w.position.set(s * .55, 2.1, 0); w.renderOrder = 4; g.add(t, w); g.userData = { s, t }; root.add(g); sides.push(g); }
  // the slider: heavy, polished, with the tag on it
  const slider = new THREE.Group(), box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), chrome); m.position.set(x, y, z); m.castShadow = true; slider.add(m); return m; };
  box(SW, .5, 2.6, 0, .35, 0); box(SW * .7, .4, 1.5, 0, .85, -.3); box(.5, .9, .4, 0, 1.3, .2); const wedge = new THREE.Mesh(new THREE.CylinderGeometry(SW * .5, SW * .5, .5, 3), chrome); wedge.position.set(0, .35, 1.6); wedge.rotation.y = Math.PI / 6 * 3; slider.add(wedge);
  const tag = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(.5, .12, 10, 28), chrome), plate = kit.panel(1.3, 2.6, .16, '#c3c3c3'), txt = kit.text('ZIP', { size: .8, color: '#000082' }); plate.position.y = 1.8; txt.position.set(0, 1.9, .1); const t2 = txt.clone(); t2.position.z = -.1; t2.rotation.y = Math.PI; tag.add(ring, plate, txt, t2); tag.position.set(0, 1.75, .2); slider.add(tag); root.add(slider);
  // light along the middle: where it's going to run
  const seamU = { uT: { value: 0 }, uA: { value: 0 }, uW: { value: 0 } };
  const seam = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, LEN).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: seamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 p; uniform float uT,uA,uW; void main(){ float a=abs(p.x); float l=smoothstep(.09,.0,a)*1.6; float ch=fract(p.y*.45+a*.6-uT*2.6); float ar=smoothstep(.5,.0,abs(ch-.5))*smoothstep(${(SW / 2).toFixed(2)},.2,a)*.35*uW; float e=smoothstep(.1,.0,abs(a-${HALF.toFixed(2)}))*1.2; gl_FragColor=vec4(vec3(.45,.8,1.)*(l+ar+e)*uA,1.); }` }));
  seam.position.y = .05; seam.renderOrder = 3; root.add(seam);
  const dlg = kit.win({ w: 4.6, h: 2.1, title: 'Compressing office...', body: 'Ratio 94%. Benefits: 0 KB', buttons: ['Cancel'] }); root.add(dlg);
  const dl2 = kit.win({ w: 4.6, h: 2.1, title: 'Extracting...', body: '1 employee was damaged.', icon: '!', buttons: ['OK'] }); root.add(dl2);
  return V = { root, sides, slider, tag, seamU, wallU, dlg, dl2, chrome, t: 0 };
}

export default {
  id: 'zip', name: 'ZIP', phase: 2, btn: 'room', dir: 'f', cd: 13,
  desc: 'The walls close in: five seconds in a corridor. The slider runs down the middle and comes back.',
  tip: 'Takes the room away. Then use everything that goes straight: they have nowhere to go.',
  prewarm(G) { try { return view(G)?.root || null; } catch (e) { return null; } },
  *run(G, b, A) {
    const v = view(G); A.pose('spread', .45); A.sfx('clip-rise'); A.say(G.pick(LINES)); A.track(2.6);
    const O = { x: 0, z: 0, yaw: 0 }, place = () => { O.yaw = b.yaw; O.x = b.pos.x + Math.sin(b.yaw) * 6; O.z = b.pos.z + Math.cos(b.yaw) * 6; if (v) { v.root.position.set(O.x, 0, O.z); v.root.rotation.y = O.yaw; } };
    let last = G.t, dt = 0, started = false; const tick = () => { dt = Math.min(.05, Math.max(0, G.t - last)); last = G.t; if (v) { v.t += dt; v.seamU.uT.value = v.wallU.uT.value = v.t; } };
    const walls = d => { if (v) for (const g of v.sides) g.position.x = g.userData.s * (d + .95); };
    place(); if (v) { v.root.visible = true; v.dlg.visible = v.dl2.visible = false; v.slider.visible = false; v.seamU.uA.value = 0; v.seamU.uW.value = 0; v.wallU.uK.value = .0; walls(OUT); }
    try {
      const w = A.windup(.55, { max: 1.2, keepTrack: true }); let st = w.next(), t = 0;
      while (!st.done) { const d = (yield) || G.dt; tick(); t += dt; place(); if (v) { const k = out3(clamp(t / .5, 0, 1)); v.seamU.uA.value = k; v.wallU.uK.value = k * .8; walls(OUT - 3.2 * k + Math.sin(t * 40) * .05); } st = w.next(d); }
      started = true;
    } finally { if (!started && v) v.root.visible = false; }
    A.track(0); A.pose('clasp', .3); A.sfx('zip-press'); A.fork(() => corridor(G, b, A, v, O, tick, () => dt, walls)); yield .45; A.shake(.55, .4); A.recover(); A.pose('slump', .35); yield .55;
  },
};

function* corridor(G, b, A, v, O, tick, DT, walls) {
  const s = Math.sin(O.yaw), c = Math.cos(O.yaw); let half = OUT - 3.2, open = false;
  const press = (p, r) => { if (!p) return; const l = (p.x - O.x) * c - (p.z - O.z) * s, m = half - r; if (Math.abs(l) > m) { const d = (l > 0 ? m : -m) - l; p.x += c * d; p.z -= s * d; } };
  const hold = () => { if (open) return; const e = A.target; if (e && e.hp > 0) press(e.pos, .45); press(b.pos, 1.1); };
  const during = function* (sec, f) { let t = 0; tick(); while (t < sec) { yield; tick(); t += DT(); f?.(clamp(t / sec, 0, 1), DT()); hold(); } };
  const dealt = { n: 0 }, start = { x: O.x - s * 14, z: O.z - c * 14 }, run = (delay, dmg, why) => A.strike({ shape: 'line', at: start, yaw: O.yaw, len: 32, w: SW, delay, dmg, kb: 8, breaks: true, fx: false, group: 'slider', gap: .35, why, onHit: () => { dealt.n++; } });
  try {
    tick();
    yield* during(.45, k => { half = (OUT - 3.2) + (HALF - OUT + 3.2) * k * k; walls(half); if (v) v.wallU.uK.value = .8 + .2 * k; });
    half = HALF; walls(half); G.shake(.5, .35); G.hitstop(.05); A.sfx('clip-slam'); if (v) { v.seamU.uW.value = 1; v.slider.visible = true; v.slider.position.z = -15; v.slider.rotation.y = 0; v.dlg.visible = true; v.dlg.position.set(0, 5.4, 13); v.dlg.rotation.y = Math.PI; }
    // the slider: down the middle ... and back
    run(.85, 28, 'NOWHERE TO GO');
    const shine = k => { if (v) { v.chrome.emissiveIntensity = .3 + 1.6 * k; v.tag.rotation.x = Math.sin(v.t * 30) * .12 * k; } };
    yield* during(.73, shine); A.sfx('clip-whip');
    yield* during(.22, k => { if (v) { v.slider.position.z = -15 + 32 * k; v.tag.rotation.x = -.9; } }); G.shake(.45, .3); if (v) v.chrome.emissiveIntensity = .3;
    yield* during(.12); run(.74, 22, 'PANIC ROLL'); if (v) v.slider.rotation.y = Math.PI;
    yield* during(.62, shine); A.sfx('clip-whip');
    yield* during(.22, k => { if (v) { v.slider.position.z = 17 - 34 * k; v.tag.rotation.x = -.9; } }); G.shake(.4, .3); if (v) { v.chrome.emissiveIntensity = .3; v.slider.visible = false; v.seamU.uW.value = 0; }
    // the corridor stays. This is your time.
    yield* during(2.9, k => { walls(half + (k > .86 ? Math.sin(k * 300) * .06 : 0)); });
    if (v) { v.dlg.visible = false; v.dl2.visible = dealt.n > 0; v.dl2.position.copy(v.dlg.position); v.dl2.rotation.copy(v.dlg.rotation); } open = true; A.sfx('clip-unbend');
    yield* during(.6, k => { const q = k * k; half = HALF + (OUT - HALF) * q; walls(half); if (v) { v.wallU.uK.value = 1 - q; v.seamU.uA.value = 1 - q; } });
    yield* during(.5);
  } finally { if (v) { v.root.visible = false; v.chrome.emissiveIntensity = .3; } }
}
