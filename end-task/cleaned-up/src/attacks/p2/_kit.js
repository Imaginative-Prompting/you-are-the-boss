// Shared look of phase 2 (inside the operating system). Everything is cached: call it as often as you like.
// import { kit } from './_kit.js'
//   kit.win({w,h,title,body,buttons,icon,color})  -> Group: a 1995 window, w x h METRES, centred, faces +Z (thick, bevelled, lit by itself)
//   kit.panel(w,h,d,color)                       -> Mesh: grey bevelled slab
//   kit.text(str,{size,color,font,bg,glow})      -> Mesh: text plane, `size` metres high, faces +Z, .userData.w = its width
//   kit.cursor(size)                             -> Group: the big white arrow, tip at 0,0,0, body goes down/right, faces +Z
//   kit.clipGeo(scale)                           -> BufferGeometry of one paperclip (about 1 x .32 m * scale, lies along Z): use it in an InstancedMesh
//   kit.wire(points,r,seg)                       -> Mesh: chrome tube through Vector3s
//   kit.mat.chrome / .grey / .navy / .teal / .blue / .yellow / .white / .black / .glow(color,opacity)
//   kit.floorTex(kind)                           -> CanvasTexture 'desktop'|'select'|'grid'
//   kit.headless                                 -> true in node: every maker returns an empty Object3D
import * as THREE from 'three';
const headless = typeof document === 'undefined';
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const C = { grey: '#c3c3c3', hi: '#ffffff', lo: '#808080', dk: '#0a0a0a', navy: '#000082', navy2: '#1084d0', teal: '#008080', blue: '#0a32c8', yellow: '#ffffcc' };
const FONT = "'Pixelify','VT323',Tahoma,Verdana,sans-serif", MONO = "'VT323','Courier New',monospace";

function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(4, Math.min(2048, Math.round(w))); c.height = Math.max(4, Math.min(2048, Math.round(h))); return c; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function bevel(g, x, y, w, h, up = true, s = 2, fill = C.grey) {
  g.fillStyle = fill; g.fillRect(x, y, w, h);
  g.fillStyle = up ? C.hi : C.lo; g.fillRect(x, y, w, s); g.fillRect(x, y, s, h);
  g.fillStyle = up ? C.dk : C.hi; g.fillRect(x, y + h - s, w, s); g.fillRect(x + w - s, y, s, h);
  g.fillStyle = up ? C.lo : C.dk; if (up) { g.fillRect(x + s, y + h - 2 * s, w - 2 * s, s); g.fillRect(x + w - 2 * s, y + s, s, h - 2 * s); } else { g.fillRect(x + s, y + s, w - 2 * s, s); g.fillRect(x + s, y + s, s, h - 2 * s); }
}
function wrap(g, text, max) { const out = []; for (const para of String(text).split('\n')) { let l = ''; for (const w of para.split(' ')) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > max && l) { out.push(l); l = w; } else l = t; } out.push(l); } return out; }

const mat = {
  get chrome() { return once('m:chrome', () => new THREE.MeshStandardMaterial({ color: 0xdfe6f2, metalness: 1, roughness: .12, envMapIntensity: 1.5 })); },
  get grey() { return once('m:grey', () => new THREE.MeshStandardMaterial({ color: 0xc3c3c3, roughness: .55, emissive: 0x3a3a3a })); },
  get dark() { return once('m:dark', () => new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: .6 })); },
  get navy() { return once('m:navy', () => new THREE.MeshStandardMaterial({ color: 0x000082, roughness: .4, emissive: 0x000060 })); },
  get teal() { return once('m:teal', () => new THREE.MeshStandardMaterial({ color: 0x008080, roughness: .5, emissive: 0x003838 })); },
  get blue() { return once('m:blue', () => new THREE.MeshStandardMaterial({ color: 0x0a32c8, roughness: .4, emissive: 0x0a32c8, emissiveIntensity: .8 })); },
  get yellow() { return once('m:yellow', () => new THREE.MeshStandardMaterial({ color: 0xffffcc, roughness: .6, emissive: 0x6b6b45 })); },
  get white() { return once('m:white', () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, emissive: 0x888888 })); },
  get black() { return once('m:black', () => new THREE.MeshStandardMaterial({ color: 0x050505, roughness: .5 })); },
  glow: (color = 0x4a8bff, opacity = .8) => once('m:glow' + color + opacity, () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })),
};
const boxGeo = () => once('g:box', () => new THREE.BoxGeometry(1, 1, 1));
const planeGeo = () => once('g:plane', () => new THREE.PlaneGeometry(1, 1));

