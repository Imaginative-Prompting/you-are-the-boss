// REMOTE (slot 11): the telepresence robot and the live webcam picture on its tablet. Owner: s64.
// buildRobot(rig) hides the human mesh, keeps the joints and hangs the robot on them.
// drawWebcam(ctx,w,h,t,s) is the same picture for the tablet and for the tile in the meeting.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
export const NET = { ok: 0x35ffa0, warn: 0xffc02e, bad: 0xff3344, fake: 0x35ffa0 };

/* ------------------------------------------------------------------ webcam picture */
export function drawWebcam(c, w, h, t, s = {}) {
  const mood = s.mood || 'calm', fx = s.freezeT != null ? s.freezeT : t;       // a frozen picture keeps its time
  c.save(); c.scale(w / 320, h / 240); c.lineCap = 'round'; c.lineJoin = 'round';
  // the room at home: dusk window, LED strip, shelf
  let g = c.createLinearGradient(0, 0, 320, 240); g.addColorStop(0, '#2a1c4a'); g.addColorStop(.6, '#141428'); g.addColorStop(1, '#090b14');
  c.fillStyle = g; c.fillRect(0, 0, 320, 240);
  g = c.createRadialGradient(40, 40, 4, 40, 40, 170); g.addColorStop(0, 'rgba(255,60,170,.55)'); g.addColorStop(1, 'rgba(255,60,170,0)'); c.fillStyle = g; c.fillRect(0, 0, 320, 240);
  g = c.createRadialGradient(300, 60, 4, 300, 60, 160); g.addColorStop(0, 'rgba(40,190,255,.5)'); g.addColorStop(1, 'rgba(40,190,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 320, 240);
  c.fillStyle = '#0c0a18'; c.fillRect(14, 58, 74, 5); c.fillRect(14, 104, 74, 5);
  const cup = (x, y, k) => { c.fillStyle = '#e8b84a'; c.beginPath(); c.moveTo(x - 7 * k, y - 18 * k); c.lineTo(x + 7 * k, y - 18 * k); c.lineTo(x + 3 * k, y - 7 * k); c.lineTo(x - 3 * k, y - 7 * k); c.fill(); c.fillRect(x - 1.5 * k, y - 8 * k, 3 * k, 5 * k); c.fillRect(x - 5 * k, y - 3 * k, 10 * k, 3 * k); };
  cup(28, 58, 1); cup(48, 58, .8); cup(70, 58, 1.15);
  ['#d8475a', '#3f9be0', '#e6e0cf', '#5cc08a', '#d8a03f', '#7a5bd0'].forEach((k, i) => { c.fillStyle = k; c.fillRect(20 + i * 9, 78 + (i % 2) * 4, 7, 26 - (i % 2) * 4); });
  c.fillStyle = '#152238'; c.fillRect(236, 26, 66, 58); g = c.createLinearGradient(0, 26, 0, 84); g.addColorStop(0, '#5a6fb8'); g.addColorStop(1, '#ffae7a'); c.fillStyle = g; c.fillRect(239, 29, 60, 52); c.fillStyle = '#152238'; c.fillRect(267, 26, 4, 58); c.fillRect(236, 52, 66, 4);
  // the person
  const sway = Math.sin(fx * 1.7) * 2.2 + (mood === 'focus' ? Math.sin(fx * 9) * .8 : 0), lean = mood === 'focus' || mood === 'panic' ? 7 : 0, jolt = mood === 'hurt' ? Math.sin(fx * 46) * 6 : 0;
  const hx = 160 + sway + jolt, hy = 104 + lean + (mood === 'laugh' ? Math.abs(Math.sin(fx * 13)) * -7 : 0);
  // gaming chair wings
  c.fillStyle = '#b3122e'; c.beginPath(); c.roundRect(94, 74, 132, 170, 30); c.fill(); c.fillStyle = '#17131f'; c.beginPath(); c.roundRect(110, 78, 100, 166, 24); c.fill();
  // shoulders: shirt and tie on top (nobody asks about below)
  c.fillStyle = '#dfe8f5'; c.beginPath(); c.moveTo(70, 244); c.quadraticCurveTo(76, 182, 128, 170); c.lineTo(192, 170); c.quadraticCurveTo(246, 182, 252, 244); c.fill();
  c.fillStyle = 'rgba(70,90,150,.25)'; c.beginPath(); c.moveTo(70, 244); c.quadraticCurveTo(76, 182, 128, 170); c.lineTo(140, 244); c.fill();
  c.fillStyle = '#c98f6b'; c.fillRect(hx - 15, hy + 34, 30, 34);
  c.fillStyle = '#f5f9ff'; c.beginPath(); c.moveTo(134, 168); c.lineTo(160, 192); c.lineTo(186, 168); c.lineTo(180, 160); c.lineTo(160, 180); c.lineTo(140, 160); c.fill();
  c.fillStyle = '#1f8f6b'; c.beginPath(); c.moveTo(153, 184); c.lineTo(167, 184); c.lineTo(172, 240); c.lineTo(148, 240); c.fill();
  // head
  g = c.createLinearGradient(hx - 40, 0, hx + 40, 0); g.addColorStop(0, '#e48d86'); g.addColorStop(.45, '#d9a07c'); g.addColorStop(1, '#8fb0c4'); c.fillStyle = g;
  c.beginPath(); c.ellipse(hx, hy, 37, 46, 0, 0, TAU); c.fill();
  c.fillStyle = '#3a241b'; c.beginPath(); c.moveTo(hx - 37, hy + 6); c.quadraticCurveTo(hx - 36, hy + 54, hx, hy + 56); c.quadraticCurveTo(hx + 36, hy + 54, hx + 37, hy + 6); c.quadraticCurveTo(hx + 24, hy + 22, hx, hy + 20); c.quadraticCurveTo(hx - 24, hy + 22, hx - 37, hy + 6); c.fill();
  c.beginPath(); c.ellipse(hx, hy - 34, 39, 25, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(hx + 4, hy - 62, 15, 13, 0, 0, TAU); c.fill();
  // brows and glasses with the fight reflected in them
  const br = mood === 'focus' || mood === 'panic' ? 5 : mood === 'smirk' ? -4 : mood === 'laugh' ? -6 : 0;
  c.strokeStyle = '#2b1911'; c.lineWidth = 5; c.beginPath(); c.moveTo(hx - 27, hy - 17 - br * .4); c.lineTo(hx - 9, hy - 16 + br * .6); c.moveTo(hx + 9, hy - 16 + (mood === 'smirk' ? -5 : br * .6)); c.lineTo(hx + 27, hy - 17 - br * .4); c.stroke();
  const fl = .55 + .25 * Math.sin(fx * 7.3) + .2 * Math.sin(fx * 17);
  for (const sx of [-1, 1]) { c.fillStyle = '#f3efe6'; c.beginPath(); c.ellipse(hx + sx * 17, hy - 4, 9, mood === 'laugh' ? 2.5 : mood === 'panic' ? 9 : 6, 0, 0, TAU); c.fill(); if (mood !== 'laugh') { c.fillStyle = '#17202e'; c.beginPath(); c.arc(hx + sx * 17 + Math.sin(fx * 2.3) * 3, hy - 3, 3.6, 0, TAU); c.fill(); } c.fillStyle = `rgba(90,220,255,${.16 + fl * .26})`; c.beginPath(); c.roundRect(hx + sx * 17 - 14, hy - 15, 28, 21, 6); c.fill(); c.strokeStyle = '#11131c'; c.lineWidth = 3.4; c.stroke(); c.fillStyle = `rgba(255,255,255,${.25 + fl * .4})`; c.fillRect(hx + sx * 17 - 10, hy - 12, 9, 3); }
  c.beginPath(); c.moveTo(hx - 4, hy - 8); c.lineTo(hx + 4, hy - 8); c.stroke();
  c.fillStyle = '#b9785a'; c.beginPath(); c.ellipse(hx, hy + 10, 6, 8, 0, 0, TAU); c.fill();
  // mouth
  c.fillStyle = '#4b1418'; c.beginPath();
  if (mood === 'laugh') c.ellipse(hx, hy + 32, 15, 10, 0, 0, TAU); else if (mood === 'hurt' || mood === 'panic') c.ellipse(hx, hy + 33, 9, 8, 0, 0, TAU); else if (mood === 'smirk') { c.moveTo(hx - 12, hy + 31); c.quadraticCurveTo(hx + 4, hy + 40, hx + 17, hy + 25); c.quadraticCurveTo(hx + 4, hy + 33, hx - 12, hy + 31); } else c.ellipse(hx, hy + 31, s.talk ? 8 : 10, s.talk ? 2 + 5 * Math.abs(Math.sin(fx * 14)) : 2, 0, 0, TAU);
  c.fill();
  // headset with a lit mic
  c.strokeStyle = '#0d0f17'; c.lineWidth = 9; c.beginPath(); c.arc(hx, hy - 10, 47, Math.PI * 1.06, Math.PI * 1.94); c.stroke();
  for (const sx of [-1, 1]) { c.fillStyle = '#12141f'; c.beginPath(); c.roundRect(hx + sx * 42 - 9, hy - 18, 18, 36, 8); c.fill(); c.fillStyle = '#2ff0c8'; c.fillRect(hx + sx * 47 - 1.5, hy - 8, 3, 17); }
  c.strokeStyle = '#12141f'; c.lineWidth = 4; c.beginPath(); c.moveTo(hx - 42, hy + 14); c.quadraticCurveTo(hx - 38, hy + 44, hx - 17, hy + 40); c.stroke(); c.fillStyle = s.mute ? '#ff3b4d' : '#2ff0c8'; c.beginPath(); c.arc(hx - 15, hy + 40, 4.5, 0, TAU); c.fill();
  // the controller: this is a person with a pad, that's the whole secret
  const py = 214 + Math.sin(fx * 3.1) * 2 + (mood === 'hurt' ? jolt : 0), tilt = Math.sin(fx * 2.2) * .09 + (mood === 'focus' ? Math.sin(fx * 8) * .06 : 0);
  c.save(); c.translate(160, py); c.rotate(tilt); c.fillStyle = '#0c0e16'; c.beginPath(); c.moveTo(-58, 30); c.quadraticCurveTo(-64, -20, -36, -22); c.lineTo(36, -22); c.quadraticCurveTo(64, -20, 58, 30); c.lineTo(30, 12); c.lineTo(-30, 12); c.fill();
  c.fillStyle = '#20263a'; c.fillRect(-14, -16, 28, 13); const press = i => Math.sin(fx * (9 + i * 3.7) + i * 2) > .55 && mood !== 'calm';
  [['#ff5566', 40, -6], ['#4fd06a', 32, 2], ['#4aa3ff', 24, -6], ['#ffd24a', 32, -14]].forEach((b, i) => { c.fillStyle = press(i) ? '#fff' : b[0]; c.beginPath(); c.arc(b[1], b[2], press(i) ? 5 : 4, 0, TAU); c.fill(); });
  c.fillStyle = '#d9a07c'; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * 50, 4, 15, 20, sx * -.35, 0, TAU); c.fill(); c.beginPath(); c.ellipse(sx * 33 + Math.sin(fx * 11 + sx) * 4, -3 + Math.cos(fx * 9 + sx) * 3, 12, 6, sx * -.5, 0, TAU); c.fill(); }
  c.restore();
  // the cat. it does this every day at this time.
  if (s.cat > 0 && s.cat < 1) {
    const cx = lerp(-90, 410, s.cat), cy = 196 + Math.sin(s.cat * 40) * 3; c.fillStyle = '#e08a35';
    c.beginPath(); c.ellipse(cx, cy, 58, 27, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(cx + 58, cy - 20, 23, 0, TAU); c.fill(); c.beginPath(); c.moveTo(cx + 40, cy - 34); c.lineTo(cx + 44, cy - 56); c.lineTo(cx + 57, cy - 41); c.moveTo(cx + 60, cy - 42); c.lineTo(cx + 74, cy - 57); c.lineTo(cx + 78, cy - 34); c.fill();
    c.strokeStyle = '#e08a35'; c.lineWidth = 13; c.beginPath(); c.moveTo(cx - 52, cy - 6); c.bezierCurveTo(cx - 100, cy - 20, cx - 66, cy - 90, cx - 96 + Math.sin(t * 6) * 9, cy - 116); c.stroke();
    c.strokeStyle = '#b5631d'; c.lineWidth = 5; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(cx + i * 17, cy - 25); c.lineTo(cx + i * 17 + 4, cy - 8); c.stroke(); }
    c.fillStyle = '#16240f'; c.beginPath(); c.arc(cx + 66, cy - 23, 3.6, 0, TAU); c.arc(cx + 51, cy - 23, 3.6, 0, TAU); c.fill(); c.fillStyle = '#ff9aa8'; c.fillRect(cx + 57, cy - 16, 5, 3);
  }
  // webcam vignette and grain
  g = c.createRadialGradient(160, 110, 70, 160, 120, 210); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,10,.6)'); c.fillStyle = g; c.fillRect(0, 0, 320, 240);
  c.restore();
}

