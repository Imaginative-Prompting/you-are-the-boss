// FATAL EXCEPTION  (phase 2, room + forward)                                                     owner: s41
// The whole floor turns into one crashed blue page. He slams it, and from then on it jumps out of the ground on every
// beat, in a wave that runs outwards from wherever he is, while you are already fighting on. Only the little "Safe mode"
// windows stay down, and on every beat they hop somewhere else.
// YOUR HANDS:  hold = the first wave hangs (they already rolled). After that: they MUST be in a window on the beat, so you know where. Hit that.
// THE TRAP:    when it's over, the last safe window isn't safe either.
// HOW IT'S BEATEN: be in a window on the beat, or roll through the front of the wave; leave the last window at once.
import * as THREE from 'three';

const SPEED = 22, BAND = 2.6;                          // m/s: how fast a wave runs out from him, and how thick it is
const BEATS = [                                        // lead = seconds from the hop to the next wave. Uneven on purpose
  { lead: .12, n:3, h:1.75, far:2.8, dmg:20 },         // (this one stands there during the whole windup)
  { lead:1.15, n:3, h:1.65, far:3.4, dmg:6 },
  { lead: .78, n:2, h:1.60, far:3.4, dmg:6 },
  { lead:1.20, n:2, h:1.50, far:3.9, dmg:6 },
  { lead:1.50, n:1, h:1.45, far:4.7, dmg:6 },
];
const LAST = 12, CAP = 40;                             // the slam is the blow; what runs on afterwards pushes and hurries, it doesn't kill
const SAY = ['This employee has performed an illegal operation.', 'It\'s not a crash. It\'s a feature.', 'Somebody has stopped responding. Let\'s see who.', 'Please stay inside Safe mode. Briefly.'];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;

export default {
  id:'fatal', name:'FATAL EXCEPTION', phase:2, btn:'room', dir:'f', cd:16,
  desc:'The floor crashes, wave after wave, while you fight on. Only the “Safe mode” windows stay down, and they hop.',
  tip:'On every beat they have to be in a window. So you know where to swing. And the last window isn\'t safe.',
  prewarm(G) { return G.headless ? null : view(G).root; },

  *run(G, b, A) {
    const V = G.headless ? null : view(G), isles = layout(G, b, G.emp, BEATS[0], null);
    // ---- windup: he rears up, the page runs out from under him over the whole room, the first windows open
    A.pose('rear', .6); A.sfx('clip-rise'); A.sfx('fatal-boot', { vol:.9 }); A.say(G.pick(SAY)); A.track(1.6);
    V?.begin(b.pos, G.emp?.pos); V?.isles(isles, null, .3);
    let up = false; try { yield* A.windup(.95, { max:1.2, onHold:k => V?.hang(k) }); up = true; } finally { if (!up) V?.crash(); }   // feinted, knocked out of it, left: the page goes too
    // ---- he hammers the floor: from here on it runs by itself
    A.track(0); A.pose('slam', .12); live?.stop?.(); live = A.fork(() => waves(G, b, A, V, isles));
    yield .13; A.shake(.55, .35); G.input?.rumble?.(.9, .5, 180);
    yield .42; A.recover?.(); A.pose('slump', .45);
    yield 1.15;
  },
};

