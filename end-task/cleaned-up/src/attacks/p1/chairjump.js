// OVER THE CHAIR. The party trick he is famous for: he gets up, and jumps over his own office chair from a standstill.
// 1 he lands on you.  2 the chair he jumped over comes down where you rolled to.  3 press again: he leaps back into it, and the gas spring goes off.
// HOLD in the air = he hangs there like a hung program until you let go. In the air nothing can touch him.
// Every time in one fight the chair gets bigger ("Depends on the size of the chair."), and so do the jump and the crater.
import * as THREE from 'three';

const S = 1.72;                                   // CEO_SCALE
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const outQ = k => 1 - (1 - k) * (1 - k), inQ = k => k * k, smooth = k => k * k * (3 - 2 * k);
// the scoreboard stays whole inside the picture while the camera swings on: it slides inwards along the lens's own axis
const keepIn = (cam, p, by, V) => {
  const e = cam.matrixWorld.elements, n = Math.hypot(e[0], e[2]) || 1, ax = e[0] / n, az = e[2] / n, X = s => V.set(p.x + ax * 1.45 * s, by, p.z + az * 1.45 * s).project(cam).x;
  const l = X(-1), r = X(1), k = (r - l) / 2.9; if (!(k > .02)) return;
  const d = l < -.9 ? -.9 - l : r > .9 ? .9 - r : 0; if (d) { const m = clamp(d / k, -3, 3) * .3; p.x += ax * m; p.z += az * m; }
};
const st = { emp: null, n: 0 };                   // how often in this fight

// ---- poses: he stands on his own legs for once (feet given, hips hy above the seat)
const feet = (x = .15, z = .02, y = .09, p = 0) => ({ fL: [x, y, z, p], fR: [-x, y, z, p] });
const arms = (ux, uz, fx, fz = 0) => ({ upperL: [ux, 0, uz], upperR: [ux, 0, -uz], foreL: [fx, 0, fz], foreR: [fx, 0, -fz], handL: [0, 0, 0], handR: [0, 0, 0] });
const trunk = (h, s, c, n, hd = 0) => ({ hips: [h, 0, 0], spine: [s, 0, 0], chest: [c, 0, 0], neck: [n, 0, 0], head: [hd, 0, 0] });
const POSE = {
  rise:   { hy: .27, hz: .02, ...trunk(.2, .12, .04, -.2), ...arms(.15, .2, -.6), ...feet(.16, .03) },
  crouch: { kind: 'wind', face: 'grin', hy: -.06, hz: -.16, ...trunk(.78, .3, .12, -.55, -.25), ...arms(1.3, .3, -.12), ...feet(.17, .02) },
  leap:   { kind: 'strike', hy: .30, hz: 0, ...trunk(-.08, -.16, -.12, -.12), ...arms(-2.75, .28, -.12), ...feet(.12, -.16, -.12, .95) },
  tuck:   { kind: 'wind', face: 'grin', hy: .16, hz: -.02, ...trunk(.34, .32, .16, -.42), ...arms(-1.75, .85, -.45), ...feet(.22, .36, .40, .25) },
  stomp:  { kind: 'strike', hy: .28, hz: 0, ...trunk(.12, .08, .06, .1), ...arms(-2.95, .4, -.15), ...feet(.18, .16, .02, -.1) },
  land:   { kind: 'strike', face: 'angry', hy: -.24, hz: -.12, ...trunk(.86, .36, .16, -.72, -.15), upperL: [1.25, 0, .7], foreL: [-.1, 0, 0], upperR: [-.95, 0, -.12], foreR: [-.05, 0, 0], handL: [0, 0, 0], handR: [0, 0, 0], fL: [.26, .09, .22, 0], fR: [-.24, .11, -.26, .7] },
  salute: { hy: .31, hz: 0, ...trunk(-.1, -.12, -.16, -.14), ...arms(-2.75, .42, -.06), ...feet(.1, .02) },
  wobble: { hy: .2, hz: .05, hips: [.3, 0, .16], spine: [.2, 0, -.2], chest: [.05, 0, -.12], neck: [-.1, 0, .1], head: [0, 0, 0], upperL: [-.5, 0, 1.45], foreL: [-.2, 0, 0], upperR: [.4, 0, -1.25], foreR: [-.4, 0, 0], fL: [.2, .09, .12, 0], fR: [-.2, .3, -.1, .5] },
};
const LINES = [['Depends on the size of the chair.'], ['Bigger chair.'], ['BIGGER. Chair.'], ["That's the chairman's chair.", 'No run-up. Never a run-up.', 'I do this at parties.', "Clear the agenda. I'm jumping."]];
const HIT = ['And I have a two o\'clock after this.', 'Put that in the minutes.', 'Personal best.'], MISS = ['The chair had a bug.', 'Nobody saw that.', 'That was the demo version.', 'We\'ll fix it in the next release.'];