/* pixel mush + "Reconnecting" on top of a frozen picture */
function drawFreeze(c, w, h, t, s, tmp) {
  if (tmp) { const tc = tmp.getContext('2d'); tc.drawImage(c.canvas, 0, 0, 26, 20); c.imageSmoothingEnabled = false; c.drawImage(tmp, 0, 0, 26, 20, 0, 0, w, h); c.imageSmoothingEnabled = true; }
  c.fillStyle = 'rgba(8,10,20,.45)'; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h * .42);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.fillStyle = `rgba(255,255,255,${.2 + .8 * ((i / 8 + 1 - (t * 1.3) % 1) % 1)})`; c.beginPath(); c.arc(Math.cos(a) * h * .15, Math.sin(a) * h * .15, h * .032, 0, TAU); c.fill(); }
  c.fillStyle = '#fff'; c.font = `600 ${h * .115 | 0}px "Segoe UI",system-ui,sans-serif`; c.textAlign = 'center'; c.fillText('Reconnecting…', 0, h * .38); c.restore();
}

/* ------------------------------------------------------------------ geometry helpers */
const hexCol = {}; const col = h => hexCol[h] || (hexCol[h] = new THREE.Color(h));
function tint(geo, color) { geo = geo.index ? geo.toNonIndexed() : geo; const n = geo.attributes.position.count, a = new Float32Array(n * 3), k = col(color); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (geo.attributes.uv1) geo.deleteAttribute('uv1'); return geo; }
// surface: metalness and roughness per vertex, so shell, chrome and rubber share one material and one draw call
function surf(list, metal, rough) { for (const g of list) { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = metal; a[i * 2 + 1] = rough; } g.setAttribute('mr', new THREE.BufferAttribute(a, 2)); } return list; }
let BODY = null;
function bodyMat() {
  if (BODY) return BODY; BODY = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: 0, envMapIntensity: 1.1 });
  BODY.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mr; varying vec2 vMr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMr = mr;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMr;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMr.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMr.x;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>');
  };
  BODY.customProgramCacheKey = () => 'remoteBody'; return BODY;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S1));
