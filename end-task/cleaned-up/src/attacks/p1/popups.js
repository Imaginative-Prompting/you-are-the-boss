// POP-UP STORM (s27). A peacock fan of error dialogs opens round the boss, flies out in three beats and STICKS in the floor.
//   beat 1: where you stand · beat 2: where your roll ends · beat 3: a ring round you, and "Are you sure?" from above
// What missed stays open. Press the same button again (popups_ok.js) and he clicks OK on all of them.
// Roll through an open one = you closed it = two more open.
import * as THREE from 'three';

const W = 1.72, H = 1.12, D = .085, MAX = 64, GHOSTS = 3, NPIX = 420;
const HALF = Math.PI / 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const LIFE = 11;                                     // seconds an open dialog stays on the floor
const FREE = 0, GATE = 1, FLY = 2, STUCK = 3, ARMED = 4, SLAM = 5, CLOSE = 6;

// the field outlives the attack: open dialogs are yours until they time out
export const F = { items: [], t: 0, gate: null, mesh: null, pix: null, hydra: 0, ready: false };
for (let i = 0; i < MAX; i++) F.items.push({ i, st: FREE, x: 0, y: 0, z: 0, q: new THREE.Quaternion(), qa: new THREE.Quaternion(), qb: new THREE.Quaternion(), s: 1, cell: 0,
  t0: 0, dur: 1, fx: 0, fy: 0, fz: 0, tx: 0, ty: 0, tz: 0, cx: 0, cy: 0, cz: 0, spin: 0, ang: 0, rad: 0, roll: 0, yaw: 0, glow: .4, alert: 0, armed: 0, big: 1, order: 0 });

export const openCount = () => { let n = 0; for (const o of F.items) if (o.st === STUCK) n++; return n; };
export const openOnes = () => F.items.filter(o => o.st === STUCK);

