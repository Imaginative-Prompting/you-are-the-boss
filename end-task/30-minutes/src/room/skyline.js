// Everything outside the glass: a city of panes. Owner: s68.
// The idea: every lit window out there is somebody who works for you. The day ends while you fight (golden hour → dusk → night →
// thunderstorm), and with every employee you beat a part of the skyline goes dark, until the only light left is yours - and the stars come out.
// Lose, and the whole city switches its lights back on.
import * as THREE from 'three';

export const STREET = -260;
const V3 = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ---------- the day, from the first employee to the last ----------
// zen/mid/hor: sky from top to horizon · sun: colour of sun or moon · el: its elevation · lit: share of lit windows · cloud: cover · dark: share of buildings switched off
const DAY = [
  { p: 0.00, zen: '#2a4a86', mid: '#d9825c', hor: '#ffc06a', sun: '#ffb35c', el: .10, amt: 1.25, lit: .34, cloud: .50, haze: .00034, rain: 0, bolt: 0, star: 0, dark: 0.00, gain: .92 },
  { p: 0.22, zen: '#1d2a63', mid: '#b0476a', hor: '#ff7a3c', sun: '#ff6a2c', el: .028, amt: 1.3, lit: .52, cloud: .54, haze: .00042, rain: 0, bolt: 0, star: .05, dark: 0.10, gain: .78 },
  { p: 0.38, zen: '#0a1240', mid: '#2f2c78', hor: '#c8486e', sun: '#ff4d5a', el: -.05, amt: .7, lit: .68, cloud: .46, haze: .00066, rain: 0, bolt: 0, star: .4, dark: 0.22, gain: .58 },
  { p: 0.50, zen: '#040a1c', mid: '#101f46', hor: '#3b4f86', sun: '#8fb0e0', el: .36, amt: .18, lit: .66, cloud: .74, haze: .00105, rain: .7, bolt: .3, star: .05, dark: 0.36, gain: .40 },
  { p: 0.66, zen: '#03060b', mid: '#0c1b26', hor: '#27505a', sun: '#7fd0d8', el: .38, amt: .12, lit: .60, cloud: .90, haze: .00130, rain: 1, bolt: 1, star: 0, dark: 0.54, gain: .34 },
  { p: 0.84, zen: '#02040d', mid: '#071838', hor: '#23467e', sun: '#c4dcff', el: .34, amt: .46, lit: .52, cloud: .22, haze: .00050, rain: 0, bolt: 0, star: 1.5, dark: 0.76, gain: .36 },
  { p: 1.00, zen: '#31508f', mid: '#e0787a', hor: '#ffcf86', sun: '#ffa35a', el: .055, amt: 1.45, lit: .42, cloud: .44, haze: .00075, rain: 0, bolt: 0, star: .15, dark: 0.93, gain: .80 },
];
const WIN = { zen: '#02040c', mid: '#071634', hor: '#1f3e74', sun: '#bcd6ff', el: .30, amt: .42, lit: .4, cloud: .16, haze: .00045, rain: 0, bolt: 0, star: 1.6, dark: 1.05, gain: .34 };
const LOSE = { zen: '#3a64a8', mid: '#f0a074', hor: '#ffdc96', sun: '#ffd28a', el: .07, amt: 1.5, lit: .95, cloud: .40, haze: .00050, rain: 0, bolt: 0, star: 0, dark: -.05, gain: 1.05 };
for (const k of [...DAY, WIN, LOSE]) for (const c of ['zen', 'mid', 'hor', 'sun']) k[c] = V3(k[c]);

const COMMON = /* glsl */`
uniform float uTime,uSunAmt,uFlash,uLit,uHaze,uDark,uBlueR,uGain,uCloud,uStar,uPulse,uPulseR; uniform vec3 uZen,uMid,uHor,uSun,uSunDir,uFlashDir;
uniform sampler2D uNoise;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 skyBase(vec3 d){
  float h=max(d.y,0.); float s=max(dot(d,uSunDir),0.);
  float side=dot(normalize(d.xz+1e-4),normalize(uSunDir.xz))*.5+.5; float s2=side*side;
  vec3 hz=mix(mix(uMid,uZen,.45)*1.15,uHor,smoothstep(.12,.95,side)); vec3 md=mix(mix(uMid,uZen,.62),uMid,s2);
  vec3 c=mix(hz,md,smoothstep(0.,.17,h)); c=mix(c,uZen,smoothstep(.07,.60,h));
  c*=mix(.62,1.08,s2);
  c+=uSun*uSunAmt*(pow(s,5.)*.16+pow(s,28.)*.38);
  c+=vec3(.55,.68,1.)*uFlash*(.10+.9*pow(max(dot(d,uFlashDir),0.),10.))*.9;
  return c;
}`;
const TAIL = `
#include <tonemapping_fragment>
#include <colorspace_fragment>`;

