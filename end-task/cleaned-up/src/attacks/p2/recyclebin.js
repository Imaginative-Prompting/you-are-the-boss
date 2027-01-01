// EMPTY RECYCLE BIN (s43). room/b. A giant wire bin drops on them, the floor turns into three chasing arrows and DRAGS them
// (and the office) in, all by itself: you're free to hit them meanwhile. It burns their stamina and drags anybody back who ran off to heal.
// HOLD = it hangs over them. Same button again = empty it now. 'Permanently delete 214 items?' -> Yes -> three volleys, the last one late.
// How a good one beats it: step out of the drop, get far away from it and don't drink, stand between the spokes, roll volley 3.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, R_PULL = 16, MOUTH = 2.15, H = 4.5, RT = 2.25, RB = 1.5, SPOKES = 8, ASK = .56;
const LINES = {
  drop: ['It looks like you\'re trash.', 'Let me just tidy up my desktop.', 'I found some files you no longer need. You.'],
  suck: ['Moving 1 employee to the bin...', 'Clearing space for shareholders.', 'You were taking up room.'],
  ask: ['Are you sure? I am.', 'This cannot be undone. Neither can you.', 'Permanently, by the way.'],
  ate: ['One item. Zero value.', 'It fits!', 'Deleted. Restored. Deleted.'],
  hurt: ['Emptied.', 'All clean. That was forty years of work.', 'That freed up 3 kilobytes.'],
};
const FILES = ['vacation_request.doc', 'my_raise.xls', 'career.exe', 'work_life_balance.txt', 'final_FINAL_v7.doc', 'feedback.zip', 'team_lunch.ppt', 'goals_2003.doc', 'resignation(2).doc', 'dreams.bak', 'pension.tmp', 'thank_you.eml'];

// ---------------------------------------------------------------- look (built once, never per attack)
let V = null;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

const SPIRAL = /* glsl */`
float arms(float a,float r,float t){
  float l=log(r+.35);
  float s1=pow(max(.5+.5*sin(a*5.+l*7.5+t*5.),0.),7.);
  float s2=pow(max(.5+.5*sin(a*11.+l*10.+t*8.+sin(a*3.)*1.5),0.),12.);
  float s3=pow(max(.5+.5*sin(a*23.+l*13.+t*13.),0.),18.);
  float dash=.45+.55*sin(l*16.+t*15.+sin(a*5.)*3.);
  return s1*.35+s2*.75*dash+s3*.8*max(dash,0.);
}`;

function colored(g, hex) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); _c.set(hex); for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
const box = (w, h, d, x, y, z, hex) => colored(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);

