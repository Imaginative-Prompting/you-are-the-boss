// The little rooms behind the people in the call: every backdrop is painted here in canvas-2D, then defocused like a real lens.
// paintSet(kind, seed) -> { canvas, light:{key,fill,rim,screen} }                                           (s76)
const W = 768, H = 432;
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
export const rng = s => { let a = (s * 2654435761) >>> 0 || 7; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

function blur(src, k) {
  if (k <= 1) return src;
  const w = Math.max(8, src.width / k), h = Math.max(8, src.height / k);
  const a = cv(w, h), x = a.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, a.width, a.height);
  const b = cv(w, h), y = b.getContext('2d'); let n = 0;
  for (let i = 0; i < 16; i++) { const t = i * 2.4, r = Math.sqrt(i / 16) * 1.7; y.globalAlpha = 1 / (++n); y.drawImage(a, Math.cos(t) * r, Math.sin(t) * r); }
  const o = cv(src.width, src.height), z = o.getContext('2d'); z.imageSmoothingEnabled = true; z.imageSmoothingQuality = 'high'; z.drawImage(b, 0, 0, o.width, o.height);
  return o;
}
const R = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
const G2 = (x, a, b, w, h, c0, c1, side) => { const g = side ? x.createLinearGradient(a, 0, a + w, 0) : x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(a, b, w, h); };
const RR = (x, c, a, b, w, h, r) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
const glow = (x, a, b, r, c, al = 1) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = al; x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); x.restore(); };
const pick = (r, l) => l[r() * l.length | 0];

function books(x, r, a, b, w, h, rows, cols = ['#7a2f2a', '#27465e', '#c9a35a', '#3d5a43', '#d8d1c1', '#5a3b63', '#a8552f', '#1f2933']) {
  R(x, '#3a2a1e', a, b, w, h); const rh = h / rows;
  for (let i = 0; i < rows; i++) {
    const y = b + i * rh; R(x, '#1c130d', a + 6, y + 6, w - 12, rh - 12);
    for (let p = a + 9; p < a + w - 14;) { const bw = 7 + r() * 13, bh = rh * (.55 + r() * .3); if (r() < .12) { p += 22; continue; } R(x, pick(r, cols), p, y + rh - 7 - bh, bw - 1.5, bh); R(x, 'rgba(255,255,255,.18)', p + 1, y + rh - 7 - bh, 1.6, bh); p += bw; }
    R(x, '#5b412d', a, y + rh - 7, w, 7);
  }
}
function win(x, r, a, b, w, h, top, bot, panes = 2, city = true) {
  G2(x, a, b, w, h, top, bot);
  if (city) for (let p = a; p < a + w;) { const bw = 18 + r() * 42, bh = h * (.2 + r() * .5); R(x, 'rgba(70,88,112,.55)', p, b + h - bh, Math.min(bw, a + w - p), bh); for (let q = 0; q < 10; q++) R(x, 'rgba(255,240,200,.5)', p + r() * bw * .8, b + h - r() * bh, 3, 4); p += bw + 2; }
  x.strokeStyle = '#e8eaee'; x.lineWidth = 8; x.strokeRect(a, b, w, h); for (let i = 1; i < panes; i++) R(x, '#e8eaee', a + w * i / panes - 3, b, 6, h);
}
function plant(x, r, a, b, s, pot = '#c8785a') {
  for (let i = 0; i < 26; i++) { const t = -Math.PI / 2 + (r() - .5) * 2.5, l = s * (.6 + r() * .9); x.strokeStyle = pick(r, ['#2f6b3a', '#3f8a4c', '#245230', '#58a463']); x.lineWidth = 4 + r() * 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(t) * l * .5, b + Math.sin(t) * l * .9, a + Math.cos(t) * l, b + Math.sin(t) * l * .8); x.stroke(); }
  RR(x, pot, a - s * .27, b - 4, s * .54, s * .5, 8);
}
function lamp(x, a, b, c = '#ffd9a0') { R(x, '#8b7355', a - 3, b, 6, 120); x.fillStyle = c; x.beginPath(); x.moveTo(a - 34, b + 6); x.lineTo(a + 34, b + 6); x.lineTo(a + 20, b - 44); x.lineTo(a - 20, b - 44); x.fill(); glow(x, a, b, 210, 'rgba(255,190,110,.75)'); }
function ceiling(x, n, y, c = '#fff') { for (let i = 0; i < n; i++) { const p = W * (i + .5) / n; RR(x, c, p - 60, y, 120, 13, 4); glow(x, p, y + 6, 130, 'rgba(230,240,255,.35)'); } }
function person(x, a, b, s, c, skin = '#c99a7c', hair = '#3b2a20') { RR(x, c, a - s * .5, b, s, s * 1.6, s * .28); x.fillStyle = skin; x.beginPath(); x.ellipse(a, b - s * .3, s * .24, s * .3, 0, 0, 7); x.fill(); x.fillStyle = hair; x.beginPath(); x.ellipse(a, b - s * .42, s * .26, s * .22, 0, 0, 7); x.fill(); }
function sheet(x, r, a, b, w, h, rot, c = '#fdf6b2') { x.save(); x.translate(a, b); x.rotate(rot); R(x, c, -w / 2, -h / 2, w, h); x.fillStyle = 'rgba(40,40,60,.5)'; for (let i = 0; i < 4; i++) x.fillRect(-w * .36, -h * .3 + i * h * .17, w * (.4 + r() * .32), 2); x.restore(); }

