// SOLITAIRE CASCADE: the most famous win animation of the 90s, as a weapon. Four stacks fall out of the ceiling, cards
// leap off them and bounce across the room, leaving their trails. Hold = he keeps dealing while the KING hangs in the air;
// let go and it drops (0.40 s), then falls flat on whoever rolled away.
import * as THREE from 'three';
import { path, pool, suitColor, CW, CH } from './_solitaire_cards.js';

const wrap = a => { a = (a + Math.PI) % (Math.PI*2); if (a < 0) a += Math.PI*2; return a - Math.PI; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const LINES = ["This is what you were all doing anyway.", "On company time, too.", "Let me deal you in.", "You people always had time for this."];
const KLINES = ["You won. You're still laid off.", "No more moves.", "King takes everything. That's the job.", "Would you like to play again?"];

export default {
  id: 'solitaire', name: 'SOLITARY', phase: 1, btn: 'range', dir: 's', cd: 7, dmg: 60,
  desc: 'Four stacks of cards, and all of them win. Cards bounce across the whole room; HOLD keeps dealing, let go and the King comes down.',
  tip: 'Fills the room and eats their stamina: great when they are far away or have just drunk. While you hold, you are a sitting duck.',
  *run(G, b, A){
    const vis = !G.headless, R = () => A.rand(0, 1), hx = G.arena?.hx ?? 18, hz = G.arena?.hz ?? 13;
    const T = A.target?.pos || A.forward(8), P0 = vis ? pool(G) : null;
    // --- windup: he reaches up, four stacks come down round the target ---
    A.pose(b.rig?.has?.('deal') ? 'deal' : 'summonR', .35);
    if (R() < .45) A.say(LINES[Math.floor(R()*LINES.length)]);
    A.sfx('cards-shuffle', { vol: .9 });
    A.track(1.4);
    const base = Math.atan2(b.pos.x - T.x, b.pos.z - T.z), stacks = [];
    [2.2, -2.2, 0.95, -0.95].forEach((off, i) => {                              // two behind them, two between you and them
      const a = base + off, d = 7 + R()*1.4;
      const x = clamp(T.x + Math.sin(a)*d, -hx + 1.2, hx - 1.2), z = clamp(T.z + Math.cos(a)*d, -hz + 1.2, hz - 1.2);
      stacks.push({ x, z, y: 4.9, suit: i, next: 12, slots: [], far: Math.hypot(x - b.pos.x, z - b.pos.z) });
    });
    const cam = vis ? G.camera.position : null;
    const extras = [], later = [];
    const rear = stacks.slice().sort((p, q) => q.far - p.far)[0], order = stacks.filter(s => s !== rear);
    if (vis) {
      const tex = outlineTexture(), felt = feltMesh();
      extras.push(P0.extra(felt, .42, .6));
      for (const s of stacks) {
        s.ry = Math.atan2(cam.x - s.x, cam.z - s.z);
        const nx = Math.sin(s.ry), nz = Math.cos(s.ry);
        const o = new THREE.Mesh(OUT_GEO, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: suitColor(s.suit), side: THREE.DoubleSide }));
        o.position.set(s.x - nx*.2, s.y, s.z - nz*.2); o.rotation.y = s.ry; extras.push(P0.extra(o, .8, .3));
        for (let r = 0; r < 13; r++) { const k = (12 - r)*.045; s.slots[r] = P0.stackCard(r, s.suit, s.x - nx*k, 13, s.z - nz*k, s.ry); }
      }
      // stacks fall into place one after another with a thunk
      A.fork(function* () {
        let t = 0; const land = [0, .1, .2, .3];
        while (t < .7) {
          t += (yield) || 0;
          stacks.forEach((s, i) => {
            const k = clamp((t - land[i])/.22, 0, 1), y = 13 + (4.9 - 13)*k*k;
            for (const c of s.slots) if (c && c.state === 1) c.y = y;
            if (k === 1 && !s.thunk) { s.thunk = true; A.sfx('card-hit', { pos: s, vol: .8, rate: .6 }); G.shake?.(.12, .15); }
          });
        }
      });
    }
    // hold = the stacks tremble and glow, more cards, a bigger King
    const held = yield* A.windup(.6, { max: 1.2, onHold: k => { if (!vis) return; for (const h of extras) h.keep = G.t + .6; for (const s of stacks) for (const c of s.slots) if (c && c.state === 1) { c.glow = 1 + k; c.keep = G.t + .6; c.shake = true; } } });
    if (vis) for (const s of stacks) for (const c of s.slots) if (c) c.shake = false;
    const more = clamp(held/1.2, 0, 1), N = 11 + Math.round(more*11), scale = 2.1 + .5*more;
    // --- release: he deals three cards straight at them, .35 s ---
    A.pose('throwR', .1); A.sfx('cards-fly', { vol: 1, rate: 1.25 });
    const at = A.predict(.12), aimYaw = Math.atan2(at.x - b.pos.x, at.z - b.pos.z), ad = Math.max(2, Math.hypot(at.x - b.pos.x, at.z - b.pos.z));
    for (const off of [0, .3, -.3]) {
      const yw = aimYaw + off, dx = Math.sin(yw), dz = Math.cos(yw), px = b.pos.x + Math.sin(b.yaw)*.9, pz = b.pos.z + Math.cos(b.yaw)*.9, D = Math.max(1.5, ad - .9), v = D/.35;
      const P = path(px, 2.3, pz, dx, dz, v, { vy0: -.5, bounces: 4, e: .8 }), t0 = P.contacts[0].t;
      A.strike({ shape: 'circle', at: { x: px + dx*v*t0, z: pz + dz*v*t0 }, r: 1.2, delay: t0, dmg: 10, kb: 4, group: 'fan', gap: .3, color: suitColor(off ? 1 : 0), fx: false, sfx: off ? null : 'card-hit', why: held > .25 ? 'ROLLED EARLY' : 'TOO SLOW' });
      P.contacts.slice(1).forEach((c, i) => { if (Math.abs(c.x) < hx && Math.abs(c.z) < hz) later.push({ start: G.t + c.start, land: G.t + c.t, x: c.x, z: c.z, color: suitColor(off ? 1 : 0) }); });
      if (vis) { const c = P0.stackCard(off ? (off > 0 ? 11 : 10) : 12, off ? 1 : 0, px, 2.3, pz, yw + Math.PI + .45); if (c) P0.launch(c, P, dx, dz, v, { face: yw + Math.PI + .45 }); }
    }
    // --- the cascade and the King go on by themselves: he is already free while the room still wins ---
    A.fork(cascade);
    G.cam?.frame?.({ dist: 2.4, height: 2.4, fov: 4 }, 2.2 + more*.8, { in: .4, out: .7 });          // the whole table in the picture
    A.recover(); A.pose('dust', .35);
    yield 1.25;

    function* cascade(){
      const ev = later; let dealt = 0, king = null, next = 0, kingT = -1;
      const step = () => { for (let i = ev.length - 1; i >= 0; i--) if (ev[i].start <= G.t + 1e-4) { const c = ev[i]; ev.splice(i, 1);
        A.strike({ shape: 'circle', at: { x: c.x, z: c.z }, r: 1.2, delay: Math.max(.05, c.land - G.t), dmg: 6, kb: 3, group: 'card', gap: .5, color: c.color, fx: false, sfx: (c.k || 0) < 2 ? 'card-hit' : null, why: 'OUT OF STAMINA', alpha: .9 }); } };
      const alive = () => { if (!vis) return; for (const h of extras) h.keep = G.t; for (const s of stacks) for (const c of s.slots) if (c && c.state === 1) { c.keep = G.t; c.y = 4.9 + Math.sin(G.t*2.1 + s.suit*1.7)*.12; } };
      while (dealt < N || kingT < 0) {
        const dt = (yield) || 1/60; next -= dt; step(); alive();
        if (dealt === 3 && !king && vis) { king = rear.slots.pop() || null; rear.next--; if (king) { king.glow = 1.6; king.keep = G.t; } }
        if (next <= 0 && dealt < N) {
          next += .12; const s = dealt % 4 === 3 ? rear : order[dealt % 3], st = s.next > 1 ? s : order.find(q => q.next > 1) || rear;
          deal(st, dealt % 4 === 0); dealt++; if (dealt >= N) kingT = G.t + .32;
        }
        if (king) { king.keep = G.t; hoverKing(P0, king, rear, A, cam, clamp(dealt/N, 0, 1), scale); }
      }
      while (G.t < kingT) { yield; step(); alive(); if (king) { king.keep = G.t; hoverKing(P0, king, rear, A, cam, 1, scale); } }
      // the King drops on whoever ran in to punish: circle and the line it will fall along, both shown now
      const e = A.target; if (!e) { endVis(); return; }
      const lock = A.predict(.2), lx = clamp(lock.x, -hx + 1, hx - 1), lz = clamp(lock.z, -hz + 1, hz - 1), greedy = Math.hypot(lx - b.pos.x, lz - b.pos.z) < 4.5;
      const yaw = Math.hypot(lx - b.pos.x, lz - b.pos.z) > .3 ? Math.atan2(lx - b.pos.x, lz - b.pos.z) : b.yaw, kr = CW*scale*.6;
      A.sfx('err-ding', { pos: { x: lx, z: lz }, vol: .9 }); A.sfx('whoosh-heavy', { pos: { x: lx, z: lz }, vol: .9, rate: .8 }); G.flash?.(0xffffff, .1);
      if (R() < .55) A.say(KLINES[Math.floor(R()*KLINES.length)]);
      A.strike({ shape: 'line', at: { x: lx + Math.sin(yaw)*.4, z: lz + Math.cos(yaw)*.4 }, yaw, len: CH*scale - .1, w: CW*scale*.92, delay: .84, dmg: 14, kb: 7, fx: 'slam', sfx: 'stamp-slam', breaks: true, color: 0xff5a1f, why: 'ROLLED AWAY', alpha: .7 });
      A.strike({ shape: 'circle', at: { x: lx, z: lz }, r: kr, delay: .4, dmg: 20, kb: 6, fx: 'slam', sfx: 'slam-huge', breaks: true, color: 0xffffff, why: greedy ? 'GREEDY' : 'PANIC ROLL' });
      const T0 = G.t, kx = king?.x, ky = king?.y, kz = king?.z, ks = king?.scale, hc = CH*scale/2;
      while (G.t < T0 + .4) { yield; step(); alive(); if (king) { const k = clamp((G.t - T0)/.4, 0, 1), m = Math.min(1, k*1.7), q = k*k*k; king.keep = G.t; king.x = kx + (lx - kx)*m; king.z = kz + (lz - kz)*m; king.y = ky + (hc - ky)*q; king.scale = ks + (scale - ks)*k; } }
      G.shake?.(.55, .35); G.sfx?.('paper-crash', { pos: { x: lx, z: lz }, vol: .6, rate: .7 });
      if (king) { king.scale = scale; P0.topple(king, yaw, .06, .36); }
      while (G.t < T0 + .84) { yield; step(); alive(); }
      G.shake?.(.4, .3);
      while (ev.length) { yield; step(); alive(); }
      endVis();
    }
    function endVis(){
      if (!vis) return; P0.scatter(stacks.flatMap(s => s.slots.filter(c => c && c.state === 1)), R);
    }
    function deal(s, aim){
      const top = s.slots.pop() || null, r = s.next--; if (r < 0) return;
      const e = A.target, Tn = e ? e.pos : T, away = e ? Math.atan2(Tn.x - b.pos.x, Tn.z - b.pos.z) : b.yaw;
      const vy0 = aim ? -2.2 : .5 + R()*1.5, probe = path(s.x, s.y, s.z, 0, 0, 0, { vy0 });
      let tx, tz, k;
      if (aim) {                                                               // 60 % where they are, 25 % where they'll be, 15 % where a roll away ends
        const q = R(), pr = A.predict(.5); k = 0;
        if (q < .6) { tx = Tn.x; tz = Tn.z; } else if (q < .85) { tx = pr.x; tz = pr.z; } else { tx = Tn.x + Math.sin(away)*4.5; tz = Tn.z + Math.cos(away)*4.5; }
        tx += (R() - .5)*.8; tz += (R() - .5)*.8;
      } else { k = 1; let n = 0; do { tx = (R()*2 - 1)*(hx - 4); tz = (R()*2 - 1)*(hz - 3); } while (n++ < 6 && Math.hypot(tx - Tn.x, tz - Tn.z) < 2.6); }
      const dx0 = tx - s.x, dz0 = tz - s.z, d = Math.hypot(dx0, dz0) || 1, v = clamp(d/probe.contacts[k].t, 2.2, 17), dx = dx0/d, dz = dz0/d;
      const P = path(s.x, s.y, s.z, dx, dz, v, { vy0 }), t0 = G.t;
      P.contacts.forEach((c, i) => { if (Math.abs(c.x) < hx + .5 && Math.abs(c.z) < hz + .5) later.push({ start: t0 + c.start, land: t0 + c.t, x: c.x, z: c.z, color: suitColor(s.suit), k: i }); });
      if (vis && top) {
        const cx = cam.x - s.x, cz = cam.z - s.z, cl = Math.hypot(cx, cz) || 1; let px = dz, pz = -dx; if (px*cx + pz*cz < 0) { px = -px; pz = -pz; }
        P0.launch(top, P, dx, dz, v, { face: Math.atan2(px + cx/cl*.7, pz + cz/cl*.7) });
      }
    }
  }
};

