// GUEST (S96) - THE BOARD. The board has reached a decision. It is a board.
// Eight metres of oak with eight seats. It is slow, it is heavy, and its blows announce themselves from a long way off:
// for one fight YOU are the one who has to get out from under them. When it lies there, it is open. Each seat you break resigns.
import * as THREE from 'three';
import { M, mesh, canvasTex, clamp, wrap, toward, ease, speak, note, hurtBoss, gone, FONT, pick } from './_guest.js';

const L = 8.4, W = 1.9, D = .36, SEATS = 8;
const toward01 = (v, to, d) => v < to ? Math.min(to, v + d) : Math.max(to, v - d);
const PLATES = ['CHAIR', 'VICE CHAIR', 'TREASURER', 'ON MUTE', 'BY PROXY', 'ASLEEP', 'ABSTAINS', 'GOLF FRIEND'];
let cache = null;
function assets() {
  if (cache) return cache;
  const wood = canvasTex(512, 2048, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#5a3417'); g.addColorStop(.5, '#8a5a2c'); g.addColorStop(1, '#4d2c13'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const a = Math.random() * w; x.strokeStyle = `rgba(${Math.random() < .6 ? '35,16,5' : '214,160,96'},${.05 + Math.random() * .16})`; x.lineWidth = .6 + Math.random() * 2.6; x.beginPath(); x.moveTo(a, 0); for (let y = 0; y <= h; y += 64) x.lineTo(a + Math.sin(y * .004 + i) * 9 + Math.sin(y * .013 + i * 3) * 4, y); x.stroke(); }
    for (let i = 0; i < 9; i++) { const a = 60 + Math.random() * (w - 120), y = Math.random() * h; for (let r = 34; r > 2; r -= 4) { x.strokeStyle = `rgba(30,13,4,${.5 - r * .01})`; x.lineWidth = 2; x.beginPath(); x.ellipse(a, y, r * .55, r, 0, 0, 7); x.stroke(); } }
    x.strokeStyle = 'rgba(255,215,140,.5)'; x.lineWidth = 7; x.strokeRect(16, 16, w - 32, h - 32); x.strokeStyle = 'rgba(30,12,2,.6)'; x.lineWidth = 3; x.strokeRect(25, 25, w - 50, h - 50);
  });
  const plates = PLATES.map(n => canvasTex(512, 112, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f3d68a'); g.addColorStop(.5, '#b98a34'); g.addColorStop(1, '#e8c572'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#5e3f10'; x.lineWidth = 5; x.strokeRect(9, 9, w - 18, h - 18); x.fillStyle = '#2b1a05'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 54px Cinzel,Georgia,serif'; x.fillText(n, w / 2, h / 2 + 4); }));
  cache = { wood, plates, woodMat: M(0xffffff, { map: wood, roughness: .38, metalness: .05 }), edge: M(0x4a2b12, { roughness: .5 }), tie: M(0x9b1420, { roughness: .45, emissive: 0x2a0206 }), gold: M(0xd9a441, { metalness: 1, roughness: .28 }),
    tell: new THREE.MeshBasicMaterial({ color: 0xff3524, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), frame: new THREE.MeshBasicMaterial({ color: 0xffa27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }) };
  return cache;
}
const hitLine = (e, b, yaw, len = L, w = W) => { const dx = b.pos.x - e.B.bx, dz = b.pos.z - e.B.bz, a = dx * Math.sin(yaw) + dz * Math.cos(yaw), s = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)); return a > -.3 && a < len + .7 && s < w / 2 + (b.radius || .95) * .8; };

