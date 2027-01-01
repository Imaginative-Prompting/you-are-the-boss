// QWERTY (s20). His keyboard is 3.6 metres of beige plastic and he types with it. light + forward.
//   press            swing, coming from the right
//   press again      the backhand, faster
//   press again      he heaves it overhead, the keys jump out and SPELL what he thinks of you, then all of it comes down:
//                    the board at his feet, the word on top of the employee, ENTER where they roll to.
//   HOLD the third   key repeat: NOOOOOOO. The longer you lean on it, the wider the word. That's the delay, too.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const S = 1 / 1.72;                                   // the rig is scaled, the keyboard is in metres
const COLS = 15, ROWS = 5, CAP = 110, FLY = 14;       // instances: the board's own keys, and the ones that fly
const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?#%&=/.,;<>+-*'.split('').concat(['ENTER', 'ESC', '']);
const cellOf = c => { const i = CH.indexOf(c); return i < 0 ? CH.length - 1 : i; };
const ROWKEYS = ['1234567890-=<>/', '=QWERTYUIOP#%*+', '/ASDFGHJKL;&!?.', '<ZXCVBNM,.-+*>/', '               '];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;

// ───────────────────────────── what he types
const BY_WHO = { intern: ['UNPAID', 'COFFEE'], sales: ['QUOTA', 'SOLD'], hr: ['POLICY', 'REHIRE'], accountant: ['DEBIT', 'AUDIT'], sysadmin: ['REBOOT', 'SUDO'], nightguard: ['ALARM', 'NIGHT'], designer: ['BEIGE', 'BIGGER'], qa: ['WONTFIX', 'ASIS'], consultant: ['INVOICE'], support: ['TICKET'], legal: ['CLAUSE'] };
const ANY = ['FIRED', 'DENIED', 'ASAP', 'BYE', 'REPLY', 'AGENDA', 'QUIT', 'MONDAY', 'EOD', 'CC ALL', 'LEGACY', 'SYNC'];
const HOLD = ['NO', 'BYE', 'LOL', 'HA'];
const deck = [];
function word(G, b) {
  const e = G.emp, id = e?.def?.id || '', st = String(e?.state || '');
  if (b.hp < b.maxHp * .58 && b.phase === 1 && G.rng() < .3) return 'HELP';
  if (/heal|drink|flask/.test(st)) return 'NO';
  if (e && e.hp < 26) return 'BYE';
  for (const k in BY_WHO) if (id.includes(k) && G.rng() < .4) return G.pick(BY_WHO[k]);
  if (!deck.length) deck.push(...ANY);
  return deck.splice(Math.floor(G.rng() * deck.length), 1)[0].replace(' ', '');
}