function noiseTexture(n = 256) {            // tileable value-noise fbm in R, second one in G, cellular-ish ridges in B
  const r = rng(77), d = new Uint8Array(n * n * 4), G = [0, 1, 2].map(() => Float32Array.from({ length: 64 * 64 }, r));
  const s = (g, x, y, p) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const q = (a, b) => g[((a % p + p) % p) + ((b % p + p) % p) * 64]; return lerp(lerp(q(xi, yi), q(xi + 1, yi), fx), lerp(q(xi, yi + 1), q(xi + 1, yi + 1), fx), fy); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 3; c++) {
    let v = 0, a = .5, p = c == 1 ? 8 : 4; for (let o = 0; o < 5; o++) { let q = s(G[c], x / n * p, y / n * p, p); if (c == 2) q = 1 - Math.abs(q * 2 - 1); v += q * a; a *= .5; p = Math.min(64, p * 2); }
    d[(y * n + x) * 4 + c] = clamp(v * 1.03) * 255; d[(y * n + x) * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// ---------- what the pixel towers can write: every pixel is an office window ----------
const FONT = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '57775', O: '75557', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71111', 8: '75757', 9: '75717', '+': '02720', '-': '00700', '%': '51245', '.': '00002', '!': '22202', '?': '71302', ':': '02020', "'": '22000', '/': '11244', '^': '02700', '_': '00007', ',': '00024', '(': '12221', ')': '42224', '=': '07070' };
const PW = 40, PH = 44;
const ART = {      // . off  a warm  b blue  w white  r red  g green  y yellow
  face: ['....yyyyyyyyyyy....', '...yyyyyyyyyyyyy...', '...yywwwwwwwyyyy...', '...ywwwwwwwwwwyy...', '..bbbbbbwwwbbbbbb..', '..b.wwwbbbbbwww.b..', '..b.wrwb.w.bwrw.b..', '..bbbbbb.w.bbbbbb..', '....wwwwwwwwwww....', '....wwwwwwwwwww....', '....wwrrrrrrrww....', '.....wwwwwwwww.....'],
  ouch: ['....yyyyyyyyyyy....', '...yyyyyyyyyyyyy...', '...yywwwwwwwyyyy...', '...ywwwwwwwwwwyy...', '..bbbbbbwwwbbbbbb..', '..brwwrbbbbbrwwrb..', '..bwrrwb.w.bwrrwb..', '..bbbbbb.w.bbbbbb..', '....wwwwwwwwwww....', '....wwwrrrrrwww....', '....wwrwwwwwrww....', '.....wwwwwwwww.....'],
  bin: ['......wwwww......', '..wwwwwwwwwwwww..', '..wwwwwwwwwwwww..', '...bbbbbbbbbbb...', '...bwbbwbbwbbb...', '...bwbbwbbwbbb...', '...bwbbwbbwbbb...', '...bwbbwbbwbbb...', '...bwbbwbbwbbb...', '...bwbbwbbwbbb...', '...bwbbwbbwbbb...', '....bbbbbbbbb....'],
  cup: ['....w..w..w......', '.....w..w..w.....', '....w..w..w......', '.................', '..aaaaaaaaaaa....', '..aaaaaaaaaaaaa..', '..aaaaaaaaaaa.a..', '..aaaaaaaaaaa.a..', '..aaaaaaaaaaaaa..', '..aaaaaaaaaaa....', '...aaaaaaaaa.....', '.wwwwwwwwwwwwww..'],
  batt: ['.wwwwwwwwwwwwwww..', '.w.............w..', '.w.rr..........www', '.w.rr..........www', '.w.rr..........www', '.w.rr..........www', '.w.............w..', '.wwwwwwwwwwwwwww..'],
  glass: ['wwwwwwwwwww', '.w.......w.', '.w.yyyyy.w.', '..w.yyy.w..', '...w.y.w...', '....w.w....', '....wyw....', '...w.y.w...', '..w..y..w..', '.w..yyy..w.', '.w.yyyyy.w.', 'wwwwwwwwwww'],
  down: ['..rrr..', '..rrr..', '..rrr..', '..rrr..', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], up: ['...g...', '..ggg..', '.ggggg.', 'ggggggg', '..ggg..', '..ggg..', '..ggg..', '..ggg..'],
};
const PC = { a: '#ffb45e', b: '#3d6bff', w: '#fff3e0', r: '#ff3322', g: '#3dff7a', y: '#ffd23d' };
class PixelTower {
  constructor() {
    this.c = document.createElement('canvas'); this.c.width = PW; this.c.height = PH; this.x = this.c.getContext('2d', { willReadFrequently: false });
    this.tex = new THREE.CanvasTexture(this.c); this.tex.magFilter = this.tex.minFilter = THREE.NearestFilter; this.tex.generateMipmaps = false; this.tex.colorSpace = THREE.SRGBColorSpace;
    this.q = []; this.t = 0; this.acc = 0; this.stock = 95; this.d = 0; this.idle = 0; this.cards = []; this.left = 9; this.cur = null; this.quiet = 0;
  }
  text(s, x, y, col = PC.a, k = 1) { this.x.fillStyle = col; for (const ch of String(s).toUpperCase()) { const g = FONT[ch]; if (g) for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++) if (g[r] >> (2 - b) & 1) this.x.fillRect(Math.round(x + b * k), Math.round(y + r * k), k, k); x += 4 * k; } return x; }
  mid(s, y, col, k = 1) { this.text(s, (PW - (String(s).length * 4 - 1) * k) / 2, y, col, k); }
  art(n, y, dx = 0) { const a = ART[n], w = a[0].length, x0 = Math.round((PW - w) / 2 + dx); a.forEach((r, j) => { for (let i = 0; i < w; i++) if (r[i] != '.') { this.x.fillStyle = PC[r[i]]; this.x.fillRect(x0 + i, y + j, 1, 1); } }); }
  show(draw, dur = 2.2, now = false) { if (now) this.q.length = 0, this.cur = null; if (this.q.length < 3) this.q.push({ draw, dur, t: 0 }); }
  update(dt) {
    this.t += dt; this.acc += dt; if (this.acc < 1 / 14) return; const h = this.acc; this.acc = 0; const x = this.x;
    x.fillStyle = '#000'; x.fillRect(0, 0, PW, PH);
    if (!this.cur && this.q.length) this.cur = this.q.shift();
    if (this.cur) { this.cur.t += h; this.cur.draw(this, this.cur.t); if (this.cur.t > this.cur.dur) this.cur = null; }
    else this.ticker();
    this.tex.needsUpdate = true;
  }
  ticker() {                                // nothing happening: the share price. It goes up when people go.
    const up = this.d >= 0, s = `PNFL ${this.stock.toFixed(1)} ${up ? '^' : '-'}${Math.abs(this.d).toFixed(1)}%   ${this.motto || 'WE ARE A FAMILY'}   `;
    const w = s.length * 4, o = Math.floor(this.t * 9) % w; this.text(s + s, 2 - o, 32, up ? PC.g : PC.r);
    if (this.hourglass) { this.art('glass', 9); return; }
    this.hist = this.hist || Array.from({ length: PW }, (_, i) => 12 + Math.sin(i * .5) * 2);
    if (Math.floor(this.t * 4) != this.ht) { this.ht = Math.floor(this.t * 4); this.hist.push(clamp((this.stock - 80) * .7 + Math.sin(this.t * 1.3) * 1.3 + Math.random() * 1.6, 1, 23)); this.hist.shift(); }
    this.hist.forEach((v, i) => { x_(this.x, up ? '#1d8a48' : '#8a1d18', i, 28 - v, 1, v); x_(this.x, up ? PC.g : PC.r, i, 28 - v, 1, 1); });
  }
}
const x_ = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, Math.round(b), w, Math.ceil(h)); };

