// EMBRACE, EXTEND, EXTINGUISH (s31): the grab, in three stages, exactly like the strategy memo.
// Two giant pixel hand-cursors close from both sides (HOLD = arms stay open, catches whoever rolled too early) ->
// a selection frame pops up round the employee and the cursor drags the handle -> fire extinguisher.
// Missed? You hugged yourself, that's an opening. Press again: foam for whoever ran in to punish it.
import * as THREE from 'three';

const headless = typeof document === 'undefined';
const PX = .15, UP = new THREE.Vector3(0, 1, 0);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const outBack = k => { k = clamp(k, 0, 1); const c = 2.2; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };

// ───────────────────────────── pixel art: his hands, as cursors (glove, cuff, burgundy sleeve)
const OPEN = [
  '.......##.........',
  '....##.#WW#.##....',
  '...#WW##WW##WW#...',
  '...#WW##WW##WW#.#.',
  '...#Wg##Wg##Wg##W#',
  '...#WW##WW##WW##W#',
  '...#WW#WWW#WWW#Wg#',
  '.##.#WWWWWWWWWWWW#',
  '#WW##WWWWWWWWWWWW#',
  '#WWW#WWWWWWWWWWWg#',
  '.#WWWWWWgWWgWWWWg#',
  '..#WWWWWgWWgWWWWg#',
  '...#WWWWWWWWWWWg#.',
  '....#WWWWWWWWWgg#.',
  '.....#WWWWWWWgg#..',
  '.....#WWWWWWggg#..',
  '....############..',
  '....#CCCCCCCCcc#..',
  '....#CCCCCCCCcc#..',
  '....############..',
  '....#SSsSSsSSss#..',
  '....#SSsSSsSSss#..',
  '....#SSsSSsSSss#..',
  '....############..'];
const FIST = [
  '..................',
  '..................',
  '..................',
  '..................',
  '....##.##.##......',
  '...#WW#WW#WW###...',
  '..##WW#WW#WW#WW#..',
  '.#W#WW#WW#WW#WW#..',
  '#WW#Wg#Wg#Wg#Wg#..',
  '#WWW##W##W##W###..',
  '#WWWWWWWWWWWWWg#..',
  '.#WWWWWWWWWWWWg#..',
  '..#WWWWWWWWWWgg#..',
  '...#WWWWWWWWWgg#..',
  '....#WWWWWWWgg#...',
  '....#WWWWWWggg#...',
  '...############...',
  '...#CCCCCCCCcc#...',
  '...#CCCCCCCCcc#...',
  '...############...',
  '...#SSsSSsSSss#...',
  '...#SSsSSsSSss#...',
  '...#SSsSSsSSss#...',
  '...############...'];
const PAL = { '#': 0x050507, W: 0xffffff, g: 0xb9c2d6, C: 0xcfe2ff, c: 0x93addb, S: 0x8c1d39, s: 0x5a1024 };

