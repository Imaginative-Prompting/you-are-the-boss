// RUN VARIETY, the part you can see (S96). src/core/lineup.js decides WHAT happens in this run (G.special, G.mods), this file makes it happen:
//   wet     fire drill: sprinklers, red alarm, a floor like ice. Your chair drifts, and so does every roll of theirs.
//   dark    power cut: only screens, telegraphs and one torch. They see what the torch sees, and the torch turns slower than you do.
//   nemesis whoever beat you last time is back, on your old chair.
//   mood    what the call saw you do to somebody who didn't fight back (angry / calm)
import * as THREE from 'three';
import { TUNE } from '../core/boss.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const DRY = { coast: TUNE.coast, grip: TUNE.grip, brake: TUNE.brake, maxV: TUNE.maxV, drive: TUNE.drive };
const TEXT = {
  nemesis: ['Welcome back', 'They sat in your chair last time. They liked it.'],
  firedrill: ['Fire drill', 'This is a drill. The water is real. Nobody can brake.'],
  consultant: ['A guest has joined', 'Nobody invited them. Every slide they finish is billed to your health. Hit them while they present.'],
  powercut: ['Power cut', 'They only see what their torch sees. Stay out of the light.'],
  thistime: ['Kevin has prepared', 'He watched all the recordings.'],
  quiet: ['Not in the contract', 'This one will not fight. What will you do?'],
  replacement: ['New colleague', 'It remembers your last three attacks. Only three.'],
  reverse: ["Two weeks' notice", 'Longest serving first. The list is upside down today.'],
  kevin_again: ['Kevin again', 'He remembers every single time. One hit, one balloon. He has ten.'],
  invader: ['You have been invaded', 'By a recruiter. She bows first. Watch your manners.'],
  board: ['The Board has joined', 'It has reached a decision. Do not stand under it.'],
  contractor: ['Somebody is at the window', 'They have watched every one of your fights. And a chair slides on soap.'],
};
const MINE = new Set(['consultant', 'quiet', 'replacement', 'board', 'invader']);   // the game itself doesn't call viewUpdate
let G, V = null;
function rain() {
  const N = 1500, g = new THREE.BufferGeometry(), p = new Float32Array(N * 6), s = new Float32Array(N * 2), e = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { const x = (Math.random() - .5) * 38, z = (Math.random() - .5) * 28, r = Math.random(); for (let k = 0; k < 2; k++) { p.set([x, 0, z], (i * 2 + k) * 3); s[i * 2 + k] = r; e[i * 2 + k] = k; } }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); g.setAttribute('aE', new THREE.BufferAttribute(e, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uA: { value: 0 } },
    vertexShader: 'attribute float aS,aE; uniform float uT; varying float vA; void main(){ float k=fract(aS+uT*(1.15+aS*.35)); vec3 p=position; p.y=8.6*(1.-k*k*.55-k*.45)+aE*.34; p.x+=sin(aS*90.)*k*.5; vA=(1.-aE)*.8+.2; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: 'uniform float uA; varying float vA; void main(){ gl_FragColor=vec4(vec3(.62,.78,1.)*vA*uA*.42,1.); }' });
  const o = new THREE.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 30; o.visible = false; o.name = 'sprinklers'; return o;
}
function chair() {
  const g = new THREE.Group(), bl = new THREE.MeshStandardMaterial({ color: 0x23242a, roughness: .55 }), st = new THREE.MeshStandardMaterial({ color: 0xb9bec6, metalness: 1, roughness: .28 }), le = new THREE.MeshStandardMaterial({ color: 0x4b2a1a, roughness: .5 });
  const add = (geo, m, p, r) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = true; g.add(o); };
  add(new THREE.CylinderGeometry(.27, .25, .1, 24), le, [0, .4, 0]); add(new THREE.CylinderGeometry(.03, .03, .3, 10), st, [0, .22, 0]);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; add(new THREE.BoxGeometry(.05, .035, .3), st, [Math.sin(a) * .16, .1, Math.cos(a) * .16], [0, a, 0]); add(new THREE.SphereGeometry(.045, 10, 8), bl, [Math.sin(a) * .31, .045, Math.cos(a) * .31]); }
  add(new THREE.BoxGeometry(.4, .34, .05), le, [0, .74, -.3], [-.14, 0, 0]); add(new THREE.BoxGeometry(.05, .4, .03), st, [0, .5, -.28]); return g;
}
export default {
  id: 'variety', order: 48,
  init(g) {
    G = g; if (G.headless) return;
    V = this.V = { wet: 0, dark: 0, rain: rain(), alarm: new THREE.PointLight(0xff2a18, 0, 26, 1.4), torch: new THREE.SpotLight(0xfff0cf, 0, 26, .42, .45, 1.1), loop: null, dimmed: false, tyaw: 0, last: null };
    V.beam = new THREE.Mesh(new THREE.ConeGeometry(3.1, 9, 28, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } }, vertexShader: 'varying float vK; varying vec3 vN,vV; void main(){ vK=uv.y; vec4 q=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'uniform float uA; varying float vK; varying vec3 vN,vV; void main(){ float f=pow(abs(dot(vN,vV)),1.6); gl_FragColor=vec4(vec3(1.,.93,.76)*pow(vK,1.8)*f*uA,1.); }' }));
    V.beam.geometry.translate(0, -4.5, 0); V.beam.geometry.rotateX(-Math.PI / 2); V.beam.visible = false; V.beam.renderOrder = 28; V.beam.frustumCulled = false;
    G.scene.add(V.rain, V.alarm, V.torch, V.torch.target, V.beam); V.chair = chair();
    G.variety = { state: V, text: TEXT, specialText: id => TEXT[id] };
    G.bus.on('special', d => { V.last = d.id; const t = TEXT[d.id]; G.bus.emit('rare', { id: d.id }); if (d.id === 'firedrill') { G.sfx('firebell', { vol: .55 }); } if (d.id === 'powercut') G.sfx('powercut', { vol: 1 }); if (d.id === 'invader') G.sfx('invasion', { vol: 1 }); V.pending = t && { title: t[0], text: t[1] }; });
    G.bus.on('fight', d => { if (V.pending) { const p = V.pending; V.pending = null; try { G.hud?.toast?.({ ...p, sec: 7 }); } catch (e) { G.err?.('variety toast', e); } } this.dressFight(d.emp || G.emp); });
    G.bus.on('state', d => { if (d.to === 'title' || d.to === 'over' || d.to === 'ending') { G.mods = {}; } });
  },
  dressFight(e) {
    if (!e || e._variety) return; e._variety = 1; const m = G.mods || {}, sk = e.skill || {}, r = G.run || {};
    if (m.nemesis) { e.name = e.def.name; e.onChair = true; e.y = .45; V.chair.position.set(0, -.45, 0); e.root.add(V.chair); e.speedMul = (e.speedMul || 1) * 1.16; sk.dodge = clamp((sk.dodge ?? .5) + .1, 0, .97); e.nemesis = true; G.bus.emit('nemesis', { emp: e }); }
    if (r.mood && !e.def.guest) { const k = r.mood === 'angry' ? 1 : -1; sk.aggression = clamp((sk.aggression ?? .5) + .22 * k, .05, 1); if (k > 0) sk.greed = clamp((sk.greed ?? .4) + .15, 0, 1); }
    e._sk0 = { react: sk.react, dodge: sk.dodge };
  },
  update(g, dt, raw) {
    if (!V) return; const m = G.mods || {}, e = G.emp, b = G.boss, fight = G.state === 'fight', p2 = b && b.phase === 2 ? .35 : 1;
    if (e?.def?.viewUpdate && MINE.has(e.id) && !e.def._viewed) try { e.def.viewUpdate(G, e, raw * (G.paused ? 0 : 1)); } catch (x) { G.err?.('viewUpdate ' + e.id, x); e.def._viewed = 1; }
    // ---- sprinklers
    V.wet += clamp((m.wet ? 1 : 0) - V.wet, -raw * .7, raw * .8); const w = V.wet; V.rain.visible = w > .01;
    if (w > .01) { V.rain.material.uniforms.uT.value += dt * 1.0; V.rain.material.uniforms.uA.value = w; const a = G.rt * 3.6; V.alarm.position.set(Math.sin(a) * 9, 6.2, Math.cos(a) * 7); V.alarm.intensity = w * (30 + 26 * Math.sin(G.rt * 7.2)); } else V.alarm.intensity = 0;
    if (w > .01 || V.slick) { V.slick = w > .01; const k = b && b.phase === 1 ? w : 0; TUNE.coast = DRY.coast * (1 - .74 * k); TUNE.grip = DRY.grip * (1 - .6 * k); TUNE.brake = DRY.brake * (1 - .68 * k); TUNE.maxV = DRY.maxV * (1 + .34 * k); }
    if (m.wet && fight && e && dt > 0) { // a roll doesn't end where they wanted it to
      if (e.state === 'roll') V.slide = { x: e.vel.x, z: e.vel.z, t: .55 }; else if (V.slide && V.slide.t > 0) { const s = V.slide, k = s.t / .55; e.pos.x = clamp(e.pos.x + s.x * k * .5 * dt, -G.arena.hx + .5, G.arena.hx - .5); e.pos.z = clamp(e.pos.z + s.z * k * .5 * dt, -G.arena.hz + .5, G.arena.hz - .5); s.t -= dt; }
      if ((V.spl = (V.spl || 0) - dt) < 0) { V.spl = .12; const v = Math.hypot(b.vel.x, b.vel.z); if (v > 1.5) G.fx?.spawn?.('splash', { x: b.pos.x, y: .05, z: b.pos.z }, { n: 5, color: 0x9fc4ff }); }
    }
    if (m.wet && !V.loop && fight) { V.loop = 1; V.loopT = 0; } if (V.loop) { V.loopT -= raw; if (!m.wet) V.loop = null; else if (V.loopT <= 0 && fight) { V.loopT = 8.6; G.sfx('sprinklers', { vol: .5 }); } }
    // ---- power cut
    V.dark += clamp((m.dark ? 1 : 0) - V.dark, -raw * 1.4, raw * 2.6); const d = V.dark;
    if (d > .005) { V.dimmed = true; V.dimTo = Math.min(1, 1 - .93 * d * p2 + (m.dark && Math.random() < .012 ? .25 : 0)); } else if (V.dimmed) { V.dimmed = false; G.roomDim = 1; }   // written in late(): nightwatch.js sets it every frame too
    const on = d > .05 && e && !e.dead && (fight || G.state === 'scene'); V.beam.visible = !!on; if (!on) { V.torch.intensity = 0; } else {
      const want = b ? Math.atan2(b.pos.x - e.pos.x, b.pos.z - e.pos.z) : e.yaw, off = wrap(want - V.tyaw), rate = e.state === 'roll' ? .4 : 1.05 + (e.def.order || 5) * .07; V.tyaw = wrap(V.tyaw + clamp(off, -rate * dt, rate * dt)); if (Math.abs(off) > 2.6) V.tyaw += rate * dt;
      const y = 1.45 + (e.y || 0), sx = Math.sin(V.tyaw), cz = Math.cos(V.tyaw); V.torch.position.set(e.pos.x + sx * .35, y, e.pos.z + cz * .35); V.torch.target.position.set(e.pos.x + sx * 8, .9, e.pos.z + cz * 8); V.torch.intensity = 190 * d; V.beam.position.copy(V.torch.position); V.beam.rotation.set(0, V.tyaw, 0); V.beam.material.uniforms.uA.value = .34 * d;
      const lit = Math.abs(wrap(want - V.tyaw)) < .4; V.lit = lit; const sk = e.skill, o = e._sk0; if (sk && o && o.react != null) { sk.react = lit ? o.react : o.react + .3; sk.dodge = lit ? o.dodge : Math.max(.1, o.dodge - .34); } }
    if (!m.nemesis && V.chair.parent) V.chair.parent.remove(V.chair);
    if (V.chair.parent && e) V.chair.rotation.y += (Math.hypot(e.vel.x, e.vel.z) * .8 + .2) * dt;
  },
  late() { if (V && V.dimmed && !this.off) G.roomDim = Math.min(G.roomDim ?? 1, V.dimTo); },
};
