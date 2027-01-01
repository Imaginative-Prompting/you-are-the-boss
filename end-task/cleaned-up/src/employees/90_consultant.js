// GUEST (S96) - TAYLOR PIVOT, STRATEGY CONSULTANT. Not in the call, nobody invited them. Never throws a single punch.
// They present. Every slide that gets finished turns into an invoice, and the invoice comes out of your health, and every
// invoice is higher than the last. Hiding and punishing does nothing here: YOU have to hunt. While they present, they stand still.
import * as THREE from 'three';
import { M, mesh, canvasTex, clamp, wrap, speak, note, hurtBoss, gone, FONT, pick, dist } from './_guest.js';

const SLIDES = ['matrix', 'stick', 'venn', 'pyramid', 'arrow', 'pie'];
let cache = null;
function slides() {
  if (cache) return cache;
  const base = (x, w, h, title) => { x.fillStyle = '#f7f9fc'; x.fillRect(0, 0, w, h); x.fillStyle = '#12305e'; x.fillRect(0, 0, 18, h); x.fillStyle = '#12305e'; x.font = '700 50px ' + FONT; x.textAlign = 'left'; x.fillText(title, 52, 74); x.fillStyle = '#6a7a92'; x.font = '400 20px ' + FONT; x.fillText('Strictly confidential. Please print.', 52, h - 22); x.textAlign = 'right'; x.fillText('Billed by the slide', w - 28, h - 22); };
  const T = {
    matrix: (x, w, h) => { base(x, w, h, 'Where you are'); const X = 210, Y = 108, S = 360, H = 332; const c = ['#bfe3c9', '#8fd19f', '#f6b8b0', '#f3dca0']; for (let i = 0; i < 4; i++) { x.fillStyle = c[i]; x.fillRect(X + (i % 2) * S * .98, Y + (i >> 1) * H / 2, S * .96, H / 2 - 6); } x.fillStyle = '#c1121f'; x.beginPath(); x.arc(X + 70, Y + H - 50, 20, 0, 7); x.fill(); x.font = '700 30px ' + FONT; x.textAlign = 'left'; x.fillText('You', X + 100, Y + H - 40); x.fillStyle = '#2f7d46'; x.beginPath(); x.arc(X + 620, Y + 52, 20, 0, 7); x.fill(); x.fillText('Me', X + 650, Y + 62); x.fillStyle = '#44546c'; x.font = '600 24px ' + FONT; x.fillText('Vision', 70, Y + 92); x.fillText('No vision', 70, Y + 262); },
    stick: (x, w, h) => { base(x, w, h, 'My fees (forecast)'); x.strokeStyle = '#c3cede'; x.lineWidth = 3; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(80, 150 + i * 75); x.lineTo(w - 60, 150 + i * 75); x.stroke(); } x.strokeStyle = '#1f6fe0'; x.lineWidth = 12; x.lineJoin = 'round'; x.beginPath(); x.moveTo(90, 430); x.lineTo(430, 414); x.lineTo(610, 380); x.lineTo(900, 128); x.stroke(); x.fillStyle = '#1f6fe0'; x.beginPath(); x.moveTo(925, 104); x.lineTo(915, 160); x.lineTo(872, 122); x.fill(); x.fillStyle = '#c1121f'; x.font = '700 28px ' + FONT; x.fillText('You are here', 470, 350); },
    venn: (x, w, h) => { base(x, w, h, 'Synergy'); x.globalAlpha = .55; x.fillStyle = '#1f6fe0'; x.beginPath(); x.arc(370, 280, 150, 0, 7); x.fill(); x.fillStyle = '#e0a11f'; x.beginPath(); x.arc(600, 280, 150, 0, 7); x.fill(); x.globalAlpha = 1; x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 34px ' + FONT; x.fillText('Your', 310, 275); x.fillText('money', 310, 315); x.fillText('My', 665, 275); x.fillText('money', 665, 315); x.fillStyle = '#12305e'; x.font = '700 26px ' + FONT; x.fillText('same', 486, 280); x.fillText('thing', 486, 312); },
    pyramid: (x, w, h) => { base(x, w, h, 'The new organisation'); const L = [['You', '#c1121f'], ['', '#8fb2e8'], ['', '#b4ccf0'], ['', '#d6e3f7']]; L.forEach(([t, c], i) => { const y = 110 + i * 82, a = 60 + i * 95, b = 60 + (i + 1) * 95; x.fillStyle = c; x.beginPath(); x.moveTo(500 - a, y); x.lineTo(500 + a, y); x.lineTo(500 + b, y + 74); x.lineTo(500 - b, y + 74); x.fill(); x.fillStyle = i ? '#12305e' : '#fff'; x.textAlign = 'center'; x.font = '700 30px ' + FONT; x.fillText(i ? '(vacant)' : t, 500, y + 48); }); },
    arrow: (x, w, h) => { base(x, w, h, 'Next steps'); ['Assess', 'Reassess', 'Invoice', 'Repeat'].forEach((t, i) => { const X = 60 + i * 226; x.fillStyle = i === 2 ? '#c1121f' : '#1f6fe0'; x.beginPath(); x.moveTo(X, 210); x.lineTo(X + 170, 210); x.lineTo(X + 218, 280); x.lineTo(X + 170, 350); x.lineTo(X, 350); x.lineTo(X + 46, 280); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 28px ' + FONT; x.fillText(t, X + 116, 290); }); },
    pie: (x, w, h) => { base(x, w, h, 'What is wrong'); x.fillStyle = '#c1121f'; x.beginPath(); x.moveTo(330, 280); x.arc(330, 280, 160, -.2, Math.PI * 2 - .55); x.fill(); x.fillStyle = '#c3cede'; x.beginPath(); x.moveTo(340, 276); x.arc(340, 276, 160, -.55, -.2); x.fill(); x.fillStyle = '#c1121f'; x.textAlign = 'left'; x.font = '700 34px ' + FONT; x.fillText('Management', 560, 250); x.fillStyle = '#6a7a92'; x.fillText('The printer', 560, 320); },
  };
  cache = {}; for (const k of SLIDES) cache[k] = canvasTex(1000, 562, T[k]);
  cache.paid = canvasTex(512, 640, (x, w, h) => { x.fillStyle = '#fffef6'; x.fillRect(0, 0, w, h); x.fillStyle = '#12305e'; x.font = '800 66px ' + FONT; x.fillText('INVOICE', 44, 100); x.fillStyle = '#93a0b4'; for (let i = 0; i < 6; i++) { x.fillRect(44, 160 + i * 44, 240 + (i * 53) % 130, 12); x.fillRect(w - 110, 160 + i * 44, 66, 12); } x.save(); x.translate(w / 2, 490); x.rotate(-.2); x.strokeStyle = x.fillStyle = '#d0121f'; x.lineWidth = 10; x.strokeRect(-190, -62, 380, 112); x.font = '900 74px ' + FONT; x.textAlign = 'center'; x.fillText('DUE NOW', 0, 24); x.restore(); });
  return cache;
}

export default {
  id: 'consultant', secret: true, guest: true, order: 90, name: 'TAYLOR PIVOT', title: 'Strategy Consultant (Guest)', years: 0, tenure: 'not on the payroll', dept: 'External',
  hp: 100, stamina: 100, heals: 0, forces2: false, speed: 1.04, voice: 'matilda', how: 'warm, condescending, polished',
  blurb: 'Never attacks. Bills you.', hint: 'Every finished slide is an invoice. Hit them while they present.',
  colors: { main: 0x1b2a49, accent: 0xff3b30 }, tileNote: 'Guest. Nobody knows who let them in.',
  skill: { react: .24, dodge: .84, greed: 0, spacing: 11, aggression: 0, whiff: 0, learn: .5, through: .25, reserve: 26 },
  moves: [{ id: 'slide', name: 'NEXT SLIDE', range: 40, windup: .3, active: .1, recover: .2, dmg: 0, stamina: 0, w: 0 }],
  lines: {
    enter: ['Hi. I am not in your call. I am your consultant.', 'Do not get up. The meter is already running.'],
    slide: ['Next slide, please.', 'Let me walk you through this.', 'This one is my favourite.', 'I have only sixty more of these.', 'As you can see, it is you.'],
    bill: ['I will just invoice that.', 'Thirty days net. Or now. Now is better.', 'That was the discount.', 'Travel is extra.'],
    hit: ['Rude. Also billable.', 'That is out of scope.', 'We will call that a workshop.'],
    dodge: ['Let us park that.', 'Good energy.'], heal: [], taunt: ['Low-hanging fruit.', 'Have you tried having fewer people?', 'Oh. You did.'],
    die: ['My final recommendation is a hospital.', 'I will send the final invoice.'], win: ['I recommend a new chief executive. Me. Part time.'],
  },
  look(G, rig) {
    rig.dress?.({ height: 1.8, build: .36, fem: .55, age: .4, skin: 0xd7a07c, hair: { style: 'bun', color: 0x2a1c14 }, brows: 0x2a1c14, eyes: '#5a7a4a', glasses: 'thin',
      top: { type: 'blazer', color: 0x1b2a49, inner: 0xf4f6fa }, bottom: { type: 'trousers', color: 0x18233c }, shoes: { type: 'oxford', color: 0x241a14 } });
    if (G.headless) return; const S = slides();
    const click = mesh(new THREE.BoxGeometry(.035, .13, .02), M(0x14161b, { roughness: .3 })); (rig.gripR || rig.j.handR).add(click);
    // the slide hangs in the air beside them, big enough to read from the chair
    const scr = new THREE.Group(); rig.root.add(scr); const mat = new THREE.MeshBasicMaterial({ map: S.matrix, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, color: 0xd9e4f5 });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.91), mat); scr.add(pl); const fr = new THREE.Mesh(new THREE.PlaneGeometry(3.52, 2.03), new THREE.MeshBasicMaterial({ color: 0x4da3ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); fr.position.z = -.02; scr.add(fr);
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(3.4, .11), new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false, side: THREE.DoubleSide })); bar.position.set(0, -1.04, .02); scr.add(bar); scr.position.set(0, 3.15, -.1); scr.visible = false;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })); beam.geometry.rotateX(Math.PI / 2); beam.geometry.translate(0, 0, .5); beam.visible = false; G.scene?.add(beam);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.12), new THREE.MeshBasicMaterial({ map: S.paid, side: THREE.DoubleSide, toneMapped: false, color: 0xe6e2d6 })); paper.visible = false; G.scene?.add(paper);
    rig.deck = { scr, mat, fr: fr.material, bar, beam, paper, map: S };
  },
  start(G, e) { e.C = { bills: 0, k: 0, on: 0, slide: 'matrix', fly: null, owed: 0 }; },
  end(G, e) { const d = e.rig?.deck; if (d) for (const o of [d.beam, d.paper]) o.parent?.remove(o); },
  onHurt(G, e, dmg) { const C = e.C; if (C.presenting) { C.presenting = false; C.k = 0; dmg *= 1.1; speak(G, e, pick(G, this.lines.hit), { kind: 'hit' }); G.bus.emit('deckStopped', { emp: e }); } return dmg; },
  viewUpdate(G, e, dt) {
    const d = e.rig?.deck, C = e.C; if (!d || !C) return; const want = C.presenting ? 1 : 0; C.on += clamp(want - C.on, -dt * 7, dt * 5); d.scr.visible = C.on > .02; d.mat.opacity = C.on * .96; d.fr.opacity = C.on * .5; d.scr.scale.set(1, .05 + .95 * C.on, 1); d.mat.map = d.map[C.slide]; d.bar.scale.x = Math.max(.001, C.k); d.bar.position.x = -1.7 * (1 - C.k);
    if (G.camera && d.scr.visible) { d.scr.rotation.y = Math.atan2(G.camera.position.x - e.pos.x, G.camera.position.z - e.pos.z) - e.root.rotation.y; }
    const b = G.boss; d.beam.visible = C.presenting && !!b && e.state !== 'dead'; if (d.beam.visible) { const y = 1.35, dx = b.pos.x - e.pos.x, dz = b.pos.z - e.pos.z, l = Math.hypot(dx, dz); d.beam.position.set(e.pos.x, y, e.pos.z); d.beam.rotation.y = Math.atan2(dx, dz); d.beam.scale.set(1 + C.k * 2.2, 1 + C.k * 2.2, Math.max(.1, l - .4)); }
    if (C.fly) { const f = C.fly; f.t += dt / .55; const k = Math.min(1, f.t); d.paper.visible = true; d.paper.position.set(f.x + (b.pos.x - f.x) * k, 2.6 + Math.sin(k * Math.PI) * 2.2 - k * .7, f.z + (b.pos.z - f.z) * k); d.paper.rotation.set(k * 5, k * 9, 0); if (k >= 1) { C.fly = null; d.paper.visible = false; } }
  },
  *brain(G, e, AI) {
    const C = e.C, b = () => G.boss; if (!C.begun) { C.begun = true; yield* AI.wait(.3); }
    // run to where you are not, and mind the walls
    yield* AI.retreat(10.5, { sprint: true, max: 2.2 }); if (gone(e)) return;
    if (AI.gap() < 5.5 && e.st > 30) { yield* AI.strafe(.35, undefined, { dist: 12, run: true }); return; }
    // plant the feet, up goes the slide
    C.slide = SLIDES[C.bills % SLIDES.length]; C.presenting = true; C.k = 0; if (AI.rnd() < .7) speak(G, e, AI.pick(this.lines.slide), { kind: 'slide' }); e.play?.('point', 2.4); G.sfx?.('slide', { pos: e.pos, vol: .7 });
    const T = Math.max(1.35, 1.9 - C.bills * .06); let t = 0; e.interrupted = false; const refl = e.noReflex; e.noReflex = true;          // committed: the thumb is on the clicker
    while (t < T && C.presenting && !gone(e)) { t += AI.dt; C.k = clamp(t / T, 0, 1); e.yaw = Math.atan2(b().pos.x - e.pos.x, b().pos.z - e.pos.z); if (t > T * .55 && AI.rnd() < .012) { /* sees it coming, bails out of the slide */ if ((G.threats || []).some(th => th.at && th.at - G.t < .35 && dist(th, e.pos) < (th.r || 2) + .6)) { C.presenting = false; e.noReflex = refl; yield* AI.dodge(); return; } } yield; }
    e.noReflex = refl; if (!C.presenting || gone(e)) { C.presenting = false; C.k = 0; yield* AI.wait(.1); return; }
    // the invoice
    C.presenting = false; C.bills++; const sum = Math.min(165, 84 + C.bills * 14); C.owed += sum; C.fly = { t: 0, x: e.pos.x, z: e.pos.z }; G.bus.emit('invoice', { n: C.bills, sum }); if (AI.rnd() < .75) speak(G, e, AI.pick(this.lines.bill), { kind: 'bill' });
    for (let w = 0; w < .55; w += AI.dt) yield; G.sfx?.('chaching', { pos: b().pos, vol: .9 }); hurtBoss(G, e, sum, { id: 'invoice', name: 'INVOICE NO. ' + C.bills, poise: 0 }); G.fx?.spawn?.('paper', { x: b().pos.x, y: 1.6, z: b().pos.z }, { n: 14 });
    yield* AI.wait(.25 + AI.rnd() * .35);
  },
};
