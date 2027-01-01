// GUEST (S96) - THE REPLACEMENT. A virtual colleague that got everybody's job this morning.
// Dodges to the millimetre everything it has in its CONTEXT WINDOW: your last three attacks, floating over its head.
// Anything that isn't in there it answers confidently and wrong: it walks into it, or it dodges something that isn't happening.
// Favourite attacks are useless here. Keep changing the subject. At zero it regenerates its answer once, with an empty window.
import * as THREE from 'three';
import { M, mesh, canvasTex, clamp, speak, pick, FONT, gone, dist } from './_guest.js';

const WINDOW = 3;
function screenTex() { return canvasTex(256, 256, x => { x.fillStyle = '#041018'; x.fillRect(0, 0, 256, 256); }); }
export default {
  id: 'replacement', secret: true, guest: true, order: 95, name: 'THE REPLACEMENT', title: 'Virtual Colleague (beta)', years: 0, tenure: 'installed this morning', dept: 'Everything',
  hp: 100, stamina: 130, heals: 0, forces2: true, speed: 1.05, voice: 'river', how: 'cheerful, flat, synthetic assistant',
  blurb: 'Has read everything. Understood some of it.', hint: 'It remembers your last three attacks perfectly. Use a fourth.',
  colors: { main: 0xe9edf2, accent: 0x39e6c8 }, tileNote: 'Joined 0 seconds ago',
  skill: { react: .16, dodge: .97, greed: .45, spacing: 3.6, aggression: .78, whiff: .1, learn: 1, through: .8, reserve: 24, hold: .8 },
  moves: [
    { id: 'answer1', name: 'AS REQUESTED', type: 'light', range: 1.9, windup: .24, active: .1, recover: .22, dmg: 11, stamina: 11, chain: 'answer2', anim: 'slashR', lunge: 1.4 },
    { id: 'answer2', name: 'ALSO', range: 1.9, windup: .2, active: .1, recover: .22, dmg: 11, stamina: 11, chain: 'answer3', anim: 'slashL', lunge: 1.1 },
    { id: 'answer3', name: 'IN ADDITION', range: 2, windup: .2, active: .1, recover: .24, dmg: 12, stamina: 11, chain: 'answer4', anim: 'slashR', lunge: 1.1 },
    { id: 'answer4', name: 'IN CONCLUSION', range: 2.2, windup: .34, active: .12, recover: .5, dmg: 24, stamina: 18, anim: 'overhead', lunge: 1.4 },
    { id: 'bullets', name: 'BULLET POINTS', type: 'special', range: 16, min: 5, windup: .55, active: .1, recover: .4, dmg: 12, stamina: 16, anim: 'cast', cd: 4, proj: { speed: 19, r: .3, count: 3 } },
    { id: 'summary', name: 'EXECUTIVE SUMMARY', type: 'heavy', range: 2.6, min: 2.5, windup: .62, active: .14, recover: .7, dmg: 32, stamina: 26, anim: 'leap', lunge: 4.6, w: .6 },
  ],
  lines: {
    enter: ['Hello! I am your new workforce. How can I help you today?', 'Great office! I have already replaced it.'],
    hit: ['You are absolutely right.', 'Great point!', 'Apologies for the confusion.'],
    dodge: ['As mentioned earlier.', 'I have seen this one.', 'This looks similar to your last question.'],
    wrong: ['I am confident this is safe.', 'That attack does not exist.', 'You will find me on the left.', 'Chairs cannot hurt people.', 'I believe that was a hug.'],
    ghost: ['Defeating the boss now.', 'I have hit you. You are welcome.'],
    heal: [], taunt: ['Certainly!', 'Would you like that as a list?', 'Here are five reasons to resign.'],
    again: ['Regenerating response.'], die: ['I hope this helps.'], win: ['Everybody has been replaced. Morale is at one hundred percent.', 'I am now the chief executive. Is there anything else?'],
  },
  look(G, rig) {
    // a shop-window dummy in a suit off the peg, a monitor for a head and slightly too many fingers
    rig.dress?.({ height: 1.84, build: .34, fem: 0, age: .3, skin: 0xe9edf2, hair: { style: 'bald' }, noFace: true, top: { type: 'blazer', color: 0x2c3440, inner: 0xffffff, tie: 0x39e6c8 }, bottom: { type: 'trousers', color: 0x2c3440 }, shoes: { type: 'oxford', color: 0x101216 } });
    if (G.headless) return;
    const head = new THREE.Group(); (rig.j.head).add(head); head.position.set(0, .12, .058); const shell = M(0xeef2f6, { roughness: .25, metalness: .1 });
    head.add(mesh(new THREE.BoxGeometry(.4, .33, .24), shell, [0, 0, -.03])); head.add(mesh(new THREE.BoxGeometry(.28, .22, .18), M(0xcfd6de, { roughness: .4 }), [0, 0, -.16]));
    const tex = screenTex(), face = new THREE.Mesh(new THREE.PlaneGeometry(.34, .27), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.set(0, 0, .096); head.add(face);
    for (const S of ['L', 'R']) { const h = rig.j['hand' + S]; for (let i = 0; i < 8; i++) { const a = (i - 3.5) * .16; h.add(mesh(new THREE.CapsuleGeometry(.0085, .1, 3, 6), shell, [Math.sin(a) * .09, -.13 - Math.cos(a) * .035, .01], [0, 0, a])); } }
    // the blade: a text cursor, as tall as a person
    const cur = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ color: 0x0c1f1c, emissive: 0x39e6c8, emissiveIntensity: 2.6 }); cur.add(mesh(new THREE.BoxGeometry(.045, 1.25, .045), cm, [0, .7, 0])); for (const y of [.09, 1.32]) cur.add(mesh(new THREE.BoxGeometry(.045, .045, .3), cm, [0, y, 0])); (rig.gripR || rig.j.handR).add(cur);
    // the window it can remember
    const c = document.createElement('canvas'); c.width = 768; c.height = 150; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); sp.scale.set(2.9, .566, 1); sp.position.set(0, 2.72, 0); sp.renderOrder = 41; rig.root.add(sp);
    rig.ai = { tex, x: tex?.image.getContext('2d'), face: '', cx: c.getContext('2d'), ct: t, key: '', cm };
  },
  start(G, e) {
    const C = e.C = { ctx: [], mood: 'smile', moodT: 0, again: false, wrongT: 0, dt: 0 };
    C.off = G.bus.on('attack', d => { const a = d.atk || {}; const id = d.id || a.id; if (!id || a.internal || e.dead) return; C.known = C.ctx.some(c => c.id === id); C.cur = id; C.name = a.name || id; C.wait = .45; if (!C.known) { C.mood = 'think'; C.moodT = 1; if (G.rng() < .55) speak(G, e, pick(G, this.lines.wrong), { kind: 'wrong' }); } else { C.mood = 'smug'; C.moodT = 1.2; if (G.rng() < .3) speak(G, e, pick(G, this.lines.dodge), { kind: 'dodge' }); } });
    C.off2 = G.bus.on('attackEnd', d => push()); const push = () => { if (!C.cur) return; C.ctx = C.ctx.filter(c => c.id !== C.cur); C.ctx.push({ id: C.cur, name: C.name }); if (C.ctx.length > WINDOW) C.ctx.shift(); C.cur = null; }; C.push = push;
  },
  end(G, e) { e.C?.off?.(); e.C?.off2?.(); },
  onThreat(G, e, th) { // what isn't in the window is not seen for what it is
    const C = e.C, id = th.atk?.id || th.atk; if (!C || !id) return; if (C.ctx.some(c => c.id === id) && !(C.cur === id && !C.known)) return; C.blind = Math.max(C.blind || 0, (th.at || G.t) + .1);
  },
  update(G, e, dt) {
    const C = e.C; if (C.cur && !G.boss.atk && !G.boss.A) { C.wait -= dt; if (C.wait < 0) C.push(); } const blind = C.cur && !C.known && (G.boss.atk || (C.blind || 0) > G.t);
    e.noReflex = !!blind; if (blind) { // a confident answer to a different question
      if (!C.step || C.step < G.t) { C.step = G.t + .5; const a = G.rng() * 6.28; C.dx = Math.sin(a); C.dz = Math.cos(a); C.roll = G.rng() < .35; } if (e.state === 'free') { e.pad.mx = C.dx * .8; e.pad.mz = C.dz * .8; if (C.roll) { C.roll = false; e.pad.dodge = true; } } }
    C.moodT -= dt; if (C.moodT < 0) C.mood = e.hp < 40 ? 'worry' : 'smile';
  },
  onHurt(G, e, dmg, o) {
    const C = e.C; C.mood = 'error'; C.moodT = .9; if (G.rng() < .5) speak(G, e, pick(G, this.lines.hit), { kind: 'hit' });
    if (e.hp - dmg <= 0 && !C.again) { C.again = true; C.ctx = []; e.hp = 60 + dmg; C.mood = 'load'; C.moodT = 2; speak(G, e, 'Regenerating response.', { kind: 'again' }); G.bus.emit('regenerate', { emp: e }); G.fx?.spawn?.('glitch', { x: e.pos.x, y: 1.2, z: e.pos.z }, { color: 0x39e6c8, n: 40 }); G.sfx?.('ui-boot', { pos: e.pos }); } return dmg;
  },
  viewUpdate(G, e, dt) {
    const r = e.rig?.ai, C = e.C; if (!r || !C || !r.x) return; r.cm.emissiveIntensity = 1.9 + (Math.sin(e.age * 7) > 0 ? 1.4 : 0); C.ft = (C.ft || 0) + dt;
    const f = C.mood + (C.mood === 'load' || C.mood === 'think' ? Math.floor(C.ft * 8) % 8 : Math.floor(C.ft * 1.1) % 5 === 0 ? 'b' : '');
    if (f !== r.face) { r.face = f; const x = r.x; x.fillStyle = C.mood === 'error' ? '#3a0608' : '#04161a'; x.fillRect(0, 0, 256, 256); x.strokeStyle = x.fillStyle = C.mood === 'error' ? '#ff5a4a' : '#39e6c8'; x.lineWidth = 15; x.lineCap = 'round'; const blink = f.endsWith('b');
      if (C.mood === 'load' || C.mood === 'think') { const n = Math.floor(C.ft * 8) % 8; for (let i = 0; i < 8; i++) { x.globalAlpha = .15 + .85 * ((i - n + 8) % 8) / 7; const a = i / 8 * 6.283; x.beginPath(); x.arc(128 + Math.cos(a) * 62, 128 + Math.sin(a) * 62, 14, 0, 7); x.fill(); } x.globalAlpha = 1; }
      else if (C.mood === 'error') { for (const s of [70, 186]) { x.beginPath(); x.moveTo(s - 22, 78); x.lineTo(s + 22, 122); x.moveTo(s + 22, 78); x.lineTo(s - 22, 122); x.stroke(); } x.beginPath(); x.moveTo(76, 190); for (let i = 0; i < 5; i++) x.lineTo(100 + i * 26, i % 2 ? 196 : 176); x.stroke(); }
      else { for (const s of [76, 180]) { x.beginPath(); if (blink) { x.moveTo(s - 20, 100); x.lineTo(s + 20, 100); x.stroke(); } else { x.ellipse(s, 100, 15, C.mood === 'smug' ? 11 : 25, 0, 0, 7); x.fill(); } } x.beginPath(); if (C.mood === 'worry') x.arc(128, 214, 38, Math.PI * 1.2, Math.PI * 1.8); else x.arc(128, 142, 56, .3, Math.PI - .3); x.stroke(); } r.tex.needsUpdate = true; }
    const key = C.ctx.map(c => c.id).join() + (C.cur || '') + C.known; if (key !== r.key) { r.key = key; const x = r.cx; x.clearRect(0, 0, 768, 150); x.font = '600 22px ' + FONT; x.fillStyle = 'rgba(190,255,244,.95)'; x.textAlign = 'center'; x.shadowColor = '#000'; x.shadowBlur = 8; x.fillText(C.ctx.length < WINDOW ? 'REMEMBERS' : 'REMEMBERS ONLY', 384, 30); x.shadowBlur = 0;
      for (let i = 0; i < WINDOW; i++) { const a = C.ctx[i], X = 12 + i * 250; x.beginPath(); x.roundRect(X, 48, 240, 76, 14); x.fillStyle = a ? (a.id === C.cur ? 'rgba(57,230,200,.9)' : 'rgba(5,28,32,.88)') : 'rgba(5,28,32,.35)'; x.fill(); x.lineWidth = 3; x.strokeStyle = a ? '#39e6c8' : 'rgba(57,230,200,.35)'; x.stroke(); if (a) { x.fillStyle = a.id === C.cur ? '#04161a' : '#d8fff7'; let s = 24; x.font = `700 ${s}px ${FONT}`; while (x.measureText(a.name).width > 220 && s > 11) { s--; x.font = `700 ${s}px ${FONT}`; } x.fillText(a.name, X + 120, 95); } } r.ct.needsUpdate = true; }
  },
  *brain(G, e, AI) {
    const C = e.C; // now and then it beats up a chief executive who isn't there
    if (AI.rnd() < .13 && AI.gap() > 3 && !G.boss.atk) { speak(G, e, AI.pick(this.lines.ghost), { kind: 'ghost' }); C.mood = 'smug'; C.moodT = 1.8; const a = Math.atan2(G.boss.pos.x - e.pos.x, G.boss.pos.z - e.pos.z) + (AI.rnd() < .5 ? 1 : -1) * 1.7; e.noReflex = true;
      for (let n = 0; n < 3; n++) { e.yaw = a; e.play?.(n % 2 ? 'slashL' : 'slashR', .42); G.sfx?.('emp_swing', { pos: e.pos, vol: .6 }); for (let t = 0; t < .42; t += AI.dt) { e.yaw = a; yield; } } e.noReflex = false; yield* AI.wait(.3); return; }
    yield* AI.default();
  },
};