export const SETS = {
  cubicle: { b: 5, l: { key: '#eef4ff', k: 2.3, fill: '#9fb4d6', rim: '#ffffff', r: 1.3 }, p(x, r) {
    G2(x, 0, 0, W, H, '#c5ccd4', '#8f99a5'); ceiling(x, 3, 22); win(x, r, 470, 60, 260, 120, '#e8f3ff', '#bcd4ea', 3);
    G2(x, 0, 170, W, 262, '#76879c', '#55647a'); for (let i = 0; i < 4; i++) R(x, '#c9ced6', i * 256 - 3, 162, 7, 280); R(x, '#d9dde3', 0, 162, W, 9);
    for (let i = 0; i < 13; i++) sheet(x, r, 40 + r() * 690, 205 + r() * 120, 34 + r() * 30, 34 + r() * 26, (r() - .5) * .3, pick(r, ['#fdf6b2', '#ffd1dc', '#c9f2c7', '#ffffff', '#bfe3ff'])); person(x, 616, 120, 52, '#5b7da3'); plant(x, r, 80, 160, 60, '#e3e3e3'); } },
  openplan: { b: 7, l: { key: '#fff6e8', k: 2.5, fill: '#a9c1de', rim: '#fff3dc', r: 1.8 }, p(x, r) {
    G2(x, 0, 0, W, H, '#eef2f4', '#cfd6da'); win(x, r, 20, 40, 330, 190, '#f7fbff', '#cfe4f5', 4); win(x, r, 390, 40, 340, 190, '#f7fbff', '#cfe4f5', 4);
    G2(x, 0, 250, W, 182, '#b9b2a6', '#8d867b'); for (let i = 0; i < 6; i++) { R(x, '#f4f4f2', 20 + i * 126, 262, 112, 10); RR(x, '#1d2228', 42 + i * 126, 210, 62, 42, 3); glow(x, 73 + i * 126, 231, 40, 'rgba(120,180,255,.5)'); } person(x, 180, 190, 60, '#b45f4c'); person(x, 560, 196, 56, '#466b56', '#8d5d43', '#16100c'); plant(x, r, 700, 260, 90); } },
  home: { b: 6, l: { key: '#ffe3bf', k: 2.4, fill: '#8a90b4', rim: '#ffc98a', r: 1.5 }, p(x, r) {
    G2(x, 0, 0, W, H, '#ddd0ba', '#b39f82'); books(x, r, 420, 30, 310, 330, 4); RR(x, '#f2ede2', 60, 60, 130, 100, 3); G2(x, 70, 70, 110, 80, '#5d86a8', '#d8b27a'); RR(x, '#3a2a1e', 230, 90, 100, 130, 3); R(x, '#d9c7a0', 238, 98, 84, 114); lamp(x, 372, 210); plant(x, r, 60, 330, 110); } },
  server: { b: 5, l: { key: '#a8d4ff', k: 1.8, fill: '#183a66', rim: '#3df2c0', r: 3 }, leds: true, p(x, r) {
    G2(x, 0, 0, W, H, '#0c131d', '#05080d'); for (let i = 0; i < 6; i++) { const a = i * 132 - 10; G2(x, a, 10, 118, 420, '#1a2430', '#0a0f16'); for (let q = 0; q < 17; q++) { R(x, '#0b1119', a + 8, 20 + q * 25, 102, 20); R(x, '#2b3a4a', a + 8, 20 + q * 25, 102, 2); for (let z = 0; z < 6; z++) if (r() < .72) { const c = pick(r, ['#35ff9a', '#2ab7ff', '#35ff9a', '#ffb020', '#2ab7ff']); R(x, c, a + 14 + z * 15, 28 + q * 25, 5, 4); glow(x, a + 16 + z * 15, 30 + q * 25, 11, c, .7); } } } for (let i = 0; i < 9; i++) { x.strokeStyle = pick(r, ['#1c6fb8', '#d9a21b', '#b8322c']); x.lineWidth = 5; x.beginPath(); x.moveTo(r() * W, 0); x.bezierCurveTo(r() * W, 160, r() * W, 220, r() * W, H); x.stroke(); } } },
  archive: { b: 5, l: { key: '#ffd08a', k: 2.2, fill: '#4a4238', rim: '#ffe2ad', r: 1.4 }, p(x, r) {
    G2(x, 0, 0, W, H, '#4b4238', '#241f1a'); for (let q = 0; q < 4; q++) { R(x, '#6f7479', 0, 96 + q * 100, W, 8); for (let i = 0; i < 9; i++) { if (r() < .1) continue; const bw = 74, a = i * 86 + r() * 8, h = 62 + r() * 18; G2(x, a, 96 + q * 100 - h, bw, h, '#b98d58', '#8d6538'); R(x, '#f2ead6', a + 16, 96 + q * 100 - h + 20, 42, 24); R(x, '#7a4a22', a + 26, 96 + q * 100 - h + 6, 22, 6); x.fillStyle = '#333'; x.font = '700 14px Arial'; x.fillText(pick(r, ['1985', '1990', '1992', '1995', '1998', '2000', 'TAX', 'LOST']), a + 20, 96 + q * 100 - h + 38); } } glow(x, W * .5, 0, 330, 'rgba(255,196,110,.8)'); } },
  garage: { b: 5, l: { key: '#ffe0a8', k: 2.4, fill: '#4b5a70', rim: '#fff2d8', r: 2 }, p(x, r) {
    G2(x, 0, 0, W, H, '#7e6a52', '#40352a'); for (let i = 0; i < 5; i++) { R(x, 'rgba(0,0,0,.25)', 0, 50 + i * 62, W, 4); G2(x, 250, 14 + i * 62, 500, 50, '#e6e0d2', '#c2b9a5'); for (let q = 0; q < 4; q++) R(x, 'rgba(0,0,0,.1)', 262 + q * 122, 22 + i * 62, 108, 34); } R(x, '#5a4430', 0, 40, 230, 300); for (let i = 0; i < 16; i++) { x.strokeStyle = pick(r, ['#b3b8bd', '#a63d2f', '#d8a13a', '#5f6b74']); x.lineWidth = 7; x.beginPath(); const a = 22 + (i % 8) * 26, b = 60 + (i / 8 | 0) * 92; x.moveTo(a, b); x.lineTo(a, b + 40 + r() * 34); x.stroke(); } R(x, '#7b5b3a', 0, 300, W, 16);
    RR(x, '#d8ccb0', 560, 188, 128, 110, 8); RR(x, '#0d1f16', 574, 200, 100, 74, 8); x.fillStyle = '#5dffa0'; x.font = '700 15px monospace'; x.fillText('READY.', 584, 226); glow(x, 624, 236, 90, 'rgba(60,255,140,.55)'); RR(x, '#cfc2a4', 540, 300, 168, 22, 4); glow(x, 330, 0, 300, 'rgba(255,214,150,.75)'); } },
  car: { b: 4, l: { key: '#dfe9ff', k: 2.6, fill: '#4e5768', rim: '#ffffff', r: 2.6 }, p(x, r) {
    G2(x, 0, 0, W, H, '#9fb6c9', '#5b6a78'); for (let i = 0; i < 6; i++) RR(x, pick(r, ['#d9dce0', '#8d2f2c', '#2b3a55', '#c7ccd1']), i * 140 - 30, 175 + r() * 14, 126, 58, 20); G2(x, 0, 220, W, 60, '#6d7680', '#59626b');
    x.fillStyle = '#17191d'; x.fillRect(0, 0, W, 40); x.beginPath(); x.moveTo(0, 0); x.lineTo(96, 0); x.lineTo(44, 270); x.lineTo(0, 270); x.fill(); x.beginPath(); x.moveTo(W, 0); x.lineTo(W - 96, 0); x.lineTo(W - 44, 270); x.lineTo(W, 270); x.fill(); G2(x, 0, 262, W, 170, '#1d2025', '#0f1114'); R(x, '#101216', 372, 40, 26, 230);
    RR(x, '#2a2d33', 262, 88, 244, 84, 34); RR(x, '#23262b', 216, 176, 336, 270, 60); R(x, '#8b8f96', 330, 164, 9, 20); R(x, '#8b8f96', 430, 164, 9, 20); x.strokeStyle = '#0b0c0e'; x.lineWidth = 26; x.beginPath(); x.moveTo(556, 60); x.lineTo(470, 432); x.stroke(); } },
  kitchen: { b: 6, l: { key: '#fff4dd', k: 2.4, fill: '#9fb0b8', rim: '#ffffff', r: 1.3 }, p(x, r) {
    G2(x, 0, 0, W, H, '#e9e6dc', '#cfcabd'); for (let i = 0; i < 4; i++) { RR(x, '#5e8c8a', 14 + i * 132, 20, 124, 120, 4); R(x, '#dfe3e2', 118 + i * 132, 70, 6, 34); } G2(x, 0, 150, W, 110, '#f4f2ec', '#dcd8cc'); for (let a = 0; a < W; a += 34) R(x, 'rgba(0,0,0,.05)', a, 150, 2, 110); R(x, '#c6bfae', 0, 262, 560, 16); R(x, '#4f7775', 0, 278, 560, 160); G2(x, 572, 10, 180, 430, '#d3d8db', '#a5adb2'); R(x, '#7f888e', 590, 60, 8, 130);
    RR(x, '#20242a', 80, 176, 92, 86, 8); glow(x, 126, 205, 46, 'rgba(255,90,60,.6)'); for (let i = 0; i < 7; i++) RR(x, pick(r, ['#c94f3d', '#e9c46a', '#2a9d8f', '#fff', '#264653']), 220 + i * 34, 234, 25, 28, 5); sheet(x, r, 420, 200, 84, 60, .04, '#fff'); for (let i = 0; i < 6; i++) sheet(x, r, 620 + r() * 100, 60 + r() * 160, 44, 38, (r() - .5) * .4, pick(r, ['#fff', '#fdf6b2', '#ffd1dc'])); } },
  brick: { b: 4, l: { key: '#ffd7e6', k: 2.2, fill: '#3b4f9a', rim: '#ff4fa3', r: 3 }, p(x, r) {
    R(x, '#4a2f28', 0, 0, W, H); for (let q = 0; q < 26; q++) for (let i = -1; i < 14; i++) { const v = 62 + r() * 44; R(x, `rgb(${v + 46 | 0},${v * .72 | 0},${v * .56 | 0})`, i * 58 + (q % 2) * 29, q * 17, 54, 13.5); }
    x.font = '700 64px "Brush Script MT",cursive'; x.lineWidth = 9; x.textAlign = 'center'; for (const [lw, c] of [[22, 'rgba(255,60,150,.25)'], [10, 'rgba(255,90,170,.8)'], [4, '#fff']]) { x.lineWidth = lw; x.strokeStyle = c; x.lineJoin = 'round'; x.strokeText('circle back', 510, 116); } glow(x, 510, 100, 260, 'rgba(255,60,150,.55)'); x.textAlign = 'left'; R(x, '#2a1c17', 40, 210, 170, 9); plant(x, r, 80, 206, 62, '#f0f0f0'); RR(x, '#e9c46a', 140, 170, 40, 40, 20); x.strokeStyle = '#e8e8ee'; x.lineWidth = 9; x.beginPath(); x.arc(110, 90, 52, 0, 7); x.stroke(); glow(x, 110, 90, 130, 'rgba(255,255,255,.6)'); } },
  law: { b: 6, l: { key: '#ffe2b8', k: 2.1, fill: '#4a4b63', rim: '#ffcf94', r: 1.4 }, p(x, r) {
    G2(x, 0, 0, W, H, '#4c3020', '#2a190f'); books(x, r, 10, 14, 300, 400, 5, ['#6b1f1c', '#7a2a22', '#244a34', '#6b1f1c', '#8a6a2c', '#1f2f4c']); books(x, r, 470, 14, 290, 400, 5, ['#6b1f1c', '#244a34', '#7a2a22', '#8a6a2c', '#1f2f4c']); R(x, '#5c3b27', 316, 0, 148, H); RR(x, '#c9a35a', 338, 60, 104, 80, 3); R(x, '#f3ead2', 346, 68, 88, 64); lamp(x, 390, 236, '#3f8a5a'); } },
  watch: { b: 4, l: { key: '#b8d8ff', k: 1.7, fill: '#22324a', rim: '#7fb8ff', r: 2.2 }, p(x, r) {
    R(x, '#0b0f15', 0, 0, W, H); for (let q = 0; q < 4; q++) for (let i = 0; i < 6; i++) { const a = 12 + i * 126, b = 12 + q * 104; const v = 60 + r() * 70; G2(x, a, b, 116, 92, `rgb(${v * .75 | 0},${v | 0},${v * 1.15 | 0})`, `rgb(${v * .3 | 0},${v * .42 | 0},${v * .5 | 0})`); R(x, 'rgba(0,0,0,.35)', a + r() * 60, b + 40, 40, 52); person(x, a + 30 + r() * 60, b + 50, 16, '#223'); R(x, '#e44', a + 6, b + 6, 5, 5); } } },
  lab: { b: 5, l: { key: '#e6f4ff', k: 2.2, fill: '#5d6f92', rim: '#a6ffdf', r: 1.8 }, p(x, r) {
    G2(x, 0, 0, W, H, '#8fa0ae', '#59687a'); R(x, '#6c7b8c', 0, 0, W, 60); for (let q = 0; q < 3; q++) { R(x, '#c9d0d6', 0, 150 + q * 112, W, 10); for (let i = 0; i < 7; i++) { const a = 8 + i * 110; RR(x, '#d5c9ae', a, 72 + q * 112, 92, 76, 6); const c = pick(r, ['#0a3bd8', '#0b2e20', '#0a3bd8', '#1b1b1f', '#c9d6e6']); RR(x, c, a + 9, 80 + q * 112, 74, 52, 4); if (c !== '#1b1b1f') glow(x, a + 46, 106 + q * 112, 52, c === '#0b2e20' ? 'rgba(60,255,140,.5)' : 'rgba(90,130,255,.6)'); } } } },
  dusk: { b: 9, l: { key: '#ffd2a0', k: 2, fill: '#3b4478', rim: '#ff9a5a', r: 2.8 }, p(x, r) {
    G2(x, 0, 0, W, H, '#1b2350', '#f08a5c'); for (let p = -10; p < W;) { const bw = 40 + r() * 60, bh = 120 + r() * 230; G2(x, p, H - bh, bw, bh, '#232a4e', '#11152c'); for (let i = 0; i < bw * bh / 260; i++) if (r() < .6) { const a = p + 5 + r() * (bw - 10), b = H - r() * bh; glow(x, a, b, 10, pick(r, ['#ffd48a', '#ffe9c0', '#9fc3ff']), .9); } p += bw + 3; } R(x, '#14161d', 250, 0, 9, H); R(x, '#14161d', 520, 0, 9, H); plant(x, r, 704, 340, 120, '#20232b'); } },
  copy: { b: 5, l: { key: '#f2fff6', k: 2.3, fill: '#94a69c', rim: '#d5ffe4', r: 1.5 }, p(x, r) {
    G2(x, 0, 0, W, H, '#dfe5e0', '#b5beb7'); ceiling(x, 2, 14); RR(x, '#e9eaea', 430, 150, 270, 240, 12); RR(x, '#c7cbcd', 430, 150, 270, 40, 10); RR(x, '#2b3036', 600, 164, 78, 22, 4); R(x, '#8ff7b0', 440, 194, 250, 5); glow(x, 565, 196, 180, 'rgba(120,255,170,.55)'); for (let i = 0; i < 4; i++) R(x, '#b2b7ba', 446, 232 + i * 38, 238, 4); for (let q = 0; q < 3; q++) { R(x, '#9ba39e', 20, 130 + q * 96, 330, 8); for (let i = 0; i < 6; i++) { const h = 24 + r() * 44; R(x, '#fbfbf7', 30 + i * 53, 130 + q * 96 - h, 45, h); R(x, 'rgba(0,0,0,.12)', 30 + i * 53, 130 + q * 96 - h / 2, 45, 2); } } } },
  closet: { b: 4, l: { key: '#ffe9c4', k: 2.6, fill: '#41463f', rim: '#ffeccb', r: 1 }, p(x, r) {
    G2(x, 0, 0, W, H, '#68706a', '#343a36'); for (let q = 0; q < 3; q++) { R(x, '#8d8f86', 0, 128 + q * 110, W, 8); for (let i = 0; i < 12; i++) { const h = 40 + r() * 40, w = 26 + r() * 24; RR(x, pick(r, ['#e9c46a', '#3f7fb5', '#d8dcd9', '#c94f3d', '#5b9b63']), 10 + i * 64, 128 + q * 110 - h, w, h, 5); R(x, '#fff', 14 + i * 64, 128 + q * 110 - h * .6, w - 8, h * .25); } } x.strokeStyle = '#c9a878'; x.lineWidth = 9; x.beginPath(); x.moveTo(690, 0); x.lineTo(650, 432); x.stroke(); for (let i = 0; i < 18; i++) { x.strokeStyle = '#e8e4d8'; x.lineWidth = 6; x.beginPath(); x.moveTo(686, 6); x.lineTo(640 + i * 6, 96 + r() * 20); x.stroke(); } x.strokeStyle = '#ddd'; x.lineWidth = 2; x.beginPath(); x.moveTo(300, 0); x.lineTo(300, 46); x.stroke(); RR(x, '#fff8e0', 288, 44, 24, 30, 12); glow(x, 300, 58, 230, 'rgba(255,226,160,.9)'); } },
  beach: { b: 1.6, virtual: true, l: { key: '#e8eefc', k: 2.2, fill: '#8f9bb5', rim: '#ffffff', r: .9 }, p(x, r) {
    G2(x, 0, 0, W, 200, '#3aa0e6', '#bfe9f7'); G2(x, 0, 190, W, 90, '#1597b8', '#5fd4cf'); for (let i = 0; i < 40; i++) R(x, 'rgba(255,255,255,.35)', r() * W, 194 + r() * 80, 20 + r() * 60, 2); G2(x, 0, 276, W, 160, '#f6e3b4', '#dcbf86'); glow(x, 610, 70, 190, 'rgba(255,246,200,.9)'); for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.ellipse(80 + i * 60 + r() * 60, 50 + r() * 50, 50 + r() * 30, 14, 0, 0, 7); x.fill(); }
    x.strokeStyle = '#8a6239'; x.lineWidth = 18; x.lineCap = 'round'; x.beginPath(); x.moveTo(96, 330); x.quadraticCurveTo(104, 190, 164, 78); x.stroke(); for (let i = 0; i < 9; i++) { const t = -2.9 + i * .36; x.strokeStyle = i % 2 ? '#2f8f46' : '#247338'; x.lineWidth = 11; x.beginPath(); x.moveTo(164, 78); x.quadraticCurveTo(164 + Math.cos(t) * 80, 48 + Math.sin(t) * 60, 164 + Math.cos(t) * 140, 104 + Math.sin(t) * 40); x.stroke(); } RR(x, '#e2574c', 560, 292, 130, 14, 6); R(x, '#fff', 590, 292, 16, 14); R(x, '#fff', 640, 292, 16, 14); } },
};

