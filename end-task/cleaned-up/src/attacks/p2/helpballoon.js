// HELP BALLOON: "It looks like you're trying to dodge. Would you like help?"
// A colossal yellow help balloon unrolls over the floor. Its three answers are three giant lanes.
// Two answers go off quickly, the one that LOOKS safe goes off when YOU let go of the button.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 30, BD = 4.8, N = 3, D = BD * N;      // sheet: width, depth of one answer, answers, depth
const MW = 1152, MH = 184;                      // mask pixels of one answer
const NX = 50, NZ = 8;                          // the pixels an answer breaks into
const KEYS = 9, KW = W / KEYS;                  // nine keycaps spell a nine letter word
const WORDS = ['DISMISSED', 'REDUNDANT', 'LAID-OFF!', 'GOOD-BYE!', 'SEE-YOU-.', 'NO-REPLY-'];
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), E = new THREE.Euler();
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const out3 = k => 1 - Math.pow(1 - k, 3), back = k => { const c = 1.9; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k; };

// ---- what the employee has been doing since the last balloon: he read it all -------------------
const seen = { dodge: 0, heal: 0, bossHurt: 0, exhausted: 0, miss: 0 };
let uses = 0, bus = null;
function listen(G) {
  if (bus === G.bus || !G.bus) return; bus = G.bus;
  for (const k in seen) bus.on(k, () => { seen[k]++; });
  bus.on('empEnter', () => { uses = 0; for (const k in seen) seen[k] = 0; });
}
const Q2 = 'Would you like help?';
const TIPS = {                                              // [spoken, line 1, line 2, answer 1, answer 2]
  dodge: ["It looks like you're trying to avoid me. Everybody does.", "It looks like you're trying", 'to avoid me. Everybody does.', 'Get help with rolling', 'Roll without help'],
  heal: ["It looks like you're trying to heal. Cancel?", "It looks like you're trying", 'to heal. Cancel?', 'Yes', 'OK'],
  heal2: ["It looks like you're healing. I've turned that off.", "It looks like you're healing.", "I've turned that off.", 'Thank you', 'Thank you very much'],
  bossHurt: ["It looks like you're trying to kill your boss.", "It looks like you're trying", 'to kill your boss.', 'Get help with that', 'Do it without help'],
  exhausted: ["It looks like you're still trying.", "It looks like you're still trying.", Q2, 'Stop trying', 'Stop'],
  low: ["It looks like you're leaving. Are you sure?", "It looks like you're leaving.", 'Are you sure?', 'Yes', 'Also yes'],
  again: ["You didn't tick don't show this again.", "You didn't tick", '"Don\'t show me this tip again".', 'I am sorry', 'I am very sorry'],
  dying: ["It looks like I'm dying. Would I like help?", "It looks like I'm dying.", 'Would I like help?', 'Help him', 'Help him sooner'],
  idle: ["It looks like you're back.", "It looks like you're back.", Q2, 'Get help with leaving', 'Be removed'],
};
function pickTip(e, b) {
  const hp = e ? e.hp / (e.maxHp || 100) : 1; let id = 'idle', best = 0;
  if (b.hp / b.maxHp < .14 && uses) id = 'dying'; else if (hp < .34) id = 'low'; else if (uses % 3 === 1) id = 'again';
  else {
    const w = { dodge: seen.dodge, heal: seen.heal * 5, bossHurt: seen.bossHurt * 1.6, exhausted: seen.exhausted * 4 };
    for (const k in w) if (w[k] > best) { best = w[k]; id = k; }
    if (id === 'heal' && uses % 2) id = 'heal2';
  }
  for (const k in seen) seen[k] = 0;
  return id;
}

