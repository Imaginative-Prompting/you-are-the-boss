// FX (S14): the sprite atlas (drawn here, in code) and a stateless GPU particle system. One draw call for all of it.
import * as THREE from 'three';
export const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[(Math.random() * a.length) | 0];
export const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const colCache = new Map(), tmpC = new THREE.Color();
export function lin(c) { // hex | css | THREE.Color | [r,g,b] linear -> [r,g,b] linear
  if (Array.isArray(c)) return c;
  if (c && c.isColor) return [c.r, c.g, c.b];
  let v = colCache.get(c);
  if (!v) { tmpC.set(c === undefined ? 0xffffff : c); v = [tmpC.r, tmpC.g, tmpC.b]; colCache.set(c, v); }
  return v;
}
export const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export const TAIL = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const CELL = { glow: 0, spark: 1, smoke: 2, smoke2: 3, smoke3: 4, dust: 5, pixel: 6, ring: 7, flare: 8, shard: 9, bit: 10, spade: 11, heart: 12, club: 13, diamond: 14, window: 15,
  hourglass: 16, pointer: 17, ok: 18, close: 19, mine: 20, flag: 21, one: 22, two: 23, three: 24, clip: 25, floppy: 26, disc: 27, warn: 28, drop: 29, confetti: 30, help: 31,
  dollar: 32, plus: 33, zero: 34, bin1: 35, hash: 36, slash: 37, star: 38, sad: 39, steam: 40, folder: 41, bin: 42, wait: 43, bubble: 44, at: 45, mail: 46, zz: 47 };

export function noise2(seed) {
  const p = new Float32Array(4096); let s = seed * 7919 + 13;
  for (let i = 0; i < 4096; i++) { s = (s * 16807) % 2147483647; p[i] = s / 2147483647; }
  const at = (x, y) => p[(x & 63) + (y & 63) * 64], f = t => t * t * (3 - 2 * t);
  const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = f(x - xi), v = f(y - yi); return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v; };
  return (x, y) => n(x, y) * .5 + n(x * 2, y * 2) * .27 + n(x * 4, y * 4) * .15 + n(x * 8, y * 8) * .08;
}