// ---- things to look at: built once, used again
let V = null;
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function build(G) {
  if (V) return V;
  // the measuring tape that shoots out along the jump
  const tape = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#ffc928'; g.fillRect(0, 0, w, h); g.fillStyle = '#c98a00'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillStyle = '#15110a';
    for (let i = 0; i < 10; i++) { const l = i === 0 ? h : i === 5 ? h * .55 : h * .34; g.fillRect(i * w / 10, 0, i === 0 ? 5 : 3, l); }
    g.font = 'bold 30px Arial, sans-serif'; g.fillText('1 m', 14, 54);
  });
  tape.wrapS = THREE.RepeatWrapping;
  const tg = new THREE.PlaneGeometry(1, 1); tg.rotateX(-Math.PI / 2); tg.translate(.5, 0, 0);   // from 0 to +X
  const tm = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: tape, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false })); tm.renderOrder = 4;
  // shadows of what is about to come down
  const blobT = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, 'rgba(0,0,0,.85)'); r.addColorStop(.6, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const bg = new THREE.PlaneGeometry(2, 2); bg.rotateX(-Math.PI / 2);
  const bm = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const blobA = new THREE.Mesh(bg, bm), blobB = new THREE.Mesh(bg, bm); blobA.renderOrder = blobB.renderOrder = 3;
  // the scoreboard: amber lamps, like at an athletics meeting
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 224; const sg = sc.getContext('2d');
  const stx = new THREE.CanvasTexture(sc); stx.colorSpace = THREE.SRGBColorSpace; stx.anisotropy = 4;
  const board = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.09), new THREE.MeshBasicMaterial({ map: stx, toneMapped: false })); face.position.z = .07;
  const cas = new THREE.Mesh(new THREE.BoxGeometry(2.66, 1.24, .12), new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: .5, metalness: .4 }));
  const legs = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.94, .08), cas.material); legs.position.y = -1.53;
  board.add(cas, face, legs);
  // the hourglass that turns over his head while he hangs there
  const pts = []; for (let i = 0; i <= 16; i++) { const y = -1 + i / 8, r = .06 + .5 * Math.pow(Math.abs(y), 1.25); pts.push(new THREE.Vector2(r, y * .8)); }
  const glass = new THREE.Group();
  const lathe = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .1, transparent: true, opacity: .42, side: THREE.DoubleSide, emissive: 0x88aaff, emissiveIntensity: .5, depthWrite: false }));
  const capM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), capG = new THREE.CylinderGeometry(.66, .66, .12, 20);
  const c1 = new THREE.Mesh(capG, capM), c2 = new THREE.Mesh(capG, capM); c1.position.y = .84; c2.position.y = -.84;
  const sand = new THREE.Mesh(new THREE.ConeGeometry(.42, .5, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, .5), toneMapped: false })); sand.position.y = -.52;
  const sand2 = new THREE.Mesh(new THREE.ConeGeometry(.3, .4, 18), sand.material); sand2.rotation.x = Math.PI; sand2.position.y = .3;
  glass.add(lathe, c1, c2, sand, sand2); glass.scale.setScalar(.62);
  for (const o of [tm, blobA, blobB, board, glass]) { o.visible = false; o.frustumCulled = false; }
  V = { tape: tm, tapeT: tape, blobA, blobB, board, sg, stx, glass };
  void G; return V;
}
function drawBoard(v, m, best, rec) {
  const g = v.sg; g.fillStyle = '#0c0b09'; g.fillRect(0, 0, 512, 224);
  g.fillStyle = 'rgba(255,170,40,.07)'; for (let y = 4; y < 224; y += 8) for (let x = 4; x < 512; x += 8) g.fillRect(x, y, 5, 5);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffb020'; g.shadowColor = '#ff8a00'; g.shadowBlur = 16;
  g.font = 'bold 122px "Courier New", monospace'; g.fillText(m.toFixed(1) + ' m', 256, 84);
  g.font = 'bold 36px "Courier New", monospace'; g.fillStyle = rec ? '#fff2c0' : '#c9801a'; g.fillText(rec ? 'COMPANY RECORD' : 'RECORD ' + best.toFixed(1) + ' m', 256, 182);
  g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.33)'; for (let y = 0; y < 224; y += 8) g.fillRect(0, y, 512, 3); for (let x = 0; x < 512; x += 8) g.fillRect(x, 0, 3, 224);
  v.stx.needsUpdate = true;
}