let live = null;
function* waves(G, b, A, V, isles) {
  const mine = V?.token;
  let total = 0; const o = { x:b.pos.x, z:b.pos.z }, dist = () => { const p = G.emp?.pos; return p ? hyp(p.x - o.x, p.z - o.z) : 8; };
  const got = d => () => { total += d; };
  try {
    for (let i = 0; i < BEATS.length; i++) {
      const B = BEATS[i], t0 = G.t + B.lead; let run = false;
      // what the employee can see: the whole floor, except the windows. It lands when the front of the wave gets to them
      const front = { r:-1, inside:(x, z, p = 0) => Math.abs(hyp(x - o.x, z - o.z) - (G.t - t0) * SPEED) > BAND / 2 - p };
      const th = total > CAP - 3 ? null : A.strike({ shape:'field', at:o, delay:B.lead + dist() / SPEED, dur:.1, dmg:Math.min(B.dmg, CAP - total), kb:3.5, mark:false, fx:false, sfx:null, color:0xbfe6ff, why:'NOT IN SAFE MODE', onHit:got(B.dmg),
        safe:[...isles.map(s => ({ x:s.x, z:s.z, r:s.h * 1.05, h:s.h, inside:(x, z, p = 0) => Math.max(Math.abs(x - s.x), Math.abs(z - s.z)) < s.h + .12 + p })), front] });
      for (;;) {
        yield; const left = t0 - G.t;
        if (left > 0) { o.x = b.pos.x; o.z = b.pos.z; if (th) { th.x = o.x; th.z = o.z; } }
        if (th && !th.fired) { th.hitAt = t0 + dist() / SPEED; th.endAt = th.hitAt + .1; }
        V?.charge(1 - clamp(left / .4, 0, 1));
        if (left <= 0 && !run) { run = true; V?.wave(o); G.sfx?.('fatal-wave', { pos:o }); A.shake(.32, .3); G.flash?.('#0a32c8', .12); }
        if (left < -.2 && (!th || th.fired || left < -1)) break;
      }
      // ---- the windows hop: from now on everybody knows where the next one is, you too
      if (BEATS[i + 1]) { const nu = layout(G, b, G.emp, BEATS[i + 1], isles); V?.isles(nu, isles); G.sfx?.('fatal-hop', { pos:nu[0], vol:.8 }); isles = nu; }
    }
    // ---- the last window isn't safe either
    const L = isles[0]; A.say('Safe mode is no longer supported.'); V?.doom(L); G.sfx?.('fatal-hang', { pos:L, vol:.7 });
    yield .3;
    if (total < CAP - 3) A.strike({ shape:'circle', at:{ x:L.x, z:L.z }, r:L.h * 1.35, delay:.5, dmg:Math.min(LAST, CAP - total), kb:7, fx:'slam', breaks:true, color:0xff2d55, why:'SAFE MODE ENDED', onHit:got(LAST) });
    yield .5;
    V?.blast(L); G.sfx?.('fatal-end', { pos:L }); A.shake(.6, .4); G.flash?.('#dfe8ff', .18);
    yield .5;
  } finally { if (V && V.token === mine) V.crash(); }
}

// where the safe windows go next: always one that somebody good can just reach, the others tempt
function layout(G, b, e, B, old) {
  const A = G.arena, out = [], p = e?.pos || { x:0, z:4 }, base = G.rng() * 6.283;
  for (let i = 0; i < B.n; i++) {
    let best = null, bs = -1e9;
    for (let k = 0; k < 14; k++) {
      const a = base + i * (6.283 / B.n) + (k ? (G.rng() - .5) * 2.2 : 0), r = B.far * (i ? 1.1 + G.rng() * .5 : 1) * (1 - k * .02);
      const x = clamp(p.x + Math.sin(a) * r, -A.hx + B.h + .3, A.hx - B.h - .3), z = clamp(p.z + Math.cos(a) * r, -A.hz + B.h + .3, A.hz - B.h - .3);
      let s = -Math.abs(Math.hypot(x - p.x, z - p.z) - r) * 2 - k * .05;
      const db = Math.hypot(x - b.pos.x, z - b.pos.z); s -= db < 3.6 ? (3.6 - db) * 4 : db > 7 ? (db - 7) * .35 : 0;                     // inside his reach: that's what makes it a trap
      for (const q of out) { const d = Math.hypot(x - q.x, z - q.z); if (d < 4.2) s -= (4.2 - d) * 3; }
      if (old) for (const q of old) { const d = Math.hypot(x - q.x, z - q.z); if (d < 2.6) s -= (2.6 - d) * 4; }
      if (s > bs) { bs = s; best = { x, z, h:B.h }; }
    }
    out.push(best);
  }
  return out;
}