// ---------- build ----------
export function createSkyline(ctx = {}) {
  const G = ctx.G || ctx, group = new THREE.Group(); group.name = 'skyline';
  const U = { uTime: { value: 0 }, uNoise: { value: noiseTexture() }, uZen: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uHor: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3(.8, .1, .4) }, uFlashDir: { value: new THREE.Vector3(1, .3, 0) } };
  for (const k of ['uSunAmt', 'uFlash', 'uLit', 'uHaze', 'uDark', 'uGain', 'uCloud', 'uStar', 'uPulse', 'uPulseR', 'uRain']) U[k] = { value: 0 }; U.uBlueR = { value: -50 };
  const mat = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) }, fragmentShader: COMMON + o.fragmentShader });

  // --- sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3800, 48, 24), mat({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; gl_Position.z=p.w*.99999; }`,
    fragmentShader: `varying vec3 vD;
    float cl(vec2 p){ float n=texture2D(uNoise,p).r*.62+texture2D(uNoise,p*2.7+.3).g*.27+texture2D(uNoise,p*7.1-.2).r*.14; return n; }
    void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d);
      // stars: they were always there, the city was too bright
      if(uStar>.01&&d.y>0.){ vec3 a=abs(d); vec2 q=(a.y>a.x&&a.y>a.z?d.xz/a.y:a.x>a.z?d.zy/a.x:d.xy/a.z)*90.; vec2 i=floor(q),f=fract(q)-.5; float h=h21(i+a.yy*0.); vec2 o=vec2(h21(i+7.),h21(i+13.))-.5; float s=smoothstep(.10,.0,length(f-o*.7))*step(.80,h); float tw=.6+.4*sin(uTime*(1.+h*4.)+h*90.);
        float band=smoothstep(.35,0.,abs(dot(d,normalize(vec3(.5,.45,-.75)))-.12)); float mw=band*(texture2D(uNoise,d.xz*.7+d.y).r*.8+.2)*texture2D(uNoise,d.zx*2.3).g;
        c+=(s*tw*vec3(1.,.95,.9)*(1.+h*3.)*(.5+band)+mw*vec3(.28,.34,.55)*.55)*uStar*smoothstep(.0,.16,d.y); }
      // sun or moon
      float sd=dot(d,uSunDir); float r=uSunAmt>.6?.99915:.99945; float disc=smoothstep(r-.00025,r+.0001,sd); c+=uSun*disc*(uSunAmt>.6?9.:3.4)*(uSunAmt>.6?1.:.55+.6*texture2D(uNoise,d.xy*9.).r)*smoothstep(-.02,.01,d.y);
      // clouds, lit from where the light is
      if(d.y>.004){ vec2 p=d.xz/(d.y+.16)*.085+uTime*vec2(.0011,.0005); float n=cl(p); float cov=1.-uCloud; float a=smoothstep(cov*.62+.12,cov*.62+.42,n);
        vec2 l=normalize(uSunDir.xz)*.018; float n2=cl(p+l*(1.2-d.y)); float lit=clamp((n-n2)*5.+.42,0.,1.);
        float sg=pow(max(sd,0.),4.); vec3 dark=mix(uMid,uZen,.55)*.42; vec3 hi=(uSun*uSunAmt*(.45+1.5*sg)+uHor*.42)*(.45+.55*smoothstep(.6,.0,d.y)); vec3 cc=mix(dark,hi,lit*lit)+hi*pow(1.-abs(a*2.-1.),2.)*sg*.8;
        cc+=vec3(.6,.72,1.)*uFlash*(pow(max(dot(d,uFlashDir),0.),7.)*2.4+.18)*(.35+n);
        c=mix(c,cc,a*smoothstep(.004,.075,d.y)*.93); }
      gl_FragColor=vec4(c*uGain*1.0,1.); ${TAIL} }`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -100; group.add(sky);

  // --- the city: one draw call. Boxes with a taper, every facade a grid of panes with real rooms behind them
  const r = rng(1995), B = [], P = 78, tall = [];
  const add = (x, y, z, w, h, d, o) => B.push({ x, y, z, w, h, d, taper: 1, ...o });
  const cityRot = .31, cR = Math.cos(cityRot), sR = Math.sin(cityRot);
  const pixT = [{ x: 178, z: -40, ry: -Math.PI / 2 - .16 }, { x: -98, z: 168, ry: Math.PI - .5 }];   // the towers that talk, one per window side
  for (let i = -17; i <= 17; i++) for (let j = -17; j <= 17; j++) {
    const cx = i * P, cz = j * P, D = Math.hypot(cx, cz); if (D < 62 || D > 1320) continue;
    const wx = cx * cR + cz * sR, wz = -cx * sR + cz * cR;
    if (pixT.some(p => Math.hypot(wx - p.x, wz - p.z) < 74)) continue;
    if (pixT.some(p => { const L = Math.hypot(p.x, p.z), k = (wx * p.x + wz * p.z) / L; return k > 0 && k < L && Math.abs(wx * p.z - wz * p.x) / L < 52; }) && D < 190) { add(cx, STREET, cz, 56, 90 + r() * 90, 56, st()); continue; }
    const core = Math.exp(-Math.pow(D / 640, 2)), n = r() < .35 && D > 120 ? 2 : 1;
    for (let q = 0; q < n; q++) {
      const w0 = n == 2 ? 27 : 38 + r() * 20, d0 = n == 2 ? 52 : 38 + r() * 20, ox = n == 2 ? (q ? 15 : -15) : 0;
      let h = 70 + core * 120 * r() + core * 330 * Math.pow(r(), 2.3) + 60 * r(); if (D < 130) h = Math.min(h, 235); if (D < 170 && h > 300) h = 300;
      const o = st(); let y = STREET, w = w0, d = d0, left = h; const tiers = h > 190 ? 2 + (r() * 3 | 0) : h > 130 && r() < .5 ? 2 : 1;
      for (let k = 0; k < tiers; k++) { const hh = k == tiers - 1 ? left : left * (.42 + r() * .25); add(cx + ox, y, cz, w, hh, d, { ...o }); y += hh; left -= hh; if (k < tiers - 1) { w *= .70 + r() * .16; d *= .70 + r() * .16; } }
      if (h > 170) { const cr = r(); if (cr < .28) { const ph = 18 + r() * 34; add(cx + ox, y, cz, w * .96, ph, d * .96, { ...o, taper: .02, style: 2 }); y += ph; } else if (cr < .5) { add(cx + ox, y, cz, w * .6, 9, d * .6, { ...o, style: 2 }); y += 9; } if (r() < .55 || h > 330) { const ah = 22 + r() * 38; add(cx + ox, y, cz, 1.6, ah, 1.6, { ...o, taper: .2, style: 2 }); y += ah; } if (h > 215) tall.push([cx + ox, y + .5, cz, r()]); }
      else if (D < 420) for (let a = 0; a < 3; a++) add(cx + ox + (r() - .5) * w * .6, y, cz + (r() - .5) * d * .6, 5 + r() * 8, 3 + r() * 4, 5 + r() * 8, { ...o, style: 2 });
    }
  }
  function st() { const k = r(), glass = k < .55; const pal = glass ? ['#1b2430', '#23303c', '#1a2a33', '#2a2d38'] : ['#6b5a4c', '#7a6a5c', '#54463e', '#6e6a68', '#7d5644']; return { seed: r() * 97, cw: glass ? 2.6 + r() * 1.6 : 3.2 + r() * 1.8, ch: 3.7 + r() * .6, style: glass ? 0 : 1, col: new THREE.Color(pal[r() * pal.length | 0]) }; }
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), geo = new THREE.InstancedBufferGeometry(); geo.index = box.index; geo.setAttribute('position', box.attributes.position); geo.setAttribute('normal', box.attributes.normal); geo.instanceCount = B.length;
  const A = (n, s, f) => { const a = new Float32Array(B.length * s); B.forEach((b, i) => a.set(f(b), i * s)); geo.setAttribute(n, new THREE.InstancedBufferAttribute(a, s)); };
  A('iPos', 3, b => [b.x, b.y, b.z]); A('iSize', 4, b => [b.w, b.h, b.d, b.taper]); A('iMeta', 4, b => [b.seed, b.cw, b.ch, b.style]); A('iCol', 3, b => [b.col.r, b.col.g, b.col.b]);
  const city = new THREE.Mesh(geo, mat({
    vertexShader: `attribute vec3 iPos,iCol; attribute vec4 iSize,iMeta; varying vec3 vW,vN,vC,vT; varying vec2 vF,vS; varying vec4 vM; varying float vTop;
    void main(){ vec3 s=iSize.xyz; float tp=mix(1.,iSize.w,position.y); vec3 p=position*s; p.xz*=tp; bool X=abs(normal.x)>.5; vec3 t=X?vec3(0.,0.,-sign(normal.x)):vec3(sign(normal.z),0.,0.);
      vF=vec2(dot(position*s,t),p.y+iPos.y+260.); vS=vec2(X?s.z:s.x,s.y); vTop=abs(normal.y); vM=iMeta; vC=iCol;
      mat3 R=mat3(modelMatrix); vN=R*normalize(normal+vec3(0.,(1.-iSize.w)*.4*(1.-vTop),0.)); vT=R*t; vec4 w=modelMatrix*vec4(p+iPos,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vW,vN,vC,vT; varying vec2 vF,vS; varying vec4 vM; varying float vTop;
    void main(){ vec3 V=vW-cameraPosition; float dist=length(V); V/=dist; vec3 N=normalize(vN),T=normalize(vT); float seed=vM.x; float hb=h11(seed*17.3);
      float ndl=max(dot(N,uSunDir),0.); vec3 amb=mix(uMid,uZen,.4)*.55+uHor*.16; vec3 lightc=uSun*uSunAmt*ndl*1.1+amb+vec3(.5,.62,1.)*uFlash*max(dot(N,uFlashDir)*.6+.4,0.)*.5; vec3 body=vC*lightc*uGain; vec3 col=body;
      float down=clamp((-vW.y)/260.,0.,1.);
      float alive=smoothstep(uDark-.015,uDark+.015,hb); alive*=mix(1.,step(.35,h11(floor(uTime*17.)+seed)),smoothstep(.03,.0,abs(hb-uDark-.01)));
      float wv=length(vW.xz)-uBlueR; float blue=smoothstep(0.,-26.,wv); float edge=exp(-abs(wv)*.035)*step(-49.,uBlueR);
      float pw=exp(-abs(length(vW.xz)-uPulseR)*.03)*uPulse;
      if(vTop>.5){ vec2 q=vW.xz; float g=texture2D(uNoise,q*.02).r; col=body*(.6+.7*g)+vec3(.02); col+=vec3(.02,.1,1.)*blue*.15; }
      else { vec2 cell=vM.yz; float nx=max(1.,floor(vS.x/cell.x)); cell.x=vS.x/nx; vec2 g=vec2((vF.x+vS.x*.5)/cell.x,vF.y/cell.y); vec2 id=floor(g),f=fract(g); vec2 fw=fwidth(g)+1e-4; float far=smoothstep(.35,1.1,max(fw.x,fw.y));
        bool glass=vM.w<.5; vec2 lo=glass?vec2(.035,.16):vec2(.2,.24),hi=glass?vec2(.965,.96):vec2(.8,.84); vec2 m=smoothstep(lo-fw,lo+fw,f)*(1.-smoothstep(hi-fw,hi+fw,f)); float win=mix(m.x*m.y,(hi.x-lo.x)*(hi.y-lo.y),far); if(vM.w>1.5)win=0.;
        float fl=h21(vec2(id.y,seed*9.1)),wn=h21(id+seed*37.); float sw=h21(vec2(floor(uTime*.07+wn*31.),wn*77.));
        float p=clamp(uLit*(glass?mix(.12,1.65,fl*fl):mix(.5,1.1,fl)),0.,1.); float lit=step(mix(wn,sw,.12),p); lit=mix(lit,p,far)*alive;
        // the glass: reflects the evening, every pane a hair differently
        vec3 n2=normalize(N+T*(wn-.5)*.05+vec3(0.,(fl-.5)*.03,0.)); vec3 R=reflect(V,n2); float fr=.16+.84*pow(1.-abs(dot(V,N)),3.); vec3 refl=R.y>0.?skyBase(R):mix(uHor*.35,uZen*.3,smoothstep(0.,-.5,R.y)); refl*=uGain; vec3 gl=mix(vC*.10*uGain,refl,glass?fr*.95+.05:fr*.55);
        // the rooms behind it
        vec3 tone=hb<.50?vec3(1.,.52,.18):hb<.80?vec3(1.,.70,.38):vec3(.52,.76,1.); tone=mix(tone,vec3(1.,.36,.10),step(.94,wn)); float room=1.;
        if(far<.9){ vec3 rd=vec3(dot(V,T),V.y,max(-dot(V,N),.03)); vec3 sz=vec3(cell,5.5+wn*3.); vec3 ro=vec3(f*cell,0.); vec3 tm=((step(0.,rd)*sz)-ro)/(rd+sign(rd)*1e-4); tm.z=sz.z/rd.z; float tt=min(tm.x,min(tm.y,tm.z)); vec3 hp=ro+rd*tt; float dz=hp.z/sz.z; float k=.55;
          if(tt==tm.y&&rd.y>0.){ k=.75+3.2*smoothstep(.22,.12,abs(fract(hp.z/2.4)-.5))*step(.2,hp.x/cell.x)*step(hp.x/cell.x,.8); } else if(tt==tm.y){ k=.22; } else if(tt==tm.z){ float ds=step(hp.y,1.25+.9*step(.6,fract(wn*7.)))*step(.2,fract(hp.x/cell.x*1.5+wn)); k=mix(.62,.16,ds); } else k=.42;
          float bl=step(1.-fract(wn*13.)*.55,f.y); k=mix(k,.36,bl*step(.55,fract(wn*5.))); room=mix(k*(1.1-dz*.45),.62,far); }
        vec3 inside=tone*room*(.55+.75*wn)*1.7;
        vec3 w=gl+inside*lit*(1.-fr*.35);
        // half health: the whole city gets the same error
        float tx=step(.38,h11(id.y*3.7+floor(seed)))*step(id.x/nx,.12+.8*h11(id.y*9.1+seed))*step(1.,mod(id.y,3.))*step(.12,id.x/nx); vec3 bs=mix(vec3(.004,.05,.95),vec3(1.1,1.2,1.5),mix(tx,.18,far))*1.25;
        w=mix(w,bs,blue*step(hb,2.)); col=mix(body,w,win); col+=vec3(.5,.7,1.)*edge*3.*win; col+=vec3(1.,.8,.5)*pw*win*step(.4,wn)*1.6;
        // light that comes up from the streets
        col+=vec3(1.,.50,.18)*exp(-(vW.y+260.)/34.)*.75*(1.-uGain*.6)*mix(1.,.15,clamp(uDark,0.,1.))*(1.-blue); }
      float hz=1.-exp(-dist*uHaze*(1.+2.2*down)); vec3 fg=skyBase(normalize(vec3(V.x,.012,V.z)))*uGain*(.95-.25*down); fg=mix(fg,vec3(.01,.06,.5),blue*.7); col=mix(col,fg,hz);
      gl_FragColor=vec4(col,1.); ${TAIL} }`,
  }));
  city.frustumCulled = false; city.rotation.y = cityRot; group.add(city);

  // --- our own tower below and above the office: only seen from outside
  const H = [{ x: 0, y: STREET, z: 0, w: 40.4, h: 258.6, d: 30.4, taper: 1, cw: 3.3, ch: 4 }, { x: 0, y: 9.9, z: 0, w: 40.4, h: 34, d: 30.4, taper: 1, cw: 3.3, ch: 4 }, { x: 0, y: 43.9, z: 0, w: 30, h: 16, d: 22, taper: .55, cw: 3.3, ch: 4 }, { x: 0, y: 59, z: 0, w: 1.4, h: 34, d: 1.4, taper: .15, cw: 3, ch: 4, style: 2 }].map((b, i) => ({ seed: 41.7 + i * .001, style: 0, col: new THREE.Color('#141a24'), ...b }));
  const hg = new THREE.InstancedBufferGeometry(); hg.index = box.index; hg.setAttribute('position', box.attributes.position); hg.setAttribute('normal', box.attributes.normal); hg.instanceCount = H.length;
  for (const [n, z, f] of [['iPos', 3, b => [b.x, b.y, b.z]], ['iSize', 4, b => [b.w, b.h, b.d, b.taper]], ['iMeta', 4, b => [b.seed, b.cw, b.ch, b.style]], ['iCol', 3, b => [b.col.r, b.col.g, b.col.b]]]) { const a = new Float32Array(H.length * z); H.forEach((b, i) => a.set(f(b), i * z)); hg.setAttribute(n, new THREE.InstancedBufferAttribute(a, z)); }
  const hq = new THREE.Mesh(hg, city.material); hq.frustumCulled = false; group.add(hq);

  // --- streets with traffic
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3400, 3400).rotateX(-Math.PI / 2), mat({
    vertexShader: `varying vec3 vW; varying vec2 vQ; void main(){ vQ=position.xz; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vW; varying vec2 vQ;
    vec3 cars(float s,float a){ vec3 c=vec3(0.); for(int k=0;k<2;k++){ float dir=k==0?1.:-1.; float o=a-dir*3.2; float x=s*dir+uTime*(13.+4.*dir); float i=floor(x/15.),f=(fract(x/15.)-.5)*15.; float h=h21(vec2(i,dir+7.)); c+=step(.35,h)*exp(-(f*f*.10+o*o*.35))*(k==0?vec3(1.7,1.5,1.1):vec3(1.8,.16,.06)); } return c; }
    void main(){ vec3 V=vW-cameraPosition; float dist=length(V); V/=dist; vec2 q=(fract(vQ/78.)-.5)*78.; vec2 a=q; vec3 c=vec3(.012)*uGain; float st=max(smoothstep(12.,6.,abs(a.x)),smoothstep(12.,6.,abs(a.y)));
      float on=mix(1.,.06,clamp(uDark,0.,1.)); c+=vec3(1.,.48,.16)*st*.20*on; c+=(cars(vQ.y,a.x)+cars(vQ.x+400.,a.y))*2.4*on; vec2 lp=abs(fract(vQ/19.5)-.5); c+=vec3(1.,.6,.25)*exp(-dot(lp,lp)*60.)*st*1.3*on;
      float hz=1.-exp(-dist*uHaze*2.6); c=mix(c,skyBase(normalize(vec3(V.x,.012,V.z)))*uGain*.7,hz); gl_FragColor=vec4(c,1.); ${TAIL} }`,
  })); ground.position.y = STREET; ground.rotation.y = cityRot; ground.frustumCulled = false; group.add(ground);

  // --- clouds below us: this is a very tall building
  const mist = new THREE.InstancedMesh(new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), mat({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vW; varying float vI; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vI=float(gl_InstanceID); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vW; varying float vI; void main(){ vec3 V=normalize(vW-cameraPosition); float D=length(vW.xz); vec2 p=vW.xz*.00055+uTime*vec2(.0012,.0004)*(1.+vI*.3)+vI*.21; float n=texture2D(uNoise,p).r*.7+texture2D(uNoise,p*3.7).g*.3; float a=smoothstep(.50,.80,n)*.55*smoothstep(1300.,500.,D)*smoothstep(40.,150.,D); float s=pow(max(dot(V,uSunDir),0.),3.);
      vec3 c=(mix(uHor,uMid,.45)*.55+uSun*uSunAmt*(.10+.6*s))*uGain+vec3(.6,.7,1.)*uFlash*.35; gl_FragColor=vec4(c,a); ${TAIL} }`,
  }), 4); { const m = new THREE.Matrix4(); for (let i = 0; i < 4; i++) mist.setMatrixAt(i, m.makeTranslation(0, -128 + i * 13, 0)); } mist.frustumCulled = false; mist.renderOrder = -50; group.add(mist);

  // --- red lights on the tall ones
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tall.flatMap(t => [t[0], t[1], t[2]])), 3)); bg.setAttribute('s', new THREE.BufferAttribute(new Float32Array(tall.map(t => t[3])), 1));
  const beacons = new THREE.Points(bg, mat({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float s; uniform float uTime; varying float vB; void main(){ vB=pow(max(0.,sin(uTime*(1.5+s)+s*40.)),6.); vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(5200./-v.z,5.,34.)*(.5+vB); }`, fragmentShader: `varying float vB; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.09,.04)*(exp(-d*d*7.)*3.+exp(-d*d*60.)*8.)*vB*step(d,1.),1.); ${TAIL} }` })); beacons.rotation.y = cityRot; beacons.frustumCulled = false; group.add(beacons);

  // --- the towers that talk: a facade of 40 x 44 offices, somebody switches every single light
  const pix = new PixelTower(); const PWm = 62, PHm = 88, py0 = -25;
  const pg = new THREE.PlaneGeometry(PWm, PHm), pm = mat({
    uniforms: { uMap: { value: pix.tex }, uPix: { value: new THREE.Vector2(PW, PH) } },
    vertexShader: `varying vec2 vU; varying vec3 vW,vN; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec2 uPix; varying vec2 vU; varying vec3 vW,vN; void main(){ vec3 V=vW-cameraPosition; float dist=length(V); V/=dist; vec2 g=vU*uPix,id=floor(g),f=fract(g),fw=fwidth(g); vec2 m=smoothstep(vec2(.07,.11)-fw,vec2(.07,.11)+fw,f)*(1.-smoothstep(vec2(.93,.89)-fw,vec2(.93,.89)+fw,f)); float w=mix(m.x*m.y,.7,smoothstep(.4,1.,fw.x)); vec3 t=texture2D(uMap,(id+.5)/uPix).rgb; float n=h21(id+3.); float on=smoothstep(.02,.2,max(t.r,max(t.g,t.b)));
      vec3 R=reflect(V,normalize(vN+vec3((n-.5)*.03,0.,0.))); vec3 gl=skyBase(R)*uGain*.42+vec3(.004); float rm=.8+.5*n-.45*smoothstep(.45,.1,f.y)*step(.4,fract(n*7.))+.5*smoothstep(.75,.85,f.y); vec3 c=mix(vec3(.02,.022,.03)*(uGain+.2),mix(gl,t*2.3*rm,on),w); float bl=smoothstep(0.,-26.,length(vW.xz)-uBlueR); c=mix(c,mix(vec3(.004,.05,.95),vec3(1.4),on)*1.3*w,bl);
      float hz=1.-exp(-dist*uHaze*.6); c=mix(c,skyBase(normalize(vec3(V.x,.02,V.z)))*uGain,hz); gl_FragColor=vec4(c,1.); ${TAIL} }`,
  });
  const bodyM = new THREE.MeshBasicMaterial({ color: 0x06070a, fog: false });
  for (const p of pixT) { const o = new THREE.Group(); o.position.set(p.x, 0, p.z); o.rotation.y = p.ry; const f = new THREE.Mesh(pg, pm); f.position.set(0, py0 + PHm / 2, .2); const b = new THREE.Mesh(new THREE.BoxGeometry(PWm + 5, PHm + 9 - py0 - STREET - 60, 34), bodyM); b.position.set(0, (py0 + PHm + 6) - (PHm + 9 - py0 - STREET - 60) / 2, -17.2); o.add(f, b); group.add(o); }

  // --- rain: streaks around the building and water on the glass
  const RN = 1500, rg = new THREE.InstancedBufferGeometry(), rb = new THREE.PlaneGeometry(1, 1); rg.index = rb.index; rg.setAttribute('position', rb.attributes.position); rg.instanceCount = RN; { const a = new Float32Array(RN * 4), q = rng(5); for (let i = 0; i < RN; i++) { const an = q() * 6.283, R = 23 + q() * q() * 46; a.set([Math.cos(an) * R * 1.12, q() * 40, Math.sin(an) * R, q()], i * 4); } rg.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4)); }
  const rain = new THREE.Mesh(rg, mat({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 iR; uniform float uTime,uRain; varying float vA; varying vec2 vP; void main(){ vP=position.xy; vec3 c=iR.xyz; float sp=34.+iR.w*14.; c.y=mod(iR.y-uTime*sp,40.)-16.; c.x+=c.y*.10; vec3 r=normalize(cross(vec3(.1,-1.,0.),c-cameraPosition)); vec3 p=c+r*position.x*(.018+.0006*length(c.xz))+vec3(.1,-1.,0.)*position.y*(1.5+iR.w); vA=step(iR.w,uRain)*(.35+.65*iR.w); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying float vA; varying vec2 vP; void main(){ vec3 c=(uHor*.55*uGain+vec3(.05,.06,.08)+vec3(.7,.8,1.)*uFlash*1.4)*vA*(1.-abs(vP.y)*1.9)*.75; gl_FragColor=vec4(max(c,0.),1.); ${TAIL} }` }));
  rain.frustumCulled = false; rain.renderOrder = 4; group.add(rain);
  const glassM = mat({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vU; varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vU=vec2(uv.x,uv.y); vU=position.xy; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uRain; varying vec2 vU; varying vec3 vW;
    vec3 drop(vec2 p,float cw,float ch,float sp,float th){ // running drops with a tail: xy = normal, z = mask
      vec2 q=p/vec2(cw,ch); float col=floor(q.x); float h=h11(col*7.7+cw*91.); q.y+=uTime*sp*(.6+h)+h*17.; float row=floor(q.y); float k=h21(vec2(col,row)); if(k>th)return vec3(0.); vec2 f=vec2(fract(q.x)-.5,fract(q.y)); float y=.25+.18*sin(uTime*(1.+k*2.)+k*40.); float wob=(texture2D(uNoise,vec2(p.y*.09+k,k)).r-.5)*.5; vec2 d=vec2((f.x-(k/th-.5)*.35-wob)*cw,(f.y-y)*ch); float R=.035+.02*k; float m=smoothstep(R,R*.6,length(d*vec2(1.,.75))); float tail=smoothstep(R*.75,R*.1,abs(d.x))*step(0.,d.y)*smoothstep(ch*.66,0.,d.y); vec2 n=d/R; return vec3(mix(vec2(n.x,.2),n,m)*max(m,tail*.6),max(m,tail*.55)); }
    void main(){ vec2 p=vU; vec3 a=drop(p,.23,1.9,.34,.55)+drop(p+3.1,.37,2.9,.55,.5); vec2 g=p/.13,i=floor(g),f=fract(g)-.5; float h=h21(i); float life=fract(uTime*.05*(.5+h)+h*9.); vec2 o=(vec2(h21(i+3.),h21(i+5.))-.5)*.6; float R=(.12+.22*h)*(1.-life*.5)*step(.45,h); vec2 d=f-o; float s=smoothstep(R,R*.5,length(d)); a+=vec3(d/max(R,.01)*s,s*.7);
      a.z*=uRain; if(a.z<.01)discard; vec3 V=normalize(vW-cameraPosition); float up=clamp(-a.y*.5+.5,0.,1.); vec3 c=mix(uHor*1.1*uGain+vec3(1.,.55,.25)*.12*(1.-uDark),uZen*.25*uGain,1.-up)+vec3(.7,.82,1.)*uFlash*.9*up; c+=vec3(1.)*smoothstep(.75,1.,dot(normalize(vec3(a.xy,.6)),normalize(vec3(-.5,.6,.6))))*.10; gl_FragColor=vec4(c,clamp(a.z,0.,1.)*.62); ${TAIL} }` });
  const panes = []; const glass = (list) => { panes.splice(0).forEach(p => group.remove(p)); for (const w of list) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.h), glassM); m.position.set(w.x, w.y ?? w.h / 2, w.z); m.rotation.y = w.ry || 0; m.renderOrder = 5; panes.push(m); group.add(m); } };
  if (ctx.glass) glass(ctx.glass);

  // --- lightning
  const LN = 72, lp = new Float32Array(LN * 6), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); { const ix = []; for (let i = 0; i < LN - 1; i++) if (i != 47) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); lg.setIndex(ix); }
  const boltM = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 6, 9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); const bolt = new THREE.Mesh(lg, boltM); bolt.frustumCulled = false; bolt.visible = false; group.add(bolt);
  let boltT = 9, boltP = 0, next = 6;
  function strike(power = 1, az = null) {
    const cam = G.camera; if (az == null) { let a = Math.random() * 6.28; if (cam) { const d = cam.getWorldDirection(new THREE.Vector3()); a = Math.atan2(d.x, d.z) + (Math.random() - .5) * .9; } az = a; }
    const D = 420 + Math.random() * 420, x = Math.sin(az) * D, z = Math.cos(az) * D, rx = Math.cos(az), rz = -Math.sin(az); U.uFlashDir.value.set(x, D * .28, z).normalize(); boltT = 0; boltP = power; bolt.visible = true;
    let ox = 0, y = 330; const pt = []; for (let i = 0; i < LN; i++) { if (i == 48) { const s = pt[14 + (Math.random() * 14 | 0)]; ox = s[0]; y = s[1]; } const br = i >= 48; ox += (Math.random() - .5) * 26 + (br ? 9 : 0); y -= br ? 7 : 420 / 48 * (.6 + Math.random() * .8); const w = (br ? .8 : 1.7) * (1 - (br ? (i - 48) / 24 : i / 48) * .6) * D / 420; pt.push([ox, y]); lp.set([x + rx * (ox - w), y, z + rz * (ox - w), x + rx * (ox + w), y, z + rz * (ox + w)], i * 6); } lg.attributes.position.needsUpdate = true;
    G.bus?.emit?.('lightning', { power, delay: D / 900 });
  }

  // ---------- running it ----------
  const cur = {}, S = { p: 0, target: 0, ending: null, blue: 0, blueT: 0 }, light = { sunDir: U.uSunDir.value, sun: new THREE.Color(), sky: new THREE.Color(), horizon: new THREE.Color(), sunAmt: 1, flash: 0, rain: 0, night: 0 };
  const mixK = (a, b, k) => { const o = {}; for (const n in b) o[n] = n == 'p' ? 0 : a[n]?.isVector3 ? a[n].clone().lerp(b[n], k) : lerp(a[n], b[n], k); return o; };
  const at = (p) => { let i = 0; while (i < DAY.length - 2 && p > DAY[i + 1].p) i++; return mixK(DAY[i], DAY[i + 1], clamp((p - DAY[i].p) / (DAY[i + 1].p - DAY[i].p))); };
  function apply(k, f) { for (const n in k) { if (n == 'p') continue; if (cur[n] == null) cur[n] = k[n]?.isVector3 ? k[n].clone() : k[n]; else if (k[n]?.isVector3) cur[n].lerp(k[n], f); else cur[n] = lerp(cur[n], k[n], f); } }
  apply(at(0), 1);
  const api = {
    group, uniforms: U, light, pix, strike, glass, state: S, hq, life: null,
    /** n beaten of total: the day moves on, the lights go out */
    setProgress(n, total = 10, now = false) { S.ending = null; S.target = clamp(n / Math.max(1, total - 1)); pix.left = total - n; if (now) { S.p = S.target; apply(at(S.p), 1); } },
    /** 0..1: the blue screen rolls through the city */
    setPhase2(k) { S.blueT = k; },
    setEnding(kind) { S.ending = kind; if (kind) S.blueT = 0; },          // 'win' | 'lose' | null
    pulse(a = 1) { U.uPulse.value = a; U.uPulseR.value = 60; },
    update(a, b, state) {          // (G, dt) from the room, (dt, t) from anywhere else
      const dt = typeof a == 'number' ? a : b; if (typeof a != 'number' && G.room?.time != null && !S.free) { S.target = G.room.time; if (Math.abs(S.target - S.p) > .28) { S.p = S.target; apply(at(S.p), 1); } }
      if (state && typeof state == 'object') { if (state.beaten != null && state.total) api.setProgress(state.beaten, state.total); if (state.phase2 != null) S.blueT = state.phase2; }
      const cam = G.camera; if (cam && cam.far < 5000) { cam.far = 5000; cam.updateProjectionMatrix(); }
      const ok = G.room?.osworld?.k || 0; group.visible = ok < .72; if (!group.visible) { S.blue = S.blueT; U.uTime.value += dt; light.flash = 0; if (api.life) api.life.update(0); return; }      // inside the operating system there is no weather
      U.uTime.value += dt; S.p += clamp(S.target - S.p, -dt * .05, dt * .05); const k = S.ending == 'win' ? WIN : S.ending == 'lose' ? LOSE : at(S.p); apply(k, 1 - Math.exp(-dt * (S.ending ? .45 : 2)));
      U.uZen.value.copy(cur.zen); U.uMid.value.copy(cur.mid); U.uHor.value.copy(cur.hor); U.uSun.value.copy(cur.sun); U.uSunAmt.value = cur.amt; U.uLit.value = cur.lit; U.uCloud.value = cur.cloud; U.uHaze.value = cur.haze; U.uRain.value = cur.rain; U.uStar.value = cur.star; U.uDark.value = cur.dark; U.uGain.value = cur.gain;
      const e = cur.el; U.uSunDir.value.set(.80, e, .40 + e * .5).normalize(); rain.visible = cur.rain > .02; for (const p of panes) p.visible = cur.rain > .02;
      S.blue += clamp(S.blueT - S.blue, -dt * .9, dt * .75); U.uBlueR.value = S.blue <= 0 ? -50 : Math.pow(S.blue, 1.7) * 1500;
      if (U.uPulse.value > 0) { U.uPulse.value = Math.max(0, U.uPulse.value - dt * .7); U.uPulseR.value += dt * 420; }
      boltT += dt; next -= dt; if (cur.bolt > .05 && next < 0) { next = 3 + Math.random() * 14 / (.3 + cur.bolt); strike(.5 + Math.random() * .6); }
      const fl = boltT < 1.2 ? boltP * (Math.exp(-boltT * 9) + .7 * Math.exp(-Math.pow((boltT - .17) * 16, 2)) + .4 * Math.exp(-Math.pow((boltT - .34) * 12, 2))) : 0; U.uFlash.value = fl; bolt.visible = boltT < .42; boltM.opacity = clamp(fl * 1.5);
      light.sun.setRGB(cur.sun.x, cur.sun.y, cur.sun.z); light.sky.setRGB(cur.mid.x, cur.mid.y, cur.mid.z); light.horizon.setRGB(cur.hor.x, cur.hor.y, cur.hor.z); light.sunAmt = cur.amt * cur.gain; light.flash = fl; light.rain = cur.rain; light.night = 1 - cur.gain;
      api.quiet?.(dt); pix.update(dt); if (api.life) try { api.life.update(dt); } catch (e) { console.error('[skylife]', e); api.life = null; }
      if (cam) { const out = Math.abs(cam.position.x) > 19.5 || cam.position.z > 17.5 || cam.position.y > 9; hq.visible = out && !G.scene?.getObjectByName?.('tower')?.visible; }      // the ending brings its own tower
    },
  };
  // --- the big tower comments on the fight
  const bus = G.bus; if (bus?.on) {
    const st = (d) => { pix.d = clamp(pix.d * .5 + d, -30, 30); pix.stock = clamp(pix.stock * (1 + d / 100), 80, 112); }; let quiet = 0, lastHit = 0;
    bus.on('hit', (e) => { st(.8); quiet = 0; const n = Math.round(e?.dmg || 0); if (n >= 18 && U.uTime.value - lastHit > 1.5) { lastHit = U.uTime.value; pix.show((p, t) => { p.mid('-' + n, 10, t % .3 < .16 ? PC.w : PC.r, 3); p.art('up', 29); }, 1.1, true); api.pulse(.8); } });
    bus.on('bossHurt', () => { st(-1.6); quiet = 0; if (!pix.cur) pix.show((p, t) => { p.art('ouch', 10, Math.sin(t * 40) * (t < .4 ? 1.5 : 0)); p.mid('OW', 27, PC.r, 2); }, 1.3); });
    bus.on('heal', () => pix.show((p, t) => { p.art('cup', 8); p.mid('BREAK', 25, PC.a); p.mid('UNPAID', 32, t % .5 < .3 ? PC.r : '#000'); }, 1.9, true));
    bus.on('exhausted', () => pix.show((p, t) => { if (t % .5 < .34) p.art('batt', 13); p.mid('BURNOUT', 26, PC.r); }, 1.7, true));
    bus.on('empDead', () => { st(6.5); pix.show((p, t) => { p.art('bin', 14 + (t < .2 ? 1 : 0)); const y = Math.min(6, t * 26 - 6); if (t < .5) { p.x.fillStyle = PC.w; p.x.fillRect(18, y, 4, 5); } p.mid('SAVED', 31, PC.g); p.mid('1 SALARY', 37, PC.g); }, 3.2, true); });
    bus.on('half', () => { pix.show((p, t) => { p.mid(':(', 12, PC.w, 3); p.mid('CEO.EXE', 32, PC.w); }, 6, true); S.blueT = 1; strike(1.6); });
    bus.on('bossDead', () => pix.show((p, t) => { p.mid('NOW', 8, PC.g, 2); p.mid('HIRING', 22, t % .6 < .4 ? PC.g : PC.y); p.mid('1 CEO', 30, PC.w); }, 12, true));
    // back to an ordinary evening for every new try; the blue screen and the endings belong to their moment
    bus.on('phase', (e) => { S.blueT = (e?.n ?? e) === 2 ? 1 : 0; }); bus.on('empEnter', () => { S.blueT = 0; if (G.boss?.phase !== 2) S.blue = 0; S.ending = null; quiet = 0; });
    bus.on('bossDead', () => { S.blueT = 0; S.blue = 0; api.setEnding('lose'); }); bus.on('runEnd', (e) => { if (e?.won) { S.blueT = 0; S.blue = 0; api.setEnding('win'); } }); bus.on('state', (e) => { if (e?.to === 'title') { S.ending = null; S.blueT = S.blue = 0; } });
    bus.on('attack', () => { quiet = 0; });
    api.quiet = (dt) => { quiet += dt; pix.hourglass = quiet > 9; };
  }
  import('./skylife.js').then(m => { api.life = m.createSkylife(G, api); group.add(api.life.group); }).catch(e => console.error('[skylife] not loaded', e));
  return api;
}
export const create = (G) => createSkyline({ G, glass: [{ x: 19.12, z: 0, w: 28, h: 9, ry: -Math.PI / 2 }, { x: 12, z: 14.12, w: 14, h: 9, ry: Math.PI }, { x: -12, z: 14.12, w: 14, h: 9, ry: Math.PI }] });
export { PC, ART, PW, PH };
