// HOURGLASS - "PLEASE WAIT" (s30). Range + forward.
// He throws the wait cursor. Where it lands time runs at 40 %: legs, rolls, thrown things. Everything Will throws into the dome HANGS there.
//   tap            : forget it. The sand takes 2.3 s, then the cursor flips and bursts.
//   hold           : "hold, please": the last grain does not fall until you let go. You stay seated with your hand up (= you are open).
//   press again    : he snaps his fingers. Time's up NOW.
// The burst: the longer you waited in there, the more it costs (unpaid overtime), then a ring of sand for whoever rolled out, and
// everything that was hanging in the air goes off at once, at you.
import * as THREE from 'three';

export const HG = { R: 4.9, SAND: 2.3, HOLD: 1.7, FLIP: 0.6, SLOW: 0.42, FLY: 0.62, H: 3.4, CD: 8 };
const ID = 'hourglass', TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const back = k => { k = clamp(k, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

// ─────────────────────────────────────────────────────────────── what it looks like (built once, reused for every throw)
const ROW = [7, 7, 7, 7, 7, 6, 6, 5, 4, 3, 2, 1.25], PX = 0.4 / 12;                    // the old 32×32 cursor, turned on a lathe
const BAYER = `float bayer(vec2 p){vec2 q=mod(floor(p),4.);float i=q.x+q.y*4.;
  float m=0.;if(i<.5)m=0.;else if(i<1.5)m=8.;else if(i<2.5)m=2.;else if(i<3.5)m=10.;else if(i<4.5)m=12.;else if(i<5.5)m=4.;else if(i<6.5)m=14.;else if(i<7.5)m=6.;
  else if(i<8.5)m=3.;else if(i<9.5)m=11.;else if(i<10.5)m=1.;else if(i<11.5)m=9.;else if(i<12.5)m=15.;else if(i<13.5)m=7.;else if(i<14.5)m=13.;else m=5.;
  return (m+.5)/16.;}`;

function lathe(points, seg) { return new THREE.LatheGeometry(points.map(p => new THREE.Vector2(p[0], p[1])), seg); }

function buildVisual(G) {
  const V = { group: new THREE.Group(), glass: new THREE.Group(), field: new THREE.Group() };
  V.group.name = 'hourglass'; V.group.add(V.field, V.glass);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();

  // body: pivot in the middle so that it can flip like the cursor does
  const inner = new THREE.Group(); inner.position.y = 0.5; const body = new THREE.Group(); body.position.y = -0.5; inner.add(body); V.glass.add(inner); V.inner = inner;
  const pr = [], N = ROW.length;
  for (let i = 0; i < N; i++) { const y = 0.1 + i * PX; pr.push([ROW[i] * PX, y], [ROW[i] * PX, y + PX]); }
  for (let i = N - 1; i >= 0; i--) { const y = 0.5 + (N - 1 - i) * PX; pr.push([ROW[i] * PX, y], [ROW[i] * PX, y + PX]); }
  V.uGlass = { uHot: { value: 0 }, uT: { value: 0 }, uA: { value: 1 } };
  const glassMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: V.uGlass,
    vertexShader: `varying vec3 vP;varying vec3 vW;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vP;varying vec3 vW;uniform float uHot,uT,uA;
      void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));vec3 v=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(n,v)),2.4);
        float spec=pow(max(0.,dot(reflect(-v,n),normalize(vec3(.4,.8,.35)))),28.);
        float band=smoothstep(.455,.495,abs(fract(vP.y*1.5-uT*.6)-.5))*.35;
        vec3 c=mix(vec3(.62,.95,1.),vec3(1.,.72,.32),uHot);
        gl_FragColor=vec4(c*(.10+f*1.15+spec*1.6+band+uHot*.35)*uA,1.);}` });
  const glass = new THREE.Mesh(lathe(pr, 20), glassMat); glass.renderOrder = 6; body.add(glass);
  const capMat = new THREE.MeshStandardMaterial({ color: 0x0c0d12, roughness: 0.28, metalness: 0.75, flatShading: true });
  const capGeo = lathe([[0.001, 0], [0.315, 0], [0.315, 0.05], [0.275, 0.05], [0.275, 0.1], [0.001, 0.1]], 20);
  const capA = new THREE.Mesh(capGeo, capMat), capB = new THREE.Mesh(capGeo, capMat); capB.position.y = 1; capB.rotation.x = Math.PI; capA.castShadow = capB.castShadow = true; body.add(capA, capB);
  V.caps = [capA, capB];
  V.trimMat = new THREE.MeshBasicMaterial({ color: 0xffffff }); V.trimMat.color.setRGB(1.7, 1.9, 2.0);
  const trim = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.319, 0.319, 0.011, 20, 1, true), V.trimMat, 4);
  [0.006, 0.046, 0.954, 0.994].forEach((y, i) => trim.setMatrixAt(i, m4.makeTranslation(0, y, 0))); trim.frustumCulled = false; body.add(trim);

  // sand: voxels, bottom layer first, so that "how much is left" is simply .count
  const cells = top => { const out = [], rows = top ? 9 : 5; for (let r = 0; r < rows; r++) { const rad = (top ? ROW[N - 1 - r] : ROW[r]) - 0.75, y = top ? 0.5 + (r + 0.5) * PX : 0.1 + (r + 0.5) * PX, L = [];
    for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) if (x * x + z * z <= rad * rad + 0.3) L.push([x, z]);
    L.sort((a, b) => (b[0] ** 2 + b[1] ** 2) - (a[0] ** 2 + a[1] ** 2)); for (const c of L) out.push([c[0] * PX, y, c[1] * PX]); } return out; };
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xffb93d, emissive: 0xff8a12, emissiveIntensity: 0.75, roughness: 0.55 }); V.sandMat = sandMat;
  const vox = new THREE.BoxGeometry(PX * 0.94, PX * 0.94, PX * 0.94);
  const heap = list => { const im = new THREE.InstancedMesh(vox, sandMat, list.length); list.forEach((c, i) => { im.setMatrixAt(i, m4.makeTranslation(c[0], c[1], c[2])); im.setColorAt(i, col.setHSL(0.105 + ((i * 7) % 5) * 0.006, 1, 0.52 + ((i * 13) % 7) * 0.035)); }); im.frustumCulled = false; im.userData.n = list.length; body.add(im); return im; };
  V.top = heap(cells(true)); V.bot = heap(cells(false));
  V.stream = new THREE.InstancedMesh(vox, sandMat, 9); V.stream.frustumCulled = false; body.add(V.stream);

  // the dome: 1-bit dither, like the desktop greying out when you shut it down
  V.u = { uT: { value: 0 }, uK: { value: 0 }, uHot: { value: 0 }, uLeft: { value: 1 }, uStuck: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 44, 20, 0, TAU, 0, Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: V.u,
    vertexShader: `varying vec3 vN,vV,vP;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vN,vV,vP;uniform float uT,uK,uHot,uLeft,uStuck;${BAYER}
      void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.1);float h=1.-vP.y;
        float line=smoothstep(.45,.495,abs(fract(vP.y*4.+uT*.22)-.5));
        float a=f*.85+h*h*.13+line*.12+uHot*.12;
        float b=step(bayer(gl_FragCoord.xy/3.),a*.95);
        vec3 c=mix(vec3(0.,.62,.60),vec3(1.,.46,.06),uHot);c=mix(c,vec3(.55,.9,1.),f*f*.7*(1.-uHot));
        gl_FragColor=vec4(c*(b*.55+f*.75+line*.18)*uK,1.);}` }));
  dome.renderOrder = 5; V.dome = dome; V.field.add(dome);

  // the clock on the floor: what is left, for him and for you
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.03, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: V.u, polygonOffset: true, polygonOffsetFactor: -4,
    vertexShader: `varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vP;uniform float uT,uK,uHot,uLeft,uStuck;${BAYER}
      void main(){float r=length(vP);float a=atan(vP.x,-vP.y)/6.28318+.5;float n=a*60.;float tick=smoothstep(.34,.22,abs(fract(n)-.5));float big=step(mod(floor(n+.001),5.),.5);
        float in1=step(.90-big*.07,r)*step(r,.965);float lit=step(a,uLeft);
        float rim=smoothstep(.016,.006,abs(r-.99));float hand=smoothstep(.012,.004,abs(sin((a-uLeft)*6.28318))*r)*step(0.,cos((a-uLeft)*6.28318))*step(r,.86)*step(.1,r);
        float wedge=lit*step(r,.86);float d=step(bayer(vP*46.),(.10+.34*r*r)*(wedge*.8+.2)+uHot*.25);
        float blink=mix(1.,.55+.45*sin(uT*38.),uStuck);
        vec3 teal=vec3(0.,.78,.74),amb=vec3(1.,.5,.05),c=mix(teal,amb,uHot);
        vec3 o=c*d*.34+c*in1*tick*(lit*1.5+.12)*blink+mix(vec3(.7,1.,1.),vec3(1.,.8,.4),uHot)*(rim*1.5+hand*1.6*blink);
        gl_FragColor=vec4(o*uK*step(r,1.01),1.);}` }));
  disc.position.y = 0.035; disc.renderOrder = 3; V.disc = disc; V.field.add(disc);

  // pixels hanging in the slow air, then flying
  const PN = 260, seed = new Float32Array(PN * 4), pos0 = new Float32Array(PN * 3); let r0 = 7; const rnd = () => (r0 = (r0 * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < PN; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.95, h = rnd() * Math.sqrt(1 - r * r); pos0.set([Math.cos(a) * r, h, Math.sin(a) * r], i * 3); seed.set([rnd(), rnd(), rnd(), rnd()], i * 4); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos0, 3)); pg.setAttribute('aS', new THREE.BufferAttribute(seed, 4)); pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 99);
  V.motes = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: V.u,
    vertexShader: `attribute vec4 aS;varying vec3 vC;uniform float uT,uK,uHot;void main(){vec3 p=position;p.y=fract(p.y+uT*.02*(.3+aS.x))*sqrt(max(0.,1.-dot(p.xz,p.xz)));p.xz+=.012*vec2(sin(uT*.7+aS.y*9.),cos(uT*.6+aS.z*9.));p*=mix(1.,.25,uHot*uHot);
      vC=mix(vec3(.35,1.,.95),vec3(1.,.62,.15),max(uHot,step(.6,aS.w)))*(.5+.5*sin(uT*2.+aS.y*40.))*uK;vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp((2.+floor(aS.z*3.)*2.)*9./-v.z,1.,14.);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec3 vC;void main(){gl_FragColor=vec4(vC*1.4,1.);}` }));
  V.motes.renderOrder = 5; V.field.add(V.motes);

  // the burst: sand as pixels on ballistic curves (vertex shader), glass as flying splinters
  const SN = 1100, sp = new Float32Array(SN * 3), sv = new Float32Array(SN * 4);
  for (let i = 0; i < SN; i++) { const a = rnd() * TAU, up = rnd(), sp1 = 3 + rnd() * 9; sp.set([Math.cos(a) * 0.4 * rnd(), 0.4 + rnd() * 2.8, Math.sin(a) * 0.4 * rnd()], i * 3); sv.set([Math.cos(a) * sp1, 1 + up * 8, Math.sin(a) * sp1, rnd()], i * 4); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aV', new THREE.BufferAttribute(sv, 4)); sg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 99);
  V.uB = { uB: { value: 9 } };
  V.burst = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: V.uB,
    vertexShader: `attribute vec4 aV;uniform float uB;varying vec4 vC;void main(){float t=uB,d=1.-exp(-t*2.6);vec3 p=position+vec3(aV.x*d*.42,aV.y*t-9.5*t*t,aV.z*d*.42);float land=step(p.y,.04);p.y=max(p.y,.04);
      float f=1.-smoothstep(1.1,2.3,t+aV.w*.5);float hot=exp(-t*3.);vC=vec4(mix(vec3(1.,.55,.10),vec3(1.,.86,.5),aV.w)*(.55+hot*2.6),f);
      vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp((3.+floor(aV.w*4.)*1.6)*10./-v.z,1.,16.)*(1.-.35*land);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec4 vC;void main(){if(vC.a<.02)discard;gl_FragColor=vC;}` }));
  V.burst.visible = false; V.burst.renderOrder = 6; V.group.add(V.burst);
  const SH = 72; V.shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.26, 0).scale(1, 0.22, 0.6), new THREE.MeshStandardMaterial({ color: 0xcff6ff, emissive: 0x4fc7d8, emissiveIntensity: 0.55, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.82, flatShading: true }), SH);
  V.shards.frustumCulled = false; V.shards.visible = false; V.group.add(V.shards); V.sh = [];
  for (let i = 0; i < SH; i++) V.sh.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, s: 1 });
  V.shardT = 9;
  V.fly = new THREE.Group(); V.fly.visible = false; V.group.add(V.fly); V.capV = [0, 1].map(i => { const m = new THREE.Mesh(capGeo, capMat); m.scale.setScalar(HG.H); m.castShadow = true; V.fly.add(m); return { m, y: 0, v: 0, x: 0, z: 0, vx: 0, vz: 0, w: 0, r: 0, i }; });
  V.throwCaps = () => { V.fly.visible = true; for (const c of V.capV) { const a = rnd() * TAU; Object.assign(c, { x: 0, z: 0, y: c.i ? 3 : 0.4, v: c.i ? 11 : 6, vx: Math.cos(a) * (3 + c.i * 2), vz: Math.sin(a) * (3 + c.i * 2), w: 6 + rnd() * 8, r: 0 }); } };
  V.moveCaps = dt => { for (const c of V.capV) { c.v -= 20 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.v * dt; c.r += c.w * dt; if (c.y < 0.12) { c.y = 0.12; c.v = c.v < -3 ? c.v * -0.35 : 0; c.vx *= 0.6; c.vz *= 0.6; c.w *= 0.4; if (!c.v) c.r += (Math.round(c.r / Math.PI) * Math.PI - c.r) * Math.min(1, dt * 14); } const f = 1 - smooth((V.shardT - 1.8) / 0.8); c.m.position.set(c.x, c.y, c.z); c.m.rotation.set(c.r, c.i, 0); c.m.scale.setScalar(HG.H * f + 1e-3); } };
  V.throwShards = () => { V.shardT = 0; V.shards.visible = true; for (const o of V.sh) { const a = rnd() * TAU, h = rnd(), v = 4 + rnd() * 10; Object.assign(o, { x: Math.cos(a) * 0.5, z: Math.sin(a) * 0.5, y: 0.5 + h * 2.6, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2 + rnd() * 7, rx: rnd() * 6, ry: rnd() * 6, rz: rnd() * 6, wx: (rnd() - 0.5) * 22, wy: (rnd() - 0.5) * 22, s: 0.5 + rnd() * 1.4 }); } };
  V.moveShards = dt => { if (V.shardT > 2.6) { V.shards.visible = false; return; } V.shardT += dt; const f = 1 - smooth((V.shardT - 1.7) / 0.9);
    for (let i = 0; i < SH; i++) { const o = V.sh[i]; o.vy -= 17 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < 0.06) { o.y = 0.06; if (o.vy < -1.5) { o.vy *= -0.32; o.vx *= 0.55; o.vz *= 0.55; } else { o.vy = 0; const k = Math.exp(-6 * dt); o.vx *= k; o.vz *= k; o.wx *= k; o.wy *= k; } } o.rx += o.wx * dt; o.ry += o.wy * dt;
      m4.compose(p.set(o.x, o.y, o.z), q.setFromEuler(e.set(o.rx, o.ry, o.rz)), s.setScalar(o.s * f + 1e-4)); V.shards.setMatrixAt(i, m4); } V.shards.instanceMatrix.needsUpdate = true; };

  // the little window above it
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 200; const cx = cv.getContext('2d'); V.tex = new THREE.CanvasTexture(cv); V.tex.colorSpace = THREE.SRGBColorSpace; V.tex.magFilter = THREE.NearestFilter; V.tex.generateMipmaps = false; V.tex.minFilter = THREE.LinearFilter;
  V.dlg = new THREE.Sprite(new THREE.SpriteMaterial({ map: V.tex, transparent: true, depthWrite: false, toneMapped: false })); V.dlg.scale.set(3.3, 1.29, 1); V.dlg.renderOrder = 9; V.group.add(V.dlg);
  let key = '';
  V.say = (n, line) => { const k = n + line; if (k === key) return; key = k; const F = '"Tahoma","Verdana","Geneva",sans-serif', bev = (x, y, w, h, up) => { cx.fillStyle = up ? '#fff' : '#808080'; cx.fillRect(x, y, w, 3); cx.fillRect(x, y, 3, h); cx.fillStyle = up ? '#404040' : '#fff'; cx.fillRect(x, y + h - 3, w, 3); cx.fillRect(x + w - 3, y, 3, h); };
    cx.fillStyle = '#c0c0c0'; cx.fillRect(0, 0, 512, 200); bev(0, 0, 512, 200, true); const g = cx.createLinearGradient(6, 0, 500, 0); g.addColorStop(0, '#000a80'); g.addColorStop(1, '#1b86d2'); cx.fillStyle = g; cx.fillRect(7, 7, 498, 36);
    cx.fillStyle = '#fff'; cx.font = 'bold 24px ' + F; cx.textBaseline = 'middle'; cx.fillText('Please Wait', 18, 26); cx.fillStyle = '#c0c0c0'; cx.fillRect(470, 11, 30, 28); bev(470, 11, 30, 28, true); cx.fillStyle = '#808080'; cx.font = 'bold 22px ' + F; cx.fillText('×', 478, 25);
    cx.fillStyle = '#000'; cx.font = '25px ' + F; cx.fillText(line, 20, 73); bev(18, 98, 476, 40, false); cx.fillStyle = '#000a80'; for (let i = 0; i < n; i++) cx.fillRect(24 + i * 23.3, 104, 19, 28);
    cx.fillStyle = '#c0c0c0'; cx.fillRect(196, 150, 120, 38); bev(196, 150, 120, 38, true); cx.font = '22px ' + F; cx.fillStyle = '#fff'; cx.fillText('Cancel', 222, 171); cx.fillStyle = '#808080'; cx.fillText('Cancel', 220, 169); V.tex.needsUpdate = true; };
  V.level = left => { V.top.count = Math.round(V.top.userData.n * left); V.bot.count = Math.round(V.bot.userData.n * (1 - left)); };
  V.pour = (t, on) => { V.stream.visible = on; if (!on) return; for (let i = 0; i < 9; i++) { const k = (t * 1.7 + i / 9) % 1; m4.compose(p.set(Math.sin(i * 5) * 0.006, 0.5 - k * 0.26, Math.cos(i * 3) * 0.006), q.identity(), s.setScalar(0.62)); V.stream.setMatrixAt(i, m4); } V.stream.instanceMatrix.needsUpdate = true; };
  V.group.visible = false; V.say(0, 'One moment.'); V.level(1); V.pour(0, true);
  G.scene.add(V.group);
  return V;
}