// ---- drawing: everything is thresholded, so it has the hard pixels of 1995 ------------------------
const FONT = 'Tahoma, Verdana, Geneva, "DejaVu Sans", Arial, sans-serif';
let ctx = null;
function mask(tex, draw) {
  if (!ctx) { const c = document.createElement('canvas'); c.width = MW; c.height = MH; ctx = c.getContext('2d', { willReadFrequently: true }); }
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, MW, MH);
  ctx.globalCompositeOperation = 'lighter'; ctx.textBaseline = 'middle'; draw(ctx);
  const src = ctx.getImageData(0, 0, MW, MH).data, dst = tex.image.data;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = (y * MW + x) * 4, o = ((MH - 1 - y) * MW + x) * 4;
    dst[o] = src[i] > 110 ? 255 : 0; dst[o + 1] = src[i + 1] > 110 ? 255 : 0; dst[o + 2] = src[i + 2] > 110 ? 255 : 0; dst[o + 3] = 255;
  }
  tex.needsUpdate = true;
}
function maskTex() {
  const t = new THREE.DataTexture(new Uint8Array(MW * MH * 4), MW, MH, THREE.RGBAFormat);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
  return t;
}
function fit(c, text, max, w, weight = 'bold') { let s = max; c.font = `${weight} ${s}px ${FONT}`; const m = c.measureText(text).width; if (m > w) { s = Math.floor(s * w / m); c.font = `${weight} ${s}px ${FONT}`; } return s; }
function drawAnswer(tex, text, box) {
  mask(tex, c => {
    const bx = 318, cy = MH / 2;
    c.lineWidth = 9; c.strokeStyle = '#f00';
    if (box) { c.strokeRect(bx - 40, cy - 40, 80, 80); c.strokeStyle = '#0f0'; c.lineWidth = 15; c.beginPath(); c.moveTo(bx - 22, cy + 2); c.lineTo(bx - 5, cy + 21); c.lineTo(bx + 27, cy - 24); c.stroke(); }
    else { c.beginPath(); c.arc(bx, cy, 40, 0, 7); c.stroke(); c.fillStyle = '#0f0'; c.beginPath(); c.arc(bx, cy, 21, 0, 7); c.fill(); }
    c.fillStyle = '#f00'; c.textAlign = 'left'; fit(c, text, 74, 560); c.fillText(text, bx + 76, cy + 4);
    c.strokeStyle = '#00f'; c.lineWidth = 6; c.strokeRect(236, 18, MW - 472, MH - 36);     // focus rectangle: the shader makes it march
  });
}
function drawTitle(tex, a, b) {
  mask(tex, c => {
    c.fillStyle = '#f00'; c.textAlign = 'center';
    const s = Math.min(fit(c, a, 74, MW - 190), fit(c, b, 74, MW - 190)); c.font = `bold ${s}px ${FONT}`;
    c.fillText(a, MW / 2, MH * .3); c.fillText(b, MW / 2, MH * .72);
    c.lineWidth = 5; c.strokeStyle = '#f00'; const x = MW - 62, y = 40; c.strokeRect(x - 22, y - 22, 44, 44);
    c.beginPath(); c.moveTo(x - 11, y - 11); c.lineTo(x + 11, y + 11); c.moveTo(x + 11, y - 11); c.lineTo(x - 11, y + 11); c.stroke();
  });
}

// ---- materials ------------------------------------------------------------------------------------
const shared = { uRoll: { value: 0 }, uT: { value: 0 } };
const PAPER_FRAG = /* glsl */`
  vec4 mk = texture2D(uMask, vB);
  float sel = step(vB.x, uSel) * (1. - uDead);
  vec3 paper = vec3(1.,.93,.40) * (.94 + .06*sin(vB.x*61.)*sin(vB.y*17.));
  vec3 cc = mix(paper, vec3(.0,.012,.36), sel);
  vec3 ic = mix(vec3(.012), vec3(1.), sel);
  float ink = max(mk.r, mk.g * step(.001,uSel));
  cc = mix(cc, ic, ink);
  // greyed out: this answer is spent, and safe
  float sh = max(texture2D(uMask, vB + vec2(-.0016,.012)).r, texture2D(uMask, vB + vec2(-.0016,.012)).g);
  vec3 grey = mix(mix(vec3(.30,.31,.32), vec3(.62), sh), vec3(.13,.135,.14), max(mk.r,mk.g));
  cc = mix(cc, grey, uDead);
  // focus rectangle, marching
  float march = step(.5, fract((vB.x*${(W / BD).toFixed(2)} + vB.y)*9. - uT*2.2));
  cc = mix(cc, vec3(1.,.06,.2), mk.b * march * uHover);
  cc = mix(cc, cc*vec3(1.,.42,.5), uHover*.6*(.5+.5*sin(uT*18.)));
  // black outline of the balloon + hairline between answers
  vec2 e = min(vB, 1.-vB) * vec2(${W.toFixed(1)}, ${BD.toFixed(1)});
  float edge = step(e.x, .14); edge = max(edge, step(e.y, .035)*.8);
  cc = mix(cc, vec3(.01), edge);
  float lead = (1.-smoothstep(0.,.02,abs(vB.x-uSel))) * step(.002,uSel) * step(uSel,.998) * (1.-uDead);
  diffuseColor.rgb = cc;`;