function winTexture(o) {
  const key = 'winT:' + JSON.stringify(o);
  return once(key, () => {
    const px = Math.min(150, 1500 / Math.max(o.w, o.h)), W = o.w * px, H = o.h * px, c = canvas(W, H), g = c.getContext('2d');
    const s = Math.max(2, Math.round(Math.min(W, H) / 150)), bar = Math.max(22, Math.min(64, H * .15));
    bevel(g, 0, 0, c.width, c.height, true, s);
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, o.color || C.navy); gr.addColorStop(1, o.color2 || C.navy2);
    g.fillStyle = gr; g.fillRect(3 * s, 3 * s, W - 6 * s, bar);
    g.fillStyle = '#fff'; g.font = `600 ${bar * .62}px ${FONT}`; g.textBaseline = 'middle'; g.fillText(o.title || '', 3 * s + bar * .3, 3 * s + bar * .54, W - bar * 3.6);
    const bs = bar - 4 * s; for (let i = 0; i < 3; i++) { const bx = W - 5 * s - bs * (3 - i) - (i < 2 ? s : 0), by = 5 * s; bevel(g, bx, by, bs, bs, true, Math.max(1, s - 1)); g.strokeStyle = '#000'; g.fillStyle = '#000'; g.lineWidth = Math.max(2, bs * .1); if (i === 0) g.fillRect(bx + bs * .22, by + bs * .68, bs * .45, bs * .12); if (i === 1) { g.strokeRect(bx + bs * .22, by + bs * .22, bs * .55, bs * .5); g.fillRect(bx + bs * .22, by + bs * .2, bs * .55, bs * .14); } if (i === 2) { g.beginPath(); g.moveTo(bx + bs * .26, by + bs * .26); g.lineTo(bx + bs * .74, by + bs * .74); g.moveTo(bx + bs * .74, by + bs * .26); g.lineTo(bx + bs * .26, by + bs * .74); g.stroke(); } }
    const top = bar + 5 * s, btnH = o.buttons && o.buttons.length ? Math.min(H * .22, 74) : 0;
    if (o.fill) { g.fillStyle = o.fill; g.fillRect(4 * s, top, W - 8 * s, H - top - 4 * s); }
    let tx = W * .06; const ch = H - top - btnH - 4 * s;
    if (o.icon) { const r = Math.min(ch * .3, W * .1), cx = W * .06 + r, cy = top + ch * .5; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = o.icon === 'x' ? '#e81010' : o.icon === '!' ? '#ffe100' : '#fff'; g.fill(); g.lineWidth = s; g.strokeStyle = '#000'; g.stroke(); g.fillStyle = o.icon === 'x' ? '#fff' : o.icon === '!' ? '#000' : '#0000c0'; g.font = `700 ${r * 1.5}px ${FONT}`; g.textAlign = 'center'; g.fillText(o.icon === 'x' ? '×' : o.icon, cx, cy + r * .08); g.textAlign = 'left'; tx = cx + r * 1.5; }
    if (o.body) { let fs = Math.min(ch * .34, W * .075); g.fillStyle = o.ink || '#000'; let lines; for (let k = 0; k < 12; k++) { g.font = `500 ${fs}px ${o.mono ? MONO : FONT}`; lines = wrap(g, o.body, W - tx - W * .05); if (lines.length * fs * 1.15 < ch * .92) break; fs *= .88; } lines.forEach((l, i) => g.fillText(l, tx, top + ch / 2 + (i - (lines.length - 1) / 2) * fs * 1.15)); }
    if (btnH) { const n = o.buttons.length, bw = Math.min(W * .3, (W * .9) / n); o.buttons.forEach((b, i) => { const bx = W / 2 + (i - n / 2) * (bw * 1.08) + bw * .04, by = H - btnH - 2 * s; bevel(g, bx, by, bw, btnH * .72, true, s); g.fillStyle = '#000'; g.textAlign = 'center'; g.font = `500 ${btnH * .42}px ${FONT}`; g.fillText(b, bx + bw / 2, by + btnH * .37, bw * .92); g.textAlign = 'left'; }); }
    return tex(c);
  });
}
export const kit = {
  headless, C, mat, FONT, MONO, once, THREE,
  winTexture,
  win(o = {}) {
    const grp = new THREE.Group(); if (headless) return grp; o = { w: 4, h: 2.6, title: 'Paneful', ...o };
    const d = o.d || .14; const back = new THREE.Mesh(boxGeo(), mat.grey); back.scale.set(o.w, o.h, d); back.position.z = -d / 2 - .002; grp.add(back);
    const { d: _d, ...key } = o; const T = winTexture(key);
    const front = new THREE.Mesh(planeGeo(), once('winM:' + T.uuid, () => new THREE.MeshStandardMaterial({ map: T, emissiveMap: T, emissive: 0xffffff, emissiveIntensity: .42, roughness: .6, side: THREE.DoubleSide }))); front.scale.set(o.w, o.h, 1); grp.add(front);
    const rear = new THREE.Mesh(planeGeo(), front.material); rear.scale.set(o.w, o.h, 1); rear.position.z = -d - .004; rear.rotation.y = Math.PI; grp.add(rear);
    grp.userData = { front, w: o.w, h: o.h }; return grp;
  },
  panel(w = 1, h = 1, d = .2, color = '#c3c3c3') {
    if (headless) return new THREE.Object3D();
    const T = once('panelT' + color + (w / h).toFixed(1), () => { const c = canvas(Math.min(512, 256 * Math.max(1, w / h)), Math.min(512, 256 * Math.max(1, h / w))); bevel(c.getContext('2d'), 0, 0, c.width, c.height, true, 7, color); return tex(c); });
    const m = new THREE.Mesh(boxGeo(), once('panelM' + T.uuid, () => new THREE.MeshStandardMaterial({ map: T, emissiveMap: T, emissive: 0xffffff, emissiveIntensity: .22, roughness: .55 }))); m.scale.set(w, h, d); return m;
  },
  text(str, { size = 1, color = '#fff', font = MONO, bg = null, glow = null, basic = true, weight = 600 } = {}) {
    if (headless) return new THREE.Object3D();
    const e = once('txt:' + [str, color, font, bg, glow, weight].join('|'), () => { const H = 128, c = canvas(8, 8), g = c.getContext('2d'); g.font = `${weight} ${H * .8}px ${font}`; const W = Math.min(2048, g.measureText(str).width + 48); c.width = W; c.height = H; g.font = `${weight} ${H * .8}px ${font}`; if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } g.textBaseline = 'middle'; g.textAlign = 'center'; if (glow) { g.shadowColor = glow; g.shadowBlur = 18; } g.fillStyle = color; g.fillText(str, W / 2, H * .54, W - 20); const T = tex(c); return { a: W / H, m: new THREE.MeshBasicMaterial({ map: T, transparent: !bg, depthWrite: !!bg, side: THREE.DoubleSide, toneMapped: false }) }; });
    const m = new THREE.Mesh(planeGeo(), e.m); m.scale.set(size * e.a, size, 1); m.userData.w = size * e.a; return m;
  },
  cursor(size = 3) {
    const grp = new THREE.Group(); if (headless) return grp;
    const pts = [[0, 0], [0, -1], [.23, -.79], [.38, -1.13], [.53, -1.06], [.385, -.73], [.70, -.73]];
    const mk = (k, d, z, m) => { const g = once('cur' + k, () => { const s = new THREE.Shape(); const cx = .24, cy = -.55; pts.forEach(([x, y], i) => { const px = cx + (x - cx) * k, py = cy + (y - cy) * k; i ? s.lineTo(px, py) : s.moveTo(px, py); }); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); }); const o = new THREE.Mesh(g, m); o.position.z = z; return o; };
    grp.add(mk(1.16, .1, -.05, mat.black), mk(1, .14, -.07, once('m:cur', () => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .55, roughness: .4 })))); grp.scale.setScalar(size); return grp;
  },
  clipCurve(k = 1) { const p = [[.16, -.30], [.16, .36], [.13, .46], [0, .5], [-.13, .46], [-.16, .36], [-.16, -.38], [-.12, -.47], [0, -.5], [.09, -.46], [.115, -.38], [.115, .22], [.09, .31], [.02, .34], [-.06, .30], [-.08, .22], [-.08, -.22]]; return new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x * k, 0, z * k)), false, 'catmullrom', .35); },
  clipGeo(scale = 1, seg = 56, r = .022) { return once('clipG' + scale + '|' + seg + '|' + r, () => new THREE.TubeGeometry(kit.clipCurve(scale), seg, r * scale, 6)); },
  wire(points, r = .2, seg = 60) { if (headless) return new THREE.Object3D(); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'catmullrom', .4), seg, r, 12), mat.chrome); m.castShadow = true; return m; },
  floorTex(kind = 'desktop') { if (headless) return null; return once('floor' + kind, () => { const c = canvas(512, 512), g = c.getContext('2d'); g.fillStyle = kind === 'select' ? '#000082' : C.teal; g.fillRect(0, 0, 512, 512); if (kind !== 'desktop') { g.fillStyle = kind === 'select' ? '#3a5cff' : '#00a0a0'; for (let y = 0; y < 512; y += 8) for (let x = (y / 8 % 2) * 8; x < 512; x += 16) g.fillRect(x, y, 8, 8); } const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }); },
};
export default { id: '_kit' };