// ─────────────────────────────────────────────────────────────── what it does
const LINES = { throw: ['One moment, please.', 'This will only take a second.', 'Bear with me.', 'Let me just open that for you.'], hold: ['Please hold.', 'Now hold still.', "Take your time. I'm not paying for it."], snap: ['We are on the clock.', "Let's keep this to fifteen minutes."], paid: ["That's overtime. I don't pay overtime.", "Take your time. I'm not paying for it."] };   // all of these are spoken (src/data/bosslines.js)
let turn = 0; const line = k => LINES[k][turn++ % LINES[k].length];
const STILL = 0.03;                                                     // how fast thrown things move in there

export function field(G) {
  if (G.hourglass) return G.hourglass;
  const F = G.hourglass = { stage: 'off', t: 0, vt: 0, x: 0, z: 0, left: 1, stuck: false, inside: 0, V: null, zone: null, now: false, frozen: new Map(), hand: { x: 0, y: 3, z: 0 } };
  F.go = s => { F.stage = s; F.t = 0; F.vt = 0; };
  F.vis = () => { if (G.headless || F.noVis) return null; if (!F.V) try { F.V = buildVisual(G); } catch (e) { F.noVis = true; console.error('[hourglass]', e); } return F.V; };
  F.in = (p, pad = 0) => Math.hypot(p.x - F.x, p.z - F.z) < HG.R + pad;
  // everything thrown hangs in the air ...
  F.freeze = dt => {
    for (const p of G.combat?.projs || []) { if (p.ended || F.frozen.has(p) || !p.pos || p.thawed || !F.in(p.pos, -0.5)) continue; F.frozen.set(p, { vx: p.vel.x, vy: p.vel.y, vz: p.vel.z, g: p.gravity, h: p.homing, spin: p.o.spin }); p.vel.multiplyScalar(STILL); p.gravity = 0; p.homing = 0; p.vx = p.vel.x; p.vz = p.vel.z; }
    for (const p of F.frozen.keys()) { if (p.ended) { F.frozen.delete(p); continue; } p.life += dt; if (p.landing && !p.landing.fired) { p.landing.hitAt += dt; p.landing.endAt += dt; } }
  };
  // ... and goes off at once, at whoever kept him waiting
  F.thaw = aim => { let n = 0; for (const [p, o] of F.frozen) { if (p.ended) continue; n++; p.thawed = true; p.gravity = o.g; p.homing = o.h; p.vel.set(o.vx, o.vy, o.vz); p.hit = false;
      if (aim && !p.enemy && !p.lob && G.emp) { const dx = G.emp.pos.x - p.pos.x, dz = G.emp.pos.z - p.pos.z, l = Math.hypot(dx, dz) || 1, v = clamp(Math.hypot(o.vx, o.vz) * 1.2, 12, 22); p.vel.set(dx / l * v, clamp((1.1 - p.pos.y) / l * v, -v, v), dz / l * v); }
      p.vx = p.vel.x; p.vz = p.vel.z; } F.frozen.clear(); return n; };
  F.draw = (G_, dt) => draw(G, F, dt);
  return F;
}

