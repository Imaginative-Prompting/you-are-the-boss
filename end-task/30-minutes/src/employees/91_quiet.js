// GUEST (S96) - THE QUIET QUITTER. Comes in, sits down, and does exactly what the contract says. Not one blow more.
// They will not fight. What do YOU do? Hit them, and everybody in the call has seen it: the next ones come in angry.
// Leave them alone until five o'clock, and they get up, put the badge on the floor and go. The next ones have seen that too.
import * as THREE from 'three';
import { M, mesh, canvasTex, clamp, speak, note, gone, FONT, pick } from './_guest.js';

const DAY = 17;                      // seconds until five o'clock
export default {
  id: 'quiet', secret: true, guest: true, order: 91, name: 'PAT ENOUGH', title: 'Does What the Contract Says', years: 6, dept: 'Unclear',
  hp: 30, stamina: 100, heals: 0, forces2: false, voice: 'river', how: 'flat, calm, tired',
  blurb: 'Will not fight.', hint: 'It is four fifty-nine. You could also just wait.',
  colors: { main: 0x7d8f86, accent: 0xf2c14e }, tileNote: 'Camera off. Always was.',
  skill: { react: 9, dodge: 0, greed: 0, spacing: 6, aggression: 0, whiff: 0, learn: 0 },
  moves: [{ id: 'none', range: 1, windup: 1, active: .1, recover: 1, dmg: 0, stamina: 0, w: 0 }],
  lines: { enter: ['Fighting is not in my contract.'], hit: [], dodge: [], heal: [],
    work: ['I am finishing this ticket.', 'My day ends at five.', 'You can hit me. It would be the first feedback in six years.', 'Did you know you never answered my mail?', 'Almost done.'],
    taunt: [], go: ['It is five o clock. Good night, Will.'], die: ['Fair enough.'], win: ['I will do exactly one hour of this.'] },
  look(G, rig) {
    rig.dress?.({ height: 1.72, build: .4, fem: .4, age: .35, skin: 0xb98260, hair: { style: 'messy', color: 0x2d2320 }, brows: 0x2d2320, eyes: '#4b3a2c', glasses: 'round', top: { type: 'hoodie', color: 0x7d8f86, inner: 0xe8e4da }, bottom: { type: 'jeans', color: 0x3a4a63 }, shoes: { type: 'sneakers', color: 0xe8e4da }, lanyard: 0xf2c14e });
    if (G.headless) return;
    const g = new THREE.Group(); rig.root.add(g); g.visible = false;
    const bag = mesh(new THREE.SphereGeometry(.62, 24, 16), M(0xc9583a, { roughness: .85 }), [0, .3, -.12]); bag.scale.set(1.1, .62, 1.05); g.add(bag);
    const lap = new THREE.Group(); lap.position.set(0, .74, .42); g.add(lap); lap.add(mesh(new THREE.BoxGeometry(.36, .018, .25), M(0xc8ccd2, { metalness: .8, roughness: .35 }))); const lid = mesh(new THREE.BoxGeometry(.36, .24, .012), M(0xc8ccd2, { metalness: .8, roughness: .35 }), [0, .115, .15], [.32, 0, 0]); lap.add(lid); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.33, .21), new THREE.MeshBasicMaterial({ color: 0xcfe6ff, toneMapped: false })); sc.position.set(0, .115, .142); sc.rotation.set(.32, Math.PI, 0, 'XYZ'); lap.add(sc);
    const c = document.createElement('canvas'); c.width = 320; c.height = 140; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(1.25, .547, 1); s.position.set(0, 2.1, 0); s.renderOrder = 41; g.add(s);
    rig.quiet = { g, x: c.getContext('2d'), t, key: '' };
  },
  start(G, e) { e.C = { t: 0, sit: false, said: 0 }; e.noReflex = true; e.ghost = false; },
  onHurt(G, e, dmg) { const C = e.C; if (!C.hit) { C.hit = true; G.bus.emit('quietHit', { emp: e }); (G.save.flags || (G.save.flags = {})).mercy = 0; G.run.mood = 'angry'; } return Math.max(dmg, 31); },
  viewUpdate(G, e) {
    const r = e.rig?.quiet, C = e.C; if (!r || !C) return; r.g.visible = C.sit && e.state !== 'dead'; if (C.sit && e.state !== 'dead') { const s = Math.round(clamp(DAY - C.t, 0, 59)), k = s <= 0 ? '17:00' : '16:59'; const key = k + s; if (key !== r.key) { r.key = key; const x = r.x; x.clearRect(0, 0, 320, 140); x.beginPath(); x.roundRect(30, 14, 260, 104, 14); x.fillStyle = 'rgba(12,16,14,.86)'; x.fill(); x.textAlign = 'center'; x.fillStyle = k === '17:00' ? '#7dff9a' : '#f2c14e'; x.font = '700 76px VT323,' + FONT; x.fillText(k + (k === '17:00' ? '' : ':' + String(60 - s).padStart(2, '0')), 160, 90); r.t.needsUpdate = true; } }
  },
  *brain(G, e, AI) {
    const C = e.C, b = () => G.boss; yield* AI.approach(6.5, { sprint: false, max: 3 }); if (gone(e)) return;
    speak(G, e, 'Fighting is not in my contract.', { kind: 'enter' }); C.sit = true; e.play?.('sit', 30, { loop: true }); e.rig?.pose?.({ hipL: [-1.45, .1, .16], hipR: [-1.45, -.1, -.16], knL: [1.5, 0, 0], knR: [1.5, 0, 0], shL: [-.7, 0, .1], shR: [-.7, 0, -.1], elL: [-.95, 0, 0], elR: [-.95, 0, 0], spine: [.12, 0, 0], head: [.3, 0, 0], pos: [0, -.42, 0] }, .35);
    let next = 3; const px = e.pos.x, pz = e.pos.z;
    while (C.t < DAY && !gone(e)) { C.t += AI.dt; e.vel?.set?.(0, 0, 0); e.pos.x = px; e.pos.z = pz; e.st = e.maxSt; e.yaw += (Math.atan2(b().pos.x - px, b().pos.z - pz) - e.yaw) * .02; if (C.t > next && C.said < this.lines.work.length) { next += 3.2; speak(G, e, this.lines.work[C.said++], { kind: 'work' }); } yield; }
    if (gone(e)) return; // five o'clock
    C.sit = false; C.free = true; e.rig?.pose?.({}, .4); speak(G, e, 'It is five o clock. Good night, Will.', { kind: 'go' }); G.run.mood = 'calm'; const f = G.save.flags || (G.save.flags = {}); f.mercy = (f.mercy || 0) + 1; G.bus.emit('mercy', { emp: e, n: f.mercy }); G.award?.('mercy');
    for (let t = 0; t < 2.6; t += AI.dt) { const y = Math.atan2(-e.pos.x, (G.arena?.hz || 13) - e.pos.z); e.pad.mx = Math.sin(y) * .6; e.pad.mz = Math.cos(y) * .6; e.inv = .2; yield; }
    C.left = true; e.hp = 0; e.dead = true; e.state = 'dead'; e.peaceful = true;
  },
};