export default {
  id: 'chairjump', name: 'OVER THE CHAIR', phase: 1, btn: 'heavy', dir: 'f', cd: 7, move: 0, hold: false,
  desc: 'He leaps over his own chair, then the chair comes down too. Again: back into the seat, and the spring goes off.',
  tip: 'Hold to hang in the air. Safe up there, wide open after.',
  *run(G, b, A) {
    if (st.emp !== G.emp) { st.emp = G.emp; st.n = 0; }
    const lvl = Math.min(3, st.n++), size = 1 + .2 * lvl;
    const body = !G.headless && b.body && b.body.man && b.body.chair && b.body.j && b.body.j.root ? b.body : null;
    const vis = body ? build(G) : null, hx = G.arena.hx - 1, hz = G.arena.hz - 1;
    const R1 = 2.9 + .22 * lvl, R2 = 2.2 + .22 * lvl, H = 3.3 + .45 * lvl;
    const p0 = { x: b.pos.x, z: b.pos.z }, c = { x: p0.x, y: 0, z: p0.z, yaw: b.seatYaw ?? b.yaw, rx: 0, rz: 0, s: 1 };   // c = the chair, in the world
    let out = false, tapeEnd = null, tapeFrom = 0, dealt = 0;
    const run = G.combat && G.combat.run;

    const put = () => { if (!out) return; const o = body.chair; o.position.set(c.x, c.y, c.z); o.rotation.set(c.rx, c.yaw, c.rz, 'YXZ'); o.scale.setScalar(S * c.s); };
    const detach = () => { if (!body || out) return; G.scene.add(body.chair); out = true; put(); };
    const home = () => { if (!body || !out) return; body.j.root.add(body.chair); body.chair.position.set(0, 0, 0); body.chair.rotation.set(0, 0, 0); body.chair.scale.setScalar(1); out = false; };
    let hold = null; const still = () => { b.vel.x = b.vel.z = 0; b.freeRoll = .1; if (hold) hold(); };
    const blob = (o, x, z, y, r) => { if (!vis) return; o.visible = y > .05; o.position.set(x, .03, z); o.scale.setScalar(r * (1 + y * .1)); };
    const drawTape = (x, z) => {
      if (!vis) return; const dx = x - p0.x, dz = z - p0.z, d = Math.max(.05, Math.hypot(dx, dz)), a = tapeFrom * d, l = Math.max(.02, d - a), m = vis.tape;
      m.visible = true; m.position.set(p0.x + dx / d * a, .045, p0.z + dz / d * a); m.rotation.y = Math.atan2(-dz, dx); m.scale.set(l, 1, .36); vis.tapeT.repeat.set(l, 1); vis.tapeT.offset.x = a % 1; tapeEnd = { x, z };
    };
    const over = function* (sec, f) { let t = 0; while (t < sec) { const dt = (yield) || 1 / 60; t += dt; f(clamp(t / sec, 0, 1), dt); } };
    // where he comes down: never further than he can jump, never on his own chair
    const reach = 11 + lvl, limit = (t, o) => { let dx = t.x - p0.x, dz = t.z - p0.z, d = Math.hypot(dx, dz); if (d < .01) { dx = Math.sin(b.yaw); dz = Math.cos(b.yaw); d = 1; } const k = clamp(d, 3, reach) / d; o.x = clamp(p0.x + dx * k, -hx, hx); o.z = clamp(p0.z + dz * k, -hz, hz); return o; };
    const steer = (L, to, v, dt) => { const dx = to.x - L.x, dz = to.z - L.z, d = Math.hypot(dx, dz), m = v * dt; if (d <= m) { L.x = to.x; L.z = to.z; } else { L.x += dx / d * m; L.z += dz / d * m; } };
    const tmp = { x: 0, z: 0 };

    try {
      if (vis) { G.scene.add(vis.tape, vis.blobA, vis.blobB, vis.board, vis.glass); vis.tape.material.opacity = 1; }
      // ---- 1. he gets up. The chair is pushed out in front of him, and grows
      A.winding = true; b.trackRate = 3.4; still();
      if (lvl < 3 || A.rand() < .5) A.say(LINES[lvl][Math.floor(A.rand() * LINES[lvl].length) % LINES[lvl].length]);
      A.pose({ ...POSE.rise }, .26); A.sfx('chair-hiss', { vol: .8 });
      detach();
      yield* over(.42, k => {
        still(); const e = smooth(k), d = 1.9 * e; c.x = p0.x + Math.sin(b.yaw) * d; c.z = p0.z + Math.cos(b.yaw) * d; c.yaw = lerp(c.yaw, b.yaw + Math.PI * .92, k * .3); c.s = lerp(1, size, outQ(k));
        c.y = Math.abs(Math.sin(k * 9)) * .05 * lvl; put();
      });
      A.pose({ ...POSE.crouch }, .3);                               // arms back, knees bent: everybody knows this picture
      if (body && body.expression) body.expression('angry', 1);
      yield* over(.38, k => { still(); c.x = p0.x + Math.sin(b.yaw) * 1.9; c.z = p0.z + Math.cos(b.yaw) * 1.9; c.rz = Math.sin(k * 22) * .03 * k; put(); });

      // ---- 2. off he goes, and his heel takes the chair along
      const L = limit(A.predict(.3), { x: 0, z: 0 }), RISE = .4, HANG = .1, FALL = .32, c0 = { x: c.x, z: c.z }, cy0 = c.yaw;
      const th = A.strike({ shape: 'circle', at: L, r: R1, delay: RISE + HANG + FALL, dmg: 34, kb: 9, fx: 'slam', sfx: 'slam-huge', breaks: true, onHit: () => { dealt += 34; } });
      A.winding = false; A.pose({ ...POSE.leap }, .1, 'strike'); A.sfx('spring'); A.sfx('whoosh-heavy', { vol: .9 }); A.shake(.28, .2);
      A.fx('dust', { x: p0.x, y: .1, z: p0.z }, { r: 1.8, n: 14 });
      let hk = 0, tuck = false;
      const at = (h, y) => {                                        // h: how far along, y: how high
        still(); b.pos.x = lerp(p0.x, L.x, h); b.pos.z = lerp(p0.z, L.z, h); b.pos.y = y; b.invuln = Math.max(b.invuln || 0, y > .7 ? .06 : 0);
        th.x = L.x; th.z = L.z; drawTape(b.pos.x, b.pos.z); blob(vis && vis.blobA, b.pos.x, b.pos.z, y, 1.5);
      };
      yield* over(RISE, (k, dt) => {
        steer(L, limit(A.predict(.32), tmp), 8.5, dt); at(.62 * k, H * outQ(k));
        if (k > .42 && !tuck) { tuck = true; A.pose({ ...POSE.tuck }, .2); }
        // the chair leaves the ground behind him, end over end
        const q = clamp((k - .3) / .7, 0, 1); c.x = lerp(c0.x, b.pos.x, q * .5); c.z = lerp(c0.z, b.pos.z, q * .5); c.y = 5.2 * outQ(q); c.rx = -q * 3.4; c.rz = q * .7; put(); blob(vis && vis.blobB, c.x, c.z, c.y, 1.1);
      });
      // ---- 3. the hang. As long as the button is down
      const c1 = { x: c.x, z: c.z }, rx1 = c.rx; let told = false, hang = 0;
      const float = dt => {
        hang += dt; hk = Math.min(1, hang / 1.15); steer(L, limit(A.predict(.18), tmp), 4.6, dt); at(lerp(.62, .82, hk), H + Math.sin(hang * 5) * .09);
        const q = Math.min(1, hang * 1.6); c.x = lerp(c1.x, L.x, q * .7); c.z = lerp(c1.z, L.z, q * .7); c.y = 5.2 + .7 * smooth(q); c.rx = rx1 - hang * 2.2; c.yaw = cy0 + hang * 1.4; put(); blob(vis && vis.blobB, c.x, c.z, c.y, 1.1);
        if (vis && hang > .16) { const g = vis.glass, f = (hang * 1.7) % 1; g.visible = true; g.position.set(b.pos.x, b.pos.y + 4.1, b.pos.z); g.rotation.z = Math.PI * (Math.floor(hang * 1.7) + smooth(clamp((f - .62) / .38, 0, 1))); g.scale.setScalar(.62 * Math.min(1, (hang - .16) * 9)); }
      };
      yield* over(HANG, (k, dt) => float(dt));
      yield* A._holdPeak(1.15, () => { const dt = G.dt || 1 / 60; th.hitAt += dt; th.endAt += dt; if (!told) { told = true; A.sfx('hang-tick', { vol: .7 }); } float(dt); });
      if (vis) vis.glass.visible = false;
      // ---- 4. and down
      A.pose({ ...POSE.stomp }, .16, 'strike'); A.sfx('whoosh-heavy', { rate: 1.3 });
      const h1 = lerp(.62, .82, hk), y1 = b.pos.y, cc = { x: c.x, y: c.y, z: c.z }, held = A._held || 0;
      th.hitAt = Math.max(th.hitAt, G.t + FALL); th.endAt = th.hitAt; th.dmg = Math.round(34 + 6 * clamp(held, 0, 1));
      yield* over(FALL, (k, dt) => { at(lerp(h1, 1, smooth(k)), y1 * (1 - Math.pow(k, 2.6))); c.y = cc.y + .5 * k; c.rx -= dt * 5; put(); });
      b.pos.x = L.x; b.pos.z = L.z; b.pos.y = 0; b.invuln = 0; still(); drawTape(L.x, L.z); if (vis) vis.blobA.visible = false;
      A.pose({ ...POSE.land }, .07, 'strike'); A.shake(.75, .4); A.sfx('jump-land');
      if (G.gfx && G.gfx.kick && !G.headless) G.gfx.kick('radial', .35);
      const dist = Math.hypot(L.x - p0.x, L.z - p0.z), sv = G.save || {}, best = sv.chairBest || 0, rec = dist > best + .05;
      if (rec && !G.practice && !G.headless) sv.chairBest = Math.round(dist * 10) / 10;
      if (vis) { drawBoard(vis, dist, Math.max(best, dist), rec); }

      // ---- 5. what goes up: the chair, where the roll ends
      const C = { x: 0, z: 0 }, lead = A.predict(.34), near = (t, o) => { const dx = t.x - L.x, dz = t.z - L.z, d = Math.hypot(dx, dz) || .01, k = Math.min(1, 7.5 / d); o.x = clamp(L.x + dx * k, -hx, hx); o.z = clamp(L.z + dz * k, -hz, hz); return o; };
      near(lead, C); const DROP = .5;
      const t2 = A.strike({ shape: 'circle', at: C, r: R2, delay: DROP, dmg: 20, kb: 8, fx: 'slam', sfx: 'chair-crash', breaks: true, color: 0xffb030, onHit: () => { dealt += 20; } });
      const c2 = { x: c.x, y: c.y, z: c.z, rx: c.rx, rz: c.rz, yaw: c.yaw }, turns = Math.round((c2.rx - 5) / (Math.PI * 2)) * Math.PI * 2;
      // the number is the punchline: it stands beside him at head height, above the captions, on the side where nobody is
      const vy = G.camera ? Math.atan2(b.pos.x - G.camera.position.x, b.pos.z - G.camera.position.z) : b.yaw, rx = -Math.cos(vy), rz = Math.sin(vy), em = G.emp?.pos, BY = 2.5;
      let sd = em && (em.x - b.pos.x) * rx + (em.z - b.pos.z) * rz > .4 ? -1 : 1; if (Math.abs(b.pos.x + rx * 3.3 * sd) > hx + 1 || Math.abs(b.pos.z + rz * 3.3 * sd) > hz + 1) sd = -sd;
      const V3 = new THREE.Vector3(), B = { x: b.pos.x + rx * 3.3 * sd + Math.sin(vy) * .6, z: b.pos.z + rz * 3.3 * sd + Math.cos(vy) * .6 };
      if (vis && G.camera) hold = () => { keepIn(G.camera, B, BY, V3); vis.board.position.x = B.x; vis.board.position.z = B.z; vis.board.rotation.y = Math.atan2(G.camera.position.x - B.x, G.camera.position.z - B.z); };
      yield* over(DROP, (k, dt) => {
        still(); if (k < .5) steer(C, near(A.predict(.3), tmp), 8, dt); t2.x = C.x; t2.z = C.z;
        const e = Math.pow(k, 2.5); c.x = lerp(c2.x, C.x, smooth(Math.min(1, k * 1.25))); c.z = lerp(c2.z, C.z, smooth(Math.min(1, k * 1.25))); c.y = (c2.y + Math.sin(Math.min(1, k * 2) * Math.PI) * .5) * (1 - e); c.rx = lerp(c2.rx, turns, k); c.rz = c2.rz * (1 - k); c.yaw = lerp(c2.yaw, c2.yaw + 3, k); put(); blob(vis && vis.blobB, C.x, C.z, c.y, 1.4);
        if (k > .3 && k - dt / DROP <= .3) A.pose({ ...(dealt > 0 ? POSE.salute : POSE.rise) }, .24);
        if (vis) { const p = smooth(clamp(k * 2.4, 0, 1)); vis.board.visible = true; vis.board.position.set(B.x, BY * p - (1 - p) * 1.6, B.z); }
      });
      c.x = C.x; c.y = 0; c.z = C.z; c.rx = c.rz = 0; put(); if (vis) vis.blobB.visible = false;
      A.shake(.5, .3); A.sfx('clang', { pos: C, vol: .6 });
      const landed = dealt > 0;
      G.bus.emit('chairjump', { dist, record: rec, level: lvl, hit: landed, held });

      // ---- 6. press again while he stands there: back over it, into the seat. Otherwise the chair comes home by itself
      let again = false, sank = 0;
      A.winding = true;
      yield* over(.42, (k, dt) => {
        still(); sank += dt; c.y = Math.abs(Math.sin(k * Math.PI * 2)) * .34 * (1 - k); c.rx = Math.sin(k * 14) * .16 * (1 - k); c.yaw += dt * 5 * (1 - k); put();
        const q = b.queue; if (q && !again) { if (q.btn === 'heavy' && (q.dir === 'f' || q.dir === 'n')) { again = true; b.queue = null; } else if (!q.move) A.winding = false; }
        if (k > .2 && k - dt / .42 <= .2 && !landed && !again) A.pose({ ...POSE.wobble }, .2);
      });
      if (again) {
        const from = { x: b.pos.x, z: b.pos.z }, y0 = b.yaw, y2 = Math.atan2(C.x - from.x, C.z - from.z);
        b.trackRate = 0; A.pose({ ...POSE.crouch }, .16); A.sfx('chair-hiss', { rate: 1.3 });
        const T3 = A.strike({ shape: 'circle', at: C, r: 2.7, delay: .76, dmg: Math.max(4, Math.min(16, 60 - dealt)), kb: 9, fx: 'slam', sfx: 'chair-boom', breaks: true, onHit: () => { dealt += 16; } });
        void T3;
        yield* over(.34, k => { still(); b.yaw = b.seatYaw = y0 + wrap(y2 - y0) * smooth(k); if (vis) { vis.board.position.y = BY - smooth(k) * (BY + 1.74); if (k >= 1) vis.board.visible = false; } });   // the board goes down first: he leaps right past it
        A.pose({ ...POSE.leap }, .08, 'strike'); A.sfx('whoosh-heavy', { rate: 1.15 }); A.fx('dust', { x: from.x, y: .1, z: from.z }, { r: 1.5, n: 10 });
        let t3 = false;
        yield* over(.42, k => {
          still(); b.pos.x = lerp(from.x, C.x, k); b.pos.z = lerp(from.z, C.z, k); b.pos.y = 3.1 * 4 * k * (1 - k) * (k < .5 ? 1 : 1); b.invuln = b.pos.y > .7 ? .06 : 0; b.yaw = b.seatYaw = y2 + wrap(A.angleTo() - y2) * smooth(k); blob(vis && vis.blobA, b.pos.x, b.pos.z, b.pos.y, 1.5);
          if (k > .4 && !t3) { t3 = true; A.pose({ ...POSE.tuck, ...arms(-.3, 1.1, -.2) }, .16); }
        });
        b.pos.x = C.x; b.pos.z = C.z; b.pos.y = 0; b.yaw = b.seatYaw = A.angleTo(); b.invuln = 0; if (vis) vis.blobA.visible = false;
        home(); A.pose('idle', .12); A.shake(.7, .4);
        if (body && body.anim && body.anim.springs && body.anim.springs.sink) body.anim.springs.sink.kick(-16);
        A.wave({ at: C, r0: 2.4, speed: 9.5, width: 1.05, maxR: 9, dmg: Math.max(4, Math.min(14, 60 - dealt)), kb: 6 });
        G.bus.emit('chairjumpBack', { level: lvl });
        A.winding = false; b.trackRate = .5; b.dizzy = Math.min(1, (b.dizzy || 0) + .35);
        yield* over(.35, k => { still(); if (vis) { tapeFrom = k; drawTape(tapeEnd.x, tapeEnd.z); } });
        A.recover(); yield 1.05; return;
      }
      // the chair rolls home and he drops into it: this is where he's wide open
      A.winding = false; A.recover(); if (A.rand() < .6) A.say((landed ? HIT : MISS)[Math.floor(A.rand() * (landed ? HIT : MISS).length)]);
      A.sfx('chair-roll', { pos: C });
      const c3 = { x: c.x, z: c.z, yaw: c.yaw }, roll = landed ? .42 : .62;
      let sat = false;
      yield* over(roll, k => {
        still(); const e = smooth(k); c.x = lerp(c3.x, b.pos.x, e); c.z = lerp(c3.z, b.pos.z, e); c.yaw = c3.yaw + wrap((b.seatYaw ?? b.yaw) - c3.yaw) * e; c.s = lerp(size, 1, e); c.y = 0; put();
        if (k > .6 && !sat) { sat = true; A.pose('idle', .3); }
        if (vis) { tapeFrom = outQ(k); drawTape(tapeEnd.x, tapeEnd.z); vis.board.position.y = BY - Math.max(0, k - .4) / .6 * (BY + 1.74); }
      });
      home(); if (vis) { vis.tape.visible = vis.board.visible = false; }
      if (body && body.anim && body.anim.springs && body.anim.springs.sink) body.anim.springs.sink.kick(-7);
      yield landed ? .3 : .45;
    } finally {
      if (out && Math.hypot(c.x - b.pos.x, c.z - b.pos.z) > 1) { A.fx('dust', { x: c.x, y: .3, z: c.z }, { r: 1, n: 8 }); A.fx('dust', { x: b.pos.x, y: .3, z: b.pos.z }, { r: 1.2, n: 8 }); }
      home(); b.pos.y = 0; b.trackRate = null; A.winding = false; void run;
      if (vis) { for (const o of [vis.tape, vis.blobA, vis.blobB, vis.board, vis.glass]) { o.visible = false; G.scene.remove(o); } }
    }
  },
};
