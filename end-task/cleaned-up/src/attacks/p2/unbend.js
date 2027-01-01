// UNBEND (light/n). The bread and butter of phase 2: the paperclip pulls itself straight and becomes a nine metre lance.
// Every new press of the button goes one step further: stab · stab · SWEEP · and the last stab, which you hold as long as you like.
// Question it asks: ROLLERS. Two honest stabs teach the rhythm, the third blow comes round the side, the last one comes when you say so.
import * as THREE from 'three';
import { kit } from './_kit.js';

const LEN = 13, LEN2 = 15;   // the body itself is the lance: pose 'spear' is 14 m of dead straight wire
let V = null;
function view(G) {
  if (V || kit.headless || G.headless) return V;
  const root = new THREE.Group(); root.name = 'unbend'; root.visible = false;
  // the wire: shaft, a hook of the old bend at the back, a cut tip that glows
  const spear = new THREE.Group(); root.add(spear);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.115, .15, 1, 18, 1), kit.mat.chrome); shaft.geometry.rotateX(Math.PI / 2); shaft.geometry.translate(0, 0, .5); shaft.castShadow = true; spear.add(shaft);
  const tipG = new THREE.ConeGeometry(.15, 1.5, 18); tipG.rotateX(Math.PI / 2); tipG.translate(0, 0, .75);
  const tip = new THREE.Mesh(tipG, kit.mat.chrome); tip.castShadow = true; spear.add(tip);
  const hot = new THREE.Mesh(new THREE.ConeGeometry(.3, 2.6, 18, 1, true).rotateX(Math.PI / 2).translate(0, 0, .55), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe6ff').multiplyScalar(1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); spear.add(hot);
  // window trails: the last frames of a program that hangs. 9 copies of the lance, one draw call
  const TR = 9, ghosts = new THREE.InstancedMesh(new THREE.CylinderGeometry(.13, .16, 1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }), TR);
  ghosts.frustumCulled = false; ghosts.setColorAt(0, new THREE.Color(1, 1, 1)); root.add(ghosts); const gh = []; for (let i = 0; i < TR; i++) gh.push({ a: 0, yaw: 0, len: 1, x: 0, z: 0, y: 1.3 });
  // the sweep: a fan of light behind the wire
  const fanM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, f: { value: 0 }, ha: { value: 1.92 } },
    vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 p; uniform float k,f,ha; void main(){ float d=length(p), a=atan(p.x,p.y); float e=mix(-ha,ha,k); float b=(e-a); if(b<0.||d>1.||d<.12) discard; float t=exp(-b*2.6); float bands=.55+.45*step(.5,fract(b*5.)); float rim=smoothstep(.72,.99,d); vec3 c=mix(vec3(.10,.34,1.4),vec3(1.5,1.9,2.4),t*t+rim*t*.7); gl_FragColor=vec4(c*t*bands*(.35+rim)*f,1.); }' });
  const fan = new THREE.Mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), fanM); fan.position.y = 1.25; fan.frustumCulled = false; root.add(fan);
  // the scratch it leaves in the glass floor
  const scM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { f: { value: 0 }, L: { value: 9 } },
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform float f,L; float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} void main(){ vec2 p=vec2((u.x-.5)*2.,u.y*L); float c=0.; for(int i=0;i<3;i++){ float fi=float(i); float seg=floor(p.y*(1.3+fi)); float n=mix(h(vec2(seg,fi)),h(vec2(seg+1.,fi)),fract(p.y*(1.3+fi)))-.5; float w=.03+.02*fi; c+=smoothstep(w,0.,abs(p.x-n*(.5+fi*.7)))*(1.-fi*.28); } float e=smoothstep(0.,.05,u.y)*smoothstep(1.,.96,u.y); vec3 col=mix(vec3(.12,.4,1.5),vec3(1.7,2.,2.4),f*f); gl_FragColor=vec4(col*c*e*f,1.); }` });
  const scratch = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1).rotateX(-Math.PI / 2).translate(0, 0, -.5).rotateY(Math.PI), i ? scM.clone() : scM); m.position.y = .03; m.visible = false; m.frustumCulled = false; root.add(m); scratch.push({ m, f: 0 }); }
  // glass: splinters of the pane it went through
  const N = 70, sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, .16, 0, -.09, -.08, .012, .1, -.1, .012, 0, .16, 0, .1, -.1, .012, .02, -.06, -.03, 0, .16, 0, .02, -.06, -.03, -.09, -.08, .012], 3)); sg.computeVertexNormals();
  const glass = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: 0x9fd0ff, metalness: .85, roughness: .08, emissive: 0x2f7dff, emissiveIntensity: .9, side: THREE.DoubleSide }), N); glass.frustumCulled = false; root.add(glass);
  const P = []; for (let i = 0; i < N; i++) P.push({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, s: 1, life: 0 }); let pi = 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), O = new THREE.Vector3(), col = new THREE.Color();
  V = {
    root, len: 0, want: 0, yaw: 0, on: 0, hot: 0, shake: 0, fanT: 9, fanR: 7.6, dir: 1, pitch: 0,
    place(b) { spear.position.set(b.pos.x + Math.sin(V.yaw) * .7, 1.32, b.pos.z + Math.cos(V.yaw) * .7); },
    ghost(x, z, yaw, len) { const g = gh[V.gi = ((V.gi || 0) + 1) % TR]; g.a = 1; g.x = x; g.z = z; g.yaw = yaw; g.len = len; },
    scratch(b, len, wide = 1) { const s = scratch[V.si = ((V.si || 0) + 1) % 4]; s.f = 1; s.m.visible = true; s.m.position.x = b.pos.x + Math.sin(V.yaw) * 1.2; s.m.position.z = b.pos.z + Math.cos(V.yaw) * 1.2; s.m.rotation.y = V.yaw; s.m.scale.set(wide, 1, len); s.m.material.uniforms.L.value = len; },
    burst(x, y, z, n, pw, yaw) { for (let i = 0; i < n; i++) { const p = P[pi = (pi + 1) % N], a = yaw == null ? Math.random() * 6.283 : yaw + (Math.random() - .5) * 2.2, v = pw * (.35 + Math.random()); p.x = x; p.y = y; p.z = z; p.vx = Math.sin(a) * v; p.vz = Math.cos(a) * v; p.vy = 2 + Math.random() * pw; p.rx = Math.random() * 12 - 6; p.ry = Math.random() * 12 - 6; p.s = .6 + Math.random() * 1.8; p.life = 1.3 + Math.random() * .8; } },
    step(dt, b) {
      V.on = Math.max(0, V.on - dt); V.len += (V.want - V.len) * Math.min(1, dt * (V.want > V.len ? 46 : 11)); if (V.want > V.len && V.want - V.len < .15) V.len = V.want;
      const L = Math.max(.01, V.len); spear.visible = false; V.place(b); const j = V.shake * .035; spear.rotation.set(V.pitch + (Math.random() - .5) * j, V.yaw + (Math.random() - .5) * j, 0, 'YXZ');
      shaft.scale.set(1, 1, L); tip.position.z = L - .05; hot.position.z = L - .1; hot.material.opacity = V.hot; hot.scale.setScalar(.8 + V.hot * .9);
      let any = spear.visible; for (let i = 0; i < TR; i++) { const g = gh[i]; g.a = Math.max(0, g.a - dt * 2.6); any = any || g.a > 0; Q.setFromEuler(E.set(0, g.yaw, 0)); const r = g.a > .02 ? .5 + g.a * .5 : 0; M.compose(O.set(g.x, g.y, g.z), Q, S.set(r, r, g.a > .02 ? g.len : 0)); ghosts.setMatrixAt(i, M); ghosts.setColorAt(i, col.setRGB(.35 * g.a, .8 * g.a, 1.7 * g.a)); } ghosts.instanceMatrix.needsUpdate = true; ghosts.instanceColor.needsUpdate = true;
      V.fanT += dt; fan.visible = V.fanT < .75; if (fan.visible) { any = true; const k = Math.min(1, V.fanT / .17); fanM.uniforms.k.value = 1 - (1 - k) * (1 - k); fanM.uniforms.f.value = V.fanT < .17 ? 1 : Math.max(0, 1 - (V.fanT - .17) / .5); fan.position.set(b.pos.x, 1.25, b.pos.z); fan.rotation.y = V.fanYaw; fan.scale.set(V.fanR * V.dir, 1, V.fanR); }
      for (const s of scratch) if (s.f > 0) { s.f = Math.max(0, s.f - dt * .8); s.m.material.uniforms.f.value = s.f; s.m.visible = s.f > 0; any = any || s.f > 0; }
      for (let i = 0; i < N; i++) { const p = P[i]; if (p.life > 0) { any = true; p.life -= dt; p.vy -= 17 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05) { p.y = .05; p.vy *= -.32; p.vx *= .6; p.vz *= .6; p.rx *= .5; p.ry *= .5; } } Q.setFromEuler(E.set(p.rx * p.life, p.ry * p.life, 0)); M.compose(O.set(p.x, p.y, p.z), Q, S.setScalar(p.life > 0 ? p.s * Math.min(1, p.life * 2) : 0)); glass.setMatrixAt(i, M); } glass.instanceMatrix.needsUpdate = true;
      root.visible = any; return any;
    },
  };
  if (G.scene) G.scene.add(root);
  G.systems.push({ id: 'unbend-view', update(G, dt) { if (dt > 0 && (root.visible || V.on > 0)) V.step(Math.min(.05, dt), G.boss); } }); // outlives the attack: scratches and glass stay a moment
  return V;
}
const again = b => { const q = b.queue; if (q && (q.btn === 'light' || q.btn === 'swing')) { b.queue = null; return true; } return false; };
const NOW = '#ff2d55', CY = '#bfe6ff';

export default {
  prewarm(G) { const v = view(G); return v ? v.root : null; },
  id: 'unbend', name: 'Unbend', phase: 2, btn: 'light', dir: 'n', cd: .4, move: .22,
  desc: 'The clip pulls itself straight: stab, stab, sweep, then fourteen metres of wire straight up and down. Press again to go on, hold the last one.',
  tip: 'Catches rollers. Two honest stabs, then break the rhythm: hold the last one until they have rolled.',
  *run(G, b, A) {
    const v = view(G), self = this; if (v) { v.on = 6; v.root.visible = true; v.want = 0; v.pitch = 0; v.hot = 0; }
    const stab = function* (i, delay, len, w, dmg) {
      A.pose('drawn', delay * .7); A.sfx('clip-coil', { vol: .5, rate: 1 + i * .08 });
      const th = A.strike({ shape: 'line', len, w, delay, dur: .07, dmg, follow: true, color: CY, group: 'u' + i, kb: 5 + i, fx: false, sfx: 'clip-stab',
        onHit: () => { G.hitstop && G.hitstop(.07); }, onImpact: t => { if (v) { v.yaw = t.yaw; v.want = len; v.len = len * .55; v.hot = 1; v.scratch(b, len, w); const x = b.pos.x + Math.sin(t.yaw) * len, z = b.pos.z + Math.cos(t.yaw) * len; v.burst(x, .4, z, 16, 6, t.yaw); for (let k = 0; k < 3; k++) v.ghost(b.pos.x + Math.sin(t.yaw) * (.7 - k * .5) + Math.cos(t.yaw) * (k - 1) * .28, b.pos.z + Math.cos(t.yaw) * (.7 - k * .5) - Math.sin(t.yaw) * (k - 1) * .28, t.yaw, len * (1 - k * .12)); } A.shake(.28, .16); } });
      A.track(i ? 4.2 : 3); const lock = delay * .62; let t = 0;
      while (t < delay - .085) { const d = (yield) || G.dt; t += d; if (t > lock) A.track(.35); if (v) { v.yaw = b.yaw; v.want = .9 + 1.1 * Math.sin(Math.min(1, t / delay) * 1.6); v.hot = Math.max(0, (t / delay - .4)) * 1.3; v.shake = t / delay; } }
      A.track(0); A.pose('spear', .075); A.sfx('clip-snap', { vol: .9, rate: 1 + i * .06 }); A.lunge(.6, .12);
      while (!th.fired && !th.dead) yield; yield .06; if (v) { v.shake = 0; v.hot = .25; }
    };
    const wait = function* (sec) { let t = 0; while (t < sec) { t += (yield) || G.dt; if (v && t > .12) { v.want = 0; v.hot = 0; } if (again(b)) return true; } return false; };
    const open = function* (sec) { A.pose('idle', .3); if (v) { v.want = 0; v.hot = 0; } A.recover(); yield sec; };

    yield* stab(0, .56, LEN, 1.35, 12);
    if (!(yield* wait(.3))) return yield* open(.24);
    yield* stab(1, .43, LEN, 1.35, 12);
    if (!(yield* wait(.32))) return yield* open(.42);

    // the wire bends sideways and comes round: 220 degrees, everybody who stepped to the side
    { const dir = v ? (v.dir = -v.dir) : 1, R = 8.6, delay = .6; A.pose(dir > 0 ? 'whipR' : 'whipL', .34); A.sfx('clip-rise', { vol: .6 }); A.track(2.2);
      const th = A.strike({ shape: 'arc', r: R, angle: 3.85, delay, dur: .14, dmg: 16, follow: true, color: CY, group: 'sw', kb: 8, fx: false, breaks: true,
        onImpact: t => { if (v) { v.fanT = 0; v.fanYaw = t.yaw; v.fanR = R; v.want = R - .7; v.len = R - 1.4; v.hot = 1; } A.sfx('clip-whip', { vol: 1 }); A.shake(.35, .22); } });
      let t = 0; while (t < delay - .09) { const d = (yield) || G.dt; t += d; if (t > .4) A.track(.2); if (v) { v.yaw = b.yaw - dir * 1.9 * Math.min(1, t / .4); v.want = 2 + t * 5; v.hot = t; } }
      A.track(0); A.pose(dir > 0 ? 'sweepL' : 'sweepR', .16); while (!th.fired && !th.dead) yield;
      let k = 0; while (k < .17) { k += (yield) || G.dt; if (v) { const q = Math.min(1, k / .17), e = 1 - (1 - q) * (1 - q); v.yaw = b.yaw + dir * (-1.9 + 3.8 * e); if (e < .95) v.ghost(b.pos.x + Math.sin(v.yaw) * .7, b.pos.z + Math.cos(v.yaw) * .7, v.yaw, R - .7); } }
      if (v) v.burst(b.pos.x + Math.sin(v.yaw) * R, .6, b.pos.z + Math.cos(v.yaw) * R, 12, 7, v.yaw + dir * 1.5); }
    if (!(yield* wait(.34))) return yield* open(.7);

    // the last one: drawn right back, trembling, for as long as you hold the button
    { A.pose('tower', .5); A.sfx('clip-rise', { vol: 1, rate: .8 }); const first = .62, max = 1.5;
      const th = A.strike({ shape: 'line', len: LEN2, w: 2.1, delay: first, dur: .09, dmg: 26, follow: true, color: CY, group: 'last', kb: 12, breaks: true, fx: false,
        onImpact: t => { const x = b.pos.x + Math.sin(t.yaw) * LEN2 * .8, z = b.pos.z + Math.cos(t.yaw) * LEN2 * .8; if (v) { v.yaw = t.yaw; v.want = LEN2; v.len = LEN2 * .6; v.hot = 1; v.pitch = .06; v.scratch(b, LEN2, 2.4); v.burst(x, .2, z, 40, 10, null); for (let k = 0; k < 6; k++) v.ghost(b.pos.x + Math.sin(t.yaw) * (.7 - k * .5) + Math.cos(t.yaw) * (k - 2.5) * .22, b.pos.z + Math.cos(t.yaw) * (.7 - k * .5) - Math.sin(t.yaw) * (k - 2.5) * .22, t.yaw, LEN2 * (1 - k * .07)); }
          G.flash && G.flash(NOW, .12); A.shake(.75, .4); A.sfx('clip-snap', { vol: 1, rate: .72 }); A.sfx('clip-slam', { vol: .9 }); } });
      let t = 0, held = 0; A.track(2.6);
      while (t < first - .17 || (A.holding && held < max)) { const d = (yield) || G.dt; t += d; if (t >= first - .17) { held += d; th.hitAt = G.t + .17; th.endAt = th.hitAt + .09; if (held > .05) A.track(1.1); } if (v) { v.yaw = b.yaw; v.want = 1.6 - Math.min(1, held) * .7; v.hot = .35 + .65 * Math.abs(Math.sin((t + held) * 14)); v.shake = 1 + held * 1.6; } }
      G.bus && G.bus.emit('release', { id: self.id, atk: self, held }); A.track(0); yield .07; A.pose('spear', .1); A.lunge(1, .16);
      while (!th.fired && !th.dead) yield; yield .1; if (v) { v.shake = 0; v.hot = .2; } A.pose('stuck', .2);
      // the tip is stuck in the floor. That's the opening, and everybody knows it
      A.recover(); let q = 0; while (q < .85) { q += (yield) || G.dt; if (v) v.shake = Math.max(0, .5 - q * .6); } if (v) { v.want = 0; v.hot = 0; v.pitch = 0; v.burst(b.pos.x + Math.sin(v.yaw) * LEN2 * .8, .1, b.pos.z + Math.cos(v.yaw) * LEN2 * .8, 8, 4, null); } A.pose('idle', .4); yield .45; }
  },
};