function pixelGeo(rows, px, depth) {
  const H = rows.length, W = 18, pos = [], nor = [], col = [], idx = [], c = new THREE.Color();
  const at = (x, y) => (y < 0 || y >= H || x < 0 || x >= W || (rows[y][x] || '.') === '.') ? 0 : rows[y][x];
  const quad = (a, u, v, n) => {
    const i = pos.length / 3;
    pos.push(a[0], a[1], a[2], a[0] + u[0], a[1] + u[1], a[2] + u[2], a[0] + u[0] + v[0], a[1] + u[1] + v[1], a[2] + u[2] + v[2], a[0] + v[0], a[1] + v[1], a[2] + v[2]);
    for (let k = 0; k < 4; k++) { nor.push(...n); col.push(c.r, c.g, c.b); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = at(x, y); if (!ch) continue; c.set(PAL[ch]);
    const ink = ch === '#', d = depth / 2 * (ink ? .82 : 1), X = (x - W / 2) * px, Y = (H - 1 - y) * px, D = 2 * d;
    const open = (a) => !a || (!ink && a === '#');
    quad([X, Y, d], [px, 0, 0], [0, px, 0], [0, 0, 1]); quad([X + px, Y, -d], [-px, 0, 0], [0, px, 0], [0, 0, -1]);
    if (open(at(x - 1, y))) quad([X, Y, -d], [0, 0, D], [0, px, 0], [-1, 0, 0]);
    if (open(at(x + 1, y))) quad([X + px, Y, d], [0, 0, -D], [0, px, 0], [1, 0, 0]);
    if (open(at(x, y - 1))) quad([X, Y + px, d], [px, 0, 0], [0, 0, -D], [0, 1, 0]);
    if (open(at(x, y + 1))) quad([X, Y, -d], [px, 0, 0], [0, 0, D], [0, -1, 0]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

// ───────────────────────────── everything visible is made once and kept
let K = null;
function kit(G) {
  if (K) return K;
  K = { t0: 0 };
  const group = K.group = new THREE.Group(); group.name = 'embrace';
  // hands
  const gm = K.glove = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: 0, emissive: 0xffffff, emissiveIntensity: .35 });
  gm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); };
  const go = pixelGeo(OPEN, PX, PX * 3), gf = pixelGeo(FIST, PX, PX * 4.2);
  K.hands = [1, -1].map(s => {
    const h = new THREE.Group(), o = new THREE.Mesh(go, gm), f = new THREE.Mesh(gf, gm), inner = new THREE.Group();
    o.castShadow = f.castShadow = true; inner.add(o, f); inner.position.y = -1.45; h.add(inner); f.visible = false;
    h.userData = { s, open: o, fist: f, inner }; h.visible = false; group.add(h); return h;
  });
  // selection frame: marching ants + 8 resize handles, one quad
  K.frameMat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    uniforms: { uS: { value: new THREE.Vector2(1, 2) }, uT: { value: 0 }, uA: { value: 1 }, uHot: { value: 0 } },
    vertexShader: 'uniform vec2 uS; varying vec2 p; void main(){ p = position.xy*(uS+.6); gl_Position = projectionMatrix*modelViewMatrix*vec4(p.x,p.y,0.,1.); }',
    fragmentShader: `uniform vec2 uS; uniform float uT,uA,uHot; varying vec2 p;
      float box(vec2 q, vec2 c, float r){ vec2 d=abs(q-c); return max(d.x,d.y)-r; }
      void main(){ vec2 h=uS*.5; vec2 d=abs(p)-h; float e=max(d.x,d.y); vec4 c=vec4(0.);
        if(abs(e)<.028){ float s = d.x>d.y ? p.y*sign(p.x) : -p.x*sign(p.y); float k=step(.5,fract((s+uT*.9)/.3)); c=vec4(vec3(k),1.); }
        else if(e<0.) c=vec4(.05,.25,1.,.13+.1*uHot);
        for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ if(i==0&&j==0) continue; vec2 q=vec2(float(i),float(j))*h; float b=box(p,q,.115);
          bool grabbed = i==0&&j==1; if(b<0.) c = b>-.035 ? vec4(0.,0.,0.,1.) : (grabbed ? vec4(mix(vec3(1.),vec3(1.,.72,.1)*1.6,uHot),1.) : vec4(1.)); }
        if(c.a<.01) discard; gl_FragColor=vec4(c.rgb,c.a*uA); }` });
  K.frame = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), K.frameMat); K.frame.renderOrder = 60; K.frame.frustumCulled = false; K.frame.visible = false; group.add(K.frame);
  // the three words, as nineties presentation lettering
  K.words = [word('EMBRACE', ['#fff36b', '#ff8a1e', '#e3157a', '#5b1bd0'], '#2a0a55', 0), word('EXTEND', ['#e9ffff', '#58d7ff', '#1558e8', '#0b1c86'], '#04103f', 1), word('EXTINGUISH', ['#ffffff', '#ffd2c4', '#ff3b1f', '#8d0505'], '#2b0000', 2)];
  for (const w of K.words) group.add(w);
  // fire extinguisher
  K.ext = extinguisher(); K.ext.visible = false; group.add(K.ext);
  K.foam = foam(); group.add(K.foam);
  if (G && G.scene) G.scene.add(group);
  return K;
}

function word(text, stops, dark, kind) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  g.font = '900 150px "Arial Black", Impact, "Helvetica Neue", sans-serif'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const full = g.measureText(text).width, k = Math.min(1.5, 930 / full); let x = -full / 2;
  for (const ch of text) {
    const w = g.measureText(ch).width, u = (x + w / 2) / (full / 2); g.save();
    const y = kind === 0 ? 190 - 46 * (1 - u * u) : kind === 1 ? 186 : 176 + u * 14 * Math.sin(x * .05), sy = kind === 0 ? 1.05 : kind === 1 ? .8 + .5 * u * u : 1;
    g.translate(512 + (x + w / 2) * k, y); g.scale(k, sy); if (kind === 0) g.rotate(u * .16);
    for (let i = 13; i > 0; i--) { g.fillStyle = dark; g.fillText(ch, -w / 2 + i * .9, i * 1.1); }
    g.lineWidth = 9; g.strokeStyle = '#fff'; g.strokeText(ch, -w / 2, 0);
    const gr = g.createLinearGradient(0, -112, 0, 4); stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s)); g.fillStyle = gr; g.fillText(ch, -w / 2, 0);
    g.restore(); x += w;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false }));
  m.renderOrder = 61; m.visible = false; m.frustumCulled = false; m.userData = { t: 9, dur: 1, stretch: 0 }; return m;
}