function paperMat(tex, vert) {
  const m = new THREE.MeshStandardMaterial({ roughness: .78, metalness: 0, side: THREE.DoubleSide });
  const u = m.userData.u = { uMask: { value: tex }, uSel: { value: 0 }, uDead: { value: 0 }, uHover: { value: 0 }, uGlow: { value: .3 }, uZ0: { value: 0 }, ...shared };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec2 vB; uniform float uRoll, uZ0;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        ${vert ? '' : `float zz = position.z + uZ0, ov = max(0., zz - uRoll), rr = .62 + .012*ov, an = ov / rr;
        objectNormal = vec3(0., cos(an), -sin(an));`}`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position); vB = uv;
        ${vert ? '' : `if (ov > 0.) { float r2 = rr - .035*an; transformed.z = uRoll - uZ0 + r2*sin(an); transformed.y += rr - r2*cos(an); }`}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vB; uniform sampler2D uMask; uniform float uSel, uDead, uHover, uGlow, uT;`)
      .replace('#include <map_fragment>', PAPER_FRAG)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += cc * (uGlow*(1.-.75*uDead) + sel*.55) + vec3(.35,.6,1.)*lead*2.4;`);
  };
  m.customProgramCacheKey = () => 'helpballoon' + (vert ? 'v' : 'f');
  return m;
}
function pixelMat(tex) {
  const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0 });
  const u = m.userData.u = { uMask: { value: tex }, uB: { value: -1 }, uC: { value: .5 }, uNavy: { value: 1 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 aCell; attribute vec4 aR; uniform sampler2D uMask; uniform float uB, uC, uNavy; varying vec3 vCol; varying float vHot;
      mat3 rot(vec3 a, float g){ float c=cos(g), s=sin(g); a=normalize(a); vec3 t=(1.-c)*a;
        return mat3(t.x*a.x+c, t.x*a.y+s*a.z, t.x*a.z-s*a.y, t.x*a.y-s*a.z, t.y*a.y+c, t.y*a.z+s*a.x, t.x*a.z+s*a.y, t.y*a.z-s*a.x, t.z*a.z+c); }
      mat3 mR; float tl;`)
      .replace('#include <beginnormal_vertex>', `tl = uB - abs(aCell.x - uC)*.32 - aR.w*.04;
        mR = rot(aR.xyz - .5, tl * (4. + aR.x*9.)); vec3 objectNormal = mR * normal;`)
      .replace('#include <begin_vertex>', `float ik = texture2D(uMask, aCell).r;
        vCol = mix(vec3(0.,.015,.36), vec3(1.,.93,.42), max(ik, step(.62, aR.w))); vHot = exp(-max(tl,0.)*11.);
        float k = step(0., tl) * (1. - smoothstep(.75, 1.35, tl));
        vec3 transformed = mR * position * k * (.55 + aR.y*.75);
        float v = 7. + aR.y*aR.y*9.5;
        transformed += vec3((aCell.x-.5)*-${W.toFixed(1)}, .1, (aCell.y-.5)*${BD.toFixed(1)}) + vec3((aR.x-.5)*5., v, (aR.z-.5)*5.)*tl - vec3(0., 12.5*tl*tl, 0.);
        transformed.y = max(transformed.y, .12);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol; varying float vHot;')
      .replace('#include <map_fragment>', 'diffuseColor.rgb = vCol;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vCol*.35 + mix(vec3(1.,.12,.28), vec3(.85,.95,1.), smoothstep(.35,.9,vHot))*vHot*2.6;');
  };
  m.customProgramCacheKey = () => 'helpballoonpx';
  return m;
}
function keyMat(atlas) {
  const m = new THREE.MeshStandardMaterial({ color: 0xd9d0b6, roughness: .48, metalness: .02 });
  const u = m.userData.u = { uAt: { value: atlas }, uHot: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aG; varying vec3 vP, vN0; varying float vG;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN0 = normal; vG = aG;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vN0; varying float vG; uniform sampler2D uAt; uniform float uHot;')
      .replace('#include <map_fragment>', `vec2 q = vec2(.5 - vP.x/2.3, .5 + vP.z/2.9); float on = step(.5, vN0.y);
        if (vN0.z < -.5) { q = vec2(.5 - vP.x/2.2, .5 + (vP.y-1.05)/2.2); on = 1.; }
        on *= step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
        float lg = texture2D(uAt, vec2((q.x + vG)/${KEYS.toFixed(1)}, q.y)).r * on;
        diffuseColor.rgb = mix(diffuseColor.rgb * (.72 + .28*smoothstep(-.2,2.,vP.y)), vec3(.02,.02,.03), lg);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(.7,.88,1.)*uHot*(.2+lg*3.);');
  };
  m.customProgramCacheKey = () => 'helpballoonkey';
  return m;
}