function build() {
  const v = { root: new THREE.Group(), t: 0 };
  v.root.name = 'recyclebin';
  // --- the bin: bent chrome wire, like him
  const parts = [];
  const N = 26;
  for (let i = 0; i < N; i++) { const a = i / N * TAU, g = new THREE.CylinderGeometry(.034, .034, Math.hypot(H, RT - RB), 5, 1, true);
    g.rotateZ(-Math.atan2(RT - RB, H)); g.translate((RT + RB) / 2, H / 2, 0); g.rotateY(a); parts.push(g); }
  for (let i = 0; i <= 8; i++) { const k = i / 8, r = RB + (RT - RB) * k, g = new THREE.TorusGeometry(r, i === 8 ? .13 : i === 0 ? .1 : .034, i === 8 || i === 0 ? 10 : 5, 56); g.rotateX(Math.PI / 2); g.translate(0, k * H, 0); parts.push(g); }
  const wire = mergeGeometries(parts.map(g => g.toNonIndexed()));
  v.bin = new THREE.Group(); v.root.add(v.bin);
  v.wireMat = new THREE.MeshStandardMaterial({ color: 0xe8f0ff, metalness: 1, roughness: .16, emissive: 0x2a5cff, emissiveIntensity: .35, envMapIntensity: 1.6 });
  v.wire = new THREE.Mesh(wire, v.wireMat); v.wire.castShadow = true; v.bin.add(v.wire);
  // --- three chasing arrows on its belly: folded paper strips
  const ag = []; const seg = 22;
  for (let k = 0; k < 3; k++) { const pos = [], col = []; const r = y => RB + (RT - RB) * (y / H) + .1; const y0 = 2.35;
    const put = (a, y, sh) => { pos.push(Math.cos(a) * r(y), y, Math.sin(a) * r(y)); col.push(.25 + .75 * sh, .9 + .1 * sh, .55 + .45 * sh); };
    const wAt = u => u < .66 ? .34 : .78 * (1 - (u - .66) / .3);
    for (let i = 0; i < seg; i++) { const u0 = i / seg * .96, u1 = (i + 1) / seg * .96, a0 = (k + u0) / 3 * TAU, a1 = (k + u1) / 3 * TAU, w0 = Math.max(0, wAt(u0)), w1 = Math.max(0, wAt(u1));
      put(a0, y0 - w0, u0); put(a0, y0 + w0, u0); put(a1, y0 + w1, u1); put(a0, y0 - w0, u0); put(a1, y0 + w1, u1); put(a1, y0 - w1, u1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ag.push(g); }
  v.arrowMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: .95 }); v.arrowMat.color.setRGB(.7, 1.5, 1.15);
  v.arrows = new THREE.Mesh(mergeGeometries(ag), v.arrowMat); v.bin.add(v.arrows);
  // --- light inside it and the funnel above
  const funnel = new THREE.LatheGeometry([[.25, .1], [1.2, .5], [1.45, 1.6], [1.75, 3.1], [2.05, 4.5], [2.9, 5.5], [4.4, 6.5], [6.6, 7.3]].map(p => new THREE.Vector2(...p)), 48);
  v.funU = { uT: { value: 0 }, uA: { value: 0 }, uHot: { value: 0 } };
  v.funMat = new THREE.ShaderMaterial({ uniforms: v.funU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vP; uniform float uT,uA,uHot; ${SPIRAL}
      void main(){ float a=atan(vP.z,vP.x), y=vP.y; float s=arms(a+y*.55,y*.55+.4,uT*1.2);
        float inn=smoothstep(4.7,3.6,y), out_=smoothstep(7.3,4.4,y)*.32; float al=(s*.85+.10)*(inn*1.0+out_*(1.-inn));
        vec3 c=mix(vec3(.12,.55,1.),vec3(.75,1.,.95),s); c=mix(c,vec3(1.,.16,.32),uHot); gl_FragColor=vec4(c*(1.1+uHot*2.2)*al*uA,1.); }` });
  v.funnel = new THREE.Mesh(funnel, v.funMat); v.funnel.renderOrder = 6; v.bin.add(v.funnel);
  // --- the floor: spiral + arrows + danger mouth + the ring of the blast, all in one disc
  v.flU = { uT: { value: 0 }, uA: { value: 0 }, uR: { value: 1 }, uRot: { value: 0 }, uHot: { value: 0 }, uRing: { value: -5 } };
  v.floorMat = new THREE.ShaderMaterial({ uniforms: v.flU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: `varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vP; uniform float uT,uA,uR,uRot,uHot,uRing; ${SPIRAL}
      void main(){ float r=length(vP), a=atan(vP.y,vP.x); float aa=fwidth(r)*1.2+.01;
        float edge=smoothstep(uR,uR*.72,r);
        float s=arms(-a,r,uT)*edge*(.35+.65*smoothstep(14.,3.,r));
        float th=fract((a+uRot)/2.0943951); float r0=6.1*min(1.,uR/9.), d=abs(r-r0);
        float w=th<.64?.82:1.75*(1.-(th-.64)/.3); float body=smoothstep(aa,-aa,d-w)*step(th,.94)*step(.02,th);
        float line=body*(1.-smoothstep(.0,.14+aa,w-d)); float fold=.25+.75*th;
        vec3 c=vec3(.10,.42,1.)*s*1.5+vec3(.55,.95,1.)*s*s*1.2;
        vec3 ac=mix(vec3(.02,.55,.45),vec3(.65,1.,.88),fold); ac=mix(ac,vec3(1.,.16,.32),uHot);
        c+=ac*(body*(.30+.5*fold)+line*1.6);
        float m=abs(r-${MOUTH.toFixed(2)}); c+=vec3(1.,.09,.05)*(smoothstep(.16,.0,m)*2.4+smoothstep(${MOUTH.toFixed(2)},.4,r)*.55)*edge*(.7+.3*sin(uT*14.));
        c*=uA;
        float rg=r-uRing; c+=(vec3(1.,.95,.8)*smoothstep(.5,.0,abs(rg))*3.+vec3(.3,.6,1.)*smoothstep(-5.,0.,rg)*step(rg,0.)*.9)*smoothstep(17.,9.,uRing)*step(0.,uRing);
        gl_FragColor=vec4(c,1.); }` });
  v.floor = new THREE.Mesh(new THREE.CircleGeometry(17, 72).rotateX(-Math.PI / 2), v.floorMat); v.floor.position.y = .045; v.floor.renderOrder = 3; v.root.add(v.floor);
  // --- paper: flying pages with a dog-ear
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 160; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(4, 4); x.lineTo(92, 4); x.lineTo(124, 36); x.lineTo(124, 156); x.lineTo(4, 156); x.closePath(); x.fill(); x.lineWidth = 5; x.strokeStyle = '#111a33'; x.stroke();
  x.fillStyle = '#b9c4da'; x.beginPath(); x.moveTo(92, 4); x.lineTo(92, 36); x.lineTo(124, 36); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#2b4fb8'; for (let i = 0; i < 8; i++) x.fillRect(18, 50 + i * 12, i % 3 === 2 ? 52 : 88, 5);
  const pageTex = new THREE.CanvasTexture(cv); pageTex.colorSpace = THREE.SRGBColorSpace; pageTex.anisotropy = 4;
  const pg = new THREE.PlaneGeometry(.78, .98, 3, 3), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, .16 * Math.pow(pp.getX(i) / .39, 2) + .06 * pp.getY(i)); pg.computeVertexNormals();
  v.pages = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ map: pageTex, emissive: 0xffffff, emissiveMap: pageTex, emissiveIntensity: .38, roughness: .8, side: THREE.DoubleSide, alphaTest: .5 }), 64);
  v.pages.frustumCulled = false; v.root.add(v.pages);
  v.pd = []; for (let i = 0; i < 64; i++) v.pd.push({ a: Math.random() * TAU, ph: Math.random(), sp: .26 + Math.random() * .3, h: .3 + Math.random() * 2.6, r: 11 + Math.random() * 5, k: .7 + Math.random() * .7, ax: Math.random() * 6, p: new THREE.Vector3(), v: new THREE.Vector3(), w: (Math.random() - .5) * 14 });
  // --- crumpled paper: what comes out again
  let bg = new THREE.IcosahedronGeometry(.36, 1); const bp = bg.attributes.position, seen = {}; for (let i = 0; i < bp.count; i++) { const k = bp.getX(i).toFixed(3) + bp.getY(i).toFixed(3) + bp.getZ(i).toFixed(3); const f = seen[k] ??= .72 + Math.random() * .5; bp.setXYZ(i, bp.getX(i) * f, bp.getY(i) * f, bp.getZ(i) * f); } bg.computeVertexNormals();
  v.balls = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: 0xf6f7ff, emissive: 0xa9d4ff, emissiveIntensity: .42, roughness: .85, flatShading: true }), 88);
  v.balls.frustumCulled = false; v.balls.castShadow = false; v.root.add(v.balls); v.bd = []; for (let i = 0; i < 88; i++) v.bd.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 1, r: Math.random() * 6, w: 0 });
  // --- harmful junk: the office itself
  const crt = mergeGeometries([box(1, .82, .7, 0, .1, .05, 0xd9d2bd), box(.8, .62, .06, 0, .12, .42, 0x0b2a8a), box(.62, .5, .5, 0, .1, -.45, 0xc4bca4), box(.6, .1, .5, 0, -.38, 0, 0xb8b098), box(.5, .05, .02, -.05, .22, .46, 0xffffff), box(.3, .05, .02, -.15, .1, .46, 0xffffff)]);
  const cab = mergeGeometries([box(.7, 1.2, .8, 0, 0, 0, 0x8b939f), box(.62, .34, .05, 0, .38, .42, 0xb7c0cc), box(.62, .34, .05, 0, 0, .42, 0xb7c0cc), box(.62, .34, .3, 0, -.38, .52, 0xb7c0cc), box(.5, .3, .26, 0, -.3, .52, 0xffd45a), box(.2, .04, .05, 0, .38, .47, 0x222831), box(.2, .04, .05, 0, 0, .47, 0x222831)]);
  const fold = mergeGeometries([box(1.15, .82, .07, 0, 0, 0, 0xffcf4a), box(.45, .16, .07, -.32, .46, 0, 0xffcf4a), box(1.0, .7, .05, .03, .06, .07, 0xffffff), box(1.15, .74, .05, 0, -.04, .13, 0xffdf7a)]);
  v.junkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, emissive: 0xff2d55, emissiveIntensity: .3 });
  v.junkGeo = [crt, cab, fold];
  v.junk = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(v.junkGeo[i % 3], v.junkMat); m.castShadow = false; m.scale.setScalar(1.15); v.junk.push(m); }
  // --- the dialog: grey, honest, always asks too late
  v.dc = document.createElement('canvas'); v.dc.width = 896; v.dc.height = 372; v.dx = v.dc.getContext('2d'); v.dt = new THREE.CanvasTexture(v.dc); v.dt.colorSpace = THREE.SRGBColorSpace; v.dt.anisotropy = 4;
  v.dlg = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 2.2), new THREE.MeshBasicMaterial({ map: v.dt, toneMapped: false, transparent: true })); v.dlg.renderOrder = 8; v.root.add(v.dlg);
  const sh = new THREE.Shape([[0, 0], [0, -1.0], [.235, -.78], [.38, -1.12], [.53, -1.055], [.385, -.72], [.7, -.72]].map(p => new THREE.Vector2(...p)));
  v.cur = new THREE.Group(); const ca = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, depthTest: false })), cb = new THREE.Mesh(ca.geometry, new THREE.MeshBasicMaterial({ color: 0x000000, depthTest: false }));
  cb.scale.setScalar(1.2); cb.position.set(-.055, .09, -.005); cb.renderOrder = 9; ca.renderOrder = 10; v.cur.add(cb, ca); v.cur.scale.setScalar(.8); v.dlg.add(v.cur);
  return v;
}
function bevel(x, X, Y, W, HH, dn) { x.fillStyle = '#c0c0c0'; x.fillRect(X, Y, W, HH); const a = dn ? '#404040' : '#ffffff', b = dn ? '#ffffff' : '#404040', c = dn ? '#808080' : '#dfdfdf', d = dn ? '#dfdfdf' : '#808080';
  x.fillStyle = a; x.fillRect(X, Y, W, 4); x.fillRect(X, Y, 4, HH); x.fillStyle = c; x.fillRect(X + 4, Y + 4, W - 8, 3); x.fillRect(X + 4, Y + 4, 3, HH - 8);
  x.fillStyle = b; x.fillRect(X, Y + HH - 4, W, 4); x.fillRect(X + W - 4, Y, 4, HH); x.fillStyle = d; x.fillRect(X + 4, Y + HH - 7, W - 8, 3); x.fillRect(X + W - 7, Y + 4, 3, HH - 8); }
function drawDialog(v, n, file, ask, down) { const x = v.dx, W = 896, h = 372; bevel(x, 0, 0, W, h, false);
  const g = x.createLinearGradient(8, 0, W, 0); g.addColorStop(0, '#000080'); g.addColorStop(1, '#2f7fd6'); x.fillStyle = g; x.fillRect(9, 9, W - 18, 50);
  x.fillStyle = '#fff'; x.font = '700 31px Selawik, Tahoma, Verdana, sans-serif'; x.textBaseline = 'middle'; x.fillText(ask ? 'Confirm Multiple Employee Delete' : 'Moving to Bin...', 22, 35); bevel(x, W - 56, 15, 40, 38, false); x.fillStyle = '#000'; x.font = '700 28px Selawik, Tahoma, sans-serif'; x.fillText('x', W - 44, 32);
  // icon: a bin with three marks
  x.save(); x.translate(92, 176); x.strokeStyle = '#1b2a4a'; x.lineWidth = 5; x.fillStyle = '#eaf2ff'; x.beginPath(); x.moveTo(-46, -50); x.lineTo(46, -50); x.lineTo(33, 58); x.lineTo(-33, 58); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#17a673'; for (let i = 0; i < 3; i++) { x.save(); x.translate(0, 6); x.rotate(i * TAU / 3); x.beginPath(); x.moveTo(-12, -26); x.lineTo(8, -26); x.lineTo(8, -34); x.lineTo(24, -20); x.lineTo(8, -6); x.lineTo(8, -14); x.lineTo(-12, -14); x.closePath(); x.fill(); x.restore(); } x.restore();
  x.fillStyle = '#000'; x.font = '400 33px Selawik, Tahoma, Verdana, sans-serif';
  if (ask) { x.fillText('Are you sure you want to permanently', 178, 134); const a = typeof ask === 'string' ? "delete '" + ask + "'" : 'delete these ', B = typeof ask === 'string' ? ' and ' + n + ' items?' : n + ' items?'; x.font = '700 33px Selawik, Tahoma, sans-serif'; if (x.measureText(a + B).width > 690) x.font = '700 27px Selawik, Tahoma, sans-serif'; x.fillText(a + B, 178, 182); x.font = '400 33px Selawik, Tahoma, Verdana, sans-serif';
    bevel(x, 270, 262, 190, 72, down); x.fillStyle = '#000'; x.fillText('Yes', 340 + (down ? 4 : 0), 298 + (down ? 4 : 0)); bevel(x, 490, 262, 190, 72, false); x.fillStyle = '#7a7a7a'; x.fillText('No', 566, 298); }
  else { x.fillText(file, 178, 128); x.font = '400 28px Selawik, Tahoma, sans-serif'; x.fillText(n + ' items', 178, 172); bevel(x, 176, 206, 660, 50, true); x.fillStyle = '#000080'; const k = Math.min(1, n / 214); for (let i = 0; i < Math.floor(k * 25); i++) x.fillRect(188 + i * 25.6, 217, 20, 28); }
  v.dt.needsUpdate = true; }

// ---------------------------------------------------------------- picture of one moment
function pages(v, S, dt) { // S.suck 0..1 how strongly they stream in; S.out: they fly free
  for (let i = 0; i < v.pd.length; i++) { const d = v.pd[i];
    if (S.out) { d.v.y -= 7 * dt; d.v.multiplyScalar(1 - 1.5 * dt); d.p.addScaledVector(d.v, dt); if (d.p.y < .05) { d.p.y = .05; d.v.set(0, 0, 0); d.w *= .8; } d.ax += d.w * dt; _s.setScalar(d.k * S.fade); }
    else { d.ph += dt * d.sp * (.5 + S.suck * 1.1); if (d.ph > 1) { d.ph -= 1; d.a = Math.random() * TAU; } const p = d.ph, q = Math.pow(p, .8), r = d.r + (1.3 - d.r) * q, an = d.a - 3.4 * Math.log(d.r / Math.max(r, .6)); const near = THREE.MathUtils.smoothstep(p, .62, .93), dropIn = THREE.MathUtils.smoothstep(p, .93, 1);
      _p.set(Math.cos(an) * r, d.h * (.35 + .65 * p) + near * (H + .9 - d.h) - dropIn * 2.8, Math.sin(an) * r); d.p.copy(_p); d.ax += dt * (3 + 5 * p); _s.setScalar(d.k * Math.min(1, p * 8) * S.show); }
    _e.set(d.ax, d.ax * .7 + i, d.ax * .4); _q.setFromEuler(_e); _m.compose(d.p, _q, _s); v.pages.setMatrixAt(i, _m); }
  v.pages.instanceMatrix.needsUpdate = true; }
function balls(v, dt, fade) { for (let i = 0; i < v.bd.length; i++) { const b = v.bd[i]; if (b.on) { b.v.y -= 16 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .3 && b.v.y < 0) { b.p.y = .3; b.v.y *= -.38; b.v.x *= .72; b.v.z *= .72; b.w *= .6; } b.r += b.w * dt; }
    _e.set(b.r, b.r * .6 + i, i); _q.setFromEuler(_e); _s.setScalar(b.on ? b.s * fade : 0); _m.compose(b.p, _q, _s); v.balls.setMatrixAt(i, _m); } v.balls.instanceMatrix.needsUpdate = true; }
function volley(v, angs, from, n, spd) { let i = from; for (const a of angs) for (let k = 0; k < n; k++) { const b = v.bd[i++ % v.bd.length], s = spd * (.62 + .5 * k / n) * (.92 + Math.random() * .16), j = (Math.random() - .5) * .07; b.on = true; b.p.set(Math.sin(a) * 1.7, 1 + Math.random() * 1.6, Math.cos(a) * 1.7); b.v.set(Math.sin(a + j) * s, 1.5 + Math.random() * 3.5, Math.cos(a + j) * s); b.s = .8 + Math.random() * .8; b.w = 8 + Math.random() * 16; } }

const put = G => { if (!V) { V = build(); V.root.visible = false; G.scene.add(V.root); } else if (!V.root.parent) G.scene.add(V.root); return V; };

export default {
  id: 'recyclebin', name: 'EMPTY RECYCLE BIN', phase: 2, btn: 'room', dir: 'b', cd: 15,
  desc: 'A giant bin drops on them and drags everything in. HOLD: it hangs over them. Same button AGAIN: empty it now.',
  tip: 'Drains STAMINA, drags HEALERS back, and works alone: hit them while they are being pulled.',
  prewarm(G) { try { return put(G).root; } catch (e) { return null; } },
  *run(G, b, A) {
    const v = G.headless ? null : put(G), S = { suck: 0, show: 0, out: false, fade: 1 };
    let last = G.t, dt = 0; const tick = () => { dt = Math.min(.05, Math.max(0, G.t - last)); last = G.t; };
    let dealt = 0; const mine = [], left = d => Math.max(4, Math.min(d, 54 - dealt)), got = (e, th) => { dealt += th.dmg; for (const m of mine) if (!m.hit) m.dmg = left(m.base); };   // never more than 60 on one target
    const own = th => { if (th) { th.base = th.dmg; mine.push(th); } return th; }, hit = o => { const d = o.dmg, th = own(A.strike({ ...o, dmg: left(d), onHit: got })); if (th) th.base = d; return th; };
    const hx = G.arena.hx - 2.6, hz = G.arena.hz - 2.6, bin = { x: 0, z: 0 };
    const aim = () => { const p = A.predict(.3), dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = Math.hypot(dx, dz) || 1, k = d < 4.6 ? 4.6 / d : 1; bin.x = Math.max(-hx, Math.min(hx, b.pos.x + dx * k)); bin.z = Math.max(-hz, Math.min(hz, b.pos.z + dz * k)); };
    const frame = () => { if (!v) return; v.t += dt; v.root.position.set(bin.x, 0, bin.z); v.funU.uT.value = v.flU.uT.value = v.t; v.flU.uRot.value += dt * (1.1 + S.suck * 2.4); v.arrows.rotation.y -= dt * (1.5 + S.suck * 5); if (S.show > 0) pages(v, S, dt); balls(v, dt, S.fade); v.pages.visible = S.show > 0; v.dlg.quaternion.copy(G.camera.quaternion); };

    // 1 --- it hangs over them. As long as you want.
    A.pose('raise', .4); A.sfx('clip-rise'); A.say(G.pick(LINES.drop)); A.track(2.4); aim(); tick();
    if (v) { v.root.visible = true; v.bin.visible = true; v.bin.position.y = 30; v.bin.rotation.set(0, 0, .5); v.bin.scale.setScalar(1); v.dlg.visible = false; v.flU.uA.value = .001; v.flU.uR.value = 5; v.flU.uHot.value = v.funU.uHot.value = 0; v.funU.uA.value = 0; v.flU.uRing.value = -5; v.wireMat.emissive.setHex(0x2a5cff); v.wireMat.emissiveIntensity = .35; for (const q of v.bd) q.on = false; for (const m of v.junk) m.visible = false; frame(); }
    let hang = 0, away = false;
    try {
      const w = A.windup(.55, { max: 1.2, keepTrack: true }); let st = w.next();
      while (!st.done) { const d = (yield) || G.dt; tick(); hang += dt; aim(); if (v) { const k = 1 - Math.pow(1 - Math.min(1, hang / .5), 3); v.bin.position.y = 30 - 18.5 * k + Math.sin(hang * 31) * .05 * k; v.bin.rotation.z = .5 - .32 * k + Math.sin(hang * 3) * .06; v.flU.uA.value = .75 * k; } frame(); st = w.next(d); }
      // let go: .45 s, and it's down
      A.track(.5); A.pose('slam', .2); hit({ shape: 'circle', at: { x: bin.x, z: bin.z }, r: 3.3, delay: .45, dmg: 22, kb: 5, fx: 'slam', breaks: true, why: 'ROLLED EARLY' });
      let t = 0; const y0 = v ? v.bin.position.y : 0; tick(); while (t < .45) { yield; tick(); t += dt; if (v) { const k = Math.min(1, t / .45); v.bin.position.y = y0 * (1 - k * k * k); v.bin.rotation.z = .18 * (1 - k); } frame(); }
      away = true;
    } finally { if (!away && v) v.root.visible = false; }                 // feinted: it never came
    A.sfx('recyclebin-drop', { pos: bin }); A.shake(.6, .35); if (v) v.bin.position.y = 0;
    G.cam?.frame?.({ dist: 2.5, height: 1.8, fov: 3 }, 3.4, { in: .5, out: .6 }); A.fork(() => field(G, b, A, v, S, bin, { hit, own, left, got, tick, frame, dt: () => dt }));
    A.recover(); A.pose('slump', .4); yield .95;                          // he is out of breath, the bin isn't
  },
};

// The bin works alone from here on: the boss rolls and swings while it drags them in.
function* field(G, b, A, v, S, bin, H) {
  const { hit, own, left, got, tick, frame } = H, at = { x: bin.x, z: bin.z }, me = G.attackById('recyclebin');
  let loop = null, eaten = null, off = null, now = false;
  try {
    off = G.bus.on('denied', d => { if (d?.atk === me || d?.atk?.id === 'recyclebin') now = true; });   // the same button again: empty it NOW
    loop = A.sfx('recyclebin-suck', { pos: bin, loop: true }); A.say(G.pick(LINES.suck));
    let items = 47 + Math.floor(G.rng() * 20), t = 0, et = 0, nextJunk = .2, nextDraw = 0, ji = 0, side = 1; const e = A.target;
    const gone = (G.run?.dead || []).map(id => String(G.employees.find(q => q.id === id)?.name || id).split(' ')[0]).filter(Boolean), files = gone.flatMap(n => [n + '.exe', n + '_desk_plant.bmp', 'thank_you_' + n + '.eml', n + ' (copy).exe']).sort(() => G.rng() - .5).slice(0, 6).concat(FILES).sort(() => G.rng() - .5);
    const sk = e?.def?.skill || {}, aware = Math.max(.1, Math.min(.92, ((sk.dodge ?? .6) - .5) * 2.1)), react = sk.react ?? .3;
    const mouth = A.zone({ at, r: MOUTH + 1.1, dur: 3, slow: .72, mark: false, pull: R_PULL });
    if (v) { v.dlg.visible = true; v.cur.visible = false; }
    let ate = false, reason = 'NOWHERE TO GO'; const letGo = () => { if (eaten) { eaten.y = 0; eaten.grabbed = false; eaten.grab?.(false); eaten = null; } }, carry = (dt, guard = true) => { if (!eaten || eaten.hp <= 0) return; if (eaten.state !== 'grabbed') { eaten.y = 0; eaten.grabbed = false; eaten = null; return; } eaten.t = 0; if (guard) eaten.inv = Math.max(eaten.inv || 0, .05); et += dt; const q = Math.min(1, dt * 12); eaten.pos.x += (bin.x - eaten.pos.x) * q; eaten.pos.z += (bin.z - eaten.pos.z) * q; eaten.yaw += dt * 19; eaten.y = et < .3 ? 5.2 * Math.sin(et / .3 * 1.57) : Math.max(.5, 5.2 - (et - .3) * 22); };

    // 2 --- three arrows, and everything goes round and in
    tick();
    while (t < 2.5 && !(now && t > .5) && !(eaten && et > .5)) { yield; tick(); const dt = H.dt(); t += dt; const k = Math.min(1, t / .45); S.suck = k * (.62 + .38 * Math.min(1, t / 1.6)); S.show = k; if (mouth) mouth.until = G.t + .2;
      if (v) { v.flU.uA.value = Math.max(.75, k); v.flU.uR.value = 5 + 11.5 * (1 - Math.pow(1 - k, 3)); v.funU.uA.value = k; v.bin.scale.set(1 + .02 * Math.sin(t * 40), 1, 1 + .02 * Math.cos(t * 37)); v.dlg.position.set(0, 6.7 + Math.sin(t * 2) * .1, 0); v.dlg.scale.setScalar(.66 * Math.min(1, t * 5)); nextDraw -= dt; if (nextDraw <= 0) { nextDraw = .16; drawDialog(v, items, files[Math.floor(t * 6) % files.length], false, false); } }
      items += Math.round(dt * 60 * (1 + G.rng() * .3));
      // the wind: strong near, weak far. A roll gets you away, a drink doesn't, and standing against it costs breath
      if (eaten) carry(dt);
      else if (e && e.hp > 0) { const dx = bin.x - e.pos.x, dz = bin.z - e.pos.z, d = Math.hypot(dx, dz) || .01; if (d < R_PULL) { let f = (2.2 + 2.9 * (1 - d / R_PULL)) * S.suck; if (e.state === 'roll') f *= .35; if (e.state === 'free') f *= 1 - aware * Math.min(1, Math.max(0, (t - .35 - react) / .3));   // somebody who has noticed leans against it; who's busy hitting or drinking doesn't
          if (e.state === 'heal') f *= 1.5; if (e.state === 'exhausted') f *= 1.35; e.pos.x += dx / d * f * dt; e.pos.z += dz / d * f * dt; if (typeof e.st === 'number' && e.state !== 'roll') e.st = Math.max(0, e.st - 30 * S.suck * dt); }
        if (d < MOUTH && t > .35 && !ate && !(e.inv > 0) && e.state !== 'grabbed') { reason = { attack: 'GREEDY', heal: 'CAUGHT DRINKING', exhausted: 'OUT OF STAMINA' }[e.state] || reason; hit({ shape: 'circle', at, r: MOUTH + .6, delay: 0, dmg: 8, kb: 0, mark: false, unblockable: true, fx: false, why: reason }); eaten = e; ate = true; items++; e.grab?.(true); e.grabbed = true; e.grabbedBy = b; A.say(G.pick(LINES.ate)); A.sfx('clip-coil', { pos: bin }); G.hitstop(.08); A.shake(.4, .25); G.bus.emit('recycled', { emp: e }); } }
      // the office comes through you on its way in, from behind
      nextJunk -= dt; if (nextJunk <= 0 && t < 2.2) { nextJunk = .32; let a = G.rng() * TAU; if (e && G.rng() < .62) { a = Math.atan2(e.pos.x - bin.x, e.pos.z - bin.z) + side * (.1 + G.rng() * .22); side = -side; } const sx = Math.sin(a), sz = Math.cos(a), r = Math.max(4, Math.min(13.5, (sx > 0 ? G.arena.hx - bin.x : -G.arena.hx - bin.x) / (sx || 1e-4), (sz > 0 ? G.arena.hz - bin.z : -G.arena.hz - bin.z) / (sz || 1e-4))), m = v ? v.junk[ji++ % v.junk.length] : null; if (m) { m.visible = true; m.rotation.set(G.rng() * 6, G.rng() * 6, 0); }
        own(A.shoot({ from: { x: bin.x + sx * r, y: 1.0, z: bin.z + sz * r }, to: { x: bin.x, y: 1.2, z: bin.z }, speed: 11.5, r: .5, dmg: left(5), kb: 2, life: r / 11.5, mesh: m, group: 'junk', gap: .5, onHit: got, spin: { x: 5, y: 7, z: 2 }, why: 'NEVER SEEN THAT' })); }
      frame(); }
    loop?.stop?.(.25); loop = null; G.bus.emit('release', { atk: me, id: 'recyclebin' });

    // 3 --- "Are you sure?" Both volleys are drawn on the floor now: far out, between the spokes, there is room to stand.
    const wait = function* (sec, f) { let t = 0; tick(); while (t < sec) { yield; tick(); t += H.dt(); f?.(Math.min(1, t / sec), H.dt()); frame(); } };
    const base = G.rng() * TAU, spokes = o => Array.from({ length: SPOKES }, (_, i) => base + (i + o) / SPOKES * TAU);
    const fire = (angs, delay, dmg, W, why) => { for (const a of angs) hit({ shape: 'line', at: { x: bin.x + Math.sin(a) * 1.4, z: bin.z + Math.cos(a) * 1.4 }, yaw: a, len: 15, w: W, delay, dmg, kb: 6, fx: false, breaks: true, group: 'volley', gap: .3, why }); };
    A.say(G.pick(LINES.ask));
    hit({ shape: 'circle', at, r: 3.4, delay: ASK, dmg: eaten ? 32 : 28, kb: 9, breaks: true, group: 'volley', gap: .3, why: eaten ? reason : 'OUT OF STAMINA' });
    fire(spokes(0), ASK, 20, 1.25, 'OUT OF STAMINA'); fire(spokes(.5), ASK + .46, 17, 1.1, 'ROLLED AWAY');
    const who = eaten ? String(eaten.def?.name || 'employee').split(' ')[0] : true;
    let clicked = false; if (v) { drawDialog(v, items, '', who, false); v.cur.visible = true; }
    yield* wait(ASK, (k, dt) => { carry(dt, k < .85); S.suck = 1 - k; S.show = Math.max(.01, 1 - k); if (v) { const j = k * k; v.flU.uHot.value = v.funU.uHot.value = j; v.wireMat.emissive.setRGB(.16 + .84 * j, .36 - .2 * j, 1 - .68 * j); v.wireMat.emissiveIntensity = .35 + 1.6 * j; const w = 1 + .24 * j + .05 * Math.sin(k * 60) * k; v.bin.scale.set(w, 1 - .1 * j, w); v.dlg.scale.setScalar(.66 + .16 * Math.min(1, k * 4)); const q = Math.min(1, k * 1.5), s = 1 - Math.pow(1 - q, 3); v.cur.position.set(2.6 - 3.0 * s, -1.9 + 1.32 * s, .05); if (k > .8 && !clicked) { clicked = true; drawDialog(v, items, '', who, true); A.sfx('balloon-click', { pos: bin }); } } });

    // 4 --- out. All of it. One, two, ... three.
    const blast = (angs, i, n, big) => { A.sfx('recyclebin-blast', { pos: bin, rate: 1 + i * .08, vol: big ? 1 : .8 }); A.shake(big ? .85 : .45, big ? .5 : .3); if (v) { volley(v, angs, i * 30, n, 34); v.flU.uRing.value = .5; v.bin.scale.set(.86, 1.24, .86); } };
    if (v) { v.dlg.visible = false; S.out = true; S.show = 1; for (const d of v.pd) { const a = Math.random() * TAU, s = 6 + Math.random() * 17; d.p.set(Math.cos(a) * 1.2, 2 + Math.random() * 2.6, Math.sin(a) * 1.2); d.v.set(Math.cos(a) * s, 5 + Math.random() * 11, Math.sin(a) * s); d.w = (Math.random() - .5) * 16; } }
    blast(spokes(0), 0, 4, true); G.hitstop(.06); G.flash(0xbfe6ff, .3); A.fx('shockwave', { x: bin.x, y: .2, z: bin.z }, { r: 9, color: 0xbfe6ff });
    const settle = (k, dt) => { if (v) { v.flU.uRing.value += dt * 34; const s = Math.min(1, dt * 9); v.bin.scale.x += (1 - v.bin.scale.x) * s; v.bin.scale.y += (1 - v.bin.scale.y) * s; v.bin.scale.z = v.bin.scale.x; v.flU.uA.value *= 1 - Math.min(1, dt * 5); v.funU.uA.value *= 1 - Math.min(1, dt * 3); } };
    yield* wait(.05, settle); letGo();
    yield* wait(.41, settle); blast(spokes(.5), 1, 4, false);
    yield* wait(.12, settle);
    const p3 = A.predict(.35), a3 = Math.atan2(p3.x - bin.x, p3.z - bin.z), fan = [-.3, 0, .3].map(o => a3 + o);     // the late one knows where you went
    fire(fan, .5, 18, 1.5, 'PANIC ROLL');
    yield* wait(.5, (k, dt) => { settle(k, dt); if (v) { const w = 1 + .16 * k * Math.abs(Math.sin(k * 30)); v.bin.scale.set(w, w, w); v.wireMat.emissiveIntensity = .4 + 1.6 * k; } });
    blast(fan, 2, 8, true);

    // 5 --- empty. It falls over.
    A.say(G.pick(LINES.hurt)); G.bus.emit('binEmpty', { items });
    yield* wait(1.5, (k, dt) => { settle(k, dt); if (v) { const f = THREE.MathUtils.smoothstep(k, .06, .3); v.bin.rotation.x = 1.42 * f * (1 + .06 * Math.sin(k * 40) * (1 - k)); v.bin.position.y = RB * .75 * f; v.wireMat.emissive.setHex(0x2a5cff); v.wireMat.emissiveIntensity = .35; S.fade = 1 - THREE.MathUtils.smoothstep(k, .7, 1); v.bin.scale.setScalar(Math.max(.001, 1 - THREE.MathUtils.smoothstep(k, .82, 1))); } });
  } finally { off?.(); loop?.stop?.(.1); if (eaten) { eaten.y = 0; eaten.grabbed = false; eaten.grab?.(false); } if (v) v.root.visible = false; }
}