function extinguisher() {
  const g = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: 0xc40d12, roughness: .22, metalness: .25 }), steel = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: .25, metalness: 1 }), blk = new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: .55 });
  const add = (geo, m, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; g.add(o); return o; };
  const pts = [[0, 0], [.2, 0], [.225, .03], [.225, .84], [.2, .95], [.13, 1.03], [.07, 1.06], [0, 1.06]].map(p => new THREE.Vector2(...p));
  add(new THREE.LatheGeometry(pts, 32), red, 0, -.5, 0);
  add(new THREE.CylinderGeometry(.075, .085, .13, 16), steel, 0, .62, 0);
  add(new THREE.BoxGeometry(.07, .03, .42), steel, 0, .73, .12, -.18); add(new THREE.BoxGeometry(.07, .03, .36), blk, 0, .67, .12, .1);
  add(new THREE.CylinderGeometry(.06, .06, .03, 20), steel, .1, .62, 0, 0, Math.PI / 2);
  const hose = new THREE.CatmullRomCurve3([[0, .62, -.06], [-.18, .62, -.2], [-.34, .2, -.1], [-.3, -.05, .22], [-.16, .1, .55]].map(p => new THREE.Vector3(...p)));
  add(new THREE.TubeGeometry(hose, 28, .032, 8), blk, 0, 0, 0);
  const noz = add(new THREE.CylinderGeometry(.045, .12, .38, 18, 1, true), blk, -.13, .12, .72, -Math.PI / 2 + .1); noz.material = blk.clone(); noz.material.side = THREE.DoubleSide; g.userData.nozzle = noz;
  // label
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const q = c.getContext('2d');
  q.fillStyle = '#f4f1e6'; q.fillRect(0, 0, 512, 384); q.fillStyle = '#c40d12'; q.fillRect(0, 0, 512, 92); q.fillStyle = '#fff'; q.font = '900 60px Arial Black, Arial, sans-serif'; q.textAlign = 'center'; q.fillText('STEP 3', 256, 68);
  q.fillStyle = '#111'; q.font = '700 34px Arial, sans-serif'; ['1. EMBRACE', '2. EXTEND', '3. EXTINGUISH'].forEach((s, i) => { q.fillStyle = i === 2 ? '#c40d12' : '#111'; q.fillText(s, 256, 150 + i * 48); });
  q.fillStyle = '#444'; q.font = '24px Arial, sans-serif'; q.fillText('For use on good ideas only.', 256, 320); q.fillText('Class C: Competitors', 256, 354);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const l = new THREE.Mesh(new THREE.CylinderGeometry(.229, .229, .46, 24, 1, true, -1.1, 2.2), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); l.position.y = -.02; l.rotation.y = Math.PI * .9; g.add(l);
  g.scale.setScalar(1.15); return g;
}