// ───────────────────────────────────────────── the pictures (painted once)
const SAYS = [
  ['Error', 'x', ['You.'], ['OK']],
  ['Paneful 95', '!', ['Are you sure you want to quit?', 'You already did.'], ['OK']],
  ['career.exe', 'x', ['This career has performed an illegal', 'operation and will be let go.'], ['OK']],
  ['Human Resources', '?', ['Delete 1 employee?'], ['Yes', 'Yes']],
  ['Reminder', 'i', ['Your badge expires in', '0 minutes.'], ['OK']],
  ['Pop-up Blocker', '!', ['Blocked: 0'], ['OK']],
  ['Tip of the Day', 'i', ['Dodge.'], ['OK']],
  ['Severance', 'x', ['File not found.'], ['OK']],
  ['Low Memory', '!', ['Not enough memory to', 'remember your name.'], ['OK']],
  ['Fatal Error', 'x', ['Everything is fine.'], ['OK']],
  ['Meeting Request', '?', ['This could have been an e-mail.', 'Send it as both?'], ['OK']],
  ['Confirm', '!', ['Are you sure?'], ['Yes', 'Yes']],
];
function paint() {
  const cw = 512, ch = 341, c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const g = c.getContext('2d'); g.fillStyle = '#c3c1bb'; g.fillRect(0, 0, 2048, 1024);
  const face = 'Tahoma, Verdana, "Segoe UI", Arial, sans-serif';
  const bevel = (x, y, w, h, up = true, t = 3) => {
    g.fillStyle = '#c3c1bb'; g.fillRect(x, y, w, h);
    g.fillStyle = up ? '#ffffff' : '#6b6963'; g.fillRect(x, y, w, t); g.fillRect(x, y, t, h);
    g.fillStyle = up ? '#4a4843' : '#ffffff'; g.fillRect(x, y + h - t, w, t); g.fillRect(x + w - t, y, t, h);
    g.fillStyle = up ? '#8a8780' : '#deded8'; g.fillRect(x + t, y + h - 2 * t, w - 2 * t, t); g.fillRect(x + w - 2 * t, y + t, t, h - 2 * t);
  };
  SAYS.forEach(([title, icon, lines, btns], n) => {
    const X = (n % 4) * cw, Y = Math.floor(n / 4) * ch;
    g.save(); g.beginPath(); g.rect(X, Y, cw, ch); g.clip(); g.translate(X, Y);
    bevel(0, 0, cw, ch, true, 6);
    const gr = g.createLinearGradient(12, 0, cw - 12, 0); gr.addColorStop(0, '#000a8c'); gr.addColorStop(1, '#2f7fd6'); g.fillStyle = gr; g.fillRect(13, 13, cw - 26, 48);
    g.fillStyle = '#fff'; g.font = `bold 30px ${face}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(title, 26, 39);
    bevel(cw - 58, 19, 39, 36, true, 3); g.strokeStyle = '#000'; g.lineWidth = 5; g.beginPath(); g.moveTo(cw - 48, 28); g.lineTo(cw - 29, 46); g.moveTo(cw - 29, 28); g.lineTo(cw - 48, 46); g.stroke();
    // icon
    const ix = 72, iy = 150, r = 40;
    g.lineWidth = 4;
    if (icon === 'x') { g.fillStyle = '#d1121b'; g.beginPath(); g.arc(ix, iy, r, 0, 7); g.fill(); g.strokeStyle = '#5a0006'; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(ix - 16, iy - 16); g.lineTo(ix + 16, iy + 16); g.moveTo(ix + 16, iy - 16); g.lineTo(ix - 16, iy + 16); g.stroke(); }
    else if (icon === '!') { g.fillStyle = '#ffd21a'; g.beginPath(); g.moveTo(ix, iy - 42); g.lineTo(ix + 44, iy + 36); g.lineTo(ix - 44, iy + 36); g.closePath(); g.fill(); g.strokeStyle = '#000'; g.lineJoin = 'round'; g.stroke(); g.fillStyle = '#000'; g.font = `900 58px ${face}`; g.textAlign = 'center'; g.fillText('!', ix, iy + 9); }
    else { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ix, iy - 4, 42, 36, 0, 0, 7); g.fill(); g.strokeStyle = '#333'; g.stroke(); g.beginPath(); g.moveTo(ix + 6, iy + 28); g.lineTo(ix + 26, iy + 50); g.lineTo(ix + 26, iy + 22); g.fill(); g.fillStyle = '#0a1fb5'; g.font = `900 54px Georgia, serif`; g.textAlign = 'center'; g.fillText(icon, ix, iy + 1); }
    g.fillStyle = '#0c0c0c'; g.textAlign = 'left';
    const one = lines.length === 1; let fs = one ? 48 : 30; g.font = `${one ? 'bold ' : ''}${fs}px ${face}`;
    const maxW = cw - 158; for (const l of lines) while (g.measureText(l).width > maxW && fs > 17) { fs--; g.font = `${one ? 'bold ' : ''}${fs}px ${face}`; }
    lines.forEach((l, k) => g.fillText(l, 134, 150 + (k - (lines.length - 1) / 2) * fs * 1.35));
    const bw = 148, bh = 58, bx0 = cw / 2 - (btns.length * bw + (btns.length - 1) * 22) / 2;
    btns.forEach((t, k) => { const bx = bx0 + k * (bw + 22), by = 256; g.fillStyle = '#000'; g.fillRect(bx - 3, by - 3, bw + 6, bh + 6); bevel(bx, by, bw, bh, true, 4); g.fillStyle = '#000'; g.font = `bold 28px ${face}`; g.textAlign = 'center'; g.fillText(t, bx + bw / 2, by + bh / 2 + 1); });
    g.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

let aCell, aState, pixP, pixV, pixL, pixS, pixN = 0;
export function ensure(G) {
  if (G.headless || typeof document === 'undefined') return false;
  if (!F.ready) {
    F.ready = true;
    const N = MAX * (1 + GHOSTS), geo = new THREE.BoxGeometry(W, H, D); geo.clearGroups();
    const uv = geo.attributes.uv; for (let i = 0; i < 16; i++) uv.setXY(i, .5, .04);
    aCell = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2).setUsage(THREE.DynamicDrawUsage);
    aState = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aCell', aCell); geo.setAttribute('aState', aState);
    const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: .38, metalness: .04 });
    mat.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell; attribute vec3 aState; varying vec3 vSt; varying vec2 vLoc;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n vLoc=uv; vSt=aState; vMapUv=vec2((uv.x+aCell.x)*.25, 1.-((1.-uv.y)+aCell.y)*(341./1024.));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSt; varying vec2 vLoc;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += diffuseColor.rgb*vSt.x;
          vec2 bq=abs(vLoc-vec2(.5,.165))-vec2(.155,.092); float bt=1.-smoothstep(0.,.014,max(bq.x,bq.y));
          totalEmissiveRadiance += bt*vSt.z*vec3(.12,.75,1.9);
          float bar=step(.82,vLoc.y); totalEmissiveRadiance += vSt.y*(vec3(1.9,.10,.05)*(.28+bar*1.3));`)
        // a window right in front of the lens dissolves (same grain as the hole in the wire)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n { float nk=1.-smoothstep(2.6,4.6,length(vViewPosition)); if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<nk) discard; }');
    };
    mat.customProgramCacheKey = () => 'popups27';
    const m = new THREE.InstancedMesh(geo, mat, N); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = false; m.name = 'popups'; m.count = 1; m.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0));
    F.mesh = m;
    // what a dialog is made of: pixels
    const pg = new THREE.BoxGeometry(.1, .1, .1), pm = new THREE.MeshBasicMaterial({ toneMapped: true });
    const p = new THREE.InstancedMesh(pg, pm, NPIX); p.instanceMatrix.setUsage(THREE.DynamicDrawUsage); p.frustumCulled = false; p.name = 'popup-pixels'; { const z = new THREE.Matrix4().makeScale(0, 0, 0), w = new THREE.Color(1, 1, 1); for (let i = 0; i < NPIX; i++) { p.setMatrixAt(i, z); p.setColorAt(i, w); } } p.instanceColor.setUsage(THREE.DynamicDrawUsage);
    pixP = new Float32Array(NPIX * 3); pixV = new Float32Array(NPIX * 3); pixL = new Float32Array(NPIX); pixS = new Float32Array(NPIX);
    F.pix = p;
  }
  if (F.mesh.parent !== G.scene) { G.scene.add(F.mesh); G.scene.add(F.pix); }
  return true;
}
const PAL = [[.76, .75, .72], [.76, .75, .72], [.02, .05, .62], [.12, .42, .85], [1.5, 1.5, 1.5], [1.6, .12, .1]].map(c => new THREE.Color(...c));
function burst(x, y, z, n, pow, hot = 0) {
  if (!F.ready) return;
  for (let k = 0; k < n; k++) {
    const i = pixN = (pixN + 1) % NPIX, a = Math.random() * 6.283, u = Math.random(), v = pow * (.35 + Math.random());
    pixP[i * 3] = x + Math.cos(a) * u * .5; pixP[i * 3 + 1] = y + Math.random() * .7; pixP[i * 3 + 2] = z + Math.sin(a) * u * .5;
    pixV[i * 3] = Math.cos(a) * v; pixV[i * 3 + 1] = pow * (.4 + Math.random() * 1.1); pixV[i * 3 + 2] = Math.sin(a) * v; pixL[i] = .45 + Math.random() * .55; pixS[i] = .5 + Math.random() * 1.5;
    F.pix.setColorAt(i, Math.random() < hot ? PAL[5] : PAL[Math.random() * 5 | 0]);
  }
  F.pix.instanceColor.needsUpdate = true;
}