// ====================================================================================================== what you see
const PITCH = .8, NX = 43, NZ = 33, MAXI = 4, FR = 26, NG = 620;
let _v = null;

function view(G) {
  if (_v) { if (_v.root.parent !== G.scene) G.scene.add(_v.root); return _v; }
  const root = new THREE.Group(); root.name = 'fatal'; root.visible = false;
  const U = {
    uT:{ value:0 }, uO:{ value:new THREE.Vector2() }, uFlood:{ value:0 }, uKill:{ value:0 }, uCharge:{ value:0 }, uHang:{ value:0 }, uSpeed:{ value:SPEED },
    uW:{ value:[-9, -9, -9] }, uIs:{ value:Array.from({ length:MAXI }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uEye:{ value:new THREE.Vector2() }, uTgt:{ value:new THREE.Vector2() }, uPc:{ value:new THREE.Vector2() }, uPr:{ value:new THREE.Vector2(1, 0) },
    uTx:{ value:page() }, uGl:{ value:glyphs() }, uSm:{ value:safeTex() }, uPx:{ value:1080 }, uBoom:{ value:new THREE.Vector4(0, 0, 0, -9) },
  };
  // ---- the sea of blocks: one draw call
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, .5, 0);
  const g = new THREE.InstancedBufferGeometry(); g.index = box.index; g.attributes.position = box.attributes.position; g.attributes.normal = box.attributes.normal;
  const c = new Float32Array(NX * NZ * 3); let k = 0;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { c[k++] = (i - (NX - 1) / 2) * PITCH; c[k++] = (j - (NZ - 1) / 2) * PITCH; c[k++] = Math.random(); }
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = NX * NZ;
  const sea = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms:U, vertexShader:SEA_V, fragmentShader:SEA_F })); sea.frustumCulled = false; root.add(sea);

  // ---- windows: tiles, dashed "next" outlines, and the old zooming rectangles between them
  const pg = new THREE.PlaneGeometry(2, 2); pg.rotateX(-Math.PI / 2);
  const fg = new THREE.InstancedBufferGeometry(); fg.index = pg.index; fg.attributes.position = pg.attributes.position; fg.attributes.uv = pg.attributes.uv;
  const fa = new THREE.InstancedBufferAttribute(new Float32Array(FR * 4), 4), fb = new THREE.InstancedBufferAttribute(new Float32Array(FR * 4), 4); fa.setUsage(THREE.DynamicDrawUsage); fb.setUsage(THREE.DynamicDrawUsage);
  fg.setAttribute('aA', fa); fg.setAttribute('aB', fb); fg.instanceCount = FR;
  const tiles = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms:U, vertexShader:TILE_V, fragmentShader:TILE_F, transparent:true, depthWrite:false })); tiles.frustumCulled = false; tiles.renderOrder = 3; root.add(tiles);

  // ---- light standing up from the edge of every window, and the column of the last blast
  const wg0 = new THREE.CylinderGeometry(1.4142, 1.4142, 1, 4, 1, true); wg0.rotateY(Math.PI / 4); wg0.translate(0, .5, 0);
  const wg = new THREE.InstancedBufferGeometry(); wg.index = wg0.index; wg.attributes.position = wg0.attributes.position; wg.attributes.uv = wg0.attributes.uv;
  const wa = new THREE.InstancedBufferAttribute(new Float32Array(MAXI * 2 * 4), 4), wb = new THREE.InstancedBufferAttribute(new Float32Array(MAXI * 2 * 4), 4);
  wg.setAttribute('aA', wa); wg.setAttribute('aB', wb); wg.instanceCount = MAXI * 2;
  const walls = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms:U, vertexShader:WALL_V, fragmentShader:WALL_F, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide })); walls.frustumCulled = false; walls.renderOrder = 4; root.add(walls);

  // ---- letters thrown up by the wave
  const pb = new THREE.BufferGeometry(), pp = new Float32Array(NG * 3), pq = new Float32Array(NG * 3);
  for (let i = 0; i < NG; i++) { pp[i * 3] = (Math.random() - .5) * 34; pp[i * 3 + 1] = 0; pp[i * 3 + 2] = (Math.random() - .5) * 26; pq[i * 3] = Math.random(); pq[i * 3 + 1] = Math.random(); pq[i * 3 + 2] = Math.floor(Math.random() * 16); }
  pb.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pb.setAttribute('aQ', new THREE.BufferAttribute(pq, 3));
  const pts = new THREE.Points(pb, new THREE.ShaderMaterial({ uniforms:U, vertexShader:PT_V, fragmentShader:PT_F, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending })); pts.frustumCulled = false; pts.renderOrder = 5; root.add(pts);

  let cur = [], old = [], hop = 9, on = false, dying = -1, doomed = null, doomT = 0, wi = 0, last = 0, chg = 0, chgTo = 0, hang = 0;
  const v = {
    root, U, token:0,
    begin(o, t) {
      v.token++; on = true; root.visible = true; dying = -1; doomed = null; cur = []; old = []; hop = 9; chg = chgTo = hang = 0; wi = 0; last = G.t;
      U.uT.value = 0; U.uFlood.value = 0; U.uKill.value = 0; U.uO.value.set(o.x, o.z); U.uW.value.fill(-9); U.uBoom.value.set(0, 0, 0, -9); for (const s of U.uIs.value) s.set(0, 0, 0, 0);
      const dx = (t?.x ?? 0) - o.x, dz = (t?.z ?? 1) - o.z, l = Math.hypot(dx, dz) || 1;            // the page lies so that YOU can read it
      U.uPr.value.set(-dz / l, dx / l); U.uPc.value.set(o.x + dx / l * 8.5, o.z + dz / l * 8.5);
    },
    isles(nu, from, wait = 0) { old = from || []; cur = nu; hop = -wait; },
    charge(k) { chgTo = k; hang = 0; },
    hang(k) { hang = .4 + k; },
    wave(o) { if (o) U.uO.value.set(o.x, o.z); U.uW.value[wi++ % 3] = U.uT.value; chgTo = 0; chg = 0; hang = 0; },
    doom(s) { doomed = s; doomT = 0; old = []; },
    blast(s) { U.uBoom.value.set(s.x, s.z, s.h, U.uT.value); cur = []; doomed = null; },
    crash() { dying = 0; },
    end() { if (dying < 0) dying = 0; },
    tick(dt) {
      if (!on) return; const t = U.uT.value += dt;
      U.uFlood.value += dt * (14 + U.uFlood.value * 2.2); hop += dt; doomT += dt; chg += (chgTo - chg) * Math.min(1, dt * 14); U.uCharge.value = chg; U.uHang.value = hang;
      if (dying >= 0) { dying += dt; U.uKill.value = clamp((dying - .1) / .95, 0, 1); if (dying > 2.2) { on = false; root.visible = false; } }
      const cp = G.camera.position; U.uEye.value.set(cp.x, cp.z); const p = G.emp?.pos; if (p) U.uTgt.value.set(p.x, p.z);
      const bp = G.boss?.pos; if (bp && t < .4) U.uO.value.set(bp.x, bp.z);
      // tiles
      const A = fa.array, B = fb.array; let n = 0; const put = (x, z, h, y, type, al, ph) => { if (n >= FR) return; const q = n * 4; A[q] = x; A[q + 1] = z; A[q + 2] = h; A[q + 3] = y; B[q] = type; B[q + 1] = al; B[q + 2] = ph; n++; };
      const j = clamp(hop / .24, 0, 1), ez = 1 - (1 - j) * (1 - j);
      cur.forEach((s, i) => { const r = doomed ? 2 : 0, al = old.length ? clamp((hop - .14) / .1, 0, 1) : clamp(hop / .2, 0, 1); const pop = 1 + .18 * Math.max(0, 1 - hop / .3);
        put(s.x, s.z, s.h * pop, .032, r, al, doomed ? doomT : hop); U.uIs.value[i]?.set(s.x, s.z, s.h, al > .5 ? 1 : 0);
        if (hop > 0 && hop < .42) for (let q = 0; q < 6; q++) { const f = old[i % Math.max(1, old.length)] || { x:U.uO.value.x, z:U.uO.value.y, h:.3 }; const kk = clamp(ez * 1.25 - q * .09, 0, 1); put(f.x + (s.x - f.x) * kk, f.z + (s.z - f.z) * kk, f.h + (s.h - f.h) * kk, .16 + Math.sin(kk * 3.14) * 1.1, 1, (1 - q / 6) * clamp((.42 - hop) / .12, 0, 1), 0); } });
      for (let i = cur.length; i < MAXI; i++) U.uIs.value[i].w = 0;
      for (let q = n; q < FR; q++) { B[q * 4 + 1] = 0; A[q * 4 + 2] = 0; } fa.needsUpdate = fb.needsUpdate = true;
      const C = wa.array, D = wb.array; for (let i = 0; i < MAXI * 2; i++) { const s = cur[i], q = i * 4; if (s) { C[q] = s.x; C[q + 1] = s.z; C[q + 2] = s.h; C[q + 3] = doomed ? 1.2 + doomT * 2.5 : .55 + chg * .75; D[q] = doomed ? 1 : 0; D[q + 1] = clamp(hop * 4 - .6, 0, 1) * (.45 + chg * .8); } else { C[q + 2] = 0; D[q + 1] = 0; } }
      const bo = U.uBoom.value, bt = t - bo.w; if (bt >= 0 && bt < .9 && bo.z > 0) { const q = 7 * 4, kk = bt / .9; C[q] = bo.x; C[q + 1] = bo.y; C[q + 2] = bo.z * (1.05 + .35 * Math.sqrt(kk)) * (kk > .55 ? 1 - (kk - .55) / .45 : 1); C[q + 3] = 14; D[q] = 2; D[q + 1] = bt < .09 ? 3 : Math.max(.16 * (1 - kk), 3 * Math.exp(-(bt - .09) * 22)); }      /* loud for the blow, then out of the way: whoever stands in it must be seen */
      wa.needsUpdate = wb.needsUpdate = true;
      U.uPx.value = G.renderer?.domElement?.height || 1080;
    },
  };
  G.scene.add(root); G.fatalView = v;
  // somebody is down, or he is: the page crashes with them instead of lying around in the next scene
  for (const n of ['empDead', 'bossDead', 'half', 'win']) G.bus?.on?.(n, () => { if (on && dying < 0) dying = 0; });
  const off = () => { if (on) { on = false; dying = -1; root.visible = false; } }; G.bus?.on?.('run', off); G.bus?.on?.('state', d => { if (d.to === 'title') off(); });   // nothing of it on the title or in the next run
  // a private heartbeat: runs with the picture, so that slow motion and hit-stop hold the wave in the air
  sea.onBeforeRender = () => { const now = G.t + (G.alpha || 0) * (1 / 60), dt = clamp(now - last, 0, .1); if (dt > 0 || !on) { last = now; v.tick(dt); } };
  return _v = v;
}

