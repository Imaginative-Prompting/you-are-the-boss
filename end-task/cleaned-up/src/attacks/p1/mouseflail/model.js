// MOUSEFLAIL, the thing itself: a giant 90s ball mouse on its cord. Everything is modelled in code, built once, reused for every swing.
import * as THREE from 'three';

const L = 1.5, W = .92, H = .5, BEIGE = '#d8cfb4';
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
const spow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
export const MOUSE = { L, W, H };

// u 0 = heel of the hand, 1 = the end with the buttons and the cord.  a 0..PI over the top from right to left
function outline(u) {
  const q = Math.abs(2 * u - 1), f = u > .5, end = Math.pow(Math.max(0, 1 - Math.pow(q, f ? 8 : 3.2)), f ? 1 / 3.2 : 1 / 2.5);
  return W / 2 * lerp(1, .9, smooth(.42, 1, u)) * lerp(.95, 1, smooth(0, .4, u)) * end;
}
function height(u) {
  const q = Math.abs(2 * u - 1), end = Math.pow(Math.max(0, 1 - Math.pow(q, u > .5 ? 7 : 3.8)), 1 / 2.4);
  return H * lerp(1, .52, smooth(.34, 1, u)) * lerp(.8, 1, smooth(0, .34, u)) * end;
}
function surf(u, a, off, out) {
  const w = outline(u) + off, h = height(u) + off, y0 = .09 * smooth(0, .06, u) * smooth(1, .94, u);
  out.set(w * spow(Math.cos(a), .72), y0 + Math.max(0, h - y0) * spow(Math.sin(a), .78), (u - .5) * L + off * (2 * u - 1));
  return out;
}
function grid(nu, nv, f) {
  const pos = [], uv = [], idx = [], v = new THREE.Vector3();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { f(i / nu, j / nv, v); pos.push(v.x, v.y, v.z); uv.push(.5 - v.x / W, v.z / L + .5); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

function noise(g, w, h, n, a) { for (let i = 0; i < n; i++) { const k = Math.random(); g.fillStyle = `rgba(${k > .5 ? '255,250,230' : '70,55,30'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } }
function pane(g, x, y, s, col) { g.strokeStyle = col; g.lineWidth = s * .1; g.strokeRect(x, y, s, s); g.beginPath(); g.moveTo(x + s / 2, y); g.lineTo(x + s / 2, y + s); g.moveTo(x, y + s / 2); g.lineTo(x + s, y + s / 2); g.stroke(); g.lineWidth = s * .05; g.beginPath(); g.moveTo(x + s * .56, y + s * .06); g.lineTo(x + s * .72, y + s * .2); g.lineTo(x + s * .66, y + s * .3); g.lineTo(x + s * .9, y + s * .46); g.stroke(); }

let K = null;
export function kit() {
  if (K) return K;
  const TW = 640, TH = 1024, lines = (g, col, lw) => {
    g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, TH * .43); g.quadraticCurveTo(TW / 2, TH * .385, TW, TH * .43); g.stroke();      // canvas y is flipped: the buttons are at the top
    g.beginPath(); g.moveTo(TW / 2, 0); g.lineTo(TW / 2, TH * .408); g.stroke();
  };
  const top = canvas(TW, TH, (g, w, h) => {
    g.fillStyle = BEIGE; g.fillRect(0, 0, w, h);
    const r = g.createRadialGradient(w / 2, h * .6, 60, w / 2, h * .55, h * .62); r.addColorStop(0, 'rgba(255,248,226,.5)'); r.addColorStop(.6, 'rgba(216,200,150,.12)'); r.addColorStop(1, 'rgba(150,112,40,.5)'); g.fillStyle = r; g.fillRect(0, 0, w, h);
    for (const x of [.27, .73]) { const f = g.createRadialGradient(w * x, h * .22, 8, w * x, h * .22, 110); f.addColorStop(0, 'rgba(92,72,42,.42)'); f.addColorStop(1, 'rgba(92,72,42,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); }
    noise(g, w, h, 9000, .09); lines(g, 'rgba(52,42,24,.95)', 9); lines(g, 'rgba(15,10,4,.9)', 4);
    pane(g, w / 2 - 32, h * .7, 64, 'rgba(86,76,54,.9)'); g.fillStyle = 'rgba(86,76,54,.95)'; g.font = '700 40px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('PANEFUL', w / 2, h * .7 + 116);
  });
  const bump = canvas(TW / 2, TH / 2, (g, w, h) => { g.scale(.5, .5); g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, TW, TH); for (let i = 0; i < 7000; i++) { const v = 160 + Math.random() * 36 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * TW, Math.random() * TH, 3, 3); } lines(g, '#4a4a4a', 16); lines(g, '#000', 7); });
  const under = canvas(640, 1024, (g, w, h) => {
    g.fillStyle = '#b9b094'; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, .12);
    g.fillStyle = '#f4f1e6'; g.fillRect(150, 640, 340, 200); g.fillStyle = '#222'; g.textAlign = 'center'; g.font = '700 38px Arial'; g.fillText('PANEFUL', 320, 690); g.font = '22px Arial'; g.fillText('Serial Mouse 2.0', 320, 724); g.fillText('Not a foot pedal.', 320, 756); g.fillText('S/N 0000-0001', 320, 788);
    g.fillStyle = '#111'; for (let i = 0; i < 44; i++) g.fillRect(190 + i * 6, 800, 1 + (i * 7 % 4), 26);
    g.fillStyle = '#e9e6dc'; for (const y of [70, 900]) { g.beginPath(); g.roundRect(170, y, 300, 48, 24); g.fill(); }
    g.fillStyle = '#8f8770'; g.beginPath(); g.arc(320, 400, 178, 0, 7); g.fill(); g.fillStyle = '#5d5747'; g.font = '700 30px Arial'; g.fillText('◄ OPEN     LOCK ►', 320, 268);
    g.fillStyle = '#0b0b0c'; g.beginPath(); g.arc(320, 410, 118, 0, 7); g.fill();
  });
  const bodyMat = new THREE.MeshPhysicalMaterial({ map: tex(top), bumpMap: tex(bump, false), bumpScale: 1.6, roughness: .46, metalness: 0, clearcoat: .28, clearcoatRoughness: .42, emissive: 0x2a2114, emissiveIntensity: .35 });
  const underMat = new THREE.MeshStandardMaterial({ map: tex(under), roughness: .62, side: THREE.DoubleSide });
  const cordMat = new THREE.MeshPhysicalMaterial({ color: 0xc9c0a4, roughness: .5, clearcoat: .3, clearcoatRoughness: .4, emissive: 0x2a2416, emissiveIntensity: .4 });
  const ballMat = new THREE.MeshPhysicalMaterial({ color: 0x3a3d42, roughness: .55, clearcoat: .5, clearcoatRoughness: .5 });

  const shell = grid(46, 30, (u, v, o) => surf(lerp(.0015, .9985, u), Math.PI * v, 0, o));
  const btn = side => grid(20, 12, (u, v, o) => {
    const uu = lerp(.615, .982, u), a0 = .07, a1 = Math.PI / 2 - .016, a = lerp(a0, a1, v), edge = Math.min(u, 1 - u) * 20, ed2 = Math.min(v, 1 - v) * 12, off = (edge < .5 || ed2 < .5) ? -.03 : .016;
    surf(uu, side > 0 ? a : Math.PI - (a0 + a1 - a), off, o);
  });
  // belly
  const shape = new THREE.Shape(); const N = 40; for (let i = 0; i <= N; i++) { const u = i / N; shape[i ? 'lineTo' : 'moveTo'](outline(lerp(.002, .998, u)), (u - .5) * L); } for (let i = N; i >= 0; i--) { const u = i / N; shape.lineTo(-outline(lerp(.002, .998, u)), (u - .5) * L); }
  const belly = new THREE.ShapeGeometry(shape, 4); { const p = belly.attributes.position, uv = belly.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / W, p.getY(i) / L + .5); } belly.rotateX(Math.PI / 2);
  const relief = new THREE.LatheGeometry([[.07, 0], [.075, .03], [.055, .04], [.068, .07], [.05, .08], [.06, .11], [.044, .12], [.052, .15], [.03, .17], [.03, .22]].map(p => new THREE.Vector2(p[0], p[1])), 14); relief.rotateX(Math.PI / 2); relief.translate(0, .12, L / 2 - .02);

  // pointer trails: the arrow cursor everybody knows, black edge, white inside, drawn pixel by pixel
  const ARROW = ['X...........', 'XX..........', 'X.X.........', 'X..X........', 'X...X.......', 'X....X......', 'X.....X.....', 'X......X....', 'X.......X...', 'X........X..', 'X.........X.', 'X......XXXXX', 'X...X..X....', 'X..XX..X....', 'X.X..X..X...', 'XX...X..X...', 'X.....X..X..', '......X..X..', '.......XX...'];
  const arrow = canvas(192, 304, (g) => {
    const s = 16; g.imageSmoothingEnabled = false;
    ARROW.forEach((row, y) => { let inside = false; const first = row.indexOf('X'), last = row.lastIndexOf('X'); [...row].forEach((c, x) => { if (c === 'X') { g.fillStyle = '#05060a'; g.fillRect(x * s, y * s, s, s); } else if (x > first && x < last && !(y > 11 && y < 15 && x > 7) && !(y === 12 && x > 4 && x < 7 && false)) { g.fillStyle = '#ffffff'; g.fillRect(x * s, y * s, s, s); } }); });
  });
  const arrowTex = tex(arrow); arrowTex.magFilter = THREE.NearestFilter;
  const arrowMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { map: { value: arrowTex } },
    vertexShader: 'attribute float fade; varying float vF; varying vec2 vUv; void main(){ vF=fade; vUv=uv; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D map; varying float vF; varying vec2 vUv; void main(){ vec4 c=texture2D(map,vUv); if(c.a<.3||vF<.01) discard; gl_FragColor=vec4(c.rgb*(1.+.9*vF)*vec3(.92,.98,1.12), c.a*vF); }' });
  const arrowGeo = new THREE.PlaneGeometry(.62, .98); arrowGeo.translate(.31, -.49, 0);
  const floorArrow = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { map: { value: arrowTex }, a: { value: 1 }, hot: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float a,hot; varying vec2 vUv; void main(){ vec4 c=texture2D(map,vUv); if(c.a<.3) discard; vec3 w=mix(vec3(1.1,1.2,1.35),vec3(3.,1.7,.6),hot); gl_FragColor=vec4(mix(vec3(.01,.015,.03),w,step(.5,c.r)), c.a*a); }' });
  // motion ribbon behind the swinging mouse
  const ribbonMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 1 }, col: { value: new THREE.Color(1.0, .72, .34) } },
    vertexShader: 'attribute vec2 k; varying vec2 vK; void main(){ vK=k; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float a; uniform vec3 col; varying vec2 vK; void main(){ float e=vK.x*vK.x*smoothstep(0.,.12,vK.y)*smoothstep(1.,.55,vK.y); float s=.6+.4*sin(vK.y*46.+vK.x*5.); gl_FragColor=vec4(col*e*s*1.5*a+vec3(1.)*pow(e,6.)*.5*a, 1.); }' });
  // selection rectangle: marching ants round a blue sheet
  const antsMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { size: { value: new THREE.Vector2(1, 1) }, t: { value: 0 }, a: { value: 1 }, cut: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec2 size; uniform float t,a,cut; varying vec2 vUv; void main(){ vec2 p=vUv*size; vec2 d=min(p,size-p); float e=min(d.x,d.y); float along=d.x<d.y?p.y:p.x; float dash=step(.5,fract((along*(d.x<d.y?1.:-1.)-t*3.)*1.6)); float edge=1.-smoothstep(.07,.09,e);
      vec2 h=abs(vUv-.5); vec3 blue=vec3(.05,.16,.95); float grid=.75+.25*step(.5,fract(p.x*2.))*step(.5,fract(p.y*2.)); vec3 c=mix(blue*(.9+2.2*cut)*grid, mix(vec3(.02),vec3(1.5),dash), edge); c=mix(c, vec3(2.2,2.3,2.6), cut*.7*(1.-edge)); gl_FragColor=vec4(c,(mix(.34+.5*cut,.98,edge))*a); }` });
  K = { bodyMat, underMat, cordMat, ballMat, shell, btnL: btn(1), btnR: btn(-1), belly, relief, arrowMat, arrowGeo, floorArrow, ribbonMat, antsMat, ball: new THREE.SphereGeometry(.2, 24, 16) };
  return K;
}

export function createMouse() {
  const k = kit(), g = new THREE.Group(), m = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  m(k.shell, k.bodyMat); g.bL = m(k.btnL, k.bodyMat); g.bR = m(k.btnR, k.bodyMat); m(k.belly, k.underMat); m(k.relief, k.cordMat);
  g.ball = m(k.ball, k.ballMat); g.ball.position.set(0, .06, .15); return g;
}

// tooltips: the pale yellow box with the thin black frame
const tips = new Map();
export function tooltip(text) {
  if (tips.has(text)) return tips.get(text);
  const fs = 44, c = canvas(10, 10, () => {}), g0 = c.getContext('2d'); g0.font = `${fs}px Tahoma, Verdana, Arial, sans-serif`; const w = Math.ceil(g0.measureText(text).width) + 36, h = fs + 26;
  c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#ffffe1'; g.fillRect(0, 0, w, h); g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#000'; g.font = `${fs}px Tahoma, Verdana, Arial, sans-serif`; g.textBaseline = 'middle'; g.fillText(text, 18, h / 2 + 2);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(c), depthTest: false, depthWrite: false, transparent: true })); s.userData.w = w / h; s.renderOrder = 20; s.center.set(0, 0); tips.set(text, s); return s;
}