// one life of the glass: runs on by itself after the attack is over
function* life(G, b, A, F) {
  const at = { x: F.x, z: F.z }; let spare = 1 / 60;
  try {
    F.go('fly'); while (F.t < HG.FLY - 1e-3) F.t += (yield) || spare;
    F.go('sand'); A.shake(0.5, 0.3); G.sfx?.('hourglass-land', { pos: at });
    F.zone = A.zone({ at, r: HG.R, dur: HG.SAND + HG.HOLD + HG.FLIP + 3, slow: HG.SLOW, mark: false });
    let tick = 0;
    while (!F.now) {
      const dt = (yield) || spare; F.t += dt; F.left = Math.max(F.stuck ? 0.035 : 0, F.left - dt / HG.SAND);
      const e = G.emp; if (e && !e.dead && F.in(e.pos)) F.inside += dt;
      F.freeze(dt);
      tick -= dt; if (tick <= 0) { tick = F.stuck && F.left < 0.05 ? 0.16 : 0.2 + F.left * 0.36; G.sfx?.('hourglass-tick', { pos: at, rate: 1.25 - F.left * 0.35, vol: 0.55 + 0.35 * (1 - F.left) }); }
      if (F.left <= 0) break;
    }
    // it turns over, the way the cursor always did, and that is the blow
    const flip = F.flipT = F.now ? 0.36 : HG.FLIP; F.go('flip'); G.sfx?.('hourglass-turn', { pos: at }); G.sfx?.('whoosh-heavy', { pos: at, rate: 0.7, vol: 0.6 });
    const over = Math.min(12, F.inside * 5), th = A.strike({ shape: 'circle', at, r: HG.R, delay: flip, dmg: 24 + over, kb: 8, fx: 'explosion', color: 0xffa030, breaks: true });
    while (F.t < flip - 1e-3) { const dt = (yield) || spare; F.t += dt; F.freeze(dt); const e = G.emp; if (e && !e.dead && F.in(e.pos)) { F.inside += dt; th.dmg = 24 + Math.min(12, F.inside * 5); } }
    F.zone.dead = true; F.go('burst'); G.sfx?.('hourglass-break', { pos: at }); A.shake(0.85, 0.5);
    A.wave({ at, r0: 1, speed: 13, width: 1.1, maxR: 11, dmg: 12, kb: 5, delay: 0.04, color: 0xffb040, why: 'ROLLED AWAY' });   // at 5-8 m it lands .35-.6 s after the burst: exactly when a roll out of the dome stops protecting
    const n = F.thaw(true); if (n > 2) G.bus?.emit('hourglassRelease', { n }); if (F.inside > 1.6) G.say?.('boss', line('paid'));
    b.cds[ID] = G.t + HG.CD * 0.75; G.bus?.emit('hourglassBurst', { x: at.x, z: at.z, inside: F.inside, frozen: n });
    while (F.t < 2.7) F.t += (yield) || spare;
  } finally { F.thaw(false); if (F.zone) F.zone.dead = true; F.zone = null; F.stuck = false; F.now = false; F.go('off'); }
}