// ───────────────────────────────────────────── the life of one dialog
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3();
const CORNER = new THREE.Vector3(-W / 2, -H / 2, 0).normalize();
const rnd = (a, b) => a + Math.random() * (b - a);
export function take() { let old = null; for (const o of F.items) { if (o.st === FREE) return o; if (o.st === STUCK && (!old || o.t0 < old.t0)) old = o; } return old; }
function rest(o, G) { // how it sits in the floor: one corner down, the text towards the boss (= towards the camera)
  const b = G.boss.pos; o.yaw = Math.atan2(b.x - o.tx, b.z - o.tz) + rnd(-.55, .55); o.roll = (Math.random() < .5 ? -1 : 1) * rnd(.42, .85);
  E.set(rnd(-.2, .05), o.yaw, o.roll); o.qb.setFromEuler(E); o.ty = (W / 2 * Math.abs(Math.sin(o.roll)) + H / 2 * Math.cos(o.roll)) * o.big - .3;
}
function gatePos(o, G) {
  const b = G.boss, s = Math.sin(b.yaw), c = Math.cos(b.yaw), r = o.rad, sx = Math.sin(o.ang) * r, up = Math.cos(o.ang) * r;
  const dp = .5 + (r - 2.7) * .3 + (o.order % 6) * .11; o.x = b.pos.x - s * dp + c * sx; o.z = b.pos.z - c * dp - s * sx; o.y = 2.35 + up + Math.sin(G.t * 2.2 + o.i * 1.7) * .05;
  E.set(-.12 * Math.cos(o.ang), b.yaw - Math.sin(o.ang) * .38, -o.ang * .22); o.q.setFromEuler(E);
}
export function openGate(G, n, T) {
  const rings = [[2.7, 7, 1.5], [3.75, 9, 1.42], [4.85, 11, 1.32], [5.9, 11, 1.12]]; let k = 0;
  const g = F.gate = { list: [], t0: G.t, T, n: 0 };
  for (const [rad, m, span] of rings) for (let j = 0; j < m && k < n; j++, k++) {
    const o = take(); if (!o) return g; const side = j % 2 ? 1 : -1, q = Math.ceil(j / 2) / Math.floor(m / 2);
    o.st = GATE; o.rad = rad; o.ang = side * q * span; o.t0 = G.t + T * Math.pow(k / n, .55); o.cell = (k * 5 + (Math.random() * 3 | 0)) % 11; o.big = 1; o.glow = .5; o.alert = 0; o.armed = 0; o.order = k; o.snd = 0; g.list.push(o);
  }
  return g;
}
export function moreGate(G, T) { // held: the fourth ring fills up
  const g = F.gate; if (!g || g.n >= 11) return; const j = g.n++, o = take(); if (!o || o.st === GATE) return;
  const side = j % 2 ? 1 : -1; o.st = GATE; o.rad = 5.9; o.ang = side * Math.ceil(j / 2) / 5 * 1.12; o.t0 = G.t + T; o.cell = (j * 7) % 11; o.big = 1; o.glow = .5; o.alert = 0; o.armed = 0; o.order = 40 + j; o.snd = 0; g.list.push(o);
}
export function launch(G, o, x, z, dur, late = 0) {
  if (o.st === GATE || o.st === FREE) { if (o.st === GATE && F.gate) gatePos(o, G); }
  o.fx = o.x; o.fy = o.y; o.fz = o.z; o.tx = x; o.tz = z; rest(o, G);
  const b = G.boss, s = Math.sin(b.yaw), c = Math.cos(b.yaw), out = Math.sin(o.ang) * 2.6;
  o.cx = (o.fx + x) / 2 + c * out; o.cz = (o.fz + z) / 2 - s * out; o.cy = Math.max(o.fy + 1.1, 3.6);
  o.qa.copy(o.q); o.spin = rnd(5, 9) * (Math.random() < .5 ? -1 : 1); o.t0 = G.t + late; o.dur = dur; o.st = FLY; o.glow = .9; o.alert = .5;
}
export function drop(G, o, x, z, dur, big = 1, slam = false) { // straight down
  o.st = slam ? SLAM : FLY; o.big = big; o.fx = o.cx = o.x = x; o.fz = o.cz = o.z = z; o.fy = o.y = slam ? 7.4 : 5.2; o.cy = o.fy + .5; o.tx = x; o.tz = z; o.ang = 0; o.spin = 0; o.t0 = G.t; o.dur = dur; o.glow = .8; o.alert = .4; o.armed = 0; o.cell = slam ? 11 : Math.random() * 11 | 0;
  rest(o, G);
  if (slam) { o.yaw = Math.atan2(G.boss.pos.x - x, G.boss.pos.z - z); E.set(-HALF, o.yaw, 0, 'YXZ'); o.qb.setFromEuler(E); E.set(-.5, o.yaw, 0); o.qa.setFromEuler(E); o.ty = .07; } else o.qa.copy(o.qb);
  o.q.copy(o.qa);
}
export function land(G, o) {
  if (o.st !== FLY && o.st !== SLAM) return; const slam = o.st === SLAM;
  o.x = o.tx; o.y = o.ty; o.z = o.tz; o.q.copy(o.qb); o.t0 = G.t; o.alert = 0; o.glow = 1.6;
  if (slam) { o.st = CLOSE; o.dur = .5; burst(o.x, .2, o.z, 46, 5.5, .2); } else { o.st = STUCK; burst(o.x, .1, o.z, 9, 2.6); }
}
export function arm(G, o, d) { o.st = ARMED; o.t0 = G.t; o.dur = d; }
export function boom(G, o) { if (o.st !== ARMED) return; burst(o.x, .5, o.z, 9, 4.6, .35); o.st = FREE; }
export function shut(G, o, n = 8) { burst(o.x, .5, o.z, n, 2.4); o.st = CLOSE; o.t0 = G.t; o.dur = .2; }

