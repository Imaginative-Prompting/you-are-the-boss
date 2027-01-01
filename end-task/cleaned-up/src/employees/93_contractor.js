// SECRET GUEST (S68) - THE CONTRACTOR. The window cleaner who has been hanging outside since your very first run, holding up score cards.
// Was never on the payroll, so the layoffs didn't reach them. Tonight they come in through the window.
// What to figure out: they turn the floor against a boss on castors. Every bucket leaves SOAP: in a puddle your chair keeps sliding where it was going.
// Stand still in it and nothing happens; roll through it and you miss - or use the slide to arrive where they don't expect you.
// They have watched every fight you ever had, but only through glass: whatever happens BEHIND a big hit they have never seen. Two hits in a row, the second one later.
import * as THREE from 'three';
import { M, mesh, clamp, speak, pick, gone, dist } from './_guest.js';
import { SPECIALS } from '../core/lineup.js';
// from the 11th run on, late in the evening
if (!SPECIALS.some(s => s.id === 'contractor')) { const i = SPECIALS.findIndex(s => s.n >= 11); SPECIALS.splice(i < 0 ? SPECIALS.length : i, 0, { id: 'contractor', n: 11, slot: 4, guest: 'contractor' }); }

const puddleMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { t: { value: 0 }, k: { value: 0 }, s: { value: Math.random() * 9 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 u;uniform float t,k,s;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}void main(){float a=atan(u.y,u.x),r=length(u);float e=.80+.09*sin(a*3.+s)+.06*sin(a*7.-s*2.);float m=smoothstep(e,e-.05,r)*k;if(m<.01)discard;float rim=smoothstep(e-.16,e-.02,r);vec2 g=u*13.,i=floor(g),f=fract(g)-.5;float b=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 o=vec2(float(x),float(y));float q=h(i+o+s);vec2 c=o+vec2(q,h(i+o+3.))*.7-.35;float R=.16+.34*q*(.8+.2*sin(t*2.+q*20.));float d=length(f-c);b=max(b,smoothstep(R,R-.05,d)*smoothstep(R*.55,R,d)+.8*smoothstep(.07,.0,length(f-c+vec2(R*.4,-R*.4))));}vec3 c=mix(vec3(.10,.22,.34),vec3(.55,.8,1.),rim*.6)+vec3(.8,.92,1.)*b*(.35+.65*rim)+vec3(.3,.12,.35)*b*sin(a*2.+t)*.4;gl_FragColor=vec4(c,m*(.34+.5*b+.3*rim));}' });
let pGeo;
function puddle(G, e, x, z, r = 3) {
  const C = e.C; if (!C) return; const H = G.arena || { hx: 18, hz: 13 }; x = clamp(x, -H.hx + 1.5, H.hx - 1.5); z = clamp(z, -H.hz + 1.5, H.hz - 1.5); const p = { x, z, r, t: 0, life: 13 };
  if (!G.headless) { pGeo ||= new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); p.m = new THREE.Mesh(pGeo, puddleMat()); p.m.position.set(x, .03, z); p.m.scale.setScalar(r * 1.15); p.m.renderOrder = 2; G.scene.add(p.m); G.fx?.spawn?.('splash', { x, y: .3, z }, { color: 0xbfe6ff, n: 26, scale: 1.4 }); } G.sfx?.('splash', { pos: { x, y: .2, z }, vol: .8 });
  C.p.push(p); if (C.p.length > 4) { C.p[0].life = Math.min(C.p[0].life, C.p[0].t + .5); }
}
const climbIn = G => { try { const l = G.room?.skyline?.life; if (l) { l.leave(); l.cleaner.by.visible = false; } } catch { } };      // nobody is on the cradle and in the office at once
const drop = p => { if (p.m) { p.m.removeFromParent(); p.m.material.dispose(); p.m = null; } };