function makeAtlas() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S * 8; const g = c.getContext('2d');
  const cell = (i, fn) => { g.save(); g.translate((i % 8) * S, (i >> 3) * S); g.beginPath(); g.rect(1, 1, S - 2, S - 2); g.clip(); g.translate(S / 2, S / 2); fn(); g.restore(); };
  const rad = (r, stops) => { const G = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([o, a]) => G.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = G; g.fillRect(-64, -64, 128, 128); };
  const poly = pts => { g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); };
  cell(0, () => rad(62, [[0, 1], [.12, .75], [.35, .28], [.65, .07], [1, 0]]));
  cell(1, () => { const G = g.createLinearGradient(0, -60, 0, 60); G.addColorStop(0, 'rgba(255,255,255,0)'); G.addColorStop(.75, 'rgba(255,255,255,1)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.beginPath(); g.ellipse(0, 0, 16, 60, 0, 0, TAU); g.fill(); });
  for (let k = 0; k < 3; k++) { // smoke: fbm in a soft ball, lit from above
    const n = noise2(3 + k), im = g.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (x - 64) / 62, dy = (y - 64) / 62, r = Math.hypot(dx, dy), m = n(x / 21 + 9 * k, y / 21), m2 = n(x / 21 + 9 * k, (y + 9) / 21);
      const a = clamp((1 - r * r) * 1.25 - (1 - m) * 1.05 * (.5 + r), 0, 1), l = clamp(.72 + (m2 - m) * 1.9 - dy * .22, .25, 1), i = (x + y * S) * 4;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * l; im.data[i + 3] = r < 1 ? 255 * Math.pow(a, .8) : 0;
    }
    g.putImageData(im, (2 + k) * S, 0);
  }
  cell(6, () => { g.fillStyle = '#fff'; g.fillRect(-44, -44, 88, 88); });
  cell(7, () => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.shadowColor = '#fff'; g.shadowBlur = 10; g.beginPath(); g.arc(0, 0, 50, 0, TAU); g.stroke(); });
  cell(8, () => { rad(40, [[0, 1], [.2, .5], [1, 0]]); g.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { g.rotate(TAU / 4); g.beginPath(); g.moveTo(-5, 0); g.quadraticCurveTo(0, -8, 0, -62); g.quadraticCurveTo(0, -8, 5, 0); g.fill(); } });
  cell(9, () => { g.fillStyle = '#fff'; poly([[-34, 40], [6, -54], [38, 22]]); g.fill(); });
  cell(10, () => { g.fillStyle = '#fff'; poly([[-40, -30], [30, -38], [42, 26], [-10, 40], [-38, 18]]); g.fill(); g.fillStyle = 'rgba(60,70,110,.5)'; g.fillRect(-26, -16, 44, 5); g.fillRect(-24, 0, 50, 5); });
  const txt = (i, s, px, col = '#fff', font = 'Georgia,serif') => cell(i, () => { g.font = `bold ${px}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 0, 6); });
  const heart = () => { g.beginPath(); g.moveTo(0, 48); g.bezierCurveTo(-70, -4, -44, -58, 0, -24); g.bezierCurveTo(44, -58, 70, -4, 0, 48); g.fill(); };
  cell(12, () => { g.fillStyle = '#e8202e'; heart(); });
  cell(14, () => { g.fillStyle = '#e8202e'; poly([[0, -54], [38, 0], [0, 54], [-38, 0]]); g.fill(); });
  cell(11, () => { g.fillStyle = '#15161c'; g.save(); g.rotate(Math.PI); g.translate(0, 6); heart(); g.restore(); poly([[-18, 54], [0, 12], [18, 54]]); g.fill(); });
  cell(13, () => { g.fillStyle = '#15161c'; for (const [x, y] of [[0, -26], [-25, 8], [25, 8]]) { g.beginPath(); g.arc(x, y, 22, 0, TAU); g.fill(); } poly([[-18, 54], [0, 0], [18, 54]]); g.fill(); });
  const bevel = (x, y, w, h) => { g.fillStyle = '#c3c5ca'; g.fillRect(x, y, w, h); g.fillStyle = '#fff'; g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h); g.fillStyle = '#4a4c55'; g.fillRect(x, y + h - 3, w, 3); g.fillRect(x + w - 3, y, 3, h); };
  const ex = (r, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-r, -r); g.lineTo(r, r); g.moveTo(r, -r); g.lineTo(-r, r); g.stroke(); };
  cell(15, () => { bevel(-58, -42, 116, 84); g.fillStyle = '#0a1f8f'; g.fillRect(-54, -38, 108, 17); bevel(38, -36, 13, 13); g.fillStyle = '#d3202c'; g.beginPath(); g.arc(-32, 2, 14, 0, TAU); g.fill(); g.save(); g.translate(-32, 2); ex(6, '#fff', 5); g.restore(); g.fillStyle = '#222'; g.fillRect(-8, -6, 54, 4); g.fillRect(-8, 4, 40, 4); bevel(-18, 20, 38, 15); });
  cell(16, () => { g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 6; poly([[-32, -50], [32, -50], [5, 0], [32, 50], [-32, 50], [-5, 0]]); g.fill(); g.stroke(); g.fillStyle = '#111'; poly([[-18, -22], [18, -22], [0, 2]]); g.fill(); poly([[-24, 46], [24, 46], [0, 24]]); g.fill(); });
  cell(17, () => { g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 6; g.lineJoin = 'round'; poly([[-26, -52], [-26, 34], [-7, 17], [6, 48], [20, 42], [8, 12], [33, 11]]); g.stroke(); g.fill(); });
  cell(18, () => { bevel(-50, -24, 100, 48); g.font = 'bold 28px Tahoma,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#111'; g.fillText('OK', 0, 2); });
  cell(19, () => { bevel(-34, -34, 68, 68); ex(15, '#111', 9); });
  cell(20, () => { g.strokeStyle = '#101014'; g.lineWidth = 8; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-52, 0); g.lineTo(52, 0); g.stroke(); g.rotate(TAU / 8); } g.fillStyle = '#101014'; g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(12, 12, 8, 0, TAU); g.fill(); });
  cell(21, () => { g.fillStyle = '#111'; g.fillRect(-3, -40, 7, 84); g.fillRect(-28, 40, 56, 8); g.fillStyle = '#e8202e'; poly([[-3, -46], [-44, -22], [-3, 0]]); g.fill(); });
  txt(22, '1', 96, '#1838e0', 'Verdana,Arial'); txt(23, '2', 96, '#128024', 'Verdana,Arial'); txt(24, '3', 96, '#e01818', 'Verdana,Arial');
  cell(25, () => { g.strokeStyle = '#eef3fa'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, -22); g.lineTo(16, 28); g.arc(0, 28, 16, 0, Math.PI); g.lineTo(-16, -34); g.arc(4, -34, 20, Math.PI, 0); g.lineTo(24, 34); g.stroke(); });
  cell(26, () => { g.fillStyle = '#23242b'; g.fillRect(-42, -42, 84, 84); g.fillStyle = '#c9ccd3'; g.fillRect(-20, -42, 40, 28); g.fillStyle = '#23242b'; g.fillRect(4, -38, 10, 20); g.fillStyle = '#f3f3f3'; g.fillRect(-28, 0, 56, 42); });
  cell(27, () => { const G = g.createConicGradient(0, 0, 0); ['#fff', '#9cf', '#fbd', '#cfc', '#fff', '#bdf', '#fdb', '#fff'].forEach((k, i) => G.addColorStop(i / 7, k)); g.fillStyle = G; g.beginPath(); g.arc(0, 0, 56, 0, TAU); g.arc(0, 0, 14, 0, TAU, true); g.fill('evenodd'); });
  cell(28, () => { g.fillStyle = '#ffcf1a'; g.strokeStyle = '#111'; g.lineWidth = 7; g.lineJoin = 'round'; poly([[0, -50], [52, 44], [-52, 44]]); g.fill(); g.stroke(); g.fillStyle = '#111'; g.fillRect(-5, -20, 10, 34); g.fillRect(-5, 22, 10, 10); });
  cell(29, () => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 14, 28, 0, TAU); g.fill(); poly([[-24, 0], [0, -52], [24, 0]]); g.fill(); });
  cell(30, () => { g.fillStyle = '#fff'; g.fillRect(-22, -44, 44, 88); });
  cell(31, () => { g.fillStyle = '#fffbd0'; g.strokeStyle = '#222'; g.lineWidth = 5; g.beginPath(); g.roundRect(-50, -46, 100, 74, 14); g.fill(); g.stroke(); poly([[-12, 28], [-24, 54], [12, 28]]); g.fill(); g.font = 'bold 56px Tahoma,Arial'; g.textAlign = 'center'; g.fillStyle = '#1838e0'; g.fillText('?', 0, 12); });
  txt(32, '$', 104, '#e9ffe9'); cell(33, () => { g.fillStyle = '#fff'; g.fillRect(-12, -42, 24, 84); g.fillRect(-42, -12, 84, 24); });
  txt(34, '0', 104, '#fff', 'Courier New,monospace'); txt(35, '1', 104, '#fff', 'Courier New,monospace'); txt(36, '#', 104, '#fff', 'Courier New,monospace');
  cell(37, () => { const G = g.createLinearGradient(-60, 0, 60, 0); G.addColorStop(0, 'rgba(255,255,255,0)'); G.addColorStop(.5, '#fff'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.beginPath(); g.moveTo(-62, 0); g.quadraticCurveTo(0, -9, 62, 0); g.quadraticCurveTo(0, 9, -62, 0); g.fill(); });
  txt(39, ':(', 84, '#fff', 'Segoe UI,Arial');
  cell(40, () => { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineCap = 'round'; g.shadowColor = '#fff'; g.shadowBlur = 14; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 50); g.bezierCurveTo(-34, 20, 34, -10, 0, -50); g.stroke(); });
  cell(41, () => { g.fillStyle = '#f5cf55'; g.fillRect(-46, -34, 40, 14); g.fillRect(-46, -24, 92, 62); g.strokeStyle = '#7a5b10'; g.lineWidth = 3; g.strokeRect(-46, -24, 92, 62); });
  cell(42, () => { g.fillStyle = '#dfe3ea'; poly([[-32, -28], [32, -28], [24, 50], [-24, 50]]); g.fill(); g.fillStyle = '#8b93a3'; g.fillRect(-38, -40, 76, 11); g.fillRect(-10, -50, 20, 10); for (const x of [-14, 0, 14]) g.fillRect(x - 2, -18, 4, 56); });
  cell(46, () => { g.fillStyle = '#fff'; g.fillRect(-48, -32, 96, 64); g.strokeStyle = '#46506b'; g.lineWidth = 5; g.strokeRect(-48, -32, 96, 64); g.beginPath(); g.moveTo(-48, -32); g.lineTo(0, 8); g.lineTo(48, -32); g.stroke(); });
  txt(47, 'z', 90, '#fff', 'Tahoma,Arial'); txt(45, '@', 90, '#fff', 'Tahoma,Arial');
  const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
}

const MAXP = 7000, STR = 28;
export function makeSprites() {
  const data = new Float32Array(MAXP * STR), ib = new THREE.InstancedInterleavedBuffer(data, STR, 1); ib.setUsage(THREE.DynamicDrawUsage);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < 7; i++) g.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(ib, 4, i * 4));
  g.instanceCount = MAXP; for (let i = 0; i < MAXP; i++) data[i * STR + 3] = -1e5;
  const m = new THREE.ShaderMaterial({ ...PREMUL, uniforms: { uTime: { value: 0 }, uMap: { value: makeAtlas() } }, vertexShader: `
attribute vec4 a0,a1,a2,a3,a4,a5,a6; uniform float uTime; varying vec2 vUv; varying vec4 vC; varying float vAdd,vY,vSm;
void main(){
  float age=uTime-a0.w, k=age/max(a1.w,.001); vUv=vec2(0.); vC=vec4(0.); vAdd=0.; vY=1.; vSm=0.;
  if(age<0.||k>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  float d=a5.y, ex=exp(-d*age), e=d>.001?(1.-ex)/d:age; vec3 p=a0.xyz+a1.xyz*e, vel=a1.xyz*ex;
  if(a5.z!=0.){ float gg=d>.001?(age-e)/d:.5*age*age; p.y-=a5.z*gg; vel.y-=a5.z*e; }
  p+=a6.x*min(age,2.)*vec3(sin(age*2.1+a0.x*7.+a2.z),sin(age*1.7+a0.z*5.)*.5,cos(age*1.9+a2.z*3.));
  if(a6.y>0.&&p.y<.03){ p.y=.03+min(.03-p.y,3.)*a6.y; vel.y=-vel.y*a6.y; }
  float sz=mix(a2.x,a2.y,1.-(1.-k)*(1.-k)); vec4 mv=viewMatrix*vec4(p,1.); vec2 c=position.xy, off;
  if(a5.w>0.){ vec2 sv=(viewMatrix*vec4(vel,0.)).xy; float sp=length(sv); vec2 dr=sp>.001?sv/sp:vec2(0.,1.); off=dr*c.y*(sz+min(sp*a5.w,2.4))+vec2(dr.y,-dr.x)*c.x*sz; }
  else { float r=a2.z+a2.w*age, cs=cos(r), sn=sin(r); off=vec2(c.x*cs-c.y*sn,c.x*sn+c.y*cs)*sz; }
  vY=p.y+viewMatrix[1][0]*off.x+viewMatrix[1][1]*off.y;
  mv.xy+=off; gl_Position=projectionMatrix*mv; float cell=floor(a5.x+.5); vSm=(cell>1.5&&cell<4.5)?1.:0.;
  vUv=(vec2(mod(cell,8.),7.-floor(cell/8.))+c*.98+.5)/8.; vec3 col=mix(a3.rgb,a4.rgb,k);
  float al=a4.a*smoothstep(0.,max(a6.z,.001),k)*(1.-k*k*k)*smoothstep(.5,2.2,-mv.z);
  vC=vec4(col*a6.w,al); vAdd=a3.a;
}`, fragmentShader: `
uniform sampler2D uMap; varying vec2 vUv; varying vec4 vC; varying float vAdd,vY,vSm;
void main(){
  vec4 t=texture2D(uMap,vUv); if(t.a<.004) discard;
  vec3 c=pow(t.rgb/max(t.a,.003),vec3(2.2)); float a=t.a*vC.a; if(vSm>.5) a*=smoothstep(-.02,.45,vY); if(a<.003) discard;
  gl_FragColor=vec4(c*vC.rgb*a,a*(1.-vAdd));` + TAIL });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 20; mesh.name = 'fx-sprites';
  let head = 0, lo = 1e9, hi = -1, time = 0;
  const range = r => r === undefined ? 0 : Array.isArray(r) ? R(r[0], r[1]) : r;
  function burst(o) {
    const n = o.n || 8, pos = o.pos, dir = o.dir, spread = o.spread === undefined ? 1 : o.spread, cs = o.colors, c2 = o.color2 !== undefined ? lin(o.color2) : null, rad = o.radius || 0;
    for (let i = 0; i < n; i++) {
      const j = head * STR; if (head < lo) lo = head; if (head > hi) hi = head; head = (head + 1) % MAXP;
      const sp = range(o.speed === undefined ? 1 : o.speed), life = range(o.life === undefined ? .6 : o.life); let vx, vy, vz;
      if (o.ring) { const a = R(TAU); vx = Math.cos(a) * sp; vz = Math.sin(a) * sp; vy = range(o.up); }
      else {
        const u = R(-1, 1), a = R(TAU), s = Math.sqrt(1 - u * u); vx = s * Math.cos(a); vy = u; vz = s * Math.sin(a);
        if (o.up !== undefined && !dir) vy = Math.abs(vy);
        if (dir) { vx = dir.x + vx * spread; vy = (dir.y || 0) + vy * spread; vz = dir.z + vz * spread; const l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l; }
        vx *= sp; vy = vy * sp + range(o.up); vz *= sp;
      }
      let px = pos.x, py = pos.y || 0, pz = pos.z;
      if (rad) { const a = R(TAU), r = o.edge ? rad : rad * Math.sqrt(Math.random()); px += Math.cos(a) * r; pz += Math.sin(a) * r; }
      if (o.height) py += R(o.height); if (o.jitter) { px += R(-o.jitter, o.jitter); py += R(-o.jitter, o.jitter); pz += R(-o.jitter, o.jitter); }
      if (o.suck) { vx = (pos.x - px) / life; vy = ((pos.y || 0) - py) / life; vz = (pos.z - pz) / life; }
      const s0 = range(o.size === undefined ? .2 : o.size), c = lin(cs ? pick(cs) : o.color), cc = c2 || c;
      data[j] = px; data[j + 1] = py; data[j + 2] = pz; data[j + 3] = time + range(o.delay); data[j + 4] = vx; data[j + 5] = vy; data[j + 6] = vz; data[j + 7] = life;
      data[j + 8] = s0; data[j + 9] = s0 * (o.grow === undefined ? 1 : o.grow); data[j + 10] = o.rot === undefined ? R(TAU) : o.rot; data[j + 11] = o.spin ? R(-o.spin, o.spin) : 0;
      data[j + 12] = c[0]; data[j + 13] = c[1]; data[j + 14] = c[2]; data[j + 15] = o.add === undefined ? 1 : o.add; data[j + 16] = cc[0]; data[j + 17] = cc[1]; data[j + 18] = cc[2]; data[j + 19] = o.alpha === undefined ? 1 : o.alpha;
      data[j + 20] = o.cells ? pick(o.cells) : (o.cell || 0); data[j + 21] = o.drag || 0; data[j + 22] = o.grav || 0; data[j + 23] = o.stretch || 0; data[j + 24] = o.turb || 0; data[j + 25] = o.bounce || 0; data[j + 26] = o.fadeIn === undefined ? .06 : o.fadeIn; data[j + 27] = o.hdr || 1;
    }
  }
  return { mesh, burst, update(t) { time = t; m.uniforms.uTime.value = t; if (hi >= 0) { ib.addUpdateRange(lo * STR, (hi - lo + 1) * STR); ib.needsUpdate = true; lo = 1e9; hi = -1; } } };
}