// ───────────────────────────── looks (browser only)
let V = null;
function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  CH.forEach((t, i) => { const x = (i % 8) * 128 + 64, y = (i >> 3) * 128 + 64; g.font = t.length > 1 ? '800 33px "Segoe UI",Helvetica,Arial,sans-serif' : '700 88px "Segoe UI",Helvetica,Arial,sans-serif'; if (t === 'ENTER') { g.fillText('ENTER', x, y - 18); g.lineWidth = 9; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(x + 32, y + 10); g.lineTo(x + 32, y + 28); g.lineTo(x - 26, y + 28); g.stroke(); g.beginPath(); g.moveTo(x - 38, y + 28); g.lineTo(x - 18, y + 14); g.lineTo(x - 18, y + 42); g.fill(); } else g.fillText(t, x, y + 5); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t;
}
// one keycap, 1x1 at the foot, dished top. uv = 0..1 on the top face, everything else sits on the empty cell
function capGeo() {
  const P = [], N = [], U = [], I = []; const n = 6, h = .62, top = .37, foot = .5, rd = .1;
  const ringAt = (r, y, rad) => { const o = []; for (let k = 0; k < 4; k++) { const cx = (k === 0 || k === 3 ? 1 : -1) * (r - rad), cz = (k < 2 ? 1 : -1) * (r - rad); for (let i = 0; i <= n; i++) { const a = (k * 90 + i / n * 90) * Math.PI / 180; o.push([cx + Math.cos(a) * rad, y, cz + Math.sin(a) * rad]); } } return o; };
  const rings = [ringAt(foot, 0, rd), ringAt(foot - .015, .08, rd), ringAt(top + .045, h - .06, rd + .03), ringAt(top, h, rd + .03), ringAt(top - .06, h - .018, rd)];
  const m = rings[0].length;
  rings.forEach(r => r.forEach(p => { P.push(...p); N.push(0, 1, 0); U.push(p[0] / (top * 2) + .5, .5 - p[2] / (top * 2)); }));
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < m; i++) { const a = r * m + i, b = r * m + (i + 1) % m, c = a + m, d = b + m; I.push(a, c, b, b, c, d); }
  const mid = P.length / 3; P.push(0, h - .035, 0); N.push(0, 1, 0); U.push(.5, .5); const last = (rings.length - 1) * m; for (let i = 0; i < m; i++) I.push(last + i, mid, last + (i + 1) % m);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function capMat(map) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .52, metalness: 0, envMapIntensity: .8 });
  m.onBeforeCompile = s => {
    s.uniforms.uAtlas = { value: map };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCell;attribute float aGlow;varying float vCell;varying float vGlow;varying vec2 vK;varying float vTop;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell=aCell;vGlow=aGlow;vK=uv;vTop=smoothstep(.55,.6,position.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uAtlas;varying float vCell;varying float vGlow;varying vec2 vK;varying float vTop;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 kq=clamp(vK,0.,1.);float kc=floor(vCell+.5);vec2 kcell=vec2(mod(kc,8.),floor(kc/8.));
        float ink=texture2D(uAtlas,vec2((kcell.x+kq.x)/8.,1.-(kcell.y+1.-kq.y)/8.)).r*vTop;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.04,.05),ink*(1.-min(1.,vGlow)));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 hot=mix(vec3(1.,.42,.06),vec3(1.,.93,.78),clamp(vGlow-1.,0.,1.));
        totalEmissiveRadiance+=hot*(ink*3.2+.22*vTop+.10)*vGlow;`);
  };
  return m;
}
const swooshVS = 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const swooshFS = `uniform float uK,uA;uniform sampler2D uAtlas;varying vec2 vU;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
void main(){float f=uK*1.22;float u=vU.x,v=vU.y;float behind=f-u;if(behind<0.)discard;
 float tail=exp(-behind*2.1);float edge=smoothstep(0.,.10,v)*smoothstep(1.,.90,v);
 vec2 g=vec2(u*34.,v*6.);vec2 id=floor(g),q=fract(g);float c=floor(h(id+floor(uK*9.))*36.);
 float ink=texture2D(uAtlas,vec2((mod(c,8.)+q.x)/8.,1.-(floor(c/8.)+1.-q.y)/8.)).r*step(.35,h(id*1.7));
 float streak=pow(.5+.5*sin(v*46.+h(vec2(floor(v*23.),1.))*6.),3.);
 float head=exp(-behind*17.);float rim=smoothstep(.80,.97,v)*edge;
 vec3 col=mix(vec3(1.,.36,.05),vec3(1.,.90,.72),clamp(head*1.4+rim*.6,0.,1.));
 float a=(head*1.5+tail*(.16+.30*streak)+rim*tail*1.6+ink*tail*1.5)*edge*uA;gl_FragColor=vec4(col*a*1.55,a);}`;
function arcGeo(r0, r1, ang) { const n = 56, P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const a = -ang / 2 + ang * i / n; for (const [r, v] of [[r0, 0], [r1, 1]]) { P.push(Math.sin(a) * r, 0, Math.cos(a) * r); U.push(i / n, v); } if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }

function makeView(G) {
  const map = atlas(), geo = capGeo(), mat = capMat(map), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler();
  const C = { cream: new THREE.Color(0xe6dcc2).convertSRGBToLinear(), grey: new THREE.Color(0xb3a88f).convertSRGBToLinear() };
  C.cream = new THREE.Color(0xe6dcc2); C.grey = new THREE.Color(0xa89d84);
  // the board
  const kb = new THREE.Group(), flat = new THREE.Group(); kb.name = 'qwerty'; kb.scale.setScalar(S);
  flat.matrixAutoUpdate = false; flat.matrix.makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)); flat.matrix.setPosition(0, -1.45, .02); kb.add(flat);
  const L = 3.7, D = 1.32;
  const plastic = new THREE.MeshStandardMaterial({ color: 0xcdc2a4, roughness: .5, metalness: 0 }), dark = new THREE.MeshStandardMaterial({ color: 0x35312b, roughness: .7 });
  const shell = new THREE.Mesh(new RoundedBoxGeometry(L, .2, D, 4, .07), plastic); shell.position.y = -.1; flat.add(shell);
  const lip = new THREE.Mesh(new RoundedBoxGeometry(L, .12, .26, 3, .05), plastic); lip.position.set(0, .04, -D / 2 + .13); flat.add(lip);
  const well = new THREE.Mesh(new THREE.BoxGeometry(L - .2, .02, D - .36), dark); well.position.set(0, .005, .1); flat.add(well);
  const lc = document.createElement('canvas'); lc.width = 1024; lc.height = 360; const lg = lc.getContext('2d'); lg.fillStyle = '#cdc2a4'; lg.fillRect(0, 0, 1024, 360);
  for (const [x, y] of [[30, 30], [994, 30], [30, 330], [994, 330], [512, 30], [512, 330]]) { lg.fillStyle = '#8d8469'; lg.beginPath(); lg.arc(x, y, 9, 0, 7); lg.fill(); lg.strokeStyle = '#4a4434'; lg.lineWidth = 3; lg.beginPath(); lg.moveTo(x - 6, y); lg.lineTo(x + 6, y); lg.moveTo(x, y - 6); lg.lineTo(x, y + 6); lg.stroke(); }
  for (let i = 0; i < 26; i++) { lg.fillStyle = '#a59b7e'; lg.fillRect(720 + i * 9, 70, 4, 60); }
  lg.fillStyle = '#e9e4d4'; lg.fillRect(110, 60, 560, 240); lg.strokeStyle = '#8b8268'; lg.lineWidth = 3; lg.strokeRect(110, 60, 560, 240); lg.fillStyle = '#23201a'; lg.textBaseline = 'top'; lg.font = '900 50px Arial'; lg.fillText('PANEFUL', 132, 76); lg.font = '700 22px Arial'; lg.fillText('EXECUTIVE KEYBOARD 95   P/N 0-00-1995', 132, 132);
  lg.fillStyle = '#b3541a'; lg.fillRect(132, 168, 516, 112); lg.fillStyle = '#fff3d8'; lg.font = '900 34px Arial'; lg.fillText('WARNING', 148, 178); lg.font = '700 21px Arial'; lg.fillText('Use of any keyboard may cause serious', 148, 216); lg.fillText('injury. This one more than others.', 148, 244);
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 8; const under = new THREE.Mesh(new THREE.PlaneGeometry(L - .16, D - .14), new THREE.MeshStandardMaterial({ map: lt, roughness: .6 })); under.rotation.x = Math.PI / 2; under.position.y = -.203; flat.add(under);
  const feet = new THREE.InstancedMesh(new THREE.BoxGeometry(.22, .05, .1), dark, 4); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c], i) => { feet.setMatrixAt(i, M.makeTranslation(a * (L / 2 - .28), -.22, c * (D / 2 - .13))); }); flat.add(feet);
  const led = new THREE.Mesh(new THREE.BoxGeometry(.09, .02, .035), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 3.2, .7) })); led.position.set(L / 2 - .3, .105, -D / 2 + .13); flat.add(led); const led2 = led.clone(); led2.position.x -= .2; flat.add(led2);
  const coil = []; for (let i = 0; i <= 90; i++) { const t = i / 90, a = t * 26; coil.push(new THREE.Vector3(L / 2 + .02 + t * .75, -.08 - t * t * .5 + Math.cos(a) * .07, -.3 + Math.sin(a) * .07)); }
  const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 180, .02, 5), plastic); flat.add(cord);
  const inst = (n) => { const g = geo.clone(); g.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); g.setAttribute('aGlow', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); const m = new THREE.InstancedMesh(g, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.count = 0; return m; };
  const keys = inst(CAP); flat.add(keys);
  const px = (L - .24) / COLS, pz = (D - .4) / ROWS, slot = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (r === 4 && c > 3 && c < 11) { if (c === 4) slot.push({ x: (7 - 7) * px, z: (r - 2) * pz + .1, w: 7, ch: '', col: C.cream }); continue; }
    const mod = c === 0 || c > 12 || r === 4; slot.push({ x: (c - 7) * px, z: (r - 2) * pz + .1, w: 1, ch: ROWKEYS[r][c].trim(), col: mod ? C.grey : C.cream });
  }
  slot.forEach((k, i) => { M.compose(P.set(k.x, .0, k.z), Q.identity(), SC.set(px * .95 * k.w + (k.w > 1 ? 0 : 0), .22, pz * .95)); keys.setMatrixAt(i, M); keys.setColorAt(i, k.col); keys.geometry.attributes.aCell.setX(i, cellOf(k.ch)); });
  keys.count = slot.length; keys.geometry.attributes.aGlow.setUsage(THREE.DynamicDrawUsage);
  // the keys that fly
  const fly = inst(FLY * 3); fly.setColorAt(0, C.cream); G.scene.add(fly); const F = [];
  for (let i = 0; i < FLY * 3; i++) F.push({ on: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), t: 0, T: 1, q: new THREE.Quaternion(), q0: new THREE.Quaternion(), s: 1, glow: 0, mode: '', ax: new THREE.Vector3(1, 0, 0), press: 0 });
  // the strokes in the air
  const sg = arcGeo(1.5, 5.1, 3.7), arcs = [0, 1].map(() => { const m = new THREE.Mesh(sg, new THREE.ShaderMaterial({ vertexShader: swooshVS, fragmentShader: swooshFS, uniforms: { uK: { value: 0 }, uA: { value: 0 }, uAtlas: { value: map } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.visible = false; m.renderOrder = 6; m.frustumCulled = false; G.scene.add(m); m.t = 9; return m; });
  let ai = 0, wave = 0, waveA = 0, hideT = 0, shown = 0;
  const floorQ = yaw => new THREE.Quaternion().setFromEuler(E.set(0, yaw + Math.PI, 0));
  const faceQ = yaw => floorQ(yaw).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2 - .25));
  const v = {
    kb,
    hold(b) { const B = b.rig || b.body || b, grip = (B.sockets && B.sockets.handR) || (B.j && (B.j.gripR || B.j.handR)); if (grip && kb.parent !== grip) grip.add(kb); kb.visible = true; hideT = 1e9; },
    letGo(sec = .35) { hideT = sec; },
    heat(a) { waveA = Math.max(waveA, a); },
    swoosh(b, side, y = 1.5, tilt = .16) { const m = arcs[ai++ % 2]; m.t = 0; m.visible = true; m.position.set(b.pos.x, y, b.pos.z); m.rotation.set(0, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = b.yaw; m.rotation.x = .10; m.rotation.z = side * tilt; m.scale.set(side, 1, 1); },
    slot(i) { return F[i]; },
    free() { let k = F.findIndex(f => !f.on); if (k < 0) k = F.reduce((m, f, i) => f.mode === 'rest' && f.t > (F[m].mode === 'rest' ? F[m].t : -1) ? i : m, 0); return k; },
    hover(ch, p, yaw, size = .95) { const k = v.free(), f = F[k]; Object.assign(f, { on: 1, mode: 'pop', t: 0, T: .22, s: size, glow: 1, ch, yaw }); f.b.copy(p); kb.getWorldPosition(f.a); f.q0.setFromEuler(E.set(2, 1, 3)); f.q.copy(faceQ(yaw)); fly.geometry.attributes.aCell.setX(k, cellOf(ch)); fly.setColorAt(k, ch === 'ENTER' ? C.grey : C.cream); fly.geometry.attributes.aCell.needsUpdate = true; fly.instanceColor.needsUpdate = true; return f; },
    moveTo(f, p) { f.c.copy(p); f.slide = 1; },
    slam(f, x, z, yaw, T, size, onDown) { f.mode = 'fall'; f.a.copy(f.now || f.b); f.b.set(x, 0, z); f.t = 0; f.T = T; f.q0.copy(f.q); f.q.copy(floorQ(yaw)); f.s0 = f.s; f.s1 = size; f.on = 1; f.onDown = onDown; f.slide = 0; },
    drop(f) { f.mode = 'drop'; f.t = 0; f.a.copy(f.now || f.b); },
  };
  const upd = (dt) => {
    if (dt > 0) {
      if (hideT < 1e8) { hideT -= dt; if (hideT <= 0) kb.visible = false; }
      shown = kb.visible ? Math.min(1, shown + dt * 7) : 0; kb.scale.setScalar(S * (kb.visible ? .15 + .85 * (1 - (1 - shown) ** 3) * (hideT < .15 ? Math.max(.1, hideT / .15) : 1) : 1));
      if (kb.visible) { wave += dt * 26; waveA = Math.max(0, waveA - dt * 1.4); const g = keys.geometry.attributes.aGlow; for (let i = 0; i < slot.length; i++) g.setX(i, waveA * (.5 + .5 * Math.sin(slot[i].x * 5 - wave + slot[i].z * 3)) * 1.5); g.needsUpdate = true; }
      for (const m of arcs) if (m.visible) { m.t += dt; m.material.uniforms.uK.value = Math.min(1, m.t / .2) + Math.max(0, m.t - .2) * .5; m.material.uniforms.uA.value = m.t < .17 ? 1.25 : Math.max(0, 1.25 * (1 - (m.t - .17) / .34)); if (m.t > .52) m.visible = false; }
    }
    let any = 0; const gl = fly.geometry.attributes.aGlow;
    for (let i = 0; i < F.length; i++) {
      const f = F[i]; if (!f.on) { M.makeScale(0, 0, 0); fly.setMatrixAt(i, M); continue; } any = 1; f.t += dt; f.now ||= new THREE.Vector3(); let s = f.s, sy = 1; Q.copy(f.q);
      if (f.mode === 'pop') { const k = Math.min(1, f.t / f.T), e = 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; if (f.slide) f.b.lerp(f.c, 1 - Math.exp(-dt * 18)); P.copy(f.a).lerp(f.b, e); P.y += Math.sin(f.t * 5 + i) * .05 + Math.sin(k * Math.PI) * .5; Q.copy(f.q0).slerp(f.q, Math.min(1, k * 1.15)); s = f.s * Math.min(1, .25 + k); f.glow = 1 + .5 * Math.sin(f.t * 14 + i); }
      else if (f.mode === 'fall') { const k = Math.min(1, f.t / f.T), up = Math.max(1.6, 5.5 * f.T); P.copy(f.a).lerp(f.b, k < 1 ? k * k * (1.6 - .6 * k) : 1); P.y = lerp(f.a.y, 0, k * k * k) + Math.sin(Math.min(1, k * 1.02) * Math.PI) * up * (1 - k * .55); if (P.y < 0) P.y = 0; Q2.setFromAxisAngle(f.ax, (1 - k) * (1 - k) * 7); Q.copy(f.q0).slerp(f.q, Math.min(1, k * 1.2)).multiply(Q2); s = lerp(f.s0, f.s1, k); f.glow = 1 + k; if (k >= 1) { f.mode = 'rest'; f.t = 0; f.s = f.s1; f.press = 1; f.onDown && f.onDown(P); } }
      else if (f.mode === 'drop') { P.copy(f.a); P.y = Math.max(0, f.a.y - 9 * f.t * f.t); s = f.s * Math.max(0, 1 - f.t * 1.8); f.glow = 0; if (f.t > .55) f.on = 0; }
      else { P.copy(f.b); f.press = Math.max(0, f.press - dt * 5); sy = 1 - .55 * Math.sin(f.press * Math.PI); f.glow = Math.max(0, 1.9 - f.t * 1.5); if (f.t > 4.2) { P.y = -(f.t - 4.2) * 1.1; if (f.t > 5) f.on = 0; } }
      f.now.copy(P); M.compose(P, Q, SC.set(s, s * .8 * sy, s)); fly.setMatrixAt(i, M); gl.setX(i, f.glow);
    }
    fly.count = any ? F.length : 0; if (any) { fly.instanceMatrix.needsUpdate = true; gl.needsUpdate = true; }
  };
  kb.visible = false; kb.traverse(o => { if (o.isMesh) o.castShadow = true; }); G.scene.add(kb);
  G.systems.push({ id: 'qwerty', update: (g, dt) => upd(dt) });
  G.bus.on('attackEnd', d => { if (d?.id !== 'keyboard') return; v.letGo(.3); for (const f of F) if (f.on && f.mode === 'pop') v.drop(f); });
  G.bus.on('phase', () => { kb.visible = false; });
  return v;
}
const view = G => G.headless || typeof document === 'undefined' ? null : V || (V = makeView(G));
if (typeof window !== 'undefined') { let n = 0; const iv = setInterval(() => { const G = window.G; if (++n > 300) clearInterval(iv); if (G && G.scene && G.systems && G.systems.length > 3 && G.renderer) { clearInterval(iv); try { view(G); } catch (e) { console.warn('keyboard warmup', e); } }   /* built early, hidden in the scene: systems/nofreeze.js compiles it with everything else. Compiling the whole scene here cost the loading 3 s, for shaders nobody ever used */
 }, 200); }

// ───────────────────────────── the attack
const again = b => { const q = b.queue; if (q && q.btn === 'light' && (q.dir === 'f' || q.dir === 'n')) { b.queue = null; return 1; } return q ? 2 : 0; };   // with S or A/D he wants something else
const LINES = ['Per my last email.', 'Let me put that in writing.', 'I type sixty words a minute.', 'Caps lock is on.', 'As discussed.', 'Reply all.'];

export default {
  id: 'keyboard', name: 'QWERTY', phase: 1, btn: 'light', dir: 'f', cd: 0,
  desc: 'Swing the keyboard: press again for the backhand, again to spell it out. Hold the third: key repeat.',
  tip: 'Catches ROLLERS: the backhand lands where the first roll ends, ENTER lands where the last one does.',
  sound: 'key-slam', move: .45,
  *run(G, b, A) {
    const spill = e => G.keylitter?.burst?.(e.pos.x, e.pos.z, 6, 1.1), v = view(G), wind = function* (s, o) { if (A.windup) return yield* A.windup(s, o); yield s; return yield* A.charge(1.2, o && o.onHold); };
    v?.hold(b);
    // 1: from the right, wide
    A.pose('windR', .32); A.track(3.2); v?.heat(.7); if (G.rng() < .22) A.say(G.pick(LINES)); A.sfx('fan-up', { vol: .3 });
    yield* wind(.46);
    A.track(0); A.strike({ shape: 'arc', r: 4.9, r0: .3, angle: 3.3, delay: .2, dmg: 15, kb: 3, group: 'qw', gap: .3, fx: false, color: 0xffa53a, why: 'TYPED OVER', onHit: spill });
    A.pose('swingR', .17); A.lunge(1.7, .26); A.sfx('whoosh-mid'); yield .1; v?.swoosh(b, 1); yield .1; A.shake(.16, .15); A.sfx('key-slam', { vol: .45, rate: 1.25 });
    let go = 0; for (let t = 0; t < .3 && !go; t += (yield) || 1 / 60) go = again(b);
    if (go !== 1) { A.recover?.(); A.pose('idle', .3); yield .34; return; }
    // 2: the backhand. comes back exactly when the first roll is over
    A.track(2.6); A.pose('windL', .2); v?.heat(.9);
    yield* wind(.29);
    A.track(0); A.strike({ shape: 'arc', r: 4.9, r0: .3, angle: 3.3, delay: .2, dmg: 16, kb: 3, group: 'qw', gap: .3, fx: false, color: 0xffa53a, why: 'ROLLED AWAY', onHit: spill });
    A.pose('swingL', .16); A.lunge(1.5, .24); A.sfx('whoosh-mid', { rate: 1.12 }); yield .09; v?.swoosh(b, -1, 1.35); yield .1; A.shake(.2, .15); A.sfx('key-slam', { vol: .5, rate: 1.35 });
    go = 0; for (let t = 0; t < .32 && !go; t += (yield) || 1 / 60) go = again(b);
    if (go !== 1) { A.recover?.(); A.pose('idle', .35); yield .42; return; }
    // 3: he spells it out
    let w = word(G, b), rep = 0; const hv = [], R = new THREE.Vector3(), p = new THREE.Vector3();
    const place = () => { R.set(-Math.cos(b.yaw), 0, Math.sin(b.yaw)); const n = hv.length, gap = Math.min(1.12, 6.4 / n); hv.forEach((f, i) => { const u = i - (n - 1) / 2; p.set(b.pos.x + Math.sin(b.yaw) * 1.2, 4.55 - Math.abs(u) * Math.abs(u) * .045, b.pos.z + Math.cos(b.yaw) * 1.2).addScaledVector(R, u * gap); v.moveTo(f, p); }); };
    const pop = ch => { if (!v) return; const f = v.hover(ch, p.set(b.pos.x, 4.4, b.pos.z), b.yaw, .98); hv.push(f); place(); A.sfx('click', { vol: .8, rate: .9 + hv.length * .06 }); };
    A.pose('raiseR', .4); A.track(2.2); v?.heat(1.4); A.sfx('whoosh-heavy', { vol: .5, rate: .8 });
    const typed = w; for (let i = 0; i < typed.length; i++) { pop(typed[i]); yield Math.min(.085, .5 / typed.length); }
    yield .27;
    const base = HOLD.includes(w) ? w : null;
    yield* A.charge(1.15, k => {                                    // key repeat
      place0(); const n = Math.floor(k * 1.15 / .13); if (n > rep && w.length < 10) { rep = n; if (!base && rep === 1) { w = 'NO'; for (const f of hv.splice(0)) v?.drop(f); pop('N'); pop('O'); } w += w[w.length - 1]; pop(w[w.length - 1]); v?.heat(1.6); A.shake(.05 + k * .1, .1); }
    });
    function place0() { if (v && hv.length) place(); }
    // down
    const tgt = A.predict(.3), rx = -Math.cos(b.yaw), rz = Math.sin(b.yaw), sp = 1.62, n = w.length, hx = G.arena.hx - .6, hz = G.arena.hz - .6;
    A.track(0); A.pose('slamR', .13); A.lunge(1.2, .2);
    A.strike({ shape: 'circle', r: 2.7, ahead: 3.1, delay: .22, dmg: 24, kb: 7, group: 'qw', gap: .3, fx: 'slam', sfx: 'slam-huge', breaks: true });
    for (let i = 0; i < n; i++) {
      const u = i - (n - 1) / 2, x = clamp(tgt.x + rx * u * sp, -hx, hx), z = clamp(tgt.z + rz * u * sp, -hz, hz), T = .5 + i * .055;
      A.strike({ shape: 'circle', at: { x, z }, r: .92, delay: T, dmg: 14, kb: 2, group: 'qw', gap: .4, fx: 'dust', color: 0xffb050, why: 'ROLLED AWAY', onImpact: () => { A.sfx('key-slam', { vol: .55, rate: .85 + i * .05, pos: { x, y: 0, z } }); G.shake?.(.07, .08); } });
      if (v && hv[i]) v.slam(hv[i], x, z, b.yaw, T, 1.42);
    }
    yield .22; A.shake(.5, .3); G.hitstop?.(.05); v?.heat(1.5); { const f = A.fwd(3.1); G.keylitter?.burst?.(f.x, f.z, 16, 1.5); } G.cam?.punch?.(-4); A.pose('stuck', .2); yield .34;
    // ENTER, a beat later, where they are going
    const e2 = A.predict(.55), T2 = .56; let ef = null;
    if (v) { ef = v.hover('ENTER', p.set(b.pos.x + Math.sin(b.yaw) * 2, 3.4, b.pos.z + Math.cos(b.yaw) * 2), b.yaw, 1.4); ef.now ||= new THREE.Vector3().copy(ef.a); v.slam(ef, e2.x, e2.z, b.yaw, T2, 3.1); }
    A.strike({ shape: 'circle', at: e2, r: 1.95, delay: T2, dmg: 24, kb: 8, group: 'qw', gap: .35, fx: 'slam', sfx: 'key-slam', color: 0xff7a2a, breaks: true, why: 'PANIC ROLL', onImpact: () => G.shake?.(.4, .25) });
    yield .3; A.recover?.(); A.pose('slump', .5);
    // he reads it back. (HELP: something on his desk has been waiting for that word. You'll meet it at half health.)
    if (rep > 5) A.say('No.'); else if (w === 'HELP') G.say?.('???', "It looks like you're typing HELP.", { style: 'clip' }); else if (w === 'BYE' && G.emp?.hp <= 0) A.say('Sent.');
    yield .95;
  },
};