// foam: 260 soft lumps, flown entirely by the vertex shader (nothing per frame on the CPU). They land, sag, stay a while and melt.
const NF = 260;
function foam() {
  const ico = new THREE.IcosahedronGeometry(1, 2), g = new THREE.InstancedBufferGeometry(); g.index = ico.index; g.setAttribute('position', ico.attributes.position); g.setAttribute('normal', ico.attributes.position);
  const V = new THREE.InstancedBufferAttribute(new Float32Array(NF * 4), 4), R = new THREE.InstancedBufferAttribute(new Float32Array(NF * 4), 4), O = new THREE.InstancedBufferAttribute(new Float32Array(NF * 3), 3);
  g.setAttribute('aV', V); g.setAttribute('aR', R); g.setAttribute('aO', O); g.instanceCount = NF;
  const m = new THREE.MeshStandardMaterial({ color: 0xf3f8ff, roughness: .85, emissive: 0xbfd4ff, emissiveIntensity: .16 }), u = { uT: { value: -99 } };
  m.onBeforeCompile = s => {
    s.uniforms.uT = u.uT;
    s.vertexShader = 'attribute vec4 aV; attribute vec4 aR; attribute vec3 aO; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `
      float ft = uT - aV.w, on = step(0., ft); ft = max(ft, 0.);
      float fe = (1. - exp(-aR.z*ft))/aR.z;
      float fs = aR.x*(1. - exp(-6.*ft))*(1. - smoothstep(aR.w - 1.4, aR.w, ft))*on;
      vec3 fp = aO + aV.xyz*fe; fp.y -= 2.4*ft*ft; float landed = step(fp.y, fs*.34); fp.y = max(fp.y, fs*.34);
      vec3 transformed = position*(1. + .13*sin(position.yzx*5. + aR.y*40.))*fs; transformed.y *= mix(1., .66, landed); transformed.xz *= mix(1., 1.25, landed);
      transformed += fp;`);
  };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.userData = { V, R, O, u, until: 0, G: null }; o.visible = true; let warm = 3;
  o.onBeforeRender = () => { const G = o.userData.G; if (G) { u.uT.value = G.t; if (G.t > o.userData.until && --warm < 0) o.visible = false; } };
  return o;
}
function sprayFoam(G, from, yaw, angle, reach, dur, life) {
  if (headless || G.headless || !K) return; const o = K.foam, { V, R, O } = o.userData, t = G.t;
  for (let i = 0; i < NF; i++) {
    const a = yaw + (Math.random() + Math.random() - 1) * angle * .5, far = i % 5 === 0 ? 1.12 : .35 + .75 * Math.sqrt(Math.random()), drag = 2.6 + Math.random(), sp = reach * far * drag * (.92 + .16 * Math.random());
    V.setXYZW(i, Math.sin(a) * sp, (Math.random() - .25) * 3.4, Math.cos(a) * sp, t + i / NF * dur);
    R.setXYZW(i, .16 + .42 * Math.random() ** 1.6 + far * .12, Math.random(), drag, life * (.75 + .35 * Math.random())); O.setXYZ(i, from.x, from.y, from.z);
  }
  V.needsUpdate = R.needsUpdate = O.needsUpdate = true; o.userData.G = G; o.userData.until = t + dur + life * 1.12; o.visible = true;
}

// ───────────────────────────── the hands: spread = metres left and right of the middle, fwd = metres ahead of him
const st = { spread: 4, fwd: 2.6, y: 1.6, turn: .5, scale: 1, glow: .3, heat: 0, wob: 0 };
const cA = new THREE.Color(0xffa42e), cB = new THREE.Color(0xffffff), cC = new THREE.Color();
function placeHands(b, G, only) {
  if (!K) return; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), t = G.t;
  for (const h of K.hands) {
    const S = h.userData.s; if (only && only !== S) continue; const wob = Math.sin(t * 2.6 + S) * .1;
    const cx = st.cx ?? b.pos.x + s * st.fwd, cz = st.cz ?? b.pos.z + c * st.fwd;
    h.position.set(cx - c * S * st.spread, st.y + wob + (st.wob ? Math.sin(t * 46 + S) * st.wob : 0), cz + s * S * st.spread);
    const nx = -s * Math.cos(st.turn) + c * S * Math.sin(st.turn), nz = -c * Math.cos(st.turn) - s * S * Math.sin(st.turn);
    h.rotation.set(0, Math.atan2(nx, nz), S * (st.lean || 0)); h.userData.inner.scale.set(S * st.scale, st.scale, st.scale);
  }
  K.glove.emissive.copy(cC.copy(cA).lerp(cB, st.heat)); K.glove.emissiveIntensity = st.glow;
}
const showHands = (on, fist) => { if (K) for (const h of K.hands) { h.visible = on; if (fist !== undefined) { h.userData.open.visible = !fist; h.userData.fist.visible = !!fist; } } };

// ───────────────────────────── poses (format: src/boss/ceo/poses.js, "where the hands are")
const P_OPEN = 'open';
const P_WIDE = { base: 'open', chest: [-.42, 0, 0], neck: [.22, 0, .08], back: .34, L: { at: [.93, 1.62, -.10], el: [.2, -1, -.4], tw: .1, curl: .02, shrug: .35 }, R: { at: [-.93, 1.62, -.10], el: [-.2, -1, -.4], tw: .1, curl: .02, shrug: .35 } };
const P_HUG = { base: 'clap', spine: [.24, 0, 0], chest: [.26, 0, 0], L: { at: [-.04, 1.30, .60], el: [1, -.1, .5], tw: 1.6, curl: .3 }, R: { at: [.04, 1.20, .64], el: [-1, -.1, .5], tw: 1.6, curl: .3 } };
const P_SELF = { kind: 'rec', face: 'smirk', spine: [.12, 0, .04], chest: [.22, 0, .06], neck: [.2, .25, .1], L: { at: [-.20, 1.26, .25], el: [.8, -.2, .8], tw: 1.6, curl: .4 }, R: { at: [.20, 1.16, .30], el: [-.8, -.2, .8], tw: 1.6, curl: .4 }, loop: t => ({ spine: [0, 0, Math.sin(t * 3.4) * .05] }) };
const P_PULL = 'grabR', P_PULLED = { base: 'summonR', chest: [-.3, .1, .08], R: { at: [-.16, 2.02, .30], el: [-1, -.2, .1], tw: 1.4, curl: 1, shrug: .6 } };
const P_AIM = { kind: 'wind', face: 'grin', spine: [.05, -.10, 0], chest: [.10, -.22, .03], back: .04, R: { at: [-.24, 1.04, .40], el: [-.8, -.3, -.5], tw: 1.6, curl: 1 }, L: { at: [-.02, 1.14, .62], el: [.9, -.5, 0], tw: 1.6, curl: 1 } };
const P_KICK = { base: P_AIM, kind: 'strike', face: 'shout', spine: [-.10, -.10, 0], chest: [-.12, -.22, .03], pitch: -.08, back: .3, shake: .8 };

// runs another generator and calls f(dt, seconds since start) on every frame in between, so the hands never stop moving
function* along(gen, f) {
  let t = 0, wait = 0, dt = 0; f(0, 0);
  try {
    for (;;) {
      wait -= dt; let r;
      if (wait <= 1e-6) { r = gen.next(dt); if (r.done) return r.value; wait = typeof r.value === 'number' ? r.value : 0; }
      dt = (yield) || 1 / 60; t += dt; f(dt, t);
    }
  } finally { gen.return && gen.return(); }
}
const body = e => (e && (e.rig && (e.rig.root || e.rig.group) || e.root || e.group)) || null;
const camRight = b => ({ x: -Math.cos(b.yaw), z: Math.sin(b.yaw) });

function billboard(o, G) { if (G.camera) o.quaternion.copy(G.camera.quaternion); }
function popWord(i, dur) { if (K) { const w = K.words[i]; w.userData.t = 0; w.userData.dur = dur; w.visible = true; } }
function wordsUpdate(G, dt, x, y, z) {
  if (!K) return;
  for (const w of K.words) { if (!w.visible) continue; const u = w.userData; u.t += dt; if (u.t > u.dur) { w.visible = false; continue; }
    const k = outBack(Math.min(1, u.t / .16)), out = smooth((u.t - u.dur + .14) / .14); w.position.set(x, y, z); billboard(w, G); w.scale.set(.95 * k * (1 + (u.stretch || 0)), .95 * k * (1 - out) * (u.tall || 1), 1); w.material.opacity = 1 - out; }
}
function placeExt(b, k, kick = 0) {
  if (!K) return; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), r = -.42, f = 1.0 - kick * .22 + .25 * k;
  K.ext.position.set(b.pos.x + s * f + c * r, lerp(.4, 1.75, outBack(k)) + kick * .06, b.pos.z + c * f - s * r);
  K.ext.rotation.set(0, b.yaw, 0); K.ext.rotateX(lerp(-.9, .28, smooth(k)) - kick * .14); K.ext.rotateZ(kick * .05);
}
export function warm(G) { if (headless || G.headless) return; kit(G); G.gfx?.prewarm?.(K.group); }
export function hideAll() { if (!K) return; showHands(false, false); K.frame.visible = false; K.ext.visible = false; for (const w of K.words) w.visible = false; }

// foam: cone in front of him + a slippery white carpet that slows whoever walks in it. Also used by extinguish.js
export function blast(G, b, A, o = {}) {
  const reach = o.reach ?? 7.5, angle = o.angle ?? 1.15, s = Math.sin(b.yaw), c = Math.cos(b.yaw);
  sprayFoam(G, { x: b.pos.x + s * 1.9 - c * .35, y: 1.75, z: b.pos.z + c * 1.9 + s * .35 }, b.yaw, angle, reach, o.dur ?? .75, o.life ?? 5.5);
  for (const [f, r] of [[.42, 1.5], [.78, 2.3]]) A.zone({ at: { x: b.pos.x + s * reach * f, z: b.pos.z + c * reach * f }, r, dur: (o.life ?? 5.5) - 1.2, slow: .55, mark: false });
  A.sfx('grab_foam'); A.shake(.35, .6);
  if (b.push) b.push(b.yaw + Math.PI, 3.4);            // recoil: a man on casters with a fire extinguisher
}
export function drawExt(G, b, k, kick) { if (headless || G.headless) return; kit(G); K.ext.visible = k > 0; placeExt(b, k, kick); }
export { P_AIM, P_KICK, along, smooth };

const LINES = {
  open: ['Bring it in.', 'We love what you\'re building.', 'Come here. Partner.', 'I\'m a hugger. Strategically.'],
  miss: ['It was a non-binding hug.', 'I\'ll circle back.'],
  heal: ['That\'s company coffee.'],
};
const pick = (A, l) => l[Math.floor((A.rand ? A.rand() : Math.random()) * l.length) % l.length];

export default {
  id: 'embrace', name: 'EMBRACE, EXTEND, EXTINGUISH', phase: 1, btn: 'light', dir: 'b', cd: 6.5, move: .55,
  desc: 'Two giant cursor hands close from both sides. Then he resizes you. Then the extinguisher.',
  tip: 'HOLD = arms stay open: catches everybody who rolled too early, and anyone drinking coffee. Missed? Same input again: foam for whoever runs in.',
  *run(G, b, A) {
    const vis = !headless && !G.headless, C = G.combat; if (vis) { kit(G); if (K.group.parent !== G.scene) G.scene.add(K.group); K.group.visible = true; }
    let e0 = null, root = null, sx = 1, sy = 1, ey = 0, squash = 0; const base = new THREE.Vector3(1, 1, 1);
    const ex = { x: b.pos.x, y: 3, z: b.pos.z };
    try {
      // ── arms open. He means it.
      A.pose(P_OPEN, .32); A.track(1.9); A.sfx('grab_open'); A.say(pick(A, LINES.open), {});
      if (vis) { Object.assign(st, { cx: undefined, cz: undefined, spread: 1.2, fwd: 2.2, y: 1.9, turn: .35, scale: .2, glow: .25, heat: 0, wob: 0, lean: 0 }); showHands(true, false); }
      let held = 0, wide = false;
      yield* along(A.windup(.72, { max: 1.35, keepTrack: true, onHold: k => { held = k; if (!wide && k > .12) { wide = true; A.pose(P_WIDE, .5); } } }), (dt, t) => {
        if (!vis) return; const k = outBack(t / .4);
        st.scale = lerp(.2, .98, clamp(k, 0, 1.12)) + held * .16; st.spread = lerp(1.2, 3.7, k) + held * .9; st.fwd = lerp(2.0, 2.9, smooth(t / .5)) + held * .9; st.turn = lerp(.2, .62, smooth(t / .5));
        st.lean = -.16 - .1 * held; st.glow = .28 + .3 * smooth(t / .7) + held * .5 + (held ? .15 * Math.sin(t * 24) * held : 0); st.heat = smooth((t - .5) / .3) * .4; st.wob = held > .6 ? .03 * held : 0; placeHands(b, G);
      });
      // ── and shut
      A.track(0); const D = .34, range = 4.4 + held * 1.1, s0 = { ...st }; let closing = 0;
      A.pose(P_HUG, .2); A.lunge(2.0 + held * 1.3, .3); A.sfx('whoosh-heavy'); if (vis) st.wob = 0;
      let T = -1, stage = 0, mode = 0, drank = false; const p0 = { x: b.pos.x, z: b.pos.z }; const aim = clamp(A.dist, 2.2, 5); const roll = A.rand();
      mode = roll < .58 ? 0 : roll < .84 ? 1 : 2;      // tall · wide · upside down (dragged the handle through himself)
      const word3 = () => wordsUpdate(G, 1 / 60, ex.x, ex.y, ex.z);
      const caught = yield* along(A.grab({
        range, angle: 1.5, delay: D, hold: 1.98, dmg: 24, kb: 12, color: 0xff8a2a,
        at: () => { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), k = smooth(T / .16); return { x: lerp(p0.x, b.pos.x + s * 3, k), y: ey, z: lerp(p0.z, b.pos.z + c * 3, k) }; },
        onGrab: e => {
          e0 = e; T = 0; p0.x = e.pos.x; p0.z = e.pos.z; root = body(e); if (root) base.copy(root.scale);
          drank = !!(e.healing || e.state === 'heal' || /heal|drink/.test(e.anim || ''));
          e.rig && e.rig.mood && e.rig.mood('scared');
          if (vis) { showHands(true, true); popWord(0, .72); st.heat = 1; st.glow = .55; }
          A.sfx('body-hit'); A.say('Embrace.'); A.fx('shock', { x: e.pos.x, y: 1.4, z: e.pos.z }, { r: 3, color: 0xffe0a0 });
          C.hurtEmp(e.hp > 22 ? 13 : 1, { atk: this, ignoreInv: true, kb: 0, noStagger: true, from: b.pos });
          if (drank) { b.hp = Math.min(b.maxHp, b.hp + 60); if (e.heals > 0) e.heals--; A.say(LINES.heal[0]); G.bus.emit('coffeeStolen', { emp: e }); }
        },
        onThrow: () => { },
      }), (dt, t) => {
        if (T < 0) { // closing
          closing = clamp(t / D, 0, 1); if (!vis) return; const k = closing ** 2.3;
          st.spread = lerp(s0.spread, .75, k); st.fwd = lerp(s0.fwd, clamp(A.dist, 2.2, aim), smooth(closing)); st.turn = lerp(s0.turn, 1.12, k); st.y = lerp(s0.y, 1.95, k); st.heat = lerp(.4, 1, k); st.glow = lerp(s0.glow, .75, k); st.lean = lerp(s0.lean, .12, k); placeHands(b, G); return;
        }
        T += dt; const e = e0, s = Math.sin(b.yaw), c = Math.cos(b.yaw), px = b.pos.x + s * 3, pz = b.pos.z + c * 3;
        sx = sy = 1;
        // 1 EMBRACE: lifted and squeezed
        if (T < .66) { const q = .5 + .5 * Math.sin(T * 22); ey = 1.35 * outBack(T / .2); sx = lerp(.86, .68, q); sy = lerp(1.08, 1.2, q); }
        // 2 EXTEND: selection frame, handle, drag
        if (T >= .66 && stage === 0) { stage = 1; A.pose(P_PULL, .14); A.sfx('click'); if (vis) { K.frame.visible = true; G.cam?.frame?.(mode === 1 ? { dist: 2.4, fov: 8 } : { dist: 3.4, height: -.5, pitch: .17, fov: 9 }, .86, { in: .22, out: .28 }); } }
        if (T >= .8 && stage === 1) { stage = 2; A.pose(P_PULLED, .34); A.sfx('grab_stretch'); A.say('Extend.'); popWord(1, .78); }
        if (T >= .66 && T < 1.42) {
          const k = smooth((T - .82) / .34), j = T > 1.12 ? Math.sin(T * 60) * .03 : 0; ey = 1.35;
          if (mode === 0) { ey = lerp(1.35, .9, k); sy = lerp(1, 3.35, k) + j; sx = lerp(1, .62, k); } else if (mode === 1) { ey = 1.5; sx = lerp(1, 4.1, k) + j; sy = lerp(1, .78, k); } else { sy = lerp(1, -1.35, k) + j; ey = lerp(1.35, 3.4, k); sx = 1 + .15 * Math.sin(k * Math.PI); }
        }
        if (T >= 1.16 && stage === 2) { // bonk: ceiling, both walls, or his own head
          stage = 3; const y = mode === 0 ? 7.2 : mode === 1 ? 2 : .8; C.hurtEmp(e.hp > 22 ? 13 : 1, { atk: this, ignoreInv: true, kb: 0, noStagger: true, from: b.pos });
          A.fx('debris', { x: px, y, z: pz }, { n: 18, r: 1.4, color: 0xcfc8b8 }); A.fx('dust', { x: px, y, z: pz }, { r: 2 }); A.shake(.45, .3); G.hitstop && G.hitstop(.07); A.sfx('spring');
        }
        if (T >= 1.42 && stage === 3) { stage = 4; A.sfx('grab_snap'); if (vis) { K.frame.visible = false; K.hands[0].visible = K.hands[1].visible = false; } A.pose(P_AIM, .2); }
        if (T >= 1.42) { const q = T - 1.42, w = Math.exp(-q * 7) * Math.cos(q * 34); ey = lerp(1.2, .15, smooth(q / .22)); sy = 1 - .5 * w; sx = 1 + .42 * w; }
        // 3 EXTINGUISH
        if (T >= 1.62 && stage === 4) { stage = 5; A.say('Extinguish.'); popWord(2, 1.0); }
        if (T >= 1.84 && stage === 5) { stage = 6; blast(G, b, A, { reach: 9, angle: .95 }); A.pose(P_KICK, .08); G.cam?.punch?.(-5); G.cam?.frame?.({ dist: 1.6, height: .5 }, .7, { in: .1, out: .4 }); }
        if (root) root.scale.set(base.x * sx, base.y * sy, base.z * (mode === 1 && T > .66 && T < 1.42 ? 1 : sx));
        if (!vis) return;
        const h = 1.86 * Math.abs(sy), top = sy < 0 ? ey : ey + h, mid = sy < 0 ? ey - h / 2 : ey + h / 2, R = camRight(b);
        if (stage < 1) { st.spread = .78 + .05 * Math.sin(T * 22); st.fwd = lerp(st.fwd, 3, .3); st.y = ey + .75; st.turn = 1.05; st.lean = .1; st.glow = .5; placeHands(b, G); }
        else if (stage < 4) { // one hand lets go and leaves, the other one has the handle
          const o = smooth((T - .66) / .2), L = K.hands[1], H = K.hands[0]; st.spread = lerp(.78, 4.6, o); st.turn = lerp(1.05, .3, o); st.scale = lerp(1, .7, o); placeHands(b, G, -1); L.visible = o < 1; L.userData.open.visible = true; L.userData.fist.visible = false;
          const hx = mode === 1 ? .62 * sx + .1 : .35, hy = mode === 1 ? mid : mode === 2 ? ey - h * Math.sign(-sy) * (sy < 0 ? 1 : -1) : top;
          H.position.set(lerp(H.position.x, px + R.x * hx + s * -.3, .5), lerp(H.position.y, hy + .35, .5), lerp(H.position.z, pz + R.z * hx + c * -.3, .5)); H.rotation.set(0, b.yaw + Math.PI, mode === 1 ? -.5 : 0); H.userData.inner.scale.setScalar(.74); K.glove.emissiveIntensity = .5;
        }
        K.frame.position.set(px, mid, pz); billboard(K.frame, G); K.frame.quaternion.copy(G.camera.quaternion);
        const fk = outBack((T - .66) / .12); K.frameMat.uniforms.uS.value.set((mode === 1 ? .95 * sx : 1.3) * fk, (h + .16) * fk); K.frame.scale.set(1, 1, 1); K.frameMat.uniforms.uT.value = G.t; K.frameMat.uniforms.uHot.value = smooth((T - .8) / .2);
        K.words[1].userData.tall = mode === 0 ? 1 + .8 * smooth((T - .82) / .34) : mode === 2 ? Math.sign(sy) || 1 : 1; K.words[1].userData.stretch = mode === 1 ? .7 * smooth((T - .82) / .34) : 0;
        ex.x = px - s * .6; ex.z = pz - c * .6; ex.y = stage >= 1 && stage < 4 ? (mode === 0 ? 3.1 : 4.1) : 4.0; wordsUpdate(G, dt, ex.x, ex.y, ex.z);
        if (stage >= 4) { K.ext.visible = true; placeExt(b, clamp((T - 1.46) / .24, 0, 1), stage === 6 ? .6 + .4 * Math.sin(T * 70) : 0); }
      });
      if (caught) {
        if (root) root.scale.copy(base); root = null; e0 = null; void word3;
        // the foam keeps coming, the recoil rolls him backwards, he looks at the nozzle
        yield* along(A.wait(.3), (dt, t) => { if (vis) { placeExt(b, 1, .6 + .4 * Math.sin(t * 70)); wordsUpdate(G, dt, ex.x, ex.y, ex.z); } });
        A.recover(); A.pose('dust', .3);
        yield* along(A.wait(.5), (dt, t) => { if (vis) { placeExt(b, 1 - smooth(t / .3)); wordsUpdate(G, dt, ex.x, ex.y, ex.z); } });
      } else {
        // ── nobody there: he hugs himself. That's the opening (and the bait: same input again = extinguish.js)
        G.embraceMiss = G.t; A.sfx('grab_miss'); A.sfx('grab_clap', { vol: .7 }); A.shake(.22, .2); if (vis) { showHands(true, true); A.fx('dust', { x: b.pos.x + Math.sin(b.yaw) * 2.9, y: 1.6, z: b.pos.z + Math.cos(b.yaw) * 2.9 }, { r: 1.6 }); }
        // the clap squeezes the air out: a gust straight ahead. Rolled away from the hug? It comes after you. (To the side or through his arms = safe)
        A.strike({ shape: 'line', ahead: 2.4, len: 7.2, w: 2.2, delay: .42, dmg: 14, kb: 10, dur: .1, color: 0xffd9a0, fx: 'gust', why: 'ROLLED AWAY', onImpact: () => { A.sfx('paper-burst', { vol: .7 }); A.fx('paper', { x: b.pos.x + Math.sin(b.yaw) * 5, y: 1.2, z: b.pos.z + Math.cos(b.yaw) * 5 }, { n: 16, dir: { x: Math.sin(b.yaw), y: .3, z: Math.cos(b.yaw) }, power: 1.4 }); } });
        A.pose(P_SELF, .16); if (A.rand() < .6) A.say(pick(A, LINES.miss));
        let rec = false; yield* along(A.wait(1.25), (dt, t) => { if (!rec && t > .44) { rec = true; A.recover(); } if (!vis) return; const k = smooth((t - .16) / .3); st.spread = .75 + k * .5; st.y = 1.95 + k * 1.5; st.scale = 1 - k; st.glow = .5 * (1 - k); placeHands(b, G); if (k >= 1) showHands(false, false); });
      }
    } finally {
      if (root) root.scale.copy(base);
      if (vis) hideAll();
    }
  },
};