export default {
  id: 'board', secret: true, guest: true, order: 94, name: 'THE BOARD', title: 'of Directors', years: 0, tenure: 'older than the company', dept: 'Governance',
  hp: 100, stamina: 100, heals: 0, forces2: false, voice: 'brian', how: 'very slow, solemn, a committee',
  blurb: 'It has reached a decision.', hint: 'It is slow too. Let it fall beside you, then hit it while it lies there.',
  colors: { main: 0x8a5a2c, accent: 0xd9a441 }, tileNote: 'Dialed in from the lobby',
  skill: { react: 5, dodge: 0, greed: 0, spacing: 5, aggression: 1, whiff: 0, learn: 0 },
  moves: [{ id: 'resolution', name: 'RESOLUTION', range: 8, windup: 1.2, active: .1, recover: 1.7, dmg: 95, stamina: 0, anim: 'overhead', heavy: true }],
  lines: {
    enter: ['The Board has reached a decision.', 'The Board has concerns.'],
    hit: ['Noted.', 'That will be in the minutes.', 'The Board disagrees.'],
    dodge: [], heal: [], taunt: ['All in favour?', 'Motion carried.', 'Any other business?', 'One more item on the agenda.'],
    die: ['The Board steps down.'], win: ['The Board will act as interim chief executive.', 'The Board thanks itself for its leadership.'],
    resign: ['A member has resigned.'],
  },
  look(G, rig) {
    if (G.headless) return;
    const A = assets(), g = new THREE.Group(); g.name = 'theboard'; rig.root.add(g);
    const tilt = new THREE.Group(); g.add(tilt);
    const body = mesh(new THREE.BoxGeometry(W, L, D), [A.edge, A.edge, A.edge, A.edge, A.woodMat, A.woodMat], [0, L / 2, 0]); tilt.add(body);
    for (const y of [.06, L - .06]) tilt.add(mesh(new THREE.BoxGeometry(W + .06, .12, D + .06), A.gold, [0, y, 0]));
    const seats = [];
    for (let i = 0; i < SEATS; i++) for (const s of [1, -1]) {
      const p = mesh(new THREE.BoxGeometry(1.18, .26, .035), new THREE.MeshStandardMaterial({ map: A.plates[i], metalness: .85, roughness: .32, color: 0xffffff }), [0, L - 2.35 - i * .7, s * (D / 2 + .018)], [0, s > 0 ? 0 : Math.PI, 0]); tilt.add(p); (seats[i] || (seats[i] = [])).push(p);
    }
    // it came in business attire
    const knot = new THREE.Group(); knot.position.set(0, L - .75, D / 2 + .05); tilt.add(knot);
    knot.add(mesh(new THREE.CylinderGeometry(.17, .11, .26, 4), A.tie, [0, 0, 0], [0, Math.PI / 4, 0])); const sh = new THREE.Shape(); sh.moveTo(-.1, 0); sh.lineTo(.1, 0); sh.lineTo(.24, -.98); sh.lineTo(0, -1.22); sh.lineTo(-.24, -.98); sh.closePath();
    knot.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false }), A.tie, [0, -.1, .0]));
    tilt.add(mesh(new THREE.BoxGeometry(W + .03, .15, D + .05), M(0xf4f1ea, { roughness: .7 }), [0, L - .62, 0]));
    // what it is going to fall on
    const tell = new THREE.Group(); tell.visible = false; const fill = new THREE.Mesh(new THREE.PlaneGeometry(W, L), A.tell.clone()), rim = new THREE.Mesh(new THREE.RingGeometry(.95, 1, 4, 1, Math.PI / 4), A.frame.clone()); rim.scale.set(W * .72, L * .72, 1);
    for (const m of [fill, rim]) { m.rotation.x = -Math.PI / 2; m.position.set(0, .035, L / 2); m.renderOrder = 6; tell.add(m); } g.add(tell);
    rig.board = { g, tilt, seats, tell, fill: fill.material, rim: rim.material, off: [] };
  },
  start(G, e) { e.B = { left: SEATS, off: 0 }; e.noReflex = true; e.r = .8; },
  onHurt(G, e, dmg, o) {
    const B = e.B; if (o) o.light = true; dmg *= B.down ? .52 : .2;
    const left = Math.ceil(clamp((e.hp - dmg) / e.maxHp, 0, 1) * SEATS);
    while (B.left > left) { B.left--; const i = B.left, r = e.rig?.board; if (r && r.seats[i]) for (const p of r.seats[i]) r.off.push({ p, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 2, vz: (p.position.z > 0 ? 1 : -1) * 2.5, w: (Math.random() - .5) * 14 });
      G.fx?.spawn?.('sparks', { x: e.pos.x, y: 2.4, z: e.pos.z }, { color: 0xffd27a, n: 26 }); if (B.left > 0) { G.bus.emit('boardSeat', { left: B.left }); speak(G, e, B.left === 4 ? 'The Board has lost its quorum. It continues.' : `${PLATES[i][0] + PLATES[i].slice(1).toLowerCase()} has resigned.`, { kind: 'resign' }); } }
    return dmg;
  },
  onDeath(G, e) { e.B.dying = 0; G.sfx?.('creak', { pos: e.pos, vol: 1 }); },
  update(G, e) { e.st = e.maxSt; if (e.state === 'hurt' || e.state === 'down') e.state = 'free'; if (e.vel) e.vel.set(0, 0, 0); },
  viewUpdate(G, e, dt) {
    const r = e.rig?.board, B = e.B || (e.B = { left: SEATS, off: 0 }); if (!r) return;
    if (B.dying != null) { B.dying += dt; B.tell = 0; B.fall = (B.fall || 0) > 1 ? B.fall : Math.min(Math.PI / 2 - .02, (B.fall || 0) + dt * (.1 + B.dying * B.dying * 1.6)); }
    r.g.position.z = -L * .42 * (B.off || 0); r.tilt.rotation.set(B.fall || 0, 0, B.rock || 0); r.tilt.position.set((B.rock || 0) * -.8, Math.abs(B.rock || 0) * W * .5 + (B.fall > 1.2 ? D / 2 : 0), 0); r.g.rotation.y = B.swing || 0;
    r.tell.visible = (B.tell || 0) > .01; r.fill.opacity = .16 + .5 * (B.tell || 0) ** 2; r.rim.opacity = .4 + .6 * (B.tell || 0); r.tell.rotation.y = -(B.swing || 0);
    for (let i = r.off.length - 1; i >= 0; i--) { const o = r.off[i]; o.vy -= 11 * dt; o.p.position.x += o.vx * dt; o.p.position.y += o.vy * dt; o.p.position.z += o.vz * dt; o.p.rotation.x += o.w * dt; o.t = (o.t || 0) + dt; if (o.t > 1.6) { o.p.visible = false; r.off.splice(i, 1); } }
  },
  *brain(G, e, AI) {
    const B = e.B, b = () => G.boss, yawTo = () => Math.atan2(b().pos.x - B.bx, b().pos.z - B.bz); B.bx = e.pos.x; B.bz = e.pos.z; B.off = 0; B.fall = 0; B.down = false;
    const dt = () => G.dt || 1 / 60, still = () => { const X = (G.arena?.hx || 17) - 1, Z = (G.arena?.hz || 13) - 1; B.bx = clamp(B.bx, -X, X); B.bz = clamp(B.bz, -Z, Z); B.off = toward01(B.off, (B.fall || 0) > 1.3 ? 1 : 0, dt() * 5); e.yaw = B.yaw; e.pos.x = B.bx + Math.sin(B.yaw) * L * .42 * B.off; e.pos.z = B.bz + Math.cos(B.yaw) * L * .42 * B.off; };
    B.yaw = e.yaw ?? Math.PI; let last = null;
    const slam = (dmg, wide = W) => { const hit = hitLine(e, b(), B.yaw, L, wide); G.shake?.(.75, .5); G.sfx?.('board-slam', { pos: e.pos, vol: 1 });
      for (let i = 1; i < 6; i++) G.fx?.spawn?.('dust', { x: B.bx + Math.sin(B.yaw) * i * 1.6, y: .1, z: B.bz + Math.cos(B.yaw) * i * 1.6 }, { n: 10, color: 0xcdb796 });
      G.fx?.spawn?.('shockwave', { x: B.bx + Math.sin(B.yaw) * 4, y: .05, z: B.bz + Math.cos(B.yaw) * 4 }, { r: 5, color: 0xffc27a }); G.bus.emit('boardSlam', { hit });
      if (hit) { hurtBoss(G, e, dmg, { name: 'RESOLUTION', id: 'resolution', poise: 45 }); b().push?.(B.yaw + Math.PI / 2 * (Math.random() < .5 ? 1 : -1), 4); } return hit; };
    const fall = function* (o = {}) {
      const w = o.windup ?? 1.05, track = o.track ?? 1.5; let t = 0; if (o.say) speak(G, e, o.say, { kind: 'taunt' }); G.sfx?.('creak', { pos: e.pos, vol: .8 });
      while (t < w) { t += dt(); const k = t / w; if (k < .68) B.yaw = toward(B.yaw, yawTo(), track * dt()); B.fall = -.13 * Math.sin(Math.min(1, k * 1.25) * Math.PI) ; B.rock = 0; B.tell = .15 + .75 * k; still(); yield; }
      if (o.hold) { t = 0; while (t < .22) { t += dt(); B.fall = .62 * ease(t / .22); still(); yield; } speak(G, e, 'One more item on the agenda.', { kind: 'taunt' }); t = 0; while (t < o.hold) { t += dt(); B.fall = .62 + Math.sin(t * 16) * .012; B.yaw = toward(B.yaw, yawTo(), .55 * dt()); B.tell = .8 + .2 * Math.sin(t * 20); still(); yield; } }
      const from = B.fall, T = o.hold ? .24 : .36; t = 0; while (t < T) { t += dt(); B.fall = from + (Math.PI / 2 - .02 - from) * Math.min(1, t / T) ** 2.4; B.tell = 1; still(); yield; }
      B.tell = 0; B.down = true; const hit = slam(o.dmg ?? 95); let v = .05; for (t = 0; t < .22; t += dt()) { B.fall = Math.PI / 2 - .02 - Math.sin(t / .22 * Math.PI) * v; still(); yield; } return hit;
    };
    const lie = function* (sec) { for (let t = 0; t < sec; t += dt()) { B.fall = Math.PI / 2 - .02; still(); yield; } };
    const rise = function* (sec) { for (let t = 0; t < sec; t += dt()) { const k = ease(t / sec); B.fall = (Math.PI / 2 - .02) * (1 - k); if (k > .5) B.down = false; still(); yield; } B.fall = 0; B.down = false; };
    const walk = function* (sec, min) { // corner over corner, like two movers with a wardrobe
      const step = B.left <= 4 ? .34 : .44; let side = 1, t = 0;
      while (t < sec && Math.hypot(b().pos.x - B.bx, b().pos.z - B.bz) > min) { let k = 0; const y0 = B.yaw; while (k < 1) { k = Math.min(1, k + dt() / step); t += dt(); B.yaw = toward(B.yaw, yawTo(), 1.6 * dt()); B.rock = side * .12 * Math.sin(k * Math.PI); B.swing = side * .3 * Math.sin(k * Math.PI);
          const v = (B.left <= 4 ? 3.1 : 2.5) * Math.sin(k * Math.PI) * dt() * 1.4; B.bx += Math.sin(B.yaw) * v; B.bz += Math.cos(B.yaw) * v; still(); yield; }
        side *= -1; G.sfx?.('knock', { pos: e.pos, vol: .7, rate: .8 + Math.random() * .2 }); G.shake?.(.06, .08); }
      B.rock = B.swing = 0;
    };
    yield* walk(1.2, 5);
    while (!gone(e)) {
      yield* walk(3.2, 5.6);
      const half = B.left <= 4, opts = ['fall', 'late', 'double', 'sweep'].filter(o => o !== last && (o !== 'sweep' || B.left <= 6)); const m = last = pick(G, opts);
      if (m === 'fall') { yield* fall({ windup: half ? .85 : 1.05 }); yield* lie(half ? 1.35 : 1.75); yield* rise(.75); }
      else if (m === 'late') { yield* fall({ windup: .8, hold: .55 + G.rng() * .6, dmg: 105 }); yield* lie(1.7); yield* rise(.7); }
      else if (m === 'double') { yield* fall({ windup: .9, dmg: 80, say: 'All in favour?' }); yield* lie(.25); yield* rise(.42); yield* fall({ windup: .42, track: 4.5, dmg: 80 }); if (half) { yield* lie(.2); yield* rise(.4); yield* fall({ windup: .4, track: 4.5, dmg: 80 }); } yield* lie(2.1); yield* rise(.9); }
      else { // it stays down and turns like the hand of a clock
        yield* fall({ windup: .95, dmg: 85 }); yield* lie(.45); speak(G, e, 'Any other business?', { kind: 'taunt' }); const dir = Math.sign(wrap(yawTo() - B.yaw)) || 1; let t = 0, did = false; const T = half ? 1.5 : 1.9;
        while (t < T) { t += dt(); const k = t / T, sp = dir * 3.5 * Math.sin(Math.min(1, k * 1.06) * Math.PI); B.yaw = wrap(B.yaw + sp * dt()); B.fall = Math.PI / 2 - .02; if (!did && Math.abs(sp) > .8 && hitLine(e, b(), B.yaw, L - .2, W * .8)) { did = true; hurtBoss(G, e, 85, { name: 'ANY OTHER BUSINESS', id: 'sweep', poise: 40 }); b().push?.(B.yaw + dir * Math.PI / 2, 7); G.shake?.(.6, .3); G.sfx?.('board-slam', { pos: b().pos, vol: .7, rate: 1.3 }); }
          if (Math.random() < .4) G.fx?.spawn?.('dust', { x: B.bx + Math.sin(B.yaw) * 7 * Math.random(), y: .05, z: B.bz + Math.cos(B.yaw) * 7 * Math.random() }, { n: 2, color: 0xcdb796 }); still(); yield; }
        yield* lie(1.7); yield* rise(.8); }
      for (let t = 0; t < (half ? .15 : .4); t += dt()) { still(); yield; }
    }
  },
};