export default {
  id: 'contractor', secret: true, guest: true, order: 93, name: 'THE CONTRACTOR', title: 'Window Cleaner (external)', years: 31, dept: 'Not on the org chart',
  hp: 100, stamina: 125, heals: 2, forces2: true, speed: 1.02, voice: 'bill', how: 'dry, unhurried, working class, slightly amused',
  blurb: 'Has watched every one of your fights. Through the glass.', hint: 'Soap and castors: let the chair slide on purpose. And hit twice, the second time late.',
  colors: { main: 0x2f5f9e, accent: 0xe8a51c }, tileNote: 'Not in this call. Outside it.',
  skill: { react: .22, dodge: .88, greed: .40, spacing: 4.4, aggression: .55, whiff: .12, learn: .9, through: .7, reserve: 26, hold: .55 },
  moves: [
    { id: 'poke', name: 'STREAK-FREE', type: 'light', range: 3.3, windup: .26, active: .1, recover: .3, dmg: 10, stamina: 13, chain: 'poke2', anim: 'thrust', lunge: 1.2 },
    { id: 'poke2', name: 'AND THE CORNERS', range: 3.3, windup: .22, active: .1, recover: .32, dmg: 10, stamina: 14, chain: 'wipe', anim: 'slashL', lunge: 1 },
    { id: 'wipe', name: 'FULL WIPE', range: 3.6, windup: .42, active: .16, recover: .75, dmg: 21, stamina: 24, anim: 'slashR', lunge: 1.4 },
    { id: 'bucket', name: 'BUCKET', type: 'special', range: 13, min: 3.2, windup: .5, active: .1, recover: .5, dmg: 6, stamina: 18, anim: 'cast', cd: 6,
      fire(G, e) { const b = G.boss, v = b.vel || { x: 0, z: 0 }, d = dist(e.pos, b.pos); puddle(G, e, b.pos.x + v.x * .7 + (G.rng() - .5) * 1.5, b.pos.z + v.z * .7 + (G.rng() - .5) * 1.5, 3.1); if (G.rng() < .5) speak(G, e, pick(G, ['Mind the floor. It\'s wet.', 'There should be a sign here.', 'I did put a sign out. In spirit.']), { kind: 'taunt' }); } },
    { id: 'vault', name: 'LIFT', type: 'heavy', range: 2.8, min: 3, windup: .6, active: .14, recover: .95, dmg: 29, stamina: 32, anim: 'leap', lunge: 5.4, w: .55 },
  ],
  lines: {
    enter: ['You break a lot of glass. I pay for the glass.', 'Thirty-one years I\'ve looked in. Nobody ever looked out.'],
    hit: ['Seven out of ten.', 'I\'ve seen you do that better.', 'Fair. I\'d have given that an eight.'], dodge: ['Saw that one in March.', 'You always do that one.', 'Two out of ten.'], heal: ['Tea break. It\'s in my contract. Yours isn\'t.'],
    taunt: ['You missed a spot.', 'From outside this looks harder.', 'Invoice is in the post.'], die: ['I\'ll use the lift. Just this once.', 'Fine. Do your own windows.'], win: ['Right. First thing: open a window.', 'Everybody can come back up. Wipe your feet.'],
  },
  look(G, rig) {
    rig.dress?.({ height: 1.8, build: .5, fem: 0, age: .62, skin: 0xc98d68, hair: { style: 'short', color: 0x8c8c88 }, top: { type: 'shirt', color: 0xf2efe6 }, bottom: { type: 'trousers', color: 0x2f5f9e }, shoes: { type: 'boots', color: 0x16181c } });
    if (G.headless) return; const y = M(0xe8a51c, { roughness: .5 }), st = M(0x9aa2aa, { metalness: .85, roughness: .3 }), dk = M(0x15171b), red = M(0xc8352b);
    const cap = new THREE.Group(); cap.position.set(0, .15, .01); cap.add(mesh(new THREE.SphereGeometry(.128, 20, 8, 0, 6.3, 0, 1.45), y, [0, 0, 0])); cap.add(mesh(new THREE.BoxGeometry(.18, .016, .13), y, [0, .015, .15], [.14, 0, 0])); rig.j.head.add(cap);
    const bib = rig.j.chest || rig.j.spine2 || rig.j.spine; if (bib) { const blue = M(0x2f5f9e); bib.add(mesh(new THREE.BoxGeometry(.27, .24, .03), blue, [0, .02, .15])); for (const x of [-.1, .1]) bib.add(mesh(new THREE.BoxGeometry(.045, .3, .03), blue, [x, .17, .12], [-.35, 0, 0])); bib.add(mesh(new THREE.TorusGeometry(.17, .014, 8, 24), y, [0, -.22, 0], [Math.PI / 2, 0, 0])); }
    // two and a half metres of telescopic pole with a squeegee at the end
    const p = new THREE.Group(); p.add(mesh(new THREE.CylinderGeometry(.016, .016, 1.3, 10), st, [0, 1.15, 0])); p.add(mesh(new THREE.CylinderGeometry(.022, .022, 1.3, 10), y, [0, .12, 0])); p.add(mesh(new THREE.BoxGeometry(.62, .035, .05), st, [0, 1.8, 0])); p.add(mesh(new THREE.BoxGeometry(.66, .05, .014), dk, [0, 1.84, 0])); (rig.gripR || rig.j.handR).add(p);
    const b = new THREE.Group(); b.add(mesh(new THREE.CylinderGeometry(.13, .1, .24, 18), red, [0, -.22, 0])); b.add(mesh(new THREE.CylinderGeometry(.12, .12, .02, 18), M(0xdff3ff, { roughness: .2 }), [0, -.11, 0])); (rig.gripL || rig.j.handL).add(b);
  },
  * entrance(H) { // not the lift. They were never given a card for it.
    const { S, a, e, G } = H, L = G.room?.skyline?.life; a.put(16.6, 2.5, -Math.PI / 2).mood('calm'); a.hidden = true; L?.show?.('MY TURN', 3, true);
    S.shot({ p: [10.5, 1.5, 6.5], l: [19, 2.2, 4], fov: 38, dur: 1.9, hand: .3, to: { p: [11.6, 1.6, 6] } }); yield 1.7; climbIn(G);
    try { G.room?.window?.break?.(); } catch (x) {} S.shake(.5, .4); H.sfx('hit'); H.fx('glass', new THREE.Vector3(18.4, 2, 2.5), { n: 60, scale: 1.6 }); G.room?.skyline?.strike?.(.9, Math.PI / 2); a.hidden = false; H.title(); H.dust({ x: 16.6, z: 2.5 }, 1.4);
    S.shot({ p: () => [a.x - 3.2, .8, a.z + 1.2], l: () => a.head(-.1), fov: 31, dur: 2.2, hand: .3 }); S.par(a.go(9, 4, 1.6)); yield .5; H.line(0); yield 2.1; H.over({ dur: .9 }); yield .8;
  },
  start(G, e) { e.C = { p: [], sx: 0, sz: 0, in: false }; try { const f = G.save.flags || (G.save.flags = {}); f.contractor = (f.contractor || 0) + 1; } catch { } },
  end(G, e) { (e.C?.p || []).forEach(drop); e.C = null; try { G.room?.skyline?.life?.reset?.(); } catch { } },
  update(G, e, dt) {
    const C = e.C, b = G.boss; if (!C || !b) return; let inside = false; if (!C.in0) { C.in0 = true; climbIn(G); }
    for (let i = C.p.length - 1; i >= 0; i--) { const p = C.p[i]; p.t += dt; if (p.t > p.life) { drop(p); C.p.splice(i, 1); continue; } if (p.m) { p.m.material.uniforms.t.value = p.t; p.m.material.uniforms.k.value = Math.min(1, p.t * 4) * Math.min(1, (p.life - p.t) * 1.4); } if (Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < p.r * .92) inside = true; }
    // castors on soap: what you had, you keep
    if (b.phase !== 2) { const vx = b.vel?.x || 0, vz = b.vel?.z || 0; if (inside) { C.sx += (vx * .85 - C.sx) * Math.min(1, dt * 1.6); C.sz += (vz * .85 - C.sz) * Math.min(1, dt * 1.6); } else { C.sx *= Math.exp(-dt * 5); C.sz *= Math.exp(-dt * 5); }
      if (Math.abs(C.sx) + Math.abs(C.sz) > .05) { const H = G.arena || { hx: 18, hz: 13 }; b.pos.x = clamp(b.pos.x + C.sx * dt, -H.hx, H.hx); b.pos.z = clamp(b.pos.z + C.sz * dt, -H.hz, H.hz); } if (inside && !C.in && Math.hypot(vx, vz) > 1.5) { G.sfx?.('wet-squeak', { pos: b.pos, vol: .6 }); G.fx?.spawn?.('splash', { x: b.pos.x, y: .1, z: b.pos.z }, { color: 0xbfe6ff, n: 12, scale: .8 }); } C.in = inside; }
  },
};
