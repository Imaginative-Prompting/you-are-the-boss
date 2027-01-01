// SHUTDOWN (s48): the ultimate of phase 2. "It is now safe to turn off your employee."
// The whole world loses power. The sentence is written across the ENTIRE floor in glowing DOS voxels, a flat voice reads it,
// and every word blows up as it is spoken. Every word except one: SAFE. Only who stands on it survives the full stop.
// He bends himself into a power symbol for the windup (hold = the lights hang between on and off). Then he is FREE while it runs:
// "safe" is a thing on the floor, he can shove it like a puck, out from under them. Holding the button again lets the full stop hang.
// Then the tube switches off, time stops with it, it boots, and whoever survived is a few steps closer than before.
import * as THREE from 'three';

// ───────── a 5x7 DOS font (plus two rows for descenders), only the letters the sentence needs
const F = {
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  t: ['.#...', '.#...', '####.', '.#...', '.#...', '.#..#', '..##.'],
  i: ['..#..', '.....', '.##..', '..#..', '..#..', '..#..', '.###.'],
  s: ['.....', '.....', '.####', '#....', '.###.', '....#', '####.'],
  n: ['.....', '.....', '#.##.', '##..#', '#...#', '#...#', '#...#'],
  o: ['.....', '.....', '.###.', '#...#', '#...#', '#...#', '.###.'],
  w: ['.....', '.....', '#...#', '#...#', '#.#.#', '#.#.#', '.#.#.'],
  a: ['.....', '.....', '.###.', '....#', '.####', '#...#', '.####'],
  f: ['..##.', '.#..#', '.#...', '###..', '.#...', '.#...', '.#...'],
  e: ['.....', '.....', '.###.', '#...#', '#####', '#....', '.###.'],
  u: ['.....', '.....', '#...#', '#...#', '#...#', '#..##', '.##.#'],
  r: ['.....', '.....', '#.##.', '##..#', '#....', '#....', '#....'],
  y: ['.....', '.....', '#...#', '#...#', '#...#', '.####', '....#', '.###.'],
  m: ['.....', '.....', '##.#.', '#.#.#', '#.#.#', '#.#.#', '#.#.#'],
  p: ['.....', '.....', '####.', '#...#', '#...#', '####.', '#....', '#....'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  h: ['#....', '#....', '#.##.', '##..#', '#...#', '#...#', '#...#'],
  l: ['.##..', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
};
const COLS = 84, ROWS = 29, SAFE_R = 2.5;
// A: the classic. B (every second time): "This is safe." three times, and then two of them were not.
// read = when each word is spoken: quick ones, then a silence you could die in, then the last word when they have stopped counting
const SCRIPTS = [
  { lines: ['It is now safe', 'to turn off', 'your employee.'], read: [1.3, 1.64, 1.98, 2.5, 3.1, 3.44, 4.0, 4.5, 5.15], stopAt: 6.15 },
  { lines: ['This is safe.', 'This is safe.', 'This is safe.'], read: [1.3, 1.64, 2.1, 2.75, 3.09, 3.5, 4.1, 4.44, 4.85], stopAt: 6.8, reveal: 5.25 },
];
// words in reading order, each with its rectangle in pixels
for (const S of SCRIPTS) {
  S.words = [];
  S.lines.forEach((line, li) => {
    const off = Math.round((COLS - line.length * 6) / 2); let c = 0;
    for (const w of line.split(' ')) {
      const word = w.replace('.', ''), stop = w.endsWith('.');
      S.words.push({ word, safe: word === 'safe', x0: off + c * 6, x1: off + (c + word.length) * 6 - 1, y0: li * 10, y1: li * 10 + 8, chars: [...word].map((ch, k) => ({ ch, x: off + (c + k) * 6 })) });
      if (stop) S.stop = { x: off + (c + word.length) * 6 + 1.5, y: li * 10 + 5.5 };
      c += w.length + 1;
    }
  });
  S.safes = S.words.filter(w => w.safe);
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// text space -> world, readable from behind the boss
function layout(G, yaw) {
  const q = Math.round(yaw / (Math.PI / 2)) * Math.PI / 2, fx = Math.round(Math.sin(q)), fz = Math.round(Math.cos(q));
  const hx = G.arena?.hx ?? 18, hz = G.arena?.hz ?? 13, halfR = fz ? hx : hz, halfF = fz ? hz : hx;
  const px = (halfR * 2 - 2) / COLS, pz = Math.min((halfF * 2 - 2.5) / ROWS, px * 2.7), rx = -fz, rz = fx;
  const at = (x, y) => { const u = (x - COLS / 2 + .5) * px, v = -(y - ROWS / 2 + .5) * pz; return { x: rx * u + fx * v, z: rz * u + fz * v }; };
  return { fx, fz, rx, rz, px, pz, at, halfR, halfF, hx, hz, yawR: Math.atan2(rx, rz), yawF: Math.atan2(fx, fz) };
}

// ───────── everything you see. Built once, reused for every shutdown.
let V = null;
function view() {
  if (V) return V;
  const voxOf = (w, wi) => { const l = []; w.chars.forEach((c, ci) => (F[c.ch] || []).forEach((row, y) => [...row].forEach((p, x) => { if (p === '#') l.push({ wi, ci, x: c.x + x, y: w.y0 + y, r: rnd(wi * 97 + c.x * 3.1 + x + y * 7.7) }); }))); return l; };
  const un = [...'un'].flatMap((ch, k) => F[ch].flatMap((row, y) => [...row].flatMap((p, x) => p === '#' ? [{ x: (k - 2) * 6 + x, y, r: rnd(k * 31 + x + y * 5) }] : [])));
  // the soft light the letters throw on the floor: a blurred picture of the sentence, in text space
  const blur = vox => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256); g.filter = 'blur(7px)'; g.fillStyle = '#fff';
    for (const v of vox) g.fillRect((v.x + 1) / (COLS + 2) * 512, (v.y + 1) / (ROWS + 2) * 256, 512 / COLS + 1, 256 / ROWS + 1);
    return new THREE.CanvasTexture(c);
  };
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  const mk = n => { const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false }), n); m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = m.receiveShadow = false; return m; };
  const scripts = SCRIPTS.map(S => {
    const vox = S.words.flatMap((w, i) => w.safe ? [] : voxOf(w, i)), safeVox = S.words.flatMap((w, i) => w.safe ? [voxOf(w, i)] : []);
    return { vox, safeVox, letters: mk(vox.length), safe: safeVox.map(l => mk(l.length)), glow: blur(vox) };
  });
  const unMesh = mk(un.length * 2);

  const floorMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { uOff: { value: 0 }, uText: { value: 0 }, uGlow: { value: null }, uSafe: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, SAFE_R, 0)) }, uBad: { value: new THREE.Vector3() }, uStop: { value: new THREE.Vector2() }, uBoom: { value: 0 }, uT: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) }, uTxt: { value: new THREE.Vector2(1, 1) }, uLock: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform float uOff,uText,uBoom,uT,uLock; uniform sampler2D uGlow; uniform vec4 uSafe[3]; uniform vec3 uBad; uniform vec2 uStop,uSize,uTxt;
      void main(){
        float strip=floor((1.-vUv.y)*7.)/7.; float a=smoothstep(strip,strip+.02,uOff);               // far strips die first
        float edge=smoothstep(.0,.02,uOff-strip)*(1.-smoothstep(.02,.09,uOff-strip))*step(uOff,.999);  // the flash of the breaker
        vec2 t=(vUv-.5)*uSize/uTxt+.5; float gl=(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.)?texture2D(uGlow,t).r:0.;
        vec3 col=vec3(.002,.002,.004); col+=vec3(1.,.36,.04)*gl*uText*.55; col*=.86+.14*step(.5,fract(vUv.y*uSize.y*3.2));
        col+=vec3(.12,.3,.75)*edge*.5;
        float in_=0., on=0.; vec3 grid=vec3(.0,.36,.36)*(1.+.25*step(.5,fract(vW.x*1.5))*step(.5,fract(vW.z*1.5)));
        for(int i=0;i<3;i++){ vec4 S=uSafe[i]; if(S.w<=0.) continue; float bad=i==0?uBad.x:i==1?uBad.y:uBad.z, d=distance(vW.xz,S.xy), k=(1.-smoothstep(S.z-.06,S.z+.02,d))*S.w;
          col=mix(col,mix(grid,vec3(.5,.0,.03),bad),k); in_=max(in_,k*(1.-bad)); on=max(on,k);
          float ring=smoothstep(.13,.03,abs(d-S.z)), ant=mix(step(.5,fract(atan(vW.z-S.y,vW.x-S.x)*3.82-uT*1.6)),1.,max(uLock,bad)); vec3 rc=mix(vec3(.45,1.,.95),vec3(2.2,.12,.2),bad); col+=rc*ring*ant*S.w*2.2; on=max(on,ring*S.w); }
        float w=distance(vW.xz,uStop); float front=uBoom*46.; float hit=smoothstep(front+1.5,front-1.5,w)*step(.001,uBoom)*(1.-in_);
        col+=hit*mix(vec3(3.2,1.3,.25),vec3(3.6,3.,2.2),smoothstep(6.,0.,abs(front-w)));
        gl_FragColor=vec4(col,max(a,max(on,hit))); }`,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), floorMat); floor.rotation.order = 'YXZ'; floor.position.y = .03; floor.renderOrder = 3;
  const dark = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, opacity: 0, fog: false })); dark.renderOrder = 2;
  // the light that stands on "safe"
  const cyl = new THREE.CylinderGeometry(SAFE_R, SAFE_R, 1, 48, 1, true).translate(0, .5, 0), curtains = [0, 1, 2].map(() => new THREE.Mesh(cyl, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 }, uC: { value: new THREE.Color(.2, .9, .85) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uA; uniform vec3 uC; void main(){ gl_FragColor=vec4(uC*pow(clamp(1.-vUv.y,0.,1.),2.4)*uA,1.); }` })));
  for (const c of curtains) c.renderOrder = 6;
  const stop = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.15, .12), toneMapped: false, fog: false }));
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: 0xff7a10, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); beam.renderOrder = 6;

  // the tube: a picture that collapses to a line, to a dot, to nothing, and then boots
  const msg = l => { const k = document.createElement('canvas'); k.width = 1024; k.height = 256; const x = k.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#ff9a2e'; x.font = "700 40px 'VT323','Courier New',monospace"; x.textAlign = 'center'; l.forEach((s, i) => x.fillText(s, 512, 110 + i * 56, 1000)); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const crtMat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, fog: false, uniforms: { uK: { value: 0 }, uMsg: { value: null }, uShow: { value: 0 }, uGone: { value: 0 } },
    vertexShader: `varying vec2 v; void main(){ v=position.xy*2.; gl_Position=vec4(position.xy*2.,0.,1.); }`,
    fragmentShader: `varying vec2 v; uniform float uK,uShow,uGone; uniform sampler2D uMsg;
      void main(){ float h=mix(1.05,.004,smoothstep(0.,.42,uK)); float w=mix(1.05,.0,smoothstep(.42,.78,uK));
        float out_=max(step(h,abs(v.y)),step(w,abs(v.x))); float heat=smoothstep(.12,.42,uK)*(1.-smoothstep(.7,.95,uK));
        float line=exp(-pow(abs(v.y)/(h*1.4+.006),2.))*smoothstep(w+.04,w-.04,abs(v.x));
        vec3 c=vec3(1.,.93,.82)*line*heat*3.; float a=max(out_,clamp(heat*line*1.4,0.,1.)); a=mix(a,1.,smoothstep(.75,.8,uK))*(1.-clamp(uGone,0.,1.)); c*=1.-clamp(uGone,0.,1.);
        vec2 t=vec2(v.x*.95+.5,v.y*2.1+.5); t=(t-.5)*.92+.5; if(uShow>0.&&t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){ vec3 m=texture2D(uMsg,t).rgb*uShow; c+=m*1.6; a=max(a,m.r); }
        gl_FragColor=vec4(c,a); }` });
  const crt = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), crtMat); crt.frustumCulled = false; crt.renderOrder = 9999; crt.visible = false;
  // runs on real time: the game itself stands still while the power is off
  crt.onBeforeRender = () => {
    const t = (V.G.rt || 0) - V.crtT, u = crtMat.uniforms; u.uK.value = clamp(t / .3, 0, 1);
    u.uGone.value = t < .56 ? 0 : t < .8 ? (Math.sin(t * 95) > .1 ? .75 : .2) + (t - .56) * 1 : 1; u.uShow.value = t < .3 ? 0 : t < 1.5 ? 1 : Math.max(0, 1 - (t - 1.5) / .5);
  };
  return V = { scripts, un, unMesh, floor, floorMat, dark, curtains, stop, beam, crt, crtMat, lived: msg(['Your employee was not properly shut down.', 'Checking employee for errors...']), died: msg(['It is now safe to turn off your employee.', '']), group: null };
}

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
// one frame of the picture. s = the state the fight logic keeps
function draw(G, v, L, s, t) {
  const yaw = L.yawR - Math.PI / 2, scr = v.scripts[s.kind], WORDS = s.S.words;
  const put = (mesh, list, ox, oz, own) => {
    const col = mesh.instanceColor.array;
    for (let i = 0; i < list.length; i++) {
      const o = list[i], w = WORDS[o.wi], p = L.at(o.x, o.y); let y = .04, h = 0, b = 0, sx = L.px * .9, sz = L.pz * .93, spin = 0;
      const born = s.type + (o.x / COLS * .26 + Math.floor(o.y / 10) * .26), bt = WORDS[o.wi].safe ? 0 : s.blast[o.wi];
      if (t > born) {
        const k = clamp((t - born) / .09, 0, 1); h = .07; b = .95 + (1 - k) * 3 + .1 * Math.sin(t * 31 + o.x * .7); sx *= k; sz *= k;
        if (own) { b = 1.15 + .2 * Math.sin(t * 5); h = .1; }
        else if (bt) {
          const u = bt - t;
          if (u > 0 && u < .8) { const q = 1 - u / .8; b += q * q * 3.2; h += q * .4 * (.5 + .5 * Math.sin(t * 60 + o.r * 40)); }        // it is about to be read
          if (u <= 0) {
            const a = -u, up = Math.min(1, a / .1), H = 2.2 + o.r * 3.6;
            if (a < .24) { h = H * (1 - (1 - up) ** 3); b = 5.5 - a * 8; }                                                          // a wall of light the shape of the word
            else { const f = a - .24, g2 = Math.max(0, 1 - f / (.7 + o.r * .6)); y = f * (7 + o.r * 9) + f * f * 2; h = Math.max(L.px, H * g2 * g2 * .5) * (g2 > 0 ? 1 : 0); sx *= g2; sz = Math.max(sx, sz * g2 * g2) * (g2 > 0 ? 1 : 0); b = 3.2 * g2; spin = f * (o.r - .5) * 9; p.x += (o.r - .5) * f * 5; p.z += (rnd(i) - .5) * f * 5; }
          }
        }
      }
      if (s.boom > 0 && !own) { h = 0; }
      E.set(spin * .6, yaw + spin, 0); Q.setFromEuler(E); P.set(p.x + ox, y, p.z + oz); S.set(Math.max(1e-4, h ? sx : 1e-4), Math.max(1e-4, h), Math.max(1e-4, h ? sz : 1e-4)); M.compose(P, Q, S); mesh.setMatrixAt(i, M);
      col[i * 3] = b * (own ? 1.25 : 1); col[i * 3 + 1] = b * (own ? .62 : .33); col[i * 3 + 2] = b * (own ? .12 : .03);
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  };
  put(scr.letters, scr.vox, 0, 0, false); s.safes.forEach((q, i) => put(scr.safe[i], scr.safeVox[i], q.x - q.home.x, q.z - q.home.z, true));
  // "un"
  if (s.kind === 1) { const col = v.unMesh.instanceColor.array, u0 = s.S.reveal; let n = 0; for (const q of s.safes) { if (q.bad == null && t >= u0) continue; if (t < u0 || n >= 2) continue; const w = q.word; for (let i = 0; i < v.un.length; i++) { const o = v.un[i], p = L.at(w.x0 + o.x, w.y0 + o.y), k = clamp((t - u0 - (o.x + 12) * .006) / .08, 0, 1), id = n * v.un.length + i; E.set(0, yaw, 0); Q.setFromEuler(E); P.set(p.x + q.x - q.home.x, .05, p.z + q.z - q.home.z); S.set(L.px * .9 * k + 1e-4, (.14 + (1 - k) * 2) * (k > 0 ? 1 : 1e-4), L.pz * .93 * k + 1e-4); M.compose(P, Q, S); v.unMesh.setMatrixAt(id, M); const b = 2.4 + .6 * Math.sin(t * 30); col[id * 3] = b; col[id * 3 + 1] = b * .06; col[id * 3 + 2] = b * .1; } n++; } v.unMesh.visible = n > 0; v.unMesh.count = n * v.un.length; v.unMesh.instanceMatrix.needsUpdate = v.unMesh.instanceColor.needsUpdate = true; } else v.unMesh.visible = false;
  const u = v.floorMat.uniforms; u.uOff.value = clamp((t - s.off) / .75, 0, 1) * 1.02; u.uText.value = smooth((t - s.type) / 1.1) * (1 - .8 * smooth((t - s.blast[WORDS.length - 1] - .1) / .4)); u.uT.value = t;
  const born = smooth((t - s.type - .3) / .25), bad = [0, 0, 0]; for (let i = 0; i < 3; i++) { const q = s.safes[i]; if (!q) { u.uSafe.value[i].w = 0; continue; } if (q.bad != null) bad[i] = 1; u.uSafe.value[i].set(q.x, q.z, SAFE_R * (q.bad != null ? Math.max(.01, 1 - Math.max(0, t - q.bad - .25) / .5) : 1), born); } u.uBad.value.fromArray(bad); u.uLock.value = s.locked ? 1 : 0; u.uBoom.value = s.boom;
  v.dark.material.opacity = smooth((t - s.off - .1) / .6);
  v.curtains.forEach((c, i) => { const q = s.safes[i]; c.visible = !!q; if (!q) return; const dead = q.bad != null ? clamp((t - q.bad) / .6, 0, 1) : 0; c.position.set(q.x, .03, q.z); c.scale.y = (s.boom > 0 ? 11 : s.locked ? 5 : 2.6) * (1 - dead) + .01; c.material.uniforms.uA.value = born * (s.boom > 0 ? 2.4 : s.locked ? 1.5 : .6 + .12 * Math.sin(t * 6)) * (1 - dead); });
  const st = L.at(s.S.stop.x, s.S.stop.y), sz = 2.4, show = smooth((t - s.stopIn) / .5);
  v.stop.visible = show > 0 && s.boom < .25; v.stop.scale.setScalar(sz * show); v.stop.rotation.y = yaw; v.stop.position.set(st.x, s.stopY + sz / 2, st.z);
  v.beam.position.set(st.x, .04, st.z); v.beam.rotation.y = yaw; v.beam.scale.set(sz, Math.max(.01, s.stopY), sz); v.beam.material.opacity = show * .22 * (s.boom > 0 ? 0 : 1);
}

// the room's own lights go down and turn orange. Nothing is added, everything is put back.
function power(G) {
  const scene = G.scene; if (!scene) return { set() {}, back() {} };
  const L = []; scene.traverse(o => { if (o.isLight) L.push({ o, i: o.intensity, c: o.color.clone(), g: o.groundColor ? o.groundColor.clone() : null }); });
  const env = scene.environmentIntensity, bg = scene.backgroundIntensity, warm = new THREE.Color(1, .47, .1), black = new THREE.Color(.02, .02, .04);
  let done = false;
  return {
    set(k, hot = 1) { if (done) return; for (const l of L) { l.o.intensity = l.i * (1 - k * (1 - .62 * hot)); l.o.color.copy(l.c).lerp(l.g ? black : warm, k); if (l.g) l.o.groundColor.copy(l.g).lerp(warm, k); } if (env != null) scene.environmentIntensity = env * (1 - .72 * k); if (bg != null) scene.backgroundIntensity = bg * (1 - k); },
    back() { if (done) return; done = true; for (const l of L) { l.o.intensity = l.i; l.o.color.copy(l.c); if (l.g) l.o.groundColor.copy(l.g); } if (env != null) scene.environmentIntensity = env; if (bg != null) scene.backgroundIntensity = bg; },
  };
}

const MAXR = SAFE_R + .15, UNSAFE = true;          // UNSAFE: the second script is in the game
const parts = v => [...v.scripts.flatMap(q => [q.letters, ...q.safe]), v.unMesh, v.floor, v.dark, ...v.curtains, v.stop, v.beam];

// the show: runs by itself while the boss is already moving again
function* show(G, b, A, L, lights, kind) {
  const SC = SCRIPTS[kind], W = SC.words, N = W.length, v = G.headless ? null : view(), t0 = G.t, now = () => G.t - t0, st = L.at(SC.stop.x, SC.stop.y);
  const s = { kind, S: SC, off: -.2, type: .25, blast: SC.read, locked: false, stopIn: SC.read[5], stopY: 13, boom: 0 };
  const lx = L.hx - SAFE_R, lz = L.hz - SAFE_R;
  s.safes = SC.safes.map(w => { const h = L.at((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2); return { word: w, home: h, x: clamp(h.x, -lx, lx), z: clamp(h.z, -lz, lz), r: SAFE_R, vx: 0, vz: 0, bad: null, shoved: -9, hist: [] }; });
  let g = null, impact = SC.stopAt, last = 0, struck = 0, spoken = 0, held = 0, F2 = null, stood = -9, told = false;
  const good = () => s.safes.filter(q => q.bad == null), inSafe = e => good().some(q => Math.hypot(e.pos.x - q.x, e.pos.z - q.z) < MAXR);
  if (v) {
    v.G = G; g = new THREE.Group(); g.add(...parts(v), v.crt); v.crt.visible = false; for (const o of parts(v)) o.visible = true;
    v.scripts.forEach((q, i) => { if (i !== kind) { q.letters.visible = false; for (const m of q.safe) m.visible = false; } }); v.unMesh.visible = false;
    v.floor.rotation.set(-Math.PI / 2, L.yawR - Math.PI / 2, 0); v.floor.scale.set(L.halfR * 2 + 1, L.halfF * 2 + 1, 1);
    const u = v.floorMat.uniforms; u.uGlow.value = v.scripts[kind].glow; u.uSize.value.set(L.halfR * 2 + 1, L.halfF * 2 + 1); u.uTxt.value.set((COLS + 2) * L.px, (ROWS + 2) * L.pz); u.uStop.value.set(st.x, st.z);
    v.dark.scale.set(L.hx * 2 + 1.2, 18, L.hz * 2 + 1.2); v.dark.position.y = 8.9; G.scene.add(g);
  }
  // the whole floor, except where it says safe. Twice, .34 s apart: one roll does not carry anybody through a power cut (only one of the two can hurt)
  const announce = () => {
    if (F2) for (const f of F2) f.cancel();
    const safe = good().map(q => ({ x: q.x, z: q.z, r: SAFE_R, q }));
    F2 = [0, .34].map(k => A.strike({ shape: 'field', safe, delay: impact - now() + k, dmg: 46, kb: 6, mark: false, fx: false, unblockable: true, group: 'stop', gap: 2, why: kind ? 'IT SAID UNSAFE' : 'NOT ON "SAFE"' }));
    for (const f of F2) { f.safe = safe; f.x = st.x; f.z = st.z; }
  };
  const tick = () => {
    const t = now(), dt = Math.max(0, t - last), e = G.emp; last = t;
    if (!s.locked) {
      // "safe" is furniture: he runs into it and it slides away, bounces off the walls, and takes nobody with it
      for (const S of s.safes) {
        const dx = S.x - b.pos.x, dz = S.z - b.pos.z, d = Math.hypot(dx, dz) || .01;
        if (d < SAFE_R + (b.radius || 1) * .8 && t > s.type + .5) {
          const nx = dx / d, nz = dz / d, sp = Math.max(5, Math.max(0, (b.vel?.x || 0) * nx + (b.vel?.z || 0) * nz) * 1.75), cur = S.vx * nx + S.vz * nz;
          if (cur < sp) { S.vx += nx * (sp - cur); S.vz += nz * (sp - cur); if (t - S.shoved > .5) A.sfx('shutdown-reveal', { vol: .5 }); S.shoved = t; }
        }
        S.x += S.vx * dt; S.z += S.vz * dt; const f = Math.exp(-1.25 * dt); S.vx *= f; S.vz *= f;
        if (Math.abs(S.x) > lx) { S.x = Math.sign(S.x) * lx; S.vx *= -.9; } if (Math.abs(S.z) > lz) { S.z = Math.sign(S.z) * lz; S.vz *= -.9; }
      }
    }
    // people see where it WAS: a third of a second of reaction time, like for everything else. What counts at the end is where it is
    for (const S of s.safes) { S.hist.push(t, S.x, S.z); while (S.hist.length > 6 && S.hist[3] < t - .34) S.hist.splice(0, 3); }
    if (F2) for (const q of F2[0].safe) { const now_ = impact - t < .04; q.x = now_ ? q.q.x : q.q.hist[1]; q.z = now_ ? q.q.z : q.q.hist[2]; }
    if (e && inSafe(e)) stood = t;
    // "un". The one he touched last stays safe, otherwise the one that is farthest from them
    if (SC.reveal && !told && t > SC.reveal && e) {
      told = true; const far = q => Math.hypot(q.x - e.pos.x, q.z - e.pos.z), keep = s.safes.filter(q => t - q.shoved < 2.5).sort((x, y) => y.shoved - x.shoved)[0] || [...s.safes].sort((x, y) => far(y) - far(x))[0];
      for (const q of s.safes) if (q !== keep) q.bad = t; A.sfx('error', { vol: .9 }); A.shake(.35, .2); announce();
    }
    while (struck < N && t > SC.read[struck] - .8) {
      const i = struck++, w = W[i]; if (w.safe) continue;
      const mid = (w.y0 + w.y1) / 2, a = L.at(w.x0 - 1, mid), at = L.at((w.x0 + w.x1) / 2, mid), big = w.word.length > 3;
      A.strike({ shape: 'line', at: a, yaw: L.yawR, len: (w.x1 - w.x0 + 3) * L.px, w: 9.6 * L.pz, delay: Math.max(.45, SC.read[i] - t), dmg: 12, kb: 2, mark: false, fx: false, sfx: 'shutdown-word', group: 'word', gap: 1.1, why: 'TOOK IT LITERALLY',
        onImpact: th => { const e = G.emp; if (e && inSafe(e)) th.hit = true; A.shake(big ? .5 : .32, .22); A.fx('shockwave', { x: at.x, y: .05, z: at.z }, { color: 0xff8a20, r: big ? 6 : 3.5 }); } });
    }
    while (spoken < N && t > SC.read[spoken] - .05) { const w = W[spoken++].word; A.say(w, { voice: 'shutdown-' + w.toLowerCase(), quiet: true }); }
    if (v) { lights.set(1, .55 + .45 * smooth((t - s.type) / 1)); draw(G, v, L, s, t); }
    return t;
  };
  try {
    // the switch itself: whoever was still hitting him while he bent into the symbol gets the discharge
    A.strike({ shape: 'circle', r: 4.6, delay: .35, dmg: 12, kb: 7, color: 0xff8a20, fx: 'shockwave', group: 'word', gap: 1.1, breaks: true, why: 'GREEDY', onImpact: () => A.shake(.6, .3) });
    A.shake(.3, .3); A.sfx('shutdown-breaker'); while (tick() < .3) yield;
    announce();
    const drop = .5; let l2 = now(), free = false, whine = false;
    while (true) {
      const t = tick(), dt = t - l2; l2 = t; if (!whine && t > impact - 4.4) { whine = true; A.sfx('shutdown-down'); }     // the whine that ends in the blow
      s.stopY = 13 - .5 * Math.sin(t * 2.2); if (!A.holding) free = true;
      // press again and keep it down: the sentence waits for its full stop
      if (t > impact - drop - .35 && free && A.holding && held < 1.7) { held += dt; impact += dt; for (const f of F2) { f.hitAt += dt; f.endAt += dt; } }
      if (t >= impact - drop) break; yield;
    }
    const y0 = s.stopY, tf = now();
    while (now() < impact) { if (impact - now() < .2) s.locked = true; const k = clamp((now() - tf) / drop, 0, 1); s.stopY = y0 * (1 - k * k * k); tick(); yield; }
    s.locked = true; s.stopY = 0; A.sfx('shutdown-final'); A.shake(1, .7); G.hitstop && G.hitstop(.09); A.fx('explosion', { x: st.x, y: .5, z: st.z }, { r: 6, color: 0xff8a20 });
    const tb = now(); while (now() - tb < .37) { s.boom = clamp((now() - tb) / .3, .02, 1); tick(); yield; }
    // the tube switches off, and time with it
    const e = G.emp;
    if (e && !inSafe(e) && F2.some(f => f.hit) && impact - stood < 1.8 && s.safes.some(q => impact - q.shoved < 3)) G.bus.emit('goalposts', { emp: e });        // he moved "safe" out from under them
    else if (e && e.hp > 0 && inSafe(e)) G.bus.emit('safe', { emp: e });
    if (v) { v.crtMat.uniforms.uMsg.value = e && e.hp > 0 ? v.lived : v.died; v.crtT = G.rt || 0; v.crt.visible = true; for (const o of parts(v)) o.visible = false; lights.set(1, .1); G.slow && G.slow(.03, .56); }
    A.sfx('shutdown-crt'); yield .05; A.sfx('shutdown-boot');
    const tr = now(); while (now() - tr < .7) { const k = (now() - tr) / .7; if (v) lights.set((1 - k) * (Math.sin(now() * 60) > -.3 ? 1 : .5), .3); yield; }
    lights.back(); yield 1.6;
  } finally {
    if (F2) for (const f of F2) if (!f.fired) f.cancel(); lights.back(); if (v) { v.crt.visible = false; if (g) G.scene.remove(g); }
  }
}

export default {
  id: 'shutdown', name: 'SHUT DOWN', phase: 2, btn: 'ult', dir: 'n', cd: 20, move: 0, view: 'wide',
  desc: 'The world loses power. Every word on the floor blows up as it is read. Only the word SAFE is safe.',
  tip: 'Shove the word "safe" out from under them. Hold the button again: the full stop hangs.',
  prewarm() { const v = view(), g = new THREE.Group(); g.add(...parts(v), v.crt); v.G = v.G || { rt: 0 }; v.crtT = 0; v.crtMat.uniforms.uMsg.value = v.lived; v.crt.visible = true; return g; },
  *run(G, b, A) {
    const L = layout(G, b.yaw), lights = G.headless ? { set() {}, back() {} } : power(G); let handed = false, on = true;
    try {
      // he bends himself into the power symbol
      const R = 2.1, up = R + .45, rx = Math.cos(b.yaw), rz = -Math.sin(b.yaw), gap = .55, P0 = { x: b.pos.x, z: b.pos.z };
      A.pose('crown', .4); b.rig?.setPath?.((u, out) => {
        let x, y; if (u < .7) { const a = gap + (u / .7) * (Math.PI * 2 - gap * 2); x = Math.sin(a) * R; y = Math.cos(a) * R; }
        else if (u < .82) { const k = (u - .7) / .12; x = -Math.sin(gap) * R * (1 - k); y = Math.cos(gap) * R * (1 - k); } else { const k = (u - .82) / .18; x = 0; y = k * R * 1.35; }
        return out.set(P0.x + rx * x, up + y, P0.z + rz * x);
      }, .45);
      A.sfx('shutdown-drone'); A.sfx('clip-rise'); A.track(0); const t0 = G.t;
      A.fork(function* () { while (on) { const t = G.t - t0; lights.set(smooth(t / .8) * (.62 + .22 * Math.sin(t * 43) * Math.sin(t * 17)), .3); b.rig?.setGlow?.(Math.min(1, t / .8), 0xff7a10); yield; } }());
      yield* A.windup(.95, { max: 1.4 });
      on = false; handed = true; A.shake(.7, .4); G.flash && G.flash('#ff8a20', .35, .1);
      G.cam?.frame?.({ dist: 3.5, height: 4.5, fov: 7, pitch: 0 }, 6.4, { in: .7, out: .6 });          // the whole sentence has to be readable
      const n = b.shutdowns = (b.shutdowns || 0) + 1; A.fork(show(G, b, A, L, lights, UNSAFE && (n % 2 === 0 || G.q?.unsafe) ? 1 : 0)); yield .55;
      b.rig?.setPath?.(null, .4); b.rig?.setGlow?.(0, 0xff7a10); A.pose('slump', .35); A.recover(); yield 1.1; A.pose('idle', .3);
    } finally { on = false; b.rig?.setPath?.(null, .3); if (!handed) { lights.back(); b.rig?.setGlow?.(0, 0xff7a10); } }
  },
};