// runs every frame from src/systems/popupfield.js (and from the attack itself where there are no systems)
export function tick(G) {
  const t = G.t, dt = clamp(t - F.t, 0, .05); if (t < F.t - .5) clear(); F.t = t; if (dt <= 0) return;
  const e = G.emp, C = G.combat, rolling = e && (e.inv > 0) && !e.dead;
  let open = 0;
  for (const o of F.items) {
    if (o.st !== STUCK) continue; open++;
    if (t - o.t0 > LIFE + (o.i % 7) * .35) { shut(G, o, 5); continue; }
    if (!e || e.dead || e.grabbed || !e.pos || (e.pos.y || 0) > .8) continue;
    const dx = e.pos.x - o.x, dz = e.pos.z - o.z, d = Math.hypot(dx, dz);
    if (rolling && d < .8 && t - o.t0 > .5) {              // closed one? two more open.
      shut(G, o); G.sfx?.('popup', { pos: o, vol: .8 }); G.bus?.emit('popupClosed', { emp: e, n: F.hydra });
      if (F.hydra < 8 && C && G.state !== 'over') {
        const vx = e.vel?.x || dx || 1, vz = e.vel?.z || dz || 0, l = Math.hypot(vx, vz) || 1, ux = vx / l, uz = vz / l;
        for (const sd of [-1, 1]) {
          const hx = (G.arena?.hx ?? 18) - .8, hz = (G.arena?.hz ?? 13) - .8, x = clamp(e.pos.x + ux * 2.5 - uz * sd * 1.25, -hx, hx), z = clamp(e.pos.z + uz * 2.5 + ux * sd * 1.25, -hz, hz), k = take(); if (!k) continue;
          F.hydra++; drop(G, k, x, z, .62); G.sfx?.('err-ding', { pos: { x, y: 3, z }, rate: 1.3 + sd * .15, vol: .7 });
          C.strike({ shape: 'circle', at: { x, z }, r: .95, delay: .62, dmg: 12, fx: false, atk: F.def, onImpact: () => { land(G, k); G.sfx?.('popup-stick', { pos: k, vol: .6, rate: 1.1 }); } });
        }
        if (!F.told) { F.told = true; G.say?.('boss', 'You closed one. Two more opened.'); }
      }
    } else if (!rolling && d < .62 && d > .01) { const k = (.62 - d) / d; e.pos.x += dx * k; e.pos.z += dz * k; }   // walk round it
  }
  F.open = open;
}
export function clear() { for (const o of F.items) o.st = FREE; F.gate = null; F.hydra = 0; }