// ─────────────────────────────────────────────────────────────── how it moves (every rendered frame, also while a scene runs)
const _h = new THREE.Vector3();
function draw(G, F, dt) {
  const V = F.V; if (!V) return; const S = F.stage, b = G.boss; if (S === 'off') { V.group.visible = false; V.moveShards(9); return; }
  F.vt += dt; F.clock = (F.clock || 0) + dt; const t = F.vt, g = V.glass, H = HG.H; V.group.visible = true; V.u.uT.value = V.uGlass.uT.value = F.clock;
  const standing = S === 'sand' || S === 'flip', here = S !== 'burst'; g.visible = here; V.field.visible = standing || (S === 'burst' && t < 0.32); V.dlg.visible = standing; V.burst.visible = S === 'burst'; if (S !== 'burst') { V.shards.visible = false; V.fly.visible = false; }
  g.rotation.set(0, 0, 0); V.inner.rotation.set(0, 0, 0); let hot = 0;
  if (S === 'hand' || S === 'fly') {
    if (S === 'hand') { const j = b.rig?.j?.handR || b.rig?.joints?.handR; if (j?.getWorldPosition) { j.getWorldPosition(_h); F.hand.x = _h.x; F.hand.y = _h.y + 0.25; F.hand.z = _h.z; } else { F.hand.x = b.pos.x + Math.sin(b.yaw) * 0.3 - Math.cos(b.yaw) * 0.9; F.hand.y = 3.5; F.hand.z = b.pos.z + Math.cos(b.yaw) * 0.3 + Math.sin(b.yaw) * 0.9; } }
    const st = Math.floor(t / 0.24), k = smooth((t / 0.24 - st) * 1.8), quarter = (st + k) * Math.PI / 2; V.level(1); V.pour(F.clock, false);
    if (S === 'hand') { g.position.set(F.hand.x, F.hand.y, F.hand.z); g.scale.setScalar(H * 0.27 * back(t / 0.3)); g.rotation.y = b.yaw; V.inner.rotation.z = quarter; }
    else { const q = clamp(t / HG.FLY, 0, 1); g.position.set(F.hand.x + (F.x - F.hand.x) * q, F.hand.y * (1 - q * q) + Math.sin(q * Math.PI) * 2.6, F.hand.z + (F.z - F.hand.z) * q); g.scale.setScalar(H * (0.27 + 0.73 * smooth(q * 1.25))); g.rotation.y = Math.atan2(F.x - F.hand.x, F.z - F.hand.z); V.inner.rotation.x = (1 - q) * -TAU * 1.5; }
  } else if (standing) {
    let sq = 0, y = 0; const stuck = F.stuck && F.left < 0.06;
    if (S === 'sand') { sq = 0.16 * Math.exp(-t * 8) * Math.cos(t * 34); hot = smooth((0.3 - F.left) / 0.3) * 0.35; V.level(F.left); V.pour(F.clock, !stuck); if (stuck) { g.rotation.z = Math.sin(F.clock * 61) * 0.012; } }
    else { const k = clamp(t / (F.flipT || HG.FLIP), 0, 1), a = k < 0.24 ? -0.22 * smooth(k / 0.24) : -0.22 + (Math.PI + 0.22) * back((k - 0.24) / 0.5); V.inner.rotation.z = a; y = Math.sin(clamp(k * 1.25, 0, 1) * Math.PI) * 1.1; hot = 0.35 + 0.65 * smooth(k); sq = k > 0.8 ? -0.12 * smooth((k - 0.8) / 0.2) : 0; V.level(0); V.pour(0, false); }
    g.position.set(F.x, y, F.z); g.scale.set(H * (1 + sq * 0.6), H * (1 - sq), H * (1 + sq * 0.6));
    const open = S === 'sand' ? back(t / 0.42) : 1 - 0.05 * smooth(t / (F.flipT || HG.FLIP)); V.field.position.set(F.x, 0, F.z); V.dome.scale.setScalar(HG.R * open + 1e-3); V.motes.scale.setScalar(HG.R * open + 1e-3); V.disc.scale.set(HG.R * open + 1e-3, 1, HG.R * open + 1e-3);
    V.u.uK.value = 1; V.u.uLeft.value = S === 'flip' ? 0 : F.left; V.u.uStuck.value = stuck ? 1 : 0;
    const e = G.emp, inside = e && F.in(e.pos), n = S === 'flip' ? 20 : stuck ? 19 : Math.floor((1 - F.left) * 20);
    V.say(n, S === 'flip' ? "Time's up." : stuck ? 'Almost there.' : inside || F.inside > 0.3 ? 'Unpaid overtime: 0:0' + Math.floor(F.inside) : 'This may take a while.');
    const p = back(clamp((t - (S === 'sand' ? 0.18 : -1)) / 0.22, 0, 1)); V.dlg.position.set(F.x, H + 0.95 + Math.sin(F.clock * 2) * 0.05, F.z); V.dlg.scale.set(3.3 * p + 1e-3, 1.29 * p + 1e-3, 1);
  } else {
    if (!F.shown) { F.shown = true; V.throwShards(); V.throwCaps(); V.burst.position.set(F.x, 0, F.z); V.shards.position.set(F.x, 0, F.z); V.fly.position.set(F.x, 0, F.z); }
    V.uB.uB.value = t; V.moveShards(dt); V.moveCaps(dt); hot = 1; const k = t / 0.32; V.u.uK.value = Math.max(0, 1 - k) * 1.6; const r = HG.R * (0.95 + 0.4 * smooth(k)); V.dome.scale.setScalar(r); V.disc.scale.set(r, 1, r); V.motes.scale.setScalar(r * (1 + k));
  }
  if (S !== 'burst') F.shown = false;
  V.u.uHot.value = V.uGlass.uHot.value = hot; V.sandMat.emissiveIntensity = 0.75 + hot * 2.2;
}