// ---- textures, all drawn here
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const FONT = px => `${px}px VT323, "Lucida Console", "Courier New", monospace`;
function page() {
  const cw = 8, ch = 16, cols = 88, rows = 44, [c, x] = canvas(cols * cw, rows * ch); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.textBaseline = 'middle'; x.textAlign = 'center';
  const cell = (s, i, j, col) => { x.fillStyle = col; for (let k = 0; k < s.length; k++) if (s[k] !== ' ') x.fillText(s[k], (i + k + .5) * cw, (j + .5) * ch + 1); };
  const T = [
    '                      PANEFUL                       ', '',
    'An employee has occurred at desk 0x4F and cannot be ', 'continued. This is not an error.                    ', 'This is a restructuring.                            ', '',
    '*  Press any key to terminate the current employee. ', '*  Press CTRL+ALT+QUIT to hand in your badge. You   ', '   will lose all unsaved vacation days.             ', '',
    'STOP 0x0000F1RED (0xC0FFEE, 0xDEADL1NE, 0x0000RENT) ', '',
    '            Press any key to continue _             '];
  const draw = () => { x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.font = FONT(17);
    const hx = '0123456789ABCDEF', w = 52, i0 = (cols - w) >> 1, j0 = ((rows - T.length) >> 1);
    for (let j = 0; j < rows; j++) { if (j >= j0 - 1 && j <= j0 + T.length) continue; let s = ''; for (let i = 0; i < cols; i++) s += (i % 9 === 8 || (i * 7 + j * 13) % 41 < 6) ? ' ' : hx[Math.random() * 16 | 0]; cell(s, 0, j, '#4a4a4a'); }
    for (let j = 0; j < T.length; j++) { cell(T[j].padEnd(w), i0, j0 + j, '#fff'); let l = '', r = ''; for (let i = 0; i < i0 - 2; i++) { l += i % 9 === 8 ? ' ' : hx[Math.random() * 16 | 0]; r += i % 9 === 4 ? ' ' : hx[Math.random() * 16 | 0]; } cell(l, 0, j0 + j, '#4a4a4a'); cell(r, i0 + w + 2, j0 + j, '#4a4a4a'); }
    // the headline: white block, blue letters, like the real thing
    x.fillStyle = '#fff'; const hw = 11; x.fillRect((cols / 2 - hw / 2) * cw, j0 * ch, hw * cw, ch); cell('PANEFUL', Math.round(cols / 2 - 3.5), j0, '#000'); };
  draw(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8;
  document.fonts?.load?.(FONT(17)).then(() => { draw(); t.needsUpdate = true; }).catch(() => {}); return t;
}
function safeTex() {
  const [c, x] = canvas(256, 256); const draw = () => { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff'; x.font = FONT(38); x.textBaseline = 'top';
    x.textAlign = 'left'; x.fillText('Safe mode', 20, 16); x.fillText('Safe mode', 20, 202); x.textAlign = 'right'; x.fillText('Safe', 236, 16); x.fillText('Safe', 236, 202);
    x.fillStyle = '#fff'; };
  draw(); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; document.fonts?.load?.(FONT(38)).then(() => { draw(); t.needsUpdate = true; }).catch(() => {}); return t;
}
function glyphs() {
  const [c, x] = canvas(256, 256); const draw = () => { x.clearRect(0, 0, 256, 256); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff'; x.font = FONT(66); x.textAlign = 'center'; x.textBaseline = 'middle'; [...'01F7E0C?!A:;B4_*'].forEach((s, i) => x.fillText(s, (i % 4) * 64 + 32, (i >> 2) * 64 + 34)); };
  draw(); const t = new THREE.CanvasTexture(c); document.fonts?.load?.(FONT(66)).then(() => { draw(); t.needsUpdate = true; }).catch(() => {}); return t;
}

// ---- shaders
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const COMMON = `
uniform float uT,uFlood,uKill,uCharge,uHang,uSpeed; uniform vec2 uO,uEye,uTgt; uniform float uW[3]; uniform vec4 uIs[4];
float rise(float s){ if(s<0.) return 0.; float f=max(0.,1.-max(0.,s-.09)*2.5); return smoothstep(0.,.075,s)*f*f; }
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; float t=clamp(dot(p-a,d)/max(dot(d,d),.01),0.,1.); return distance(p,a+d*t); }
`;
const SEA_V = COMMON + `
attribute vec3 aC; varying vec2 vW,vL; varying float vTop,vE,vY,vH,vR,vD; varying vec3 vN;
void main(){
  vec2 c=aC.xy; float d=distance(c,uO), q=0.;
  for(int i=0;i<3;i++) q=max(q,rise(uT-uW[i]-d/uSpeed+(aC.z-.5)*.035));
  float safe=0.; for(int i=0;i<4;i++){ vec2 a=abs(c-uIs[i].xy); safe=max(safe,uIs[i].w*step(max(a.x,a.y),uIs[i].z+.1)); }
  float open=smoothstep(1.2,5.,min(seg(c,uEye,uTgt),distance(c,uTgt)));                   // low where it would hide the fight, a grandstand further out
  float amp=mix(.75,1.7,open)+2.6*smoothstep(7.,17.,distance(c,mix(uO,uTgt,.5)))*open;
  amp*=smoothstep(1.2,3.4,d);
  float tr=uCharge*uCharge*(.05+.05*sin(uT*31.+aC.z*50.))+uHang*.10*(.5+.5*sin(uT*70.+aC.z*90.));
  float fq=(d-uFlood)/1.1; float fr=exp(-fq*fq);                                                    // the page running out: a lip of blocks
  float h=.022+(q*amp*(.72+.56*aC.z)+tr+fr*.55)*(1.-safe);
  float on=step(d+(aC.z-.5)*1.4,uFlood)*(1.-safe);
  float kill=smoothstep(aC.z*.8,aC.z*.8+.2,uKill);
  on*=1.-kill;
  vec3 p=position; p.y*=h; p.y-=kill*1.2; p.xz*=${PITCH.toFixed(3)}*on*(1.-.045*smoothstep(.08,.5,h)); p.xz+=c; if(on<=0.) p.y=-3.;
  vL=position.xz; vW=p.xz; vTop=step(.5,normal.y); vE=q+fr*.6; vY=position.y; vH=h; vR=aC.z; vD=d; vN=normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const SEA_F = COMMON + `
uniform sampler2D uTx; uniform vec2 uPc,uPr; varying vec2 vW,vL; varying float vTop,vE,vY,vH,vR,vD; varying vec3 vN;
void main(){
  vec2 r=vW-uPc; vec2 uv=vec2(dot(r,uPr)/35.+.5,dot(r,vec2(uPr.y,-uPr.x))/50.+.5);
  float g=texture2D(uTx,uv).r; vec3 blue=vec3(.004,.034,.60);
  float e=clamp(vE,0.,1.4), ed=smoothstep(.41,.48,max(abs(vL.x),abs(vL.y)));
  vec3 top=blue*(.55+.2*vR+.45*uCharge+1.3*e)+ed*vec3(.03,.16,.85)*(.25+uCharge*.5+e*1.6);
  top+=smoothstep(.12,.5,g)*mix(vec3(.10,.20,.75),vec3(.92,.96,1.15),smoothstep(.45,.9,g))*(1.+e*1.5+uHang*.5*step(.5,fract(uT*13.)));
  float sh=.62+.38*abs(vN.x)+.15*vN.z;
  vec3 side=mix(vec3(.0,.006,.10),blue*1.05,pow(clamp(vY,0.,1.),1.4))*sh+pow(clamp(vY,0.,1.),14.)*vec3(.25,.6,1.7)*(.35+e*1.6);
  float dg=step(.62,fract(sin(dot(floor(vec2((abs(vN.x)>.5?vL.y:vL.x)*7.,vY*vH*9.-uT*7.)),vec2(12.99,78.23))+vR*9.)*43758.5)); side+=dg*vec3(.03,.13,.6)*e*vY;
  gl_FragColor=vec4(mix(side,top,vTop),1.);` + OUT + `}`;
const TILE_V = `attribute vec4 aA,aB; varying vec2 vP; varying vec3 vB; varying float vS; void main(){ vP=position.xz; vB=aB.xyz; vS=aA.z; gl_Position=projectionMatrix*viewMatrix*vec4(position.x*aA.z+aA.x,aA.w,position.z*aA.z+aA.y,1.); }`;
const TILE_F = `uniform sampler2D uSm; uniform float uT; uniform vec2 uPr; varying vec2 vP; varying vec3 vB; varying float vS;
void main(){ if(vB.y<=.003) discard; float m=max(abs(vP.x),abs(vP.y)), w=.09/vS; float bd=smoothstep(1.-w*1.5,1.-w,m); vec3 c; float a;
  vec2 q=vP; if(abs(uPr.x)>abs(uPr.y)) q=vec2(vP.x*sign(uPr.x),vP.y*sign(uPr.x)); else q=vec2(vP.y*sign(uPr.y),-vP.x*sign(uPr.y));
  if(vB.x<.5){ float t=texture2D(uSm,vec2(q.x*.5+.5,.5-q.y*.5)).r; c=vec3(.002,.003,.006)+t*vec3(.8,.85,.9)+bd*vec3(1.5,1.65,1.8); a=vB.y*.96; }
  else if(vB.x<1.5){ c=vec3(1.3,1.5,1.9); a=bd*vB.y; }
  else { float bl=step(.5,fract(vB.z*(3.+vB.z*5.))); vec2 z=abs(q); float x1=min(abs(q.x-q.y),abs(q.x+q.y)); float cr=(1.-smoothstep(.10,.13,x1))*step(max(z.x,z.y),.55); c=mix(vec3(.55,.01,.01),vec3(1.6,.05,.03),bl)*.7+cr*vec3(1.6)+bd*vec3(2.2,.5,.4); a=vB.y*.97; }
  gl_FragColor=vec4(c,a);` + OUT + `}`;
const WALL_V = `attribute vec4 aA,aB; varying float vY,vA,vT; varying vec2 vU; void main(){ vY=position.y; vU=uv; vT=aB.x; vA=aB.y; gl_Position=projectionMatrix*viewMatrix*vec4(position.x*aA.z+aA.x,position.y*aA.w+.05,position.z*aA.z+aA.y,1.); }`;
const WALL_F = `uniform float uT; varying float vY,vA,vT; varying vec2 vU; void main(){ if(vA<=.002) discard; float k=clamp(1.-vY,0.,1.); vec3 c=vT<.5?vec3(.55,.75,1.1):vT<1.5?vec3(1.5,.12,.06):vec3(.5,.8,2.2)*1.5;
  float s=vT>1.5?(.55+.45*sin(vU.x*150.+uT*40.))*pow(k,.6):k*k*(.8+.2*sin(vU.x*100.)); gl_FragColor=vec4(c*s*vA,1.);` + OUT + `}`;
const PT_V = COMMON + `uniform float uPx; attribute vec3 aQ; varying float vA,vG; void main(){ float d=distance(position.xz,uO), s=9.; for(int i=0;i<3;i++){ float q=uT-uW[i]-d/uSpeed; if(q>=0.) s=min(s,q); }
  float life=.55+aQ.x*.5; float v=5.+aQ.y*7.; vec3 p=position; p.y=.4+v*s-8.5*s*s; vA=s<life?(1.-s/life)*smoothstep(1.5,4.,seg(p.xz,uEye,uTgt)):0.; vG=mod(aQ.z+floor(uT*9.*aQ.x),16.);
  vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; if(vA<=0.||uKill>0.) gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=uPx*(.22+.34*aQ.x)*projectionMatrix[1][1]*.5/max(.5,-m.z); }`;
const PT_F = `uniform sampler2D uGl; varying float vA,vG; void main(){ vec2 c=vec2(mod(vG,4.),floor(vG/4.)); vec2 u=(c+gl_PointCoord)/4.; float g=texture2D(uGl,vec2(u.x,1.-u.y)).r; if(g<.2) discard; gl_FragColor=vec4(vec3(.45,.68,1.35)*g*vA*1.3,1.);` + OUT + `}`;