function hoverKing(P, king, rear, A, cam, k, full){
  const e = A.target; if (!e) return;
  const tx = e.pos.x, tz = e.pos.z, sc = 1 + (full*.8 - 1)*k;
  const wx = rear.x + (tx - rear.x)*.55*k, wz = rear.z + (tz - rear.z)*.55*k;
  king.x += (wx - king.x)*.08; king.z += (wz - king.z)*.08; king.y += (7.2 - king.y)*.08; king.scale = sc;
  king.ry = Math.atan2(cam.x - king.x, cam.z - king.z) + Math.sin(performance.now()*.03)*.03*k;
}

let OUT_GEO = null, OUT_TEX = null, FELT = null;
OUT_GEO = typeof document === 'undefined' ? null : new THREE.PlaneGeometry(CW + .35, CH + .35);
function outlineTexture(){
  if (OUT_TEX) return OUT_TEX;
  const c = document.createElement('canvas'); c.width = 128; c.height = 180; const g = c.getContext('2d');
  g.strokeStyle = '#fff'; g.lineWidth = 7; g.shadowColor = '#fff'; g.shadowBlur = 14;
  g.beginPath(); g.roundRect(14, 14, 100, 152, 14); g.stroke(); g.stroke();
  OUT_TEX = new THREE.CanvasTexture(c); return OUT_TEX;
}
function feltMesh(){
  if (!FELT) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#0c6b3a'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = v > .5 ? `rgba(40,160,95,${Math.random()*.35})` : `rgba(0,40,20,${Math.random()*.35})`; g.fillRect(Math.random()*256, Math.random()*256, 1 + Math.random()*2, 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 10); t.colorSpace = THREE.SRGBColorSpace;
    FELT = { tex: t, geo: new THREE.PlaneGeometry(37, 27).rotateX(-Math.PI/2) };
  }
  const m = new THREE.Mesh(FELT.geo, new THREE.MeshStandardMaterial({ map: FELT.tex, transparent: true, opacity: 0, depthWrite: false, roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.position.y = .012; m.renderOrder = 1; m.name = 'felt'; m.receiveShadow = true; return m;
}