export function paintSet(kind, seed = 1) {
  const s = SETS[kind] || SETS.openplan, c = cv(W, H), x = c.getContext('2d'), r = rng(seed * 31 + kind.length);
  try { s.p(x, r); } catch (e) { console.warn('set', kind, e); }
  const o = blur(c, s.b); const z = o.getContext('2d');
  const g = z.createRadialGradient(W / 2, H * .45, W * .2, W / 2, H * .5, W * .66); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.34)'); z.fillStyle = g; z.fillRect(0, 0, W, H);
  return { canvas: o, light: s.l, virtual: !!s.virtual, leds: !!s.leds };
}

// who sits where: by what they do, the rest by their number
const BY = [[/intern|trainee/i, 'cubicle'], [/sales|deal/i, 'car'], [/social|brand|market|influenc|creative/i, 'brick'], [/legal|counsel|lawyer|complian/i, 'law'], [/account|financ|audit|payroll|tax/i, 'archive'],
  [/sysadmin|devops|infra|server|network/i, 'server'], [/help ?desk|support|tester|quality|\bqa\b|\bit\b/i, 'lab'], [/secur|guard/i, 'watch'], [/janitor|facilit|custod|clean|mainten/i, 'closet'], [/found|first|employee.?(#|no)|number (one|two|three)|garage|engineer|develop|program/i, 'garage'],
  [/people|\bhr\b|human|talent|cultur/i, 'home'], [/remote|contract|consult|freelanc|agile|scrum|coach/i, 'beach'], [/recept|front desk|office manag/i, 'openplan'], [/assist|secretar|chief|\bvp\b|vice|director|executive/i, 'dusk'], [/mail|print|copy|clerk|logist/i, 'copy'], [/cater|cook|barist|coffee|kitchen/i, 'kitchen'], [/design|product|project|manager/i, 'openplan']];
const REST = ['cubicle', 'car', 'kitchen', 'brick', 'beach', 'home', 'archive', 'lab', 'law', 'openplan', 'copy', 'server', 'dusk', 'garage', 'closet', 'watch'];
export function chooseSets(list) {
  const used = new Set(), out = {};
  for (const e of list) { const s = `${e.id} ${e.title || ''} ${e.dept || ''}`; const m = e.webcam || BY.find(([q, k]) => q.test(s) && !used.has(k))?.[1]; if (m) { out[e.id] = m; used.add(m); } }
  for (const e of list) if (!out[e.id]) { const k = REST.find(q => !used.has(q)) || REST[(e.order || 0) % REST.length]; out[e.id] = k; used.add(k); }
  return out;
}