const back = k => { const c = 1.9; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k; };
function flyAt(o, k, out) { const u = 1 - k; out.set(u * u * o.fx + 2 * u * k * o.cx + k * k * o.tx, u * u * o.fy + 2 * u * k * o.cy + k * k * o.ty, u * u * o.fz + 2 * u * k * o.cz + k * k * o.tz); }
export function draw(G, dt) {
  if (!ensure(G)) return; const t = G.t, m = F.mesh; let n = 0;
  const put = (o, x, y, z, q, sx, sy, sz, gl, al, ar) => { P.set(x, y, z); S.set(sx, sy, sz); M.compose(P, q, S); m.setMatrixAt(n, M); aCell.setXY(n, o.cell % 4, Math.floor(o.cell / 4)); aState.setXYZ(n, gl, al, ar); n++; };
  for (const o of F.items) {
    if (o.st === FREE) continue; const a = t - o.t0;
    if (o.st === GATE) {
      if (a < 0) continue; gatePos(o, G);
      if (!o.snd) { o.snd = 1; if (o.order < 9 || o.order % 3 === 0) G.sfx?.('err-ding', { pos: o, vol: .5, rate: .82 + o.order * .028 }); }
      const k = Math.min(1, a / .16), s = Math.max(.02, back(k)); put(o, o.x, o.y, o.z, o.q, s, s * Math.min(1, k * 1.4), 1, .34 + Math.exp(-a * 7) * 2.2, 0, 0);
    } else if (o.st === FLY || o.st === SLAM) {
      const k0 = clamp(a / o.dur, 0, 1), aim = clamp(a / .13, 0, 1);
      if (o.st === SLAM) { const hang = .42, k = k0 < hang ? 0 : Math.pow((k0 - hang) / (1 - hang), 2.4), pop = o.big * back(Math.min(1, a / .2)); flyAt(o, k, V1); V1.y = o.fy + (o.ty - o.fy) * k; Q1.copy(o.qa).slerp(o.qb, Math.min(1, k * 2.2)); o.x = V1.x; o.y = V1.y; o.z = V1.z; put(o, V1.x, V1.y, V1.z, Q1, pop, pop, 1.6, .7, .5 + .5 * Math.sin(a * 40), .6); continue; }
      const k = Math.pow(k0, 1.75); flyAt(o, k, V1); flyAt(o, Math.min(1, k + .02), V2); V2.sub(V1); if (V2.lengthSq() < 1e-6) V2.set(0, -1, 0); V2.normalize();
      Q1.setFromUnitVectors(CORNER, V2); Q2.setFromAxisAngle(V2, o.spin * a); Q1.premultiply(Q2); Q2.copy(o.qa).slerp(Q1, aim); if (k0 > .86) Q2.slerp(o.qb, (k0 - .86) / .14);
      o.x = V1.x; o.y = V1.y; o.z = V1.z; put(o, V1.x, V1.y, V1.z, Q2, 1, 1, 1, .85, .75, 0);
      for (let j = 1; j <= GHOSTS; j++) { const kk = Math.pow(clamp((a - j * .036) / o.dur, 0, 1), 1.75); if (kk <= 0) break; flyAt(o, kk, V1); const s = 1 - j * .17; put(o, V1.x, V1.y, V1.z, Q2, s, s, .6, .5 - j * .12, .3, 0); }
    } else if (o.st === STUCK || o.st === ARMED) {
      const th = Math.exp(-a * 6.5) * .2 * Math.sin(a * 42) * (o.st === STUCK ? 1 : 0); Q1.copy(o.q); if (th) { E.set(0, 0, th); Q2.setFromEuler(E); Q1.multiply(Q2); }
      o.glow = .22 + Math.exp(-a * 5) * 1.6;
      if (o.st === STUCK) put(o, o.x, o.y, o.z, Q1, 1, 1, 1, o.glow, 0, .28 + .22 * Math.sin(t * 5 + o.i));
      else { const k = clamp(a / o.dur, 0, 1), bl = Math.sin(a * (18 + 40 * k)) > 0 ? 1 : .15, s = 1 + k * k * .22; put(o, o.x + rnd(-.03, .03) * k, o.y + k * .12, o.z + rnd(-.03, .03) * k, Q1, s, s, 1 + k, .35 + k * .45, bl * (.4 + k * .6), 1.5 * bl); }
    } else if (o.st === CLOSE) { const k = clamp(a / o.dur, 0, 1); if (k >= 1) { o.st = FREE; continue; } const s = o.big; put(o, o.x, o.y, o.z, o.q, s * (1 - k * k), s * Math.max(.02, 1 - k * 1.6), 1, .5 + k * 2, 0, 0); }
  }
  if (!n) { M.makeScale(0, 0, 0); m.setMatrixAt(0, M); n = 1; }
  m.count = n; m.instanceMatrix.needsUpdate = true; aCell.needsUpdate = true; aState.needsUpdate = true;
  let c = 0; Q1.identity();
  for (let i = 0; i < NPIX; i++) {
    if (pixL[i] > 0) {
      pixL[i] -= dt; const j = i * 3; pixV[j + 1] -= 15 * dt; pixP[j] += pixV[j] * dt; pixP[j + 1] += pixV[j + 1] * dt; pixP[j + 2] += pixV[j + 2] * dt;
      if (pixP[j + 1] < .06) { pixP[j + 1] = .06; pixV[j + 1] *= -.32; pixV[j] *= .7; pixV[j + 2] *= .7; }
      const s = pixS[i] * Math.min(1, Math.max(0, pixL[i]) * 3.5); P.set(pixP[j], pixP[j + 1], pixP[j + 2]); S.set(s, s, s); M.compose(P, Q1, S); F.pix.setMatrixAt(i, M); c = i + 1;
    } else if (pixS[i] > 0) { pixS[i] = 0; M.makeScale(0, 0, 0); F.pix.setMatrixAt(i, M); c = i + 1; }
    else c = Math.max(c, 0);
  }
  F.pix.visible = c > 0 || (F.warm = (F.warm || 0) + 1) < 8; if (c) F.pix.instanceMatrix.needsUpdate = true;
}