const box = (w, h, d, r = .015) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
const tor = (r, t, a = 10, b = 36, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
const sph = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);

function label(lines, w, h, bg, fg, font) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font;
  lines.forEach((l, i) => c.fillText(l, w / 2, h * (i + .5) / lines.length)); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}

/* ------------------------------------------------------------------ the robot */
export function buildRobot(rig, opts = {}) {
  const J = rig.j, root = rig.root;
  // hide the person but not the joints: layers don't inherit, visible does
  const hide = () => root.traverse(o => { if ((o.isMesh || o.isSkinnedMesh || o.isLine || o.isPoints) && !o.userData.robot) { o.layers.mask = 0; o.castShadow = false; } });
  hide();

  const matShell = { m: .04, r: .27 }, matMetal = { m: .95, r: .2 }, matRub = { m: 0, r: .82 }, bins = new Map();
  const matLed = new THREE.MeshBasicMaterial({ color: NET.ok });
  const matRing = new THREE.MeshBasicMaterial({ color: 0xfff1d6 });
  const flash = { v: 0 };
  const mesh = (list, mat, parent, shadow = true, solo = false) => {
    if (!mat.isMaterial) { surf(list, mat.m, mat.r); if (!solo) { bins.set(parent, (bins.get(parent) || []).concat(list)); return null; } mat = bodyMat(); }
    const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = shadow; m.receiveShadow = shadow; m.userData.robot = true; parent.add(m); return m; };
  const WH = 0xeef1f6, GR = 0x2a2f3b, DK = 0x14161d, OR = 0xff6a1a, CH = 0xd4dae4, TE = 0x18b48c;

  /* base: self-balancing wheels. child of the root, it never leaves the floor */
  const base = new THREE.Group(); root.add(base);
  mesh([tint(at(box(.40, .20, .36, .08), 0, .24, 0), WH), tint(at(box(.42, .05, .38, .02), 0, .155, 0), GR), tint(at(cyl(.075, .11, .12, 20), 0, .38, 0), WH), tint(at(box(.18, .05, .02, .01), 0, .28, .18), DK), tint(at(box(.10, .10, .025, .01), 0, .25, -.185), GR), tint(at(box(.03, .10, .01, .004), -.13, .345, .05, -1.57), OR), tint(at(box(.03, .10, .01, .004), .13, .345, .05, -1.57), OR)], matShell, base);
  const wheels = [];
  for (const sx of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sx * .265, .215, 0); base.add(w); wheels.push(w);
    mesh([tint(at(tor(.17, .046, 12, 36), 0, 0, 0, 0, Math.PI / 2), DK), ...Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU; return tint(at(box(.075, .022, .04, .004), 0, Math.cos(a) * .205, Math.sin(a) * .205, a), DK); })], matRub, w);
    mesh([tint(at(cyl(.05, .05, .09, 16), 0, 0, 0, 0, 0, Math.PI / 2), OR), ...Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU; return tint(at(box(.022, .15, .026, .006), 0, Math.cos(a) * .085, Math.sin(a) * .085, a), CH); })], matMetal, w);
    mesh([at(tor(.128, .008, 6, 32), sx * .035, 0, 0, 0, Math.PI / 2)].map(g => g.index ? g.toNonIndexed() : g), matLed, w, false);
  }
  mesh([at(box(.30, .014, .012, .004), 0, .20, .186), at(box(.30, .014, .012, .004), 0, .20, -.186)], matLed, base, false);

  /* telescope pole: two tubes stretched every frame between base and chest */
  const poleA = mesh([tint(cyl(.032, .036, 1, 16), CH)], matMetal, root, true, true), poleB = mesh([tint(cyl(.021, .021, 1, 14), CH)], matMetal, root, true, true), collar = mesh([tint(cyl(.045, .045, .05, 16), OR)], matShell, root, false, true);

  /* chest: battery, badge, clip-on tie */
  const chest = J.chest || J.spine || J.hips, torso = new THREE.Group(); chest.add(torso);
  mesh([tint(at(box(.34, .30, .17, .06), 0, .05, 0), WH), tint(at(box(.26, .05, .175, .02), 0, -.09, 0), GR), tint(at(box(.22, .24, .09, .02), 0, .05, -.115), GR), tint(at(box(.23, .03, .095, .01), 0, .10, -.116), OR), tint(at(cyl(.05, .065, .08, 18), 0, .235, 0), GR), tint(at(sph(.075), -.215, .13, 0), OR), tint(at(sph(.075), .215, .13, 0), OR)], matShell, torso);
  mesh([tint(at(box(.05, .035, .022, .008), 0, .185, .088), TE), tint(at(box(.062, .24, .014, .006), 0, .05, .098, -.06), TE), tint(at(cyl(.045, .001, .05, 4), 0, -.085, .107, 0, Math.PI / 4), TE)], matRub, torso);
  const boltG = mergeGeometries([0, 1, 2, 3].map(i => at(box(.036, .02, .012, .004), -.066 + i * .044, .02, -.163))), boltN = boltG.attributes.position.count / 4 | 0; const bolts = new THREE.Mesh(boltG, new THREE.MeshBasicMaterial({ color: NET.ok })); bolts.userData.robot = true; torso.add(bolts);
  const hasDoc = typeof document !== 'undefined';
  if (hasDoc) {
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(.12, .075), new THREE.MeshStandardMaterial({ map: label(['HELLO my name is', 'REMOTE'], 256, 160, '#fdfdfd', '#c4182e', '800 34px "Segoe UI",sans-serif'), roughness: .5 })); badge.position.set(.095, .10, .0875); badge.rotation.z = -.07; badge.userData.robot = true; torso.add(badge);
    const stick = new THREE.Mesh(new THREE.PlaneGeometry(.17, .06), new THREE.MeshStandardMaterial({ map: label(['PROPERTY OF I.T.', 'DO NOT RIDE'], 256, 90, '#ffd23a', '#15161c', '800 27px "Segoe UI",sans-serif'), roughness: .6 })); stick.position.set(0, .16, -.1615); stick.rotation.y = Math.PI; stick.userData.robot = true; torso.add(stick);
  }
  // rabbit ears, because the reception is that bad
  const ears = [-1, 1].map(sx => { const p = new THREE.Group(); p.position.set(sx * .07, .17, -.13); p.rotation.z = -sx * .5; torso.add(p); mesh([tint(at(cyl(.005, .007, .42, 8), 0, .21, 0), CH), tint(at(sph(.014, 10, 8), 0, .43, 0), OR)], matMetal, p); return p; });

  /* arms on the shared joints */
  const arms = [['shR', 'elR', 'handR'], ['shL', 'elL', 'handL']];
  for (const [a, f, h] of arms) {
    const A = J[a], F = J[f], H = J[h]; if (!A || !F || !H) continue;
    const seg = (from, toV, r, c) => { const L = Math.max(.05, toV.length()), G1 = from; mesh([tint(at(box(r * 2.1, L * .74, r * 2.3, r * .7), 0, -L * .5, 0), c), tint(at(box(r * 2.2, .03, r * 2.4, .01), 0, -L * .78, 0), OR)], matShell, G1); mesh([tint(at(cyl(r * .55, r * .55, L, 12), 0, -L / 2, 0), CH), tint(at(cyl(r * .95, r * .95, r * 2.7, 18), 0, -L, 0, 0, 0, Math.PI / 2), GR)], matMetal, G1); };
    seg(A, F.position, .045, WH); seg(F, H.position, .038, WH);
    mesh([tint(at(box(.07, .06, .085, .015), 0, -.02, 0), GR), tint(at(box(.02, .09, .022, .006), .03, -.075, .025, .25), CH), tint(at(box(.02, .09, .022, .006), -.03, -.075, .025, .25), CH), tint(at(box(.024, .08, .022, .006), 0, -.07, -.035, -.3), CH)], matMetal, H);
  }

  /* tablet head */
  const headJ = J.head || J.neck || chest, head = new THREE.Group(); headJ.add(head); head.position.y = opts.headY != null ? opts.headY : .12;
  mesh([tint(at(box(.54, .40, .035, .03), 0, 0, 0), DK), tint(at(box(.50, .36, .02, .02), 0, 0, -.022), WH), tint(at(cyl(.016, .02, .16, 12), 0, -.24, -.02), CH), tint(at(box(.10, .06, .05, .015), 0, -.17, -.03), OR), tint(at(cyl(.014, .014, .02, 14), 0, .183, .016, Math.PI / 2), 0x0a2038)], matShell, head);
  const rim = mesh([at(box(.545, .008, .038, .003), 0, .203, 0), at(box(.545, .008, .038, .003), 0, -.203, 0), at(box(.008, .40, .038, .003), .273, 0, 0), at(box(.008, .40, .038, .003), -.273, 0, 0)], matLed, head, false);
  let cv, c2, tmp, tex, scr, sign, sc, stex;
  if (hasDoc) {
    cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; c2 = cv.getContext('2d'); tmp = document.createElement('canvas'); tmp.width = 26; tmp.height = 20;
    tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    scr = new THREE.Mesh(new THREE.PlaneGeometry(.50, .355), new THREE.MeshBasicMaterial({ map: tex })); scr.position.z = .0195; scr.userData.robot = true; head.add(scr);
    // the back of the tablet: what the camera behind... the boss sees when it runs away
    const back = new THREE.Mesh(new THREE.PlaneGeometry(.30, .12), new THREE.MeshStandardMaterial({ map: label(['MY OTHER BODY', 'IS A BODY'], 256, 104, '#f2f4f8', '#ff6a1a', '900 32px "Segoe UI",sans-serif'), roughness: .5 })); back.position.set(0, .06, -.0335); back.rotation.y = Math.PI; back.userData.robot = true; head.add(back);
    // signal bars over the head: they tell the truth
    const sg = document.createElement('canvas'); sg.width = 256; sg.height = 128; sc = sg.getContext('2d'); stex = new THREE.CanvasTexture(sg); stex.colorSpace = THREE.SRGBColorSpace;
    sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: stex, transparent: true, depthWrite: false })); sign.scale.set(.95, .475, 1); sign.position.set(0, .52, 0); head.add(sign);
  }

  /* the ring light: a glaive. two metres of tripod with a sun on the end */
  const weapon = new THREE.Group(); (rig.gripR || J.handR || chest).add(weapon);
  mesh([tint(at(cyl(.017, .02, 1.75, 14), 0, .42, 0), GR), tint(at(cyl(.024, .024, .16, 14), 0, .0, 0), OR), tint(at(cyl(.026, .026, .05, 14), 0, .62, 0), OR), tint(at(cyl(.026, .026, .05, 14), 0, 1.26, 0), CH)], matMetal, weapon);
  mesh([0, 1, 2].map(i => tint(at(box(.02, .34, .02, .006), Math.sin(i / 3 * TAU) * .07, -.55, Math.cos(i / 3 * TAU) * .07, Math.cos(i / 3 * TAU) * -.35, 0, Math.sin(i / 3 * TAU) * .35), DK)), matShell, weapon);
  const ringG = new THREE.Group(); ringG.position.y = 1.62; weapon.add(ringG);
  mesh([tint(at(tor(.30, .040, 12, 48), 0, 0, -.012), DK), tint(at(box(.05, .11, .02, .006), 0, -.33, 0), GR), tint(at(box(.075, .125, .016, .008), 0, 0, 0), DK)], matShell, ringG);
  mesh([at(tor(.30, .031, 10, 48), 0, 0, .014), at(tor(.30, .024, 8, 48), 0, 0, -.034)], matRing, ringG, false);
  mesh([tint(at(box(.012, .22, .012, .003), 0, .15, 0), CH)], matMetal, ringG);
  const tip = new THREE.Object3D(); tip.position.y = 1.95; weapon.add(tip); const mid = new THREE.Object3D(); mid.position.y = 1.2; weapon.add(mid);
  let halo; if (hasDoc) { const hc = document.createElement('canvas'); hc.width = hc.height = 128; const h = hc.getContext('2d'), g = h.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,205,.85)'); g.addColorStop(.35, 'rgba(255,214,150,.32)'); g.addColorStop(1, 'rgba(255,190,120,0)'); h.fillStyle = g; h.fillRect(0, 0, 128, 128); halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55 })); halo.scale.setScalar(1.05); ringG.add(halo); }

  const big = new Set([base, torso, head, weapon, ringG, ...wheels]);
  for (const [p, l] of bins) { const m = new THREE.Mesh(mergeGeometries(l), bodyMat()); m.castShadow = big.has(p); m.receiveShadow = true; m.userData.robot = true; p.add(m); }

  /* ghosts: where the packets went. one cheap merged shape, used five times */
  const gg = mergeGeometries([at(box(.46, .26, .38, .05), 0, .24, 0), at(cyl(.03, .03, .8, 8), 0, .75, 0), at(box(.34, .30, .2, .05), 0, 1.25, 0), at(box(.54, .40, .04, .02), 0, 1.68, 0), at(cyl(.02, .02, 1.7, 6), .42, 1.2, .1, .35), at(tor(.3, .04, 6, 24), .42, 2.0, .4)].map(g => (g = g.index ? g.toNonIndexed() : g, ['uv'].forEach(k => g.deleteAttribute(k)), g)));
  const ghosts = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ color: [0x2ff0ff, 0xff2fb0, 0x35ffa0][i % 3], transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, wireframe: i % 2 === 1 })); m.visible = false; m.frustumCulled = false; m.userData.life = 0; return m; });

  const CN = 22, CR = 6, cg = new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(1, 0, 0)), CN, .022, CR, false), cable = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: 0xff6a1a, roughness: .45, emissive: 0xff5a10, emissiveIntensity: .7 })); cable.visible = false; cable.frustumCulled = false; cable.userData.robot = true;
  const plate = new THREE.Mesh(mergeGeometries([box(.26, .36, .05, .02), at(cyl(.05, .05, .03, 14), 0, .07, .03, Math.PI / 2), at(cyl(.05, .05, .03, 14), 0, -.07, .03, Math.PI / 2)].map(g => g.index ? g.toNonIndexed() : g)), new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: .5, emissive: 0xffa040, emissiveIntensity: .35 })); plate.visible = false; plate.userData.robot = true; cable.add(plate);
  const R = {
    cable,
    plugIn(scene, x, z, ex, ez, t) { // socket at the wall (x,z), robot at (ex,ez)
      if (cable.parent !== scene) scene.add(cable); cable.visible = plate.visible = true; const P = cg.attributes.position, L = Math.hypot(ex - x, ez - z), nx = L > .01 ? -(ez - z) / L : 1, nz = L > .01 ? (ex - x) / L : 0;
      for (let i = 0; i <= CN; i++) { const k = i / CN, sag = Math.sin(k * Math.PI) * (.35 + Math.min(.5, L * .12)), px = x + (ex - x) * k + nx * Math.sin(k * 7 + t * 3) * .05, pz = z + (ez - z) * k + nz * Math.sin(k * 7 + t * 3) * .05, py = Math.max(.04, .62 + .45 * k - sag), th = .022 * (1 + 1.3 * Math.max(0, Math.sin(k * 9 - t * 16)) ** 8); for (let j = 0; j <= CR; j++) { const a = j / CR * TAU; P.setXYZ(i * (CR + 1) + j, px + nx * Math.cos(a) * th, py + Math.sin(a) * th, pz + nz * Math.cos(a) * th); } }
      P.needsUpdate = true; plate.position.set(x, .62, z); plate.rotation.y = Math.abs(x) > 14 ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : (z > 0 ? Math.PI : 0);
    },
    unplug() { cable.visible = plate.visible = false; },
    root, power: 1, freezeIn: 0, jolt: 0, vF: 0, vT: 0, base, wheels, torso, head, weapon, ringG, tip, mid, ghosts, matLed, matRing, sign, scr, canvas: cv, flash,
    s: { mood: 'calm', bars: 3, net: 'ok', frozen: false, freezeT: null, cat: 0, charge: 1, talk: 0, mute: false, label: '' }, t: 0, _hides: 90, _acc: 1, _sacc: 1, _px: 0, _pz: 0, _yaw: 0,
    ghost(scene, x, z, yaw, life = .5, op = .55) { const m = ghosts.find(g => g.userData.life <= 0) || ghosts[0]; if (m.parent !== scene) scene.add(m); m.position.set(x, 0, z); m.rotation.y = yaw; m.visible = true; m.userData.life = m.userData.max = life; m.userData.op = op; return m; },
    dispose() { ghosts.forEach(g => g.parent && g.parent.remove(g)); cable.parent && cable.parent.remove(cable); },
    update(dt, speedF = 0, turn = 0) {
      const s = R.s; R.t += dt; const t = R.t; if (R._hides-- > 0) hide(); if (R.dying) { R.power = Math.max(0, R.power - dt * .7); s.net = 'bad'; s.bars = 0; s.mood = 'panic'; s.label = 'LEFT'; if (R.power < .72) s.frozen = true; } if (R.freezeIn > 0 && (R.freezeIn -= dt) <= 0) { s.frozen = true; s.net = 'bad'; s.bars = 0; s.label = 'NO SIGNAL'; }
      for (let i = 0; i < 2; i++) wheels[i].rotation.x += (speedF / .22 + (i ? -1 : 1) * turn * 1.2) * dt;
      // pole between base top and chest
      root.updateWorldMatrix(true, false); chest.updateWorldMatrix(true, false); chest.getWorldPosition(V2); root.worldToLocal(V2); V.set(base.position.x, .40 + base.position.y, base.position.z); V2.y -= .06;
      const d = V2.clone().sub(V), L = Math.max(.05, d.length()); d.normalize(); Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      poleA.quaternion.copy(Q); poleA.scale.set(1, L * .58, 1); poleA.position.copy(V).addScaledVector(d, L * .29); poleB.quaternion.copy(Q); poleB.scale.set(1, L, 1); poleB.position.copy(V).addScaledVector(d, L * .5); collar.quaternion.copy(Q); collar.position.copy(V).addScaledVector(d, L * .58);
      ears[0].rotation.x = Math.sin(t * 7) * .06 - speedF * .03; ears[1].rotation.x = Math.sin(t * 7 + 1) * .06 - speedF * .03;
      // colour of the connection
      const blink = s.net === 'warn' ? (Math.sin(t * 22) > 0 ? 1 : .25) : s.net === 'bad' ? .75 + .25 * Math.sin(t * 40) : 1;
      matLed.color.setHex(NET[s.net] || NET.ok).multiplyScalar(1.5 * blink * R.power + .02); if (R.jolt > 0) { R.jolt = Math.max(0, R.jolt - dt * 3.5); head.rotation.set(Math.sin(t * 47) * .22 * R.jolt, Math.sin(t * 39) * .4 * R.jolt, Math.sin(t * 53) * .25 * R.jolt); }
      const on = Math.max(1, Math.ceil(s.charge * 4 - .08)); boltG.setDrawRange(0, (boltG.index ? boltG.index.count : boltG.attributes.position.count) / 4 * on); bolts.material.color.setHex(s.charge < .3 ? NET.bad : NET.ok).multiplyScalar(s.charge < .3 && Math.sin(t * 18) < 0 ? .2 : 1.5);
      flash.v = Math.max(0, flash.v - dt * 2.2); let rl = (s.net === 'bad' && s.frozen ? .35 + .3 * (Math.sin(t * 50) > 0) : 1.55) + flash.v * 3; rl *= R.power; matRing.color.setRGB(1 * rl, .93 * rl, .80 * rl); if (halo) { halo.material.opacity = clamp(.34 * rl, 0, 1); halo.scale.setScalar(1.05 + flash.v * 2.2); }
      for (const g of ghosts) if (g.userData.life > 0) { g.userData.life -= dt; const k = clamp(g.userData.life / g.userData.max); g.material.opacity = k * g.userData.op * (Math.sin(t * 60 + g.id) > -.4 ? 1 : .3); g.scale.set(1 + (1 - k) * .05, 1, 1); if (g.userData.life <= 0) g.visible = false; }
      if (!hasDoc) return;
      R._acc += dt; if (R._acc > (s.frozen ? .09 : .07)) { R._acc = 0; if (s.frozen && s.freezeT == null) s.freezeT = t; if (!s.frozen) s.freezeT = null; drawWebcam(c2, 320, 240, t, s); if (s.frozen || s.fake) drawFreeze(c2, 320, 240, t, s, s.fake ? null : tmp); if (R.power < .55) { c2.fillStyle = '#05060a'; c2.fillRect(0, 0, 320, 240); if (R.power > .2) { c2.fillStyle = '#dfe9ff'; c2.fillRect(160 - 150 * R.power, 119, 300 * R.power, 3); } else { c2.fillStyle = '#8b93a5'; c2.font = '600 22px "Segoe UI",sans-serif'; c2.textAlign = 'center'; c2.fillText('Camera is off', 160, 126); } } if (s.charge < .22 && !s.frozen) { c2.fillStyle = 'rgba(10,10,16,.65)'; c2.fillRect(196, 10, 112, 34); c2.fillStyle = Math.sin(t * 9) > 0 ? '#ff4455' : '#8a2630'; c2.font = '700 17px "Segoe UI",sans-serif'; c2.textAlign = 'center'; c2.fillText('LOW BATTERY', 252, 33); } tex.needsUpdate = true; }
      R._sacc += dt; if (R._sacc > .08) { R._sacc = 0; R.drawSign(); }
    },
    drawSign() {
      const s = R.s, t = R.t; sc.clearRect(0, 0, 256, 128); const c = s.net === 'bad' ? '#ff3a4c' : s.net === 'warn' ? '#ffc93c' : '#3dffa6'; const show = s.net === 'warn' && Math.sin(t * 20) < -.2 ? .35 : 1; sc.globalAlpha = show;
      sc.shadowColor = c; sc.shadowBlur = 12; for (let i = 0; i < 4; i++) { const on = i < s.bars; sc.fillStyle = on ? c : 'rgba(255,255,255,.22)'; sc.beginPath(); sc.roundRect(84 + i * 24, 92 - (18 + i * 17), 17, 18 + i * 17, 4); sc.fill(); }
      if (s.bars === 0) { sc.strokeStyle = c; sc.lineWidth = 9; sc.beginPath(); sc.moveTo(96, 34); sc.lineTo(164, 88); sc.moveTo(164, 34); sc.lineTo(96, 88); sc.stroke(); }
      sc.shadowBlur = 4; sc.fillStyle = '#fff'; sc.font = '800 36px "Segoe UI",system-ui,sans-serif'; sc.textAlign = 'center'; if (s.label) { sc.lineJoin = 'round'; sc.lineWidth = 7; sc.strokeStyle = 'rgba(0,0,0,.8)'; sc.strokeText(s.label, 128, 123, 250); sc.fillText(s.label, 128, 123, 250); }
      const big = s.label ? 1.45 : 1; if (sign) { sign.scale.set(.95 * big, .475 * big, 1); sign.position.y = .52 + (big - 1) * .24; }   // NO SIGNAL = your free hit: it has to be readable from the chair
      sc.globalAlpha = 1; sc.shadowBlur = 0; stex.needsUpdate = true;
    },
  };
  return R;
}