function clampToRoom(G, p) { const hx = (G.arena?.hx || 17) - 1.4, hz = (G.arena?.hz || 13) - 1.4; return { x: clamp(p.x, -hx, hx), z: clamp(p.z, -hz, hz) }; }

export default {
  id: ID, name: 'PLEASE WAIT', phase: 1, btn: 'range', dir: 'f', cd: HG.CD, move: 0.25, hold: false,
  desc: 'Throws the wait cursor. Time crawls where it lands, then it bursts.',
  tip: 'Takes space, catches rollers: what you throw into the dome hangs there until it bursts. Hold: the last grain waits for you. Press again: time is up.',
  field, HG,

  *run(G, b, A) {
    const F = field(G); F.vis();
    // pressed again while it stands there: he snaps his fingers
    if (F.stage === 'sand') { A.track(2.4); A.pose('snap', 0.14); A.say(line('snap')); yield 0.16; A.sfx('click'); F.now = true; A.strikes++; A.recover(); yield 0.4; return; }
    if (F.stage === 'flip' || F.stage === 'fly') { A.pose('steeple', 0.2); yield 0.25; return; }

    // WINDUP: the cursor hangs over his open hand and turns over, tick, tick
    F.fork?.stop?.(); F.thaw(false); F.go('hand'); F.left = 1; F.inside = 0; F.stuck = F.now = F.shown = false;
    A.track(2.4); A.pose('summonR', 0.3); A.say(line('throw')); A.sfx('hourglass');
    let thrown = false;
    try {
      yield 0.48; A.pose('cockR', 0.18); yield 0.22;
      const to = clampToRoom(G, A.predict(HG.FLY * 0.7)); A.track(0); F.x = to.x; F.z = to.z;
      A.pose('throwR', 0.13); A.sfx('whoosh-heavy'); A.shake(0.12, 0.15);
      A.strike({ shape: 'circle', at: to, r: 1.9, delay: HG.FLY, dmg: 14, kb: 2, fx: 'slam', breaks: true });
      F.fork = A.fork(() => life(G, b, A, F)); thrown = true;
      yield HG.FLY; while (F.stage === 'fly') yield;                        // the glass itself is one frame behind the hand
      b.cds[ID] = 0;                                                      // from now on the same button means: time's up
      if (!A.holding) { A.recover(); A.pose('steeple', 0.35); yield 0.72; return; }   // he leans back and waits: open
      // HOLD, PLEASE. The last grain is his
      A.pose('press', 0.22); A.say(line('hold')); G.bus?.emit('hold', { id: ID, atk: this }); let h = 0; F.stuck = A.winding = true;                                  // winding: nothing queued may cut the wait short
      while (A.holding && F.stage === 'sand' && h < HG.SAND + HG.HOLD) h += (yield) || 1 / 60;
      F.stuck = A.winding = false; G.bus?.emit('release', { id: ID, held: h, atk: this }); A._held = h;
      if (F.stage === 'sand') { A.pose('snap', 0.1); A.sfx('click'); F.now = true; }
      A.recover(); yield 0.8;
    } finally { F.stuck = A.winding = false; if (!thrown) F.go('off'); }
  },
};
