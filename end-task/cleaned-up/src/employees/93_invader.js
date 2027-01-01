// GUEST (S96) - HEDDA HUNT, EXECUTIVE SEARCH. A red shape in the doorway: you have been invaded by a recruiter.
// She bows first. What you do in those three seconds decides the fight. Wait, and it's a fair duel: she never drinks.
// Hit her while she bows, and the whole call has seen it: she's angry, faster, and she drinks all of it.
import * as THREE from 'three';
import { M, mesh, clamp, speak, gone } from './_guest.js';

let ghostMat = null;
const phantom = () => ghostMat || (ghostMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uA: { value: 1 } },
  vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN,vV,vW; void main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <defaultnormal_vertex>\n#include <begin_vertex>\ntransformed+=normal*.012;\n#include <skinning_vertex>\n#include <project_vertex>\nvN=normalize(transformedNormal); vV=normalize(-mvPosition.xyz); vW=transformed; }',
  fragmentShader: 'uniform float uT,uA; varying vec3 vN,vV,vW; void main(){ float f=pow(1.-abs(dot(normalize(vN),vV)),1.5); float s=.75+.25*sin(vW.y*42.-uT*7.); gl_FragColor=vec4(vec3(1.,.10,.05)*(f*2.3+.22)*s*uA,1.); }' }));
export default {
  id: 'invader', secret: true, guest: true, order: 93, name: 'HEDDA HUNT', title: 'Executive Search (invading)', years: 0, tenure: 'works for a competitor', dept: 'A competitor',
  hp: 100, stamina: 115, heals: 3, forces2: true, speed: 1.08, voice: 'lily', how: 'velvety, amused, dangerous',
  blurb: 'Bows first.', hint: 'She bows. Let her finish, and she will fight fair.',
  colors: { main: 0x5a0d12, accent: 0xff2a1a }, tileNote: 'Not in this organisation',
  skill: { react: .22, dodge: .9, greed: .22, spacing: 4.2, aggression: .66, whiff: .1, learn: .75, through: .7, reserve: 30, hold: .62, healDist: 11, healAt: .42 },
  moves: [
    { id: 'offer', name: 'THE OFFER', type: 'light', range: 2.4, windup: .23, active: .1, recover: .22, dmg: 13, stamina: 12, chain: 'counter', anim: 'thrust', lunge: 1.8 },
    { id: 'counter', name: 'COUNTER OFFER', range: 2.4, windup: .2, active: .1, recover: .24, dmg: 13, stamina: 12, chain: 'sign', anim: 'slashL', lunge: 1.3 },
    { id: 'sign', name: 'SIGN HERE', range: 2.6, windup: .3, active: .12, recover: .42, dmg: 25, stamina: 18, anim: 'thrust', lunge: 2.4 },
    { id: 'cards', name: 'MY CARD', type: 'special', range: 15, min: 4.5, windup: .45, active: .1, recover: .3, dmg: 11, stamina: 14, cd: 3.5, anim: 'throw', proj: { speed: 24, r: .28, count: 3 } },
    { id: 'poach', name: 'POACHING', type: 'heavy', range: 2.8, min: 3, windup: .58, active: .14, recover: .62, dmg: 36, stamina: 26, anim: 'leap', lunge: 5.2, w: .6 },
  ],
  lines: {
    enter: ['Are you happy in your current position?'], bowed: ['Manners. We could place you.'], rude: ['During the bow. How very executive of you.'],
    hit: ['We will keep your file.', 'Ow. That is a no, then.'], dodge: ['Not quite the right fit.', 'We are looking for someone faster.'], heal: ['Signing bonus.'],
    taunt: ['Twenty percent more. And a normal chair.', 'I have placed worse than you.', 'Where do you see yourself in five seconds?'], die: ['I will call you Monday.'], win: ['The position has been filled. By me.'],
  },
  look(G, rig) {
    rig.dress?.({ height: 1.78, build: .34, fem: .9, age: .4, skin: 0x8a2a24, hair: { style: 'long', color: 0x1a0506 }, brows: 0x1a0506, eyes: '#ff4a2a', top: { type: 'coat', color: 0x3a0a0e, inner: 0x120304 }, bottom: { type: 'trousers', color: 0x1c0507 }, shoes: { type: 'heels', color: 0x120304 } });
    if (G.headless) return; const g = new THREE.Group(), gold = M(0xffb35a, { metalness: 1, roughness: .25, emissive: 0x401000 }), hot = new THREE.MeshStandardMaterial({ color: 0x300404, emissive: 0xff2a12, emissiveIntensity: 2.4 });   // a fountain pen as long as a rapier
    g.add(mesh(new THREE.CylinderGeometry(.035, .03, .34, 14), M(0x14060a, { roughness: .2, metalness: .4 }), [0, 0, 0])); g.add(mesh(new THREE.TorusGeometry(.05, .01, 8, 20), gold, [0, .17, 0], [Math.PI / 2, 0, 0])); g.add(mesh(new THREE.CylinderGeometry(.013, .026, .85, 10), hot, [0, .6, 0])); g.add(mesh(new THREE.ConeGeometry(.03, .2, 4), gold, [0, 1.1, 0])); (rig.gripR || rig.j.handR).add(g);
    rig.phantom = { mat: phantom(), done: 0 };
  },
  start(G, e) { e.C = { bow: 0, fair: null }; },
  onHurt(G, e, dmg) { const C = e.C; if (C.bow === 1) { C.bow = 2; C.fair = false; e.skill.aggression = .95; e.skill.react = .19; e.buff = 1.2; e.speedMul = (e.speedMul || 1) * 1.06; speak(G, e, this.lines.rude[0], { kind: 'rude' }); G.run.mood = 'angry'; G.bus.emit('bowBroken', { emp: e }); return Math.min(dmg, 22); } return dmg; },
  viewUpdate(G, e, dt) { const p = e.rig?.phantom; if (!p) return; p.mat.uniforms.uT.value = G.rt; if (!p.done && e.rig.meshes?.length) { p.done = 1; for (const m of e.rig.meshes.slice()) { if (!m.isSkinnedMesh || !m.parent) continue; const s = new THREE.SkinnedMesh(m.geometry, p.mat); s.bind(m.skeleton, m.bindMatrix); s.frustumCulled = false; s.renderOrder = 12; s.castShadow = false; m.parent.add(s); } } },
  *brain(G, e, AI) {
    const C = e.C; if (C.bow === 0) {
      yield* AI.approach(6, { sprint: false, max: 2.2 }); if (gone(e)) return; C.bow = 1; const refl = e.noReflex; e.noReflex = true; e.play?.('bow', 2.6); e.rig?.pose?.({ spine: [.55, 0, 0], chest: [.35, 0, 0], head: [.3, 0, 0], shR: [-.2, 0, -.5], shL: [.5, 0, .2], elL: [-1.5, 0, 0] }, .5);
      let t = 0; while (t < 2.7 && C.bow === 1 && !gone(e)) { t += AI.dt; e.pad.mx = e.pad.mz = 0; yield; } e.noReflex = refl; e.rig?.pose?.({}, .3);
      if (C.bow === 1) { C.bow = 2; C.fair = true; e.heals = 0; speak(G, e, this.lines.bowed[0], { kind: 'bowed' }); G.bus.emit('bowReturned', { emp: e }); G.award?.('manners'); yield* AI.wait(.35); } return;
    }
    yield* AI.default();
  },
};