// ---- geometry -------------------------------------------------------------------------------------
function clipGeo() {                                        // a paperclip, standing, 4 m high, the point up
  const p = [[-.55, -1.5], [-.55, 2.6], [-.42, 3.25], [0, 3.5], [.42, 3.25], [.55, 2.6], [.55, .2], [.42, -.35], [.08, -.55], [-.24, -.35], [-.34, .1], [-.34, 2.2], [-.2, 2.65], [.02, 2.78], [.24, 2.62], [.33, 2.2], [.33, .8]];
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a => new THREE.Vector3(a[0], a[1], 0)), false, 'catmullrom', .35), 72, .085, 7);
}
function keyGeo() {
  const g = new RoundedBoxGeometry(KW * .94, 2.1, BD * .9, 3, .22), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 1.05, k = 1 - .2 * clamp(y / 2.1, 0, 1); p.setXYZ(i, p.getX(i) * k, y - (y > 1.6 ? .1 * (1 - Math.min(1, Math.abs(p.getX(i)))) : 0), p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}

const HEADLESS = G => !!(G && G.headless) || typeof document === 'undefined';
let K = null;                                               // built once, used forever
function kit() {
  if (K) return K;
  K = { root: new THREE.Group(), bands: [], uni: shared }; K.root.name = 'helpballoon';
  const floor = new THREE.PlaneGeometry(W, BD, 1, 44); floor.rotateX(-Math.PI / 2);
  { const uv = floor.attributes.uv, p = floor.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 - p.getX(i) / W, .5 + p.getZ(i) / BD); }
  const cube = new THREE.BoxGeometry(.5, .5, .5), n = NX * NZ, px = new THREE.InstancedBufferGeometry();
  px.index = cube.index; px.attributes.position = cube.attributes.position; px.attributes.normal = cube.attributes.normal; px.attributes.uv = cube.attributes.uv; px.instanceCount = n;
  const cell = new Float32Array(n * 2), r = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { cell[i * 2] = ((i % NX) + .5) / NX; cell[i * 2 + 1] = (Math.floor(i / NX) + .5) / NZ; for (let j = 0; j < 4; j++) r[i * 4 + j] = Math.random(); }
  px.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2)); px.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4));
  for (let i = 0; i < N; i++) {
    const tex = maskTex(), mat = paperMat(tex, false), mesh = new THREE.Mesh(floor, mat);
    mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 1; mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2;
    const pm = pixelMat(tex), pix = new THREE.Mesh(px, pm); pix.frustumCulled = false; pix.visible = false;
    K.root.add(mesh, pix); K.bands.push({ tex, mat, u: mat.userData.u, mesh, pix, pu: pm.userData.u });
  }
  // the headline stands up at the far end like the back wall of a stage
  const wall = new THREE.PlaneGeometry(W, BD * .94, 1, 1); wall.translate(0, BD * .47, 0);
  { const uv = wall.attributes.uv, p = wall.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 - p.getX(i) / W, p.getY(i) / (BD * .94)); }
  K.ttex = maskTex(); K.tmat = paperMat(K.ttex, true); K.tu = K.tmat.userData.u; K.wall = new THREE.Mesh(wall, K.tmat); K.wall.frustumCulled = false; K.root.add(K.wall);
  // the tail that points at whoever is talking
  const tail = new THREE.BufferGeometry(); tail.setAttribute('position', new THREE.Float32BufferAttribute([1.6, .05, 1.6, -.6, .05, 1.6, .1, 2.6, -.3], 3)); tail.setAttribute('uv', new THREE.Float32BufferAttribute([.3, .5, .3, .5, .3, .5], 2)); tail.computeVertexNormals();
  K.tail = new THREE.Mesh(tail, new THREE.MeshStandardMaterial({ color: 0xfff08a, emissive: 0xffe070, emissiveIntensity: .3, roughness: .8, side: THREE.DoubleSide })); K.root.add(K.tail);
  // answer 1: help arrives. It is paperclips.
  K.clips = new THREE.InstancedMesh(clipGeo(), new THREE.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 1, roughness: .16, envMapIntensity: 1.5, emissive: 0x16243a, emissiveIntensity: .5 }), 44);
  K.clips.castShadow = true; K.clips.frustumCulled = false; K.clips.visible = false; K.root.add(K.clips);
  K.cs = Array.from({ length: 44 }, (_, i) => ({ x: ((i % 22) + .5) / 22 * W - W / 2 + (Math.random() - .5) * .7, z: (i < 22 ? -1.15 : 1.15) + (Math.random() - .5) * .9, ry: Math.random() * 6.3, tx: (Math.random() - .5) * .7, tz: (Math.random() - .5) * .7, s: .75 + Math.random() * .5, d: Math.random() * .05 }));
  // answer 2: nine keys type nine letters
  const c = document.createElement('canvas'); c.width = 128 * KEYS; c.height = 128; K.kc = c.getContext('2d'); K.ktex = new THREE.CanvasTexture(c); K.ktex.anisotropy = 8;
  const kg = keyGeo(); kg.setAttribute('aG', new THREE.InstancedBufferAttribute(Float32Array.from({ length: KEYS }, (_, i) => i), 1));
  K.keys = new THREE.InstancedMesh(kg, keyMat(K.ktex), KEYS); K.ku = K.keys.material.userData.u; K.keys.castShadow = K.keys.receiveShadow = true; K.keys.frustumCulled = false; K.keys.visible = false; K.root.add(K.keys);
  // answer 3: the check mark, in pixels as big as desks
  const T = [[0, 3], [1, 2], [2, 1], [3, 2], [4, 3], [5, 4], [6, 5]], list = [];
  for (const o of [-9.6, 0, 9.6]) for (const [x, y] of T) for (let j = 0; j < 3; j++) list.push({ x: o + 2.1 - x * .7, y: (y + j - 1) * .7 + .35, k: x });
  K.tick = new THREE.InstancedMesh(new RoundedBoxGeometry(.69, .69, 1.5, 2, .05), new THREE.MeshStandardMaterial({ color: 0x0a0c12, metalness: .75, roughness: .24, emissive: 0x2a6bff, emissiveIntensity: .25 }), list.length);
  K.tl = list; K.tick.castShadow = true; K.tick.frustumCulled = false; K.tick.visible = false; K.root.add(K.tick);
  for (const b of K.bands) drawAnswer(b.tex, 'OK'); drawTitle(K.ttex, 'Hi!', 'I am here to help.');
  return K;
}
function word(w) {
  const c = K.kc; c.fillStyle = '#000'; c.fillRect(0, 0, 128 * KEYS, 128); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold 104px ${FONT}`;
  for (let i = 0; i < KEYS; i++) c.fillText(w[i] === '-' ? '' : w[i], 64 + i * 128, 68); K.ktex.needsUpdate = true;
}

// ---- the three answers: k runs 0..1 while it falls or rises, a = seconds since it hit ---------------
const FX = {
  clips(z, k, a) {
    const m = K.clips; m.visible = k > .8 && a < 1.5; if (!m.visible) return;
    K.cs.forEach((c, i) => {
      const t = a - c.d - Math.abs(c.x) * .004, up = t < 0 ? 0 : t < .1 ? back(t / .1) : t < .75 ? 1 : Math.max(0, 1 - (t - .75) / .35);
      E.set(c.tx, c.ry + (t > 0 ? Math.exp(-t * 6) * Math.sin(t * 50) * .25 : 0), c.tz); m.setMatrixAt(i, M.compose(V.set(c.x, -4.4 * c.s + up * 4.9 * c.s, z + c.z), Q.setFromEuler(E), S.setScalar(c.s * (up > .01 ? 1 : .001))));
    }); m.instanceMatrix.needsUpdate = true;
  },
  keys(z, k, a) {
    const m = K.keys; m.visible = k > 0 && a < 1.35; if (!m.visible) return;
    K.ku.uHot.value = a > 0 ? Math.exp(-a * 5) : 0;
    for (let i = 0; i < KEYS; i++) {
      const lag = (i - 4) * .014, t = a - lag, fall = t < 0 ? Math.min(1, -t / .3) : 0, press = t > 0 ? -1.62 * (1 - Math.exp(-t * 16) * Math.cos(t * 24)) : 0, sink = t > .9 ? -(t - .9) * 2.4 : 0;
      E.set(fall * .22 * (i % 2 ? 1 : -1), 0, fall * .16 * (i % 3 - 1)); m.setMatrixAt(i, M.compose(V.set(W / 2 - (i + .5) * KW, fall * fall * 11 + press + sink, z), Q.setFromEuler(E), S.setScalar(1)));
    } m.instanceMatrix.needsUpdate = true;
  },
  tick(z, k, a) {
    const m = K.tick; m.visible = k > 0 && a < 1.6; if (!m.visible) return;
    m.material.emissiveIntensity = .25 + (a > 0 ? 3 * Math.exp(-a * 6) : k * .8);
    K.tl.forEach((c, i) => {
      const t = a - (c.k - 6) * .016, fall = t < 0 ? Math.min(1, -t / .22) : 0, s = t > .8 ? Math.max(.001, 1 - (t - .8) / .4 - (i % 5) * .05) : 1;
      m.setMatrixAt(i, M.compose(V.set(c.x, c.y + fall * fall * 13 - (t > 0 ? .35 : 0) + (t > 0 ? .3 * Math.exp(-t * 10) * Math.sin(t * 40) : 0), z), Q.identity(), S.setScalar(s)));
    }); m.instanceMatrix.needsUpdate = true;
  },
};

export default {
  id: 'helpballoon', hold: false, name: 'WOULD YOU LIKE HELP?', phase: 2, btn: 'room', dir: 's', cd: 9,
  desc: 'Three answers, three lanes. Two go off at once. Hold the button: the last one waits for you.',
  tip: 'Against anybody who runs to the safe spot and stays there. Let go when they stop rolling.',
  beats: 3, reach: D,
  move: .35,
  prewarm(G) { listen(G); return HEADLESS(G) ? null : kit().root; }, warm(G) { listen(G); return HEADLESS(G) ? null : kit().root; },

  *run(G, b, A) {
    listen(G); const vis = !HEADLESS(G), k = vis ? kit() : null, L = [0, 1, 2].map(() => ({ z: 0, t: -1, delay: 1, fx: null }));
    // 1. he bends into a question mark and explains
    const tip = TIPS[pickTip(A.target, b)]; uses++;
    if (vis) {
      drawTitle(k.ttex, tip[1], tip[2]); drawAnswer(k.bands[0].tex, tip[3]); drawAnswer(k.bands[1].tex, tip[4]); drawAnswer(k.bands[2].tex, "Don't show me this tip again", true);
      word(WORDS[Math.floor(Math.random() * WORDS.length)]);
      k.clips.visible = k.keys.visible = k.tick.visible = k.wall.visible = k.tail.visible = false;
      for (const q of k.bands) { q.u.uSel.value = q.u.uDead.value = q.u.uHover.value = 0; q.u.uGlow.value = .3; q.pix.visible = false; q.pu.uB.value = -1; q.mesh.position.y = .05; }
      k.tu.uGlow.value = .42; shared.uRoll.value = -2;
    }
    A.pose('question', .34); A.track(2.6); A.sfx('clip-unbend', { rate: 1.6 }); A.say(tip[0]);
    yield .4;
    // 2. the sheet unrolls. From here on it lies still: what you see is what gets hit
    A.track(0); A.pose('point', .16); A.sfx('balloon-pop');
    const yaw = b.yaw, bx = b.pos.x, bz = b.pos.z, fx = Math.sin(yaw), fz = Math.cos(yaw), hx = G.arena?.hx ?? 18, hz = G.arena?.hz ?? 13;
    const room = Math.min(Math.abs(fx) > .01 ? (Math.sign(fx) * hx - bx) / fx : 99, Math.abs(fz) > .01 ? (Math.sign(fz) * hz - bz) / fz : 99);
    const z0 = Math.min(1.4, room + 1.2 - D);
    L.forEach((q, i) => { q.z = z0 + BD * (i + .5); });
    let T = 0, dealt = 0, close = 0, held = false;
    const place = i => ({ x: bx + fx * L[i].z + Math.cos(yaw) * W / 2, z: bz + fz * L[i].z - Math.sin(yaw) * W / 2 });
    const laneOf = p => p ? clamp(Math.floor(((p.x - bx) * fx + (p.z - bz) * fz - z0) / BD), 0, N - 1) : 1;
    const step = dt => {
      T += dt; shared.uT.value += dt; if (close) close += dt;
      shared.uRoll.value = close ? (D + 2) * (1 - (close / .4) * (close / .4)) : -1 + (D + 7) * out3(clamp(T / .42, 0, 1));
      const w = close ? clamp(1 - close / .12, 0, 1) : clamp((T - .26) / .3, 0, 1); k.wall.visible = w > 0 && shared.uRoll.value > D - 1; k.wall.rotation.x = (1 - back(w)) * 1.5 + .1;
      k.tail.visible = T > .12 && !close;
      L.forEach((l, i) => {
        if (l.t < 0) return; const q = k.bands[i]; l.t += dt; const kk = clamp(l.t / l.delay, 0, 1), a = l.t - l.delay;
        q.u.uSel.value = Math.min(1, kk * 1.02); if (a < 0) { q.u.uDead.value = 0; q.pix.visible = false; }
        l.fx(l.z, kk, a);
        if (a >= 0) { q.pix.visible = a < 1.7; q.pu.uB.value = a; q.u.uDead.value = Math.min(1, a / .1); q.u.uGlow.value = .3 + 1.6 * Math.exp(-a * 9); q.mesh.position.y = .05 - .03 * Math.min(1, a * 6); }
      });
      // the focus: whatever he stands on wakes up again, spent or not
      L.forEach((l, i) => { const u = k.bands[i].u; if (l.hold) { u.uHover.value = Math.min(1, u.uHover.value + dt * 9); u.uDead.value = 0; u.uSel.value = 0; } else u.uHover.value *= Math.exp(-dt * 14); });
    };
    if (vis) {
      const root = k.root; root.position.set(bx, 0, bz); root.rotation.set(0, yaw, 0); if (root.parent !== G.scene) G.scene.add(root); root.visible = true; const me = k.owner = {};
      k.bands.forEach((q, i) => { q.mesh.position.z = q.pix.position.z = L[i].z; q.u.uZ0.value = L[i].z - z0; }); k.wall.position.set(0, .03, z0 + D);
      // the balloon lives its own life: he can already swing again while it rolls up
      A.fork(function* () { try { while (k.owner === me && close < .5) step((yield) || G.dt || 1 / 60); } finally { if (k.owner === me) root.visible = false; } });
    }
    const kinds = ['clips', 'keys', 'tick'];
    let lastKind = '';
    const fire = (i, delay, dmg, why, wait) => {
      const l = L[i], kind = kinds[i], ex = A.target && A.target.pos; if (!wait) { l.t = 0; l.delay = delay; l.fx = FX[kind]; }
      if (vis) k.bands[i].pu.uC.value = ex ? clamp(.5 - ((ex.x - bx) * Math.cos(yaw) - (ex.z - bz) * Math.sin(yaw)) / W, 0, 1) : .5;
      A.sfx('balloon-click');
      return A.strike({ shape: 'line', at: place(i), yaw: yaw - Math.PI / 2, len: W, w: BD, delay, dmg: Math.max(6, Math.min(dmg, 60 - dealt)), kb: kind === 'keys' ? 5 : 8, mark: false, color: 0xbfe6ff, breaks: true, fx: false, why, sfx: 'balloon-slam',
        onHit: () => { dealt += dmg; A.sfx('balloon-wrong', { delay: .12, vol: .7 }); },
        onImpact: () => { const kd = wait ? lastKind : kind; A.shake(wait ? .6 : .42, .35); if (kd === 'clips') A.sfx('clip-stab'); else A.sfx('os-bigclick', { rate: kd === 'tick' ? .7 : 1 }); } });
    };
    try {
      yield .46;
      // 3. the answer they stand on goes first
      const first = laneOf(A.target?.pos); A.pose('slam', .3);
      fire(first, .62, 22, 'STOOD ON THE ANSWER');
      yield .56;                                                       // they have decided by now
      // 4. then the one their roll ends on
      let to = laneOf(A.target?.pos); if (to === first) to = laneOf(A.predict(.45)); if (to === first) to = first < 2 ? first + 1 : 1;
      A.pose('whipL', .25); fire(to, .56, 22, 'PANIC ROLL');
      yield .2; A.pose('sweepR', .3); yield .4;
      // 5. yours: the focus follows them from answer to answer until you let go. Then it stays, and half a second later it is right
      A.pose('tower', .3); let h = 0, cur = laneOf(A.predict(.3)); const th = fire(cur, .46, 32, 'THE SAFE ANSWER', true); L[cur].hold = true;
      while (h < .16 || (A.holding && h < 1.6)) {
        h += (yield) || G.dt || 1 / 60; A._held = h; const n = laneOf(A.predict(.2));
        if (n !== cur) { L[cur].hold = false; cur = n; L[cur].hold = true; const p = place(cur); th.x = p.x; th.z = p.z; A.sfx('os-tick'); }
        th.hitAt = G.t + .46; th.endAt = th.hitAt + .05;
      }
      { const l = L[cur]; l.hold = false; l.t = 0; l.delay = .46; l.fx = FX[kinds[cur]]; lastKind = kinds[cur]; }
      if (h > .5) th.dmg = Math.max(6, Math.min(38, 60 - dealt)); G.bus?.emit?.('release', { atk: this, id: this.id, held: h }); A.sfx('os-click');
      A.pose('spear', .4);
      yield .5;
      // 6. the opening: he is very proud of himself, and then very tired
      A.recover(); A.pose('proud', .3); yield .3;
      if (dealt === 0) { A.say('Was this helpful?'); A.sfx('balloon-right'); }
      close = .001; A.sfx('balloon-pop', { rate: .8, vol: .5 }); A.pose('slump', .3); yield .55;
    } finally { if (!close) close = .001; for (const l of L) l.hold = false; }
  },
};