const WIND = ['You have some notifications.', 'A few things popped up.'];
const LAST = ['Are you sure?'];

const def = {
  id: 'popups', name: 'POP-UP STORM', phase: 1, btn: 'range', dir: 'n', cd: 6.5,
  desc: 'Two dozen error messages, all of them for you. What misses stays open: press again and he clicks OK on every one.',
  tip: 'Catches ROLLERS (second beat lands where the roll ends) and healers far away. Hold for eleven more.',
  *run(G, b, A) {
    const aim = () => A.target?.pos || A.fwd(6), hx = (G.arena?.hx ?? 18) - .7, hz = (G.arena?.hz ?? 13) - .7;
    F.hydra = 0; F.def = def; if (F.t > G.t + .5 || F.t < G.t - 1) F.t = G.t;
    const gate = openGate(G, 25, .78);
    A.track(2.4); A.pose('summonR', .4); G.cam?.frame?.({ dist: 1.5, height: .7, fov: 4 }, 1.5, { in: .4, out: .6 });
    if (A.rand() < .5) A.say(WIND[Math.floor(A.rand() * WIND.length)]);
    let more = 0;
    // broken off while he winds up (a feint, or knocked out of it): the windows round his back close, else they followed him for the rest of the fight
    let up = false;
    try { yield* A.windup(.82, { max: 1.15, onHold: k => { while (more < Math.floor(k * 11)) { more++; moreGate(G, 0); A.shake(.05, .1); } } }); up = true; }
    finally { if (!up) { for (const o of gate.list) if (o.st === GATE) shut(G, o, 3); if (F.gate === gate) F.gate = null; } }
    const stock = gate.list.filter(o => o.st === GATE).sort((p, q) => q.order - p.order); if (F.gate === gate) F.gate = null; let sent = 0;
    // one dialog on its way: what you see on the floor is what the employee sees
    const fire = (x, z, late, dur, dmg, why, r = .98) => {
      const o = stock[sent++]; if (!o || o.st !== GATE) return; x = clamp(x, -hx, hx); z = clamp(z, -hz, hz);
      launch(G, o, x, z, dur, late); const loud = sent % 2;
      A.strike({ shape: 'circle', at: { x, z }, r, delay: dur + late, dmg, kb: 3, fx: sent % 3 ? false : 'impact', group: 'storm', gap: .45, why, breaks: sent % 4 === 0, onImpact: () => { land(G, o); A.sfx('popup-stick', { pos: o, vol: loud ? .75 : .45, rate: rnd(.88, 1.2) }); } });
    };
    // the question from above
    const ask = () => {
          const o = take(), q = A.predict(.3); q.x = clamp(q.x, -hx, hx); q.z = clamp(q.z, -hz, hz);
      if (A.rand() < .4) A.say(LAST[Math.floor(A.rand() * LAST.length)]);
      if (o) drop(G, o, q.x, q.z, .78, 2.15, true); A.sfx('err-big', { vol: .9 });
      A.strike({ shape: 'circle', at: q, r: 2, delay: .78, dmg: 20, kb: 7, fx: 'slam', sfx: 'stamp-slam', breaks: true, why: 'GREEDY', onImpact: () => { if (o) land(G, o); G.shake?.(.5, .35); } });
    };
    // three beats, each with one job. They go on by themselves: he's already rolling again
    const full = A.held > 1.02;
    A.fork(function* () {
      // held to the very end: no salvos. All of them wind inward round you, one after the other, and stay standing: the way out is through a gap, early
      if (full) {
        const c = A.predict(.2), n = stock.length, w = A.rand() < .5 ? -1 : 1; let a = A.rand() * 6.28;
        for (let i = 0; i < n; i++) { const r = .7 + 5.9 * Math.pow(1 - i / n, .85); fire(c.x + Math.sin(a) * r, c.z + Math.cos(a) * r, i * .05, .46, 10, 'NOWHERE TO GO', .95); a += w * Math.min(.95, 1.8 / r); }
        yield n * .05 - .1; ask(); yield 1.3; return;
      }
      // 1: where you are
      let p = aim(), px = p.x, pz = p.z; const a0 = A.rand() * 6.28;
      fire(px, pz, 0, .46, 13); for (let i = 0; i < 6; i++) { const a = a0 + i * 1.047; fire(px + Math.sin(a) * 2.15, pz + Math.cos(a) * 2.15, .03 + i * .03, .46, 13); }
      yield .17;
      // 2: where a roll AWAY ends (behind you, seen from him). It's on the floor before you have to roll: the way out is towards him
      { const q = A.predict(.44); p = aim(); let vx = q.x - p.x, vz = q.z - p.z, l = Math.hypot(vx, vz), ax = p.x - b.pos.x, az = p.z - b.pos.z; const al = Math.hypot(ax, az) || 1; ax /= al; az /= al;
        const mv = l > .8; if (mv) { vx /= l; vz /= l; } l = 4.2;
        if (mv && vx * ax + vz * az > .15) { l = clamp(Math.hypot(q.x - p.x, q.z - p.z), 3.2, 4.4); } else { const y = Math.atan2(ax, az) + (A.rand() - .5) * .7; vx = Math.sin(y); vz = Math.cos(y); }
        const cx = p.x + vx * l, cz = p.z + vz * l; fire(cx, cz, 0, .66, 13, 'ROLLED AWAY');
        for (let i = 0; i < 6; i++) { const a = a0 + i * 1.047; fire(cx + Math.sin(a) * 2.2, cz + Math.cos(a) * 2.2, .02 + i * .02, .66, 13, 'ROLLED AWAY'); } }
      yield .8;
      // 3: the ring shuts
      p = aim(); px = p.x; pz = p.z; const q3 = A.predict(.22), n = Math.min(10, stock.length - sent - 1), a1 = A.rand() * 6.28;
      fire(q3.x, q3.z, .06, .5, 12, 'PANIC ROLL', 1.1);
      for (let i = 0; i < n; i++) { const a = a1 + i / n * 6.283; fire(px + Math.sin(a) * 3.15, pz + Math.cos(a) * 3.15, i * .022, .5, 12, 'PANIC ROLL'); }
      // held: the extra ones go far out, for whoever is drinking coffee over there
      for (let i = 0; sent < stock.length; i++) { const a = i * 2.4 + a1, r = 5 + (i % 3) * 1.3; fire(px + Math.sin(a) * r, pz + Math.cos(a) * r, .16 + i * .045, .5, 13, undefined, 1.05); }
      yield .14;
      ask();
      yield 1.2; for (const s of stock) if (s.st === GATE) shut(G, s, 3);
    });
    A.track(1.2); A.pose('throwR', .13); A.sfx('whoosh-mid', { vol: .9 }); A.shake(.16, .2);
    yield .2; A.pose('throwL', .13); A.sfx('whoosh-mid', { vol: 1, rate: 1.12 }); A.shake(.2, .2);
    yield .77; A.pose('cast', .14); A.sfx('whoosh-heavy', {}); A.shake(.26, .25);
    yield full ? .8 : .34; A.track(0); A.recover(); A.pose(A.rand() < .4 ? 'glasses' : 'slump', .3);
    yield 1.36;
  },
};
export default def;
